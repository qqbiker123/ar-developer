import Foundation
import AppKit
import PDFKit
import CryptoKit

enum DocumentImporter {
    static func fingerprint(_ source: URL) throws -> String {
        let handle = try FileHandle(forReadingFrom: source); defer { try? handle.close() }
        var hash = SHA256()
        while let data = try handle.read(upToCount: 1024 * 1024), !data.isEmpty { hash.update(data: data) }
        return hash.finalize().map { String(format: "%02x", $0) }.joined()
    }
    static func importBook(_ source: URL, paths: LibraryPaths, existing: [Book]) throws -> Book {
        let format = try BookFormat.detect(source)
        let scoped = source.startAccessingSecurityScopedResource(); defer { if scoped { source.stopAccessingSecurityScopedResource() } }
        let values = try source.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey])
        guard values.isRegularFile == true else { throw ReaderError.invalid(t("Choose a book file.", "Выберите файл книги.")) }
        let size = Int64(values.fileSize ?? 0)
        if !format.isPDF && size > 128 * 1024 * 1024 { throw ReaderError.tooLarge }
        let digest = try fingerprint(source)
        if let book = existing.first(where: { $0.fingerprint == digest }) { return book }
        let id = UUID(), folder = paths.folder(id), content = paths.content(id)
        try FileManager.default.createDirectory(at: content, withIntermediateDirectories: true)
        var success = false
        defer { if !success { try? FileManager.default.removeItem(at: folder) } }
        let fileName = "original." + source.pathExtension.lowercased()
        let copied = folder.appendingPathComponent(fileName)
        try FileManager.default.copyItem(at: source, to: copied)
        let fallback = source.deletingPathExtension().lastPathComponent
        var prepared: PreparedBook
        if format.isPDF {
            guard let document = PDFDocument(url: copied) else { throw ReaderError.invalid(t("This PDF is damaged or unreadable.", "PDF повреждён или недоступен для чтения.")) }
            guard !document.isEncrypted else { throw ReaderError.drm }
            guard document.pageCount > 0 else { throw ReaderError.invalid("PDF has no pages") }
            let title = document.documentAttributes?[PDFDocumentAttribute.titleAttribute] as? String
            let author = document.documentAttributes?[PDFDocumentAttribute.authorAttribute] as? String ?? ""
            prepared = PreparedBook(title: title.flatMap { $0.isEmpty ? nil : $0 } ?? fallback, author: author, chapters: [], coverName: nil)
        } else if format == .epub {
            prepared = try EPUBImporter.prepare(source: copied, content: content)
        } else if format == .fb2 {
            prepared = try prepareFB2(source: copied, content: content, fallback: fallback)
        } else if format == .docx || format == .odt {
            prepared = try prepareOffice(source: copied, content: content, title: fallback, odt: format == .odt)
        } else if format == .cbz {
            prepared = try prepareComic(source: copied, content: content, title: fallback)
        } else if format == .txt {
            prepared = try preparePlainText(source: copied, content: content, title: fallback)
        } else {
            let data = try Data(contentsOf: copied, options: .mappedIfSafe)
            var raw: String
            switch format {
            case .rtf, .doc:
                let type: NSAttributedString.DocumentType = format == .rtf ? .rtf : .docFormat
                let attributed = try NSAttributedString(data: data, options: [.documentType: type], documentAttributes: nil)
                let html = try attributed.data(from: NSRange(location: 0, length: attributed.length), documentAttributes: [.documentType: NSAttributedString.DocumentType.html])
                raw = String(decoding: html, as: UTF8.self)
            case .md: raw = Markup.markdown(try Markup.decode(data))
            case .html:
                raw = try Markup.decode(data)
                try copyHTMLAssets(raw, from: source.deletingLastPathComponent(), to: content)
            default: raw = Markup.paragraphs(try Markup.decode(data))
            }
            let title = format == .html ? (Markup.capture(raw, "<title[^>]*>(.*?)</title>").map(Markup.plain) ?? fallback) : fallback
            prepared = try writeChapters(raw, title: title, author: "", content: content, split: format == .txt || format == .md)
        }
        try JSONEncoder().encode(prepared).write(to: paths.prepared(id), options: .atomic)
        success = true
        return Book(id: id, title: prepared.title, author: prepared.author, format: format, fileName: fileName, coverName: prepared.coverName, sourceSize: size, fingerprint: digest)
    }

    /// Bounded-memory text import. The reader subsequently loads only one ~64 KiB part.
    static func preparePlainText(source: URL, content: URL, title: String) throws -> PreparedBook {
        let file = try FileHandle(forReadingFrom: source); defer { try? file.close() }
        let sample = try file.read(upToCount: 8192) ?? Data(); try file.seek(toOffset: 0)
        var encoding: String.Encoding = .utf8
        if sample.starts(with: [0xff,0xfe]) { encoding = .utf16LittleEndian }
        else if sample.starts(with: [0xfe,0xff]) { encoding = .utf16BigEndian }
        else {
            let probe = sample.prefix(upTo: sample.lastIndex(of: 10) ?? sample.endIndex)
            if String(data: probe, encoding: .utf8) == nil && !(0...3).contains(where: { String(data: probe.dropLast(min($0,probe.count)), encoding:.utf8) != nil }) { encoding = .windowsCP1251 }
        }
        var chapters: [Chapter] = [], buffer = Data()
        func write(_ data: Data) throws {
            guard !data.isEmpty else { return }
            guard var text = String(data:data,encoding:encoding) else { throw ReaderError.invalid(t("The text contains mixed or unsupported encodings.", "Текст содержит смешанную или неподдерживаемую кодировку.")) }
            text = text.replacingOccurrences(of:"\u{feff}",with:"")
            let index=chapters.count,fileName="chapter-\(index).html"
            let name=t("Part \(index+1)","Часть \(index+1)")
            try Markup.document(Markup.paragraphs(text),title:name).write(to:content.appendingPathComponent(fileName),atomically:true,encoding:.utf8)
            chapters.append(Chapter(id:index,title:name,file:fileName,weight:max(1,text.count)))
        }
        while let chunk = try file.read(upToCount: 65536), !chunk.isEmpty {
            buffer.append(chunk)
            guard buffer.count >= 65536 else { continue }
            var boundary=buffer.count
            if encoding == .utf8 {
                if let newline=buffer.lastIndex(of:10),newline>buffer.count/2 {boundary=newline+1}
                else {while boundary>0 && boundary<buffer.count && buffer[boundary]&0xc0==0x80 {boundary-=1};if String(data:buffer.prefix(boundary),encoding:.utf8)==nil {for trim in 1...3 where boundary>=trim {if String(data:buffer.prefix(boundary-trim),encoding:.utf8) != nil {boundary-=trim;break}}}}
            } else if encoding == .utf16LittleEndian || encoding == .utf16BigEndian {
                boundary -= boundary%2
                if boundary>=2 {let last=encoding == .utf16LittleEndian ? UInt16(buffer[boundary-2])|UInt16(buffer[boundary-1])<<8 : UInt16(buffer[boundary-2])<<8|UInt16(buffer[boundary-1]);if (0xd800...0xdbff).contains(last){boundary-=2}}
            } else if let newline=buffer.lastIndex(of:10),newline>buffer.count/2 {boundary=newline+1}
            try write(buffer.prefix(boundary));buffer=Data(buffer.dropFirst(boundary))
        }
        try write(buffer)
        guard !chapters.isEmpty else {throw ReaderError.invalid(t("This text file is empty.","Текстовый файл пуст."))}
        if chapters.count==1 {chapters[0].title=title}
        return PreparedBook(title:title,author:"",chapters:chapters,coverName:nil)
    }

    static func writeChapters(_ html: String, title: String, author: String, content: URL, split: Bool = false) throws -> PreparedBook {
        var parts = [html]
        if split && html.count > 65000 {
            parts = []; var current = ""
            for paragraph in html.components(separatedBy: "\n") {
                if current.count > 60000 { parts.append(current); current = "" }
                current += paragraph + "\n"
            }
            if !current.isEmpty { parts.append(current) }
        }
        var chapters: [Chapter] = []
        for (index, part) in parts.enumerated() {
            let name = parts.count == 1 ? title : t("Part \(index + 1)", "Часть \(index + 1)")
            let file = "chapter-\(index).html"
            try Markup.document(part, title: name).write(to: content.appendingPathComponent(file), atomically: true, encoding: .utf8)
            chapters.append(Chapter(id: index, title: name, file: file, weight: max(1, Markup.plain(part).count)))
        }
        return PreparedBook(title: title, author: author, chapters: chapters, coverName: nil)
    }

    static func prepareFB2(source: URL, content: URL, fallback: String) throws -> PreparedBook {
        let root = try XMLTree.parse(Data(contentsOf: source))
        guard let body = root.all("body").first(where: { $0.attributes["name"] != "notes" }) else { throw ReaderError.invalid("FB2: no body") }
        let info = root.all("title-info").first
        let title = info?.first("book-title")?.content ?? fallback
        let author = info?.all("author").map { node in ["first-name", "middle-name", "last-name"].compactMap { node.first($0)?.content }.joined(separator: " ") }.joined(separator: ", ") ?? ""
        var binaries: [String: String] = [:]
        for binary in root.all("binary") {
            guard let id = binary.attributes["id"], let data = Data(base64Encoded: binary.content, options: .ignoreUnknownCharacters) else { continue }
            let mime = binary.attributes["content-type"] ?? ""
            guard mime.hasPrefix("image/"), data.count < 25 * 1024 * 1024 else { continue }
            let ext = mime.contains("png") ? "png" : mime.contains("svg") ? "svg" : "jpg"
            let file = "image-\(binaries.count).\(ext)"; try data.write(to: content.appendingPathComponent(file)); binaries[id] = file
        }
        func render(_ node: XMLNodeValue) -> String {
            if node.name == "image" {
                let id = (node.attributes["l:href"] ?? node.attributes["xlink:href"] ?? node.attributes["href"] ?? "").replacingOccurrences(of: "#", with: "")
                return binaries[id].map { "<img src=\"\(Markup.escape($0))\">" } ?? ""
            }
            if node.name == "empty-line" { return "<br>" }
            let tags = ["section":"section", "title":"h2", "subtitle":"h3", "p":"p", "strong":"strong", "emphasis":"em", "strikethrough":"s", "poem":"blockquote", "stanza":"p", "v":"div", "epigraph":"blockquote", "cite":"blockquote", "text-author":"cite", "a":"span", "sup":"sup", "sub":"sub", "code":"code", "table":"table", "tr":"tr", "td":"td", "th":"th"]
            let inner = node.pieces.map { switch $0 { case .text(let s): return Markup.escape(s); case .child(let n): return render(n) } }.joined()
            guard let tag = tags[node.name] else { return inner }
            return "<\(tag)>\(inner)</\(tag)>"
        }
        let sections = body.children.filter { $0.name == "section" }
        var prepared: PreparedBook
        if sections.isEmpty { prepared = try writeChapters(render(body), title: title, author: author, content: content) }
        else {
            var chapters: [Chapter] = []
            let preamble = body.children.filter { $0.name != "section" }.map(render).joined()
            for (index, section) in sections.enumerated() {
                let name = section.first("title")?.content.trimmingCharacters(in: .whitespacesAndNewlines) ?? t("Chapter \(index + 1)", "Глава \(index + 1)")
                let raw = (index == 0 ? preamble : "") + render(section), file = "chapter-\(index).html"
                try Markup.document(raw, title: name).write(to: content.appendingPathComponent(file), atomically: true, encoding: .utf8)
                chapters.append(Chapter(id: index, title: name, file: file, weight: max(1, section.content.count)))
            }
            prepared = PreparedBook(title: title, author: author, chapters: chapters, coverName: nil)
        }
        let cover = info?.first("coverpage")?.all("image").first
        let coverID = (cover?.attributes["l:href"] ?? cover?.attributes["href"] ?? "").replacingOccurrences(of: "#", with: "")
        prepared.coverName = binaries[coverID]
        return prepared
    }

    static func prepareOffice(source: URL, content: URL, title: String, odt: Bool) throws -> PreparedBook {
        let archive = try SafeArchive(url: source)
        let pkg = content.appendingPathComponent("Package", isDirectory: true)
        try archive.extract(to: pkg)
        if odt, let entry = archive.entries.first(where: { $0.name == "META-INF/manifest.xml" }), String(decoding: try archive.read(entry), as: UTF8.self).contains("encryption-data") { throw ReaderError.drm }
        let main = pkg.appendingPathComponent(odt ? "content.xml" : "word/document.xml")
        let tree = try XMLTree.parse(Data(contentsOf: main))
        var html = ""
        if odt {
            func render(_ node: XMLNodeValue) -> String {
                if node.name == "line-break" { return "<br>" }
                if node.name == "tab" { return "&emsp;" }
                if node.name == "s" { return " " }
                let inside = node.pieces.map { switch $0 { case .text(let s): return Markup.escape(s); case .child(let n): return render(n) } }.joined()
                let tag = ["p":"p", "h":"h2", "list":"ul", "list-item":"li", "table":"table", "table-row":"tr", "table-cell":"td"][node.name]
                return tag.map { "<\($0)>\(inside)</\($0)>" } ?? inside
            }
            guard let body = tree.all("body").first else { throw ReaderError.invalid("ODT: missing body") }
            html = render(body)
        } else {
            var relationships: [String: String] = [:]
            if let rel = try? XMLTree.parse(Data(contentsOf: pkg.appendingPathComponent("word/_rels/document.xml.rels"))) {
                for node in rel.all("Relationship") where node.attributes["TargetMode"] != "External" {
                    if let id = node.attributes["Id"], let target = node.attributes["Target"] { relationships[id] = target }
                }
            }
            func render(_ node: XMLNodeValue) -> String {
                if node.name == "t" { return Markup.escape(node.content) }
                if node.name == "tab" { return "&emsp;" }
                if node.name == "br" { return "<br>" }
                if node.name == "blip", let id = node.attributes["r:embed"], let target = relationships[id], let url = try? EPUBImporter.safeURL(target, relativeTo: pkg.appendingPathComponent("word"), root: content) { return "<img src=\"\(Markup.escape(String(url.path.dropFirst(content.path.count + 1))))\">" }
                if ["pPr", "rPr", "sectPr"].contains(node.name) { return "" }
                var inside = node.children.map(render).joined()
                if node.name == "r" {
                    let attrs = node.first("rPr")
                    if attrs?.first("b") != nil { inside = "<strong>\(inside)</strong>" }
                    if attrs?.first("i") != nil { inside = "<em>\(inside)</em>" }
                    return inside
                }
                if node.name == "p" {
                    let style = node.first("pPr")?.first("pStyle")?.attributes["w:val"] ?? ""
                    let tag = style.lowercased().hasPrefix("heading") ? "h2" : "p"
                    return "<\(tag)>\(inside)</\(tag)>"
                }
                let tags = ["tbl":"table", "tr":"tr", "tc":"td"]
                return tags[node.name].map { "<\($0)>\(inside)</\($0)>" } ?? inside
            }
            html = render(tree)
        }
        guard !Markup.plain(html).isEmpty else { throw ReaderError.invalid(t("No readable text was found in this document.", "В документе не найден доступный текст.")) }
        return try writeChapters(html, title: title, author: "", content: content)
    }

    static func prepareComic(source: URL, content: URL, title: String) throws -> PreparedBook {
        let archive = try SafeArchive(url: source); try archive.extract(to: content)
        let pages = archive.entries.filter { ["jpg", "jpeg", "png", "gif", "webp", "heic"].contains(URL(fileURLWithPath: $0.name).pathExtension.lowercased()) && !$0.name.hasPrefix("__MACOSX/") }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
        guard !pages.isEmpty else { throw ReaderError.invalid(t("This comic archive contains no supported images.", "В архиве комикса нет поддерживаемых изображений.")) }
        var chapters: [Chapter] = []
        for (i, page) in pages.enumerated() {
            let title = t("Page \(i + 1)", "Страница \(i + 1)"), file = "comic-page-\(i).html"
            try Markup.document("<figure class=\"comic\"><img src=\"\(Markup.escape(page.name))\" alt=\"\(title)\"></figure>", title: title).write(to: content.appendingPathComponent(file), atomically: true, encoding: .utf8)
            chapters.append(Chapter(id: i, title: title, file: file))
        }
        return PreparedBook(title: title, author: "", chapters: chapters, coverName: pages[0].name)
    }

    static func copyHTMLAssets(_ raw: String, from base: URL, to content: URL) throws {
        let pattern = "(?:src|href)\\s*=\\s*[\"']([^\"']+)[\"']"
        guard let re = try? NSRegularExpression(pattern: pattern, options: .caseInsensitive) else { return }
        var total = 0, copied = Set<String>()
        for m in re.matches(in: raw, range: NSRange(raw.startIndex..., in: raw)) {
            guard let range = Range(m.range(at: 1), in: raw) else { continue }
            let name = String(raw[range])
            guard copied.insert(name).inserted, let source = try? EPUBImporter.safeURL(name, relativeTo: base, root: base), let target = try? EPUBImporter.safeURL(name, relativeTo: content, root: content), ["png","jpg","jpeg","gif","webp","svg","css","woff","woff2","ttf"].contains(source.pathExtension.lowercased()) else { continue }
            let resolved = source.resolvingSymlinksInPath()
            guard resolved.path.hasPrefix(base.resolvingSymlinksInPath().path + "/"), let size = try? resolved.resourceValues(forKeys: [.fileSizeKey]).fileSize, size < 25 * 1024 * 1024 else { continue }
            total += size; guard total < 100 * 1024 * 1024 else { throw ReaderError.tooLarge }
            try FileManager.default.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
            if !FileManager.default.fileExists(atPath: target.path) { try FileManager.default.copyItem(at: resolved, to: target) }
        }
    }
}

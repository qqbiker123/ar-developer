import Foundation

enum EPUBImporter {
    static func prepare(source: URL, content: URL) throws -> PreparedBook {
        let archive = try SafeArchive(url: source)
        try archive.extract(to: content)
        let encryption = content.appendingPathComponent("META-INF/encryption.xml")
        if FileManager.default.fileExists(atPath: encryption.path) {
            // Font obfuscation is not DRM. Such fonts are ignored; system fonts are used instead.
            let tree = try XMLTree.parse(Data(contentsOf: encryption))
            let algorithms = tree.all("EncryptionMethod").compactMap { $0.attributes["Algorithm"] }
            if algorithms.contains(where: { !$0.contains("idpf.org/2008/embedding") && !$0.contains("adobe.com/pdf/enc#RC") }) { throw ReaderError.drm }
        }
        let container = try XMLTree.parse(Data(contentsOf: content.appendingPathComponent("META-INF/container.xml")))
        guard let rootPath = container.all("rootfile").first?.attributes["full-path"] else { throw ReaderError.invalid("EPUB: missing package document") }
        let opf = try safeURL(rootPath, relativeTo: content, root: content)
        let package = try XMLTree.parse(Data(contentsOf: opf))
        if package.all("meta").contains(where: { $0.attributes["property"] == "rendition:layout" && $0.content.trimmingCharacters(in: .whitespacesAndNewlines) == "pre-paginated" }) {
            throw ReaderError.invalid(t("This EPUB uses a fixed page layout. Export it to PDF to preserve its layout.", "У EPUB фиксированный макет страниц. Экспортируйте его в PDF, чтобы сохранить вёрстку."))
        }
        let base = opf.deletingLastPathComponent()
        let title = package.all("title").first?.content.trimmingCharacters(in: .whitespacesAndNewlines) ?? source.deletingPathExtension().lastPathComponent
        let author = package.all("creator").map(\.content).joined(separator: ", ")
        let items = Dictionary(package.all("item").compactMap { item -> (String, XMLNodeValue)? in guard let id = item.attributes["id"] else { return nil }; return (id, item) }, uniquingKeysWith: { a, _ in a })
        var titles: [String: String] = [:]
        if let nav = items.values.first(where: { ($0.attributes["properties"] ?? "").split(separator: " ").contains("nav") }), let href = nav.attributes["href"], let navURL = try? safeURL(href, relativeTo: base, root: content), let tree = try? XMLTree.parse(Data(contentsOf: navURL)) {
            let toc = tree.all("nav").first { ($0.attributes["epub:type"] ?? $0.attributes["type"] ?? "").contains("toc") } ?? tree.all("nav").first
            for a in toc?.all("a") ?? [] {
                if let h = a.attributes["href"], let url = try? safeURL(h, relativeTo: navURL.deletingLastPathComponent(), root: content) { titles[url.path] = a.content }
            }
        }
        if titles.isEmpty, let ncx = items.values.first(where: { $0.attributes["media-type"] == "application/x-dtbncx+xml" }), let href = ncx.attributes["href"], let ncxURL = try? safeURL(href, relativeTo: base, root: content), let tree = try? XMLTree.parse(Data(contentsOf: ncxURL)) {
            for point in tree.all("navPoint") {
                if let src = point.first("content")?.attributes["src"], let url = try? safeURL(src, relativeTo: ncxURL.deletingLastPathComponent(), root: content) { titles[url.path] = point.first("navLabel")?.content }
            }
        }
        var chapters: [Chapter] = []
        var processed = Set<String>()
        for ref in package.all("itemref") where ref.attributes["linear"] != "no" {
            guard let id = ref.attributes["idref"], let item = items[id], let href = item.attributes["href"] else { continue }
            guard ["application/xhtml+xml", "text/html"].contains(item.attributes["media-type"] ?? "") else { continue }
            let url = try safeURL(href, relativeTo: base, root: content)
            guard processed.insert(url.path).inserted else { continue }
            let raw = try Markup.decode(Data(contentsOf: url))
            let heading = Markup.capture(raw, "<h[1-3]\\b[^>]*>(.*?)</h[1-3]>").map(Markup.plain)
            let name = titles[url.path] ?? heading ?? t("Chapter \(chapters.count + 1)", "Глава \(chapters.count + 1)")
            let html = Markup.document(raw, title: name)
            // HTML must have an .html MIME type. Keeping .xhtml would make WebKit parse
            // the reflow wrapper as strict XML and reject HTML void elements.
            let rendered = url.deletingLastPathComponent().appendingPathComponent("leaf-reader-\(UUID().uuidString).html")
            try html.write(to: rendered, atomically: true, encoding: .utf8)
            chapters.append(Chapter(id: chapters.count, title: name, file: String(rendered.path.dropFirst(content.path.count + 1)), weight: max(1, Markup.plain(raw).count), sourceFile: String(url.path.dropFirst(content.path.count + 1))))
        }
        guard !chapters.isEmpty else { throw ReaderError.invalid(t("EPUB has no readable chapters. Fixed-layout, scripted and encrypted EPUBs are not supported.", "EPUB не содержит доступных глав. Книги с фиксированным макетом, скриптами или шифрованием не поддерживаются.")) }
        let coverID = package.all("meta").first { $0.attributes["name"] == "cover" }?.attributes["content"]
        let cover = (coverID.flatMap { items[$0] }) ?? items.values.first { ($0.attributes["properties"] ?? "").contains("cover-image") }
        let coverPath: String? = cover?.attributes["href"].flatMap { try? safeURL($0, relativeTo: base, root: content) }.map { String($0.path.dropFirst(content.path.count + 1)) }
        return PreparedBook(title: title, author: author, chapters: chapters, coverName: coverPath)
    }
    static func safeURL(_ href: String, relativeTo base: URL, root: URL) throws -> URL {
        let path = href.components(separatedBy: "#")[0].removingPercentEncoding ?? href
        guard !path.contains(":"), !path.hasPrefix("/"), !path.contains("\\"), !path.contains("\0") else { throw ReaderError.archive("Invalid resource path") }
        let result = base.appendingPathComponent(path).standardizedFileURL
        guard result.path.hasPrefix(root.standardizedFileURL.path + "/") else { throw ReaderError.archive("Resource outside book") }
        return result
    }
}

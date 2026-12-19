import Foundation

final class XMLNodeValue {
    enum Piece { case text(String), child(XMLNodeValue) }
    let name: String
    var attributes: [String: String]
    var text = ""
    var children: [XMLNodeValue] = []
    var pieces: [Piece] = []
    weak var parent: XMLNodeValue?
    init(_ name: String, _ attributes: [String: String] = [:]) { self.name = name.components(separatedBy: ":").last ?? name; self.attributes = attributes }
    var content: String { pieces.map { switch $0 { case .text(let s): return s; case .child(let n): return n.content } }.joined() }
    func first(_ name: String) -> XMLNodeValue? { children.first { $0.name == name } }
    func all(_ name: String) -> [XMLNodeValue] { children.flatMap { ($0.name == name ? [$0] : []) + $0.all(name) } }
}

final class XMLTree: NSObject, XMLParserDelegate {
    let root = XMLNodeValue("root")
    private var current: XMLNodeValue!
    static func parse(_ data: Data) throws -> XMLNodeValue {
        guard data.range(of: Data("<!ENTITY".utf8)) == nil else { throw ReaderError.invalid(t("XML entity definitions are not supported.", "Определения XML-сущностей не поддерживаются.")) }
        let tree = XMLTree(); tree.current = tree.root
        let parser = XMLParser(data: data)
        parser.shouldResolveExternalEntities = false
        parser.delegate = tree
        guard parser.parse() else { throw ReaderError.invalid(t("Invalid XML document: ", "Некорректный XML: ") + (parser.parserError?.localizedDescription ?? "")) }
        return tree.root
    }
    func parser(_ parser: XMLParser, didStartElement elementName: String, namespaceURI: String?, qualifiedName qName: String?, attributes attributeDict: [String: String]) {
        let child = XMLNodeValue(elementName, attributeDict); child.parent = current
        current.children.append(child); current.pieces.append(.child(child)); current = child
    }
    func parser(_ parser: XMLParser, foundCharacters string: String) { current.text += string; current.pieces.append(.text(string)) }
    func parser(_ parser: XMLParser, foundCDATA CDATABlock: Data) { let s = String(decoding: CDATABlock, as: UTF8.self); current.text += s; current.pieces.append(.text(s)) }
    func parser(_ parser: XMLParser, didEndElement elementName: String, namespaceURI: String?, qualifiedName qName: String?) { current = current.parent ?? root }
}

enum Markup {
    static func escape(_ text: String) -> String { text.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;").replacingOccurrences(of: ">", with: "&gt;").replacingOccurrences(of: "\"", with: "&quot;") }
    static func replace(_ source: String, _ pattern: String, _ template: String) -> String {
        guard let regex = try? NSRegularExpression(pattern: pattern, options: [.caseInsensitive, .dotMatchesLineSeparators]) else { return source }
        return regex.stringByReplacingMatches(in: source, range: NSRange(source.startIndex..., in: source), withTemplate: template)
    }
    static func capture(_ source: String, _ pattern: String) -> String? {
        guard let re = try? NSRegularExpression(pattern: pattern, options: [.caseInsensitive, .dotMatchesLineSeparators]), let m = re.firstMatch(in: source, range: NSRange(source.startIndex..., in: source)), m.numberOfRanges > 1, let range = Range(m.range(at: 1), in: source) else { return nil }
        return String(source[range])
    }
    static func plain(_ html: String) -> String {
        var text = replace(html, "<(script|style)\\b[^>]*>.*?</\\1\\s*>", "")
        text = replace(text, "<[^>]+>", " ")
        for (a, b) in [("&nbsp;", " "), ("&lt;", "<"), ("&gt;", ">"), ("&quot;", "\""), ("&apos;", "'"), ("&amp;", "&")] { text = text.replacingOccurrences(of: a, with: b) }
        return replace(text, "\\s+", " ").trimmingCharacters(in: .whitespacesAndNewlines)
    }
    static func document(_ raw: String, title: String) -> String {
        var body = capture(raw, "<body\\b[^>]*>(.*?)</body\\s*>") ?? raw
        body = replace(body, "<(script|style|iframe|object|embed|form)\\b[^>]*>.*?</\\1\\s*>", "")
        body = replace(body, "</?(?:html|head|body)\\b[^>]*>|<(?:meta|base|link|script|iframe|embed)\\b[^>]*>", "")
        // The policy also blocks inline event handlers and remote styles/images in imported documents.
        return """
        <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file: data:; style-src 'unsafe-inline' file:; font-src file: data:; script-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">
        <title>\(escape(title))</title></head><body><main id="book">\(body)</main></body></html>
        """
    }
    static func decode(_ data: Data) throws -> String {
        if let utf = String(data: data, encoding: .utf8) { return utf }
        if data.starts(with: [0xff, 0xfe]) || data.starts(with: [0xfe, 0xff]), let text = String(data: data, encoding: .utf16) { return text }
        for encoding in [String.Encoding.windowsCP1251, .windowsCP1252, .isoLatin1] { if let text = String(data: data, encoding: encoding) { return text } }
        throw ReaderError.invalid(t("Cannot determine text encoding.", "Не удалось определить кодировку текста."))
    }
    static func paragraphs(_ text: String) -> String {
        text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n").components(separatedBy: "\n\n").filter { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }.map { "<p>" + escape($0).replacingOccurrences(of: "\n", with: "<br>") + "</p>" }.joined(separator: "\n")
    }
    static func markdown(_ source: String) -> String {
        var result: [String] = [], paragraph: [String] = [], code: [String] = [], inCode = false, list: String?
        func inline(_ line: String) -> String {
            var value = escape(line)
            value = replace(value, "`([^`]+)`", "<code>$1</code>")
            value = replace(value, "\\*\\*(.+?)\\*\\*", "<strong>$1</strong>")
            value = replace(value, "\\*(.+?)\\*", "<em>$1</em>")
            value = replace(value, "\\[([^\\]]+)\\]\\(([^ )]+)\\)", "<a href=\"$2\">$1</a>")
            return value
        }
        func flush() { if !paragraph.isEmpty { result.append("<p>" + paragraph.map(inline).joined(separator: " ") + "</p>"); paragraph = [] } }
        func closeList() { if let l = list { result.append("</\(l)>"); list = nil } }
        for line in source.components(separatedBy: .newlines) {
            if line.hasPrefix("```") { flush(); closeList(); if inCode { result.append("<pre><code>" + escape(code.joined(separator: "\n")) + "</code></pre>"); code = [] }; inCode.toggle(); continue }
            if inCode { code.append(line); continue }
            if line.trimmingCharacters(in: .whitespaces).isEmpty { flush(); closeList(); continue }
            let hashes = line.prefix { $0 == "#" }.count
            if (1...6).contains(hashes), line.dropFirst(hashes).hasPrefix(" ") { flush(); closeList(); result.append("<h\(hashes)>\(inline(String(line.dropFirst(hashes + 1))))</h\(hashes)>"); continue }
            if line.hasPrefix("> ") { flush(); closeList(); result.append("<blockquote>\(inline(String(line.dropFirst(2))))</blockquote>"); continue }
            let isBullet = line.hasPrefix("- ") || line.hasPrefix("* ")
            let numbered = capture(line, "^\\d+\\.\\s+(.+)$")
            if isBullet || numbered != nil {
                flush(); let kind = isBullet ? "ul" : "ol"
                if list != kind { closeList(); list = kind; result.append("<\(kind)>") }
                result.append("<li>\(inline(numbered ?? String(line.dropFirst(2))))</li>"); continue
            }
            closeList(); paragraph.append(line)
        }
        flush(); closeList(); if !code.isEmpty { result.append("<pre><code>\(escape(code.joined(separator: "\n"))))</code></pre>") }
        return result.joined(separator: "\n")
    }
}

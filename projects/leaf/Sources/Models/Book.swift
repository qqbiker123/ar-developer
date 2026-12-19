import Foundation

enum BookFormat: String, Codable, CaseIterable, Sendable {
    case pdf, epub, fb2, txt, rtf, html, docx, md, cbz, odt, doc
    static func detect(_ url: URL) throws -> BookFormat {
        let ext = url.pathExtension.lowercased()
        let aliases = ["htm": "html", "markdown": "md"]
        guard let format = Self(rawValue: aliases[ext] ?? ext) else {
            throw ReaderError.unsupported(ext)
        }
        return format
    }
    static let extensions = allCases.map(\.rawValue) + ["htm", "markdown"]
    var isPDF: Bool { self == .pdf }
}

struct ReadingLocation: Codable, Equatable, Sendable {
    var chapter = 0
    var fraction = 0.0
    var textOffset = 0
    var page = 0
    var pdfX = 0.0
    var pdfY = 0.0
    var progress = 0.0
    var anchorY: Double? = nil
}

struct Book: Identifiable, Codable, Sendable {
    var id: UUID
    var title: String
    var author: String
    var format: BookFormat
    var fileName: String
    var importedAt = Date()
    var lastOpened: Date?
    var isFavorite = false
    var location = ReadingLocation()
    var coverName: String?
    var sourceSize: Int64 = 0
    var fingerprint: String = ""
}

struct Chapter: Identifiable, Codable, Hashable, Sendable {
    var id: Int
    var title: String
    var file: String
    var anchor: String? = nil
    var weight: Int = 1
    var sourceFile: String? = nil
}

struct PreparedBook: Codable, Sendable {
    var title: String
    var author: String
    var chapters: [Chapter]
    var coverName: String?
    var version = 3
}

struct BookMark: Identifiable, Codable, Sendable {
    var id = UUID()
    var bookID: UUID
    var location: ReadingLocation
    var title: String
    var createdAt = Date()
}

struct BookNote: Identifiable, Codable, Sendable {
    var id = UUID()
    var bookID: UUID
    var chapter: Int
    var start: Int
    var end: Int
    var quote: String
    var text: String
    var page: Int? = nil
    var bounds: [Double]? = nil
    var createdAt = Date()
}

struct LibrarySnapshot: Codable, Sendable {
    var books: [Book] = []
    var bookmarks: [BookMark] = []
    var notes: [BookNote] = []
    var lastBookID: UUID?
    var schema = 1
}

struct SearchMatch: Identifiable, Sendable {
    var id = UUID()
    var chapter: Int
    var title: String
    var excerpt: String
    var offset: Int
    var occurrence: Int = 0
}

enum ReaderError: LocalizedError {
    case unsupported(String), invalid(String), drm, tooLarge, archive(String)
    var errorDescription: String? {
        switch self {
        case .unsupported(let ext): return t("The .\(ext.uppercased()) format is not supported. Convert it locally to EPUB or PDF first. DRM-protected books cannot be opened.", "Формат .\(ext.uppercased()) не поддерживается. Сначала преобразуйте книгу локально в EPUB или PDF. Книги с DRM не открываются.")
        case .invalid(let reason): return reason
        case .drm: return t("This book contains DRM or encrypted content. Leaf Reader cannot remove protection. Use a DRM-free copy.", "Книга содержит DRM или зашифрованные данные. Leaf Reader не снимает защиту. Используйте копию без DRM.")
        case .tooLarge: return t("This text or archive exceeds the safety limit (128 MB per entry, 512 MB unpacked). Large PDFs can be opened directly.", "Текст или архив превышает безопасный лимит (128 МБ на файл, 512 МБ после распаковки). Большие PDF открываются напрямую.")
        case .archive(let reason): return t("Cannot read archive: ", "Не удалось прочитать архив: ") + reason
        }
    }
}

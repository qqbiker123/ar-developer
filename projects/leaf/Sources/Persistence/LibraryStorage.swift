import Foundation

struct LibraryPaths: Sendable {
    let root: URL
    init(root: URL? = nil) {
        self.root = root ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Leaf Reader", isDirectory: true)
    }
    var database: URL { root.appendingPathComponent("library.json") }
    var backup: URL { root.appendingPathComponent("library.backup.json") }
    var books: URL { root.appendingPathComponent("Books", isDirectory: true) }
    func folder(_ id: UUID) -> URL { books.appendingPathComponent(id.uuidString, isDirectory: true) }
    func source(_ book: Book) -> URL { folder(book.id).appendingPathComponent(book.fileName) }
    func content(_ id: UUID) -> URL { folder(id).appendingPathComponent("Content", isDirectory: true) }
    func prepared(_ id: UUID) -> URL { content(id).appendingPathComponent("manifest.json") }
    func ensure() throws { try FileManager.default.createDirectory(at: books, withIntermediateDirectories: true) }
}

actor LibraryWriter {
    let paths: LibraryPaths
    private var savedRevision = 0
    init(paths: LibraryPaths) { self.paths = paths }
    func save(_ snapshot: LibrarySnapshot, revision: Int) throws {
        guard revision >= savedRevision else { return }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        let data = try encoder.encode(snapshot)
        if FileManager.default.fileExists(atPath: paths.database.path), let previous = try? Data(contentsOf: paths.database) {
            try previous.write(to: paths.backup, options: .atomic)
        }
        try data.write(to: paths.database, options: .atomic)
        savedRevision = revision
    }
    nonisolated static func read(_ paths: LibraryPaths) throws -> LibrarySnapshot {
        for url in [paths.database, paths.backup] where FileManager.default.fileExists(atPath: url.path) {
            if let data = try? Data(contentsOf: url), let result = try? JSONDecoder().decode(LibrarySnapshot.self, from: data) { return result }
        }
        if FileManager.default.fileExists(atPath: paths.database.path) {
            throw ReaderError.invalid(t("The library index is damaged. Your book files are still in Application Support/Leaf Reader/Books. Restore library.backup.json or reimport those files.", "Индекс библиотеки повреждён. Книги сохранены в Application Support/Leaf Reader/Books. Восстановите library.backup.json или повторно импортируйте файлы."))
        }
        return LibrarySnapshot()
    }
}

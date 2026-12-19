import SwiftUI
import UniformTypeIdentifiers

@MainActor final class LibraryStore: ObservableObject {
    static let shared = LibraryStore()
    let paths: LibraryPaths
    private let writer: LibraryWriter
    @Published private(set) var snapshot: LibrarySnapshot
    @Published var isImporting = false
    @Published var importStatus = ""
    @Published var error: String?
    @Published var requestedBook: UUID?
    var presentLibrary: (() -> Void)?
    private var saveTask: Task<Void, Never>?
    private var revision = 0
    private var pendingImports: [([URL], Bool)] = []

    init(paths: LibraryPaths = LibraryPaths()) {
        self.paths = paths; writer = LibraryWriter(paths: paths)
        do { try paths.ensure(); snapshot = try LibraryWriter.read(paths) }
        catch { snapshot = LibrarySnapshot(); self.error = error.localizedDescription }
    }
    var books: [Book] { snapshot.books }
    func book(_ id: UUID) -> Book? { books.first { $0.id == id } }
    func mutateBook(_ id: UUID, _ change: (inout Book) -> Void) {
        guard let i = snapshot.books.firstIndex(where: { $0.id == id }) else { return }
        change(&snapshot.books[i]); scheduleSave()
    }
    func opened(_ id: UUID) { mutateBook(id) { $0.lastOpened = Date() }; snapshot.lastBookID = id; scheduleSave() }
    func updateLocation(_ id: UUID, _ location: ReadingLocation) { mutateBook(id) { $0.location = location } }
    func toggleFavorite(_ id: UUID) { mutateBook(id) { $0.isFavorite.toggle() } }
    func rename(_ id: UUID, title: String, author: String) { mutateBook(id) { $0.title = title; $0.author = author } }
    func remove(_ id: UUID) {
        snapshot.books.removeAll { $0.id == id }; snapshot.bookmarks.removeAll { $0.bookID == id }; snapshot.notes.removeAll { $0.bookID == id }
        if snapshot.lastBookID == id { snapshot.lastBookID = nil }
        // Move to Trash, so imported originals remain recoverable.
        do { if FileManager.default.fileExists(atPath: paths.folder(id).path) { try FileManager.default.trashItem(at: paths.folder(id), resultingItemURL: nil) } }
        catch { self.error = error.localizedDescription }
        scheduleSave()
    }
    func addBookmark(_ mark: BookMark) { snapshot.bookmarks.append(mark); scheduleSave() }
    func deleteBookmark(_ id: UUID) { snapshot.bookmarks.removeAll { $0.id == id }; scheduleSave() }
    func addNote(_ note: BookNote) { snapshot.notes.append(note); scheduleSave() }
    func editNote(_ id: UUID, text: String) { if let i = snapshot.notes.firstIndex(where: { $0.id == id }) { snapshot.notes[i].text = text; scheduleSave() } }
    func deleteNote(_ id: UUID) { snapshot.notes.removeAll { $0.id == id }; scheduleSave() }
    func scheduleSave() {
        revision += 1; saveTask?.cancel()
        saveTask = Task { [weak self] in
            do { try await Task.sleep(for: .milliseconds(350)) } catch { return }
            await self?.flush()
        }
    }
    func flush() async {
        do { try await writer.save(snapshot, revision: revision) }
        catch { self.error = error.localizedDescription }
    }
    func chooseBooks() {
        let panel = NSOpenPanel(); panel.allowsMultipleSelection = true; panel.canChooseDirectories = false
        // Keep unsupported files selectable so the app can explain the limitation.
        panel.title = t("Add books to Leaf Reader", "Добавить книги в Leaf Reader")
        panel.prompt = t("Add books", "Добавить")
        panel.begin { [weak self] response in if response == .OK { self?.importURLs(panel.urls) } }
    }
    func importURLs(_ urls: [URL], openWhenDone: Bool = false) {
        guard !urls.isEmpty else { return }
        pendingImports.append((urls, openWhenDone))
        guard !isImporting else { return }; isImporting = true
        Task {
            var errors: [String] = []
            while !pendingImports.isEmpty {
                let (batch, shouldOpen) = pendingImports.removeFirst()
                for (index, url) in batch.enumerated() {
                    importStatus = t("Adding \(index + 1) of \(batch.count) · \(url.lastPathComponent)", "Добавление \(index + 1) из \(batch.count) · \(url.lastPathComponent)")
                    let paths = paths, existing = books
                    do {
                        let imported = try await Task.detached(priority: .userInitiated) { try DocumentImporter.importBook(url, paths: paths, existing: existing) }.value
                        if !snapshot.books.contains(where: { $0.id == imported.id }) { snapshot.books.append(imported); scheduleSave() }
                        if shouldOpen { requestedBook = imported.id }
                    } catch { errors.append(url.lastPathComponent + "\n" + error.localizedDescription) }
                }
            }
            isImporting = false; importStatus = ""; await flush()
            if !errors.isEmpty { error = errors.joined(separator: "\n\n") }
        }
    }
    func addGuide() {
        guard let url = Bundle.main.url(forResource: "Welcome", withExtension: "epub") else { return }
        importURLs([url], openWhenDone: true)
    }
}

extension Notification.Name {
    static let leafFind = Notification.Name("leaf.find")
    static let leafGoToPage = Notification.Name("leaf.goToPage")
    static let leafBookmark = Notification.Name("leaf.bookmark")
    static let leafNext = Notification.Name("leaf.next")
    static let leafPrevious = Notification.Name("leaf.previous")
    static let leafZoomIn = Notification.Name("leaf.zoomIn")
    static let leafZoomOut = Notification.Name("leaf.zoomOut")
}

@MainActor enum ReaderRegistry {
    static var captures: [UUID: () async -> Void] = [:]
    static func flushAll() async { for capture in Array(captures.values) { await capture() } }
}

import SwiftUI
import UniformTypeIdentifiers

enum LibrarySection: String, CaseIterable, Identifiable {
    case all, recent, favorites, finished
    var id: String { rawValue }
    var title: String { switch self { case .all: return t("All books", "Все книги"); case .recent: return t("Recently opened", "Недавние"); case .favorites: return t("Favorites", "Избранное"); case .finished: return t("Finished", "Прочитано") } }
    var icon: String { switch self { case .all: return "books.vertical"; case .recent: return "clock"; case .favorites: return "heart"; case .finished: return "checkmark.circle" } }
}

struct LibraryView: View {
    @EnvironmentObject var store: LibraryStore
    @EnvironmentObject var settings: AppSettings
    @Environment(\.openWindow) private var openWindow
    @State private var section = LibrarySection.all
    @State private var query = ""
    @AppStorage("libraryListView") private var listView = false
    @AppStorage("librarySort") private var sort = "added"
    @State private var dropTargeted = false
    @State private var deleting: Book?
    @State private var editing: Book?
    @State private var didRestore = false

    private var filtered: [Book] {
        let books = store.books.filter { book in
            let matches = query.isEmpty || book.title.localizedCaseInsensitiveContains(query) || book.author.localizedCaseInsensitiveContains(query)
            switch section { case .all: return matches; case .recent: return matches && book.lastOpened != nil; case .favorites: return matches && book.isFavorite; case .finished: return matches && book.location.progress >= 0.99 }
        }
        return books.sorted { a,b in
            if section == .recent || sort == "recent" { return (a.lastOpened ?? .distantPast) > (b.lastOpened ?? .distantPast) }
            if sort == "title" { return a.title.localizedStandardCompare(b.title) == .orderedAscending }
            if sort == "author" { return a.author.localizedStandardCompare(b.author) == .orderedAscending }
            return a.importedAt > b.importedAt
        }
    }
    private var continuing: [Book] { store.books.filter { $0.lastOpened != nil && $0.location.progress < 0.99 }.sorted { $0.lastOpened! > $1.lastOpened! } }
    var body: some View {
        NavigationSplitView {
            VStack(alignment: .leading, spacing: 24) {
                HStack(spacing: 10) { LeafBrand(size: 32); Text("Leaf Reader").font(.system(size: 18, weight: .semibold, design: .serif)) }.padding(.top, 16).padding(.horizontal, 20)
                VStack(spacing: 5) {
                    ForEach(LibrarySection.allCases) { item in
                        Button { section = item } label: {
                            HStack(spacing: 12) { Image(systemName: item.icon).frame(width: 20); Text(item.title); Spacer(); if item == .all { Text("\(store.books.count)").font(.caption).foregroundStyle(.secondary) } }
                            .padding(.horizontal, 14).padding(.vertical, 11).contentShape(Rectangle())
                        }.buttonStyle(.plain).background(section == item ? Color.accentColor.opacity(0.12) : .clear, in: RoundedRectangle(cornerRadius: 9)).foregroundStyle(section == item ? Color.accentColor : .primary)
                    }
                }.padding(.horizontal, 12)
                Spacer()
                VStack(alignment: .leading, spacing: 10) {
                    Text(t("A little room for reading.", "Немного места для чтения.")).font(.system(size: 19, weight: .regular, design: .serif)).foregroundStyle(.secondary)
                    Text(t("Your books. Your pace.\nAlways offline.", "Ваши книги. Ваш ритм.\nВсегда офлайн.")).font(.caption).lineSpacing(4).foregroundStyle(.tertiary)
                }.padding(22)
                Button { store.chooseBooks() } label: { Label(t("Add books", "Добавить книги"), systemImage: "plus").frame(maxWidth: .infinity) }.buttonStyle(.borderedProminent).controlSize(.large).padding([.horizontal,.bottom], 16)
            }.navigationSplitViewColumnWidth(min: 205, ideal: 225, max: 260)
        } detail: {
            ScrollView {
                VStack(alignment: .leading, spacing: 30) {
                    HStack(alignment: .bottom) {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(section.title).font(.system(size: 34, weight: .semibold, design: .serif))
                            Text(t("Good stories deserve a quiet place.", "Хорошим историям нужно тихое место.")).font(.subheadline).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Picker(t("View", "Вид"), selection: $listView) { Image(systemName: "square.grid.2x2").tag(false); Image(systemName: "list.bullet").tag(true) }.labelsHidden().pickerStyle(.segmented).frame(width: 86).accessibilityLabel(t("Library view", "Вид библиотеки"))
                    }
                    if store.isImporting { HStack { ProgressView().controlSize(.small); Text(store.importStatus).font(.callout); Spacer() }.padding(15).background(.quaternary, in: RoundedRectangle(cornerRadius: 10)) }
                    if section == .all && query.isEmpty, let book = continuing.first {
                        VStack(alignment: .leading, spacing: 14) {
                            Text(t("CONTINUE READING", "ПРОДОЛЖИТЬ ЧТЕНИЕ")).font(.system(size: 10, weight: .semibold)).tracking(2).foregroundStyle(.secondary)
                            HStack(spacing: 24) {
                                BookCover(book: book, paths: store.paths).frame(width: 88, height: 128).shadow(color:.black.opacity(0.15),radius:8,y:5)
                                VStack(alignment: .leading, spacing: 10) {
                                    Text(book.title).font(.system(size: 24,weight:.medium,design:.serif)).lineLimit(2)
                                    Text(book.author.isEmpty ? book.format.rawValue.uppercased() : book.author).foregroundStyle(.secondary)
                                    ProgressView(value: book.location.progress).frame(maxWidth: 280).tint(.accentColor)
                                    Text(t("\(Int(book.location.progress * 100))% read", "Прочитано \(Int(book.location.progress * 100))%")).font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Button { open(book) } label: { Label(t("Read", "Читать"), systemImage: "arrow.right").labelStyle(.titleAndIcon) }.buttonStyle(.borderedProminent).controlSize(.large)
                            }.padding(24).background(Color.accentColor.opacity(0.065), in: RoundedRectangle(cornerRadius: 16))
                        }
                    }
                    if store.books.isEmpty { emptyLibrary }
                    else if filtered.isEmpty { ContentUnavailableView.search(text: query) }
                    else {
                        HStack { Text(t("\(filtered.count) books", "Книг: \(filtered.count)")).font(.subheadline).foregroundStyle(.secondary); Spacer(); Picker(t("Sort", "Сортировка"), selection: $sort) { Text(t("Date added", "Дата добавления")).tag("added"); Text(t("Last opened", "Последнее чтение")).tag("recent"); Text(t("Title", "Название")).tag("title"); Text(t("Author", "Автор")).tag("author") }.labelsHidden().frame(width: 165) }
                        if listView { LazyVStack(spacing: 0) { ForEach(filtered) { book in row(book).contextMenu { bookMenu(book) }; Divider() } } }
                        else { LazyVGrid(columns: [GridItem(.adaptive(minimum: 145, maximum: 185), spacing: 30, alignment: .top)], alignment: .leading, spacing: 32) { ForEach(filtered) { book in card(book).contextMenu { bookMenu(book) } } } }
                    }
                }.padding(34).frame(maxWidth: 1300, alignment: .leading).frame(maxWidth: .infinity)
            }.background(Color(nsColor: .textBackgroundColor).opacity(0.5))
            .overlay { if dropTargeted { RoundedRectangle(cornerRadius: 18).fill(Color.accentColor.opacity(0.12)).overlay { Label(t("Drop books to add them", "Отпустите, чтобы добавить книги"), systemImage: "plus.circle.fill").font(.title2).padding(25).background(.regularMaterial,in:RoundedRectangle(cornerRadius:14)) }.padding(12).allowsHitTesting(false) } }
        }
        .searchable(text: $query, prompt: t("Search title or author", "Название или автор"))
        .toolbar { ToolbarItem { Button { store.chooseBooks() } label: { Label(t("Add books", "Добавить книги"),systemImage:"plus") }.help(t("Add books · ⌘O", "Добавить книги · ⌘O")) } }
        .onDrop(of: [.fileURL], isTargeted: $dropTargeted) { providers in
            for provider in providers { _ = provider.loadObject(ofClass: URL.self) { url,_ in if let url { Task { @MainActor in store.importURLs([url]) } } } }; return !providers.isEmpty
        }
        .onChange(of: store.requestedBook) { _, id in if let id { openWindow(id: "reader", value: id); store.requestedBook = nil } }
        .onAppear { store.presentLibrary = { openWindow(id:"library") }; if let id=store.requestedBook {openWindow(id:"reader",value:id);store.requestedBook=nil} }
        .task {
            guard !didRestore else { return }; didRestore = true
            try? await Task.sleep(for: .milliseconds(300))
            if settings.restoreLastBook && !store.isImporting, let id = store.snapshot.lastBookID, store.book(id) != nil { openWindow(id: "reader", value: id) }
        }
        .alert(t("Could not complete the operation", "Не удалось завершить операцию"), isPresented: Binding(get: { store.error != nil }, set: { if !$0 { store.error = nil } })) { Button(t("OK", "Понятно")) { store.error = nil } } message: { Text(store.error ?? "") }
        .confirmationDialog(t("Remove this book from the library?", "Удалить книгу из библиотеки?"), isPresented: Binding(get:{deleting != nil},set:{if !$0 {deleting=nil}}), titleVisibility: .visible) { Button(t("Move to Trash", "Переместить в Корзину"),role:.destructive) { if let deleting { store.remove(deleting.id) }; deleting=nil }; Button(t("Cancel","Отмена"),role:.cancel) {deleting=nil} } message: { Text(t("The imported copy, bookmarks and notes will be removed. Your source file stays where it is.", "Импортированная копия, закладки и заметки будут удалены. Исходный файл останется на месте.")) }
        .sheet(item: $editing) { book in BookMetadataEditor(book: book) { title,author in store.rename(book.id,title:title,author:author) } }
        .id(settings.language)
    }
    private var emptyLibrary: some View {
        VStack(spacing: 20) {
            Image(systemName: "book.closed").font(.system(size: 60,weight:.ultraLight)).foregroundStyle(Color.accentColor).padding(.bottom, 6)
            Text(t("Your next chapter starts here", "Здесь начинается новая глава")).font(.system(size:27,design:.serif))
            Text(t("Drop a book into this window or add one from your Mac.\nPDF, EPUB, FB2, TXT, DOCX and more.", "Перетащите книгу в окно или добавьте её с Mac.\nPDF, EPUB, FB2, TXT, DOCX и другие форматы.")).multilineTextAlignment(.center).foregroundStyle(.secondary).lineSpacing(5)
            HStack { Button(t("Add your first book", "Добавить первую книгу")) { store.chooseBooks() }.buttonStyle(.borderedProminent).controlSize(.large); Button(t("Read the guide", "Открыть руководство")) { store.addGuide() }.buttonStyle(.bordered).controlSize(.large) }
            Text(t("No account. No cloud. Just books.", "Без аккаунта и облака. Только книги.")).font(.caption).foregroundStyle(.tertiary)
        }.frame(maxWidth:.infinity).padding(.vertical,80)
    }
    private func open(_ book: Book) { openWindow(id:"reader", value:book.id) }
    private func card(_ book: Book) -> some View {
        VStack(alignment:.leading,spacing:10) {
            BookCover(book:book,paths:store.paths).aspectRatio(0.69,contentMode:.fit).shadow(color:.black.opacity(0.14),radius:9,y:5).overlay(alignment:.topTrailing) { if book.isFavorite { Image(systemName:"heart.fill").font(.caption).foregroundStyle(.white).padding(7).background(.black.opacity(0.25),in:Circle()).padding(8) } }
            Text(book.title).font(.system(size:14,weight:.medium)).lineLimit(2).frame(height:36,alignment:.topLeading)
            Text(book.author.isEmpty ? book.format.rawValue.uppercased() : book.author).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            if book.lastOpened != nil { ProgressView(value:book.location.progress).tint(.accentColor).scaleEffect(y:0.7) }
        }.contentShape(Rectangle()).onTapGesture(count:2) {open(book)}.accessibilityElement(children:.combine).accessibilityAction(named:t("Read","Читать")) {open(book)}.help(t("Double-click to read", "Двойной щелчок — читать"))
    }
    private func row(_ book: Book) -> some View {
        HStack(spacing:18) { BookCover(book:book,paths:store.paths).frame(width:42,height:60); VStack(alignment:.leading,spacing:5) {Text(book.title).font(.headline); Text(book.author.isEmpty ? book.format.rawValue.uppercased() : book.author).font(.caption).foregroundStyle(.secondary)}; Spacer(); if book.isFavorite {Image(systemName:"heart.fill").foregroundStyle(Color.accentColor)}; Text(book.format.rawValue.uppercased()).font(.caption).foregroundStyle(.tertiary).frame(width:55); Text("\(Int(book.location.progress * 100))%").font(.caption).monospacedDigit().foregroundStyle(.secondary).frame(width:40); Button {open(book)} label: {Image(systemName:"arrow.up.right")} .buttonStyle(.borderless).help(t("Read","Читать")) }.padding(.vertical,12).contentShape(Rectangle()).onTapGesture(count:2) {open(book)}
    }
    @ViewBuilder private func bookMenu(_ book: Book) -> some View {
        Button(t("Read", "Читать")) {open(book)}
        Button(book.isFavorite ? t("Remove from favorites","Убрать из избранного") : t("Add to favorites","В избранное")) {store.toggleFavorite(book.id)}
        Button(t("Edit title and author", "Изменить название и автора")) {editing=book}
        Button(t("Show imported file in Finder","Показать копию в Finder")) {NSWorkspace.shared.activateFileViewerSelecting([store.paths.source(book)])}
        Divider(); Button(t("Remove book…","Удалить книгу…"),role:.destructive) {deleting=book}
    }
}

struct BookMetadataEditor: View {
    @Environment(\.dismiss) var dismiss
    let book: Book; let save:(String,String)->Void
    @State private var title=""; @State private var author=""
    var body: some View { VStack(alignment:.leading,spacing:18) {Text(t("Book details","О книге")).font(.title2); TextField(t("Title","Название"),text:$title); TextField(t("Author","Автор"),text:$author); HStack {Spacer();Button(t("Cancel","Отмена")){dismiss()}.keyboardShortcut(.cancelAction);Button(t("Save","Сохранить")){save(title.trimmingCharacters(in:.whitespacesAndNewlines),author);dismiss()}.keyboardShortcut(.defaultAction).disabled(title.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)} }.textFieldStyle(.roundedBorder).padding(24).frame(width:420).onAppear{title=book.title;author=book.author} }
}

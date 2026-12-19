import SwiftUI

struct ReaderNavigationFooter: View {
    @ObservedObject var model: ReaderModel
    @EnvironmentObject var settings: AppSettings
    @Binding var showPageJump: Bool
    var showContents: () -> Void
    @State private var scrubProgress: Double?

    private var fixedPages: Bool { model.isPDF || model.isComic }
    private var unit: String { t("Page", "Страница") }

    var body: some View {
        VStack(spacing: 5) {
            ViewThatFits(in: .horizontal) {
                navigationRow(compact: false)
                navigationRow(compact: true)
            }
            HStack(spacing: 10) {
                Text(t("Book", "Книга")).font(.caption).foregroundStyle(.secondary)
                Slider(value: Binding(get: { scrubProgress ?? model.navigationProgress }, set: { scrubProgress = $0 }), in: 0...1) { editing in
                    if !editing, let target = scrubProgress { model.jumpToProgress(target); scrubProgress = nil }
                }
                .controlSize(.small)
                .disabled(model.loading || (!model.isPDF && model.chapters.isEmpty))
                .accessibilityLabel(t("Position in the entire book", "Положение во всей книге"))
                .help(t("Drag to move anywhere in the book", "Перетащите, чтобы перейти в любую часть книги"))
                Text("\(Int((scrubProgress ?? model.navigationProgress) * 100))%")
                    .font(.caption).monospacedDigit().foregroundStyle(.secondary).frame(width: 35, alignment: .trailing)
            }
        }
        .padding(.horizontal, 18).padding(.vertical, 8).frame(height: 80)
        .background(.regularMaterial)
        .overlay(alignment: .top) { Divider().opacity(0.5) }
        .popover(isPresented: $showPageJump) { PageNavigationPopover(model: model) }
        .accessibilityIdentifier("leaf.reader.navigation")
    }

    private func navigationRow(compact: Bool) -> some View {
        HStack(spacing: compact ? 8 : 12) {
            if fixedPages {
                Button(action: showContents) {
                    if compact { Image(systemName: "list.bullet") }
                    else { Label(t("Contents", "Оглавление"), systemImage: "list.bullet") }
                }.help(t("Open contents, bookmarks and notes", "Открыть оглавление, закладки и заметки"))
            } else {
                Menu {
                    Button(t("Open contents…", "Открыть оглавление…"), action: showContents)
                    Divider()
                    ForEach(model.chapters) { chapter in
                        Button { model.navigate(chapter: chapter.id) } label: {
                            if chapter.id == model.chapterIndex { Label("\(chapter.id + 1). \(chapter.title)", systemImage: "checkmark") }
                            else { Text("\(chapter.id + 1). \(chapter.title)") }
                        }
                    }
                } label: {
                    if compact { Image(systemName: "list.bullet") }
                    else { Text(t("Chapter \(model.chapterIndex + 1) of \(max(1, model.chapters.count))", "Глава \(model.chapterIndex + 1) из \(max(1, model.chapters.count))")).font(.caption) }
                }.menuStyle(.borderlessButton).fixedSize()
                .help(model.chapterTitle)
            }
            Spacer(minLength: 2)
            Button { model.step(-1) } label: { Image(systemName: "chevron.left").frame(width: 22, height: 25).contentShape(Rectangle()) }
                .disabled(!model.canGoBack).help(t("Previous page · ⌥←", "Назад · ⌥←"))
            Button { showPageJump = true } label: {
                VStack(spacing: 1) {
                    if model.navigationReady {
                        Text(t("\(unit) \(model.displayPage) of \(model.navigationPageCount)", "\(unit) \(model.displayPage) из \(model.navigationPageCount)"))
                            .font(.system(size: 12, weight: .medium)).monospacedDigit()
                        Text(t("in the whole book · ⌘G", "во всей книге · ⌘G"))
                            .font(.system(size: 9)).foregroundStyle(.secondary)
                    } else if model.pageIndexing {
                        Text(t("Counting pages…", "Считаем страницы…")).font(.caption)
                        Text("\(model.indexedChapters) / \(model.chapters.count)").font(.system(size:9)).foregroundStyle(.secondary)
                    } else if model.paginationFailure != nil {
                        Text(t("Page count unavailable", "Подсчёт недоступен")).font(.caption)
                        Text(t("Click to retry", "Нажмите для повтора")).font(.system(size:9)).foregroundStyle(.secondary)
                    } else { Text(t("Laying out…", "Разметка…")).font(.caption) }
                }.frame(minWidth: compact ? 110 : 140).contentShape(Rectangle())
            }.help(t("Click to enter a page number", "Нажмите, чтобы ввести номер страницы"))
            Button { model.step(1) } label: { Image(systemName: "chevron.right").frame(width: 22, height: 25).contentShape(Rectangle()) }
                .disabled(!model.canGoForward).help(t("Next page · ⌥→", "Вперёд · ⌥→"))
            Spacer(minLength: 2)
            Button { settings.preferences.paginated.toggle() } label: {
                if compact { Image(systemName: settings.preferences.paginated ? "book" : "scroll") }
                else { Label(settings.preferences.paginated ? t("Pages", "Страницы") : t("Scroll", "Прокрутка"), systemImage: settings.preferences.paginated ? "book" : "scroll").font(.caption) }
            }.help(t("Switch between pages and scrolling", "Переключить страницы и прокрутку"))
        }.buttonStyle(.plain)
    }
}

struct PageNavigationPopover: View {
    @ObservedObject var model: ReaderModel
    @Environment(\.dismiss) private var dismiss
    @State private var input = ""
    @FocusState private var fieldFocused: Bool
    private var fixedPages: Bool { model.isPDF || model.isComic }
    private var validPage: Int? {
        guard model.navigationReady, let number = Int(input.trimmingCharacters(in: .whitespaces)), number >= 1, number <= model.navigationPageCount else { return nil }
        return number
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(t("Go to a position", "Перейти к месту")).font(.system(size: 20, design: .serif))
            HStack(spacing: 10) {
                Text(t("Page", "Страница"))
                TextField("1", text: $input).textFieldStyle(.roundedBorder).frame(width: 75).monospacedDigit().focused($fieldFocused)
                    .accessibilityLabel(t("Page number", "Номер страницы"))
                    .disabled(!model.navigationReady)
                Text(model.navigationReady ? t("of \(model.navigationPageCount)", "из \(model.navigationPageCount)") : "…").foregroundStyle(.secondary)
            }
            if !fixedPages {
                Text(t("Page numbers run through the whole book. The total changes with the font and window size.", "Нумерация сквозная по всей книге. Число страниц меняется со шрифтом и размером окна."))
                    .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                if model.pageIndexing {ProgressView(t("Counting chapters: \(model.indexedChapters) of \(model.chapters.count)","Подсчёт глав: \(model.indexedChapters) из \(model.chapters.count)")).controlSize(.small)}
                if let error=model.paginationFailure {
                    Text(error).font(.caption).foregroundStyle(.secondary)
                    Button(t("Count pages again","Повторить подсчёт")){model.retryPagination()}
                }
            }
            HStack {
                Spacer()
                Button(t("Cancel", "Отмена")) { dismiss() }.keyboardShortcut(.cancelAction)
                Button(t("Go", "Перейти")) { if let page = validPage, model.goToPage(page) { dismiss() } }
                    .buttonStyle(.borderedProminent).keyboardShortcut(.defaultAction).disabled(validPage == nil)
            }
        }.padding(22).frame(width: 350)
        .onAppear { input = "\(model.displayPage)"; fieldFocused = true }
        .onChange(of:model.navigationReady){_,ready in if ready {input="\(model.displayPage)"}}
    }
}

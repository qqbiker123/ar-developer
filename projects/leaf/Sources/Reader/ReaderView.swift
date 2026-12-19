import SwiftUI
import PDFKit

struct ReaderWindowView:View {
    let bookID:UUID
    @StateObject private var model:ReaderModel
    @EnvironmentObject var settings:AppSettings
    @EnvironmentObject var store:LibraryStore
    @State private var sidebar:String?
    @State private var preferencesShown=false
    @State private var pageJumpShown=false
    @State private var controlsVisible=true
    @State private var hideTask:Task<Void,Never>?
    @State private var readerWindow:NSWindow?
    @State private var query=""
    @State private var noteText=""
    @State private var editingNote:BookNote?
    @State private var bookmarkToast=false
    init(bookID:UUID,store:LibraryStore){self.bookID=bookID;_model=StateObject(wrappedValue:ReaderModel(bookID:bookID,store:store))}
    private var title:String {model.book?.title ?? "Leaf Reader"}
    private var theme:ReadingTheme {settings.preferences.theme}
    var body:some View {
        HStack(spacing:0) {
            if let sidebar {inspector(sidebar).frame(width:290).background(.regularMaterial);Divider()}
            ZStack(alignment:.top) {
                theme.background
                if model.loading {ProgressView(t("Opening book…","Открываем книгу…")).frame(maxWidth:.infinity,maxHeight:.infinity)}
                else if let error=model.failure {ContentUnavailableView(t("Cannot open book","Не удалось открыть книгу"),systemImage:"exclamationmark.triangle",description:Text(error)).frame(maxHeight:.infinity)}
                else if model.isPDF {PDFReaderView(model:model,preferences:settings.preferences)}
                else {WebReaderView(model:model,preferences:settings.preferences)}
                VStack(spacing:0) {
                    controls.opacity(controlsVisible ? 1:0).allowsHitTesting(controlsVisible)
                    Spacer()
                    ReaderNavigationFooter(model:model,showPageJump:$pageJumpShown){toggleSidebar("contents")}
                }
                if !controlsVisible {Color.clear.frame(height:45).contentShape(Rectangle()).onHover{if $0 {showControls()}}}
                if bookmarkToast {Label(t("Bookmark saved","Закладка сохранена"),systemImage:"bookmark.fill").font(.callout).padding(14).background(.regularMaterial,in:Capsule()).padding(.top,80).transition(.opacity)}
            }.onContinuousHover {phase in if case .active = phase {showControls()} }
        }
        .foregroundStyle(theme.foreground)
        .preferredColorScheme(theme == .dark ? .dark:.light)
        .frame(minWidth:650,minHeight:480)
        .background(WindowAccessor{readerWindow=$0;$0.title=title})
        .navigationTitle(title)
        .task {await model.load();showControls()}
        .onDisappear {hideTask?.cancel();model.stopPagination();Task{await model.capture();ReaderRegistry.captures.removeValue(forKey:bookID)}}
        .onChange(of:store.books.map(\.id)){_,ids in if !ids.contains(bookID){readerWindow?.close()}}
        .onReceive(NotificationCenter.default.publisher(for:.leafFind)){_ in if readerWindow?.isKeyWindow==true {sidebar="search";showControls()}}
        .onReceive(NotificationCenter.default.publisher(for:.leafGoToPage)){_ in if readerWindow?.isKeyWindow==true {pageJumpShown=true;showControls()}}
        .onReceive(NotificationCenter.default.publisher(for:.leafBookmark)){_ in if readerWindow?.isKeyWindow==true {addBookmark()}}
        .onReceive(NotificationCenter.default.publisher(for:.leafNext)){_ in if readerWindow?.isKeyWindow==true {model.step(1)}}
        .onReceive(NotificationCenter.default.publisher(for:.leafPrevious)){_ in if readerWindow?.isKeyWindow==true {model.step(-1)}}
        .onReceive(NotificationCenter.default.publisher(for:.leafZoomIn)){_ in if readerWindow?.isKeyWindow==true {model.zoom(0.1)}}
        .onReceive(NotificationCenter.default.publisher(for:.leafZoomOut)){_ in if readerWindow?.isKeyWindow==true {model.zoom(-0.1)}}
        .sheet(isPresented:$model.noteRequested) {
            VStack(alignment:.leading,spacing:16) {
                Text(t("Highlight & note","Выделение и заметка")).font(.title2)
                if let selection=model.selection {
                    Text(selection.quote).font(.system(size:16,design:.serif)).lineLimit(6).textSelection(.enabled).padding(14).frame(maxWidth:.infinity,alignment:.leading).background(.quaternary,in:RoundedRectangle(cornerRadius:10))
                    TextEditor(text:$noteText).font(.body).frame(height:110).border(.quaternary).overlay(alignment:.topLeading){if noteText.isEmpty {Text(t("Add a note (optional)","Добавьте заметку (необязательно)")).foregroundStyle(.tertiary).padding(6).allowsHitTesting(false)}}
                    HStack{Spacer();Button(t("Cancel","Отмена")){model.noteRequested=false}.keyboardShortcut(.cancelAction);Button(t("Save highlight","Сохранить выделение")){model.addNote(text:noteText);noteText="";model.noteRequested=false;sidebar="notes"}.keyboardShortcut(.defaultAction)}
                } else {Text(t("Select some text in the book first, then choose Highlight & note.","Сначала выделите текст в книге, затем выберите «Выделить и добавить заметку»."));Button(t("OK","Понятно")){model.noteRequested=false}.keyboardShortcut(.defaultAction)}
            }.padding(24).frame(width:460)
        }
        .sheet(item:$editingNote) {note in NoteEditor(note:note){text in store.editNote(note.id,text:text);model.refreshNotes()} }
        .id(settings.language)
    }
    private var controls:some View {
        HStack(spacing:14) {
            Button {toggleSidebar("contents")} label:{Label(t("Contents","Оглавление"),systemImage:"sidebar.left").font(.callout)}.help(t("Contents, bookmarks and notes","Содержание, закладки и заметки"))
            VStack(alignment:.leading,spacing:3){Text(title).font(.system(size:13,weight:.medium)).lineLimit(1);Text(model.isPDF ? "PDF" : model.chapterTitle).font(.system(size:10)).foregroundStyle(.secondary).lineLimit(1)}
            Spacer(minLength:10)
            Button{toggleSidebar("search")}label:{Image(systemName:"magnifyingglass")}.help(t("Find in book · ⌘F","Поиск в книге · ⌘F"))
            Button{addBookmark()}label:{Image(systemName:"bookmark")}.help(t("Add bookmark · ⌘D","Добавить закладку · ⌘D"))
            Button{model.noteRequested=true;showControls()}label:{Image(systemName:"highlighter")}.help(t("Highlight selected text","Выделить выбранный текст"))
            Button{preferencesShown.toggle();showControls()}label:{Image(systemName:"textformat.size")}.help(t("Reading appearance","Оформление чтения")).popover(isPresented:$preferencesShown){ReadingPreferencesView(isPDF:model.isPDF).environmentObject(settings)}
            Menu {
                Button(model.book?.isFavorite==true ? t("Remove from favorites","Убрать из избранного"):t("Add to favorites","В избранное")){store.toggleFavorite(bookID)}
                Button(t("Show file in Finder","Показать файл в Finder")){if let book=model.book{NSWorkspace.shared.activateFileViewerSelecting([store.paths.source(book)])}}
                Button(t("Full screen","Полный экран")){readerWindow?.toggleFullScreen(nil)}.keyboardShortcut("f",modifiers:[.control,.command])
            } label:{Image(systemName:"ellipsis.circle")}.menuStyle(.borderlessButton).fixedSize()
        }.buttonStyle(.plain).font(.system(size:15)).padding(.horizontal,22).frame(height:64).background(.regularMaterial).overlay(alignment:.bottom){Divider().opacity(0.5)}
    }
    private func toggleSidebar(_ value:String){withAnimation(.easeInOut(duration:0.18)){sidebar=sidebar==value ? nil:value};showControls()}
    private func showControls(){
        withAnimation(.easeOut(duration:0.18)){controlsVisible=true};hideTask?.cancel()
        guard settings.preferences.hideControls else{return}
        hideTask=Task{do{try await Task.sleep(for:.seconds(3))}catch{return};if sidebar==nil && !preferencesShown && !pageJumpShown && !model.noteRequested {withAnimation(.easeOut(duration:0.35)){controlsVisible=false}}}
    }
    private func addBookmark(){Task{await model.bookmark();withAnimation{bookmarkToast=true};try? await Task.sleep(for:.seconds(2));withAnimation{bookmarkToast=false}}}
    private func inspector(_ tab:String)->some View {
        VStack(spacing:0) {
            HStack {Text(t("Notebook","Навигация")).font(.headline);Spacer();Button{sidebar=nil;showControls()}label:{Image(systemName:"xmark")}.buttonStyle(.plain)}.padding(18)
            Picker("",selection:Binding(get:{tab},set:{sidebar=$0})){Image(systemName:"list.bullet").tag("contents");Image(systemName:"bookmark").tag("bookmarks");Image(systemName:"note.text").tag("notes");Image(systemName:"magnifyingglass").tag("search")}.pickerStyle(.segmented).padding(.horizontal,14).padding(.bottom,14)
            Divider()
            ScrollView {
                LazyVStack(alignment:.leading,spacing:8) {
                    switch tab {
                    case "bookmarks": bookmarks
                    case "notes": notes
                    case "search": searchPanel
                    default: contents
                    }
                }.padding(14)
            }
        }
    }
    @ViewBuilder private var contents:some View {
        Text(t("CONTENTS","СОДЕРЖАНИЕ")).font(.caption2).tracking(1.5).foregroundStyle(.secondary).padding(.bottom,8)
        if model.isPDF {
            if let root=model.pdfDocument?.outlineRoot {ForEach(0..<root.numberOfChildren,id:\.self){index in if let item=root.child(at:index){PDFOutlineRow(outline:item,depth:0){destination in model.pdfView?.go(to:destination)}}}}
            else {Text(t("This PDF has no table of contents. Use the page slider below.","В PDF нет оглавления. Используйте ползунок страниц внизу окна.")).foregroundStyle(.secondary).font(.callout)}
        } else {ForEach(model.chapters){chapter in Button{model.navigate(chapter:chapter.id)}label:{HStack(alignment:.top){Text(String(format:"%02d",chapter.id+1)).font(.caption).monospacedDigit().foregroundStyle(.tertiary).frame(width:24);Text(chapter.title).font(.callout).multilineTextAlignment(.leading);Spacer(minLength:0)}.padding(10).frame(maxWidth:.infinity,alignment:.leading).background(chapter.id==model.chapterIndex ? Color.accentColor.opacity(0.12):.clear,in:RoundedRectangle(cornerRadius:8))}.buttonStyle(.plain)}}
    }
    @ViewBuilder private var bookmarks:some View {
        let marks=store.snapshot.bookmarks.filter{$0.bookID==bookID}.sorted{$0.createdAt>$1.createdAt}
        Button{addBookmark()}label:{Label(t("Bookmark this position","Добавить закладку"),systemImage:"plus")}.padding(.bottom,10)
        if marks.isEmpty {Text(t("Your saved places will appear here.","Здесь появятся сохранённые места в книге.")).font(.callout).foregroundStyle(.secondary)}
        ForEach(marks){mark in Button{model.go(to:mark.location)}label:{VStack(alignment:.leading,spacing:6){Label(mark.title,systemImage:"bookmark.fill").font(.callout);Text("\(Int(mark.location.progress*100))% · \(mark.createdAt.formatted(date:.abbreviated,time:.omitted))").font(.caption).foregroundStyle(.secondary)}.padding(10).frame(maxWidth:.infinity,alignment:.leading)}.buttonStyle(.plain).contextMenu{Button(t("Delete bookmark","Удалить закладку"),role:.destructive){store.deleteBookmark(mark.id)}}}
    }
    @ViewBuilder private var notes:some View {
        let items=store.snapshot.notes.filter{$0.bookID==bookID}.sorted{$0.createdAt>$1.createdAt}
        Text(t("HIGHLIGHTS & NOTES","ВЫДЕЛЕНИЯ И ЗАМЕТКИ")).font(.caption2).tracking(1.2).foregroundStyle(.secondary).padding(.bottom,8)
        if items.isEmpty {Text(t("Select text, then use the highlighter button or the context menu.","Выделите текст и нажмите кнопку маркера или выберите пункт в контекстном меню.")).font(.callout).foregroundStyle(.secondary)}
        ForEach(items){note in VStack(alignment:.leading,spacing:9){Button{model.showNote(note)}label:{Text(note.quote).font(.system(size:14,design:.serif)).lineLimit(5).multilineTextAlignment(.leading).padding(.leading,10).overlay(alignment:.leading){Rectangle().fill(.yellow.opacity(0.7)).frame(width:3)}}.buttonStyle(.plain);if !note.text.isEmpty{Text(note.text).font(.callout).foregroundStyle(.secondary)};HStack{Text(note.createdAt.formatted(date:.abbreviated,time:.omitted)).font(.caption2).foregroundStyle(.tertiary);Spacer();Button(t("Edit","Изменить")){editingNote=note}.font(.caption).buttonStyle(.plain)}}.padding(12).background(.quaternary,in:RoundedRectangle(cornerRadius:8)).contextMenu{Button(t("Delete note","Удалить заметку"),role:.destructive){store.deleteNote(note.id);model.refreshNotes()}}}
    }
    private var searchPanel:some View {
        VStack(alignment:.leading,spacing:14) {
            TextField(t("Find in this book","Найти в книге"),text:$query).textFieldStyle(.roundedBorder).onChange(of:query){_,q in model.search(q)}
            if model.searching {ProgressView().controlSize(.small)}
            if !query.isEmpty {Text(t("\(model.searchCount) matches (first 100 shown)","Совпадений: \(model.searchCount) (первые 100)")).font(.caption).foregroundStyle(.secondary)}
            ForEach(model.searchResults){match in Button{
                if model.isPDF,model.pdfSearchMatches.indices.contains(match.offset){let found=model.pdfSearchMatches[match.offset];model.pdfView?.go(to:found);model.pdfView?.setCurrentSelection(found,animate:true)}
                else {model.pendingOccurrence=match.occurrence;model.navigate(chapter:match.chapter,query:query)}
            }label:{VStack(alignment:.leading,spacing:6){Text(match.title).font(.caption).foregroundStyle(Color.accentColor);Text(match.excerpt).font(.callout).lineLimit(4).multilineTextAlignment(.leading)}.frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,7)}.buttonStyle(.plain)}
            if query.count==1 {Text(t("Enter at least two characters.","Введите хотя бы два символа.")).font(.caption).foregroundStyle(.secondary)}
        }
    }
}

struct PDFOutlineRow:View {
    let outline:PDFOutline;let depth:Int;let go:(PDFDestination)->Void
    @State private var expanded=true
    var body:some View {
        VStack(alignment:.leading,spacing:5){
            HStack{if outline.numberOfChildren>0{Button{expanded.toggle()}label:{Image(systemName:expanded ? "chevron.down":"chevron.right").font(.caption2)}.buttonStyle(.plain)};Button{if let destination=outline.destination{go(destination)}}label:{Text(outline.label ?? "—").font(.callout).multilineTextAlignment(.leading).frame(maxWidth:.infinity,alignment:.leading)}.buttonStyle(.plain)}.padding(.vertical,6)
            if expanded && depth<5 {ForEach(0..<outline.numberOfChildren,id:\.self){i in if let child=outline.child(at:i){AnyView(PDFOutlineRow(outline:child,depth:depth+1,go:go)).padding(.leading,12)}}}
        }
    }
}

struct NoteEditor:View {
    @Environment(\.dismiss) var dismiss
    let note:BookNote;let save:(String)->Void
    @State private var text=""
    var body:some View{VStack(alignment:.leading,spacing:16){Text(t("Edit note","Изменить заметку")).font(.title2);Text(note.quote).lineLimit(5).font(.system(size:16,design:.serif));TextEditor(text:$text).frame(height:130).border(.quaternary);HStack{Spacer();Button(t("Cancel","Отмена")){dismiss()}.keyboardShortcut(.cancelAction);Button(t("Save","Сохранить")){save(text);dismiss()}.keyboardShortcut(.defaultAction)}}.padding(24).frame(width:450).onAppear{text=note.text}}
}

struct WindowAccessor:NSViewRepresentable {
    var callback:(NSWindow)->Void
    func makeNSView(context:Context)->Probe {let view=Probe();view.callback=callback;return view}
    func updateNSView(_ nsView:Probe,context:Context){nsView.callback=callback}
    final class Probe:NSView {var callback:((NSWindow)->Void)?;override func viewDidMoveToWindow(){super.viewDidMoveToWindow();if let window{DispatchQueue.main.async{self.callback?(window)}}}}
}

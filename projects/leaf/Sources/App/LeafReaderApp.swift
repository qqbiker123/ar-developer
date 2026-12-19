import SwiftUI
import AppKit

@main enum LeafReaderMain {
    @MainActor static func main() async {
        if CommandLine.arguments.contains("--renderer-test") {RendererTests.launch();return}
        if CommandLine.arguments.contains("--self-test") {let success=await IntegrationTests.run();exit(success ? 0:1)}
        LeafReaderApp.main()
    }
}

struct LeafReaderApp:App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    @StateObject private var store=LibraryStore.shared
    @StateObject private var settings=AppSettings.shared
    var body:some Scene {
        Window(t("Library","Библиотека"),id:"library") {
            LibraryView().environmentObject(store).environmentObject(settings).tint(Color(red:0.25,green:0.45,blue:0.33)).accentColor(Color(red:0.25,green:0.45,blue:0.33)).frame(minWidth:900,minHeight:620)
        }.defaultSize(width:1140,height:770).commands{LeafCommands(store:store)}
        WindowGroup("Leaf Reader",id:"reader",for:UUID.self){$id in
            if let id {ReaderWindowView(bookID:id,store:store).environmentObject(store).environmentObject(settings).tint(Color(red:0.25,green:0.45,blue:0.33)).accentColor(Color(red:0.25,green:0.45,blue:0.33))}
        }.defaultSize(width:960,height:800)
        Settings {AppSettingsView().environmentObject(settings)}
        Window(t("Leaf Reader Help","Справка Leaf Reader"),id:"help") {HelpView().environmentObject(settings)}.defaultSize(width:570,height:600)
    }
}

@MainActor final class AppDelegate:NSObject,NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification:Notification){NSApp.setActivationPolicy(.regular);NSApp.activate(ignoringOtherApps:true)}
    func application(_ application:NSApplication,open urls:[URL]){LibraryStore.shared.presentLibrary?();LibraryStore.shared.importURLs(urls,openWhenDone:true)}
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool {if !flag{LibraryStore.shared.presentLibrary?()};return true}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        Task {await ReaderRegistry.flushAll();await LibraryStore.shared.flush();sender.reply(toApplicationShouldTerminate:true)}
        return .terminateLater
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {false}
}

struct LeafCommands:Commands {
    @ObservedObject var store:LibraryStore
    @Environment(\.openWindow) var openWindow
    var body:some Commands {
        CommandGroup(replacing:.newItem){Button(t("Add books…","Добавить книги…")){store.chooseBooks()}.keyboardShortcut("o");Button(t("Library","Библиотека")){openWindow(id:"library")}.keyboardShortcut("l",modifiers:[.command,.shift])}
        CommandMenu(t("Reading","Чтение")){
            Button(t("Find in book","Найти в книге")){post(.leafFind)}.keyboardShortcut("f")
            Button(t("Go to page…","Перейти к странице…")){post(.leafGoToPage)}.keyboardShortcut("g")
            Button(t("Add bookmark","Добавить закладку")){post(.leafBookmark)}.keyboardShortcut("d")
            Divider()
            Button(t("Next page","Следующая страница")){post(.leafNext)}.keyboardShortcut(.rightArrow,modifiers:.option)
            Button(t("Previous page","Предыдущая страница")){post(.leafPrevious)}.keyboardShortcut(.leftArrow,modifiers:.option)
            Divider()
            Button(t("Increase size","Увеличить размер")){post(.leafZoomIn)}.keyboardShortcut("+")
            Button(t("Decrease size","Уменьшить размер")){post(.leafZoomOut)}.keyboardShortcut("-")
        }
        CommandGroup(replacing:.help){Button(t("Leaf Reader Help","Справка Leaf Reader")){openWindow(id:"help")};Button(t("Read the welcome book","Открыть книгу-руководство")){store.addGuide()}}
    }
    private func post(_ name:Notification.Name){NotificationCenter.default.post(name:name,object:nil)}
}

struct AppSettingsView:View {
    @EnvironmentObject var settings:AppSettings
    var body:some View {
        Form {
            Section {Picker(t("Interface language","Язык интерфейса"),selection:$settings.language){Text(t("System","Системный")).tag("system");Text("English").tag("en");Text("Русский").tag("ru")};Toggle(t("Reopen the last book at launch","Открывать последнюю книгу при запуске"),isOn:$settings.restoreLastBook)}
            Section {HStack(spacing:15){LeafBrand(size:44);VStack(alignment:.leading,spacing:5){Text("Leaf Reader 1.0.2").font(.headline);Text(t("A private, offline place for your books.","Ваше личное место для книг. Полностью офлайн.")).font(.caption).foregroundStyle(.secondary)}};Button(t("Show library folder","Показать папку библиотеки")){NSWorkspace.shared.open(LibraryStore.shared.paths.root)}}
        }.formStyle(.grouped).padding(12).frame(width:500,height:290).id(settings.language)
    }
}

struct HelpView:View {
    @EnvironmentObject var settings:AppSettings
    var body:some View {
        ScrollView {VStack(alignment:.leading,spacing:22){HStack(spacing:14){LeafBrand(size:48);Text("Leaf Reader").font(.system(size:30,design:.serif))};Text(t("Start with a book","Начните с книги")).font(.title2);Text(t("Press ⌘O or drop files into the library. Double-click a cover to read. Each book opens in its own window; switch with the Window menu. Imported copies stay in your local library.","Нажмите ⌘O или перетащите файлы в библиотеку. Двойной щелчок по обложке открывает книгу. У каждой книги своё окно; переключайтесь через меню «Окно». Импортированные копии хранятся локально."));Divider();Text(t("Supported formats","Поддерживаемые форматы")).font(.headline);Text("PDF · EPUB · FB2 · TXT · RTF · HTML · HTM · DOCX · MD · CBZ · ODT · DOC");Text(t("Office documents are converted to flowing text. Complex layouts, formulas and some images may be simplified. Markdown supports headings, lists, quotes, fenced code, emphasis and links. EPUB fixed-layout books and scripted content are not supported. PDF has no OCR; scanned pages are readable, but text search needs a text layer.","Документы Office преобразуются в адаптивный текст. Сложная вёрстка, формулы и некоторые изображения могут упрощаться. Markdown поддерживает заголовки, списки, цитаты, блоки кода, выделение и ссылки. EPUB с фиксированным макетом и скриптами не поддерживается. OCR для PDF нет: сканы читаются, но для поиска нужен текстовый слой."));Text(t("MOBI, AZW3, DJVU, CBR and CHM are not supported. DRM is never removed. Remote resources and external links are blocked; HTML images and styles must be local.","MOBI, AZW3, DJVU, CBR и CHM не поддерживаются. DRM не снимается. Внешние ресурсы и ссылки заблокированы; изображения и стили HTML должны быть локальными.")).foregroundStyle(.secondary);Divider();Text(t("Useful shortcuts","Горячие клавиши")).font(.headline);Text(t("⌘O  Add books\n⌘F  Search the open book\n⌘G  Go to page\n⌘D  Save a bookmark\n⌘+ / ⌘−  Text size or PDF zoom\n⌥← / ⌥→  Previous / next page\nSpace / ⇧Space  Page forward / back (text)\n⌃⌘F  Full screen\n⌘⇧L  Library\n⌘W  Close the current window","⌘O  Добавить книги\n⌘F  Поиск в открытой книге\n⌘G  Перейти к странице\n⌘D  Добавить закладку\n⌘+ / ⌘−  Размер текста или масштаб PDF\n⌥← / ⌥→  Назад / вперёд\nПробел / ⇧Пробел  Вперёд / назад (текст)\n⌃⌘F  Полный экран\n⌘⇧L  Библиотека\n⌘W  Закрыть текущее окно")).lineSpacing(6);Text(t("Select text to copy it or save a highlight with an optional note. Notes and bookmarks are stored separately; your book files are not rewritten. Back up the entire Application Support/Leaf Reader folder to preserve the library.","Выделите текст для копирования или сохраните выделение с заметкой. Заметки и закладки хранятся отдельно, файлы книг не перезаписываются. Для резервной копии сохраните всю папку Application Support/Leaf Reader."))}.font(.body).lineSpacing(4).padding(32)}.frame(minWidth:500,minHeight:500).id(settings.language)
    }
}

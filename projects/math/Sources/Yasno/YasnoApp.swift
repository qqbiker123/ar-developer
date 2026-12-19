import SwiftUI
import AppKit
import LearningCore

@main enum CourseLauncher {
    @MainActor static func main() {
        if CommandLine.arguments.dropFirst().first == "--check-lessons" {
            do {
                let lessons = try Curriculum.load()
                guard !lessons.isEmpty, lessons.allSatisfy({ !$0.exercises.isEmpty }) else {
                    throw CocoaError(.fileReadCorruptFile)
                }
                let exerciseCount = lessons.reduce(0) { $0 + $1.exercises.count }
                print("Loaded \(lessons.count) lessons and \(exerciseCount) exercises.")
            } catch {
                print("Could not load lessons: \(error.localizedDescription)")
                exit(EXIT_FAILURE)
            }
            return
        }
        YasnoApp.main()
    }
}

struct YasnoApp: App {
    @StateObject private var store = AppStore()
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup("Курс по математике") {
            RootView().environmentObject(store)
                .preferredColorScheme(store.state.preferences.theme == "Светлая" ? .light : store.state.preferences.theme == "Тёмная" ? .dark : nil)
                .frame(minWidth: 940, minHeight: 680)
                .onReceive(Timer.publish(every:10,on:.main,in:.common).autoconnect()) { _ in store.tick() }
                .onReceive(NotificationCenter.default.publisher(for:NSApplication.willTerminateNotification)) { _ in store.persist(immediate:true) }
                .onChange(of:phase) { _, value in if value != .active { store.persist(immediate:true) } }
        }
        .defaultSize(width:1280,height:860)
        .windowStyle(.hiddenTitleBar)
        .commands {
            CommandGroup(replacing:.newItem) {}
            CommandMenu("Обучение") {
                Button("Главная") { store.navigate(.home) }.keyboardShortcut("1")
                Button("Математика") { store.navigate(.math) }.keyboardShortcut("2")
                Button("Логика") { store.navigate(.logic) }.keyboardShortcut("3")
                Button("Практика") { store.navigate(.practice) }.keyboardShortcut("4")
                Divider()
                Button("Сохранить прогресс") { store.persist(immediate:true) }.keyboardShortcut("s")
                Button("Экспортировать прогресс…") { store.exportProgress() }
            }
        }
        Settings { SettingsView().environmentObject(store).frame(width:600,height:650).padding() }
    }
}

enum Style {
    static let deepGreen = Color(red:0.16,green:0.40,blue:0.32)
    static let green = Color(nsColor:NSColor(name:nil,dynamicProvider:{ appearance in
        appearance.bestMatch(from:[.darkAqua,.aqua]) == .darkAqua
        ? NSColor(calibratedRed:0.48,green:0.74,blue:0.59,alpha:1)
        : NSColor(calibratedRed:0.16,green:0.40,blue:0.32,alpha:1)
    }))
    static let mint = Color(red:0.78,green:0.89,blue:0.79)
    static let orange = Color(red:0.80,green:0.39,blue:0.20)
    static let ink = Color.primary
    static let background = Color(nsColor:.windowBackgroundColor)
    static let card = Color(nsColor:.controlBackgroundColor)
    static let line = Color.primary.opacity(0.08)
}
struct Surface: ViewModifier {
    func body(content:Content) -> some View { content.padding(22).background(Style.card,in:RoundedRectangle(cornerRadius:20)).overlay(RoundedRectangle(cornerRadius:20).stroke(Style.line,lineWidth:1)) }
}
extension View {
    func surface() -> some View { modifier(Surface()) }
    func eyebrow() -> some View { font(.system(size:11,weight:.semibold,design:.rounded)).tracking(1.6).foregroundStyle(.secondary) }
}
struct PrimaryButton: ButtonStyle {
    var color: Color = Style.deepGreen
    func makeBody(configuration:Configuration) -> some View {
        ButtonFeedback(isPressed:configuration.isPressed,filled:true) {
            configuration.label.font(.system(size:14,weight:.semibold)).padding(.horizontal,19).padding(.vertical,12).foregroundStyle(.white).background(color,in:RoundedRectangle(cornerRadius:11))
        }
    }
}
struct SoftButton: ButtonStyle {
    func makeBody(configuration:Configuration) -> some View {
        ButtonFeedback(isPressed:configuration.isPressed) {
            configuration.label.font(.system(size:13,weight:.medium)).padding(.horizontal,14).padding(.vertical,10).background(Color.primary.opacity(0.055),in:RoundedRectangle(cornerRadius:10))
        }
    }
}
// Hit testing belongs to the entire laid-out label, including padding and spacers.
// Applying a background outside a Button does not enlarge its interactive region.
struct ResponsiveButtonStyle: ButtonStyle {
    func makeBody(configuration:Configuration) -> some View {
        ButtonFeedback(isPressed:configuration.isPressed) { configuration.label.frame(minHeight:28) }
    }
}
struct ButtonFeedback<Label:View>:View {
    let isPressed:Bool
    var filled = false
    @ViewBuilder var label:() -> Label
    @State private var hovered = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body:some View {
        label()
            .contentShape(Rectangle())
            .overlay {
                RoundedRectangle(cornerRadius:11)
                    .fill(filled ? Color.white.opacity(isPressed ? 0.16:hovered ? 0.07:0) : Color.primary.opacity(isPressed ? 0.075:hovered ? 0.035:0))
                    .allowsHitTesting(false)
            }
            .overlay {
                RoundedRectangle(cornerRadius:11).strokeBorder(Style.green.opacity(hovered && enabled ? 0.26:0),lineWidth:1).allowsHitTesting(false)
            }
            .opacity(enabled ? 1:0.45)
            .scaleEffect(isPressed && !reduceMotion ? 0.995:1)
            .animation(reduceMotion ? nil:.easeOut(duration:0.12),value:hovered)
            .onHover { hovered = $0 && enabled }
    }
}
struct PageTitle: View {
    var overline: String
    var title: String
    var subtitle: String
    var body: some View {
        VStack(alignment:.leading,spacing:10) { Text(overline.uppercased()).eyebrow(); Text(title).font(.system(size:34,weight:.bold,design:.rounded)); Text(subtitle).font(.system(size:14)).foregroundStyle(.secondary) }.frame(maxWidth:.infinity,alignment:.leading)
    }
}
struct SectionTitle: View {
    var title: String
    var subtitle: String = ""
    var body: some View { HStack(alignment:.firstTextBaseline) { Text(title).font(.system(size:20,weight:.semibold,design:.rounded)); Spacer(); if !subtitle.isEmpty { Text(subtitle).font(.system(size:12)).foregroundStyle(.secondary) } } }
}
struct RootView: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        HStack(spacing:0) {
            Sidebar()
            Divider()
            VStack(spacing:0) {
                HStack {
                    if store.openedID != nil { Button { store.backToLibrary() } label: { Label("К темам",systemImage:"chevron.left") }.buttonStyle(ResponsiveButtonStyle()).keyboardShortcut("[",modifiers:.command); Text("/").foregroundStyle(.tertiary) }
                    Text(store.currentLesson?.title ?? store.page.rawValue).font(.system(size:13,weight:.medium))
                    Spacer()
                    Label("Всё работает офлайн",systemImage:"checkmark.shield").font(.system(size:11)).foregroundStyle(.secondary)
                }.padding(.horizontal,32).frame(height:58)
                Divider().opacity(0.55)
                if let l = store.currentLesson { LessonView(lesson:l).id(store.prefix) }
                else {
                    ScrollView {
                        Group {
                            switch store.page {
                            case .home: HomeView()
                            case .math: CatalogView()
                            case .logic: LogicView()
                            case .practice: PracticeView()
                            case .mistakes: MistakesView()
                            case .progress: ProgressViewPage()
                            case .reference: ReferenceView()
                            case .settings: SettingsView()
                            }
                        }.frame(maxWidth:1120).padding(32).frame(maxWidth:.infinity)
                    }
                }
                if let error = store.error {
                    HStack { Image(systemName:"exclamationmark.triangle"); Text(error).font(.caption); Spacer(); Button("Закрыть") { store.error = nil } }.padding().background(Color.orange.opacity(0.13))
                }
            }.background(Style.background)
        }
        .sheet(isPresented:$store.onboarding) { OnboardingView().interactiveDismissDisabled() }
        .sheet(isPresented:$store.diagnostic) { DiagnosticView() }
    }
}
struct Sidebar: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        VStack(alignment:.leading,spacing:0) {
            HStack(spacing:12) {
                ZStack { RoundedRectangle(cornerRadius:13).fill(Style.green).frame(width:43,height:43); Image(systemName:"sparkle").font(.system(size:24,weight:.medium)).foregroundStyle(Style.mint) }
                VStack(alignment:.leading,spacing:2) { Text("Курс по\nматематике").font(.system(size:18,weight:.bold,design:.rounded)); Text("Учимся понимать").font(.system(size:10)).foregroundStyle(.secondary) }
            }.padding(.top,38).padding(.bottom,26).padding(.horizontal,19)
            Text("ВАШЕ ПРОСТРАНСТВО").eyebrow().padding(.horizontal,22).padding(.bottom,13)
            VStack(spacing:4) {
                ForEach(Page.allCases) { page in
                    Button { withAnimation(.easeInOut(duration:0.15)) { store.navigate(page) } } label: {
                        HStack(spacing:12) {
                            Image(systemName:page.icon).font(.system(size:16,weight:.medium)).frame(width:20)
                            Text(page.rawValue).font(.system(size:13,weight:store.page == page ? .semibold:.regular))
                            Spacer()
                            if page == .mistakes && !store.mistakeExercises.isEmpty { Text("\(store.mistakeExercises.count)").font(.system(size:10,weight:.bold)).padding(.horizontal,6).padding(.vertical,3).background(Style.orange.opacity(0.12),in:Capsule()) }
                        }.padding(.horizontal,13).frame(height:40).foregroundStyle(store.page == page ? Style.green:Color.primary.opacity(0.7)).background(store.page == page ? Style.green.opacity(0.10):.clear,in:RoundedRectangle(cornerRadius:10))
                    }.buttonStyle(ResponsiveButtonStyle()).accessibilityAddTraits(store.page == page ? .isSelected:[])
                }
            }.padding(.horizontal,12)
            Spacer(minLength:24)
            VStack(alignment:.leading,spacing:12) {
                HStack { Image(systemName:"sun.max").foregroundStyle(Style.orange); Text("В своём темпе").font(.system(size:12,weight:.semibold)); Spacer() }
                Text("Каждый понятный шаг важнее скорости.").font(.system(size:11)).foregroundStyle(.secondary).lineSpacing(3).fixedSize(horizontal:false,vertical:true)
                let minutes = (store.state.secondsByDay[LearningState.dayKey()] ?? 0)/60
                HStack { Text("Сегодня"); Spacer(); Text("\(minutes) / \(store.state.preferences.dailyGoal) мин") }.font(.system(size:10)).foregroundStyle(.secondary)
                SwiftUI.ProgressView(value:min(Double(minutes)/Double(store.state.preferences.dailyGoal),1)).tint(Style.green)
            }.padding(16).background(Style.card.opacity(0.8),in:RoundedRectangle(cornerRadius:14)).padding(13)
            Text("Локально · Бесплатно · Без подписок").font(.system(size:9)).foregroundStyle(.tertiary).frame(maxWidth:.infinity).padding(.bottom,12)
        }.frame(width:221).background(Color(nsColor:.underPageBackgroundColor).opacity(0.5))
    }
}
struct OnboardingView: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        VStack(alignment:.leading,spacing:24) {
            Image(systemName:"sparkles").font(.system(size:36)).foregroundStyle(Style.green)
            Text("Понимание начинается\nс одного шага.").font(.system(size:34,weight:.bold,design:.rounded))
            Text("Здесь можно начать с азов, задавать вопросы и ошибаться. Объяснения, подсказки и ваш прогресс доступны без интернета.").font(.system(size:15)).foregroundStyle(.secondary).lineSpacing(5)
            VStack(spacing:12) {
                Button { store.finishOnboarding(diagnose:false) } label: { HStack { VStack(alignment:.leading,spacing:5) { Text("Начать с самого начала").fontWeight(.semibold); Text("Счёт и простые действия, затем — дальше").font(.caption).foregroundStyle(.secondary) }; Spacer(); Image(systemName:"arrow.right") }.padding(18).frame(maxWidth:.infinity).background(Style.green.opacity(0.09),in:RoundedRectangle(cornerRadius:14)) }.buttonStyle(ResponsiveButtonStyle())
                Button { store.finishOnboarding(diagnose:true) } label: { HStack { VStack(alignment:.leading,spacing:5) { Text("Найти точку старта").fontWeight(.semibold); Text("Короткая диагностика из 8 заданий без таймера").font(.caption).foregroundStyle(.secondary) }; Spacer(); Image(systemName:"arrow.right") }.padding(18).frame(maxWidth:.infinity).background(Color.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:14)) }.buttonStyle(ResponsiveButtonStyle())
            }
            Text("Любой урок можно открыть сразу. Это обучение, а не экзамен.").font(.caption).foregroundStyle(.secondary)
        }.padding(40).frame(width:620)
    }
}

import SwiftUI

enum ReadingTheme: String, Codable, CaseIterable {
    case light, sepia, dark
    var background: Color { switch self { case .light: return Color(red: 0.985, green: 0.98, blue: 0.965); case .sepia: return Color(red: 0.95, green: 0.90, blue: 0.79); case .dark: return Color(red: 0.105, green: 0.12, blue: 0.11) } }
    var foreground: Color { self == .dark ? Color(red: 0.85, green: 0.87, blue: 0.82) : Color(red: 0.16, green: 0.19, blue: 0.16) }
    var cssBackground: String { switch self { case .light: return "#fbfaf6"; case .sepia: return "#f2e6ca"; case .dark: return "#1b1f1c" } }
    var cssForeground: String { self == .dark ? "#d9dfd2" : "#293028" }
    var name: String { switch self { case .light: return t("Paper", "Бумага"); case .sepia: return t("Sepia", "Сепия"); case .dark: return t("Night", "Ночь") } }
}

struct ReadingPreferences: Codable, Equatable {
    var fontSize = 21.0
    var fontFamily = "Georgia"
    var lineHeight = 1.65
    var columnWidth = 740.0
    var margin = 48.0
    var justified = false
    var paginated = false
    var theme = ReadingTheme.light
    var pdfScale = 1.0
    var pdfAutoScale = true
    var hideControls = true
}

@MainActor final class AppSettings: ObservableObject {
    static let shared = AppSettings()
    @Published var preferences: ReadingPreferences { didSet { if let data = try? JSONEncoder().encode(preferences) { UserDefaults.standard.set(data, forKey: "readingPreferences") } } }
    @Published var language: String { didSet { UserDefaults.standard.set(language, forKey: "language") } }
    @Published var restoreLastBook: Bool { didSet { UserDefaults.standard.set(restoreLastBook, forKey: "restoreLastBook") } }
    init() {
        preferences = (UserDefaults.standard.data(forKey: "readingPreferences").flatMap { try? JSONDecoder().decode(ReadingPreferences.self, from: $0) }) ?? ReadingPreferences()
        language = UserDefaults.standard.string(forKey: "language") ?? "system"
        restoreLastBook = UserDefaults.standard.object(forKey: "restoreLastBook") as? Bool ?? true
    }
}

func t(_ english: String, _ russian: String) -> String {
    let choice = UserDefaults.standard.string(forKey: "language") ?? "system"
    let russianUI = choice == "ru" || (choice == "system" && Locale.preferredLanguages.first?.hasPrefix("ru") == true)
    return russianUI ? russian : english
}

import Foundation

public struct TheoryStep: Codable, Hashable {
    public var title: String
    public var body: String
    public var diagram: String?
}
public struct GlossaryEntry: Codable, Hashable {
    public var term: String
    public var meaning: String
}
public struct CoachStep: Codable, Identifiable, Hashable {
    public var id: String
    public var title: String
    public var explanation: String
    public var prompt: String
    public var answer: String
    public var kind: AnswerKind
    public var hint: String
    public var choices: [String]?
    public var exercise: Exercise { Exercise(id:id,prompt:prompt,answer:answer,kind:kind,choices:choices ?? [],hints:[hint],solution:[explanation]) }
}
public struct CoachingMistake: Codable, Hashable {
    public var answer: String
    public var explanation: String
}
public struct ExerciseCoaching: Codable, Hashable {
    public var meaning: String
    public var known: [String]
    public var find: String
    public var steps: [CoachStep]
    public var mistakes: [CoachingMistake]?
}
public struct WorkedExample: Codable, Hashable {
    public var problem: String
    public var steps: [String]
    public var answer: String
}
public enum AnswerKind: String, Codable { case numeric, expression, choice, text, numbers }
public struct Exercise: Codable, Identifiable, Hashable {
    public var id: String
    public var prompt: String
    public var answer: String
    public var kind: AnswerKind
    public var choices: [String]
    public var hints: [String]
    public var solution: [String]
    public var difficulty: Int
    public var checkpoint: Bool
    public var coaching: ExerciseCoaching?
    public var answerUnit: String?
    public init(id: String, prompt: String, answer: String, kind: AnswerKind = .numeric, choices: [String] = [], hints: [String], solution: [String], difficulty: Int = 1, checkpoint: Bool = false) {
        self.id = id; self.prompt = prompt; self.answer = answer; self.kind = kind; self.choices = choices; self.hints = hints; self.solution = solution; self.difficulty = difficulty; self.checkpoint = checkpoint
    }
}
public struct Lesson: Codable, Identifiable, Hashable {
    public var id: String
    public var title: String
    public var subtitle: String
    public var grade: Int
    public var subject: String
    public var section: String
    public var minutes: Int
    public var symbol: String
    public var prerequisites: [String]
    public var theory: [TheoryStep]
    public var simpler: String
    public var examples: [WorkedExample]
    public var summary: [String]
    public var visual: String
    public var exercises: [Exercise]
    public var goal: String?
    public var glossary: [GlossaryEntry]?
    public var introductionLessonID: String?
    public var isLogic: Bool { subject == "Логика" }
    public var isAdvanced: Bool { grade > 9 }
    public var gradeLabel: String { isLogic ? "5 уровней" : "\(grade) класс" }
}
public enum Curriculum {
    public static func load() throws -> [Lesson] {
        let embedded = Bundle.main.resourceURL?.appendingPathComponent("Yasno_LearningCore.bundle")
        let appBundle = embedded.flatMap { Bundle(url: $0) }
        guard let url = appBundle?.url(forResource: "lessons", withExtension: "json") ?? Bundle.module.url(forResource: "lessons", withExtension: "json") else { throw CocoaError(.fileNoSuchFile) }
        return try JSONDecoder().decode([Lesson].self, from: Data(contentsOf: url))
    }
}

public struct ExerciseDraft: Codable, Equatable {
    public var answer = ""
    public var scratch = ""
    public var steps: [String] = []
    public var hintsShown = 0
    public var solved = false
    public var revealed = false
    public var attempts = 0
    public init() {}
}
public struct LessonProgress: Codable {
    public var completed = false
    public var lastOpened: Date?
    public var due: Date?
    public var interval = 0
    public var reviews = 0
    public init() {}
}
public struct Attempt: Codable, Identifiable {
    public var id: UUID
    public var date: Date
    public var lessonID: String
    public var exerciseID: String
    public var correct: Bool
    public var difficulty: Int
    public var assisted: Bool
    public init(lessonID: String, exerciseID: String, correct: Bool, difficulty: Int, assisted: Bool = false, date: Date = Date()) {
        id = UUID(); self.date = date; self.lessonID = lessonID; self.exerciseID = exerciseID; self.correct = correct; self.difficulty = difficulty; self.assisted = assisted
    }
}
public struct Preferences: Codable {
    public var theme = "Системная"
    public var dailyGoal = 20
    public var difficulty = 1
    public var showKeyboard = true
    public init() {}
}
public struct LearningState: Codable {
    public var version = 1
    public var onboarded = false
    public var preferences = Preferences()
    public var lessons: [String: LessonProgress] = [:]
    public var drafts: [String: ExerciseDraft] = [:]
    public var attempts: [Attempt] = []
    public var secondsByDay: [String: Int] = [:]
    public var lastLessonID: String?
    public var activeExercise: [String: Int] = [:]
    public var runs: [String: [Exercise]] = [:]
    public var runLesson: [String: String] = [:]
    public var currentRun: String?
    public var finishedRuns: [String] = []
    public var diagnosticCompleted = false
    public var reading: [String: ReadingProgress]?
    public init() {}
    public var accuracy: Int { attempts.isEmpty ? 0 : Int((Double(attempts.filter(\.correct).count) / Double(attempts.count) * 100).rounded()) }
    public static func dayKey(_ date: Date = Date()) -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; return f.string(from: date)
    }
    public mutating func scheduleReview(_ lessonID: String, success: Bool, now: Date = Date()) {
        var progress = lessons[lessonID] ?? LessonProgress()
        progress.interval = success ? (progress.interval == 0 ? 1 : min(60, progress.interval * 2 + 1)) : 1
        progress.due = Calendar.current.date(byAdding: .day, value: progress.interval, to: now)
        progress.reviews += 1; lessons[lessonID] = progress
    }
    public func recommendedLevel(lessonID: String) -> Int {
        let recent = Array(attempts.filter { $0.lessonID == lessonID }.suffix(5))
        guard recent.count >= 3 else { return 1 }
        let correct = recent.filter { $0.correct && !$0.assisted }.count
        let level = recent.map(\.difficulty).max() ?? 1
        return correct >= 4 ? min(5, level + 1) : (correct <= 1 ? max(1, level - 1) : level)
    }
}
public struct ReadingProgress: Codable {
    public var theoryIndex = 0
    public var exampleIndex = 0
    public var exampleSteps = 1
    public var practiceOpened = false
    public var materialTab: Int?
    public var mode: Int?
    public init() {}
}

public final class StateRepository {
    public let url: URL
    public init(url: URL) { self.url = url }
    public static func standard() -> StateRepository {
        let root = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Yasno", isDirectory: true)
        return StateRepository(url: root.appendingPathComponent("progress.json"))
    }
    public func load() throws -> LearningState {
        guard FileManager.default.fileExists(atPath: url.path) else { return LearningState() }
        do { return try JSONDecoder().decode(LearningState.self, from: Data(contentsOf: url)) }
        catch {
            let backup = url.deletingPathExtension().appendingPathExtension("damaged-\(Int(Date().timeIntervalSince1970)).json")
            try? FileManager.default.copyItem(at: url, to: backup)
            throw error
        }
    }
    public func save(_ state: LearningState) throws {
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        let data = try JSONEncoder().encode(state)
        if FileManager.default.fileExists(atPath: url.path) {
            let backup = url.appendingPathExtension("backup")
            try? FileManager.default.removeItem(at: backup)
            try? FileManager.default.copyItem(at: url, to: backup)
        }
        try data.write(to: url, options: .atomic)
    }
}

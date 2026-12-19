import SwiftUI
import LearningCore
import AppKit

enum Page: String, CaseIterable, Identifiable {
    case home = "Главная", math = "Математика", logic = "Логика", practice = "Практика", mistakes = "Мои ошибки", progress = "Прогресс", reference = "Справочник", settings = "Настройки"
    var id: String { rawValue }
    var icon: String {
        switch self { case .home: return "square.grid.2x2"; case .math: return "function"; case .logic: return "sparkles"; case .practice: return "pencil.and.outline"; case .mistakes: return "arrow.counterclockwise"; case .progress: return "chart.bar.xaxis"; case .reference: return "book.closed"; case .settings: return "slider.horizontal.3" }
    }
}
@MainActor final class AppStore: ObservableObject {
    @Published var state: LearningState
    @Published var lessons: [Lesson] = []
    @Published var page: Page = .home
    @Published var openedID: String?
    @Published var error: String?
    @Published var search = ""
    @Published var onboarding = false
    @Published var diagnostic = false
    @Published var runID: String?
    private var saveTask: Task<Void,Never>?
    let repository: StateRepository
    init() {
        repository = .standard()
        do { state = try repository.load() } catch { state = LearningState(); self.error = "Не удалось прочитать прогресс. Исходный файл сохранён рядом с резервной копией. \(error.localizedDescription)" }
        do { lessons = try Curriculum.load() } catch { self.error = "Не удалось загрузить уроки: \(error.localizedDescription)" }
        onboarding = !state.onboarded
        if let run = state.currentRun, let id = state.runLesson[run], let tasks = state.runs[run], !tasks.allSatisfy({ state.drafts["\(run)/\($0.id)"]?.solved == true }) {
            openedID = id; runID = run; page = .practice
        }
    }
    var currentLesson: Lesson? { lessons.first { $0.id == openedID } }
    var currentExercises: [Exercise] {
        if let runID, let tasks = state.runs[runID] {
            return tasks.map { task in currentLesson?.exercises.first { $0.id == task.id } ?? task }
        }
        return currentLesson?.exercises ?? []
    }
    func reading(_ lesson:Lesson) -> ReadingProgress { state.reading?[lesson.id] ?? ReadingProgress() }
    func updateReading(_ lesson:Lesson, _ edit:(inout ReadingProgress)->Void) {
        var value = reading(lesson); edit(&value)
        if state.reading == nil { state.reading = [:] }
        state.reading?[lesson.id] = value; persist()
    }
    func coachingDraft(_ exercise:Exercise, step:CoachStep) -> ExerciseDraft {
        state.drafts["\(prefix)/coach/\(exercise.id)/\(step.id)"] ?? ExerciseDraft()
    }
    func updateCoachingDraft(_ exercise:Exercise, step:CoachStep, _ edit:(inout ExerciseDraft)->Void) {
        let key = "\(prefix)/coach/\(exercise.id)/\(step.id)"
        var value = state.drafts[key] ?? ExerciseDraft(); edit(&value); state.drafts[key] = value; persist()
    }
    var prefix: String { runID ?? openedID ?? "" }
    var exerciseIndex: Int { get { min(max(0,state.activeExercise[prefix] ?? 0), max(0,currentExercises.count-1)) } set { state.activeExercise[prefix] = newValue; persist() } }
    func draftKey(_ exercise: Exercise) -> String { "\(prefix)/\(exercise.id)" }
    func draft(_ exercise: Exercise) -> ExerciseDraft { state.drafts[draftKey(exercise)] ?? ExerciseDraft() }
    func updateDraft(_ exercise: Exercise, _ edit: (inout ExerciseDraft) -> Void) {
        let key = draftKey(exercise); var d = state.drafts[key] ?? ExerciseDraft(); edit(&d); state.drafts[key] = d; persist()
    }
    func persist(immediate: Bool = false) {
        saveTask?.cancel()
        if immediate { saveNow(); return }
        saveTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 250_000_000)
            guard !Task.isCancelled else { return }; self?.saveNow()
        }
    }
    func saveNow() { do { try repository.save(state) } catch { self.error = "Не удалось сохранить прогресс: \(error.localizedDescription)" } }
    func navigate(_ page: Page) { self.page = page; openedID = nil; runID = nil; search = "" }
    func backToLibrary() {
        let destination: Page = runID != nil ? .practice : currentLesson?.isLogic == true ? .logic : .math
        navigate(destination)
    }
    func nextLesson(after lesson: Lesson) -> Lesson? {
        LearningFlow.nextLesson(after: lesson, in: lessons, completed: Set(state.lessons.filter { $0.value.completed }.map(\.key)))
    }
    var continuationLesson: Lesson? {
        guard let last = lessons.first(where: { $0.id == state.lastLessonID }) else { return recommended }
        return state.lessons[last.id]?.completed == true ? nextLesson(after: last) : last
    }
    func advanceCourse(from lesson: Lesson) {
        if let next = nextLesson(after: lesson) { open(next) }
        else { navigate(lesson.isLogic ? .logic : .math) }
    }
    func open(_ lesson: Lesson) {
        openedID = lesson.id; runID = nil; page = lesson.isLogic ? .logic : .math
        state.currentRun = nil; state.lastLessonID = lesson.id
        var p = state.lessons[lesson.id] ?? LessonProgress(); p.lastOpened = Date(); state.lessons[lesson.id] = p; persist()
        if let active = state.activeExercise[lesson.id], lesson.exercises.indices.contains(active), state.drafts["\(lesson.id)/\(lesson.exercises[active].id)"]?.solved == true {
            if let pending = lesson.exercises.firstIndex(where: { state.drafts["\(lesson.id)/\($0.id)"]?.solved != true }) { state.activeExercise[lesson.id] = pending; persist() }
        }
    }
    func startPractice(_ lesson: Lesson, level: Int, review: Bool = false, only exercise: Exercise? = nil) {
        let run = "\(review ? "review" : "practice"):\(UUID().uuidString)"
        var tasks: [Exercise] = []
        if let exercise { tasks = [exercise] }
        else {
            let seed = UInt64(Date().timeIntervalSince1970 * 1000)
            if ExerciseGenerator.make(lessonID: lesson.id, level: level, seed: seed) != nil {
                tasks = (0..<5).compactMap { ExerciseGenerator.make(lessonID: lesson.id, level: level, seed: seed + UInt64($0 * 137)) }
            } else {
                tasks = lesson.exercises.filter { !lesson.isLogic || $0.difficulty <= level }
            }
        }
        guard !tasks.isEmpty else { return }
        state.runs[run] = tasks; state.runLesson[run] = lesson.id; state.currentRun = run
        openedID = lesson.id; runID = run; page = .practice; persist()
    }
    func resumeRun(_ run: String) {
        guard let id = state.runLesson[run], state.runs[run] != nil else { return }
        openedID = id; runID = run; page = .practice; state.currentRun = run; persist()
    }
    func submit(_ exercise: Exercise) -> CheckResult {
        guard let lesson = currentLesson else { return .invalid("Урок не открыт.") }
        let d = draft(exercise); let result = AnswerChecker.check(d.answer, exercise: exercise)
        guard result == .correct || result == .incorrect else { return result }
        guard !d.solved else { return .correct }
        let correct = result == .correct
        updateDraft(exercise) { $0.attempts += 1; $0.solved = correct }
        state.attempts.append(Attempt(lessonID: lesson.id, exerciseID: exercise.id, correct: correct, difficulty: exercise.difficulty, assisted: d.revealed || d.hintsShown > 0))
        if currentExercises.allSatisfy({ draft($0).solved }) {
            if let runID {
                if !state.finishedRuns.contains(runID) {
                    state.finishedRuns.append(runID)
                    state.scheduleReview(lesson.id, success: currentExercises.allSatisfy { draft($0).attempts == 1 && !draft($0).revealed && draft($0).hintsShown == 0 })
                }
            } else if state.lessons[lesson.id]?.completed != true {
                var p = state.lessons[lesson.id] ?? LessonProgress(); p.completed = true; state.lessons[lesson.id] = p
                state.scheduleReview(lesson.id, success: currentExercises.allSatisfy { draft($0).attempts == 1 && !draft($0).revealed && draft($0).hintsShown == 0 })
            }
        }
        persist(immediate: true); return result
    }
    func finishOnboarding(diagnose: Bool) { state.onboarded = true; onboarding = false; diagnostic = diagnose; persist(immediate:true); if !diagnose, let first = lessons.first { open(first) } }
    var dueLessons: [Lesson] { lessons.filter { if let due = state.lessons[$0.id]?.due { return due <= Date() }; return false } }
    var mistakeExercises: [(Lesson,Exercise)] {
        var seen = Set<String>(); var result: [(Lesson,Exercise)] = []
        for a in state.attempts.reversed() {
            let key = a.lessonID + "/" + a.exerciseID
            guard seen.insert(key).inserted else { continue }
            if !a.correct, let l = lessons.first(where: { $0.id == a.lessonID }) {
                if let e = l.exercises.first(where: { $0.id == a.exerciseID }) ?? state.runs.values.flatMap({$0}).first(where: { $0.id == a.exerciseID }) { result.append((l,e)) }
            }
        }
        return result
    }
    func accuracy(_ lessonID: String) -> Double? {
        let a = state.attempts.filter { $0.lessonID == lessonID }; return a.isEmpty ? nil : Double(a.filter(\.correct).count)/Double(a.count)
    }
    var recommended: Lesson? {
        if let weak = lessons.first(where: { if let a = accuracy($0.id) { return a < 0.5 }; return false }) {
            if let pre = weak.prerequisites.compactMap({ id in lessons.first { $0.id == id } }).first(where: { state.lessons[$0.id]?.completed != true }) { return pre }
            return weak
        }
        return lessons.first { !$0.isAdvanced && !$0.isLogic && state.lessons[$0.id]?.completed != true }
    }
    func tick() {
        guard openedID != nil, NSApp.isActive else { return }
        state.secondsByDay[LearningState.dayKey(),default:0] += 10; persist()
    }
    func exportProgress() {
        let panel = NSSavePanel(); panel.nameFieldStringValue = "Курс по математике-прогресс.json"; panel.allowedContentTypes = [.json]
        if panel.runModal() == .OK, let url = panel.url { do { try JSONEncoder().encode(state).write(to:url,options:.atomic) } catch { self.error = error.localizedDescription } }
    }
    func importProgress() {
        let panel = NSOpenPanel(); panel.allowedContentTypes = [.json]; panel.allowsMultipleSelection = false
        if panel.runModal() == .OK, let url = panel.url {
            do { let imported = try JSONDecoder().decode(LearningState.self,from:Data(contentsOf:url)); guard imported.version == 1 else { throw CocoaError(.coderReadCorrupt) }; state = imported; openedID = nil; runID = nil; persist(immediate:true) }
            catch { self.error = "Файл прогресса не подошёл: \(error.localizedDescription)" }
        }
    }
}

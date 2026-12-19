import Foundation

/// Routes stay within the chosen course. School years keep their original order
/// within each grade; the optional senior course never interrupts grades 1–9.
public enum LearningFlow {
    public static func nextLesson(after current: Lesson, in lessons: [Lesson], completed: Set<String>) -> Lesson? {
        let course = lessons.enumerated().filter { _, lesson in
            if current.isLogic { return lesson.isLogic }
            if current.isAdvanced { return lesson.isAdvanced && !lesson.isLogic }
            return !lesson.isLogic && !lesson.isAdvanced
        }.sorted { left, right in
            left.element.grade == right.element.grade ? left.offset < right.offset : left.element.grade < right.element.grade
        }.map(\.element)
        guard let index = course.firstIndex(where: { $0.id == current.id }) else { return nil }
        let following = course.dropFirst(index + 1).first { !completed.contains($0.id) }
        return following ?? course.prefix(index).first { !completed.contains($0.id) }
    }

    public static func nextPending(after index: Int, count: Int, solved: Set<Int>) -> Int? {
        guard count > 0 else { return nil }
        let pending = (0..<count).filter { !solved.contains($0) }
        return pending.first { $0 > index } ?? pending.first
    }
}

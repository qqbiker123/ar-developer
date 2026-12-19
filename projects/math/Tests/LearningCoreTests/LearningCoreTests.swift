import Foundation
import LearningCore

final class LearningCoreTests {
    func testContinuousLearningRoutes() throws {
        let lessons = try Curriculum.load()
        func lesson(_ id:String) throws -> Lesson { try XCTUnwrap(lessons.first { $0.id == id }) }
        let count = try lesson("count"), addition = try lesson("addition"), multiply = try lesson("multiply")
        XCTAssertEqual(LearningFlow.nextLesson(after:count,in:lessons,completed:["count"])?.id,"addition")
        XCTAssertEqual(LearningFlow.nextLesson(after:addition,in:lessons,completed:["count","addition"])?.id,"multiply")
        XCTAssertEqual(LearningFlow.nextLesson(after:multiply,in:lessons,completed:["count","addition","multiply"])?.id,"units")
        XCTAssertEqual(LearningFlow.nextLesson(after:multiply,in:lessons,completed:["count","addition","multiply","units"])?.id,"order")
        let mainIDs = Set(lessons.filter { !$0.isLogic && !$0.isAdvanced }.map(\.id))
        XCTAssertNil(LearningFlow.nextLesson(after:try lesson("combinatorics"),in:lessons,completed:mainIDs))
        XCTAssertEqual(LearningFlow.nextLesson(after:try lesson("combinatorics"),in:lessons,completed:mainIDs.subtracting(["fractions"]))?.id,"fractions")
        XCTAssertEqual(LearningFlow.nextLesson(after:try lesson("patterns"),in:lessons,completed:["patterns"])?.id,"sequences")
        XCTAssertNil(LearningFlow.nextLesson(after:try lesson("proof"),in:lessons,completed:Set(lessons.filter(\.isLogic).map(\.id))))
        XCTAssertNil(LearningFlow.nextLesson(after:try lesson("probability-plus"),in:lessons,completed:Set(lessons.filter(\.isAdvanced).map(\.id))))
        XCTAssertNil(LearningFlow.nextLesson(after:count,in:lessons.filter{$0.id != "count"},completed:[]))
        XCTAssertEqual(LearningFlow.nextPending(after:0,count:4,solved:[0]),1)
        XCTAssertEqual(LearningFlow.nextPending(after:3,count:4,solved:[1,3]),0)
        XCTAssertEqual(LearningFlow.nextPending(after:0,count:4,solved:[0,1,3]),2)
        XCTAssertNil(LearningFlow.nextPending(after:3,count:4,solved:[0,1,2,3]))
        XCTAssertNil(LearningFlow.nextPending(after:0,count:0,solved:[]))
    }
    func exercise(_ answer:String,kind:AnswerKind = .numeric) -> Exercise { Exercise(id:"test",prompt:"test",answer:answer,kind:kind,hints:["first","second"],solution:["reason"]) }
    func testEquivalentNumbers() {
        for input in ["1/2","2/4","0,5","0.5000","50%","(3-1)/4","1 ÷ 2"] { XCTAssertEqual(AnswerChecker.check(input,exercise:exercise("1/2")),.correct,input) }
        XCTAssertEqual(AnswerChecker.check("sqrt(2)^2",exercise:exercise("2")),.correct)
        XCTAssertEqual(AnswerChecker.check("sin(pi/6)",exercise:exercise("1/2")),.correct)
        XCTAssertEqual(AnswerChecker.check("−2 × (3 + 1)",exercise:exercise("-8")),.correct)
    }
    func testOperatorPrecedenceAndUnaryMinus() throws {
        for (input,expected) in [("-2^2",-4.0),("(-2)^2",4.0),("2^3^2",512.0),("24/4*2",12.0),("2(3+4)",14.0),("3--2",5.0),("2^-3",0.125)] { XCTAssertEqual(try AnswerChecker.number(input),expected,accuracy:1e-10,input) }
    }
    func testPolynomialEquivalenceIsStructural() {
        XCTAssertEqual(AnswerChecker.check("(x+2)^2",exercise:exercise("x^2+4x+4",kind:.expression)),.correct)
        XCTAssertEqual(AnswerChecker.check("3*(x+2)-x",exercise:exercise("2x+6",kind:.expression)),.correct)
        XCTAssertEqual(AnswerChecker.check("x^2+4",exercise:exercise("(x+2)^2",kind:.expression)),.incorrect)
        XCTAssertEqual(AnswerChecker.check("x*(x-1)*(x-2)*(x-3)",exercise:exercise("0",kind:.expression)),.incorrect)
        if case .invalid = AnswerChecker.check("x/x",exercise:exercise("1",kind:.expression)) {} else { XCTFail("Variable denominators require domain analysis") }
    }
    func testInvalidInputAndDomains() {
        for input in ["", "1/0", "0^0", "sqrt(-1)","ln(0)","1..2","2+","(2+3","abc","2^999","x",String(repeating:"(",count:100)+"1"+String(repeating:")",count:100)] {
            if case .invalid = AnswerChecker.check(input,exercise:exercise("1")) {} else { XCTFail("Should reject: \(input)") }
        }
        XCTAssertEqual(AnswerChecker.check("2",exercise:exercise("1")),.incorrect)
        XCTAssertEqual(AnswerChecker.check("100000001",exercise:exercise("100000000")),.incorrect)
    }
    func testRootSetsIgnoreOrderButNotMultiplicity() {
        XCTAssertEqual(AnswerChecker.check("5; 1",exercise:exercise("1;5",kind:.numbers)),.correct)
        XCTAssertEqual(AnswerChecker.check("5",exercise:exercise("1;5",kind:.numbers)),.incorrect)
        XCTAssertEqual(AnswerChecker.check("1;5;5",exercise:exercise("1;5",kind:.numbers)),.incorrect)
    }
    func testEntireContentHasValidCanonicalAnswers() throws {
        let lessons = try Curriculum.load()
        XCTAssertEqual(lessons.count,63)
        XCTAssertEqual(Set(lessons.map(\.id)).count,lessons.count)
        let ids = Set(lessons.map(\.id))
        for l in lessons {
            XCTAssertGreaterThanOrEqual(l.theory.count,4,l.id); XCTAssertGreaterThanOrEqual(l.examples.count,2,l.id)
            XCTAssertFalse((l.goal ?? "").isEmpty,l.id)
            XCTAssertFalse((l.glossary ?? []).isEmpty,l.id)
            if let intro=l.introductionLessonID { XCTAssertTrue(ids.contains(intro),l.id) }
            XCTAssertFalse(l.simpler.isEmpty); XCTAssertFalse(l.summary.isEmpty)
            XCTAssertTrue(l.prerequisites.allSatisfy(ids.contains),l.id)
            XCTAssertGreaterThanOrEqual(l.exercises.count,4,l.id)
            XCTAssertEqual(l.exercises.filter(\.checkpoint).count,2,l.id)
            XCTAssertEqual(Set(l.exercises.map(\.id)).count,l.exercises.count)
            for e in l.exercises {
                XCTAssertEqual(AnswerChecker.check(e.answer,exercise:e),.correct,e.id)
                XCTAssertGreaterThanOrEqual(e.hints.count,2,e.id); XCTAssertFalse(e.solution.isEmpty,e.id)
                if !l.isLogic { XCTAssertGreaterThanOrEqual(e.solution.count,2,e.id) }
                if e.kind == .choice { XCTAssertTrue(e.choices.contains(e.answer),e.id); XCTAssertGreaterThanOrEqual(e.choices.count,2) }
            }
            if l.isLogic { XCTAssertEqual(Set(l.exercises.map(\.difficulty)),Set(1...5)) }
        }
        XCTAssertEqual(Set(lessons.filter{!$0.isLogic && !$0.isAdvanced}.map(\.grade)),Set(1...9))
    }
    func testGuidedTeachingAndPreparation() throws {
        let lessons=try Curriculum.load()
        let prep=["ratio-parts","proportions-start","work-rate","mixture-start"]
        let ratio=try XCTUnwrap(lessons.first{$0.id == "ratio"})
        XCTAssertEqual(ratio.introductionLessonID,"ratio-parts")
        XCTAssertEqual(ratio.exercises.map(\.id),["ratio-1","ratio-2","ratio-3","ratio-4"])
        XCTAssertEqual(ratio.exercises.map(\.answer),["8","6","8","20"])
        let ratioIndex=try XCTUnwrap(lessons.firstIndex{$0.id == "ratio"})
        XCTAssertEqual(Array(lessons[(ratioIndex-4)..<ratioIndex]).map(\.id),prep)
        var guided=0
        for lesson in lessons {
            for e in lesson.exercises {
                guard let coach=e.coaching else { continue }; guided+=1
                XCTAssertFalse(coach.meaning.isEmpty,e.id);XCTAssertFalse(coach.known.isEmpty,e.id);XCTAssertFalse(coach.find.isEmpty,e.id)
                XCTAssertGreaterThanOrEqual(coach.steps.count,2,e.id)
                XCTAssertEqual(Set(coach.steps.map(\.id)).count,coach.steps.count,e.id)
                for step in coach.steps {
                    XCTAssertEqual(AnswerChecker.check(step.answer,exercise:step.exercise),.correct,e.id + "/" + step.id)
                    XCTAssertFalse(step.explanation.isEmpty);XCTAssertFalse(step.hint.isEmpty)
                }
                for mistake in coach.mistakes ?? [] { XCTAssertFalse(AnswerChecker.check(mistake.answer,exercise:e) == .correct,e.id) }
            }
        }
        XCTAssertEqual(guided,10)
        XCTAssertTrue(ratio.exercises.allSatisfy{$0.coaching != nil && $0.hints.count == 3 && $0.solution.count >= 3})
        let steps=try XCTUnwrap(ratio.exercises.first?.coaching?.steps)
        XCTAssertEqual(AnswerChecker.check("2",exercise:steps[0].exercise),.correct)
        XCTAssertEqual(AnswerChecker.check("8",exercise:steps[0].exercise),.incorrect)
        XCTAssertEqual(AnswerChecker.check("8",exercise:steps[1].exercise),.correct)
        let mixture=ratio.exercises[3]
        XCTAssertEqual(AnswerChecker.check("20%",exercise:mixture),.correct)
        XCTAssertEqual(AnswerChecker.check("20",exercise:mixture),.correct)
        XCTAssertEqual(AnswerChecker.check("(10+10)%",exercise:mixture),.correct)
        XCTAssertEqual(AnswerChecker.check("0,2",exercise:mixture),.incorrect)
        XCTAssertEqual(AnswerChecker.check("20%",exercise:exercise("1/5")),.correct)
    }
    func testOldProgressDecodesAndReadingDoesNotGrade() throws {
        var state=LearningState()
        var draft=ExerciseDraft();draft.answer="4/3";draft.scratch="мой черновик";draft.attempts=1
        state.drafts["ratio/ratio-1"]=draft
        state.attempts=[Attempt(lessonID:"ratio",exerciseID:"ratio-1",correct:false,difficulty:1)]
        state.runs["old-run"]=[exercise("8")]
        let encoded=try JSONEncoder().encode(state)
        var legacy=try XCTUnwrap(JSONSerialization.jsonObject(with:encoded) as? [String:Any])
        legacy.removeValue(forKey:"reading")
        let restored=try JSONDecoder().decode(LearningState.self,from:JSONSerialization.data(withJSONObject:legacy))
        XCTAssertNil(restored.reading);XCTAssertNil(restored.runs["old-run"]?.first?.coaching)
        XCTAssertEqual(restored.drafts,state.drafts);XCTAssertEqual(restored.attempts.first?.id,state.attempts.first?.id)
        state=restored
        var reading=ReadingProgress();reading.theoryIndex=3;reading.exampleSteps=2
        state.reading=["ratio":reading]
        var guide=ExerciseDraft();guide.answer="2";guide.solved=true
        state.drafts["ratio/coach/ratio-1/s1"]=guide
        let roundTrip=try JSONDecoder().decode(LearningState.self,from:JSONEncoder().encode(state))
        XCTAssertEqual(roundTrip.reading?["ratio"]?.theoryIndex,3)
        XCTAssertEqual(roundTrip.drafts["ratio/ratio-1"],draft)
        XCTAssertEqual(roundTrip.drafts["ratio/coach/ratio-1/s1"]?.solved,true)
        XCTAssertEqual(roundTrip.attempts.count,1)
        XCTAssertNil(roundTrip.lessons["ratio"])
    }
    func testGeneratorsAgainstIndependentOracles() throws {
        for level in 1...5 {
            for seed in 0..<300 {
                let n=seed%13+2,m=(seed/13)%9+2
                let expectations:[String:Double] = [
                    "count":Double(level<=2 ? n+m*(level+1):n*m-level),
                    "fractions":Double((n%(m+level-1)+1)*n),
                    "linear":Double(n),
                    "percent":Double(n*(m%5+1)*10),
                    "patterns":Double(n+3*(m+level))
                ]
                for (id,value) in expectations {
                    let e = try XCTUnwrap(ExerciseGenerator.make(lessonID:id,level:level,seed:UInt64(seed)))
                    XCTAssertEqual(try AnswerChecker.number(e.answer),value,accuracy:1e-10)
                    XCTAssertEqual(AnswerChecker.check(String(value),exercise:e),.correct)
                    XCTAssertFalse(e.hints.isEmpty); XCTAssertFalse(e.solution.isEmpty)
                }
            }
        }
        XCTAssertNil(ExerciseGenerator.make(lessonID:"unknown",level:1,seed:0))
    }
    func testPersistenceRoundTripIncludesUnfinishedWork() throws {
        let url=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathComponent("progress.json")
        defer { try? FileManager.default.removeItem(at:url.deletingLastPathComponent()) }
        let repository=StateRepository(url:url); var state=LearningState()
        var d=ExerciseDraft();d.answer="2/4";d.scratch="проверить знаменатель";d.steps=["привести к общему"];d.hintsShown=1
        state.drafts["fractions/fractions-1"]=d
        state.activeExercise["fractions"]=2;state.preferences.theme="Тёмная"
        state.attempts=[Attempt(lessonID:"fractions",exerciseID:"fractions-1",correct:false,difficulty:1)]
        try repository.save(state)
        let restored=try repository.load()
        XCTAssertEqual(restored.drafts,state.drafts);XCTAssertEqual(restored.activeExercise["fractions"],2);XCTAssertEqual(restored.preferences.theme,"Тёмная");XCTAssertEqual(restored.attempts.count,1)
        state.preferences.dailyGoal=30;try repository.save(state)
        XCTAssertTrue(FileManager.default.fileExists(atPath:url.appendingPathExtension("backup").path))
        XCTAssertEqual(try repository.load().preferences.dailyGoal,30)
    }
    func testCorruptFileIsPreserved() throws {
        let root=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at:root) }
        try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
        let url=root.appendingPathComponent("progress.json");try Data("bad data".utf8).write(to:url)
        XCTAssertThrowsError(try StateRepository(url:url).load())
        XCTAssertEqual(try Data(contentsOf:url),Data("bad data".utf8))
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath:root.path).count,2)
    }
    func testSpacedReviewAndAdaptiveLevel() {
        var state=LearningState();let now=Date(timeIntervalSince1970:1000000)
        state.scheduleReview("a",success:true,now:now);XCTAssertEqual(state.lessons["a"]?.interval,1)
        state.scheduleReview("a",success:true,now:now);XCTAssertEqual(state.lessons["a"]?.interval,3)
        state.scheduleReview("a",success:false,now:now);XCTAssertEqual(state.lessons["a"]?.interval,1)
        XCTAssertEqual(state.lessons["a"]!.due!.timeIntervalSince(now),86400,accuracy:1)
        state.attempts=(0..<5).map { _ in Attempt(lessonID:"a",exerciseID:"e",correct:true,difficulty:2) }
        XCTAssertEqual(state.recommendedLevel(lessonID:"a"),3)
        state.attempts=(0..<5).map { _ in Attempt(lessonID:"a",exerciseID:"e",correct:false,difficulty:3) }
        XCTAssertEqual(state.recommendedLevel(lessonID:"a"),2)
    }
}

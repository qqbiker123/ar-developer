import Foundation

// Small dependency-free test runner: works with Command Line Tools alone.
// Assertions throw no hidden errors, every failure exits the process nonzero.
var assertionCount = 0
var failures = 0
func record(_ passed: Bool, _ message: String, file: StaticString, line: UInt) {
    assertionCount += 1
    if !passed { failures += 1; print("FAIL \(file):\(line) \(message)") }
}
func XCTAssertEqual<T:Equatable>(_ actual:T,_ expected:T,_ message:String = "",file:StaticString = #filePath,line:UInt = #line) { record(actual == expected,"\(message) expected \(expected), got \(actual)",file:file,line:line) }
func XCTAssertEqual(_ actual:Double,_ expected:Double,accuracy:Double,_ message:String = "",file:StaticString = #filePath,line:UInt = #line) { record(abs(actual-expected)<=accuracy,"\(message) expected \(expected), got \(actual)",file:file,line:line) }
func XCTAssertTrue(_ value:Bool,_ message:String = "",file:StaticString = #filePath,line:UInt = #line) { record(value,message,file:file,line:line) }
func XCTAssertFalse(_ value:Bool,_ message:String = "",file:StaticString = #filePath,line:UInt = #line) { record(!value,message,file:file,line:line) }
func XCTAssertGreaterThanOrEqual<T:Comparable>(_ a:T,_ b:T,_ message:String = "",file:StaticString = #filePath,line:UInt = #line) { record(a>=b,message,file:file,line:line) }
func XCTAssertNil<T>(_ value:T?,file:StaticString = #filePath,line:UInt = #line) { record(value == nil,"expected nil",file:file,line:line) }
func XCTFail(_ message:String,file:StaticString = #filePath,line:UInt = #line) { record(false,message,file:file,line:line) }
struct UnwrapFailure:Error {}
func XCTUnwrap<T>(_ value:T?,file:StaticString = #filePath,line:UInt = #line) throws -> T { guard let value else { XCTFail("unwrap failed",file:file,line:line);throw UnwrapFailure() }; return value }
func XCTAssertThrowsError<T>(_ expression:@autoclosure () throws -> T,file:StaticString = #filePath,line:UInt = #line) { do { _ = try expression();XCTFail("Expected an error",file:file,line:line) } catch { assertionCount += 1 } }
let tests=LearningCoreTests()
let cases:[(String,() throws -> Void)] = [
    ("Continuous learning and skipped questions",tests.testContinuousLearningRoutes),
    ("Equivalent numbers",tests.testEquivalentNumbers),
    ("Operator precedence",tests.testOperatorPrecedenceAndUnaryMinus),
    ("Structural polynomial equivalence",tests.testPolynomialEquivalenceIsStructural),
    ("Invalid input and domains",tests.testInvalidInputAndDomains),
    ("Root sets",tests.testRootSetsIgnoreOrderButNotMultiplicity),
    ("Entire content validation",tests.testEntireContentHasValidCanonicalAnswers),
    ("Guided teaching and preparatory sequence",tests.testGuidedTeachingAndPreparation),
    ("Old progress and ungraded reading",tests.testOldProgressDecodesAndReadingDoesNotGrade),
    ("Generator oracles, 7500 cases",tests.testGeneratorsAgainstIndependentOracles),
    ("Persistence including unfinished work",tests.testPersistenceRoundTripIncludesUnfinishedWork),
    ("Corruption preservation",tests.testCorruptFileIsPreserved),
    ("Spaced review and adaptive learning",tests.testSpacedReviewAndAdaptiveLevel)
]
for (name,test) in cases { let before=failures; do {try test()} catch {failures+=1;print("FAIL \(name): \(error)")};print("\(failures == before ? "PASS":"FAIL") \(name)") }
print("\(cases.count) suites · \(assertionCount) assertions · \(failures) failures")
exit(failures == 0 ? 0:1)

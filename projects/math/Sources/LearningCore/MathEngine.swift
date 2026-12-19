import Foundation

public enum CheckResult: Equatable { case correct, incorrect, invalid(String) }
public enum MathInputError: LocalizedError {
    case invalid(String)
    public var errorDescription: String? { if case let .invalid(s) = self { return s }; return nil }
}

// A bounded polynomial parser: equivalence is proved by comparing coefficients,
// never guessed from a handful of sample values. Division by a variable is rejected.
public struct Polynomial: Equatable {
    public var coefficients: [Double]
    public init(_ c: [Double]) {
        coefficients = c
        while coefficients.count > 1 && coefficients.last == 0 { coefficients.removeLast() }
    }
    public var constant: Double? { coefficients.count == 1 ? coefficients[0] : nil }
    public func equivalent(to other: Polynomial) -> Bool {
        for i in 0..<max(coefficients.count, other.coefficients.count) {
            let a = i < coefficients.count ? coefficients[i] : 0
            let b = i < other.coefficients.count ? other.coefficients[i] : 0
            if abs(a - b) > 1e-8 { return false }
        }
        return true
    }
    static func + (l: Polynomial, r: Polynomial) -> Polynomial {
        Polynomial((0..<max(l.coefficients.count,r.coefficients.count)).map { ( $0 < l.coefficients.count ? l.coefficients[$0] : 0) + ($0 < r.coefficients.count ? r.coefficients[$0] : 0) })
    }
    static prefix func - (p: Polynomial) -> Polynomial { Polynomial(p.coefficients.map { -$0 }) }
    static func * (l: Polynomial, r: Polynomial) throws -> Polynomial {
        guard l.coefficients.count + r.coefficients.count <= 34 else { throw MathInputError.invalid("Слишком высокая степень. Максимум — 32.") }
        var c = Array(repeating: 0.0, count: l.coefficients.count + r.coefficients.count - 1)
        for i in l.coefficients.indices { for j in r.coefficients.indices { c[i+j] += l.coefficients[i] * r.coefficients[j] } }
        guard c.allSatisfy({ $0.isFinite && abs($0) < 1e100 }) else { throw MathInputError.invalid("Слишком большие числа.") }
        return Polynomial(c)
    }
}
private enum Token: Equatable { case number(Double), x, op(Character), fn(String), end }
private struct Parser {
    var tokens: [Token] = []
    var index = 0
    var depth = 0
    init(_ input: String) throws {
        guard input.count <= 256 else { throw MathInputError.invalid("Сократите выражение до 256 символов.") }
        let s = input.lowercased().replacingOccurrences(of: ",", with: ".").replacingOccurrences(of: "−", with: "-").replacingOccurrences(of: "–", with: "-").replacingOccurrences(of: "×", with: "*").replacingOccurrences(of: "·", with: "*").replacingOccurrences(of: "÷", with: "/").replacingOccurrences(of: ":", with: "/").replacingOccurrences(of: "²", with: "^2").replacingOccurrences(of: "³", with: "^3").replacingOccurrences(of: "√", with: "sqrt")
        let chars = Array(s); var i = 0
        while i < chars.count {
            let c = chars[i]
            if c.isWhitespace { i += 1; continue }
            if c.isNumber || c == "." {
                let start = i; while i < chars.count && (chars[i].isNumber || chars[i] == ".") { i += 1 }
                guard let n = Double(String(chars[start..<i])), n.isFinite, abs(n) < 1e100 else { throw MathInputError.invalid("Проверьте запись числа.") }
                tokens.append(.number(n)); continue
            }
            if c == "x" || c == "х" { tokens.append(.x); i += 1; continue }
            if c == "π" { tokens.append(.number(.pi)); i += 1; continue }
            if c.isLetter {
                let start = i; while i < chars.count && chars[i].isLetter { i += 1 }
                let word = String(chars[start..<i])
                if word == "pi" { tokens.append(.number(.pi)) }
                else if ["sqrt","sin","cos","tan","ln","abs","exp"].contains(word) { tokens.append(.fn(word)) }
                else { throw MathInputError.invalid("Доступны числа, x, π, sqrt, sin, cos, tan, ln, abs, exp.") }
                continue
            }
            guard "+-*/^()%".contains(c) else { throw MathInputError.invalid("Не удалось распознать символ «\(c)».") }
            tokens.append(.op(c)); i += 1
        }
        tokens.append(.end)
    }
    var current: Token { tokens[index] }
    mutating func take(_ c: Character) -> Bool { if current == .op(c) { index += 1; return true }; return false }
    mutating func parse() throws -> Polynomial {
        guard current != .end else { throw MathInputError.invalid("Сначала введите ответ.") }
        let p = try expression()
        guard current == .end else { throw MathInputError.invalid("Проверьте скобки и знаки действий.") }
        guard p.coefficients.allSatisfy({ $0.isFinite && abs($0) < 1e100 }) else { throw MathInputError.invalid("Результат не является конечным числом.") }
        return p
    }
    mutating func expression() throws -> Polynomial {
        depth += 1; defer { depth -= 1 }
        guard depth < 64 else { throw MathInputError.invalid("Слишком много вложенных скобок.") }
        var p = try term()
        while true {
            if take("+") { p = p + (try term()) }
            else if take("-") { p = p + (-(try term())) }
            else { break }
        }
        return p
    }
    var startsPrimary: Bool {
        switch current { case .number, .x, .fn, .op("("): return true; default: return false }
    }
    mutating func term() throws -> Polynomial {
        var p = try unary()
        while true {
            if take("*") { p = try p * unary() }
            else if take("/") {
                let divisor = try unary()
                guard let n = divisor.constant else { throw MathInputError.invalid("Деление на выражение с x пока не поддерживается. Введите упрощённый многочлен.") }
                guard n != 0 else { throw MathInputError.invalid("Делить на ноль нельзя.") }
                p = Polynomial(p.coefficients.map { $0 / n })
            } else if startsPrimary { p = try p * unary() }
            else { break }
        }
        return p
    }
    mutating func unary() throws -> Polynomial {
        if take("+") { return try unary() }
        if take("-") { return -(try unary()) }
        return try power()
    }
    mutating func power() throws -> Polynomial {
        var p = try primary()
        while take("%") { p = Polynomial(p.coefficients.map { $0 / 100 }) }
        if take("^") {
            let exponent = try unary()
            guard let n = exponent.constant, n.isFinite, abs(n) <= 32 else { throw MathInputError.invalid("Показатель степени должен быть числом от −32 до 32.") }
            if let b = p.constant {
                guard !(b == 0 && n == 0) else { throw MathInputError.invalid("Нулевая степень нуля в этом курсе не определена.") }
                let result = pow(b,n)
                guard result.isFinite else { throw MathInputError.invalid("Эта степень не определена в действительных числах.") }
                p = Polynomial([result])
            } else {
                guard n >= 0 && n.rounded() == n else { throw MathInputError.invalid("Для x нужна целая неотрицательная степень.") }
                let base = p; p = Polynomial([1])
                for _ in 0..<Int(n) { p = try p * base }
            }
        }
        return p
    }
    mutating func primary() throws -> Polynomial {
        switch current {
        case .number(let n): index += 1; return Polynomial([n])
        case .x: index += 1; return Polynomial([0,1])
        case .op("("):
            index += 1; let p = try expression()
            guard take(")") else { throw MathInputError.invalid("Не хватает закрывающей скобки.") }; return p
        case .fn(let name):
            index += 1
            guard take("(") else { throw MathInputError.invalid("После \(name) откройте скобку: \(name)(число).") }
            let p = try expression()
            guard take(")"), let n = p.constant else { throw MathInputError.invalid("Функция принимает числовое выражение в скобках.") }
            let v: Double
            switch name { case "sqrt": v = sqrt(n); case "sin": v = sin(n); case "cos": v = cos(n); case "tan": v = tan(n); case "ln": v = log(n); case "exp": v = exp(n); default: v = abs(n) }
            guard v.isFinite else { throw MathInputError.invalid("Функция не определена для этого числа.") }; return Polynomial([v])
        default: throw MathInputError.invalid("Здесь ожидалось число, x или скобка.")
        }
    }
}

public enum AnswerChecker {
    public static func polynomial(_ input: String) throws -> Polynomial { var p = try Parser(input); return try p.parse() }
    public static func number(_ input: String) throws -> Double {
        guard let n = try polynomial(input).constant else { throw MathInputError.invalid("В этом задании ответ должен быть числом.") }; return n
    }
    public static func check(_ input: String, exercise: Exercise) -> CheckResult {
        let trimmed = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return .invalid("Сначала введите ответ.") }
        do {
            switch exercise.kind {
            case .numeric:
                // In a question asking for a percentage, 20 and 20% mean the
                // same answer. Ordinary numeric fractions still parse 20% as .2.
                let numericInput = exercise.answerUnit == "%" && trimmed.hasSuffix("%") ? String(trimmed.dropLast()) : trimmed
                let a = try number(numericInput), b = try number(exercise.answer)
                return abs(a-b) <= 1e-8 ? .correct : .incorrect
            case .expression:
                return try polynomial(trimmed).equivalent(to: polynomial(exercise.answer)) ? .correct : .incorrect
            case .choice, .text:
                let normalized: (String) -> String = { $0.lowercased().trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "ё", with: "е") }
                return normalized(trimmed) == normalized(exercise.answer) ? .correct : .incorrect
            case .numbers:
                let a = try trimmed.components(separatedBy: ";").map { try number($0) }.sorted()
                let b = try exercise.answer.components(separatedBy: ";").map { try number($0) }.sorted()
                return a.count == b.count && zip(a,b).allSatisfy { abs($0-$1) < 1e-8 } ? .correct : .incorrect
            }
        } catch { return .invalid(error.localizedDescription) }
    }
}

public enum ExerciseGenerator {
    /// Seeded and deterministic for reproducible verification and offline practice.
    public static func make(lessonID: String, level: Int, seed: UInt64) -> Exercise? {
        let n = Int(seed % 13) + 2, m = Int((seed / 13) % 9) + 2
        let d = min(5,max(1,level))
        let id = "generated-\(lessonID)-\(seed)"
        switch lessonID {
        case "count", "addition", "multiply", "order":
            let prompt = d <= 2 ? "Вычислите: \(n) + \(m) × \(d+1)." : "В коробке \(n) рядов по \(m) деталей. \(d) деталей забрали. Сколько осталось?"
            let value = d <= 2 ? n + m * (d+1) : n*m-d
            return Exercise(id:id,prompt:prompt,answer:String(value),hints:[d <= 2 ? "Слагаемое \(n) — отдельное количество. Сначала нужно посчитать одинаковые группы в произведении.":"Сначала найдите всё количество до того, как детали забрали: \(n) одинаковых рядов по \(m).", d <= 2 ? "Умножьте \(m) на \(d+1), затем прибавьте к результату \(n).":"Умножьте \(n) на \(m). Из общего количества уберите \(d) взятых деталей."],solution:d <= 2 ? ["Сначала считаем произведение: \(m) × \(d+1) = \(m*(d+1)). Умножение выполняется раньше сложения.","Прибавляем отдельное количество: \(n) + \(m*(d+1)) = \(value).","Проверка: если из \(value) убрать добавленное \(n), останется \(m*(d+1))."]:["Изначально было \(n) × \(m) = \(n*m) деталей: рядов \(n), в каждом \(m).","Убираем взятые: \(n*m) − \(d) = \(value).","Проверка: \(value) оставшихся + \(d) взятых = \(n*m) исходных."],difficulty:d)
        case "fractions", "fraction-ops":
            let denominator = m+d, a = n % (denominator-1)+1
            return Exercise(id:id,prompt:"Найдите \(a)/\(denominator) от \(denominator*n).",answer:String(a*n),hints:["Нижнее число \(denominator) показывает, на сколько равных частей делим всё количество \(denominator*n). Пока найдите одну такую часть.","Одна часть — \(denominator*n) : \(denominator). Верхнее число \(a) показывает, сколько таких частей нужно взять."],solution:["Делим целое на \(denominator) равных частей: \(denominator*n) : \(denominator) = \(n). Это одна доля.","Берём \(a) таких долей: \(n) × \(a) = \(n*a).","Проверка: \(a) меньше \(denominator), поэтому найденная часть \(n*a) должна быть меньше целого \(denominator*n). Так и получилось."],difficulty:d)
        case "linear":
            let b = m*d, c = n*m+b
            return Exercise(id:id,prompt:"Решите уравнение \(m)x + \(b) = \(c).",answer:String(n),hints:["\(m)x означает \(m) одинаковых частей x. Сначала уберём отдельную добавку \(b), чтобы остались только эти части.","Вычтите \(b) с обеих сторон равенства, затем разделите обе стороны на число частей \(m)."],solution:["Вычитаем \(b) с обеих сторон: \(m)x = \(c) − \(b) = \(n*m). Равенство сохраняется, потому что действие одинаковое.","\(m) одинаковых частей дают \(n*m). Одна часть x = \(n*m) : \(m) = \(n).","Проверяем исходное уравнение: \(m) × \(n) + \(b) = \(m*n)+\(b) = \(c)."],difficulty:d)
        case "percent":
            let percent = (m % 5+1)*10, whole = n*100
            return Exercise(id:id,prompt:"Найдите \(percent)% от \(whole).",answer:String(whole*percent/100),hints:["Всё число \(whole) принимаем за 100%. Один процент — одна из ста равных частей. Сначала разделите целое на 100.","Найдите \(whole) : 100. Затем возьмите \(percent) таких частей: умножьте результат на \(percent)."],solution:["Один процент: \(whole) : 100 = \(n).","\(percent)% — это \(percent) таких частей: \(n) × \(percent) = \(whole*percent/100).","Проверка: \(percent) меньше 100, поэтому результат меньше исходного числа \(whole)."],difficulty:d)
        case "patterns", "sequences":
            let step = m+d
            return Exercise(id:id,prompt:"Указано правило: каждый раз прибавлять \(step). Продолжите: \(n), \(n+step), \(n+2*step), …",answer:String(n+3*step),hints:["Правило уже задано: прибавлять \(step) к предыдущему числу. Последнее известное число — \(n+2*step).","Выполните ещё один такой переход: \(n+2*step) + \(step)."],solution:["Проверяем предыдущие переходы: \(n) + \(step) = \(n+step), затем \(n+step) + \(step) = \(n+2*step).","Продолжаем тем же действием: \(n+2*step) + \(step) = \(n+3*step). Правило не меняется."],difficulty:d)
        default: return nil
        }
    }
}

// Optional future tutors must be explicit plug-ins. Core learning never calls a model.
public protocol LocalTutorProvider {
    var name: String { get }
    func explain(question: String, lesson: Lesson) async throws -> String
}

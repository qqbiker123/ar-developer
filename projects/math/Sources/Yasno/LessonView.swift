import SwiftUI
import LearningCore

struct LessonView:View {
    @EnvironmentObject var store:AppStore
    var lesson:Lesson
    @State private var tab = 0
    @State private var studyMode = 0
    @State private var showCoach = false
    @State private var feedback:CheckResult?
    @State private var stepText = ""
    @State private var lastPrimaryAction = Date.distantPast
    @FocusState private var answerFocused:Bool
    var tasks:[Exercise] { store.currentExercises }
    var current:Exercise? { tasks.indices.contains(store.exerciseIndex) ? tasks[store.exerciseIndex]:nil }
    var complete:Bool { !tasks.isEmpty && tasks.allSatisfy{store.draft($0).solved} }
    var nextPending:Int? { LearningFlow.nextPending(after:store.exerciseIndex,count:tasks.count,solved:Set(tasks.indices.filter { store.draft(tasks[$0]).solved })) }
    var nextLesson:Lesson? { store.nextLesson(after:lesson) }
    var reading:ReadingProgress { store.reading(lesson) }
    var theoryIndex:Int { min(max(0,reading.theoryIndex),max(0,lesson.theory.count-1)) }
    var exampleIndex:Int { min(max(0,reading.exampleIndex),max(0,lesson.examples.count-1)) }
    var primaryTitle:String {
        if studyMode == 0 {
            if tab == 0 { return theoryIndex < lesson.theory.count-1 ? "Следующий шаг":"Разобрать пример" }
            if tab == 1, lesson.examples.indices.contains(exampleIndex), reading.exampleSteps < lesson.examples[exampleIndex].steps.count { return "Следующий шаг примера" }
            return "Попробовать самому"
        }
        if complete { return store.runID != nil ? "Продолжить практику" : nextLesson != nil ? "Следующий урок":"Выбрать тему" }
        if let current, store.draft(current).solved { return nextPending.map { $0 > store.exerciseIndex ? "Следующее задание":"К оставшимся заданиям" } ?? "Выбрать тему" }
        return "Проверить ответ"
    }
    var actionDetail:String {
        if studyMode == 0 { return "Можно читать в своём темпе и в любой момент перейти к практике" }
        if complete {
            if store.runID != nil { return "Новая серия · уровень \(store.state.recommendedLevel(lessonID:lesson.id))" }
            return nextLesson.map { "Дальше: \($0.title) · \($0.gradeLabel)" } ?? "Все доступные уроки этого раздела пройдены"
        }
        if let current, store.draft(current).solved { return "Верно · решено \(tasks.filter{store.draft($0).solved}.count) из \(tasks.count)" }
        if case .invalid(let message)? = feedback { return message }
        if feedback == .incorrect { return "Попробуйте ещё раз или откройте подсказку" }
        return "Черновик и ответы сохраняются автоматически"
    }
    var body:some View {
        GeometryReader { geometry in
            ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:24) {
                    HStack(alignment:.top) {
                        VStack(alignment:.leading,spacing:10) { Text("\(lesson.subject.uppercased()) / \(lesson.gradeLabel.uppercased())\(store.runID == nil ? "":" / ТРЕНИРОВКА")").eyebrow(); Text(lesson.title).font(.system(size:30,weight:.bold,design:.rounded)); Text(lesson.subtitle).font(.system(size:13)).foregroundStyle(.secondary) }
                        Spacer()
                        VStack(alignment:.trailing,spacing:7) { Text("\(tasks.filter{store.draft($0).solved}.count) / \(tasks.count)").font(.system(size:20,weight:.semibold,design:.rounded)); Text("заданий пройдено").font(.system(size:10)).foregroundStyle(.secondary) }
                    }.id("lesson-top")
                    Picker("Режим урока",selection:$studyMode) { Text("Сначала разобраться").tag(0);Text("Практика").tag(1) }.pickerStyle(.segmented).labelsHidden().frame(maxWidth:410)
                    if complete && studyMode == 1 { completionCard }
                    if studyMode == 0 {
                        theoryColumn.frame(maxWidth:800).frame(maxWidth:.infinity).id("reading")
                    } else if geometry.size.width >= 835 {
                        let columnWidth = (min(1200,geometry.size.width)-84)/2
                        HStack(alignment:.top,spacing:24) { theoryColumn.frame(width:columnWidth); exerciseColumn.frame(width:columnWidth).id("practice") }
                    } else {
                        VStack(alignment:.leading,spacing:24) { theoryColumn; exerciseColumn.id("practice") }
                    }
                }.padding(30).frame(maxWidth:1200).frame(maxWidth:.infinity)
            }
            .safeAreaInset(edge:.bottom,spacing:0) { actionBar }
            .onChange(of:studyMode) { _,mode in
                store.updateReading(lesson){$0.mode=mode;if mode == 1 {$0.practiceOpened=true} }
                withAnimation(.easeOut(duration:0.18)) { proxy.scrollTo("lesson-top",anchor:.top) }
            }
            .onChange(of:tab) { _,value in
                store.updateReading(lesson){$0.materialTab=value}
                if studyMode == 0 { withAnimation(.easeOut(duration:0.18)) { proxy.scrollTo("reading",anchor:.top) } }
            }
            .onChange(of:reading.theoryIndex) { _,_ in
                if studyMode == 0 { withAnimation(.easeOut(duration:0.18)) { proxy.scrollTo("reading",anchor:.top) } }
            }
            .onChange(of:store.exerciseIndex) { _,_ in
                feedback = nil; stepText = ""
                withAnimation(.easeOut(duration:0.18)) { proxy.scrollTo("practice",anchor:.top) }
                answerFocused = current.map { $0.kind != .choice && !store.draft($0).solved } ?? false
            }
            }
        }
        .onAppear { tab=min(2,max(0,reading.materialTab ?? 0));studyMode = store.runID != nil ? 1:reading.mode ?? (reading.practiceOpened || complete ? 1:0) }
        .sheet(isPresented:$showCoach) { if let current { ExerciseCoachView(exercise:current,lesson:lesson).environmentObject(store) } }
    }
    var completionCard:some View {
        HStack(spacing:18) { completionSummary.frame(maxWidth:.infinity,alignment:.leading); forwardButton }
            .padding(22).frame(maxWidth:.infinity,alignment:.leading).background(Style.green.opacity(0.09),in:RoundedRectangle(cornerRadius:18))
    }
    var completionSummary:some View {
        HStack(spacing:15) {
            Image(systemName:"checkmark.seal.fill").font(.system(size:32)).foregroundStyle(Style.green)
            VStack(alignment:.leading,spacing:7) {
                Text(store.runID == nil ? "Урок завершён":"Тренировка завершена").font(.system(size:20,weight:.semibold,design:.rounded))
                Text(actionDetail).font(.system(size:13)).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
                Text("Результат сохранён · повторение запланировано").font(.system(size:10)).foregroundStyle(.secondary)
            }
        }
    }
    var forwardButton:some View {
        Button { performPrimaryAction() } label: { Label(primaryTitle,systemImage:"arrow.right") }.buttonStyle(PrimaryButton())
    }
    var actionBar:some View {
        HStack(spacing:13) {
            if studyMode == 0 {
                Button { if tab == 0 { store.updateReading(lesson){$0.theoryIndex=max(0,theoryIndex-1)} } else { tab=0 } } label: { Image(systemName:"chevron.left") }.buttonStyle(SoftButton()).disabled(tab == 0 && theoryIndex == 0).help("Назад в объяснении")
                VStack(alignment:.leading,spacing:5) {
                    Text(tab == 0 ? "Объяснение · шаг \(theoryIndex+1) из \(lesson.theory.count)":tab == 1 ? "Пример вместе":"Короткая памятка").font(.system(size:13,weight:.semibold))
                    Text(actionDetail).font(.system(size:11)).foregroundStyle(.secondary).lineLimit(2)
                }.frame(maxWidth:.infinity,alignment:.leading)
                Button("К практике") { studyMode=1 }.buttonStyle(SoftButton())
                Button { performPrimaryAction() } label: { Label(primaryTitle,systemImage:"arrow.right") }.buttonStyle(PrimaryButton()).keyboardShortcut(.defaultAction)
            } else {
            Button { store.exerciseIndex = max(0,store.exerciseIndex-1) } label: { Image(systemName:"chevron.left").frame(width:12) }
                .buttonStyle(SoftButton()).disabled(store.exerciseIndex == 0).help("Предыдущее задание")
            VStack(alignment:.leading,spacing:5) {
                Text(complete ? (store.runID == nil ? "Можно идти дальше":"Готовы к новой серии") : "Задание \(store.exerciseIndex+1) из \(tasks.count)").font(.system(size:13,weight:.semibold))
                Text(actionDetail).font(.system(size:11)).foregroundStyle(.secondary).lineLimit(2)
            }.frame(maxWidth:.infinity,alignment:.leading)
            if complete {
                Button(store.runID == nil ? "Прогресс":"К уроку") { if store.runID == nil { store.navigate(.progress) } else { store.open(lesson) } }.buttonStyle(SoftButton())
            } else if let current, !store.draft(current).solved {
                Button { hint(current) } label: { Image(systemName:"lightbulb") }.buttonStyle(SoftButton()).help("\(store.draft(current).hintsShown < current.hints.count ? "Подсказка":"Показать разбор")")
            }
            Button { performPrimaryAction() } label: { Label(primaryTitle,systemImage:complete || current.map({store.draft($0).solved}) == true ? "arrow.right":"checkmark") }
                .buttonStyle(PrimaryButton()).keyboardShortcut(.defaultAction)
                .disabled(!complete && current.map { !store.draft($0).solved && store.draft($0).answer.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty } == true)
            }
        }.frame(maxWidth:1140).padding(.horizontal,25).padding(.vertical,14).frame(maxWidth:.infinity)
            .background(.regularMaterial).overlay(alignment:.top) { Divider() }
    }
    func performPrimaryAction() {
        // A double click (or Return forwarded by a text field) must not skip a step.
        let now = Date()
        guard now.timeIntervalSince(lastPrimaryAction) > 0.2 else { return }
        lastPrimaryAction = now
        if studyMode == 0 {
            if tab == 0 {
                if theoryIndex < lesson.theory.count-1 { store.updateReading(lesson){$0.theoryIndex=theoryIndex+1} }
                else { tab=1 }
            } else if tab == 1, lesson.examples.indices.contains(exampleIndex), reading.exampleSteps < lesson.examples[exampleIndex].steps.count {
                store.updateReading(lesson){$0.exampleSteps+=1}
            } else { studyMode=1 }
            return
        }
        if complete {
            if store.runID != nil { store.startPractice(lesson,level:store.state.recommendedLevel(lessonID:lesson.id)) }
            else { store.advanceCourse(from:lesson) }
        } else if let current {
            if store.draft(current).solved, let nextPending { store.exerciseIndex = nextPending }
            else { feedback = store.submit(current) }
        }
    }
    var theoryColumn:some View {
        VStack(alignment:.leading,spacing:20) {
            LessonReadingView(lesson:lesson,tab:$tab)
            if !lesson.prerequisites.isEmpty {
                VStack(alignment:.leading,spacing:10) {
                    Text("Если нужна опора").eyebrow()
                    ForEach(lesson.prerequisites,id:\.self) { id in
                        if let l = store.lessons.first(where:{$0.id == id}) {
                            Button { store.open(l) } label: { Label(l.title,systemImage:"arrow.turn.up.left").padding(.vertical,5).frame(maxWidth:.infinity,alignment:.leading) }.buttonStyle(ResponsiveButtonStyle()).foregroundStyle(Style.green).font(.system(size:13))
                        }
                    }
                }.padding(5)
            }
        }
    }
    var exerciseColumn:some View {
        VStack(alignment:.leading,spacing:19) {
            HStack { Text("Ваша практика").font(.system(size:17,weight:.semibold,design:.rounded)); Spacer(); Text("Без таймера").font(.system(size:11)).foregroundStyle(.secondary) }.frame(height:29)
            HStack(spacing:8) { ForEach(Array(tasks.enumerated()),id:\.element.id) { index,e in Button { store.exerciseIndex = index } label: { Text(store.draft(e).solved ? "✓":"\(index+1)").font(.system(size:12,weight:.semibold)).frame(width:40,height:36).foregroundStyle(index == store.exerciseIndex ? .white:store.draft(e).solved ? Style.green:.secondary).background(index == store.exerciseIndex ? Style.deepGreen:store.draft(e).solved ? Style.green.opacity(0.08):Color.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:8)) }.buttonStyle(ResponsiveButtonStyle()).help(e.checkpoint ? "Проверка понимания":"Тренировка").accessibilityLabel("Задание \(index+1)\(store.draft(e).solved ? ", решено":"")") }; Spacer() }
            if let e = current {
                let d = store.draft(e)
                VStack(alignment:.leading,spacing:19) {
                    HStack { Text(e.checkpoint ? "ПРОВЕРКА ПОНИМАНИЯ":"ПОПРОБУЙТЕ САМИ").eyebrow(); Spacer(); Text("Уровень \(e.difficulty)").font(.system(size:10)).foregroundStyle(.secondary) }
                    Text(e.prompt).font(.system(size:20,weight:.medium,design:.rounded)).lineSpacing(5).fixedSize(horizontal:false,vertical:true).textSelection(.enabled)
                    if !d.solved { Button { hint(e) } label: { Label("Не понимаю условие — разберём вместе",systemImage:"bubble.left.and.text.bubble.right").padding(.vertical,6).frame(maxWidth:.infinity,alignment:.leading) }.buttonStyle(ResponsiveButtonStyle()).font(.system(size:13,weight:.medium)).foregroundStyle(Style.green) }
                    if e.kind == .choice {
                        ForEach(e.choices,id:\.self) { choice in Button { store.updateDraft(e){$0.answer = choice}; feedback = nil } label: { HStack(alignment:.top,spacing:11) { Image(systemName:d.answer == choice ? "largecircle.fill.circle":"circle").foregroundStyle(d.answer == choice ? Style.green:.secondary); Text(choice).font(.system(size:14)); Spacer() }.padding(13).frame(maxWidth:.infinity,alignment:.leading).background(d.answer == choice ? Style.green.opacity(0.08):Color.primary.opacity(0.035),in:RoundedRectangle(cornerRadius:10)).overlay(RoundedRectangle(cornerRadius:10).stroke(d.answer == choice ? Style.green.opacity(0.5):.clear)) }.buttonStyle(ResponsiveButtonStyle()).accessibilityAddTraits(d.answer == choice ? .isSelected:[]).disabled(d.solved) }
                    } else {
                        Text(e.answerUnit == "%" ? "Ответ в процентах — можно со знаком %":e.kind == .numbers ? "Все ответы через ; (порядок не важен)":e.kind == .expression ? "Выражение с x":"Число, дробь или числовое выражение").font(.system(size:11)).foregroundStyle(.secondary)
                        TextField("Ваш ответ",text:Binding(get:{store.draft(e).answer},set:{value in store.updateDraft(e){$0.answer=value}; feedback = nil})).textFieldStyle(.plain).font(.system(size:23,weight:.medium,design:.rounded)).padding(15).background(Style.background,in:RoundedRectangle(cornerRadius:12)).overlay(RoundedRectangle(cornerRadius:12).stroke(answerFocused ? Style.green:Style.line,lineWidth:1.5)).contentShape(Rectangle()).onTapGesture { answerFocused = true }.focused($answerFocused).disabled(d.solved).onSubmit { performPrimaryAction() }.accessibilityLabel("Ваш ответ")
                        if store.state.preferences.showKeyboard && !d.solved {
                            LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:5),count:6),spacing:5) { ForEach(["/","×","−","(",")","^","x","²","sqrt(","pi",",",";"],id:\.self) { key in
                                Button { store.updateDraft(e){$0.answer += key == "²" ? "^2":key}; answerFocused = true } label: {
                                    Text(key).font(.system(size:13,design:.monospaced)).frame(maxWidth:.infinity).frame(height:38).background(Color.primary.opacity(0.045),in:RoundedRectangle(cornerRadius:7))
                                }.buttonStyle(ResponsiveButtonStyle()).help("Вставить \(key)")
                            } }
                        }
                    }
                    if d.solved {
                        Label("Верно. Хорошая работа!",systemImage:"checkmark.circle.fill").font(.system(size:14,weight:.semibold)).foregroundStyle(Style.green)
                        ForEach(e.solution,id:\.self) { Text($0).font(.system(size:12)).foregroundStyle(.secondary).lineSpacing(4) }
                        forwardButton
                    } else {
                        if let feedback {
                            switch feedback {
                            case .incorrect: Text(incorrectExplanation(e)).font(.system(size:12)).foregroundStyle(Style.orange).lineSpacing(4)
                            case .invalid(let message): Text(message).font(.system(size:12)).foregroundStyle(Style.orange)
                            case .correct: EmptyView()
                            }
                        }
                        HStack { Button { hint(e) } label: { Label("Подсказки и разбор вместе",systemImage:"lightbulb") }.buttonStyle(ResponsiveButtonStyle()).font(.system(size:12)).foregroundStyle(Style.green); Spacer(); if d.attempts > 0 { Text("Попыток: \(d.attempts)").font(.system(size:10)).foregroundStyle(.secondary) } }
                    }
                    if d.hintsShown > 0 {
                        VStack(alignment:.leading,spacing:12) { ForEach(0..<min(d.hintsShown,e.hints.count),id:\.self) { i in Text("\(i+1). " + e.hints[i]).font(.system(size:12)).lineSpacing(4) }; if d.revealed { Divider(); Text("Разбор").font(.system(size:12,weight:.bold)); ForEach(e.solution,id:\.self) { Text($0).font(.system(size:12)).lineSpacing(4) }; Text("Ответ: " + e.answer).font(.system(size:15,weight:.semibold)); Text("Ответ с открытым разбором сохранится как решение с помощью.").font(.system(size:10)).foregroundStyle(.secondary) } }.padding(15).frame(maxWidth:.infinity,alignment:.leading).background(Style.orange.opacity(0.065),in:RoundedRectangle(cornerRadius:12))
                    }
                }.surface()
                scratch(e)
                HStack { Button { tab = 1; studyMode=0; store.updateReading(lesson){$0.exampleIndex=(exampleIndex+1) % lesson.examples.count;$0.exampleSteps=1} } label: { Label("Другой пример",systemImage:"arrow.triangle.2.circlepath") }.buttonStyle(SoftButton()); Spacer(); Button("Ещё практика") { store.startPractice(lesson,level:store.state.recommendedLevel(lessonID:lesson.id)) }.buttonStyle(SoftButton()) }
                if store.accuracy(lesson.id).map({$0 < 0.5}) == true {
                    Text("Можно снизить нагрузку: откройте «Объяснить другим способом» или урок из блока «Если нужна опора». Повторение уже доступно в любое время.").font(.system(size:12)).foregroundStyle(.secondary).padding(15).background(Style.green.opacity(0.04),in:RoundedRectangle(cornerRadius:12))
                }
            }
        }
    }
    func hint(_ exercise:Exercise) {
        store.updateDraft(exercise) { $0.hintsShown=max(1,$0.hintsShown) }
        showCoach=true
    }
    func incorrectExplanation(_ exercise:Exercise) -> String {
        if let mistakes=exercise.coaching?.mistakes {
            for mistake in mistakes {
                var comparison=exercise;comparison.answer=mistake.answer
                if AnswerChecker.check(store.draft(exercise).answer,exercise:comparison) == .correct { return mistake.explanation }
            }
        }
        return "Ответ пока не подошёл. " + (exercise.hints.first ?? "Откройте разбор вместе: начнём с того, что известно и что нужно найти.")
    }
    func scratch(_ e:Exercise) -> some View {
        VStack(alignment:.leading,spacing:14) {
            HStack { Label("Ход решения",systemImage:"pencil.line").font(.system(size:14,weight:.semibold)); Spacer(); Text("Сохраняется автоматически").font(.system(size:9)).foregroundStyle(.tertiary) }
            ForEach(Array(store.draft(e).steps.enumerated()),id:\.offset) { i,step in HStack(alignment:.top) { Text("\(i+1).").foregroundStyle(.secondary); Text(step).textSelection(.enabled); Spacer() }.font(.system(size:12)) }
            HStack { TextField("Записать шаг…",text:$stepText).textFieldStyle(.roundedBorder).onSubmit{appendStep(e)}; Button { appendStep(e) } label: { Image(systemName:"plus") }.help("Добавить шаг"); Button { store.updateDraft(e){if !$0.steps.isEmpty{$0.steps.removeLast()}} } label: { Image(systemName:"arrow.uturn.backward") }.disabled(store.draft(e).steps.isEmpty).help("Вернуться на предыдущий шаг") }
            TextEditor(text:Binding(get:{store.draft(e).scratch},set:{s in store.updateDraft(e){$0.scratch=s}})).font(.system(size:13,design:.monospaced)).scrollContentBackground(.hidden).frame(minHeight:95).padding(8).background(Style.background,in:RoundedRectangle(cornerRadius:8)).accessibilityLabel("Черновик")
            Text("Черновик и шаги — для ваших рассуждений. Автоматически проверяется конечный ответ.").font(.system(size:10)).foregroundStyle(.secondary)
        }.surface()
    }
    func appendStep(_ exercise:Exercise) { let s=stepText.trimmingCharacters(in:.whitespacesAndNewlines); guard !s.isEmpty else{return}; store.updateDraft(exercise){$0.steps.append(s)}; stepText="" }
}

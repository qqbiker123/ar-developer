import SwiftUI
import LearningCore

struct LessonReadingView:View {
    @EnvironmentObject var store:AppStore
    var lesson:Lesson
    @Binding var tab:Int
    @State private var showAll = false
    @State private var showSimpler = false
    var reading:ReadingProgress { store.reading(lesson) }
    var stepIndex:Int { min(max(0,reading.theoryIndex),max(0,lesson.theory.count-1)) }
    var exampleIndex:Int { min(max(0,reading.exampleIndex),max(0,lesson.examples.count-1)) }
    var body:some View {
        VStack(alignment:.leading,spacing:20) {
            Picker("Материал",selection:$tab) { Text("Понять").tag(0);Text("Пример вместе").tag(1);Text("Памятка").tag(2) }.pickerStyle(.segmented).labelsHidden()
            if tab == 0 {
                Text(lesson.goal ?? lesson.subtitle).font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(4).fixedSize(horizontal:false,vertical:true)
                HStack {
                    Text(showAll ? "Всё объяснение":"Шаг \(stepIndex+1) из \(lesson.theory.count)").font(.system(size:12,weight:.semibold)).foregroundStyle(Style.green)
                    Spacer()
                    Button(showAll ? "Читать по шагам":"Показать всё") { showAll.toggle() }.buttonStyle(ResponsiveButtonStyle()).font(.system(size:11))
                }
                if showAll {
                    ForEach(Array(lesson.theory.enumerated()),id:\.offset) { i,step in stepCard(step,index:i) }
                } else if lesson.theory.indices.contains(stepIndex) {
                    stepCard(lesson.theory[stepIndex],index:stepIndex)
                    HStack {
                        Button { store.updateReading(lesson){$0.theoryIndex=max(0,stepIndex-1)} } label: { Label("Назад в объяснении",systemImage:"chevron.left") }.buttonStyle(SoftButton()).disabled(stepIndex == 0)
                        Spacer()
                        if stepIndex < lesson.theory.count-1 {
                            Button("Понятно, следующий шаг") { store.updateReading(lesson){$0.theoryIndex=stepIndex+1} }.buttonStyle(PrimaryButton())
                        } else {
                            Button("Разобрать пример") { tab=1 }.buttonStyle(PrimaryButton())
                        }
                    }
                }
                Button { showSimpler.toggle() } label: { Label("Объяснить другим способом",systemImage:"lightbulb") }.buttonStyle(SoftButton())
                if showSimpler {
                    Text(lesson.simpler).font(.system(size:16)).lineSpacing(7).padding(20).frame(maxWidth:.infinity,alignment:.leading).background(Style.orange.opacity(0.07),in:RoundedRectangle(cornerRadius:14))
                }
                if let id = lesson.introductionLessonID, let intro=store.lessons.first(where:{$0.id == id}) {
                    Button { store.open(intro) } label: {
                        HStack(alignment:.top,spacing:12) { Image(systemName:"arrow.turn.up.left");VStack(alignment:.leading,spacing:5) { Text("Начать с более простого").fontWeight(.semibold); Text(intro.title).font(.caption) };Spacer();Image(systemName:"arrow.right") }.padding(18).frame(maxWidth:.infinity,alignment:.leading).background(Style.green.opacity(0.07),in:RoundedRectangle(cornerRadius:14))
                    }.buttonStyle(ResponsiveButtonStyle())
                }
            } else if tab == 1, lesson.examples.indices.contains(exampleIndex) {
                let example = lesson.examples[exampleIndex]
                let visible = min(max(1,reading.exampleSteps),example.steps.count)
                VStack(alignment:.leading,spacing:21) {
                    Text("ПРИМЕР \(exampleIndex+1) · РАЗБИРАЕМ ВМЕСТЕ").eyebrow()
                    Text(example.problem).font(.system(size:21,weight:.semibold,design:.rounded)).lineSpacing(6)
                    Text("Открывайте по одному шагу. В каждом важно понять не только действие, но и его причину.").font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(4)
                    ForEach(0..<visible,id:\.self) { i in
                        HStack(alignment:.top,spacing:13) { Text("\(i+1)").font(.system(size:12,weight:.bold)).foregroundStyle(Style.green).frame(width:27,height:27).background(Style.green.opacity(0.08),in:Circle());Text(example.steps[i]).font(.system(size:16)).lineSpacing(7).fixedSize(horizontal:false,vertical:true).textSelection(.enabled) }
                    }
                    if visible < example.steps.count {
                        Button("Почему и что делаем дальше?") { store.updateReading(lesson){$0.exampleSteps=visible+1} }.buttonStyle(PrimaryButton())
                    } else {
                        Label(example.answer,systemImage:"checkmark.circle").font(.system(size:22,weight:.medium,design:.rounded)).foregroundStyle(Style.green).padding(18).frame(maxWidth:.infinity,alignment:.leading).background(Style.green.opacity(0.06),in:RoundedRectangle(cornerRadius:12))
                    }
                    Button("Другой пример — с первого шага") { store.updateReading(lesson) { $0.exampleIndex=(exampleIndex+1)%lesson.examples.count;$0.exampleSteps=1 } }.buttonStyle(SoftButton())
                }.surface()
            } else if tab == 2 {
                VStack(alignment:.leading,spacing:18) { Text("Памятка после объяснения").font(.system(size:21,weight:.semibold,design:.rounded));Text("Здесь короткие правила для повторения. Если они пока непонятны, вернитесь во вкладку «Понять» — там начинаем с примера.").font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(5);ForEach(lesson.summary,id:\.self){Text($0).font(.system(size:16)).lineSpacing(6).textSelection(.enabled);Divider()} }.surface()
            }
            if let glossary = lesson.glossary, !glossary.isEmpty {
                DisclosureGroup {
                    VStack(alignment:.leading,spacing:16) { ForEach(glossary,id:\.term) { item in VStack(alignment:.leading,spacing:5) { Text(item.term).font(.system(size:14,weight:.semibold));Text(item.meaning).font(.system(size:14)).foregroundStyle(.secondary).lineSpacing(5) } } }.padding(.top,14)
                } label: { Label("Что означают слова и обозначения",systemImage:"text.book.closed").font(.system(size:13,weight:.medium)) }.surface()
            }
            Button("Начать объяснение сначала") { tab=0;store.updateReading(lesson){$0.theoryIndex=0;$0.exampleSteps=1};showAll=false }.buttonStyle(ResponsiveButtonStyle()).font(.system(size:11)).foregroundStyle(.secondary)
        }
    }
    func stepCard(_ step:TheoryStep,index:Int) -> some View {
        VStack(alignment:.leading,spacing:20) {
            Text(step.title).font(.system(size:24,weight:.semibold,design:.rounded)).fixedSize(horizontal:false,vertical:true)
            ForEach(Array(step.body.components(separatedBy:"\n\n").enumerated()),id:\.offset) { _,paragraph in Text(paragraph).font(.system(size:17)).lineSpacing(8).fixedSize(horizontal:false,vertical:true).textSelection(.enabled) }
            if let diagram = step.diagram { TeachingIllustration(kind:diagram) }
        }.surface()
    }
}

struct FractionLabel:View {
    var top:String
    var bottom:String
    var body:some View { VStack(spacing:5) { Text(top);Rectangle().frame(width:45,height:1.5);Text(bottom) }.font(.system(size:25,weight:.medium,design:.rounded)).foregroundStyle(Style.green).accessibilityElement(children:.ignore).accessibilityLabel("\(top) разделить на \(bottom)") }
}
struct TeachingIllustration:View {
    var kind:String
    @State private var batches=1
    var body:some View {
        VStack(alignment:.leading,spacing:17) {
            if kind == "ratioParts" {
                Text("Одна мерка — один одинаковый стакан").font(.system(size:13,weight:.medium))
                partRow("Сок",count:2*batches,color:Style.orange)
                partRow("Вода",count:3*batches,color:Style.green)
                Text("Сока \(2*batches), воды \(3*batches), всего \(5*batches) мерок. Отношение по-прежнему 2 : 3.").font(.system(size:13)).lineSpacing(5)
                Stepper("Порций по рецепту: \(batches)",value:$batches,in:1...3).font(.system(size:12))
            } else if kind == "proportionScale" {
                HStack(spacing:25) { FractionLabel(top:"2",bottom:"3");Text("=").font(.title2);FractionLabel(top:"4",bottom:"6");Spacer();VStack(alignment:.leading,spacing:8) { Text("Верх: 2 × 2 = 4");Text("Низ: 3 × 2 = 6") }.font(.system(size:13,weight:.medium)) }
                Text("Оба числа умножили на 2. Поэтому дробь обозначает то же количество.").font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(4)
            } else if kind == "percentGrid" {
                LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:3),count:10),spacing:3) { ForEach(0..<100,id:\.self){ i in RoundedRectangle(cornerRadius:2).fill(i<20 ? Style.orange:Style.green.opacity(0.09)).frame(height:13) } }
                Text("20 закрашенных клеток из 100 — это 20%.").font(.system(size:13,weight:.medium))
            } else if kind == "areaGrid" {
                VStack(spacing:3) { ForEach(0..<3,id:\.self){_ in HStack(spacing:3){ForEach(0..<4,id:\.self){_ in Rectangle().fill(Style.green.opacity(0.18)).overlay(Rectangle().stroke(Style.green.opacity(0.5))).frame(width:36,height:36)}}} }.frame(maxWidth:.infinity)
                Text("3 ряда по 4 квадрата: 3 × 4 = 12 квадратных единиц.").font(.system(size:13)).foregroundStyle(.secondary)
            } else if kind == "groups" {
                VStack(alignment:.leading,spacing:13) { ForEach(1...3,id:\.self){i in HStack { Text("Пакет \(i)").font(.caption).frame(width:65,alignment:.leading);ForEach(0..<2,id:\.self){_ in Circle().fill(Style.orange).frame(width:23,height:23)}}} }
                Text("Три пакета по два: 2 + 2 + 2 = 6.").font(.system(size:14,weight:.medium))
            } else if kind == "functionMachine" {
                HStack(spacing:10) { ForEach(["3","→","×2","→","6","→","+1","→","7"],id:\.self){Text($0).font(.system(size:18,weight:.medium,design:.rounded)).foregroundStyle(Style.green)} }
                Text("Вход 3 → сначала умножили на 2 → затем прибавили 1 → получили 7.").font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(4)
            } else if kind == "fraction" {
                HStack(spacing:4) { ForEach(0..<4,id:\.self){i in Rectangle().fill(i == 0 ? Style.orange:Style.green.opacity(0.1)).frame(height:55)} }
                Text("Одна из четырёх равных частей: 1/4.").font(.system(size:14,weight:.medium))
            } else if kind == "fractionSubtract" {
                HStack(spacing:15) { FractionLabel(top:"1",bottom:"2");Text("=");FractionLabel(top:"3",bottom:"6") }
                HStack(spacing:15) { FractionLabel(top:"1",bottom:"3");Text("=");FractionLabel(top:"2",bottom:"6") }
                Text("Теперь доли одинаковые: 3 шестых − 2 шестых = 1 шестая.").font(.system(size:14)).lineSpacing(5)
            } else { InteractiveVisual(kind:kind) }
        }.padding(17).frame(maxWidth:.infinity,alignment:.leading).background(Style.green.opacity(0.035),in:RoundedRectangle(cornerRadius:13))
    }
    func partRow(_ label:String,count:Int,color:Color) -> some View { HStack(spacing:8) { Text(label).font(.system(size:12,weight:.medium)).frame(width:42,alignment:.leading);ForEach(0..<count,id:\.self){_ in RoundedRectangle(cornerRadius:5).fill(color.opacity(0.8)).frame(width:22,height:29)};Spacer() } }
}

struct ExerciseCoachView:View {
    @EnvironmentObject var store:AppStore
    @Environment(\.dismiss) private var dismiss
    var exercise:Exercise
    var lesson:Lesson
    @State private var stepIndex=0
    @State private var message=""
    @State private var showStepHint=false
    @State private var lastAction=Date.distantPast
    var draft:ExerciseDraft { store.draft(exercise) }
    var coaching:ExerciseCoaching? { exercise.coaching }
    var currentStep:CoachStep? { guard let steps=coaching?.steps, !steps.isEmpty else { return nil };return steps[min(stepIndex,steps.count-1)] }
    var body:some View {
        VStack(spacing:0) {
            HStack { VStack(alignment:.leading,spacing:6) { Text("Разберём вместе").font(.system(size:26,weight:.bold,design:.rounded));Text("Без оценки и без спешки. Можно вернуться к задаче в любой момент.").font(.system(size:12)).foregroundStyle(.secondary) };Spacer();Button { dismiss() } label: { Image(systemName:"xmark").padding(6) }.buttonStyle(SoftButton()).help("Вернуться к задаче") }.padding(26)
            Divider()
            ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:23) {
                    Text(exercise.prompt).font(.system(size:21,weight:.semibold,design:.rounded)).lineSpacing(6)
                    if let coaching {
                        Text(coaching.meaning).font(.system(size:16)).lineSpacing(7)
                        DisclosureGroup("Дано и что нужно найти") { VStack(alignment:.leading,spacing:13) {
                            ForEach(coaching.known,id:\.self){Text("• " + $0).font(.system(size:14)).lineSpacing(5)}
                            Text(coaching.find).font(.system(size:14,weight:.medium)).foregroundStyle(Style.green)
                        }.padding(.top,12) }.font(.system(size:13)).padding(15).frame(maxWidth:.infinity,alignment:.leading).background(Style.green.opacity(0.06),in:RoundedRectangle(cornerRadius:14))
                    }
                    if coaching == nil { hintSection }
                    if let coaching, !coaching.steps.isEmpty {
                        let index=min(stepIndex,coaching.steps.count-1)
                        let step=coaching.steps[index]
                        let stepDraft=store.coachingDraft(exercise,step:step)
                        VStack(alignment:.leading,spacing:16) {
                            Text("МАЛЕНЬКИЙ ШАГ \(index+1) ИЗ \(coaching.steps.count)").eyebrow()
                            Text(step.title).font(.system(size:20,weight:.semibold,design:.rounded))
                            Text(step.explanation).font(.system(size:16)).lineSpacing(7)
                            Text(step.prompt).font(.system(size:17,weight:.medium)).lineSpacing(5)
                            if showStepHint && message.isEmpty { Text(step.hint).font(.system(size:15)).lineSpacing(6).padding(15).frame(maxWidth:.infinity,alignment:.leading).background(Style.orange.opacity(0.06),in:RoundedRectangle(cornerRadius:11)) }
                            if step.kind == .choice {
                                ForEach(step.choices ?? [],id:\.self){c in Button { store.updateCoachingDraft(exercise,step:step){$0.answer=c} } label: { Text(c).padding(12).frame(maxWidth:.infinity,alignment:.leading).background(stepDraft.answer==c ? Style.green.opacity(0.1):Color.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:9)) }.buttonStyle(ResponsiveButtonStyle()).disabled(stepDraft.solved) }
                            } else {
                                TextField("Ответ на этот маленький шаг",text:Binding(get:{store.coachingDraft(exercise,step:step).answer},set:{answer in store.updateCoachingDraft(exercise,step:step){$0.answer=answer};message=""})).textFieldStyle(.roundedBorder).font(.system(size:19)).disabled(stepDraft.solved).onSubmit{performAction()}
                            }
                            if !message.isEmpty { Text(message).font(.system(size:13)).foregroundStyle(Style.orange).lineSpacing(5) }
                            if stepDraft.solved {
                                Label("Этот шаг получился",systemImage:"checkmark.circle.fill").foregroundStyle(Style.green).font(.system(size:14,weight:.medium))
                                if index == coaching.steps.count-1 { Text("Теперь вернитесь к исходной задаче и введите окончательный ответ. Промежуточные ответы в статистику не входят.").font(.system(size:14)).lineSpacing(5) }
                            }
                            if index>0 { Button("К предыдущему шагу") { stepIndex=index-1;message="";showStepHint=false }.buttonStyle(ResponsiveButtonStyle()).font(.caption) }
                        }.surface().id("coach-step")
                    }
                    if coaching != nil { DisclosureGroup("Подсказки и полный разбор") { hintSection.padding(.top,12) }.font(.system(size:13)) }
                    if let glossary=lesson.glossary { DisclosureGroup("Расшифровать слова и обозначения") { VStack(alignment:.leading,spacing:14){ForEach(glossary,id:\.term){term in Text(term.term + " — " + term.meaning).font(.system(size:14)).lineSpacing(5)}}.padding(.top,12) }.font(.system(size:13)).surface() }
                }.padding(26)
            }
            .onChange(of:stepIndex) { _,_ in proxy.scrollTo("coach-step",anchor:.top) }
            .onChange(of:showStepHint) { _,shown in if shown { proxy.scrollTo("coach-step",anchor:.top) } }
            .onChange(of:message) { _,value in if !value.isEmpty { proxy.scrollTo("coach-step",anchor:.top) } }
            }
            Divider()
            coachActions.padding(22)
        }.frame(width:700,height:640)
        .onAppear { stepIndex=coaching?.steps.firstIndex(where:{!store.coachingDraft(exercise,step:$0).solved}) ?? 0 }
    }
    @ViewBuilder var coachActions:some View {
        HStack(spacing:12) {
            if let step=currentStep {
                let solved=store.coachingDraft(exercise,step:step).solved
                Button("К моей задаче") { dismiss() }.buttonStyle(SoftButton())
                Spacer()
                if !solved { Button("Нужна помощь") { showStepHint=true }.buttonStyle(SoftButton()) }
                Button(solved ? stepIndex < (coaching?.steps.count ?? 0)-1 ? "Следующий шаг":"Вернуться к задаче":"Проверить шаг") { performAction() }.buttonStyle(PrimaryButton()).keyboardShortcut(.defaultAction).disabled(!solved && store.coachingDraft(exercise,step:step).answer.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)
            } else {
                Text("Окончательный ответ не подставляется автоматически.").font(.system(size:11)).foregroundStyle(.secondary);Spacer();Button("Вернуться к моей задаче") { dismiss() }.buttonStyle(PrimaryButton())
            }
        }
    }
    func performAction() {
        let now=Date();guard now.timeIntervalSince(lastAction)>0.2 else {return};lastAction=now
        guard let step=currentStep else {return}
        if store.coachingDraft(exercise,step:step).solved {
            if stepIndex < (coaching?.steps.count ?? 0)-1 { stepIndex+=1;message="";showStepHint=false }
            else {dismiss()}
        } else {check(step)}
    }
    var hintSection:some View {
        VStack(alignment:.leading,spacing:16) {
            Text("Подсказки по порядку").font(.system(size:17,weight:.semibold))
            ForEach(0..<min(draft.hintsShown,exercise.hints.count),id:\.self){i in VStack(alignment:.leading,spacing:7){Text("Подсказка \(i+1)").font(.system(size:11,weight:.bold)).foregroundStyle(Style.green);Text(exercise.hints[i]).font(.system(size:15)).lineSpacing(7)} }
            if draft.hintsShown < exercise.hints.count { Button(draft.hintsShown == 0 ? "С чего начать?":"Открыть следующую подсказку") { store.updateDraft(exercise){$0.hintsShown+=1} }.buttonStyle(SoftButton()) }
            else if !draft.revealed { Button("Я хочу посмотреть полный разбор") { store.updateDraft(exercise){$0.revealed=true} }.buttonStyle(SoftButton()) }
            if draft.revealed { Divider();ForEach(exercise.solution,id:\.self){Text($0).font(.system(size:15)).lineSpacing(7)};Text("Ответ: " + exercise.answer).font(.system(size:19,weight:.medium)).foregroundStyle(Style.green) }
        }.padding(19).frame(maxWidth:.infinity,alignment:.leading).background(Style.orange.opacity(0.055),in:RoundedRectangle(cornerRadius:14))
    }
    func check(_ step:CoachStep) {
        let result=AnswerChecker.check(store.coachingDraft(exercise,step:step).answer,exercise:step.exercise)
        if result == .correct { store.updateCoachingDraft(exercise,step:step){$0.solved=true};message="" }
        else if case .invalid(let reason)=result { message=reason }
        else { message="Пока не получилось. " + step.hint;showStepHint=true }
    }
}

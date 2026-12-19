import SwiftUI
import Charts
import LearningCore

struct ProgressViewPage:View {
    @EnvironmentObject var store:AppStore
    var body:some View {
        VStack(alignment:.leading,spacing:25) {
            PageTitle(overline:"Каждый шаг имеет значение",title:"Ваш прогресс",subtitle:"Только реальные результаты. Точность учитывает каждую отправленную попытку, включая повторные.")
            HStack(spacing:12) { Metric(value:"\(store.state.lessons.values.filter(\.completed).count)",label:"из \(store.lessons.count) тем",icon:"book.closed"); Metric(value:store.state.attempts.isEmpty ? "—":"\(store.state.accuracy)%",label:"правильных попыток",icon:"scope"); Metric(value:"\(store.state.secondsByDay.values.reduce(0,+)/60)",label:"минут в уроках",icon:"clock") }
            VStack(alignment:.leading,spacing:18) {
                SectionTitle(title:"Последние 7 дней",subtitle:"Верные и неверные попытки")
                Chart {
                    ForEach(0..<7,id:\.self) { i in
                        let date = Calendar.current.date(byAdding:.day,value:i-6,to:Date())!
                        let attempts = store.state.attempts.filter { Calendar.current.isDate($0.date,inSameDayAs:date) }
                        BarMark(x:.value("День",date,unit:.day),y:.value("Попытки",attempts.filter(\.correct).count)).foregroundStyle(by:.value("Результат","Верно"))
                        BarMark(x:.value("День",date,unit:.day),y:.value("Попытки",attempts.filter{!$0.correct}.count)).foregroundStyle(by:.value("Результат","Нужна практика"))
                    }
                }.chartForegroundStyleScale(["Верно":Style.green,"Нужна практика":Style.orange.opacity(0.65)]).chartXAxis { AxisMarks(values:.stride(by:.day)) { AxisValueLabel(format:.dateTime.day().month(.abbreviated)) } }.frame(height:180)
                if store.state.attempts.isEmpty { Text("График начнёт заполняться после первого решения.").font(.caption).foregroundStyle(.secondary) }
            }.surface()
            HStack(alignment:.top,spacing:18) {
                VStack(alignment:.leading,spacing:17) {
                    SectionTitle(title:"По классам")
                    ForEach(1...9,id:\.self) { grade in
                        let lessons = store.lessons.filter{$0.grade == grade}
                        let complete = lessons.filter{store.state.lessons[$0.id]?.completed == true}.count
                        HStack { Text("\(grade) класс").frame(width:60,alignment:.leading); SwiftUI.ProgressView(value:Double(complete),total:Double(max(1,lessons.count))).tint(Style.green); Text("\(complete)/\(lessons.count)").foregroundStyle(.secondary).frame(width:35) }.font(.system(size:11))
                    }
                    Text("Доли рассчитаны по готовым урокам, а не по полной школьной программе.").font(.system(size:10)).foregroundStyle(.secondary)
                }.surface().frame(maxWidth:.infinity)
                VStack(alignment:.leading,spacing:17) {
                    SectionTitle(title:"Логика в динамике")
                    let logicIDs = Set(store.lessons.filter(\.isLogic).map(\.id))
                    let a = store.state.attempts.filter{logicIDs.contains($0.lessonID)}
                    ForEach(1...5,id:\.self) { level in
                        let items = a.filter{$0.difficulty == level}
                        HStack { Text("Уровень \(level)"); Spacer(); Text(items.isEmpty ? "Нет попыток":"\(items.filter(\.correct).count) из \(items.count) верно").foregroundStyle(.secondary) }.font(.system(size:12))
                    }
                    if a.count >= 6 {
                        let first = Array(a.prefix(5)); let last = Array(a.suffix(5))
                        Text("Первые 5 попыток: \(first.filter(\.correct).count*20)%. Последние 5: \(last.filter(\.correct).count*20)%.").font(.system(size:12)).foregroundStyle(Style.green)
                    } else { Text("После нескольких занятий сравним первые и последние результаты.").font(.system(size:12)).foregroundStyle(.secondary) }
                }.surface().frame(maxWidth:.infinity)
            }
            SectionTitle(title:"Сильные стороны и точки роста")
            let attempted = store.lessons.filter { store.accuracy($0.id) != nil }
            if attempted.isEmpty { Text("Сначала решите несколько задач. Профиль навыков появится по вашим ответам.").font(.system(size:13)).foregroundStyle(.secondary) }
            LazyVGrid(columns:[GridItem(.flexible()),GridItem(.flexible())]) { ForEach(attempted) { l in HStack { Text(l.title).font(.system(size:12)); Spacer(); Text("\(Int((store.accuracy(l.id) ?? 0)*100))%").font(.system(size:13,weight:.semibold)).foregroundStyle((store.accuracy(l.id) ?? 0) >= 0.7 ? Style.green:Style.orange) }.padding(15).background(Style.card,in:RoundedRectangle(cornerRadius:12)) } }
            SectionTitle(title:"Небольшие достижения")
            HStack(spacing:16) {
                Achievement(icon:"leaf",title:"Первый шаг",subtitle:"Первая решённая задача",earned:store.state.attempts.contains(where:{$0.correct}))
                Achievement(icon:"book",title:"Есть понимание",subtitle:"Первый завершённый урок",earned:store.state.lessons.values.contains(where:{$0.completed}))
                Achievement(icon:"sparkles",title:"Мыслить смелее",subtitle:"10 верных попыток в логике",earned:store.state.attempts.filter(\.correct).filter { a in store.lessons.first{$0.id == a.lessonID}?.isLogic == true }.count >= 10)
            }
            if !store.dueLessons.isEmpty { SectionTitle(title:"Темы для повторения"); ForEach(store.dueLessons) { l in Button { store.startPractice(l,level:store.state.recommendedLevel(lessonID:l.id),review:true) } label: { HStack { Text(l.title); Spacer(); Text("Повторить →") }.padding(16) }.buttonStyle(ResponsiveButtonStyle()).foregroundStyle(Style.green).background(Style.card,in:RoundedRectangle(cornerRadius:12)) } }
        }
    }
}
struct Achievement:View {
    var icon:String; var title:String; var subtitle:String; var earned:Bool
    var body:some View { VStack(alignment:.leading,spacing:10) { Image(systemName:earned ? icon:"lock").font(.system(size:24,weight:.light)).foregroundStyle(earned ? Style.green:Color.secondary); Text(title).font(.system(size:14,weight:.semibold)); Text(subtitle).font(.system(size:10)).foregroundStyle(.secondary) }.padding(20).frame(maxWidth:.infinity,alignment:.leading).background(earned ? Style.green.opacity(0.08):Color.primary.opacity(0.03),in:RoundedRectangle(cornerRadius:16)) }
}
struct ReferenceView:View {
    @EnvironmentObject var store:AppStore
    @State private var query = ""
    @State private var studiedOnly = false
    var body:some View {
        VStack(alignment:.leading,spacing:24) {
            PageTitle(overline:"Всё важное под рукой",title:"Справочник",subtitle:"Правила и определения из готовых уроков. Можно искать по теме или формуле.")
            HStack { Image(systemName:"magnifyingglass"); TextField("Например: площадь, процент, корень",text:$query).textFieldStyle(.plain); Toggle("Только изученное",isOn:$studiedOnly).toggleStyle(.switch).font(.caption) }.padding(14).background(Style.card,in:RoundedRectangle(cornerRadius:12))
            ForEach(store.lessons.filter { (!studiedOnly || store.state.lessons[$0.id]?.completed == true) && (query.isEmpty || ($0.title + $0.summary.joined()).localizedCaseInsensitiveContains(query)) }) { lesson in
                VStack(alignment:.leading,spacing:13) { HStack { Image(systemName:lesson.symbol).foregroundStyle(Style.green); Text(lesson.title).font(.system(size:17,weight:.semibold)); Spacer(); Button("К уроку →") { store.open(lesson) }.buttonStyle(ResponsiveButtonStyle()).foregroundStyle(Style.green).font(.system(size:12)) }; ForEach(lesson.summary,id:\.self) { rule in Text(rule).font(.system(size:14,design:.rounded)).lineSpacing(4).textSelection(.enabled) } }.surface()
            }
        }
    }
}
struct SettingsView:View {
    @EnvironmentObject var store:AppStore
    var body:some View {
        VStack(alignment:.leading,spacing:24) {
            PageTitle(overline:"Удобно именно вам",title:"Настройки",subtitle:"Оформление, ежедневная цель и ваши данные.")
            VStack(alignment:.leading,spacing:25) {
                Picker("Оформление",selection:Binding(get:{store.state.preferences.theme},set:{store.state.preferences.theme=$0;store.persist()})) { Text("Системная").tag("Системная"); Text("Светлая").tag("Светлая"); Text("Тёмная").tag("Тёмная") }.pickerStyle(.segmented)
                Picker("Ежедневная цель",selection:Binding(get:{store.state.preferences.dailyGoal},set:{store.state.preferences.dailyGoal=$0;store.persist()})) { ForEach([10,20,30,60],id:\.self) { Text("\($0) мин").tag($0) } }.pickerStyle(.segmented)
                Text("Время считается, пока приложение активно и открыт урок. За пропуски нет штрафов.").font(.caption).foregroundStyle(.secondary)
                Toggle("Показывать математическую клавиатуру",isOn:Binding(get:{store.state.preferences.showKeyboard},set:{store.state.preferences.showKeyboard=$0;store.persist()})).toggleStyle(.switch)
            }.surface()
            VStack(alignment:.leading,spacing:14) { Text("Данные принадлежат вам").font(.headline); Text("Прогресс и черновики автоматически сохраняются на этом Mac. Можно сделать резервную копию или перенести её на другой компьютер.").font(.system(size:13)).foregroundStyle(.secondary); HStack { Button("Экспортировать…") { store.exportProgress() }.buttonStyle(SoftButton()); Button("Восстановить из файла…") { store.importProgress() }.buttonStyle(SoftButton()) }; Text(store.repository.url.path).font(.system(size:10,design:.monospaced)).foregroundStyle(.tertiary).textSelection(.enabled) }.surface()
            VStack(alignment:.leading,spacing:13) { Text("Курс по математике · версия 1.0").font(.headline); Text("\(store.lessons.count) уроков, \(store.lessons.reduce(0){$0+$1.exercises.count}) авторских заданий и генераторы для базовой арифметики, дробей, процентов, уравнений и последовательностей. Это рабочая основа, которую можно расширять.").font(.system(size:12)).foregroundStyle(.secondary).lineSpacing(4); Text("Объяснения подготовлены заранее. Проверка опирается на математические правила. ИИ-модель в эту версию не подключена.").font(.system(size:12)).foregroundStyle(.secondary); Button("Повторить диагностику") { store.diagnostic = true }.buttonStyle(SoftButton()); Text("Клавиши: ⌘1–4 — разделы, Return — следующий шаг или проверка, ⌘S — сохранить.").font(.caption).foregroundStyle(.secondary) }.surface()
        }
    }
}
struct DiagnosticView:View {
    @EnvironmentObject var store:AppStore
    @Environment(\.dismiss) var dismiss
    @State private var index = 0
    @State private var answer = ""
    @State private var results: [Bool] = []
    @State private var validation = ""
    var lessons:[Lesson] { ["count","multiply","fractions","percent","negative","linear","triangles","patterns"].compactMap { id in store.lessons.first{$0.id == id} } }
    var body:some View {
        VStack(alignment:.leading,spacing:23) {
            HStack { Text("Точка старта").font(.system(size:26,weight:.bold,design:.rounded)); Spacer(); Button("Закрыть") { dismiss() } }
            if index < lessons.count {
                let lesson = lessons[index]; let exercise = lesson.exercises[min(1,lesson.exercises.count-1)]
                Text("\(index+1) из \(lessons.count) · \(lesson.title)").eyebrow()
                SwiftUI.ProgressView(value:Double(index),total:Double(lessons.count)).tint(Style.green)
                Text(exercise.prompt).font(.system(size:21,weight:.medium)).fixedSize(horizontal:false,vertical:true)
                if exercise.kind == .choice { ForEach(exercise.choices,id:\.self) { c in Button { answer = c } label: { HStack { Image(systemName:answer == c ? "largecircle.fill.circle":"circle"); Text(c); Spacer() }.padding(12).background(answer == c ? Style.green.opacity(0.09):Color.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:9)) }.buttonStyle(ResponsiveButtonStyle()).accessibilityAddTraits(answer == c ? .isSelected:[]) } }
                else { TextField("Ваш ответ",text:$answer).textFieldStyle(.roundedBorder).font(.title3) }
                if !validation.isEmpty { Text(validation).foregroundStyle(Style.orange).font(.caption) }
                HStack {
                    Button("Не знаю пока") { advance(false,lesson:lesson,exercise:exercise,record:false) }.buttonStyle(SoftButton())
                    Spacer()
                    Button("Дальше") { let result = AnswerChecker.check(answer,exercise:exercise); if case .invalid(let m) = result { validation = m } else { advance(result == .correct,lesson:lesson,exercise:exercise,record:true) } }.buttonStyle(PrimaryButton()).keyboardShortcut(.defaultAction)
                }
                Text("Можно пропустить любое задание. Диагностика не закрывает доступ к урокам.").font(.caption).foregroundStyle(.secondary)
            } else {
                Image(systemName:"leaf").font(.system(size:40)).foregroundStyle(Style.green)
                Text("Нашли, с чего начать").font(.system(size:24,weight:.semibold,design:.rounded))
                Text("Верно: \(results.filter{$0}.count) из \(lessons.count). Это ориентир по нескольким темам, а не полная оценка знаний.").foregroundStyle(.secondary)
                let suggested = results.firstIndex(of:false).flatMap{lessons.indices.contains($0) ? lessons[$0]:nil} ?? store.recommended ?? lessons[0]
                Text("Начните с темы «\(suggested.title)».").font(.headline)
                Button("Открыть рекомендованный урок") { store.open(suggested); dismiss() }.buttonStyle(PrimaryButton())
            }
        }.padding(35).frame(width:650).frame(minHeight:430)
    }
    func advance(_ correct:Bool,lesson:Lesson,exercise:Exercise,record:Bool) {
        results.append(correct)
        if record { store.state.attempts.append(Attempt(lessonID:lesson.id,exerciseID:exercise.id,correct:correct,difficulty:exercise.difficulty)) }
        index += 1; answer = ""; validation = ""
        if index == lessons.count { store.state.diagnosticCompleted = true }
        store.persist()
    }
}

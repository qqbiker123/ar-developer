import SwiftUI
import LearningCore

struct HomeView: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        VStack(alignment:.leading,spacing:27) {
            HStack { VStack(alignment:.leading,spacing:8) { Text(Date().formatted(.dateTime.day().month(.wide).weekday(.wide).locale(Locale(identifier:"ru_RU"))).uppercased()).eyebrow(); Text("Хороший день, чтобы понять.").font(.system(size:29,weight:.bold,design:.rounded)) }; Spacer(); Image(systemName:"sun.max").font(.system(size:30,weight:.light)).foregroundStyle(Style.orange) }
            HStack(spacing:12) {
                Metric(value:"\(store.state.lessons.values.filter(\.completed).count)",label:"тем изучено",icon:"checkmark.seal")
                Metric(value:store.state.attempts.isEmpty ? "—" : "\(store.state.accuracy)%",label:"верных ответов",icon:"scope")
                Metric(value:"\(store.state.attempts.filter(\.correct).count)",label:"задач решено",icon:"pencil.line")
                Metric(value:"\(store.state.secondsByDay.values.reduce(0,+)/60)",label:"минут обучения",icon:"clock")
            }
            HStack(spacing:24) {
                VStack(alignment:.leading,spacing:16) {
                    Text("НЕ НУЖНО ЗНАТЬ ВСЁ СРАЗУ").font(.system(size:10,weight:.bold)).tracking(1.8).foregroundStyle(Style.deepGreen)
                    Text("Маленький шаг.\nБольшое понимание.").font(.system(size:36,weight:.bold,design:.rounded)).foregroundStyle(Color(red:0.13,green:0.27,blue:0.21)).fixedSize(horizontal:false,vertical:true)
                    Text("Разберитесь в одной идее, попробуйте сами\nи почувствуйте, как всё складывается.").font(.system(size:14)).lineSpacing(4).foregroundStyle(Color.black.opacity(0.55))
                    if let next = store.continuationLesson {
                        Button { store.open(next) } label: { Label(store.state.lastLessonID == nil ? "Начать обучение" : "Продолжить обучение",systemImage:"arrow.right") }.buttonStyle(PrimaryButton()).padding(.top,7)
                        Text(next.title + " · " + next.gradeLabel).font(.system(size:11)).foregroundStyle(Style.deepGreen)
                    } else {
                        Button("Выбрать тему") { store.navigate(.math) }.buttonStyle(PrimaryButton())
                    }
                }.frame(maxWidth:.infinity,alignment:.leading)
                HeroGeometry().frame(width:250,height:235).accessibilityHidden(true)
            }.padding(30).frame(maxWidth:.infinity).background(Color(red:0.87,green:0.93,blue:0.85),in:RoundedRectangle(cornerRadius:24))
            SectionTitle(title:"Ваш следующий шаг",subtitle:"Можно выбрать любой")
            LazyVGrid(columns:[GridItem(.flexible()),GridItem(.flexible())],spacing:16) {
                if let next = store.recommended { LessonCard(lesson:next,tag:"МАТЕМАТИКА · РЕКОМЕНДАЦИЯ") }
                if let logic = store.lessons.first(where:{$0.isLogic && store.state.lessons[$0.id]?.completed != true}) ?? store.lessons.first(where:{$0.isLogic}) { LessonCard(lesson:logic,tag:"ТРЕНАЖЁР ЛОГИКИ") }
            }
            if !store.dueLessons.isEmpty {
                SectionTitle(title:"Пора освежить в памяти",subtitle:"\(store.dueLessons.count) тем")
                ForEach(store.dueLessons.prefix(3)) { lesson in Button { store.startPractice(lesson,level:store.state.recommendedLevel(lessonID:lesson.id),review:true) } label: { HStack { Image(systemName:"arrow.counterclockwise").foregroundStyle(Style.orange); Text(lesson.title); Spacer(); Text("Повторить").foregroundStyle(Style.green); Image(systemName:"arrow.up.right") }.padding(18).background(Style.card,in:RoundedRectangle(cornerRadius:14)) }.buttonStyle(ResponsiveButtonStyle()) }
            }
            HStack(spacing:16) { Image(systemName:"leaf").font(.system(size:22)).foregroundStyle(Style.green); VStack(alignment:.leading,spacing:5) { Text("Здесь нет гонки").font(.system(size:14,weight:.semibold)); Text("Пропущенный день ничего не обнуляет. Возвращайтесь, когда будете готовы.").font(.system(size:12)).foregroundStyle(.secondary) }; Spacer() }.padding(20).background(Style.green.opacity(0.04),in:RoundedRectangle(cornerRadius:16))
        }
    }
}
struct Metric: View {
    var value:String; var label:String; var icon:String
    var body: some View { HStack { VStack(alignment:.leading,spacing:5) { Text(value).font(.system(size:25,weight:.semibold,design:.rounded)); Text(label).font(.system(size:11)).foregroundStyle(.secondary) }; Spacer(); Image(systemName:icon).font(.system(size:18,weight:.light)).foregroundStyle(Style.green.opacity(0.7)) }.padding(18).frame(maxWidth:.infinity).background(Style.card,in:RoundedRectangle(cornerRadius:16)).overlay(RoundedRectangle(cornerRadius:16).stroke(Style.line)) }
}
struct HeroGeometry: View {
    var body: some View {
        ZStack {
            Circle().stroke(Color.black.opacity(0.05),lineWidth:1).frame(width:218,height:218)
            Circle().fill(Color.white.opacity(0.48)).frame(width:168,height:168).offset(x:12,y:-9)
            Path { p in p.move(to:CGPoint(x:50,y:173)); p.addLine(to:CGPoint(x:204,y:173)); p.addLine(to:CGPoint(x:152,y:43)); p.closeSubpath() }.fill(Style.deepGreen.opacity(0.12))
            Path { p in p.move(to:CGPoint(x:50,y:173)); p.addLine(to:CGPoint(x:204,y:173)); p.addLine(to:CGPoint(x:152,y:43)); p.closeSubpath() }.stroke(Style.deepGreen,lineWidth:1.8)
            Circle().fill(Style.orange).frame(width:10,height:10).offset(x:27,y:-74)
            Text("a² + b² = c²").font(.system(size:16,weight:.medium,design:.serif)).foregroundStyle(Style.deepGreen).padding(12).background(.white.opacity(0.9),in:RoundedRectangle(cornerRadius:12)).rotationEffect(.degrees(-8)).offset(x:-45,y:65)
            Text("∑").font(.system(size:30,weight:.light,design:.serif)).foregroundStyle(Style.deepGreen.opacity(0.6)).offset(x:-80,y:-60)
            Text("+ 1 идея").font(.system(size:11,weight:.semibold)).foregroundStyle(Style.deepGreen).padding(10).background(.white.opacity(0.8),in:Capsule()).offset(x:74,y:54)
        }
    }
}
struct LessonCard: View {
    @EnvironmentObject var store:AppStore
    var lesson:Lesson; var tag:String? = nil
    var body: some View {
        Button { store.open(lesson) } label: {
            VStack(alignment:.leading,spacing:14) {
                HStack { Image(systemName:lesson.symbol).font(.system(size:22,weight:.medium)).foregroundStyle(lesson.isLogic ? Style.orange:Style.green).frame(width:45,height:45).background((lesson.isLogic ? Style.orange:Style.green).opacity(0.09),in:RoundedRectangle(cornerRadius:12)); Spacer(); if store.state.lessons[lesson.id]?.completed == true { Image(systemName:"checkmark.circle.fill").foregroundStyle(Style.green) } else { Image(systemName:"arrow.up.right").foregroundStyle(.tertiary) } }
                Text(tag ?? "\(lesson.subject.uppercased()) · \(lesson.gradeLabel.uppercased())").font(.system(size:9,weight:.semibold)).tracking(1).foregroundStyle(.secondary)
                Text(lesson.title).font(.system(size:18,weight:.semibold,design:.rounded)).lineLimit(2).frame(maxWidth:.infinity,alignment:.leading)
                Text(lesson.subtitle).font(.system(size:12)).foregroundStyle(.secondary).lineLimit(2).frame(minHeight:32,alignment:.topLeading)
                HStack { Label("\(lesson.minutes) мин",systemImage:"clock"); Text("·"); Text("\(lesson.exercises.count) заданий"); Spacer(); if let a = store.accuracy(lesson.id) { Text("\(Int(a*100))%").foregroundStyle(Style.green) } }.font(.system(size:10)).foregroundStyle(.secondary)
            }.surface().frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.topLeading)
        }.buttonStyle(ResponsiveButtonStyle())
    }
}
struct CatalogView: View {
    @EnvironmentObject var store:AppStore
    @State private var grade = 0
    @State private var subject = "Все предметы"
    @State private var showMap = false
    var filtered:[Lesson] { store.lessons.filter { !$0.isLogic && (grade == 0 ? !$0.isAdvanced : grade == 10 ? $0.isAdvanced : $0.grade == grade) && (subject == "Все предметы" || $0.subject == subject) && (store.search.isEmpty || ($0.title + $0.subtitle).localizedCaseInsensitiveContains(store.search)) } }
    var body: some View {
        VStack(alignment:.leading,spacing:25) {
            PageTitle(overline:"От основ к уверенности",title:"Математика",subtitle:"Свободный маршрут по школьным темам. Начните с того, что хочется понять.")
            ScrollView(.horizontal,showsIndicators:false) {
                HStack(spacing:7) { ForEach(0..<11) { g in
                    Button { grade = g } label: {
                        Text(g == 0 ? "1–9" : g == 10 ? "10–11" : "\(g)")
                            .font(.system(size:13,weight:.medium)).frame(minWidth:22,minHeight:38).padding(.horizontal,10)
                            .foregroundStyle(grade == g ? .white:.primary)
                            .background(grade == g ? Style.deepGreen:Color.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:9))
                    }.buttonStyle(ResponsiveButtonStyle()).accessibilityLabel(g == 0 ? "Все классы с 1 по 9":"\(g == 10 ? "10–11":String(g)) класс")
                } }
            }
            HStack { Image(systemName:"magnifyingglass").foregroundStyle(.secondary); TextField("Найти тему",text:$store.search).textFieldStyle(.plain); Picker("Предмет",selection:$subject) { ForEach(["Все предметы","Математика","Алгебра","Геометрия","Вероятность и статистика"],id:\.self) { Text($0) } }.labelsHidden().frame(width:210) }.padding(12).background(Style.card,in:RoundedRectangle(cornerRadius:12))
            HStack { Text("\(filtered.count) готовых уроков").font(.system(size:12)).foregroundStyle(.secondary); Spacer(); Button("Карта курса и дальнейшие темы") { showMap.toggle() }.buttonStyle(ResponsiveButtonStyle()).font(.system(size:12)).foregroundStyle(Style.green) }
            if showMap { CourseMap().surface() }
            if filtered.isEmpty { EmptyState(icon:"magnifyingglass",title:"Такая тема пока не найдена",text:"Измените запрос или фильтр предмета.") }
            LazyVGrid(columns:[GridItem(.adaptive(minimum:245),alignment:.top)],spacing:16) { ForEach(filtered) { LessonCard(lesson:$0) } }
            Text("Это первая рабочая версия курса: \(store.lessons.filter{!$0.isLogic && !$0.isAdvanced}.count) уроков 1–9 классов и 6 вводных уроков 10–11 классов. Полная программа ещё не завершена; дальнейшие темы указаны в карте курса.").font(.system(size:11)).foregroundStyle(.secondary).lineSpacing(4)
        }
    }
}
struct CourseMap:View {
    var body:some View {
        VStack(alignment:.leading,spacing:14) {
            Text("Маршрут курса").font(.headline)
            Text("Готовые уроки доступны в каталоге. Ниже — разделы для дальнейшего расширения.").font(.caption).foregroundStyle(.secondary)
            ForEach([( "1–4", "Письменные вычисления, таблица умножения по множителям, составные текстовые задачи"),("5–6", "Объёмы, масштаб, совместная работа и разные типы смесей"),("7–9", "Построения циркулем, геометрические доказательства, нелинейные системы, квадратные неравенства"),("10–11", "Тригонометрические уравнения, исследование функций и пространственные сечения")],id:\.0) { row in HStack(alignment:.top) { Text(row.0).font(.system(size:12,weight:.bold)).frame(width:55,alignment:.leading); Text(row.1).font(.system(size:12)).foregroundStyle(.secondary) } }
        }
    }
}
let levelNames = ["Первые шаги","Осваиваюсь","Рассуждаю","Уверенно","Продвинутый"]
struct LogicView:View {
    @EnvironmentObject var store:AppStore
    @State private var level = 1
    var body:some View {
        VStack(alignment:.leading,spacing:25) {
            PageTitle(overline:"Навык, который можно развить",title:"Думать — это практика",subtitle:"Учимся замечать, сравнивать и делать выводы. Без оценки IQ и спешки.")
            HStack(spacing:25) { VStack(alignment:.leading,spacing:14) { Text("Сначала способ.\nПотом задача.").font(.system(size:29,weight:.bold,design:.rounded)); Text("Выделяем условия → пробуем правило → проверяем вывод.\nПодсказки помогут пройти каждый шаг.").font(.system(size:13)).lineSpacing(5).opacity(0.75) }; Spacer(); Image(systemName:"sparkles").font(.system(size:67,weight:.ultraLight)).foregroundStyle(Style.mint) }.padding(30).foregroundStyle(.white).frame(maxWidth:.infinity,alignment:.leading).background(Color(red:0.16,green:0.27,blue:0.25),in:RoundedRectangle(cornerRadius:22))
            SectionTitle(title:"Выберите свой темп",subtitle:"Сложность для тренировки")
            HStack(spacing:8) { ForEach(1...5,id:\.self) { i in Button { level = i } label: { VStack(alignment:.leading,spacing:8) { Text("0\(i)").font(.system(size:19,weight:.semibold,design:.rounded)); Text(levelNames[i-1]).font(.system(size:10,weight:.medium)) }.frame(maxWidth:.infinity,alignment:.leading).padding(14).foregroundStyle(level == i ? .white:.primary).background(level == i ? Style.deepGreen:Style.card,in:RoundedRectangle(cornerRadius:12)) }.buttonStyle(ResponsiveButtonStyle()).accessibilityAddTraits(level == i ? .isSelected:[]) } }
            SectionTitle(title:"16 способов мыслить",subtitle:"В каждой теме — объяснение и 5 уровней")
            LazyVGrid(columns:[GridItem(.adaptive(minimum:245))],spacing:16) {
                ForEach(store.lessons.filter(\.isLogic)) { lesson in VStack(spacing:9) { LessonCard(lesson:lesson); Button { store.startPractice(lesson,level:level) } label: { HStack { Text("Тренировать · уровень \(level)"); Spacer(); Image(systemName:"arrow.right") }.font(.system(size:11,weight:.medium)) }.buttonStyle(ResponsiveButtonStyle()).foregroundStyle(Style.green).padding(.horizontal,5); Text("Рекомендация по результатам: \(store.state.recommendedLevel(lessonID:lesson.id))").font(.system(size:9)).foregroundStyle(.secondary).frame(maxWidth:.infinity,alignment:.leading).padding(.horizontal,5) } }
            }
        }
    }
}
struct PracticeView:View {
    @EnvironmentObject var store:AppStore
    @State private var selection = "fractions"
    @State private var level = 1
    var chosen:Lesson? { store.lessons.first{$0.id == selection} }
    var body:some View {
        VStack(alignment:.leading,spacing:25) {
            PageTitle(overline:"Закрепить понимание",title:"Практика без спешки",subtitle:"Выберите тему и решайте в своём темпе. Учебник и черновик всегда рядом.")
            VStack(alignment:.leading,spacing:22) {
                Text("Настроим тренировку").font(.system(size:23,weight:.semibold,design:.rounded))
                Picker("Тема",selection:$selection) { ForEach(store.lessons) { Text("\($0.title) · \($0.gradeLabel)").tag($0.id) } }.pickerStyle(.menu)
                Picker("Уровень",selection:$level) { ForEach(1...5,id:\.self) { Text("\($0) · \(levelNames[$0-1])").tag($0) } }
                if let chosen {
                    Text(ExerciseGenerator.make(lessonID:chosen.id,level:level,seed:1) != nil ? "В этой теме работает генератор: 5 новых заданий с проверяемыми ответами." : chosen.isLogic ? "Тренировка включает задания до выбранного уровня включительно." : "Повторение авторских заданий темы. Их сложность задана содержанием; генератора для этой темы пока нет.").font(.system(size:13)).foregroundStyle(.secondary).lineSpacing(4)
                    Button { store.startPractice(chosen,level:level) } label: { Label("Начать тренировку",systemImage:"arrow.right") }.buttonStyle(PrimaryButton())
                }
            }.surface()
            let unfinished = store.state.runs.keys.sorted().filter { key in
                guard let tasks = store.state.runs[key] else { return false }
                return !tasks.allSatisfy { store.state.drafts["\(key)/\($0.id)"]?.solved == true }
            }
            if !unfinished.isEmpty {
                SectionTitle(title:"Незаконченные тренировки",subtitle:"Ответы и черновики сохранены")
                ForEach(unfinished,id:\.self) { run in
                    if let id = store.state.runLesson[run], let lesson = store.lessons.first(where:{$0.id == id}) {
                        let tasks = store.state.runs[run] ?? []
                        let solved = tasks.filter{store.state.drafts["\(run)/\($0.id)"]?.solved == true}.count
                        Button { store.resumeRun(run) } label: { HStack { Text(lesson.title).font(.system(size:14,weight:.medium)); Spacer(); Text("\(solved)/\(tasks.count)").foregroundStyle(.secondary); Text("Продолжить →").foregroundStyle(Style.green) }.padding(18).background(Style.card,in:RoundedRectangle(cornerRadius:12)) }.buttonStyle(ResponsiveButtonStyle())
                    }
                }
            }
            SectionTitle(title:"На что обратить внимание")
            ForEach(store.lessons.filter { if let a = store.accuracy($0.id) { return a < 0.6 }; return false }.prefix(4)) { l in LessonCard(lesson:l,tag:"ПОЛЕЗНО ПОВТОРИТЬ") }
            if store.state.attempts.isEmpty { Text("После первых решений здесь появятся рекомендации по вашим реальным результатам.").font(.system(size:14)).foregroundStyle(.secondary) }
        }
    }
}
struct MistakesView:View {
    @EnvironmentObject var store:AppStore
    var body:some View {
        VStack(alignment:.leading,spacing:24) {
            PageTitle(overline:"Ошибки помогают учиться",title:"Попробуем ещё раз",subtitle:"Здесь задачи, в которых последний ответ был неверным. Верное решение убирает задачу из списка.")
            if store.mistakeExercises.isEmpty { EmptyState(icon:"checkmark.seal",title:"Пока нет задач для разбора",text:"Если появится ошибка, сохраним её здесь вместе с подсказками.") }
            ForEach(store.mistakeExercises,id:\.1.id) { lesson,exercise in VStack(alignment:.leading,spacing:15) { Text(lesson.title).eyebrow(); Text(exercise.prompt).font(.system(size:17,weight:.medium)); HStack { Text("Уровень \(exercise.difficulty)").font(.caption).foregroundStyle(.secondary); Spacer(); Button("Разобрать и решить") { store.startPractice(lesson,level:exercise.difficulty,review:true,only:exercise) }.buttonStyle(PrimaryButton()) } }.surface() }
        }
    }
}
struct EmptyState:View {
    var icon:String; var title:String; var text:String
    var body:some View { VStack(spacing:17) { Image(systemName:icon).font(.system(size:39,weight:.light)).foregroundStyle(Style.green); Text(title).font(.system(size:21,weight:.semibold,design:.rounded)); Text(text).font(.system(size:13)).foregroundStyle(.secondary).multilineTextAlignment(.center).frame(maxWidth:420) }.padding(50).frame(maxWidth:.infinity).surface() }
}

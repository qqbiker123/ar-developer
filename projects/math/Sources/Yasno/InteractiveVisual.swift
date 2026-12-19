import SwiftUI

struct InteractiveVisual:View {
    var kind:String
    @State private var numerator = 3.0
    @State private var denominator = 4.0
    @State private var number = 2.0
    @State private var slope = 1.0
    @State private var intercept = 0.0
    @State private var point = CGPoint(x:0.4,y:0.2)
    @State private var cards = [3,1,2]
    @State private var angle = 45.0
    var body:some View {
        VStack(alignment:.leading,spacing:17) {
            HStack { Text("ПОСМОТРЕТЬ И ПОПРОБОВАТЬ").eyebrow(); Spacer(); Image(systemName:"hand.draw").foregroundStyle(Style.green) }
            switch kind {
            case "fraction": fraction
            case "numberLine": numberLine
            case "geometry": geometry
            case "function", "parabola": function
            case "rectangle": rectangle
            case "circle", "unitCircle": circle
            case "rightTriangle": rightTriangle
            case "pattern": pattern
            case "bars": bars
            case "balance": balance
            default: pattern
            }
            Text("Наглядная модель · можно исследовать без оценки").font(.system(size:9)).foregroundStyle(.tertiary)
        }
    }
    var fraction:some View {
        VStack(spacing:16) {
            Canvas { context,size in
                let center = CGPoint(x:size.width/2,y:size.height/2), r = min(size.width,size.height)/2-9
                for i in 0..<Int(denominator) {
                    var path = Path(); path.move(to:center)
                    path.addArc(center:center,radius:r,startAngle:.degrees(Double(i)/denominator*360-90),endAngle:.degrees(Double(i+1)/denominator*360-90),clockwise:false); path.closeSubpath()
                    context.fill(path,with:.color(i < Int(numerator) ? Style.green.opacity(0.8):Style.green.opacity(0.08)))
                    context.stroke(path,with:.color(Style.card),lineWidth:3)
                }
            }.frame(height:170).accessibilityLabel("\(Int(numerator)) из \(Int(denominator)) равных долей")
            Text("\(Int(numerator))/\(Int(denominator))").font(.system(size:28,weight:.semibold,design:.rounded)).foregroundStyle(Style.green)
            HStack { Text("Частей всего").font(.caption); Slider(value:$denominator,in:2...12,step:1).tint(Style.green).onChange(of:denominator){_,n in numerator=min(numerator,n)}; Text("\(Int(denominator))").font(.caption).frame(width:20) }
            HStack { Text("Выбрано").font(.caption); Slider(value:$numerator,in:0...denominator,step:1).tint(Style.green); Text("\(Int(numerator))").font(.caption).frame(width:20) }
        }
    }
    var numberLine:some View {
        VStack(spacing:12) {
            Canvas { context,size in
                let y = size.height/2
                var line = Path(); line.move(to:CGPoint(x:18,y:y)); line.addLine(to:CGPoint(x:size.width-18,y:y)); context.stroke(line,with:.color(.secondary),lineWidth:1)
                for i in -5...5 {
                    let x = 18+Double(i+5)/10*(size.width-36)
                    var p=Path();p.move(to:CGPoint(x:x,y:y-5));p.addLine(to:CGPoint(x:x,y:y+5));context.stroke(p,with:.color(.secondary),lineWidth:1)
                    context.draw(Text("\(i)").font(.system(size:10)).foregroundStyle(.secondary),at:CGPoint(x:x,y:y+21))
                }
                let x=18+(number+5)/10*(size.width-36)
                context.fill(Path(ellipseIn:CGRect(x:x-6,y:y-6,width:12,height:12)),with:.color(Style.green))
                context.draw(Text("\(Int(number))").font(.system(size:17,weight:.bold)).foregroundStyle(Style.green),at:CGPoint(x:x,y:y-26))
            }.frame(height:100)
            Slider(value:$number,in:-5...5,step:1).tint(Style.green).accessibilityLabel("Число на прямой")
            Text("Слева меньше, справа больше. Расстояние до нуля: \(Int(abs(number))).").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var geometry:some View {
        VStack(spacing:12) {
            GeometryReader { proxy in
                let w=proxy.size.width,h=proxy.size.height
                let a=CGPoint(x:30,y:h-25),b=CGPoint(x:w-30,y:h-25),c=CGPoint(x:point.x*w,y:point.y*h)
                ZStack(alignment:.topLeading) {
                    Path { p in p.move(to:a);p.addLine(to:b);p.addLine(to:c);p.closeSubpath() }.fill(Style.green.opacity(0.1))
                    Path { p in p.move(to:a);p.addLine(to:b);p.addLine(to:c);p.closeSubpath() }.stroke(Style.green,lineWidth:2)
                    Path { p in p.move(to:c);p.addLine(to:CGPoint(x:c.x,y:a.y)) }.stroke(Style.orange.opacity(0.7),style:StrokeStyle(lineWidth:1,dash:[4]))
                    Text("A").font(.caption).position(x:a.x-9,y:a.y+12)
                    Text("B").font(.caption).position(x:b.x+9,y:b.y+12)
                    Text("C").font(.caption).position(x:c.x,y:c.y-17)
                    Circle().fill(Style.orange).frame(width:15,height:15).position(c).gesture(DragGesture(coordinateSpace:.named("triangleCanvas")).onChanged { value in point=CGPoint(x:min(0.88,max(0.12,value.location.x/w)),y:min(0.7,max(0.12,value.location.y/h))) }).accessibilityLabel("Подвижная вершина C")
                }
                .coordinateSpace(name:"triangleCanvas")
            }.frame(height:190)
            Text("Перетащите оранжевую вершину C. Высота показана пунктиром. Форма меняется, сумма углов остаётся 180°.").font(.system(size:12)).foregroundStyle(.secondary)
            HStack { Text("Положение C").font(.caption); Slider(value:Binding(get:{Double(point.x)},set:{point.x=$0}),in:0.15...0.85).tint(Style.green).accessibilityLabel("Горизонтальное положение вершины") }
        }
    }
    var function:some View {
        VStack(spacing:12) {
            Canvas { context,size in
                let unit=min(size.width/12,size.height/10), ox=size.width/2,oy=size.height/2
                for i in -5...5 {
                    var p=Path();p.move(to:CGPoint(x:ox+Double(i)*unit,y:0));p.addLine(to:CGPoint(x:ox+Double(i)*unit,y:size.height));p.move(to:CGPoint(x:0,y:oy+Double(i)*unit));p.addLine(to:CGPoint(x:size.width,y:oy+Double(i)*unit));context.stroke(p,with:.color(Color.primary.opacity(i == 0 ? 0.25:0.05)),lineWidth:1)
                    if i != 0 { context.draw(Text("\(i)").font(.system(size:8)).foregroundStyle(.secondary),at:CGPoint(x:ox+Double(i)*unit,y:oy+10)) }
                }
                var graph=Path()
                for i in 0...200 { let x=Double(i)/200*12-6,y=slope*(kind == "parabola" ? x*x:x)+intercept;let p=CGPoint(x:ox+x*unit,y:oy-y*unit); if i == 0 {graph.move(to:p)} else {graph.addLine(to:p)} }
                context.stroke(graph,with:.color(Style.green),lineWidth:2.5)
            }.frame(height:200).clipped()
            Text("y = \(slope.formatted(.number.precision(.fractionLength(1))))\(kind == "parabola" ? "x²":"x") + \(intercept.formatted(.number.precision(.fractionLength(1))))").font(.system(size:17,weight:.medium,design:.rounded)).foregroundStyle(Style.green)
            HStack { Text("k").font(.caption); Slider(value:$slope,in:-3...3,step:0.5).tint(Style.green); Text("b").font(.caption); Slider(value:$intercept,in:-3...3,step:0.5).tint(Style.orange) }
            Text(kind == "parabola" ? "Первый параметр меняет направление и ширину ветвей, второй — сдвиг по вертикали. При первом параметре 0 функция постоянна." : "Исследуйте линейную функцию: k меняет наклон, b — высоту пересечения оси y.").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var rectangle:some View {
        VStack(spacing:14) {
            RoundedRectangle(cornerRadius:2).fill(Style.green.opacity(0.12)).overlay(RoundedRectangle(cornerRadius:2).stroke(Style.green,lineWidth:2)).frame(width:denominator*25,height:numerator*25).frame(maxWidth:.infinity).frame(height:165)
            Text("a = \(Int(denominator)), b = \(Int(numerator))").font(.system(size:16,weight:.medium,design:.rounded))
            Text("P = \(Int(2*(denominator+numerator))), S = \(Int(denominator*numerator))").font(.system(size:20,weight:.semibold,design:.rounded)).foregroundStyle(Style.green)
            HStack { Text("a"); Slider(value:$denominator,in:1...7,step:1).tint(Style.green); Text("b"); Slider(value:$numerator,in:1...6,step:1).tint(Style.green) }.font(.caption)
            Text("Меняйте стороны. Периметр измеряет границу, площадь — внутреннюю область.").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var circle:some View {
        VStack(spacing:12) {
            Canvas { context,size in
                let c=CGPoint(x:size.width/2,y:size.height/2),r=75.0
                context.fill(Path(ellipseIn:CGRect(x:c.x-r,y:c.y-r,width:r*2,height:r*2)),with:.color(Style.green.opacity(0.08)))
                context.stroke(Path(ellipseIn:CGRect(x:c.x-r,y:c.y-r,width:r*2,height:r*2)),with:.color(Style.green),lineWidth:2)
                let rad=(kind == "unitCircle" ? angle:0)*Double.pi/180
                let end=CGPoint(x:c.x+r*cos(rad),y:c.y-r*sin(rad))
                var radius=Path();radius.move(to:c);radius.addLine(to:end);context.stroke(radius,with:.color(Style.orange),lineWidth:2)
                context.fill(Path(ellipseIn:CGRect(x:end.x-4,y:end.y-4,width:8,height:8)),with:.color(Style.orange))
                if kind == "unitCircle" {
                    var axis=Path();axis.move(to:CGPoint(x:c.x-90,y:c.y));axis.addLine(to:CGPoint(x:c.x+90,y:c.y));axis.move(to:CGPoint(x:c.x,y:c.y-90));axis.addLine(to:CGPoint(x:c.x,y:c.y+90));context.stroke(axis,with:.color(.secondary.opacity(0.4)),lineWidth:1)
                } else { context.draw(Text("R").font(.system(size:13)).foregroundStyle(Style.orange),at:CGPoint(x:c.x+35,y:c.y-12)) }
            }.frame(height:190)
            if kind == "unitCircle" {
                Slider(value:$angle,in:0...360,step:15).tint(Style.green).accessibilityLabel("Угол в градусах")
                Text("α = \(Int(angle))°; cos α ≈ \(cos(angle * .pi/180).formatted(.number.precision(.fractionLength(2)))); sin α ≈ \(sin(angle * .pi/180).formatted(.number.precision(.fractionLength(2))))").font(.system(size:12)).foregroundStyle(Style.green)
            } else {
                Slider(value:$number,in:1...5,step:1).tint(Style.green).accessibilityLabel("Радиус")
                Text("R = \(Int(number)); d = \(Int(number*2))").font(.system(size:16,weight:.medium,design:.rounded))
                Text("C = \(Int(number*2))π; S = \(Int(number*number))π").font(.system(size:20,weight:.semibold,design:.rounded)).foregroundStyle(Style.green)
                Text("Схема окружности. Слайдер меняет радиус в расчётах.").font(.system(size:11)).foregroundStyle(.secondary)
            }
        }
    }
    var rightTriangle:some View {
        VStack(spacing:13) {
            Canvas { context,size in
                let unit=min((size.width-60)/7,22),a=CGPoint(x:30,y:170),b=CGPoint(x:30+denominator*unit,y:170),c=CGPoint(x:30,y:170-number*unit)
                var p=Path();p.move(to:a);p.addLine(to:b);p.addLine(to:c);p.closeSubpath();context.fill(p,with:.color(Style.green.opacity(0.08)));context.stroke(p,with:.color(Style.green),lineWidth:2)
                context.draw(Text("a").foregroundStyle(Style.green),at:CGPoint(x:18,y:(a.y+c.y)/2));context.draw(Text("b").foregroundStyle(Style.green),at:CGPoint(x:(a.x+b.x)/2,y:185));context.draw(Text("c").foregroundStyle(Style.orange),at:CGPoint(x:(b.x+c.x)/2+13,y:(b.y+c.y)/2-9))
                var square=Path();square.move(to:CGPoint(x:30,y:160));square.addLine(to:CGPoint(x:40,y:160));square.addLine(to:CGPoint(x:40,y:170));context.stroke(square,with:.color(.secondary),lineWidth:1)
            }.frame(height:200)
            HStack { Text("a");Slider(value:$number,in:1...6,step:1).tint(Style.green);Text("b");Slider(value:$denominator,in:1...6,step:1).tint(Style.green) }.font(.caption)
            let c=sqrt(number*number+denominator*denominator)
            Text("a = \(Int(number)), b = \(Int(denominator)), c ≈ \(c.formatted(.number.precision(.fractionLength(2))))").font(.system(size:13,weight:.medium,design:.rounded)).foregroundStyle(Style.green)
            Text("Для угла напротив a: sin α = a/c ≈ \((number/c).formatted(.number.precision(.fractionLength(2)))).").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var pattern:some View {
        VStack(alignment:.leading,spacing:15) {
            Text("Расположите числа по возрастанию").font(.system(size:14,weight:.medium))
            HStack(spacing:10) { ForEach(Array(cards.enumerated()),id:\.element) { index,n in
                Text("\(n)").font(.system(size:24,weight:.semibold,design:.rounded)).foregroundStyle(Style.green).frame(maxWidth:.infinity).frame(height:64).background(Style.green.opacity(0.07),in:RoundedRectangle(cornerRadius:12)).draggable(String(n)).dropDestination(for:String.self) { items,_ in guard let first=items.first,let value=Int(first),let source=cards.firstIndex(of:value) else{return false}; cards.swapAt(source,index);return true }
            } }
            HStack { Button("Поменять 1 ↔ 2") { cards.swapAt(0,1) }.buttonStyle(ResponsiveButtonStyle()); Spacer(); Button("Поменять 2 ↔ 3") { cards.swapAt(1,2) }.buttonStyle(ResponsiveButtonStyle()) }.font(.system(size:10)).foregroundStyle(Style.green)
            Text(cards == [1,2,3] ? "Верно: каждое следующее число больше.":"Перетаскивайте карточки или меняйте их кнопками.").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var bars:some View {
        VStack(alignment:.leading,spacing:14) {
            ForEach(Array([3,5,2,4].enumerated()),id:\.offset) { i,n in HStack { Text(["А","Б","В","Г"][i]).font(.caption).frame(width:20); RoundedRectangle(cornerRadius:5).fill(Style.green.opacity(0.6)).frame(width:Double(n)*35,height:22); Text("\(n)").font(.caption) } }
            Text("Высота или длина столбца показывает частоту. Здесь всего 3 + 5 + 2 + 4 = 14 наблюдений.").font(.system(size:12)).foregroundStyle(.secondary)
        }
    }
    var balance:some View {
        VStack(spacing:16) {
            Image(systemName:"scalemass").font(.system(size:62,weight:.ultraLight)).foregroundStyle(Style.green)
            Text("x + 3 = 7").font(.system(size:26,weight:.medium,design:.rounded))
            Text("Уберите по 3 с обеих сторон — равновесие сохранится.").font(.system(size:12)).foregroundStyle(.secondary).multilineTextAlignment(.center)
            Text("x = 4").font(.system(size:20,weight:.semibold,design:.rounded)).foregroundStyle(Style.green)
        }.frame(maxWidth:.infinity)
    }
}

import SwiftUI

struct ReadingPreferencesView:View {
    @EnvironmentObject var settings:AppSettings
    var isPDF:Bool
    var body:some View {
        VStack(alignment:.leading,spacing:19){
            Text(t("Make yourself comfortable","Устройтесь поудобнее")).font(.system(size:20,design:.serif))
            HStack(spacing:12){ForEach(ReadingTheme.allCases,id:\.self){theme in Button{settings.preferences.theme=theme}label:{VStack(spacing:7){Text("Aa").font(.system(size:22,design:.serif)).frame(maxWidth:.infinity).frame(height:46).background(theme.background,in:RoundedRectangle(cornerRadius:8)).foregroundStyle(theme.foreground).overlay{RoundedRectangle(cornerRadius:8).stroke(settings.preferences.theme==theme ? Color.accentColor:.gray.opacity(0.25),lineWidth:settings.preferences.theme==theme ? 2:1)};Text(theme.name).font(.caption)}}.buttonStyle(.plain)}}
            Divider()
            if isPDF {
                Toggle(t("Fit PDF to window","PDF по размеру окна"),isOn:$settings.preferences.pdfAutoScale)
                if !settings.preferences.pdfAutoScale {labeledSlider(t("Zoom","Масштаб"),value:$settings.preferences.pdfScale,range:0.25...4,label:"\(Int(settings.preferences.pdfScale*100))%")}
                Text(t("PDF keeps its original page layout and colors.","PDF сохраняет исходную вёрстку и цвета страниц.")).font(.caption).foregroundStyle(.secondary)
            } else {
                Picker(t("Font","Шрифт"),selection:$settings.preferences.fontFamily){Text("Georgia").tag("Georgia");Text("Palatino").tag("Palatino");Text("Times New Roman").tag("Times New Roman");Text(t("System sans serif","Системный без засечек")).tag("Helvetica Neue");Text("Menlo").tag("Menlo")}
                labeledSlider(t("Text size","Размер текста"),value:$settings.preferences.fontSize,range:12...42,label:"\(Int(settings.preferences.fontSize))")
                labeledSlider(t("Line spacing","Межстрочный интервал"),value:$settings.preferences.lineHeight,range:1.2...2.3,label:String(format:"%.1f",settings.preferences.lineHeight))
                if !settings.preferences.paginated {labeledSlider(t("Text width","Ширина текста"),value:$settings.preferences.columnWidth,range:480...1100,label:"\(Int(settings.preferences.columnWidth))")}
                labeledSlider(t("Margins","Поля"),value:$settings.preferences.margin,range:18...100,label:"\(Int(settings.preferences.margin))")
                Toggle(t("Justify text","По ширине"),isOn:$settings.preferences.justified)
            }
            Picker(t("Navigation","Навигация"),selection:$settings.preferences.paginated){Text(t("Scroll","Прокрутка")).tag(false);Text(t("Pages","Страницы")).tag(true)}.pickerStyle(.segmented)
            Toggle(t("Automatically hide the top bar","Автоматически скрывать верхнюю панель"),isOn:$settings.preferences.hideControls).font(.callout)
        }.padding(24).frame(width:340)
    }
    private func labeledSlider(_ title:String,value:Binding<Double>,range:ClosedRange<Double>,label:String)->some View {VStack(spacing:7){HStack{Text(title);Spacer();Text(label).monospacedDigit().foregroundStyle(.secondary)}.font(.callout);Slider(value:value,in:range)}}
}

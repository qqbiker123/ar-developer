import AppKit
import CoreGraphics
let target=URL(fileURLWithPath:CommandLine.arguments[1])
var box=CGRect(x:0,y:0,width:612,height:792)
let context=CGContext(target as CFURL,mediaBox:&box,nil)!
for i in 1...3 {
    context.beginPDFPage(nil)
    let graphics=NSGraphicsContext(cgContext:context,flipped:false)
    NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=graphics
    NSAttributedString(string:"Leaf Reader — PDF test\nPage \(i)\nPDF searchable text. Русский текст.",attributes:[.font:NSFont.systemFont(ofSize:22),.foregroundColor:NSColor.black]).draw(in:NSRect(x:60,y:500,width:492,height:200))
    NSGraphicsContext.restoreGraphicsState();context.endPDFPage()
}
context.closePDF()

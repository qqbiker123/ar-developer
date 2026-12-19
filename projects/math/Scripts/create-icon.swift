import AppKit
let target=CommandLine.arguments[1]
let size=NSSize(width:1024,height:1024)
let image=NSImage(size:size)
image.lockFocus()
NSColor(calibratedRed:0.10,green:0.28,blue:0.23,alpha:1).setFill()
NSBezierPath(roundedRect:NSRect(x:0,y:0,width:1024,height:1024),xRadius:225,yRadius:225).fill()
NSColor(calibratedRed:0.77,green:0.90,blue:0.78,alpha:1).setFill()
NSBezierPath(roundedRect:NSRect(x:133,y:137,width:758,height:758),xRadius:170,yRadius:170).fill()
let tri=NSBezierPath();tri.move(to:NSPoint(x:277,y:305));tri.line(to:NSPoint(x:757,y:305));tri.line(to:NSPoint(x:576,y:728));tri.close()
NSColor(calibratedRed:0.13,green:0.36,blue:0.29,alpha:0.12).setFill();tri.fill()
NSColor(calibratedRed:0.13,green:0.36,blue:0.29,alpha:1).setStroke();tri.lineWidth=19;tri.lineJoinStyle = .round;tri.stroke()
NSColor(calibratedRed:0.83,green:0.43,blue:0.25,alpha:1).setFill()
NSBezierPath(ovalIn:NSRect(x:551,y:703,width:50,height:50)).fill()
let attrs:[NSAttributedString.Key:Any]=[.font:NSFont.systemFont(ofSize:120,weight:.light),.foregroundColor:NSColor(calibratedRed:0.13,green:0.36,blue:0.29,alpha:1)]
("+" as NSString).draw(at:NSPoint(x:270,y:645),withAttributes:attrs)
image.unlockFocus()
let data=NSBitmapImageRep(data:image.tiffRepresentation!)!.representation(using:.png,properties:[:])!
try data.write(to:URL(fileURLWithPath:target))

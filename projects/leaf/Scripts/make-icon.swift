import AppKit
let root=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
for size in [16,32,64,128,256,512,1024] {
    let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:size,pixelsHigh:size,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    let context=NSGraphicsContext(bitmapImageRep:bitmap)!;NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=context
    let s=CGFloat(size);let frame=NSRect(x:s*0.06,y:s*0.06,width:s*0.88,height:s*0.88)
    let shape=NSBezierPath(roundedRect:frame,xRadius:s*0.20,yRadius:s*0.20)
    NSGradient(starting:NSColor(calibratedRed:0.16,green:0.32,blue:0.23,alpha:1),ending:NSColor(calibratedRed:0.37,green:0.57,blue:0.40,alpha:1))!.draw(in:shape,angle:70)
    let leaf=NSBezierPath();leaf.move(to:NSPoint(x:s*0.28,y:s*0.29));leaf.curve(to:NSPoint(x:s*0.74,y:s*0.74),controlPoint1:NSPoint(x:s*0.21,y:s*0.64),controlPoint2:NSPoint(x:s*0.45,y:s*0.72));leaf.curve(to:NSPoint(x:s*0.28,y:s*0.29),controlPoint1:NSPoint(x:s*0.83,y:s*0.39),controlPoint2:NSPoint(x:s*0.52,y:s*0.22));NSColor(calibratedRed:0.91,green:0.94,blue:0.83,alpha:1).setFill();leaf.fill()
    let vein=NSBezierPath();vein.move(to:NSPoint(x:s*0.24,y:s*0.23));vein.curve(to:NSPoint(x:s*0.64,y:s*0.64),controlPoint1:NSPoint(x:s*0.39,y:s*0.41),controlPoint2:NSPoint(x:s*0.53,y:s*0.50));vein.lineWidth=max(1,s*0.022);vein.lineCapStyle = .round;NSColor(calibratedRed:0.23,green:0.41,blue:0.29,alpha:1).setStroke();vein.stroke()
    NSGraphicsContext.restoreGraphicsState()
    let data=bitmap.representation(using:.png,properties:[:])!
    let names:[String]
    switch size {case 16:names=["icon_16x16"];case 32:names=["icon_16x16@2x","icon_32x32"];case 64:names=["icon_32x32@2x"];case 128:names=["icon_128x128"];case 256:names=["icon_128x128@2x","icon_256x256"];case 512:names=["icon_256x256@2x","icon_512x512"];default:names=["icon_512x512@2x"]}
    for name in names {try data.write(to:root.appendingPathComponent(name+".png"))}
}

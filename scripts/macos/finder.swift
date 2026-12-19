import AppKit

// Two scales for Finder's disk image window. Icon centres are set in package.py.
let directory = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let width = 660, height = 354
for scale in 1...2 {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width * scale,
        pixelsHigh: height * scale, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
        isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    let context = NSGraphicsContext(bitmapImageRep: bitmap)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    context.cgContext.scaleBy(x: CGFloat(scale), y: CGFloat(scale))
    let bounds = NSRect(x: 0, y: 0, width: width, height: height)
    NSColor(white: 0.975, alpha: 1).setFill()
    bounds.fill()
    func center(_ text: String, _ top: CGFloat, _ font: NSFont, _ gray: CGFloat) {
        let line = NSAttributedString(string: text, attributes: [
            .font: font, .foregroundColor: NSColor(white: gray, alpha: 1)
        ])
        let size = line.size()
        line.draw(at: NSPoint(x: (bounds.width - size.width) / 2, y: bounds.height - top - size.height))
    }
    center("Перетащите приложение в «Программы»", 38, .systemFont(ofSize: 24, weight: .semibold), 0.08)
    center("Drag the app to Applications", 76, .systemFont(ofSize: 16), 0.35)
    let arrow = NSBezierPath()
    arrow.lineCapStyle = .round
    arrow.lineJoinStyle = .round
    arrow.lineWidth = 3.5
    arrow.move(to: NSPoint(x: 289, y: 158))
    arrow.line(to: NSPoint(x: 371, y: 158))
    arrow.move(to: NSPoint(x: 356, y: 173))
    arrow.line(to: NSPoint(x: 371, y: 158))
    arrow.line(to: NSPoint(x: 356, y: 143))
    NSColor(white: 0.26, alpha: 1).setStroke()
    arrow.stroke()
    NSGraphicsContext.restoreGraphicsState()
    let file = scale == 1 ? "install.png" : "install@2x.png"
    try bitmap.representation(using: .png, properties: [:])!.write(to: directory.appendingPathComponent(file))
}

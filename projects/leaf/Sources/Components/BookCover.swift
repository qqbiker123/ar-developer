import SwiftUI
import PDFKit
import ImageIO

actor CoverCache {
    static let shared = CoverCache()
    private let cache = NSCache<NSString, NSImage>()
    init() { cache.countLimit = 100; cache.totalCostLimit = 32 * 1024 * 1024 }
    func thumbnail(book: Book, paths: LibraryPaths) -> NSImage? {
        guard !Task.isCancelled else {return nil}
        if let result = cache.object(forKey: book.id.uuidString as NSString) { return result }
        var result: NSImage?
        if book.format.isPDF {
            if let document = PDFDocument(url: paths.source(book)) {
                result = withExtendedLifetime(document) { document.page(at: 0)?.thumbnail(of: NSSize(width: 360, height: 480), for: .cropBox) }
            }
        } else if let cover = book.coverName {
            let url = paths.content(book.id).appendingPathComponent(cover)
            if let source = CGImageSourceCreateWithURL(url as CFURL, nil), let cg = CGImageSourceCreateThumbnailAtIndex(source, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: 480, kCGImageSourceCreateThumbnailWithTransform: true] as CFDictionary) { result = NSImage(cgImage: cg, size: .zero) }
        }
        if let result { cache.setObject(result, forKey: book.id.uuidString as NSString, cost: 360 * 480 * 4) }
        return result
    }
}

struct BookCover: View {
    let book: Book
    let paths: LibraryPaths
    @State private var image: NSImage?
    private var palette: [Color] {
        let sets: [[Color]] = [ [Color(red:0.17,green:0.34,blue:0.29), Color(red:0.29,green:0.49,blue:0.40)], [Color(red:0.57,green:0.30,blue:0.22),Color(red:0.74,green:0.46,blue:0.31)], [Color(red:0.24,green:0.32,blue:0.47),Color(red:0.40,green:0.51,blue:0.63)], [Color(red:0.49,green:0.41,blue:0.24),Color(red:0.67,green:0.59,blue:0.37)], [Color(red:0.39,green:0.29,blue:0.42),Color(red:0.56,green:0.42,blue:0.55)] ]
        return sets[book.title.unicodeScalars.reduce(0) { $0 + Int($1.value) } % sets.count]
    }
    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                if let image { Image(nsImage: image).resizable().scaledToFit().frame(maxWidth: .infinity, maxHeight: .infinity).background(Color(nsColor: .textBackgroundColor)) }
                else {
                    LinearGradient(colors: palette, startPoint: .topLeading, endPoint: .bottomTrailing)
                    VStack(alignment: .leading, spacing: max(4, geo.size.width * 0.06)) {
                        Image(systemName: book.format == .cbz ? "photo.on.rectangle.angled" : "leaf").font(.system(size: max(15, geo.size.width * 0.16), weight: .ultraLight)).opacity(0.7)
                        Spacer(minLength: 0)
                        Text(book.title).font(.system(size: max(9, geo.size.width * 0.13), weight: .medium, design: .serif)).lineLimit(4).minimumScaleFactor(0.7).fixedSize(horizontal:false,vertical:true)
                        Rectangle().frame(width: geo.size.width * 0.2, height: 1).opacity(0.5)
                        Text(book.author.isEmpty ? "LEAF READER" : book.author).font(.system(size: max(7, geo.size.width * 0.052), weight: .medium)).tracking(1).lineLimit(2).opacity(0.7)
                        Spacer(minLength: 0)
                    }.padding(geo.size.width * 0.12).padding(.leading, 5).foregroundStyle(.white.opacity(0.92))
                }
                LinearGradient(colors: [.black.opacity(0.2), .white.opacity(0.12), .clear], startPoint: .leading, endPoint: .trailing).frame(width: 11)
            }.clipShape(RoundedRectangle(cornerRadius: 5)).overlay(alignment: .trailing) { Rectangle().fill(.black.opacity(0.08)).frame(width: 2).padding(.vertical, 3) }
        }
        .task(id: book.id) { image = await CoverCache.shared.thumbnail(book: book, paths: paths) }
        .accessibilityLabel(book.title)
    }
}

struct LeafBrand: View {
    var size = 30.0
    var body: some View {
        Image(systemName: "leaf.fill").font(.system(size: size * 0.52, weight: .medium)).foregroundStyle(.white).frame(width: size, height: size).background(LinearGradient(colors: [Color(red:0.28,green:0.48,blue:0.36),Color(red:0.14,green:0.30,blue:0.22)], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: size * 0.28))
    }
}

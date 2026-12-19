import SwiftUI
import WebKit
import PDFKit

@MainActor final class ReaderModel: ObservableObject {
    let bookID: UUID
    let store: LibraryStore
    @Published var prepared: PreparedBook?
    @Published var pdfDocument: PDFDocument?
    @Published var chapterIndex: Int
    @Published var location: ReadingLocation
    @Published var loading = true
    @Published var failure: String?
    @Published var selection: TextSelection?
    @Published var searchResults: [SearchMatch] = []
    @Published var searching = false
    @Published var searchCount = 0
    var pdfSearchMatches: [PDFSelection] = []
    @Published var pageCount = 0
    @Published var textPage = 1
    @Published var textIsPaginated = false
    @Published var paginationReady = false
    @Published private(set) var bookPages: BookPageMap?
    @Published private(set) var pageIndexing = false
    @Published private(set) var indexedChapters = 0
    @Published private(set) var paginationFailure: String?
    @Published var noteRequested = false
    @Published var reloadToken = UUID()
    weak var webView: WKWebView?
    weak var pdfView: PDFView?
    private var searchTask: Task<Void,Never>?
    private var paginationTask: Task<Void,Never>?
    private var paginator: BookPaginator?
    private var paginationLayout: PaginationLayout?
    var pendingLocation: ReadingLocation?
    var pendingQuery: String?
    var pendingAnchor: String?
    var pendingOccurrence = 0
    var pendingTextPage: Int?
    private var annotatedPages = Set<Int>()
    var book: Book? { store.book(bookID) }
    var chapters: [Chapter] { prepared?.chapters ?? [] }
    var chapterTitle: String { chapters.indices.contains(chapterIndex) ? chapters[chapterIndex].title : "" }
    var isPDF: Bool { book?.format.isPDF == true }
    var isComic: Bool { book?.format == .cbz }
    var displayPage: Int { isPDF ? location.page+1 : isComic ? chapterIndex+1 : bookPages?.globalPage(chapter:chapterIndex,localPage:pendingTextPage ?? textPage) ?? 1 }
    var navigationPageCount: Int { isPDF ? pageCount : isComic ? chapters.count : bookPages?.total ?? 0 }
    var navigationReady: Bool { !loading && (isPDF ? pageCount>0 : paginationReady && (isComic || bookPages != nil)) }
    var canGoBack: Bool { !loading && (isPDF ? location.page>0 : paginationReady && (textPage>1 || chapterIndex>0)) }
    var canGoForward: Bool { !loading && (isPDF ? location.page+1<pageCount : paginationReady && (textPage<pageCount || chapterIndex+1<chapters.count)) }
    var navigationProgress: Double { navigationPageCount>1 && navigationReady ? Double(displayPage-1)/Double(navigationPageCount-1) : location.progress }
    struct TextSelection { var start:Int; var end:Int; var quote:String; var page:Int?; var bounds:[Double]? }
    init(bookID:UUID,store:LibraryStore) {
        self.bookID=bookID;self.store=store
        let saved=store.book(bookID)?.location ?? ReadingLocation()
        location=saved;chapterIndex=saved.chapter;pendingLocation=saved
    }
    func load() async {
        guard let book else {loading=false;failure=t("This book has been removed.","Книга удалена из библиотеки.");return}
        do {
            let paths=store.paths
            if isPDF {
                let document = try await Task.detached(priority:.userInitiated) { () throws -> PDFDocument in
                    guard let doc=PDFDocument(url:paths.source(book)) else {throw ReaderError.invalid("Cannot open PDF")};return doc
                }.value
                guard !document.isEncrypted else {throw ReaderError.drm};pdfDocument=document;pageCount=document.pageCount
            } else {
                prepared = try await Task.detached(priority:.userInitiated) { try JSONDecoder().decode(PreparedBook.self,from:Data(contentsOf:paths.prepared(book.id))) }.value
                guard !chapters.isEmpty else {throw ReaderError.invalid("No chapters")}
                chapterIndex=min(max(0,chapterIndex),chapters.count-1)
            }
            store.opened(bookID);loading=false
            ReaderRegistry.captures[bookID] = { [weak self] in await self?.capture() }
        } catch {failure=error.localizedDescription;loading=false}
    }
    func js(_ code:String) {webView?.evaluateJavaScript(code,completionHandler:nil)}
    func json<T:Encodable>(_ value:T)->String { (try? JSONEncoder().encode(value)).flatMap{String(data:$0,encoding:.utf8)} ?? "null" }
    func webPosition(_ message:[String:Any]) {
        guard !loading else {return}
        location.chapter=chapterIndex
        location.fraction=min(1,max(0,(message["fraction"] as? Double) ?? 0))
        location.textOffset=max(0,(message["textOffset"] as? Int) ?? 0)
        location.anchorY=message["anchorY"] as? Double
        if let count=message["pageCount"] as? Int,let page=message["pageNumber"] as? Int {
            pageCount=max(1,count);textPage=min(pageCount,max(1,page));paginationReady=true
        }
        textIsPaginated=message["paginated"] as? Bool ?? false
        if !isComic,let data=message["layout"] as? [String:Any],let layout=PaginationLayout(message:data) { requestPageIndex(layout) }
        let total=Double(chapters.reduce(0){$0+$1.weight})
        let preceding=Double(chapters.prefix(chapterIndex).reduce(0){$0+$1.weight})
        let current=chapters.indices.contains(chapterIndex) ? Double(chapters[chapterIndex].weight) : 1
        location.progress=min(1,max(0,(preceding+current*location.fraction)/max(1,total)))
        if bookPages != nil {location.progress=Double(displayPage)/Double(max(1,navigationPageCount))}
        store.updateLocation(bookID,location)
    }
    private func requestPageIndex(_ layout:PaginationLayout,force:Bool=false) {
        guard !isPDF,!isComic,!chapters.isEmpty,let book else {return}
        if !force,layout==paginationLayout,(bookPages != nil || pageIndexing || paginationFailure != nil) {return}
        paginationTask?.cancel();paginator?.cancel()
        paginationLayout=layout;bookPages=nil;pageIndexing=true;indexedChapters=0;paginationFailure=nil
        let service=BookPaginator();paginator=service
        let chapters=chapters,root=store.paths.content(bookID),fingerprint=book.fingerprint
        paginationTask=Task { [weak self] in
            do {
                try await Task.sleep(for:.milliseconds(300))
                let counts=try await service.count(chapters:chapters,root:root,fingerprint:fingerprint,layout:layout) { [weak self] count in
                    guard self?.paginationLayout==layout else {return};self?.indexedChapters=count
                }
                try Task.checkCancellation()
                guard let self,self.paginationLayout==layout,let map=BookPageMap(counts:counts) else {return}
                bookPages=map;pageIndexing=false;paginator=nil
                location.progress=Double(displayPage)/Double(max(1,map.total));store.updateLocation(bookID,location)
            } catch is CancellationError { }
            catch {
                guard let self,self.paginationLayout==layout,!Task.isCancelled else {return}
                paginationFailure=error.localizedDescription;pageIndexing=false;paginator=nil
            }
        }
    }
    func retryPagination() {if let layout=paginationLayout {requestPageIndex(layout,force:true)}}
    func stopPagination() {paginationTask?.cancel();paginator?.cancel();paginationTask=nil;paginator=nil;pageIndexing=false}
    func pdfPosition() {
        guard let view=pdfView,let doc=view.document,let page=view.currentPage else {return}
        location.page=doc.index(for:page);location.progress=Double(location.page+1)/Double(max(1,doc.pageCount))
        if let dest=view.currentDestination {location.pdfX=dest.point.x;location.pdfY=dest.point.y}
        store.updateLocation(bookID,location)
    }
    func capture() async {
        if isPDF {pdfPosition()}
        else if let view=webView,let result=try? await view.evaluateJavaScript("window.leaf?.location()") as? [String:Any] {webPosition(result)}
        await store.flush()
    }
    func navigate(chapter:Int,location target:ReadingLocation?=nil,query:String?=nil,page:Int?=nil) {
        guard chapters.indices.contains(chapter) else {return}
        var target=target ?? ReadingLocation(chapter:chapter)
        let total=Double(chapters.reduce(0){$0+$1.weight})
        target.progress=(Double(chapters.prefix(chapter).reduce(0){$0+$1.weight})+Double(chapters[chapter].weight)*target.fraction)/max(1,total)
        pendingQuery=query;pendingLocation=target;pendingTextPage=page;selection=nil
        paginationReady=false;pageCount=0;textPage=1
        location=target;chapterIndex=chapter
        store.updateLocation(bookID,target)
        reloadToken=UUID()
    }
    func go(to target:ReadingLocation) {
        if isPDF,let view=pdfView,let page=view.document?.page(at:target.page) { view.go(to:PDFDestination(page:page,at:NSPoint(x:target.pdfX,y:target.pdfY)));pdfPosition() }
        else {navigate(chapter:target.chapter,location:target)}
    }
    func step(_ direction:Int) {
        if isPDF {if direction>0 {pdfView?.goToNextPage(nil)} else {pdfView?.goToPreviousPage(nil)};pdfPosition();return}
        js("window.leaf?.step(\(direction))")
    }
    func crossChapterBoundary(_ direction:Int) {
        if direction>0 && chapterIndex+1<chapters.count {navigate(chapter:chapterIndex+1)}
        else if direction<0 && chapterIndex>0 {navigate(chapter:chapterIndex-1,location:ReadingLocation(chapter:chapterIndex-1,fraction:1))}
    }
    @discardableResult func goToPage(_ number:Int)->Bool {
        guard navigationReady,number>=1,number<=navigationPageCount else {return false}
        if isComic {navigate(chapter:number-1);return true}
        if isPDF {
            guard let page=pdfDocument?.page(at:number-1) else {return false}
            pdfView?.go(to:page);pdfPosition()
        } else {
            guard let target=bookPages?.target(page:number) else {return false}
            if target.chapter==chapterIndex {js("window.leaf?.goToPage(\(target.page))")}
            else {
                pendingAnchor=nil
                navigate(chapter:target.chapter,location:ReadingLocation(chapter:target.chapter,fraction:Double(target.page-1)/Double(max(1,bookPages!.counts[target.chapter]-1))),page:target.page)
            }
        }
        return true
    }
    func jumpToProgress(_ fraction:Double) {
        guard fraction.isFinite else {return}
        let value=min(1,max(0,fraction))
        if navigationReady {_ = goToPage(Int((value*Double(max(0,navigationPageCount-1))).rounded())+1);return}
        if isPDF {_ = goToPage(min(pageCount,max(1,Int(value*Double(pageCount))+1)));return}
        let total=Double(chapters.reduce(0){$0+$1.weight})
        var start=0.0
        for chapter in chapters {
            let end=start+Double(chapter.weight)
            if value*total<end || chapter.id==chapters.last?.id {
                navigate(chapter:chapter.id,location:ReadingLocation(chapter:chapter.id,fraction:min(1,max(0,(value*total-start)/Double(max(1,chapter.weight))))));return
            }
            start=end
        }
    }
    func bookmark() async {
        await capture()
        let name=isPDF ? t("Page \(location.page+1)","Страница \(location.page+1)") : chapterTitle
        store.addBookmark(BookMark(bookID:bookID,location:location,title:name))
    }
    func addNote(text:String) {
        guard let s=selection else {return}
        store.addNote(BookNote(bookID:bookID,chapter:chapterIndex,start:s.start,end:s.end,quote:s.quote,text:text,page:s.page,bounds:s.bounds));refreshNotes()
    }
    func refreshNotes() {
        if isPDF {applyPDFNotes()}
        else {let notes=store.snapshot.notes.filter{$0.bookID==bookID && $0.chapter==chapterIndex};js("window.leaf?.highlights(\(json(notes)))")}
    }
    func showNote(_ note:BookNote) {
        if isPDF,let page=pdfView?.document?.page(at:note.page ?? 0) {pdfView?.go(to:page)}
        else {navigate(chapter:note.chapter,location:ReadingLocation(chapter:note.chapter,textOffset:note.start))}
    }
    func applyPDFNotes() {
        guard let doc=pdfDocument else {return}
        for pageIndex in annotatedPages {
            guard let page=doc.page(at:pageIndex) else {continue}
            for annotation in page.annotations where annotation.userName=="Leaf Reader" {page.removeAnnotation(annotation)}
        }
        annotatedPages=[]
        for note in store.snapshot.notes where note.bookID==bookID {
            guard let page=doc.page(at:note.page ?? -1),let r=note.bounds,r.count==4 else {continue}
            let mark=PDFAnnotation(bounds:CGRect(x:r[0],y:r[1],width:r[2],height:r[3]),forType:.highlight,withProperties:nil)
            mark.color=NSColor.systemYellow.withAlphaComponent(0.35);mark.contents=note.text;mark.userName="Leaf Reader";page.addAnnotation(mark)
            annotatedPages.insert(note.page ?? 0)
        }
    }
    func search(_ query:String) {
        searchTask?.cancel();pdfDocument?.cancelFindString();searchResults=[];searchCount=0;pdfSearchMatches=[]
        guard query.trimmingCharacters(in:.whitespacesAndNewlines).count>1 else {searching=false;return}
        searching=true
        searchTask=Task {
            do {try await Task.sleep(for:.milliseconds(280))} catch {return}
            if isPDF {
                // PDFKit asynchronous search avoids blocking the UI on a large PDF.
                pdfDocument?.cancelFindString();pdfDocument?.beginFindString(query,withOptions:[.caseInsensitive]);return
            }
            let chapters=chapters,root=store.paths.content(bookID)
            let task=Task.detached(priority:.utility) { () -> [SearchMatch] in
                var results:[SearchMatch]=[]
                for chapter in chapters {
                    if Task.isCancelled {break}
                    guard let html=try? String(contentsOf:root.appendingPathComponent(chapter.file),encoding:.utf8) else {continue}
                    let text=Markup.plain(Markup.capture(html,"<body\\b[^>]*>(.*?)</body>") ?? html)
                    var cursor=text.startIndex, occurrence=0
                    while let range=text.range(of:query,options:.caseInsensitive,range:cursor..<text.endIndex) {
                        let left=text.index(range.lowerBound,offsetBy:-65,limitedBy:text.startIndex) ?? text.startIndex
                        let right=text.index(range.upperBound,offsetBy:100,limitedBy:text.endIndex) ?? text.endIndex
                        results.append(SearchMatch(chapter:chapter.id,title:chapter.title,excerpt:String(text[left..<right]),offset:text.distance(from:text.startIndex,to:range.lowerBound),occurrence:occurrence));occurrence+=1
                        cursor=range.upperBound;if results.count>=100 {return results}
                    }
                };return results
            }
            let results=await withTaskCancellationHandler {await task.value} onCancel:{task.cancel()}
            guard !Task.isCancelled else {return};searchResults=results;searchCount=results.count;searching=false
        }
    }
    func zoom(_ amount:Double) {
        if isPDF,let view=pdfView {view.autoScales=false;view.scaleFactor=max(0.25,min(5,view.scaleFactor+amount));AppSettings.shared.preferences.pdfAutoScale=false;AppSettings.shared.preferences.pdfScale=view.scaleFactor}
        else {AppSettings.shared.preferences.fontSize=max(12,min(42,AppSettings.shared.preferences.fontSize+amount*10))}
    }
}

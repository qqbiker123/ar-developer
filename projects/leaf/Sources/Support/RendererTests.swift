import SwiftUI
import WebKit
import PDFKit

/// Exercises the actual NSViewRepresentable readers in an isolated test library.
/// It never inspects another application or drives the desktop.
@MainActor enum RendererTests {
    static func launch() {
        let app=NSApplication.shared
        app.setActivationPolicy(.accessory)
        Task{@MainActor in let passed=await run();fflush(stdout);exit(passed ? 0:1)}
        app.run()
    }
    static func run() async -> Bool {
        var checks=0,failures=0
        func check(_ condition:Bool,_ name:String){checks+=1;if !condition{failures+=1};print("\(condition ? "PASS":"FAIL") \(name)");fflush(stdout)}
        func pause(_ seconds:Double=0.25) async {try? await Task.sleep(for:.seconds(seconds))}
        func waitFor(_ condition:()async->Bool) async->Bool {for _ in 0..<100 {if await condition(){return true};await pause(0.1)};return false}
        let args=CommandLine.arguments
        func argument(_ name:String,_ fallback:String)->String {if let i=args.firstIndex(of:name),args.indices.contains(i+1){return args[i+1]};return fallback}
        let fixtures=URL(fileURLWithPath:argument("--fixtures",FileManager.default.currentDirectoryPath+"/Tests/Fixtures"))
        let report=URL(fileURLWithPath:argument("--report",FileManager.default.currentDirectoryPath+"/TestResults"))
        let temp=FileManager.default.temporaryDirectory.appendingPathComponent("LeafReader-render-"+UUID().uuidString)
        let paths=LibraryPaths(root:temp),store=LibraryStore(paths:paths)
        let settings=AppSettings.shared,previous=settings.preferences,previousLanguage=settings.language
        let window=NSWindow(contentRect:NSRect(x:0,y:0,width:1000,height:760),styleMask:[.titled,.closable,.resizable],backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false;window.title="Leaf Reader · renderer tests";window.center();window.makeKeyAndOrderFront(nil)
        defer{settings.preferences=previous;settings.language=previousLanguage;window.close();try? FileManager.default.removeItem(at:temp)}
        do {
            try FileManager.default.createDirectory(at:report,withIntermediateDirectories:true)
            let welcome=Bundle.main.url(forResource:"Welcome",withExtension:"epub")!
            store.importURLs([welcome,fixtures.appendingPathComponent("sample.pdf"),fixtures.appendingPathComponent("sample.fb2"),fixtures.appendingPathComponent("sample.docx"),fixtures.appendingPathComponent("sample.md")])
            let imported=await waitFor{!store.isImporting}
            check(imported && store.books.count==5,"Asynchronous multi-format import")
            guard let book=store.books.first(where:{$0.format == .epub}),let pdf=store.books.first(where:{$0.format == .pdf}) else{return false}
            settings.preferences=ReadingPreferences();settings.preferences.hideControls=false;settings.language="en"
            store.opened(book.id);store.updateLocation(book.id,ReadingLocation(chapter:1,fraction:0.3,progress:0.27))
            let library=NSHostingView(rootView:LibraryView().environmentObject(store).environmentObject(settings).tint(Color(red:0.25,green:0.45,blue:0.33)).accentColor(Color(red:0.25,green:0.45,blue:0.33)))
            window.setContentSize(NSSize(width:1140,height:770));window.contentView=library
            await pause(1)
            snapshot(library,to:report.appendingPathComponent("Library.png"))
            check(library.subviews.count>0,"SwiftUI library layout")
            let model=ReaderModel(bookID:book.id,store:store);await model.load()
            model.navigate(chapter:1)
            let webHost=NSHostingView(rootView:WebReaderView(model:model,preferences:settings.preferences))
            window.setContentSize(NSSize(width:960,height:760));window.contentView=webHost
            let ready=await waitFor{guard let web=model.webView else{return false};return (try? await web.evaluateJavaScript("typeof window.leaf === 'object'")) as? Bool == true}
            check(ready,"WKWebView loads packaged EPUB chapter and renderer bridge")
            guard let web=model.webView else{return false}
            await pause(0.7)
            let indexed=await waitFor{model.bookPages != nil || model.paginationFailure != nil}
            print("GLOBAL INDEX \(model.bookPages?.counts ?? []) error: \(model.paginationFailure ?? "none")")
            check(indexed && model.bookPages?.counts.count==model.chapters.count && model.paginationFailure==nil,"Whole-book pagination measures every chapter")
            let scrollCounts=model.bookPages?.counts ?? []
            let metrics=try await web.evaluateJavaScript("({text:document.getElementById('book').innerText.length,font:getComputedStyle(document.getElementById('book')).fontSize,height:document.documentElement.scrollHeight,viewport:innerHeight})") as? [String:Any] ?? [:]
            print("METRICS \(metrics)")
            check((metrics["text"] as? Int ?? 0)>2000 && (metrics["font"] as? String)=="21px","Reflow typography and real chapter content")
            check(model.navigationReady && model.pageCount>3 && !model.textIsPaginated,"Scroll navigation reports screen count to SwiftUI")
            let screenThree=model.bookPages?.globalPage(chapter:1,localPage:3) ?? 0
            check(model.goToPage(screenThree),"Go to global page in scroll mode")
            await pause(0.3)
            check(model.displayPage==screenThree && model.textPage==3,"Global and local page follow a direct jump")
            check(!model.goToPage(0) && !model.goToPage(model.navigationPageCount+1),"Reject out-of-range page numbers")
            _=try await web.evaluateJavaScript("window.scrollTo(0,900)")
            await pause(0.35);await model.capture()
            let saved=model.location
            check(saved.textOffset>0 && saved.fraction>0,"Scroll position reaches Swift persistence")
            _=try await web.evaluateJavaScript("window.scrollTo(0,0);window.leaf.restore(\(model.json(saved)))")
            await pause(0.3)
            let restored=try await web.evaluateJavaScript("window.leaf.location()") as? [String:Any] ?? [:]
            let restoredOffset=restored["textOffset"] as? Int ?? 0
            check(abs(restoredOffset-saved.textOffset)<160,"Text-anchor position restores after scrolling")
            let pixelY=(try await web.evaluateJavaScript("scrollY")) as? Double ?? 0
            check(abs(pixelY-900)<3,"Pixel offset preserved beside the text anchor")
            _=try await web.evaluateJavaScript("window.leaf.find('Reading pause 8')")
            await pause(0.3)
            let selected=try await web.evaluateJavaScript("window.leaf.selection()") as? [String:Any] ?? [:]
            print("SELECTION \(selected)")
            check((selected["quote"] as? String)=="Reading pause 8","Text selection and search navigation")
            model.selection=ReaderModel.TextSelection(start:selected["start"] as? Int ?? 0,end:selected["end"] as? Int ?? 0,quote:selected["quote"] as? String ?? "")
            model.addNote(text:"Renderer test note")
            await pause(0.3)
            check((try await web.evaluateJavaScript("document.querySelectorAll('mark[data-leaf]').length")) as? Int ?? 0 > 0,"Persistent highlights applied to text")
            await model.bookmark()
            check(store.snapshot.bookmarks.count==1 && store.snapshot.notes.count==1,"Reader bookmark and note actions")
            let config:[String:Any] = ["fontFamily":"Georgia","fontSize":23,"lineHeight":1.7,"columnWidth":740,"margin":48,"justified":false,"paginated":true,"theme":"dark","background":"#1b1f1c","foreground":"#d9dfd2"]
            let configJSON=String(data:try JSONSerialization.data(withJSONObject:config),encoding:.utf8)!
            _=try await web.evaluateJavaScript("window.leaf.apply(\(configJSON),{fraction:0,textOffset:0})")
            await pause(0.35)
            let dimensions=try await web.evaluateJavaScript("({width:document.documentElement.scrollWidth,viewport:innerWidth,bg:getComputedStyle(document.documentElement).backgroundColor})") as? [String:Any] ?? [:]
            print("PAGES \(dimensions)")
            check((dimensions["width"] as? Int ?? 0)>(dimensions["viewport"] as? Int ?? 0) && (dimensions["bg"] as? String)=="rgb(27, 31, 28)","Paginated columns and dark theme")
            let expectedPages=(dimensions["width"] as? Int ?? 0)/max(1,dimensions["viewport"] as? Int ?? 1)
            let reindexed=await waitFor{model.bookPages != nil || model.paginationFailure != nil}
            check(model.textIsPaginated && model.pageCount==expectedPages,"Page counter matches actual rendered columns")
            check(reindexed && model.bookPages?.counts[model.chapterIndex]==expectedPages,"Offscreen measurement equals the visible chapter")
            check(model.bookPages?.counts != scrollCounts && model.navigationPageCount==(model.bookPages?.counts.reduce(0,+) ?? 0),"Global page total refreshes after typography and mode changes")
            _=try await web.evaluateJavaScript("window.leaf.restore({fraction:0.37,textOffset:0})");await pause(0.25)
            let snappedPage=(try await web.evaluateJavaScript("scrollX / innerWidth")) as? Double ?? -1
            check(snappedPage>=0 && abs(snappedPage-snappedPage.rounded())<0.001,"Book progress jump aligns with a complete page")
            let pageThree=model.bookPages?.globalPage(chapter:model.chapterIndex,localPage:3) ?? 0
            _=model.goToPage(pageThree);await pause(0.3)
            let pageThreeX=(try await web.evaluateJavaScript("scrollX")) as? Double ?? 0
            check(model.displayPage==pageThree && model.textPage==3 && abs(pageThreeX-1920)<2,"Jump to a precise EPUB page using a whole-book number")
            let beforeLanguage=settings.language,beforeMode=settings.preferences.paginated
            settings.language="ru";settings.preferences.paginated=true
            let navigationWindow=NSWindow(contentRect:NSRect(x:0,y:0,width:960,height:80),styleMask:[.borderless],backing:.buffered,defer:false)
            navigationWindow.isReleasedWhenClosed=false
            let navigationHost=NSHostingView(rootView:ReaderNavigationFooter(model:model,showPageJump:.constant(false),showContents:{}).environmentObject(settings).tint(Color(red:0.25,green:0.45,blue:0.33)).accentColor(Color(red:0.25,green:0.45,blue:0.33)).background(Color.white))
            navigationWindow.contentView=navigationHost;navigationWindow.orderFront(nil);await pause(0.2)
            snapshot(navigationHost,to:report.appendingPathComponent("Navigation-EPUB.png"));navigationWindow.close()
            settings.language=beforeLanguage;settings.preferences.paginated=beforeMode
            _=try await web.evaluateJavaScript("window.leaf.goToPage(1)");await pause(0.2)
            _=try await web.evaluateJavaScript("window.leaf.step(1)");await pause(0.6)
            check((try await web.evaluateJavaScript("scrollX")) as? Double ?? 0 > 500,"Animated page advance")
            let image=try await web.takeSnapshot(configuration:nil)
            if let data=image.tiffRepresentation,let bitmap=NSBitmapImageRep(data:data),let png=bitmap.representation(using:.png,properties:[:]){try png.write(to:report.appendingPathComponent("EPUB-Night.png"))}
            _=try await web.evaluateJavaScript("window.leaf.goToPage(window.leaf.pageMetrics().pageCount)");await pause(0.25);model.step(1)
            let nextChapter=await waitFor{model.chapterIndex==2 && model.paginationReady}
            check(nextChapter,"Next page crosses the end of an EPUB chapter")
            _=try await web.evaluateJavaScript("window.leaf.goToPage(1)");await pause(0.2);model.step(-1)
            let previousChapter=await waitFor{model.chapterIndex==1 && model.paginationReady && model.location.fraction>0.98}
            check(previousChapter,"Previous page returns to the end of the preceding chapter")
            _=await waitFor{model.navigationReady || model.paginationFailure != nil}
            if let map=model.bookPages {
                let otherPage=map.globalPage(chapter:2,localPage:1)
                check(model.goToPage(otherPage),"Whole-book number selects a different chapter")
                let across=await waitFor{model.chapterIndex==2 && model.paginationReady && model.textPage==1 && model.pendingTextPage==nil}
                check(across && model.displayPage==otherPage,"Cross-chapter jump lands on its global page")
                let backPage=map.globalPage(chapter:1,localPage:2)
                _=model.goToPage(backPage)
                let back=await waitFor{model.chapterIndex==1 && model.paginationReady && model.textPage==2 && model.pendingTextPage==nil}
                check(back && model.displayPage==backPage,"Backward global jump lands inside the chapter")
                let current=try await web.evaluateJavaScript("window.leaf.location()") as? [String:Any] ?? [:]
                if let data=current["layout"] as? [String:Any],let layout=PaginationLayout(message:data) {
                    var cacheProgress:[Int]=[]
                    let cached=try await BookPaginator().count(chapters:model.chapters,root:paths.content(book.id),fingerprint:book.fingerprint,layout:layout){cacheProgress.append($0)}
                    check(cached==map.counts && cacheProgress==[model.chapters.count],"Same-layout pagination is restored from disk cache")
                    let cancelled=Task {try await BookPaginator().count(chapters:model.chapters,root:paths.content(book.id),fingerprint:book.fingerprint,layout:layout){_ in}}
                    cancelled.cancel()
                    do {_ = try await cancelled.value;check(false,"Pagination cancellation")}
                    catch is CancellationError {check(true,"Pagination cancellation")}
                }
            } else {check(false,"Global map available for cross-chapter tests")}

            model.jumpToProgress(1)
            let bookEnd=await waitFor{model.chapterIndex==model.chapters.count-1 && model.paginationReady}
            check(bookEnd,"Whole-book slider reaches the final chapter")
            model.jumpToProgress(0)
            let bookStart=await waitFor{model.chapterIndex==0 && model.paginationReady}
            check(bookStart,"Whole-book slider reaches the first chapter")
            model.search("Reading pause")
            let found=await waitFor{!model.searching && !model.searchResults.isEmpty}
            check(found && model.searchResults.count==18,"Whole-book search scans all EPUB chapters")
            await model.capture()
            let reopened=LibraryStore(paths:paths)
            check(reopened.snapshot.books.first(where:{$0.id==book.id})?.location==model.location,"Reader position survives reopening storage")
            // Each remaining required converter is rendered through the same live engine.
            for format in [BookFormat.fb2,.docx,.md] {
                guard let candidate=store.books.first(where:{$0.format==format}) else{continue}
                let other=ReaderModel(bookID:candidate.id,store:store);await other.load()
                window.contentView=NSHostingView(rootView:WebReaderView(model:other,preferences:settings.preferences))
                let rendered=await waitFor{guard let v=other.webView else{return false};return (try? await v.evaluateJavaScript("Boolean(window.leaf && document.getElementById('book').innerText.length > 10)")) as? Bool == true}
                check(rendered,"Live renderer \(format.rawValue.uppercased())")
            }
            let pdfModel=ReaderModel(bookID:pdf.id,store:store);await pdfModel.load()
            let pdfHost=NSHostingView(rootView:PDFReaderView(model:pdfModel,preferences:settings.preferences));window.contentView=pdfHost
            let pdfReady=await waitFor{pdfModel.pdfView?.document?.pageCount==3};await pause(0.5)
            check(pdfReady,"Native PDFKit view renders document")
            check(pdfModel.goToPage(3),"Direct PDF page jump accepted")
            await pause(0.25)
            check(pdfModel.displayPage==3 && !pdfModel.goToPage(4),"PDF number input selects exact page and validates bounds")
            pdfModel.jumpToProgress(0);await pause(0.2)
            pdfModel.step(1);await pause(0.3)
            check(pdfModel.location.page==1,"PDF page navigation and progress")
            pdfModel.search("searchable")
            let pdfFound=await waitFor{!pdfModel.searching && pdfModel.searchCount>0}
            check(pdfFound && pdfModel.searchCount==3,"Asynchronous PDFKit text search delegate")
            if let page=pdfModel.pdfDocument?.page(at:1),let selection=page.selection(for:page.bounds(for:.cropBox)),let quote=selection.string {
                let r=selection.bounds(for:page)
                pdfModel.selection=ReaderModel.TextSelection(start:0,end:0,quote:quote,page:1,bounds:[r.minX,r.minY,r.width,r.height]);pdfModel.addNote(text:"PDF note")
                check(page.annotations.contains{$0.userName=="Leaf Reader"},"PDF highlight annotation without rewriting source")
            }
            snapshot(pdfHost,to:report.appendingPathComponent("PDF.png"))
            check(PDFDocument(url:paths.source(pdf))?.page(at:1)?.annotations.isEmpty==true,"Original PDF remains unchanged")
        }catch{check(false,"Renderer exception: \(error.localizedDescription)")}
        let summary="\(checks-failures)/\(checks) renderer checks passed\n"
        print(summary);try? summary.write(to:report.appendingPathComponent("renderer-summary.txt"),atomically:true,encoding:.utf8)
        return failures==0
    }
    static func snapshot(_ view:NSView,to target:URL){
        view.layoutSubtreeIfNeeded()
        guard let bitmap=view.bitmapImageRepForCachingDisplay(in:view.bounds) else{return}
        view.cacheDisplay(in:view.bounds,to:bitmap)
        if let data=bitmap.representation(using:.png,properties:[:]){try? data.write(to:target)}
    }
}

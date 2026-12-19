import Foundation
import PDFKit

enum IntegrationTests {
    @MainActor static func run() async -> Bool {
        var checks=0, failures:[String]=[]
        func check(_ condition:Bool,_ label:String){checks+=1;if condition {print("PASS \(label)")}else{failures.append(label);print("FAIL \(label)")}}
        let args=CommandLine.arguments
        let fixtureRoot:URL
        if let i=args.firstIndex(of:"--fixtures"),args.indices.contains(i+1){fixtureRoot=URL(fileURLWithPath:args[i+1])}
        else{fixtureRoot=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("Tests/Fixtures")}
        let temp=FileManager.default.temporaryDirectory.appendingPathComponent("LeafReader-tests-"+UUID().uuidString)
        defer{try? FileManager.default.removeItem(at:temp)}
        let paths=LibraryPaths(root:temp)
        do {
            try paths.ensure();var books:[Book]=[]
            for name in ["sample.pdf","sample.epub","sample.fb2","sample.txt","sample.rtf","sample.html","sample.docx","sample.md","sample.cbz","sample.odt","sample.doc","sample.htm"] {
                do {
                    let book=try DocumentImporter.importBook(fixtureRoot.appendingPathComponent(name),paths:paths,existing:books)
                    books.append(book)
                    check(FileManager.default.fileExists(atPath:paths.source(book).path),"Import \(name)")
                    if book.format.isPDF {check(PDFDocument(url:paths.source(book))?.pageCount==3,"PDF pages and lazy document open")}
                    else {
                        let prepared=try JSONDecoder().decode(PreparedBook.self,from:Data(contentsOf:paths.prepared(book.id)))
                        check(!prepared.chapters.isEmpty,"Readable content \(name)")
                        let html=try String(contentsOf:paths.content(book.id).appendingPathComponent(prepared.chapters[0].file),encoding:.utf8)
                        check(html.contains("Content-Security-Policy") && html.contains("id=\"book\""),"Offline renderer policy \(name)")
                        if book.format == .epub {check(prepared.chapters.count==2 && book.author=="Leaf Test Author","EPUB spine, navigation, metadata");check(prepared.chapters.first?.title=="First chapter","EPUB navigation labels")}
                        if book.format == .fb2 {check(html.contains("Before <em>inside</em> after"),"FB2 mixed text order");check(prepared.chapters.count==2,"FB2 sections")}
                        if book.format == .docx {check(html.contains("DOCX searchable text") && html.contains("<strong>"),"DOCX runs and bold")}
                        if book.format == .odt {check(html.contains("ODT searchable text"),"ODT document text")}
                        if book.format == .cbz {check(prepared.chapters.count==2 && prepared.coverName=="page-2.png","CBZ natural page ordering")}
                        if book.format == .md {check(html.contains("<h1>") && html.contains("<li>") && html.contains("<pre>"),"Markdown headings, list, code")}
                    }
                }catch{check(false,"Import \(name): \(error.localizedDescription)")}
            }
            if let first=books.first {
                let duplicate=try DocumentImporter.importBook(fixtureRoot.appendingPathComponent("sample.pdf"),paths:paths,existing:books)
                check(duplicate.id==first.id,"Content hash deduplication")
                var snap=LibrarySnapshot(books:books)
                snap.books[0].isFavorite=true;snap.books[0].location=ReadingLocation(chapter:1,fraction:0.42,textOffset:327,page:1,pdfX:12,pdfY:345,progress:0.61)
                snap.lastBookID=first.id
                snap.bookmarks=[BookMark(bookID:first.id,location:snap.books[0].location,title:"Test place")]
                snap.notes=[BookNote(bookID:first.id,chapter:1,start:4,end:9,quote:"hello",text:"A saved note")]
                let writer=LibraryWriter(paths:paths)
                try await writer.save(snap,revision:1)
                let loaded=try LibraryWriter.read(paths)
                check(loaded.books[0].location==snap.books[0].location,"Exact location round trip")
                check(loaded.lastBookID==first.id && loaded.books[0].isFavorite,"Last book and favorite persistence")
                check(loaded.bookmarks.count==1 && loaded.notes.first?.text=="A saved note","Bookmark and note persistence")
                try await writer.save(snap,revision:2)
                try Data("damaged".utf8).write(to:paths.database)
                check(try LibraryWriter.read(paths).books.count==books.count,"Backup recovery after damaged JSON")
                try await writer.save(LibrarySnapshot(),revision:0)
                check((try? String(contentsOf:paths.database,encoding:.utf8))=="damaged","Stale write cannot overwrite newer state")
            }
            for name in ["unsafe.epub","symlink.epub","encrypted.epub","damaged.epub","zip64.epub","truncated.epub"] {
                do{_ = try DocumentImporter.importBook(fixtureRoot.appendingPathComponent(name),paths:paths,existing:[]);check(false,"Reject \(name)")}
                catch{check(true,"Reject \(name)")}
            }
            for name in ["large-utf8.txt","cp1251.txt","utf16.txt"] {
                let book=try DocumentImporter.importBook(fixtureRoot.appendingPathComponent(name),paths:paths,existing:[])
                let prepared=try JSONDecoder().decode(PreparedBook.self,from:Data(contentsOf:paths.prepared(book.id)))
                let html=try String(contentsOf:paths.content(book.id).appendingPathComponent(prepared.chapters[0].file),encoding:.utf8)
                check(html.contains(name=="cp1251.txt" ? "Привет, читатель!" : name=="utf16.txt" ? "Текст в UTF-16. 📚" : "Строка для проверки"),"Text encoding \(name)")
                if name != "cp1251.txt" {check(prepared.chapters.count>1,"Bounded chapter splitting \(name)")}
            }
            do{_ = try DocumentImporter.importBook(fixtureRoot.appendingPathComponent("empty.txt"),paths:paths,existing:[]);check(false,"Reject empty text")}
            catch{check(true,"Reject empty text")}
            do{_ = try DocumentImporter.importBook(fixtureRoot.appendingPathComponent("drm.epub"),paths:paths,existing:[]);check(false,"EPUB DRM rejection")}
            catch ReaderError.drm{check(true,"EPUB DRM rejection")}
            catch{check(false,"EPUB DRM classification: \(error)")}
            do{_ = try BookFormat.detect(URL(fileURLWithPath:"book.mobi"));check(false,"Unsupported format explanation")}
            catch{check(error.localizedDescription.contains("EPUB"),"Unsupported format explanation")}
            check(!FileManager.default.fileExists(atPath:temp.appendingPathComponent("escaped.txt").path),"Archive cannot escape extraction directory")
            check(try EPUBImporter.safeURL("chapter%20one.xhtml#part",relativeTo:temp,root:temp).lastPathComponent=="chapter one.xhtml","Encoded EPUB resource paths")
            do{_ = try EPUBImporter.safeURL("../outside",relativeTo:temp,root:temp);check(false,"Reject traversal resource")}
            catch{check(true,"Reject traversal resource")}
        }catch{check(false,"Test setup: \(error.localizedDescription)")}
        let pages=BookPageMap(counts:[10,40,230])
        check(pages?.total==280,"Global page total sums chapter layouts")
        check(pages?.target(page:35)==BookPageMap.Target(chapter:1,page:25),"Page 35 of 280 maps into the correct chapter")
        check(pages?.globalPage(chapter:1,localPage:25)==35,"Chapter position maps back to page 35")
        check(pages?.target(page:10)==BookPageMap.Target(chapter:0,page:10),"Last page before a chapter boundary")
        check(pages?.target(page:11)==BookPageMap.Target(chapter:1,page:1),"First page after a chapter boundary")
        check(pages?.target(page:280)==BookPageMap.Target(chapter:2,page:230),"Last page of the complete book")
        check(pages?.target(page:0)==nil && pages?.target(page:281)==nil,"Global page range validation")
        check(BookPageMap(counts:[])==nil && BookPageMap(counts:[1,0])==nil,"Reject incomplete page maps")
        check(BookPageMap(counts:[Int.max,1])==nil,"Page count overflow protection")
        print("\n\(checks-failures.count)/\(checks) checks passed")
        return failures.isEmpty
    }
}

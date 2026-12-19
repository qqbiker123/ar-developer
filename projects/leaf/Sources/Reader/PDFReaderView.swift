import SwiftUI
import PDFKit

struct PDFReaderView:NSViewRepresentable {
    @ObservedObject var model:ReaderModel
    var preferences:ReadingPreferences
    func makeCoordinator()->Coordinator {Coordinator(model:model)}
    func makeNSView(context:Context)->LeafPDFView {
        let saved=model.location
        let view=LeafPDFView();view.autoScales=preferences.pdfAutoScale;view.minScaleFactor=0.25;view.maxScaleFactor=5
        view.delegate=context.coordinator
        view.displayMode=preferences.paginated ? .singlePage : .singlePageContinuous;view.displayDirection = .vertical;view.displaysPageBreaks=true;view.pageBreakMargins=NSEdgeInsets(top:72,left:24,bottom:55,right:24)
        view.backgroundColor=NSColor(preferences.theme.background)
        view.onHighlight = { [weak model] in model?.noteRequested=true }
        model.pdfView=view;view.document=model.pdfDocument;model.pdfDocument?.delegate=context.coordinator
        context.coordinator.observe(view)
        if !preferences.pdfAutoScale {view.scaleFactor=preferences.pdfScale}
        DispatchQueue.main.async { [weak model,weak view] in
            guard let model,let view,let page=view.document?.page(at:saved.page) else {return}
            if saved.pdfY != 0 {view.go(to:PDFDestination(page:page,at:NSPoint(x:saved.pdfX,y:saved.pdfY)))} else {view.go(to:page)}
            model.applyPDFNotes()
        }
        return view
    }
    func updateNSView(_ view:LeafPDFView,context:Context) {
        let mode:PDFDisplayMode=preferences.paginated ? .singlePage : .singlePageContinuous
        if view.displayMode != mode {view.displayMode=mode}
        view.backgroundColor=NSColor(preferences.theme.background)
        if view.autoScales != preferences.pdfAutoScale {view.autoScales=preferences.pdfAutoScale}
        if !preferences.pdfAutoScale && abs(view.scaleFactor-preferences.pdfScale)>0.01 {view.scaleFactor=preferences.pdfScale}
    }
    static func dismantleNSView(_ nsView:LeafPDFView,coordinator:Coordinator) {coordinator.stop();nsView.document?.cancelFindString();nsView.document?.delegate=nil;nsView.delegate=nil}
    @MainActor final class Coordinator:NSObject,PDFDocumentDelegate,PDFViewDelegate {
        let model:ReaderModel
        var observations:[NSObjectProtocol]=[]
        init(model:ReaderModel){self.model=model}
        func observe(_ view:PDFView) {
            for name in [Notification.Name.PDFViewPageChanged,Notification.Name.PDFViewVisiblePagesChanged] {
                observations.append(NotificationCenter.default.addObserver(forName:name,object:view,queue:.main){[weak self]_ in Task{@MainActor in self?.model.pdfPosition()}})
            }
            observations.append(NotificationCenter.default.addObserver(forName:.PDFViewSelectionChanged,object:view,queue:.main){[weak self,weak view]_ in
                Task{@MainActor in
                    guard let self,let selection=view?.currentSelection,let text=selection.string,!text.isEmpty,let page=selection.pages.first,let doc=view?.document else {return}
                    let rect=selection.bounds(for:page)
                    self.model.selection=ReaderModel.TextSelection(start:0,end:0,quote:String(text.prefix(10000)),page:doc.index(for:page),bounds:[rect.origin.x,rect.origin.y,rect.width,rect.height])
                }
            })
            // PDFKit scroll notifications preserve the destination point, even inside one tall page.
            if let scroll=view.documentView?.enclosingScrollView ?? view.subviews.compactMap({$0 as? NSScrollView}).first {
                scroll.contentView.postsBoundsChangedNotifications=true
                observations.append(NotificationCenter.default.addObserver(forName:NSView.boundsDidChangeNotification,object:scroll.contentView,queue:.main){[weak self]_ in Task{@MainActor in self?.model.pdfPosition()}})
            }
        }
        func stop(){for token in observations {NotificationCenter.default.removeObserver(token)};observations=[]}
        // URL actions stay inside the offline reader and never launch an external browser.
        nonisolated func pdfViewWillClick(onLink sender:PDFView,with url:URL) {}
        nonisolated func documentDidBeginDocumentFind(_ notification:Notification){Task{@MainActor in model.pdfSearchMatches=[];model.searchResults=[];model.searchCount=0}}
        nonisolated func didMatchString(_ instance:PDFSelection){
            Task{@MainActor in
                guard let page=instance.pages.first,let sender=model.pdfDocument else{return}
                let index=sender.index(for:page)
                if model.searchResults.count<100 {
                    model.pdfSearchMatches.append(instance)
                    model.searchResults.append(SearchMatch(chapter:index,title:t("Page \(index+1)","Страница \(index+1)"),excerpt:instance.string ?? "",offset:model.pdfSearchMatches.count-1))
                }
                model.searchCount+=1
            }
        }
        nonisolated func documentDidEndDocumentFind(_ notification:Notification){Task{@MainActor in model.searching=false}}
    }
}

final class LeafPDFView:PDFView {
    var onHighlight:(()->Void)?
    override func menu(for event:NSEvent)->NSMenu? {
        let menu=super.menu(for:event) ?? NSMenu()
        if currentSelection?.string?.isEmpty==false {
            menu.addItem(.separator());let item=NSMenuItem(title:t("Highlight & note…","Выделить и добавить заметку…"),action:#selector(highlightSelection),keyEquivalent:"");item.target=self;menu.addItem(item)
        };return menu
    }
    @objc private func highlightSelection(){onHighlight?()}
}

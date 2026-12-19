import SwiftUI
import WebKit

struct WebReaderView: NSViewRepresentable {
    @ObservedObject var model: ReaderModel
    var preferences: ReadingPreferences
    func makeCoordinator() -> Coordinator {Coordinator(model:model)}
    func makeNSView(context:Context) -> LeafWebView {
        let configuration=WKWebViewConfiguration();configuration.websiteDataStore = .nonPersistent()
        let controller=configuration.userContentController
        if let url=Bundle.main.url(forResource:"Reader",withExtension:"js"),let script=try? String(contentsOf:url,encoding:.utf8) {controller.addUserScript(WKUserScript(source:script,injectionTime:.atDocumentEnd,forMainFrameOnly:true))}
        controller.add(context.coordinator,name:"leaf")
        let web=LeafWebView(frame:.zero,configuration:configuration)
        web.navigationDelegate=context.coordinator;web.setValue(false,forKey:"drawsBackground")
        web.allowsBackForwardNavigationGestures=false
        web.onHighlight = { [weak model] in model?.noteRequested=true }
        model.webView=web;context.coordinator.preferences=preferences
        let rules="""
        [{"trigger":{"url-filter":"^http://"},"action":{"type":"block"}},
         {"trigger":{"url-filter":"^https://"},"action":{"type":"block"}},
         {"trigger":{"url-filter":"^ws://"},"action":{"type":"block"}},
         {"trigger":{"url-filter":"^wss://"},"action":{"type":"block"}},
         {"trigger":{"url-filter":"^ftp://"},"action":{"type":"block"}}]
        """
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier:"LeafOfflineV1",encodedContentRuleList:rules) { list,error in
            if let list {web.configuration.userContentController.add(list)}
            context.coordinator.load(web,token:model.reloadToken)
        }
        return web
    }
    func updateNSView(_ view:LeafWebView,context:Context) {
        let c=context.coordinator
        let old=c.preferences;c.preferences=preferences
        if c.token != nil && c.token != model.reloadToken {c.load(view,token:model.reloadToken)}
        else if old != preferences && c.ready {c.apply(view,location:nil)}
    }
    static func dismantleNSView(_ nsView:LeafWebView,coordinator:Coordinator) {
        nsView.stopLoading();nsView.configuration.userContentController.removeScriptMessageHandler(forName:"leaf");nsView.navigationDelegate=nil
    }
    @MainActor final class Coordinator:NSObject,WKNavigationDelegate,WKScriptMessageHandler {
        let model:ReaderModel
        var token:UUID?
        var ready=false
        var preferences=ReadingPreferences()
        init(model:ReaderModel) {self.model=model}
        func load(_ web:WKWebView,token:UUID) {
            guard model.chapters.indices.contains(model.chapterIndex) else {return}
            self.token=token;ready=false
            let root=model.store.paths.content(model.bookID)
            web.loadFileURL(root.appendingPathComponent(model.chapters[model.chapterIndex].file),allowingReadAccessTo:root)
        }
        func apply(_ web:WKWebView,location:ReadingLocation?) {
            let p=preferences
            let dict:[String:Any] = ["fontFamily":p.fontFamily,"fontSize":p.fontSize,"lineHeight":p.lineHeight,"columnWidth":p.columnWidth,"margin":p.margin,"justified":p.justified,"paginated":p.paginated,"theme":p.theme.rawValue,"background":p.theme.cssBackground,"foreground":p.theme.cssForeground]
            guard let data=try? JSONSerialization.data(withJSONObject:dict),let json=String(data:data,encoding:.utf8) else {return}
            web.evaluateJavaScript("window.leaf?.apply(\(json),\(location.map{model.json($0)} ?? "null"))",completionHandler:nil)
        }
        func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
            ready=true
            apply(webView,location:model.pendingLocation ?? model.location);model.pendingLocation=nil
            let notes=model.store.snapshot.notes.filter{$0.bookID==model.bookID && $0.chapter==model.chapterIndex}
            let loadedToken=token
            // Apply marks after initial layout restoration, preserving the stored position.
            DispatchQueue.main.asyncAfter(deadline:.now()+0.15) { [weak self,weak webView] in
                guard let self,let webView,self.ready,self.token==loadedToken,self.model.reloadToken==loadedToken else {return}
                webView.evaluateJavaScript("window.leaf?.highlights(\(self.model.json(notes)))",completionHandler:nil)
                if let page=self.model.pendingTextPage {
                    self.model.pendingTextPage=nil
                    webView.evaluateJavaScript("requestAnimationFrame(()=>requestAnimationFrame(()=>window.leaf?.goToPage(\(page))))",completionHandler:nil)
                }
                if let query=self.model.pendingQuery {webView.evaluateJavaScript("window.leaf?.find(\(self.model.json(query)),\(self.model.pendingOccurrence))",completionHandler:nil);self.model.pendingQuery=nil;self.model.pendingOccurrence=0}
                if let anchor=self.model.pendingAnchor {webView.evaluateJavaScript("window.leaf?.anchor(\(self.model.json(anchor)))",completionHandler:nil);self.model.pendingAnchor=nil}
            }
        }
        func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error) {model.failure=error.localizedDescription}
        func webViewWebContentProcessDidTerminate(_ webView:WKWebView) {load(webView,token:model.reloadToken)}
        func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
            guard let url=navigationAction.request.url else {decisionHandler(.cancel);return}
            let root=model.store.paths.content(model.bookID).standardizedFileURL.path+"/"
            guard url.isFileURL,url.standardizedFileURL.path.hasPrefix(root) else {decisionHandler(.cancel);return}
            if navigationAction.navigationType == .linkActivated {
                decisionHandler(.cancel)
                let fragment=url.fragment?.removingPercentEncoding
                let file=String(url.standardizedFileURL.path.dropFirst(root.count))
                if let chapter=model.chapters.first(where:{$0.file==file || $0.sourceFile==file}) {
                    if chapter.id==model.chapterIndex {if let fragment {model.js("window.leaf?.anchor(\(model.json(fragment)))")}}
                    else {model.pendingAnchor=fragment;model.navigate(chapter:chapter.id)}
                };return
            }
            decisionHandler(.allow)
        }
        func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage) {
            guard message.frameInfo.isMainFrame,let value=message.body as? [String:Any],let type=value["type"] as? String else {return}
            guard ready,token==model.reloadToken else {return}
            if type=="position" {model.webPosition(value)}
            if type=="selection",let start=value["start"] as? Int,let end=value["end"] as? Int,let quote=value["quote"] as? String {model.selection=ReaderModel.TextSelection(start:start,end:end,quote:quote)}
            if type=="step",let direction=value["direction"] as? Int {model.step(direction)}
            if type=="boundary",let direction=value["direction"] as? Int {model.crossChapterBoundary(direction)}
        }
    }
}

final class LeafWebView:WKWebView {
    var onHighlight:(()->Void)?
    override func willOpenMenu(_ menu:NSMenu,with event:NSEvent) {
        super.willOpenMenu(menu,with:event)
        menu.addItem(.separator())
        let item=NSMenuItem(title:t("Highlight & note…","Выделить и добавить заметку…"),action:#selector(highlightSelection),keyEquivalent:"");item.target=self;menu.addItem(item)
    }
    @objc private func highlightSelection() {onHighlight?()}
}

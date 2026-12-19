import Foundation
import WebKit
import CryptoKit

/// The numbers are based on the actual renderer, never on a character-count estimate.
struct PaginationLayout: Codable, Hashable, Sendable {
    var width: Int
    var height: Int
    var fontFamily: String
    var fontSize: Double
    var lineHeight: Double
    var columnWidth: Double
    var margin: Double
    var justified: Bool
    var paginated: Bool
    var rendererVersion = 3

    init?(message: [String: Any]) {
        guard let width = message["width"] as? Int, let height = message["height"] as? Int,
              width >= 100, height >= 200,
              let font = message["fontFamily"] as? String,
              let size = message["fontSize"] as? Double,
              let line = message["lineHeight"] as? Double,
              let column = message["columnWidth"] as? Double,
              let margin = message["margin"] as? Double,
              let justified = message["justified"] as? Bool,
              let paginated = message["paginated"] as? Bool else { return nil }
        self.width = width; self.height = height; self.fontFamily = font
        self.fontSize = size; self.lineHeight = line; self.columnWidth = column
        self.margin = margin; self.justified = justified; self.paginated = paginated
    }

    var cssOptions: [String: Any] {
        ["fontFamily": fontFamily, "fontSize": fontSize, "lineHeight": lineHeight,
         "columnWidth": columnWidth, "margin": margin, "justified": justified,
         "paginated": paginated, "theme": "light", "background": "#fbfaf6", "foreground": "#293028"]
    }
}

struct BookPageMap: Sendable {
    struct Target: Equatable { var chapter: Int; var page: Int }
    let counts: [Int]
    private let offsets: [Int]
    var total: Int { offsets.last ?? 0 }

    init?(counts: [Int]) {
        guard !counts.isEmpty, counts.allSatisfy({ $0 > 0 }) else { return nil }
        var offsets = [0]
        for count in counts {
            let (next, overflow) = offsets.last!.addingReportingOverflow(count)
            guard !overflow else { return nil }
            offsets.append(next)
        }
        self.counts = counts; self.offsets = offsets
    }
    func globalPage(chapter: Int, localPage: Int) -> Int {
        guard counts.indices.contains(chapter) else { return 1 }
        return offsets[chapter] + min(counts[chapter], max(1, localPage))
    }
    func target(page: Int) -> Target? {
        guard page >= 1, page <= total else { return nil }
        var low = 0, high = counts.count
        while low < high {
            let middle = (low + high) / 2
            if offsets[middle + 1] < page { low = middle + 1 } else { high = middle }
        }
        return Target(chapter: low, page: page - offsets[low])
    }
}

private struct PaginationCache: Codable, Sendable {
    var fingerprint: String
    var layout: PaginationLayout
    var counts: [Int]
}

/// One lightweight worker lays out chapters sequentially. The visible reader never
/// navigates away, and at most one additional chapter is loaded in memory.
@MainActor final class BookPaginator: NSObject, WKNavigationDelegate {
    private var web: WKWebView?
    private var continuation: CheckedContinuation<Int, Error>?
    private var timeout: Task<Void, Never>?
    private var requestID = UUID()
    private var layout: PaginationLayout?
    private var allowedRoot: URL?

    func count(chapters: [Chapter], root: URL, fingerprint: String, layout: PaginationLayout,
               progress: @escaping (Int) -> Void) async throws -> [Int] {
        let encoder=JSONEncoder();encoder.outputFormatting=[.sortedKeys]
        let key=SHA256.hash(data:try encoder.encode(layout)).map{String(format:"%02x",$0)}.joined()
        let cacheFolder=root.deletingLastPathComponent().appendingPathComponent("PaginationCache",isDirectory:true)
        let cacheURL = cacheFolder.appendingPathComponent(key+".json")
        let cached = await Task.detached(priority: .utility) { () -> [Int]? in
            guard let data = try? Data(contentsOf: cacheURL),
                  let record = try? JSONDecoder().decode(PaginationCache.self, from: data),
                  record.fingerprint == fingerprint, record.layout == layout,
                  record.counts.count == chapters.count, BookPageMap(counts: record.counts) != nil else { return nil }
            return record.counts
        }.value
        try Task.checkCancellation()
        if let cached { progress(chapters.count); return cached }

        self.layout = layout; allowedRoot = root
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        guard let scriptURL = Bundle.main.url(forResource: "Reader", withExtension: "js"),
              let script = try? String(contentsOf: scriptURL, encoding: .utf8) else {
            throw ReaderError.invalid(t("The pagination engine is missing.", "Не найден движок разметки страниц."))
        }
        configuration.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        let worker = WKWebView(frame: CGRect(x: 0, y: 0, width: layout.width, height: layout.height), configuration: configuration)
        worker.navigationDelegate = self
        web = worker
        defer { cancel(); worker.navigationDelegate = nil; web = nil }
        var counts: [Int] = []
        for chapter in chapters {
            try Task.checkCancellation()
            let value: Int = try await withTaskCancellationHandler {
                try await withCheckedThrowingContinuation { continuation in
                    self.continuation = continuation; self.requestID = UUID()
                    let token = self.requestID
                    self.timeout = Task { [weak self] in
                        do { try await Task.sleep(for: .seconds(30)) } catch { return }
                        guard self?.requestID == token else { return }
                        self?.finish(.failure(ReaderError.invalid(t("Pagination timed out for a chapter.", "Превышено время разметки главы."))))
                    }
                    worker.loadFileURL(root.appendingPathComponent(chapter.file), allowingReadAccessTo: root)
                }
            } onCancel: { Task { @MainActor [weak self] in self?.cancel() } }
            counts.append(value); progress(counts.count)
            await Task.yield()
        }
        try Task.checkCancellation()
        let record = PaginationCache(fingerprint: fingerprint, layout: layout, counts: counts)
        await Task.detached(priority: .utility) {
            try? FileManager.default.createDirectory(at:cacheFolder,withIntermediateDirectories:true)
            if let data = try? JSONEncoder().encode(record) { try? data.write(to: cacheURL, options: .atomic) }
            let files=(try? FileManager.default.contentsOfDirectory(at:cacheFolder,includingPropertiesForKeys:[.contentModificationDateKey])) ?? []
            let oldest=files.filter{$0.pathExtension=="json"}.sorted{
                ((try? $0.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast) > ((try? $1.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast)
            }
            for file in oldest.dropFirst(8) {try? FileManager.default.removeItem(at:file)}
        }.value
        return counts
    }

    func cancel() { finish(.failure(CancellationError())); web?.stopLoading() }
    private func finish(_ result: Result<Int, Error>) {
        timeout?.cancel(); timeout = nil
        let pending = continuation; continuation = nil
        pending?.resume(with: result)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let layout, continuation != nil,
              let jsonData = try? JSONSerialization.data(withJSONObject: layout.cssOptions),
              let json = String(data: jsonData, encoding: .utf8) else { return }
        let token = requestID
        Task { [weak self, weak webView] in
            guard let self, let webView else { return }
            do {
                // Synchronous layout avoids requestAnimationFrame throttling for an offscreen worker.
                let result = try await webView.evaluateJavaScript("window.leaf.measure(\(json))") as? [String: Any]
                guard requestID == token else { return }
                guard let count = result?["pageCount"] as? Int, count > 0,
                      result?["viewportWidth"] as? Int == layout.width,
                      result?["viewportHeight"] as? Int == layout.height else {
                    throw ReaderError.invalid(t("Could not measure the book at this window size.", "Не удалось разметить книгу при текущем размере окна."))
                }
                finish(.success(count))
            } catch { if requestID == token { finish(.failure(error)) } }
        }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { finish(.failure(error)) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(.failure(error)) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { finish(.failure(ReaderError.invalid(t("The pagination process stopped. Try again.", "Процесс подсчёта страниц остановился. Повторите попытку.")))) }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, url.isFileURL,
              let root = allowedRoot, url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/") else { decisionHandler(.cancel); return }
        decisionHandler(.allow)
    }
}

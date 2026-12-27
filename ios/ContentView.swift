import SwiftUI
import WebKit

/// Full screen wrapper around the Study Clock web page.
struct ContentView: View {
    private let background = Color(red: 11 / 255, green: 12 / 255, blue: 16 / 255)

    var body: some View {
        ZStack {
            background.ignoresSafeArea()
            // The page handles notches itself with env(safe-area-inset-*)
            StudyClockWebView().ignoresSafeArea()
        }
        .preferredColorScheme(.dark)
        .onAppear { UIApplication.shared.isIdleTimerDisabled = true }   // keep screen awake
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
    }
}

struct StudyClockWebView: UIViewRepresentable {
    private let address = "https://pnn2486.github.io/"

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.allowsPictureInPictureMediaPlayback = true

        let webView = WKWebView(frame: .zero, configuration: config)
        let color = UIColor(red: 11 / 255, green: 12 / 255, blue: 16 / 255, alpha: 1)
        webView.isOpaque = false            // avoids a white flash while loading
        webView.backgroundColor = color
        webView.scrollView.backgroundColor = color
        webView.scrollView.contentInsetAdjustmentBehavior = .never

        if let url = URL(string: address) {
            webView.load(URLRequest(url: url))
        }
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}
}

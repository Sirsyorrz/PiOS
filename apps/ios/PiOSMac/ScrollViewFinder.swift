import AppKit
import SwiftUI

/// Hands over the AppKit scroll view a SwiftUI one is drawn with.
struct ScrollViewFinder: NSViewRepresentable {
    let found: (NSScrollView) -> Void

    func makeNSView(context: Context) -> Finder {
        let view = Finder()
        view.found = found
        return view
    }

    func updateNSView(_ view: Finder, context: Context) { view.found = found }

    final class Finder: NSView {
        var found: (NSScrollView) -> Void = { _ in }

        override func hitTest(_ point: NSPoint) -> NSView? { nil }

        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            if let scrollView = enclosingScrollView { found(scrollView) }
        }
    }
}

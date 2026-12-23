import Cocoa
import ServiceManagement
import WebKit

final class TransparentWebView: WKWebView {
    override var isOpaque: Bool {
        return false
    }
}

final class PetWindow: NSWindow {
    override var canBecomeKey: Bool { return true }
    override var canBecomeMain: Bool { return false }
}

final class ControlPanel: NSPanel {
    override var canBecomeKey: Bool { return true }
    override var canBecomeMain: Bool { return false }
}

final class GlassContainerView: NSVisualEffectView {
    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        layer?.borderColor = NSColor(white: 1.0, alpha: 0.14).cgColor
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private var window: PetWindow!
    private var webView: TransparentWebView!
    private var statusItem: NSStatusItem!
    private var controlPanel: ControlPanel!
    private var panelContainer: GlassContainerView!
    private var panelWebView: WKWebView!
    private var outsideClickMonitor: Any?
    private var hitCheckTimer: Timer?

    private var petRects: [NSRect] = []
    private var viewportHeight: CGFloat = 420
    private var isDraggingPet: Bool = false
    private var lastSentCursorX: CGFloat = -9999

    // Preferences
    private let defaults = UserDefaults.standard
    private var squad: String = "quad-minis"
    private var scale: Double = 1.25
    private var dockMode: String = "aboveDock" // "aboveDock" | "screenBottom"
    private var alwaysOnTop: Bool = true
    private var soundEnabled: Bool = true
    private var followCursor: Bool = false
    private var girlEnabled: Bool = true
    private var babyEnabled: Bool = true
    private var babyDueDate: String = "2027-06-27"

    private let panelWidth: CGFloat = 392
    private var panelHeight: CGFloat = 540

    private var windowHeight: CGFloat {
        return max(480, CGFloat(390.0 * scale))
    }

    private var isLaunchAtLoginEnabled: Bool {
        if #available(macOS 13.0, *) {
            return SMAppService.mainApp.status == .enabled
        }
        return false
    }

    private func desiredWindowLevel() -> NSWindow.Level {
        if !alwaysOnTop {
            return .normal
        }
        if dockMode == "screenBottom" {
            // Stay above the macOS Dock so pets never disappear underneath it.
            // Smart click-through keeps the Dock 100% clickable everywhere except on a pet or balloon.
            return NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.dockWindow)) + 1)
        }
        return .floating
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        loadPreferences()
        setupWindow()
        setupWebView()
        setupControlPanel()
        setupStatusBar()
        startHitTestTimer()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(screenParametersChanged),
            name: NSApplication.didChangeScreenParametersNotification,
            object: nil
        )
        NSWorkspace.shared.notificationCenter.addObserver(
            self,
            selector: #selector(systemDidWake),
            name: NSWorkspace.didWakeNotification,
            object: nil
        )
    }

    func applicationWillTerminate(_ notification: Notification) {
        hitCheckTimer?.invalidate()
        hitCheckTimer = nil
        removeOutsideClickMonitor()
    }

    // MARK: - Preferences

    private func loadPreferences() {
        if let v = defaults.string(forKey: "squad") { squad = v }
        let s = defaults.double(forKey: "scale")
        if s >= 0.75 && s <= 1.5 {
            scale = s
        } else if s > 1.5 {
            scale = 1.5
        }
        if let v = defaults.string(forKey: "dockMode") { dockMode = v }
        if defaults.object(forKey: "alwaysOnTop") != nil {
            alwaysOnTop = defaults.bool(forKey: "alwaysOnTop")
        }
        if defaults.object(forKey: "soundEnabled") != nil {
            soundEnabled = defaults.bool(forKey: "soundEnabled")
        }
        if defaults.object(forKey: "followCursor") != nil {
            followCursor = defaults.bool(forKey: "followCursor")
        }
        if defaults.object(forKey: "girlEnabled") != nil {
            girlEnabled = defaults.bool(forKey: "girlEnabled")
        }
        if defaults.object(forKey: "babyEnabled") != nil {
            babyEnabled = defaults.bool(forKey: "babyEnabled")
        }
        if let v = defaults.string(forKey: "babyDueDate"), !v.isEmpty {
            babyDueDate = v
        }
    }

    private func savePreferences() {
        defaults.set(squad, forKey: "squad")
        defaults.set(scale, forKey: "scale")
        defaults.set(dockMode, forKey: "dockMode")
        defaults.set(alwaysOnTop, forKey: "alwaysOnTop")
        defaults.set(soundEnabled, forKey: "soundEnabled")
        defaults.set(followCursor, forKey: "followCursor")
        defaults.set(girlEnabled, forKey: "girlEnabled")
        defaults.set(babyEnabled, forKey: "babyEnabled")
        defaults.set(babyDueDate, forKey: "babyDueDate")
    }

    private func setLaunchAtLogin(_ enable: Bool) {
        if #available(macOS 13.0, *) {
            do {
                if enable {
                    try SMAppService.mainApp.register()
                } else {
                    try SMAppService.mainApp.unregister()
                }
            } catch {
                NSLog("LittleJoy launch-at-login error: \(error.localizedDescription)")
            }
        }
        syncPanelState()
    }

    // MARK: - Monochrome Template Pixel Clawd Icon

    private func makeMenuBarClawdIcon() -> NSImage {
        let matrix = [
            "..############..",
            "..############..",
            "..##o######o##..",
            "..##o######o##..",
            "..############..",
            "################",
            "################",
            "..############..",
            "...#.#....#.#...",
            "...#.#....#.#...",
        ]
        let cols = 16
        let rows = 10
        let size = NSSize(width: 20, height: 14)
        let image = NSImage(size: size, flipped: true) { rect in
            let px = min(rect.width / CGFloat(cols), rect.height / CGFloat(rows))
            let ox = (rect.width - px * CGFloat(cols)) / 2.0
            let oy = (rect.height - px * CGFloat(rows)) / 2.0

            NSColor.black.setFill()
            for r in 0..<rows {
                let line = Array(matrix[r])
                for c in 0..<cols {
                    if line[c] == "#" {
                        NSRect(
                            x: ox + CGFloat(c) * px,
                            y: oy + CGFloat(r) * px,
                            width: px + 0.05,
                            height: px + 0.05
                        ).fill()
                    }
                }
            }
            return true
        }
        image.isTemplate = true
        return image
    }

    // MARK: - Floating Desktop Pet Window

    private func targetWindowFrame() -> NSRect {
        guard let screen = NSScreen.main ?? NSScreen.screens.first else {
            return NSRect(x: 0, y: 0, width: 1280, height: windowHeight)
        }
        let ref = (dockMode == "aboveDock") ? screen.visibleFrame : screen.frame
        let h = min(windowHeight, ref.height)
        return NSRect(x: ref.minX, y: ref.minY, width: ref.width, height: h)
    }

    private func applyWindowGeometryAndLevel() {
        window.level = desiredWindowLevel()
        window.setFrame(targetWindowFrame(), display: true)
    }

    private func setupWindow() {
        let frame = targetWindowFrame()
        window = PetWindow(
            contentRect: frame,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        window.backgroundColor = .clear
        window.isOpaque = false
        window.hasShadow = false
        window.ignoresMouseEvents = true
        window.acceptsMouseMovedEvents = true
        window.isMovableByWindowBackground = false
        window.hidesOnDeactivate = false
        window.level = desiredWindowLevel()
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
        window.orderFrontRegardless()
    }

    private func setupWebView() {
        let contentController = WKUserContentController()
        contentController.add(self, name: "hitboxes")

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        config.mediaTypesRequiringUserActionForPlayback = []

        let bounds = window.contentView?.bounds ?? NSRect(x: 0, y: 0, width: 1280, height: windowHeight)
        webView = TransparentWebView(frame: bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        webView.allowsBackForwardNavigationGestures = false
        webView.underPageBackgroundColor = .clear

        window.contentView?.addSubview(webView)

        if let indexURL = Bundle.main.url(forResource: "index", withExtension: "html") {
            let baseURL = indexURL.deletingLastPathComponent()
            webView.loadFileURL(indexURL, allowingReadAccessTo: baseURL)
        }
    }

    // MARK: - Arrowless Native Frosted Glass Control Panel (Auto Light/Dark)

    private func setupControlPanel() {
        let contentController = WKUserContentController()
        contentController.add(self, name: "panel")

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        config.mediaTypesRequiringUserActionForPlayback = []

        let initialRect = NSRect(x: 0, y: 0, width: panelWidth, height: panelHeight)
        controlPanel = ControlPanel(
            contentRect: initialRect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        controlPanel.isOpaque = false
        controlPanel.backgroundColor = .clear
        controlPanel.hasShadow = true
        controlPanel.level = .statusBar
        controlPanel.appearance = NSAppearance(named: .darkAqua)
        controlPanel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient]
        controlPanel.hidesOnDeactivate = false

        panelContainer = GlassContainerView(frame: initialRect)
        panelContainer.appearance = NSAppearance(named: .darkAqua)
        panelContainer.material = .hudWindow
        panelContainer.blendingMode = .behindWindow
        panelContainer.state = .active
        panelContainer.wantsLayer = true
        panelContainer.layer?.cornerRadius = 14
        panelContainer.layer?.masksToBounds = true
        panelContainer.layer?.borderWidth = 1.0
        panelContainer.layer?.borderColor = NSColor(white: 1.0, alpha: 0.14).cgColor

        panelWebView = WKWebView(frame: panelContainer.bounds, configuration: config)
        panelWebView.autoresizingMask = [.width, .height]
        panelWebView.setValue(false, forKey: "drawsBackground")
        panelWebView.navigationDelegate = self
        panelWebView.allowsBackForwardNavigationGestures = false

        panelContainer.addSubview(panelWebView)
        controlPanel.contentView = panelContainer

        if let panelURL = Bundle.main.url(forResource: "panel", withExtension: "html") {
            let baseURL = panelURL.deletingLastPathComponent()
            panelWebView.loadFileURL(panelURL, allowingReadAccessTo: baseURL)
        }
    }

    private func positionControlPanel() {
        guard let button = statusItem.button,
              let btnWin = button.window else { return }
        let btnRectInScreen = btnWin.convertToScreen(button.convert(button.bounds, to: nil))
        let screen = btnWin.screen ?? NSScreen.main ?? NSScreen.screens.first
        let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)

        var x = btnRectInScreen.midX - panelWidth / 2.0
        x = max(visible.minX + 8, min(x, visible.maxX - panelWidth - 8))
        let y = btnRectInScreen.minY - panelHeight - 6.0

        controlPanel.setFrame(NSRect(x: x, y: y, width: panelWidth, height: panelHeight), display: true)
    }

    private func showControlPanel() {
        syncPanelState()
        positionControlPanel()
        panelContainer.viewDidChangeEffectiveAppearance()
        controlPanel.alphaValue = 0.0
        controlPanel.orderFrontRegardless()
        controlPanel.makeKey()
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = 0.14
            ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
            controlPanel.animator().alphaValue = 1.0
        }
        installOutsideClickMonitor()
    }

    private func hideControlPanel() {
        guard controlPanel.isVisible else { return }
        removeOutsideClickMonitor()
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.10
            ctx.timingFunction = CAMediaTimingFunction(name: .easeIn)
            controlPanel.animator().alphaValue = 0.0
        }, completionHandler: { [weak self] in
            self?.controlPanel.orderOut(nil)
        })
    }

    private func installOutsideClickMonitor() {
        removeOutsideClickMonitor()
        outsideClickMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] _ in
            guard let self = self, self.controlPanel.isVisible else { return }
            let loc = NSEvent.mouseLocation
            if self.controlPanel.frame.contains(loc) { return }
            if let btn = self.statusItem.button, let btnWin = btn.window {
                let btnRect = btnWin.convertToScreen(btn.convert(btn.bounds, to: nil))
                if btnRect.contains(loc) { return }
            }
            self.hideControlPanel()
        }
    }

    private func removeOutsideClickMonitor() {
        if let monitor = outsideClickMonitor {
            NSEvent.removeMonitor(monitor)
            outsideClickMonitor = nil
        }
    }

    private func setupStatusBar() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = statusItem.button {
            button.image = makeMenuBarClawdIcon()
            button.image?.isTemplate = true
            button.imagePosition = .imageOnly
            button.toolTip = "LittleJoy 桌面像素小伙伴"
            button.target = self
            button.action = #selector(togglePanel(_:))
        }
    }

    @objc private func togglePanel(_ sender: AnyObject?) {
        if controlPanel.isVisible {
            hideControlPanel()
        } else {
            showControlPanel()
        }
    }

    // MARK: - Sync Helpers

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView === self.webView {
            syncAllSettingsToJS()
        } else if webView === self.panelWebView {
            syncPanelState()
        }
    }

    private func syncAllSettingsToJS() {
        let js = """
        if (window.LittleJoy) {
          window.LittleJoy.setScale(\(scale));
          window.LittleJoy.setSquad('\(escapeJS(squad))');
          window.LittleJoy.setSound(\(soundEnabled ? "true" : "false"));
          window.LittleJoy.setFollowCursor(\(followCursor ? "true" : "false"));
          window.LittleJoy.setGirlEnabled(\(girlEnabled ? "true" : "false"));
          window.LittleJoy.setBabyDueDate('\(escapeJS(babyDueDate))');
          window.LittleJoy.setBabyEnabled(\(babyEnabled ? "true" : "false"));
        }
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    private func syncPanelState() {
        let js = """
        if (window.LittleJoyPanel) {
          window.LittleJoyPanel.setState({
            squad: '\(escapeJS(squad))',
            scale: \(scale),
            dockMode: '\(escapeJS(dockMode))',
            alwaysOnTop: \(alwaysOnTop ? "true" : "false"),
            soundEnabled: \(soundEnabled ? "true" : "false"),
            followCursor: \(followCursor ? "true" : "false"),
            girlEnabled: \(girlEnabled ? "true" : "false"),
            babyEnabled: \(babyEnabled ? "true" : "false"),
            babyDueDate: '\(escapeJS(babyDueDate))',
            launchAtLogin: \(isLaunchAtLoginEnabled ? "true" : "false")
          });
        }
        """
        panelWebView?.evaluateJavaScript(js, completionHandler: nil)
    }

    private func escapeJS(_ str: String) -> String {
        return str
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "'", with: "\\'")
    }

    @objc private func screenParametersChanged() {
        applyWindowGeometryAndLevel()
        if controlPanel.isVisible {
            positionControlPanel()
        }
    }

    @objc private func systemDidWake() {
        webView?.evaluateJavaScript("window.LittleJoy && window.LittleJoy.resetAudio && window.LittleJoy.resetAudio();", completionHandler: nil)
    }

    // MARK: - WKScriptMessageHandler

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "hitboxes" {
            handleHitboxes(message.body)
        } else if message.name == "panel" {
            handlePanelMessage(message.body)
        }
    }

    private func handlePanelMessage(_ bodyAny: Any) {
        guard let body = bodyAny as? [String: Any],
              let type = body["type"] as? String else { return }

        switch type {
        case "ready":
            syncPanelState()
        case "resize":
            if let h = numberVal(body["height"]), h >= 200 && h <= 820 {
                let targetH = ceil(h)
                if abs(panelHeight - targetH) >= 1 {
                    panelHeight = targetH
                    if controlPanel.isVisible {
                        positionControlPanel()
                    } else {
                        controlPanel.setContentSize(NSSize(width: panelWidth, height: panelHeight))
                    }
                }
            }
        case "setSquad":
            if let v = body["value"] as? String {
                squad = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setSquad('\(escapeJS(squad))');", completionHandler: nil)
            }
        case "setGirlEnabled":
            if let v = body["value"] as? Bool {
                girlEnabled = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setGirlEnabled(\(girlEnabled ? "true" : "false"));", completionHandler: nil)
            }
        case "setScale":
            if let v = numberVal(body["value"]) {
                scale = Double(v)
                savePreferences()
                applyWindowGeometryAndLevel()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setScale(\(scale));", completionHandler: nil)
            }
        case "setBabyEnabled":
            if let v = body["value"] as? Bool {
                babyEnabled = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setBabyEnabled(\(babyEnabled ? "true" : "false"));", completionHandler: nil)
            }
        case "setBabyDueDate":
            if let v = body["value"] as? String {
                babyDueDate = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setBabyDueDate('\(escapeJS(babyDueDate))');", completionHandler: nil)
            }
        case "setWinter":
            break
        case "setDockMode":
            if let v = body["value"] as? String {
                dockMode = v
                savePreferences()
                applyWindowGeometryAndLevel()
            }
        case "setSound":
            if let v = body["value"] as? Bool {
                soundEnabled = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setSound(\(soundEnabled ? "true" : "false"));", completionHandler: nil)
            }
        case "setFollowCursor":
            if let v = body["value"] as? Bool {
                followCursor = v
                savePreferences()
                lastSentCursorX = -9999
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setFollowCursor(\(followCursor ? "true" : "false"));", completionHandler: nil)
            }
        case "setLaunchAtLogin":
            if let v = body["value"] as? Bool {
                setLaunchAtLogin(v)
            }
        case "setAlwaysOnTop":
            if let v = body["value"] as? Bool {
                alwaysOnTop = v
                savePreferences()
                window.level = desiredWindowLevel()
            }
        case "action":
            if let v = body["value"] as? String {
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.action('\(escapeJS(v))');", completionHandler: nil)
            }
        case "quit":
            NSApp.terminate(nil)
        default:
            break
        }
    }

    // MARK: - Smart Click-Through & Cursor Tracking

    private func handleHitboxes(_ bodyAny: Any) {
        guard let body = bodyAny as? [String: Any] else { return }

        if let vh = body["vh"] as? Double, vh > 0 {
            viewportHeight = CGFloat(vh)
        }
        if let dragging = body["dragging"] as? Bool {
            isDraggingPet = dragging
        }
        if let rawRects = body["rects"] as? [[String: Any]] {
            var next: [NSRect] = []
            next.reserveCapacity(rawRects.count)
            for item in rawRects {
                if let x = numberVal(item["x"]),
                   let y = numberVal(item["y"]),
                   let w = numberVal(item["w"]),
                   let h = numberVal(item["h"]) {
                    next.append(NSRect(x: x, y: y, width: w, height: h))
                }
            }
            petRects = next
        }
        updateMousePassthrough()
    }

    private func numberVal(_ any: Any?) -> CGFloat? {
        if let d = any as? Double { return CGFloat(d) }
        if let i = any as? Int { return CGFloat(i) }
        if let n = any as? NSNumber { return CGFloat(n.doubleValue) }
        return nil
    }

    private func startHitTestTimer() {
        hitCheckTimer = Timer.scheduledTimer(withTimeInterval: 0.03, repeats: true) { [weak self] _ in
            self?.updateMousePassthrough()
        }
        if let timer = hitCheckTimer {
            RunLoop.main.add(timer, forMode: .common)
        }
    }

    private func updateMousePassthrough() {
        guard let window = window else { return }
        let mouse = NSEvent.mouseLocation
        let winFrame = window.frame
        let localX = mouse.x - winFrame.minX
        let localYFromBottom = mouse.y - winFrame.minY
        let localYFromTop = winFrame.height - localYFromBottom

        // Stream cursor X when Follow Cursor mode is enabled
        if followCursor && abs(localX - lastSentCursorX) >= 2.0 {
            lastSentCursorX = localX
            let clampedX = max(0, min(winFrame.width, localX))
            webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setCursorX(\(Int(clampedX)));", completionHandler: nil)
        }

        if isDraggingPet {
            if window.ignoresMouseEvents {
                window.ignoresMouseEvents = false
            }
            return
        }

        let padding: CGFloat = 6.0
        var isOverPet = false
        if localX >= -padding && localX <= winFrame.width + padding &&
           localYFromTop >= -padding && localYFromTop <= winFrame.height + padding {
            for r in petRects {
                let expanded = r.insetBy(dx: -padding, dy: -padding)
                if expanded.contains(NSPoint(x: localX, y: localYFromTop)) {
                    isOverPet = true
                    break
                }
            }
        }

        let shouldIgnore = !isOverPet
        if window.ignoresMouseEvents != shouldIgnore {
            window.ignoresMouseEvents = shouldIgnore
        }
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let delegate = AppDelegate()
app.delegate = delegate
app.run()

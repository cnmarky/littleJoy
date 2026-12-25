import Cocoa
import ServiceManagement
import WebKit

final class TransparentWebView: WKWebView {
    var populateMenu: ((NSMenu) -> Void)?

    override var isOpaque: Bool {
        return false
    }

    override func menu(for event: NSEvent) -> NSMenu? {
        guard let populate = populateMenu else { return nil }
        let menu = NSMenu(title: "LittleJoy")
        populate(menu)
        return menu
    }

    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) {
        menu.removeAllItems()
        populateMenu?(menu)
    }
}

final class PanelWebView: WKWebView {
    override func menu(for event: NSEvent) -> NSMenu? {
        return nil
    }

    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) {
        menu.removeAllItems()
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
    private var panelWebView: PanelWebView!
    private var outsideClickMonitor: Any?
    private var rightClickMonitor: Any?
    private var hitCheckTimer: Timer?

    private var petRects: [NSRect] = []
    private var viewportHeight: CGFloat = 420
    private var isDraggingPet: Bool = false
    private var lastSentCursorX: CGFloat = -9999
    private var sfxCache: [String: Data] = [:]
    private var activeSounds: [NSSound] = []

    // Preferences
    private let defaults = UserDefaults.standard
    private var squad: String = "off"
    private var scale: Double = 1.25
    private var dockMode: String = "aboveDock" // "aboveDock" | "screenBottom"
    private var alwaysOnTop: Bool = true
    private var soundEnabled: Bool = true
    private var followCursor: Bool = false
    private var girlEnabled: Bool = true
    private var dadEnabled: Bool = true
    private var momEnabled: Bool = true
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
        setupRightClickMonitor()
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
        NSWorkspace.shared.notificationCenter.addObserver(
            self,
            selector: #selector(systemDidWake),
            name: NSWorkspace.screensDidWakeNotification,
            object: nil
        )
    }

    func applicationWillTerminate(_ notification: Notification) {
        hitCheckTimer?.invalidate()
        hitCheckTimer = nil
        removeOutsideClickMonitor()
        if let rc = rightClickMonitor {
            NSEvent.removeMonitor(rc)
            rightClickMonitor = nil
        }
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
        if defaults.object(forKey: "dadEnabled") != nil {
            dadEnabled = defaults.bool(forKey: "dadEnabled")
        }
        if defaults.object(forKey: "momEnabled") != nil {
            momEnabled = defaults.bool(forKey: "momEnabled")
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
        defaults.set(dadEnabled, forKey: "dadEnabled")
        defaults.set(momEnabled, forKey: "momEnabled")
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
            return NSRect(x: 0, y: 0, width: 1280, height: 800)
        }
        // Span the full available screen height so 小柒 (and fireworks/balloons/bubbles/snow)
        // can soar all the way to the very top of the screen without ever getting clipped.
        // Smart click-through keeps 100% of empty desktop space clickable.
        let ref = (dockMode == "aboveDock") ? screen.visibleFrame : screen.frame
        return ref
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
        contentController.add(self, name: "sfx")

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
        webView.populateMenu = { [weak self] menu in
            self?.populatePetContextMenu(menu)
        }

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

        panelWebView = PanelWebView(frame: panelContainer.bounds, configuration: config)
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

    // MARK: - Native Right-Click Interaction & Mood Menu

    private var lastContextMenuAt: TimeInterval = 0

    private func setupRightClickMonitor() {
        rightClickMonitor = NSEvent.addLocalMonitorForEvents(matching: [.rightMouseDown, .leftMouseDown]) { [weak self] event in
            guard let self = self else { return event }
            let isRightClick = (event.type == .rightMouseDown) ||
                (event.type == .leftMouseDown && event.modifierFlags.contains(.control))
            guard isRightClick else { return event }

            if event.window === self.window {
                let now = ProcessInfo.processInfo.systemUptime
                if now - self.lastContextMenuAt > 0.25 {
                    self.lastContextMenuAt = now
                    let screenPt = NSEvent.mouseLocation
                    DispatchQueue.main.async { [weak self] in
                        self?.showPetContextMenu(atScreenPoint: screenPt)
                    }
                }
                return nil // consume BEFORE WKWebView can start a stuck drag or show Reload
            }
            if event.window === self.controlPanel {
                return nil // suppress default WKWebView context menu in control panel too
            }
            return event
        }
    }

    private func populatePetContextMenu(_ menu: NSMenu) {
        menu.autoenablesItems = false
        menu.appearance = NSAppearance(named: .darkAqua)

        let interactHeader = NSMenuItem(title: "互动", action: nil, keyEquivalent: "")
        interactHeader.isEnabled = false
        menu.addItem(interactHeader)

        let interactItems: [(String, String)] = [
            ("全部起飞", "superJump"),
            ("蹦迪模式", "disco"),
            ("爱心爆发", "hearts"),
            ("叠罗汉", "stack"),
            ("散开", "unstack"),
        ]
        for (title, action) in interactItems {
            let item = NSMenuItem(title: title, action: #selector(handleContextAction(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = action
            menu.addItem(item)
        }

        menu.addItem(.separator())

        let moodHeader = NSMenuItem(title: "氛围", action: nil, keyEquivalent: "")
        moodHeader.isEnabled = false
        menu.addItem(moodHeader)

        let moodItems: [(String, String)] = [
            ("烟花派对", "fireworks"),
            ("流星许愿", "meteor"),
            ("气球飘起", "balloons"),
            ("彩虹星雨", "rainbow"),
            ("泡泡浴", "bubbles"),
            ("樱花飘落", "sakura"),
            ("漫天飞雪", "snow"),
        ]
        for (title, action) in moodItems {
            let item = NSMenuItem(title: title, action: #selector(handleContextAction(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = action
            menu.addItem(item)
        }

        menu.addItem(.separator())

        let openPanelItem = NSMenuItem(title: "打开控制面板…", action: #selector(openPanelFromMenu(_:)), keyEquivalent: "")
        openPanelItem.target = self
        menu.addItem(openPanelItem)

        menu.addItem(.separator())

        let restAllItem = NSMenuItem(title: "全员休息", action: #selector(restAllFromMenu(_:)), keyEquivalent: "")
        restAllItem.target = self
        menu.addItem(restAllItem)
    }

    @objc private func restAllFromMenu(_ sender: AnyObject?) {
        squad = "off"
        dadEnabled = false
        momEnabled = false
        girlEnabled = false
        babyEnabled = false
        savePreferences()
        syncAllSettingsToJS()
        syncPanelState()
    }

    private func showPetContextMenu(atScreenPoint screenPoint: NSPoint) {
        let menu = NSMenu(title: "LittleJoy")
        populatePetContextMenu(menu)
        // Pop up in global screen coordinates (reliable regardless of WKWebView hierarchy or flipped coords!)
        menu.popUp(positioning: nil, at: screenPoint, in: nil)
    }

    @objc private func handleContextAction(_ sender: NSMenuItem) {
        guard let action = sender.representedObject as? String else { return }
        webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.action('\(escapeJS(action))');", completionHandler: nil)
    }

    @objc private func openPanelFromMenu(_ sender: AnyObject?) {
        showControlPanel()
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
          window.LittleJoy.setDadEnabled(\(dadEnabled ? "true" : "false"));
          window.LittleJoy.setMomEnabled(\(momEnabled ? "true" : "false"));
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
            dadEnabled: \(dadEnabled ? "true" : "false"),
            momEnabled: \(momEnabled ? "true" : "false"),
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
        // CoreAudio & Bluetooth outputs take 1-4s to reconnect after deep sleep.
        // Retry audio context reset across staggered intervals so sound always comes back.
        for delay in [0.8, 2.5, 5.0] {
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
                self?.webView?.evaluateJavaScript(
                    "window.LittleJoy && window.LittleJoy.resetAudio && window.LittleJoy.resetAudio();",
                    completionHandler: nil
                )
            }
        }
    }

    // MARK: - WKScriptMessageHandler

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "hitboxes" {
            handleHitboxes(message.body)
        } else if message.name == "panel" {
            handlePanelMessage(message.body)
        } else if message.name == "sfx" {
            if soundEnabled, let body = message.body as? [String: Any], let name = body["name"] as? String {
                playNativeSfx(name)
            }
        }
    }

    // MARK: - Native CoreAudio 8-bit Sound Engine (100% immune to WKWebView sleep bugs!)

    private struct ToneSpec {
        let startFreq: Double
        let endFreq: Double
        let duration: Double
        let delay: Double
        let volume: Double
        let wave: Int // 0=sine, 1=triangle, 2=square, 3=noisePop
    }

    private func buildWavData(tones: [ToneSpec]) -> Data {
        let sampleRate = 22050
        let totalDur = (tones.map { $0.delay + $0.duration }.max() ?? 0.1) + 0.04
        let numSamples = max(1, Int(Double(sampleRate) * totalDur))
        var samples = [Float](repeating: 0.0, count: numSamples)

        for t in tones {
            let startIdx = max(0, Int(t.delay * Double(sampleRate)))
            let len = max(1, Int(t.duration * Double(sampleRate)))
            var phase = 0.0
            for i in 0..<len {
                let idx = startIdx + i
                if idx >= numSamples { break }
                let prog = Double(i) / Double(len)
                // Smooth attack/release envelope
                let env: Double
                if prog < 0.08 {
                    env = prog / 0.08
                } else {
                    env = pow(1.0 - prog, 1.35)
                }
                let val: Double
                if t.wave == 3 {
                    val = Double.random(in: -1.0...1.0)
                } else {
                    let freq = t.startFreq * pow(max(40.0, t.endFreq) / max(40.0, t.startFreq), prog)
                    phase += (2.0 * Double.pi * freq) / Double(sampleRate)
                    let norm = (phase / (2.0 * Double.pi)).truncatingRemainder(dividingBy: 1.0)
                    switch t.wave {
                    case 1: val = 4.0 * abs(norm - 0.5) - 1.0 // triangle
                    case 2: val = norm < 0.5 ? 0.8 : -0.8     // square
                    default: val = sin(phase)                  // sine
                    }
                }
                samples[idx] += Float(val * env * t.volume)
            }
        }

        // Convert to 16-bit PCM WAV
        var pcm = Data(capacity: numSamples * 2)
        for s in samples {
            let clamped = max(-0.98, min(0.98, s))
            var int16 = Int16(clamped * 32767.0).littleEndian
            withUnsafeBytes(of: &int16) { pcm.append(contentsOf: $0) }
        }

        var wav = Data(capacity: 44 + pcm.count)
        func appendStr(_ str: String) { wav.append(contentsOf: str.utf8) }
        func appendU32(_ v: UInt32) { var le = v.littleEndian; withUnsafeBytes(of: &le) { wav.append(contentsOf: $0) } }
        func appendU16(_ v: UInt16) { var le = v.littleEndian; withUnsafeBytes(of: &le) { wav.append(contentsOf: $0) } }

        appendStr("RIFF")
        appendU32(UInt32(36 + pcm.count))
        appendStr("WAVEfmt ")
        appendU32(16)
        appendU16(1) // PCM
        appendU16(1) // mono
        appendU32(UInt32(sampleRate))
        appendU32(UInt32(sampleRate * 2))
        appendU16(2)
        appendU16(16)
        appendStr("data")
        appendU32(UInt32(pcm.count))
        wav.append(pcm)
        return wav
    }

    private func sfxData(for name: String) -> Data? {
        if let cached = sfxCache[name] { return cached }
        let tones: [ToneSpec]
        switch name {
        case "poke":
            tones = [
                ToneSpec(startFreq: 520, endFreq: 780, duration: 0.08, delay: 0, volume: 0.16, wave: 1),
                ToneSpec(startFreq: 780, endFreq: 1040, duration: 0.09, delay: 0.05, volume: 0.13, wave: 0),
            ]
        case "grab":
            tones = [ToneSpec(startFreq: 340, endFreq: 560, duration: 0.07, delay: 0, volume: 0.14, wave: 0)]
        case "drop":
            tones = [ToneSpec(startFreq: 460, endFreq: 210, duration: 0.11, delay: 0, volume: 0.13, wave: 1)]
        case "toss":
            tones = [
                ToneSpec(startFreq: 300, endFreq: 920, duration: 0.16, delay: 0, volume: 0.15, wave: 1),
                ToneSpec(startFreq: 920, endFreq: 620, duration: 0.12, delay: 0.14, volume: 0.11, wave: 0),
            ]
        case "pop":
            tones = [
                ToneSpec(startFreq: 680, endFreq: 180, duration: 0.05, delay: 0, volume: 0.12, wave: 2),
                ToneSpec(startFreq: 1000, endFreq: 400, duration: 0.04, delay: 0, volume: 0.09, wave: 3),
            ]
        case "bubblePop":
            tones = [
                ToneSpec(startFreq: 520, endFreq: 1200, duration: 0.06, delay: 0, volume: 0.13, wave: 0),
                ToneSpec(startFreq: 1200, endFreq: 600, duration: 0.03, delay: 0.02, volume: 0.06, wave: 3),
            ]
        case "fireworks":
            tones = (0..<5).flatMap { i -> [ToneSpec] in
                let d = Double(i) * 0.24
                return [
                    ToneSpec(startFreq: 220 + Double(i) * 35, endFreq: 780 + Double(i) * 60, duration: 0.13, delay: d, volume: 0.09, wave: 0),
                    ToneSpec(startFreq: 1000, endFreq: 500, duration: 0.10, delay: d + 0.13, volume: 0.11, wave: 3),
                    ToneSpec(startFreq: 980 + Double(i) * 90, endFreq: 1320 + Double(i) * 40, duration: 0.09, delay: d + 0.14, volume: 0.09, wave: 1),
                ]
            }
        case "meteor":
            tones = (0..<3).flatMap { i -> [ToneSpec] in
                let d = Double(i) * 0.34
                return [
                    ToneSpec(startFreq: 1480 - Double(i) * 120, endFreq: 420, duration: 0.34, delay: d, volume: 0.11, wave: 0),
                    ToneSpec(startFreq: 1180 - Double(i) * 90, endFreq: 760, duration: 0.22, delay: d + 0.06, volume: 0.08, wave: 1),
                ]
            }
        case "balloons":
            tones = (0..<4).map { i in
                ToneSpec(startFreq: 320 + Double(i) * 80, endFreq: 640 + Double(i) * 110, duration: 0.11, delay: Double(i) * 0.12, volume: 0.12, wave: 0)
            }
        case "bubbles":
            tones = (0..<5).map { i in
                ToneSpec(startFreq: 420 + Double(i) * 90, endFreq: 780 + Double(i) * 110, duration: 0.09, delay: Double(i) * 0.11, volume: 0.10, wave: 0)
            }
        case "rainbow":
            let fs = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98]
            tones = fs.enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 1.02, duration: 0.18, delay: Double(i) * 0.065, volume: 0.12, wave: 1)
            }
        case "superJump":
            tones = [
                ToneSpec(startFreq: 210, endFreq: 880, duration: 0.22, delay: 0, volume: 0.09, wave: 2),
                ToneSpec(startFreq: 280, endFreq: 1080, duration: 0.22, delay: 0.08, volume: 0.11, wave: 1),
                ToneSpec(startFreq: 360, endFreq: 1280, duration: 0.18, delay: 0.16, volume: 0.11, wave: 0),
            ]
        case "disco":
            let ns = [330.0, 330, 440, 392, 330, 294, 330, 440, 523, 494, 440, 392]
            tones = ns.enumerated().flatMap { i, f -> [ToneSpec] in
                var list = [ToneSpec(startFreq: f, endFreq: f, duration: 0.11, delay: Double(i) * 0.14, volume: 0.065, wave: 2)]
                if i % 2 == 0 {
                    list.append(ToneSpec(startFreq: f / 2, endFreq: f / 2, duration: 0.09, delay: Double(i) * 0.14, volume: 0.10, wave: 1))
                }
                return list
            }
        case "sakura":
            let fs = [784.0, 659.25, 587.33, 659.25, 880]
            tones = fs.enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 0.99, duration: 0.26, delay: Double(i) * 0.14, volume: 0.09, wave: 0)
            }
        case "snow":
            let fs = [1046.5, 987.77, 1318.5, 1174.66, 1567.98]
            tones = fs.enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f, duration: 0.28, delay: Double(i) * 0.16, volume: 0.08, wave: 0)
            }
        case "hearts", "girlHeart":
            let fs = [523.25, 659.25, 783.99, 1046.5, 1318.5]
            tones = fs.enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 1.01, duration: 0.20, delay: Double(i) * 0.075, volume: 0.11, wave: 1)
            }
        case "girlSpin":
            let fs = [587.3, 698.5, 880, 1174.7]
            tones = fs.enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 1.05, duration: 0.10, delay: Double(i) * 0.055, volume: 0.11, wave: 0)
            }
        case "girlShy":
            tones = [
                ToneSpec(startFreq: 523.25, endFreq: 587.33, duration: 0.12, delay: 0, volume: 0.11, wave: 0),
                ToneSpec(startFreq: 659.25, endFreq: 622.25, duration: 0.14, delay: 0.09, volume: 0.10, wave: 0),
            ]
        case "girlWave":
            tones = [523.25, 659.25, 783.99].enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f, duration: 0.10, delay: Double(i) * 0.08, volume: 0.12, wave: 1)
            }
        case "girlSparkle":
            tones = [784.0, 1046.5, 1318.5, 1568.0].enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 1.04, duration: 0.12, delay: Double(i) * 0.05, volume: 0.11, wave: 1)
            }
        case "babyHeartbeat":
            tones = [
                ToneSpec(startFreq: 180, endFreq: 120, duration: 0.11, delay: 0, volume: 0.13, wave: 0),
                ToneSpec(startFreq: 160, endFreq: 110, duration: 0.12, delay: 0.14, volume: 0.10, wave: 0),
                ToneSpec(startFreq: 587.33, endFreq: 659.25, duration: 0.20, delay: 0.08, volume: 0.09, wave: 0),
                ToneSpec(startFreq: 880, endFreq: 880, duration: 0.26, delay: 0.22, volume: 0.08, wave: 0),
            ]
        case "stack":
            tones = [320.0, 440, 580].enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f * 1.1, duration: 0.08, delay: Double(i) * 0.07, volume: 0.12, wave: 1)
            }
        case "hop":
            tones = [
                ToneSpec(startFreq: 420, endFreq: 680, duration: 0.10, delay: 0, volume: 0.13, wave: 1),
                ToneSpec(startFreq: 540, endFreq: 780, duration: 0.10, delay: 0.14, volume: 0.11, wave: 0),
            ]
        case "celebrate":
            tones = [523.25, 659.25, 783.99, 1046.5].enumerated().map { i, f in
                ToneSpec(startFreq: f, endFreq: f, duration: 0.15, delay: Double(i) * 0.08, volume: 0.12, wave: 1)
            }
        default:
            return nil
        }
        let data = buildWavData(tones: tones)
        sfxCache[name] = data
        return data
    }

    private func playNativeSfx(_ name: String) {
        activeSounds.removeAll { !$0.isPlaying }
        guard let data = sfxData(for: name), let sound = NSSound(data: data) else { return }
        activeSounds.append(sound)
        sound.play()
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
        case "setDadEnabled":
            if let v = body["value"] as? Bool {
                dadEnabled = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setDadEnabled(\(dadEnabled ? "true" : "false"));", completionHandler: nil)
            }
        case "setMomEnabled":
            if let v = body["value"] as? Bool {
                momEnabled = v
                savePreferences()
                webView.evaluateJavaScript("window.LittleJoy && window.LittleJoy.setMomEnabled(\(momEnabled ? "true" : "false"));", completionHandler: nil)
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

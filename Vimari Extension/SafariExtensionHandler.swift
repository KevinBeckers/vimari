import SafariServices

enum ActionType: String {
    case openLinkInTab
    case tabForward
    case tabBackward
    case closeTab
    case updateSettings
    case copyText
    case rememberFind
    case insertMode
    case normalMode
    case disabledMode
    case excludedState
    case requestTabList
    case activateTab
}

enum InputAction: String {
    case openSettings
    case resetSettings
}

enum TabDirection: String {
    case forward
    case backward
}

class SafariExtensionHandler: SFSafariExtensionHandler {
    
    private enum Constant {
        static let newTabPageURL = "https://duckduckgo.com" //Try it :D
    }
    
    let configuration: ConfigurationModelProtocol = ConfigurationModel()

    /// The last search, for going on with it on the next page. Only kept in memory.
    private static var findQuery = ""
    
    //MARK: Overrides

    // This method handles messages from the Vimari App (located /Vimari in the repository)
    override func messageReceivedFromContainingApp(withName messageName: String, userInfo: [String : Any]? = nil) {
        do {
            switch InputAction(rawValue: messageName) {
            case .openSettings:
                try configuration.editConfigFile()
            case .resetSettings:
                try configuration.resetConfigFile()
            case .none:
                NSLog("Input not supported " + messageName)
            }
        } catch {
            NSLog(error.localizedDescription)
        }

    }

    // This method handles messages from the extension (in the browser page)
    override func messageReceived(withName messageName: String, from page: SFSafariPage, userInfo: [String: Any]?) {
        NSLog("Received message: \(messageName)")
        switch ActionType(rawValue: messageName) {
        case .openLinkInTab:
            guard let urlString = userInfo?["url"] as? String, let url = URL(string: urlString) else {
                NSLog("openLinkInTab received without a valid url")
                return
            }
            openInNewTab(url: url)
        case .tabForward:
            changeTab(withDirection: .forward, count: userInfo?["count"] as? Int ?? 1, from: page)
        case .tabBackward:
            changeTab(withDirection: .backward, count: userInfo?["count"] as? Int ?? 1, from: page)
        case .closeTab:
            closeTab(from: page)
        case .updateSettings:
            updateSettings(page: page, site: userInfo?["site"] as? String)
        case .rememberFind:
            Self.findQuery = userInfo?["query"] as? String ?? ""
        case .copyText:
            guard let text = userInfo?["text"] as? String else { return }
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(text, forType: .string)
        case .insertMode:
            // Not a template image, so Safari can keep its color.
            setToolbarIcon(NSImage(named: "ToolbarItemIconInsert"), from: page)
        case .normalMode:
            setToolbarIcon(nil, from: page) // nil restores the default icon
        case .disabledMode:
            setToolbarIcon(NSImage(named: "ToolbarItemIconDisabled"), from: page)
        case .excludedState:
            SafariExtensionViewController.shared.setExcluded(userInfo?["excluded"] as? Bool ?? false)
        case .requestTabList:
            sendTabList(to: page)
        case .activateTab:
            if let index = userInfo?["index"] as? Int {
                activateTab(atIndex: index, from: page)
            }
        case .none:
            NSLog("Received message with unsupported type: \(messageName)")
        }
    }

    override func popoverWillShow(in window: SFSafariWindow) {
        SafariExtensionViewController.shared.refresh(for: window)
    }

    override func popoverDidClose(in window: SFSafariWindow) {
        // An icon that was set while the popover was open is not always shown, so set it again.
        DispatchQueue.main.async {
            if SafariExtensionViewController.shared.isVimariActive {
                self.updateIcon(in: window)
            } else {
                self.showDisabledIcon(in: window)
            }
        }
    }

    override func validateToolbarItem(in window: SFSafariWindow, validationHandler: @escaping ((Bool, String) -> Void)) {
        // This is called when Safari's state changed in some way that would require the extension's toolbar item to be validated again.
        validationHandler(true, "")
        updateIcon(in: window)
    }

    override func popoverViewController() -> SFSafariExtensionViewController {
        return SafariExtensionViewController.shared
    }
    
    // MARK: Tabs Methods
    
    private func openInNewTab(url: URL) {
        SFSafariApplication.getActiveWindow { activeWindow in
            activeWindow?.openTab(with: url, makeActiveIfPossible: false, completionHandler: { _ in
                // Perform some action here after the page loads
            })
        }
    }

    private func changeTab(withDirection direction: TabDirection, count: Int, from page: SFSafariPage, completionHandler: (() -> Void)? = nil ) {
        page.getContainingTab() { currentTab in
            // Using .currentWindow instead of .containingWindow, this prevents the window being nil in the case of a pinned tab.
            self.currentWindow(from: page) { window in
                window?.getAllTabs() { tabs in
                    tabs.forEach { tab in NSLog(tab.description) }
                    if let currentIndex = tabs.firstIndex(of: currentTab) {
                        let indexStep = direction == TabDirection.forward ? count : -count

                        // Wrap around the ends with a modulus operator.
                        // % calculates the remainder, not the modulus, so we need a
                        // custom function.
                        let newIndex = mod(currentIndex + indexStep, tabs.count)

                        tabs[newIndex].activate(completionHandler: completionHandler ?? {})

                    }
                }
            }
        }
    }

    /**
     Returns the containing window of a SFSafariPage, if not available default to the current active window.
     */
    private func currentWindow(from page: SFSafariPage, completionHandler: @escaping ((SFSafariWindow?) -> Void)) {
        page.getContainingTab() { $0.getContainingWindow() { window in
            if window != nil {
                return completionHandler(window)
            } else {
                SFSafariApplication.getActiveWindow() { window in
                    return completionHandler(window)
                }
            }
        }}
    }
    
    private func closeTab(from page: SFSafariPage) {
        page.getContainingTab {
            tab in
            tab.close()
        }
    }
    
    // MARK: Toolbar

    private func setToolbarIcon(_ image: NSImage?, from page: SFSafariPage) {
        currentWindow(from: page) { window in
            window?.getToolbarItem { $0?.setImage(image) }
        }
    }

    /// Sets the icon for the active tab, pages where Vimari runs answer with their mode.
    private func updateIcon(in window: SFSafariWindow) {
        window.getActiveTab { tab in
            guard let tab = tab else { return }
            tab.getActivePage { page in
                guard let page = page else { return self.showDisabledIcon(in: window) }
                page.getPropertiesWithCompletionHandler { properties in
                    // Vimari does not run on pages such as the start page.
                    if !["http", "https", "file"].contains(properties?.url?.scheme) {
                        self.showDisabledIcon(in: window)
                    }
                    page.dispatchMessageToScript(withName: "modeRequestedEvent", userInfo: nil)
                }
            }
        }
    }

    private func showDisabledIcon(in window: SFSafariWindow) {
        window.getToolbarItem { $0?.setImage(NSImage(named: "ToolbarItemIconDisabled")) }
    }

    /**
     Fetches the title and URL of every tab in the current window and sends them back to the
     content script as a "tabListResult" message, keyed by their position in the tab strip so the
     script can later ask us to activate one by that same index (see `activateTab`).
     */
    private func sendTabList(to page: SFSafariPage) {
        self.currentWindow(from: page) { window in
            window?.getAllTabs() { tabs in
                let group = DispatchGroup()
                var tabInfoByIndex = [Int: [String: Any]]()
                let syncQueue = DispatchQueue(label: "net.televator.vimari.tabList")

                for (index, tab) in tabs.enumerated() {
                    group.enter()
                    let add = { (properties: SFSafariPageProperties?) in
                        let info: [String: Any] = [
                            "index": index,
                            "title": properties?.title ?? "",
                            "url": properties?.url?.absoluteString ?? ""
                        ]
                        syncQueue.sync { tabInfoByIndex[index] = info }
                        group.leave()
                    }
                    tab.getActivePage { activePage in
                        // Not every tab has a page, the list still has to be sent.
                        guard let activePage = activePage else { return add(nil) }
                        activePage.getPropertiesWithCompletionHandler(add)
                    }
                }

                group.notify(queue: .main) {
                    let orderedTabs = (0..<tabs.count).compactMap { tabInfoByIndex[$0] }
                    page.dispatchMessageToScript(withName: "tabListResult", userInfo: ["tabs": orderedTabs])
                }
            }
        }
    }

    private func activateTab(atIndex index: Int, from page: SFSafariPage) {
        self.currentWindow(from: page) { window in
            window?.getAllTabs() { tabs in
                guard index >= 0 && index < tabs.count else { return }
                tabs[index].activate(completionHandler: {})
            }
        }
    }

    // MARK: Settings

    private func getSetting(_ settingKey: String) -> Any? {
        do {
            let settings = try configuration.getUserSettings()
            return settings[settingKey]
        } catch {
            NSLog("Was not able to retrieve the user settings\n\(error.localizedDescription)")
            return nil
        }
    }
    
    private func updateSettings(page: SFSafariPage, site: String?) {
        do {
            var settings: [String: Any]
            if let userSettings = try? configuration.getUserSettings() {
                settings = addingNewSettings(to: userSettings, from: try configuration.getDefaultSettings())
            } else {
                settings = try configuration.getDefaultSettings()
            }
            settings["enabled"] = configuration.isEnabled && !configuration.disabledSites.contains(site ?? "")
            settings["findQuery"] = Self.findQuery
            page.dispatch(settings: settings)
        } catch {
            NSLog(error.localizedDescription)
        }
    }
    
    /// Settings files of existing users lack the settings and actions added since, add those unless an action's key is already taken.
    private func addingNewSettings(to settings: [String: Any], from defaults: [String: Any]) -> [String: Any] {
        var result = defaults.merging(settings) { _, user in user }
        guard let bindings = settings["bindings"] as? [String: Any],
              let defaultBindings = defaults["bindings"] as? [String: Any] else { return result }
        let usedKeys = bindings.values.flatMap { $0 as? [String] ?? [$0 as? String ?? ""] }
        let newBindings = defaultBindings.filter { !usedKeys.contains($0.value as? String ?? "") }
        result["bindings"] = bindings.merging(newBindings) { user, _ in user }
        return result
    }

    private func fallbackSettings(page: SFSafariPage) {
        do {
            let settings = try configuration.getUserSettings()
            page.dispatch(settings: settings)
        } catch {
            NSLog(error.localizedDescription)
        }
    }
}

// MARK: Helpers

private func mod(_ a: Int, _ n: Int) -> Int {
    // https://stackoverflow.com/questions/41180292/negative-number-modulo-in-swift
    precondition(n > 0, "modulus must be positive")
    let r = a % n
    return r >= 0 ? r : r + n
}

private extension SFSafariPage {
    func dispatch(settings: [String: Any]) {
        self.dispatchMessageToScript(
            withName: "updateSettingsEvent",
            userInfo: settings
        )
    }
}

private extension SFSafariApplication {
    static func getActivePage(completionHandler: @escaping (SFSafariPage?) -> Void) {
        SFSafariApplication.getActiveWindow {
            $0?.getActiveTab {
                $0?.getActivePage(completionHandler: completionHandler)
            }
        }
    }
}


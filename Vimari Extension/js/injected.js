/*
 * Vimari injected script.
 *
 * This script is called before the requested page is loaded.  This allows us
 * to intercept events before they are passed to the requested pages code and
 * therefore we can stop certain pages (google) stealing the focus.
 */


/*
 * Global vars
 *
 * topWindow        - true if top window, false if iframe
 * settings         - stores user settings
 * currentZoomLevel - required for vimium scripts to run correctly
 * linkHintCss      - required from vimium scripts
 * extensionActive  - is the extension enabled on this page
 * shiftKeyToggle   - is shift key currently toggled
 */

var topWindow = (window.top === window),
	settings = {},
	currentZoomLevel = 100,
	linkHintCss = {},
	extensionActive = true,
	insertMode = false,
	shiftKeyToggle = false,
	hudDuration = 5000,
    extensionCommunicator = SafariExtensionCommunicator(messageHandler);

// Actions get the count typed before them, such as the 5 of 5j. The others just run once.
var actionMap = {
	'hintToggle' : function() {
		HUD.showForDuration('Open link in current tab', hudDuration);
		activateLinkHintsMode(false, false); },

	'newTabHintToggle' : function() {
		HUD.showForDuration('Open link in new tab', hudDuration);
		activateLinkHintsMode(true, false); },

	'tabForward':
        function(count) { extensionCommunicator.requestTabForward(count); },

	'tabBack':
        function(count) { extensionCommunicator.requestTabBackward(count) },

	'scrollDown':
		function(count) { customScrollBy(0, settings.scrollSize * count); },

	'scrollUp':
		function(count) { customScrollBy(0, -settings.scrollSize * count); },

	'scrollLeft':
		function(count) { customScrollBy(-settings.scrollSize * count, 0); },

	'scrollRight':
		function(count) { customScrollBy(settings.scrollSize * count, 0); },

	'goBack':
		function(count) { window.history.go(-count); },

	'goForward':
		function(count) { window.history.go(count); },

	'reload':
		function() { window.location.reload(); },

	'openTab':
		function() { window.open(settings.openTabUrl); },

	'closeTab':
	    function() { extensionCommunicator.requestCloseTab(); },

	'duplicateTab':
		function() { window.open(window.location.href); },

	'scrollDownHalfPage':
		function(count) { customScrollBy(0, window.innerHeight / 2 * count); },

	'scrollUpHalfPage':
		function(count) { customScrollBy(0, window.innerHeight / -2 * count); },

	'goToPageBottom':
		function() { customScrollBy(0, document.body.scrollHeight); },

	'goToPageTop':
		function() { customScrollBy(0, -document.body.scrollHeight); },

	'goToFirstInput':
		function() { goToFirstInput(); },

	'showHelp':
		function() { toggleHelp(); },

	'copyUrl':
		function() { copyText(window.location.href); },

	'copyLinkUrl' : function() {
		HUD.showForDuration('Copy link URL', hudDuration);
		activateLinkHintsMode(false, false, true); },

	'find':
		function() { openFindBar(); },

	'findNext':
		function(count) { findNext(false, count); },

	'findPrevious':
		function(count) { findNext(true, count); },

	'goToPreviousPage':
		function() { followPageLink(previousPage); },

	'goToNextPage':
		function() { followPageLink(nextPage); },

	'tabSearch':
		function() { activateTabSearchMode(); },

	'openUrlPrompt':
		function() { activateOpenUrlPromptMode(); }
};

// How paginated sites mark their links, best match first.
const previousPage = { rel: ['prev', 'previous'], words: ['previous', 'prev', 'vorige'], symbols: ['‹', '<', '←', '«', '<<'] };
const nextPage = { rel: ['next'], words: ['next', 'volgende'], symbols: ['›', '>', '→', '»', '>>'] };

function followPageLink(page) {
	const link = findPageLink(page);
	if (!link) {
		HUD.showForDuration('No page link found', hudDuration);
	} else if (link.tagName === 'LINK') {
		window.location.href = link.href;
	} else {
		link.click();
	}
}

function findPageLink({ rel, words, symbols }) {
	const marked = ['a', 'link'].flatMap(tag => rel.map(value => `${tag}[rel~="${value}"][href]`))
		.map(selector => document.querySelector(selector)).find(Boolean);
	if (marked) {
		return marked;
	}

	// Page links are usually below the content, so start at the end.
	const candidates = [...document.querySelectorAll('a[href], button, [role="button"], [role="link"]')].reverse()
		.filter(element => element.getClientRects().length && !element.disabled && element.getAttribute('aria-disabled') !== 'true')
		.map(element => ({
			element,
			labels: [element.textContent, element.getAttribute('aria-label'), element.title]
				.map(label => (label || '').trim().toLowerCase()),
		}));
	const find = matches => (candidates.find(({ labels }) => labels.some(matches)) || {}).element;

	// Up to two words, "next page" is a page link but "what to read next" is not.
	const wordsIn = label => label.match(/\p{L}+/gu) || [];
	return find(label => wordsIn(label).length <= 2 && words.includes(wordsIn(label)[0])) ||
		symbols.map(symbol => find(label => label === symbol)).find(Boolean);
}

function copyText(text) {
	extensionCommunicator.requestCopy(text);
	HUD.showForDuration('URL copied', hudDuration);
}

// Inspiration and general algorithm taken from sVim.
function goToFirstInput() {
  var inputs = document.querySelectorAll('input,textarea');

  var bestInput = null;
  var bestInViewInput = null;

  inputs.forEach(function(input) {
    // Skip if hidden or disabled
    if ((input.offsetParent === null) ||
        input.disabled ||
        (input.getAttribute('type') === 'hidden') ||
        (getComputedStyle(input).visibility === 'hidden') ||
        (input.getAttribute('display') === 'none')) {
      return;
    }

    // Skip things that are not actual inputs
    if ((input.localName !== 'textarea') &&
        (input.localName !== 'input') &&
        (input.getAttribute('contenteditable') !== 'true')) {
      return;
    }

    // Skip non-text inputs
    if (/button|radio|file|image|checkbox|submit/i.test(input.getAttribute('type'))) {
      return;
    }

    var inputRect = input.getClientRects()[0];
    var isInView = (inputRect.top >= -inputRect.height) &&
                   (inputRect.top <= window.innerHeight) &&
                   (inputRect.left >= -inputRect.width) &&
                   (inputRect.left <= window.innerWidth);

    if (bestInput === null) {
      bestInput = input;
    }

    if (isInView && (bestInViewInput === null)) {
      bestInViewInput = input;
    }
  });

  var inputToFocus = bestInViewInput || bestInput;
  if (inputToFocus !== null) {
    inputToFocus.focus();
  }
}

// Meant to be overridden, but still has to be copy/pasted from the original...
Mousetrap.prototype.stopCallback = function(e, element, combo) {
	// Escape key is special, no need to stop. Vimari-specific.
	if (combo === 'esc' || combo === 'ctrl+[') { return false; }

  // Preserve the behavior of allowing ex. ctrl-j in an input
  if (settings.modifier) { return false; }

	// if the element has the class "mousetrap" then no need to stop
	if ((' ' + element.className + ' ').indexOf(' mousetrap ') > -1) {
		return false;
	}

    // Events from a shadow DOM are retargeted to the host, look up the real target.
    element = e.composedPath()[0] || element;

    return receivesTyping(element);
};

function receivesTyping(element) {
    return ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName) || Boolean(element.isContentEditable);
}

// Set up key codes to event handlers
function bindKeyCodesToActions(settings) {
	// Only add if topWindow... not iframe
    Mousetrap.reset();
	if (topWindow) {
		Mousetrap.bind('esc', enterNormalMode);
		Mousetrap.bind('ctrl+[', enterNormalMode);
		Mousetrap.bind('i', enterInsertMode, 'keydown');
		// Before the actions, so a digit bound to an action keeps working.
		for (let digit = 0; digit <= 9; digit++) {
			Mousetrap.bind(addModifier(String(digit)), () => typeCount(digit), 'keydown');
		}
		for (var actionName in actionMap) {
			if (actionMap.hasOwnProperty(actionName)) {
				var keyCode = getKeyCode(actionName);
				if (keyCode) {
					Mousetrap.bind(keyCode, executeAction(actionName), 'keydown');
				}
			}
		}
	}
}

function enterNormalMode() {
	// Clear input focus
	deepActiveElement().blur();

	typedCount = 0;

	// Clear link hints (if any)
	deactivateLinkHintsMode();


    if (insertMode === false) {
        return // We are already in normal mode.
    }

	// Re-enable if in insert mode
	insertMode = false;
    reportMode();
    HUD.showForDuration('Normal Mode', hudDuration);

	Mousetrap.bind('i', enterInsertMode, 'keydown');
}

// Calling it 'insert mode', but it's really just a user-triggered
// off switch for the actions.
function enterInsertMode() {
    if (insertMode === true) {
        return // We are already in insert mode.
    }
    insertMode = true;
    reportMode();
    HUD.showForDuration('Insert Mode', hudDuration);
	Mousetrap.unbind('i', 'keydown');

    // Keep this key press from the website, unless it is being typed into a field.
    return isActiveElementEditable();
}

// The toolbar icon is shared by all tabs in a window, so only the visible tab may set it.
function reportMode() {
    // Without settings it is not known yet whether Vimari is enabled here.
    if (topWindow && settings.bindings && document.visibilityState === 'visible') {
        extensionCommunicator.reportMode(currentMode());
    }
}

function currentMode() {
    if (!extensionActive) {
        return 'disabledMode';
    }
    // Bindings are also off while typing in a field, unless they use a modifier.
    const element = deepActiveElement();
    const typing = !settings.modifier && element !== null && receivesTyping(element);
    return insertMode || typing ? 'insertMode' : 'normalMode';
}

// Wait until the focus has settled, moving between fields first leaves the old one.
let focusTimer;
function reportModeAfterFocus() {
    clearTimeout(focusTimer);
    focusTimer = setTimeout(reportMode, 0);
}

let typedCount = 0;
let typedCountAt = 0;

// The digits still reach the website, some use them for their own shortcuts.
function typeCount(digit) {
	typedCount = Math.min(currentCount() * 10 + digit, 999);
	typedCountAt = Date.now();
}

// A digit typed a while ago was not meant for the next action.
function currentCount() {
	return Date.now() - typedCountAt < 2000 ? typedCount : 0;
}

function takeCount() {
	const count = currentCount() || 1;
	typedCount = 0;
	return count;
}

function executeAction(actionName) {
	return function() {
		// don't do anything if we're not supposed to
		if (linkHintsModeActivated || !extensionActive || insertMode)
			return;

		//Call the action function
		actionMap[actionName](takeCount());

		// Tell mousetrap to stop propagation
		return false;
	}
}

function unbindKeyCodes() {
	Mousetrap.reset();
    document.removeEventListener("keydown", stopSitePropagation, true);
}

// Returns all keys bound in the settings.
function boundKeys() {
    const splitBinding = s => s.split(/\+| /i)
    var bindings = Object.values(settings.bindings)
        // Split multi-key bindings.
        .flatMap(s => {
            if (typeof s === "string" || s instanceof String) {
                return splitBinding(s)
            } else if (Array.isArray(s)) {
                return s.flatMap(splitBinding)
            }
            return []
        })

    // Manually add the modifier, i, esc, and ctr+[.
    bindings.push(settings.modifier)
    bindings.push("i")
    bindings.push("Escape")
    bindings.push("Control")
    bindings.push("[")

    // Use a set to remove duplicates.
    return new Set(bindings)
}

// Stops propagation of keyboard events in normal mode. Adding this
// callback to the document using the useCapture flag allows us to
// prevent custom key behaviour implemented by the underlying website.
function stopSitePropagation(e) {
    if (insertMode) {
        // Never stop propagation in insert mode.
        return
    }

    if (settings.transparentBindings === true) {
        if (boundKeys().has(e.key) && !isActiveElementEditable()) {
            // If we are in normal mode with transparentBindings enabled we
            // should only stop propagation in an editable element or if the
            // key is bound to a Vimari action.
            e.stopPropagation()
        }
    } else if (!isActiveElementEditable()) {
        e.stopPropagation()
    }
}

// document.activeElement stops at the shadow host, so descend into open shadow roots.
function deepActiveElement() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) {
        el = el.shadowRoot.activeElement;
    }
    return el;
}

// Check whether the current active element is editable.
function isActiveElementEditable() {
    const el = deepActiveElement();
    return (el != null && isEditable(el))
}
 

function addModifier(key) {
    return settings.modifier ? `${settings.modifier}+${key}` : key
}

// Adds an optional modifier to the configured key code for the action
function getKeyCode(actionName) {
    if (settings === undefined) {
        return ''
    }

	var keyCode = settings["bindings"][actionName];
    if (!keyCode) {
        return '' // Not bound to a key.
    }
    if (Array.isArray(keyCode)) {
        return keyCode.map(addModifier)
    } else {
        return addModifier(keyCode)
    }
}


/*
 * Adds the given CSS to the page.
 * This function is required by vimium but depracated for vimari as the
 * css is pre loaded into the page.
 */
function addCssToPage(css) {
	return;
}


/*
 * Input or text elements are considered focusable and able to receive their own keyboard events,
 * and will enter enter mode if focused. Also note that the "contentEditable" attribute can be set on
 * any element which makes it a rich text editor, like the notes on jjot.com.
 * Note: we used to discriminate for text-only inputs, but this is not accurate since all input fields
 * can be controlled via the keyboard, particularly SELECT combo boxes.
 */
function isEditable(target) {
	if (target.isContentEditable)
		return true;
	var focusableInputs = ["input", "textarea", "select", "button"];
	return focusableInputs.indexOf(target.tagName.toLowerCase()) >= 0;
}


/*
 * Embedded elements like Flash and quicktime players can obtain focus but cannot be programmatically
 * unfocused.
 */
function isEmbed(element) { return ["EMBED", "OBJECT"].indexOf(element.tagName) > 0; }


// ==========================
// Message handling functions
// ==========================

function messageHandler(event){
    if (event.name == "updateSettingsEvent") {
        setSettings(event.message);
    } else if (event.name == "settingsChangedEvent" && !inIframe()) {
        extensionCommunicator.requestSettingsUpdate();
    } else if (event.name == "modeRequestedEvent") {
        reportMode();
    } else if (event.name == "menuOpenedEvent" && !inIframe()) {
        extensionCommunicator.reportExcluded(isExcludedUrl(settings.excludedUrls || "", document.URL));
    } else if (event.name == "tabListResult") {
        onTabListResult(event.message.tabs);
    }
}

/*
 * Callback to pass settings to injected script
 */
function setSettings(msg) {
	settings = msg;
	activateExtension(settings);
}

function activateExtension(settings) {
    // Start clean, settings can change while the page is open.
    unbindKeyCodes();
    deactivateLinkHintsMode();
    insertMode = false;
    extensionActive = settings.enabled !== false && !isExcludedUrl(settings.excludedUrls, document.URL);
    reportMode();

    if (!extensionActive) {
        return;
    }

    // Stop keydown propagation
    document.addEventListener("keydown", stopSitePropagation, true);
    bindKeyCodesToActions(settings);
}

function isExcludedUrl(storedExcludedUrls, currentUrl) {
	if (!storedExcludedUrls.length) {
		return false;
	}

    var excludedUrls, regexp, url, formattedUrl, _i, _len;
    excludedUrls = storedExcludedUrls.split(",");
    for (_i = 0, _len = excludedUrls.length; _i < _len; _i++) {
        url = excludedUrls[_i];
        formattedUrl = stripProtocolAndWww(url);
        formattedUrl = formattedUrl.toLowerCase().trim();
        regexp = new RegExp('((.*)?(' + formattedUrl + ')+(.*))');
        if (currentUrl.toLowerCase().match(regexp)) {
            return true;
        }
    }
    return false;
}

// These formations removes the protocol and www so that
// the regexp can catch less AND more specific excluded
// domains than the current URL.
function stripProtocolAndWww(url) {
  url = url.replace('http://', '');
  url = url.replace('https://', '');
  if (url.startsWith('www.')) {
      url = url.slice(4);
  }

  return url;
}

// Add event listener
function inIframe () {
    try {
        return window.self !== window.top;
    }
    catch (e) {
        return true;
    }
}

if(!inIframe()){
    extensionCommunicator.requestSettingsUpdate()
    // Switching tabs, and going back to a page Safari kept in memory.
    document.addEventListener("visibilitychange", reportMode);
    window.addEventListener("pageshow", reportMode);
    document.addEventListener("focusin", reportModeAfterFocus);
    document.addEventListener("focusout", reportModeAfterFocus);
}
                                 
// Export to make it testable
window.isExcludedUrl = isExcludedUrl;
window.stripProtocolAndWww = stripProtocolAndWww;
window.isActiveElementEditable = isActiveElementEditable;
window.setSettings = setSettings;
window.findPageLink = findPageLink;
window.nextPage = nextPage;
window.previousPage = previousPage;
window.copyText = copyText;
window.getKeyCode = getKeyCode;
window.messageHandler = messageHandler;

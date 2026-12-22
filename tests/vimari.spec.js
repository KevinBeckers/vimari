const expect = require('expect.js');

describe('isExcludedUrl', () => {
    const isExcludedUrl = window.isExcludedUrl;

    it('returns true on same exact domain', () => {
        const excludedUrl = 'specific-domain.com';
        const currentUrl = excludedUrl;
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true on duplicate domains', () => {
        const excludedUrls = 'specific-domain.com,specific-domain.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrls, currentUrl)).to.be.ok();
    });

    it('returns true if any domain match', () => {
        const excludedUrls = 'different-domain.com,specific-domain.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrls, currentUrl)).to.be.ok();
    });

    it('returns true on comma separated domains', () => {
        const excludedUrls = 'specific-domain.com,different-domain.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrls, currentUrl)).to.be.ok();
    });

    it('returns false on different domain', () => {
        const excludedUrl = 'www.different-domain.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.not.be.ok();
    });

    it('returns false if no domains match', () => {
        const excludedUrls = 'www.different-domain.com,www.different-domain-2.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrls, currentUrl)).to.not.be.ok();
    });

    it('returns false on space separated domains', () => {
        const excludedUrls = 'specific-domain.com different-domain.com';
        const currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrls, currentUrl)).to.not.be.ok();
    });

    it('returns true on string added in front of current URL', () => {
        const excludedUrl = 'specific-domain.com';
        const currentUrl = 'http://specific-domain.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true on string appended to current URL', () => {
        const excludedUrl = 'specific-domain.com';
        const currentUrl = 'specific-domain.com/arbitrary-string';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true on string added on both sides of current URL', () => {
        const excludedUrl = 'specific-domain.com';
        const currentUrl = 'http://specific-domain.com/arbitrary-string';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true if current URL is less specific than excluded domain', () => {
        let excludedUrl = 'http://specific-domain.com';
        let currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();

        excludedUrl = 'http://www.specific-domain.com';
        currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true if current URL with appended string is less specific than excluded domain', () => {
        const excludedUrl = 'http://specific-domain.com';
        const currentUrl = 'specific-domain.com/arbitrary-string';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });

    it('returns true even though cases doesn\'t match', () => {
        let excludedUrl = 'SPECIFIC-DOMAIN.com';
        let currentUrl = 'specific-domain.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();

        excludedUrl = 'specific-domain.com';
        currentUrl = 'SPECIFIC-DOMAIN.com';
        expect(isExcludedUrl(excludedUrl, currentUrl)).to.be.ok();
    });
});

describe('stripProtocolAndWww', () => {
    const stripProtocolAndWww = window.stripProtocolAndWww;

    it('strips http', () => {
        const url = 'http://specific-domain.com';
        expect(stripProtocolAndWww(url)).to.equal('specific-domain.com');
    });

    it('strips https', () => {
        const url = 'https://specific-domain.com';
        expect(stripProtocolAndWww(url)).to.equal('specific-domain.com');
    });

    it('strips www', () => {
        const url = 'www.specific-domain.com';
        expect(stripProtocolAndWww(url)).to.equal('specific-domain.com');
    });

    it('strips http and www', () => {
        const url = 'http://www.specific-domain.com';
        expect(stripProtocolAndWww(url)).to.equal('specific-domain.com');
    });

    it('strips https and www', () => {
        const url = 'https://www.specific-domain.com';
        expect(stripProtocolAndWww(url)).to.equal('specific-domain.com');
    });
});

describe('isActiveElementEditable', () => {
    it('finds the focused input inside a shadow DOM', () => {
        const input = document.createElement('input');
        const active = jest.spyOn(document, 'activeElement', 'get');
        active.mockReturnValue({ shadowRoot: { activeElement: input } });
        expect(window.isActiveElementEditable()).to.be(true);
        active.mockReturnValue(document.createElement('div'));
        expect(window.isActiveElementEditable()).to.be(false);
        active.mockRestore();
    });
});

describe('Mousetrap.stopCallback', () => {
    it('uses the real target of retargeted shadow DOM events', () => {
        const host = document.createElement('div');
        const stop = target => Boolean(window.Mousetrap.prototype.stopCallback(
            { composedPath: () => [target, host] }, host, 'j'));
        expect(stop(document.createElement('input'))).to.be(true);
        expect(stop(document.createElement('div'))).to.be(false);
    });
});

describe('simulateClick', () => {
    it('only opens elements with a URL in a new tab', () => {
        const dispatchMessage = jest.fn();
        window.safari.extension = { dispatchMessage };
        const button = document.createElement('button');
        button.click = jest.fn();
        window.simulateClick(button, true);
        expect(button.click.mock.calls.length).to.be(1);
        expect(dispatchMessage.mock.calls.length).to.be(0);

        const link = document.createElement('a');
        link.href = 'https://example.com/';
        window.simulateClick(link, true);
        expect(dispatchMessage.mock.calls[0]).to.eql(['openLinkInTab', { url: 'https://example.com/' }]);
    });
});

describe('isVisible', () => {
    it('accepts a pill-shaped element and probes within its bounds', () => {
        global.currentZoomLevel = 100;
        const pill = document.createElement('button');
        // jsdom does not compute these styles itself.
        const computedStyle = jest.spyOn(window, 'getComputedStyle').mockReturnValue({
            getPropertyValue: name => ({ visibility: 'visible', display: 'block' })[name],
            borderTopLeftRadius: '9999px',
        });
        document.elementFromPoint = jest.fn(() => pill);
        const rect = { left: 10, top: 10, width: 100, height: 30 };
        expect(window.isVisible(pill, rect)).to.be(true);
        expect(document.elementFromPoint.mock.calls[0]).to.eql([25, 25]);
        computedStyle.mockRestore();
    });
});

describe('insert mode', () => {
    it('is entered with i and reported by the visible tab only', () => {
        const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        const { reportMode } = window.extensionCommunicatorMock;
        global.HUD = { showForDuration: function () {} };
        window.setSettings(require('../Vimari Extension/json/defaultSettings.json'));
        const pressI = () => {
            const event = new Event('keydown', { bubbles: true, cancelable: true });
            Object.assign(event, { which: 73, key: 'i', composedPath: () => [document.body] });
            document.body.dispatchEvent(event);
            return event;
        };
        // The key that enters insert mode is kept from the website, the next one is not.
        expect(pressI().defaultPrevented).to.be(true);
        expect(reportMode.mock.calls.pop()).to.eql(['insertMode']);
        expect(pressI().defaultPrevented).to.be(false);

        // Disabling leaves insert mode and gives all keys to the website, enabling works without a reload.
        const settings = require('../Vimari Extension/json/defaultSettings.json');
        const siteListener = jest.fn();
        document.body.addEventListener('keydown', siteListener);
        window.setSettings({ ...settings, enabled: false });
        expect(reportMode.mock.calls.pop()).to.eql(['disabledMode']);
        expect(pressI().defaultPrevented).to.be(false);
        expect(siteListener.mock.calls.length).to.be(1);
        window.setSettings({ ...settings, enabled: true });
        expect(pressI().defaultPrevented).to.be(true);
        expect(siteListener.mock.calls.length).to.be(1);

        reportMode.mockClear();
        document.dispatchEvent(new Event('visibilitychange'));
        expect(reportMode.mock.calls).to.eql([['insertMode']]);

        visibility.mockReturnValue('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
        expect(reportMode.mock.calls.length).to.be(1);
        visibility.mockRestore();
    });
});

describe('excludedUrls', () => {
    it('disables the page and is reported to the menu', () => {
        const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        const { reportMode, reportExcluded } = window.extensionCommunicatorMock;
        const settings = require('../Vimari Extension/json/defaultSettings.json');
        window.setSettings({ ...settings, excludedUrls: 'localhost' });
        window.messageHandler({ name: 'menuOpenedEvent' });
        expect(reportMode.mock.calls.pop()).to.eql(['disabledMode']);
        expect(reportExcluded.mock.calls.pop()).to.eql([true]);

        window.setSettings(settings);
        window.messageHandler({ name: 'menuOpenedEvent' });
        expect(reportMode.mock.calls.pop()).to.eql(['normalMode']);
        expect(reportExcluded.mock.calls.pop()).to.eql([false]);
        visibility.mockRestore();
    });
});

function mockDialogSupport() {
    // jsdom has no support for shadow roots, constructed style sheets and dialogs.
    global.CSSStyleSheet = class { replaceSync() {} };
    HTMLElement.prototype.attachShadow = function () {
        const shadowRoot = this.appendChild(document.createElement('div'));
        Object.defineProperty(this, 'shadowRoot', { value: shadowRoot });
        return shadowRoot;
    };
    HTMLElement.prototype.showModal = jest.fn();
    HTMLElement.prototype.close = function () { this.dispatchEvent(new Event('close')); };
}

describe('shortcut help', () => {
    const defaults = require('../Vimari Extension/json/defaultSettings.json');

    beforeEach(() => {
        mockDialogSupport();
    });

    it('lists the configured keys and toggles', () => {
        window.setSettings({ ...defaults, bindings: { ...defaults.bindings, reload: ['r', 'shift+r'], closeTab: '' } });
        window.toggleHelp();
        const text = document.querySelector('.vimariHelp').textContent;
        expect(text).to.contain('rorshiftRReload');
        expect(text).not.to.contain('Close tab');
        window.toggleHelp();
        expect(document.querySelector('.vimariHelp')).to.be(null);
    });

    it('describes every action that can be bound', () => {
        window.setSettings({ ...defaults, bindings: Object.fromEntries(
            Object.keys(defaults.bindings).map(action => [action, `<${action}>`])) });
        window.toggleHelp();
        const text = document.querySelector('.vimariHelp').textContent;
        Object.keys(defaults.bindings).forEach(action => expect(text).to.contain(`<${action}>`));
        window.toggleHelp();
    });
});

describe('copying a link URL', () => {
    it('only hints links and copies the chosen one', () => {
        const { requestCopy } = window.extensionCommunicatorMock;
        document.body.innerHTML = '<a href="https://example.com/a">a</a><button>b</button>';
        // jsdom has no layout.
        const rect = { left: 10, top: 10, width: 100, height: 30 };
        const rects = jest.spyOn(Element.prototype, 'getClientRects').mockReturnValue([rect]);
        const style = jest.spyOn(window, 'getComputedStyle').mockReturnValue({
            getPropertyValue: name => ({ visibility: 'visible', display: 'block' })[name],
            borderTopLeftRadius: '0px',
        });
        let probed = 0;
        const elements = document.querySelectorAll('a, button');
        document.elementFromPoint = () => elements[probed++];
        Object.assign(global, {
            currentZoomLevel: 100,
            linkHintCss: {},
            hudDuration: 0,
            addCssToPage: () => {},
            HUD: { showForDuration: () => {} },
            copyText: window.copyText,
            settings: require('../Vimari Extension/json/defaultSettings.json'),
            keyCodes: { ESC: 27, shiftKey: 16, backspace: 8, deleteKey: 46 },
            getKeyChar: event => event.key,
            isEscape: () => false,
        });

        window.activateLinkHintsMode(false, false, true);
        expect(document.querySelectorAll('.internalVimiumHintMarker').length).to.be(1);
        const event = new Event('keydown', { bubbles: true, cancelable: true });
        event.key = 'a';
        document.body.dispatchEvent(event);
        expect(requestCopy.mock.calls).to.eql([['https://example.com/a']]);
        expect(document.querySelector('.internalVimiumHintMarker')).to.be(null);
        rects.mockRestore();
        style.mockRestore();
    });
});

describe('find in page', () => {
    const { requestRememberFind } = window.extensionCommunicatorMock;
    const press = key => {
        const event = new Event('keydown', { bubbles: true, cancelable: true });
        event.key = key;
        document.querySelector('.vimariFind').dispatchEvent(event);
    };
    const type = text => {
        const input = document.querySelector('.vimariFind');
        input.value = text;
        input.dispatchEvent(new Event('input'));
    };

    beforeEach(() => {
        requestRememberFind.mockClear();
        // jsdom can not search, highlight or select.
        const range = { cloneRange: () => range };
        const selection = { rangeCount: 1, getRangeAt: () => range,
            removeAllRanges: () => {}, addRange: jest.fn(), collapseToStart: () => {} };
        window.getSelection = () => selection;
        window.scrollTo = jest.fn();
        window.find = jest.fn(text => 'needle'.startsWith(text));
        Object.assign(global, {
            CSS: {}, settings: {}, hudDuration: 0,
            HUD: { showForDuration: jest.fn() },
            extensionCommunicator: window.extensionCommunicatorMock,
        });
    });

    it('continues with the search of the previous page', () => {
        global.settings.findQuery = 'need';
        window.findNext(true);
        expect(window.find.mock.calls).to.eql([['need', false, true, true]]);
    });

    it('searches while typing and remembers the query on enter', () => {
        window.openFindBar();
        type('n');
        type('needle');
        expect(window.find.mock.calls.map(([text]) => text)).to.eql(['n', 'needle']);
        press('Enter');
        expect(requestRememberFind.mock.calls).to.eql([['needle']]);
        expect(document.querySelector('.vimariFind')).to.be(null);
        window.findNext(false);
        expect(window.find.mock.calls.pop()).to.eql(['needle', false, false, true]);
    });

    it('goes back on escape and tells when nothing is found', () => {
        window.openFindBar();
        type('xyz');
        expect(document.querySelector('.vimariFind').getAttribute('aria-invalid')).to.be('true');
        press('Enter');
        expect(global.HUD.showForDuration.mock.calls[0][0]).to.be('No matches');

        window.openFindBar();
        type('needle');
        press('Escape');
        expect(window.scrollTo.mock.calls.pop()).to.eql([0, 0]);
        expect(document.querySelector('.vimariFind')).to.be(null);
        expect(requestRememberFind.mock.calls.length).to.be(0);
    });
});

describe('typing in a field', () => {
    it('is reported as insert mode', () => {
        jest.useFakeTimers();
        const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        const { reportMode } = window.extensionCommunicatorMock;
        const settings = require('../Vimari Extension/json/defaultSettings.json');
        const input = document.body.appendChild(document.createElement('input'));
        const focusChanges = () => {
            document.dispatchEvent(new Event('focusout'));
            document.dispatchEvent(new Event('focusin'));
            jest.runAllTimers();
        };
        window.setSettings(settings);
        reportMode.mockClear();

        input.focus();
        focusChanges();
        expect(reportMode.mock.calls).to.eql([['insertMode']]);
        input.blur();
        focusChanges();
        expect(reportMode.mock.calls.pop()).to.eql(['normalMode']);

        // With a modifier the bindings keep working in a field.
        window.setSettings({ ...settings, modifier: 'ctrl' });
        input.focus();
        focusChanges();
        expect(reportMode.mock.calls.pop()).to.eql(['normalMode']);
        visibility.mockRestore();
        jest.useRealTimers();
    });
});

describe('page links', () => {
    const found = (html, page) => {
        // jsdom has no layout, treat everything as visible.
        const rects = jest.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]);
        document.body.innerHTML = html;
        const link = window.findPageLink(page);
        rects.mockRestore();
        return link && link.id;
    };

    it('prefers links the site marks itself', () => {
        const html = '<a id="a" href="#">Next</a><a id="b" rel="nofollow next" href="#">2</a><a id="c" rel="prev" href="#">1</a>';
        expect(found(html, window.nextPage)).to.be('b');
        expect(found(html, window.previousPage)).to.be('c');
    });

    it('finds links by their label', () => {
        expect(found('<a id="a" href="#">Next page ›</a><a href="#">What to read next</a>', window.nextPage)).to.be('a');
        expect(found('<a id="a" href="#">Vorige</a><a href="#">Volgende</a>', window.previousPage)).to.be('a');
        expect(found('<a href="#">2</a><button id="a" aria-label="Next page"></button>', window.nextPage)).to.be('a');
        expect(found('<a href="#">»</a><a id="a" href="#">›</a><a href="#">»</a>', window.nextPage)).to.be('a');
    });

    it('ignores disabled and unrelated links', () => {
        expect(found('<button disabled>Next</button><a href="#" aria-disabled="true">Next</a><a href="#">Nextcloud</a>',
            window.nextPage)).to.be(undefined);
    });
});

describe('looksLikeUrl', () => {
    const looksLikeUrl = window.looksLikeUrl;

    it('returns true for a bare domain', () => {
        expect(looksLikeUrl('example.com')).to.be.ok();
    });

    it('returns true for a domain with a path', () => {
        expect(looksLikeUrl('example.com/path/to/page')).to.be.ok();
    });

    it('returns true for a URL with an explicit scheme', () => {
        expect(looksLikeUrl('https://example.com')).to.be.ok();
    });

    it('returns true for localhost, with or without a port', () => {
        expect(looksLikeUrl('localhost')).to.be.ok();
        expect(looksLikeUrl('localhost:3000')).to.be.ok();
        expect(looksLikeUrl('localhost:3000/admin')).to.be.ok();
    });

    it('returns false for a plain search query', () => {
        expect(looksLikeUrl('best pizza in town')).to.not.be.ok();
    });

    it('returns false for a single word with no dot', () => {
        expect(looksLikeUrl('github')).to.not.be.ok();
    });
});

describe('resolveOmnibarUrl', () => {
    const resolveOmnibarUrl = window.resolveOmnibarUrl;
    const searchEngineUrl = 'https://duckduckgo.com/?q=';

    it('adds https:// to a bare domain', () => {
        expect(resolveOmnibarUrl('example.com', searchEngineUrl)).to.equal('https://example.com');
    });

    it('adds http:// to localhost', () => {
        expect(resolveOmnibarUrl('localhost:3000', searchEngineUrl)).to.equal('http://localhost:3000');
    });

    it('leaves a URL with an explicit scheme untouched', () => {
        expect(resolveOmnibarUrl('http://example.com', searchEngineUrl)).to.equal('http://example.com');
    });

    it('sends a plain query to the configured search engine', () => {
        expect(resolveOmnibarUrl('best pizza in town', searchEngineUrl))
            .to.equal('https://duckduckgo.com/?q=best%20pizza%20in%20town');
    });
});

describe('tab search', () => {
    it('filters the tabs and activates the selected one', () => {
        mockDialogSupport();
        Element.prototype.replaceChildren = function (...children) { this.textContent = ''; this.append(...children); };
        Element.prototype.scrollIntoView = () => {};
        global.extensionCommunicator = window.extensionCommunicatorMock;
        const { requestTabList, requestActivateTab } = window.extensionCommunicatorMock;
        window.activateTabSearchMode();
        expect(requestTabList.mock.calls.length).to.be(1);
        window.onTabListResult([
            { index: 0, title: 'Mail', url: 'https://mail.test/' },
            { index: 1, title: '', url: '' },
            { index: 2, title: 'Issues', url: 'https://git.test/issues' },
            { index: 3, title: 'Merge requests', url: 'https://git.test/merge' },
        ]);
        const input = document.querySelector('.vimariPrompt input');
        const press = key => {
            const event = new Event('keydown', { bubbles: true, cancelable: true });
            event.key = key;
            input.dispatchEvent(event);
        };
        expect(document.querySelectorAll('.vimariPrompt li')[1].textContent).to.be('Untitled tab');
        input.value = 'GIT.test';
        input.dispatchEvent(new Event('input'));
        expect(document.querySelectorAll('.vimariPrompt li').length).to.be(2);
        press('ArrowDown');
        press('Enter');
        expect(requestActivateTab.mock.calls).to.eql([[3]]);
        expect(document.querySelector('.vimariPrompt')).to.be(null);
    });
});

describe('generateHintStrings', () => {
    const generate = window.generateHintStrings;
    const lengths = hints => hints.reduce((all, { length }) => ({ ...all, [length]: (all[length] || 0) + 1 }), {});

    it('gives enough unique hints that are never the start of another one', () => {
        [1, 2, 3, 9, 10, 81, 82, 100, 730].forEach(count => ['ab', 'asdfghjkl'].forEach(characters => {
            const hints = generate(count, characters);
            expect(hints.length).to.be(count);
            expect(new Set(hints).size).to.be(count);
            // When sorted, a hint is directly followed by the ones that start with it.
            hints.sort().forEach((hint, i) => expect(i > 0 && hint.startsWith(hints[i - 1])).to.be(false));
        }));
    });

    it('keeps them as short as possible', () => {
        expect(lengths(generate(9, 'asdfghjkl'))).to.eql({ 1: 9 });
        expect(lengths(generate(12, 'asdfghjkl'))).to.eql({ 1: 8, 2: 4 });
        expect(lengths(generate(100, 'asdfghjkl'))).to.eql({ 2: 78, 3: 22 });
    });
});

describe('counts', () => {
    const { requestTabForward } = window.extensionCommunicatorMock;
    const press = key => {
        const event = new Event('keydown', { bubbles: true, cancelable: true });
        Object.assign(event, { which: key.toUpperCase().charCodeAt(0), key, composedPath: () => [document.body] });
        document.body.dispatchEvent(event);
        return event;
    };

    it('repeat the next action only', () => {
        const now = jest.spyOn(Date, 'now').mockReturnValue(100000);
        global.linkHintsModeActivated = false;
        document.activeElement.blur();
        window.setSettings(require('../Vimari Extension/json/defaultSettings.json'));
        requestTabForward.mockClear();

        expect(press('1').defaultPrevented).to.be(false);
        press('2');
        press('w');
        press('w');
        press('3');
        now.mockReturnValue(103000);
        press('w');
        expect(requestTabForward.mock.calls).to.eql([[12], [1], [1]]);
        now.mockRestore();
    });
});

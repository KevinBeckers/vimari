/*
 * Two Vimium-inspired prompts that Safari's extension API can't fully replicate:
 *
 *  - Tab search (default: shift+t) lists every open tab in the current window, filterable by
 *    title/URL, so you can jump to one without the mouse.
 *  - Quick open (default: shift+o) is a simplified stand-in for Vimium's omnibar. Safari's
 *    extension API exposes no bookmarks/history, so this just opens whatever URL or search query
 *    you type in a new tab, with no suggestions.
 */

const omnibarCss = `
    dialog { width: min(560px, calc(100vw - 48px)); margin-top: 15vh; max-height: 70vh; overflow: hidden; }
    dialog[open] { display: flex; flex-direction: column; }
    input { all: unset; box-sizing: border-box; flex: none; width: 100%; padding: 14px 18px; font-size: 16px; }
    input::placeholder { color: #8e8e93; }
    ul { overflow: auto; list-style: none; border-top: 1px solid #2c2c2e; }
    ul:empty { display: none; }
    li { padding: 8px 18px; cursor: pointer; }
    li[aria-selected="true"] { background: #0a4a8f; }
    li * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    small { display: block; font-size: 11px; color: #a1a1a6; }
`;

// The open tab search: { dialog, input, list, tabs, matches, selected }.
let tabSearch = null;

function openPrompt(placeholder, onConfirm, ...children) {
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
    input.autocomplete = 'off';
    input.spellcheck = false;

    const dialog = buildElement('dialog', input, ...children);
    dialog.setAttribute('aria-label', placeholder);
    input.addEventListener('keydown', event => {
        event.stopPropagation();
        // Enter can also confirm a word in an input method.
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            dialog.close();
            onConfirm();
        }
    });
    openDialog(dialog, 'vimariPrompt', omnibarCss);
    input.focus();
    return { dialog, input };
}

function activateTabSearchMode() {
    const list = document.createElement('ul');
    list.setAttribute('role', 'listbox');
    const { dialog, input } = openPrompt('Search open tabs', activateSelectedTab, list);
    const search = tabSearch = { dialog, input, list, tabs: [], matches: [], selected: 0 };

    input.addEventListener('input', filterTabs);
    input.addEventListener('keydown', event => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step && search.matches.length) {
            event.preventDefault();
            search.selected = (search.selected + step + search.matches.length) % search.matches.length;
            renderTabs();
        }
    });
    extensionCommunicator.requestTabList();
}

// Called from injected.js's messageHandler when the "tabListResult" message arrives.
function onTabListResult(tabs) {
    if (tabSearch) {
        tabSearch.tabs = tabs;
        filterTabs();
    }
}

function filterTabs() {
    const query = tabSearch.input.value.toLowerCase().trim();
    tabSearch.matches = tabSearch.tabs.filter(({ title, url }) => `${title} ${url}`.toLowerCase().includes(query));
    tabSearch.selected = 0;
    renderTabs();
}

function renderTabs() {
    const { list, matches, selected } = tabSearch;
    list.replaceChildren(...matches.map((tab, i) => {
        const item = buildElement('li', buildElement('div', tab.title || tab.url || 'Untitled tab'), buildElement('small', tab.url));
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', i === selected);
        item.addEventListener('click', () => {
            tabSearch.selected = i;
            tabSearch.dialog.close();
            activateSelectedTab();
        });
        return item;
    }));
    if (list.children[selected]) {
        list.children[selected].scrollIntoView({ block: 'nearest' });
    }
}

function activateSelectedTab() {
    const tab = tabSearch.matches[tabSearch.selected];
    if (tab) {
        extensionCommunicator.requestActivateTab(tab.index);
    }
}

function activateOpenUrlPromptMode() {
    const { input } = openPrompt('Enter a URL or search', () => {
        const query = input.value.trim();
        if (query) {
            window.open(resolveOmnibarUrl(query, settings.searchEngineUrl));
        }
    });
}

/*
 * Turns whatever the user typed into a URL to navigate to: as-is if it already looks like a URL
 * (adding a scheme if one is missing), otherwise as a query against searchEngineUrl.
 */
function resolveOmnibarUrl(input, searchEngineUrl) {
    if (!looksLikeUrl(input)) {
        return searchEngineUrl + encodeURIComponent(input);
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
        return input;
    }
    // Development servers rarely use https.
    return (/^localhost\b/i.test(input) ? 'http://' : 'https://') + input;
}

function looksLikeUrl(input) {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return true;
    if (/\s/.test(input)) return false;
    if (/^localhost(:\d+)?(\/.*)?$/i.test(input)) return true;
    return /^[^\s]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(input);
}

// Export to make it testable
window.looksLikeUrl = looksLikeUrl;
window.resolveOmnibarUrl = resolveOmnibarUrl;
window.activateTabSearchMode = activateTabSearchMode;
window.onTabListResult = onTabListResult;

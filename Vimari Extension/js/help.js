/*
 * The dialog listing all keyboard shortcuts.
 * Assumes global variable: settings.
 */

// Columns of sections, each action is listed with the keys from the settings.
const helpColumns = [
    [
        ['Scroll', {
            scrollDown: 'Down',
            scrollUp: 'Up',
            scrollLeft: 'Left',
            scrollRight: 'Right',
            scrollDownHalfPage: 'Half page down',
            scrollUpHalfPage: 'Half page up',
            goToPageTop: 'Top',
            goToPageBottom: 'Bottom',
        }],
    ],
    [
        ['Links and page', {
            hintToggle: 'Open link',
            newTabHintToggle: 'Open link in new tab',
            copyLinkUrl: 'Copy link URL',
            copyUrl: 'Copy page URL',
            goToPreviousPage: 'Previous page',
            goToNextPage: 'Next page',
            goToFirstInput: 'Focus first input',
            reload: 'Reload',
        }],
        ['Find', {
            find: 'Find in page',
            findNext: 'Next match',
            findPrevious: 'Previous match',
        }],
    ],
    [
        ['Tabs', {
            openTab: 'New tab',
            duplicateTab: 'Duplicate tab',
            closeTab: 'Close tab',
            tabForward: 'Next tab',
            tabBack: 'Previous tab',
        }],
        ['History', {
            goBack: 'Back',
            goForward: 'Forward',
        }],
        ['Vimari', {
            showHelp: 'Show or hide this list',
        }],
    ],
];

const helpCss = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    dialog { width: min(860px, calc(100vw - 48px)); max-width: none; max-height: calc(100vh - 48px);
        margin: auto; overflow: auto; background: #1c1c1e; border: 1px solid #38383a; border-radius: 12px;
        box-shadow: 0 24px 64px rgb(0 0 0 / .5); outline: none;
        font: 13px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; color: #e8e8ea; }
    dialog::backdrop { background: rgb(0 0 0 / .55); }
    header { display: flex; justify-content: space-between; align-items: center;
        padding: 16px 24px; border-bottom: 1px solid #2c2c2e; }
    h2 { font-size: 15px; font-weight: 600; }
    button { all: unset; cursor: pointer; color: #98989d; }
    button:hover { color: #fff; }
    button:focus-visible { outline: 2px solid #0a84ff; outline-offset: 4px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 24px; padding: 20px 24px 24px; }
    section + section { margin-top: 20px; }
    h3 { margin-bottom: 8px; font-size: 11px; font-weight: 600; letter-spacing: .06em;
        text-transform: uppercase; color: #8e8e93; }
    dl > div { display: flex; align-items: center; min-height: 26px; }
    dt { flex: none; min-width: 76px; margin-right: 12px; display: flex; align-items: center; gap: 3px; }
    kbd { min-width: 20px; padding: 1px 6px; text-align: center; white-space: nowrap;
        font: 12px/18px ui-monospace, Menlo, monospace; background: #2c2c2e;
        border: 1px solid #48484a; border-bottom-width: 2px; border-radius: 5px; }
    i { font-style: normal; color: #8e8e93; font-size: 11px; }
    .wide dt { min-width: 118px; margin-right: 8px; gap: 2px; }
`;

let helpHost = null;

function helpElement(tag, ...children) {
    const element = document.createElement(tag);
    element.append(...children);
    return element;
}

// Turns a binding such as "g g" or "shift+g" into key caps.
function helpKeys(binding) {
    return binding.split(' ').flatMap(combo => {
        const keys = combo.split(/\+(?=.)/);
        return keys.map(key => helpElement('kbd', keys.includes('shift') && key.length === 1 ? key.toUpperCase() : key));
    });
}

function helpRow(bindings, description) {
    const keys = bindings.flatMap((binding, i) => i ? [helpElement('i', 'or'), ...helpKeys(binding)] : helpKeys(binding));
    return helpElement('div', helpElement('dt', ...keys), helpElement('dd', description));
}

function helpSection([title, actions]) {
    const rows = Object.entries(actions)
        .map(([action, description]) => [[].concat(getKeyCode(action)).filter(Boolean), description])
        .filter(([bindings]) => bindings.length)
        .map(([bindings, description]) => helpRow(bindings, description));
    if (title === 'Vimari') {
        // These are not configurable.
        rows.push(helpRow(['i'], 'Insert mode'), helpRow(['esc', 'ctrl+['], 'Normal mode'));
    }
    const section = helpElement('section', helpElement('h3', title), helpElement('dl', ...rows));
    section.className = title === 'Vimari' ? 'wide' : '';
    return rows.length ? [section] : [];
}

function toggleHelp() {
    if (helpHost) {
        helpHost.shadowRoot.querySelector('dialog').close();
        return;
    }

    const close = helpElement('button', 'Close ', ...helpKeys([].concat(getKeyCode('showHelp'))[0]));
    const grid = helpElement('div', ...helpColumns.map(column => helpElement('div', ...column.flatMap(helpSection))));
    grid.className = 'grid';
    const dialog = helpElement('dialog', helpElement('header', helpElement('h2', 'Vimari shortcuts'), close), grid);
    dialog.setAttribute('aria-label', 'Vimari shortcuts');
    // Focus the dialog itself, so no button looks selected.
    dialog.tabIndex = -1;
    dialog.autofocus = true;
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        helpHost.remove();
        helpHost = null;
    });

    // The shadow root keeps the website's styles out, a constructed style sheet is not blocked by its CSP.
    helpHost = document.createElement('div');
    helpHost.className = 'vimariHelp';
    const root = helpHost.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(helpCss);
    root.adoptedStyleSheets = [sheet];
    root.append(dialog);
    document.body.appendChild(helpHost);
    dialog.showModal();
}

// Export to make it testable
window.toggleHelp = toggleHelp;

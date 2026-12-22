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
            tabSearch: 'Search tabs',
            openUrlPrompt: 'Open URL or search',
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
    dialog { width: min(860px, calc(100vw - 48px)); }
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

let helpDialog = null;

// Turns a binding such as "g g" or "shift+g" into key caps.
function helpKeys(binding) {
    return binding.split(' ').flatMap(combo => {
        const keys = combo.split(/\+(?=.)/);
        return keys.map(key => buildElement('kbd', keys.includes('shift') && key.length === 1 ? key.toUpperCase() : key));
    });
}

function helpRow(bindings, description) {
    const keys = bindings.flatMap((binding, i) => i ? [buildElement('i', 'or'), ...helpKeys(binding)] : helpKeys(binding));
    return buildElement('div', buildElement('dt', ...keys), buildElement('dd', description));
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
    const section = buildElement('section', buildElement('h3', title), buildElement('dl', ...rows));
    section.className = title === 'Vimari' ? 'wide' : '';
    return rows.length ? [section] : [];
}

function toggleHelp() {
    if (helpDialog) {
        helpDialog.close();
        return;
    }

    const close = buildElement('button', 'Close ', ...helpKeys([].concat(getKeyCode('showHelp'))[0]));
    const grid = buildElement('div', ...helpColumns.map(column => buildElement('div', ...column.flatMap(helpSection))));
    grid.className = 'grid';
    const dialog = buildElement('dialog', buildElement('header', buildElement('h2', 'Vimari shortcuts'), close), grid);
    dialog.setAttribute('aria-label', 'Vimari shortcuts');
    // Focus the dialog itself, so no button looks selected.
    dialog.tabIndex = -1;
    dialog.autofocus = true;
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { helpDialog = null; });
    helpDialog = dialog;
    openDialog(dialog, 'vimariHelp', helpCss);
}

// Export to make it testable
window.toggleHelp = toggleHelp;

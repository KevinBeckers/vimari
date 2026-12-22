/*
 * Shared by the shortcut list and the tab search.
 */

const dialogCss = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    dialog { max-width: none; max-height: calc(100vh - 48px); margin: auto; overflow: auto;
        background: #1c1c1e; border: 1px solid #38383a; border-radius: 12px;
        box-shadow: 0 24px 64px rgb(0 0 0 / .5); outline: none;
        font: 13px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; color: #e8e8ea; }
    dialog::backdrop { background: rgb(0 0 0 / .55); }
`;

function buildElement(tag, ...children) {
    const element = document.createElement(tag);
    element.append(...children);
    return element;
}

// Shows a <dialog> that the website's styles can not reach, it is removed again when it closes.
function openDialog(dialog, className, css) {
    const host = document.createElement('div');
    host.className = className;
    const root = host.attachShadow({ mode: 'open' });
    // A constructed style sheet is not blocked by the website's CSP.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(dialogCss + css);
    root.adoptedStyleSheets = [sheet];
    root.append(dialog);
    dialog.addEventListener('close', () => host.remove());
    document.body.appendChild(host);
    dialog.showModal();
}

// Export to make it testable
window.buildElement = buildElement;
window.openDialog = openDialog;

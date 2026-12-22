/*
 * Find in page. The browser does the searching and selects the match.
 */

let findQuery = '';

function openFindBar() {
    const input = document.createElement('input');
    input.className = 'vimariFind';
    input.type = 'text';
    input.placeholder = 'Find in page';
    input.setAttribute('aria-label', 'Find in page');
    input.autocomplete = 'off';
    input.spellcheck = false;

    input.addEventListener('keydown', event => {
        event.stopPropagation();
        // Enter can also confirm a word in an input method.
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            findQuery = input.value;
            input.blur();
            findNext(false);
        }
    });
    // Escape blurs the active element, see enterNormalMode.
    input.addEventListener('blur', () => input.remove());

    document.body.appendChild(input);
    input.focus();
}

function findNext(backwards) {
    if (!findQuery) {
        return;
    }
    // Arguments: text, case sensitive, backwards, wrap around.
    if (!window.find(findQuery, false, backwards, true)) {
        HUD.showForDuration('No matches', hudDuration);
    }
}

// Export to make it testable
window.openFindBar = openFindBar;
window.findNext = findNext;

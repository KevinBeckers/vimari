/*
 * Find in page. The browser does the searching and selects the match.
 */

let findQuery = '';

function openFindBar() {
    const selection = window.getSelection();
    const start = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    const scroll = [window.scrollX, window.scrollY];
    let match = null;

    const input = document.createElement('input');
    input.className = 'vimariFind';
    input.type = 'text';
    input.placeholder = lastFindQuery() || 'Find in page';
    input.setAttribute('aria-label', 'Find in page');
    input.autocomplete = 'off';
    input.spellcheck = false;

    const close = () => {
        window.removeEventListener('keydown', cancel, true);
        input.remove();
        highlightMatch(null);
    };

    // On the window, because the escape binding on the document takes the focus away first.
    const cancel = event => {
        if (event.key === 'Escape' || (event.ctrlKey && event.key === '[')) {
            event.preventDefault();
            event.stopPropagation();
            close();
            window.scrollTo(...scroll);
        }
    };
    window.addEventListener('keydown', cancel, true);

    input.addEventListener('input', event => {
        if (event.isComposing) {
            return;
        }
        // Every change searches from where the search started, so refining the query stays at the same match.
        selection.removeAllRanges();
        if (start) {
            selection.addRange(start.cloneRange());
            selection.collapseToStart();
        }
        // Hidden while searching, or the text in the input itself is found.
        input.style.display = 'none';
        const found = input.value !== '' && window.find(input.value, false, false, true);
        match = found ? selection.getRangeAt(0).cloneRange() : null;
        input.style.display = '';
        input.focus({ preventScroll: true });

        // The selection is back in the input now, so the match needs its own highlight.
        highlightMatch(match);
        input.setAttribute('aria-invalid', input.value !== '' && !found);
        if (!found) {
            window.scrollTo(...scroll);
        }
    });

    input.addEventListener('keydown', event => {
        event.stopPropagation();
        // Enter can also confirm a word in an input method.
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            close();
            if (match) {
                rememberFindQuery(input.value);
                selection.removeAllRanges();
                selection.addRange(match);
            } else if (input.value) {
                HUD.showForDuration('No matches', hudDuration);
            } else {
                findNext(false);
            }
        }
    });

    // Searching takes the focus away for a moment, only close when it does not come back.
    input.addEventListener('blur', () => setTimeout(() => {
        if (document.activeElement !== input) {
            close();
        }
    }, 0));

    document.body.appendChild(input);
    input.focus();
}

function highlightMatch(range) {
    if (!CSS.highlights) {
        return;
    }
    if (range) {
        CSS.highlights.set('vimari-find', new Highlight(range));
    } else {
        CSS.highlights.delete('vimari-find');
    }
}

function rememberFindQuery(query) {
    findQuery = query;
    extensionCommunicator.requestRememberFind(query);
}

// The extension passes on the last query of the previous page.
function lastFindQuery() {
    return findQuery || settings.findQuery;
}

function findNext(backwards, count = 1) {
    const query = lastFindQuery();
    // Arguments: text, case sensitive, backwards, wrap around.
    for (let i = 0; query && i < count; i++) {
        if (!window.find(query, false, backwards, true)) {
            HUD.showForDuration('No matches', hudDuration);
            return;
        }
    }
}

// Export to make it testable
window.openFindBar = openFindBar;
window.findNext = findNext;

<img align="left" width=160 style="padding: 10px" src="assets/logo.svg"></img>

## Vimari Plus
_Keyboard Shortcuts extension for Safari_

Vimari Plus is a Safari extension that provides vim style keyboard based navigation.
This lets you control Safari from your keyboard instead of having to use your mouse to open links, scroll, etc.

**This is a maintained fork of [televator-apps/vimari](https://github.com/televator-apps/vimari)**, which
has had no changes since April 2021. Vimari was created by Guy Halford-Thompson and developed by
[many contributors](https://github.com/televator-apps/vimari/graphs/contributors). Its code is heavily based
on [Vimium](https://github.com/philc/vimium), an extension for Chrome and Firefox with much more extensive features.

<img src="assets/screenshot.png"></img>

## What this fork changes

**New**
- A toolbar menu to turn Vimari on or off, everywhere or for the current site, without reloading pages
- A toolbar icon that shows the mode: orange while typing goes to the website, gray and struck through where Vimari is off
- <kbd>?</kbd> lists all keyboard shortcuts, with your own bindings
- <kbd>/</kbd> finds in the page while you type, <kbd>n</kbd> and <kbd>N</kbd> go through the matches, also on the next page
- <kbd>T</kbd> searches your open tabs and <kbd>O</kbd> opens a URL or search query, by [Bakhtarian](https://github.com/Bakhtarian) ([#307](https://github.com/televator-apps/vimari/pull/307))
- <kbd>y y</kbd> copies the page URL and <kbd>y f</kbd> a link URL
- <kbd>[ [</kbd> and <kbd>] ]</kbd> go to the previous and next page of paginated sites
- A number repeats a shortcut, such as <kbd>5</kbd><kbd>j</kbd>
- Link hints are as short as possible, instead of all as long as the longest one

**Fixed**
- Typing in fields of web components and rich text editors no longer triggers shortcuts
- The <kbd>i</kbd> that enters insert mode no longer reaches the website
- Small and rounded buttons get link hints
- Opening a button in a new tab no longer crashes the extension
- One action missing from the settings file no longer breaks all shortcuts
- The project builds with current versions of Xcode, and needs macOS 12 or later

See the [changelog](CHANGELOG.md) for the details.

## Installation

Vimari Plus needs macOS 12 or later. The version in the Mac App Store and the releases of the original project do not have
the changes above.

1. Download the zip of the [latest release](https://github.com/KevinBeckers/vimari/releases/latest) and unzip it
2. Move Vimari Plus to your `/Applications` folder and open it
3. Turn on Vimari Plus in Safari under _Settings > Extensions_, and turn off the original version if you have it
4. Reload the pages you had open

### Build it yourself

You need [Xcode](https://apps.apple.com/app/xcode/id497799835).

1. Clone this repository and open `Vimari.xcodeproj` in Xcode
2. Select your own team under _Signing & Capabilities_, for both the Vimari and the Vimari Extension target.
   Replace the bundle identifier `nl.thecodelab.vimari` by one of your own in both, the one of the extension has to end
   in `.SafariExtension`
3. Run the project (<kbd>⌘</kbd><kbd>R</kbd>)
4. Turn it on in Safari, as above

## Usage

### Settings
Click the Vimari icon in the toolbar and choose _Edit Settings…_ to open the configuration file. Reload
a page after saving to use your changes there.

**Modifier** - Modifier key to hold down with your action key. If
you leave it blank you don't need to hold down anything (default
setting).

**Excluded URLs** - Comma separated list of website URLs you don't want
to use vimari with. To exclude GitHub for example, provide the value
`github.com` or `http://github.com`. It's smart and should handle all
possible domain cases.

**Link Hint Characters** - Allowed characters to be used when generating
link shortcuts.

**Extra detection by cursor style** - Detect clickable links by looking
for HTML elements having cursor style set to "pointer".

**Scroll Size** - How much each scroll will move on the page.

`Vimari v2.1+`

**Smooth Scroll** - Scroll smoothly through the page.

 **Normal vs Insert mode** - Isolate website keybindings from the
Vimari keybindings. In normal mode you can use the Vimari keybindings
while in insert mode you can use the websites own keybindings.

**Transparent Bindings** - Full keybinding isolation might not
be your style, instead the transparent bindings setting (when enabled)
allows you to use all **non-Vimari-bound** keys to interact with the web
page as if you were in insert mode.

**Multiple Bindings** - You can bind multiple keybindings to a Vimari
action. This is done by specifying an array of bindings in the 
configuration file, like so: `"goToPageTop": ["g g", "shift+k"]`.

**Removing a Binding** - Bind an action to an empty string to turn it off,
actions missing from the configuration file use their default binding.
**Search Engine URL** - The search engine used by <kbd>⇧</kbd><kbd>o</kbd> (`searchEngineUrl`
in the configuration file) when what you type isn't a URL. Defaults to DuckDuckGo. Note that
<kbd>⇧</kbd><kbd>o</kbd> is a simplified stand-in for Vimium's omnibar: Safari's extension API
doesn't expose bookmarks or history, so it just opens whatever URL or search query you type in a
new tab, with no suggestions.


### Keyboard Bindings

These bindings are the ones set by default, however you are able to change them in the settings.

Type a number first to repeat scrolling, going through matches, history or tabs. For example, `5j` scrolls
down five times and `3w` goes three tabs forward.

#### In-page navigation
    f       Toggle links
    F       Toggle links (open link in new tab)
    k       Scroll up
    j       Scroll down
    h       Scroll left
    l       Scroll right
    u       Scroll up half page
    d       Scroll down half page
    g g     Go to top of page
    G       Go to bottom of page
    g i     Go to first input
    /       Find in page
    n       Next match
    N       Previous match
    [ [     Previous page of a paginated site
    ] ]     Next page of a paginated site
    y y     Copy the page URL
    y f     Copy a link URL

#### Page/Tab navigation
    H       History back
    L       History forward
    r       Reload
    w       Next tab
    q       Previous tab
    x       Close current tab
    t       Open new tab
    y t     Duplicate current tab
    T       Search open tabs
    O       Open a URL or search query in a new tab

`Vimari v2.1+`

#### Vimari Modes
    ?       Show all keyboard shortcuts
    i       Enter insert mode
    ESC     Enter normal mode
    CTRL+[  Enter normal mode
    
### Tips & Tricks

Vimari is built as a Safari Extension, this poses some limits on what is possible through the extension. However default Safari shortcuts can help you keep your hands at the keyboard. Some helpful ones are listed here:

- **Focus URL Bar** <kbd>⌘</kbd><kbd>l</kbd> - This is a feature not available in Vimari, it is also helpful where extensions are not loaded (for example on `topsites://`). By focusing the URL Bar you can go to a website where the extension is loaded.

- **Reader mode** <kbd>⇧</kbd><kbd>⌘</kbd><kbd>R</kbd> - Currently Vimari does not support entering Reader mode (due to API limitations), also navigation inside reader mode (for example using <kbd>j</kbd> or <kbd>k</kbd>) is not supported.

- **Re-open last closed tab** <kbd>⇧</kbd><kbd>⌘</kbd><kbd>T</kbd> - Allows you to reopen a recently closed tab.

## License

MIT, the same as the original project. Copyright (C) 2011 Guy Halford-Thompson. See [LICENSE](LICENSE) for details.

# Word Highlighter for Firefox

**English** | [Русский](README.ru.md)

Keep a list of words in the sidebar and see all of them highlighted on every page. Like Ctrl+F, but for a whole group of words at once, with your own notes.


## Features

- Search for many words or phrases at the same time
- A note for each word, shown when you hover over a match
- A highlight color for each word
- Partial or exact (whole-word) matching, case-insensitive
- Match counters and previous/next navigation, per word and for the whole list
- Also highlights content that pages load later
- Interface in English, Russian, German, Spanish, French, Chinese and Japanese
- Light and dark theme

## Installation

Requires Firefox 106 or newer.

1. Download this repository (**Code → Download ZIP**) and unpack it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select `manifest.json`.
4. Reload the tabs that were already open.

A temporary add-on is removed when Firefox restarts, and its word list may be lost. For a permanent install, get the add-on signed at [addons.mozilla.org](https://addons.mozilla.org/developers/) (self-distribution is enough).

## Usage

Click the extension button to open the sidebar, add a word and, optionally, a note. Use ↑ ↓ to jump between matches. For Chinese and Japanese choose **Partial**, because words are not separated by spaces.

## Limitations

- Does not work on `about:` pages, addons.mozilla.org or in the built-in PDF viewer.
- A word split by formatting tags (for example, half of it in bold) is not found.

## Privacy

Your word list is stored locally in the browser. The extension sends nothing over the network.

## Adding a language

Copy `_locales/en/messages.json` to `_locales/<code>/`, translate the `message` values and add an `<option>` to the language list in `sidebar.html`.

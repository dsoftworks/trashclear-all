# TrashClear All

**One button. Every trash folder. Empty.**

TrashClear All is a Thunderbird add-on that empties the Trash folder of *all* configured mail accounts in a single step, instead of clicking through each account one by one.

> **Status:** early development — there is no installable release yet.

## The problem

Thunderbird's built-in "Empty Trash" only works per account. Anyone running several mail accounts has to repeat the same three clicks for every single one of them. TrashClear All collapses that into one action and reports what happened.

## Planned features

- Empty the Trash folder of every configured account from a single toolbar button
- Per-account result summary (messages removed, folders skipped, errors)
- Works with IMAP accounts as well as local folders
- No tracking, no network access beyond your own mail servers

## Requirements

- Thunderbird 128 or newer (MailExtensions API)

## Installation

Not available yet. Once released, the add-on will be published on [addons.thunderbird.net](https://addons.thunderbird.net/).

## Development

The add-on is a standard MailExtensions (WebExtension) project:

```
manifest.json      add-on manifest and permissions
background.js      message/folder API logic
popup/             toolbar button UI
icons/             add-on icons
```

Load it temporarily for testing: *Tools → Developer Tools → Debug Add-ons → Load Temporary Add-on* and select `manifest.json`.

Build an XPI without any Node.js tooling:

```bash
zip -r trashclear-all.xpi . \
  -x ".git/*" "*.xpi" "*.zip" "web-ext-artifacts/*" "dist/*" "node_modules/*" ".gitignore"
```

Optionally, `web-ext lint` and `web-ext run` can be used for validation and live testing.

## License

Mozilla Public License 2.0 — see [LICENSE](LICENSE).

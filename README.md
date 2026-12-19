<div align="center">

<img src="icons/icon128.png" alt="Refined WhatsApp™ Web icon" width="96" height="96">

# Refined WhatsApp™ Web

**Native-feeling layout, privacy, and keyboard controls for WhatsApp Web.**

[![Version](https://img.shields.io/badge/version-1.1.1-00a884)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/manifest-v3-blue)](manifest.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![No tracking](https://img.shields.io/badge/tracking-none-lightgrey)](#privacy-by-design)

<img src="store/assets/screenshot-1-layout-1280x800.png" alt="WhatsApp Web with the Refined settings drawer open" width="720">

</div>

Refined WhatsApp™ Web is a focused Chrome extension that makes WhatsApp Web
calmer and more private — without making it feel like a different app. Every
control follows WhatsApp's own colors, spacing, shapes, and interaction
patterns, in both light and dark themes.

It is an independent project and is not affiliated with, endorsed by, or
sponsored by WhatsApp or Meta. WhatsApp is a trademark of WhatsApp LLC.

## Demo

See the settings drawer, sidebar chat folders, resizable chat panel, and
privacy controls in action. The preview runs at 3× speed; the full recording
is about one minute long.

[![Animated walkthrough of Refined WhatsApp Web's layout and privacy controls](store/assets/WA-org-preview.gif)](https://www.youtube.com/watch?v=oubtNCym0eQ)

[Watch the full demo on YouTube](https://www.youtube.com/watch?v=oubtNCym0eQ).

## Features

### Layout

- **Chat folders where you want them** — keep WhatsApp's filter tabs where
  they are, or mirror them into the existing navigation sidebar with unread
  badges and WhatsApp-style tooltips.
- **Resizable chat panel** — drag its edge, use arrow keys on the handle, or
  set an exact width that is remembered between sessions.
- **A quieter interface** — hide message previews, the notification prompt,
  Meta AI, or Channels.

### Chat tools

- **Unlimited pins** — pin any chat from the button that appears on its row,
  as many as you like, in a Pinned shelf above the chat list. Drag rows (or
  press Alt+↑/↓) to put them in your own order; unread counts stay live.
- **Chat reminders** — *Remind me* on any chat: in 1 hour, in 3 hours,
  tomorrow at 09:00, or a custom time. Snoozed chats wait in their own list
  and come back when due, with a toolbar badge and, if you allow it, a system
  notification that opens the chat.
- **Command palette** — `⌘K` / `Ctrl+K` jumps to any chat or folder and runs
  Refined's commands (pin, remind, privacy, next unread). Add Shift for
  WhatsApp's own search.
- **Mentions** — chats that @mention you gather in one list; *Scan all chats*
  walks your unread chats for any you have not seen yet.
- **WhatsApp Business** — business labels appear in the folder rail in their
  own colours.

Everything is on by default and can be turned off under **Tools** in the
settings drawer. Pins, reminders and mentions are stored on this device only.

### Privacy

- **Privacy blur** — blur chat previews, opened messages, images, video and
  GIFs, names, and profile photos, with adjustable strength.
- **Reveal on hover** — temporarily show only the content you point at.
- **View statuses privately** — look at a status on WhatsApp Web without its
  owner seeing that you did; it stays unviewed until you open it on your
  phone. Off by default; replies and likes still show.
- **One-key toggle** — flip privacy mode with a keyboard shortcut when someone
  walks by.

### Shortcuts

Platform-aware shortcuts that show the right keys for macOS, Windows, and
Linux. On Windows and Linux, WhatsApp already uses Ctrl+Alt for its own
shortcuts, so Refined only takes the Ctrl+Alt keys WhatsApp leaves free:

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Focus search | `⌥⌘K` | `Ctrl+Alt+K` |
| New chat | `⌥⌘N` | `Ctrl+Alt+N` (WhatsApp's own) |
| Previous / next folder | `⌥⌘←` / `⌥⌘→` | `Ctrl+Alt+←` / `Ctrl+Alt+→` |
| Toggle privacy mode | `⌥⌘P` | `Alt+Shift+P` |
| Open Refined settings | `⌥⌘,` | `Alt+Shift+,` |

Everything is configured from a settings drawer inside WhatsApp Web that
follows the host app's design, plus a toolbar popup to pause or resume the
extension. The interface is available in 19 languages: it follows your
browser's UI language automatically, or you can pick one manually from the
Language setting on the Layout tab.

<div align="center">
<img src="store/assets/screenshot-2-privacy-1280x800.png" alt="Privacy blur settings" width="720">
</div>

## Privacy by design

Refined WhatsApp™ Web has **no analytics, ads, or network requests**, and
never transmits anything it reads. The extension reads only the visible
WhatsApp Web interface needed to apply the features you select. It keeps your
preferences, and the names of chats you pin, set reminders on, recently open
or were @mentioned in, in local extension storage (`chrome.storage.local`) on
this device only; profile photos are never stored.

Permissions: `storage` for the above, `alarms` to wake reminders when they are
due, and `notifications` only if you turn on reminder notifications (it is
requested at that moment and optional).

The full [privacy policy](store/privacy-policy.md) is in this repository.

## Install

### From the Chrome Web Store

Coming soon.

### From a tagged release

Every version tag has a packaged ZIP and SHA-256 checksum on the
[GitHub Releases page](https://github.com/Rami-0/whatsapp-refined/releases).
Download and extract the ZIP, enable **Developer mode** at
`chrome://extensions`, then choose **Load unpacked** and select the extracted
folder.

### From source

1. Clone or download this repository.
2. Run `npm run package` to produce a minimal build (~120 KB) in
   the ignored `dist/unpacked/` directory — only the manifest, icons, popup,
   and scripts, none of the docs or store assets.
3. Open `chrome://extensions` in Chrome (or any Chromium browser).
4. Enable **Developer mode**.
5. Choose **Load unpacked** and select the `dist/unpacked` folder.
6. Open or refresh [WhatsApp Web](https://web.whatsapp.com/).

For development you can load the repository root directly instead — just be
aware Chrome then counts everything in the folder (docs, store assets, and
`node_modules` if present) toward the extension's reported size.

Click the Refined toolbar icon to pause or resume it. Open the full settings
drawer from the Settings button added to WhatsApp Web's navigation sidebar.

## Development

There are no runtime dependencies and no build step — the repository root
loads directly as an unpacked extension.

```sh
npm test        # unit tests for the parsing/normalization logic (Node ≥ 18)
npm run package # build a local ZIP and unpacked extension in ignored dist/
```

Release archives are never committed to the repository. Pushing a SemVer tag
such as `1.1.0` runs the tests, verifies that the tag matches both version
files and the changelog, builds the archive, and publishes it with a checksum
as a GitHub Release asset.

Open [`demo/index.html`](demo/index.html) in a browser for a self-contained
mock of WhatsApp Web's DOM that runs the real content script — useful for
iterating on styles without a WhatsApp account. Store copy, the privacy
policy, brand guidance, and promotional assets live in [`store/`](store/).

### Project layout

```
manifest.json      Manifest V3 definition
_locales/          Translations (Chrome i18n messages, English source)
src/               Content script, stylesheet, settings, shared utils
popup/             Settings drawer UI and toolbar popup
icons/             Extension mark (PNG sizes)
demo/              Offline mock of WhatsApp Web for development
store/             Chrome Web Store listing, privacy policy, brand guide, assets
tests/             Node test-runner unit tests
```

### How it stays stable

WhatsApp Web's generated class names change constantly, so the extension
avoids them. It targets stable IDs (`#side`, `#pane-side`), ARIA roles and
labels, `data-testid` attributes, and known layout regions, and it styles its
own UI with `--wr-*` design tokens that defer to WhatsApp's theme variables
where they exist.

## Contributing

Bug reports and pull requests are welcome — see
[CONTRIBUTING.md](CONTRIBUTING.md). Selector breakage reports after WhatsApp
Web updates are especially helpful.

## License

[MIT](LICENSE) © 2026 Rami-0.

Refined WhatsApp™ Web is an independent project and is not affiliated with,
endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of
WhatsApp LLC.

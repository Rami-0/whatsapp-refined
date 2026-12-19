# Changelog

All notable changes to Refined WhatsApp™ Web are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.6.0] — 2026-12-19

### Added

- **View statuses privately.** A new switch under Settings → Privacy, on by
  default, also for existing users: statuses opened on WhatsApp Web are not reported to their owner,
  and stay unviewed in your own list until you open them on your phone.
  Replies and likes still reach the owner, and chat read receipts are
  unchanged. A hidden-eye icon on each status shows it is working. If a
  WhatsApp update ever stops this from working, Refined shows a warning on
  the page instead of failing silently.

### Changed

- **Translations rewritten.** The text in all 18 other languages was reviewed
  and reworded to read naturally, with one form of address and one term per
  concept in each language.

## [1.5.3] — 2026-12-12

### Fixed

- **Pinned contacts no longer flash as phone numbers when WhatsApp loads.**
  Until the phone's contact names sync, WhatsApp briefly titles saved
  contacts by their number; Refined took that for a rename and showed (and
  stored) the number for a few seconds. A pin's name now never changes into
  a bare phone number.

## [1.5.2] — 2026-12-08

### Fixed

- **Renaming a contact or group no longer loses its pin or reminder.** WhatsApp's
  chat list shows only a chat's name, so Refined used to remember chats by
  name. Pins and reminders are now linked to the chat's permanent id, read
  from WhatsApp's own chat data on the page, and their names follow the
  chat's. Existing pins and reminders are linked automatically.
- **Opening a pinned or snoozed chat no longer flashes WhatsApp's search.**
  WhatsApp only draws the rows near the top of the chat list, so a chat
  further down used to be opened by typing its name into search, which
  swapped the side panel into search mode for half a second. Linked chats
  now open directly by id, archived ones included. If WhatsApp's internals
  change, Refined falls back to finding the chat by scrolling the list
  behind a still copy of it, and only then to search.

### Privacy

- The new chat link reads WhatsApp's chat ids and names inside the page.
  Like everything else in Refined, they stay in this browser.

## [1.5.1] — 2026-11-28

### Fixed

- **The shelf no longer flickers when Search messages is open.** That drawer
  has a list of its own, and the Pinned / Snoozed / Mentions shelf kept
  jumping between it and the chat list. The shelf now stays above the chat
  list on the left.

## [1.5.0] — 2026-11-23

### Added

- **Your own reminder times.** Settings → Tools → Reminder times lists the
  times *Remind me* offers. Add any number of minutes, hours, days or weeks
  (up to a year), or Tomorrow 9:00, and remove any of them, the defaults
  included. Up to five are kept; labels come from `Intl.RelativeTimeFormat`,
  so a custom time reads naturally in every language.
- **Due reminders on the page.** A reminder that comes due while WhatsApp is
  open shows a card with Open chat, Snooze 1 hour and Done. It does not
  depend on system notifications.
- **Test notifications.** With Reminder notifications on, a Send test button
  checks the whole path and, when nothing shows, says where the operating
  system hides notifications (macOS: System Settings → Notifications).
- **Release notes in settings.** Settings → Release notes lists what changed
  in every version.
- **Restore after reset.** Reset keeps the settings it replaced; a Restore
  row brings them back in one click. Resetting settings that already match
  the defaults keeps the earlier backup.

### Changed

- System notifications for reminders stay on screen until acted on and carry
  Open chat and Snooze 1 hour buttons. Reminders that fell due while Chrome
  was closed alert once when it starts again; each reminder alerts once.
- The command palette is part of Refined shortcuts: the separate switch is
  gone, and the Shortcuts tab lists Cmd/Ctrl+K and Shift+Cmd/Ctrl+K for
  WhatsApp's own search.

## [1.4.0] — 2026-11-23

### Added

- **Unlimited pins.** A pin button on every chat row adds it to a Pinned
  shelf above the chat list, with no limit. Drag rows, or press Alt+Up/Down,
  to set their order; unread counts and the muted marker follow WhatsApp's.
  WhatsApp's chat list is virtualised (about 24 of several hundred chats
  exist at a time) and positioned by its own code, so the shelf draws its own
  rows and opens chats by name rather than moving WhatsApp's.
- **Chat reminders and a Snoozed list.** *Remind me* on any chat, with the
  presets In 1 hour, In 3 hours, Tomorrow 09:00, or a custom time. Reminders
  use `chrome.alarms` (rebuilt from storage on every start and update), mark
  the chat due in the shelf, count on the toolbar icon, and, when the user
  turns on **Reminder notifications**, show a system notification that opens
  the chat. Notifications are an optional permission requested from that
  switch, so the update does not disable Refined for anyone.
- **Command palette on Cmd/Ctrl+K.** Jump to recent, pinned or listed chats,
  switch folders, pin or remind the open chat, toggle privacy, open the next
  unread chat. Anything not found runs WhatsApp's own search. Refined claims
  the key before WhatsApp's Extended Search; Cmd/Ctrl+Shift+K opens
  WhatsApp's search instead.
- **Mentions.** Chats that show WhatsApp's "@" marker are collected in a
  Mentions section as they appear in the list; *Scan all chats* switches to
  the Unread filter, walks the list, and puts the filter and scroll position
  back.
- A **Tools** tab in settings with a switch for each of the above.

### Fixed

- **WhatsApp Business folder rail.** Business numbers its filters
  differently: business labels are `label_item_1`–`10` with a colour dot, and
  Unread, Favourites and Groups move to `11`–`13`. Labels took built-in icons
  and the built-ins showed bare letters. Labels now show as a tag in their own
  colour and the built-ins keep their icons. **Lists** is always last, the
  12-folder cap is gone, and the rail scrolls with fade edges when WhatsApp
  Business's longer navigation leaves it too little room.

## [1.3.2] — 2026-11-22

### Fixed

- On Windows and Linux, Refined's Ctrl+Alt shortcuts overrode WhatsApp's own:
  Ctrl+Alt+P (Profile) toggled Refined's privacy mode instead, and
  Ctrl+Alt+Comma (Settings) opened Refined's drawer. There, privacy mode is
  now **Alt+Shift+P** (which already worked everywhere) and Refined settings
  **Alt+Shift+Comma**; Ctrl+Alt+N is left to WhatsApp, which opens a new chat
  the same way. Ctrl+Alt+K and Ctrl+Alt+Arrow stay. macOS is unchanged:
  WhatsApp uses Cmd+Ctrl there, Refined Cmd+Option.

## [1.3.1] — 2026-11-22

### Fixed

- The folder sidebar was empty after WhatsApp's latest update, which left its
  own filter pills showing instead. WhatsApp replaced the filter tabs
  (`role="tablist"`, `aria-selected`) with a group of toggle buttons
  (`role="group"`, `aria-pressed`) nested a few wrappers deep. Refined now
  finds the bar by the filter ids WhatsApp kept (`all-filter`,
  `label_item_N`, `additional-filters`), reads the selected folder from either
  attribute, and anchors the **Lists** menu to the new structure.
- Opening **Reset** in the settings drawer logged "Blocked autofocusing on a
  `<button>` element in a cross-origin subframe". The dialog now focuses
  **Cancel** itself instead of relying on `autofocus`.

### Added

- A one-time **What's new** card on WhatsApp after the extension updates. It
  lists the notes of every version since the one the user updated from (up to
  three), in the language chosen in Refined, laid out right-to-left for
  Arabic. Each version keeps its own `whatsNew_x_y_z` notes, and
  `release:check` fails a release that has none. Each card also asks, gently, for a Chrome Web Store
  review "if you haven't already"; once the user opens the review page it
  stops asking, and **Not now** only skips that update. Translated in every
  locale.

## [1.3.0] — 2026-10-18

### Added

- **Leave a review** and **Request a feature** links, in the toolbar popup and
  in the footer of the settings drawer inside WhatsApp. The review link opens
  the Chrome Web Store reviews; the feature link opens a new GitHub issue
  labelled `enhancement`. Both are text labels, translated in every locale.

### Changed

- The toolbar popup's website button is gone; its place is taken by the review
  link.

## [1.2.2] — 2026-09-03

### Fixed

- Hiding message previews also took the row chips with it — the unread badge,
  and the mute, pin and star markers — leaving a pinned or muted chat with no
  sign of it. The rule kept the row line only when it could recognise a chip on
  it, and it recognised them by `data-icon` attributes and English aria-labels
  that WhatsApp no longer uses, so it recognised almost nothing. Nothing
  identifies a chip any more: WhatsApp keeps them in their own gridcell beside
  the preview, so hiding the preview now means hiding everything on that line
  except that cell, whatever WhatsApp later puts in it. The same stale list was
  blurring the pin and star markers under **Blur message previews**, which
  stops too.

## [1.2.1] — 2026-09-03

### Fixed

- The folder rail identified WhatsApp's own filters by reading their names, so
  it only ever recognised them on an English or Arabic WhatsApp. Everywhere
  else All, Unread, Favourites and Groups fell through to "custom" and the rail
  drew a bare first letter where their icons belong. It now reads the ids
  WhatsApp puts on the tabs — `all-filter`, `label_item_1`..`3` and
  `additional-filters` — which do not change with the UI language. Lists the
  user made keep their own name and their letter, which is the point of naming
  them, and an id WhatsApp has not used before is treated as one of those
  rather than borrowing another filter's icon.
- The rail labelled the overflow button "Lists" in English in every language.
- The new-chat shortcut looked for `aria-label="New chat"` and so did nothing
  outside an English WhatsApp. It matches WhatsApp's icon name instead, reading
  both the `data-icon` attributes older builds use and the SVG `<title>`
  current ones do, the way the Channels and Meta AI entries already did.
- The notification banner was found by walking up from its `aria-label="Close"`
  button, so **Hide the notification banner** did nothing outside English. The
  banner carries WhatsApp's own `chat-butterbar` testid.

## [1.2.0] — 2026-09-03

### Added

- Localization into 18 languages (Arabic, German, Spanish, French, Hindi,
  Indonesian, Italian, Japanese, Korean, Dutch, Polish, Brazilian and European
  Portuguese, Russian, Turkish, Vietnamese, Simplified and Traditional
  Chinese) via Chrome's `_locales` i18n system. The extension follows the
  browser's UI language and falls back to English. Brand names stay
  untranslated; the settings drawer switches to right-to-left layout for
  Arabic.
- A **Settings** tab in the drawer, holding the language picker and
  **Reset defaults**. It stays reachable while Refined is paused, since a
  reset is how you turn it back on.
- The **Language** picker moved there from the Layout tab. It defaults to
  following the browser, but any of the 19 languages can be chosen manually —
  for example Arabic on an English browser — and the whole interface,
  including the buttons injected into WhatsApp's sidebar, switches
  immediately.
- A confirmation dialog before **Reset defaults**, which previously wiped
  every preference on a single click.
- Script-aware fonts. Arabic, Devanagari and CJK were left to whatever the
  platform substituted for a Latin-first stack, which rendered them smaller
  and thinner than the text beside them; each script now gets a face built for
  it and a matching size, in both the settings panel and WhatsApp's sidebar.

### Fixed

- The buttons injected into WhatsApp's sidebar ignored a manually chosen
  language and followed the browser instead — their tooltips and labels stayed
  in the browser's language while the settings drawer switched. Chrome does not
  serve the extension's `_locales` folder to a web page, so the content script's
  own request for it came back empty; a service worker now reads it and hands
  the messages over.
- Changing the language reloaded the settings page, which snapped it back to
  the first tab and lost the scroll position. Translations are now re-applied
  in place; nothing else changes.
- The version row, the update badge and the project links in the toolbar popup
  were never translated.

## [1.1.1] — 2026-08-16

### Fixed

- **Hide Channels** left the unread dot behind after a WhatsApp Web update.
  WhatsApp now renders the unread badge as a sibling of the nav button, which
  the old slot lookup stopped short of, so only the icon disappeared. Rail
  entries are now resolved by containment rather than by wrapper shape, and are
  matched on WhatsApp's icon names as well as the accessibility label, so a
  renamed or recounted label ("Channels, 3 unread") no longer breaks hiding.
- Spacing around the Meta AI entry when it is visible. WhatsApp's own divider
  sat above it while the folder rail's divider sat below, boxing the entry
  between two rules with uneven margins. The rail's divider is now the single
  separator in both states and the Meta AI entry follows the same rhythm as
  the rest of the rail.
- **Hide Meta AI** now also finds the entry if WhatsApp moves it into the
  rail's footer section.

## [1.1.0] — 2026-08-07

### Changed

- Renamed the product to **Refined WhatsApp™ Web** across the manifest,
  interface, documentation, and store copy.
- Visual pass to match WhatsApp Web's current design language: WhatsApp green
  accents for active folders, sidebar actions, and the resize handle in both
  light and dark themes.
- Unread badges now use WhatsApp's unread-marker green with the correct badge
  text color per theme, preferring WhatsApp's own theme token when present.
- Fully rounded (pill) shapes for folder buttons, sidebar actions, badges,
  layout choice chips, and the popup's primary button; softer 14 px radius for
  grouped settings cards; rounded left edge on the settings drawer.

### Added

- WhatsApp-style tooltips on the folder rail, sidebar actions, and the drawer
  close button — the same white rounded card WhatsApp uses for its own nav
  tooltips, keyboard-accessible (shown on focus), and never clipped by the
  rail's scroll area.
- `npm run package` now also produces a minimal `dist/unpacked/` build
  (~120 KB) for loading as an unpacked extension without docs, store assets,
  or development files.
- Version tags now publish the packaged ZIP and its SHA-256 checksum as GitHub
  Release assets; generated `dist/` files are no longer stored in Git.

### Fixed

- No more "Extension context invalidated" console errors when the extension
  is reloaded or updated while WhatsApp Web (or its embedded settings drawer)
  stays open — every `chrome.storage` access is now guarded.

## [1.0.1] — 2026-08-07

### Fixed

- Restored the original extension name across the manifest, popup, and
  store copy.

## [1.0.0] — 2026-08-07

### Added

- Initial release: chat-folder sidebar layout, resizable chat panel, privacy
  blur options with hover reveal, hidden-interface toggles, platform-aware
  keyboard shortcuts, in-page settings drawer, and toolbar pause/activate
  popup.

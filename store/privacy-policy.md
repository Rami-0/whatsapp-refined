# Refined WhatsApp™ Web Privacy Policy

Effective date: December 8, 2026

Refined WhatsApp™ Web is a browser extension that customizes the layout and on-screen privacy presentation of WhatsApp Web.

## Data collection

Refined WhatsApp™ Web does not collect, transmit, sell, or share personal data or usage data. It contains no analytics, advertising, tracking, telemetry, or remote code.

## Page access

Refined WhatsApp™ Web runs only on `https://web.whatsapp.com/*`. It reads the visible page structure needed to locate interface elements such as the chat list, filter tabs, navigation buttons, and message surfaces. It also reads the list of chats WhatsApp keeps in the page (each chat's internal id and current name) so that it can open a pinned or snoozed chat directly and keep it linked after the chat is renamed. This processing happens locally in the browser. Unless the user turns off View statuses privately, which is on by default, it also tells WhatsApp’s own code in the page not to record or send that a status was viewed. The extension does not copy, store, or transmit messages, media, or account information, and it never transmits anything it reads.

## Local preferences and chat tools

Refined WhatsApp™ Web uses Chrome’s local extension storage to remember settings such as panel width, hidden interface elements, shortcut preferences, and privacy blur options.

Its chat tools also keep, in that same local storage, the names of chats the user chooses to work with: chats they pin, chats they set a reminder on (with the reminder time), the chats they recently opened (for the command palette), and chats that showed an unread @mention, with their unread counts. Pinned and snoozed chats are also stored with WhatsApp's internal id for that chat, so they stay linked when the chat is renamed. A chat name or id can contain a phone number. Profile photos are shown from WhatsApp’s page but never stored. All of this stays on the current browser profile, is never transmitted, and is removed when the user unpins a chat, clears a reminder, or removes the extension’s data. Each tool can be turned off under Tools in the settings.

## Permissions

- **storage**: keeps the preferences and chat-tool data described above on this device.
- **alarms**: wakes the extension when a chat reminder is due, so it can mark the chat and update the toolbar badge.
- **notifications** (optional, requested only when the user turns on Reminder notifications): shows a system notification for a due reminder. Declining keeps every other feature working.

## Network activity

Refined WhatsApp™ Web does not send network requests and does not communicate with a developer-controlled server or third party.

## Changes

If the extension’s data practices change, this policy and the Chrome Web Store privacy disclosures will be updated before the change is released.

## Contact

For privacy questions, contact the publisher through the support channel shown on the Chrome Web Store listing.

Refined WhatsApp™ Web is an independent project and is not affiliated with, endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of WhatsApp LLC.

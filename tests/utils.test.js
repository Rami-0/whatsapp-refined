const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeLabel, folderKind, folderInitial, uniqueFolders, parseFolderTab, desktopPlatform } = require("../src/utils.js");
const { DEFAULTS, normalizeSettings } = require("../src/settings.js");

test("normalizes whitespace and trailing unread counts", () => {
  assert.equal(normalizeLabel("  Unread   23 "), "unread");
  assert.equal(normalizeLabel("Work 1.2K"), "work");
});

test("recognizes built-in English and Arabic folder labels", () => {
  assert.equal(folderKind("Favourites"), "favourites");
  assert.equal(folderKind("المجموعات 13"), "groups");
  assert.equal(folderKind("Client work"), "custom");
});

test("resolves WhatsApp's own filters by their ids, whatever language they are in", () => {
  const { folderKindById, isFolderAction } = require("../src/utils.js");

  assert.equal(folderKindById("all-filter"), "all");
  assert.equal(folderKindById("label_item_1"), "unread");
  assert.equal(folderKindById("label_item_2"), "favourites");
  assert.equal(folderKindById("label_item_3"), "groups");

  /* Lists the user made are label_item_4 and up, and get their own initial. */
  assert.equal(folderKindById("label_item_4"), "custom");
  assert.equal(folderKindById("label_item_17"), "custom");

  /* An id WhatsApp has not used before reads as a user list: the folder shows
     its initial rather than borrowing some other filter's icon. */
  assert.equal(folderKindById("something-new"), "custom");
  assert.equal(folderKindById(""), "custom");
  assert.equal(folderKindById(undefined), "custom");

  assert.equal(isFolderAction("additional-filters"), true);
  assert.equal(isFolderAction("label_item_1"), false);
});

test("a list the user made between two built-in filters does not displace them", () => {
  const { folderKindById, isFolderAction } = require("../src/utils.js");

  /* Verbatim from a real strip: WhatsApp interleaves the lists a user made
     with its own filters, so counting tabs would label "Clients" unread, "Unread"
     favourites, and so on down the rail. */
  const strip = ["all-filter", "label_item_4", "label_item_1", "label_item_2", "label_item_3", "label_item_6", "additional-filters"];

  assert.deepEqual(
    strip.map((id) => (isFolderAction(id) ? "lists" : folderKindById(id))),
    ["all", "custom", "unread", "favourites", "groups", "custom", "lists"]
  );
});

test("creates a safe visible initial for custom folders", () => {
  assert.equal(folderInitial("  personal"), "P");
  assert.equal(folderInitial("⭐ Work"), "W");
});

test("keeps the first occurrence of each folder", () => {
  const result = uniqueFolders([
    { label: "All" },
    { label: "All 12" },
    { label: "Work" }
  ]);
  assert.deepEqual(result.map((item) => item.label), ["All", "Work"]);
});

test("reads WhatsApp folder labels and counts from separate nested spans", () => {
  assert.deepEqual(parseFolderTab(["Unread", "22"], "Unread22"), { label: "Unread", count: "22", action: false });
  assert.deepEqual(parseFolderTab([], "ic-arrow-drop-down"), { label: "", count: "", action: true });
});

test("migrates the old rail position and clamps local preferences", () => {
  const result = normalizeSettings({ railPosition: "right", sidebarWidth: 900, blurStrength: 1, blurMedia: false });
  assert.equal(result.folderLayout, "sidebar");
  assert.equal(result.sidebarWidth, 620);
  assert.equal(result.blurStrength, 3);
  assert.equal(result.blurImages, false);
  assert.equal(result.blurVideos, false);
});

test("migrates both old rail layouts into the integrated sidebar", () => {
  assert.equal(normalizeSettings({ folderLayout: "rail-left" }).folderLayout, "sidebar");
  assert.equal(normalizeSettings({ folderLayout: "rail-right" }).folderLayout, "sidebar");
});

test("detects desktop platforms for shortcut instructions", () => {
  assert.equal(desktopPlatform({ platform: "MacIntel" }), "mac");
  assert.equal(desktopPlatform({ userAgentData: { platform: "Windows" } }), "windows");
  assert.equal(desktopPlatform({ platform: "Linux x86_64" }), "linux");
});

test("falls back for unsupported choices and drops retired preferences", () => {
  const result = normalizeSettings({ folderLayout: "floating", rowStyle: "cards" });
  assert.equal(result.folderLayout, DEFAULTS.folderLayout);
  assert.equal("rowStyle" in result, false);
});

test("normalizes the language setting against the supported list", () => {
  assert.equal(normalizeSettings({}).language, "auto");
  assert.equal(normalizeSettings({ language: "ar" }).language, "ar");
  assert.equal(normalizeSettings({ language: "klingon" }).language, "auto");
});

test("i18n falls back to English without chrome, and a loaded locale wins", async (t) => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { i18n, loadLocaleOverride, localeDirection } = require("../src/utils.js");

  assert.equal(i18n("privacyLabel", "Privacy"), "Privacy");

  globalThis.chrome = { runtime: { getURL: (resource) => path.join(__dirname, "..", resource) } };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(url, "utf8")) });
  t.after(() => {
    delete globalThis.chrome;
    globalThis.fetch = realFetch;
    return loadLocaleOverride("auto");
  });

  assert.equal(await loadLocaleOverride("ar"), true);
  assert.equal(i18n("privacyLabel", "Privacy"), "الخصوصية");
  assert.equal(i18n("folderUnread", "fallback", ["Groups", "3"]).includes("Groups"), true);
  assert.equal(i18n("missingKey", "fallback"), "fallback");

  assert.equal(await loadLocaleOverride("auto"), false);
  assert.equal(i18n("privacyLabel", "Privacy"), "Privacy");

  assert.equal(localeDirection("ar"), "rtl");
  assert.equal(localeDirection("de"), "ltr");
});

test("the content script falls back to the service worker when the fetch is blocked", async (t) => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { i18n, loadLocaleOverride } = require("../src/utils.js");

  /* Chrome will not serve the extension's _locales folder to a web page, so on
     web.whatsapp.com the direct fetch fails and the worker answers instead. */
  const asked = [];
  globalThis.chrome = {
    runtime: {
      getURL: (resource) => path.join(__dirname, "..", resource),
      sendMessage: async (message) => {
        asked.push(message);
        return { messages: JSON.parse(fs.readFileSync(path.join(__dirname, "..", "_locales", message.language, "messages.json"), "utf8")) };
      }
    }
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("blocked"); };
  t.after(() => {
    delete globalThis.chrome;
    globalThis.fetch = realFetch;
    return loadLocaleOverride("auto");
  });

  assert.equal(await loadLocaleOverride("ar"), true);
  assert.deepEqual(asked, [{ type: "wr-locale", language: "ar" }]);
  assert.equal(i18n("togglePrivacyAria", "Toggle privacy mode"), "تبديل وضع الخصوصية");
});

test("localeScript picks a font bucket per writing system", () => {
  const { localeScript, uiLanguage } = require("../src/utils.js");

  assert.equal(localeScript("ar"), "arabic");
  assert.equal(localeScript("hi"), "devanagari");
  assert.equal(localeScript("zh_TW"), "han");
  assert.equal(localeScript("pt_BR"), "latin");
  assert.equal(localeScript("auto"), "latin");

  assert.equal(uiLanguage("ar"), "ar");
  assert.equal(uiLanguage("auto"), "en");
});

test("every update card asks for a review until the user has left one", () => {
  const { whatsNewPlan } = require("../src/utils.js");
  const pending = { version: "1.3.1", previousVersion: "1.3.0" };

  assert.deepEqual(whatsNewPlan(undefined, undefined), { showNotes: false, askReview: false });
  assert.deepEqual(whatsNewPlan({}, undefined), { showNotes: false, askReview: false });
  assert.deepEqual(whatsNewPlan(pending, undefined), { showNotes: true, askReview: true });
  assert.deepEqual(whatsNewPlan(pending, "reviewed"), { showNotes: true, askReview: false });
  /* "Not now" skips one update's ask, not every later one. */
  assert.deepEqual(whatsNewPlan(pending, "declined"), { showNotes: true, askReview: true });
});

test("release notes cover every version the user skipped, newest first", () => {
  const { unseenReleases, compareVersions, releaseNotesKey } = require("../src/utils.js");
  const known = ["1.6.0", "1.5.2", "1.5.0", "1.4.0", "1.3.1"];

  assert.equal(compareVersions("1.10.0", "1.9.9"), 1);
  assert.equal(compareVersions("1.3.1", "1.3.1"), 0);
  assert.equal(releaseNotesKey("1.3.1"), "whatsNew_1_3_1");

  assert.deepEqual(unseenReleases("1.3.0", "1.3.1", known), ["1.3.1"]);
  assert.deepEqual(unseenReleases("1.3.1", "1.5.2", known), ["1.5.2", "1.5.0", "1.4.0"]);
  /* Capped at three so a long-dormant install does not get a wall of text. */
  assert.deepEqual(unseenReleases("1.0.0", "1.6.0", known), ["1.6.0", "1.5.2", "1.5.0"]);
  /* A patch with no notes of its own shows nothing rather than stale notes. */
  assert.deepEqual(unseenReleases("1.6.0", "1.6.1", known), []);
});

test("every listed release has notes in English", () => {
  const { RELEASE_NOTES, releaseNotesKey } = require("../src/utils.js");
  const en = require("../_locales/en/messages.json");
  for (const version of RELEASE_NOTES) assert.ok(en[releaseNotesKey(version)]?.message, `missing ${releaseNotesKey(version)}`);
});

test("Refined's shortcuts leave WhatsApp's own Ctrl+Alt keys alone on Windows and Linux", () => {
  const { shortcutAction } = require("../src/utils.js");
  const key = (code, mods = {}) => ({ code, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...mods });
  const ctrlAlt = { ctrlKey: true, altKey: true };
  const altShift = { altKey: true, shiftKey: true };
  const cmdAlt = { metaKey: true, altKey: true };

  for (const platform of ["windows", "linux", "other"]) {
    /* WhatsApp: Ctrl+Alt+P Profile, Ctrl+Alt+, Settings, Ctrl+Alt+N New chat. */
    assert.equal(shortcutAction(key("KeyP", ctrlAlt), platform), "");
    assert.equal(shortcutAction(key("Comma", ctrlAlt), platform), "");
    assert.equal(shortcutAction(key("KeyN", ctrlAlt), platform), "");
    assert.equal(shortcutAction(key("KeyK", ctrlAlt), platform), "search");
    assert.equal(shortcutAction(key("ArrowLeft", ctrlAlt), platform), "previousFolder");
    assert.equal(shortcutAction(key("ArrowRight", ctrlAlt), platform), "nextFolder");
    assert.equal(shortcutAction(key("KeyP", altShift), platform), "privacy");
    assert.equal(shortcutAction(key("Comma", altShift), platform), "settings");
    /* WhatsApp's Ctrl+Alt+Shift+P pins a chat. */
    assert.equal(shortcutAction(key("KeyP", { ...ctrlAlt, shiftKey: true }), platform), "");
  }

  assert.equal(shortcutAction(key("KeyP", cmdAlt), "mac"), "privacy");
  assert.equal(shortcutAction(key("KeyN", cmdAlt), "mac"), "newChat");
  assert.equal(shortcutAction(key("Comma", cmdAlt), "mac"), "settings");
  assert.equal(shortcutAction(key("KeyK", cmdAlt), "mac"), "search");
  /* WhatsApp's Mac shortcuts are Cmd+Ctrl; its Cmd+K is Extended Search. */
  assert.equal(shortcutAction(key("KeyP", { metaKey: true, ctrlKey: true }), "mac"), "");
  assert.equal(shortcutAction(key("KeyK", { metaKey: true }), "mac"), "");
  assert.equal(shortcutAction(key("KeyP", altShift), "mac"), "privacy");
});

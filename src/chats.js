(function initChats(global) {
  "use strict";

  /* The one place that reads WhatsApp's chat list. WhatsApp renders it as a
     virtualised grid: about 24 of the user's chats exist at a time, each an
     absolutely positioned [role="row"], and a row carries no chat id, only
     the chat's name. Everything Refined learns about a chat comes through
     readRow(), and every chat Refined opens goes through openChat(), so the
     next WhatsApp redesign has one file to fix. */

  const MENTION_MARKER = /mention|at-sign|alternate-email/i;
  const OPEN_TIMEOUT_MS = 4000;

  /* WhatsApp keeps a second, empty #pane-side on the page; the real list is
     the one with height. The right-hand drawers (Search messages, contact
     info) can carry their own #pane-side too, so only the left panel's
     (#side) counts. Picking by height across both made the shelf jump
     between them: mounting it shrank one list, which made the other one
     the taller, and so on. */
  function chatPane() {
    let best = null;
    /* coverList()'s frozen copy keeps the id (the privacy blur is scoped to
       #pane-side) but is never the list. */
    const pick = (selector) => document.querySelectorAll(`${selector}:not([data-wr-cover])`);
    let candidates = pick("#side #pane-side");
    if (!candidates.length) candidates = pick('#pane-side[data-scrolltracepolicy="wa.web.chatlist"]');
    if (!candidates.length) candidates = pick("#pane-side");
    candidates.forEach((pane) => {
      if (!best || pane.clientHeight > best.clientHeight) best = pane;
    });
    return best && best.clientHeight > 0 ? best : null;
  }

  function chatGrid() {
    return chatPane()?.querySelector('[role="grid"]') || null;
  }

  function renderedRows() {
    const grid = chatGrid();
    return grid ? Array.from(grid.querySelectorAll('[role="row"]')) : [];
  }

  function iconNames(row) {
    const names = [];
    row.querySelectorAll("title, [data-icon]").forEach((node) => {
      names.push(node.getAttribute("data-icon") || node.textContent || "");
    });
    return names.join(" ");
  }

  /* A chat's name as one comparable string. WhatsApp draws emoji as <img
     alt="❤️">, which textContent drops, so walk the nodes and keep each
     image's alt. Rows and the open chat's header both go through this, so
     "Mom ❤️" is the same key on both sides. */
  function titleText(node) {
    if (!node) return "";
    let text = "";
    const walk = (current) => {
      current.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) text += child.textContent;
        else if (child.nodeName === "IMG") text += child.getAttribute("alt") || "";
        else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      });
    };
    walk(node);
    return text.replace(/\s+/g, " ").trim();
  }

  function rowName(row) {
    const span = row.querySelector('[data-testid="cell-frame-title"] span[title]');
    const fromTitle = (span?.getAttribute("title") || "").replace(/\s+/g, " ").trim();
    return fromTitle || titleText(row.querySelector('[data-testid="cell-frame-title"]'));
  }

  /* The FAQ describes the mention marker as an "@" beside the unread badge.
     Its markup has not been seen live yet, so match both an icon name and a
     bare "@" leaf next to the badge. */
  function rowHasMention(row, icons) {
    if (MENTION_MARKER.test(icons)) return true;
    const badge = row.querySelector('[data-testid="icon-unread-count"]');
    const area = badge?.parentElement?.parentElement || row;
    return Array.from(area.querySelectorAll("span, div")).some((node) => node.children.length === 0 && node.textContent.trim() === "@");
  }

  function readRow(row) {
    const name = rowName(row);
    if (!name) return null;
    const icons = iconNames(row);
    const badge = row.querySelector('[data-testid="icon-unread-count"]');
    const unreadLabel = badge?.getAttribute("aria-label") || badge?.closest("[aria-label]")?.getAttribute("aria-label") || "";
    const unread = Number((unreadLabel.match(/\d[\d,.]*/) || [badge?.textContent || ""])[0].replace(/[^\d]/g, "")) || (badge ? 1 : 0);
    const avatar = Array.from(row.querySelectorAll("img")).find((img) => img.width >= 32 && /^https?:|^blob:/.test(img.src));
    return {
      name,
      unread,
      mention: unread > 0 && rowHasMention(row, icons),
      muted: /notifications-off|muted/i.test(icons),
      pinnedNative: /push-pin|pinned/i.test(icons),
      avatar: avatar?.src || "",
      time: (row.querySelector('[data-testid="chat-list-timestamp"]')?.textContent || "").trim(),
      row
    };
  }

  function readRows() {
    return renderedRows().map(readRow).filter(Boolean);
  }

  function findRow(name) {
    return renderedRows().find((row) => rowName(row) === name) || null;
  }

  /* WhatsApp's handler sits on the row's cell-frame-container (verified on
     the live client: the same events on the gridcell or the row do nothing).
     It opens on mousedown in some builds and on click in others, so send the
     full sequence. */
  function activate(row) {
    const target = row.querySelector('[data-testid="cell-frame-container"]') || row.querySelector('[role="gridcell"]') || row;
    const init = { bubbles: true, cancelable: true, view: window, button: 0, buttons: 1 };
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((type) => {
      if (type === "click") return;
      const Event = type.startsWith("pointer") ? PointerEvent : MouseEvent;
      target.dispatchEvent(new Event(type, init));
    });
    target.click();
  }

  function searchBox() {
    return document.querySelector('#side input[role="textbox"]');
  }

  /* React tracks an input's value itself, so assigning .value is ignored
     unless it goes through the native setter before the input event.
     `focus: false` clears the box without taking focus from wherever
     WhatsApp put it (the message box of the chat just opened). */
  function setSearch(value, { focus = true } = {}) {
    const input = searchBox();
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    if (focus) input.focus();
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  function waitFor(predicate, timeout = OPEN_TIMEOUT_MS) {
    return new Promise((resolve) => {
      const started = Date.now();
      const tick = () => {
        const value = predicate();
        if (value || Date.now() - started > timeout) return resolve(value || null);
        window.setTimeout(tick, 80);
      };
      tick();
    });
  }

  /* requestAnimationFrame stops in a background tab; never wait on it for
     more than a moment. */
  function nextFrame() {
    return new Promise((resolve) => {
      const timer = window.setTimeout(resolve, 50);
      window.requestAnimationFrame(() => {
        window.clearTimeout(timer);
        resolve();
      });
    });
  }

  /* A frozen copy of the list, laid over it while openFromList() scrolls the
     real one underneath, so the user sees the list stand still. It keeps the
     id so the privacy blur and hidden previews (scoped to #pane-side) still
     apply to it; chatPane() skips it by data-wr-cover. */
  function coverList(pane) {
    const cover = pane.cloneNode(true);
    cover.dataset.wrCover = "true";
    cover.setAttribute("aria-hidden", "true");
    cover.inert = true;
    let background = "";
    for (let node = pane; node && !background; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (color && color !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(color)) background = color;
    }
    const z = Number.parseInt(getComputedStyle(pane).zIndex, 10);
    Object.assign(cover.style, {
      position: "absolute",
      top: `${pane.offsetTop}px`,
      left: `${pane.offsetLeft}px`,
      width: `${pane.offsetWidth}px`,
      height: `${pane.offsetHeight}px`,
      margin: "0",
      overflow: "hidden",
      pointerEvents: "none",
      zIndex: String((Number.isNaN(z) ? 0 : z) + 1),
      background: background || "Canvas"
    });
    pane.after(cover);
    cover.scrollTop = pane.scrollTop;
    return cover;
  }

  function rowSignature() {
    return renderedRows().map(rowName).join("\n");
  }

  /* Scrolls the list and waits (a few frames at most) for WhatsApp to draw
     the rows at the new position. */
  async function scrollList(pane, top) {
    const before = rowSignature();
    pane.scrollTop = top;
    for (let frame = 0; frame < 10 && rowSignature() === before; frame++) await nextFrame();
  }

  /* How far one step may scroll without skipping a row: WhatsApp draws
     about two screens of rows around the visible ones, so step by what is
     drawn less a row at each end, and never less than a screen. */
  function scanStep(pane) {
    const boxes = renderedRows().map((row) => row.getBoundingClientRect()).filter((box) => box.height > 0);
    if (!boxes.length) return pane.clientHeight;
    const drawn = Math.max(...boxes.map((box) => box.bottom)) - Math.min(...boxes.map((box) => box.top));
    return Math.max(pane.clientHeight, drawn - 2 * boxes[0].height);
  }

  /* WhatsApp renders ~20 rows of the list at a time, so a chat further down
     has no row to click. Scrolling the list until its row is drawn, behind a
     frozen copy, finds it without anything on screen changing, and faster
     than search: on the live client (~400 chats) a chat one screen down took
     35 ms, the whole list under a second, where search takes ~550 ms and
     visibly swaps the side panel into search mode. Clicks the row and puts
     the scroll position back; resolves whether it did. */
  async function openFromList(name, ticket) {
    const pane = chatPane();
    if (!pane || pane.scrollHeight <= pane.clientHeight) return false;
    const start = pane.scrollTop;
    const cover = coverList(pane);
    let opened = false;
    try {
      if (start !== 0) await scrollList(pane, 0);
      while (ticket === openTicket) {
        const row = findRow(name);
        if (row) {
          activate(row);
          opened = true;
          break;
        }
        if (pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1) break;
        await scrollList(pane, pane.scrollTop + scanStep(pane));
      }
    } finally {
      await scrollList(pane, start);
      await nextFrame();
      cover.remove();
    }
    return opened;
  }

  /* ---------- chat ids, through bridge.js ----------
     A chat's name is all its row shows, and a rename changed it under every
     pin and reminder. bridge.js, in the page's own world, knows each chat's
     permanent id. These ask it; each resolves null when it does not answer
     (WhatsApp changed its internals, or the bridge is not loaded), and
     callers then go on by name as before. */
  const BRIDGE_REQUEST = "wr-bridge-request";
  const BRIDGE_RESPONSE = "wr-bridge-response";
  let bridgeSeq = 0;

  function askBridge(type, args = {}, timeout = 1500) {
    return new Promise((resolve) => {
      const seq = `${Date.now()}-${++bridgeSeq}`;
      let timer = 0;
      const onResponse = (event) => {
        let data;
        try {
          data = JSON.parse(event.detail);
        } catch (_error) {
          return;
        }
        if (data?.seq !== seq) return;
        done(data.result ?? null);
      };
      const done = (value) => {
        document.removeEventListener(BRIDGE_RESPONSE, onResponse);
        window.clearTimeout(timer);
        resolve(value);
      };
      timer = window.setTimeout(() => done(null), timeout);
      document.addEventListener(BRIDGE_RESPONSE, onResponse);
      document.dispatchEvent(new CustomEvent(BRIDGE_REQUEST, { detail: JSON.stringify({ seq, type, args }) }));
    });
  }

  /* { name: id | null } for chats whose name is unambiguous; null if the
     bridge did not answer. */
  async function chatIds(names) {
    if (!names.length) return {};
    return (await askBridge("lookup", { names }))?.ids || null;
  }

  /* { id: current name | null }; null if the bridge did not answer. */
  async function chatTitles(ids) {
    if (!ids.length) return {};
    return (await askBridge("titles", { ids }))?.titles || null;
  }

  /* Turns hidden status views on or off. True only when WhatsApp will really
     keep them from the status owners. */
  async function hideStatusViews(hide) {
    return Boolean((await askBridge("statusViews", { hide }))?.hidden);
  }

  /* Opens a chat: by its id through the bridge when it has one (instant,
     survives renames, reaches archived chats), otherwise by name: clicks
     its row when it is drawn, otherwise finds it further down the list
     (openFromList), and only for a chat that is not in the list at all
     types the name into WhatsApp's search and clicks the match. Resolves
     true when a chat was opened. Never sends or types into a conversation. */
  /* Each call takes a ticket; a newer open, or the user switching chats
     themself, voids the older one, so a slow search can never pull the user
     into a chat they did not pick last. */
  let openTicket = 0;
  let listScan = null;

  async function openChat(name, chatId = "") {
    const ticket = ++openTicket;
    /* A scan this call voided stops within a frame and puts the list back;
       start from where the user had it, not from mid-scan. */
    while (listScan) await listScan;
    if (ticket !== openTicket) return false;
    if (chatId) {
      if ((await askBridge("open", { id: chatId }, 2500))?.ok) return true;
      if (ticket !== openTicket) return false;
    }
    const visible = findRow(name);
    if (visible) {
      activate(visible);
      return true;
    }
    listScan = openFromList(name, ticket);
    const fromList = await listScan.finally(() => { listScan = null; });
    if (fromList) return true;
    if (ticket !== openTicket) return false;
    const startedIn = openChatName();
    if (!setSearch(name)) return false;
    const match = await waitFor(() => ticket !== openTicket || openChatName() !== startedIn || findRow(name));
    const current = ticket === openTicket && openChatName() === startedIn;
    const opened = current && match instanceof Element;
    if (opened) activate(match);
    if (ticket === openTicket) {
      /* Clear the search without taking focus back from the message box
         WhatsApp just focused in the opened chat. */
      window.setTimeout(() => {
        if (ticket === openTicket) setSearch("", { focus: false });
      }, 250);
    }
    return opened;
  }

  /* The open chat's name. The header's span[title] is "click here for
     contact info", so read the title element's text instead. */
  function openChatName() {
    return titleText(document.querySelector('#main header [data-testid="conversation-info-header-chat-title"]'));
  }

  /* Calls back with the rendered rows whenever WhatsApp redraws the list,
     at most once per frame. Returns a stop function. */
  function observeRows(callback) {
    let observed = null;
    let observer = null;
    let frame = 0;
    const emit = () => {
      frame = 0;
      callback(readRows());
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(emit);
    };
    const attach = () => {
      const grid = chatGrid();
      if (!grid || grid === observed) return;
      observer?.disconnect();
      observed = grid;
      observer = new MutationObserver(schedule);
      observer.observe(grid, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "title", "src", "style"] });
      schedule();
    };
    attach();
    const timer = window.setInterval(attach, 1500);
    return () => {
      window.clearInterval(timer);
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }

  global.WRChats = Object.freeze({ titleText, chatPane, chatGrid, readRow, readRows, findRow, openChat, openChatName, observeRows, setSearch, chatIds, chatTitles, hideStatusViews });
})(typeof globalThis !== "undefined" ? globalThis : this);

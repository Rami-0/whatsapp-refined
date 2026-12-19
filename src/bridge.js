(function initBridge() {
  "use strict";

  /* Runs in the page's own JavaScript world ("world": "MAIN" in the
     manifest), next to WhatsApp's code, because that is where a chat's
     permanent id lives: WhatsApp's chat rows carry only the chat's name, so
     a pin keyed by name was lost the moment the chat was renamed.

     It answers these requests from chats.js, and nothing else:
       lookup       names -> chat ids (only when the name is unambiguous)
       titles       chat ids -> their current names
       open         a chat id -> opens that chat, archived ones included
       statusViews  whether to hide your status views -> whether that is
                    in effect
     Requests and answers travel as JSON strings in CustomEvents on the
     document (objects do not cross between extension and page worlds
     reliably). Nothing is stored or sent anywhere.

     WhatsApp's modules are internal and get renamed now and then. Every
     handler checks for what it needs and answers null when it is missing;
     chats.js then falls back to finding the chat in the list by name, as
     Refined did before 1.5.2. When WhatsApp renames them, this file is the
     one to fix. */

  if (window.__wrBridge) return;
  window.__wrBridge = true;

  const REQUEST = "wr-bridge-request";
  const RESPONSE = "wr-bridge-response";
  const OPEN_CHECK_MS = 600;

  /* Names compare the way chats.js reads them off the rows: whitespace
     collapsed, and no invisible direction marks (Arabic names often carry
     them in one place and not the other). */
  const BIDI = /[‎‏‪-‮⁦-⁩]/g;
  const clean = (value) => String(value || "").replace(BIDI, "").replace(/\s+/g, " ").trim();
  const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  function modules() {
    try {
      if (typeof window.require !== "function") return null;
      const Chat = window.require("WAWebCollections")?.Chat;
      const Cmd = window.require("WAWebCmd")?.Cmd;
      if (!Chat?.getModelsArray || !Chat?.get || typeof Cmd?.openChatBottom !== "function") return null;
      return { Chat, Cmd };
    } catch (_error) {
      return null;
    }
  }

  const idOf = (chat) => chat?.id?._serialized || "";

  function titleOf(chat) {
    try {
      return clean(chat.formattedTitle || chat.name || chat.contact?.formattedName);
    } catch (_error) {
      return "";
    }
  }

  function activeChat(Chat) {
    try {
      return Chat.getActive?.() || Chat.getModelsArray().find((chat) => chat.active) || null;
    } catch (_error) {
      return null;
    }
  }

  async function opened(Chat, chat) {
    for (let waited = 0; waited < OPEN_CHECK_MS; waited += 50) {
      if (activeChat(Chat) === chat) return true;
      await sleep(50);
    }
    return activeChat(Chat) === chat;
  }

  /* ---------- hidden status views ----------
     Every status you look at goes through StatusModel.sendReadStatus, which
     tells its owner and then marks it as viewed on this device. While hiding
     is on the call is dropped, so neither happens: the status stays new here
     until it is viewed on the phone, which WhatsApp syncs back. The viewer
     keeps its own list of what it just played, so nothing plays twice. Chat
     read receipts take another path and are not touched. The wrapper goes in
     the first time hiding is asked for, and passes calls through while it is
     off. */
  let hideViews = false;
  let wrappedStatus = null;

  function wrapStatusViews() {
    try {
      if (typeof window.require !== "function") return false;
      const found = window.require("WAWebStatusModel");
      const prototype = (found?.default || found)?.prototype;
      if (typeof prototype?.sendReadStatus !== "function") return false;
      if (wrappedStatus && prototype.sendReadStatus === wrappedStatus) return true;
      const original = prototype.sendReadStatus;
      const wrapper = function sendReadStatus(...args) {
        return hideViews ? Promise.resolve() : original.apply(this, args);
      };
      prototype.sendReadStatus = wrapper;
      if (prototype.sendReadStatus !== wrapper) return false;
      wrappedStatus = wrapper;
      return true;
    } catch (_error) {
      return false;
    }
  }

  /* These do not need the chat modules, so a rename there cannot take
     hidden status views down with it. */
  const standalone = {
    statusViews({ hide }) {
      hideViews = Boolean(hide);
      return { hidden: hideViews && wrapStatusViews() };
    }
  };

  const handlers = {
    lookup({ Chat }, { names }) {
      const byTitle = new Map();
      Chat.getModelsArray().forEach((chat) => {
        const title = titleOf(chat);
        if (!title) return;
        if (!byTitle.has(title)) byTitle.set(title, []);
        byTitle.get(title).push(chat);
      });
      const current = activeChat(Chat);
      const ids = {};
      (Array.isArray(names) ? names : []).forEach((name) => {
        const matches = byTitle.get(clean(name)) || [];
        /* Two chats with the same name: only the open one is a safe guess
           (pinning from the palette pins the open chat). */
        const chat = matches.length === 1 ? matches[0] : matches.find((match) => match === current);
        ids[name] = chat ? idOf(chat) : null;
      });
      return { ids };
    },

    titles({ Chat }, { ids }) {
      const titles = {};
      (Array.isArray(ids) ? ids : []).forEach((id) => {
        const chat = Chat.get(id);
        titles[id] = chat ? titleOf(chat) || null : null;
      });
      return { titles };
    },

    /* openChatBottom took the chat itself in older builds and { chat } in
       current ones; try the current form, check that the chat really became
       the open one, then the older form. */
    async open({ Chat, Cmd }, { id }) {
      const chat = id ? Chat.get(id) : null;
      if (!chat) return { ok: false };
      if (activeChat(Chat) === chat) return { ok: true };
      for (const call of [() => Cmd.openChatBottom({ chat }), () => Cmd.openChatBottom(chat)]) {
        try {
          await call();
        } catch (_error) {
          continue;
        }
        if (await opened(Chat, chat)) return { ok: true };
      }
      return { ok: false };
    }
  };

  document.addEventListener(REQUEST, async (event) => {
    let request;
    try {
      request = JSON.parse(event.detail);
    } catch (_error) {
      return;
    }
    const has = (group) => Object.prototype.hasOwnProperty.call(group, request.type);
    if (!request?.seq || !(has(handlers) || has(standalone))) return;
    let result = null;
    const found = has(handlers) ? modules() : null;
    if (has(standalone)) {
      result = standalone[request.type](request.args || {});
    } else if (found) {
      try {
        result = await handlers[request.type](found, request.args || {});
      } catch (_error) {
        result = null;
      }
    }
    document.dispatchEvent(new CustomEvent(RESPONSE, { detail: JSON.stringify({ seq: request.seq, result }) }));
  });
})();

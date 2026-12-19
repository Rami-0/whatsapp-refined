const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "src", "bridge.js"), "utf8");

/* bridge.js in a page of its own, with WhatsApp's modules stubbed. */
function page(modules) {
  const document = new EventTarget();
  const window = { require: (name) => modules[name] ?? null, setTimeout };
  class CustomEvent extends Event {
    constructor(type, { detail }) {
      super(type);
      this.detail = detail;
    }
  }
  vm.runInNewContext(source, { window, document, CustomEvent });
  let seq = 0;
  const ask = (type, args) => new Promise((resolve) => {
    const id = String(++seq);
    document.addEventListener("wr-bridge-response", (event) => {
      const data = JSON.parse(event.detail);
      if (data.seq === id) resolve(data.result);
    });
    document.dispatchEvent(new CustomEvent("wr-bridge-request", { detail: JSON.stringify({ seq: id, type, args }) }));
  });
  return { ask };
}

function statusModel() {
  const calls = [];
  class Status {
    sendReadStatus(...args) {
      calls.push({ self: this, args });
      return "sent";
    }
  }
  return { Status, calls };
}

test("while hidden, a status view reaches neither its owner nor WhatsApp's own record", async () => {
  const { Status, calls } = statusModel();
  const { ask } = page({ WAWebStatusModel: { default: Status } });
  const status = new Status();

  assert.equal(status.sendReadStatus("msg", 1, { sendReceipt: true }), "sent");
  assert.equal(calls.length, 1);

  assert.deepEqual(await ask("statusViews", { hide: true }), { hidden: true });
  assert.equal(await status.sendReadStatus("msg", 2, { sendReceipt: true }), undefined);
  assert.equal(calls.length, 1);

  /* Off again: the call goes through exactly as WhatsApp made it. */
  assert.deepEqual(await ask("statusViews", { hide: false }), { hidden: false });
  assert.equal(status.sendReadStatus("msg", 3, { sendReceipt: true }), "sent");
  assert.equal(calls.length, 2);
  assert.equal(calls[1].self, status);
  assert.deepEqual(calls[1].args, ["msg", 3, { sendReceipt: true }]);
});

test("WhatsApp's require may hand over the model itself instead of { default }", async () => {
  const { Status, calls } = statusModel();
  const { ask } = page({ WAWebStatusModel: Status });
  assert.deepEqual(await ask("statusViews", { hide: true }), { hidden: true });
  new Status().sendReadStatus("msg", 1);
  assert.equal(calls.length, 0);
});

test("asking again does not wrap twice", async () => {
  const { Status, calls } = statusModel();
  const { ask } = page({ WAWebStatusModel: { default: Status } });
  await ask("statusViews", { hide: true });
  const wrapped = Status.prototype.sendReadStatus;
  await ask("statusViews", { hide: true });
  assert.equal(Status.prototype.sendReadStatus, wrapped);
  await ask("statusViews", { hide: false });
  new Status().sendReadStatus("msg", 1);
  assert.equal(calls.length, 1);
});

test("the bridge never claims views are hidden when WhatsApp's code is missing or renamed", async () => {
  assert.deepEqual(await page({}).ask("statusViews", { hide: true }), { hidden: false });
  assert.deepEqual(await page({ WAWebStatusModel: { default: class {} } }).ask("statusViews", { hide: true }), { hidden: false });
  const { Status } = statusModel();
  Object.freeze(Status.prototype);
  assert.deepEqual(await page({ WAWebStatusModel: { default: Status } }).ask("statusViews", { hide: true }), { hidden: false });
});

test("statuses are viewed privately unless the user turns it off", () => {
  const { normalizeSettings } = require("../src/settings.js");
  assert.equal(normalizeSettings({}).hideStatusViews, true);
  assert.equal(normalizeSettings({ hideStatusViews: false }).hideStatusViews, false);
});

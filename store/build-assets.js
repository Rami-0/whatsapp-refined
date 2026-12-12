// Regenerates the Chrome Web Store assets in store/assets from the demo page.
// One-off tooling, not a runtime dependency:
//   npm install --no-save playwright sharp && node store/build-assets.js --screenshots --animations
const { chromium } = require("playwright");
const sharp = require("sharp");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const assets = path.join(__dirname, "assets");
const demoUrl = pathToFileURL(path.join(root, "demo", "index.html")).href;

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
  })[character]);
}

function svgOverlay(width, height, content) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <style>
      .title { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-weight: 700; letter-spacing: -0.04em; }
      .copy { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-weight: 450; }
    </style>
    ${content}
  </svg>`);
}

async function buildPromoAssets() {
  const art = path.join(__dirname, "source", "whatsapp-web-refined-marketing-artwork.png");
  const icon = path.join(root, "icons", "icon128.png");

  const marqueeText = svgOverlay(1400, 560, `
    <defs>
      <linearGradient id="shade" x1="0" x2="1">
        <stop offset="0" stop-color="#07110f" stop-opacity=".98"/>
        <stop offset=".48" stop-color="#07110f" stop-opacity=".78"/>
        <stop offset=".8" stop-color="#07110f" stop-opacity=".05"/>
      </linearGradient>
    </defs>
    <rect width="1400" height="560" fill="url(#shade)"/>
    <text class="title" x="104" y="290" fill="#f4faf7" font-size="76">Refined</text>
    <text class="copy" x="108" y="336" fill="#aebcb8" font-size="28">WhatsApp™ Web</text>
    <text class="copy" x="108" y="382" fill="#aebcb8" font-size="25">Your space. Your settings.</text>
    <rect x="108" y="416" width="52" height="4" rx="2" fill="#06cf9c"/>
    <text class="copy" x="108" y="464" fill="#d9fdd3" font-size="22">Layout · Privacy · Shortcuts</text>
  `);

  await sharp(art)
    .resize(1400, 560, { fit: "cover", position: "center" })
    .composite([
      { input: marqueeText, left: 0, top: 0 },
      { input: icon, left: 96, top: 86 }
    ])
    .png({ compressionLevel: 9 })
    .toFile(path.join(assets, "promo-marquee-1400x560.png"));

  const smallText = svgOverlay(440, 280, `
    <defs>
      <linearGradient id="shade" x1="0" x2="1">
        <stop offset="0" stop-color="#07110f" stop-opacity=".98"/>
        <stop offset=".68" stop-color="#07110f" stop-opacity=".62"/>
        <stop offset="1" stop-color="#07110f" stop-opacity=".2"/>
      </linearGradient>
    </defs>
    <rect width="440" height="280" fill="url(#shade)"/>
    <text class="title" x="38" y="212" fill="#f4faf7" font-size="43">${escapeXml("Refined")}</text>
    <text class="copy" x="40" y="242" fill="#b9c8c3" font-size="18">WhatsApp™ Web</text>
  `);

  await sharp(art)
    .resize(440, 280, { fit: "cover", position: "right" })
    .composite([
      { input: smallText, left: 0, top: 0 },
      { input: icon, left: 24, top: 36 }
    ])
    .png({ compressionLevel: 9 })
    .toFile(path.join(assets, "promo-small-440x280.png"));

  await sharp(icon).png({ compressionLevel: 9 }).toFile(path.join(assets, "icon-128.png"));
}

/* Every picture comes from the demo page and its made-up chats, never from a
   real WhatsApp account: store/assets is public in the repository and on the
   store listing. */
async function captureScenes(scenes) {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const frames = [];
  for (const { query, panel } of scenes) {
    await page.goto(`${demoUrl}?${query}`, { waitUntil: "load" });
    await page.waitForTimeout(900);
    if (panel) {
      const tab = page.frameLocator(".wr-settings-frame").locator(`[data-panel-target="${panel}"]`);
      await tab.waitFor();
      await tab.click();
      await page.waitForTimeout(250);
    }
    frames.push(await page.screenshot({ type: "png" }));
  }
  await browser.close();
  return frames;
}

const SCENES = [
  { file: "screenshot-1-layout-1280x800.png", query: "sidebar&wide&settings&panel=layout", panel: "layout", label: "Your layout, your way" },
  { file: "screenshot-2-privacy-1280x800.png", query: "sidebar&privacy&settings&panel=privacy", panel: "privacy", label: "Privacy blur" },
  { file: "screenshot-3-folders-1280x800.png", query: "sidebar&wide&hide-ai&hide-channels", panel: null, label: "Folders in the sidebar" },
  { file: "screenshot-4-shortcuts-1280x800.png", query: "sidebar&settings&panel=shortcuts", panel: "shortcuts", label: "Keyboard shortcuts" }
];

async function buildScreenshots() {
  const frames = await captureScenes(SCENES);
  await Promise.all(frames.map((frame, i) => sharp(frame).png({ compressionLevel: 9 }).toFile(path.join(assets, SCENES[i].file))));
}

/* A screenshot with rounded corners, scaled to `width`. */
async function framedShot(frame, width, radius) {
  const height = Math.round((width * 800) / 1280);
  const mask = Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/></svg>`);
  return sharp(frame).resize(width, height).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

/* The README walkthrough and the "demo" promo tiles: the same scenes in a
   loop, each held long enough to read its label. */
async function buildAnimations() {
  const order = [2, 0, 1, 3].map((i) => SCENES[i]);
  const frames = await captureScenes(order);
  const icon = path.join(root, "icons", "icon128.png");
  const smallIcon = await sharp(icon).resize(44, 44).png().toBuffer();
  const HOLD = 2200;

  const gif = (pages, file) => sharp(pages, { join: { animated: true } })
    .gif({ delay: pages.map(() => HOLD), loop: 0, effort: 10 })
    .toFile(path.join(assets, file));

  /* README walkthrough. */
  const preview = await Promise.all(frames.map((frame) => sharp(frame).resize(960, 600).png().toBuffer()));
  await gif(preview, "WA-org-preview.gif");

  /* 1400x560 marquee: text on the left, the demo on the right. */
  const marquee = [];
  for (let i = 0; i < frames.length; i++) {
    const shot = await framedShot(frames[i], 820, 18);
    const text = svgOverlay(1400, 560, `
      <rect width="1400" height="560" fill="#07110f"/>
      <text class="title" x="56" y="258" fill="#06cf9c" font-size="78">refined</text>
      <text class="title" x="58" y="318" fill="#f4faf7" font-size="40">WhatsApp™ <tspan fill="#06cf9c" font-size="28">web</tspan></text>
      <text class="copy" x="58" y="370" fill="#aebcb8" font-size="24">Wider. Calmer. More private.</text>
      <rect x="56" y="408" width="${Math.round(order[i].label.length * 11.5 + 64)}" height="44" rx="22" fill="#12352b" stroke="#1f5a48"/>
      <circle cx="80" cy="430" r="5" fill="#06cf9c"/>
      <text class="copy" x="96" y="438" fill="#d9fdd3" font-size="20">${escapeXml(order[i].label)}</text>
      <text class="copy" x="58" y="508" fill="#8a9a95" font-size="18">Layout · Privacy · Shortcuts</text>
    `);
    marquee.push(await sharp(text).composite([
      { input: icon, left: 56, top: 60 },
      { input: shot, left: 520, top: 24 }
    ]).png().toBuffer());
  }
  await sharp(marquee[0]).png({ compressionLevel: 9 }).toFile(path.join(assets, "promo-marquee-demo-1400x560.png"));
  await gif(marquee, "promo-marquee-demo-1400x560.gif");

  /* 440x280 small tile: title on top, the demo below. */
  const small = [];
  for (let i = 0; i < frames.length; i++) {
    const shot = await framedShot(frames[i], 412, 10);
    const text = svgOverlay(440, 280, `
      <rect width="440" height="280" fill="#07110f"/>
      <text class="title" x="76" y="30" fill="#f4faf7" font-size="22">Refined WhatsApp™ Web</text>
      <text class="copy" x="77" y="52" fill="#aebcb8" font-size="14">${escapeXml(order[i].label)}</text>
    `);
    small.push(await sharp(text).composite([
      { input: smallIcon, left: 16, top: 12 },
      { input: shot, left: 14, top: 68 }
    ]).png().toBuffer());
  }
  await sharp(small[0]).png({ compressionLevel: 9 }).toFile(path.join(assets, "promo-small-demo-440x280.png"));
  await gif(small, "promo-small-demo-440x280.gif");
}

(async () => {
  /* Regenerating overwrites what is in store/assets, so each output type
     needs its own opt-in flag. Never commit captures of a real WhatsApp
     account here: the folder is public. */
  const promos = process.argv.includes("--promos");
  const screenshots = process.argv.includes("--screenshots");
  const animations = process.argv.includes("--animations");
  if (!promos && !screenshots && !animations) {
    console.log("Nothing was overwritten.");
    console.log("Pass --promos, --screenshots and/or --animations to rebuild those assets.");
    return;
  }
  if (promos) await buildPromoAssets();
  if (screenshots) await buildScreenshots();
  if (animations) await buildAnimations();
  console.log("Built Refined WhatsApp™ Web Chrome Web Store assets in store/assets");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

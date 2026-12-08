// The site's own functional gate.
//
// It drives every control a visitor can use on the three tool pages and on
// the contact page, with a real document, and checks that what the page says
// matches what happened: the review list appears, the reading plays and
// pauses, the audio file downloads with real bytes, and the contact message
// reaches the site's own Worker.
//
// Run from the site root with SHIPSITE_URL set to the deployed site:
//   node checks/verify-live.mjs

import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/$/, "");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";

const controls = [];
const downloads = [];
const consoleErrors = [];
const failedRequests = [];
const overflow = [];
const realInput = [];

function record(name, ok, detail) {
  controls.push({ name, ok, detail });
  if (!ok) console.error(`FAIL ${name}: ${detail}`);
}

function realDocument() {
  const raw = process.env.SHIPSITE_FIXTURES;
  if (raw) {
    let manifest = null;
    try {
      manifest = JSON.parse(raw);
    } catch {
      manifest = JSON.parse(fs.readFileSync(raw, "utf8"));
    }
    const dir = manifest.dir || ".cache/fixtures";
    const wanted = (manifest.assignments || []).find(
      (a) => a.tool === "pdf-script-review" && (a.input === "document" || a.kind === "document"),
    );
    const id = wanted && (wanted.fixture || wanted.input);
    const entry = id && manifest.fixtures && manifest.fixtures[id];
    if (entry && entry.file) {
      const file = path.join(process.cwd(), dir, entry.file);
      if (fs.existsSync(file)) return file;
    }
  }
  const dir = path.join(process.cwd(), ".cache/fixtures");
  if (fs.existsSync(dir)) {
    const pdf = fs.readdirSync(dir).find((name) => name.toLowerCase().endsWith(".pdf"));
    if (pdf) return path.join(dir, pdf);
  }
  return null;
}

function wire(page) {
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("[Report Only]") || text.includes("report-only mode")) return;
    consoleErrors.push(text.slice(0, 300));
  });
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (!url.startsWith(BASE)) return;
    failedRequests.push(`${url} ${request.failure()?.errorText || ""}`.slice(0, 200));
  });
  page.on("response", (response) => {
    const url = response.url();
    if (!url.startsWith(BASE)) return;
    if (response.status() >= 400) failedRequests.push(`${url} ${response.status()}`);
  });
}

async function overflowAt(page, where) {
  const value = await page.evaluate(() => {
    const doc = document.documentElement;
    return { scroll: doc.scrollWidth, client: doc.clientWidth };
  });
  if (value.scroll > value.client + 1) overflow.push(`${where}: ${value.scroll}>${value.client}`);
}

async function runTool(page, route, label, documentPath) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-tool-id="pdf-script-review"]');
  await overflowAt(page, `${label} 1440`);

  const fileInput = page.locator('input[type="file"]').first();
  if (documentPath) {
    await fileInput.setInputFiles(documentPath);
  } else {
    await page.locator("#paste").fill(
      "The review begins here. This paragraph is the first one that will be read aloud to the visitor.",
    );
  }
  const primary = page.locator(".tool-actions button.btn-primary");
  record(`${label}: primary ready`, (await primary.textContent())?.trim() === "Review this document", await primary.textContent());

  const started = Date.now();
  await primary.click();
  await page.waitForSelector('[data-tool-id="pdf-script-review"][data-state="result"]', { timeout: 8 * 60 * 1000 });
  const seconds = Math.round((Date.now() - started) / 1000);

  const rows = page.locator(".paras li[data-paragraph-id]");
  const rowCount = await rows.count();
  record(`${label}: paragraphs listed`, rowCount > 0, `${rowCount} paragraphs`);
  const head = (await page.locator(".review-head").textContent()) || "";
  record(`${label}: page count shown`, /Page \d+/.test(head), head.replace(/\s+/g, " ").slice(0, 160));
  const firstPage = (await page.locator(".page-label").first().textContent())?.trim();
  record(`${label}: page attribution`, Boolean(firstPage && firstPage !== "—"), firstPage || "");

  // Voice select
  const voice = page.locator("#voice");
  const options = await voice.locator("option").count();
  record(`${label}: voices offered`, options >= 2, `${options} device voices`);
  const second = await voice.locator("option").nth(1).getAttribute("value");
  await voice.selectOption(second);
  record(`${label}: voice switch`, (await voice.inputValue()) === second, second || "");

  // Edit a paragraph
  const editBtn = page.locator('.paras li[data-paragraph-id] .row-actions button.quiet', { hasText: "Edit" }).first();
  await editBtn.click();
  const editBox = page.locator('.paras li[data-paragraph-id] textarea.input').first();
  await editBox.fill("This paragraph was edited by the visitor before it was read aloud.");
  await page.locator('.paras li[data-paragraph-id] button', { hasText: "Save the text" }).first().click();
  const edited = (await page.locator(".paras .para-text").first().textContent()) || "";
  record(`${label}: paragraph edited`, edited.includes("edited by the visitor"), edited.slice(0, 80));

  // Reorder
  const upButtons = page.locator('.paras li[data-paragraph-id] .row-actions button.quiet', { hasText: "Move up" });
  const secondUp = upButtons.nth(1);
  if (await secondUp.count()) {
    const before = (await page.locator(".paras .para-text").nth(1).textContent()) || "";
    await secondUp.click();
    const after = (await page.locator(".paras .para-text").nth(0).textContent()) || "";
    record(`${label}: paragraph reordered`, before !== after, `moved: ${after.slice(0, 50)}`);
  }

  // Play, pause, resume, seek
  const play = page.locator(".play-controls button.btn-primary");
  await play.click();
  await page.waitForSelector(".paras li.row-speaking", { timeout: 20000 });
  const speaking = (await page.locator(".paras li.row-speaking").count()) > 0;
  record(`${label}: paragraph highlighted while read`, speaking, `${await page.locator(".paras li.row-speaking").count()} speaking`);
  const bars = await page.locator(".equalizer.playing").count();
  record(`${label}: speaking bars`, bars > 0, `${bars} bar groups`);

  const clock = page.locator(".rail .time").first();
  const firstClock = (await clock.textContent()) || "";
  await page.waitForTimeout(1600);
  const secondClock = (await clock.textContent()) || "";
  record(`${label}: elapsed time moves`, firstClock !== secondClock, `${firstClock.trim()} -> ${secondClock.trim()}`);

  const pause = page.locator(".play-controls button.btn-primary");
  await pause.click();
  const pausedLabel = ((await pause.textContent()) || "").trim();
  record(`${label}: pause label`, pausedLabel === "Pause" || pausedLabel === "Resume", pausedLabel);
  const frozen = (await clock.textContent()) || "";
  await page.waitForTimeout(900);
  const stillFrozen = (await clock.textContent()) || "";
  record(`${label}: pause stops the clock`, frozen === stillFrozen, `${frozen.trim()} == ${stillFrozen.trim()}`);

  // Seek: click in the listening progress bar and check the clock moved.
  const bar = page.locator('.rail .progress[role="progressbar"]').first();
  const box = await bar.boundingBox();
  if (box) {
    const before = (await clock.textContent()) || "";
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
    await page.waitForTimeout(600);
    const after = (await clock.textContent()) || "";
    record(`${label}: seek moves the position`, before !== after, `${before.trim()} -> ${after.trim()}`);
  } else {
    record(`${label}: seek moves the position`, false, "no listening progress bar");
  }

  // Space toggles pause and resume.
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("Space");
  await page.waitForTimeout(400);
  const spaceLabel = ((await page.locator(".play-controls button.btn-primary").textContent()) || "").trim();
  record(`${label}: space toggles playback`, spaceLabel !== pausedLabel, `${pausedLabel} -> ${spaceLabel}`);

  // Download the audio file.
  const exportButton = page.locator(".rail button.btn-secondary").last();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 5 * 60 * 1000 }),
    exportButton.click(),
  ]);
  const file = await download.path();
  const bytes = fs.readFileSync(file);
  const head4 = bytes.subarray(0, 4).toString("latin1");
  const name = download.suggestedFilename();
  const isWav = head4.startsWith("RIFF");
  const isMp3 = head4 === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  const ok = (isWav || isMp3) && bytes.length > 1000;
  record(`${label}: audio downloaded`, ok, `${name} ${bytes.length} bytes head=${JSON.stringify(head4)}`);
  downloads.push({
    name: isMp3 ? "mp3" : "wav",
    ok,
    type: isMp3 ? "MP3/ID3" : "RIFF/WAVE",
    bytes: bytes.length,
  });

  // The result and its controls sit inside the first screen on a desktop.
  const fits = await page.evaluate(() => {
    const wanted = [
      document.querySelector("[data-tool-id]"),
      document.querySelector(".rail"),
    ].filter(Boolean);
    return wanted.every((el) => el.getBoundingClientRect().bottom <= window.innerHeight + 2);
  });
  record(`${label}: result inside the first screen`, fits, `viewport ${await page.evaluate(() => window.innerHeight)}`);

  realInput.push({
    tool: "pdf-script-review",
    fixtures: documentPath ? [path.basename(documentPath)] : ["pasted-text"],
    ok: rowCount > 0,
    finished: true,
    seconds,
    detail: `${rowCount} paragraphs, ${head.replace(/\s+/g, " ").slice(0, 60)}`,
  });
}

async function runContact(page) {
  await page.goto(`${BASE}/contact/`, { waitUntil: "domcontentloaded" });
  await overflowAt(page, "contact 1440");
  await page.locator('form[data-shipsite-contact] input[type="email"]').fill("visitor@example.com");
  await page.locator('form[data-shipsite-contact] textarea[name="message"]').fill(
    "The page read my PDF but the export produced no file. Please help.",
  );
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForSelector("[data-form-status]", { timeout: 30000 });
  const status = ((await page.locator("[data-form-status]").textContent()) || "").trim();
  record("contact: message stored", status.toLowerCase().includes("saved"), status.slice(0, 120));
}

async function phoneRun(browser, documentPath) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  await context.addInitScript(() => {
    delete Navigator.prototype.gpu;
  });
  const page = await context.newPage();
  wire(page);
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await overflowAt(page, "home 390");
  const fileInput = page.locator('input[type="file"]').first();
  if (documentPath) await fileInput.setInputFiles(documentPath);
  else await page.locator("#paste").fill("A phone visitor reads this paragraph aloud in the browser.");
  const primary = page.locator(".tool-actions button.btn-primary");
  await primary.click();
  await page.waitForSelector('[data-tool-id="pdf-script-review"][data-state="result"]', { timeout: 8 * 60 * 1000 });
  const rows = await page.locator(".paras li[data-paragraph-id]").count();
  record("phone: core job runs", rows > 0, `${rows} paragraphs on a 390px phone`);
  const plays = page.locator(".play-controls button.btn-primary");
  await plays.scrollIntoViewIfNeeded();
  await plays.click();
  await page.waitForSelector(".paras li.row-speaking", { timeout: 20000 });
  record("phone: reads aloud", true, "paragraph highlighted");
  await overflowAt(page, "home result 390");
  await context.close();
}

const documentPath = realDocument();
if (!documentPath) console.error("No real PDF fixture found; the paste path is used instead.");

const browserType = BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  wire(page);
  await runTool(page, "/", "home", documentPath);
  await runTool(page, "/read-pdf-aloud/", "read-pdf-aloud", documentPath);
  await runTool(page, "/pdf-to-mp3/", "pdf-to-mp3", documentPath);
  await runContact(page);
  await context.close();

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const phonePage = await phone.newPage();
  wire(phonePage);
  await phonePage.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await overflowAt(phonePage, "home 390 (chromium)");
  await phone.close();

  if (BROWSER === "chromium") {
    await phoneRun(browser, documentPath);
  }
} finally {
  await browser.close();
}

const failed = controls.filter((entry) => !entry.ok);
const ok = failed.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0 && overflow.length === 0;
console.log(
  `VERIFY_LIVE ${JSON.stringify({
    controls,
    downloads,
    realInput,
    overflow,
    consoleErrors,
    failedRequests,
  })}`,
);
process.exit(ok ? 0 : 1);

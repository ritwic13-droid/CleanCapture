import { putCapture } from './db.js';
import { ffStart, ffCommand, ffRecording } from './ffrec.js';

const MIN_GAP = 550;      // Chrome allows max 2 captureVisibleTab calls per second
const MAX_FRAMES = 150;     // about 75 s of capturing at Chrome's 2-per-second limit
let lastShot = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const send = (tabId, msg) => chrome.tabs.sendMessage(tabId, msg);
const badge = (tabId, text, color = '#2563eb') => {
  chrome.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
};

function toBlob(dataUrl) {
  const [head, b64] = dataUrl.split(',');
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: head.match(/:(.*?);/)[1] });
}
async function shot(tab) {
  const wait = lastShot + MIN_GAP - Date.now();
  if (wait > 0) await sleep(wait);
  const url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  lastShot = Date.now();
  return toBlob(url);
}
async function finish(tab, frames, w, h, coverage = null) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await putCapture({ id, created: Date.now(), title: tab.title || 'capture', frames, w, h, coverage });
  badge(tab.id, '');
  await chrome.tabs.create({ url: chrome.runtime.getURL('editor.html?id=' + id), index: tab.index + 1 });
}

async function runVisible(tab) {
  const blob = await shot(tab);
  const v = await send(tab.id, { t: 'viewport' });
  await finish(tab, [{ blob, vw: v.vw, sx: 0, sy: 0, sw: v.vw, sh: v.vh, dx: 0, dy: 0 }], v.vw, v.vh);
}

async function runArea(tab, r) {
  const blob = await shot(tab);
  await finish(tab, [{ blob, vw: r.vw, sx: r.x, sy: r.y, sw: r.w, sh: r.h, dx: 0, dy: 0 }], r.w, r.h);
}

async function runFull(tab) {
  const info = await send(tab.id, { t: 'prepare' });
  try {
    // Web apps often scroll their content in an inner panel, not the window: capture whichever holds more.
    if (await send(tab.id, { t: 'rootVsInner' }) === 'inner') return await runElement(tab);   // panel chosen in S.el
    const maxY = Math.max(0, info.totalH - info.vh);
    const ys = [];
    for (let y = 0; y < maxY; y += info.vh) ys.push(y);
    ys.push(maxY);
    const frames = [];
    let last = -1, bottom = info.vh;
    const limit = ys.length > MAX_FRAMES;
    for (let i = 0; i < ys.length && i < MAX_FRAMES; i++) {
      const r = await send(tab.id, { t: 'scroll', y: ys[i], i });
      if (r.y === last) break;
      last = r.y;
      badge(tab.id, Math.round(((i + 1) / ys.length) * 100) + '%');
      frames.push({ blob: await shot(tab), vw: info.vw, sx: 0, sy: 0, sw: info.vw, sh: info.vh, dx: 0, dy: r.y });
      bottom = r.y + info.vh;
    }
    await send(tab.id, { t: 'restore' });
    const H = Math.min(info.totalH, bottom);
    await finish(tab, frames, info.vw, H, { limit, missing: H < info.totalH - 2, fullW: info.vw, fullH: info.totalH });
  } catch (e) {
    await send(tab.id, { t: 'restore' }).catch(() => {});
    throw e;
  }
}

// Whole-element capture: walk the element's content in a grid of tiles (docs/RECORDING_PLAN.md §14).
async function runElement(tab) {
  try {
    const { W, H } = await send(tab.id, { t: 'tilePrepare' });
    const frames = [];
    let right = 0, bottom = 0, limit = false, y = 0;
    rows: while (y < H - 0.5) {
      let x = 0, nextY = null;
      while (x < W - 0.5) {
        if (frames.length >= MAX_FRAMES) { limit = true; break rows; }
        const t = await send(tab.id, { t: 'tileArrange', x, y });
        if (!t || t.sw < 1 || t.sh < 1) break;
        frames.push({ blob: await shot(tab), vw: t.vw, sx: t.sx, sy: t.sy, sw: t.sw, sh: t.sh, dx: t.dx, dy: t.dy });
        right = Math.max(right, t.dx + t.sw); bottom = Math.max(bottom, t.dy + t.sh);
        badge(tab.id, Math.min(99, Math.round((bottom / H) * 100)) + '%');
        if (nextY === null) nextY = t.dy + t.sh;
        if (t.dx + t.sw <= x + 0.5) break;               // can't move further right
        x = t.dx + t.sw;
      }
      if (nextY === null || nextY <= y + 0.5) break;     // can't move further down
      y = nextY;
    }
    await send(tab.id, { t: 'restore' });
    if (!frames.length) throw new Error('Nothing of this element is visible to capture.');
    const missing = right < W - 2 || bottom < H - 2;
    await finish(tab, frames, Math.round(right), Math.round(bottom), { limit, missing, fullW: W, fullH: H });
  } catch (err) {
    await send(tab.id, { t: 'restore' }).catch(() => {});
    throw err;
  }
}

// "Dropdowns & menus": countdown, then freeze the page (docs/RECORDING_PLAN.md §15).
async function runTimer(tab, seconds = 5) {
  const r = await send(tab.id, { t: 'timerCountdown', seconds: Math.min(60, Math.max(3, +seconds || 5)) });
  if (!r) return;
  const wait = lastShot + MIN_GAP - Date.now();
  if (wait > 0) await sleep(wait);
  const url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  lastShot = Date.now();
  // The page shows the frozen image; the user's choice comes back as a 'frozenPicked' message.
  await send(tab.id, { t: 'freezeShow', url, rects: r.rects, vw: r.vw });
}

function fail(tab, e) {
  console.warn('CleanCapture:', e);
  badge(tab.id, 'ERR', '#dc2626');
  setTimeout(() => badge(tab.id, ''), 4000);
}

async function start(mode, tab, purpose = 'shot', seconds = 5) {
  if (!tab || tab.id == null) throw new Error('No active tab');
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['field-tokens.js', 'content.js'] });
  } catch (e) {
    if (mode === 'visible') {      // browser pages can't be scripted but may still be photographed
      const blob = await shot(tab);
      const bmp = await createImageBitmap(blob);
      return finish(tab, [{ blob, vw: bmp.width, sx: 0, sy: 0, sw: bmp.width, sh: bmp.height, dx: 0, dy: 0 }], bmp.width, bmp.height);
    }
    throw new Error('This page cannot be captured (browser pages and the Web Store block extensions). Try "This tab".');
  }
  if (mode === 'timer') { runTimer(tab, seconds).catch(e => fail(tab, e)); return; }
  if (mode === 'area') return void await send(tab.id, { t: 'pickArea', purpose });
  if (mode === 'element') return void await send(tab.id, { t: 'pickElement', purpose });
  const run = mode === 'full' ? runFull : runVisible;
  run(tab).catch(e => fail(tab, e));
}

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (msg.t === 'start') {
    chrome.tabs.get(msg.tabId)
      .then(tab => start(msg.mode, tab, msg.purpose, msg.seconds))
      .then(() => respond({ ok: true }), e => respond({ ok: false, error: e.message }));
    return true;
  }
  if (msg.t === 'picked' && msg.purpose === 'record' && sender.tab) {
    recordInPage(sender.tab).catch(e => { fail(sender.tab, e); send(sender.tab.id, { t: 'recEnd', error: e.message }).catch(() => {}); });
    return;
  }
  if (msg.t === 'recGo' && sender.tab) {
    recGo(sender.tab, msg).then(() => respond({ ok: true }), e => { fail(sender.tab, e); respond({ ok: false, error: e.message }); });
    return true;
  }
  if (msg.target === 'offscreen' && !chrome.offscreen) { ffCommand(msg.t, msg); return; }   // Firefox: recorder lives here
  if (msg.t === 'recSaved') { recSaved(msg); return; }
  if (msg.t === 'recPing') return;
  if (msg.t === 'recStatus') {                         // also true if the background restarted mid-recording
    const offscreenUp = chrome.runtime.getContexts ? chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] }).then(c => c.length > 0).catch(() => false) : Promise.resolve(false);
    offscreenUp.then(up => respond({ recording: recTabId != null || ffRecording() || up }));
    return true;
  }
  if (msg.t === 'recStopNow') {
    if (FIREFOX) ffCommand('stop'); else chrome.runtime.sendMessage({ target: 'offscreen', t: 'stop' }).catch(() => {});
    return;
  }
  if (msg.t === 'frozenPicked' && sender.tab) {
    const r = msg.rect;
    finish(sender.tab, [{ blob: toBlob(msg.url), vw: msg.vw, sx: r.x, sy: r.y, sw: r.w, sh: r.h, dx: 0, dy: 0 }], Math.round(r.w), Math.round(r.h)).catch(e => fail(sender.tab, e));
    return;
  }
  if (msg.t === 'picked' && sender.tab) {
    const run = msg.mode === 'area' ? runArea(sender.tab, msg.rect) : runElement(sender.tab);
    run.catch(e => fail(sender.tab, e));
  }
});

// The finished recording is stored; close the overlay and open the video editor next to the page.
function recSaved(msg) {
  recTabId = null; badge(msg.tabId, '');
  if (msg.tabId != null) send(msg.tabId, { t: 'recEnd', discarded: !!msg.discarded }).catch(() => {});
  chrome.offscreen?.closeDocument().catch(() => {});
  if (msg.id) chrome.tabs.get(msg.tabId).catch(() => null).then(tab => chrome.tabs.create({
    url: chrome.runtime.getURL('video.html?id=' + msg.id), ...(tab ? { index: tab.index + 1, windowId: tab.windowId } : {})
  }));
}

/* ---------- recording a picked element or area of this tab (Chrome) ----------
   No share dialog: tabCapture records the tab the user invoked the extension on.
   The recording itself runs in offscreen.html; the overlay in the page sends its
   pause / resume / frame / stop commands straight to it. See docs/RECORDING_PLAN.md. */
let recTabId = null;
async function ensureOffscreen() {
  const has = await chrome.runtime.getContexts?.({ contextTypes: ['OFFSCREEN_DOCUMENT'] }).then(c => c.length > 0).catch(() => false);
  if (has) return;
  await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['USER_MEDIA'], justification: 'Record the current tab after the user picks an area or element to record.' });
}
const FIREFOX = !chrome.offscreen && !!chrome.tabs.captureTab;
// Picked: show the ready frame and panel in the page. Nothing is recorded until the user
// presses Start recording there; the page then sends recGo (after its countdown).
async function recordInPage(tab) {
  if (!FIREFOX && (!chrome.tabCapture || !chrome.offscreen)) throw new Error('This browser cannot record part of a page.');
  if (recTabId != null || ffRecording()) throw new Error('A recording is already running.');
  await send(tab.id, { t: 'recReady' });
}
async function recGo(tab, msg) {
  if (recTabId != null || ffRecording()) throw new Error('A recording is already running.');
  const rect = msg.rect;
  recTabId = tab.id;
  try {
    if (FIREFOX) await ffStart({ tab, rect, dpr: msg.dpr, onSaved: recSaved });
    else {
      await ensureOffscreen();
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
      const r = await chrome.runtime.sendMessage({ target: 'offscreen', t: 'start', streamId, rect, vw: rect.vw, vh: rect.vh, dpr: msg.dpr || 1, tabId: tab.id, title: tab.title });
      if (!r?.ok) throw new Error(r?.error || 'Could not start recording.');
    }
    badge(tab.id, 'REC', '#dc2626');
  } catch (e) {
    recTabId = null;
    chrome.offscreen?.closeDocument().catch(() => {});
    throw e;
  }
}
// Leaving or closing the page ends the recording; the editor opens with what was captured.
const stopFor = tabId => {
  if (tabId !== recTabId) return;
  if (FIREFOX) ffCommand('stop'); else chrome.runtime.sendMessage({ target: 'offscreen', t: 'stop' }).catch(() => {});
};
chrome.tabs.onRemoved.addListener(stopFor);
chrome.tabs.onUpdated.addListener((tabId, info) => { if (info.status === 'loading') stopFor(tabId); });

// First install only (not updates): a short welcome page (docs/FLOWMAP.md F4).
// Remembered in the extension's own storage, because some setups report "install" again on restart.
const flags = () => new Promise((res, rej) => { const r = indexedDB.open('cleancapture-flags', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function welcomeOnce() {
  const db = await flags();
  const seen = await new Promise(res => { const q = db.transaction('f').objectStore('f').get('welcomed'); q.onsuccess = () => res(!!q.result); q.onerror = () => res(false); });
  if (!seen) {
    await new Promise(res => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(true, 'welcomed'); t.oncomplete = t.onerror = res; });
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
  db.close();
}
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') welcomeOnce().catch(() => {}); });

chrome.commands.onCommand.addListener((cmd, tab) => {
  const mode = cmd.replace('capture-', '');
  start(mode, tab).catch(e => fail(tab, e));
});

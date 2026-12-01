import { clearCaptures } from './db.js';
const $ = s => document.querySelector(s), err = $('#err');

// Screenshot / Record switch (remembers the last choice on this device)
function setKind(kind) {
  $('#p-shot').hidden = kind !== 'shot';
  $('#p-rec').hidden = kind !== 'rec';
  try { localStorage.setItem('kind', kind); } catch {}
}
for (const r of document.querySelectorAll('input[name=kind]')) r.addEventListener('change', () => setKind(r.value));
let saved = 'shot';
try { saved = localStorage.getItem('kind') || 'shot'; } catch {}
document.querySelector(`input[name=kind][value=${saved === 'rec' ? 'rec' : 'shot'}]`).checked = true;
setKind(saved === 'rec' ? 'rec' : 'shot');

// Recording part of the current page: tabCapture in Chrome/Edge, tabs.captureTab in Firefox.
if (!((chrome.tabCapture && chrome.offscreen && 'MediaStreamTrackProcessor' in window) || chrome.tabs.captureTab)) {
  for (const b of document.querySelectorAll('.needs-crop')) b.hidden = true;
  $('#nocrop').hidden = false;
}

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
async function start(mode, purpose, seconds) {
  err.textContent = '';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const r = await chrome.runtime.sendMessage({ t: 'start', mode, purpose, seconds, tabId: tab.id });
  if (r?.ok) window.close();
  else err.textContent = r?.error || 'Capture failed.';
}
for (const b of document.querySelectorAll('button[data-mode]:not([data-mode=timer])')) b.addEventListener('click', () => start(b.dataset.mode, 'shot'));

// Dropdowns & menus: explain it the first time (and whenever ? is pressed), remember the delay.
const info = $('#menuinfo'), help = $('#menuhelp');
// The time to open the menu: a picker beside the button and the same choice in the explainer, kept in sync.
const DELAYS = ['3', '5', '10', '15'];
const sel = $('#menudelay');
const delay = () => +sel.value;
const setDelay = v => {
  v = DELAYS.includes(String(v)) ? String(v) : '5';
  sel.value = v; store.set('menuDelay', v);
  const r = document.querySelector(`input[name=delay][value="${v}"]`); if (r) r.checked = true;
  $('#menusub').textContent = `Open a menu; the page freezes in ${v} s`;
};
setDelay(store.get('menuDelay') || '5');
sel.addEventListener('change', () => setDelay(sel.value));
for (const r of document.querySelectorAll('input[name=delay]')) r.addEventListener('change', () => setDelay(r.value));
const showInfo = on => { info.hidden = !on; help.setAttribute('aria-expanded', on); if (on) $('#menustart').focus(); };
$('#menubtn').addEventListener('click', () => (store.get('menuSeen') ? start('timer', 'shot', delay()) : showInfo(true)));
help.addEventListener('click', () => showInfo(info.hidden));
$('#menustart').addEventListener('click', () => { store.set('menuSeen', '1'); start('timer', 'shot', delay()); });
$('#menucancel').addEventListener('click', () => { showInfo(false); $('#menubtn').focus(); });

// Browser-protected pages (settings, new tab, extension stores) can't be captured: say so up front.
chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  const u = tab?.url || '';
  const blocked = /^(chrome|edge|brave|opera|vivaldi|about|chrome-extension|moz-extension|view-source|devtools|chrome-search):/i.test(u) ||
    /^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore|addons\.mozilla\.org|microsoftedge\.microsoft\.com\/addons)/i.test(u);
  if (!blocked) return;
  for (const b of document.querySelectorAll('button[data-mode], button[data-rec], #menuhelp, #menudelay')) b.disabled = true;
  $('#restricted').hidden = false;
}).catch(() => {});

// Keyboard shortcuts live in the browser's own settings page.
$('#keys').addEventListener('click', () => {
  if (chrome.commands?.openShortcutSettings) chrome.commands.openShortcutSettings();
  else chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  window.close();
});
for (const b of document.querySelectorAll('button[data-rec]')) b.addEventListener('click', () => start(b.dataset.rec, 'record'));
for (const b of document.querySelectorAll('button[data-open]')) b.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL(b.dataset.open) });
  window.close();
});
// While a recording is running, say so and offer Stop (instead of an error after picking an option).
chrome.runtime.sendMessage({ t: 'recStatus' }).then(r => {
  if (!r?.recording) return;
  $('#recnow').hidden = false;
  $('#recstop').addEventListener('click', () => { chrome.runtime.sendMessage({ t: 'recStopNow' }); window.close(); });
}).catch(() => {});
$('#clear').addEventListener('click', async () => {
  await clearCaptures();
  $('#cleared').textContent = 'Cleared.';
});

// Always show which version is installed.
$('#ver').textContent = 'Version ' + chrome.runtime.getManifest().version;

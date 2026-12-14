(() => {
  if (window.__cleanCapture) return;
  window.__cleanCapture = true;

  const S = { style: null, orig: null, el: null, elOrig: null, elBehavior: null };
  const settle = (ms = 140) => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms))));
  const root = () => document.scrollingElement || document.documentElement;
  const Z = '2147483647';
  // Lens Night tokens (generated into field-tokens.js from tokens/field.tokens.json). Overlays are instrument chrome: always Night.
  const FIELD_CSS = globalThis.__FIELD_CSS || '';
  const F = {};
  for (const m of FIELD_CSS.matchAll(/--cc-([\w-]+):\s*([^;}]+)/g)) F[m[1].replace(/-(\w)/g, (_, c) => c.toUpperCase())] = m[2].trim();
  Object.assign(F, Object.fromEntries(Object.entries({ surface: '#07080A', surfaceRaised: '#111316', ink: '#EEF1EC', inkMuted: '#AEB5B0', lineStrong: '#7C848E', signal: '#C6FF3D', signalText: '#C6FF3D', alarm: '#A3000F', alarmDot: '#FF5A5A' }).filter(([k]) => !F[k])));
  // Lens viewfinder corners on whatever is being framed: lime marks inside a lime line, with a dark
  // outline outside it so the frame reads on light and dark websites alike.
  const CORNERS = (c = F.signal, l = 18, t = 4) => {
    const g = `linear-gradient(${c},${c})`, h = `${l}px ${t}px`, v = `${t}px ${l}px`;
    return `background-image:${Array(8).fill(g).join(',')};background-repeat:no-repeat;` +
      `background-size:${[h, v, h, v, h, v, h, v].join(',')};` +
      'background-position:0 0,0 0,100% 0,100% 0,0 100%,0 100%,100% 100%,100% 100%';
  };
  const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,monospace';
  const UI = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

  function addStyle() {
    if (S.style) return;
    S.style = document.createElement('style');
    S.style.textContent =
      'html{scroll-behavior:auto!important;scrollbar-width:none!important}' +
      'html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}';
    document.documentElement.appendChild(S.style);
  }
  // After the first frame, floating headers/banners would repeat in every slice: hide them.
  // Inline !important styles (not a page stylesheet) so this also reaches open shadow roots,
  // and it runs again after every scroll because many sites only make a bar fixed or sticky
  // once the page has scrolled (e.g. a compact header that slides in).
  const FLOAT = new Map();                                 // element -> its original inline values
  function* allElements(r = document.body) {
    for (const el of r.querySelectorAll('*')) {
      yield el;
      if (el.shadowRoot) yield* allElements(el.shadowRoot);
    }
  }
  function floatHide(el, p) {
    if (FLOAT.has(el)) return;
    const st = el.style, keep = k => [st.getPropertyValue(k), st.getPropertyPriority(k)];
    FLOAT.set(el, { visibility: keep('visibility'), position: keep('position'), inset: keep('inset') });
    if (p === 'fixed') st.setProperty('visibility', 'hidden', 'important');
    else { st.setProperty('position', 'relative', 'important'); st.setProperty('inset', 'auto', 'important'); }
  }
  // keep: the captured element. It and its ancestors stay. Fixed boxes inside it stay too (they are part of
  // what was picked), but not ones that only turn fixed after scrolling: those are floating bars.
  const PREFIXED = new Set();
  function markFloating(keep = null, initial = false) {
    for (const el of allElements()) {
      if (FLOAT.has(el) || PREFIXED.has(el) || (keep && (el === keep || el.contains(keep)))) continue;
      const p = getComputedStyle(el).position;
      if (p === 'fixed') {
        if (keep && initial && keep.contains(el)) PREFIXED.add(el); else floatHide(el, p);
      } else if (p === 'sticky') floatHide(el, p);
    }
  }
  function unmarkFloating() {
    for (const [el, o] of FLOAT) for (const k in o) {
      if (o[k][0]) el.style.setProperty(k, o[k][0], o[k][1]); else el.style.removeProperty(k);
    }
    FLOAT.clear(); PREFIXED.clear();
  }
  function restore() {
    unmarkFloating();
    S.style?.remove(); S.style = null;
    if (S.el && S.elOrig) {
      S.el.scrollTop = S.elOrig.top; S.el.scrollLeft = S.elOrig.left;
      S.el.style.scrollBehavior = S.elBehavior || '';
    }
    for (const { a, top, left, sb } of (T.saved || []).slice().reverse()) { a.scrollTop = top; a.scrollLeft = left; a.style.scrollBehavior = sb; }
    T.saved = []; T.el = null; T.ow = T.oh = 0;
    if (S.orig) window.scrollTo(S.orig.x, S.orig.y);
    S.orig = S.elOrig = S.el = null;
  }

  const scrollable = el => {
    if (!el || el === document.documentElement || el === document.body || el === root()) return false;
    if (el.scrollHeight - el.clientHeight < 8 || el.clientHeight < 40) return false;
    return /auto|scroll|overlay/.test(getComputedStyle(el).overflowY);
  };
  const scrollParent = el => { while (el && !scrollable(el)) el = el.parentElement; return el; };



  function hint(text) {
    const h = document.createElement('div');
    h.setAttribute('role', 'status');
    h.textContent = text;
    h.style.cssText = `all:initial;position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:${Z};background:${F.surfaceRaised};color:${F.ink};font:500 14px/20px ${UI};padding:10px 14px;border:2px solid ${F.lineStrong};border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.35);pointer-events:none`;
    document.documentElement.appendChild(h);
    return h;
  }

  // High-contrast crosshair: white outline around a dark core with a red centre, readable on any page.
  const CROSS = 'url("data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><g fill="none" stroke-linecap="square">' +
    '<path d="M16 2v10M16 20v10M2 16h10M20 16h10" stroke="#fff" stroke-width="5"/>' +
    '<path d="M16 2v10M16 20v10M2 16h10M20 16h10" stroke="#0B0B0C" stroke-width="2"/></g>' +
    '<circle cx="16" cy="16" r="2.5" fill="#C6FF3D" stroke="#07080A" stroke-width="1.5"/></svg>') + '") 16 16, crosshair';

  function pickArea(purpose = 'shot') {
    const ov = document.createElement('div');
    ov.style.cssText = `all:initial;position:fixed;inset:0;z-index:${Z};background:rgba(0,0,0,.25)`;
    ov.style.cursor = CROSS;
    const box = document.createElement('div');
    box.style.cssText = `all:initial;position:fixed;display:none;border:2px solid ${F.signal};outline:1px solid ${F.surface};${CORNERS()};box-shadow:0 0 0 99999px rgba(0,0,0,.45);pointer-events:none;box-sizing:border-box`;
    // Guide lines across the whole window: visible even where a site blocks custom cursors.
    const line = `all:initial;position:fixed;display:none;pointer-events:none;background:${F.surface};box-shadow:0 0 0 1px rgba(255,255,255,.9)`;
    const gx = document.createElement('div'), gy = document.createElement('div');
    gx.style.cssText = line + ';left:0;right:0;height:1px'; gy.style.cssText = line + ';top:0;bottom:0;width:1px';
    const size = document.createElement('div');
    size.style.cssText = `all:initial;position:fixed;display:none;pointer-events:none;background:${F.surface};color:${F.ink};font:600 12px/1 ${MONO};padding:6px 8px;border:1px solid ${F.signal};border-radius:8px;font-variant-numeric:tabular-nums`;
    ov.append(box, gx, gy, size);
    const TIP = (purpose === 'record' ? 'Drag to select the area to record' : 'Drag to select an area') + ' · Enter for the whole visible page · Esc to cancel';
    const tip = hint(TIP);
    document.documentElement.appendChild(ov);
    let x0 = null, y0 = null, rect = null;
    const done = () => { ov.remove(); tip.remove(); removeEventListener('keydown', key, true); };
    const finish = async r => {
      done();
      await settle(60);
      if (purpose === 'record') { REC.el = null; REC.whole = false; REC.tall = false; recPrepare(r); }
      chrome.runtime.sendMessage({ t: 'picked', mode: 'area', purpose, dpr: devicePixelRatio, rect: { ...r, vw: innerWidth, vh: innerHeight } });
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish({ x: 0, y: 0, w: innerWidth, h: innerHeight }); }
    };
    addEventListener('keydown', key, true);
    const guides = (x, y) => {
      gx.style.display = gy.style.display = 'block';
      gx.style.top = y + 'px'; gy.style.left = x + 'px';
    };
    ov.addEventListener('pointerdown', e => {
      e.preventDefault(); ov.setPointerCapture(e.pointerId);
      x0 = e.clientX; y0 = e.clientY; rect = null; ov.style.background = 'transparent'; box.style.display = 'block';
      Object.assign(box.style, { left: x0 + 'px', top: y0 + 'px', width: '0px', height: '0px' });
    });
    ov.addEventListener('pointermove', e => {
      const cx = Math.min(Math.max(e.clientX, 0), innerWidth), cy = Math.min(Math.max(e.clientY, 0), innerHeight);
      guides(cx, cy);
      if (x0 == null) return;
      rect = { x: Math.min(x0, cx), y: Math.min(y0, cy), w: Math.abs(cx - x0), h: Math.abs(cy - y0) };
      Object.assign(box.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
      size.textContent = `${Math.round(rect.w)} × ${Math.round(rect.h)}`;
      size.style.display = 'block';
      const sw = size.offsetWidth, sh = size.offsetHeight;
      Object.assign(size.style, { left: Math.min(innerWidth - sw - 4, cx + 14) + 'px', top: Math.min(innerHeight - sh - 4, cy + 14) + 'px' });
    });
    ov.addEventListener('pointerup', () => {
      const min = purpose === 'record' ? 40 : 5;
      if (!rect || rect.w < min || rect.h < min) {        // a click or a tiny drag: stay open and say why
        x0 = y0 = null; rect = null; box.style.display = size.style.display = 'none'; ov.style.background = 'rgba(0,0,0,.25)';
        tip.textContent = `Drag a bigger area (at least ${min} × ${min}) · Enter for the whole visible page · Esc to cancel`;
        return;
      }
      finish(rect);
    });
  }

  // Inspector-style picker: highlights whatever is under the pointer; click captures that element.
  function pickElement(purpose = 'shot') {
    const box = document.createElement('div');
    box.style.cssText = `all:initial;position:fixed;display:none;z-index:${Z};border:2px solid ${F.signal};outline:1px solid ${F.surface};background-color:rgba(198,255,61,.10);${CORNERS()};pointer-events:none;box-sizing:border-box`;
    const tag = document.createElement('div');
    tag.style.cssText = `all:initial;position:fixed;display:none;z-index:${Z};background:${F.surface};color:${F.ink};font:600 12px/1.4 ${MONO};padding:3px 7px;border:1px solid ${F.signal};border-radius:8px;pointer-events:none;white-space:nowrap;max-width:90vw;overflow:hidden;text-overflow:ellipsis`;
    const tip = hint(`Click the element to ${purpose === 'record' ? 'record' : 'capture'} · ↑ parent · ↓ child · Enter confirm · Esc cancel`);
    document.documentElement.append(box, tag);
    let cur = null, hovered = null;
    const trail = [];                                  // elements we climbed up from, for ↓
    const describe = el => {
      let d = el.tagName.toLowerCase();
      if (el.id) d += '#' + el.id;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      if (cls.length) d += '.' + cls.join('.');
      const r = el.getBoundingClientRect();
      const h = scrollable(el) ? el.scrollHeight : r.height;
      return `${d}  ${Math.round(r.width)} × ${Math.round(h)}${scrollable(el) ? '  · scrolls' : ''}`;
    };
    const show = () => {
      if (!cur) { box.style.display = tag.style.display = 'none'; return; }
      const b = cur.getBoundingClientRect();
      Object.assign(box.style, { display: 'block', left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
      tag.textContent = describe(cur);
      const ty = b.top >= 24 ? b.top - 22 : Math.min(innerHeight - 22, Math.max(0, b.top) + 4);
      Object.assign(tag.style, { display: 'block', left: Math.max(0, Math.min(b.left, innerWidth - 200)) + 'px', top: ty + 'px' });
    };
    const move = e => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || el === hovered) return;               // keep a parent chosen with ↑ until the pointer reaches another element
      hovered = cur = el; trail.length = 0; show();
    };
    const stop = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
    const EVENTS = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup'];
    const done = () => {
      box.remove(); tag.remove(); tip.remove();
      removeEventListener('mousemove', move, true); removeEventListener('keydown', key, true); removeEventListener('scroll', show, true);
      for (const t of EVENTS) removeEventListener(t, click, true);
    };
    const capture = async () => {
      done();
      if (!cur) return;
      if (purpose === 'record') {                      // the whole element is selected (docs/RECORDING_PLAN.md §17)
        let b = cur.getBoundingClientRect();
        // If the whole element fits on screen but is partly scrolled out, bring all of it into view first,
        // so the frame covers the whole element rather than the sliver that happened to be visible.
        if (b.width <= innerWidth && b.height <= innerHeight && (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth)) {
          cur.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          await settle(60);
        }
        REC.el = cur; REC.whole = true;
        alignTall(cur);                                // a tall element starts at the top of the one frame (§19)
        await settle(60);
        const win = recWindow(true);
        if (!win || win.w < 8 || win.h < 8) return;
        recPrepare(win);
        await settle(60);
        chrome.runtime.sendMessage({ t: 'picked', mode: 'area', purpose, dpr: devicePixelRatio, rect: { ...REC.rect, vw: innerWidth, vh: innerHeight } });
        return;
      }
      S.el = cur;
      await settle(60);
      chrome.runtime.sendMessage({ t: 'picked', mode: 'element' });
    };
    const key = e => {
      if (e.key === 'Escape') { stop(e); done(); }
      else if (e.key === 'Enter') { stop(e); capture(); }
      else if (e.key === 'ArrowUp' && cur?.parentElement) { stop(e); trail.push(cur); cur = cur.parentElement; show(); }
      else if (e.key === 'ArrowDown' && cur) { stop(e); cur = trail.pop() || cur.firstElementChild || cur; show(); }
    };
    const click = e => { stop(e); if (e.type === 'click') capture(); };
    addEventListener('mousemove', move, true); addEventListener('keydown', key, true); addEventListener('scroll', show, true);
    for (const t of EVENTS) addEventListener(t, click, true);
    cur = document.elementFromPoint(innerWidth / 2, innerHeight / 2);   // starting point for keyboard users
    show();
  }



  /* ---------- in-page recording overlay (see docs/RECORDING_PLAN.md §5) ----------
     The red frame is drawn just outside the recorded region and the control bar sits
     outside it too, so neither ends up in the video. Commands go straight to the
     offscreen recorder. */
  const REC = { el: null, base: null, elBase: null, rect: null, host: null, ui: null, raf: 0, timer: 0,
    activeMs: 0, resumedAt: 0, paused: false, editing: false, wasPaused: false, live: false, cancel: null };
  const toRecorder = (t, extra = {}) => chrome.runtime.sendMessage({ target: 'offscreen', t, ...extra }).catch(() => {});
  const recElapsed = () => REC.activeMs + (REC.resumedAt ? performance.now() - REC.resumedAt : 0);
  const fmt = ms => { const s = Math.floor(ms / 1000), z = n => String(n).padStart(2, '0'); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); };
  const elBox = () => { if (!(REC.whole && REC.el && document.contains(REC.el))) return null; const e = REC.el.getBoundingClientRect(); return { x: e.left, y: e.top, w: e.width, h: e.height }; };
  const sendRegion = () => toRecorder('region', { rect: { ...REC.rect, vw: innerWidth, vh: innerHeight, sx: scrollX, sy: scrollY, el: elBox() }, vw: innerWidth });

  // A video can only show what's on screen. For a picked element the recording window is as wide as the
  // element and as tall as the screen allows; it stays on screen and travels through the element as the
  // page scrolls. It starts below a fixed or sticky site header, and when the element is taller than the
  // screen it leaves a strip at the top for the control panel so the panel is never recorded.
  const BAR_ROOM = 76;                                // panel (up to ~46px with a two-line hint) + 16px gap + margin
  function headerBottom(el, c) {                       // bottom of a fixed/sticky bar covering the element's top edge
    const er = el.getBoundingClientRect();
    const x = Math.min(c.right - 2, Math.max(c.left + 2, (Math.max(er.left, c.left) + Math.min(er.right, c.right)) / 2));
    let top = c.top;
    for (let i = 0; i < 4; i++) {
      const hit = document.elementFromPoint(x, top + 1);
      if (!hit || hit === el || el.contains(hit)) break;
      let bar = null;
      for (let a = hit; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        const p = getComputedStyle(a).position;
        if ((p === 'fixed' || p === 'sticky') && !a.contains(el)) { bar = a; break; }
      }
      if (!bar) break;
      const b = bar.getBoundingClientRect().bottom;
      if (b <= top + 0.5) break;
      top = b;
    }
    return top;
  }
  function recWindow(init) {
    const el = REC.el;
    if (!el || !document.contains(el)) return REC.rect;
    const er = el.getBoundingClientRect(), c = clipOf(el);
    let lo = Math.max(c.top, headerBottom(el, c));
    if (init) {
      REC.tall = er.height > c.bottom - lo - 1;
      REC.win = { w: Math.min(er.width, c.right - c.left), h: REC.tall ? c.bottom - lo - BAR_ROOM - 8 : er.height };
    }
    if (REC.tall) lo += BAR_ROOM;
    const { w, h } = REC.win;
    lo = Math.min(lo, c.bottom - h);
    let x = Math.max(er.left, c.left);
    if (x + w > Math.min(er.right, c.right)) x = Math.min(er.right, c.right) - w;
    // Never above the element's top edge; near its end, keep the window inside the element where possible.
    let y = Math.max(er.top, lo);
    if (er.top <= lo && y + h > er.bottom) y = Math.max(lo, er.bottom - h);
    return { x, y, w, h };
  }
  // Scroll a taller-than-screen element so its top edge sits just below the panel strip and any fixed header.
  function alignTall(el) {
    const er = el.getBoundingClientRect(), c = clipOf(el);
    const lo = Math.max(c.top, headerBottom(el, c)) + BAR_ROOM;
    if (er.height <= c.bottom - lo) return;
    el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    // Sites add their own scroll padding, so measure where it landed and correct it on whatever scrolls.
    for (let a = el.parentElement, n = 0; n < 3; n++) {
      const d = el.getBoundingClientRect().top - lo;
      if (Math.abs(d) < 1) break;
      let moved = false;
      for (a = el.parentElement; a; a = a.parentElement) {
        const sc = a === root() || (/auto|scroll|overlay/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1);
        if (!sc) continue;
        const t0 = a.scrollTop; a.scrollTop = t0 + d;
        if (a.scrollTop !== t0) { moved = true; break; }
      }
      if (!moved) { const y0 = scrollY; scrollBy(0, d); if (scrollY === y0) break; }
    }
  }

  function recPrepare(rect) {
    REC.rect = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    REC.base = { ...REC.rect };
    REC.elBase = REC.el ? REC.el.getBoundingClientRect() : null;
  }

  function recBuild() {
    const host = document.createElement('div');
    host.style.cssText = `all:initial;position:fixed;inset:0;z-index:${Z};pointer-events:none`;
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = FIELD_CSS + `
      *{box-sizing:border-box}
      .frame{position:fixed;border:3px solid var(--cc-alarm-dot);border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.3);pointer-events:none}
      .frame.ready{border-style:dashed;border-color:var(--cc-signal)}
      .whole{position:fixed;display:none;border:2px dashed var(--cc-alarm-dot);border-radius:6px;pointer-events:none}
      .hint{font:500 12px/1.3 ${UI};color:var(--cc-ink-muted);max-width:170px;white-space:normal}
      .hint[hidden]{display:none}
      .frame.edit{pointer-events:auto;cursor:move;border-style:dashed}
      .frame i{display:none;position:absolute;width:14px;height:14px;background:var(--cc-ink);border:2px solid var(--cc-surface);outline:2px solid var(--cc-signal);border-radius:3px;pointer-events:auto}
      .frame.edit i{display:block}
      .count{position:fixed;display:flex;flex-direction:column;align-items:center;gap:10px;transform:translate(-50%,-50%);pointer-events:none}
      .count b{display:block;width:104px;height:104px;border-radius:50%;background:rgba(11,11,12,.92);border:3px solid var(--cc-signal);color:var(--cc-ink);font:700 52px/98px ${MONO};text-align:center}
      .count span{color:var(--cc-ink);background:var(--cc-surface-raised);border:2px solid var(--cc-line-strong);font:600 14px/1 ${UI};padding:9px 12px;border-radius:6px}
      .bar{position:fixed;display:flex;align-items:center;gap:6px;padding:4px 4px 4px 12px;background:var(--cc-surface);color:var(--cc-ink);border:2px solid var(--cc-line-strong);border-radius:10px;font:600 13px/1 ${UI};box-shadow:0 2px 8px rgba(0,0,0,.4);pointer-events:auto;white-space:nowrap}
      .bar[hidden],.count[hidden],button[hidden]{display:none}
      .dot{flex:none;width:12px;height:12px;border-radius:50%;background:var(--cc-alarm-dot);animation:blink 1.2s infinite}
      .dot.paused{animation:none;background:var(--cc-ink-muted);border-radius:2px}
      @keyframes blink{50%{opacity:.2}}
      @media (prefers-reduced-motion: reduce){.dot{animation:none}}
      .time{font:700 14px/1 ${MONO};font-variant-numeric:tabular-nums;min-width:48px;margin-right:4px}
      button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;min-height:40px;font:700 12px/1 ${UI};text-transform:uppercase;letter-spacing:.04em;color:var(--cc-ink);background:var(--cc-surface-raised);border:2px solid var(--cc-line-strong);padding:0 12px;border-radius:6px;cursor:pointer}
      button:hover{border-color:var(--cc-ink)}
      button:active{background:var(--cc-inverse);color:var(--cc-on-inverse)}
      button:focus-visible{outline:3px solid var(--cc-signal-text);outline-offset:2px}
      button[disabled]{opacity:.5;cursor:default}
      button.stop{background:var(--cc-alarm);border-color:var(--cc-alarm);color:var(--cc-on-alarm)}
      button.stop:hover{border-color:var(--cc-ink)}
      button.go{background:var(--cc-signal);border-color:var(--cc-signal);color:var(--cc-on-signal)}
      @media (forced-colors: active){.bar,button,.frame{border-color:CanvasText}button:focus-visible{outline-color:Highlight}}
      .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const frame = el('div', 'frame'), whole = el('div', 'whole');
    for (const h of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) { const i = el('i'); i.dataset.h = h; frame.appendChild(i); }
    const count = el('div', 'count'); const num = el('b', '', '3'); count.append(num, el('span', '', 'Recording starts… Back or Esc to wait'));
    const bar = el('div', 'bar'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Recording controls'); bar.hidden = true;
    const dot = el('span', 'dot'); dot.setAttribute('aria-hidden', 'true');
    const time = el('span', 'time', '00:00'); time.setAttribute('aria-label', 'Recorded time');
    const hintEl = el('span', 'hint', 'Taller than the screen · scroll while recording'); hintEl.hidden = true;
    const pause = el('button', '', 'Pause'), edit = el('button', '', 'Edit frame'), stop = el('button', 'stop', 'Stop');
    const back = el('button', '', 'Back'), discard = el('button', '', 'Discard'), again = el('button', '', 'Pick again');
    const yes = el('button', 'stop', 'Discard'), no = el('button', '', 'Keep recording');
    bar.append(dot, time, hintEl, back, pause, edit, again, discard, stop, no, yes);
    const sr = el('div', 'sr'); sr.setAttribute('role', 'status');
    root.append(style, whole, frame, count, bar, sr);
    document.documentElement.appendChild(host);
    REC.host = host;
    REC.ui = { frame, whole, hint: hintEl, count, num, bar, dot, time, pause, edit, stop, back, discard, again, yes, no, sr };
    pause.addEventListener('click', () => (REC.phase === 'ready' ? startCountdown() : togglePause()));
    edit.addEventListener('click', toggleEdit);
    back.addEventListener('click', backToReady);
    again.addEventListener('click', () => {            // wrong element or area: pick again without the popup
      const wasElement = !!REC.el; recEnd();
      if (wasElement) pickElement('record'); else pickArea('record');
    });
    discard.addEventListener('click', askDiscard);
    no.addEventListener('click', keepRecording);
    yes.addEventListener('click', () => {
      for (const b of [yes, no]) b.disabled = true; time.textContent = 'Discarding…';
      toRecorder('discard');
    });
    stop.addEventListener('click', () => {
      if (REC.phase === 'ready') { recEnd(); return; }          // Cancel: nothing was recorded
      stop.disabled = pause.disabled = edit.disabled = true; stop.textContent = 'Saving…';
      if (REC.editing) toggleEdit();
      REC.activeMs = recElapsed(); REC.resumedAt = 0;
      toRecorder('stop');
    });
    frame.addEventListener('pointerdown', editDrag);
    addEventListener('scroll', follow, true);
    addEventListener('resize', follow);
  }

  // Keep the frame and bar positioned; for a picked element, follow it when the page scrolls.
  function place() {
    const { frame, count, bar, whole, hint } = REC.ui, r = REC.rect;
    // One frame, around the whole picked element top to bottom (§19). What's recorded is the part of it
    // on screen (REC.rect), which isn't drawn separately. While editing, the frame shows that region instead.
    let f = r;
    if (REC.whole && !REC.editing && REC.el && document.contains(REC.el)) { const e = REC.el.getBoundingClientRect(); f = { x: e.left, y: e.top, w: e.width, h: e.height }; }
    Object.assign(frame.style, { left: f.x - 6 + 'px', top: f.y - 6 + 'px', width: f.w + 12 + 'px', height: f.h + 12 + 'px' });
    whole.style.display = 'none';                      // one frame only: exactly what will be recorded (§19)
    const showWhole = REC.whole && REC.el && document.contains(REC.el);
    const wantHint = !!(showWhole && REC.tall && (REC.phase === 'ready' || REC.phase === 'live'));
    if (wantHint && !hint.dataset.set) {
      const e = REC.el.getBoundingClientRect();
      hint.textContent = `${Math.round(e.width)} × ${Math.round(e.height)} · scroll while recording`; hint.dataset.set = '1';
    }
    if (hint.hidden === wantHint) hint.hidden = !wantHint;
    const hp = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
    for (const i of frame.children) { const [fx, fy] = hp[i.dataset.h]; Object.assign(i.style, { left: `calc(${fx * 100}% - 8.5px)`, top: `calc(${fy * 100}% - 8.5px)`, cursor: (i.dataset.h.length === 2 ? (i.dataset.h === 'nw' || i.dataset.h === 'se' ? 'nwse' : 'nesw') : 'ns'.includes(i.dataset.h) ? 'ns' : 'ew') + '-resize' }); }
    Object.assign(count.style, { left: Math.min(innerWidth - 60, Math.max(60, r.x + r.w / 2)) + 'px', top: Math.min(innerHeight - 80, Math.max(80, r.y + r.h / 2)) + 'px' });
    if (bar.hidden) return;
    const bw = bar.offsetWidth, bh = bar.offsetHeight;
    // Keep the bar (and its shadow) at least 16px clear of the recorded region so it never shows in the video.
    let top = r.y - 16 - bh;                                      // above the recorded region's top-right corner
    if (REC.whole && REC.tall) {                                  // the strip above the region is reserved for it: never inside
      const above = f.y - 6 - 8 - bh;                             // also clear of the frame's top edge when there's room
      top = Math.max(0, above >= 4 ? Math.min(top, above) : top);
    }
    else if (top < 4) top = r.y + r.h + 16;                       // no room: below the region
    if (top + bh > innerHeight - 4) top = Math.max(4, r.y + 6);   // no room at all: inside (will be visible in the video)
    const left = Math.min(innerWidth - bw - 4, Math.max(4, r.x + r.w + 6 - bw));
    Object.assign(bar.style, { left: left + 'px', top: top + 'px' });
  }
  function follow() {
    if (REC.raf || !REC.ui) return;
    REC.raf = requestAnimationFrame(() => {
      REC.raf = 0;
      if (REC.whole && REC.el && !REC.editing && document.contains(REC.el)) REC.rect = recWindow(false);
      else if (REC.el && REC.elBase && !REC.editing && document.contains(REC.el)) {
        REC.rect = followRect(REC.el.getBoundingClientRect());   // an edited frame: moves with the element, stays on screen
      }
      place();
      if (REC.live) sendRegion();
    });
  }

  // Where the frame goes after the page scrolls. The size never changes (the video's size is fixed when
  // recording starts); the frame moves with the element, but stays on screen and, when it can, inside the
  // element. Before this, it slid by the scroll distance with no limits, so for a tall element it drifted
  // onto unrelated content, and for a partly visible one it kept only the part first seen.
  function followRect(b) {
    const r = REC.base, W = innerWidth, H = innerHeight;
    const axis = (want, size, lo, hi, max) => {
      const a = Math.max(0, lo), z = Math.min(max, hi) - size;   // inside the element and the screen
      if (a <= z) return Math.min(z, Math.max(a, want));
      return Math.min(max - size, Math.max(0, want));            // the element can't hold the frame: just stay on screen
    };
    return { ...r,
      x: axis(r.x + b.left - REC.elBase.left, r.w, b.left, b.right, W),
      y: axis(r.y + b.top - REC.elBase.top, r.h, b.top, b.bottom, H) };
  }

  function announce(t) { REC.ui.sr.textContent = t; }
  function setPaused(p) {
    REC.paused = p;
    if (p) { REC.activeMs = recElapsed(); REC.resumedAt = 0; toRecorder('pause'); }
    else { REC.resumedAt = performance.now(); toRecorder('resume'); }
    REC.ui.dot.classList.toggle('paused', p);
    REC.ui.pause.textContent = p ? 'Resume' : 'Pause';
  }
  function togglePause() {
    if (REC.editing) return;
    setPaused(!REC.paused);
    announce(REC.paused ? 'Recording paused' : 'Recording resumed');
  }
  function toggleEdit() {
    const { frame, edit, pause } = REC.ui;
    const live = REC.phase === 'live';
    if (!REC.editing) {
      REC.wasPaused = REC.paused;
      if (live && !REC.paused) setPaused(true);
      REC.editing = true; frame.classList.add('edit'); edit.textContent = 'Done'; pause.disabled = true;
      announce((live ? 'Recording paused. ' : '') + 'Drag the frame or its handles, or use the arrow keys to move it and Shift plus arrows to resize it. Press Done or Enter when finished.');
    } else {
      REC.editing = false; frame.classList.remove('edit'); edit.textContent = 'Edit frame'; pause.disabled = false;
      REC.whole = false;                               // a custom window now: it follows the element's movement
      REC.base = { ...REC.rect };
      if (REC.el) REC.elBase = REC.el.getBoundingClientRect();
      if (live) {
        sendRegion();
        if (!REC.wasPaused) setPaused(false);
        announce(REC.wasPaused ? 'Frame updated' : 'Frame updated, recording resumed');
      } else announce('Frame updated');
    }
    place();
  }
  function editDrag(e) {
    if (!REC.editing) return;
    e.preventDefault(); e.stopPropagation();
    const mode = e.target.dataset?.h || 'move', start = { x: e.clientX, y: e.clientY }, box = { ...REC.rect };
    const tgt = e.currentTarget; tgt.setPointerCapture(e.pointerId);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const mv = ev => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y, W = innerWidth, H = innerHeight;
      if (mode === 'move') REC.rect = { ...box, x: clamp(box.x + dx, 0, W - box.w), y: clamp(box.y + dy, 0, H - box.h) };
      else {
        let x0 = box.x, y0 = box.y, x1 = box.x + box.w, y1 = box.y + box.h;
        if (mode.includes('w')) x0 = clamp(x0 + dx, 0, x1 - 40);
        if (mode.includes('e')) x1 = clamp(x1 + dx, x0 + 40, W);
        if (mode.includes('n')) y0 = clamp(y0 + dy, 0, y1 - 40);
        if (mode.includes('s')) y1 = clamp(y1 + dy, y0 + 40, H);
        REC.rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      }
      place();
    };
    const up = () => { tgt.removeEventListener('pointermove', mv); tgt.removeEventListener('pointerup', up); tgt.removeEventListener('pointercancel', up); };
    tgt.addEventListener('pointermove', mv); tgt.addEventListener('pointerup', up); tgt.addEventListener('pointercancel', up);
  }

  function recEnd() {
    clearInterval(REC.timer); clearInterval(REC.ping);
    removeEventListener('scroll', follow, true); removeEventListener('resize', follow);
    removeEventListener('keydown', REC.cancel, true);
    REC.host?.remove();
    Object.assign(REC, { host: null, ui: null, live: false, phase: null, editing: false, paused: false, el: null, whole: false, tall: false, activeMs: 0, resumedAt: 0 });
  }

  // Ready: frame and panel are shown, nothing is recorded, and the page works normally
  // (the frame ignores the mouse). Start recording → countdown → recording.
  // Which controls the panel shows in each phase (see docs/RECORDING_PLAN.md §12–13).
  const PHASE_BUTTONS = { ready: ['pause', 'edit', 'again', 'stop'], countdown: ['back'], live: ['pause', 'edit', 'discard', 'stop'], confirm: ['no', 'yes'] };
  function setPhase(phase) {
    const u = REC.ui; REC.phase = phase;
    for (const k of ['back', 'pause', 'edit', 'again', 'discard', 'stop', 'no', 'yes']) { u[k].hidden = !PHASE_BUTTONS[phase].includes(k); u[k].disabled = false; }
    u.bar.hidden = false;
    if (phase === 'ready') {
      u.frame.classList.add('ready'); u.count.hidden = true; u.dot.classList.add('paused');
      u.time.textContent = 'Ready'; u.time.removeAttribute('aria-label');
      u.pause.textContent = 'Start recording'; u.pause.className = 'go'; u.stop.textContent = 'Cancel'; u.stop.className = '';
    } else if (phase === 'live') {
      u.frame.classList.remove('ready'); u.dot.classList.toggle('paused', REC.paused);
      u.time.textContent = fmt(recElapsed()); u.time.setAttribute('aria-label', 'Recorded time');
      u.pause.textContent = REC.paused ? 'Resume' : 'Pause'; u.pause.className = ''; u.stop.textContent = 'Stop'; u.stop.className = 'stop';
    } else if (phase === 'confirm') u.time.textContent = 'Discard this recording?';
    place();
  }
  function showReady() { setPhase('ready'); }
  function backToReady() {
    clearInterval(REC.countIv);
    showReady(); REC.ui.pause.focus({ preventScroll: true });
    announce('Countdown stopped. Nothing was recorded.');
  }
  function askDiscard() {
    REC.confirmWasPaused = REC.paused;
    if (!REC.paused) setPaused(true);
    setPhase('confirm'); REC.ui.no.focus({ preventScroll: true });
    announce('Recording paused. Discard this recording? Choose Discard or Keep recording.');
  }
  function keepRecording() {
    setPhase('live');
    if (!REC.confirmWasPaused) setPaused(false);
    REC.ui.pause.focus({ preventScroll: true });
    announce(REC.confirmWasPaused ? 'Kept. Recording is still paused.' : 'Kept. Recording resumed.');
  }
  function recReady() {
    if (!REC.rect) return false;
    if (REC.ui) recEnd();
    recBuild();
    REC.cancel = e => {
      if (!REC.ui) return;
      const eat = () => { e.preventDefault(); e.stopPropagation(); };
      if (REC.editing) {                                   // keyboard editing of the frame (WCAG 2.1.1)
        const step = 10, r = { ...REC.rect }, W = innerWidth, H = innerHeight;
        const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (k) {
          eat();
          if (e.shiftKey) { r.w = Math.min(W - r.x, Math.max(40, r.w + k[0] * step)); r.h = Math.min(H - r.y, Math.max(40, r.h + k[1] * step)); }
          else { r.x = Math.min(W - r.w, Math.max(0, r.x + k[0] * step)); r.y = Math.min(H - r.h, Math.max(0, r.y + k[1] * step)); }
          REC.rect = r; place();
          announce(`Frame ${Math.round(r.w)} by ${Math.round(r.h)}`);
        } else if (e.key === 'Enter' || e.key === 'Escape') { eat(); toggleEdit(); REC.ui.edit.focus({ preventScroll: true }); }
        return;
      }
      if (e.key !== 'Escape') return;
      if (REC.phase === 'ready') { eat(); recEnd(); }
      else if (REC.phase === 'countdown') { eat(); backToReady(); }
      else if (REC.phase === 'confirm') { eat(); keepRecording(); }
    };
    addEventListener('keydown', REC.cancel, true);
    showReady();
    REC.ui.pause.focus({ preventScroll: true });
    announce('Ready to record. Adjust the page or the frame, then press Start recording.');
    return true;
  }
  function startCountdown() {
    if (REC.editing) toggleEdit();
    const { count, num, time } = REC.ui;
    setPhase('countdown'); count.hidden = false;
    let n = 3; num.textContent = n; time.textContent = 'Starting in 3'; place();
    REC.ui.back.focus({ preventScroll: true });
    announce('Recording starts in 3 seconds');
    REC.countIv = setInterval(async () => {
      if (--n > 0) { num.textContent = n; time.textContent = 'Starting in ' + n; return; }
      clearInterval(REC.countIv);
      count.hidden = true;
      await settle(120);                                  // make sure the number is gone from the screen first
      if (!REC.ui || REC.phase !== 'countdown') return;
      const r = await chrome.runtime.sendMessage({ t: 'recGo', dpr: devicePixelRatio,
        rect: { ...REC.rect, vw: innerWidth, vh: innerHeight, sx: scrollX, sy: scrollY, el: elBox() } }).catch(e => ({ ok: false, error: e.message }));
      if (!REC.ui) return;
      if (r?.ok) recLive();
      else { recEnd(); const h = hint('Could not start recording: ' + (r?.error || 'unknown error')); setTimeout(() => h.remove(), 5000); }
    }, 1000);
  }
  function recLive() {
    if (!REC.ui) return;
    REC.live = true; REC.paused = false; REC.resumedAt = performance.now();
    setPhase('live');
    REC.ui.pause.focus({ preventScroll: true });           // not Stop: a stray Enter must not end the recording
    announce('Recording started');
    REC.timer = setInterval(() => { if (REC.ui && REC.phase === 'live') REC.ui.time.textContent = fmt(recElapsed()); }, 250);
    REC.ping = setInterval(() => toRecorder('ping'), 10000);   // keeps Firefox's background page awake
  }


  /* ---------- whole-element capture engine (docs/RECORDING_PLAN.md §14) ----------
     Captures an element's entire content: its whole box, or its full scroll area if it
     scrolls itself, in both directions. Tiles are brought into view by scrolling the
     element and then every scrolling ancestor (inner panels first, then the page), so it
     works on web apps whose content scrolls inside a panel, not the window. */
  const T = { el: null, self: { x: false, y: false }, scrollers: [], saved: [], W: 0, H: 0, ow: 0, oh: 0 };
  const scrollsY = el => /auto|scroll|overlay/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1;
  const scrollsX = el => /auto|scroll|overlay/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 1;
  const isRootish = el => el === root() || el === document.documentElement || el === document.body;

  function tileBox() {                                  // what we capture, in viewport coordinates
    const el = T.el, r = el.getBoundingClientRect();
    if (T.self.x || T.self.y) return { left: r.left + el.clientLeft, top: r.top + el.clientTop, w: el.clientWidth, h: el.clientHeight };
    // Content that spills out of the box (overflow: visible) is still part of what you see: include it.
    return { left: r.left, top: r.top, w: Math.max(r.width, T.ow || 0), h: Math.max(r.height, T.oh || 0) };
  }
  function tileClip() { return clipOf(T.el); }
  function clipOf(el) {                                 // the part of the window where the element can show
    let c = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let a = el.parentElement; a && !isRootish(a); a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const r = a.getBoundingClientRect(), l = r.left + a.clientLeft, t = r.top + a.clientTop;
        c = { left: Math.max(c.left, l), top: Math.max(c.top, t), right: Math.min(c.right, l + a.clientWidth), bottom: Math.min(c.bottom, t + a.clientHeight) };
      }
      if (cs.position === 'fixed') break;               // ancestors above a fixed box don't clip it
    }
    return c;
  }
  function tilePrepare() {
    const el = S.el;
    if (!el) throw new Error('Nothing selected');
    S.orig = { x: scrollX, y: scrollY };
    addStyle();
    // Hide floating bars outside the element and un-stick sticky ones, so nothing repeats between tiles.
    markFloating(el, true);
    T.el = el;
    T.self = { x: scrollsX(el), y: scrollsY(el) };
    const ecs = getComputedStyle(el);
    T.ow = ecs.overflowX === 'visible' ? el.clientLeft + el.scrollWidth : 0;
    T.oh = ecs.overflowY === 'visible' ? el.clientTop + el.scrollHeight : 0;
    T.scrollers = [];
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (isRootish(a)) break;
      if (scrollsX(a) || scrollsY(a)) T.scrollers.push(a);
    }
    T.scrollers.push(root());
    T.saved = [el, ...T.scrollers].map(a => ({ a, top: a.scrollTop, left: a.scrollLeft, sb: a.style.scrollBehavior }));
    for (const { a } of T.saved) a.style.scrollBehavior = 'auto';
    const b = tileBox();
    T.W = Math.ceil(T.self.x ? el.scrollWidth : b.w);
    T.H = Math.ceil(T.self.y ? el.scrollHeight : b.h);
    return { W: T.W, H: T.H };
  }
  // Bring content point (x, y) of the element to the top-left of the visible area, then report what's visible.
  async function tileArrange(x, y) {
    const el = T.el;
    let bx = x, by = y;
    if (T.self.x) { el.scrollLeft = Math.min(x, el.scrollWidth - el.clientWidth); bx = x - el.scrollLeft; }
    if (T.self.y) { el.scrollTop = Math.min(y, el.scrollHeight - el.clientHeight); by = y - el.scrollTop; }
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const a of T.scrollers) {
        const b = tileBox(), c = tileClip();
        const dx = b.left + bx - c.left, dy = b.top + by - c.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) break;
        const t0 = a.scrollTop, l0 = a.scrollLeft;
        a.scrollTop = t0 + dy; a.scrollLeft = l0 + dx;
        if (a.scrollTop !== t0 || a.scrollLeft !== l0) moved = true;
      }
      if (!moved) break;
    }
    await settle();
    markFloating(el);                                   // bars that only appear once scrolled
    await settle(40);
    const b = tileBox(), c = tileClip();
    const sx = Math.max(b.left, c.left), sy = Math.max(b.top, c.top);
    const sw = Math.min(b.left + b.w, c.right) - sx, sh = Math.min(b.top + b.h, c.bottom) - sy;
    return {
      sx, sy, sw: Math.max(0, sw), sh: Math.max(0, sh), vw: innerWidth,
      dx: (T.self.x ? el.scrollLeft : 0) + (sx - b.left), dy: (T.self.y ? el.scrollTop : 0) + (sy - b.top)
    };
  }


  /* ---------- timer capture for menus and hover states (docs/RECORDING_PLAN.md §15) ----------
     A countdown pill that never takes the mouse or focus, so an open menu stays open; then the
     visible page is frozen as a still image and the user keeps a part, an area or all of it. */
  function timerCountdown(seconds) {
    return new Promise(res => {
      const pill = document.createElement('div');
      pill.setAttribute('role', 'status');
      pill.style.cssText = `all:initial;position:fixed;top:12px;right:12px;z-index:${Z};pointer-events:none;background:${F.surfaceRaised};color:${F.ink};font:700 14px/1.3 ${UI};padding:10px 14px;border:2px solid ${F.lineStrong};border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.35)`;
      let n = seconds;
      const say = () => { pill.textContent = `Open your menu now · capturing in ${n} · + adds 5 s · Esc cancels`; };
      say(); document.documentElement.appendChild(pill);
      // Keys only, no clicks: clicking would close the menu the user is trying to capture.
      const esc = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); clearInterval(iv); removeEventListener('keydown', esc, true); pill.remove(); res(null); }
        else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') { e.preventDefault(); e.stopPropagation(); n = Math.min(60, n + 5); say(); }
      };
      addEventListener('keydown', esc, true);
      const iv = setInterval(async () => {
        if (--n > 0) return say();
        clearInterval(iv); removeEventListener('keydown', esc, true);
        pill.remove();
        await settle(80);                                   // pill gone from the screen before the capture
        res({ rects: visibleRects(), vw: innerWidth, vh: innerHeight });
      }, 1000);
    });
  }
  // Positions of visible elements at the moment of capture, so parts of an open menu can be picked later.
  function visibleRects() {
    const out = [];
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const x = Math.max(0, r.left), y = Math.max(0, r.top);
      let d = el.tagName.toLowerCase();
      if (el.id) d += '#' + el.id;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      if (cls.length) d += '.' + cls.join('.');
      out.push({ x, y, w: Math.min(innerWidth, r.right) - x, h: Math.min(innerHeight, r.bottom) - y, d });
      if (out.length >= 6000) break;
    }
    return out;
  }
  async function freezeShow(url, rects, vw) {
    const bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const bmp = await createImageBitmap(new Blob([u8], { type: 'image/png' }));   // no network, unaffected by the page's CSP
    const host = document.createElement('div');
    host.style.cssText = `all:initial;position:fixed;inset:0;z-index:${Z}`;
    const rootEl = host.attachShadow({ mode: 'closed' });
    const st = document.createElement('style');
    st.textContent = FIELD_CSS + `*{box-sizing:border-box}
      canvas{position:fixed;inset:0;width:100vw;height:100vh;display:block}
      .shade{position:fixed;inset:0;background:rgba(0,0,0,.12);pointer-events:none}
      .hl{position:fixed;display:none;border:2px solid var(--cc-signal);outline:1px solid var(--cc-surface);background-color:rgba(198,255,61,.10);${CORNERS()};pointer-events:none;box-sizing:border-box}
      .sel{position:fixed;display:none;border:2px solid var(--cc-signal);outline:1px solid var(--cc-surface);${CORNERS()};box-shadow:0 0 0 99999px rgba(0,0,0,.45);pointer-events:none;box-sizing:border-box}
      .tag,.size{position:fixed;display:none;background:var(--cc-surface);color:var(--cc-ink);font:600 12px/1 ${MONO};padding:6px 8px;border:1px solid var(--cc-signal);border-radius:8px;pointer-events:none;white-space:nowrap}
      .tag{max-width:90vw;overflow:hidden;text-overflow:ellipsis}
      .bar{position:fixed;top:12px;left:50%;transform:translateX(-50%);background:var(--cc-surface-raised);color:var(--cc-ink);font:500 14px/20px ${UI};padding:10px 14px;border:2px solid var(--cc-line-strong);border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.35);pointer-events:none;max-width:90vw;text-align:center}
      .bar b{color:var(--cc-signal-text)}`;
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
    cv.getContext('2d').drawImage(bmp, 0, 0); bmp.close();
    cv.style.cursor = CROSS;
    const mk = c => { const d = document.createElement('div'); d.className = c; return d; };
    const shade = mk('shade'), hl = mk('hl'), sel = mk('sel'), tag = mk('tag'), size = mk('size'), bar = mk('bar');
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<b>Frozen.</b> Hover and click a part to keep it (↑ ↓ parent/child, Enter keeps it) · drag an area · Shift+Enter keeps everything · Esc cancels';
    rootEl.append(st, cv, shade, hl, sel, tag, size, bar);
    document.documentElement.appendChild(host);
    let stack = [], idx = 0, down = null, dragging = false, area = null;
    const place = (el, r) => Object.assign(el.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    const showHl = () => {
      const r = stack[idx];
      if (!r) { hl.style.display = tag.style.display = 'none'; return; }
      place(hl, r);
      tag.textContent = `${r.d}  ${Math.round(r.w)} × ${Math.round(r.h)}`;
      Object.assign(tag.style, { display: 'block', left: Math.max(0, Math.min(r.x, innerWidth - 220)) + 'px', top: (r.y >= 24 ? r.y - 22 : r.y + 4) + 'px' });
    };
    const keep = rect => {
      done();
      if (!rect) return;
      chrome.runtime.sendMessage({ t: 'frozenPicked', url, vw, rect: { x: rect.x, y: rect.y, w: rect.w, h: rect.h } });
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keep(null); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); keep(stack[idx] && !e.shiftKey ? stack[idx] : { x: 0, y: 0, w: innerWidth, h: innerHeight }); }
      else if (e.key === 'ArrowUp' && idx < stack.length - 1) { e.preventDefault(); idx++; showHl(); }
      else if (e.key === 'ArrowDown' && idx > 0) { e.preventDefault(); idx--; showHl(); }
    };
    const done = () => { removeEventListener('keydown', key, true); host.remove(); };
    addEventListener('keydown', key, true);
    cv.addEventListener('pointermove', e => {
      const x = e.clientX, y = e.clientY;
      if (down) {
        if (!dragging && Math.hypot(x - down.x, y - down.y) > 4) { dragging = true; hl.style.display = tag.style.display = 'none'; }
        if (dragging) {
          area = { x: Math.min(down.x, x), y: Math.min(down.y, y), w: Math.abs(x - down.x), h: Math.abs(y - down.y) };
          place(sel, area);
          size.textContent = `${Math.round(area.w)} × ${Math.round(area.h)}`;
          Object.assign(size.style, { display: 'block', left: Math.min(innerWidth - 90, x + 14) + 'px', top: Math.min(innerHeight - 30, y + 14) + 'px' });
        }
        return;
      }
      // smallest recorded element under the pointer first; ↑ walks out to bigger ones
      stack = rects.filter(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h).sort((a, b) => a.w * a.h - b.w * b.h);
      idx = 0; showHl();
    });
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY }; dragging = false; });
    cv.addEventListener('pointerup', () => {
      const wasDrag = dragging; down = null; dragging = false;
      if (wasDrag) {
        if (area && area.w >= 5 && area.h >= 5) return keep(area);
        sel.style.display = size.style.display = 'none'; return;
      }
      if (stack[idx]) keep(stack[idx]);
    });
  }

  const handlers = {
    viewport: () => ({ vw: innerWidth, vh: innerHeight }),
    async prepare() {
      S.orig = { x: scrollX, y: scrollY };
      addStyle();
      await settle(80);
      return { vw: innerWidth, vh: innerHeight, totalH: Math.max(root().scrollHeight, innerHeight) };
    },
    async scroll({ y, i }) {
      if (i > 0) markFloating();
      window.scrollTo(0, y);
      await settle(i === 1 ? 260 : 140);
      if (i > 0) { markFloating(); await settle(40); }   // bars that only become fixed/sticky once scrolled
      return { y: window.scrollY };
    },
    autoElement() {
      let best = null, area = innerWidth * innerHeight * 0.3;
      for (const el of document.body.querySelectorAll('*')) {
        if (!scrollable(el)) continue;
        const b = el.getBoundingClientRect();
        const a = Math.max(0, Math.min(b.right, innerWidth) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0));
        if (a > area) { area = a; best = el; }
      }
      S.el = best;
      return !!best;
    },
    // One engine for any element: tiles its whole content (see docs/RECORDING_PLAN.md §14).
    async tilePrepare() { return tilePrepare(); },
    async tileArrange({ x, y }) { return tileArrange(x, y); },
    rootVsInner() {                                      // Full page: does the window or an inner panel hold the content?
      const r = root(), rootHidden = Math.max(0, r.scrollHeight - innerHeight);
      const found = handlers.autoElement();
      const innerHidden = found ? S.el.scrollHeight - S.el.clientHeight : 0;
      if (found && innerHidden > rootHidden) return 'inner';
      S.el = null; return 'root';
    },
    timerCountdown({ seconds }) { return timerCountdown(seconds || 5); },
    async freezeShow({ url, rects, vw }) { await freezeShow(url, rects, vw); return true; },
    restore() { restore(); return true; },
    recReady() { return recReady(); },
    recLive() { recLive(); return true; },
    recEnd({ discarded }) {
      recEnd();
      if (discarded) { const h = hint('Recording discarded'); setTimeout(() => h.remove(), 2500); }
      return true;
    },
    pickArea({ purpose }) { pickArea(purpose); return true; },
    pickElement({ purpose }) { pickElement(purpose); return true; }
  };

  chrome.runtime.onMessage.addListener((msg, _s, respond) => {
    const h = handlers[msg.t];
    if (!h) return;
    Promise.resolve().then(() => h(msg)).then(respond, e => { console.warn(e); respond(null); });
    return true;
  });
})();

'use strict';
/* Grundfunktioner: DOM, händelser, lagring, format, tema */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const isPhone = () => innerWidth < 760;

/* h('div.klass', {onclick, title}, barn…) */
function h(sel, attrs, ...kids) {
  const [head, ...cls] = sel.split('.'), [tag, eid] = head.split('#');
  const e = document.createElement(tag || 'div'); if (eid) e.id = eid;
  if (cls.length) e.className = cls.join(' ');
  if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : (e.style[s] = v[s]);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'indeterminate') e[k] = v;
    else if (k === 'tip') { e.dataset.tip = v; if (!attrs['aria-label']) e.setAttribute('aria-label', v); }
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(c));
  return e;
}
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.square}</svg>`;
const ico = (n, cls) => { const t = document.createElement('template'); t.innerHTML = icon(n, cls); return t.content.firstChild; };

const bus = {
  m: {},
  on(e, f) { e.split(' ').forEach(x => (this.m[x] ||= []).push(f)); },
  emit(e, ...a) { (this.m[e] || []).forEach(f => { try { f(...a); } catch (err) { console.error(e, err); } }); }
};
const store = {
  get(k, d) { try { const v = localStorage.getItem('rp.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rp.' + k, JSON.stringify(v)); } catch { } }
};
const settings = Object.assign({ author: '', wheel: 'auto', snap: true, guides: true, theme: 'light', invert: false, unit: 'm', dec: 2, hints: true }, store.get('settings', {}));
const saveSettings = () => { store.set('settings', settings); bus.emit('settings'); };
const author = () => settings.author || 'Granskare';

const raf = f => { let q = 0; return (...a) => { if (!q) q = requestAnimationFrame(() => { q = 0; f(...a); }); }; };
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

const fmt = (v, d = 2) => Number(v).toLocaleString('sv-SE', { minimumFractionDigits: d, maximumFractionDigits: d });
const parseNum = s => { const v = parseFloat(String(s).replace(/[\s\u00a0]/g, '').replace(',', '.')); return isFinite(v) ? v : null; };
const pad2 = n => String(n).padStart(2, '0');
const fmtDate = (t, time = true) => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` + (time ? ` ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : ''); };
const fmtSize = b => b > 1e6 ? fmt(b / 1048576, 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' kB';

/* byt innehåll, hoppa över tomma värden */
const kids = (e, ...k) => e.replaceChildren(...k.flat(3).filter(x => x != null && x !== false));

/* Toast */
function toast(msg, { icon: ic = 'info', act, run, ms = 4200, kind = '', key } = {}) {
  const box = $('#toasts'); if (key) for (const o of $$('.toast', box)) if (o._k === key) o.remove();
  const t = h('div.toast' + (kind ? '.' + kind : ''), { role: 'status' }, ico(ic), h('span', msg),
    act && h('button', { onclick: () => { close(); run(); } }, act),
    h('button.x', { 'aria-label': 'Stäng', onclick: () => close() }, ico('x')));
  const close = () => { if (t._c) return; t._c = 1; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
  t._k = key; box.append(t);
  while (box.children.length > 4) box.firstChild.remove();
  if (ms) setTimeout(close, ms);
  return close;
}
function progress(msg) {
  const bar = h('i'), txt = h('span', msg);
  const t = h('div.toast.prog', { role: 'status' }, h('b.spin'), txt, h('div.pbar', bar));
  $('#toasts').append(t);
  return { set(p, m) { bar.style.width = clamp(p * 100, 0, 100) + '%'; if (m) txt.textContent = m; }, done() { t.classList.add('out'); setTimeout(() => t.remove(), 260); } };
}

/* Dialogruta: dialog({title, body, actions:[{t, primary, run}]}) → Promise */
function dialog({ title, body, actions = [{ t: 'Stäng' }], wide, icon: ic, onopen }) {
  return new Promise(res => {
    const d = h('dialog.dlg' + (wide ? '.wide' : ''));
    const close = v => { if (d._c) return; d._c = 1; d.classList.add('out'); setTimeout(() => { d.close(); d.remove(); }, REDUCED.matches ? 0 : 170); res(v); };
    const foot = h('footer', actions.map(a => h('button.btn' + (a.primary ? '.pri' : '') + (a.danger ? '.danger' : ''), {
      type: a.primary ? 'submit' : 'button', onclick: async e => { e.preventDefault(); const r = a.run ? await a.run() : a.v; if (r !== false) close(r === undefined ? a.v : r); }
    }, a.t)));
    d.append(h('form', { onsubmit: e => e.preventDefault() }, h('header', ic && ico(ic), h('h2', title), h('button.icb', { type: 'button', 'aria-label': 'Stäng', onclick: () => close() }, ico('x'))), h('section', body), foot));
    d.addEventListener('cancel', e => { e.preventDefault(); close(); });
    d.addEventListener('pointerdown', e => { if (e.target === d) close(); });
    d.addEventListener('keydown', e => e.stopPropagation());
    document.body.append(d); d.showModal(); d.closeWith = close; (d.querySelector('section input:not([type=checkbox]):not([type=radio]),section textarea') || d.querySelector('.pri') || d.querySelector('footer .btn'))?.focus({ preventScroll: true });
    onopen?.(d, close);
  });
}
const field = (label, input, hint) => h('label.field', h('span', label), input, hint && h('small', hint));

/* Tema */
function applyTheme() {
  const t = settings.theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : settings.theme;
  document.documentElement.dataset.rp = t;
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* IndexedDB för automatisk återställning. Allt ligger kvar på den egna datorn. */
const idb = {
  p: null,
  open() {
    return this.p ||= new Promise((ok, no) => {
      try {
        const r = indexedDB.open('rodpenna', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('bytes'); };
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
      } catch (e) { no(e); }
    });
  },
  async tx(s, mode, f) {
    const db = await this.open();
    return new Promise((ok, no) => { const t = db.transaction(s, mode), r = f(t.objectStore(s)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
  },
  get(s, k) { return this.tx(s, 'readonly', o => o.get(k)).catch(() => null); },
  all(s) { return this.tx(s, 'readonly', o => o.getAll()).catch(() => []); },
  put(s, v, k) { return this.tx(s, 'readwrite', o => k === undefined ? o.put(v) : o.put(v, k)).catch(() => null); },
  del(s, k) { return this.tx(s, 'readwrite', o => o.delete(k)).catch(() => null); }
};

/* Skala och enheter */
const PT_MM = 25.4 / 72;
const UNITS = { mm: 1, cm: 10, dm: 100, m: 1000, km: 1e6 };
const mkScale = (r, u = settings.unit, d = settings.dec) => ({ r, u, d, label: r >= 1 ? '1:' + fmt(r, r % 1 ? 2 : 0) : fmt(1 / r, 0) + ':1' });
const lenStr = (pt, sc) => fmt(pt * PT_MM * sc.r / UNITS[sc.u], sc.d) + ' ' + sc.u;
const areaVal = (pt2, sc) => pt2 * (PT_MM * sc.r / UNITS[sc.u]) ** 2;
const PAPER = [['A0', 841, 1189], ['A1', 594, 841], ['A2', 420, 594], ['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210]];
function paperName(w, h) {
  const a = Math.min(w, h) * PT_MM, b = Math.max(w, h) * PT_MM;
  for (const [n, x, y] of PAPER) if (Math.abs(a - x) < 4 && Math.abs(b - y) < 4) return n;
  return `${Math.round(w * PT_MM)}×${Math.round(h * PT_MM)} mm`;
}

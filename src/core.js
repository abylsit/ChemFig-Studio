/* ChemFig Studio core: helpers, plotting frame, text, style, registry, export.
   Original work by Andrew Irvine, PolyForm Noncommercial 1.0.0. */
Object.assign(CF, {figs: {}, order: []});
(function () {
'use strict';
const $ = CF.$ = s => document.querySelector(s);
const esc = CF.esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const SUPM = {'-': '⁻', '+': '⁺', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'};
CF.sup = s => String(s).split('').map(c => SUPM[c] || c).join('');
CF.sci = (x, d = 1) => { if (!isFinite(x) || x === 0) return '0'; let e = Math.floor(Math.log10(Math.abs(x))); let ms = (x / 10 ** e).toFixed(d); if (Math.abs(+ms) >= 10) { e++; ms = (x / 10 ** e).toFixed(d); } return ms + '×10' + CF.sup(e); };
const f = CF.f = (x, d = 2) => Number(x).toFixed(d);
CF.KW = 1e-14;
CF.clone = o => JSON.parse(JSON.stringify(o));
CF.rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
CF.pick = (r, arr) => arr[Math.floor(r() * arr.length)];
CF.shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- text measurement ---------- */
let mctx = null; const mcache = new Map();
CF.tw = (s, fs, bold, font) => {
  s = String(s); font = font || (CF.S && CF.S.font) || 'Arial';
  const key = s + '|' + fs + '|' + (bold ? 1 : 0) + '|' + font;
  if (mcache.has(key)) return mcache.get(key);
  let w;
  try { if (!mctx && typeof document !== 'undefined') mctx = document.createElement('canvas').getContext('2d'); } catch (e) { mctx = null; }
  if (mctx) { mctx.font = (bold ? 'bold ' : '') + fs + 'px ' + font; w = mctx.measureText(s).width; } else w = s.length * fs * 0.56;
  if (mcache.size > 5000) mcache.clear(); mcache.set(key, w); return w;
};

/* ---------- chemistry-aware rich text (subscripts, superscripts) ---------- */
// "CH3COOH" -> CH₃COOH as tspans; "^2+" superscript; "_2" or "_{12}" subscript.
CF.richSegs = (s, auto) => {
  s = String(s); const out = []; let i = 0; let buf = '';
  const push = (t, k) => { if (!t) return; const last = out[out.length - 1]; if (last && last.k === k) last.t += t; else out.push({t, k}); };
  const flush = () => { push(buf, 'n'); buf = ''; };
  while (i < s.length) {
    const c = s[i];
    if ((c === '^' || c === '_') && i + 1 < s.length) {
      flush(); const k = c === '^' ? 'sup' : 'sub'; let t = '';
      if (s[i + 1] === '{') { const j = s.indexOf('}', i + 2); t = s.slice(i + 2, j < 0 ? s.length : j); i = j < 0 ? s.length : j + 1; }
      else { let j = i + 1; while (j < s.length && /[0-9+\-−]/.test(s[j])) j++; if (j === i + 1) j = i + 2; t = s.slice(i + 1, j); i = j; }
      push(t.replace(/-/g, '−'), k); continue;
    }
    if (auto && /[0-9]/.test(c) && i > 0) {
      // subscript digits that follow an element symbol or a closing bracket inside a formula-like word
      const before = s.slice(0, i); const word = before.split(/[\s,;:=+→⇌·•]/).pop();
      if (/^[(\[]*\d*[A-Z]/.test(word) && /([A-Z][a-z]?|[)\]])$/.test(word) && !/×10$/.test(word)) {
        let j = i; while (j < s.length && /[0-9]/.test(s[j])) j++;
        flush(); push(s.slice(i, j), 'sub'); i = j; continue;
      }
    }
    buf += c; i++;
  }
  flush(); return out;
};
CF.richW = (segs, fs, bold, font) => segs.reduce((w, g) => w + CF.tw(g.t, g.k === 'n' ? fs : fs * 0.7, bold, font), 0);
CF.richTspans = (segs, fs) => {
  let out = '', shift = 0;
  for (const g of segs) {
    const want = g.k === 'sub' ? fs * 0.3 : g.k === 'sup' ? -fs * 0.42 : 0;
    const dy = want - shift; shift = want;
    out += `<tspan${dy ? ` dy="${f(dy)}"` : ''}${g.k !== 'n' ? ` font-size="${f(fs * 0.7)}"` : ''}>${esc(g.t)}</tspan>`;
  }
  if (shift) out += `<tspan dy="${f(-shift)}">​</tspan>`;
  return out;
};

/* ---------- numbers, ticks ---------- */
CF.nice = (min, max, n) => { const span = max - min || 1; let step = 10 ** Math.floor(Math.log10(span / n)); const e = span / n / step; if (e >= 7.5) step *= 10; else if (e >= 3.5) step *= 5; else if (e >= 1.5) step *= 2; const t = []; for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) t.push(+v.toFixed(10)); return {t, step}; };
CF.decs = step => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
CF.niceCeil = v => { const p = 10 ** Math.floor(Math.log10(v)); for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v - 1e-9) return m * p; return 10 * p; };

/* ---------- SVG text with draggable ids ---------- */
CF.off = {}; // label offsets for the figure being drawn: {id:[dx,dy]}
CF.text = (x, y, s, o = {}) => {
  const lines = Array.isArray(s) ? s : [s]; const fs = o.fs; const anchor = o.a || 'start';
  const halo = o.halo ? ` stroke="#fff" stroke-width="${f(fs * 0.35)}" stroke-linejoin="round" paint-order="stroke"` : '';
  const attrs = `text-anchor="${anchor}"${o.b ? ' font-weight="bold"' : ''}${o.i ? ' font-style="italic"' : ''} fill="${o.c || '#000'}" font-size="${f(fs)}"${halo}${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ''}`;
  const body = (t) => o.rich ? CF.richTspans(CF.richSegs(t, o.rich === 'auto'), fs) : esc(t);
  let el;
  if (lines.length === 1) el = `<text x="${f(x)}" y="${f(y)}" ${attrs}>${body(lines[0])}</text>`;
  else el = `<text x="${f(x)}" y="${f(y)}" ${attrs}>` + lines.map((l, i) => `<tspan x="${f(x)}" dy="${i ? f(fs * 1.2) : 0}">${body(l)}</tspan>`).join('') + '</text>';
  if (!o.id) return el;
  const d = CF.off[o.id] || [0, 0];
  return `<g data-lid="${o.id}"${d[0] || d[1] ? ` transform="translate(${f(d[0])} ${f(d[1])})"` : ''}>${el}</g>`;
};

/* ---------- style ---------- */
CF.styleOf = c => {
  const m = c.mode;
  return {font: c.font, fs: c.fs * 96 / 72, lw: c.lw, grid: c.grid, ink: '#000',
    curve: m === 'color' ? c.curve : '#000',
    acc: m === 'color' ? '#c8102e' : m === 'gray' ? '#444' : '#000',
    fill: m === 'color' ? '#e8eefa' : m === 'gray' ? '#ececec' : 'none',
    band: m === 'color' ? '#fbe3ec' : m === 'gray' ? '#dddddd' : 'none',
    zebra: m === 'color' ? '#eef3fb' : m === 'gray' ? '#f0f0f0' : 'none',
    hatch: m === 'bw', grid_c: '#d9d9d9', mute: '#555', mode: m};
};

/* series look: color, dash and marker for curve i (color mode uses hues; gray/bw use dashes) */
CF.PAL = ['#1f4fa3', '#c8102e', '#2e7d32', '#e07b00', '#6a1b9a', '#00838f'];
CF.DASH = ['', '6 3', '2 2.5', '9 3 2 3', '1 4', '12 4'];
CF.series = (S, i, first) => ({c: S.mode === 'color' ? (i === 0 && first ? first : CF.PAL[i % CF.PAL.length]) : S.mode === 'gray' ? ['#000', '#555', '#888'][i % 3] : '#000',
  dash: S.mode === 'color' ? '' : CF.DASH[i % CF.DASH.length]});
/* straight arrow with filled heads; o.both for double-headed, o.c color, o.w width */
CF.arrow = (x1, y1, x2, y2, o = {}) => {
  const {f} = CF; const w = o.w || 1, c = o.c || '#000', hl = o.hl || Math.max(6, w * 5), hw = hl * 0.42;
  const head = (xa, ya, xb, yb) => { const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const bx = xb - ux * hl, by = yb - uy * hl; return `<path d="M${f(xb)},${f(yb)} L${f(bx - uy * hw)},${f(by + ux * hw)} L${f(bx + uy * hw)},${f(by - ux * hw)}Z" fill="${c}"/>`; };
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const sx = o.both ? x1 + ux * hl * 0.8 : x1, sy = o.both ? y1 + uy * hl * 0.8 : y1;
  let s = `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(x2 - ux * hl * 0.8)}" y2="${f(y2 - uy * hl * 0.8)}" stroke="${c}" stroke-width="${f(w)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  s += head(x1, y1, x2, y2); if (o.both) s += head(x2, y2, x1, y1); return s;
};
/* diagonal hatch pattern for black-and-white shading */
CF.hatchDef = (id, ang, c, gap) => `<defs><pattern id="${id}" width="${gap || 5}" height="${gap || 5}" patternUnits="userSpaceOnUse" patternTransform="rotate(${ang})"><line x1="0" y1="0" x2="0" y2="${gap || 5}" stroke="${c || '#000'}" stroke-width="0.9"/></pattern></defs>`;
/* legend box; items [{name, c, dash, lw}] placed at top-right or top-left of the plot area */
CF.legend = (S, fr, items, pos, id) => {
  const {f} = CF; const fs = S.fs * 0.88, lh = fs * 1.45, sw = fs * 2.2;
  const w = Math.max(...items.map(it => CF.richW(CF.richSegs(it.name, true), fs))) + sw + fs * 1.4, h = items.length * lh + fs * 0.6;
  const left = /left|bl/.test(pos), bottom = /^b/.test(pos);
  const x = left ? fr.L + fs * 0.6 : fr.L + fr.pw - w - fs * 0.6, y = bottom ? fr.T + fr.ph - h - fs * 0.6 : fr.T + fs * 0.6;
  let b = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#fff" stroke="#999" stroke-width="0.6"/>`;
  items.forEach((it, i) => { const yy = y + fs * 0.3 + lh * (i + 0.5);
    b += `<line x1="${f(x + fs * 0.5)}" y1="${f(yy)}" x2="${f(x + fs * 0.5 + sw)}" y2="${f(yy)}" stroke="${it.c}" stroke-width="${f((it.lw || S.lw) * 1.4)}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''}/>`;
    b += CF.text(x + sw + fs * 0.9, yy + fs * 0.35, it.name, {fs, rich: 'auto'}); });
  const d = CF.off[id] || [0, 0];
  return `<g data-lid="${id}"${d[0] || d[1] ? ` transform="translate(${f(d[0])} ${f(d[1])})"` : ''}>${b}</g>`;
};

/* ---------- plotting frame ---------- */
CF.frame = (S, W, H, o) => {
  const {text, nice, decs} = CF; const fs = S.fs, tfs = fs * 0.92;
  const L = fs * (o.yw || 4.6), B = fs * 3.7, T = (o.t0 || 0) + (o.title ? fs * 2.9 : fs * 1.2), R = fs * (o.rp || 1.8);
  const pw = W - L - R, ph = H - T - B;
  const lg = v => Math.log10(v);
  const X = o.log ? v => { const t = (lg(v) - lg(o.x0)) / (lg(o.x1) - lg(o.x0)); return L + (o.rev ? 1 - t : t) * pw; } : v => { const t = (v - o.x0) / (o.x1 - o.x0); return L + (o.rev ? 1 - t : t) * pw; };
  const Y = v => T + ph * (1 - (v - o.y0) / (o.y1 - o.y0));
  let xt = o.xt, yt = o.yt;
  if (!xt) { const n = nice(o.x0, o.x1, Math.max(3, Math.floor(pw / (fs * 5)))); xt = n.t.map(v => ({v, l: v.toFixed(decs(n.step))})); }
  if (!yt) { const n = nice(o.y0, o.y1, Math.max(3, Math.floor(ph / (fs * 2.6)))); yt = n.t.map(v => ({v, l: v.toFixed(decs(n.step))})); }
  let g = '';
  if (S.grid) {
    for (const t of xt) if (!t.minor) g += `<line x1="${f(X(t.v))}" y1="${f(T)}" x2="${f(X(t.v))}" y2="${f(T + ph)}" stroke="${S.grid_c}" stroke-width="${f(S.lw * 0.5)}"/>`;
    for (const t of yt) g += `<line x1="${f(L)}" y1="${f(Y(t.v))}" x2="${f(L + pw)}" y2="${f(Y(t.v))}" stroke="${S.grid_c}" stroke-width="${f(S.lw * 0.5)}"/>`;
  }
  const tk = fs * 0.45;
  const axes = `<path d="M${f(L)},${f(T)} V${f(T + ph)} H${f(L + pw)}" fill="none" stroke="#000" stroke-width="${f(S.lw)}" stroke-linecap="square"/>`;
  let ticks = '';
  for (const t of xt) { const x = X(t.v); if (x < L - 0.5 || x > L + pw + 0.5) continue; ticks += `<line x1="${f(x)}" y1="${f(T + ph)}" x2="${f(x)}" y2="${f(T + ph + (t.minor ? tk * 0.55 : tk))}" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>`; if (!o.noXl && t.l) ticks += text(x, T + ph + tk + tfs * 1.05, t.l, {fs: tfs, a: 'middle'}); }
  for (const t of yt) { const y = Y(t.v); ticks += `<line x1="${f(L - tk)}" y1="${f(y)}" x2="${f(L)}" y2="${f(y)}" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>`; if (!o.noYl && t.l != null) ticks += text(L - tk * 1.6, y + tfs * 0.35, t.l, {fs: tfs, a: 'end'}); }
  let lab = text(L + pw / 2, H - fs * 0.8, o.xl, {fs, a: 'middle', id: (o.idp || '') + 'xlabel', rich: true}) + text(fs * 1.25, T + ph / 2, o.yl, {fs, a: 'middle', rot: -90, id: (o.idp || '') + 'ylabel', rich: true});
  if (o.title) lab += text(L + pw / 2, (o.t0 || 0) + fs * 1.7, o.title, {fs: fs * 1.12, a: 'middle', b: true, rich: 'auto', id: (o.idp || '') + 'title'});
  return {X, Y, L, T, R, B, pw, ph, under: g, over: axes + ticks + lab};
};
CF.place = (fr, x, y, lines, fs, pref) => {
  const w = Math.max(...lines.map(l => CF.tw(l, fs)));
  if (pref === 'bl') { let tx = x - fs * 0.4; if (tx - w < fr.L) tx = fr.L + w; return {x: tx, y: y + fs * 1.6, a: 'end'}; }
  if (pref === 'br' || pref === 'ar') { const ty = pref === 'br' ? y + fs * 1.6 : y - fs * 0.9 - (lines.length - 1) * fs * 1.2; let tx = x + fs * 0.4; if (tx + w > fr.L + fr.pw) tx = fr.L + fr.pw - w; return {x: tx, y: ty, a: 'start'}; }
  let side = pref;
  if (side === 'r' && x + fs * 0.7 + w > fr.L + fr.pw) side = 'l';
  if (side === 'l' && x - fs * 0.7 - w < fr.L) side = 'r';
  let ty = y - (lines.length - 1) * fs * 0.6 + fs * 0.35;
  ty = Math.max(fr.T + fs, Math.min(fr.T + fr.ph - fs * (lines.length - 1) * 1.2 - fs * 0.4, ty));
  return side === 'r' ? {x: x + fs * 0.7, y: ty, a: 'start'} : {x: x - fs * 0.7, y: ty, a: 'end'};
};

/* ---------- registry and rendering ---------- */
CF.register = fig => { CF.figs[fig.id] = fig; CF.order.push(fig.id); };
// These fields are prose, not input to a chemistry parser. Keep their canonical
// defaults on disk and substitute the display form only on a rendering copy.
CF.displayParams = (fig, p, edited = []) => {
  if (!fig.prose) return p;
  const shown = {...p};
  for (const k of Object.keys(fig.prose)) {
    if (edited.includes(k)) continue;
    const label = fig.prose[k];
    if (typeof label === 'function') shown[k] = label(p);
    else if (p[k] === fig.defaults[k]) shown[k] = label;
  }
  return shown;
};
CF.SIZES = {test: [CF.t('Test question, 5 × 3.25 in'), 5, 3.25], handout: [CF.t('Handout full width, 6.5 × 4 in'), 6.5, 4], slide: [CF.t('Slide 16:9, 10 × 5.63 in'), 10, 5.625], square: [CF.t('Square, 4 × 4 in'), 4, 4], custom: [CF.t('Custom size'), null, null]};
CF.titleOf = (c, auto) => c.titleMode === 'none' ? '' : c.titleMode === 'custom' ? c.title : auto;
// Render one figure to a standalone SVG string. Returns {svg, facts, key, W, H}.
CF.render = (type, p, c, form, edited) => {
  const fig = CF.figs[type]; const S = CF.styleOf(c); CF.S = S;
  p = CF.displayParams(fig, p, edited);
  CF.off = (p && p._off) || {};
  let W = c.w * 96, H = c.h * 96;
  if (fig.measure && p.fit) { const m = fig.measure(p, S, c); if (m) { W = m[0]; H = m[1]; } }
  const r = fig.render(p, S, W, H, c);
  const stamp = form && c.stamp; const fitted = fig.measure && p.fit;
  if (stamp && fitted) H += S.fs * 1.6; // room for the form label under a cropped figure
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W / 96, 3)}in" height="${f(H / 96, 3)}in" viewBox="0 0 ${f(W)} ${f(H)}" font-family="${esc(S.font)}">`;
  if (!c.transp) s += `<rect width="100%" height="100%" fill="#fff"/>`;
  s += r.body;
  if (form && c.stamp) s += CF.text(S.fs * 0.6, H - S.fs * 0.6, CF.t`Form ${form}`, {fs: S.fs * 0.9, b: true});
  s += '</svg>';
  return {svg: s, facts: r.facts || [], key: r.key || '', W, H};
};

/* ---------- export ---------- */
CF.pngBlob = async (svg, W, H, dpi, transp) => {
  const img = new Image(); const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  try {
    img.src = url; await img.decode();
    const cv = document.createElement('canvas'); cv.width = Math.round(W / 96 * dpi); cv.height = Math.round(H / 96 * dpi);
    const g = cv.getContext('2d'); if (!transp) { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(r, 'image/png'));
  } finally { URL.revokeObjectURL(url); }
};
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } return t; })();
CF.crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
CF.toBytes = async data => typeof data === 'string' ? new TextEncoder().encode(data) : data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new Uint8Array(data);
CF.makeZip = async files => { // store-only zip, no library needed
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const [name, data] of files) {
    const u = await CF.toBytes(data); const nm = enc.encode(name), c = CF.crc32(u);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, c, true); h.setUint32(18, u.length, true); h.setUint32(22, u.length, true); h.setUint16(26, nm.length, true);
    parts.push(h, nm, u);
    const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint32(16, c, true); d.setUint32(20, u.length, true); d.setUint32(24, u.length, true); d.setUint16(28, nm.length, true); d.setUint32(42, off, true);
    central.push(d, nm); off += 30 + nm.length + u.length;
  }
  const csz = central.reduce((s, x) => s + x.byteLength, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, e], {type: 'application/zip'});
};
// Where files go: the desktop app (Tauri), Claude's downloads capability, or a normal browser download.
CF.host = (window.__TAURI__ && window.__TAURI__.core) ? 'desktop' : (window.claude && window.claude.use) ? 'claude' : 'browser';
let dl = null;
CF.saveFile = async (name, data) => {
  if (CF.host === 'desktop') {
    const T = window.__TAURI__; const ext = name.split('.').pop();
    const path = await T.dialog.save({defaultPath: name, filters: [{name: CF.t`${ext.toUpperCase()} file`, extensions: [ext]}]});
    if (!path) return false;
    await T.core.invoke('save_file', await CF.toBytes(data), {headers: {'x-path': encodeURIComponent(path)}});
    return true;
  }
  if (CF.host === 'claude') {
    if (!dl) { try { dl = await window.claude.use('downloads'); } catch (e) { dl = null; } }
    if (!dl) { CF.toast(CF.t('Downloads are not available in this view. Use Copy image or Copy SVG code.')); return false; }
    try { await dl.save({filename: name, data}); return true; } catch (e) { CF.toast(e && e.code === 'declined' ? CF.t('Download cancelled') : CF.t`Could not save the file (${e && e.code || CF.t('error')})`); return false; }
  }
  const b = data instanceof Blob ? data : new Blob([data]); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return true;
};
// Save many files: a folder in the desktop app, otherwise one zip.
CF.saveMany = async (zipName, files) => {
  if (CF.host === 'desktop') {
    const T = window.__TAURI__; const dir = await T.dialog.open({directory: true, title: CF.t('Choose a folder for the files')});
    if (!dir) return false; const sep = dir.includes('\\') ? '\\' : '/';
    for (const [name, data] of files) await T.core.invoke('save_file', await CF.toBytes(data), {headers: {'x-path': encodeURIComponent(dir + sep + name)}});
    CF.toast(CF.t`${files.length} files saved`); return true;
  }
  return CF.saveFile(zipName, await CF.makeZip(files));
};
CF.toast = t => { const el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(CF.toast.h); CF.toast.h = setTimeout(() => el.classList.remove('on'), 2800); };
})();

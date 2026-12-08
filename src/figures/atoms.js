/* Bohr models and nuclide (isotope) notation with a protons, neutrons and electrons table. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, tw, esc} = CF; const E = CF.E;
// "C", "C-14", "Na+", "Cl-37-", "Fe-56 3+", "O^2-" -> {Z, A, q}
function parseNuc(s) { const m = String(s).trim().match(/^([A-Z][a-z]?)(?:-(\d+))?\s*\^?\{?(\d*)([+\-−])?\}?$/); if (!m) return null; const Z = E.zOf(m[1]); if (Z < 1) return null;
  const A = m[2] ? +m[2] : E.massNum(Z); if (!A || A < Z) return null; const q = m[4] ? (m[4] === '+' ? 1 : -1) * (m[3] ? +m[3] : 1) : 0; if (Z - q < 0) return null; return {Z, A, q, sym: E.SYM[Z]}; }
const list = s => String(s || '').split(/[,;]+/).map(parseNuc).filter(Boolean);
const qText = q => q ? (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−') : '';
const nameOf = d => (E.NAME[d.Z] || d.sym) + '-' + d.A + (d.q ? ` ${d.q > 0 ? CF.t('cation') : CF.t('anion')} (${qText(d.q)})` : '');
const counts = d => ({p: d.Z, n: d.A - d.Z, e: d.Z - d.q});
// Bohr shells: 2, 8, 8, 2 for Z up to 20, then electrons per shell from the configuration
function shells(Z, q) { const e = Z - q; if (Z <= 20 && e <= 20) { const out = []; let left = e; for (const cap of [2, 8, 8, 2]) { if (left <= 0) break; out.push(Math.min(cap, left)); left -= cap; } return out; }
  const cf = E.config(Z, q); const out = []; Object.keys(cf).forEach(k => { const n = +k[0]; out[n - 1] = (out[n - 1] || 0) + cf[k]; }); return Array.from(out, x => x || 0); }
function nucSvg(x, y, d, fs, o = {}) { // x = center of the symbol, y = baseline
  const big = fs * 1.7, small = fs * 1.0; const sw = tw(d.sym, big); let g = `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${f(big)}">${esc(d.sym)}</text>`;
  if (o.A !== false) g += `<text x="${f(x - sw / 2 - fs * 0.08)}" y="${f(y - big * 0.52)}" text-anchor="end" font-size="${f(small)}">${o.blankA ? '?' : d.A}</text>`;
  if (o.Z !== false) g += `<text x="${f(x - sw / 2 - fs * 0.08)}" y="${f(y + small * 0.3)}" text-anchor="end" font-size="${f(small)}">${d.Z}</text>`;
  if (d.q) g += `<text x="${f(x + sw / 2 + fs * 0.06)}" y="${f(y - big * 0.52)}" font-size="${f(small)}">${qText(d.q)}</text>`;
  return g; }
function drawBohr(d, cx, cy, R, S, p) { const sh = shells(d.Z, d.q); const n = sh.length; const fs = S.fs; const col = S.mode === 'color'; let g = '';
  const rn = Math.max(R * 0.26, fs * 1.6); const step = n ? (R - rn) / n : 0;
  for (let i = 0; i < n; i++) { const r = rn + step * (i + 0.85); g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${col ? '#777' : '#000'}" stroke-width="${f(S.lw * 0.8)}"/>`;
    if (p.blankE) continue; const k = sh[i]; const er = Math.max(1.6, fs * 0.22);
    // electrons spread at the four compass points, then paired (the usual textbook placement)
    const quads = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]; const spread = Math.min(0.35, er * 1.6 / r); const pos = [];
    if (k <= 2) { for (let j = 0; j < k; j++) pos.push(quads[j * 2]); }
    else if (k <= 4) { for (let j = 0; j < k; j++) pos.push(quads[j]); }
    else if (k <= 8) { for (let j = 0; j < 4; j++) { if (j < k - 4) pos.push(quads[j] - spread, quads[j] + spread); else pos.push(quads[j]); } }
    else for (let j = 0; j < k; j++) pos.push(-Math.PI / 2 + j * 2 * Math.PI / k);
    pos.forEach(a => { g += `<circle cx="${f(cx + r * Math.cos(a))}" cy="${f(cy + r * Math.sin(a))}" r="${f(er)}" fill="${col ? S.curve : '#000'}"/>`; }); }
  g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rn)}" fill="${col ? '#fde2c8' : '#eee'}" stroke="#000" stroke-width="${f(S.lw)}"/>`;
  if (p.nucleus === 'counts') { const c = counts(d); const nf = Math.min(fs * 0.9, rn * 0.55); g += text(cx, cy - nf * 0.15, `${c.p} p^+`, {fs: nf, a: 'middle', rich: true}) + text(cx, cy + nf * 1.0, `${c.n} n^0`, {fs: nf, a: 'middle', rich: true}); }
  else if (p.nucleus === 'symbol') g += text(cx, cy + fs * 0.4, d.sym, {fs: Math.min(fs * 1.3, rn * 0.9), a: 'middle', b: true});
  return g; }
function bohrRender(p, S, W, H, cm) {
  const L = list(p.atoms); const items = L.length ? L : [parseNuc('C')]; const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.4;
  const capH = p.caption ? fs * 3.0 : fs * 0.4; const n = items.length; const cw = W / n; const R = Math.min(cw * 0.46, (H - top - capH) / 2) * (p.size || 1);
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const facts = [];
  items.forEach((d, i) => { const cx = cw * (i + 0.5), cy = top + (H - top - (2 * R + (p.caption ? fs * 2.8 : 0))) / 2 + R;
    svg += `<g data-lid="a${i}"${CF.off['a' + i] ? ` transform="translate(${f(CF.off['a' + i][0])} ${f(CF.off['a' + i][1])})"` : ''}>${drawBohr(d, cx, cy, R, S, p)}</g>`;
    const capY = Math.min(H - fs * 0.9, cy + R + fs * 2.4); if (p.caption === 'nuclide') svg += `<g data-lid="c${i}">${nucSvg(cx, capY, d, fs * 0.8)}</g>`; else if (p.caption === 'name') svg += text(cx, capY, E.NAME[d.Z] ? E.NAME[d.Z][0].toUpperCase() + E.NAME[d.Z].slice(1) + (d.q ? CF.t(' ion') : '') : d.sym, {fs, a: 'middle', id: 'c' + i}); else if (p.caption === 'letter') svg += text(cx, capY, String.fromCharCode(65 + i), {fs, a: 'middle', b: true, id: 'c' + i});
    const c = counts(d), sh = shells(d.Z, d.q), outer = sh[sh.length - 1];
    const valence = outer === 1 ? CF.t`${outer} valence electron in the outer shell` : CF.t`${outer} valence electrons in the outer shell`;
    facts.push(CF.t`${p.caption === 'letter' ? String.fromCharCode(65 + i) + ': ' : ''}${nameOf(d)}: ${c.p} protons, ${c.n} neutrons, ${c.e} electrons; shells ${sh.join(', ')}; ${valence}`); });
  return {body: svg, facts, key: facts.join(' | ')};
}
function nuclideRender(p, S, W, H, cm) {
  const L = list(p.atoms); const items = L.length ? L : [parseNuc('C-14')]; const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const facts = []; const r = CF.rng(+p.seed || 1);
  items.forEach(d => { const c = counts(d); facts.push(CF.t`${nameOf(d)}: ${c.p} p, ${c.n} n, ${c.e} e, mass number ${d.A}`); });
  if (p.layout === 'notation') { const cw = W / items.length; const wOf = d => tw(d.sym, 1.7) + Math.max(tw(String(d.A), 1), tw(String(d.Z), 1)) + tw(qText(d.q), 1) + 0.3; const nf = Math.min(fs * 2.4, ...items.map(d => cw * 0.85 / wOf(d)), (H - top) / 4);
    items.forEach((d, i) => { svg += `<g data-lid="n${i}">${nucSvg(cw * (i + 0.5) + (tw(String(d.A), nf) - tw(qText(d.q), nf)) / 2, top + (H - top) / 2 + nf * 0.6, d, nf)}</g>`; if (p.names) svg += text(cw * (i + 0.5), Math.min(H - fs * 0.6, top + (H - top) / 2 + nf * 1.0 + fs * 1.8), nameOf(d).replace(/ \(.*/, ''), {fs: fs * 0.85, a: 'middle', id: 'nm' + i}); });
    return {body: svg, facts, key: facts.join(' | ')}; }
  // table: notation | protons | neutrons | electrons | mass number
  const heads = [CF.t('Symbol'), CF.t('Protons'), CF.t('Neutrons'), CF.t('Electrons'), CF.t('Mass number')]; const nr = items.length + 1; const rh = Math.min((H - top - fs * 0.4) / nr, fs * 3.4); const cwid = [W * 0.28, W * 0.18, W * 0.18, W * 0.18, W * 0.18].map(w => w * 0.98); const x0 = W * 0.01;
  const tfs = Math.min(fs, rh * 0.42); let y = top;
  heads.forEach((h, j) => { const x = x0 + cwid.slice(0, j).reduce((s, v) => s + v, 0); svg += `<rect x="${f(x)}" y="${f(y)}" width="${f(cwid[j])}" height="${f(rh)}" fill="${S.mode === 'bw' ? '#fff' : S.zebra}" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>` + text(x + cwid[j] / 2, y + rh / 2 + tfs * 0.35, h, {fs: Math.min(tfs, cwid[j] * 0.9 / Math.max(1, tw(h, 1, true))), a: 'middle', b: true}); });
  items.forEach((d, i) => { y += rh; const c = counts(d); const mode = p.blanks === 'none' ? 'all' : p.blanks === 'symbol' ? 'sym' : p.blanks === 'counts' ? 'cnt' : (r() < 0.5 ? 'sym' : 'cnt');
    const cells = [mode !== 'sym', mode !== 'cnt', mode !== 'cnt', mode !== 'cnt', mode !== 'cnt']; if (mode === 'all') cells.fill(true); if (mode === 'sym') { cells[4] = r() < 0.5; }
    heads.forEach((h, j) => { const x = x0 + cwid.slice(0, j).reduce((s, v) => s + v, 0); svg += `<rect x="${f(x)}" y="${f(y)}" width="${f(cwid[j])}" height="${f(rh)}" fill="#fff" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>`;
      if (!cells[j]) return; if (j === 0) svg += nucSvg(x + cwid[0] / 2 + tfs * 0.3, y + rh / 2 + tfs * 0.55, d, tfs * 0.95); else svg += text(x + cwid[j] / 2, y + rh / 2 + tfs * 0.35, String([0, c.p, c.n, c.e, d.A][j]), {fs: tfs, a: 'middle'}); }); });
  return {body: svg, facts, key: facts.join(' | ')};
}
const SAMPLE = ['H-1', 'H-2', 'H-3', 'C-12', 'C-14', 'N-15', 'O-18', 'Na-23 +', 'Mg-24 2+', 'Al-27 3+', 'Cl-35 -', 'Cl-37 -', 'K-39 +', 'Ca-40 2+', 'O-16 2-', 'S-32 2-', 'F-19 -', 'Fe-56 3+', 'Cu-63 2+', 'Br-81 -', 'U-235', 'U-238', 'Co-60', 'I-131'];
CF.register({
  render: bohrRender, id: 'bohr', label: CF.t('Bohr models'), group: 'Atoms',
  defaults: {atoms: 'C, Na, Cl-', nucleus: 'counts', caption: 'nuclide', blankE: false, size: 1},
  note: CF.t('Type atoms or ions such as C, Na+, Cl-37- or Mg-26 2+, separated by commas. Shells fill 2, 8, 8, 2 for the first 20 elements. Leave the shells empty for students to fill in.'),
  controls: p => FS(CF.t('Atoms'), ctl('fig', 'atoms', CF.t('Atoms or ions (C, Na+, Cl-37-)'), 'text', p, {wide: true}) + ctl('fig', 'nucleus', CF.t('Nucleus shows'), 'sel', p, {opts: [['counts', CF.t('Protons and neutrons')], ['symbol', CF.t('Element symbol')], ['none', CF.t('Nothing')]]})
    + ctl('fig', 'caption', CF.t('Caption'), 'sel', p, {opts: [['nuclide', CF.t('Nuclide symbol')], ['name', CF.t('Name')], ['letter', CF.t('Letter (for a quiz)')], ['', CF.t('None')]]}) + ctl('fig', 'blankE', CF.t('Empty shells (students add electrons)'), 'chk', p) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  varyDefaults: {vAtom: true},
  varyControls: o => ctl('vt', 'vAtom', CF.t('Different atoms on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vAtom) return {...base}; const cnt = Math.max(1, list(base.atoms).length); const zs = CF.shuffle(r, Array.from({length: 20}, (_, i) => i + 1)).slice(0, cnt); return {...base, atoms: zs.map(z => E.SYM[z]).join(', ')}; }),
  fileName: () => 'bohr-models',
  test: {shells, parseNuc}
});
CF.register({
  render: nuclideRender, id: 'nuclide', label: CF.t('Isotope notation'), group: 'Atoms',
  defaults: {atoms: 'C-14, Cl-37 -, Mg-24 2+, U-235', layout: 'table', blanks: 'mixed', seed: 1, names: true},
  note: CF.t('Type nuclides as symbol-mass number with an optional charge, such as C-14, Cl-37 -, Fe-56 3+. The table can leave out the symbol or the particle counts on each row for students to fill in; the key has every value.'),
  controls: p => FS(CF.t('Nuclides'), ctl('fig', 'atoms', CF.t('Nuclides (C-14, Cl-37 -, Fe-56 3+)'), 'text', p, {wide: true}) + ctl('fig', 'layout', CF.t('Layout'), 'sel', p, {opts: [['table', CF.t('Table of protons, neutrons, electrons')], ['notation', CF.t('Symbols in a row')]]})
    + ctl('fig', 'blanks', CF.t('Leave blank'), 'sel', p, {opts: [['mixed', CF.t('Mixed: symbol or counts on each row')], ['counts', CF.t('The counts')], ['symbol', CF.t('The symbol')], ['none', CF.t('Nothing (answer key)')]]}) + ctl('fig', 'seed', CF.t('Blank pattern seed'), 'num', p, {step: 1}) + ctl('fig', 'names', CF.t('Names under symbols (row layout)'), 'chk', p)),
  numeric: ['seed'],
  varyDefaults: {vAtom: true},
  varyControls: o => ctl('vt', 'vAtom', CF.t('Different nuclides on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vAtom) return {...base, seed: Math.floor(r() * 1000)}; const cnt = Math.max(1, list(base.atoms).length); return {...base, seed: Math.floor(r() * 1000), atoms: CF.shuffle(r, SAMPLE).slice(0, cnt).join(', ')}; }),
  fileName: () => 'isotope-notation',
  test: {parseNuc, counts}
});
})();

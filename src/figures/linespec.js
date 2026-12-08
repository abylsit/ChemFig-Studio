/* Emission and absorption line spectra, with reference spectra and an unknown to identify. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, tw} = CF;
// visible lines (nm) from standard tables
const LINES = {
  H: [CF.t('hydrogen'), [410.2, 434.0, 486.1, 656.3]],
  He: [CF.t('helium'), [447.1, 471.3, 492.2, 501.6, 587.6, 667.8, 706.5]],
  Li: [CF.t('lithium'), [460.3, 610.4, 670.8]],
  Na: [CF.t('sodium'), [568.8, 589.0, 589.6]],
  Hg: [CF.t('mercury'), [404.7, 435.8, 546.1, 577.0, 579.1]],
  Ne: [CF.t('neon'), [540.1, 585.2, 588.2, 594.5, 597.6, 603.0, 607.4, 614.3, 616.4, 621.7, 626.6, 633.4, 638.3, 640.2, 650.7, 659.9, 692.9, 703.2]],
  Cd: [CF.t('cadmium'), [467.8, 480.0, 508.6, 643.8]]};
const BALMER = {656.3: 3, 486.1: 4, 434.0: 5, 410.2: 6};
// wavelength (nm) to an sRGB color (after Dan Bruton's approximation)
function wlColor(w) { let r = 0, g = 0, b = 0;
  if (w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else r = 1;
  const k = w < 420 ? 0.3 + 0.7 * (w - 380) / 40 : w > 700 ? 0.3 + 0.7 * (780 - w) / 80 : 1; const c = x => Math.round(255 * Math.pow(Math.max(0, x * Math.max(0, k)), 0.8)).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b); }
const els = s => String(s || '').split(/[,\s]+/).map(t => t.trim()).filter(t => LINES[t]);
function linespecRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const lo = +p.lo || 400, hi = +p.hi || 700; const col = S.mode === 'color';
  const refs = els(p.refs); const unk = els(p.unknown); const rows = refs.map(e => ({lab: p.names === 'symbol' ? e : p.names === 'letters' ? '' : LINES[e][0][0].toUpperCase() + LINES[e][0].slice(1), lines: LINES[e][1], e}));
  if (p.names === 'letters') rows.forEach((r2, i) => { r2.lab = String.fromCharCode(65 + i); });
  if (unk.length) rows.push({lab: p.unkLabel || CF.t('Unknown'), lines: [...new Set(unk.flatMap(e => LINES[e][1]))].sort((a, b) => a - b), unk: true});
  if (!rows.length) rows.push({lab: CF.t('Hydrogen'), lines: LINES.H[1], e: 'H'});
  const rainbow = p.rainbow && col; const nR = rows.length + (rainbow ? 0.6 : 0);
  const labW = Math.max(...rows.map(r2 => tw(r2.lab, fs, true))) + fs * 0.8; const L = labW + fs * 0.4, R = fs * 1.2, pw = W - L - R;
  const axisH = fs * 3.4; const avail = H - top - axisH; const rowH = Math.min(avail / nR, fs * 5.5); const sh = rowH * 0.72; const yStart = top + (avail - rowH * nR) / 2;
  const X = w => L + (w - lo) / (hi - lo) * pw; const uid = 'ls' + Math.round(W + H * 7);
  let defs = `<defs><linearGradient id="${uid}g" x1="0" x2="1" y1="0" y2="0">`; for (let w = lo; w <= hi + 0.1; w += (hi - lo) / 24) defs += `<stop offset="${f((w - lo) / (hi - lo), 4)}" stop-color="${col ? wlColor(w) : '#bbb'}"/>`; defs += '</linearGradient></defs>';
  let svg = defs + (title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '');
  const lwL = Math.max(1.4, pw / 260) * (p.lineW || 1); let y = yStart;
  if (rainbow) { const h2 = rowH * 0.45; svg += `<rect x="${f(L)}" y="${f(y)}" width="${f(pw)}" height="${f(h2)}" fill="url(#${uid}g)" stroke="#000" stroke-width="${f(S.lw * 0.6)}"/>`; y += rowH * 0.6; }
  rows.forEach((r2, i) => { const y0 = y + (rowH - sh) / 2; const abs = p.kind === 'absorption' || (p.kind === 'pair' && r2.unk);
    let g = abs ? `<rect x="${f(L)}" y="${f(y0)}" width="${f(pw)}" height="${f(sh)}" fill="${col ? `url(#${uid}g)` : '#e2e2e2'}"/>` : `<rect x="${f(L)}" y="${f(y0)}" width="${f(pw)}" height="${f(sh)}" fill="${col ? '#000' : '#fff'}"/>`;
    r2.lines.forEach(w => { if (w < lo || w > hi) return; const c = abs ? '#000' : col ? wlColor(w) : '#000'; g += `<line x1="${f(X(w))}" y1="${f(y0)}" x2="${f(X(w))}" y2="${f(y0 + sh)}" stroke="${c}" stroke-width="${f(lwL)}"/>`; });
    g += `<rect x="${f(L)}" y="${f(y0)}" width="${f(pw)}" height="${f(sh)}" fill="none" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>`;
    if (p.wl && rows.length === 1) r2.lines.forEach(w => { if (w >= lo && w <= hi) g += text(X(w), y0 - fs * 0.35, w.toFixed(1), {fs: fs * 0.75, a: 'middle', rot: 0}); });
    g += text(L - fs * 0.5, y0 + sh / 2 + fs * 0.35, r2.lab, {fs, a: 'end', b: !!r2.unk, id: 'lab' + i});
    svg += g; y += rowH; });
  // wavelength axis
  const yA = top + avail; const nt = CF.nice(lo, hi, Math.max(3, Math.floor(pw / (fs * 4.5)))); svg += `<line x1="${f(L)}" y1="${f(yA)}" x2="${f(L + pw)}" y2="${f(yA)}" stroke="#000" stroke-width="${f(S.lw)}"/>`;
  nt.t.forEach(v => { if (v < lo - 1e-9 || v > hi + 1e-9) return; svg += `<line x1="${f(X(v))}" y1="${f(yA)}" x2="${f(X(v))}" y2="${f(yA + fs * 0.45)}" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>` + text(X(v), yA + fs * 1.5, String(v), {fs: fs * 0.92, a: 'middle'}); });
  svg += text(L + pw / 2, H - fs * 0.6, cm.xl || CF.t('Wavelength (nm)'), {fs, a: 'middle', id: 'xlabel'});
  const facts = [];
  rows.forEach(r2 => { if (!r2.unk) facts.push(CF.t`${r2.lab}${r2.e && p.names === 'letters' ? ' (' + LINES[r2.e][0] + ')' : ''}: lines at ${r2.lines.filter(w => w >= lo && w <= hi).map(w => w.toFixed(1)).join(', ')} nm`); });
  if (unk.length) facts.unshift(CF.t`${p.unkLabel || CF.t('Unknown')} contains ${unk.map(e => LINES[e][0]).join(CF.t(' and '))}`);
  if (refs.length === 1 && refs[0] === 'H' && !unk.length) facts.push(CF.t('Balmer series: ') + LINES.H[1].map(w => CF.t`${w.toFixed(1)} nm is n = ${BALMER[w]} → 2`).join('; '));
  const one = rows[0].lines[0]; if (rows.length === 1) facts.push(CF.t`Photon energy of the ${one} nm line: ${CF.sci(6.626e-34 * 2.998e8 / (one * 1e-9), 2)} J`);
  facts.push(p.kind === 'absorption' ? CF.t('Absorption: dark lines where atoms absorb photons that match the energy gaps between levels') : CF.t('Emission: bright lines from electrons dropping to lower energy levels; each element has its own pattern'));
  return {body: svg, facts, key: facts[0]};
}
CF.register({
  render: linespecRender, id: 'linespec', label: CF.t('Line spectra'), group: 'Atoms',
  defaults: {refs: 'H, He, Na, Hg', unknown: 'H, Na', unkLabel: 'Unknown', kind: 'emission', names: 'name', rainbow: false, wl: true, lo: 400, hi: 700, lineW: 1},
  prose: {unkLabel: CF.t('Unknown')},
  note: CF.t('Elements: H, He, Li, Na, Hg, Ne, Cd (visible lines from standard tables). The unknown is the sum of the elements you list, for "which elements are in the unknown" questions. In grayscale and black and white, emission lines print black on white.'),
  controls: p => FS(CF.t('Spectra'), ctl('fig', 'refs', CF.t('Reference elements (H, He, Li, Na, Hg, Ne, Cd)'), 'text', p, {wide: true}) + ctl('fig', 'unknown', CF.t('Unknown contains (blank = no unknown)'), 'text', p, {wide: true}) + ctl('fig', 'unkLabel', CF.t('Unknown label'), 'text', p)
      + ctl('fig', 'kind', CF.t('Type'), 'sel', p, {opts: [['emission', CF.t('Emission (bright lines)')], ['absorption', CF.t('Absorption (dark lines)')], ['pair', CF.t('Emission references, absorption unknown')]]}))
    + FS(CF.t('Labels and scale'), ctl('fig', 'names', CF.t('Row labels'), 'sel', p, {opts: [['name', CF.t('Element names')], ['symbol', CF.t('Symbols')], ['letters', CF.t('Letters (identity in the key)||element')]]}) + ctl('fig', 'rainbow', CF.t('Continuous spectrum strip on top (color)'), 'chk', p) + ctl('fig', 'wl', CF.t('Label each line (single spectrum)'), 'chk', p)
      + ctl('fig', 'lo', CF.t('From (nm)'), 'num', p, {step: 10, min: 350}) + ctl('fig', 'hi', CF.t('To (nm)'), 'num', p, {step: 10, max: 800}) + ctl('fig', 'lineW', CF.t('Line width (× auto)'), 'num', p, {step: 0.25, min: 0.25})),
  numeric: ['lo', 'hi'],
  varyDefaults: {vUnk: true},
  varyControls: o => ctl('vt', 'vUnk', CF.t('Different unknown on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pool = els(base.refs).length >= 2 ? els(base.refs) : ['H', 'He', 'Na', 'Hg']; return Array.from({length: n}, () => { if (!o.vUnk) return {...base}; const k = 1 + (r() < 0.6 && pool.length > 2 ? 1 : 0); return {...base, unknown: CF.shuffle(r, pool).slice(0, k).join(', ')}; }); },
  fileName: () => 'line-spectra',
  test: {LINES, wlColor}
});
})();

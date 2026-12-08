/* Acid strength from structure: oxyacid and carboxylic acid series with electron-withdrawing arrows, and hydrogen halides with bond length. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF; const M = CF.M;
// Ka values at 25 °C (strong acids marked with s: true)
const KA = {hocl: 3.5e-8, hobr: 2.0e-9, hoi: 2.3e-11, hclo2: 1.2e-2, hclo3: {s: true}, hclo4: {s: true}, ch3cooh: 1.8e-5, ch2clcooh: 1.4e-3, chcl2cooh: 5.1e-2, ccl3cooh: 2.2e-1, cf3cooh: 5.9e-1, hcooh: 1.8e-4, hf: 7.2e-4, hcl: {s: true}, hbr: {s: true}, hi: {s: true}, h2o: 1.0e-14, ch3oh: 3.2e-16, c2h5oh: 1.3e-16, hno3: {s: true}, h2so4: {s: true}, h2co3: 4.3e-7, hcn: 6.2e-10, h2s: 8.9e-8};
const HX = {hf: {len: 92, be: 567}, hcl: {len: 127, be: 431}, hbr: {len: 141, be: 366}, hi: {len: 161, be: 299}};
const SERIES = {
  hox: {keys: ['hoi', 'hobr', 'hocl'], name: CF.t('Hypohalous acids'), why: CF.t('More electronegative halogen pulls electron density away from the O–H bond, weakening it and stabilizing the conjugate base'), extra: k => CF.t`EN of X: ${M.EN[M.LIB[k].atoms.find(a => /Cl|Br|I/.test(a[0]))[0]].toFixed(2)}`},
  oxo: {keys: ['hocl', 'hclo2', 'hclo3', 'hclo4'], name: CF.t('Chlorine oxyacids'), why: CF.t('Each extra O atom on Cl withdraws more electron density from the O–H bond and spreads the negative charge of the conjugate base over more atoms'), extra: k => { const n = M.LIB[k].atoms.filter(a => a[0] === 'O').length; return n === 1 ? CF.t`${n} O atom` : CF.t`${n} O atoms`; }},
  carbox: {keys: ['ch3cooh', 'ch2clcooh', 'chcl2cooh', 'ccl3cooh'], name: CF.t('Chloroacetic acids'), why: CF.t('Each Cl atom withdraws electron density through the bonds (inductive effect), weakening the O–H bond and stabilizing the carboxylate ion'), extra: k => { const n = M.LIB[k].atoms.filter(a => a[0] === 'Cl').length; return n === 1 ? CF.t`${n} Cl atom` : CF.t`${n} Cl atoms`; }},
  fluoro: {keys: ['ch3cooh', 'cf3cooh'], name: CF.t('Acetic acid and trifluoroacetic acid'), why: CF.t('Three highly electronegative F atoms pull electron density away from the O–H bond'), extra: k => CF.t`${M.LIB[k].atoms.filter(a => a[0] === 'F').length} F atoms`},
  hx: {keys: ['hf', 'hcl', 'hbr', 'hi'], name: CF.t('Hydrogen halides'), why: CF.t('Down the group the H–X bond gets longer and weaker, so it breaks more easily; bond strength outweighs polarity here'), extra: k => CF.t`${HX[k].len} pm, ${HX[k].be} kJ/mol`},
  alcohol: {keys: ['c2h5oh', 'h2o', 'ch3cooh'], name: CF.t('O–H compounds'), why: CF.t('The carboxylate ion is stabilized by resonance and the C=O group withdraws electron density, so acetic acid ionizes far more than water or ethanol'), extra: () => ''}
};
const kaNum = k => { const v = KA[k]; return v === undefined ? null : v.s ? 1e3 : v; };
function sci(x) { if (x >= 0.01) return x.toPrecision(2); const e = Math.floor(Math.log10(x)); const m = x / Math.pow(10, e); return `${m.toFixed(1)} × 10^{${e}}`; }
const kaText = (k, mode) => { const v = KA[k]; if (v === undefined) return ''; if (v.s) return CF.t('strong (Ka ≫ 1)'); return mode === 'pka' ? `pKa = ${(-Math.log10(v)).toFixed(2)}` : `Ka = ${sci(v)}`; };
// acidic H and its partner atom
function acidH(m) { for (const [a, b] of m.bonds) { const A = m.atoms[a][0], B = m.atoms[b][0]; if (A === 'H' && B === 'O') return [a, b]; if (B === 'H' && A === 'O') return [b, a]; } for (const [a, b] of m.bonds) { if (m.atoms[a][0] === 'H') return [a, b]; if (m.atoms[b][0] === 'H') return [b, a]; } return null; }
// bonds to mark with an electron-withdrawing arrow, each as [from, to] atom indices
function ewArrows(m, st) { const ah = acidH(m); if (!ah) return []; const [h, o] = ah; const out = [[h, o]];
  const ew = m.atoms.map((a, i) => i).filter(i => i !== o && (/^(F|Cl|Br|I)$/.test(m.atoms[i][0]) || (m.atoms[i][0] === 'O' && !M.neighbors(m, i).some(([j]) => m.atoms[j][0] === 'H'))));
  // breadth-first parents from the acidic O, never walking back through the acidic H
  const par = {[o]: -1}; const q = [o]; while (q.length) { const u = q.shift(); M.neighbors(m, u).forEach(([v]) => { if (v === h || par[v] !== undefined) return; par[v] = u; q.push(v); }); }
  const seen = new Set(); ew.forEach(t => { let v = t; while (par[v] !== undefined && par[v] !== -1) { const u = par[v]; const id = u + '-' + v; if (!seen.has(id)) { seen.add(id); out.push([u, v]); } v = u; } });
  return out; }
function acidRender(p, S, W, H, cm) {
  const ser = SERIES[p.series]; let keys = p.series === 'custom' ? String(p.list || '').split(/[,\s]+/).filter(k => M.LIB[k]) : ser.keys.slice(); if (!keys.length) keys = ['hocl'];
  const ranked = keys.slice().sort((a, b) => (kaNum(a) ?? 0) - (kaNum(b) ?? 0)); // weakest first
  if (p.order === 'asc') keys = ranked; else if (p.order === 'desc') keys = ranked.slice().reverse(); else if (p.order === 'shuffle') keys = CF.shuffle(CF.rng(p.seed || 1), ranked);
  const fs = S.fs; const title = CF.titleOf(cm, p.series === 'custom' ? '' : ser.name); const top = title ? fs * 2.6 : fs * 0.6;
  const lines = 1 + (p.ka !== 'none' ? 1 : 0) + (p.extra && p.series !== 'custom' ? 1 : 0); const capH = fs * (0.5 + lines * 1.35); const arrowH = p.trend && p.order !== 'shuffle' ? fs * 2.6 : 0;
  const n = keys.length; const cellW = W / n; const availH = H - top - capH - arrowH;
  const isHX = p.series === 'hx'; const mols = keys.map(k => { const m = M.LIB[k]; if (!isHX || !HX[k]) return m; const sc = HX[k].len / 127; return {...m, atoms: m.atoms.map(a => [a[0], a[1] * sc * 1.25, a[2]])}; });
  const U = Math.min(...mols.map(m => { const e = M.extent(m); return Math.min(cellW / (e.w + 2.1), availH / (e.h + 2.0)); }), fs * 3.6) * p.size;
  const blockH = Math.max(...mols.map(m => (M.extent(m).h + 2.0) * U)); const shift = Math.max(0, (availH - blockH) / 2) * 0.85; const sTop = top + shift * 0.5, sH = availH - shift * 1.5;
  const fit = (t, size) => { const w = String(t).replace(/[_^{}]/g, '').length * size * 0.52; return w > cellW * 0.94 ? size * cellW * 0.94 / w : size; };
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  const red = S.mode === 'color' ? '#c0262d' : '#444';
  keys.forEach((k, i) => { const m = mols[i], st = M.structures(k, p.rule)[0]; const e = M.extent(m); const x0 = i * cellW + cellW / 2 - e.cx * U, y0 = sTop + sH / 2 + e.cy * U;
    let g = M.draw(m, st, x0, y0, U, S, {mode: p.lp ? 'complete' : 'nolp', fc: p.fc, fcCircle: true, brackets: false, atomScale: p.atomScale}).svg;
    const pt = j => [x0 + m.atoms[j][1] * U, y0 - m.atoms[j][2] * U]; const fsA = U * 0.36 * (p.atomScale || 1);
    const cx = m.atoms.reduce((s, a) => s + a[1], 0) / m.atoms.length, cy = m.atoms.reduce((s, a) => s + a[2], 0) / m.atoms.length; const cpt = [x0 + cx * U, y0 - cy * U];
    if (p.arrows && !isHX) ewArrows(m, st).forEach(([u, v]) => { const a = pt(u), b = pt(v); const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; let nx = -uy, ny = ux;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if ((mx + nx - cpt[0]) * nx + (my + ny - cpt[1]) * ny < 0 && Math.abs((mx - cpt[0]) * nx + (my - cpt[1]) * ny) > 1) { nx = -nx; ny = -ny; }
      const off = fsA * (S.mode === 'color' ? 0.62 : 0.78), half = Math.min(d * 0.2, fsA * 0.8); g += CF.arrow(mx + nx * off - ux * half, my + ny * off - uy * half, mx + nx * off + ux * half, my + ny * off + uy * half, {c: red, w: Math.max(1, S.lw), hl: fsA * 0.32}); });
    if (p.arrows && isHX && HX[k]) { const ah = acidH(m); const a = pt(ah[0]), b = pt(ah[1]); const yb = Math.max(a[1], b[1]) + fsA * 1.1; g += CF.arrow(a[0], yb, b[0], yb, {c: red, w: Math.max(1, S.lw), hl: fsA * 0.3, both: true}) + text((a[0] + b[0]) / 2, yb + fsA * 0.75, CF.t`${HX[k].len} pm`, {fs: fsA * 0.45, a: 'middle', c: red}); }
    if (p.delta) { const ah = acidH(m); if (ah) { const a = pt(ah[0]); g += text(a[0], a[1] - fsA * 0.85, 'δ+', {fs: fsA * 0.5, a: 'middle', c: red, halo: true}); } }
    svg += `<g data-lid="m${i}"${CF.off['m' + i] ? ` transform="translate(${f(CF.off['m' + i][0])} ${f(CF.off['m' + i][1])})"` : ''}>${g}</g>`;
    const tx = i * cellW + cellW / 2; let ty = sTop + sH + fs * 1.3;
    svg += text(tx, ty, p.names === 'name' ? M.LIB[k].name : M.label(M.LIB[k].f), {fs, a: 'middle', rich: 'auto', id: 'n' + i, b: true}); ty += fs * 1.35;
    if (p.ka !== 'none') { svg += text(tx, ty, kaText(k, p.ka), {fs: fit(kaText(k, p.ka), fs * 0.85), a: 'middle', rich: 'auto', id: 'k' + i}); ty += fs * 1.35; }
    if (p.extra && p.series !== 'custom') svg += text(tx, ty, ser.extra(k), {fs: fit(ser.extra(k), fs * 0.8), a: 'middle', c: S.mute, id: 'e' + i});
  });
  if (arrowH) { const y = sTop + sH + capH + arrowH * 0.62; const l = cellW * 0.35, r = W - cellW * 0.35; const asc = p.order !== 'desc';
    svg += CF.arrow(asc ? l : r, y, asc ? r : l, y, {w: S.lw * 1.4, hl: fs * 0.8}) + text(W / 2, y - fs * 0.45, p.trendLabel || CF.t('Increasing acid strength'), {fs: fs * 0.9, a: 'middle', halo: true, id: 'trend'}); }
  const facts = [CF.t`Weakest to strongest: ${ranked.map(k => M.LIB[k].f.replace('^', '')).join(' < ')}`]; if (p.series !== 'custom') facts.push(ser.why);
  return {body: svg, facts, key: facts.join('. ')};
}
CF.register({
  render: acidRender, id: 'acidstrength', label: CF.t('Acid strength and structure'), group: 'Molecules',
  defaults: {series: 'hox', list: 'ch3cooh, hcooh, ch2clcooh', order: 'asc', seed: 1, arrows: true, delta: true, lp: true, fc: false, rule: 'fc', ka: 'ka', extra: true, trend: true, trendLabel: 'Increasing acid strength', names: 'formula', size: 1, atomScale: 1},
  prose: {trendLabel: CF.t('Increasing acid strength')},
  note: CF.t('Red arrows show electron density pulled away from the O–H bond toward electronegative atoms. For hydrogen halides the bond is drawn to scale and labeled with its length. Shuffle the order for a "rank these acids" question; the ranking goes in the answer key.'),
  controls: p => FS(CF.t('Acids'), ctl('fig', 'series', CF.t('Series'), 'sel', p, {opts: [...Object.entries(SERIES).map(([k, v]) => [k, v.name]), ['custom', CF.t('Your own list')]]}) + ctl('fig', 'list', CF.t('Your own list (keys: hocl, hcooh, ch3cooh...)'), 'text', p, {wide: true})
      + ctl('fig', 'order', CF.t('Order'), 'sel', p, {opts: [['asc', CF.t('Weakest to strongest')], ['desc', CF.t('Strongest to weakest')], ['shuffle', CF.t('Shuffled (for ranking questions)')]]}) + ctl('fig', 'seed', CF.t('Shuffle number'), 'num', p, {step: 1, min: 1}))
    + FS(CF.t('Drawing'), ctl('fig', 'arrows', CF.t('Electron-withdrawing arrows (bond length for HX)'), 'chk', p) + ctl('fig', 'delta', CF.t('δ+ on the acidic H'), 'chk', p) + ctl('fig', 'lp', CF.t('Lone pairs'), 'chk', p) + ctl('fig', 'fc', CF.t('Formal charges'), 'chk', p)
      + ctl('fig', 'rule', CF.t('Structures'), 'sel', p, {opts: [['fc', CF.t('Smallest formal charges')], ['octet', CF.t('Octet rule only')]]}) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3}))
    + FS(CF.t('Labels'), ctl('fig', 'names', CF.t('Label'), 'sel', p, {opts: [['formula', CF.t('Formula')], ['name', CF.t('Name')]]}) + ctl('fig', 'ka', CF.t('Acid strength value'), 'sel', p, {opts: [['ka', 'Ka'], ['pka', 'pKa'], ['none', CF.t('Hide (for a quiz)')]]}) + ctl('fig', 'extra', CF.t('Structural feature under each acid'), 'chk', p)
      + ctl('fig', 'trend', CF.t('Trend arrow'), 'chk', p) + ctl('fig', 'trendLabel', CF.t('Trend arrow text'), 'text', p, {wide: true})),
  numeric: ['seed'],
  varyDefaults: {vOrder: true},
  varyControls: o => ctl('vt', 'vOrder', CF.t('Shuffle the order on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, (_, i) => o.vOrder ? {...base, order: 'shuffle', seed: 1 + Math.floor(r() * 1000)} : {...base}),
  fileName: p => 'acid-strength-' + p.series,
  test: {ewArrows, acidH, KA}
});
})();

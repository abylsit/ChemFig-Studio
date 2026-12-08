/* Precipitation beakers (AP style) and ion hydration (ion–dipole) pictures. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF; const P = CF.P;
const CAT = {'Ag+': 1, 'Pb2+': 2, 'Ba2+': 2, 'Ca2+': 2, 'Sr2+': 2, 'Mg2+': 2, 'Cu2+': 2, 'Fe3+': 3, 'Zn2+': 2, 'Ni2+': 2, 'Al3+': 3, 'Na+': 1, 'K+': 1, 'NH4+': 1};
const AN = {'NO3-': 1, 'Cl-': 1, 'Br-': 1, 'I-': 1, 'SO4^2-': 2, 'CO3^2-': 2, 'OH-': 1, 'PO4^3-': 3, 'CrO4^2-': 2, 'S2-': 2, 'CH3COO-': 1};
// salts: formula -> [cation, anion]
const SALTS = {AgNO3: ['Ag+', 'NO3-'], 'Pb(NO3)2': ['Pb2+', 'NO3-'], 'Ba(NO3)2': ['Ba2+', 'NO3-'], 'Ca(NO3)2': ['Ca2+', 'NO3-'], 'Sr(NO3)2': ['Sr2+', 'NO3-'], 'Mg(NO3)2': ['Mg2+', 'NO3-'], 'Cu(NO3)2': ['Cu2+', 'NO3-'], 'Fe(NO3)3': ['Fe3+', 'NO3-'], 'Zn(NO3)2': ['Zn2+', 'NO3-'], 'Ni(NO3)2': ['Ni2+', 'NO3-'],
  BaCl2: ['Ba2+', 'Cl-'], CaCl2: ['Ca2+', 'Cl-'], CuCl2: ['Cu2+', 'Cl-'], NaCl: ['Na+', 'Cl-'], KCl: ['K+', 'Cl-'], NaBr: ['Na+', 'Br-'], KBr: ['K+', 'Br-'], KI: ['K+', 'I-'], NaI: ['Na+', 'I-'],
  Na2SO4: ['Na+', 'SO4^2-'], K2SO4: ['K+', 'SO4^2-'], Na2CO3: ['Na+', 'CO3^2-'], K2CO3: ['K+', 'CO3^2-'], NaOH: ['Na+', 'OH-'], KOH: ['K+', 'OH-'], Na3PO4: ['Na+', 'PO4^3-'], K3PO4: ['K+', 'PO4^3-'], K2CrO4: ['K+', 'CrO4^2-'], Na2S: ['Na+', 'S2-'], NaCH3COO: ['Na+', 'CH3COO-'], NH4Cl: ['NH4+', 'Cl-']};
const bare = ion => ion.replace(/\^?\d?[+-]$/, '').replace(/\^/, '');
function insoluble(c, a) {
  if (['Na+', 'K+', 'NH4+'].includes(c) || ['NO3-', 'CH3COO-'].includes(a)) return false;
  if (['Cl-', 'Br-', 'I-'].includes(a)) return ['Ag+', 'Pb2+'].includes(c);
  if (a === 'SO4^2-') return ['Ba2+', 'Pb2+', 'Sr2+', 'Ca2+', 'Ag+'].includes(c);
  if (a === 'OH-') return !['Ba2+', 'Sr2+'].includes(c); // Ca(OH)2 counted as insoluble at these amounts
  return ['CO3^2-', 'PO4^3-', 'S2-', 'CrO4^2-'].includes(a) && !(a === 'CrO4^2-' && ['Ca2+', 'Mg2+', 'Zn2+', 'Ni2+', 'Cu2+', 'Al3+', 'Fe3+'].includes(c));
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function ratio(c, a) { const q = CAT[c], r = AN[a]; const g = gcd(q, r); return [r / g, q / g]; } // [cations, anions] per formula unit
function formulaOf(c, a) { const [nc, na] = ratio(c, a); const cb = bare(c), ab = bare(a); const poly = s => /[A-Z].*[A-Z]|\d/.test(s.replace(/^\(|\)$/g, '')) && s.length > 2;
  return `${cb}${nc > 1 ? nc : ''}${na > 1 ? (poly(ab) ? `(${ab})${na}` : `${ab}${na}`) : ab}`; }
function mix(p) {
  const s1 = SALTS[p.s1], s2 = SALTS[p.s2]; const [c1, a1] = s1, [c2, a2] = s2;
  const r1 = ratio(c1, a1), r2 = ratio(c2, a2); const n1 = +p.n1, n2 = +p.n2;
  const ions1 = {[c1]: n1 * r1[0], [a1]: n1 * r1[1]}, ions2 = {[c2]: n2 * r2[0], [a2]: n2 * r2[1]};
  const all = {}; for (const o of [ions1, ions2]) for (const k in o) all[k] = (all[k] || 0) + o[k];
  let ppt = null; for (const [c, a] of [[c1, a2], [c2, a1]]) if (insoluble(c, a)) { ppt = {c, a}; break; }
  const left = {...all}; let nppt = 0;
  if (ppt) { const [nc, na] = ratio(ppt.c, ppt.a); nppt = Math.min(Math.floor(all[ppt.c] / nc), Math.floor(all[ppt.a] / na)); left[ppt.c] -= nppt * nc; left[ppt.a] -= nppt * na; ppt.nc = nc; ppt.na = na; ppt.formula = formulaOf(ppt.c, ppt.a); }
  return {ions1, ions2, all, ppt, nppt, left, c1, a1, c2, a2};
}
const rich = s => s.replace(/\(aq\)|\(s\)/g, m => m);
function precipRender(p, S, W, H, cm) {
  const m = mix(p); const fs = S.fs;
  const title = CF.titleOf(cm, ''); const top = (title ? fs * 2.6 : fs * 0.8);
  const keyNames = [...new Set([m.c1, m.a1, m.c2, m.a2])]; const keyH = p.key ? fs * 3 : 0; const labH = p.labels ? fs * 2 : 0;
  const nb = p.layout === 'after' ? 1 : 3; const opW = fs * 2.6; const bw = Math.min((W - fs * 2 - (nb - 1) * opW) / nb, (H - top - keyH - labH - fs) * 0.95), bh = bw * 1.05;
  const totalW = nb * bw + (nb - 1) * opW; const x0 = (W - totalW) / 2;
  const pal = P.palette(S, P.elementsOf(keyNames)); let svg = P.defs(); if (title) svg += text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'});
  // particle scale from the fullest beaker
  const innerW = bw * 0.9, innerH = bh * 0.72; const area = o => Object.entries(o).reduce((s, [k, v]) => s + v * Math.PI * P.species(k).r ** 2, 0);
  const k = Math.min(fs * 0.95, Math.sqrt(innerW * innerH * 0.26 / Math.max(area(m.ions1), area(m.ions2), area(m.all) * 0.8, 1))) * p.psize;
  const rng = CF.rng(p.seed || 3);
  const beaker = (bx, ions, pptN, label) => { const b = P.beaker(bx, top + fs * 0.6, bw, bh, S, {level: 0.8}); svg += b.back;
    let floorY = b.inner.y + b.inner.h;
    const items = []; Object.entries(ions).forEach(([name, n]) => { for (let i = 0; i < n; i++) items.push({name, sp: P.species(name)}); });
    if (pptN > 0) { // lattice clump at the bottom center: alternate cation/anion
      const c = m.ppt.c, a = m.ppt.a; const cs = Array(pptN * m.ppt.nc).fill(c), as = Array(pptN * m.ppt.na).fill(a); const list = [];
      const tot = cs.length + as.length; const cols = Math.max(2, Math.min(Math.floor(b.inner.w * 0.8 / (2.0 * k * Math.max(P.species(c).r, P.species(a).r))), Math.ceil(Math.sqrt(tot * 2.2))));
      const rows = Math.ceil(tot / cols); for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) { const want = (r + cc) % 2 ? as : cs, other = want === as ? cs : as; const q = want.shift() || other.shift(); if (q) list.push([q, r, cc]); }
      const step = 2.0 * k * Math.max(P.species(c).r, P.species(a).r) * 0.93; const usedCols = Math.min(cols, tot); const lx0 = b.inner.x + (b.inner.w - usedCols * step) / 2 + step / 2;
      list.sort((u, v) => v[1] - u[1]).forEach(([name, r, cc]) => { const rowLen = r === rows - 1 ? tot - cols * (rows - 1) : usedCols; const off = (usedCols - rowLen) * step / 2;
        svg += P.draw(P.species(name), lx0 + off + cc * step, b.inner.y + b.inner.h - step / 2 - r * step, k, 0, pal, S, {charges: p.charges}); });
      floorY = b.inner.y + b.inner.h - rows * step - step * 0.2; }
    const pos = P.scatter(rng, items.map(it => ({r: it.sp.r * k})), {x: b.inner.x, y: b.inner.y, w: b.inner.w, h: floorY - b.inner.y}, 'gas', {pad: 3, gasSep: 1.12});
    items.forEach((it, i) => { svg += P.draw(it.sp, pos[i].x, pos[i].y, k, pos[i].rot, pal, S, {charges: p.charges}); });
    svg += b.front;
    if (p.labels && label) svg += text(bx + bw / 2, top + fs * 0.6 + bh + fs * 1.5, label, {fs, a: 'middle', rich: 'auto', id: 'lab' + Math.round(bx)}); };
  const lab1 = `${p.s1}(aq)`, lab2 = `${p.s2}(aq)`;
  if (nb === 3) { beaker(x0, m.ions1, 0, lab1); svg += text(x0 + bw + opW / 2, top + fs * 0.6 + bh * 0.55, '+', {fs: fs * 2, a: 'middle', b: true});
    beaker(x0 + bw + opW, m.ions2, 0, lab2); const ax = x0 + 2 * bw + opW + fs * 0.4, ay = top + fs * 0.6 + bh * 0.52; svg += CF.arrow(ax, ay, ax + opW - fs * 0.8, ay, {w: S.lw * 1.4, hl: fs * 0.8});
    const lf = Object.fromEntries(Object.entries(m.left).filter(([, v]) => v > 0)); if (!p.blankAfter) beaker(x0 + 2 * (bw + opW), lf, m.nppt, p.mixLabel || CF.t('After mixing')); else beaker(x0 + 2 * (bw + opW), {}, 0, p.mixLabel || CF.t('After mixing')); }
  else { const lf = Object.fromEntries(Object.entries(m.left).filter(([, v]) => v > 0)); beaker(x0, lf, m.nppt, p.mixLabel || CF.t('After mixing')); }
  if (p.key) { const ky = top + fs * 0.6 + bh + labH + fs * 0.6; const kr = P.key(keyNames, fs * 0.6, ky, W - fs * 1.2, Math.min(k, fs * 0.6), pal, S, {center: true, charges: p.charges});
    svg += `<g data-lid="key"${CF.off.key ? ` transform="translate(${f(CF.off.key[0])} ${f(CF.off.key[1])})"` : ''}>${kr.svg}</g>`; }
  const ionList = o => Object.entries(o).filter(([, v]) => v > 0).map(([kk, v]) => `${v} ${kk.replace('^', '')}`).join(', ');
  const facts = [`${p.s1}(aq): ${ionList(m.ions1)}`, `${p.s2}(aq): ${ionList(m.ions2)}`];
  if (m.ppt) { const [nc, na] = ratio(m.ppt.c, m.ppt.a); facts.push(m.nppt === 1 ? CF.t`Precipitate: ${m.ppt.formula}(s), ${m.nppt} formula unit` : CF.t`Precipitate: ${m.ppt.formula}(s), ${m.nppt} formula units`, CF.t`Net ionic equation: ${nc > 1 ? nc : ''}${m.ppt.c.replace('^', '')}(aq) + ${na > 1 ? na : ''}${m.ppt.a.replace('^', '')}(aq) → ${m.ppt.formula}(s)`);
    const spect = Object.keys(m.all).filter(x => x !== m.ppt.c && x !== m.ppt.a); facts.push(CF.t`Spectator ions: ${spect.map(x => x.replace('^', '')).join(', ')}`);
    const lrIon = m.left[m.ppt.c] > 0 ? m.ppt.a : m.left[m.ppt.a] > 0 ? m.ppt.c : null; facts.push(CF.t`Limiting ion: ${lrIon ? lrIon.replace('^', '') : CF.t('neither (exact amounts)')}; left in solution: ${ionList(m.left)}`); }
  else facts.push(CF.t('No precipitate: every combination is soluble'));
  return {body: svg, facts, key: m.ppt ? `${m.ppt.formula}(s) × ${m.nppt}` : CF.t('no precipitate')};
}
const S1 = ['AgNO3', 'Pb(NO3)2', 'Ba(NO3)2', 'Ca(NO3)2', 'Sr(NO3)2', 'Mg(NO3)2', 'Cu(NO3)2', 'Fe(NO3)3', 'Zn(NO3)2', 'Ni(NO3)2', 'BaCl2', 'CaCl2', 'CuCl2'];
const S2 = ['NaCl', 'KCl', 'NaBr', 'KBr', 'KI', 'NaI', 'Na2SO4', 'K2SO4', 'Na2CO3', 'K2CO3', 'NaOH', 'KOH', 'Na3PO4', 'K3PO4', 'K2CrO4', 'Na2S', 'NaCH3COO', 'NH4Cl'];
CF.register({
  render: precipRender, id: 'precip', label: CF.t('Precipitation beakers'), group: 'Particles',
  defaults: {s1: 'AgNO3', n1: 4, s2: 'NaCl', n2: 3, layout: 'three', labels: true, key: true, charges: 'center', psize: 1, seed: 3, blankAfter: false, mixLabel: 'After mixing'},
  prose: {mixLabel: CF.t('After mixing')},
  note: CF.t('Two solutions and the mixture after they react, in the AP style. The app uses the solubility rules to find the precipitate, works out the limiting ion, and leaves the spectator and excess ions in solution. Water molecules are not drawn.'),
  controls: p => FS(CF.t('Solutions'), ctl('fig', 's1', CF.t('First solution'), 'sel', p, {opts: S1.map(x => [x, x])}) + ctl('fig', 'n1', CF.t('Formula units in the first beaker'), 'num', p, {step: 1, min: 0, max: 12}) + ctl('fig', 's2', CF.t('Second solution'), 'sel', p, {opts: S2.map(x => [x, x])}) + ctl('fig', 'n2', CF.t('Formula units in the second beaker'), 'num', p, {step: 1, min: 0, max: 12}))
    + FS(CF.t('Layout'), ctl('fig', 'layout', CF.t('Show'), 'sel', p, {opts: [['three', CF.t('Both solutions and the mixture')], ['after', CF.t('The mixture only')]]}) + ctl('fig', 'blankAfter', CF.t('Leave the mixture beaker empty'), 'chk', p) + ctl('fig', 'mixLabel', CF.t('Label for the mixture'), 'text', p) + ctl('fig', 'labels', CF.t('Labels under the beakers'), 'chk', p) + ctl('fig', 'key', CF.t('Key'), 'chk', p))
    + FS(CF.t('Particles'), ctl('fig', 'psize', CF.t('Particle size (× auto)'), 'num', p, {step: 0.1, min: 0.3}) + ctl('fig', 'charges', CF.t('Ion charges'), 'sel', p, {opts: [['center', CF.t('On the ion')], ['corner', CF.t('Beside the ion')], ['none', CF.t('Hidden')]]}) + ctl('fig', 'seed', CF.t('Arrangement (any number)'), 'num', p, {step: 1})),
  numeric: ['n1', 'n2'],
  varyDefaults: {vPair: true, vCounts: true},
  varyControls: o => ctl('vt', 'vPair', CF.t('Different pair of solutions on each form'), 'chk', o) + ctl('vt', 'vCounts', CF.t('Different amounts on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pairs = CF.shuffle(r, S1.flatMap(a => S2.filter(b => { const m = mix({s1: a, s2: b, n1: 2, n2: 2}); return m.ppt && m.nppt > 0; }).map(b => [a, b])));
    return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vPair) [p.s1, p.s2] = pairs[i % pairs.length]; if (o.vCounts) { p.n1 = 2 + Math.floor(r() * 4); p.n2 = 2 + Math.floor(r() * 4); } p.seed = Math.floor(r() * 1e6); return p; }); },
  fileName: p => 'precipitation-' + mix(p).ppt?.formula?.replace(/[()]/g, '') || 'mix',
  test: {mix, insoluble, formulaOf}
});

/* ---------- hydration ---------- */
function hydRender(p, S, W, H, cm) {
  const fs = S.fs; const ions = p.which === 'both' ? [p.cat, p.an] : [p.which === 'cation' ? p.cat : p.an];
  const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.5;
  const pal = P.palette(S, P.elementsOf([...ions, 'H2O']));
  let svg = P.defs(); if (title) svg += text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'});
  const cellW = W / ions.length, cy = top + (H - top) / 2 - (p.labels ? fs * 0.6 : 0);
  const w = P.species('H2O'); const nW = Math.max(3, Math.min(10, +p.nw));
  ions.forEach((ion, j) => { const sp = P.species(ion); const pos = sp.charge > 0;
    const R = Math.min(cellW, H - top - fs * 3) / 2 * 0.9; // room for the shell
    const du = Math.max(sp.r + w.r * (pos ? 1.0 : 1.2), nW * w.r * 1.12 / Math.PI); const k = R / (du + w.r * 1.1) * p.psize; const cx = cellW * (j + 0.5);
    const dist = du * k;
    let shell = '', lines = '';
    for (let i = 0; i < nW; i++) { const ang = 360 * i / nW + (p.tilt ? 15 : 0); const a = ang * Math.PI / 180; const wx = cx + dist * Math.cos(a), wy = cy + dist * Math.sin(a);
      // H2O template: O at the bottom-middle, H atoms above; its O→(H midpoint) direction points to -y. Orient: cation -> O faces ion; anion -> one H faces ion
      const rot = pos ? ang - 90 : ang + 38;
      // place so the facing atom is nearest
      shell += P.draw(w, wx, wy, k, rot, pal, S, {symbols: p.symbols});
      if (p.dipole) { const inner = (sp.r * k) + 2, outer = dist - w.r * k * 0.6; lines += `<line x1="${f(cx + inner * Math.cos(a))}" y1="${f(cy + inner * Math.sin(a))}" x2="${f(cx + outer * Math.cos(a))}" y2="${f(cy + outer * Math.sin(a))}" stroke="#555" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="2 2"/>`; }
      if (p.partial && i % Math.max(1, Math.floor(nW / 3)) === 0) { const d2 = dist + w.r * k * 1.25; shell += text(cx + d2 * Math.cos(a) + (pos ? 0 : 0), cy + d2 * Math.sin(a) + fs * 0.3, pos ? 'δ+' : 'δ−', {fs: fs * 0.8, a: 'middle', halo: true}); }
    }
    svg += lines + shell + P.draw(sp, cx, cy, k, 0, pal, S, {charges: 'center', symbols: false});
    if (p.labels) svg += text(cx, H - fs * 0.6, P.label(ion), {fs, a: 'middle', rich: 'auto', b: true, id: 'hl' + j});
  });
  const facts = ions.map(ion => { const pos = P.species(ion).charge > 0; return pos ? CF.t`${ion}: water molecules point their partially negative oxygen ends toward the cation (ion–dipole attraction)` : CF.t`${ion}: water molecules point their partially positive hydrogen ends toward the anion (ion–dipole attraction)`; });
  return {body: svg, facts, key: facts.join(' ')};
}
CF.register({
  render: hydRender, id: 'hydration', label: CF.t('Hydrated ions'), group: 'Particles',
  defaults: {which: 'both', cat: 'Na+', an: 'Cl-', nw: 6, psize: 1, dipole: false, partial: false, labels: true, symbols: false, tilt: false},
  note: CF.t('Water molecules around a dissolved ion with the correct orientation: oxygen toward cations, hydrogen toward anions.'),
  controls: p => FS(CF.t('Ions'), ctl('fig', 'which', CF.t('Show'), 'sel', p, {opts: [['both', CF.t('A cation and an anion')], ['cation', CF.t('The cation only')], ['anion', CF.t('The anion only')]]}) + ctl('fig', 'cat', CF.t('Cation'), 'sel', p, {opts: ['Li+', 'Na+', 'K+', 'Mg2+', 'Ca2+', 'Al3+', 'Ag+', 'Cu2+'].map(x => [x, x])}) + ctl('fig', 'an', CF.t('Anion'), 'sel', p, {opts: ['F-', 'Cl-', 'Br-', 'I-', 'O2-', 'S2-'].map(x => [x, x])}) + ctl('fig', 'nw', CF.t('Water molecules around each ion'), 'num', p, {step: 1, min: 3, max: 10}))
    + FS(CF.t('Labels'), ctl('fig', 'dipole', CF.t('Dashed ion–dipole lines'), 'chk', p) + ctl('fig', 'partial', CF.t('Partial charges (δ+, δ−)'), 'chk', p) + ctl('fig', 'symbols', CF.t('Element symbols on atoms'), 'chk', p) + ctl('fig', 'labels', CF.t('Name the ions'), 'chk', p) + ctl('fig', 'psize', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  fileName: () => 'hydrated-ions'
});
})();

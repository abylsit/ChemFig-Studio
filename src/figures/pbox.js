/* Particle diagrams: boxes of particles (phases, elements/compounds/mixtures, gases, acids, buffers, Q vs K)
   and reaction before/after boxes with a limiting reactant. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF; const P = CF.P;
// "A: 4 H2O(l), 2 CO2(g)" or "Before: 6 He, 3 Ar (g)"
function parseBoxes(s) {
  return String(s).split(/\n/).map(l => l.trim()).filter(Boolean).slice(0, 6).map(l => {
    let label = '', body = l; const m = l.match(/^([^:]{0,40}):\s*(.*)$/); if (m && !/^\d/.test(m[1].trim())) { label = m[1].trim(); body = m[2]; }
    let boxState = ''; const bs = body.match(/\s\((s|l|g|aq)\)\s*$/); if (bs) { boxState = bs[1]; body = body.slice(0, -bs[0].length); }
    const items = body.split(/[,;]|\s\+\s/).map(x => x.trim()).filter(Boolean).map(x => { const mm = x.match(/^(\d+)?\s*(.+?)\s*(?:\((s|l|g|aq)\))?$/); if (!mm) return null;
      return {n: mm[1] ? Math.min(60, +mm[1]) : 1, name: mm[2].replace(/\s+/g, ''), state: mm[3] || boxState || 'g'}; }).filter(Boolean);
    return {label, items};
  });
}
function classify(items) {
  const sps = items.filter(i => i.n > 0).map(i => P.species(i.name)); if (!sps.length) return CF.t('empty');
  const names = [...new Set(items.filter(i => i.n > 0).map(i => i.name))];
  const isEl = sp => Object.keys(sp.counts).length === 1 && !sp.charge;
  const ionic = sps.some(sp => sp.charge);
  if (names.length === 1) return isEl(sps[0]) ? CF.t('pure element') : CF.t('pure compound');
  if (ionic && items.every(i => i.state === 's')) return CF.t('ionic compound (solid)');
  const kinds = names.map(n => isEl(P.species(n)) ? 'element' : 'compound');
  const ke = kinds.filter(k => k === 'element').length, kc = kinds.length - ke;
  if (!ke) return CF.t`mixture of ${kc} compounds`;
  if (!kc) return CF.t`mixture of ${ke} elements`;
  if (ke === 1) return kc === 1 ? CF.t('mixture of element and compound') : CF.t('mixture of element and compounds');
  return kc === 1 ? CF.t('mixture of elements and compound') : CF.t('mixture of elements and compounds');
}
// lay out every box's particles; k is px per unit, shared by all boxes so sizes compare
function fillBox(rng, items, bx, k, opts) {
  const parts = []; items.forEach(it => { for (let i = 0; i < it.n; i++) parts.push({name: it.name, state: it.state, sp: P.species(it.name)}); });
  const out = []; const pad = Math.max(3, bx.w * 0.03);
  const solids = parts.filter(p => p.state === 's'), liquids = parts.filter(p => p.state === 'l'), aq = parts.filter(p => p.state === 'aq'), gases = parts.filter(p => p.state === 'g');
  let floor = bx.y + bx.h; // everything above this line is free
  if (solids.length) {
    const rmax = Math.max(...solids.map(p => p.sp.r * k)); const step = rmax * 2.02; const cols = Math.max(1, Math.min(solids.length, Math.floor((bx.w - 2 * pad) / step), Math.ceil(Math.sqrt(solids.length) * 1.4)));
    const ionic = solids.some(p => p.sp.charge > 0) && solids.some(p => p.sp.charge < 0);
    let order = solids; if (ionic) { const pos = solids.filter(p => p.sp.charge > 0), neg = solids.filter(p => p.sp.charge <= 0); order = [];
      const rows = Math.ceil(solids.length / cols); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const want = (r + c) % 2 ? neg : pos; const other = want === pos ? neg : pos; const p = want.shift() || other.shift(); if (p) order.push(p); } }
    const rows = Math.ceil(order.length / cols); const x0 = bx.x + (bx.w - cols * step) / 2 + step / 2;
    order.forEach((p, j) => { const r = Math.floor(j / cols), c = j % cols; const inRow = Math.min(cols, order.length - r * cols); out.push({p, x: x0 + c * step + (cols - inRow) * step / 2, y: bx.y + bx.h - pad - step / 2 - r * step, rot: 0}); });
    floor = bx.y + bx.h - pad - rows * step;
  }
  const region = {x: bx.x, y: bx.y, w: bx.w, h: floor - bx.y};
  if (liquids.length) { const items2 = liquids.map(p => ({r: p.sp.r * k})); const area = items2.reduce((s, i) => s + Math.PI * i.r * i.r * 1.25, 0);
    const lh = Math.min(region.h - pad, Math.max(area / (region.w - 2 * pad), items2[0].r * 2.4)); const lr = {x: region.x, y: floor - lh - pad, w: region.w, h: lh + pad};
    const pos = P.scatter(rng, items2, lr, 'liquid', {pad: pad * 0.6}); liquids.forEach((p, i) => out.push({p, ...pos[i]})); floor = lr.y; }
  if (aq.length) { const items2 = aq.map(p => ({r: p.sp.r * k})); const rr = {x: region.x, y: opts.liqTop != null ? opts.liqTop : region.y, w: region.w, h: (floor - (opts.liqTop != null ? opts.liqTop : region.y))};
    const pos = P.scatter(rng, items2, rr, 'gas', {pad, gasSep: 1.15}); aq.forEach((p, i) => out.push({p, ...pos[i]})); }
  if (gases.length) { const items2 = gases.map(p => ({r: p.sp.r * k})); const rr = {x: region.x, y: region.y, w: region.w, h: floor - region.y};
    const pos = P.scatter(rng, items2, rr, 'gas', {pad, gasSep: 1.5}); gases.forEach((p, i) => out.push({p, ...pos[i]})); }
  return out;
}
function autoK(boxes, bw, bh, mult) {
  let k = 24;
  boxes.forEach(b => { const area = b.items.reduce((s, it) => s + it.n * Math.PI * P.species(it.name).r ** 2 * (it.state === 's' ? 1.3 : 1), 0); if (area > 0) k = Math.min(k, Math.sqrt(bw * bh * 0.28 / area)); });
  return Math.max(3, k) * mult;
}
function motion(x, y, r, rot, S) { const a = rot * Math.PI / 180; const dx = -Math.cos(a), dy = -Math.sin(a); let s = '';
  for (const o of [-0.45, 0, 0.45]) { const sx = x + dx * r * 1.15 - dy * r * o, sy = y + dy * r * 1.15 + dx * r * o; s += `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(sx + dx * r * (o ? 0.5 : 0.8))}" y2="${f(sy + dy * r * (o ? 0.5 : 0.8))}" stroke="#555" stroke-width="${f(S.lw * 0.6)}"/>`; }
  return s; }
// shared drawing of a row of boxes, with optional arrow between (reaction mode); returns svg and height used
function drawBoxes(p, S, W, H, cm, boxes, o = {}) {
  const fs = S.fs; const n = boxes.length; const arrowW = o.arrow ? fs * 4 : 0; const gap = o.arrow ? 0 : fs * 1.6;
  const keyNames = [...new Set(boxes.flatMap(b => b.items.filter(i => i.n > 0).map(i => i.name)))];
  const keyH = p.key !== 'none' && keyNames.length ? fs * 3.2 : 0;
  const title = CF.titleOf(cm, o.title || ''); const top = (title ? fs * 2.6 : fs * 0.6) + (boxes.some(b => b.label) && p.labels ? fs * 1.6 : 0);
  const availW = W - fs * 1.2 - (n - 1) * (arrowW || gap); const side = Math.min(availW / n, H - top - keyH - fs * 1.6 - (p.captions ? fs * 1.4 : 0));
  const bw = side, bh = side * (p.aspect || 1) > H - top - keyH - fs * 1.6 ? H - top - keyH - fs * 1.6 : side * (p.aspect || 1);
  const totalW = n * bw + (n - 1) * (arrowW || gap); const x0 = (W - totalW) / 2;
  const k = o.k || autoK(boxes, bw, bh, p.psize);
  const allEls = P.elementsOf(keyNames); const pal = P.palette(S, allEls);
  let svg = P.defs(); if (title) svg += text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, rich: 'auto', id: 'title'});
  const rng = CF.rng(p.seed || 1);
  boxes.forEach((b, i) => { const bx = {x: x0 + i * (bw + (arrowW || gap)), y: top, w: bw, h: bh};
    const blank = b.blank; svg += P.box(bx.x, bx.y, bx.w, bx.h, S);
    if (b.label && p.labels) svg += text(bx.x + bx.w / 2, bx.y - fs * 0.5, b.label, {fs, a: 'middle', b: true, rich: 'auto', id: 'bl' + i});
    if (!blank) { const placed = fillBox(rng, b.items, bx, k, {});
      placed.sort((a, c) => a.y - c.y).forEach(q => { if (p.motion && q.p.state === 'g') svg += motion(q.x, q.y, q.p.sp.r * k, q.rot, S);
        svg += P.draw(q.p.sp, q.x, q.y, k, q.rot, pal, S, {charges: p.charges, symbols: p.symbols}); }); }
    if (p.captions && b.caption) svg += text(bx.x + bx.w / 2, bx.y + bx.h + fs * 1.3, b.caption, {fs: fs * 0.88, a: 'middle', i: true, id: 'cap' + i});
    if (o.arrow && i < n - 1) { const ax = bx.x + bx.w + fs * 0.6, ay = bx.y + bx.h / 2; svg += CF.arrow(ax, ay, ax + arrowW - fs * 1.2, ay, {w: S.lw * 1.4, hl: fs * 0.8}); }
  });
  if (keyH) { const ky = top + bh + fs * (p.captions ? 2.4 : 1.2);
    const kk = Math.min(k, fs * 0.55);
    const kres = p.key === 'atoms' ? P.key([...new Set(allEls)], fs * 0.6, ky, W - fs * 1.2, kk, pal, S, {center: true, charges: 'none', symbols: p.symbols})
      : P.key(keyNames, fs * 0.6, ky, W - fs * 1.2, kk, pal, S, {center: true, charges: p.charges, symbols: p.symbols});
    svg += `<g data-lid="key"${CF.off.key ? ` transform="translate(${f(CF.off.key[0])} ${f(CF.off.key[1])})"` : ''}>${kres.svg}</g>`; }
  return svg;
}
const PRESETS = {
  phases: [CF.t('Phases of water'), 'Solid: 16 H2O(s)\nLiquid: 16 H2O(l)\nGas: 6 H2O(g)'],
  ecm: [CF.t('Elements, compounds, mixtures'), 'A: 8 Ar\nB: 6 N2\nC: 6 H2O\nD: 4 N2, 4 O2, 3 Ar'],
  ecm2: [CF.t('More classification'), 'W: 6 CO2\nX: 4 He, 4 Ne\nY: 3 H2, 3 H2O\nZ: 12 Fe(s)'],
  gases: [CF.t('Gas mixture'), 'Container: 6 N2, 3 O2, 1 Ar'],
  acids: [CF.t('Strong vs weak acid'), 'Strong acid (HCl): 5 H3O+, 5 Cl- (aq)\nWeak acid (HF): 5 HF, 1 H3O+, 1 F- (aq)'],
  buffer: [CF.t('Buffer'), 'Buffer: 4 CH3COOH, 4 CH3COO-, 4 Na+ (aq)'],
  qk: [CF.t('Q vs K'), 'Equilibrium: 4 N2O4, 4 NO2\nAfter compression: 6 N2O4, 2 NO2'],
  ionic: [CF.t('Ionic solid and solution'), 'Solid NaCl: 12 Na+(s), 12 Cl-(s)\nDissolved: 6 Na+, 6 Cl- (aq)'],
  metals: [CF.t('Element, ions, molecules'), 'Metal: 15 Cu(s)\nSolution: 4 Cu2+, 8 NO3- (aq)\nGas: 5 NO2(g)']
};
const boxLabels = {Solid: CF.t('Solid'), Liquid: CF.t('Liquid'), Gas: CF.t('Gas'), Container: CF.t('Container'), 'Strong acid (HCl)': CF.t('Strong acid (HCl)'), 'Weak acid (HF)': CF.t('Weak acid (HF)'), Buffer: CF.t('Buffer'), Equilibrium: CF.t('Equilibrium'), 'After compression': CF.t('After compression'), 'Solid NaCl': CF.t('Solid NaCl'), Dissolved: CF.t('Dissolved'), Metal: CF.t('Metal'), Solution: CF.t('Solution')};
function pboxRender(p, S, W, H, cm) {
  const boxes = parseBoxes(p.boxes); boxes.forEach(b => { if (Object.hasOwn(boxLabels, b.label)) b.label = boxLabels[b.label]; }); if (p.classCap) boxes.forEach(b => { b.caption = classify(b.items); });
  const svg = drawBoxes(p, S, W, H, cm, boxes, {title: ''});
  const facts = boxes.map(b => { const tot = b.items.reduce((s, i) => s + i.n, 0); const c = classify(b.items);
    const gas = b.items.length > 1 && b.items.every(i => i.state === 'g') ? CF.t('; mole fractions ') + b.items.map(i => `${i.name} ${(i.n / tot).toFixed(2)}`).join(', ') : '';
    return `${b.label || CF.t('Box')}: ${b.items.map(i => `${i.n} ${i.name}${i.state !== 'g' ? '(' + i.state + ')' : ''}`).join(', ')}; ${c}${gas}`; });
  return {body: svg, facts, key: facts.join(' | ')};
}
CF.register({
  render: pboxRender, id: 'pbox', label: CF.t('Particle boxes'), group: 'Particles',
  defaults: {preset: 'ecm', boxes: PRESETS.ecm[1], psize: 1, key: 'species', charges: 'center', symbols: false, labels: true, classCap: false, captions: true, motion: false, seed: 4, aspect: 1},
  note: CF.t('One box per line: "Label: 4 H2O(l), 2 CO2". States: (s) packs a solid at the bottom, (l) a liquid, (g) spreads out, (aq) spreads out as dissolved particles. A state at the end of the line applies to the whole box. Charges: Na+, Cl-, SO4^2-.'),
  controls: p => FS(CF.t('Boxes'), ctl('fig', 'preset', CF.t('Start from'), 'sel', p, {opts: [...Object.entries(PRESETS).map(([k, v]) => [k, v[0]]), ['custom', CF.t('My own')]]}) + ctl('fig', 'boxes', CF.t('One box per line (label: particles)'), 'area', p, {rows: 4}))
    + FS(CF.t('Particles'), ctl('fig', 'psize', CF.t('Particle size (× auto)'), 'num', p, {step: 0.1, min: 0.3}) + ctl('fig', 'charges', CF.t('Ion charges'), 'sel', p, {opts: [['center', CF.t('On the ion')], ['corner', CF.t('Beside the ion')], ['none', CF.t('Hidden')]]}) + ctl('fig', 'symbols', CF.t('Element symbols on atoms'), 'chk', p) + ctl('fig', 'motion', CF.t('Motion lines on gas particles'), 'chk', p) + ctl('fig', 'seed', CF.t('Arrangement (any number)'), 'num', p, {step: 1}))
    + FS(CF.t('Labels'), ctl('fig', 'labels', CF.t('Box labels'), 'chk', p) + ctl('fig', 'classCap', CF.t('Caption: element, compound or mixture'), 'chk', p) + ctl('fig', 'key', CF.t('Key'), 'sel', p, {opts: [['species', CF.t('Each particle')], ['atoms', CF.t('Each element')], ['none', CF.t('No key')]]})),
  redrawOn: ['preset'],
  onChange: (k, p) => { if (k === 'preset' && PRESETS[p.preset]) { p.boxes = PRESETS[p.preset][1]; p.classCap = p.preset.startsWith('ecm'); } },
  varyDefaults: {vSeed: true, vShuffle: true},
  varyControls: o => ctl('vt', 'vSeed', CF.t('New arrangement for each form'), 'chk', o) + ctl('vt', 'vShuffle', CF.t('Shuffle the order of the boxes'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; if (o.vSeed) p.seed = Math.floor(r() * 1e6);
    if (o.vShuffle) { const lines = String(base.boxes).split(/\n/).filter(x => x.trim()); const labels = lines.map(l => (l.match(/^([^:]{0,40}):/) || [])[1]); const bodies = CF.shuffle(r, lines.map(l => l.replace(/^[^:]{0,40}:\s*/, '')));
      p.boxes = bodies.map((b, i) => labels[i] ? `${labels[i]}: ${b}` : b).join('\n'); } return p; }),
  fileName: () => 'particle-boxes',
  test: {parseBoxes, classify}
});

/* ---------- reaction before/after with limiting reactant ---------- */
function parseEq(s) {
  const [l, r] = String(s).split(/->|→|=>|⟶/).map(x => (x || '').trim()); const side = t => t.split(/\s\+\s/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(\d+)?\s*(.+?)\s*(?:\((s|l|g|aq)\))?$/); return {c: m[1] ? +m[1] : 1, name: m[2].replace(/\s+/g, ''), state: m[3] || ''}; });
  return {R: side(l), Pr: side(r || '')};
}
function react(eq, counts) {
  const ext = Math.min(...eq.R.map((s, i) => Math.floor((counts[i] || 0) / s.c)));
  const left = eq.R.map((s, i) => (counts[i] || 0) - ext * s.c), made = eq.Pr.map(s => ext * s.c);
  const lr = eq.R.map((s, i) => ({i, v: (counts[i] || 0) / s.c})).sort((a, b) => a.v - b.v);
  return {ext, left, made, limiting: lr[0].v === (lr[1] || {v: Infinity}).v ? null : lr[0].i};
}
function balanced(eq) { const tally = side => { const t = {}; side.forEach(s => { const c = P.species(s.name).counts; for (const e in c) t[e] = (t[e] || 0) + c[e] * s.c; }); return t; };
  const a = tally(eq.R), b = tally(eq.Pr); return Object.keys({...a, ...b}).every(e => a[e] === b[e]); }
function rxRender(p, S, W, H, cm) {
  const eq = parseEq(p.eq); const counts = String(p.counts).split(/[,\s]+/).map(Number);
  const res = react(eq, counts); const st = s => s.state === 's' ? 's' : s.state === 'l' ? 'l' : s.state === 'aq' ? 'aq' : 'g';
  const before = {label: p.lb, items: eq.R.map((s, i) => ({n: counts[i] || 0, name: s.name, state: st(s)}))};
  const after = {label: p.la, blank: p.blankAfter, items: [...eq.R.map((s, i) => ({n: res.left[i], name: s.name, state: st(s)})), ...eq.Pr.map((s, i) => ({n: res.made[i], name: s.name, state: st(s)}))].filter(x => x.n > 0)};
  const boxes = p.blankAfter ? [before, {...after, items: after.items}] : [before, after];
  if (p.showEq) boxes.forEach(b => b.caption = '');
  const svg = drawBoxes({...p, captions: false}, S, W, H, cm, boxes, {arrow: true, title: p.eqTitle ? '' : ''});
  const eqTxt = `${eq.R.map(s => (s.c > 1 ? s.c : '') + s.name).join(' + ')} → ${eq.Pr.map(s => (s.c > 1 ? s.c : '') + s.name).join(' + ')}`;
  const facts = [`${eqTxt}${balanced(eq) ? '' : CF.t(' (check: this equation is not balanced)')}`, CF.t`Before: ${before.items.map(i => `${i.n} ${i.name}`).join(', ')}`,
    CF.t`Limiting reactant: ${res.limiting === null ? CF.t('none (both used up exactly)') : eq.R[res.limiting].name}; ${res.ext === 1 ? CF.t`reaction runs ${res.ext} time` : CF.t`reaction runs ${res.ext} times`}`,
    CF.t`After: ${after.items.map(i => `${i.n} ${i.name}`).join(', ') || CF.t('nothing')}`];
  return {body: svg, facts, key: CF.t`LR ${res.limiting === null ? CF.t('none') : eq.R[res.limiting].name}; after: ${after.items.map(i => `${i.n} ${i.name}`).join(', ')}`};
}
const RX = {h2o: ['2H2 + O2 -> 2H2O', '6, 2'], nh3: ['N2 + 3H2 -> 2NH3', '3, 6'], co2: ['2CO + O2 -> 2CO2', '5, 3'], hcl: ['H2 + Cl2 -> 2HCl', '4, 2'], ch4: ['CH4 + 2O2 -> CO2 + 2H2O', '3, 4'], no2: ['2NO + O2 -> 2NO2', '4, 3'], so3: ['2SO2 + O2 -> 2SO3', '5, 2']};
CF.register({
  render: rxRender, id: 'rxparticles', label: CF.t('Reaction particles'), group: 'Particles',
  defaults: {rx: 'h2o', eq: RX.h2o[0], counts: RX.h2o[1], lb: 'Before', la: 'After', blankAfter: false, psize: 1, key: 'species', charges: 'center', symbols: false, labels: true, motion: false, seed: 7, aspect: 1, showEq: false},
  prose: {lb: CF.t('Before'), la: CF.t('After')},
  note: CF.t('Before and after boxes for any balanced equation. The app works out the limiting reactant and draws what is left over. Turn on "Leave the after box empty" for students to draw it.'),
  controls: p => FS(CF.t('Reaction'), ctl('fig', 'rx', CF.t('Start from'), 'sel', p, {opts: [...Object.keys(RX).map(k => [k, RX[k][0].replace('->', '→')]), ['custom', CF.t('My own')]]}) + ctl('fig', 'eq', CF.t('Equation'), 'text', p, {wide: true}) + ctl('fig', 'counts', CF.t('Starting particles of each reactant, in order'), 'text', p))
    + FS(CF.t('Boxes'), ctl('fig', 'lb', CF.t('First box label'), 'text', p) + ctl('fig', 'la', CF.t('Second box label'), 'text', p) + ctl('fig', 'blankAfter', CF.t('Leave the after box empty'), 'chk', p) + ctl('fig', 'labels', CF.t('Show box labels'), 'chk', p))
    + FS(CF.t('Particles'), ctl('fig', 'psize', CF.t('Particle size (× auto)'), 'num', p, {step: 0.1, min: 0.3}) + ctl('fig', 'symbols', CF.t('Element symbols on atoms'), 'chk', p) + ctl('fig', 'motion', CF.t('Motion lines on gas particles'), 'chk', p) + ctl('fig', 'key', CF.t('Key'), 'sel', p, {opts: [['species', CF.t('Each particle')], ['atoms', CF.t('Each element')], ['none', CF.t('No key')]]}) + ctl('fig', 'seed', CF.t('Arrangement (any number)'), 'num', p, {step: 1})),
  redrawOn: ['rx'],
  onChange: (k, p) => { if (k === 'rx' && RX[p.rx]) { p.eq = RX[p.rx][0]; p.counts = RX[p.rx][1]; } },
  varyDefaults: {vCounts: true},
  varyControls: o => ctl('vt', 'vCounts', CF.t('Different starting amounts on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; if (o.vCounts) { const eq = parseEq(base.eq); p.counts = eq.R.map(s => s.c * (1 + Math.floor(r() * 3)) + Math.floor(r() * s.c * 2)).join(', '); p.seed = Math.floor(r() * 1e6); } return p; }),
  fileName: () => 'reaction-particles',
  test: {parseEq, react, balanced}
});
CF.figs.pbox.test.drawBoxes = drawBoxes;
})();

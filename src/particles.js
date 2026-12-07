/* Particle engine: atoms, molecules and ions as space-filling circles; boxes, beakers, scattering and keys.
   Units: one "u" is a drawing unit; atom radii below are in u and scaled by the figure's particle size. */
(function () {
'use strict';
const {f, esc} = CF;
const P = CF.P = {};
// relative visual radii (atoms) and ion radii
const RAD = {H: 0.5, He: 0.45, Li: 0.8, Be: 0.7, B: 0.72, C: 0.75, N: 0.72, O: 0.7, F: 0.66, Ne: 0.55, Na: 0.95, Mg: 0.85, Al: 0.8, Si: 0.92, P: 0.9, S: 0.9, Cl: 0.9, Ar: 0.75,
  K: 1.15, Ca: 1.05, Cr: 0.82, Mn: 0.82, Fe: 0.8, Co: 0.8, Ni: 0.8, Cu: 0.8, Zn: 0.8, Br: 1.0, Kr: 0.85, Ag: 0.9, Sn: 0.95, I: 1.15, Xe: 0.95, Ba: 1.15, Pb: 1.05, Sr: 1.1, X: 0.8, Y: 0.8, Z: 0.8};
const ION_R = {'Li+': 0.45, 'Na+': 0.6, 'K+': 0.8, 'Ag+': 0.7, 'NH4+': 0, 'Mg2+': 0.45, 'Ca2+': 0.6, 'Sr2+': 0.7, 'Ba2+': 0.8, 'Pb2+': 0.75, 'Cu2+': 0.45, 'Zn2+': 0.45, 'Ni2+': 0.45, 'Fe2+': 0.5, 'Fe3+': 0.42, 'Al3+': 0.38, 'H+': 0.3,
  'F-': 0.8, 'Cl-': 1.0, 'Br-': 1.1, 'I-': 1.25, 'O2-': 0.85, 'S2-': 1.05};
const COL = {H: '#ffffff', He: '#d9ffff', Li: '#cc80ff', Be: '#c2ff00', B: '#ffb5b5', C: '#4a4a4a', N: '#3355ee', O: '#e0221a', F: '#90e050', Ne: '#b3e3f5', Na: '#ab5cf2', Mg: '#5fae1a', Al: '#bfa6a6', Si: '#f0c8a0', P: '#ff8000', S: '#f2d41f', Cl: '#2fbf2f', Ar: '#80d1e3',
  K: '#8f40d4', Ca: '#2e8b57', Cr: '#8a99c7', Mn: '#9c7ac7', Fe: '#e06633', Co: '#f090a0', Ni: '#50d050', Cu: '#c88033', Zn: '#7d80b0', Br: '#a62929', Kr: '#5cb8d1', Ag: '#b8b8c0', Sn: '#668080', I: '#940094', Xe: '#429eb0', Ba: '#00a000', Pb: '#575961', Sr: '#00b080', X: '#4fa3d9', Y: '#f2a541', Z: '#9b59b6'};
P.RAD = RAD; P.COL = COL;
/* ---------- formula parsing ---------- */
// "Ca(NO3)2" -> {Ca:1, N:2, O:6}; charge from a trailing +, -, 2+, 3- etc.
const POLY_Q = {SO4: 2, CO3: 2, PO4: 3, CrO4: 2, Cr2O7: 2, HPO4: 2, C2O4: 2, SO3: 2, S2O3: 2};
P.parse = s => {
  s = String(s).trim(); let charge = 0, core = s;
  const m = s.match(/(\^|\s)?(\d?)([+\-−])$/);
  if (m) { let digits = m[2], body = s.slice(0, -m[0].length);
    if (digits && !m[1]) { // "Fe3+" or "SO42-": the digit is the charge only for a single element or a known polyatomic ion; otherwise it is part of the formula ("NH4+")
      const bare = body; if (!(/^[A-Z][a-z]?$/.test(bare) || POLY_Q[bare] === +digits)) { body += digits; digits = ''; } }
    charge = (digits ? +digits : 1) * (m[3] === '+' ? 1 : -1); core = body.trim(); }
  const stack = [{}]; let i = 0;
  while (i < core.length) { const c = core[i];
    if (c === '(' || c === '[') { stack.push({}); i++; continue; }
    if (c === ')' || c === ']') { i++; let n = ''; while (/\d/.test(core[i] || '')) n += core[i++]; const g = stack.pop(), t = stack[stack.length - 1]; for (const k in g) t[k] = (t[k] || 0) + g[k] * (n ? +n : 1); continue; }
    const e = core.slice(i).match(/^([A-Z][a-z]?)(\d*)/); if (!e) { i++; continue; } const t = stack[stack.length - 1]; t[e[1]] = (t[e[1]] || 0) + (e[2] ? +e[2] : 1); i += e[0].length; }
  return {atoms: stack[0], charge, formula: core};
};
/* ---------- molecule templates: list of [element, x, y] in u, before scaling ---------- */
const bond = (a, b) => 0.78 * ((RAD[a] || 0.8) + (RAD[b] || 0.8));
const at = (el, cx, cy, ang, d) => [el, cx + d * Math.cos(ang * Math.PI / 180), cy - d * Math.sin(ang * Math.PI / 180)];
function star(c, ligs, angs) { const out = []; ligs.forEach((l, i) => out.push(at(l, 0, 0, angs[i], bond(c, l)))); out.push([c, 0, 0]); return out; }
const TPL = {
  H2O: () => star('O', ['H', 'H'], [218, 322]), H2S: () => star('S', ['H', 'H'], [224, 316]), NH3: () => star('N', ['H', 'H', 'H'], [205, 335, 270]), PH3: () => star('P', ['H', 'H', 'H'], [205, 335, 270]),
  CH4: () => star('C', ['H', 'H', 'H', 'H'], [45, 135, 225, 315]), CCl4: () => star('C', ['Cl', 'Cl', 'Cl', 'Cl'], [45, 135, 225, 315]), SiH4: () => star('Si', ['H', 'H', 'H', 'H'], [45, 135, 225, 315]),
  CO2: () => star('C', ['O', 'O'], [0, 180]), CS2: () => star('C', ['S', 'S'], [0, 180]), SO2: () => star('S', ['O', 'O'], [210, 330]), NO2: () => star('N', ['O', 'O'], [203, 337]), O3: () => star('O', ['O', 'O'], [211, 329]),
  SO3: () => star('S', ['O', 'O', 'O'], [90, 210, 330]), BF3: () => star('B', ['F', 'F', 'F'], [90, 210, 330]), PCl3: () => star('P', ['Cl', 'Cl', 'Cl'], [205, 335, 270]), PCl5: () => star('P', ['Cl', 'Cl', 'Cl', 'Cl', 'Cl'], [90, 162, 234, 306, 18]),
  NF3: () => star('N', ['F', 'F', 'F'], [205, 335, 270]), HCN: () => { const d1 = bond('H', 'C'), d2 = bond('C', 'N'); return [['H', -d1, 0], ['N', d2, 0], ['C', 0, 0]]; },
  N2O: () => { const d = bond('N', 'N'), d2 = bond('N', 'O'); return [['N', -d, 0], ['O', d2, 0], ['N', 0, 0]]; },
  H2O2: () => { const d = bond('O', 'O') / 2, h = bond('O', 'H'); return [at('H', -d, 0, 240, h), at('H', d, 0, 60, h), ['O', -d, 0], ['O', d, 0]]; },
  HOCl: () => star('O', ['H', 'Cl'], [215, 325]), HOBr: () => star('O', ['H', 'Br'], [215, 325]),
  CH3OH: () => { const o = bond('C', 'O'); return [at('H', 0, 0, 150, bond('C', 'H')), at('H', 0, 0, 210, bond('C', 'H')), at('H', 0, 0, 270, bond('C', 'H') * 0.9), at('H', o, 0, 300, bond('O', 'H')), ['C', 0, 0], ['O', o, 0]]; },
  N2O4: () => { const d = bond('N', 'N') / 2, o = bond('N', 'O'); return [at('O', -d, 0, 140, o), at('O', -d, 0, 220, o), at('O', d, 0, 40, o), at('O', d, 0, 320, o), ['N', -d, 0], ['N', d, 0]]; },
  C2H6: () => { const d = bond('C', 'C') / 2, h = bond('C', 'H'); return [at('H', -d, 0, 110, h), at('H', -d, 0, 180, h), at('H', -d, 0, 250, h), at('H', d, 0, 70, h), at('H', d, 0, 0, h), at('H', d, 0, 290, h), ['C', -d, 0], ['C', d, 0]]; },
  C2H4: () => { const d = bond('C', 'C') / 2.2, h = bond('C', 'H'); return [at('H', -d, 0, 125, h), at('H', -d, 0, 235, h), at('H', d, 0, 55, h), at('H', d, 0, 305, h), ['C', -d, 0], ['C', d, 0]]; },
  // ions
  OH: () => [['O', 0, 0], ['H', bond('O', 'H'), 0]], H3O: () => star('O', ['H', 'H', 'H'], [90, 210, 330]), NH4: () => star('N', ['H', 'H', 'H', 'H'], [45, 135, 225, 315]),
  NO3: () => star('N', ['O', 'O', 'O'], [90, 210, 330]), CO3: () => star('C', ['O', 'O', 'O'], [90, 210, 330]), SO4: () => star('S', ['O', 'O', 'O', 'O'], [45, 135, 225, 315]), PO4: () => star('P', ['O', 'O', 'O', 'O'], [45, 135, 225, 315]),
  CrO4: () => star('Cr', ['O', 'O', 'O', 'O'], [45, 135, 225, 315]), ClO4: () => star('Cl', ['O', 'O', 'O', 'O'], [45, 135, 225, 315]), ClO: () => [['Cl', 0, 0], ['O', bond('Cl', 'O'), 0]], CN: () => [['C', 0, 0], ['N', bond('C', 'N'), 0]],
  C2H3O2: () => { const c = bond('C', 'C'), o = bond('C', 'O'), h = bond('C', 'H'); return [at('H', -c, 0, 120, h), at('H', -c, 0, 240, h), at('H', -c, 0, 180, h * 0.9), at('O', 0, 0, 60, o), at('O', 0, 0, 300, o), ['C', -c, 0], ['C', 0, 0]]; },
  CH3COO: () => TPL.C2H3O2(), CH3COOH: () => { const c = bond('C', 'C'), o = bond('C', 'O'), h = bond('C', 'H'); const oh = at('O', 0, 0, 300, o); return [at('H', -c, 0, 120, h), at('H', -c, 0, 240, h), at('H', -c, 0, 180, h * 0.9), at('O', 0, 0, 60, o), at('H', oh[1], oh[2], 0, bond('O', 'H')), oh, ['C', -c, 0], ['C', 0, 0]]; },
  HSO4: () => { const s = TPL.SO4(); const o = s[3]; return [at('H', o[1], o[2], 315, bond('O', 'H')), ...s]; }, HCO3: () => { const s = TPL.CO3(); const o = s[2]; return [at('H', o[1], o[2], 300, bond('O', 'H')), ...s]; }
};
// generic layout: central atom = first non-H atom with the fewest copies; others in a ring
function generic(atoms) {
  const els = Object.keys(atoms); if (!els.length) return [['X', 0, 0]];
  const total = els.reduce((s, e) => s + atoms[e], 0);
  if (total === 1) return [[els[0], 0, 0]];
  if (els.length === 1 && atoms[els[0]] === 2) { const d = bond(els[0], els[0]) / 2; return [[els[0], -d, 0], [els[0], d, 0]]; }
  if (els.length === 2 && total === 2) { const d = bond(els[0], els[1]); return [[els[0], 0, 0], [els[1], d, 0]]; }
  const heavy = els.filter(e => e !== 'H'); const c = heavy.sort((a, b) => atoms[a] - atoms[b])[0] || els[0];
  const ligs = []; els.forEach(e => { for (let i = 0; i < atoms[e] - (e === c ? 1 : 0); i++) ligs.push(e); });
  return star(c, ligs, ligs.map((_, i) => 90 + 360 * i / ligs.length));
}
const ELEMENT_FORMS = {H: 2, N: 2, O: 2, F: 2, Cl: 2, Br: 2, I: 2};
/* species: "H2O", "Na+", "SO4^2-", "Ar"; returns {atoms:[[el,x,y,r]], charge, r (bounding radius), name} */
const cache = {};
P.species = name => {
  if (cache[name]) return cache[name];
  const pr = P.parse(name.replace(/\^/g, '')); const key = pr.formula; let atoms;
  const ionKey = pr.charge ? key + (Math.abs(pr.charge) > 1 ? Math.abs(pr.charge) : '') + (pr.charge > 0 ? '+' : '-') : null;
  if (ionKey && ION_R[ionKey] !== undefined && ION_R[ionKey] > 0) atoms = [[key, 0, 0, ION_R[ionKey]]];
  else if (TPL[key]) atoms = TPL[key]().map(a => [a[0], a[1], a[2], RAD[a[0]] || 0.8]);
  else atoms = generic(pr.atoms).map(a => [a[0], a[1], a[2], RAD[a[0]] || 0.8]);
  // center on the bounding-box middle
  const xs = atoms.map(a => a[1]), ys = atoms.map(a => a[2]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  atoms = atoms.map(a => [a[0], a[1] - cx, a[2] - cy, a[3]]);
  const r = Math.max(...atoms.map(a => Math.hypot(a[1], a[2]) + a[3]));
  return (cache[name] = {atoms, charge: pr.charge, r, name, formula: key, counts: pr.atoms});
};
/* ---------- colors per mode ---------- */
const BW = [['#ffffff', ''], ['#2b2b2b', ''], ['#a8a8a8', ''], ['#ffffff', 'dots'], ['#ffffff', 'hatch'], ['#dcdcdc', ''], ['#606060', ''], ['#ffffff', 'cross']];
P.palette = (S, els, custom) => {
  const map = {}; const uniq = [...new Set(els)];
  uniq.forEach((e, i) => { const cc = custom && custom[e];
    if (S.mode === 'color') map[e] = {fill: cc || COL[e] || CF.PAL[i % CF.PAL.length], pat: ''};
    else { const b = BW[i % BW.length]; map[e] = {fill: b[0], pat: S.mode === 'gray' && b[1] === '' ? '' : b[1]}; } });
  return map;
};
P.defs = () => `<defs><pattern id="pdots" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#fff"/><circle cx="1.6" cy="1.6" r="0.75" fill="#000"/></pattern>`
  + `<pattern id="phatch" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="3.5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="3.5" stroke="#000" stroke-width="0.9"/></pattern>`
  + `<pattern id="pcross" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="3.5" fill="#fff"/><path d="M0,0V3.5M0,0H3.5" stroke="#000" stroke-width="0.7"/></pattern></defs>`;
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/* draw one particle centered at (x,y), scale k (px per u), rotation deg */
P.draw = (sp, x, y, k, rot, pal, S, o = {}) => {
  const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
  // draw farther (by y after rotation) and bigger atoms first so small atoms sit on top
  const pts = sp.atoms.map(a => ({el: a[0], x: x + k * (a[1] * c - a[2] * s), y: y + k * (a[1] * s + a[2] * c), r: k * a[3]}));
  const ordered = pts.map((p, i) => ({...p, i})).sort((a, b) => b.r - a.r || a.i - b.i);
  // central atom (the last listed) drawn last when it's the bigger one, matching the templates
  const central = sp.atoms.length > 1 ? sp.atoms.length - 1 : -1;
  const list = central >= 0 ? [...pts.filter((_, i) => i !== central), pts[central]] : pts;
  const useList = o.order === 'size' ? ordered : list;
  const sw = Math.max(0.6, S.lw * 0.6);
  let g = '';
  useList.forEach(a => { const pp = pal[a.el] || {fill: '#ccc', pat: ''};
    g += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(a.r)}" fill="${pp.pat ? `url(#p${pp.pat})` : pp.fill}" stroke="#1a1a1a" stroke-width="${f(sw)}"/>`;
    if (o.symbols) g += `<text x="${f(a.x)}" y="${f(a.y + a.r * 0.36)}" text-anchor="middle" font-size="${f(a.r * 1.0)}" font-weight="bold" fill="${pp.pat || lum(pp.fill) > 0.5 ? '#000' : '#fff'}">${esc(a.el)}</text>`; });
  if (sp.charge && o.charges !== 'none') {
    const q = (Math.abs(sp.charge) > 1 ? Math.abs(sp.charge) : '') + (sp.charge > 0 ? '+' : '−');
    if (o.charges === 'corner' || sp.atoms.length > 1) { const R = sp.r * k; const fs = Math.max(7, k * 0.75);
      g += `<text x="${f(x + R * 0.78)}" y="${f(y - R * 0.62)}" text-anchor="middle" font-size="${f(fs)}" font-weight="bold" fill="#000" stroke="#fff" stroke-width="${f(fs * 0.3)}" paint-order="stroke">${q}</text>`; }
    else { const a = pts[0]; const pp = pal[a.el] || {fill: '#ccc'}; const fs = Math.max(6, a.r * (q.length > 1 ? 0.95 : 1.25));
      g += `<text x="${f(a.x)}" y="${f(a.y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}" font-weight="bold" fill="${pp.pat || lum(pp.fill) > 0.5 ? '#000' : '#fff'}"${pp.pat ? ` stroke="#fff" stroke-width="${f(fs * 0.3)}" paint-order="stroke"` : ''}>${q}</text>`; } }
  return g;
};
/* ---------- placement ---------- */
// items: [{sp, r(px)}]; box {x,y,w,h}; mode gas | liquid | solid; returns [{x,y,rot}] aligned with items
P.scatter = (rng, items, box, mode, opts = {}) => {
  const out = new Array(items.length); const pad = opts.pad || 2;
  if (mode === 'solid') {
    const rmax = Math.max(...items.map(i => i.r), 1); const step = rmax * 2.05; const cols = Math.max(1, Math.floor((box.w - pad * 2) / step));
    const order = opts.keepOrder ? items.map((_, i) => i) : CF.shuffle(rng, items.map((_, i) => i));
    const rows = Math.ceil(items.length / cols); const x0 = box.x + (box.w - Math.min(cols, items.length) * step) / 2 + step / 2;
    const yb = opts.top ? box.y + pad + step / 2 + (rows - 1) * step : box.y + box.h - pad - step / 2;
    order.forEach((idx, j) => { const r = Math.floor(j / cols), cI = j % cols; const off = opts.offset && r % 2 ? step / 2 : 0; out[idx] = {x: x0 + cI * step + off - (opts.offset && r % 2 && cI === cols - 1 ? step : 0), y: yb - r * step, rot: opts.rot || 0}; });
    return out;
  }
  const liq = mode === 'liquid'; const area = items.reduce((s, i) => s + Math.PI * i.r * i.r, 0);
  let top = box.y + pad; if (liq) { const fill = Math.min(1, area / (box.w * box.h * 0.62)); top = box.y + box.h - Math.max(fill, 0.2) * box.h; if (opts.liqTop) top = Math.max(box.y + pad, opts.liqTop); }
  const placed = []; const sep = liq ? 0.96 : opts.gasSep || 1.35;
  const order = items.map((_, i) => i).sort((a, b) => items[b].r - items[a].r);
  for (const idx of order) { const it = items[idx]; let best = null, fb = null, fbD = -Infinity; const y0 = (liq ? top : box.y + pad) + it.r, y1 = box.y + box.h - pad - it.r;
    for (let t = 0; t < (liq ? 260 : 160); t++) { const x = box.x + pad + it.r + rng() * Math.max(0, box.w - 2 * pad - 2 * it.r), y = y0 + rng() * Math.max(0, y1 - y0);
      let dmin = Infinity; for (const q of placed) { const d = Math.hypot(q.x - x, q.y - y) - (q.r + it.r) * sep; if (d < dmin) dmin = d; }
      if (dmin >= 0) { if (!liq) { best = {x, y}; break; } if (!best || y > best.y) best = {x, y}; if (t > 80) break; }
      else if (dmin > fbD) { fbD = dmin; fb = {x, y}; } }
    best = best || fb; placed.push({x: best.x, y: best.y, r: it.r}); out[idx] = {x: best.x, y: best.y, rot: opts.fixedRot ? 0 : Math.floor(rng() * 360)}; }
  return out;
};
/* ---------- containers ---------- */
P.box = (x, y, w, h, S, o = {}) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${o.fill || '#fff'}" stroke="#000" stroke-width="${f(S.lw * 1.2)}"${o.rx ? ` rx="${o.rx}"` : ''}/>`;
// beaker: open top with a small lip; liquid from yl down; returns svg parts and the inner liquid rect
P.beaker = (x, y, w, h, S, o = {}) => {
  const lip = w * 0.06, lw = S.lw * 1.3, yl = y + h * (1 - (o.level == null ? 0.78 : o.level));
  const liquidFill = S.mode === 'color' ? (o.color || '#dcecf9') : S.mode === 'gray' ? '#efefef' : 'none';
  const back = `<path d="M${f(x)},${f(yl)} V${f(y + h - w * 0.04)} Q${f(x)},${f(y + h)} ${f(x + w * 0.04)},${f(y + h)} H${f(x + w - w * 0.04)} Q${f(x + w)},${f(y + h)} ${f(x + w)},${f(y + h - w * 0.04)} V${f(yl)} Z" fill="${liquidFill}"/>`
    + (o.surface !== false ? `<line x1="${f(x)}" y1="${f(yl)}" x2="${f(x + w)}" y2="${f(yl)}" stroke="${S.mode === 'color' ? '#7aa7d6' : '#777'}" stroke-width="${f(S.lw * 0.8)}"/>` : '');
  const front = `<path d="M${f(x - lip)},${f(y - lip * 0.6)} Q${f(x)},${f(y - lip * 0.6)} ${f(x)},${f(y + lip * 0.4)} V${f(y + h - w * 0.04)} Q${f(x)},${f(y + h)} ${f(x + w * 0.04)},${f(y + h)} H${f(x + w - w * 0.04)} Q${f(x + w)},${f(y + h)} ${f(x + w)},${f(y + h - w * 0.04)} V${f(y)}" fill="none" stroke="#000" stroke-width="${f(lw)}" stroke-linejoin="round"/>`;
  return {back, front, inner: {x: x + lw, y: yl + lw, w: w - 2 * lw, h: y + h - yl - 2 * lw}};
};
/* key: list of species drawn small with names; returns {svg, h} laid out in rows within width W */
P.key = (spList, x, y, W, k, pal, S, o = {}) => {
  const fs = S.fs * 0.9; let cx = x, cy = y, rowH = 0, svg = ''; const gap = fs * 1.6; const items = [];
  spList.forEach(name => { const sp = P.species(name); const d = sp.r * k * 2; const label = o.labels && o.labels[name] || P.label(name); const tw = CF.richW(CF.richSegs(label, true), fs);
    items.push({name, sp, d, label, w: d + fs * 0.5 + tw}); });
  const total = items.reduce((s, i) => s + i.w + gap, -gap); if (o.center && total < W) cx = x + (W - total) / 2;
  items.forEach(it => { if (cx + it.w > x + W && cx > x) { cx = x; cy += rowH + fs * 0.6; rowH = 0; }
    const h = Math.max(it.d, fs * 1.2); svg += P.draw(it.sp, cx + it.d / 2, cy + h / 2, k, 0, pal, S, {charges: o.charges, symbols: o.symbols});
    const lab = it.label;
    svg += CF.text(cx + it.d + fs * 0.4, cy + h / 2 + fs * 0.35, lab, {fs, rich: 'auto'}); cx += it.w + gap; rowH = Math.max(rowH, h); });
  return {svg, h: cy - y + rowH};
};
/* the elements present in a list of species names */
P.elementsOf = names => names.flatMap(n => P.species(n).atoms.map(a => a[0]));
/* rich label for a species with charge as superscript */
P.label = name => { const sp = P.species(String(name)); if (!sp.charge) return sp.formula; const q = Math.abs(sp.charge); return `${sp.formula}^{${q > 1 ? q : ''}${sp.charge > 0 ? '+' : '−'}}`; };
})();

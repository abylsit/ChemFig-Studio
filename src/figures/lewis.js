/* Lewis structures (complete, incomplete, resonance) and VSEPR drawings with dipoles. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, esc} = CF; const M = CF.M;
const molOpts = () => M.KEYS.map(k => [k, `${M.LIB[k].f.replace(/\^/g, '')}  ${M.LIB[k].name}${M.LIB[k].adv ? CF.t(' (expanded octet)') : ''}`]);
const qs = q => q === 0 ? '' : (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
// lone-pair directions (radians, screen coords) for atom i given n pairs: pick the 8 compass slots farthest from bonds
function lpSlots(pts, m, i, n) { const p = pts[i]; const taken = M.neighbors(m, i).map(([j]) => Math.atan2(pts[j].y - p.y, pts[j].x - p.x)); const slots = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; let d = 9; taken.forEach(t => { const x = Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))); if (x < d) d = x; }); slots.push({a, d: d + (k % 2 ? 0 : 0.05)}); }
  const ch = []; for (let k = 0; k < n; k++) { slots.sort((x, y) => y.d - x.d); const s = slots.shift(); ch.push(s.a); slots.forEach(o => { const x = Math.abs(Math.atan2(Math.sin(o.a - s.a), Math.cos(o.a - s.a))); if (x < o.d) o.d = x; }); } return ch; }
function drawLewis(m, st, x0, y0, U, S, p, o = {}) {
  const pts = m.atoms.map(a => ({x: x0 + a[1] * U, y: y0 - a[2] * U})); const fs = U * 0.36 * (p.atomScale || 1); const lw = Math.max(1, S.lw * 1.1);
  const c = M.central(m); let g = '';
  const orders = p.mode === 'skeleton' ? m.bonds.map(() => 1) : st.orders;
  const ink = S.mode === 'color' && p.colorAtoms ? el => ({O: '#d01c1c', N: '#2346c8', F: '#3a9a1a', Cl: '#2a8a2a', S: '#a08000', P: '#d06000', Br: '#8a2020', I: '#7a1a8a'}[el] || '#000') : () => '#000';
  const r0 = fs * 0.62; // clearance around a symbol
  m.bonds.forEach((b, k) => { const a = pts[b[0]], c2 = pts[b[1]]; const dx = c2.x - a.x, dy = c2.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const s = {x: a.x + ux * r0, y: a.y + uy * r0}, e = {x: c2.x - ux * r0, y: c2.y - uy * r0}; const n = orders[k]; const sp = fs * 0.2;
    const offs = n === 1 ? [0] : n === 2 ? [-sp / 2, sp / 2] : [-sp, 0, sp];
    if (p.bondDots) { const mx = (s.x + e.x) / 2, my = (s.y + e.y) / 2; offs.forEach(off => { [-1, 1].forEach(z => { g += `<circle cx="${f(mx + nx * off * 1.4 + ux * z * fs * 0.12)}" cy="${f(my + ny * off * 1.4 + uy * z * fs * 0.12)}" r="${f(fs * 0.075)}" fill="#000"/>`; }); }); }
    else offs.forEach(off => { g += `<line x1="${f(s.x + nx * off)}" y1="${f(s.y + ny * off)}" x2="${f(e.x + nx * off)}" y2="${f(e.y + ny * off)}" stroke="#000" stroke-width="${f(lw)}" stroke-linecap="round"/>`; }); });
  m.atoms.forEach((a, i) => { const P0 = pts[i];
    g += `<text x="${f(P0.x)}" y="${f(P0.y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}" fill="${ink(a[0])}"${a[0] === '?' ? '' : ''}>${esc(o.blankAtoms && i !== c ? '' : a[0])}</text>`;
    let nlp = p.mode === 'skeleton' || p.mode === 'nolp' ? 0 : st.lps[i]; if (p.mode === 'nocentral' && i === c) nlp = 0; if (p.mode === 'noouter' && i !== c) nlp = 0;
    lpSlots(pts, m, i, nlp).forEach(ang => { const d = fs * 0.62, sp = fs * 0.14, cx = P0.x + Math.cos(ang) * d, cy = P0.y + Math.sin(ang) * d + fs * 0.02; const px = -Math.sin(ang), py = Math.cos(ang);
      [-1, 1].forEach(z => { g += `<circle cx="${f(cx + px * sp * z)}" cy="${f(cy + py * sp * z)}" r="${f(fs * 0.075)}" fill="#000"/>`; }); });
    if (p.fc && p.mode === 'complete' && st.fc[i]) { const t = qs(st.fc[i]); const used = M.neighbors(m, i).map(([j]) => Math.atan2(pts[j].y - P0.y, pts[j].x - P0.x)).concat(lpSlots(pts, m, i, nlp));
      const cand = [-Math.PI / 4, -3 * Math.PI / 4, Math.PI / 4, 3 * Math.PI / 4, 0, Math.PI, -Math.PI / 2, Math.PI / 2]; let bestA = cand[0], bestD = -1;
      cand.forEach((ca, ci) => { let dmin = 9; used.forEach(u => { const x = Math.abs(Math.atan2(Math.sin(ca - u), Math.cos(ca - u))); if (x < dmin) dmin = x; }); if (dmin - ci * 0.01 > bestD) { bestD = dmin - ci * 0.01; bestA = ca; } });
      const fx = P0.x + Math.cos(bestA) * fs * 0.78, fy = P0.y + Math.sin(bestA) * fs * 0.78 + fs * 0.1; const rr = fs * 0.3;
      g += (p.fcCircle ? `<circle cx="${f(fx)}" cy="${f(fy - fs * 0.1)}" r="${f(rr)}" fill="#fff" stroke="#000" stroke-width="${f(lw * 0.6)}"/>` : '') + `<text x="${f(fx)}" y="${f(fy + fs * 0.06)}" text-anchor="middle" font-size="${f(fs * 0.5)}" font-weight="bold"${p.fcCircle ? '' : ' stroke="#fff" stroke-width="2" paint-order="stroke"'}>${t}</text>`; }
  });
  const xs = pts.map(q => q.x), ys = pts.map(q => q.y); const bb = {x0: Math.min(...xs) - fs * 1.1, x1: Math.max(...xs) + fs * 1.1, y0: Math.min(...ys) - fs * 1.1, y1: Math.max(...ys) + fs * 1.1};
  if (m.q && p.brackets) { const h = fs * 0.35; g += `<path d="M${f(bb.x0 + h)},${f(bb.y0)} H${f(bb.x0)} V${f(bb.y1)} H${f(bb.x0 + h)} M${f(bb.x1 - h)},${f(bb.y0)} H${f(bb.x1)} V${f(bb.y1)} H${f(bb.x1 - h)}" fill="none" stroke="#000" stroke-width="${f(lw)}"/>`;
    g += `<text x="${f(bb.x1 + fs * 0.12)}" y="${f(bb.y0 + fs * 0.45)}" font-size="${f(fs * 0.62)}">${qs(m.q)}</text>`; }
  return {svg: g, bb};
}
// extent of a structure in bond units (for fitting)
function extent(m) { const xs = m.atoms.map(a => a[1]), ys = m.atoms.map(a => a[2]); return {w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2}; }
M.draw = drawLewis; M.lpSlots = lpSlots; M.extent = extent; M.qs = qs;
// planted errors for "find the mistake" questions: returns a changed copy of the structure and what is wrong with it
function plantLewis(m, st, kind, r) {
  const n = m.atoms.length, el = i => m.atoms[i][0], isH = i => el(i) === 'H'; const s2 = {orders: st.orders.slice(), lps: st.lps.slice(), fc: st.fc.slice()};
  const tot = m.atoms.reduce((a, x) => a + M.VAL[x[0]], 0) - m.q; const opts = [];
  const heavyLp = [...Array(n).keys()].filter(i => !isH(i) && st.lps[i] > 0); if (heavyLp.length) opts.push('lpmissing');
  const heavy = [...Array(n).keys()].filter(i => !isH(i)); if (heavy.length) opts.push('lpextra');
  const multi = m.bonds.map((b, k) => k).filter(k => st.orders[k] > 1); if (multi.length) opts.push('bondmissing');
  const single = m.bonds.map((b, k) => k).filter(k => st.orders[k] < 3 && !isH(m.bonds[k][0]) && !isH(m.bonds[k][1])); if (single.length) opts.push('bondextra');
  if (m.atoms.some(a => a[0] === 'H')) opts.push('hlp');
  if (!opts.length) return {st: s2, msg: ''};
  if (!opts.includes(kind)) kind = CF.pick(r, opts);
  let msg = '';
  const around = i => 2 * s2.lps[i] + 2 * m.bonds.reduce((a, b, k) => a + (b[0] === i || b[1] === i ? s2.orders[k] : 0), 0);
  if (kind === 'lpmissing') { const i = CF.pick(r, heavyLp); s2.lps[i]--; msg = CF.t`${el(i)} is missing a lone pair (${around(i)} electrons around it)`; }
  if (kind === 'lpextra') { const i = CF.pick(r, heavy); s2.lps[i]++; msg = CF.t`${el(i)} has an extra lone pair (${around(i)} electrons around it)`; }
  if (kind === 'bondmissing') { const k = CF.pick(r, multi); s2.orders[k]--; const [a, b] = m.bonds[k]; msg = CF.t`the ${el(a)}–${el(b)} bond should be ${['', CF.t('single'), CF.t('double'), CF.t('triple')][st.orders[k]]}; ${around(a) < 8 && el(a) !== 'H' ? el(a) : el(b)} is left without an octet`; }
  if (kind === 'bondextra') { const k = CF.pick(r, single); s2.orders[k]++; const [a, b] = m.bonds[k]; msg = CF.t`the ${el(a)}–${el(b)} bond should be ${['', CF.t('single'), CF.t('double'), CF.t('triple')][st.orders[k]]}, not ${['', CF.t('single'), CF.t('double'), CF.t('triple')][s2.orders[k]]}`; }
  if (kind === 'hlp') { const hs = [...Array(n).keys()].filter(isH); const i = CF.pick(r, hs); s2.lps[i]++; msg = CF.t('a hydrogen atom has a lone pair (H holds only 2 electrons)'); }
  const used = 2 * s2.lps.reduce((a, x) => a + x, 0) + 2 * s2.orders.reduce((a, x) => a + x, 0);
  s2.fc = m.atoms.map((a, i) => M.VAL[a[0]] - 2 * s2.lps[i] - m.bonds.reduce((t, b, k) => t + (b[0] === i || b[1] === i ? s2.orders[k] : 0), 0));
  return {st: s2, msg: msg + (used !== tot ? CF.t`; the structure shows ${used} valence electrons instead of ${tot}` : ''), kind};
}
const geometryNames = {linear: CF.t('linear'), 'trigonal planar': CF.t('trigonal planar'), tetrahedral: CF.t('tetrahedral'), 'trigonal bipyramidal': CF.t('trigonal bipyramidal'), octahedral: CF.t('octahedral'), bent: CF.t('bent'), 'trigonal pyramidal': CF.t('trigonal pyramidal'), seesaw: CF.t('seesaw'), 'T-shaped': CF.t('T-shaped'), 'square pyramidal': CF.t('square pyramidal'), 'square planar': CF.t('square planar')};
const geometryName = s => geometryNames[s] || s;
const angleName = s => s === 'none' ? CF.t('none') : s.replace(' and ', CF.t(' and ||pair'));
const lonePairs = n => n === 1 ? CF.t`${n} lone pair` : CF.t`${n} lone pairs`;
function lewisRender(p, S, W, H, cm) {
  const keys = String(p.list || '').split(/[,\s]+/).filter(k => M.LIB[k]); const mk = keys.length ? keys : [p.mol];
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.4; const capH = p.names ? fs * 1.8 : 0;
  // one cell per molecule, or per resonance structure for a single molecule
  const cells = []; const er = CF.rng(+p.errSeed || 1); const errAt = p.error ? (p.errWhich === 'one' ? Math.floor(er() * mk.length) : -1) : -2;
  mk.forEach((k, mi) => { const m = M.LIB[k]; const sts = M.structures(k, p.rule); const use = p.resonance && mk.length === 1 && !p.error ? sts : [sts[p.which % sts.length] || sts[0]];
    use.forEach((st, i) => { let st2 = st, msg = ''; if (errAt === -1 || errAt === mi) { const pl = plantLewis(m, st, p.error, er); st2 = pl.st; msg = pl.msg; } cells.push({k, m, st: st2, res: use.length > 1, i, msg}); }); });
  const n = cells.length; const arrowW = cells[0].res ? fs * 3 : fs * 1.5; const cellW = (W - (n - 1) * arrowW) / n;
  const availH = H - top - capH; const U = Math.min(...cells.map(c => { const e = extent(c.m); return Math.min(cellW / (e.w + 1.9), availH / (e.h + 1.9)); }), fs * 4.2) * p.size;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  cells.forEach((c, i) => { const e = extent(c.m); const cx = i * (cellW + arrowW) + cellW / 2 - e.cx * U, cy = top + (H - top - capH) / 2 + e.cy * U;
    const d = drawLewis(c.m, c.st, cx, cy, U, S, p.error ? {...p, fc: false} : p); svg += `<g data-lid="m${i}"${CF.off['m' + i] ? ` transform="translate(${f(CF.off['m' + i][0])} ${f(CF.off['m' + i][1])})"` : ''}>${d.svg}</g>`;
    if (c.res && i < n - 1) { const ax = (i + 1) * (cellW + arrowW) - arrowW + fs * 0.4, ay = top + (H - top - capH) / 2; svg += CF.arrow(ax, ay, ax + arrowW - fs * 0.8, ay, {both: true, w: S.lw, hl: fs * 0.6}); }
    if (p.names && (!c.res || i === 0)) { const nx = c.res ? W / 2 : i * (cellW + arrowW) + cellW / 2; svg += text(nx, H - fs * 0.5, p.nameStyle === 'name' ? c.m.name : p.nameStyle === 'both' ? `${M.label(c.m.f)}, ${c.m.name}` : M.label(c.m.f), {fs, a: 'middle', rich: 'auto', id: 'n' + i}); }
  });
  const facts = mk.map(k => { const m = M.LIB[k], sts = M.structures(k, p.rule), st = sts[0]; const c = M.central(m); const bonded = M.neighbors(m, c).length; const g = M.geometry(bonded, st.lps[c]);
    const tot = m.atoms.reduce((s, a) => s + M.VAL[a[0]], 0) - m.q;
    return CF.t`${m.f.replace('^', '')} (${m.name}): ${tot} valence electrons; ${sts.length > 1 ? CF.t`${sts.length} resonance structures; ` : ''}central ${m.atoms[c][0]} has ${bonded > 1 ? CF.t`${bonded} bonded atoms` : CF.t`${bonded} bonded atom`} and ${lonePairs(st.lps[c])}: ${geometryName(g.edg)} electron domains, ${geometryName(g.shape[0])} shape${st.fc.some(x => x) ? CF.t`; formal charges ${m.atoms.map((a, j) => st.fc[j] ? `${a[0]} ${qs(st.fc[j])}` : '').filter(Boolean).join(', ')}` : ''}`; });
  const errs = cells.filter(c => c.msg).map(c => CF.t`Planted error in ${c.m.f.replace('^', '')}${mk.length > 1 ? CF.t` (structure ${cells.indexOf(c) + 1})` : ''}: ${c.msg}`); facts.unshift(...errs);
  return {body: svg, facts, key: errs.length ? errs.join(' | ') : facts.join(' | ')};
}
CF.register({
  render: lewisRender, id: 'lewis', label: CF.t('Lewis structures'), group: 'Molecules',
  defaults: {mol: 'co2', list: '', rule: 'fc', mode: 'complete', error: '', errWhich: 'each', errSeed: 1, resonance: true, which: 0, fc: true, fcCircle: true, brackets: true, bondDots: false, names: true, nameStyle: 'formula', colorAtoms: false, size: 1, atomScale: 1},
  note: CF.t('Structures come from a search over every way to place the electrons, keeping the ones with the smallest formal charges (or octets only). Incomplete versions leave out lone pairs or multiple bonds for students to finish. Several molecules: type their keys, such as "h2o, nh3, ch4".'),
  controls: p => FS(CF.t('Molecule'), ctl('fig', 'mol', CF.t('Molecule or ion'), 'sel', p, {opts: molOpts()}) + ctl('fig', 'list', CF.t('Or several, by key (h2o, nh3, co2...)'), 'text', p, {wide: true}) + ctl('fig', 'rule', CF.t('Best structure'), 'sel', p, {opts: [['fc', CF.t('Smallest formal charges (expanded octets allowed)')], ['octet', CF.t('Octet rule only')]]}) + ctl('fig', 'resonance', CF.t('Show all resonance structures'), 'chk', p) + ctl('fig', 'which', CF.t('Which structure, if not all'), 'num', p, {step: 1, min: 0}))
    + FS(CF.t('Complete or incomplete'), ctl('fig', 'mode', CF.t('Draw'), 'sel', p, {opts: [['complete', CF.t('Complete structure')], ['nolp', CF.t('Bonds only (no lone pairs)')], ['skeleton', CF.t('Skeleton (single bonds, no lone pairs)')], ['nocentral', CF.t('Missing the lone pairs on the central atom')], ['noouter', CF.t('Missing the lone pairs on outer atoms')]]}) + ctl('fig', 'fc', CF.t('Show formal charges'), 'chk', p) + ctl('fig', 'fcCircle', CF.t('Circle the formal charges'), 'chk', p) + ctl('fig', 'brackets', CF.t('Brackets and charge for ions'), 'chk', p) + ctl('fig', 'bondDots', CF.t('Bonds as dot pairs'), 'chk', p))
    + FS(CF.t('Find the mistake'), ctl('fig', 'error', CF.t('Planted error'), 'sel', p, {opts: [['', CF.t('None')], ['random', CF.t('Random kind')], ['lpmissing', CF.t('Missing lone pair')], ['lpextra', CF.t('Extra lone pair')], ['bondmissing', CF.t('Multiple bond drawn as single')], ['bondextra', CF.t('Extra bond')], ['hlp', CF.t('Lone pair on hydrogen')]]}) + ctl('fig', 'errWhich', CF.t('With several molecules'), 'sel', p, {opts: [['each', CF.t('Every structure has a mistake')], ['one', CF.t('Only one structure is wrong')]]}) + ctl('fig', 'errSeed', CF.t('Error seed'), 'num', p, {step: 1}))
    + FS(CF.t('Labels'), ctl('fig', 'names', CF.t('Label under each structure'), 'chk', p) + ctl('fig', 'nameStyle', CF.t('Label'), 'sel', p, {opts: [['formula', CF.t('Formula')], ['name', CF.t('Name')], ['both', CF.t('Both')]]}) + ctl('fig', 'colorAtoms', CF.t('Color the element symbols (color mode)'), 'chk', p) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  numeric: ['which', 'errSeed'],
  varyDefaults: {vMol: true},
  varyControls: o => ctl('vt', 'vMol', CF.t('Different molecule on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, ['h2o', 'nh3', 'ch4', 'co2', 'hcn', 'ch2o', 'pcl3', 'nf3', 'h2s', 'of2', 'ch3cl', 'bf3', 'so2', 'o3', 'no3', 'co3', 'n2', 'c2h4', 'c2h2']); return Array.from({length: n}, (_, i) => ({...base, mol: o.vMol ? pool[i % pool.length] : base.mol, list: o.vMol ? '' : base.list, errSeed: Math.floor(r() * 1000)})); },
  fileName: p => 'lewis-' + (p.list ? 'set' : p.mol),
  test: {plantLewis}
});

/* ---------- VSEPR ---------- */
function vseprData(key, rule) {
  const m = M.LIB[key], st = M.structures(key, rule)[0], c = M.central(m); const nb = M.neighbors(m, c);
  const g = M.geometry(nb.length, st.lps[c]);
  // assign neighbors to domains: put lighter/unique atoms on plain positions first
  const outs = nb.map(([j, k]) => ({el: m.atoms[j][0], order: st.orders[k], j}));
  return {m, st, c, g, outs, cel: m.atoms[c][0]};
}
function drawVsepr(d, x, y, L, S, p, o = {}) {
  const fs = Math.max(S.fs, L * 0.32) * (p.atomScale || 1); const lw = Math.max(1, S.lw * 1.2); let g = '', under = '';
  const domains = o.ghost ? d.g.atoms : d.g.atoms; const showLP = o.lp !== false;
  const pos = d.g.atoms.map(a => ({x: x + a.d[0] * L, y: y - a.d[1] * L, st: a.st, v: a.v}));
  pos.forEach((q, i) => { const dx = q.x - x, dy = q.y - y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len; const s = {x: x + ux * fs * 0.55, y: y + uy * fs * 0.55}, e = {x: q.x - ux * fs * 0.55, y: q.y - uy * fs * 0.55};
    const nx = -uy, ny = ux, order = p.orders ? d.outs[i].order : 1;
    if (q.st === 'w') { const w = fs * 0.22; g += `<path d="M${f(s.x)},${f(s.y)} L${f(e.x + nx * w)},${f(e.y + ny * w)} L${f(e.x - nx * w)},${f(e.y - ny * w)}Z" fill="#000"/>`; }
    else if (q.st === 'h') { const nL = 6; for (let t = 1; t <= nL; t++) { const k = t / nL, w = fs * 0.22 * k, px = s.x + (e.x - s.x) * k, py = s.y + (e.y - s.y) * k; g += `<line x1="${f(px + nx * w)}" y1="${f(py + ny * w)}" x2="${f(px - nx * w)}" y2="${f(py - ny * w)}" stroke="#000" stroke-width="${f(lw * 0.8)}"/>`; } }
    else { const sp = fs * 0.17, offs = order === 1 ? [0] : order === 2 ? [-sp / 2, sp / 2] : [-sp, 0, sp]; offs.forEach(off => { g += `<line x1="${f(s.x + nx * off)}" y1="${f(s.y + ny * off)}" x2="${f(e.x + nx * off)}" y2="${f(e.y + ny * off)}" stroke="#000" stroke-width="${f(lw)}" stroke-linecap="round"/>`; }); }
    g += `<text x="${f(q.x)}" y="${f(q.y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}">${esc(d.outs[i] ? d.outs[i].el : '')}</text>`; });
  // lone pairs on the central atom as lobes (or dot pairs)
  if (showLP) d.g.lps.forEach(a => { const ang = Math.atan2(-a.d[1], a.d[0]); const Lp = L * 0.62; const tipx = x + Math.cos(ang) * Lp, tipy = y + Math.sin(ang) * Lp;
    if (p.lpStyle === 'lobe') { const w = L * 0.24; const nx = -Math.sin(ang), ny = Math.cos(ang); const s0x = x + Math.cos(ang) * fs * 0.5, s0y = y + Math.sin(ang) * fs * 0.5;
      const fill = o.ghostLP ? 'none' : S.mode === 'color' ? '#e8eefa' : '#f0f0f0';
      under += `<path d="M${f(s0x)},${f(s0y)} C${f(s0x + nx * w + Math.cos(ang) * L * 0.1)},${f(s0y + ny * w + Math.sin(ang) * L * 0.1)} ${f(tipx + nx * w)},${f(tipy + ny * w)} ${f(tipx)},${f(tipy)} C${f(tipx - nx * w)},${f(tipy - ny * w)} ${f(s0x - nx * w + Math.cos(ang) * L * 0.1)},${f(s0y - ny * w + Math.sin(ang) * L * 0.1)} ${f(s0x)},${f(s0y)}Z" fill="${fill}" stroke="#000" stroke-width="${f(lw * 0.7)}"${a.st === 'h' || o.ghostLP ? ' stroke-dasharray="3 2"' : ''}/>`;
      if (!o.ghostLP) { const cx = x + Math.cos(ang) * L * 0.42, cy = y + Math.sin(ang) * L * 0.42; [-1, 1].forEach(z => { g += `<circle cx="${f(cx + nx * fs * 0.13 * z)}" cy="${f(cy + ny * fs * 0.13 * z)}" r="${f(fs * 0.075)}" fill="#000"/>`; }); } }
    else { const cx = x + Math.cos(ang) * fs * 0.7, cy = y + Math.sin(ang) * fs * 0.7 + fs * 0.02; const nx = -Math.sin(ang), ny = Math.cos(ang); [-1, 1].forEach(z => { g += `<circle cx="${f(cx + nx * fs * 0.14 * z)}" cy="${f(cy + ny * fs * 0.14 * z)}" r="${f(fs * 0.075)}" fill="#000"/>`; }); } });
  g += `<text x="${f(x)}" y="${f(y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}" font-weight="${p.boldCentral ? 'bold' : 'normal'}">${esc(d.cel)}</text>`;
  // dipoles
  if (p.bondDip || p.netDip) { const ENc = M.EN[d.cel] || 2.5;
    if (p.bondDip) pos.forEach((q, i) => { const el = d.outs[i].el; const dEN = (M.EN[el] || 2.5) - ENc; if (Math.abs(dEN) < 0.05) return; const dx = q.x - x, dy = q.y - y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      const off = fs * 0.62 * (q.st === 'p' ? 1 : 1.2); const a0 = 0.28, a1 = 0.78; const sgn = dEN > 0 ? 1 : -1;
      let sx = x + dx * a0 + nx * off, sy = y + dy * a0 + ny * off, ex = x + dx * a1 + nx * off, ey = y + dy * a1 + ny * off; if (sgn < 0) [sx, sy, ex, ey] = [ex, ey, sx, sy];
      const col = S.mode === 'color' ? '#c8102e' : '#000'; g += CF.arrow(sx, sy, ex, ey, {c: col, w: lw * 0.9, hl: fs * 0.4});
      const tx = sx + (ex - sx) * 0.12, ty = sy + (ey - sy) * 0.12; g += `<line x1="${f(tx - nx * fs * 0.16)}" y1="${f(ty - ny * fs * 0.16)}" x2="${f(tx + nx * fs * 0.16)}" y2="${f(ty + ny * fs * 0.16)}" stroke="${col}" stroke-width="${f(lw * 0.9)}"/>`; });
    if (p.netDip) { const v = M.netDipole(d.cel, d.outs.map(q => q.el), d.g.atoms.map(a => a.v));
      // lone pairs push the net dipole toward themselves (asymmetric molecules)
      const asym = d.g.lps.length && !['linear', 'square planar'].includes(d.g.shape[0]); if (asym) d.g.lps.forEach(a => { for (let k = 0; k < 3; k++) v[k] += 0.6 * a.v[k]; });
      const mag = Math.hypot(v[0], v[1], v[2]); const symmetric = mag < 0.15 || (['linear', 'trigonal planar', 'tetrahedral', 'trigonal bipyramidal', 'octahedral', 'square planar'].includes(d.g.shape[0]) && new Set(d.outs.map(q => q.el)).size === 1);
      d.polar = !symmetric;
      if (!symmetric) { const n2 = Math.hypot(v[0], v[1]) || 1; const ux = v[0] / n2, uy = -v[1] / n2; let px = -uy, py = ux; if (px < -0.1 || (Math.abs(px) <= 0.1 && py < 0)) { px = -px; py = -py; }
        const Lr = L * 1.3, cxA = x + px * L * 1.45, cyA = y + py * L * 1.45; const sx = cxA - ux * Lr / 2, sy = cyA - uy * Lr / 2, ex = cxA + ux * Lr / 2, ey = cyA + uy * Lr / 2;
        const col = S.mode === 'color' ? '#1f4fa3' : '#000'; g += CF.arrow(sx, sy, ex, ey, {c: col, w: lw * 1.6, hl: fs * 0.55});
        const tx = sx + ux * Lr * 0.12, ty = sy + uy * Lr * 0.12; g += `<line x1="${f(tx + uy * fs * 0.22)}" y1="${f(ty - ux * fs * 0.22)}" x2="${f(tx - uy * fs * 0.22)}" y2="${f(ty + ux * fs * 0.22)}" stroke="${col}" stroke-width="${f(lw * 1.6)}"/>`; } }
  }
  if (p.partial) { const ENc = M.EN[d.cel] || 2.5; pos.forEach((q, i) => { const dEN = (M.EN[d.outs[i].el] || 2.5) - ENc; if (Math.abs(dEN) < 0.3) return; const dx = q.x - x, dy = q.y - y, len = Math.hypot(dx, dy);
      g += text(q.x + dx / len * fs * 0.85, q.y + dy / len * fs * 0.85 + fs * 0.3, dEN > 0 ? 'δ−' : 'δ+', {fs: fs * 0.62, a: 'middle', halo: true}); });
    if (pos.some((q, i) => Math.abs((M.EN[d.outs[i].el] || 2.5) - ENc) >= 0.3)) { const avg = d.outs.reduce((s, q) => s + (M.EN[q.el] || 2.5) - ENc, 0); g += text(x - fs * 0.75, y - fs * 0.55, avg > 0 ? 'δ+' : 'δ−', {fs: fs * 0.62, a: 'middle', halo: true}); } }
  if (p.angle && d.g.atoms.length >= 2) { const ip = pos.filter(q => q.st === 'p'); let a = null, b = null, bestS = 9; ip.forEach((u, i) => ip.slice(i + 1).forEach(v => { let s = Math.abs(Math.atan2(u.y - y, u.x - x) - Math.atan2(v.y - y, v.x - x)); if (s > Math.PI) s = 2 * Math.PI - s; if (s > 0.2 && s < bestS) { bestS = s; a = u; b = v; } })); if (a && b) { const a1 = Math.atan2(a.y - y, a.x - x), a2 = Math.atan2(b.y - y, b.x - x); const R = L * 0.38;
      let d1 = a1, d2 = a2; if (((d2 - d1) + 2 * Math.PI) % (2 * Math.PI) > Math.PI) [d1, d2] = [d2, d1]; const sweep = ((d2 - d1) + 2 * Math.PI) % (2 * Math.PI);
      under += `<path d="M${f(x + R * Math.cos(d1))},${f(y + R * Math.sin(d1))} A${f(R)},${f(R)} 0 0 1 ${f(x + R * Math.cos(d2))},${f(y + R * Math.sin(d2))}" fill="none" stroke="${S.mute}" stroke-width="${f(lw * 0.7)}"/>`;
      const mid = d1 + sweep / 2; g += text(x + (R + fs * 0.75) * Math.cos(mid), y + (R + fs * 0.75) * Math.sin(mid) + fs * 0.3, d.g.shape[1].startsWith('<') ? d.g.shape[1].replace('<', '<') : d.g.shape[1].split(' ')[0], {fs: fs * 0.62, a: 'middle', halo: true}); } }
  return under + g;
}
function vseprRender(p, S, W, H, cm) {
  const keys = String(p.list || '').split(/[,\s]+/).filter(k => M.LIB[k]); const mk = keys.length ? keys : [p.mol];
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.4;
  const panels = []; mk.forEach(k => { const d = vseprData(k, p.rule); if (p.pair && mk.length === 1) { panels.push({d, kind: 'edg'}); panels.push({d, kind: 'mol'}); } else panels.push({d, kind: 'mol'}); });
  const capLines = (p.shapeName ? 1 : 0) + (p.names ? 1 : 0); const capH = capLines * fs * 1.35 + fs * 0.4;
  const cw = W / panels.length; const L = Math.min(cw / 3.6, (H - top - capH) / 3.3) * p.size;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  const facts = [];
  panels.forEach((pn, i) => { const cx = cw * (i + 0.5), cy = top + (H - top - capH) / 2 + L * 0.1; const d = pn.d;
    const opts = pn.kind === 'edg' ? {lp: true} : {lp: p.showLP !== 'none', ghostLP: p.showLP === 'ghost'};
    const pp = pn.kind === 'edg' ? {...p, bondDip: false, netDip: false, partial: false} : p;
    svg += `<g data-lid="v${i}"${CF.off['v' + i] ? ` transform="translate(${f(CF.off['v' + i][0])} ${f(CF.off['v' + i][1])})"` : ''}>${drawVsepr(d, cx, cy, L, S, {...pp, lpStyle: pn.kind === 'edg' ? 'lobe' : p.lpStyle}, opts)}</g>`;
    let y = H - capH + fs * 1.1; if (p.shapeName) { const t = pn.kind === 'edg' ? CF.t`Electron domains: ${geometryName(d.g.edg)}` : (p.pair && mk.length === 1 ? CF.t`Molecular shape: ${geometryName(d.g.shape[0])}` : geometryName(d.g.shape[0])); svg += text(cx, y, t, {fs: fs * 0.95, a: 'middle', id: 'sn' + i}); y += fs * 1.35; }
    if (p.names && !(p.pair && i === 0 && mk.length === 1 && false)) svg += text(cx, y, M.label(d.m.f), {fs: fs * 0.95, a: 'middle', rich: 'auto', b: true, id: 'nm' + i});
    if (pn.kind === 'mol') facts.push(CF.t`${d.m.f.replace('^', '')}: ${d.g.steric} electron domains (${d.outs.length} bonded, ${lonePairs(d.g.lp)}): ${geometryName(d.g.edg)}; shape ${geometryName(d.g.shape[0])}; ideal angle ${angleName(d.g.shape[1])}; hybridization ${M.HYB[d.g.steric] || '—'}${p.netDip ? `; ${d.polar ? CF.t('polar') : CF.t('nonpolar')}` : ''}`);
  });
  return {body: svg, facts, key: facts.join(' | ')};
}
const VS = ['co2', 'bf3', 'so2', 'ch4', 'nh3', 'h2o', 'pcl5', 'sf4', 'clf3', 'xef2', 'sf6', 'brf5', 'xef4', 'ch2o', 'hcn', 'nf3', 'h3o', 'nh4', 'ccl4', 'ch3cl', 'ch2cl2', 'chcl3', 'h2s', 'of2', 'pcl3', 'so3', 'no3', 'co3', 'becl2', 'i3', 'icl4', 'clo3', 'so4', 'po4', 'clo4', 'hcl', 'hf'];
CF.register({
  render: vseprRender, id: 'vsepr', label: CF.t('VSEPR shapes'), group: 'Molecules',
  defaults: {mol: 'nh3', list: '', rule: 'fc', pair: false, showLP: 'show', lpStyle: 'lobe', orders: false, bondDip: false, netDip: false, partial: false, angle: false, shapeName: true, names: true, boldCentral: false, size: 1, atomScale: 1},
  note: CF.t('Wedges come toward you, hashed bonds go away. Lone pairs on the central atom set the shape. Dipole arrows point toward the more electronegative atom; the net dipole is the vector sum.'),
  controls: p => FS(CF.t('Molecule'), ctl('fig', 'mol', CF.t('Molecule or ion'), 'sel', p, {opts: VS.filter(k => M.LIB[k]).map(k => [k, `${M.LIB[k].f.replace(/\^/g, '')}  ${M.LIB[k].name}`])}) + ctl('fig', 'list', CF.t('Or several, by key (co2, so2, h2o...)'), 'text', p, {wide: true}) + ctl('fig', 'pair', CF.t('Electron-domain geometry beside the shape'), 'chk', p))
    + FS(CF.t('Drawing'), ctl('fig', 'showLP', CF.t('Lone pairs on the central atom'), 'sel', p, {opts: [['show', CF.t('Show')], ['ghost', CF.t('Outline only')], ['none', CF.t('Hide')]]}) + ctl('fig', 'lpStyle', CF.t('Lone pair style'), 'sel', p, {opts: [['lobe', CF.t('Lobes')], ['dots', CF.t('Dot pairs')]]}) + ctl('fig', 'orders', CF.t('Show double and triple bonds (in-plane bonds)'), 'chk', p) + ctl('fig', 'angle', CF.t('Bond angle'), 'chk', p) + ctl('fig', 'boldCentral', CF.t('Bold central atom'), 'chk', p))
    + FS(CF.t('Polarity'), ctl('fig', 'bondDip', CF.t('Bond dipole arrows'), 'chk', p) + ctl('fig', 'netDip', CF.t('Net molecular dipole'), 'chk', p) + ctl('fig', 'partial', CF.t('Partial charges (δ+, δ−)'), 'chk', p))
    + FS(CF.t('Labels'), ctl('fig', 'shapeName', CF.t('Name the shape'), 'chk', p) + ctl('fig', 'names', CF.t('Formula'), 'chk', p) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  varyDefaults: {vMol: true},
  varyControls: o => ctl('vt', 'vMol', CF.t('Different molecule on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, ['co2', 'bf3', 'so2', 'ch4', 'nh3', 'h2o', 'pcl5', 'sf4', 'clf3', 'xef2', 'sf6', 'xef4', 'ch2o', 'nf3', 'h2s', 'pcl3']); return Array.from({length: n}, (_, i) => ({...base, mol: o.vMol ? pool[i % pool.length] : base.mol, list: o.vMol ? '' : base.list})); },
  fileName: p => 'vsepr-' + (p.list ? 'set' : p.mol),
  test: {vseprData}
});
})();

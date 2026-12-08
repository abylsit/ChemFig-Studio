/* Intermolecular forces: hydrogen bonds, dipole-dipole, ion-dipole, London dispersion, drawn between real structures. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF; const M = CF.M;
const NONPOLAR = new Set(['h2', 'f2', 'cl2', 'br2', 'i2', 'n2', 'o2', 'ch4', 'ccl4', 'cf4', 'co2', 'cs2', 'becl2', 'bf3', 'bh3', 'c2h4', 'c2h2', 'c2h6', 'sicl4', 'pcl5', 'sf6', 'xef2', 'xef4', 'so3']);
const NOBLE = {he: 'He', ne: 'Ne', ar: 'Ar', kr: 'Kr', xe: 'Xe'};
const NOBLE_R = {He: 0.32, Ne: 0.4, Ar: 0.55, Kr: 0.62, Xe: 0.72};
const IONS = {'li+': ['Li', 1, 0.32], 'na+': ['Na', 1, 0.42], 'k+': ['K', 1, 0.56], 'mg2+': ['Mg', 2, 0.32], 'ca2+': ['Ca', 2, 0.45], 'al3+': ['Al', 3, 0.28], 'f-': ['F', -1, 0.56], 'cl-': ['Cl', -1, 0.72], 'br-': ['Br', -1, 0.8], 'i-': ['I', -1, 0.92]};
const FORCE = {hb: CF.t('Hydrogen bonding'), dd: CF.t('Dipole–dipole'), id: CF.t('Ion–dipole'), ldf: CF.t('London dispersion'), did: CF.t('Dipole–induced dipole'), ii: CF.t('Ion–ion')};
const kind = k => IONS[k] ? 'ion' : NOBLE[k] ? 'noble' : M.LIB[k] ? 'mol' : null;
const isPolar = k => kind(k) === 'mol' && !NONPOLAR.has(k);
const st0 = k => M.structures(k, 'fc')[0];
const hetero = el => el === 'N' || el === 'O' || el === 'F';
function donors(k) { if (kind(k) !== 'mol') return []; const m = M.LIB[k]; const out = []; m.bonds.forEach(([a, b]) => { const A = m.atoms[a][0], B = m.atoms[b][0]; if (A === 'H' && hetero(B)) out.push([a, b]); if (B === 'H' && hetero(A)) out.push([b, a]); }); return out; }
function acceptors(k) { if (kind(k) !== 'mol') return []; const m = M.LIB[k], st = st0(k); const r = m.atoms.map((a, i) => i).filter(i => hetero(m.atoms[i][0]) && st.lps[i] > 0); return r.sort((a, b) => 'ONF'.indexOf(m.atoms[a][0]) - 'ONF'.indexOf(m.atoms[b][0])); }
// what forces act between a and b, strongest first
function forces(a, b) { const ka = kind(a), kb = kind(b); const L = [];
  if (ka === 'ion' && kb === 'ion') return ['ii'];
  if ((ka === 'ion' && isPolar(b)) || (kb === 'ion' && isPolar(a))) L.push('id');
  if ((donors(a).length && acceptors(b).length) || (donors(b).length && acceptors(a).length)) L.push('hb');
  if (isPolar(a) && isPolar(b)) L.push('dd');
  if ((isPolar(a) && kb !== 'ion' && !isPolar(b)) || (isPolar(b) && ka !== 'ion' && !isPolar(a))) L.push('did');
  if (ka !== 'ion' && kb !== 'ion') L.push('ldf');
  return L; }
/* ---------- placed molecules in bond-unit world coordinates (y up) ---------- */
const rotv = (v, t) => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)];
const ang = v => Math.atan2(v[1], v[0]); const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
function placeMol(k, rot, tx, ty) { const m = M.LIB[k]; const atoms = m.atoms.map(a => { const r = rotv([a[1], a[2]], rot); return [a[0], r[0] + tx, r[1] + ty]; }); return {k, type: 'mol', m: {...m, atoms}, st: st0(k)}; }
function placeAtom(k, tx, ty) { if (IONS[k]) { const [el, q, r] = IONS[k]; return {k, type: 'ion', el, q, r, x: tx, y: ty}; } const el = NOBLE[k]; return {k, type: 'noble', el, r: NOBLE_R[el], x: tx, y: ty}; }
const at = (P, i) => [P.m.atoms[i][1], P.m.atoms[i][2]];
function dipole(k) { const m = M.LIB[k], st = st0(k); let v = [0, 0];
  m.bonds.forEach(([a, b]) => { const d = M.EN[m.atoms[b][0]] - M.EN[m.atoms[a][0]]; const u = unit([m.atoms[b][1] - m.atoms[a][1], m.atoms[b][2] - m.atoms[a][2]]); v = [v[0] + d * u[0], v[1] + d * u[1]]; });
  m.atoms.forEach((a, i) => { if (!st.lps[i]) return; const nb = M.neighbors(m, i); if (!nb.length) return; let c = [0, 0]; nb.forEach(([j]) => { c = [c[0] + m.atoms[j][1] - a[1], c[1] + m.atoms[j][2] - a[2]]; }); if (Math.hypot(c[0], c[1]) > 0.2) { const u = unit(c); v = [v[0] - 0.4 * st.lps[i] * u[0], v[1] - 0.4 * st.lps[i] * u[1]]; } });
  return Math.hypot(v[0], v[1]) < 0.05 ? [1, 0] : v; }
const center = k => { const m = M.LIB[k]; const xs = m.atoms.map(a => a[1]), ys = m.atoms.map(a => a[2]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
// place k so its local point lp, after rotation turning local vector lv to world direction wd, lands at world point wp
function placeBy(k, lp, lv, wd, wp) { const t = ang(wd) - ang(lv); const r = rotv(lp, t); return placeMol(k, t, wp[0] - r[0], wp[1] - r[1]); }
const local = (k, i) => [M.LIB[k].atoms[i][1], M.LIB[k].atoms[i][2]];
function nbCentroidDir(k, i) { const m = M.LIB[k]; const nb = M.neighbors(m, i); if (!nb.length) return [1, 0]; let c = [0, 0]; nb.forEach(([j]) => { c = [c[0] + m.atoms[j][1] - m.atoms[i][1], c[1] + m.atoms[j][2] - m.atoms[i][2]]; }); return Math.hypot(c[0], c[1]) < 0.1 ? [1, 0] : unit(c); }
const GAP = 1.75;
// acceptor of molecule k sits at world point hp + dir*GAP with its lone-pair side facing back along dir
function attachAcceptor(hp, dir, k) { const x = acceptors(k)[0]; return {P: placeBy(k, local(k, x), nbCentroidDir(k, x), dir, [hp[0] + dir[0] * GAP, hp[1] + dir[1] * GAP]), x}; }
// donor H of molecule k sits at world point xp + dir*GAP with its H pointing back along -dir
function attachDonor(xp, dir, k, which = 0) { const [h, d] = donors(k)[which % donors(k).length]; const lv = [local(k, d)[0] - local(k, h)[0], local(k, d)[1] - local(k, h)[1]]; return {P: placeBy(k, local(k, h), lv, dir, [xp[0] + dir[0] * GAP, xp[1] + dir[1] * GAP]), h}; }
/* ---------- scenes: {items:[placed], links:[{a:[x,y], b:[x,y], t, label}], deltas:[{x,y,s}], clouds:[{item, shift}]} ---------- */
function pairScene(a, b, o) {
  const F = forces(a, b); const main = o.force && F.includes(o.force) ? o.force : F[0]; const sc = {items: [], links: [], deltas: [], clouds: [], force: main, all: F, a, b};
  const ka = kind(a), kb = kind(b);
  if (main === 'hb') { let D = a, A = b; if (!(donors(a).length && acceptors(b).length)) { D = b; A = a; }
    const [h, d] = donors(D)[0]; const lv = [local(D, h)[0] - local(D, d)[0], local(D, h)[1] - local(D, d)[1]]; const P = placeBy(D, local(D, d), lv, [1, 0], [0, 0]);
    const hp = at(P, h); const {P: Q, x} = attachAcceptor(hp, [1, 0], A); sc.items.push(P, Q); sc.links.push({a: hp, b: at(Q, x), t: 'hb'});
    sc.deltas.push({x: hp[0], y: hp[1], s: '+', ref: at(P, d)}, {x: at(Q, x)[0], y: at(Q, x)[1], s: '−', ref: hp}); sc.deltas.push({x: at(P, d)[0], y: at(P, d)[1], s: '−', ref: hp}); return sc; }
  if (main === 'id' || main === 'ii') { const ion = ka === 'ion' ? a : b, mol = ion === a ? b : a; const I = placeAtom(ion, 0, 0); sc.items.push(I);
    if (main === 'ii') { const J = placeAtom(mol, I.r + IONS[mol][2] + 0.25, 0); sc.items.push(J); sc.links.push({a: [I.x + I.r, 0], b: [J.x - J.r, 0], t: 'ii', raw: true}); return sc; }
    if (I.q > 0) { const dv = dipole(mol); const c = center(mol); // negative end faces the cation
      const m = M.LIB[mol]; let best = 0, bp = -1e9; m.atoms.forEach((q, i) => { const pr = (q[1] - c[0]) * dv[0] + (q[2] - c[1]) * dv[1]; if (pr > bp) { bp = pr; best = i; } });
      const P = placeBy(mol, local(mol, best), [-dv[0], -dv[1]], [1, 0], [I.r + 1.25, 0]); sc.items.push(P); sc.links.push({a: [I.x + I.r, 0], b: at(P, best), t: 'id', from: 'edge'}); sc.deltas.push({x: at(P, best)[0], y: at(P, best)[1], s: '−', ref: [0, 0]}); }
    else { const dn = donors(mol); let h, d; if (dn.length) [h, d] = dn[0]; else { const m = M.LIB[mol]; const dv = dipole(mol), c = center(mol); let bp = 1e9; m.atoms.forEach((q, i) => { const pr = (q[1] - c[0]) * dv[0] + (q[2] - c[1]) * dv[1]; if (pr < bp) { bp = pr; h = i; } }); d = (M.neighbors(m, h)[0] || [h])[0]; }
      const lv = [local(mol, d)[0] - local(mol, h)[0], local(mol, d)[1] - local(mol, h)[1]]; const P = placeBy(mol, local(mol, h), lv, [1, 0], [I.r + 1.0, 0]); sc.items.push(P); sc.links.push({a: [I.x + I.r, 0], b: at(P, h), t: 'id', from: 'edge'}); sc.deltas.push({x: at(P, h)[0], y: at(P, h)[1], s: '+', ref: [0, 0]}); }
    return sc; }
  // dipole-dipole, dipole-induced dipole, dispersion: line up side by side along x
  const ends = k => { const m = M.LIB[k]; let neg = 0; m.atoms.forEach((q, i) => { if (M.EN[q[0]] > M.EN[m.atoms[neg][0]]) neg = i; }); const nb = M.neighbors(m, neg); let pos = nb.length ? nb[0][0] : neg; nb.forEach(([j]) => { if (M.EN[m.atoms[j][0]] < M.EN[m.atoms[pos][0]]) pos = j; }); return [pos, neg]; };
  const place = (k, x0) => { if (kind(k) !== 'mol') return placeAtom(k, x0, 0); const dv = isPolar(k) ? (() => { const [ps, ng] = ends(k); return [local(k, ng)[0] - local(k, ps)[0], local(k, ng)[1] - local(k, ps)[1]]; })() : (M.LIB[k].atoms.length > 1 ? (() => { const m = M.LIB[k]; let far = [1, 0], fd = 0; m.atoms.forEach(p => m.atoms.forEach(q => { const d = Math.hypot(p[1] - q[1], p[2] - q[2]); if (d > fd) { fd = d; far = [q[1] - p[1], q[2] - p[2]]; } })); return far; })() : [1, 0]);
    const c = center(k); return placeBy(k, c, dv, [1, 0], [x0, 0]); };
  const ext = P => P.type === 'mol' ? {x0: Math.min(...P.m.atoms.map(q => q[1])), x1: Math.max(...P.m.atoms.map(q => q[1]))} : {x0: P.x - P.r, x1: P.x + P.r};
  const A = place(a, 0); const ea = ext(A); let B = place(b, 0); const eb = ext(B); const sh = ea.x1 - eb.x0 + (main === 'ldf' ? 1.6 : 1.9);
  B = B.type === 'mol' ? place(b, sh) : placeAtom(b, sh, 0);
  sc.items.push(A, B);
  const endAtom = (P, side) => { if (P.type !== 'mol') return [P.x + side * P.r, P.y]; let best = null, bx = -1e9; P.m.atoms.forEach(q => { const v = side * q[1] - Math.abs(q[2]) * 0.3; if (v > bx) { bx = v; best = q; } }); return [best[1], best[2]]; };
  let aR = endAtom(A, 1), bL = endAtom(B, -1); if (isPolar(a)) aR = at(A, ends(a)[1]); if (isPolar(b)) { const t = at(B, ends(b)[0]); const clear = B.m.atoms.every((q, i) => { if (q[1] === t[0] && q[2] === t[1]) return true; const vx = t[0] - aR[0], vy = t[1] - aR[1], L2 = vx * vx + vy * vy; const u = Math.max(0, Math.min(1, ((q[1] - aR[0]) * vx + (q[2] - aR[1]) * vy) / L2)); return Math.hypot(aR[0] + u * vx - q[1], aR[1] + u * vy - q[2]) > 0.45; }); if (clear) bL = t; }
  if (main === 'dd') { sc.links.push({a: aR, b: bL, t: 'dd'}); sc.deltas.push({x: aR[0], y: aR[1], s: '−', ref: [aR[0] - 1, aR[1]]}, {x: bL[0], y: bL[1], s: '+', ref: [bL[0] + 1, bL[1]]}); const aL = at(A, ends(a)[0]), bR = at(B, ends(b)[1]); sc.deltas.push({x: aL[0], y: aL[1], s: '+', ref: [aL[0] + 1, aL[1]]}, {x: bR[0], y: bR[1], s: '−', ref: [bR[0] - 1, bR[1]]}); }
  else { // dispersion or dipole-induced dipole: electron clouds shifted toward +x
    if (main === 'ldf') sc.clouds.push({item: 0, cap: CF.t('instantaneous dipole')}); else { const aL = isPolar(a) ? at(A, ends(a)[0]) : endAtom(A, -1); sc.deltas.push({x: aR[0], y: aR[1], s: '−', ref: [aR[0] - 1, aR[1]]}, {x: aL[0], y: aL[1], s: '+', ref: [aL[0] + 1, aL[1]]}); }
    sc.clouds.push({item: 1, cap: CF.t('induced dipole'), flip: main === 'did'}); sc.links.push({a: aR, b: bL, t: main}); }
  return sc;
}
function networkScene(k, o) { const sc = {items: [], links: [], deltas: [], clouds: [], force: 'hb', all: forces(k, k), a: k, b: k};
  const dn = donors(k), ac = acceptors(k); if (!dn.length || !ac.length) return pairScene(k, k, o);
  const [h, d] = dn[0]; const lv = [local(k, h)[0] - local(k, d)[0], local(k, h)[1] - local(k, d)[1]]; const P = placeBy(k, local(k, d), lv, [Math.cos(0.5), Math.sin(0.5)], [0, 0]); sc.items.push(P);
  // donate from every N/O/F-H of the center molecule
  dn.slice(0, 2).forEach(([hh, dd]) => { const dir = unit([at(P, hh)[0] - at(P, dd)[0], at(P, hh)[1] - at(P, dd)[1]]); const {P: Q, x} = attachAcceptor(at(P, hh), dir, k); sc.items.push(Q); sc.links.push({a: at(P, hh), b: at(Q, x), t: 'hb'}); });
  // accept at the center's acceptor along its lone pair directions
  const x = ac[0]; const xp = at(P, x); const nb = M.neighbors(P.m, x); let c = [0, 0]; nb.forEach(([j]) => { c = [c[0] + at(P, j)[0] - xp[0], c[1] + at(P, j)[1] - xp[1]]; }); const back = unit([-c[0], -c[1]]);
  const nlp = Math.min(2, P.st.lps[x]); const spread = nlp === 2 ? [-0.95, 0.95] : [0];
  spread.forEach(s => { const dir = rotv(back, s); const {P: Q, h: hq} = attachDonor(xp, dir, k); sc.items.push(Q); sc.links.push({a: at(Q, hq), b: xp, t: 'hb'}); });
  return sc; }
function chainScene(k, n, o) { const sc = {items: [], links: [], deltas: [], clouds: [], force: forces(k, k)[0], all: forces(k, k), a: k, b: k}; if (!donors(k).length || !acceptors(k).length) return pairScene(k, k, o);
  const [h, d] = donors(k)[0]; let dir = [Math.cos(-0.35), Math.sin(-0.35)]; const lv = [local(k, h)[0] - local(k, d)[0], local(k, h)[1] - local(k, d)[1]]; let P = placeBy(k, local(k, d), lv, dir, [0, 0]); sc.items.push(P);
  for (let i = 1; i < n; i++) { const hp = at(P, h); const nd = unit([hp[0] - at(P, d)[0], hp[1] - at(P, d)[1]]); const {P: Q, x} = attachAcceptor(hp, nd, k);
    // keep the chain going: turn the next molecule about its acceptor to avoid the previous ones and keep its own H heading along a zigzag
    const want = ang(rotv([1, 0], i % 2 ? 0.35 : -0.35)); const xpw = at(Q, x); const prev = sc.items.flatMap(R => R.m.atoms.map(q => [q[1], q[2]]));
    let Q2 = Q, bs = -1e9; for (let t = -1.4; t <= 1.41; t += 0.1) { const atoms = Q.m.atoms.map(q => { const r = rotv([q[1] - xpw[0], q[2] - xpw[1]], t); return [q[0], r[0] + xpw[0], r[1] + xpw[1]]; }); const C = {...Q, m: {...Q.m, atoms}};
      let md = 9; atoms.forEach(q => prev.forEach(r => { md = Math.min(md, Math.hypot(q[1] - r[0], q[2] - r[1])); })); const hd = ang([atoms[h][1] - atoms[d][1], atoms[h][2] - atoms[d][2]]);
      const sc2 = Math.min(md, 1.4) * 4 - Math.abs(Math.atan2(Math.sin(hd - want), Math.cos(hd - want))) - Math.abs(t) * 0.3; if (sc2 > bs) { bs = sc2; Q2 = C; } }
    sc.items.push(Q2); sc.links.push({a: hp, b: at(Q2, x), t: 'hb'}); P = Q2; }
  return sc; }
function bbox(sc) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const add = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  sc.items.forEach(P => { if (P.type === 'mol') P.m.atoms.forEach(q => add(q[1], q[2], 0.55)); else add(P.x, P.y, P.r + 0.2); }); sc.clouds.forEach(c => { const P = sc.items[c.item]; if (P.type !== 'mol') add(P.x, P.y, P.r + 0.6); }); return {x0, x1, y0, y1, w: x1 - x0, h: y1 - y0}; }
function drawScene(sc, X0, Y0, U, S, p, lid) { // X0,Y0: screen point of world origin
  const fs = U * 0.36 * (p.atomScale || 1); const lw = Math.max(1, S.lw * 1.1); const col = S.mode === 'color'; const linkC = col ? '#1f5fbf' : '#000'; let under = '', g = '', over = '';
  const sx = x => X0 + x * U, sy = y => Y0 - y * U;
  sc.clouds.forEach((c, ci) => { const P = sc.items[c.item]; let cx, cy, rx, ry; if (P.type === 'mol') { const xs = P.m.atoms.map(q => q[1]), ys = P.m.atoms.map(q => q[2]); cx = (Math.min(...xs) + Math.max(...xs)) / 2; cy = (Math.min(...ys) + Math.max(...ys)) / 2; rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.6; ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 0.6; } else { cx = P.x; cy = P.y; rx = ry = P.r + 0.55; }
    const id = `cl${lid}${ci}`; under += `<defs><radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5" fx="0.82" fy="0.5"><stop offset="0" stop-color="${col ? '#6f8fd8' : '#555'}" stop-opacity="0.75"/><stop offset="1" stop-color="${col ? '#6f8fd8' : '#555'}" stop-opacity="0.06"/></radialGradient></defs>`;
    under += `<ellipse cx="${f(sx(cx))}" cy="${f(sy(cy))}" rx="${f(rx * U)}" ry="${f(ry * U)}" fill="url(#${id})" stroke="${col ? '#6f8fd8' : '#777'}" stroke-width="${f(lw * 0.6)}" stroke-dasharray="${f(lw * 2)} ${f(lw * 2)}"/>`;
    if (p.deltas) { const dx = rx * 0.72 * U, dy = ry * 0.72 * U; over += text(sx(cx) - dx, sy(cy) - dy + fs * 0.2, 'δ+', {fs: fs * 0.6, a: 'middle', halo: true}) + text(sx(cx) + dx, sy(cy) - dy + fs * 0.2, 'δ−', {fs: fs * 0.6, a: 'middle', halo: true}); }
    if (p.cloudCaps) over += text(sx(cx), sy(cy - ry) + fs * 0.9, c.cap, {fs: fs * 0.5, a: 'middle', c: S.mute}); });
  sc.items.forEach(P => { if (P.type === 'mol') { g += M.draw(P.m, P.st, X0, Y0, U, S, {mode: p.lp ? 'complete' : 'nolp', fc: false, brackets: false, atomScale: p.atomScale}).svg; return; }
    const x = sx(P.x), y = sy(P.y), r = P.r * U;
    if (P.type === 'ion') { const fill = col ? (P.q > 0 ? '#cfe0ff' : '#ffd8cc') : '#fff'; g += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="#000" stroke-width="${f(lw)}"/>` + `<text x="${f(x)}" y="${f(y + fs * 0.3)}" text-anchor="middle" font-size="${f(fs * 0.85)}">${P.el}<tspan dy="${f(-fs * 0.38)}" font-size="${f(fs * 0.55)}">${M.qs(P.q)}</tspan></text>`; }
    else g += `<text x="${f(x)}" y="${f(y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}">${P.el}</text>`; });
  const r0 = fs * 0.62;
  sc.links.forEach((L, i) => { let a = [sx(L.a[0]), sy(L.a[1])], b = [sx(L.b[0]), sy(L.b[1])]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    const sa = L.from === 'edge' ? fs * 0.15 : r0, sb = r0; a = [a[0] + u[0] * sa, a[1] + u[1] * sa]; b = [b[0] - u[0] * sb, b[1] - u[1] * sb];
    if (L.t === 'ldf' || L.t === 'did') return;
    g += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${linkC}" stroke-width="${f(lw * 1.2)}" stroke-dasharray="${f(lw * (L.t === 'hb' ? 1.2 : 3))} ${f(lw * 2.2)}" stroke-linecap="round"/>`;
    if (p.linkLabels && i === 0) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let an = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (an > 90) an -= 180; if (an < -90) an += 180; const ar = an * Math.PI / 180; over += `<g transform="translate(${f(mx - Math.sin(ar) * fs * 0.85)} ${f(my + Math.cos(ar) * fs * 0.85)}) rotate(${f(an)})">` + text(0, 0, {hb: CF.t('hydrogen bond'), dd: CF.t('dipole–dipole'), id: CF.t('ion–dipole'), ii: CF.t('ion–ion')}[L.t] || '', {fs: fs * 0.5, a: 'middle', c: linkC, halo: true}) + '</g>'; } });
  if (p.deltas) { const bondDirs = (x, y) => { const out = []; sc.items.forEach(P => { if (P.type !== 'mol') return; P.m.atoms.forEach((q, i) => { if (Math.hypot(q[1] - x, q[2] - y) > 1e-6) return; M.neighbors(P.m, i).forEach(([j]) => out.push(Math.atan2(-(P.m.atoms[j][2] - y), P.m.atoms[j][1] - x))); if (p.lp) { const pts = P.m.atoms.map(a => ({x: a[1], y: -a[2]})); M.lpSlots(pts, P.m, i, P.st.lps[i]).forEach(a => out.push(a)); } }); }); return out; };
    sc.deltas.forEach(D => { const used = bondDirs(D.x, D.y); if (D.ref) used.push(Math.atan2(-(D.ref[1] - D.y), D.ref[0] - D.x)); let best = -Math.PI / 2, bd = -1;
      [-90, -45, -135, 0, 180, 45, 135, 90].forEach((dg, ci) => { const a = dg * Math.PI / 180; let m = 9; used.forEach(u => { const x = Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u))); if (x < m) m = x; }); if (m - ci * 0.02 > bd) { bd = m - ci * 0.02; best = a; } });
      const r = fs * 1.0; over += text(sx(D.x) + Math.cos(best) * r, sy(D.y) + Math.sin(best) * r + fs * 0.2, 'δ' + D.s, {fs: fs * 0.6, a: 'middle', c: col ? (D.s === '+' ? '#1f5fbf' : '#c0262d') : '#000', halo: true}); }); }
  return under + g + over;
}
function parsePairs(s) { return String(s || '').split(',').map(t => t.trim().toLowerCase()).filter(Boolean).map(t => { const [a, b] = t.split('/').map(x => x.trim()); return [a, b || a]; }).filter(([a, b]) => kind(a) && kind(b)); }
function imfRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const capH = p.caption !== 'none' ? fs * (p.caption === 'all' ? 2.9 : 1.9) : fs * 0.4;
  let scenes; const L = parsePairs(p.list);
  if (p.scene === 'compare' && L.length) scenes = L.map(([a, b]) => pairScene(a, b, {}));
  else if (p.scene === 'network') scenes = [networkScene(p.a, p)];
  else if (p.scene === 'chain') scenes = [chainScene(p.a, Math.max(2, Math.min(5, p.n | 0)), p)];
  else scenes = [pairScene(p.a, p.b, {force: p.force === 'auto' ? '' : p.force})];
  const n = scenes.length; const boxes = scenes.map(bbox); let best = null;
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols); const cw = W / cols, ch = (H - top) / rows - capH; const u = Math.min(...boxes.map(b => Math.min(cw / (b.w + 1.4), ch / (b.h + 1.6)))); if (!best || u > best.u * 1.05) best = {cols, rows, u, cw, ch}; }
  const {cols, cw: cellW, ch: cellH} = best; const U = Math.min(best.u, fs * 3.6) * p.size;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  scenes.forEach((sc, i) => { const b = boxes[i]; const col = i % cols, row = Math.floor(i / cols); const cy0 = top + row * (cellH + capH);
    const X0 = col * cellW + cellW / 2 - (b.x0 + b.w / 2) * U, Y0 = cy0 + cellH / 2 + (b.y0 + b.h / 2) * U;
    svg += `<g data-lid="s${i}"${CF.off['s' + i] ? ` transform="translate(${f(CF.off['s' + i][0])} ${f(CF.off['s' + i][1])})"` : ''}>${drawScene(sc, X0, Y0, U, S, p, i)}</g>`;
    const lab = `${nm(sc.a)}${p.scene === 'pair' || p.scene === 'compare' ? CF.t(' and ||pair') + nm(sc.b) : ''}`;
    const cx = col * cellW + cellW / 2; const capY = cy0 + cellH + fs * 1.15;
    if (p.caption !== 'none') { svg += text(cx, capY, p.caption === 'pair' ? lab : FORCE[sc.force], {fs, a: 'middle', rich: 'auto', b: p.caption !== 'pair', id: 'c' + i});
      if (p.caption === 'all') svg += text(cx, capY + fs * 1.3, (n > 1 ? '' : lab + ': ') + sc.all.map(x => FORCE[x].toLowerCase()).join(', '), {fs: fs * 0.78, a: 'middle', rich: 'auto', c: S.mute, id: 'd' + i}); }
  });
  const facts = scenes.map(sc => CF.t`${nm(sc.a).replace(/[_{}^]/g, '')} with ${nm(sc.b).replace(/[_{}^]/g, '')}: strongest ${FORCE[sc.force].toLowerCase()}; all forces present: ${sc.all.map(x => FORCE[x].toLowerCase()).join(', ')}`);
  return {body: svg, facts, key: facts.join(' | ')};
}
const nm = k => IONS[k] ? IONS[k][0] + '^{' + M.qs(IONS[k][1]) + '}' : NOBLE[k] || M.label(M.LIB[k].f);
const SPOPTS = () => [...Object.keys(NOBLE).map(k => [k, CF.t`${NOBLE[k]} (atom)`]), ...Object.keys(IONS).map(k => [k, CF.t`${IONS[k][0] + M.qs(IONS[k][1])} (ion)`]), ...M.KEYS.filter(k => !M.LIB[k].q).map(k => [k, `${M.LIB[k].f}  ${M.LIB[k].name}`])];
CF.register({
  render: imfRender, id: 'imf', label: CF.t('Intermolecular forces'), group: 'Molecules',
  defaults: {scene: 'pair', a: 'h2o', b: 'h2o', force: 'auto', n: 3, list: 'h2o/h2o, hcl/hcl, ch4/ch4, na+/h2o', lp: true, deltas: true, linkLabels: true, cloudCaps: true, caption: 'force', size: 1, atomScale: 1},
  note: CF.t('Hydrogen bonds are drawn from an H on N, O or F to a lone pair on N, O or F of the next particle. London dispersion shows shifted electron clouds. For a comparison row, type pairs as a/b separated by commas, for example "h2o/h2o, hcl/hcl, na+/h2o, ar/ar".'),
  controls: p => FS(CF.t('Scene'), ctl('fig', 'scene', CF.t('Draw'), 'sel', p, {opts: [['pair', CF.t('Two particles')], ['network', CF.t('Hydrogen-bonded cluster (one molecule and its neighbors)')], ['chain', CF.t('Hydrogen-bonded chain')], ['compare', CF.t('Row of pairs to compare')]]})
      + ctl('fig', 'a', CF.t('First particle'), 'sel', p, {opts: SPOPTS()}) + ctl('fig', 'b', CF.t('Second particle'), 'sel', p, {opts: SPOPTS()}) + ctl('fig', 'force', CF.t('Force to show'), 'sel', p, {opts: [['auto', CF.t('Strongest one present')], ['hb', CF.t('Hydrogen bonding')], ['dd', CF.t('Dipole–dipole')], ['id', CF.t('Ion–dipole')], ['did', CF.t('Dipole–induced dipole')], ['ldf', CF.t('London dispersion')]]})
      + ctl('fig', 'n', CF.t('Molecules in the chain'), 'num', p, {step: 1, min: 2, max: 5}) + ctl('fig', 'list', CF.t('Pairs to compare (a/b, ...)'), 'text', p, {wide: true}))
    + FS(CF.t('Labels'), ctl('fig', 'lp', CF.t('Lone pairs'), 'chk', p) + ctl('fig', 'deltas', CF.t('Partial charges (δ+, δ−)'), 'chk', p) + ctl('fig', 'linkLabels', CF.t('Label the dashed line'), 'chk', p) + ctl('fig', 'cloudCaps', CF.t('Label the electron clouds'), 'chk', p)
      + ctl('fig', 'caption', CF.t('Caption'), 'sel', p, {opts: [['force', CF.t('Name of the force')], ['pair', CF.t('The two particles (for a quiz)')], ['all', CF.t('Force and every force present')], ['none', CF.t('None')]]}) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  numeric: ['n'],
  varyDefaults: {vPair: true},
  varyControls: o => ctl('vt', 'vPair', CF.t('Different pair on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, [['h2o', 'h2o'], ['nh3', 'nh3'], ['hf', 'hf'], ['ch3oh', 'h2o'], ['hcl', 'hcl'], ['ch2o', 'ch2o'], ['ch4', 'ch4'], ['i2', 'i2'], ['co2', 'co2'], ['na+', 'h2o'], ['cl-', 'h2o'], ['ar', 'ar'], ['nh3', 'h2o'], ['ch3cl', 'ch3cl']]);
    return Array.from({length: n}, (_, i) => o.vPair ? {...base, scene: base.scene === 'compare' ? 'compare' : 'pair', a: pool[i % pool.length][0], b: pool[i % pool.length][1], list: base.scene === 'compare' ? CF.shuffle(r, pool).slice(0, 4).map(x => x.join('/')).join(', ') : base.list} : {...base}); },
  fileName: p => 'imf-' + (p.scene === 'compare' ? 'compare' : p.a + '-' + p.b),
  test: {forces, donors, acceptors, pairScene, networkScene, chainScene}
});
})();

/* Organic molecules: structural, condensed and skeletal formulas from a small SMILES reader, with functional groups highlighted. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, esc} = CF;
const VALS = {C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1, B: 3, H: 1};
/* ---------- SMILES-lite: atoms, branches (), bonds - = #, ring digits, [bracket atoms], aromatic c n o ---------- */
function parse(sm) { const atoms = [], bonds = []; let prev = -1, bo = 1; const stack = [], ring = {}; let i = 0; const s = String(sm).trim();
  const add = (el, o = {}) => { atoms.push({el, q: o.q || 0, hx: o.hx, ar: !!o.ar}); const k = atoms.length - 1; if (prev >= 0) bonds.push([prev, k, bo]); prev = k; bo = 1; };
  while (i < s.length) { const c = s[i];
    if (c === '(') { stack.push(prev); i++; continue; } if (c === ')') { prev = stack.pop(); i++; continue; }
    if (c === '-' || c === '=' || c === '#') { bo = c === '-' ? 1 : c === '=' ? 2 : 3; i++; continue; }
    if (/\d/.test(c)) { const d = c; if (ring[d]) { bonds.push([ring[d].a, prev, Math.max(ring[d].bo, bo)]); delete ring[d]; } else ring[d] = {a: prev, bo}; bo = 1; i++; continue; }
    if (c === '[') { const j = s.indexOf(']', i); const t = s.slice(i + 1, j); const m = t.match(/^([A-Z][a-z]?|[cnos])(H(\d?))?([+-]+|[+-]\d)?$/); if (!m) throw new Error(CF.t`Cannot read [${t}]`);
      let el = m[1], ar = false; if (/^[cnos]$/.test(el)) { ar = true; el = el.toUpperCase(); } const hx = m[2] ? (m[3] ? +m[3] : 1) : 0; let q = 0; if (m[4]) { q = /\d/.test(m[4]) ? (m[4][0] === '+' ? 1 : -1) * +m[4].slice(1) : (m[4][0] === '+' ? 1 : -1) * m[4].length; }
      add(el, {q, hx, ar}); i = j + 1; continue; }
    const two = s.slice(i, i + 2); if (two === 'Cl' || two === 'Br') { add(two); i += 2; continue; }
    if (/[BCNOSPFI]/.test(c)) { add(c); i++; continue; } if (/[cnos]/.test(c)) { add(c.toUpperCase(), {ar: true}); i++; continue; }
    throw new Error(CF.t`Cannot read "${c}" in ${s}`); }
  // Kekulé structure for aromatic rings: pair up aromatic atoms with double bonds
  const arb = bonds.filter(b => atoms[b[0]].ar && atoms[b[1]].ar && b[2] === 1); const dbl = new Set();
  const nbrs = a => arb.filter(b => b[0] === a || b[1] === a); const tryMatch = () => { dbl.clear(); arb.forEach(b => { b[2] = 1; });
    const done = new Set(); atoms.forEach((A, a) => { if (!A.ar || done.has(a) || (A.el !== 'C')) return; const b = nbrs(a).find(b => { const o = b[0] === a ? b[1] : b[0]; return !done.has(o) && atoms[o].el === 'C'; }); if (b) { b[2] = 2; done.add(b[0]); done.add(b[1]); } }); };
  tryMatch();
  atoms.forEach((A, a) => { const sum = bonds.reduce((t, b) => t + (b[0] === a || b[1] === a ? b[2] : 0), 0); const v = VALS[A.el] || 4; const adj = A.el === 'C' ? -Math.abs(A.q) : A.q;
    A.h = A.hx !== undefined ? A.hx : Math.max(0, v + adj - sum); A.deg = bonds.filter(b => b[0] === a || b[1] === a).length; });
  return {atoms, bonds};
}
const nb = (G, a) => G.bonds.filter(b => b[0] === a || b[1] === a).map(b => ({j: b[0] === a ? b[1] : b[0], o: b[2], b}));
const bondOf = (G, a, c) => G.bonds.find(b => (b[0] === a && b[1] === c) || (b[1] === a && b[0] === c));
function rings(G) { // smallest cycle through each ring-closing bond
  const out = []; const n = G.atoms.length; G.bonds.forEach(b => { const [s, t] = b; const prev = Array(n).fill(-1); prev[s] = s; const q = [s];
    while (q.length) { const u = q.shift(); nb(G, u).forEach(({j, b: bb}) => { if (bb === b || prev[j] >= 0) return; prev[j] = u; q.push(j); }); }
    if (prev[t] < 0) return; const path = [t]; let v = t; while (v !== s) { v = prev[v]; path.push(v); } if (path.length > 8) return; const key = path.slice().sort((a, c) => a - c).join(','); if (!out.some(r => r.key === key)) out.push({key, atoms: path}); });
  return out; }
function bfsFar(G, s, allowed) { const d = Array(G.atoms.length).fill(-1), prev = Array(G.atoms.length).fill(-1); d[s] = 0; const q = [s]; let far = s;
  while (q.length) { const u = q.shift(); if (d[u] > d[far]) far = u; nb(G, u).forEach(({j}) => { if (d[j] < 0 && (!allowed || allowed(j))) { d[j] = d[u] + 1; prev[j] = u; q.push(j); } }); }
  const path = [far]; let v = far; while (prev[v] >= 0) { v = prev[v]; path.push(v); } return {far, path: path.reverse()}; }
function mainPath(G, allowed) { const start = G.atoms.findIndex((a, i) => !allowed || allowed(i)); if (start < 0) return []; const a = bfsFar(G, start, allowed).far; return bfsFar(G, a, allowed).path; }
/* ---------- zigzag layout (skeletal geometry) ---------- */
const D2R = Math.PI / 180;
function layoutZig(G) { const n = G.atoms.length; const pos = Array(n).fill(null); const R = rings(G); const inRing = a => R.find(r => r.atoms.includes(a));
  const depth = (a, from) => 1 + Math.max(0, ...nb(G, a).filter(x => x.j !== from && !pos[x.j]).map(x => (x.j === a ? 0 : depthMemo(x.j, a))));
  const memo = {}; const depthMemo = (a, from) => { const k = a + ':' + from; if (memo[k] !== undefined) return memo[k]; memo[k] = 0; let best = 0; nb(G, a).forEach(x => { if (x.j !== from) best = Math.max(best, depthMemo(x.j, a)); }); return (memo[k] = 1 + best); };
  const path = mainPath(G); const root = path[0] ?? 0;
  const place = (a, p, dirIn, sgn) => { pos[a] = p; const r = inRing(a); if (r && !r.placed) { placeRing(r, a, dirIn); return; }
    const kids = nb(G, a).filter(x => !pos[x.j]).sort((x, y) => depthMemo(y.j, a) - depthMemo(x.j, a)); if (!kids.length) return;
    const lin = nb(G, a).some(x => x.o === 3) || nb(G, a).filter(x => x.o === 2).length === 2;
    let dirs; if (lin) dirs = [dirIn]; else if (kids.length === 1) dirs = [dirIn + sgn * 60]; else if (kids.length === 2) dirs = [dirIn + sgn * 60, dirIn - sgn * 60]; else dirs = [dirIn + sgn * 60, dirIn - sgn * 60, dirIn + sgn * 180 - sgn * 0, dirIn].slice(0, kids.length);
    if (kids.length === 3) dirs = [dirIn, dirIn + 90, dirIn - 90];
    kids.forEach((x, i) => { if (pos[x.j]) return; const d = dirs[i % dirs.length]; place(x.j, [p[0] + Math.cos(d * D2R), p[1] + Math.sin(d * D2R)], d, lin ? sgn : -sgn * (i === 0 ? 1 : -1)); }); };
  const placeRing = (r, e, dirIn) => { r.placed = true; const k = r.atoms.length; const Rr = 1 / (2 * Math.sin(Math.PI / k)); const p = pos[e]; const c = [p[0] + Rr * Math.cos(dirIn * D2R), p[1] + Rr * Math.sin(dirIn * D2R)];
    const i0 = r.atoms.indexOf(e); const a0 = Math.atan2(p[1] - c[1], p[0] - c[0]); r.center = c;
    for (let t = 0; t < k; t++) { const a = r.atoms[(i0 + t) % k]; const ang = a0 + t * 2 * Math.PI / k; pos[a] = [c[0] + Rr * Math.cos(ang), c[1] + Rr * Math.sin(ang)]; }
    r.atoms.forEach(a => { const out = Math.atan2(pos[a][1] - c[1], pos[a][0] - c[0]) / D2R; nb(G, a).filter(x => !pos[x.j]).forEach((x, i, arr) => { const d = out + (arr.length > 1 ? (i ? -35 : 35) : 0); place(x.j, [pos[a][0] + Math.cos(d * D2R), pos[a][1] + Math.sin(d * D2R)], d, 1); }); }); };
  const r0 = inRing(root); if (r0) { pos[root] = [0, 0]; placeRing(r0, root, 0); } else place(root, [0, 0], -30, 1);
  G.atoms.forEach((a, i) => { if (!pos[i]) place(i, [i * 1.2, 2], 0, 1); }); // disconnected parts
  R.forEach(r => delete r.placed); return {pos, rings: R}; }
/* ---------- expanded structural layout on a 90° grid (acyclic molecules) ---------- */
function orientPath(G, path) { const endScore = a => { const sd = nb(G, a).filter(x => !path.includes(x.j)); return sd.some(x => x.o === 2 && G.atoms[x.j].el === 'O') ? 3 : sd.some(x => G.atoms[x.j].el !== 'C') ? 1 : 0; };
  return path.length > 1 && endScore(path[0]) > endScore(path[path.length - 1]) ? path.slice().reverse() : path; }
function layoutGrid(G) { if (rings(G).length) return null; const n = G.atoms.length; const pos = Array(n).fill(null); let path = mainPath(G, i => G.atoms[i].el === 'C'); if (!path.length) path = mainPath(G); path = orientPath(G, path);
  path.forEach((a, i) => { pos[a] = [i, 0]; });
  const grow = (a, d) => { nb(G, a).filter(x => !pos[x.j]).forEach((x, i) => { const dd = i === 0 ? d : [d[1], -d[0]].map(v => v * (i === 1 ? 1 : -1)); pos[x.j] = [pos[a][0] + dd[0], pos[a][1] + dd[1]]; grow(x.j, i === 0 ? d : dd); }); };
  path.forEach((a, i) => { const side = nb(G, a).filter(x => !pos[x.j]).sort((x, y) => y.o - x.o || (G.atoms[y.j].el !== 'C') - (G.atoms[x.j].el !== 'C')); const ends = []; if (i === path.length - 1) ends.push([1, 0]); if (i === 0) ends.push([-1, 0]); const free = [[0, 1], [0, -1], ...ends];
    side.forEach(x => { const pref = x.o === 2 ? [[0, 1], [0, -1], ...ends] : G.atoms[x.j].el !== 'C' || path.length === 1 ? [...ends, [0, 1], [0, -1]] : [[0, 1], [0, -1], ...ends]; const d = pref.find(q => free.some(r => r[0] === q[0] && r[1] === q[1])) || [0, 1];
      free.splice(free.findIndex(r => r[0] === d[0] && r[1] === d[1]), 1); pos[x.j] = [pos[a][0] + d[0], pos[a][1] + d[1]]; grow(x.j, d); }); });
  return pos; }
// hydrogen directions (degrees, y up) around atom a given heavy-bond directions
function hDirs(dirs, h, grid, isO) { const out = []; let cand = grid ? [0, 90, 180, 270] : Array.from({length: 12}, (_, i) => i * 30);
  if (grid && isO && dirs.length === 1) cand = [dirs[0] + 180, 90, 270, dirs[0]].map(x => ((x % 360) + 360) % 360);
  const used = dirs.slice(); for (let k = 0; k < h; k++) { let best = cand[0], bd = -1; cand.forEach((c, ci) => { let m = 360; used.forEach(u => { const x = Math.abs(((c - u) % 360 + 540) % 360 - 180); if (x < m) m = x; }); if (grid) m = m >= 89 ? 1000 - ci : m; if (m > bd) { bd = m; best = c; } }); out.push(best); used.push(best); }
  return out; }
/* ---------- condensed formula ---------- */
const Hs = n => n === 0 ? '' : n === 1 ? 'H' : 'H' + n;
function branchText(G, a, from) { const A = G.atoms[a]; const kids = nb(G, a).filter(x => x.j !== from);
  let s = A.el + (A.el === 'C' || A.el === 'N' || A.el === 'O' || A.el === 'S' ? Hs(A.h) : ''); const parts = kids.map(x => (x.o === 2 ? '=' : '') + branchText(G, x.j, a));
  if (parts.length === 1) return s + parts[0]; const cnt = {}; parts.forEach(p => { cnt[p] = (cnt[p] || 0) + 1; }); return s + Object.entries(cnt).map(([p, c]) => `(${p})${c > 1 ? c : ''}`).join(''); }
function hill(G) { const c = {}; G.atoms.forEach(A => { c[A.el] = (c[A.el] || 0) + 1; if (A.h) c.H = (c.H || 0) + A.h; }); const ks = Object.keys(c).sort((x, y) => (x === 'C' ? -2 : x === 'H' ? -1 : 0) - (y === 'C' ? -2 : y === 'H' ? -1 : 0) || x.localeCompare(y)); return ks.map(k => k + (c[k] > 1 ? c[k] : '')).join(''); }
function condensed(G) { if (rings(G).length) return null; const isC = i => G.atoms[i].el === 'C'; let path = mainPath(G, isC); if (!path.length) path = mainPath(G);
  const endScore = a => { const sd = nb(G, a).filter(x => !path.includes(x.j)); return sd.some(x => x.o === 2 && G.atoms[x.j].el === 'O') ? 3 : sd.some(x => G.atoms[x.j].el !== 'C') ? 1 : 0; };
  if (path.length > 1 && endScore(path[0]) > endScore(path[path.length - 1])) path = path.slice().reverse();
  const L = path.length; let out = '';
  // a substituent written on the left side reads backward: O-CH2-CH3 becomes CH3CH2O
  const revText = (j, from) => { const chain = [j]; let prev = from, cur = j; for (;;) { const k = nb(G, cur).filter(x => x.j !== prev); if (k.length > 1) return null; if (!k.length) break; prev = cur; cur = k[0].j; chain.push(cur); }
    return chain.reverse().map(i => { const A = G.atoms[i]; const h = Hs(A.h); return A.el === 'C' ? A.el + h : h + A.el; }).join(''); };
  path.forEach((a, i) => { const A = G.atoms[a]; const side = nb(G, a).filter(x => !path.includes(x.j)); const left = i === 0 && L > 1, right = i === L - 1; const left1 = i === 0;
    const dO = side.find(x => x.o === 2 && G.atoms[x.j].el === 'O'); const sO = side.filter(x => x.o === 1 && G.atoms[x.j].el === 'O'); const sN = side.filter(x => x.o === 1 && G.atoms[x.j].el === 'N');
    let rest = side.slice(); const take = x => { rest = rest.filter(y => y !== x); };
    let core = A.el + Hs(A.h); let pre = '', post = '';
    if (dO && sO.length && G.atoms[sO[0].j].h === 1 && (left || right)) { take(dO); take(sO[0]); if (left) pre = 'HOOC'; else post = 'COOH'; core = ''; if (A.h === 1) pre = 'H' + post, post = '', pre = pre === 'HCOOH' ? 'HCOOH' : pre; }
    else if (dO && sO.length && right) { take(dO); take(sO[0]); core = ''; post = 'COO' + branchText(G, sO[0].j, a).slice(1); if (A.h) post = 'H' + post; }
    else if (dO && sN.length && (left || right)) { take(dO); take(sN[0]); core = ''; const nt = branchText(G, sN[0].j, a); if (left) pre = nt.replace(/^N(H\d?)?/, (m, h) => (h || '') + 'N') + 'OC'; else post = 'CO' + nt; }
    else if (dO && A.h >= 1 && (left || right) && !(L === 1 && A.h === 2)) { take(dO); core = ''; if (left) pre = 'OHC'; else post = 'CHO'; }
    else if (dO && L === 1 && A.h === 2) { take(dO); core = 'HCHO'; }
    else if (dO) { take(dO); core = 'C' + Hs(A.h) + 'O'; }
    const tx = rest.map(x => branchText(G, x.j, a)); if (tx.length) { const term = tx.length === 1; if (right && term && !post) post = tx[0]; else if (left1 && term && !pre) pre = revText(rest[0].j, a) || `(${tx[0]})`; else if (left1 && !pre && tx.length === 2 && !post && L === 1) { pre = revText(rest[0].j, a) || `(${tx[0]})`; post = tx[1]; } else { const cnt = {}; tx.forEach(p => { cnt[p] = (cnt[p] || 0) + 1; }); core += Object.entries(cnt).map(([p, c]) => /^(F|Cl|Br|I)$/.test(p) ? p + (c > 1 ? c : '') : `(${p})${c > 1 ? c : ''}`).join(''); } }
    if (i > 0) { const bo = bondOf(G, path[i - 1], a)[2]; if (bo === 2) out += '='; if (bo === 3) out += '≡'; }
    out += pre + core + post; });
  return out; }
/* ---------- functional groups ---------- */
const GROUPS = {acid: [CF.t('carboxylic acid'), '#d0342c'], ester: [CF.t('ester'), '#7b3fb5'], amide: [CF.t('amide'), '#2a7f62'], aldehyde: [CF.t('aldehyde'), '#d97a00'], ketone: [CF.t('ketone'), '#b8860b'], alcohol: [CF.t('hydroxyl (alcohol)'), '#1f5fbf'], phenol: [CF.t('hydroxyl (phenol)'), '#1f5fbf'], ether: [CF.t('ether'), '#8a5a2b'], amine: [CF.t('amine'), '#0f8a9d'], alkene: [CF.t('alkene (C=C)'), '#3a8f2a'], alkyne: [CF.t('alkyne (C≡C)'), '#5a7f1a'], halide: [CF.t('halide'), '#a03070'], arene: [CF.t('aromatic ring'), '#555']};
function groups(G) { const out = []; const el = i => G.atoms[i].el; const used = new Set();
  G.atoms.forEach((A, c) => { if (A.el !== 'C') return; const N = nb(G, c); const dO = N.find(x => x.o === 2 && el(x.j) === 'O'); if (!dO) return; const others = N.filter(x => x !== dO);
    const oh = others.find(x => el(x.j) === 'O' && G.atoms[x.j].h === 1), or = others.find(x => el(x.j) === 'O' && G.atoms[x.j].h === 0), nn = others.find(x => el(x.j) === 'N');
    if (oh) out.push({t: 'acid', atoms: [c, dO.j, oh.j]}); else if (or) out.push({t: 'ester', atoms: [c, dO.j, or.j]}); else if (nn) out.push({t: 'amide', atoms: [c, dO.j, nn.j]});
    else if (A.h >= 1) out.push({t: 'aldehyde', atoms: [c, dO.j]}); else out.push({t: 'ketone', atoms: [c, dO.j]});
    out[out.length - 1].atoms.forEach(i => used.add(i)); });
  const carbonyl = c => nb(G, c).some(x => x.o === 2 && el(x.j) === 'O');
  G.atoms.forEach((A, i) => { if (used.has(i)) return; const N = nb(G, i);
    if (A.el === 'O' && A.h === 1 && N.length === 1 && el(N[0].j) === 'C' && !carbonyl(N[0].j)) out.push({t: G.atoms[N[0].j].ar ? 'phenol' : 'alcohol', atoms: [i]});
    if (A.el === 'O' && A.h === 0 && N.length === 2 && N.every(x => el(x.j) === 'C' && x.o === 1 && !carbonyl(x.j))) out.push({t: 'ether', atoms: [i]});
    if (A.el === 'N' && !N.some(x => carbonyl(x.j)) && N.some(x => el(x.j) === 'C')) out.push({t: 'amine', atoms: [i]});
    if (/^(F|Cl|Br|I)$/.test(A.el)) out.push({t: 'halide', atoms: [i]}); });
  G.bonds.forEach(([a, b, o]) => { if (el(a) === 'C' && el(b) === 'C' && !(G.atoms[a].ar && G.atoms[b].ar)) { if (o === 2) out.push({t: 'alkene', atoms: [a, b]}); if (o === 3) out.push({t: 'alkyne', atoms: [a, b]}); } });
  rings(G).forEach(r => { if (r.atoms.every(i => G.atoms[i].ar)) out.push({t: 'arene', atoms: r.atoms.slice(), ring: true}); });
  return out; }
/* ---------- library ---------- */
const LIB = {methane: ['C', CF.t('methane')], ethane: ['CC', CF.t('ethane')], propane: ['CCC', CF.t('propane')], butane: ['CCCC', CF.t('butane')], isobutane: ['CC(C)C', CF.t('2-methylpropane')], pentane: ['CCCCC', CF.t('pentane')], hexane: ['CCCCCC', CF.t('hexane')],
  ethene: ['C=C', CF.t('ethene (ethylene)')], propene: ['C=CC', CF.t('propene')], ethyne: ['C#C', CF.t('ethyne (acetylene)')], methanol: ['CO', CF.t('methanol')], ethanol: ['CCO', CF.t('ethanol')], propanol: ['CCCO', CF.t('1-propanol')], isopropanol: ['CC(O)C', CF.t('2-propanol')],
  glycol: ['OCCO', CF.t('ethylene glycol')], glycerol: ['OCC(O)CO', CF.t('glycerol')], dme: ['COC', CF.t('dimethyl ether')], diethylether: ['CCOCC', CF.t('diethyl ether')], methanal: ['C=O', CF.t('methanal (formaldehyde)')], ethanal: ['CC=O', CF.t('ethanal (acetaldehyde)')],
  propanone: ['CC(=O)C', CF.t('propanone (acetone)')], butanone: ['CCC(=O)C', CF.t('butanone')], formic: ['OC=O', CF.t('methanoic acid (formic acid)')], acetic: ['CC(=O)O', CF.t('ethanoic acid (acetic acid)')], propanoic: ['CCC(=O)O', CF.t('propanoic acid')],
  lactic: ['CC(O)C(=O)O', CF.t('lactic acid')], methylacetate: ['CC(=O)OC', CF.t('methyl ethanoate')], ethylacetate: ['CC(=O)OCC', CF.t('ethyl ethanoate')], methylamine: ['CN', CF.t('methylamine')], ethylamine: ['CCN', CF.t('ethylamine')], dimethylamine: ['CNC', CF.t('dimethylamine')], trimethylamine: ['CN(C)C', CF.t('trimethylamine')],
  acetamide: ['CC(=O)N', CF.t('ethanamide (acetamide)')], urea: ['NC(=O)N', CF.t('urea')], glycine: ['NCC(=O)O', CF.t('glycine')], alanine: ['CC(N)C(=O)O', CF.t('alanine')], chloromethane: ['CCl', CF.t('chloromethane')], dichloromethane: ['ClCCl', CF.t('dichloromethane')], chloroform: ['ClC(Cl)Cl', CF.t('trichloromethane')],
  benzene: ['c1ccccc1', CF.t('benzene')], toluene: ['Cc1ccccc1', CF.t('methylbenzene (toluene)')], phenol: ['Oc1ccccc1', CF.t('phenol')], benzoic: ['OC(=O)c1ccccc1', CF.t('benzoic acid')], cyclohexane: ['C1CCCCC1', CF.t('cyclohexane')], aspirin: ['CC(=O)Oc1ccccc1C(=O)O', CF.t('acetylsalicylic acid (aspirin)')]};
const get = k => { k = String(k).trim(); if (LIB[k]) return {sm: LIB[k][0], name: LIB[k][1], key: k}; return {sm: k, name: '', key: k}; };
/* ---------- drawing ---------- */
function build(sm, mode) { const G = parse(sm); const grid = mode === 'structural' ? layoutGrid(G) : null; let pos = grid, R = rings(G);
  if (grid) { // any clash between atoms or hydrogens sends us back to the zigzag layout
    const pts = grid.slice(); G.atoms.forEach((A, a) => { const dirs = nb(G, a).map(x => Math.atan2(grid[x.j][1] - grid[a][1], grid[x.j][0] - grid[a][0]) / D2R); hDirs(dirs, A.h, true, A.el !== 'C').forEach(d => pts.push([grid[a][0] + 0.7 * Math.cos(d * D2R), grid[a][1] + 0.7 * Math.sin(d * D2R)])); });
    for (let i = 0; i < pts.length && pos; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 0.45) { pos = null; break; } }
  if (!pos) { const z = layoutZig(G); pos = z.pos; R = z.rings; }
  return {G, pos, grid: !!grid && pos === grid, rings: R}; }
function hPositions(B, hl) { const {G, pos, grid} = B; const out = []; G.atoms.forEach((A, a) => { const dirs = nb(G, a).map(x => Math.atan2(pos[x.j][1] - pos[a][1], pos[x.j][0] - pos[a][0]) / D2R); hDirs(dirs, A.h, grid, A.el !== 'C').forEach(d => out.push({a, x: pos[a][0] + hl * Math.cos(d * D2R), y: pos[a][1] + hl * Math.sin(d * D2R), d})); }); return out; }
function extentOf(B, mode) { const pts = B.pos.slice(); if (mode === 'structural') hPositions(B, 0.72).forEach(h => pts.push([h.x, h.y])); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; }
function drawMol(B, mode, X0, Y0, U, S, p, gid) { const {G, pos} = B; const fs = U * 0.42 * (p.atomScale || 1); const lw = Math.max(1, S.lw * 1.15); const sx = x => X0 + x * U, sy = y => Y0 - y * U; let g = '', hi = '', labs = '';
  const shown = a => mode !== 'skeletal' || G.atoms[a].el !== 'C' || G.atoms.length === 1; const r0 = fs * 0.55;
  const Hp = mode === 'structural' ? hPositions(B, 0.72) : [];
  const ringOf = (a, c) => B.rings.find(r => r.atoms.includes(a) && r.atoms.includes(c));
  G.bonds.forEach(([a, c, o]) => { const P = [sx(pos[a][0]), sy(pos[a][1])], Q = [sx(pos[c][0]), sy(pos[c][1])]; const d = Math.hypot(Q[0] - P[0], Q[1] - P[1]); const u = [(Q[0] - P[0]) / d, (Q[1] - P[1]) / d]; const nrm = [-u[1], u[0]];
    const s = shown(a) ? r0 : 0, e = shown(c) ? r0 : 0; const A = [P[0] + u[0] * s, P[1] + u[1] * s], Z = [Q[0] - u[0] * e, Q[1] - u[1] * e]; const sp = fs * 0.2;
    const ln = (p1, p2) => `<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#000" stroke-width="${f(lw)}" stroke-linecap="round"/>`;
    if (o === 1) g += ln(A, Z); else if (o === 3) [-1, 0, 1].forEach(k => { g += ln([A[0] + nrm[0] * sp * k, A[1] + nrm[1] * sp * k], [Z[0] + nrm[0] * sp * k, Z[1] + nrm[1] * sp * k]); });
    else { const r = ringOf(a, c); if (r && mode === 'skeletal') { const C = [sx(r.center ? r.center[0] : 0), sy(r.center ? r.center[1] : 0)]; const mid = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2]; const side = ((C[0] - mid[0]) * nrm[0] + (C[1] - mid[1]) * nrm[1]) > 0 ? 1 : -1; const k = sp * 1.6 * side; g += ln(A, Z) + ln([A[0] + nrm[0] * k + u[0] * fs * 0.25, A[1] + nrm[1] * k + u[1] * fs * 0.25], [Z[0] + nrm[0] * k - u[0] * fs * 0.25, Z[1] + nrm[1] * k - u[1] * fs * 0.25]); }
      else [-0.5, 0.5].forEach(k => { g += ln([A[0] + nrm[0] * sp * k * 1.6, A[1] + nrm[1] * sp * k * 1.6], [Z[0] + nrm[0] * sp * k * 1.6, Z[1] + nrm[1] * sp * k * 1.6]); }); } });
  Hp.forEach(h => { const P = [sx(pos[h.a][0]), sy(pos[h.a][1])], Q = [sx(h.x), sy(h.y)]; const d = Math.hypot(Q[0] - P[0], Q[1] - P[1]); const u = [(Q[0] - P[0]) / d, (Q[1] - P[1]) / d];
    g += `<line x1="${f(P[0] + u[0] * r0)}" y1="${f(P[1] + u[1] * r0)}" x2="${f(Q[0] - u[0] * r0 * 0.85)}" y2="${f(Q[1] - u[1] * r0 * 0.85)}" stroke="#000" stroke-width="${f(lw)}" stroke-linecap="round"/>`;
    labs += `<text x="${f(Q[0])}" y="${f(Q[1] + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}">H</text>`; });
  G.atoms.forEach((A, a) => { if (!shown(a)) return; const x = sx(pos[a][0]), y = sy(pos[a][1]); let lab = A.el; let hs = '';
    if (mode === 'skeletal' && A.h) hs = 'H' + (A.h > 1 ? `<tspan dy="${f(fs * 0.25)}" font-size="${f(fs * 0.7)}">${A.h}</tspan>` : '');
    const q = A.q ? `<tspan dy="${f(-fs * 0.4)}" font-size="${f(fs * 0.65)}">${A.q > 0 ? '+' : '−'}</tspan>` : '';
    if (hs) { const dirs = nb(G, a).map(x2 => pos[x2.j][0] - pos[a][0]); const leftSide = dirs.length && dirs.every(dx => dx > 0.2); // bonds go right: put H on the left
      const up = false;
      if (leftSide) labs += `<text x="${f(x + fs * 0.36)}" y="${f(y + fs * 0.36)}" text-anchor="end" font-size="${f(fs)}">${hs}${esc(lab)}${q}</text>`;
      else if (up) labs += `<text x="${f(x)}" y="${f(y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}">${esc(lab)}${q}</text><text x="${f(x)}" y="${f(y + fs * 0.36 + (pos[nb(G, a)[0].j][1] > pos[a][1] ? fs : -fs))}" text-anchor="middle" font-size="${f(fs)}">${hs}</text>`;
      else labs += `<text x="${f(x - fs * 0.36)}" y="${f(y + fs * 0.36)}" text-anchor="start" font-size="${f(fs)}">${esc(lab)}${hs}${q}</text>`; }
    else labs += `<text x="${f(x)}" y="${f(y + fs * 0.36)}" text-anchor="middle" font-size="${f(fs)}">${esc(lab)}${q}</text>`;
    if (p.lp && mode === 'structural' && A.el !== 'C') { const nlp = Math.max(0, ((VALS[A.el] === 1 ? 7 : VALS[A.el] === 2 ? 6 : 5) - A.q - nb(G, a).reduce((t, x2) => t + x2.o, 0) - A.h) / 2) | 0;
      const used = nb(G, a).map(x2 => Math.atan2(pos[x2.j][1] - pos[a][1], pos[x2.j][0] - pos[a][0]) / D2R).concat(Hp.filter(h => h.a === a).map(h => h.d));
      hDirs(used, nlp, B.grid, false).forEach(dg => { const ang = -dg * D2R; const cx = x + Math.cos(ang) * fs * 0.62, cy = y + Math.sin(ang) * fs * 0.62 + fs * 0.02; const px = -Math.sin(ang), py = Math.cos(ang); [-1, 1].forEach(z => { labs += `<circle cx="${f(cx + px * fs * 0.14 * z)}" cy="${f(cy + py * fs * 0.14 * z)}" r="${f(fs * 0.075)}" fill="#000"/>`; }); }); } });
  const obst = G.atoms.map((A, a) => shown(a) ? [sx(pos[a][0]) - fs * 0.45, sy(pos[a][1]) - fs * 0.5, sx(pos[a][0]) + fs * 0.45, sy(pos[a][1]) + fs * 0.5] : null).filter(Boolean).concat(Hp.map(h => [sx(h.x) - fs * 0.4, sy(h.y) - fs * 0.5, sx(h.x) + fs * 0.4, sy(h.y) + fs * 0.5]));
  G.bonds.forEach(([u, v]) => { for (const t of [0.3, 0.5, 0.7]) { const x = sx(pos[u][0] + (pos[v][0] - pos[u][0]) * t), y = sy(pos[u][1] + (pos[v][1] - pos[u][1]) * t); obst.push([x - fs * 0.15, y - fs * 0.15, x + fs * 0.15, y + fs * 0.15]); } });
  const hit = r => obst.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
  if (p.groups !== 'none') { const col = S.mode === 'color'; groups(G).filter(gr => !p.only || p.only === gr.t).forEach((gr, gi) => { const [name, c] = GROUPS[gr.t]; const pts = gr.atoms.map(i => [sx(pos[i][0]), sy(pos[i][1])]);
      if (mode === 'structural') Hp.filter(h => gr.atoms.includes(h.a) && (G.atoms[h.a].el !== 'C' || gr.t === 'aldehyde')).forEach(h => pts.push([sx(h.x), sy(h.y)]));
      const pad = fs * 0.62; const x0 = Math.min(...pts.map(q => q[0])) - pad, x1 = Math.max(...pts.map(q => q[0])) + pad, y0 = Math.min(...pts.map(q => q[1])) - pad, y1 = Math.max(...pts.map(q => q[1])) + pad;
      hi += `<rect x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" rx="${f(pad)}" fill="${col ? c : '#000'}" fill-opacity="${col ? 0.13 : 0.06}" stroke="${col ? c : '#000'}" stroke-width="${f(lw * 0.8)}"${col ? '' : ` stroke-dasharray="${f(lw * 3)} ${f(lw * 2)}"`}/>`;
      if (p.groups === 'label') { const fl = Math.max(fs * 0.5, S.fs * 0.62); const w = name.length * fl * 0.56, h = fl * 1.15; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        const cands = [[mx, y0 - fl * 0.35], [mx, y1 + fl * 1.05], [x0 - w / 2 - fl * 0.3, my + fl * 0.35], [x1 + w / 2 + fl * 0.3, my + fl * 0.35], [mx, y0 - fl * 1.5], [mx, y1 + fl * 2.2]];
        const pick = cands.find(([cx, cy]) => !hit([cx - w / 2, cy - h * 0.8, cx + w / 2, cy + h * 0.2])) || cands[0]; obst.push([pick[0] - w / 2, pick[1] - h * 0.8, pick[0] + w / 2, pick[1] + h * 0.2]);
        labs += text(pick[0], pick[1], name, {fs: fl, a: 'middle', c: col ? c : '#000', halo: true, b: true}); } }); }
  return hi + g + labs; }
function orgRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const capH = (p.names !== 'none' ? fs * (p.names === 'both' ? 3.0 : 1.9) : fs * 0.4) + (p.form === 'three' ? fs * 1.3 : 0);
  const keys = String(p.list || '').split(',').map(s => s.trim()).filter(Boolean); const mols = (keys.length ? keys : [p.mol]).map(get);
  const modes = p.form === 'three' ? ['structural', 'condensed', 'skeletal'] : [p.form];
  const cells = []; mols.forEach(m => modes.forEach(md => { let B = null, err = ''; try { B = build(m.sm, md); } catch (e) { err = e.message; } cells.push({m, md, B, err}); }));
  const n = cells.length; let best = null; const lab = p.groups === 'label' ? 1.2 : 0.6;
  const ext = cells.map(c => { if (!c.B) return {w: 3, h: 1}; if (c.md === 'condensed') { const t = condensed(c.B.G) || hill(c.B.G); return {w: t.length * 0.42 + 0.5, h: 0.8, t}; } const e = extentOf(c.B, c.md); return {w: e.x1 - e.x0 + 1.4, h: e.y1 - e.y0 + 1.2 + lab, e}; });
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols); const cw = W / cols, ch = (H - top) / rows - capH; const u = Math.min(...ext.map(e => Math.min(cw / e.w, ch / e.h))); if (!best || u > best.u * 1.03) best = {cols, u, cw, ch}; }
  const {cols, cw, ch} = best; const U = Math.min(best.u, fs * 3.4) * p.size;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  const facts = [];
  cells.forEach((c, i) => { const col = i % cols, row = Math.floor(i / cols); const cx = col * cw + cw / 2, cy = top + row * (ch + capH) + ch / 2;
    if (!c.B) { svg += text(cx, cy, c.err, {fs, a: 'middle', c: '#c0262d'}); return; }
    let g; if (p.form === 'three' && p.blankView === c.md) { const bw = cw * 0.84, bh = ch * 0.86; g = `<rect x="${f(cx - bw / 2)}" y="${f(cy - bh / 2)}" width="${f(bw)}" height="${f(bh)}" fill="none" stroke="#888" stroke-width="${f(S.lw * 0.8)}" stroke-dasharray="5 4"/>`; }
    else if (c.md === 'condensed') { g = text(cx, cy + fs * 0.4, ext[i].t, {fs: Math.min(U * 0.42 * 1.25, cw / (ext[i].t.length * 0.62)), a: 'middle', rich: 'auto'}); }
    else { const e = ext[i].e; const X0 = cx - ((e.x0 + e.x1) / 2) * U, Y0 = cy + ((e.y0 + e.y1) / 2) * U - (p.groups === 'label' ? U * 0.25 : 0); g = drawMol(c.B, c.md, X0, Y0, U, S, p, i); }
    svg += `<g data-lid="o${i}"${CF.off['o' + i] ? ` transform="translate(${f(CF.off['o' + i][0])} ${f(CF.off['o' + i][1])})"` : ''}>${g}</g>`;
    const formula = hill(c.B.G); const nm = c.m.name || formula; const capY = cy + ch / 2 + fs * 1.2;
    if (p.form === 'three' && mols.length === 1) svg += text(cx, capY, {structural: CF.t('Structural formula'), condensed: CF.t('Condensed formula'), skeletal: CF.t('Skeletal (line) formula')}[c.md], {fs: fs * 0.9, a: 'middle', c: S.mute, id: 'm' + i});
    if (p.names !== 'none' && (p.form !== 'three' || mols.length > 1 || i === 1)) { const yy = capY + (p.form === 'three' && mols.length === 1 ? fs * 1.3 : 0); const t = p.names === 'name' ? nm : p.names === 'formula' ? formula : p.names === 'both' ? nm : '';
      if (p.form === 'three' && mols.length > 1 && c.md !== 'condensed') return; const fz = Math.min(fs, cw * 0.95 / (String(t).length * 0.52)); svg += text(cx, yy, t, {fs: fz, a: 'middle', rich: p.names === 'formula' ? 'auto' : false, id: 'n' + i}); if (p.names === 'both') svg += text(cx, yy + fs * 1.25, formula, {fs: fs * 0.85, a: 'middle', rich: 'auto', c: S.mute, id: 'f' + i}); }
    if (c.md === modes[0]) facts.push(CF.t`${c.m.name || c.m.sm}: ${formula}; condensed ${condensed(c.B.G) || '—'}; functional groups: ${groups(c.B.G).map(gr => GROUPS[gr.t][0]).join(', ') || CF.t('none (hydrocarbon)')}`); });
  return {body: svg, facts, key: facts.join(' | ')};
}
CF.register({
  render: orgRender, id: 'organic', label: CF.t('Organic molecules'), group: 'Molecules',
  defaults: {mol: 'ethanol', list: '', form: 'structural', blankView: '', groups: 'label', only: '', lp: false, names: 'name', size: 1, atomScale: 1},
  note: CF.t('Pick a molecule, or type keys or SMILES separated by commas (for example "ethanol, CC(=O)OC, propanone"). SMILES: C N O for atoms, = and # for double and triple bonds, parentheses for branches, ring digits, lowercase c for benzene rings.'),
  controls: p => FS(CF.t('Molecule'), ctl('fig', 'mol', CF.t('Molecule'), 'sel', p, {opts: Object.entries(LIB).map(([k, v]) => [k, v[1]])}) + ctl('fig', 'list', CF.t('Or several (keys or SMILES, comma separated)'), 'text', p, {wide: true})
      + ctl('fig', 'form', CF.t('Formula style'), 'sel', p, {opts: [['structural', CF.t('Structural (every atom and bond)')], ['condensed', CF.t('Condensed (CH3CH2OH)')], ['skeletal', CF.t('Skeletal (line-angle)')], ['three', CF.t('All three side by side')]]}) + (p.form === 'three' ? ctl('fig', 'blankView', CF.t('Leave one view blank (students draw it)'), 'sel', p, {opts: [['', CF.t('None')], ['structural', CF.t('Structural')], ['condensed', CF.t('Condensed')], ['skeletal', CF.t('Skeletal')]]}) : ''))
    + FS(CF.t('Functional groups'), ctl('fig', 'groups', CF.t('Functional groups'), 'sel', p, {opts: [['label', CF.t('Highlight and name')], ['box', CF.t('Highlight only (for a quiz)')], ['none', CF.t('None')]]}) + ctl('fig', 'only', CF.t('Only this group'), 'sel', p, {opts: [['', CF.t('All groups')], ...Object.entries(GROUPS).map(([k, v]) => [k, v[0]])]}))
    + FS(CF.t('Labels'), ctl('fig', 'lp', CF.t('Lone pairs on O, N and halogens (structural)'), 'chk', p) + ctl('fig', 'names', CF.t('Under each molecule'), 'sel', p, {opts: [['name', CF.t('Name')], ['formula', CF.t('Molecular formula')], ['both', CF.t('Name and formula')], ['none', CF.t('Nothing (for a quiz)')]]}) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.3})),
  varyDefaults: {vMol: true},
  varyControls: o => ctl('vt', 'vMol', CF.t('Different molecule on each form'), 'chk', o),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, ['ethanol', 'propanone', 'acetic', 'methylacetate', 'ethylamine', 'acetamide', 'ethanal', 'dme', 'propene', 'isopropanol', 'glycine', 'chloromethane', 'propanoic', 'ethylacetate']); return Array.from({length: n}, (_, i) => o.vMol ? {...base, mol: pool[i % pool.length], list: ''} : {...base}); },
  fileName: p => 'organic-' + (p.list ? 'set' : p.mol),
  redrawOn: ['form'],
  test: {parse, condensed, groups, hill, build, LIB}
});
})();

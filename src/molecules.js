/* Molecule library and Lewis structure solver (search adapted from the Lewis Structure Builder sim),
   plus VSEPR geometry data shared by the Lewis, VSEPR, dipole and IMF figures. */
(function () {
'use strict';
const M = CF.M = {};
const VAL = M.VAL = {H: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Si: 4, P: 5, S: 6, Cl: 7, Br: 7, I: 7, Xe: 8, Se: 6, As: 5, Kr: 8};
const EN = M.EN = {H: 2.20, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, Si: 1.90, P: 2.19, S: 2.58, Cl: 3.16, Br: 2.96, I: 2.66, Xe: 2.60, Se: 2.55, As: 2.18, Kr: 3.0};
const BIG = {P: 1, S: 1, Cl: 1, Br: 1, I: 1, Xe: 1, Se: 1, As: 1, Kr: 1};
// skeleton builders: atoms [el, x, y] with y up, bond length 1
function star(c, outs, a0) { const n = outs.length; const atoms = [[c, 0, 0]], bonds = [];
  const start = a0 !== undefined ? a0 : n === 2 ? 0 : 90; outs.forEach((o, i) => { const a = (start + i * 360 / n) * Math.PI / 180; atoms.push([o, +Math.cos(a).toFixed(4), +Math.sin(a).toFixed(4)]); bonds.push([0, i + 1]); }); return {atoms, bonds}; }
function bent(c, a, b) { return {atoms: [[c, 0, 0.25], [a, -0.87, -0.3], [b, 0.87, -0.3]], bonds: [[0, 1], [0, 2]]}; }
function chain(els) { return {atoms: els.map((e, i) => [e, i - (els.length - 1) / 2, 0]), bonds: els.slice(1).map((_, i) => [i, i + 1])}; }
// grow: start from atom list and add substituents at given angles from a parent: [el, parent, angleDeg]
function grow(first, adds) { const atoms = [[first, 0, 0]], bonds = []; adds.forEach(([el, par, ang, len]) => { const a = ang * Math.PI / 180, L = len || 1; atoms.push([el, +(atoms[par][1] + L * Math.cos(a)).toFixed(4), +(atoms[par][2] + L * Math.sin(a)).toFixed(4)]); bonds.push([par, atoms.length - 1]); }); return {atoms, bonds}; }
const mol = (f, name, q, shape, o = {}) => ({...shape, f, name, q, ...o});
const LIB = M.LIB = {
  h2: mol('H2', CF.t('hydrogen'), 0, chain(['H', 'H'])), f2: mol('F2', CF.t('fluorine'), 0, chain(['F', 'F'])), cl2: mol('Cl2', CF.t('chlorine'), 0, chain(['Cl', 'Cl'])), br2: mol('Br2', CF.t('bromine'), 0, chain(['Br', 'Br'])), i2: mol('I2', CF.t('iodine'), 0, chain(['I', 'I'])),
  n2: mol('N2', CF.t('nitrogen'), 0, chain(['N', 'N'])), o2: mol('O2', CF.t('oxygen'), 0, chain(['O', 'O'])), co: mol('CO', CF.t('carbon monoxide'), 0, chain(['C', 'O'])),
  hf: mol('HF', CF.t('hydrogen fluoride'), 0, chain(['H', 'F']), {c: 1}), hcl: mol('HCl', CF.t('hydrogen chloride'), 0, chain(['H', 'Cl']), {c: 1}), hbr: mol('HBr', CF.t('hydrogen bromide'), 0, chain(['H', 'Br']), {c: 1}), hi: mol('HI', CF.t('hydrogen iodide'), 0, chain(['H', 'I']), {c: 1}),
  h2o: mol('H2O', CF.t('water'), 0, bent('O', 'H', 'H')), h2s: mol('H2S', CF.t('hydrogen sulfide'), 0, bent('S', 'H', 'H')), of2: mol('OF2', CF.t('oxygen difluoride'), 0, bent('O', 'F', 'F')),
  nh3: mol('NH3', CF.t('ammonia'), 0, star('N', ['H', 'H', 'H'], 90)), nf3: mol('NF3', CF.t('nitrogen trifluoride'), 0, star('N', ['F', 'F', 'F'], 90)), pcl3: mol('PCl3', CF.t('phosphorus trichloride'), 0, star('P', ['Cl', 'Cl', 'Cl'], 90)), ph3: mol('PH3', CF.t('phosphine'), 0, star('P', ['H', 'H', 'H'], 90)),
  ch4: mol('CH4', CF.t('methane'), 0, star('C', ['H', 'H', 'H', 'H'])), ccl4: mol('CCl4', CF.t('carbon tetrachloride'), 0, star('C', ['Cl', 'Cl', 'Cl', 'Cl'])), ch3cl: mol('CH3Cl', CF.t('chloromethane'), 0, star('C', ['Cl', 'H', 'H', 'H'])), ch2cl2: mol('CH2Cl2', CF.t('dichloromethane'), 0, star('C', ['Cl', 'H', 'Cl', 'H'])),
  chcl3: mol('CHCl3', CF.t('chloroform'), 0, star('C', ['H', 'Cl', 'Cl', 'Cl'])), sicl4: mol('SiCl4', CF.t('silicon tetrachloride'), 0, star('Si', ['Cl', 'Cl', 'Cl', 'Cl'])), cf4: mol('CF4', CF.t('carbon tetrafluoride'), 0, star('C', ['F', 'F', 'F', 'F'])),
  co2: mol('CO2', CF.t('carbon dioxide'), 0, chain(['O', 'C', 'O']), {c: 1}), cs2: mol('CS2', CF.t('carbon disulfide'), 0, chain(['S', 'C', 'S']), {c: 1}), hcn: mol('HCN', CF.t('hydrogen cyanide'), 0, chain(['H', 'C', 'N']), {c: 1}),
  becl2: mol('BeCl2', CF.t('beryllium chloride'), 0, chain(['Cl', 'Be', 'Cl']), {c: 1}), bf3: mol('BF3', CF.t('boron trifluoride'), 0, star('B', ['F', 'F', 'F'])), bh3: mol('BH3', CF.t('borane'), 0, star('B', ['H', 'H', 'H'])),
  ch2o: mol('CH2O', CF.t('formaldehyde'), 0, {atoms: [['C', 0, 0], ['O', 0, 1], ['H', -0.87, -0.5], ['H', 0.87, -0.5]], bonds: [[0, 1], [0, 2], [0, 3]]}),
  c2h4: mol('C2H4', CF.t('ethene'), 0, {atoms: [['C', -0.5, 0], ['C', 0.5, 0], ['H', -1, 0.87], ['H', -1, -0.87], ['H', 1, 0.87], ['H', 1, -0.87]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]]}),
  c2h2: mol('C2H2', CF.t('ethyne'), 0, chain(['H', 'C', 'C', 'H']), {c: 1}),
  c2h6: mol('C2H6', CF.t('ethane'), 0, {atoms: [['C', -0.5, 0], ['C', 0.5, 0], ['H', -0.5, 1], ['H', -0.5, -1], ['H', -1.5, 0], ['H', 0.5, 1], ['H', 0.5, -1], ['H', 1.5, 0]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]]}),
  ch3oh: mol('CH3OH', CF.t('methanol'), 0, {atoms: [['C', -0.5, 0], ['O', 0.5, 0], ['H', -0.5, 1], ['H', -0.5, -1], ['H', -1.5, 0], ['H', 1.2, 0.7]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5]]}),
  c2h5oh: mol('C2H5OH', CF.t('ethanol'), 0, {atoms: [['C', -1, 0], ['C', 0, 0], ['O', 1, 0], ['H', -1, 1], ['H', -1, -1], ['H', -2, 0], ['H', 0, 1], ['H', 0, -1], ['H', 1.7, 0.7]], bonds: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8]]}),
  ch3och3: mol('CH3OCH3', CF.t('dimethyl ether'), 0, {atoms: [['C', -1, 0], ['O', 0, 0.3], ['C', 1, 0], ['H', -1, 1], ['H', -1, -1], ['H', -2, 0], ['H', 1, 1], ['H', 1, -1], ['H', 2, 0]], bonds: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [2, 6], [2, 7], [2, 8]]}),
  hcooh: mol('HCOOH', CF.t('formic acid'), 0, {atoms: [['C', 0, 0], ['O', 0, 1], ['O', 0.87, -0.5], ['H', -0.87, -0.5], ['H', 1.7, -0.1]], bonds: [[0, 1], [0, 2], [0, 3], [2, 4]]}),
  ch3cooh: mol('CH3COOH', CF.t('acetic acid'), 0, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['H', -0.6, 1], ['H', -0.6, -1], ['H', -1.6, 0], ['H', 1.85, -0.87]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]}),
  ch3nh2: mol('CH3NH2', CF.t('methylamine'), 0, {atoms: [['C', -0.5, 0], ['N', 0.5, 0], ['H', -0.5, 1], ['H', -0.5, -1], ['H', -1.5, 0], ['H', 1.1, 0.8], ['H', 1.1, -0.8]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6]]}),
  h2o2: mol('H2O2', CF.t('hydrogen peroxide'), 0, {atoms: [['O', -0.5, 0], ['O', 0.5, 0], ['H', -1, 0.87], ['H', 1, -0.87]], bonds: [[0, 1], [0, 2], [1, 3]]}),
  n2h4: mol('N2H4', CF.t('hydrazine'), 0, {atoms: [['N', -0.5, 0], ['N', 0.5, 0], ['H', -1, 0.87], ['H', -1, -0.87], ['H', 1, 0.87], ['H', 1, -0.87]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]]}),
  ch2clcooh: mol('CH2ClCOOH', CF.t('chloroacetic acid'), 0, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['Cl', -0.6, 1], ['H', -0.6, -1], ['H', -1.6, 0], ['H', 1.85, -0.87]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]}),
  chcl2cooh: mol('CHCl2COOH', CF.t('dichloroacetic acid'), 0, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['Cl', -0.6, 1], ['H', -0.6, -1], ['Cl', -1.6, 0], ['H', 1.85, -0.87]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]}),
  ccl3cooh: mol('CCl3COOH', CF.t('trichloroacetic acid'), 0, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['Cl', -0.6, 1], ['Cl', -0.6, -1], ['Cl', -1.6, 0], ['H', 1.85, -0.87]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]}),
  cf3cooh: mol('CF3COOH', CF.t('trifluoroacetic acid'), 0, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['F', -0.6, 1], ['F', -0.6, -1], ['F', -1.6, 0], ['H', 1.85, -0.87]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]}),
  hocl: mol('HOCl', CF.t('hypochlorous acid'), 0, {atoms: [['O', 0, 0], ['H', -1, 0], ['Cl', 0.6, 0.8]], bonds: [[0, 1], [0, 2]]}, {c: 0}),
  hobr: mol('HOBr', CF.t('hypobromous acid'), 0, {atoms: [['O', 0, 0], ['H', -1, 0], ['Br', 0.6, 0.8]], bonds: [[0, 1], [0, 2]]}, {c: 0}),
  hoi: mol('HOI', CF.t('hypoiodous acid'), 0, {atoms: [['O', 0, 0], ['H', -1, 0], ['I', 0.6, 0.8]], bonds: [[0, 1], [0, 2]]}, {c: 0}),
  hno3: mol('HNO3', CF.t('nitric acid'), 0, {atoms: [['N', 0, 0], ['O', -1, 0], ['O', 0.5, 0.87], ['O', 0.5, -0.87], ['H', -1.7, 0.7]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4]]}),
  h2co3: mol('H2CO3', CF.t('carbonic acid'), 0, {atoms: [['C', 0, 0], ['O', 0, 1], ['O', -0.87, -0.5], ['O', 0.87, -0.5], ['H', -1.7, -0.1], ['H', 1.7, -0.1]], bonds: [[0, 1], [0, 2], [0, 3], [2, 4], [3, 5]]}),
  h2so4: mol('H2SO4', CF.t('sulfuric acid'), 0, {atoms: [['S', 0, 0], ['O', 0, 1], ['O', 0, -1], ['O', -1, 0], ['O', 1, 0], ['H', -1.7, -0.7], ['H', 1.7, 0.7]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [3, 5], [4, 6]]}, {adv: true}),
  hclo2: mol('HClO2', CF.t('chlorous acid'), 0, {atoms: [['Cl', 0, 0], ['O', -1, 0], ['O', 0.6, 0.8], ['H', -1.7, 0.7]], bonds: [[0, 1], [0, 2], [1, 3]]}, {adv: true}),
  hclo3: mol('HClO3', CF.t('chloric acid'), 0, {atoms: [['Cl', 0, 0], ['O', -1, 0], ['O', 0.5, 0.87], ['O', 0.5, -0.87], ['H', -1.7, 0.7]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4]]}, {adv: true}),
  hclo4: mol('HClO4', CF.t('perchloric acid'), 0, {atoms: [['Cl', 0, 0], ['O', -1, 0], ['O', 0, 1], ['O', 0, -1], ['O', 1, 0], ['H', -1.7, 0.7]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5]]}, {adv: true}),
  o3: mol('O3', CF.t('ozone'), 0, bent('O', 'O', 'O')), so2: mol('SO2', CF.t('sulfur dioxide'), 0, bent('S', 'O', 'O')), no2m: mol('NO2-', CF.t('nitrite ion'), -1, bent('N', 'O', 'O')),
  no3: mol('NO3-', CF.t('nitrate ion'), -1, star('N', ['O', 'O', 'O'])), co3: mol('CO3^2-', CF.t('carbonate ion'), -2, star('C', ['O', 'O', 'O'])), hcoo: mol('HCOO-', CF.t('formate ion'), -1, {atoms: [['C', 0, 0], ['H', 0, 1], ['O', -0.87, -0.5], ['O', 0.87, -0.5]], bonds: [[0, 1], [0, 2], [0, 3]]}),
  ch3coo: mol('CH3COO-', CF.t('acetate ion'), -1, {atoms: [['C', -0.6, 0], ['C', 0.4, 0], ['O', 0.9, 0.87], ['O', 0.9, -0.87], ['H', -0.6, 1], ['H', -0.6, -1], ['H', -1.6, 0]], bonds: [[0, 1], [1, 2], [1, 3], [0, 4], [0, 5], [0, 6]]}),
  nh4: mol('NH4+', CF.t('ammonium ion'), 1, star('N', ['H', 'H', 'H', 'H'])), h3o: mol('H3O+', CF.t('hydronium ion'), 1, star('O', ['H', 'H', 'H'], 90)), oh: mol('OH-', CF.t('hydroxide ion'), -1, chain(['O', 'H'])), cn: mol('CN-', CF.t('cyanide ion'), -1, chain(['C', 'N'])),
  ocn: mol('OCN-', CF.t('cyanate ion'), -1, chain(['O', 'C', 'N']), {c: 1}), scn: mol('SCN-', CF.t('thiocyanate ion'), -1, chain(['S', 'C', 'N']), {c: 1}), n2o: mol('N2O', CF.t('dinitrogen monoxide'), 0, chain(['N', 'N', 'O']), {c: 1}),
  so3: mol('SO3', CF.t('sulfur trioxide'), 0, star('S', ['O', 'O', 'O']), {adv: true}), so4: mol('SO4^2-', CF.t('sulfate ion'), -2, star('S', ['O', 'O', 'O', 'O']), {adv: true}), po4: mol('PO4^3-', CF.t('phosphate ion'), -3, star('P', ['O', 'O', 'O', 'O']), {adv: true}),
  clo4: mol('ClO4-', CF.t('perchlorate ion'), -1, star('Cl', ['O', 'O', 'O', 'O']), {adv: true}), clo3: mol('ClO3-', CF.t('chlorate ion'), -1, star('Cl', ['O', 'O', 'O'], 90), {adv: true}), clo2: mol('ClO2-', CF.t('chlorite ion'), -1, bent('Cl', 'O', 'O'), {adv: true}), clo: mol('ClO-', CF.t('hypochlorite ion'), -1, chain(['Cl', 'O'])),
  pcl5: mol('PCl5', CF.t('phosphorus pentachloride'), 0, star('P', ['Cl', 'Cl', 'Cl', 'Cl', 'Cl']), {adv: true}), sf4: mol('SF4', CF.t('sulfur tetrafluoride'), 0, star('S', ['F', 'F', 'F', 'F'], 45), {adv: true}), sf6: mol('SF6', CF.t('sulfur hexafluoride'), 0, star('S', ['F', 'F', 'F', 'F', 'F', 'F'], 0), {adv: true}),
  clf3: mol('ClF3', CF.t('chlorine trifluoride'), 0, star('Cl', ['F', 'F', 'F']), {adv: true}), brf5: mol('BrF5', CF.t('bromine pentafluoride'), 0, star('Br', ['F', 'F', 'F', 'F', 'F']), {adv: true}), xef2: mol('XeF2', CF.t('xenon difluoride'), 0, chain(['F', 'Xe', 'F']), {adv: true, c: 1}),
  xef4: mol('XeF4', CF.t('xenon tetrafluoride'), 0, star('Xe', ['F', 'F', 'F', 'F'], 0), {adv: true}), i3: mol('I3-', CF.t('triiodide ion'), -1, chain(['I', 'I', 'I']), {adv: true, c: 1}), icl4: mol('ICl4-', CF.t('tetrachloroiodate ion'), -1, star('I', ['Cl', 'Cl', 'Cl', 'Cl'], 0), {adv: true})
};
M.KEYS = Object.keys(LIB);
const total = m => m.atoms.reduce((s, a) => s + VAL[a[0]], 0) - m.q;
const orderSum = (m, o, i) => m.bonds.reduce((s, b, k) => s + (b[0] === i || b[1] === i ? o[k] : 0), 0);
const fc = (m, o, lps, i) => VAL[m.atoms[i][0]] - 2 * lps[i] - orderSum(m, o, i);
function allowed(el, exp) { if (el === 'H') return [2]; if (el === 'Be') return [4]; if (el === 'B') return [6, 8]; if (BIG[el] && exp) return [8, 10, 12]; return [8]; }
M.solve = (m, exp) => {
  const nb = m.bonds.length, na = m.atoms.length, out = [], o = [], need = total(m);
  const hb = m.bonds.map(b => m.atoms[b[0]][0] === 'H' || m.atoms[b[1]][0] === 'H' || m.atoms[b[0]][0] === 'F' || m.atoms[b[1]][0] === 'F');
  (function rec(k) {
    if (k < nb) { for (let x = 1; x <= (hb[k] ? 1 : 3); x++) { o[k] = x; rec(k + 1); } return; }
    if (2 * o.reduce((s, x) => s + x, 0) > need) return;
    const opts = m.atoms.map((a, i) => { const bs = 2 * orderSum(m, o, i); return allowed(a[0], exp).filter(t => t >= bs).map(t => (t - bs) / 2); });
    if (opts.some(x => !x.length)) return;
    (function pick(i, lps, used) {
      if (used > need) return;
      if (i === na) { if (used === need) { const F = lps.map((_, j) => fc(m, o, lps, j));
        out.push({orders: o.slice(), lps: lps.slice(), fc: F, score: F.reduce((s, x) => s + Math.abs(x), 0), tie: F.reduce((s, x, j) => s + x * EN[m.atoms[j][0]], 0), extra: lps.reduce((s, lp, j) => s + Math.max(0, 2 * lp + 2 * orderSum(m, o, j) - 8), 0)}); } return; }
      opts[i].forEach(lp => pick(i + 1, lps.concat([lp]), used + 2 * lp));
    })(0, [], 2 * o.reduce((s, x) => s + x, 0));
  })(0);
  return out;
};
M.best = list => { if (!list.length) return []; const s = Math.min(...list.map(x => x.score)); let a = list.filter(x => x.score === s);
  const t = Math.min(...a.map(x => x.tie)); a = a.filter(x => x.tie < t + 1e-6); const e = Math.min(...a.map(x => x.extra)); return a.filter(x => x.extra === e); };
// structures for a molecule; mode 'fc' minimizes formal charge (expanded octets allowed), 'octet' keeps octets where possible
const memo = {};
M.structures = (key, mode) => { const id = key + '|' + mode; if (memo[id]) return memo[id]; const m = LIB[key];
  let list = M.best(M.solve(m, mode === 'fc' && !!m.adv)); if (!list.length) list = M.best(M.solve(m, true)); return (memo[id] = list); };
// central atom: given index, else the non-H atom with most bonds
M.central = m => { if (m.c !== undefined) return m.c; let best = 0, bn = -1; m.atoms.forEach((a, i) => { const n = m.bonds.filter(b => b[0] === i || b[1] === i).length; if (a[0] !== 'H' && n > bn) { bn = n; best = i; } }); return best; };
M.neighbors = (m, i) => m.bonds.map((b, k) => b[0] === i ? [b[1], k] : b[1] === i ? [b[0], k] : null).filter(Boolean);
/* ---------- VSEPR ---------- */
const S3 = Math.sqrt(3) / 2;
// domain sets: v = 3D direction (x right, y up, z toward viewer), d = 2D drawing direction, st = p plain, w wedge, h hashed
const DOM = {
  1: [{v: [1, 0, 0], d: [1, 0], st: 'p'}],
  2: [{v: [-1, 0, 0], d: [-1, 0], st: 'p'}, {v: [1, 0, 0], d: [1, 0], st: 'p'}],
  3: [{v: [0, 1, 0], d: [0, 1], st: 'p'}, {v: [-S3, -0.5, 0], d: [-S3, -0.5], st: 'p'}, {v: [S3, -0.5, 0], d: [S3, -0.5], st: 'p'}],
  4: [{v: [0, 1, 0], d: [0, 1], st: 'p'}, {v: [-0.943, -0.333, 0], d: [-0.943, -0.333], st: 'p'}, {v: [0.471, -0.333, 0.816], d: [0.66, -0.5], st: 'w'}, {v: [0.471, -0.333, -0.816], d: [0.25, -0.72], st: 'h'}],
  5: [{v: [0, 1, 0], d: [0, 1], st: 'p'}, {v: [0, -1, 0], d: [0, -1], st: 'p'}, {v: [-1, 0, 0], d: [-1, 0], st: 'p'}, {v: [0.5, 0, 0.866], d: [0.72, -0.34], st: 'w'}, {v: [0.5, 0, -0.866], d: [0.72, 0.34], st: 'h'}],
  6: [{v: [0, 1, 0], d: [0, 1], st: 'p'}, {v: [0, -1, 0], d: [0, -1], st: 'p'}, {v: [-1, 0, 0], d: [-1, 0], st: 'p'}, {v: [1, 0, 0], d: [1, 0], st: 'p'}, {v: [0, 0, 1], d: [-0.5, -0.38], st: 'w'}, {v: [0, 0, -1], d: [0.5, 0.38], st: 'h'}]
};
const LPI = {'2-1': [0], '3-1': [0], '3-2': [0, 1], '4-1': [0], '4-3': [0, 2, 3], '5-1': [2], '5-2': [3, 4], '5-3': [2, 3, 4], '6-1': [1], '6-2': [0, 1]};
// water-like 4-2: draw both atoms in the plane, lone pairs above
const SPECIAL = {'4-3': {atoms: [{v: [1, 0, 0], d: [1, 0], st: 'p'}], lps: [{v: [-0.33, 0.94, 0], d: [-0.33, 0.94], st: 'p'}, {v: [-0.33, -0.47, 0.82], d: [-0.6, -0.6], st: 'p'}, {v: [-0.33, -0.47, -0.82], d: [-0.95, 0.1], st: 'p'}]}, '4-2': {atoms: [{v: [-0.816, -0.577, 0], d: [-0.82, -0.58], st: 'p'}, {v: [0.816, -0.577, 0], d: [0.82, -0.58], st: 'p'}], lps: [{v: [0, 0.577, 0.816], d: [-0.45, 0.75], st: 'w'}, {v: [0, 0.577, -0.816], d: [0.45, 0.75], st: 'h'}]}};
M.EDG = {1: 'linear', 2: 'linear', 3: 'trigonal planar', 4: 'tetrahedral', 5: 'trigonal bipyramidal', 6: 'octahedral'};
M.SHAPE = {'1-0': ['linear', 'none'], '2-0': ['linear', '180°'], '2-1': ['linear', 'none'], '3-0': ['trigonal planar', '120°'], '3-1': ['bent', '<120°'], '3-2': ['linear', 'none'], '4-0': ['tetrahedral', '109.5°'], '4-1': ['trigonal pyramidal', '<109.5°'], '4-2': ['bent', '<109.5°'], '4-3': ['linear', 'none'],
  '5-0': ['trigonal bipyramidal', '90° and 120°'], '5-1': ['seesaw', '<90° and <120°'], '5-2': ['T-shaped', '<90°'], '5-3': ['linear', '180°'], '6-0': ['octahedral', '90°'], '6-1': ['square pyramidal', '<90°'], '6-2': ['square planar', '90°']};
M.HYB = {2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²'};
M.geometry = (bonded, lp) => { const s = bonded + lp; const key = s + '-' + lp;
  if (SPECIAL[key]) return {steric: s, lp, atoms: SPECIAL[key].atoms, lps: SPECIAL[key].lps, edg: M.EDG[s], shape: M.SHAPE[key]};
  const D = DOM[Math.max(1, s)] || DOM[4]; const li = LPI[key] || []; const atoms = D.filter((_, i) => !li.includes(i)), lps = D.filter((_, i) => li.includes(i));
  return {steric: s, lp, atoms: atoms.slice(0, bonded), lps, edg: M.EDG[s] || '', shape: M.SHAPE[key] || ['', '']}; };
// net dipole (Debye-free, EN units) from a central atom's bonded neighbors' 3D directions
M.netDipole = (cEl, outs, vecs, lps) => { const v = [0, 0, 0]; outs.forEach((el, i) => { const d = EN[el] - EN[cEl]; for (let k = 0; k < 3; k++) v[k] += d * vecs[i][k]; });
  // lone pairs add density on their side; treat each as +0.5 toward the lone pair when the atoms are not symmetric
  return v; };
M.label = s => CF.P.label(String(s));
})();

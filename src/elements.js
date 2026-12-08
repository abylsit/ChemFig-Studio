/* Element data and electron configurations shared by the orbital, Bohr model and nuclide figures. */
(function () {
'use strict';
const E = CF.E = {};
E.SYM = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
  'Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe', 'Cs', 'Ba', 'La', 'Ce', 'Pr', 'Nd', 'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb', 'Lu',
  'Hf', 'Ta', 'W', 'Re', 'Os', 'Ir', 'Pt', 'Au', 'Hg', 'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn', 'Fr', 'Ra', 'Ac', 'Th', 'Pa', 'U', 'Np', 'Pu', 'Am'];
E.NAME = ['', CF.t('hydrogen'), CF.t('helium'), CF.t('lithium'), CF.t('beryllium'), CF.t('boron'), CF.t('carbon'), CF.t('nitrogen'), CF.t('oxygen'), CF.t('fluorine'), CF.t('neon'), CF.t('sodium'), CF.t('magnesium'), CF.t('aluminum'), CF.t('silicon'), CF.t('phosphorus'), CF.t('sulfur'), CF.t('chlorine'), CF.t('argon'),
  CF.t('potassium'), CF.t('calcium'), CF.t('scandium'), CF.t('titanium'), CF.t('vanadium'), CF.t('chromium'), CF.t('manganese'), CF.t('iron'), CF.t('cobalt'), CF.t('nickel'), CF.t('copper'), CF.t('zinc'), CF.t('gallium'), CF.t('germanium'), CF.t('arsenic'), CF.t('selenium'), CF.t('bromine'), CF.t('krypton'),
  CF.t('rubidium'), CF.t('strontium'), CF.t('yttrium'), CF.t('zirconium'), CF.t('niobium'), CF.t('molybdenum'), CF.t('technetium'), CF.t('ruthenium'), CF.t('rhodium'), CF.t('palladium'), CF.t('silver'), CF.t('cadmium'), CF.t('indium'), CF.t('tin'), CF.t('antimony'), CF.t('tellurium'), CF.t('iodine'), CF.t('xenon'), CF.t('cesium'), CF.t('barium')];
// mass number of the most abundant (or longest-lived) isotope
const MA = {1: 1, 2: 4, 3: 7, 4: 9, 5: 11, 6: 12, 7: 14, 8: 16, 9: 19, 10: 20, 11: 23, 12: 24, 13: 27, 14: 28, 15: 31, 16: 32, 17: 35, 18: 40, 19: 39, 20: 40, 21: 45, 22: 48, 23: 51, 24: 52, 25: 55, 26: 56, 27: 59, 28: 58, 29: 63, 30: 64,
  31: 69, 32: 74, 33: 75, 34: 80, 35: 79, 36: 84, 37: 85, 38: 88, 39: 89, 40: 90, 41: 93, 42: 98, 43: 98, 44: 102, 45: 103, 46: 106, 47: 107, 48: 114, 49: 115, 50: 120, 51: 121, 52: 130, 53: 127, 54: 132, 55: 133, 56: 138,
  74: 184, 78: 195, 79: 197, 80: 202, 82: 208, 83: 209, 84: 209, 86: 222, 88: 226, 90: 232, 92: 238, 94: 244, 95: 243};
Object.assign(E.NAME, {74: CF.t('tungsten'), 78: CF.t('platinum'), 79: CF.t('gold'), 80: CF.t('mercury'), 82: CF.t('lead'), 83: CF.t('bismuth'), 84: CF.t('polonium'), 86: CF.t('radon'), 88: CF.t('radium'), 90: CF.t('thorium'), 92: CF.t('uranium'), 94: CF.t('plutonium'), 95: CF.t('americium')});
E.massNum = Z => MA[Z] || null;
E.zOf = s => E.SYM.indexOf(String(s).trim());
// subshells in filling (Madelung) order
E.ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p'];
E.CAP = {s: 2, p: 6, d: 10, f: 14};
const EXC = {24: {'3d': 5, '4s': 1}, 29: {'3d': 10, '4s': 1}, 41: {'4d': 4, '5s': 1}, 42: {'4d': 5, '5s': 1}, 44: {'4d': 7, '5s': 1}, 45: {'4d': 8, '5s': 1}, 46: {'4d': 10, '5s': 0}, 47: {'4d': 10, '5s': 1}};
E.isException = Z => !!EXC[Z];
const nOf = s => +s[0], lOf = s => 'spdf'.indexOf(s[1]);
// configuration as {subshell: electrons}; q is the ion charge (+2 removes two electrons)
E.config = (Z, q = 0, aufbauOnly = false) => {
  const cf = {}; let left = Z;
  for (const s of E.ORDER) { if (left <= 0) break; const e = Math.min(E.CAP[s[1]], left); cf[s] = e; left -= e; }
  if (!aufbauOnly && EXC[Z]) Object.assign(cf, EXC[Z]);
  if (q > 0) { // cations lose electrons from the highest n first (4s before 3d), then the highest l
    let rm = q; while (rm > 0) { const keys = Object.keys(cf).filter(k => cf[k] > 0).sort((a, b) => nOf(b) - nOf(a) || lOf(b) - lOf(a)); if (!keys.length) break; cf[keys[0]]--; rm--; } }
  if (q < 0) { let add = -q; for (const s of E.ORDER) { if (add <= 0) break; const room = E.CAP[s[1]] - (cf[s] || 0); const e = Math.min(room, add); if (e > 0) { cf[s] = (cf[s] || 0) + e; add -= e; } } }
  return cf;
};
// subshells in written order (by n, then l), dropping empty ones except a d or s left empty by an exception
E.written = cf => Object.keys(cf).filter(k => cf[k] > 0).sort((a, b) => E.ORDER.indexOf(a) - E.ORDER.indexOf(b));
E.byShell = cf => Object.keys(cf).filter(k => cf[k] > 0).sort((a, b) => nOf(a) - nOf(b) || lOf(a) - lOf(b));
const SUP = CF.sup;
E.configText = (cf, o = {}) => { // o.order: 'fill' | 'shell'; o.noble: shorthand
  let keys = o.order === 'shell' ? E.byShell(cf) : E.written(cf); let pre = '';
  if (o.noble) { const tot = keys.reduce((s, k) => s + cf[k], 0);
    for (const ng of [86, 54, 36, 18, 10, 2]) { if (ng >= tot) continue; const core = E.config(ng); const ck = Object.keys(core);
      if (ck.every(k => cf[k] === core[k])) { pre = '[' + E.SYM[ng] + '] '; keys = keys.filter(k => !ck.includes(k)); break; } } }
  return pre + keys.map(k => k + (o.rich ? '^{' + cf[k] + '}' : SUP(cf[k]))).join(' ');
};
E.unpaired = cf => Object.keys(cf).reduce((s, k) => { const n = E.CAP[k[1]] / 2, e = cf[k]; return s + (e <= n ? e : 2 * n - e); }, 0);
E.ionText = (sym, q) => sym + (q ? CF.sup((Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-')) : '');
// "Fe3+", "O2-", "Na+", "Cl-", "Fe" -> {Z, q}
E.parseIon = s => { const m = String(s).trim().match(/^([A-Z][a-z]?)(?:\^?\{?(\d*)([+\-−])\}?)?$/); if (!m) return null; const Z = E.zOf(m[1]); if (Z < 1) return null; const q = m[3] ? (m[3] === '+' ? 1 : -1) * (m[2] ? +m[2] : 1) : 0; return {Z, q}; };
})();

/* Atomic structure graphs: mass spectra, first ionization energy trends, successive ionization energies. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil, sup} = CF;
// isotopes: [mass number, exact mass (u), % abundance]
const ISO = {
  H: [[1, 1.00783, 99.985], [2, 2.01410, 0.015]], Li: [[6, 6.0151, 7.59], [7, 7.0160, 92.41]], B: [[10, 10.0129, 19.9], [11, 11.0093, 80.1]], C: [[12, 12.0000, 98.93], [13, 13.0034, 1.07]],
  N: [[14, 14.0031, 99.64], [15, 15.0001, 0.36]], O: [[16, 15.9949, 99.76], [17, 16.9991, 0.04], [18, 17.9992, 0.20]], Ne: [[20, 19.9924, 90.48], [21, 20.9938, 0.27], [22, 21.9914, 9.25]],
  Mg: [[24, 23.9850, 78.99], [25, 24.9858, 10.00], [26, 25.9826, 11.01]], Si: [[28, 27.9769, 92.23], [29, 28.9765, 4.68], [30, 29.9738, 3.09]], S: [[32, 31.9721, 94.99], [33, 32.9715, 0.75], [34, 33.9679, 4.25], [36, 35.9671, 0.01]],
  Cl: [[35, 34.9689, 75.76], [37, 36.9659, 24.24]], Ar: [[36, 35.9675, 0.337], [38, 37.9627, 0.063], [40, 39.9624, 99.600]], K: [[39, 38.9637, 93.26], [40, 39.9640, 0.012], [41, 40.9618, 6.73]],
  Cu: [[63, 62.9296, 69.15], [65, 64.9278, 30.85]], Zn: [[64, 63.9291, 49.17], [66, 65.9260, 27.73], [67, 66.9271, 4.04], [68, 67.9248, 18.45], [70, 69.9253, 0.61]],
  Ga: [[69, 68.9256, 60.11], [71, 70.9247, 39.89]], Ge: [[70, 69.9242, 20.38], [72, 71.9221, 27.31], [73, 72.9235, 7.76], [74, 73.9212, 36.72], [76, 75.9214, 7.83]],
  Br: [[79, 78.9183, 50.69], [81, 80.9163, 49.31]], Rb: [[85, 84.9118, 72.17], [87, 86.9092, 27.83]], Sr: [[84, 83.9134, 0.56], [86, 85.9093, 9.86], [87, 86.9089, 7.00], [88, 87.9056, 82.58]],
  Zr: [[90, 89.9047, 51.45], [91, 90.9056, 11.22], [92, 91.9050, 17.15], [94, 93.9063, 17.38], [96, 95.9083, 2.80]], Ag: [[107, 106.9051, 51.84], [109, 108.9048, 48.16]],
  Pb: [[204, 203.973, 1.4], [206, 205.974, 24.1], [207, 206.976, 22.1], [208, 207.977, 52.4]]
};
function peaks(p) {
  let iso = p.el === 'custom' ? String(p.custom).split(/\n/).map(l => l.split(/[,\s]+/).map(Number)).filter(a => a.length >= 2 && isFinite(a[0])).map(a => a.length >= 3 ? [Math.round(a[0]), a[0], a[a.length - 1]] : [Math.round(a[0]), a[0], a[1]]) : ISO[p.el];
  if (p.diatomic) { const m = {}; iso.forEach(a => iso.forEach(b => { const k = a[0] + b[0]; m[k] = m[k] || [k, 0, 0]; m[k][1] = a[1] + b[1]; m[k][2] += a[2] * b[2] / 100; })); iso = Object.values(m).sort((a, b) => a[0] - b[0]); }
  return iso;
}
function msRender(p, S, W, H, cm) {
  const pk = peaks(p), fs = S.fs; const tot = pk.reduce((s, q) => s + q[2], 0); const top = Math.max(...pk.map(q => q[2]));
  const val = q => p.yMode === 'rel' ? q[2] / top * 100 : q[2] / tot * 100;
  const shown = pk.filter(q => val(q) >= +p.minPct);
  const mn = Math.min(...shown.map(q => q[0])), mx = Math.max(...shown.map(q => q[0]));
  const x0 = Math.floor(mn - Math.max(2, (mx - mn) * 0.25)), x1 = Math.ceil(mx + Math.max(2, (mx - mn) * 0.25));
  const name = p.hideName ? CF.t('element X') : (p.el === 'custom' ? p.cname : p.el) + (p.diatomic ? '₂' : '');
  const title = CF.titleOf(cm, CF.t`Mass spectrum of ${name}`);
  const xt = []; const step = x1 - x0 > 16 ? 2 : 1; for (let v = Math.ceil(x0 / step) * step; v <= x1; v += step) xt.push({v, l: String(v)});
  const fr = CF.frame(S, W, H, {x0, x1, y0: 0, y1: 110, title, xt, xl: cm.xl || CF.t('Mass/charge (m/z)'), yl: cm.yl || (p.yMode === 'rel' ? CF.t('Relative abundance') : CF.t('Abundance (%)')), yt: [0, 20, 40, 60, 80, 100].map(v => ({v, l: String(v)}))});
  const {X, Y} = fr; let b = fr.under, ann = '';
  const bw = Math.min(fr.pw / (x1 - x0) * 0.28, fs * 0.9);
  shown.forEach((q, i) => { const v = val(q); b += `<rect x="${f(X(q[0]) - bw / 2)}" y="${f(Y(v))}" width="${f(bw)}" height="${f(Y(0) - Y(v))}" fill="${S.mode === 'color' ? S.curve : '#000'}"/>`;
    if (p.vals) ann += text(X(q[0]), Y(v) - fs * 0.4, `${+v.toFixed(v < 1 ? 2 : 1)}`, {fs: fs * 0.8, a: 'middle', halo: true, id: 'v' + i}); });
  const avg = pk.reduce((s, q) => s + q[1] * q[2], 0) / tot;
  const facts = [`${name}: ${pk.map(q => `m/z ${q[0]} (${q[2].toFixed(2)}%)`).join(', ')}`, CF.t`Average ${p.diatomic ? CF.t('molecular') : CF.t('atomic')} mass = ${avg.toFixed(3)} u`];
  if (p.diatomic) facts.push(CF.t('Diatomic peaks come from every pair of isotopes; abundance = product of the isotope fractions'));
  return {body: b + ann + fr.over, facts, key: CF.t`${name}: average mass ${avg.toFixed(2)} u`};
}
CF.register({
  render: msRender, id: 'massspec', label: CF.t('Mass spectrum'), group: 'Graphs',
  defaults: {el: 'Mg', cname: 'Element X', custom: '24, 79\n25, 10\n26, 11', diatomic: false, yMode: 'pct', vals: true, minPct: 0.05, hideName: false},
  prose: {cname: CF.t('Element X')},
  note: CF.t('Isotope masses and natural abundances from standard tables. The diatomic option builds the molecular ion peaks (such as Cl₂ at 70, 72, 74).'),
  controls: p => FS(CF.t('Sample'), ctl('fig', 'el', CF.t('Element'), 'sel', p, {opts: [...Object.keys(ISO).map(k => [k, k]), ['custom', CF.t('My own isotopes')]]}) + (p.el === 'custom' ? ctl('fig', 'cname', CF.t('Name'), 'text', p) + ctl('fig', 'custom', CF.t('Isotopes, one per line: mass, abundance %'), 'area', p, {rows: 3}) : '') + ctl('fig', 'diatomic', CF.t('Diatomic molecule (X₂)'), 'chk', p))
    + FS(CF.t('Display'), ctl('fig', 'yMode', CF.t('Vertical axis'), 'sel', p, {opts: [['pct', CF.t('Percent abundance')], ['rel', CF.t('Relative to the tallest peak (100)')]]}) + ctl('fig', 'vals', CF.t('Values on the bars'), 'chk', p) + ctl('fig', 'minPct', CF.t('Hide peaks below (%)'), 'num', p, {step: 0.01, min: 0}) + ctl('fig', 'hideName', CF.t('Hide the element identity'), 'chk', p)),
  redrawOn: ['el'],
  varyDefaults: {vEl: true},
  varyControls: o => ctl('vt', 'vEl', CF.t('Different element on each form (name hidden)'), 'chk', o),
  vary: (base, o, r, n) => { const els = CF.shuffle(r, ['B', 'Ne', 'Mg', 'Si', 'Cl', 'K', 'Cu', 'Ga', 'Br', 'Rb', 'Ag', 'Zn']); return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vEl) { p.el = els[i % els.length]; p.hideName = true; } return p; }); },
  fileName: p => 'mass-spectrum-' + (p.el === 'custom' ? 'custom' : p.el),
  test: {peaks, ISO}
});

/* ---------- ionization energies ---------- */
const SYM = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr'];
const IE1 = [0, 1312, 2372, 520, 899, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578, 787, 1012, 1000, 1251, 1521, 419, 590, 633, 659, 651, 653, 717, 762, 760, 737, 746, 906, 579, 762, 947, 941, 1140, 1351];
const IEN = {H: [1312], He: [2372, 5251], Li: [520, 7298, 11815], Be: [899, 1757, 14849, 21007], B: [801, 2427, 3660, 25026, 32827], C: [1086, 2353, 4621, 6223, 37831, 47277], N: [1402, 2856, 4578, 7475, 9445, 53267, 64360], O: [1314, 3388, 5300, 7469, 10990, 13327, 71330, 84078],
  F: [1681, 3374, 6147, 8408, 11023, 15164, 17868, 92038], Ne: [2081, 3952, 6122, 9371, 12177, 15238, 19999, 23069], Na: [496, 4562, 6910, 9543, 13354, 16613, 20117, 25496, 28932, 141362], Mg: [738, 1451, 7733, 10543, 13630, 18020, 21711, 25661, 31653, 35458],
  Al: [578, 1817, 2745, 11577, 14842, 18379, 23326, 27465, 31853, 38473], Si: [787, 1577, 3232, 4356, 16091, 19805, 23780, 29287, 33878, 38726], P: [1012, 1907, 2914, 4964, 6274, 21267, 25431, 29872], S: [1000, 2252, 3357, 4556, 7004, 8496, 27107, 31719],
  Cl: [1251, 2298, 3822, 5158, 6542, 9362, 11018, 33604], Ar: [1521, 2666, 3931, 5771, 7238, 8781, 11995, 13842], K: [419, 3052, 4420, 5877, 7975, 9590, 11343, 14944], Ca: [590, 1145, 4912, 6491, 8153, 10496, 12270, 14206]};
function ieRender(p, S, W, H, cm) {
  const fs = S.fs; let b, ann = '', fr, facts = [];
  const barC = S.mode === 'color' ? S.curve : S.mode === 'gray' ? '#666' : '#000';
  if (p.kind === 'first') {
    const z0 = Math.max(1, +p.z0), z1 = Math.min(36, Math.max(z0 + 1, +p.z1)); const zs = Array.from({length: z1 - z0 + 1}, (_, i) => z0 + i);
    const ymax = niceCeil(Math.max(...zs.map(z => IE1[z])) * 1.1);
    const xt = zs.map(z => ({v: z, l: p.xSym ? SYM[z] : String(z)}));
    fr = CF.frame(S, W, H, {x0: z0 - 0.7, x1: z1 + 0.7, y0: 0, y1: ymax, xt, title: CF.titleOf(cm, CF.t('First ionization energy')), xl: cm.xl || (p.xSym ? CF.t('Element') : CF.t('Atomic number')), yl: cm.yl || CF.t('First ionization energy (kJ/mol)')});
    const {X, Y} = fr; b = fr.under;
    if (p.style === 'bars') { const w = fr.pw / zs.length * 0.62; zs.forEach(z => { const hi = p.hl.split(/[,\s]+/).includes(SYM[z]); b += `<rect x="${f(X(z) - w / 2)}" y="${f(Y(IE1[z]))}" width="${f(w)}" height="${f(Y(0) - Y(IE1[z]))}" fill="${hi ? S.acc : barC}"/>`; }); }
    else { b += `<path d="${zs.map((z, i) => (i ? 'L' : 'M') + f(X(z)) + ',' + f(Y(IE1[z]))).join('')}" fill="none" stroke="${barC}" stroke-width="${f(S.lw * 1.3)}"/>`;
      zs.forEach(z => { const hi = p.hl.split(/[,\s]+/).includes(SYM[z]); b += `<circle cx="${f(X(z))}" cy="${f(Y(IE1[z]))}" r="${f(fs * 0.3)}" fill="${hi ? S.acc : barC}"/>`; }); }
    if (p.ptLabels) zs.forEach(z => { ann += text(X(z), Y(IE1[z]) - fs * 0.55, SYM[z], {fs: fs * 0.72, a: 'middle', halo: true, id: 'e' + z}); });
    facts = zs.map(z => CF.t`${SYM[z]}: ${IE1[z]} kJ/mol`); facts.unshift(CF.t('Trend: increases across a period (greater effective nuclear charge), drops at each new period. Dips at group 13 (p electron) and group 16 (paired p electron).'));
    return {body: b + ann + fr.over, facts, key: CF.t`First IE, Z = ${z0}–${z1}`};
  }
  const el = p.el, v = (IEN[el] || IEN.Mg).slice(0, Math.max(1, +p.n)); const log = p.log;
  const ymin = log ? Math.pow(10, Math.floor(Math.log10(Math.min(...v)))) : 0, ymaxv = log ? Math.pow(10, Math.ceil(Math.log10(Math.max(...v) * 1.2))) : niceCeil(Math.max(...v) * 1.12);
  const lg = x => Math.log10(x);
  const nm = p.hideName ? CF.t('element X') : el;
  fr = CF.frame(S, W, H, {x0: 0.3, x1: v.length + 0.7, y0: log ? lg(ymin) : 0, y1: log ? lg(ymaxv) : ymaxv, xt: v.map((_, i) => ({v: i + 1, l: String(i + 1)})),
    yt: log ? Array.from({length: lg(ymaxv) - lg(ymin) + 1}, (_, i) => ({v: lg(ymin) + i, l: String(Math.pow(10, lg(ymin) + i))})) : undefined,
    title: CF.titleOf(cm, CF.t`Successive ionization energies of ${nm}`), xl: cm.xl || CF.t('Ionization number'), yl: cm.yl || CF.t`Ionization energy (kJ/mol)${log ? CF.t(', log scale') : ''}`, yw: 5});
  const {X, Y} = fr; b = fr.under; const w = Math.min(fr.pw / v.length * 0.6, fs * 3);
  let jump = 0, jr = 0; for (let i = 0; i < v.length - 1; i++) { const r = v[i + 1] / v[i]; if (r > jr) { jr = r; jump = i + 1; } }
  v.forEach((e, i) => { const y = Y(log ? lg(e) : e); const hi = p.jump && i === jump; b += `<rect x="${f(X(i + 1) - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(Y(log ? lg(ymin) : 0) - y)}" fill="${hi ? S.acc : barC}"/>`;
    if (p.vals) ann += text(X(i + 1), y - fs * 0.4, String(e), {fs: fs * 0.75, a: 'middle', halo: true, id: 'v' + i}); });
  const valence = jump > 1 ? CF.t`${jump} valence electrons` : CF.t`${jump} valence electron`;
  facts = [CF.t`${el}: ${v.map((e, i) => `IE${i + 1} = ${e}`).join(', ')} kJ/mol`, CF.t`Largest jump between IE${jump} and IE${jump + 1}: ${valence} (the next electron comes from a core shell)`];
  return {body: b + ann + fr.over, facts, key: `${el}: ${valence}`};
}
CF.register({
  render: ieRender, id: 'ionization', label: CF.t('Ionization energy'), group: 'Graphs',
  defaults: {kind: 'succ', el: 'Mg', n: 6, log: false, vals: true, jump: true, hideName: false, z0: 1, z1: 20, style: 'line', xSym: false, ptLabels: true, hl: ''},
  note: CF.t('Ionization energies in kJ/mol from standard tables (NIST). Successive energies show the big jump after the valence electrons; the trend plot shows first ionization energy by atomic number.'),
  controls: p => FS(CF.t('Graph'), ctl('fig', 'kind', CF.t('Show'), 'sel', p, {opts: [['succ', CF.t('Successive ionization energies of one element')], ['first', CF.t('First ionization energy across elements')]]}))
    + (p.kind === 'first' ? FS(CF.t('Elements'), ctl('fig', 'z0', CF.t('From atomic number'), 'num', p, {step: 1, min: 1, max: 35}) + ctl('fig', 'z1', CF.t('To atomic number'), 'num', p, {step: 1, min: 2, max: 36}) + ctl('fig', 'style', CF.t('Draw as'), 'sel', p, {opts: [['line', CF.t('Points and line')], ['bars', CF.t('Bars')]]}) + ctl('fig', 'xSym', CF.t('Symbols on the axis instead of numbers'), 'chk', p) + ctl('fig', 'ptLabels', CF.t('Symbols above the points'), 'chk', p) + ctl('fig', 'hl', CF.t('Highlight these elements (symbols)'), 'text', p))
      : FS(CF.t('Element'), ctl('fig', 'el', CF.t('Element'), 'sel', p, {opts: Object.keys(IEN).map(k => [k, k])}) + ctl('fig', 'n', CF.t('Number of ionizations to show'), 'num', p, {step: 1, min: 1, max: 10}) + ctl('fig', 'log', CF.t('Logarithmic energy axis'), 'chk', p) + ctl('fig', 'vals', CF.t('Values on the bars'), 'chk', p) + ctl('fig', 'jump', CF.t('Highlight the bar after the big jump'), 'chk', p) + ctl('fig', 'hideName', CF.t('Hide the element identity'), 'chk', p))),
  redrawOn: ['kind'],
  numeric: ['n', 'z0', 'z1'],
  varyDefaults: {vEl: true},
  varyControls: o => ctl('vt', 'vEl', CF.t('Different element on each form (name hidden)'), 'chk', o),
  vary: (base, o, r, n) => { const els = CF.shuffle(r, ['Li', 'Be', 'B', 'C', 'Na', 'Mg', 'Al', 'Si', 'P', 'K', 'Ca']); return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vEl) { p.kind = 'succ'; p.el = els[i % els.length]; p.hideName = true; p.n = Math.min(IEN[p.el].length, Math.max(+base.n, 5)); } return p; }); },
  fileName: p => p.kind === 'first' ? 'first-ionization-energy' : 'successive-ionization-' + p.el,
  test: {IE1, IEN}
});
})();

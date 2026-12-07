/* Titration curves: exact pH from the full charge balance at 25 °C. */
(function () {
'use strict';
const {f, sci, KW, text, frame, place, niceCeil, ctl, fs: FS} = CF;
// Constants match chem-sim-maker where both list a species.
const COMPS = [
  {id: 'hcl', name: 'HCl', full: 'hydrochloric acid', cls: 'sa', K: []},
  {id: 'hno3', name: 'HNO₃', full: 'nitric acid', cls: 'sa', K: []},
  {id: 'ch3cooh', name: 'CH₃COOH', full: 'acetic acid', cls: 'wa', K: [1.8e-5]},
  {id: 'hcooh', name: 'HCOOH', full: 'formic acid', cls: 'wa', K: [1.8e-4]},
  {id: 'benz', name: 'C₆H₅COOH', full: 'benzoic acid', cls: 'wa', K: [6.3e-5]},
  {id: 'hf', name: 'HF', full: 'hydrofluoric acid', cls: 'wa', K: [7.2e-4]},
  {id: 'hno2', name: 'HNO₂', full: 'nitrous acid', cls: 'wa', K: [4.5e-4]},
  {id: 'hocl', name: 'HOCl', full: 'hypochlorous acid', cls: 'wa', K: [3.5e-8]},
  {id: 'hcn', name: 'HCN', full: 'hydrocyanic acid', cls: 'wa', K: [4.9e-10]},
  {id: 'custom', name: 'HA', full: 'custom weak acid', cls: 'wa', K: [1e-5]},
  {id: 'ox', name: 'H₂C₂O₄', full: 'oxalic acid', cls: 'da', K: [5.9e-2, 6.4e-5]},
  {id: 'h2so3', name: 'H₂SO₃', full: 'sulfurous acid', cls: 'da', K: [1.4e-2, 6.3e-8]},
  {id: 'h2co3', name: 'H₂CO₃', full: 'carbonic acid', cls: 'da', K: [4.3e-7, 5.6e-11]},
  {id: 'h3po4', name: 'H₃PO₄', full: 'phosphoric acid', cls: 'ta', K: [7.5e-3, 6.2e-8, 4.8e-13]},
  {id: 'naoh', name: 'NaOH', full: 'sodium hydroxide', cls: 'sb', K: []},
  {id: 'nh3', name: 'NH₃', full: 'ammonia', cls: 'wb', Kb: 1.8e-5},
  {id: 'mea', name: 'CH₃NH₂', full: 'methylamine', cls: 'wb', Kb: 4.4e-4},
  {id: 'pyr', name: 'C₅H₅N', full: 'pyridine', cls: 'wb', Kb: 1.7e-9}
];
const CLS = {sa: 'Strong acid', wa: 'Weak acid', da: 'Diprotic acid', ta: 'Triprotic acid', sb: 'Strong base', wb: 'Weak base'};
const GENERIC = {sa: 'a strong acid', wa: 'a weak acid, HA', da: 'a diprotic acid, H₂A', ta: 'a triprotic acid, H₃A', sb: 'a strong base', wb: 'a weak base, B'};
const INDS = {none: null, php: ['phenolphthalein', 8.2, 10.0], btb: ['bromothymol blue', 6.0, 7.6], mr: ['methyl red', 4.4, 6.2], mo: ['methyl orange', 3.1, 4.4]};
const compOf = p => { const c = COMPS.find(c => c.id === p.comp) || COMPS[2]; return c.id === 'custom' ? {...c, K: [10 ** -p.pKa]} : c; };
const isAcid = c => !['sb', 'wb'].includes(c.cls);

function solvePH(V, p, c) {
  const Vt = p.Va + V; let CA = 0, K = [], CB = 0, KaB = 0, Na = 0, Cl = 0;
  if (isAcid(c)) { CA = p.Ca * p.Va / Vt; K = c.cls === 'sa' ? [1e8] : c.K; Na = p.Ct * V / Vt; }
  else if (c.cls === 'wb') { CB = p.Ca * p.Va / Vt; KaB = KW / c.Kb; Cl = p.Ct * V / Vt; }
  else { Na = p.Ca * p.Va / Vt; Cl = p.Ct * V / Vt; }
  const F = lh => { const H = 10 ** lh; let ch = 0; if (CA) { let t = 1, s = 1, w = 0; for (let i = 0; i < K.length; i++) { t *= K[i] / H; s += t; w += (i + 1) * t; } ch = CA * w / s; } const bp = CB ? CB * H / (H + KaB) : 0; return H + Na + bp - KW / H - Cl - ch; };
  let lo = -15, hi = 1; for (let i = 0; i < 64; i++) { const m = (lo + hi) / 2; if (F(m) > 0) hi = m; else lo = m; }
  return -(lo + hi) / 2;
}
function model(p) {
  const c = compOf(p); const n = {sa: 1, wa: 1, wb: 1, sb: 1, da: 2, ta: 3}[c.cls]; const shown = c.id === 'h3po4' ? 2 : n;
  const Veq = p.Ct > 0 ? p.Ca * p.Va / p.Ct : 0;
  const Vmax = p.Vmax > 0 ? p.Vmax : niceCeil(Math.max(Veq, 0.1) * (shown + 1));
  const vs = new Set(); const N = 900; for (let i = 0; i <= N; i++) vs.add(Vmax * i / N);
  for (let k = 1; k <= n; k++) for (let j = -30; j <= 30; j++) { const v = k * Veq * (1 + j * 0.0015); if (v >= 0 && v <= Vmax) vs.add(v); }
  const pts = [...vs].sort((a, b) => a - b).map(v => [v, solvePH(v, p, c)]);
  const eqs = [], halves = [];
  for (let k = 1; k <= shown; k++) { const v = k * Veq; if (v <= Vmax) eqs.push([v, solvePH(v, p, c)]); }
  const weak = c.cls !== 'sa' && c.cls !== 'sb';
  if (weak) for (let k = 1; k <= shown; k++) { const v = (k - 0.5) * Veq; if (v <= Vmax) halves.push([v, solvePH(v, p, c), k]); }
  return {c, n, shown, Veq, Vmax, pts, eqs, halves, weak, acid: isAcid(c), pH0: solvePH(0, p, c)};
}
function render(p, S, W, H, cm) {
  const M = model(p), c = M.c;
  const titr = M.acid ? 'NaOH' : 'HCl';
  const nm = p.hideName ? GENERIC[c.cls] : c.name;
  const conc = x => f(x, 3).replace(/0$/, '');
  const fr = frame(S, W, H, {x0: 0, x1: M.Vmax, y0: 0, y1: 14, yt: [0, 2, 4, 6, 8, 10, 12, 14].map(v => ({v, l: String(v)})),
    xl: cm.xl || `Volume of ${conc(p.Ct)} M ${titr} added (mL)`, yl: cm.yl || 'pH',
    title: CF.titleOf(cm, `Titration of ${f(p.Va, 1)} mL of ${conc(p.Ca)} M ${nm} with ${titr}`)});
  const {X, Y} = fr; const fs = S.fs, sfs = fs * 0.88;
  let under = fr.under, body = '', ann = '';
  const ind = INDS[p.ind];
  if (ind) {
    under += S.hatch ? `<rect x="${f(fr.L)}" y="${f(Y(ind[2]))}" width="${f(fr.pw)}" height="${f(Y(ind[1]) - Y(ind[2]))}" fill="none" stroke="#000" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="2 2"/>` : `<rect x="${f(fr.L)}" y="${f(Y(ind[2]))}" width="${f(fr.pw)}" height="${f(Y(ind[1]) - Y(ind[2]))}" fill="${S.band}"/>`;
    ann += text(fr.L + fr.pw - fs * 0.4, Y(ind[2]) + sfs * 1.15, `${ind[0]} range`, {fs: sfs, a: 'end', i: true, c: S.mute, halo: true, id: 'ind'});
  }
  if (p.buf && M.weak) M.halves.forEach((h, i) => {
    const a = X(h[0] - 0.4 * M.Veq), b = X(h[0] + 0.4 * M.Veq);
    under += S.hatch ? `<rect x="${f(a)}" y="${f(fr.T)}" width="${f(b - a)}" height="${f(fr.ph)}" fill="none" stroke="#000" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="1 3"/>` : `<rect x="${f(a)}" y="${f(fr.T)}" width="${f(b - a)}" height="${f(fr.ph)}" fill="${S.fill}"/>`;
    ann += text((a + b) / 2, fr.T + fs * 1.1, 'buffer region', {fs: sfs, a: 'middle', c: S.mute, halo: true, id: 'buf' + i});
  });
  body += `<path d="${M.pts.map((q, i) => (i ? 'L' : 'M') + f(X(q[0])) + ',' + f(Y(q[1]))).join('')}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.5)}" stroke-linejoin="round"/>`;
  const letters = 'WXYZUV'.split(''); let li = 0;
  const mark = (x, y, hollow) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(fs * 0.32)}" fill="${hollow ? '#fff' : S.acc}" stroke="${S.acc}" stroke-width="${f(S.lw)}"/>`;
  const lbl = (x, y, lines, pref, id) => { const P = place(fr, x, y, lines, sfs, pref); return text(P.x, P.y, lines, {fs: sfs, a: P.a, halo: true, b: p.lab === 'letters', id}); };
  if (p.init) { const x = X(0), y = Y(M.pH0); ann += mark(x, y, true); if (p.lab !== 'none') ann += lbl(x, y, p.lab === 'letters' ? [letters[li++]] : [`initial pH = ${f(M.pH0)}`], 'r', 'init'); }
  if (p.half) M.halves.forEach((h, i) => {
    const x = X(h[0]), y = Y(h[1]); ann += mark(x, y, true); if (p.lab === 'none') return;
    const pk = M.acid ? `pH = pKa${M.shown > 1 ? h[2] : ''} = ${f(h[1])}` : `pH = pKa(BH⁺) = ${f(h[1])}`;
    ann += lbl(x, y, p.lab === 'letters' ? [letters[li++]] : ['half-equivalence', pk], M.acid ? 'br' : 'bl', 'half' + i);
  });
  if (p.eq) M.eqs.forEach((e, i) => {
    const x = X(e[0]), y = Y(e[1]);
    ann += `<path d="M${f(x)},${f(y)} V${f(fr.T + fr.ph)} M${f(x)},${f(y)} H${f(fr.L)}" fill="none" stroke="${S.acc}" stroke-width="${f(S.lw * 0.8)}" stroke-dasharray="4 3"/>` + mark(x, y, false);
    if (p.lab === 'none') return;
    ann += lbl(x, y, p.lab === 'letters' ? [letters[li++]] : [`equivalence point${M.eqs.length > 1 ? ' ' + (i + 1) : ''}`, `${f(e[0], 1)} mL, pH ${f(e[1])}`], 'r', 'eq' + i);
  });
  const facts = [`${CLS[c.cls]}: ${c.name} (${c.full})`];
  if (c.K && c.K.length && c.cls !== 'sa') c.K.forEach((k, i) => facts.push(`Ka${c.K.length > 1 ? i + 1 : ''} = ${sci(k)}, pKa${c.K.length > 1 ? i + 1 : ''} = ${f(-Math.log10(k))}`));
  if (c.Kb) facts.push(`Kb = ${sci(c.Kb)}, pKb = ${f(-Math.log10(c.Kb))}; Ka(BH⁺) = ${sci(KW / c.Kb)}`);
  facts.push(`Initial pH = ${f(M.pH0)}`);
  M.halves.forEach(h => facts.push(`Half-equivalence ${M.shown > 1 ? h[2] + ' ' : ''}at ${f(h[0], 2)} mL: pH = ${f(h[1])}`));
  M.eqs.forEach((e, i) => facts.push(`Equivalence ${M.eqs.length > 1 ? i + 1 + ' ' : ''}at ${f(e[0], 2)} mL: pH = ${f(e[1])}`));
  facts.push(`Moles analyte = ${f(p.Ca * p.Va, 3)} mmol; titrant ${f(p.Ct, 3)} M ${titr}`);
  if (c.id === 'h3po4') facts.push('Third equivalence point is not detectable in water (Ka3 too small), so it is not shown.');
  const key = `${c.name}${p.hideName ? ' (hidden on figure)' : ''}, ${f(p.Ca, 3)} M, ${f(p.Va, 1)} mL vs ${f(p.Ct, 3)} M ${titr}. ` + M.eqs.map((e, i) => `Veq${M.eqs.length > 1 ? i + 1 : ''} = ${f(e[0], 1)} mL, pH ${f(e[1])}`).join('; ') + (M.halves.length ? `; half-eq pH ${M.halves.map(h => f(h[1])).join(', ')}` : '');
  return {body: under + body + fr.over + ann, facts, key};
}
const compOpts = cur => Object.keys(CLS).map(cl => `<optgroup label="${CLS[cl]}">${COMPS.filter(c => c.cls === cl).map(c => CF.opt(c.id, c.id === 'custom' ? 'Custom weak acid (set pKa)' : `${c.name}, ${c.full}`, cur)).join('')}</optgroup>`);
const CONC = [0.050, 0.075, 0.080, 0.100, 0.120, 0.125, 0.150, 0.200], VOL = [10.0, 15.0, 20.0, 25.0, 30.0, 40.0, 50.0];
CF.register({
  render, id: 'titration', label: 'Titration curve', group: 'Graphs',
  defaults: {comp: 'ch3cooh', pKa: 5.0, Ca: 0.100, Va: 25.0, Ct: 0.100, Vmax: 0, hideName: false, eq: true, half: true, buf: false, init: false, ind: 'none', lab: 'values'},
  note: 'Exact pH from the full charge balance at 25 °C (Kw = 1.0×10⁻¹⁴); no buffer or 5% approximations.',
  controls: p => { const c = compOf(p);
    return FS('Chemistry', ctl('fig', 'comp', 'Analyte', 'sel', p, {opts: compOpts(p.comp)}) + (p.comp === 'custom' ? ctl('fig', 'pKa', 'pKa', 'num', p, {step: 0.01}) : '') + ctl('fig', 'Ca', 'Analyte concentration (M)', 'num', p, {step: 0.005, min: 0}) + ctl('fig', 'Va', 'Analyte volume (mL)', 'num', p, {step: 0.5, min: 0}) + ctl('fig', 'Ct', `Titrant ${isAcid(c) ? 'NaOH' : 'HCl'} concentration (M)`, 'num', p, {step: 0.005, min: 0}) + ctl('fig', 'Vmax', 'x-axis max, mL (0 = auto)', 'num', p, {step: 1, min: 0}))
      + FS('Annotations', ctl('fig', 'eq', 'Mark equivalence point(s)', 'chk', p) + ctl('fig', 'half', 'Mark half-equivalence point(s)', 'chk', p) + ctl('fig', 'init', 'Mark initial pH', 'chk', p) + ctl('fig', 'buf', 'Shade buffer region', 'chk', p) + ctl('fig', 'lab', 'Point labels', 'sel', p, {opts: [['values', 'Values'], ['letters', 'Letters W, X, Y… (for questions)'], ['none', 'None']]}) + ctl('fig', 'ind', 'Indicator range', 'sel', p, {opts: [['none', 'None'], ['php', 'Phenolphthalein'], ['btb', 'Bromothymol blue'], ['mr', 'Methyl red'], ['mo', 'Methyl orange']]}) + ctl('fig', 'hideName', 'Hide analyte identity', 'chk', p)); },
  redrawOn: ['comp'],
  varyDefaults: {vComp: true, vC: true, vV: true},
  varyControls: o => ctl('vt', 'vComp', 'Vary analyte (same type)', 'chk', o) + ctl('vt', 'vC', 'Vary concentrations', 'chk', o) + ctl('vt', 'vV', 'Vary volume', 'chk', o),
  vary: (base, o, r, n) => { const cls = compOf(base).cls;
    const pool = CF.shuffle(r, COMPS.filter(c => c.cls === cls && c.id !== 'custom' && c.id !== 'hno3' || c.id === base.comp)); const out = [];
    for (let i = 0; i < n; i++) { const p = {...base}; if (o.vComp && pool.length > 1) p.comp = pool[i % pool.length].id; if (o.vC) { p.Ca = CF.pick(r, CONC); p.Ct = CF.pick(r, CONC.filter(x => x >= p.Ca * 0.5 && x <= p.Ca * 2)); } if (o.vV) p.Va = CF.pick(r, VOL); p.Vmax = 0; out.push(p); }
    return out; },
  fileName: p => 'titration-' + compOf(p).id,
  test: {solvePH, compOf, model}
});
})();

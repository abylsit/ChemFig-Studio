/* Reaction energy (potential energy) diagrams: one or more steps, optional catalyzed path, Ea and ΔH arrows. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// parse "0, 80, 20, 60, -40" -> numbers; must alternate min, max, min, ..., min (odd length >= 3)
function levels(s) {
  const v = String(s).split(/[,;\s]+/).filter(Boolean).map(Number).filter(x => isFinite(x));
  if (v.length < 3) return [0, 80, -40];
  return v.length % 2 ? v : v.slice(0, -1);
}
function catLevels(L, frac) { // shrink each barrier, measured from the higher of its two neighbors
  return L.map((y, i) => { if (!(i % 2)) return y; const hi = Math.max(L[i - 1], L[i + 1]); return hi + (y - hi) * frac; });
}
// x positions: flat shelf, then evenly spaced extrema
function curve(L, X0, X1, shelf) {
  const n = L.length - 1, span = X1 - X0, sh = span * shelf, step = (span - 2 * sh) / n;
  const xs = L.map((_, i) => X0 + sh + i * step);
  const pts = [[X0, L[0]]];
  for (let i = 0; i < n; i++) { for (let j = 1; j <= 30; j++) { const t = j / 30; pts.push([xs[i] + step * t, L[i] + (L[i + 1] - L[i]) * (1 - Math.cos(Math.PI * t)) / 2]); } }
  pts.push([X1, L[n]]);
  return {pts, xs};
}
function render(p, S, W, H, cm) {
  const L = levels(p.levels), n = (L.length - 1) / 2, dH = L[L.length - 1] - L[0];
  const C = p.cat ? catLevels(L, p.catFrac) : null;
  const all = L.concat(C || []); let y0 = Math.min(...all), y1 = Math.max(...all); const pad = (y1 - y0) * 0.12;
  y0 -= pad * (p.showNames ? 2.2 : 1); y1 += pad * 1.4;
  const title = CF.titleOf(cm, n === 1 ? (dH < 0 ? CF.t('Energy diagram for an exothermic reaction') : CF.t('Energy diagram for an endothermic reaction')) : CF.t`Energy diagram for a ${n}-step reaction`);
  const fr = CF.frame(S, W, H, {x0: 0, x1: 1, y0, y1, xl: cm.xl || CF.t('Reaction progress'), yl: cm.yl || (p.yName === 'G' ? CF.t('Free energy (kJ/mol)') : p.yName === 'H' ? CF.t('Enthalpy (kJ/mol)') : CF.t('Potential energy (kJ/mol)')), title, noXl: true, noYl: !p.tickVals, xt: [], yt: p.tickVals ? undefined : [], yw: p.tickVals ? 4.6 : 2.6});
  const {X, Y} = fr; let b = fr.under, ann = '';
  const lw = S.lw * 1.6, toPath = pts => pts.map((q, i) => (i ? 'L' : 'M') + f(X(q[0])) + ',' + f(Y(q[1]))).join('');
  const main = curve(L, 0, 1, p.shelf);
  if (C) { const s2 = CF.series(S, 1); const cc = curve(C, 0, 1, p.shelf); b += `<path d="${toPath(cc.pts)}" fill="none" stroke="${s2.c}" stroke-width="${f(lw)}" stroke-dasharray="${s2.dash || '6 3'}"/>`;
    if (p.catLabel) ann += CF.legend(S, fr, [{name: p.uncatLabel || CF.t('without catalyst'), c: S.curve, lw: S.lw * 1.15}, {name: p.catLabel, c: s2.c, dash: s2.dash || '6 3', lw: S.lw * 1.15}], dH > 0 ? 'left' : 'bl', 'catleg'); }
  b += `<path d="${toPath(main.pts)}" fill="none" stroke="${S.curve}" stroke-width="${f(lw)}"/>`;
  const xs = main.xs, fs = S.fs, acc = S.acc;
  // reference dashes at reactant and product levels
  const guide = (y, xa, xb) => `<line x1="${f(xa)}" y1="${f(Y(y))}" x2="${f(xb)}" y2="${f(Y(y))}" stroke="${S.mute}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="3 3"/>`;
  // species labels
  const names = String(p.names || '').split('|').map(s => s.trim());
  const lab = (i, def) => names[i] !== undefined && names[i] !== '' ? names[i] : def;
  if (p.showNames) {
    ann += text(X(xs[0]) - fs * 0.2, Y(L[0]) - fs * 0.6, lab(0, CF.t('Reactants')), {fs: fs * 0.9, a: 'middle', rich: 'auto', halo: true, id: 'nR'});
    const below = p.showH && dH < 0; ann += text(X(xs[2 * n]) + fs * 0.2, Y(L[2 * n]) + (below ? fs * 1.4 : -fs * 0.6), lab(n, CF.t('Products')), {fs: fs * 0.9, a: 'middle', rich: 'auto', halo: true, id: 'nP'});
    for (let k = 1; k < n; k++) ann += text(X(xs[2 * k]), Y(L[2 * k]) + fs * 1.4, lab(k, CF.t('Intermediate')), {fs: fs * 0.85, a: 'middle', rich: 'auto', halo: true, id: 'nI' + k});
  }
  if (p.showTS) for (let k = 0; k < n; k++) ann += text(X(xs[2 * k + 1]), Y(L[2 * k + 1]) - fs * 0.6, n > 1 ? `TS${k + 1}` : CF.t('Transition state'), {fs: fs * 0.82, a: 'middle', halo: true, id: 'ts' + k});
  if (p.showEa) for (let k = 0; k < n; k++) { if (!p.eaAll && k > 0) break;
    const xa = X(xs[2 * k + 1]) , base = L[2 * k], top = L[2 * k + 1];
    b += guide(base, X(xs[2 * k]), xa + fs * 0.8);
    ann += CF.arrow(xa, Y(base), xa, Y(top) + 1, {both: false, c: acc, w: S.lw});
    ann += text(xa + fs * 0.45, C ? Y(base) - fs * 0.6 : (Y(base) + Y(top)) / 2 + fs * 0.35, n > 1 ? `E_a${k + 1}` : (p.eaVal ? CF.t`E_a = ${f(top - base, 0)} kJ/mol` : 'E_a'), {fs: fs * 0.9, c: acc, rich: true, halo: true, id: 'ea' + k}); }
  if (p.showEa && p.cat && p.eaCat) { const xc = X(xs[1]) - fs * 0.9, base = C[0], top = C[1];
    const s2 = CF.series(S, 1); ann += CF.arrow(xc, Y(base), xc, Y(top) + 1, {c: s2.c, w: S.lw});
    ann += text(xc - fs * 0.35, Y(base) - fs * 0.6, CF.t('E_a, cat'), {fs: fs * 0.85, a: 'end', c: s2.c, rich: true, halo: true, id: 'eacat'}); }
  if (p.showH) { const xh = X(1) - fs * 1.6; b += guide(L[0], X(xs[0]), xh + fs * 0.6);
    ann += CF.arrow(xh, Y(L[0]), xh, Y(L[2 * n]), {c: acc, w: S.lw});
    const sym = p.yName === 'G' ? 'ΔG' : 'ΔH';
    ann += text(xh - fs * 0.4, (Y(L[0]) + Y(L[2 * n])) / 2 + fs * 0.35, p.hVal ? CF.t`${sym} = ${dH > 0 ? '+' : '−'}${f(Math.abs(dH), 0)} kJ/mol` : sym, {fs: fs * 0.9, a: 'end', c: acc, halo: true, id: 'dH'}); }
  if (n > 1 && p.rds) { let best = 0, bk = 0; for (let k = 0; k < n; k++) { const e = L[2 * k + 1] - L[2 * k]; if (e > best) { best = e; bk = k; } }
    ann += text(X(xs[2 * bk + 1]), Y(L[2 * bk + 1]) - fs * (p.showTS ? 1.8 : 0.6), CF.t('slow step'), {fs: fs * 0.8, a: 'middle', i: true, halo: true, id: 'rds'}); }
  const eas = Array.from({length: n}, (_, k) => L[2 * k + 1] - L[2 * k]);
  const slow = eas.indexOf(Math.max(...eas));
  const facts = [CF.t`${dH < 0 ? CF.t('Exothermic') : dH > 0 ? CF.t('Endothermic') : CF.t('Thermoneutral')}: ΔH = ${dH > 0 ? '+' : ''}${dH} kJ/mol`,
    ...eas.map((e, k) => CF.t`Step ${k + 1}: Ea = ${e} kJ/mol${n > 1 && k === slow ? CF.t(' (rate-determining step)') : ''}`),
    CF.t`Ea of the reverse reaction${n > 1 ? CF.t(' (overall, from products to highest TS)') : ''}: ${Math.max(...L.filter((_, i) => i % 2)) - L[L.length - 1]} kJ/mol`];
  if (n > 1) facts.push(n > 2 ? CF.t`${n - 1} intermediates, ${n} transition states` : CF.t`${n - 1} intermediate, ${n} transition states`);
  if (C) facts.push(CF.t`Catalyzed path: Ea lowered to ${Math.round(C[1] - C[0])} kJ/mol for step 1; ΔH unchanged`);
  return {body: b + ann + fr.over, facts, key: CF.t`ΔH = ${dH > 0 ? '+' : ''}${dH} kJ/mol; Ea = ${eas.join(', ')} kJ/mol`};
}
CF.register({
  render, id: 'energy', label: CF.t('Energy diagram'), group: 'Graphs',
  defaults: {levels: '0, 80, -40', names: '', yName: 'PE', shelf: 0.1, showNames: true, showTS: false, showEa: true, eaAll: true, eaVal: false, showH: true, hVal: false, rds: false, cat: false, catFrac: 0.55, catLabel: 'with catalyst', uncatLabel: 'without catalyst', eaCat: false, tickVals: false},
  prose: {catLabel: CF.t('with catalyst'), uncatLabel: CF.t('without catalyst')},
  note: CF.t('Type the energies in order: reactants, transition state, (intermediate, transition state, ...), products. Three numbers make a one-step reaction; five make two steps.'),
  controls: p => FS(CF.t('Energies'), ctl('fig', 'levels', CF.t('Energies in kJ/mol (R, TS, I, TS, ..., P)'), 'text', p, {wide: true}) + ctl('fig', 'names', CF.t('Labels, separated by | (reactants | intermediates | products)'), 'text', p, {wide: true}) + ctl('fig', 'yName', CF.t('Vertical axis'), 'sel', p, {opts: [['PE', CF.t('Potential energy')], ['H', CF.t('Enthalpy')], ['G', CF.t('Free energy')]]}))
    + FS(CF.t('Labels'), ctl('fig', 'showNames', CF.t('Label reactants, products and intermediates'), 'chk', p) + ctl('fig', 'showTS', CF.t('Label transition states'), 'chk', p) + ctl('fig', 'showEa', CF.t('Ea arrows'), 'chk', p) + ctl('fig', 'eaAll', CF.t('Ea arrow for every step'), 'chk', p) + ctl('fig', 'eaVal', CF.t('Show the Ea value'), 'chk', p) + ctl('fig', 'showH', CF.t('ΔH arrow'), 'chk', p) + ctl('fig', 'hVal', CF.t('Show the ΔH value'), 'chk', p) + ctl('fig', 'rds', CF.t('Mark the slow step'), 'chk', p) + ctl('fig', 'tickVals', CF.t('Numbers on the energy axis'), 'chk', p))
    + FS(CF.t('Catalyst'), ctl('fig', 'cat', CF.t('Add a catalyzed path'), 'chk', p) + (p.cat ? ctl('fig', 'catFrac', CF.t('Catalyzed barrier (fraction of original)'), 'num', p, {step: 0.05, min: 0.1, max: 1}) + ctl('fig', 'uncatLabel', CF.t('Legend name, original path'), 'text', p) + ctl('fig', 'catLabel', CF.t('Legend name, catalyzed path (blank = no legend)'), 'text', p) + ctl('fig', 'eaCat', CF.t('Ea arrow for the catalyzed path'), 'chk', p) : ''))
    + FS(CF.t('Shape'), ctl('fig', 'shelf', CF.t('Flat start and end (fraction of width)'), 'num', p, {step: 0.02, min: 0, max: 0.3})),
  redrawOn: ['cat'],
  varyDefaults: {vSign: true, vSteps: false},
  varyControls: o => ctl('vt', 'vSign', CF.t('Mix exothermic and endothermic'), 'chk', o) + ctl('vt', 'vSteps', CF.t('Mix one-step and two-step'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, (_, i) => { const p = {...base}; const L = levels(base.levels);
    const two = o.vSteps ? i % 2 === 1 : (L.length - 1) / 2 >= 2; const exo = o.vSign ? r() < 0.5 : L[L.length - 1] < L[0];
    const R = 0, P = (exo ? -1 : 1) * CF.pick(r, [20, 30, 40, 50, 60]);
    if (two) { const ts1 = Math.max(R, P) + CF.pick(r, [30, 50, 70]), I = Math.max(R, P) - CF.pick(r, [0, 10, 20]) + 10, ts2 = I + CF.pick(r, [20, 30, 45]); p.levels = [R, ts1, I, ts2, P].join(', '); }
    else p.levels = [R, Math.max(R, P) + CF.pick(r, [30, 45, 60, 75]), P].join(', ');
    return p; }),
  fileName: p => 'energy-diagram-' + ((levels(p.levels).length - 1) / 2) + '-step',
  test: {levels, catLevels}
});
})();

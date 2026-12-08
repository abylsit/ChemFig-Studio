/* Kinetics: integrated rate law plots, and initial-rates tables computed from a rate law. */
(function () {
'use strict';
const {f, sci, text, frame, niceCeil, ctl, fs: FS} = CF;
const ORD = ['zero', 'first', 'second'];
const orders = [CF.t('zero'), CF.t('first'), CF.t('second')];
// [A] at time t for order n
const conc = (n, k, A0, t) => n === 0 ? Math.max(A0 - k * t, 0) : n === 1 ? A0 * Math.exp(-k * t) : A0 / (1 + k * A0 * t);
const half = (n, k, A0) => n === 0 ? A0 / (2 * k) : n === 1 ? Math.LN2 / k : 1 / (k * A0);
const kUnit = n => n === 0 ? CF.t('M/s') : n === 1 ? CF.t('s⁻¹') : CF.t('M⁻¹ s⁻¹');
const PLOTS = {conc: {y: (c) => c, yl: '[A] (M)', name: CF.t('[A] vs time')}, ln: {y: c => Math.log(c), yl: 'ln[A]', name: CF.t('ln[A] vs time')}, inv: {y: c => 1 / c, yl: '1/[A] (M⁻¹)', name: CF.t('1/[A] vs time')}};
function panel(p, S, W, H, cm, which, x0, idp, t0, title) {
  const n = +p.order, k = p.k, A0 = p.A0;
  const tmax = p.tmax > 0 ? p.tmax : niceCeil(half(n, k, A0) * (n === 0 ? 1.8 : 4));
  const ts = []; const N = 200; for (let i = 0; i <= N; i++) ts.push(tmax * i / N);
  const P = PLOTS[which]; const valid = t => conc(n, k, A0, t) > A0 * 1e-4;
  const ys = ts.filter(valid).map(t => P.y(conc(n, k, A0, t)));
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const padY = (y1 - y0) * 0.08 || 1;
  if (which !== 'ln') y0 = Math.min(0, y0); y1 += padY; if (which === 'ln') y0 -= padY;
  const fr = frame(S, W, H, {x0: 0, x1: tmax, y0, y1, xl: cm.xl || CF.t('Time (s)'), yl: P.yl, idp, t0, title, noXl: !p.tickVals, noYl: !p.tickVals, yw: p.tickVals ? 4.6 : 2.6});
  const {X, Y} = fr; let b = fr.under;
  const line = ts.filter(valid).map((t, i) => (i ? 'L' : 'M') + f(X(t)) + ',' + f(Y(P.y(conc(n, k, A0, t))))).join('');
  if (p.style !== 'points') b += `<path d="${line}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.5)}"/>`;
  if (p.style !== 'line') { const r = CF.rng(p.seed || 3); const m = Math.max(4, p.npts | 0);
    for (let i = 0; i <= m; i++) { const t = tmax * i / m; if (!valid(t)) continue; const c = conc(n, k, A0, t) * (1 + (r() * 2 - 1) * p.noise / 100); if (c <= 0) continue;
      b += `<circle cx="${f(X(t))}" cy="${f(Y(P.y(c)))}" r="${f(S.fs * 0.28)}" fill="${S.mode === 'color' ? '#fff' : '#fff'}" stroke="${S.curve}" stroke-width="${f(S.lw)}"/>`; } }
  if (p.hl && which === 'conc') { // half-life marks
    let t = 0, c = A0; for (let i = 0; i < 3; i++) { const th = half(n, k, c); t += th; c /= 2; if (t > tmax) break;
      b += `<path d="M${f(fr.L)},${f(Y(c))} H${f(X(t))} V${f(fr.T + fr.ph)}" fill="none" stroke="${S.acc}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="4 3"/>`;
      b += text(X(t) + S.fs * 0.3, Y(c) - S.fs * 0.4, `t½${i ? ' #' + (i + 1) : ''}`, {fs: S.fs * 0.82, c: S.acc, halo: true, id: idp + 'hl' + i}); if (n !== 1 && !p.hlAll) break; }
  }
  const straight = (n === 0 && which === 'conc') || (n === 1 && which === 'ln') || (n === 2 && which === 'inv');
  if (p.slope && straight) { const sl = n === 2 ? CF.t`slope = k = ${sci(k, 2)} ${kUnit(n)}` : CF.t`slope = −k = −${sci(k, 2)} ${kUnit(n)}`;
    b += text(fr.L + fr.pw - S.fs * 0.4, fr.T + S.fs * 1.2, sl, {fs: S.fs * 0.85, a: 'end', halo: true, id: idp + 'slope'}); }
  return `<g transform="translate(${f(x0)} 0)">${b + fr.over}</g>`;
}
function render(p, S, W, H, cm) {
  const n = +p.order; const plots = p.plot === 'all' ? ['conc', 'ln', 'inv'] : [p.plot];
  const title = CF.titleOf(cm, p.plot === 'all' ? CF.t`Integrated rate law plots for a ${orders[n]}-order reaction` : p.hideOrder ? PLOTS[p.plot].name : CF.t`${PLOTS[p.plot].name} for a ${orders[n]}-order reaction`);
  let body = ''; const w = W / plots.length;
  if (plots.length > 1) { if (title) body += text(W / 2, S.fs * 1.7, title, {fs: S.fs * 1.12, a: 'middle', b: true, id: 'title'}); plots.forEach((pl, i) => { body += panel(p, S, w, H, cm, pl, i * w, 'p' + i, title ? S.fs * 2 : 0, ''); }); }
  else body = panel(p, S, W, H, cm, plots[0], 0, '', 0, title);
  const th = half(n, k(p), p.A0);
  const facts = [CF.t`${orders[n][0].toUpperCase() + orders[n].slice(1)}-order: rate = k[A]${n === 1 ? '' : CF.sup(n)}${n === 0 ? CF.t(' (rate = k)') : ''}`, `k = ${sci(p.k, 2)} ${kUnit(n)}, [A]₀ = ${p.A0} M`,
    CF.t`Straight-line plot: ${[CF.t('[A] vs t (slope −k)'), CF.t('ln[A] vs t (slope −k)'), CF.t('1/[A] vs t (slope +k)')][n]}`,
    CF.t`Half-life${n === 1 ? CF.t(' (constant)') : CF.t(' (first)')}: ${f(th, th < 10 ? 2 : 1)} s; ${['t½ = [A]₀/2k', 't½ = 0.693/k', 't½ = 1/(k[A]₀)'][n]}`];
  return {body, facts, key: CF.t`${orders[n]} order, k = ${sci(p.k, 2)} ${kUnit(n)}, t½ = ${f(th, 1)} s`};
}
const k = p => p.k;
CF.register({
  render, id: 'kinetics', label: CF.t('Kinetics plots'), group: 'Graphs',
  defaults: {order: 1, k: 0.0231, A0: 1.0, tmax: 0, plot: 'all', style: 'line', npts: 8, noise: 0, seed: 3, hl: false, hlAll: false, slope: false, hideOrder: false, tickVals: true},
  note: CF.t('Curves from the integrated rate laws: [A] = [A]₀ − kt, ln[A] = ln[A]₀ − kt, 1/[A] = 1/[A]₀ + kt. Data points can carry random measurement scatter.'),
  numeric: ['order'],
  controls: p => FS(CF.t('Reaction'), ctl('fig', 'order', CF.t('Order in A'), 'sel', p, {opts: [[0, CF.t('Zero order')], [1, CF.t('First order')], [2, CF.t('Second order')]]}) + ctl('fig', 'k', CF.t`Rate constant k (${kUnit(+p.order)})`, 'num', p, {step: 'any', min: 0}) + ctl('fig', 'A0', CF.t('Initial [A] (M)'), 'num', p, {step: 0.05, min: 0}) + ctl('fig', 'tmax', CF.t('Time axis max, s (0 = auto)'), 'num', p, {min: 0}))
    + FS(CF.t('Plot'), ctl('fig', 'plot', CF.t('Show'), 'sel', p, {opts: [['all', CF.t('All three plots side by side')], ['conc', CF.t('[A] vs time')], ['ln', CF.t('ln[A] vs time')], ['inv', CF.t('1/[A] vs time')]]}) + ctl('fig', 'style', CF.t('Draw as'), 'sel', p, {opts: [['line', CF.t('Smooth curve')], ['points', CF.t('Data points')], ['both', CF.t('Curve and points')]]}) + (p.style !== 'line' ? ctl('fig', 'npts', CF.t('Number of data points'), 'num', p, {step: 1, min: 4}) + ctl('fig', 'noise', CF.t('Measurement scatter (± %)'), 'num', p, {step: 1, min: 0}) : ''))
    + FS(CF.t('Annotations'), ctl('fig', 'hl', CF.t('Mark half-lives on [A] vs time'), 'chk', p) + ctl('fig', 'slope', CF.t('Label the slope of the straight plot'), 'chk', p) + ctl('fig', 'hideOrder', CF.t('Hide the order in the title'), 'chk', p) + ctl('fig', 'tickVals', CF.t('Numbers on axes'), 'chk', p)),
  redrawOn: ['order', 'style'],
  varyDefaults: {vOrder: true, vK: true},
  varyControls: o => ctl('vt', 'vOrder', CF.t('Vary the order'), 'chk', o) + ctl('vt', 'vK', CF.t('Vary k'), 'chk', o),
  vary: (base, o, r, n) => { const ords = CF.shuffle(r, [0, 1, 2]); return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vOrder) p.order = ords[i % 3]; if (o.vK) { const ks = {0: [0.002, 0.004, 0.005, 0.008], 1: [0.0116, 0.0231, 0.0347, 0.0693], 2: [0.02, 0.05, 0.1, 0.25]}; p.k = CF.pick(r, ks[p.order]); } else if (o.vOrder) p.k = {0: 0.005, 1: 0.0231, 2: 0.05}[p.order]; p.tmax = 0; p.hideOrder = true; return p; }); },
  fileName: p => 'kinetics-' + ORD[+p.order] + '-order',
  test: {conc, half}
});

/* ---------- initial rates table ---------- */
function rateRows(p) {
  // experiments: baseline, double A, double B (or triple), optional mixed run
  const a = p.a0, b = p.b0, fa = p.fa, fb = p.fb;
  const runs = [[a, b], [a * fa, b], [a, b * fb]]; if (p.extra) runs.push([a * fa, b * fb]);
  return runs.map(([A, B]) => [A, B, p.k * A ** p.m * B ** p.n]);
}
const sig = (x, s) => { if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); return e < -2 || e > 3 ? x.toExponential(s - 1).replace('e', 'e') : x.toFixed(Math.max(0, s - 1 - e)); };
function csvOf(p) {
  const rows = rateRows(p); const hdr = CF.t`Experiment,[${p.A}]_0 (M),[${p.B}]_0 (M),Initial rate (M/s)`;
  return hdr + '\n' + rows.map((r, i) => `${i + 1},${sig(r[0], 3)},${sig(r[1], 3)},${sig(r[2], 2)}`).join('\n');
}
const tableFig = () => CF.figs.table;
const asTable = p => ({...tableFig().defaults, csv: csvOf(p), style: p.style, fit: p.fit, scale: p.scale, caption: p.caption});
CF.register({
  render: (p, S, W, H, cm) => { const r = tableFig().render(asTable(p), S, W, H, cm); const kU = CF.t`M${CF.sup(1 - p.m - p.n === 0 ? '' : 1 - p.m - p.n)} s⁻¹`.replace('M s', 'M⁰ s');
    const law = CF.t`rate = k[${p.A}]${p.m === 1 ? '' : CF.sup(p.m)}[${p.B}]${p.n === 1 ? '' : CF.sup(p.n)}`.replace(/\[[^\]]+\]⁰/g, '');
    return {body: r.body, facts: [CF.t`Rate law: ${law}`, CF.t`Order in ${p.A}: ${p.m}; order in ${p.B}: ${p.n}; overall: ${p.m + p.n}`, `k = ${sci(p.k, 2)} ${p.m + p.n === 1 ? CF.t('s⁻¹') : CF.t`M${CF.sup(1 - p.m - p.n)} s⁻¹`}`, ...rateRows(p).map((x, i) => CF.t`Experiment ${i + 1}: rate = ${sci(x[2], 2)} M/s`)], key: `${law}, k = ${sci(p.k, 2)}`}; },
  id: 'ratetable', label: CF.t('Initial rates table'), group: 'Graphs',
  defaults: {A: 'NO', B: 'O2', m: 2, n: 1, k: 7.1e3, a0: 0.0100, b0: 0.0100, fa: 2, fb: 2, extra: false, style: 'booktabs', fit: true, scale: 1, caption: ''},
  note: CF.t('Rates are computed from the rate law you set, so every row is consistent. Students can find the orders by comparing experiments.'),
  numeric: ['m', 'n', 'fa', 'fb'],
  controls: p => FS(CF.t('Rate law'), ctl('fig', 'A', CF.t('Reactant A (formula)'), 'text', p) + ctl('fig', 'B', CF.t('Reactant B (formula)'), 'text', p) + ctl('fig', 'm', CF.t('Order in A'), 'sel', p, {opts: [[0, '0'], [1, '1'], [2, '2']]}) + ctl('fig', 'n', CF.t('Order in B'), 'sel', p, {opts: [[0, '0'], [1, '1'], [2, '2']]}) + ctl('fig', 'k', CF.t('Rate constant k'), 'num', p, {min: 0}))
    + FS(CF.t('Experiments'), ctl('fig', 'a0', CF.t('Starting [A] (M)'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'b0', CF.t('Starting [B] (M)'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'fa', CF.t('Change [A] by a factor of'), 'sel', p, {opts: [[2, '2'], [3, '3'], [4, '4']]}) + ctl('fig', 'fb', CF.t('Change [B] by a factor of'), 'sel', p, {opts: [[2, '2'], [3, '3'], [4, '4']]}) + ctl('fig', 'extra', CF.t('Add a fourth run (both changed)'), 'chk', p))
    + FS(CF.t('Format'), ctl('fig', 'style', CF.t('Rules'), 'sel', p, {opts: [['booktabs', CF.t('Journal style')], ['grid', CF.t('Full grid')], ['header', CF.t('Header rule only')]]}) + ctl('fig', 'scale', CF.t('Text size (× font size)'), 'num', p, {step: 0.1, min: 0.5}) + ctl('fig', 'caption', CF.t('Caption below (optional)'), 'text', p, {wide: true}) + ctl('fig', 'fit', CF.t('Crop image to the table'), 'chk', p)),
  redrawOn: ['fit'],
  measure: (p, S, cm) => tableFig().measure(asTable(p), S, cm),
  usesSize: p => !p.fit,
  varyDefaults: {vOrd: true, vConc: true},
  varyControls: o => ctl('vt', 'vOrd', CF.t('Vary the orders'), 'chk', o) + ctl('vt', 'vConc', CF.t('Vary concentrations and factors'), 'chk', o),
  vary: (base, o, r, n) => { const combos = CF.shuffle(r, [[1, 1], [2, 1], [1, 2], [2, 0], [0, 1], [1, 0], [2, 2], [0, 2]]);
    return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vOrd) [p.m, p.n] = combos[i % combos.length]; if (o.vConc) { p.a0 = CF.pick(r, [0.010, 0.015, 0.020, 0.025, 0.050, 0.100]); p.b0 = CF.pick(r, [0.010, 0.015, 0.020, 0.025, 0.050, 0.100]); p.fa = CF.pick(r, [2, 3]); p.fb = CF.pick(r, [2, 3]); } p.k = +(p.k).toPrecision(2); return p; }); },
  fileName: () => 'initial-rates',
  test: {rateRows}
});
})();

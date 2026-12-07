/* Radioactive decay and half-life graphs. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
const ISO = {c14: ['Carbon-14', 5730, 'years'], h3: ['Hydrogen-3 (tritium)', 12.3, 'years'], co60: ['Cobalt-60', 5.27, 'years'], sr90: ['Strontium-90', 28.8, 'years'], cs137: ['Cesium-137', 30.2, 'years'], ra226: ['Radium-226', 1600, 'years'], am241: ['Americium-241', 432, 'years'],
  i131: ['Iodine-131', 8.02, 'days'], p32: ['Phosphorus-32', 14.3, 'days'], rn222: ['Radon-222', 3.82, 'days'], tc99m: ['Technetium-99m', 6.01, 'hours'], custom: ['Custom', null, null]};
const amount = (A0, th, t) => A0 * Math.pow(0.5, t / th);
function decayRender(p, S, W, H, cm) {
  const I = ISO[p.iso] || ISO.custom; const th = p.iso === 'custom' || !I[1] ? +p.half || 10 : I[1]; const unit = p.iso === 'custom' || !I[2] ? p.unit || 'days' : I[2]; const name = p.iso === 'custom' ? (p.name || 'a radioactive isotope') : I[0];
  const nh = Math.max(1, Math.min(10, +p.nHalf || 5)); const A0 = +p.A0 || 100; const t1 = th * nh; const ln = p.plot === 'ln';
  const yq = {pct: ['Percent remaining', '%'], mass: ['Mass remaining (g)', 'g'], atoms: ['Number of nuclei', ''], activity: ['Activity (counts per minute)', 'cpm']}[p.qty] || ['Amount', ''];
  const y1 = ln ? Math.log(A0) * 1.1 : A0 * 1.08, y0 = ln ? Math.min(0, Math.log(amount(A0, th, t1)) - 0.3) : 0;
  const xt = []; for (let k = 0; k <= nh; k++) xt.push({v: k * th, l: String(+(k * th).toPrecision(4))});
  const fr = CF.frame(S, W, H, {x0: 0, x1: t1 * 1.03, y0, y1, xt: p.tickHalf ? xt : null, noXl: !p.numbers, noYl: !p.numbers, yw: p.numbers ? 4.8 : 2.6,
    xl: cm.xl || `Time (${unit})`, yl: cm.yl || (ln ? `ln(${yq[0].replace(/ \(.*\)/, '').toLowerCase()})` : yq[0]), title: CF.titleOf(cm, `Decay of ${p.hideName ? 'a radioactive isotope' : p.iso === 'custom' ? name : name[0].toLowerCase() + name.slice(1)}`)});
  const {X, Y} = fr; const fs = S.fs; let body = ''; const yv = t => ln ? Math.log(amount(A0, th, t)) : amount(A0, th, t);
  let path = ''; for (let i = 0; i <= 300; i++) { const t = t1 * i / 300; path += (i ? 'L' : 'M') + f(X(t)) + ',' + f(Y(yv(t))); }
  if (p.points) { for (let k = 0; k <= nh * 2; k++) { const t = th * k / 2; const sc = p.scatter ? 1 + (CF.rng(k + 3)() - 0.5) * 0.06 : 1; body += `<circle cx="${f(X(t))}" cy="${f(Y(ln ? Math.log(amount(A0, th, t) * sc) : amount(A0, th, t) * sc))}" r="${f(fs * 0.28)}" fill="${S.curve}"/>`; } }
  if (p.curve) body += `<path d="${path}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.5)}"/>`;
  if (p.marks && !ln) { const ac = S.mode === 'color' ? S.acc : '#000'; for (let k = 1; k <= Math.min(nh, p.markN || 3); k++) { const t = k * th, v = amount(A0, th, t);
    body += `<path d="M${f(X(0))},${f(Y(v))} H${f(X(t))} V${f(Y(y0))}" fill="none" stroke="${ac}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="4 3"/>`;
    if (p.markLab) body += text(X(t) + fs * 0.3, Y(v) - fs * 0.4, `${k === 1 ? '' : k}t½`.replace(/^1t/, 't'), {fs: fs * 0.85, c: ac, id: 'm' + k, halo: true}); } }
  const facts = [`${name}: half-life ${th} ${unit}; k = ln 2 ÷ t½ = ${CF.sci(Math.LN2 / th, 3)} ${unit.replace(/s$/, '')}⁻¹`];
  for (let k = 1; k <= Math.min(nh, 4); k++) facts.push(`After ${k} half-li${k > 1 ? 'ves' : 'fe'} (${+(k * th).toPrecision(4)} ${unit}): ${+amount(A0, th, k * th).toPrecision(3)}${yq[1] === '%' ? '%' : yq[1] ? ' ' + yq[1] : ''} remain${yq[1] === '%' ? '' : ` (${+(100 / 2 ** k).toPrecision(3)}%)`}`);
  if (ln) facts.push(`ln plot: straight line, slope = −k = ${CF.sci(-Math.LN2 / th, 3)}`);
  return {body: fr.under + body + fr.over, facts, key: facts[0]};
}
CF.register({
  render: decayRender, id: 'decay', label: 'Half-life and decay', group: 'Graphs',
  defaults: {iso: 'i131', half: 10, unit: 'days', name: '', A0: 100, qty: 'pct', nHalf: 5, plot: 'amount', curve: true, points: false, scatter: false, marks: true, markN: 3, markLab: true, tickHalf: true, numbers: true, hideName: false},
  note: 'Radioactive decay is first order: the amount halves every half-life. Pick an isotope or set a custom half-life. The ln plot is a straight line with slope −k.',
  controls: p => FS('Isotope', ctl('fig', 'iso', 'Isotope', 'sel', p, {opts: Object.entries(ISO).map(([k, v]) => [k, v[1] ? `${v[0]}, ${v[1]} ${v[2]}` : 'Custom half-life'])}) + (p.iso === 'custom' ? ctl('fig', 'half', 'Half-life', 'num', p, {step: 'any', min: 0}) + ctl('fig', 'unit', 'Time unit', 'sel', p, {opts: ['seconds', 'minutes', 'hours', 'days', 'years'].map(u => [u, u])}) + ctl('fig', 'name', 'Isotope name', 'text', p) : '')
      + ctl('fig', 'qty', 'y axis', 'sel', p, {opts: [['pct', 'Percent remaining'], ['mass', 'Mass remaining (g)'], ['atoms', 'Number of nuclei'], ['activity', 'Activity (cpm)']]}) + ctl('fig', 'A0', 'Starting amount', 'num', p, {step: 'any', min: 0}) + ctl('fig', 'nHalf', 'Half-lives shown', 'num', p, {step: 1, min: 1, max: 10}) + ctl('fig', 'plot', 'Plot', 'sel', p, {opts: [['amount', 'Amount vs time'], ['ln', 'ln(amount) vs time']]}))
    + FS('Annotations', ctl('fig', 'curve', 'Smooth curve', 'chk', p) + ctl('fig', 'points', 'Data points', 'chk', p) + ctl('fig', 'scatter', 'Small scatter in the points', 'chk', p) + ctl('fig', 'marks', 'Dashed lines at each half-life', 'chk', p) + ctl('fig', 'markN', 'How many half-lives to mark', 'num', p, {step: 1, min: 1}) + ctl('fig', 'markLab', 'Label t½, 2t½...', 'chk', p)
      + ctl('fig', 'tickHalf', 'Time ticks at each half-life', 'chk', p) + ctl('fig', 'numbers', 'Numbers on axes', 'chk', p) + ctl('fig', 'hideName', 'Hide the isotope name', 'chk', p)),
  numeric: ['half', 'A0', 'nHalf', 'markN'], redrawOn: ['iso'],
  varyDefaults: {vHalf: true},
  varyControls: o => ctl('vt', 'vHalf', 'Different half-life on each form', 'chk', o),
  vary: (base, o, r, n) => { const keys = CF.shuffle(r, Object.keys(ISO).filter(k => k !== 'custom')); return Array.from({length: n}, (_, i) => !o.vHalf ? {...base} : base.iso === 'custom' ? {...base, half: CF.pick(r, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40])} : {...base, iso: keys[i % keys.length]}); },
  fileName: p => 'decay-' + p.iso,
  test: {amount, ISO}
});
})();

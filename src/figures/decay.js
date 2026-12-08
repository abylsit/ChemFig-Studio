/* Radioactive decay and half-life graphs. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
const ISO = {c14: [CF.t('Carbon-14'), 5730, 'years'], h3: [CF.t('Hydrogen-3 (tritium)'), 12.3, 'years'], co60: [CF.t('Cobalt-60'), 5.27, 'years'], sr90: [CF.t('Strontium-90'), 28.8, 'years'], cs137: [CF.t('Cesium-137'), 30.2, 'years'], ra226: [CF.t('Radium-226'), 1600, 'years'], am241: [CF.t('Americium-241'), 432, 'years'],
  i131: [CF.t('Iodine-131'), 8.02, 'days'], p32: [CF.t('Phosphorus-32'), 14.3, 'days'], rn222: [CF.t('Radon-222'), 3.82, 'days'], tc99m: [CF.t('Technetium-99m'), 6.01, 'hours'], custom: ['Custom', null, null]};
const timeUnits = {seconds: CF.t('seconds||unit'), minutes: CF.t('minutes||unit'), hours: CF.t('hours||unit'), days: CF.t('days||unit'), years: CF.t('years||unit')};
const inverseUnits = {seconds: CF.t('second||unit'), minutes: CF.t('minute||unit'), hours: CF.t('hour||unit'), days: CF.t('day||unit'), years: CF.t('year||unit')};
const amount = (A0, th, t) => A0 * Math.pow(0.5, t / th);
function decayRender(p, S, W, H, cm) {
  const I = ISO[p.iso] || ISO.custom; const th = p.iso === 'custom' || !I[1] ? +p.half || 10 : I[1]; const unit = p.iso === 'custom' || !I[2] ? p.unit || 'days' : I[2]; const name = p.iso === 'custom' ? (p.name || CF.t('a radioactive isotope')) : I[0];
  const nh = Math.max(1, Math.min(10, +p.nHalf || 5)); const A0 = +p.A0 || 100; const t1 = th * nh; const ln = p.plot === 'ln';
  const yq = {pct: [CF.t('Percent remaining'), '%'], mass: [CF.t('Mass remaining (g)'), CF.t('g')], atoms: [CF.t('Number of nuclei'), ''], activity: [CF.t('Activity (counts per minute)'), CF.t('cpm')]}[p.qty] || [CF.t('Amount'), ''];
  const timeUnit = timeUnits[unit] || unit;
  const inverseUnit = inverseUnits[unit] || unit.replace(/s$/, '');
  const titleName = p.hideName ? CF.t('a radioactive isotope') : p.iso === 'custom' ? name : name[0].toLowerCase() + name.slice(1);
  const y1 = ln ? Math.log(A0) * 1.1 : A0 * 1.08, y0 = ln ? Math.min(0, Math.log(amount(A0, th, t1)) - 0.3) : 0;
  const xt = []; for (let k = 0; k <= nh; k++) xt.push({v: k * th, l: String(+(k * th).toPrecision(4))});
  const fr = CF.frame(S, W, H, {x0: 0, x1: t1 * 1.03, y0, y1, xt: p.tickHalf ? xt : null, noXl: !p.numbers, noYl: !p.numbers, yw: p.numbers ? 4.8 : 2.6,
    xl: cm.xl || CF.t`Time (${timeUnit})`, yl: cm.yl || (ln ? `ln(${yq[0].replace(/ \(.*\)/, '').toLowerCase()})` : yq[0]), title: CF.titleOf(cm, CF.t`Decay of ${titleName}`)});
  const {X, Y} = fr; const fs = S.fs; let body = ''; const yv = t => ln ? Math.log(amount(A0, th, t)) : amount(A0, th, t);
  let path = ''; for (let i = 0; i <= 300; i++) { const t = t1 * i / 300; path += (i ? 'L' : 'M') + f(X(t)) + ',' + f(Y(yv(t))); }
  if (p.points) { for (let k = 0; k <= nh * 2; k++) { const t = th * k / 2; const sc = p.scatter ? 1 + (CF.rng(k + 3)() - 0.5) * 0.06 : 1; body += `<circle cx="${f(X(t))}" cy="${f(Y(ln ? Math.log(amount(A0, th, t) * sc) : amount(A0, th, t) * sc))}" r="${f(fs * 0.28)}" fill="${S.curve}"/>`; } }
  if (p.curve) body += `<path d="${path}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.5)}"/>`;
  if (p.marks && !ln) { const ac = S.mode === 'color' ? S.acc : '#000'; for (let k = 1; k <= Math.min(nh, p.markN || 3); k++) { const t = k * th, v = amount(A0, th, t);
    body += `<path d="M${f(X(0))},${f(Y(v))} H${f(X(t))} V${f(Y(y0))}" fill="none" stroke="${ac}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="4 3"/>`;
    if (p.markLab) body += text(X(t) + fs * 0.3, Y(v) - fs * 0.4, `${k === 1 ? '' : k}t½`.replace(/^1t/, 't'), {fs: fs * 0.85, c: ac, id: 'm' + k, halo: true}); } }
  const facts = [CF.t`${name}: half-life ${th} ${timeUnit}; k = ln 2 ÷ t½ = ${CF.sci(Math.LN2 / th, 3)} ${inverseUnit}⁻¹`];
  for (let k = 1; k <= Math.min(nh, 4); k++) {
    const time = +(k * th).toPrecision(4);
    const left = +amount(A0, th, k * th).toPrecision(3) + (yq[1] === '%' ? '%' : yq[1] ? ' ' + yq[1] : '');
    const pct = yq[1] === '%' ? '' : ` (${+(100 / 2 ** k).toPrecision(3)}%)`;
    facts.push(k === 1 ? CF.t`After ${k} half-life (${time} ${timeUnit}): ${left} remain${pct}` : CF.t`After ${k} half-lives (${time} ${timeUnit}): ${left} remain${pct}`);
  }
  if (ln) facts.push(CF.t`ln plot: straight line, slope = −k = ${CF.sci(-Math.LN2 / th, 3)}`);
  return {body: fr.under + body + fr.over, facts, key: facts[0]};
}
CF.register({
  render: decayRender, id: 'decay', label: CF.t('Half-life and decay'), group: 'Graphs',
  defaults: {iso: 'i131', half: 10, unit: 'days', name: '', A0: 100, qty: 'pct', nHalf: 5, plot: 'amount', curve: true, points: false, scatter: false, marks: true, markN: 3, markLab: true, tickHalf: true, numbers: true, hideName: false},
  note: CF.t('Radioactive decay is first order: the amount halves every half-life. Pick an isotope or set a custom half-life. The ln plot is a straight line with slope −k.'),
  controls: p => FS(CF.t('Isotope'), ctl('fig', 'iso', CF.t('Isotope'), 'sel', p, {opts: Object.entries(ISO).map(([k, v]) => [k, v[1] ? `${v[0]}, ${v[1]} ${timeUnits[v[2]]}` : CF.t('Custom half-life')])}) + (p.iso === 'custom' ? ctl('fig', 'half', CF.t('Half-life'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'unit', CF.t('Time unit'), 'sel', p, {opts: Object.keys(timeUnits).map(u => [u, timeUnits[u]])}) + ctl('fig', 'name', CF.t('Isotope name'), 'text', p) : '')
      + ctl('fig', 'qty', CF.t('y axis'), 'sel', p, {opts: [['pct', CF.t('Percent remaining')], ['mass', CF.t('Mass remaining (g)')], ['atoms', CF.t('Number of nuclei')], ['activity', CF.t('Activity (cpm)')]]}) + ctl('fig', 'A0', CF.t('Starting amount'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'nHalf', CF.t('Half-lives shown'), 'num', p, {step: 1, min: 1, max: 10}) + ctl('fig', 'plot', CF.t('Plot'), 'sel', p, {opts: [['amount', CF.t('Amount vs time')], ['ln', CF.t('ln(amount) vs time')]]}))
    + FS(CF.t('Annotations'), ctl('fig', 'curve', CF.t('Smooth curve'), 'chk', p) + ctl('fig', 'points', CF.t('Data points'), 'chk', p) + ctl('fig', 'scatter', CF.t('Small scatter in the points'), 'chk', p) + ctl('fig', 'marks', CF.t('Dashed lines at each half-life'), 'chk', p) + ctl('fig', 'markN', CF.t('How many half-lives to mark'), 'num', p, {step: 1, min: 1}) + ctl('fig', 'markLab', CF.t('Label t½, 2t½...'), 'chk', p)
      + ctl('fig', 'tickHalf', CF.t('Time ticks at each half-life'), 'chk', p) + ctl('fig', 'numbers', CF.t('Numbers on axes'), 'chk', p) + ctl('fig', 'hideName', CF.t('Hide the isotope name'), 'chk', p)),
  numeric: ['half', 'A0', 'nHalf', 'markN'], redrawOn: ['iso'],
  varyDefaults: {vHalf: true},
  varyControls: o => ctl('vt', 'vHalf', CF.t('Different half-life on each form'), 'chk', o),
  vary: (base, o, r, n) => { const keys = CF.shuffle(r, Object.keys(ISO).filter(k => k !== 'custom')); return Array.from({length: n}, (_, i) => !o.vHalf ? {...base} : base.iso === 'custom' ? {...base, half: CF.pick(r, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40])} : {...base, iso: keys[i % keys.length]}); },
  fileName: p => 'decay-' + p.iso,
  test: {amount, ISO}
});
})();

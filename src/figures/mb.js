/* Maxwell–Boltzmann distributions of molecular speed or kinetic energy. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil} = CF;
const R = 8.314;
// speed distribution, v in m/s, M in g/mol
const fv = (v, M, T) => { const m = M / 1000, a = m / (2 * R * T); return 4 * Math.PI * Math.pow(a / Math.PI, 1.5) * v * v * Math.exp(-a * v * v); };
// kinetic energy distribution per mole, E in kJ/mol
const fE = (E, T) => { const kT = R * T / 1000; return 2 * Math.sqrt(E / Math.PI) * Math.pow(1 / kT, 1.5) * Math.exp(-E / kT); };
const vmp = (M, T) => Math.sqrt(2 * R * T / (M / 1000));
const vavg = (M, T) => Math.sqrt(8 * R * T / (Math.PI * M / 1000));
const vrms = (M, T) => Math.sqrt(3 * R * T / (M / 1000));
// fraction with E >= Ea (kJ/mol), by numeric integration of fE
function fracAbove(Ea, T) { const kT = R * T / 1000, top = Ea + 40 * kT, N = 4000, h = (top - Ea) / N; let s = 0;
  for (let i = 0; i <= N; i++) { const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; s += w * fE(Ea + i * h, T); } return s * h / 3; }
// "label, M, T" per line
function parse(s) {
  return String(s).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const a = l.split(',').map(x => x.trim());
    return {name: a[0] || '', M: +a[1] || 28, T: +a[2] || 300}; }).slice(0, 6);
}
const gasName = name => {
  const label = /^Gas ([A-F])$/.exec(name), at = /^(.+) at (\d+(?:\.\d+)?) K$/.exec(name);
  return label ? CF.t`Gas ${label[1]}` : at ? CF.t`${at[1]} at ${at[2]} K` : name;
};
function render(p, S, W, H, cm) {
  const ser = parse(p.series).map(s => ({...s, name: gasName(s.name)})); if (!ser.length) ser.push({name: 'N2, 300 K', M: 28, T: 300});
  const energy = p.xMode === 'E';
  const g = energy ? (x, s) => fE(x, s.T) : (x, s) => fv(x, s.M, s.T);
  const xmax = p.xmax > 0 ? p.xmax : niceCeil(Math.max(...ser.map(s => energy ? R * s.T / 1000 * 6 : vmp(s.M, s.T) * 3.1)));
  const N = 300, xs = Array.from({length: N + 1}, (_, i) => xmax * i / N);
  const ymax = Math.max(...ser.map(s => Math.max(...xs.map(x => g(x, s))))) * 1.12;
  const title = CF.titleOf(cm, energy ? CF.t('Distribution of kinetic energies') : CF.t('Distribution of molecular speeds'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: xmax, y0: 0, y1: ymax, title, xl: cm.xl || (energy ? CF.t('Kinetic energy (kJ/mol)') : CF.t('Molecular speed (m/s)')), yl: cm.yl || CF.t('Fraction of molecules'), noYl: true, noXl: !p.tickVals, yw: 2.6, yt: []});
  const {X, Y} = fr; let b = fr.under, ann = '', leg = [];
  const lw = S.lw * 1.6;
  // shaded area past the activation energy, under the first curve, then the second if present
  if (energy && p.ea > 0 && p.ea < xmax) {
    ser.slice(0, p.shadeAll ? ser.length : 1).forEach((s, i) => { const st = CF.series(S, i, S.curve);
      const pts = xs.filter(x => x >= p.ea); pts.unshift(p.ea);
      const d = `M${f(X(p.ea))},${f(Y(0))} ` + pts.map(x => `L${f(X(x))},${f(Y(g(x, s)))}`).join(' ') + ` L${f(X(xmax))},${f(Y(0))}Z`;
      b += S.mode === 'color' ? `<path d="${d}" fill="${st.c}" fill-opacity="${i ? 0.18 : 0.22}"/>` : `${CF.hatchDef('mbh' + i, i ? -45 : 45, S.mode === 'gray' ? '#777' : '#000')}<path d="${d}" fill="url(#mbh${i})"/>`; });
    ann += `<line x1="${f(X(p.ea))}" y1="${f(fr.T)}" x2="${f(X(p.ea))}" y2="${f(Y(0))}" stroke="${S.acc}" stroke-width="${f(S.lw)}" stroke-dasharray="5 3"/>`;
    ann += text(X(p.ea) + S.fs * 0.35, fr.T + S.fs * 1.1, p.eaLabel ? CF.t`E_a = ${p.ea} kJ/mol` : 'E_a', {fs: S.fs * 0.9, c: S.acc, rich: true, halo: true, id: 'ea'});
  }
  ser.forEach((s, i) => { const st = CF.series(S, i, S.curve);
    b += `<path d="${xs.map((x, j) => (j ? 'L' : 'M') + f(X(x)) + ',' + f(Y(g(x, s)))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(lw)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    leg.push({name: s.name, c: st.c, dash: st.dash, lw: S.lw});
    if (!energy && p.marks) { [[vmp, CF.t('v_{mp}')], [vavg, CF.t('v_{avg}')], [vrms, CF.t('v_{rms}')]].forEach(([fn, nm], k) => { if (!p['m' + k]) return; const v = fn(s.M, s.T);
      ann += `<line x1="${f(X(v))}" y1="${f(Y(0))}" x2="${f(X(v))}" y2="${f(Y(g(v, s)))}" stroke="${st.c}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="3 2"/>`;
      if (i === 0 || p.marksAll) ann += text(X(v), Y(0) - S.fs * (0.5 + 1.1 * k), nm, {fs: S.fs * 0.78, a: 'middle', c: st.c, rich: true, halo: true, id: `mk${i}_${k}`}); }); }
    if (p.labels === 'curve') { let best = 0, bx = 0; xs.forEach(x => { const y = g(x, s); if (y > best) { best = y; bx = x; } });
      ann += text(X(bx) + S.fs * 0.5, Y(best) - S.fs * 0.5, s.name, {fs: S.fs * 0.88, c: st.c, rich: 'auto', halo: true, id: 'cl' + i}); }
  });
  if (p.labels === 'legend' && ser.length) ann += CF.legend(S, fr, leg, 'right', 'legend');
  const facts = ser.map(s => energy ? CF.t`${s.name}: most probable KE = ${f(R * s.T / 2000, 2)} kJ/mol (½RT), average KE = ${f(1.5 * R * s.T / 1000, 2)} kJ/mol${p.ea > 0 ? CF.t`; fraction with E ≥ Ea: ${CF.sci(fracAbove(p.ea, s.T), 2)}` : ''}`
    : CF.t`${s.name}: v_mp = ${f(vmp(s.M, s.T), 0)} m/s, v_avg = ${f(vavg(s.M, s.T), 0)} m/s, v_rms = ${f(vrms(s.M, s.T), 0)} m/s`);
  facts.push(energy ? CF.t('Higher temperature: curve flattens and shifts right; area past Ea grows. Area under each curve is the same.') : CF.t('Higher T or lower molar mass: peak moves right and gets lower and broader. Area under each curve is the same.'));
  let key = p.keyNote || ser.map(s => s.name).join(CF.t(' vs ||list'));
  if (p.keyNote) key = p.keyNote.replace(/(?:^|(?<=; ))Gas ([A-F]) = ([^;]*)/g, (_, label, gas) => CF.t`Gas ${label} = ${gasName(gas)}`);
  return {body: b + ann + fr.over, facts, key};
}
const SETS = {
  temps: 'N2 at 300 K, 28, 300\nN2 at 600 K, 28, 600',
  temps3: '200 K, 28, 200\n400 K, 28, 400\n800 K, 28, 800',
  gases: 'He, 4.00, 300\nNe, 20.18, 300\nAr, 39.95, 300\nXe, 131.3, 300',
  diatomics: 'H2, 2.016, 298\nN2, 28.01, 298\nO2, 32.00, 298\nCl2, 70.90, 298'
};
CF.register({
  render, id: 'mb', label: CF.t('Maxwell–Boltzmann'), group: 'Graphs',
  defaults: {preset: 'temps', series: SETS.temps, xMode: 'v', xmax: 0, ea: 0, eaLabel: false, shadeAll: true, marks: false, m0: true, m1: false, m2: false, marksAll: false, labels: 'legend', tickVals: true},
  note: CF.t('Exact Maxwell–Boltzmann curves. One curve per line: label, molar mass (g/mol), temperature (K). The kinetic energy version depends only on temperature and can shade the fraction above Ea.'),
  controls: p => FS(CF.t('Curves'), ctl('fig', 'preset', CF.t('Start from'), 'sel', p, {opts: [['temps', CF.t('One gas, two temperatures')], ['temps3', CF.t('One gas, three temperatures')], ['gases', CF.t('Noble gases, same temperature')], ['diatomics', CF.t('Diatomic gases, same temperature')], ['custom', CF.t('My own')]]}) + ctl('fig', 'series', CF.t('Curves (label, molar mass, temperature in K)'), 'area', p, {rows: 4}) + ctl('fig', 'xMode', CF.t('Horizontal axis'), 'sel', p, {opts: [['v', CF.t('Molecular speed')], ['E', CF.t('Kinetic energy')]]}) + ctl('fig', 'xmax', CF.t('Axis max (0 = auto)'), 'num', p, {min: 0}))
    + (p.xMode === 'E' ? FS(CF.t('Activation energy'), ctl('fig', 'ea', CF.t('Ea in kJ/mol (0 = none)'), 'num', p, {min: 0, step: 0.5}) + ctl('fig', 'eaLabel', CF.t('Show the Ea value'), 'chk', p) + ctl('fig', 'shadeAll', CF.t('Shade under every curve'), 'chk', p))
      : FS(CF.t('Speed markers'), ctl('fig', 'marks', CF.t('Mark characteristic speeds'), 'chk', p) + (p.marks ? ctl('fig', 'm0', CF.t('Most probable'), 'chk', p) + ctl('fig', 'm1', CF.t('Average'), 'chk', p) + ctl('fig', 'm2', CF.t('Root-mean-square'), 'chk', p) + ctl('fig', 'marksAll', CF.t('Label markers on every curve'), 'chk', p) : '')))
    + FS(CF.t('Labels'), ctl('fig', 'labels', CF.t('Name the curves with'), 'sel', p, {opts: [['legend', CF.t('A legend')], ['curve', CF.t('Labels on the curves')], ['none', CF.t('Nothing')]]}) + ctl('fig', 'tickVals', CF.t('Numbers on the horizontal axis'), 'chk', p)),
  redrawOn: ['xMode', 'marks', 'preset'],
  onChange: (k, p) => { if (k === 'preset' && SETS[p.preset]) p.series = SETS[p.preset]; if (k === 'xMode' && p.xMode === 'E' && p.preset === 'temps') { p.ea = 10; } },
  varyDefaults: {vT: true, vShuffle: true},
  varyControls: o => ctl('vt', 'vT', CF.t('Vary the temperatures'), 'chk', o) + ctl('vt', 'vShuffle', CF.t('Shuffle the curve labels (A, B, ...)'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; let ser = parse(base.series);
    if (o.vT) { const k = CF.pick(r, [0.75, 1, 1.25, 1.5]); ser = ser.map(s => ({...s, T: Math.round(s.T * k / 10) * 10, name: s.name.replace(/\d+(\.\d+)? ?K/, Math.round(s.T * k / 10) * 10 + ' K')})); }
    if (o.vShuffle) { ser = CF.shuffle(r, ser); p.keyNote = ser.map((s, i) => `Gas ${'ABCDEF'[i]} = ${s.name}`).join('; '); ser = ser.map((s, i) => ({...s, name: 'Gas ' + 'ABCDEF'[i]})); }
    p.series = ser.map(s => `${s.name}, ${s.M}, ${s.T}`).join('\n'); p.preset = 'custom'; return p; }),
  fileName: p => 'maxwell-boltzmann-' + (p.xMode === 'E' ? 'energy' : 'speed'),
  test: {fv, fE, vmp, vavg, vrms, fracAbove}
});
})();

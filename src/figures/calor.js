/* Calorimetry: temperature vs time with extrapolation back to the mixing time. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil} = CF;
// temperature model: flat baseline, fast rise toward the peak, then slow linear cooling (or warming back for endothermic)
function temp(p, t) {
  const Ti = +p.Ti, dT = +p.Tf - Ti, tm = +p.tmix, tau = +p.tau, drift = +p.drift;
  if (t < tm) return Ti;
  const s = t - tm; return Ti + dT * (1 - Math.exp(-s / tau)) - drift * s * Math.sign(dT || 1);
}
function render(p, S, W, H, cm) {
  const fs = S.fs, tmax = +p.tmax, N = 400; const r = CF.rng(p.seed || 2);
  const ts = Array.from({length: N + 1}, (_, i) => tmax * i / N);
  const Ti = +p.Ti, Tf = +p.Tf, exo = Tf >= Ti;
  const all = ts.map(t => temp(p, t)); let y0 = Math.min(...all, Tf), y1 = Math.max(...all, Tf); const pad = (y1 - y0) * 0.15 || 1; y0 = Math.floor(y0 - pad); y1 = Math.ceil(y1 + pad);
  const title = CF.titleOf(cm, CF.t('Temperature vs time in a calorimeter'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: tmax, y0, y1, title, xl: cm.xl || CF.t('Time (s)'), yl: cm.yl || CF.t('Temperature (°C)')});
  const {X, Y} = fr; let b = fr.under, ann = '';
  if (p.style !== 'points') b += `<path d="${ts.map((t, i) => (i ? 'L' : 'M') + f(X(t)) + ',' + f(Y(temp(p, t)))).join('')}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.5)}"/>`;
  if (p.style !== 'line') { const m = Math.max(5, +p.npts | 0); for (let i = 0; i <= m; i++) { const t = tmax * i / m; const y = temp(p, t) + (r() * 2 - 1) * p.noise;
    b += `<circle cx="${f(X(t))}" cy="${f(Y(y))}" r="${f(fs * 0.27)}" fill="#fff" stroke="${S.curve}" stroke-width="${f(S.lw)}"/>`; } }
  // extrapolate the cooling line back to the mixing time
  const tm = +p.tmix, sl = -(+p.drift) * Math.sign(Tf - Ti || 1), Text = Tf; // linear part: T ≈ Tf + sl*(t - tm) once the exponential has died out
  if (p.extrap) { b += `<line x1="${f(X(tm))}" y1="${f(Y(Text))}" x2="${f(X(tmax))}" y2="${f(Y(Text + sl * (tmax - tm)))}" stroke="${S.acc}" stroke-width="${f(S.lw)}" stroke-dasharray="5 3"/>`;
    b += `<line x1="${f(X(tm))}" y1="${f(fr.T)}" x2="${f(X(tm))}" y2="${f(Y(y0))}" stroke="${S.mute}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="2 3"/>`;
    ann += text(X(tm) + fs * 0.3, fr.T + fs * 1.0, CF.t('mixed'), {fs: fs * 0.78, i: true, halo: true, id: 'mix'}); }
  if (p.dTarrow) { const xa = X(tm) - fs * 0.9; ann += CF.arrow(xa, Y(Ti), xa, Y(Tf), {c: S.acc, w: S.lw, both: true});
    ann += `<line x1="${f(xa - fs * 0.4)}" y1="${f(Y(Ti))}" x2="${f(X(tm))}" y2="${f(Y(Ti))}" stroke="${S.acc}" stroke-width="${f(S.lw * 0.6)}"/>`;
    ann += text(xa - fs * 0.4, (Y(Ti) + Y(Tf)) / 2 + fs * 0.35, 'ΔT', {fs: fs * 0.9, a: 'end', c: S.acc, halo: true, id: 'dT'}); }
  const dT = Tf - Ti; const q = p.mass * p.c * Math.abs(dT);
  const facts = [CF.t`Initial temperature ${Ti} °C; extrapolated final temperature ${Tf} °C; ΔT = ${dT > 0 ? '+' : ''}${(+dT.toFixed(2))} °C`, `${exo ? CF.t('Temperature rises: exothermic process (q of reaction < 0)') : CF.t('Temperature falls: endothermic process (q of reaction > 0)')}`,
    CF.t`q of solution = mcΔT = ${p.mass} g × ${p.c} J/(g·°C) × ${(+Math.abs(dT).toFixed(2))} °C = ${(q / 1000).toFixed(2)} kJ${p.mol > 0 ? CF.t`; ΔH = ${exo ? '−' : '+'}${(q / 1000 / p.mol).toFixed(1)} kJ/mol for ${p.mol} mol` : ''}`,
    CF.t('Extrapolating the cooling line back to the mixing time corrects for heat lost to the surroundings')];
  return {body: b + ann + fr.over, facts, key: `ΔT = ${(+dT.toFixed(2))} °C${p.mol > 0 ? CF.t`, ΔH = ${exo ? '−' : '+'}${(q / 1000 / p.mol).toFixed(1)} kJ/mol` : ''}`};
}
CF.register({
  render, id: 'calor', label: CF.t('Calorimetry curve'), group: 'Graphs',
  defaults: {Ti: 22.0, Tf: 28.6, tmix: 60, tau: 12, drift: 0.008, tmax: 400, style: 'both', npts: 20, noise: 0.08, seed: 2, extrap: true, dTarrow: true, mass: 100, c: 4.18, mol: 0.050},
  note: CF.t('Temperature stays flat until mixing, rises quickly, then drifts as heat leaks out. The dashed line extrapolates the drift back to the mixing time to give the corrected final temperature. Set the final temperature below the initial one for an endothermic process.'),
  controls: p => FS(CF.t('Temperatures'), ctl('fig', 'Ti', CF.t('Initial temperature (°C)'), 'num', p, {step: 0.1}) + ctl('fig', 'Tf', CF.t('Extrapolated final temperature (°C)'), 'num', p, {step: 0.1}) + ctl('fig', 'tmix', CF.t('Mixing time (s)'), 'num', p, {min: 0}) + ctl('fig', 'tau', CF.t('How fast it responds (s)'), 'num', p, {step: 1, min: 1}) + ctl('fig', 'drift', CF.t('Heat loss drift (°C per s)'), 'num', p, {step: 0.001, min: 0}) + ctl('fig', 'tmax', CF.t('Length of run (s)'), 'num', p, {min: 10}))
    + FS(CF.t('Draw'), ctl('fig', 'style', CF.t('Draw as'), 'sel', p, {opts: [['line', CF.t('Smooth curve')], ['points', CF.t('Data points')], ['both', CF.t('Curve and points')]]}) + ctl('fig', 'npts', CF.t('Number of readings'), 'num', p, {step: 1, min: 5}) + ctl('fig', 'noise', CF.t('Reading scatter (± °C)'), 'num', p, {step: 0.01, min: 0}) + ctl('fig', 'extrap', CF.t('Extrapolation line'), 'chk', p) + ctl('fig', 'dTarrow', CF.t('ΔT arrow'), 'chk', p))
    + FS(CF.t('For the answer key'), ctl('fig', 'mass', CF.t('Mass of solution (g)'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'c', CF.t('Specific heat (J/g·°C)'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'mol', CF.t('Moles of limiting reactant (0 = skip ΔH)'), 'num', p, {step: 'any', min: 0})),
  varyDefaults: {vT: true},
  varyControls: o => ctl('vt', 'vT', CF.t('Vary the temperatures'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; if (o.vT) { p.Ti = +(20 + r() * 4).toFixed(1); const d = (base.Tf - base.Ti) * (0.6 + r() * 0.8); p.Tf = +(p.Ti + d).toFixed(1); p.seed = Math.floor(r() * 1e6); } return p; }),
  fileName: () => 'calorimetry-curve',
  test: {temp}
});
})();

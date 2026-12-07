/* Heating and cooling curves: q = mcΔT on slopes, q = nΔH on plateaus. */
(function () {
'use strict';
const {f, text, frame, nice, niceCeil, ctl, fs: FS, tw} = CF;
// Specific heats J/(g·°C); ΔH kJ/mol. Water, ethanol, benzene match chem-sim-maker.
const SUBS = {
  water: {name: 'water', f: 'H₂O', Tm: 0, Tb: 100, cs: 2.09, cl: 4.18, cg: 2.01, Hf: 6.01, Hv: 40.7, M: 18.02},
  ethanol: {name: 'ethanol', f: 'C₂H₅OH', Tm: -114.1, Tb: 78.4, cs: 2.0, cl: 2.44, cg: 1.70, Hf: 5.02, Hv: 38.7, M: 46.07},
  benzene: {name: 'benzene', f: 'C₆H₆', Tm: 5.5, Tb: 80.1, cs: 1.51, cl: 1.74, cg: 1.06, Hf: 9.87, Hv: 30.7, M: 78.11},
  ammonia: {name: 'ammonia', f: 'NH₃', Tm: -77.7, Tb: -33.3, cs: 2.10, cl: 4.70, cg: 2.06, Hf: 5.65, Hv: 23.35, M: 17.03},
  methanol: {name: 'methanol', f: 'CH₃OH', Tm: -97.6, Tb: 64.7, cs: 1.40, cl: 2.53, cg: 1.37, Hf: 3.18, Hv: 35.2, M: 32.04},
  custom: {name: 'substance X', f: 'X', Tm: 20, Tb: 120, cs: 1.5, cl: 2.5, cg: 1.2, Hf: 8, Hv: 35, M: 60}
};
function model(p) {
  const lo = Math.min(p.T1, p.T2), hi = Math.max(p.T1, p.T2);
  const stages = [{t: 'h', a: -1e9, b: p.Tm, c: p.cs, ph: 'solid'}, {t: 'l', at: p.Tm, H: p.Hf, ph: 'solid + liquid', n: 'melting'}, {t: 'h', a: p.Tm, b: p.Tb, c: p.cl, ph: 'liquid'}, {t: 'l', at: p.Tb, H: p.Hv, ph: 'liquid + gas', n: 'boiling'}, {t: 'h', a: p.Tb, b: 1e9, c: p.cg, ph: 'gas'}];
  let T = lo, Q = 0; const segs = [];
  for (const s of stages) {
    if (s.t === 'h') { if (T < s.a - 1e-9 || T >= s.b - 1e-9) continue; const b = Math.min(hi, s.b); if (b > T + 1e-9) { const q = p.m * s.c * (b - T); segs.push({q0: Q, q1: Q + q, t0: T, t1: b, ph: s.ph, q, info: `q = mcΔT = ${p.m} g × ${s.c} J/g·°C × ${f(b - T, 1)} °C`}); Q += q; T = b; } }
    else if (Math.abs(T - s.at) < 1e-9 && hi > s.at + 1e-9) { const q = p.m / p.M * s.H * 1000; segs.push({q0: Q, q1: Q + q, t0: T, t1: T, ph: s.ph, q, info: `q = nΔH = ${f(p.m / p.M, 3)} mol × ${s.H} kJ/mol (${s.n})`}); Q += q; }
  }
  return {segs, Q, lo, hi};
}
function render(p, S, W, H, cm) {
  const M = model(p); const cool = p.dir === 'cool';
  const xs = p.xax === 'time' ? q => q / (p.rate * 1000) : q => q / 1000;
  const xmax = niceCeil(Math.max(xs(M.Q), 0.01) * 1.04);
  const yr = nice(M.lo, M.hi, 5); const pad = yr.step * 0.6;
  const y0 = Math.floor((M.lo - pad) / yr.step) * yr.step, y1 = Math.ceil((M.hi + pad) / yr.step) * yr.step;
  const nm = p.hideName ? 'a pure substance' : p.name;
  const fr = frame(S, W, H, {x0: 0, x1: xmax, y0, y1, noXl: !p.tickVals, noYl: !p.tickVals, yw: p.tickVals ? 4.6 : 2.6,
    xl: cm.xl || (p.xax === 'time' ? 'Time (min)' : cool ? 'Heat removed (kJ)' : 'Heat added (kJ)'), yl: cm.yl || 'Temperature (°C)',
    title: CF.titleOf(cm, `${cool ? 'Cooling' : 'Heating'} curve for ${p.m} g of ${nm}`)});
  const {X, Y} = fr; const fs = S.fs, sfs = fs * 0.88;
  const pts = []; M.segs.forEach((s, i) => { if (!i) pts.push([s.q0, s.t0]); pts.push([s.q1, s.t1]); });
  const map = ([q, t]) => [X(xs(cool ? M.Q - q : q)), Y(t)];
  const P = pts.map(map); if (cool) P.reverse();
  let ann = '';
  if (p.lines) for (const [T, nmv, side] of [[p.Tm, 'melting point', cool ? 'l' : 'r'], [p.Tb, 'boiling point', cool ? 'r' : 'l']]) {
    if (T <= y0 || T >= y1) continue; const y = Y(T);
    ann += `<line x1="${f(fr.L)}" y1="${f(y)}" x2="${f(fr.L + fr.pw)}" y2="${f(y)}" stroke="${S.acc}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="4 3"/>`;
    const lab = p.tickVals ? `${nmv} = ${T} °C` : nmv; const below = nmv === 'melting point';
    ann += text(side === 'r' ? fr.L + fr.pw - fs * 0.4 : fr.L + fs * 0.4, below ? y + sfs * 1.25 : y - sfs * 0.45, lab, {fs: sfs, a: side === 'r' ? 'end' : 'start', c: S.acc, halo: true, i: true, id: below ? 'mp' : 'bp'});
  }
  const body = `<path d="${P.map((q, i) => (i ? 'L' : 'M') + f(q[0]) + ',' + f(q[1])).join('')}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.6)}" stroke-linejoin="round"/>`;
  const segsDraw = M.segs.map(s => ({...s, a: map([s.q0, s.t0]), b: map([s.q1, s.t1])})); if (cool) segsDraw.reverse();
  segsDraw.forEach((s, i) => {
    const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2; const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); const flat = s.t0 === s.t1;
    if (p.phase && len > fs * 2) {
      if (flat) { const wide = tw(s.ph, sfs) > len * 0.9; const lx = Math.min(s.a[0], s.b[0]), rx = Math.max(s.a[0], s.b[0]);
        ann += wide ? text(cool ? lx + 2 : rx - 2, my - sfs * 0.7, s.ph, {fs: sfs, a: cool ? 'start' : 'end', halo: true, id: 'ph' + i}) : text(mx, my - sfs * 0.7, s.ph, {fs: sfs, a: 'middle', halo: true, id: 'ph' + i}); }
      else ann += cool ? text(mx - sfs * 0.7, my + sfs * 1.1, s.ph, {fs: sfs, a: 'end', halo: true, id: 'ph' + i}) : text(mx + sfs * 0.7, my + sfs * 1.1, s.ph, {fs: sfs, a: 'start', halo: true, id: 'ph' + i});
    }
    if (p.letters) { const L = 'ABCDEFG'[i]; const id = 'seg' + i;
      if (flat) ann += text(mx, my + fs * 1.35, L, {fs, a: 'middle', b: true, halo: true, id});
      else if (cool) ann += text(mx + fs * 0.55, my - fs * 0.25, L, {fs, b: true, halo: true, id});
      else { const lx = mx - fs * 0.55; ann += lx - fs < fr.L ? text(mx + fs * 0.55, my - fs * 0.25, L, {fs, b: true, halo: true, id}) : text(lx, my - fs * 0.25, L, {fs, a: 'end', b: true, halo: true, id}); }
    }
  });
  const facts = [`Substance: ${p.name} (${p.f}), M = ${p.M} g/mol`, `Tm = ${p.Tm} °C, Tb = ${p.Tb} °C; ΔHfus = ${p.Hf} kJ/mol, ΔHvap = ${p.Hv} kJ/mol`];
  segsDraw.forEach((s, i) => facts.push(`${p.letters ? 'ABCDEFG'[i] + ': ' : ''}${s.ph}: ${f(s.q / 1000, 2)} kJ${p.xax === 'time' ? ` (${f(s.q / (p.rate * 1000), 2)} min)` : ''}. ${s.info}`));
  facts.push(`Total heat ${cool ? 'removed' : 'added'}: ${f(M.Q / 1000, 2)} kJ${p.xax === 'time' ? ` at ${p.rate} kJ/min = ${f(M.Q / (p.rate * 1000), 2)} min` : ''}`);
  const key = `${p.name}, ${p.m} g, ${M.lo} → ${M.hi} °C${cool ? ' (cooling)' : ''}. Total ${f(M.Q / 1000, 1)} kJ; ` + segsDraw.filter(s => s.t0 === s.t1).map(s => `${s.ph} plateau ${f(s.q / 1000, 1)} kJ`).join(', ');
  return {body: fr.under + body + fr.over + ann, facts, key};
}
CF.register({
  render, id: 'heating', label: 'Heating / cooling curve', group: 'Graphs',
  defaults: {sub: 'water', ...SUBS.water, m: 50, rate: 5, T1: -20, T2: 120, dir: 'heat', xax: 'time', phase: true, letters: false, lines: true, hideName: false, tickVals: true},
  note: 'q = mcΔT on each sloped segment and q = nΔH on each plateau. Preset constants are standard textbook values.',
  controls: p => FS('Substance', ctl('fig', 'sub', 'Preset', 'sel', p, {opts: Object.keys(SUBS).map(k => [k, k === 'custom' ? 'Custom substance' : SUBS[k].name + ' (' + SUBS[k].f + ')'])}) + ctl('fig', 'Tm', 'Melting point (°C)', 'num', p) + ctl('fig', 'Tb', 'Boiling point (°C)', 'num', p) + ctl('fig', 'cs', 'c, solid (J/g·°C)', 'num', p) + ctl('fig', 'cl', 'c, liquid (J/g·°C)', 'num', p) + ctl('fig', 'cg', 'c, gas (J/g·°C)', 'num', p) + ctl('fig', 'Hf', 'ΔH fusion (kJ/mol)', 'num', p) + ctl('fig', 'Hv', 'ΔH vaporization (kJ/mol)', 'num', p) + ctl('fig', 'M', 'Molar mass (g/mol)', 'num', p))
    + FS('Experiment', ctl('fig', 'm', 'Mass (g)', 'num', p, {min: 0}) + ctl('fig', 'T1', 'Start temperature (°C)', 'num', p) + ctl('fig', 'T2', 'End temperature (°C)', 'num', p) + ctl('fig', 'dir', 'Curve', 'sel', p, {opts: [['heat', 'Heating'], ['cool', 'Cooling']]}) + ctl('fig', 'xax', 'x-axis', 'sel', p, {opts: [['time', 'Time'], ['heat', 'Heat (kJ)']]}) + (p.xax === 'time' ? ctl('fig', 'rate', 'Heat rate (kJ/min)', 'num', p, {step: 0.5, min: 0.1}) : ''))
    + FS('Annotations', ctl('fig', 'phase', 'Label phases', 'chk', p) + ctl('fig', 'letters', 'Letter segments A, B, C…', 'chk', p) + ctl('fig', 'lines', 'Mark melting and boiling points', 'chk', p) + ctl('fig', 'tickVals', 'Numbers on axes (off = qualitative)', 'chk', p) + ctl('fig', 'hideName', 'Hide substance identity', 'chk', p)),
  redrawOn: ['sub', 'xax'],
  onChange: (k, p) => { if (k === 'sub') Object.assign(p, SUBS[p.sub]); },
  varyDefaults: {vSub: false, vM: true, vR: true},
  varyControls: o => ctl('vt', 'vSub', 'Vary substance', 'chk', o) + ctl('vt', 'vM', 'Vary mass', 'chk', o) + ctl('vt', 'vR', 'Vary heat rate', 'chk', o),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, Object.keys(SUBS).filter(k => k !== 'custom')); const out = [];
    for (let i = 0; i < n; i++) { let p = {...base}; if (o.vSub) { const s = pool[i % pool.length]; const sh = base.T1 - base.Tm, sh2 = base.T2 - base.Tb; p = {...p, sub: s, ...SUBS[s]}; p.T1 = Math.round(p.Tm + sh); p.T2 = Math.round(p.Tb + sh2); } if (o.vM) p.m = 10 * Math.round(2 + r() * 8); if (o.vR) p.rate = CF.pick(r, [2, 2.5, 4, 5, 8, 10]); out.push(p); }
    return out; },
  fileName: p => 'heating-' + p.sub,
  test: {model, SUBS}
});
})();

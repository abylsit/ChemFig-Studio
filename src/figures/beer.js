/* Spectrophotometry: Beer's law calibration lines and absorbance spectra. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil, sci} = CF;
const U = {M: 1, mM: 1e-3, 'µM': 1e-6};
function fit(xs, ys, origin) {
  const n = xs.length; if (origin) { const m = xs.reduce((s, x, i) => s + x * ys[i], 0) / xs.reduce((s, x) => s + x * x, 0); return {m, b: 0, r2: r2(xs, ys, m, 0)}; }
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const m = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return {m, b: my - m * mx, r2: r2(xs, ys, m, my - m * mx)};
}
function r2(xs, ys, m, b) { const my = ys.reduce((a, c) => a + c, 0) / ys.length; const ss = ys.reduce((s, y) => s + (y - my) ** 2, 0), sr = ys.reduce((s, y, i) => s + (y - (m * xs[i] + b)) ** 2, 0); return ss ? 1 - sr / ss : 1; }
function data(p) {
  const cs = String(p.stds).split(/[,;\s]+/).map(Number).filter(x => isFinite(x) && x >= 0);
  const r = CF.rng(p.seed || 5);
  const As = cs.map(c => Math.max(0, p.eps * p.b * c * U[p.unit] + (r() * 2 - 1) * p.noise));
  return {cs, As};
}
function beerRender(p, S, W, H, cm) {
  const {cs, As} = data(p); const fs = S.fs; const ft = fit(cs, As, p.origin);
  const cU = p.unknownA > 0 ? (p.unknownA - ft.b) / ft.m : null;
  const xmax = p.xmax > 0 ? p.xmax : niceCeil(Math.max(...cs, cU || 0) * 1.08);
  const ymax = p.ymax > 0 ? p.ymax : niceCeil(Math.max(...As, p.unknownA) * 1.12);
  const title = CF.titleOf(cm, `Calibration curve${p.species ? ' for ' + p.species : ''}`);
  const fr = CF.frame(S, W, H, {x0: 0, x1: xmax, y0: 0, y1: ymax, title, xl: cm.xl || `Concentration (${p.unit})`, yl: cm.yl || `Absorbance${p.lambda ? ` at ${p.lambda} nm` : ''}`});
  const {X, Y} = fr; let b = fr.under, ann = '';
  if (p.line) { const xa = ft.b < 0 ? -ft.b / ft.m : 0, xe = Math.min(xmax, (ymax - ft.b) / ft.m);
    b += `<line x1="${f(X(xa))}" y1="${f(Y(ft.m * xa + ft.b))}" x2="${f(X(xe))}" y2="${f(Y(ft.m * xe + ft.b))}" stroke="${S.curve}" stroke-width="${f(S.lw * 1.3)}"/>`; }
  cs.forEach((c, i) => { b += `<circle cx="${f(X(c))}" cy="${f(Y(As[i]))}" r="${f(fs * 0.3)}" fill="${S.mode === 'color' ? S.curve : '#000'}"/>`; });
  if (cU !== null && p.showUnk) { const sq = fs * 0.32;
    ann += `<path d="M${f(fr.L)},${f(Y(p.unknownA))} H${f(X(cU))} V${f(Y(0))}" fill="none" stroke="${S.acc}" stroke-width="${f(S.lw * 0.8)}" stroke-dasharray="4 3"/>`;
    ann += `<rect x="${f(X(cU) - sq)}" y="${f(Y(p.unknownA) - sq)}" width="${f(sq * 2)}" height="${f(sq * 2)}" fill="#fff" stroke="${S.acc}" stroke-width="${f(S.lw)}"/>`;
    ann += text(X(cU) + fs * 0.6, Y(p.unknownA) + fs * 1.1, 'unknown', {fs: fs * 0.82, c: S.acc, halo: true, id: 'unk'}); }
  if (p.eq) { const fmt = v => Math.abs(v) < 1e-5 ? '0' : Math.abs(v) < 1e4 ? (+v.toPrecision(4)).toString() : sci(v, 3);
    const eq = `y = ${fmt(ft.m)}x ${ft.b < 0 ? '−' : '+'} ${fmt(Math.abs(ft.b))}`.replace(/ \+ 0$/, '');
    ann += text(fr.L + fs * 0.6, fr.T + fs * 1.1, p.r2 ? [eq, `R² = ${ft.r2.toFixed(4)}`] : eq, {fs: fs * 0.88, halo: true, id: 'eq'}); }
  const eps = ft.m / p.b / U[p.unit];
  const facts = [`Best-fit line: A = ${(+ft.m.toPrecision(4))}·c ${ft.b < 0 ? '−' : '+'} ${Math.abs(+ft.b.toPrecision(3))} (R² = ${ft.r2.toFixed(4)})`, `Slope = εb, so ε = ${sci(eps, 3)} M⁻¹ cm⁻¹ for b = ${p.b} cm (set: ${sci(p.eps, 3)})`];
  if (cU !== null) facts.push(`Unknown: A = ${p.unknownA} gives c = ${(+cU.toPrecision(3))} ${p.unit}`);
  facts.push(...cs.map((c, i) => `Standard ${c} ${p.unit}: A = ${As[i].toFixed(3)}`));
  return {body: b + ann + fr.over, facts, key: cU !== null ? `unknown c = ${(+cU.toPrecision(3))} ${p.unit}` : `slope = ${(+ft.m.toPrecision(4))}`};
}
CF.register({
  render: beerRender, id: 'beer', label: "Beer's law", group: 'Graphs',
  defaults: {species: 'CuSO4', lambda: 635, eps: 2.8, b: 1.0, unit: 'M', stds: '0.05, 0.10, 0.15, 0.20, 0.25', noise: 0.006, seed: 5, origin: false, line: true, eq: true, r2: true, unknownA: 0.42, showUnk: true, xmax: 0, ymax: 0},
  note: 'Absorbance of each standard is A = εbc plus optional random scatter. The best-fit line, its equation and R² come from the points, and the unknown is read off the line.',
  controls: p => FS('Solution', ctl('fig', 'species', 'Absorbing species', 'text', p) + ctl('fig', 'lambda', 'Wavelength (nm, blank to hide)', 'num', p, {min: 0}) + ctl('fig', 'eps', 'Molar absorptivity ε (M⁻¹ cm⁻¹)', 'num', p, {step: 'any', min: 0}) + ctl('fig', 'b', 'Path length b (cm)', 'num', p, {step: 'any', min: 0}))
    + FS('Standards', ctl('fig', 'stds', 'Concentrations of the standards', 'text', p, {wide: true}) + ctl('fig', 'unit', 'Concentration unit', 'sel', p, {opts: [['M', 'M'], ['mM', 'mM'], ['µM', 'µM']]}) + ctl('fig', 'noise', 'Scatter in absorbance (±)', 'num', p, {step: 0.001, min: 0}) + ctl('fig', 'seed', 'Scatter pattern (any number)', 'num', p, {step: 1}))
    + FS('Line and unknown', ctl('fig', 'line', 'Best-fit line', 'chk', p) + ctl('fig', 'origin', 'Force the line through zero', 'chk', p) + ctl('fig', 'eq', 'Show the equation', 'chk', p) + ctl('fig', 'r2', 'Show R²', 'chk', p) + ctl('fig', 'unknownA', 'Absorbance of the unknown (0 = none)', 'num', p, {step: 0.01, min: 0}) + ctl('fig', 'showUnk', 'Mark the unknown on the graph', 'chk', p))
    + FS('Axes', ctl('fig', 'xmax', 'Concentration axis max (0 = auto)', 'num', p, {step: 'any', min: 0}) + ctl('fig', 'ymax', 'Absorbance axis max (0 = auto)', 'num', p, {step: 'any', min: 0})),
  varyDefaults: {vEps: true, vUnk: true, vSeed: true},
  varyControls: o => ctl('vt', 'vEps', 'Vary ε', 'chk', o) + ctl('vt', 'vUnk', 'Vary the unknown', 'chk', o) + ctl('vt', 'vSeed', 'New scatter for each form', 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base};
    if (o.vEps) p.eps = +(base.eps * (0.7 + r() * 0.6)).toPrecision(2);
    const {cs} = data(base); const top = Math.max(...cs) * p.eps * p.b * U[p.unit];
    if (o.vUnk) p.unknownA = +(top * (0.25 + r() * 0.6)).toFixed(3);
    if (o.vSeed) p.seed = Math.floor(r() * 1e6); return p; }),
  fileName: () => 'beers-law-calibration',
  test: {fit}
});

/* ---------- absorbance spectra ---------- */
const SPEC = {
  dyes: 'Yellow 5, 427 1 45\nRed 40, 504 1 50\nBlue 1, 630 1 40; 410 0.12 30',
  kmno4: 'KMnO4, 526 0.95 20; 546 0.85 16; 507 0.7 16; 566 0.35 14',
  cuso4: 'CuSO4, 810 1 140',
  blue: 'Blue 1, 630 1 40; 410 0.12 30'
};
function parseS(s) { return String(s).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(','); const name = i < 0 ? l : l.slice(0, i).trim();
  const peaks = (i < 0 ? '' : l.slice(i + 1)).split(';').map(q => q.trim().split(/\s+/).map(Number)).filter(q => q.length >= 1 && isFinite(q[0])).map(q => ({c: q[0], h: isFinite(q[1]) ? q[1] : 1, w: isFinite(q[2]) ? q[2] : 40}));
  return {name, peaks}; }).slice(0, 6); }
const absAt = (sp, x, k) => k * sp.peaks.reduce((s, q) => s + q.h * Math.exp(-0.5 * ((x - q.c) / (q.w / 2.355)) ** 2), 0);
function lamColor(l) { // approximate visible color for a wavelength
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = -(l - 440) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = -(l - 510) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = -(l - 645) / 65; } else r = 1;
  const fde = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1;
  const c = v => Math.round(255 * Math.max(0, Math.min(1, v * fde)) ** 0.8).toString(16).padStart(2, '0'); return '#' + c(r) + c(g) + c(b);
}
function specRender(p, S, W, H, cm) {
  const sp = parseS(p.spectra); const fs = S.fs; const x0 = +p.x0, x1 = +p.x1;
  const N = 300, xs = Array.from({length: N + 1}, (_, i) => x0 + (x1 - x0) * i / N);
  const peakOf = s => { let best = -1, bx = x0; xs.forEach(x => { const a = absAt(s, x, 1); if (a > best) { best = a; bx = x; } }); return [bx, best]; };
  const k = sp.map(s => p.norm ? 1 / (peakOf(s)[1] || 1) : 1);
  const ymax = p.ymax > 0 ? +p.ymax : niceCeil(Math.max(...sp.map((s, i) => peakOf(s)[1] * k[i])) * 1.12);
  const title = CF.titleOf(cm, sp.length === 1 ? `Absorbance spectrum of ${sp[0].name}` : 'Absorbance spectra');
  const bar = p.bar && S.mode === 'color';
  const fr = CF.frame(S, W, H, {x0, x1, y0: 0, y1: ymax, title, xl: cm.xl || 'Wavelength (nm)', yl: cm.yl || 'Absorbance', noYl: !p.yVals, yt: p.yVals ? undefined : [], yw: p.yVals ? 4.6 : 2.6});
  const {X, Y} = fr; let b = fr.under, ann = '', leg = [];
  if (bar) { const g = 'specgrad'; const stops = Array.from({length: 21}, (_, i) => { const l = x0 + (x1 - x0) * i / 20; return `<stop offset="${i * 5}%" stop-color="${l < 380 || l > 780 ? '#fff' : lamColor(l)}"/>`; }).join('');
    b += `<defs><linearGradient id="${g}">${stops}</linearGradient></defs><rect x="${f(fr.L)}" y="${f(fr.T + fr.ph - fs * 0.7)}" width="${f(fr.pw)}" height="${f(fs * 0.7)}" fill="url(#${g})" opacity="0.85"/>`; }
  sp.forEach((s, i) => { const st = CF.series(S, i, S.curve);
    b += `<path d="${xs.map((x, j) => (j ? 'L' : 'M') + f(X(x)) + ',' + f(Y(absAt(s, x, k[i])))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.6)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    leg.push({name: s.name, c: st.c, dash: st.dash});
    const [lx, ly] = peakOf(s);
    if (p.lmax) { ann += `<line x1="${f(X(lx))}" y1="${f(Y(ly * k[i]))}" x2="${f(X(lx))}" y2="${f(Y(0))}" stroke="${st.c}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="3 2"/>`;
      ann += text(X(lx), Y(ly * k[i]) - fs * 0.5, `λ_{max} = ${Math.round(lx)} nm`, {fs: fs * 0.8, a: 'middle', c: st.c, rich: true, halo: true, id: 'lm' + i}); }
    else if (p.labels === 'curve') ann += text(X(lx), Y(ly * k[i]) - fs * 0.5, s.name, {fs: fs * 0.85, a: 'middle', c: st.c, rich: 'auto', halo: true, id: 'cl' + i});
  });
  if (p.labels === 'legend' && sp.length > 1) ann += CF.legend(S, fr, leg, 'right', 'legend');
  const comp = l => { const pairs = [[400, 435, 'violet', 'yellow-green'], [435, 480, 'blue', 'yellow'], [480, 500, 'blue-green', 'orange'], [500, 560, 'green', 'red-violet'], [560, 580, 'yellow-green', 'violet'], [580, 595, 'yellow', 'blue'], [595, 650, 'orange', 'blue-green'], [650, 780, 'red', 'blue-green']];
    const q = pairs.find(r => l >= r[0] && l < r[1]); return q ? `absorbs ${q[2]} light, so it looks ${q[3]}` : 'absorbs outside the visible range'; };
  const facts = sp.map(s => { const [lx] = peakOf(s); return `${s.name}: λmax = ${Math.round(lx)} nm; ${comp(lx)}`; });
  facts.push('For Beer\'s law work, measure at λmax, where absorbance is most sensitive to concentration');
  return {body: b + ann + fr.over, facts, key: facts.slice(0, -1).join('; ')};
}
CF.register({
  render: specRender, id: 'spectrum', label: 'Absorbance spectrum', group: 'Graphs',
  defaults: {preset: 'blue', spectra: SPEC.blue, x0: 380, x1: 750, ymax: 0, norm: false, yVals: true, lmax: true, labels: 'curve', bar: true},
  note: 'Each spectrum is a sum of smooth peaks. One substance per line: name, then peaks as "center height width" separated by semicolons, such as Blue 1, 630 1 40; 410 0.12 30.',
  controls: p => FS('Spectra', ctl('fig', 'preset', 'Start from', 'sel', p, {opts: [['blue', 'Blue dye'], ['dyes', 'Three food dyes'], ['kmno4', 'Potassium permanganate'], ['cuso4', 'Copper(II) sulfate'], ['custom', 'My own']]}) + ctl('fig', 'spectra', 'Substances (name, then peaks: center height width; ...)', 'area', p, {rows: 4}) + ctl('fig', 'norm', 'Scale every peak to the same height', 'chk', p))
    + FS('Axes', ctl('fig', 'x0', 'Shortest wavelength (nm)', 'num', p) + ctl('fig', 'x1', 'Longest wavelength (nm)', 'num', p) + ctl('fig', 'ymax', 'Absorbance axis max (0 = auto)', 'num', p, {step: 'any', min: 0}) + ctl('fig', 'yVals', 'Numbers on the absorbance axis', 'chk', p) + ctl('fig', 'bar', 'Visible color strip along the bottom (color mode)', 'chk', p))
    + FS('Labels', ctl('fig', 'lmax', 'Mark λmax', 'chk', p) + ctl('fig', 'labels', 'Name the curves with', 'sel', p, {opts: [['curve', 'Labels on the curves'], ['legend', 'A legend'], ['none', 'Nothing']]})),
  redrawOn: ['preset'],
  onChange: (k, p) => { if (k === 'preset' && SPEC[p.preset]) p.spectra = SPEC[p.preset]; },
  varyDefaults: {vShift: true},
  varyControls: o => ctl('vt', 'vShift', 'Shift the peaks (made-up dyes)', 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vShift) { const sp = parseS(base.spectra); const d = Math.round((r() * 2 - 1) * 60);
    p.spectra = sp.map((s, j) => `Dye ${'ABCDEF'[j]}, ` + s.peaks.map(q => `${q.c + d} ${q.h} ${q.w}`).join('; ')).join('\n'); p.preset = 'custom'; } return p; }),
  fileName: () => 'absorbance-spectrum',
  test: {parseS, absAt}
});
})();

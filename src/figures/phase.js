/* Phase diagrams (schematic, AP style) and vapor pressure curves. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil} = CF;
const R = 8.314;
/* ---------- phase diagram ---------- */
const SUB = {
  water: {name: 'Water', tpT: 0.01, tpP: 0.00604, cpT: 374, cpP: 218, neg: true, unitP: 'atm'},
  co2: {name: 'Carbon dioxide', tpT: -56.6, tpP: 5.11, cpT: 31.0, cpP: 72.9, neg: false, unitP: 'atm'},
  generic: {name: 'Substance X', tpT: -20, tpP: 0.5, cpT: 150, cpP: 40, neg: false, unitP: 'atm'}
};
const subNames = {water: CF.t('Water'), co2: CF.t('Carbon dioxide'), generic: CF.t('Substance X')};
const pressureUnits = {atm: CF.t('atm'), kPa: CF.t('kPa'), mmHg: CF.t('mmHg'), torr: CF.t('torr')};
const pressureOpts = keys => keys.map(k => [k, pressureUnits[k]]);
// schematic geometry in unit square: piecewise maps from real T, P to x, y
function geom(p) {
  const xTP = 0.36, yTP = 0.3, xCP = 0.84, yCP = 0.8;
  const lp = Math.log10, pT = +p.tpP, pC = +p.cpP, tT = +p.tpT, tC = +p.cpT;
  const yOf = P => P >= pT ? yTP + (yCP - yTP) * (lp(P) - lp(pT)) / (lp(pC) - lp(pT)) : Math.max(0.02, yTP - 0.1 * (lp(pT) - lp(P)));
  const xOf = T => T >= tT ? xTP + (xCP - xTP) * (T - tT) / (tC - tT) : xTP - (xTP - 0.04) * (tT - T) / Math.max(1, (tC - tT) * 0.75);
  const vap = x => yTP + (yCP - yTP) * Math.pow((x - xTP) / (xCP - xTP), 1.7); // x in [xTP, xCP]
  const sub = x => 0.03 + (yTP - 0.03) * Math.pow(Math.max(0, (x - 0.04) / (xTP - 0.04)), 2.2); // x in [0.04, xTP]
  const fus = y => xTP + (p.neg ? -0.07 : 0.08) * (y - yTP) / (1 - yTP); // x on the solid-liquid line at height y
  return {xTP, yTP, xCP, yCP, yOf, xOf, vap, sub, fus};
}
const solve = (fn, lo, hi, y) => { for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (fn(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
function phaseRender(p, S, W, H, cm) {
  const G = geom(p), fs = S.fs, nums = p.values;
  const title = CF.titleOf(cm, p.subName ? CF.t`Phase diagram of ${p.subName.toLowerCase()}` : CF.t('Phase diagram'));
  const unit = pressureUnits[p.unitP] || p.unitP;
  const fr = CF.frame(S, W, H, {x0: 0, x1: 1, y0: 0, y1: 1, xt: [], yt: [], title, xl: cm.xl || (nums ? CF.t('Temperature (°C)') : CF.t('Temperature')), yl: cm.yl || (nums ? CF.t`Pressure (${unit})` : CF.t('Pressure')), yw: nums ? 4.6 : 2.6});
  const {X, Y} = fr; let b = fr.under, ann = '';
  const P = pts => pts.map((q, i) => (i ? 'L' : 'M') + f(X(q[0])) + ',' + f(Y(q[1]))).join('');
  const N = 60, lw = S.lw * 1.6;
  const subPts = Array.from({length: N + 1}, (_, i) => { const x = 0.04 + (G.xTP - 0.04) * i / N; return [x, G.sub(x)]; });
  const vapPts = Array.from({length: N + 1}, (_, i) => { const x = G.xTP + (G.xCP - G.xTP) * i / N; return [x, G.vap(x)]; });
  const fusPts = [[G.xTP, G.yTP], [G.fus(1), 1]];
  // region shading
  if (p.shade && S.mode !== 'bw') {
    const sol = P([[0, 0], ...subPts, ...fusPts, [0, 1]]) + 'Z';
    const liq = P([...fusPts.slice().reverse(), ...vapPts, [G.xCP, 1]]) + 'Z';
    const gas = P([[0, 0], ...subPts, ...vapPts, [1, G.yCP], [1, 0]]) + 'Z';
    const cs = S.mode === 'color' ? ['#dfe9f7', '#e3f1e3', '#fbeee0'] : ['#e4e4e4', '#efefef', '#f8f8f8'];
    b += `<path d="${sol}" fill="${cs[0]}"/><path d="${liq}" fill="${cs[1]}"/><path d="${gas}" fill="${cs[2]}"/>`;
  }
  b += `<path d="${P(subPts)}" fill="none" stroke="${S.curve}" stroke-width="${f(lw)}"/><path d="${P(vapPts)}" fill="none" stroke="${S.curve}" stroke-width="${f(lw)}"/><path d="${P(fusPts)}" fill="none" stroke="${S.curve}" stroke-width="${f(lw)}"/>`;
  // regions
  if (p.regions) {
    ann += text(X(G.fus(0.75) - 0.18), Y(0.72), CF.t('Solid'), {fs: fs * 1.05, a: 'middle', b: true, id: 'rS'});
    ann += text(X((G.fus(0.75) + G.xCP) / 2 + 0.02), Y(0.88), CF.t('Liquid'), {fs: fs * 1.05, a: 'middle', b: true, id: 'rL'});
    ann += text(X(0.7), Y(0.12), CF.t('Gas'), {fs: fs * 1.05, a: 'middle', b: true, id: 'rG'});
    if (p.scf) ann += text(X(0.93), Y(0.92), CF.t('Supercritical\nfluid').split('\n'), {fs: fs * 0.8, a: 'middle', i: true, id: 'rSC'});
  }
  const dot = (x, y) => `<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="${f(fs * 0.3)}" fill="#000"/>`;
  const guide = (x, y, lx, ly) => `<path d="M${f(X(0))},${f(Y(y))} H${f(X(x))} V${f(Y(0))}" fill="none" stroke="${S.mute}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="3 3"/>`
    + (nums && lx !== '' ? text(X(x), Y(0) + fs * 1.3, lx, {fs: fs * 0.82, a: 'middle', id: 'tx' + Math.round(x * 1000)}) : '')
    + (nums && ly !== '' ? text(X(0) - fs * 0.4, Y(y) + fs * 0.3, ly, {fs: fs * 0.82, a: 'end', id: 'ty' + Math.round(y * 1000)}) : '');
  const fmtP = v => v < 0.1 ? v.toPrecision(2) : v < 10 ? +v.toPrecision(3) + '' : f(v, 0);
  if (p.tp) { ann += dot(G.xTP, G.yTP) + (p.guides ? guide(G.xTP, G.yTP, `${p.tpT}`, fmtP(+p.tpP)) : ''); ann += text(X(G.xTP) + fs * 0.6, Y(G.yTP) + fs * 1.1, p.letters ? 'T' : CF.t('Triple point'), {fs: fs * 0.85, halo: true, id: 'lTP'}); }
  if (p.cp) { ann += dot(G.xCP, G.yCP) + (p.guides ? guide(G.xCP, G.yCP, `${p.cpT}`, fmtP(+p.cpP)) : ''); ann += text(X(G.xCP) + fs * 0.5, Y(G.yCP) + fs * 1.2, p.letters ? 'C' : CF.t('Critical point||phase label').split('\n'), {fs: fs * 0.85, halo: true, id: 'lCP'}); }
  // 1 atm line and normal transition points
  const facts = [];
  if (p.atm) {
    const one = p.unitP === 'atm' ? 1 : p.unitP === 'kPa' ? 101.3 : 760; const y1 = G.yOf(one);
    ann += `<line x1="${f(X(0))}" y1="${f(Y(y1))}" x2="${f(X(1))}" y2="${f(Y(y1))}" stroke="${S.acc}" stroke-width="${f(S.lw * 0.8)}" stroke-dasharray="6 3"/>`;
    if (nums) ann += text(X(0) - fs * 0.4, Y(y1) + fs * 0.3, `${one}`, {fs: fs * 0.82, a: 'end', c: S.acc, id: 'ty1'});
    if (y1 > G.yTP) { const xm = G.fus(y1), xb = solve(G.vap, G.xTP, G.xCP, y1);
      ann += dot(xm, y1) + dot(xb, y1);
      if (p.normal) { ann += text(X(xm) - fs * 0.4, Y(y1) - fs * 0.5, p.letters ? 'M' : CF.t('Normal melting point'), {fs: fs * 0.78, a: 'end', halo: true, id: 'lMP'}); ann += text(X(xb) + fs * 0.4, Y(y1) + fs * 1.1, p.letters ? 'B' : CF.t('Normal boiling point'), {fs: fs * 0.78, halo: true, id: 'lBP'}); }
      facts.push(CF.t('At 1 atm the substance melts, then boils, as temperature rises'));
    } else { const xs = solve(G.sub, 0.04, G.xTP, y1); ann += dot(xs, y1);
      if (p.normal) ann += text(X(xs) - fs * 0.4, Y(y1) - fs * 0.5, p.letters ? 'S' : CF.t('Normal sublimation point'), {fs: fs * 0.78, a: 'end', halo: true, id: 'lSP'});
      facts.push(CF.t('Triple point is above 1 atm, so at 1 atm the solid sublimes (no liquid)')); }
  }
  // optional constant-pressure arrow (heating path)
  if (p.path) { const y = G.yOf(+p.pathP), x0 = 0.08, x1 = 0.95;
    ann += CF.arrow(X(x0), Y(y), X(x1), Y(y), {c: S.acc, w: S.lw * 1.3}); }
  facts.unshift(CF.t`${p.subName || CF.t('Substance')}: triple point ${p.tpT} °C, ${fmtP(+p.tpP)} ${unit}; critical point ${p.cpT} °C, ${fmtP(+p.cpP)} ${unit}`);
  facts.push(p.neg ? CF.t('Solid–liquid line slopes left: the solid is less dense than the liquid (more pressure melts it)') : CF.t('Solid–liquid line slopes right: the solid is denser than the liquid'));
  facts.push(CF.t('Diagram is schematic (not to scale), as on AP exams'));
  return {body: b + ann + fr.over, facts, key: facts[0]};
}
const subOpts = [['water', subNames.water], ['co2', subNames.co2], ['generic', CF.t('Substance X (made up)')], ['custom', CF.t('My own values')]];
CF.register({
  render: phaseRender, id: 'phase', label: CF.t('Phase diagram'), group: 'Graphs',
  defaults: {sub: 'water', subName: 'Water', tpT: 0.01, tpP: 0.00604, cpT: 374, cpP: 218, neg: true, unitP: 'atm', values: true, guides: true, regions: true, scf: false, tp: true, cp: true, atm: true, normal: true, letters: false, shade: true, path: false, pathP: 1},
  prose: {subName: p => subNames[Object.keys(SUB).find(k => SUB[k].name === p.subName)] || p.subName},
  note: CF.t('Schematic phase diagram drawn the way AP exams show them: not to scale, with the real triple point, critical point and 1 atm values on the axes. Turn on letters for "identify the point" questions.'),
  controls: p => FS(CF.t('Substance'), ctl('fig', 'sub', CF.t('Substance'), 'sel', p, {opts: subOpts}) + ctl('fig', 'subName', CF.t('Name'), 'text', p) + ctl('fig', 'tpT', CF.t('Triple point T (°C)'), 'num', p, {step: 'any'}) + ctl('fig', 'tpP', CF.t('Triple point P'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'cpT', CF.t('Critical point T (°C)'), 'num', p, {step: 'any'}) + ctl('fig', 'cpP', CF.t('Critical point P'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'unitP', CF.t('Pressure unit'), 'sel', p, {opts: pressureOpts(['atm', 'kPa', 'mmHg'])}) + ctl('fig', 'neg', CF.t('Solid–liquid line slopes left (like water)'), 'chk', p))
    + FS(CF.t('Labels'), ctl('fig', 'regions', CF.t('Name the regions'), 'chk', p) + ctl('fig', 'scf', CF.t('Label the supercritical fluid'), 'chk', p) + ctl('fig', 'tp', CF.t('Mark the triple point'), 'chk', p) + ctl('fig', 'cp', CF.t('Mark the critical point'), 'chk', p) + ctl('fig', 'atm', CF.t('Draw the 1 atm line'), 'chk', p) + ctl('fig', 'normal', CF.t('Label normal melting and boiling points'), 'chk', p) + ctl('fig', 'letters', CF.t('Use letters instead of names'), 'chk', p) + ctl('fig', 'values', CF.t('Show values on the axes'), 'chk', p) + ctl('fig', 'guides', CF.t('Dashed lines to the axes'), 'chk', p) + ctl('fig', 'shade', CF.t('Shade the regions'), 'chk', p))
    + FS(CF.t('Heating path'), ctl('fig', 'path', CF.t('Arrow at constant pressure'), 'chk', p) + (p.path ? ctl('fig', 'pathP', CF.t('Pressure of the arrow'), 'num', p, {step: 'any', min: 0}) : '')),
  redrawOn: ['sub', 'path'],
  onChange: (k, p) => { if (k === 'sub' && SUB[p.sub]) { const s = SUB[p.sub]; Object.assign(p, {subName: s.name, tpT: s.tpT, tpP: s.tpP, cpT: s.cpT, cpP: s.cpP, neg: s.neg, unitP: s.unitP}); } },
  varyDefaults: {vSub: true, vLetters: false},
  varyControls: o => ctl('vt', 'vSub', CF.t('Rotate water, carbon dioxide and Substance X'), 'chk', o) + ctl('vt', 'vLetters', CF.t('Use letters for points'), 'chk', o),
  vary: (base, o, r, n) => { const order = CF.shuffle(r, ['water', 'co2', 'generic']); return Array.from({length: n}, (_, i) => { const p = {...base};
    if (o.vSub) { const s = SUB[order[i % 3]]; Object.assign(p, {sub: order[i % 3], subName: s.name, tpT: s.tpT, tpP: s.tpP, cpT: s.cpT, cpP: s.cpP, neg: s.neg, unitP: s.unitP}); }
    if (o.vLetters) p.letters = true; return p; }); },
  fileName: p => 'phase-diagram-' + (p.subName || 'substance').toLowerCase().replace(/\W+/g, '-'),
  test: {geom}
});

/* ---------- vapor pressure curves ---------- */
const LIQ = {
  'Diethyl ether': [26.5, 34.6], Acetone: [29.1, 56.1], Methanol: [35.2, 64.7], Ethanol: [38.6, 78.4], Water: [40.7, 100.0], Hexane: [28.9, 68.7], 'Ethylene glycol': [53.2, 197.3]
};
// Antoine constants (mmHg, °C) for built-in liquids, so curves match measured data
const ANT = {'diethyl ether': [6.92032, 1064.07, 228.8], acetone: [7.02447, 1161.0, 224.0], methanol: [8.08097, 1582.271, 239.726], ethanol: [8.20417, 1642.89, 230.3], water: [8.07131, 1730.63, 233.426], hexane: [6.87601, 1171.17, 224.41], 'ethylene glycol': [8.0908, 2088.9, 203.5]};
const vp = (dH, bp, Tc) => Math.exp(-dH * 1000 / R * (1 / (Tc + 273.15) - 1 / (bp + 273.15))); // atm
const vpL = (l, Tc, ant) => { const a = ant && ANT[l.name.toLowerCase()]; return a ? Math.pow(10, a[0] - a[1] / (a[2] + Tc)) / 760 : vp(l.dH, l.bp, Tc); };
function parseL(s) { return String(s).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const a = l.split(',').map(x => x.trim()); return {name: a[0], dH: +a[1] || 40, bp: +a[2] || 100}; }).slice(0, 6); }
const UNIT = {atm: [1, 'atm'], mmHg: [760, 'mmHg'], torr: [760, 'torr'], kPa: [101.325, 'kPa']};
const liquidNames = {'Diethyl ether': CF.t('Diethyl ether'), Acetone: CF.t('Acetone'), Methanol: CF.t('Methanol'), Ethanol: CF.t('Ethanol'), Water: CF.t('Water'), Hexane: CF.t('Hexane'), 'Ethylene glycol': CF.t('Ethylene glycol')};
const liquidName = name => {
  const label = /^Liquid ([A-F])$/.exec(name);
  return label ? CF.t`Liquid ${label[1]}` : Object.hasOwn(liquidNames, name) ? liquidNames[name] : name;
};
function vpRender(p, S, W, H, cm) {
  const L = parseL(p.liquids); const [k, originalUnit] = UNIT[p.unit]; const un = pressureUnits[p.unit] || originalUnit; const fs = S.fs;
  const lin = p.plot === 'cc';
  const t0 = +p.t0, t1 = p.t1 > t0 ? +p.t1 : 110;
  const N = 200, ts = Array.from({length: N + 1}, (_, i) => t0 + (t1 - t0) * i / N);
  let fr, X, Y, b, ann = '', leg = [];
  const title = CF.titleOf(cm, lin ? CF.t('ln P vs 1/T (Clausius–Clapeyron)') : CF.t('Vapor pressure curves'));
  if (!lin) {
    const pmax = p.pmax > 0 ? +p.pmax : niceCeil(k * 1.4);
    fr = CF.frame(S, W, H, {x0: t0, x1: t1, y0: 0, y1: pmax, title, xl: cm.xl || CF.t('Temperature (°C)'), yl: cm.yl || CF.t`Vapor pressure (${un})`});
    ({X, Y} = fr); b = fr.under;
    if (p.atmLine) { b += `<line x1="${f(fr.L)}" y1="${f(Y(k))}" x2="${f(fr.L + fr.pw)}" y2="${f(Y(k))}" stroke="${S.acc}" stroke-width="${f(S.lw * 0.8)}" stroke-dasharray="6 3"/>`;
      ann += text(fr.L + fs * 0.4, Y(k) - fs * 0.4, `${k} ${un}`, {fs: fs * 0.8, c: S.acc, halo: true, id: 'atm'}); }
    b += `<clipPath id="vpc"><rect x="${f(fr.L)}" y="${f(fr.T)}" width="${f(fr.pw)}" height="${f(fr.ph)}"/></clipPath>`;
    L.forEach((l, i) => { const st = CF.series(S, i, S.curve);
      b += `<path clip-path="url(#vpc)" d="${ts.map((t, j) => (j ? 'L' : 'M') + f(X(t)) + ',' + f(Y(Math.min(vpL(l, t, p.ant) * k, pmax * 1.5)))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.6)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      leg.push({name: liquidName(l.name), c: st.c, dash: st.dash});
      if (p.bpMarks && l.bp >= t0 && l.bp <= t1 && k <= pmax) ann += `<path d="M${f(X(l.bp))},${f(Y(k))} V${f(Y(0))}" stroke="${st.c}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="2 2" fill="none"/>` + `<circle cx="${f(X(l.bp))}" cy="${f(Y(k))}" r="${f(fs * 0.25)}" fill="${st.c}"/>`;
      if (p.labels === 'curve') { let tl = t1; for (const t of ts) if (vpL(l, t, p.ant) * k > pmax * 0.92) { tl = t; break; } ann += text(X(tl) - fs * 0.3, Y(Math.min(vpL(l, tl, p.ant) * k, pmax * 0.92)) , liquidName(l.name), {fs: fs * 0.82, a: 'end', c: st.c, rich: 'auto', halo: true, id: 'cl' + i}); }
    });
  } else {
    const inv = ts.map(t => 1000 / (t + 273.15)); const xa = Math.min(...inv), xb = Math.max(...inv);
    const lns = L.flatMap(l => ts.map(t => Math.log(vpL(l, t, p.ant) * k))); const ya = Math.min(...lns), yb = Math.max(...lns);
    fr = CF.frame(S, W, H, {x0: xa, x1: xb, y0: Math.floor(ya), y1: Math.ceil(yb), title, xl: cm.xl || '1/T (×10^{-3} K^{-1})', yl: cm.yl || CF.t`ln P (P in ${un})`});
    ({X, Y} = fr); b = fr.under;
    L.forEach((l, i) => { const st = CF.series(S, i, S.curve);
      b += `<path d="${ts.map((t, j) => (j ? 'L' : 'M') + f(X(1000 / (t + 273.15))) + ',' + f(Y(Math.log(vpL(l, t, p.ant) * k)))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.6)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      leg.push({name: `${liquidName(l.name)}${p.slopes ? CF.t` (slope = −${f(l.dH * 1000 / R / 1000, 2)}×10³ K)` : ''}`, c: st.c, dash: st.dash}); });
  }
  if (p.labels === 'legend' || (lin && p.labels === 'curve')) ann += CF.legend(S, fr, leg, lin ? 'bl' : 'left', 'legend');
  const facts = L.map(l => CF.t`${liquidName(l.name)}: ΔHvap = ${l.dH} kJ/mol, normal boiling point ${l.bp} °C; vapor pressure at 25 °C = ${f(vpL(l, 25, p.ant) * k, k > 100 ? 0 : 3)} ${un}`);
  facts.push(CF.t('Weaker intermolecular forces: higher vapor pressure and lower boiling point'));
  const key = p.keyNote ? p.keyNote.replace(/(?:^|(?<=; ))Liquid ([A-F]) = ([^;]*)/g, (_, label, name) => CF.t`Liquid ${label} = ${liquidName(name)}`) : L.map(l => liquidName(l.name)).join(', ');
  return {body: b + ann + fr.over, facts, key};
}
const VP_DEF = 'Diethyl ether, 26.5, 34.6\nEthanol, 38.6, 78.4\nWater, 40.7, 100.0';
CF.register({
  render: vpRender, id: 'vapor', label: CF.t('Vapor pressure'), group: 'Graphs',
  defaults: {liquids: VP_DEF, unit: 'mmHg', t0: 0, t1: 110, pmax: 0, plot: 'pt', ant: true, atmLine: true, bpMarks: true, labels: 'curve', slopes: false},
  note: CF.t('Built-in liquids use measured vapor pressure data (Antoine equation). Other liquids use the Clausius–Clapeyron equation with their enthalpy of vaporization and normal boiling point. One liquid per line: name, ΔHvap (kJ/mol), normal boiling point (°C).'),
  controls: p => FS(CF.t('Liquids'), ctl('fig', 'liquids', CF.t('Liquids (name, ΔHvap in kJ/mol, boiling point in °C)'), 'area', p, {rows: 4, hint: CF.esc(CF.t`Built in: ${Object.entries(LIQ).map(([n, v]) => `${liquidName(n)} ${v[0]}, ${v[1]}`).join('; ')}`)})
    + ctl('fig', 'ant', CF.t('Use measured data (Antoine equation) for built-in liquids'), 'chk', p)) + FS(CF.t('Axes'), ctl('fig', 'plot', CF.t('Plot'), 'sel', p, {opts: [['pt', CF.t('Vapor pressure vs temperature')], ['cc', CF.t('ln P vs 1/T (straight lines)')]]}) + ctl('fig', 'unit', CF.t('Pressure unit'), 'sel', p, {opts: pressureOpts(['mmHg', 'torr', 'atm', 'kPa'])}) + ctl('fig', 't0', CF.t('Lowest temperature (°C)'), 'num', p) + ctl('fig', 't1', CF.t('Highest temperature (°C)'), 'num', p) + (p.plot === 'pt' ? ctl('fig', 'pmax', CF.t('Pressure axis max (0 = auto)'), 'num', p, {min: 0}) : ''))
    + FS(CF.t('Labels'), ctl('fig', 'labels', CF.t('Name the curves with'), 'sel', p, {opts: [['curve', CF.t('Labels on the curves')], ['legend', CF.t('A legend')], ['none', CF.t('Nothing')]]}) + (p.plot === 'pt' ? ctl('fig', 'atmLine', CF.t('Line at 1 atm'), 'chk', p) + ctl('fig', 'bpMarks', CF.t('Mark normal boiling points'), 'chk', p) : ctl('fig', 'slopes', CF.t('Show slopes (−ΔHvap/R) in the legend'), 'chk', p))),
  redrawOn: ['plot'],
  varyDefaults: {vPick: true, vHide: false},
  varyControls: o => ctl('vt', 'vPick', CF.t('Pick different liquids for each form'), 'chk', o) + ctl('vt', 'vHide', CF.t('Call them Liquid A, B, C'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; let L = parseL(base.liquids);
    if (o.vPick) L = CF.shuffle(r, Object.entries(LIQ)).slice(0, Math.max(2, L.length)).map(([name, v]) => ({name, dH: v[0], bp: v[1]})).sort((a, b) => a.bp - b.bp);
    if (o.vHide) { p.keyNote = L.map((l, i) => `Liquid ${'ABCDEF'[i]} = ${l.name}`).join('; '); L = L.map((l, i) => ({...l, name: 'Liquid ' + 'ABCDEF'[i]})); }
    p.liquids = L.map(l => `${l.name}, ${l.dH}, ${l.bp}`).join('\n'); return p; }),
  fileName: p => p.plot === 'cc' ? 'clausius-clapeyron' : 'vapor-pressure',
  test: {vp, vpL}
});
})();

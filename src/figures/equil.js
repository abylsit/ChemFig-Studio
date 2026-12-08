/* Thermodynamics and equilibrium graphs: ΔG vs T, concentration vs time with Le Chatelier disturbances, species distribution vs pH. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, niceCeil, sci} = CF;

/* ---------- ΔG vs T ---------- */
const CASES = {nn: [-92, -199, 'ΔH < 0, ΔS < 0'], np: [-100, 150, 'ΔH < 0, ΔS > 0'], pp: [120, 160, 'ΔH > 0, ΔS > 0'], pn: [90, -120, 'ΔH > 0, ΔS < 0']};
function gRender(p, S, W, H, cm) {
  const fs = S.fs, T1 = +p.tmax || 1500;
  const rx = p.all ? ['nn', 'np', 'pp', 'pn'].map((k, i) => ({dH: CASES[k][0], dS: CASES[k][1], name: p.caseLabels ? CASES[k][2] : CF.t`Reaction ${i + 1}`})) : [{dH: +p.dH, dS: +p.dS, name: p.name}];
  const g = (r, T) => r.dH - T * r.dS / 1000;
  const vals = rx.flatMap(r => [g(r, 0), g(r, T1)]); let y0 = Math.min(0, ...vals), y1 = Math.max(0, ...vals); const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const title = CF.titleOf(cm, rx.length > 1 ? CF.t('ΔG° vs temperature for four sign combinations') : p.name ? CF.t`ΔG° vs temperature for ${rx[0].name}` : CF.t('ΔG° vs temperature'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: T1, y0, y1, title, xl: cm.xl || CF.t('Temperature (K)'), yl: cm.yl || CF.t('ΔG° (kJ/mol)'), rp: rx.length > 1 ? 9.5 : 1.8});
  const {X, Y} = fr; let b = fr.under, ann = '', leg = [];
  if (p.shade) { const yy = Y(Math.min(0, y1)), yb = Y(y0);
    b += S.mode === 'color' ? `<rect x="${f(fr.L)}" y="${f(yy)}" width="${f(fr.pw)}" height="${f(yb - yy)}" fill="#e3f1e3"/>` : `${CF.hatchDef('gsp', 45, '#999', 6)}<rect x="${f(fr.L)}" y="${f(yy)}" width="${f(fr.pw)}" height="${f(yb - yy)}" fill="url(#gsp)"/>`;
    ann += text(fr.L + fr.pw - fs * 0.4, yb - fs * 0.5, CF.t('thermodynamically favorable (ΔG° < 0)'), {fs: fs * 0.8, a: 'end', i: true, halo: true, id: 'fav'}); }
  b += `<line x1="${f(fr.L)}" y1="${f(Y(0))}" x2="${f(fr.L + fr.pw)}" y2="${f(Y(0))}" stroke="#000" stroke-width="${f(S.lw * 0.8)}"/>`;
  const facts = [];
  rx.forEach((r, i) => { const st = CF.series(S, i, S.curve);
    b += `<line x1="${f(X(0))}" y1="${f(Y(g(r, 0)))}" x2="${f(X(T1))}" y2="${f(Y(g(r, T1)))}" stroke="${st.c}" stroke-width="${f(S.lw * 1.6)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    leg.push({name: r.name, c: st.c, dash: st.dash});
    const Tx = r.dS ? r.dH * 1000 / r.dS : -1;
    if (p.cross && Tx > 0 && Tx < T1) { ann += `<circle cx="${f(X(Tx))}" cy="${f(Y(0))}" r="${f(fs * 0.3)}" fill="${st.c}"/>`;
      ann += text(X(Tx) + fs * 0.5, Y(0) + (r.dS < 0 ? fs * 1.3 : -fs * 0.6), `T = ${f(Tx, 0)} K`, {fs: fs * 0.8, c: st.c, halo: true, id: 'tx' + i}); }
    const fav = r.dH < 0 && r.dS > 0 ? CF.t('favorable at all temperatures') : r.dH > 0 && r.dS < 0 ? CF.t('unfavorable at all temperatures') : r.dH < 0 ? CF.t`favorable below ${f(Tx, 0)} K` : CF.t`favorable above ${f(Tx, 0)} K`;
    facts.push(CF.t`${r.name}: ΔH° = ${r.dH} kJ/mol, ΔS° = ${r.dS} J/(mol·K); slope = −ΔS°, intercept = ΔH°; ${fav}`); });
  if (rx.length > 1) { const used = []; rx.forEach((r, i) => { let y = Y(g(r, T1)) + fs * 0.3; for (let k = 0; k < 8 && used.some(u => Math.abs(u - y) < fs * 1.05); k++) y += fs * 1.05 * (k % 2 ? -k : k); used.push(y);
    ann += text(fr.L + fr.pw + fs * 0.4, y, r.name, {fs: fs * 0.8, c: leg[i].c, id: 'end' + i}); }); }
  else if (p.legend) ann += CF.legend(S, fr, leg, 'left', 'legend');
  facts.push('ΔG° = ΔH° − TΔS°');
  return {body: b + ann + fr.over, facts, key: facts[0]};
}
CF.register({
  render: gRender, id: 'gibbs', label: CF.t('ΔG vs T'), group: 'Graphs',
  defaults: {name: 'N2 + 3H2 ⇌ 2NH3', dH: -92, dS: -199, tmax: 1000, all: false, caseLabels: true, shade: true, cross: true, legend: false},
  prose: {name: p => p.name === 'the reaction' ? CF.t('the reaction') : p.name},
  note: CF.t('Straight lines from ΔG° = ΔH° − TΔS° (treating ΔH° and ΔS° as constant). The line crosses zero at T = ΔH°/ΔS°.'),
  controls: p => FS(CF.t('Reaction'), ctl('fig', 'all', CF.t('Show all four sign combinations'), 'chk', p) + (p.all ? ctl('fig', 'caseLabels', CF.t('Label lines by their signs'), 'chk', p) : ctl('fig', 'name', CF.t('Reaction or label'), 'text', p, {wide: true}) + ctl('fig', 'dH', CF.t('ΔH° (kJ/mol)'), 'num', p, {step: 'any'}) + ctl('fig', 'dS', CF.t('ΔS° (J/mol·K)'), 'num', p, {step: 'any'}) + ctl('fig', 'legend', CF.t('Show a legend'), 'chk', p)) + ctl('fig', 'tmax', CF.t('Temperature axis max (K)'), 'num', p, {min: 100}))
    + FS(CF.t('Labels'), ctl('fig', 'shade', CF.t('Shade the favorable region'), 'chk', p) + ctl('fig', 'cross', CF.t('Mark where ΔG° = 0'), 'chk', p)),
  redrawOn: ['all'],
  varyDefaults: {vSigns: true},
  varyControls: o => ctl('vt', 'vSigns', CF.t('Different sign combination on each form'), 'chk', o),
  vary: (base, o, r, n) => { const ks = CF.shuffle(r, ['nn', 'np', 'pp', 'pn']); return Array.from({length: n}, (_, i) => { const p = {...base, all: false}; if (o.vSigns) { const c = CASES[ks[i % 4]]; p.dH = Math.round(c[0] * (0.7 + r() * 0.6)); p.dS = Math.round(c[1] * (0.7 + r() * 0.6)); p.name = 'the reaction'; } return p; }); },
  fileName: () => 'delta-g-vs-temperature'
});

/* ---------- concentration vs time with disturbances ---------- */
function parseSide(s) { return String(s).split(/[+,]/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(\d*)\s*(.+)$/); return {n: m[1] ? +m[1] : 1, sp: m[2].trim()}; }); }
function parseEvents(s) { return String(s).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const a = l.split(/[\s,]+/); return {t: +a[0], kind: (a[1] || '').toLowerCase(), sp: a[2], v: +a[a.length - 1]}; }).filter(e => isFinite(e.t)).sort((a, b) => a.t - b.t); }
function simulate(p) {
  const R = parseSide(p.reac), P = parseSide(p.prod), all = [...R, ...P];
  const c0 = String(p.init).split(/[,\s]+/).map(Number);
  let c = all.map((_, i) => isFinite(c0[i]) ? c0[i] : 0); let K = +p.K;
  const ev = parseEvents(p.events); const T = +p.tmax, N = 1200, dt = T / N, kf = +p.speed;
  const rate = (c, K) => { let fw = kf, bw = kf / K; R.forEach((s, i) => fw *= Math.pow(Math.max(c[i], 0), s.n)); P.forEach((s, j) => bw *= Math.pow(Math.max(c[R.length + j], 0), s.n)); return fw - bw; };
  const deriv = (c, K) => { const r = rate(c, K); return all.map((s, i) => (i < R.length ? -s.n : s.n) * r); };
  const out = [{t: 0, c: c.slice()}]; const marks = []; let ei = 0;
  for (let k = 1; k <= N; k++) { const t = k * dt;
    while (ei < ev.length && ev[ei].t <= t - dt / 2) { const e = ev[ei++]; const idx = all.findIndex(s => s.sp === e.sp);
      if ((e.kind === 'add' || e.kind === 'remove') && idx >= 0) c[idx] = Math.max(0, c[idx] + (e.kind === 'add' ? 1 : -1) * Math.abs(e.v));
      else if (e.kind === 'set' && idx >= 0) c[idx] = Math.max(0, e.v);
      else if (e.kind === 'volume') c = c.map(x => x / e.v);
      else if (e.kind === 'k') K = e.v;
      marks.push({t: e.t, e}); out.push({t: e.t, c: c.slice(), jump: true}); }
    // RK4 with sub-steps for stiffness
    const sub = 8, h = dt / sub; for (let q = 0; q < sub; q++) { const k1 = deriv(c, K), k2 = deriv(c.map((x, i) => x + h / 2 * k1[i]), K), k3 = deriv(c.map((x, i) => x + h / 2 * k2[i]), K), k4 = deriv(c.map((x, i) => x + h * k3[i]), K);
      c = c.map((x, i) => Math.max(0, x + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))); }
    out.push({t, c: c.slice()}); }
  return {all, R, P, out, marks, Kend: K};
}
function lcRender(p, S, W, H, cm) {
  const sim = simulate(p), fs = S.fs; const {all, out} = sim;
  const ymax = p.ymax > 0 ? +p.ymax : niceCeil(Math.max(...out.flatMap(o => o.c)) * 1.1);
  const title = CF.titleOf(cm, CF.t('Concentration vs time'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: +p.tmax, y0: 0, y1: ymax, title, xl: cm.xl || CF.t('Time'), yl: cm.yl || CF.t('Concentration (M)'), noXl: true, xt: [], noYl: !p.yVals, yt: p.yVals ? undefined : [], yw: p.yVals ? 4.6 : 2.6, rp: 4.2});
  const {X, Y} = fr; let b = fr.under, ann = '';
  sim.marks.forEach((m, i) => { b += `<line x1="${f(X(m.t))}" y1="${f(fr.T)}" x2="${f(X(m.t))}" y2="${f(fr.T + fr.ph)}" stroke="${S.mute}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="3 3"/>`;
    if (p.evLabels) { const e = m.e; const lab = e.kind === 'add' ? CF.t`${e.sp} added` : e.kind === 'remove' ? CF.t`${e.sp} removed` : e.kind === 'set' ? CF.t`${e.sp} changed` : e.kind === 'volume' ? (e.v < 1 ? CF.t('volume decreased') : CF.t('volume increased')) : e.kind === 'k' ? (p.kLabel || CF.t('temperature changed')) : '';
      ann += text(X(m.t) + fs * 0.3, fr.T + fs * (1 + 1.1 * (i % 2)), lab, {fs: fs * 0.78, rich: 'auto', halo: true, id: 'ev' + i}); } });
  const used = [];
  all.forEach((s, i) => { const st = CF.series(S, i, S.curve);
    const d = out.map((o, j) => (j && !o.jump ? 'L' : (j ? 'L' : 'M')) + f(X(o.t)) + ',' + f(Y(o.c[i]))).join('');
    b += `<path d="${d}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.5)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    let y = Y(out[out.length - 1].c[i]) + fs * 0.35; for (let k = 0; k < 8 && used.some(u => Math.abs(u - y) < fs * 1.05); k++) y += fs * 1.05 * (k % 2 ? -k : k);
    used.push(y); ann += text(fr.L + fr.pw + fs * 0.4, y, `[${s.sp}]`, {fs: fs * 0.88, c: st.c, rich: 'auto', id: 'lab' + i}); });
  const last = out[out.length - 1].c; const Q = (c) => { let num = 1, den = 1; sim.P.forEach((s, j) => num *= Math.pow(c[sim.R.length + j], s.n)); sim.R.forEach((s, i) => den *= Math.pow(c[i], s.n)); return num / den; };
  const facts = [`${sim.R.map(s => (s.n > 1 ? s.n : '') + s.sp).join(' + ')} ⇌ ${sim.P.map(s => (s.n > 1 ? s.n : '') + s.sp).join(' + ')}, K = ${sci(+p.K, 3)}`,
    ...sim.marks.map(m => { const e = m.e, v = Math.abs(e.v);
      const change = e.kind === 'volume' ? CF.t`volume × ${e.v}` : e.kind === 'k' ? CF.t`K becomes ${sci(e.v, 3)}` : e.kind === 'add' ? CF.t`add ${e.sp}  ${v} M` : e.kind === 'remove' ? CF.t`remove ${e.sp}  ${v} M` : e.kind === 'set' ? CF.t`set ${e.sp} to ${v} M` : `${e.kind} ${e.sp}  ${v} M`;
      return `t = ${e.t}: ${change}`; }),
    CF.t`Final: ${all.map((s, i) => `[${s.sp}] = ${last[i].toFixed(3)} M`).join(', ')}; Q = ${sci(Q(last), 3)} (K = ${sci(sim.Kend, 3)})`];
  return {body: b + ann + fr.over, facts, key: facts[facts.length - 1]};
}
CF.register({
  render: lcRender, id: 'lechatelier', label: CF.t('Equilibrium over time'), group: 'Graphs',
  defaults: {reac: 'N2 + 3H2', prod: '2NH3', K: 0.5, init: '1.0, 3.0, 0', tmax: 300, speed: 0.02, events: '100 add N2 0.5\n200 volume 0.5', evLabels: true, kLabel: 'temperature changed', ymax: 0, yVals: true},
  prose: {kLabel: CF.t('temperature changed')},
  note: CF.t('Concentrations come from integrating the rate laws until equilibrium. Disturbances, one per line: "100 add N2 0.5", "120 remove NH3 0.2", "150 set H2 2.0", "200 volume 0.5" (halves the volume), "250 K 0.1" (a temperature change sets a new K).'),
  controls: p => FS(CF.t('Reaction'), ctl('fig', 'reac', CF.t('Reactants'), 'text', p) + ctl('fig', 'prod', CF.t('Products'), 'text', p) + ctl('fig', 'K', CF.t('Equilibrium constant K'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'init', CF.t('Starting concentrations, in order (M)'), 'text', p, {wide: true}) + ctl('fig', 'speed', CF.t('Reaction speed (rate constant)'), 'num', p, {step: 'any', min: 0}))
    + FS(CF.t('Disturbances'), ctl('fig', 'events', CF.t('One per line: time, change, species, amount'), 'area', p, {rows: 3}) + ctl('fig', 'evLabels', CF.t('Label the disturbances'), 'chk', p) + ctl('fig', 'kLabel', CF.t('Label for a change in K'), 'text', p))
    + FS(CF.t('Axes'), ctl('fig', 'tmax', CF.t('Length of time axis'), 'num', p, {min: 1}) + ctl('fig', 'ymax', CF.t('Concentration axis max (0 = auto)'), 'num', p, {step: 'any', min: 0}) + ctl('fig', 'yVals', CF.t('Numbers on the concentration axis'), 'chk', p)),
  varyDefaults: {vEvent: true},
  varyControls: o => ctl('vt', 'vEvent', CF.t('Different disturbance on each form'), 'chk', o),
  vary: (base, o, r, n) => { const sp = [...parseSide(base.reac), ...parseSide(base.prod)].map(s => s.sp);
    const opts = CF.shuffle(r, [...sp.map(s => `add ${s} 0.5`), ...sp.map(s => `remove ${s} 0.3`), 'volume 0.5', 'volume 2']);
    return Array.from({length: n}, (_, i) => { const p = {...base}; if (o.vEvent) p.events = `${Math.round(+base.tmax / 2)} ${opts[i % opts.length]}`; return p; }); },
  fileName: () => 'equilibrium-disturbance',
  test: {simulate}
});

/* ---------- species distribution ---------- */
const ACIDS = {acetic: ['Acetic acid', 'CH3COOH, CH3COO^-', '4.74'], carbonic: ['Carbonic acid', 'H2CO3, HCO3^-, CO3^{2-}', '6.35, 10.33'], phosphoric: ['Phosphoric acid', 'H3PO4, H2PO4^-, HPO4^{2-}, PO4^{3-}', '2.15, 7.20, 12.35'], ammonium: ['Ammonium', 'NH4^+, NH3', '9.25'], hocl: ['Hypochlorous acid', 'HOCl, OCl^-', '7.46'], generic: ['Weak acid HA', 'HA, A^-', '5.00']};
const acidNames = {acetic: CF.t('Acetic acid'), carbonic: CF.t('Carbonic acid'), phosphoric: CF.t('Phosphoric acid'), ammonium: CF.t('Ammonium'), hocl: CF.t('Hypochlorous acid'), generic: CF.t('Weak acid HA')};
function fractions(pKas, pH) { const h = Math.pow(10, -pH), Ks = pKas.map(x => Math.pow(10, -x)); const n = Ks.length; const terms = [];
  for (let j = 0; j <= n; j++) { let t = Math.pow(h, n - j); for (let i = 0; i < j; i++) t *= Ks[i]; terms.push(t); } const s = terms.reduce((a, b) => a + b, 0); return terms.map(t => t / s); }
function spRender(p, S, W, H, cm) {
  const pKas = String(p.pKas).split(/[,\s]+/).map(Number).filter(isFinite).slice(0, 3).sort((a, b) => a - b); const names = String(p.species).split(',').map(s => s.trim());
  const fs = S.fs; const N = 280, xs = Array.from({length: N + 1}, (_, i) => 14 * i / N);
  const title = CF.titleOf(cm, p.acid ? CF.t`Species distribution for ${p.acid.toLowerCase()}` : CF.t('Species distribution'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: 14, y0: 0, y1: 1.05, title, xl: cm.xl || 'pH', yl: cm.yl || (p.pct ? CF.t('Percent of total (%)') : CF.t('Fraction of total')), xt: Array.from({length: 15}, (_, i) => ({v: i, l: i % 2 ? null : String(i)})).map(t => ({...t, l: t.l === null ? '' : t.l})),
    yt: [0, 0.2, 0.4, 0.6, 0.8, 1].map(v => ({v, l: p.pct ? String(Math.round(v * 100)) : v.toFixed(1)}))});
  const {X, Y} = fr; let b = fr.under, ann = '';
  if (p.pkaLines) pKas.forEach((k, i) => { b += `<line x1="${f(X(k))}" y1="${f(fr.T)}" x2="${f(X(k))}" y2="${f(Y(0))}" stroke="${S.mute}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="3 3"/>`;
    ann += text(X(k), fr.T - fs * 0.25, pKas.length > 1 ? `pK_{a${i + 1}} = ${k}` : `pK_a = ${k}`, {fs: fs * 0.78, a: 'middle', rich: true, halo: true, id: 'pk' + i}); });
  if (p.half) b += `<line x1="${f(fr.L)}" y1="${f(Y(0.5))}" x2="${f(fr.L + fr.pw)}" y2="${f(Y(0.5))}" stroke="${S.mute}" stroke-width="${f(S.lw * 0.5)}" stroke-dasharray="2 3"/>`;
  for (let j = 0; j <= pKas.length; j++) { const st = CF.series(S, j, S.curve);
    b += `<path d="${xs.map((x, i) => (i ? 'L' : 'M') + f(X(x)) + ',' + f(Y(fractions(pKas, x)[j]))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.6)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    // label at the curve's peak (or the plateau end for the first and last species)
    const xl = j === 0 ? Math.max(0.6, pKas[0] - 2.2) : j === pKas.length ? Math.min(13.4, pKas[pKas.length - 1] + 2.2) : (pKas[j - 1] + pKas[j]) / 2;
    ann += text(X(xl), Y(fractions(pKas, xl)[j]) - fs * 0.6, names[j] || CF.t`species ${j + 1}`, {fs: fs * 0.9, a: 'middle', c: st.c, rich: 'auto', halo: true, id: 'sp' + j}); }
  if (p.markPH) { const x = X(+p.pH); ann += `<line x1="${f(x)}" y1="${f(fr.T)}" x2="${f(x)}" y2="${f(Y(0))}" stroke="${S.acc}" stroke-width="${f(S.lw)}"/>` + text(x + fs * 0.3, Y(0.72), `pH ${p.pH}`, {fs: fs * 0.8, c: S.acc, halo: true, id: 'ph'}); }
  const fr0 = fractions(pKas, +p.pH);
  const facts = [CF.t`pKa values: ${pKas.join(', ')}; at pH = pKa the two neighboring species are equal (fraction 0.5 each for a monoprotic acid)`];
  if (p.markPH) facts.push(CF.t`At pH ${p.pH}: ${fr0.map((x, j) => `${(names[j] || CF.t`species ${j + 1}`).replace(/[\^_{}]/g, '')} ${(x * 100).toFixed(1)}%`).join(', ')}`);
  return {body: b + ann + fr.over, facts, key: facts[facts.length - 1]};
}
CF.register({
  render: spRender, id: 'species', label: CF.t('Species vs pH'), group: 'Graphs',
  defaults: {preset: 'carbonic', acid: 'Carbonic acid', species: ACIDS.carbonic[1], pKas: ACIDS.carbonic[2], pkaLines: true, half: true, pct: false, markPH: false, pH: 7.4},
  prose: {acid: p => acidNames[Object.keys(ACIDS).find(k => ACIDS[k][0] === p.acid)] || p.acid},
  note: CF.t('Exact fractions of each protonation state, from the pKa values. Use ^ for charges, such as HCO3^- or CO3^{2-}.'),
  controls: p => FS(CF.t('Acid'), ctl('fig', 'preset', CF.t('Start from'), 'sel', p, {opts: [['acetic', acidNames.acetic], ['carbonic', acidNames.carbonic], ['phosphoric', acidNames.phosphoric], ['ammonium', CF.t('Ammonium / ammonia')], ['hocl', acidNames.hocl], ['generic', CF.t('Generic HA')], ['custom', CF.t('My own')]]}) + ctl('fig', 'acid', CF.t('Name'), 'text', p) + ctl('fig', 'species', CF.t('Species, most protonated first'), 'text', p, {wide: true}) + ctl('fig', 'pKas', CF.t('pKa values'), 'text', p))
    + FS(CF.t('Labels'), ctl('fig', 'pkaLines', CF.t('Lines at each pKa'), 'chk', p) + ctl('fig', 'half', CF.t('Line at one half'), 'chk', p) + ctl('fig', 'pct', CF.t('Percent instead of fraction'), 'chk', p) + ctl('fig', 'markPH', CF.t('Mark a pH'), 'chk', p) + (p.markPH ? ctl('fig', 'pH', CF.t('pH to mark'), 'num', p, {step: 0.1}) : '')),
  redrawOn: ['preset', 'markPH'],
  onChange: (k, p) => { if (k === 'preset' && ACIDS[p.preset]) { const a = ACIDS[p.preset]; p.acid = a[0]; p.species = a[1]; p.pKas = a[2]; } },
  varyDefaults: {vPH: true},
  varyControls: o => ctl('vt', 'vPH', CF.t('Mark a different pH on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; if (o.vPH) { p.markPH = true; p.pH = +(1 + r() * 12).toFixed(1); } return p; }),
  fileName: p => 'species-distribution-' + (p.acid || 'acid').toLowerCase().replace(/\W+/g, '-'),
  test: {fractions}
});
})();

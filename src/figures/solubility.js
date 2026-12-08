/* Solubility curves (g solute per 100 g water vs temperature). */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// approximate handbook values at 0, 10, ..., 100 °C (g per 100 g H2O)
const DATA = {
  KNO3: [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110, 138, 169, 202, 246],
  NaNO3: [73, 80, 88, 96, 104, 114, 124, 134, 148, 161, 180],
  KCl: [27.6, 31.0, 34.0, 37.0, 40.0, 42.6, 45.5, 48.3, 51.1, 54.0, 56.7],
  NaCl: [35.7, 35.8, 36.0, 36.3, 36.6, 37.0, 37.3, 37.8, 38.4, 39.0, 39.8],
  KClO3: [3.3, 5.2, 7.3, 10.1, 13.9, 19.3, 23.8, 30.4, 37.6, 46.0, 56.3],
  NH4Cl: [29.4, 33.3, 37.2, 41.4, 45.8, 50.4, 55.2, 60.2, 65.6, 71.3, 77.3],
  KI: [128, 136, 144, 153, 162, 168, 176, 184, 192, 198, 206],
  CaCl2: [59.5, 64.7, 74.5, 100, 128, 132, 137, 141, 147, 152, 159],
  'Ce2(SO4)3': [20.8, 14.6, 10.1, 7.2, 5.0, 3.9, 3.0, 2.5, 2.1, 1.7, 1.4],
  NH3: [88.5, 70, 56, 44, 34, 26.5, 20, 15, 11, 7.5, 5],
  SO2: [22.8, 16.2, 11.3, 7.8, 5.4, 4.5, 3.2, 2.6, 2.1, 1.8, 1.5],
  'K2Cr2O7': [4.7, 7.0, 12.3, 18.1, 26.3, 34, 45.6, 52, 73, 81, 102]
};
// monotone cubic (Fritsch–Carlson) through 11 points at 10 °C spacing
function interp(ys, T) {
  const h = 10, n = ys.length; T = Math.max(0, Math.min(100, T)); const i = Math.min(n - 2, Math.floor(T / h)), t = (T - i * h) / h;
  const d = k => (ys[Math.min(n - 1, k + 1)] - ys[Math.max(0, k)]) / h;
  const m = k => { if (k <= 0) return d(0); if (k >= n - 1) return d(n - 2); const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); };
  const y0 = ys[i], y1 = ys[i + 1], m0 = m(i) * h, m1 = m(i + 1) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1;
}
function render(p, S, W, H, cm) {
  const names = String(p.subs).split(/[,\n]+/).map(s => s.trim()).filter(s => DATA[s]).slice(0, 8);
  const fs = S.fs, ymax = +p.ymax || 150;
  const title = CF.titleOf(cm, CF.t('Solubility curves'));
  const fr = CF.frame(S, W, H, {x0: 0, x1: 100, y0: 0, y1: ymax, title, xl: cm.xl || CF.t('Temperature (°C)'), yl: cm.yl || CF.t('Solubility (g solute / 100 g H_2O)'), xt: Array.from({length: 11}, (_, i) => ({v: i * 10, l: String(i * 10)})),
    yt: Array.from({length: Math.floor(ymax / 10) + 1}, (_, i) => ({v: i * 10, l: i % (ymax > 160 ? 4 : 2) === 0 ? String(i * 10) : null}))});
  const {X, Y} = fr; let b = fr.under, ann = '';
  if (p.fine && !S.grid) { for (let t = 0; t <= 100; t += 5) b += `<line x1="${f(X(t))}" y1="${f(fr.T)}" x2="${f(X(t))}" y2="${f(fr.T + fr.ph)}" stroke="${S.grid_c}" stroke-width="${f(t % 10 ? S.lw * 0.3 : S.lw * 0.5)}"/>`;
    for (let g = 0; g <= ymax; g += 5) b += `<line x1="${f(fr.L)}" y1="${f(Y(g))}" x2="${f(fr.L + fr.pw)}" y2="${f(Y(g))}" stroke="${S.grid_c}" stroke-width="${f(g % 10 ? S.lw * 0.3 : S.lw * 0.5)}"/>`; }
  b += `<clipPath id="solc"><rect x="${f(fr.L)}" y="${f(fr.T)}" width="${f(fr.pw)}" height="${f(fr.ph)}"/></clipPath>`;
  const used = [];
  names.forEach((nm, i) => { const ys = DATA[nm]; const st = p.mono ? {c: S.mode === 'color' ? S.curve : '#000', dash: ''} : CF.series(S, i, S.curve);
    const pts = Array.from({length: 101}, (_, t) => [t, interp(ys, t)]);
    b += `<path clip-path="url(#solc)" d="${pts.map((q, j) => (j ? 'L' : 'M') + f(X(q[0])) + ',' + f(Y(q[1]))).join('')}" fill="none" stroke="${st.c}" stroke-width="${f(S.lw * 1.5)}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
    // label: where the curve leaves the top, else near the right edge; avoid earlier labels
    let tl = 97, top = false; for (let t = 0; t <= 100; t++) if (interp(ys, t) > ymax * 0.97) { tl = Math.max(2, t); top = true; break; }
    // Keep near-zero labels away from the crowded lower-right corner in Kazakh.
    if (CF.lang === 'kk' && !top && interp(ys, tl) < ymax * 0.02) tl = 77;
    let yl = top ? ymax * 0.97 : interp(ys, tl), anchor = 'end', dx = -fs * 0.3;
    const lw = CF.richW(CF.richSegs(nm, true), fs * 0.85);
    const hit = (x, y, a) => used.some(u => Math.abs(Y(y) - Y(u[1])) < fs * 1.12 && (a === 'end' ? X(x) - lw : X(x)) < u[3] + fs * 0.3 && (a === 'end' ? X(x) : X(x) + lw) > u[2] - fs * 0.3);
    if (top && hit(tl, yl, anchor)) { anchor = 'start'; dx = fs * 0.4; }
    { const st0 = yl, d = ymax * fs * 0.7 / fr.ph; for (let k = 1; k < 16 && hit(tl, yl, anchor); k++) yl = st0 + d * Math.ceil(k / 2) * (top ? -1 : k % 2 ? -1 : 1); }
    const xL = anchor === 'end' ? X(tl) + dx - lw : X(tl) + dx; used.push([tl, yl, xL, xL + lw]);
    ann += text(X(tl) + dx, Y(yl) - fs * (top ? -0.4 : 0.6), nm, {fs: fs * 0.85, a: anchor, rich: 'auto', c: p.mono ? '#000' : st.c, halo: true, id: 'l' + i}); });
  if (p.point) { const x = X(+p.pT), y = Y(+p.pG); ann += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(fs * 0.35)}" fill="${S.acc}"/>` + text(x + fs * 0.5, y - fs * 0.4, p.pLabel || 'P', {fs: fs * 0.9, b: true, c: S.acc, halo: true, id: 'pt'}); }
  const facts = names.map(nm => CF.t`${nm}: ${f(interp(DATA[nm], 20), 1)} g at 20 °C, ${f(interp(DATA[nm], 50), 1)} g at 50 °C, ${f(interp(DATA[nm], 80), 1)} g at 80 °C`);
  const pointFacts = p.point ? names.map(nm => { const s = interp(DATA[nm], +p.pT); const st = Math.abs(p.pG - s) < s * 0.02 ? CF.t('saturated') : p.pG > s ? CF.t('supersaturated') : CF.t('unsaturated'); return CF.t`Point ${p.pLabel || 'P'} (${p.pG} g at ${p.pT} °C) for ${nm}: ${st} (solubility ${f(s, 1)} g)`; }) : [];
  facts.push(...pointFacts);
  facts.push(CF.t('Values are approximate handbook data. Gas solubility decreases as temperature rises.'));
  return {body: b + ann + fr.over, facts, key: p.point ? pointFacts.join('; ') : names.join(', ')};
}
CF.register({
  render, id: 'solubility', label: CF.t('Solubility curves'), group: 'Graphs',
  defaults: {subs: 'KNO3, NaNO3, KCl, NaCl, KClO3, NH4Cl, NH3, Ce2(SO4)3', ymax: 150, fine: true, mono: false, point: false, pT: 50, pG: 60, pLabel: 'P'},
  note: CF.t`Approximate handbook solubility data, drawn as smooth curves. Built in: ${Object.keys(DATA).join(', ')}.`,
  controls: p => FS(CF.t('Solutes'), ctl('fig', 'subs', CF.t('Solutes, separated by commas'), 'text', p, {wide: true}) + `<p class="hint">${CF.esc(CF.t`Built in: ${Object.keys(DATA).join(', ')}`)}</p>` + ctl('fig', 'ymax', CF.t('Solubility axis max (g)'), 'num', p, {step: 10, min: 20}))
    + FS(CF.t('Look'), ctl('fig', 'fine', CF.t('Fine grid like a printed chart'), 'chk', p) + ctl('fig', 'mono', CF.t('All curves the same color'), 'chk', p))
    + FS(CF.t('Point to classify'), ctl('fig', 'point', CF.t('Mark a point'), 'chk', p) + (p.point ? ctl('fig', 'pT', CF.t('Temperature (°C)'), 'num', p) + ctl('fig', 'pG', CF.t('Grams per 100 g water'), 'num', p) + ctl('fig', 'pLabel', CF.t('Point label'), 'text', p) : '')),
  redrawOn: ['point'],
  varyDefaults: {vPoint: true},
  varyControls: o => ctl('vt', 'vPoint', CF.t('Move the marked point'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const p = {...base}; if (o.vPoint) { p.point = true; p.pT = CF.pick(r, [20, 30, 40, 50, 60, 70, 80]); p.pG = CF.pick(r, [20, 30, 40, 50, 60, 70, 80, 90, 100]); } return p; }),
  fileName: () => 'solubility-curves',
  test: {interp, DATA}
});
})();

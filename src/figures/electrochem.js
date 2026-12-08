/* Electrochemistry: galvanic cells with a salt bridge and electrolytic cells (molten, aqueous, electroplating). */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// standard reduction potentials at 25 °C (V): [label, ion, charge, E°, electrode, solution color]
const HALF = {
  li: ['Li', 'Li^{+}', 1, -3.05, 'Li', ''], k: ['K', 'K^{+}', 1, -2.93, 'K', ''], mg: ['Mg', 'Mg^{2+}', 2, -2.37, 'Mg', ''], al: ['Al', 'Al^{3+}', 3, -1.66, 'Al', ''], zn: ['Zn', 'Zn^{2+}', 2, -0.76, 'Zn', ''],
  cr: ['Cr', 'Cr^{3+}', 3, -0.74, 'Cr', '#7fb98a'], fe: ['Fe', 'Fe^{2+}', 2, -0.44, 'Fe', '#c9dcae'], cd: ['Cd', 'Cd^{2+}', 2, -0.40, 'Cd', ''], co: ['Co', 'Co^{2+}', 2, -0.28, 'Co', '#f2b8c6'], ni: ['Ni', 'Ni^{2+}', 2, -0.25, 'Ni', '#9fd8a8'],
  sn: ['Sn', 'Sn^{2+}', 2, -0.14, 'Sn', ''], pb: ['Pb', 'Pb^{2+}', 2, -0.13, 'Pb', ''], h: ['H2', 'H^{+}', 1, 0.0, 'Pt', ''], cu: ['Cu', 'Cu^{2+}', 2, 0.34, 'Cu', '#8fc3ef'], ag: ['Ag', 'Ag^{+}', 1, 0.80, 'Ag', ''], au: ['Au', 'Au^{3+}', 3, 1.50, 'Au', '#f3e3a0'],
  i2: ['I2', 'I^{−}', -1, 0.54, 'Pt', '#d9a05b'], br2: ['Br2', 'Br^{−}', -1, 1.07, 'Pt', '#e8b36a'], cl2: ['Cl2', 'Cl^{−}', -1, 1.36, 'Pt', '#e6f2b0']};
const ELCOL = {Zn: '#9aa3ad', Cu: '#c87533', Ag: '#c9ced4', Pt: '#d8d8d8', Fe: '#6b6e72', Ni: '#a6a39a', Pb: '#5d6470', Sn: '#b9bec4', Mg: '#c6c9cc', Al: '#cfd4d9', Au: '#d4af37', Cr: '#b5bcc2', Cd: '#a8aeb4', Co: '#7d8590', C: '#3b3b3b', Li: '#c0c4c8', K: '#c0c4c8'};
const F = 96485;
const isGas = k => ['h', 'cl2', 'br2', 'i2'].includes(k);
const nm = k => HALF[k][0].replace(/(\d)/, '_$1');
const ionCharge = q => (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
function saltOf(k, anion) { const [el, , q] = HALF[k]; if (q < 0) return { cl2: 'NaCl', br2: 'NaBr', i2: 'KI' }[k]; if (k === 'h') return anion === 'so4' ? 'H2SO4' : 'HNO3';
  if (anion === 'so4') return q === 1 ? `${el}2SO4` : q === 2 ? `${el}SO4` : `${el}2(SO4)3`; return q === 1 ? `${el}NO3` : `${el}(NO3)${q}`; }
function halfEq(k, dir) { const [el, ion, q] = HALF[k]; const n = Math.abs(q); const e = `${n > 1 ? n : ''}e^{−}`;
  let red; if (k === 'h') red = `2H^{+}(aq) + 2e^{−} → H_2(g)`; else if (q < 0) red = `${el.replace(/2/, '_2')}(${k === 'br2' ? 'l' : k === 'i2' ? 's' : 'g'}) + 2e^{−} → 2${ion}(aq)`; else red = `${ion}(aq) + ${e} → ${el}(s)`;
  if (dir === 'red') return red; const [l, r] = red.split(' → '); return `${r} → ${l}`; }
function cellCalc(an, ca, p) { const A = HALF[an], C = HALF[ca]; const Ec = C[3] - A[3]; const na = (an === 'h' ? 2 : Math.abs(A[2]) * (A[2] < 0 ? 2 : 1)), nc = (ca === 'h' ? 2 : Math.abs(C[2]) * (C[2] < 0 ? 2 : 1)); const n = na * nc / gcd(na, nc);
  // Nernst with ion concentrations (metal ions; halides and H+ handled as the ion)
  const ma = n / na, mc = n / nc; // multipliers of each half reaction (in electrons)
  const qa = an === 'h' ? 2 : A[2] < 0 ? 2 : 1, qc = ca === 'h' ? 2 : C[2] < 0 ? 2 : 1; // ions per half reaction
  const ionA = A[2] < 0 ? -1 : 1, ionC = C[2] < 0 ? -1 : 1; // ion produced at anode for metals (+1), consumed for halides (-1)
  const lnQ = ma * qa * Math.log(p.cAn) * ionA - mc * qc * Math.log(p.cCa) * ionC;
  const E = Ec - 8.314 * 298.15 / (n * F) * lnQ; return {Ec, E, n, dG: -n * F * Ec / 1000, K: Math.exp(n * F * Ec / (8.314 * 298.15))}; }
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function sci(x) { if (!isFinite(x)) return '∞'; if (x > 1e-3 && x < 1e4) return x.toPrecision(3); const e = Math.floor(Math.log10(x)); return `${(x / Math.pow(10, e)).toFixed(1)} × 10^{${e}}`; }
/* ---------- drawing helpers ---------- */
function beaker(x, y, w, h, level, fill, S) { const lw = Math.max(1, S.lw * 1.2); const lip = w * 0.06; const ly = y + h * (1 - level);
  return {back: `<path d="M${f(x)},${f(ly)} H${f(x + w)} V${f(y + h - w * 0.04)} Q${f(x + w)},${f(y + h)} ${f(x + w - w * 0.04)},${f(y + h)} H${f(x + w * 0.04)} Q${f(x)},${f(y + h)} ${f(x)},${f(y + h - w * 0.04)} Z" fill="${fill}" stroke="none"/>`
    + `<line x1="${f(x)}" y1="${f(ly)}" x2="${f(x + w)}" y2="${f(ly)}" stroke="#555" stroke-width="${f(lw * 0.6)}"/>`,
  front: `<path d="M${f(x - lip)},${f(y - lip * 0.6)} Q${f(x)},${f(y - lip * 0.4)} ${f(x)},${f(y + lip * 0.4)} V${f(y + h - w * 0.04)} Q${f(x)},${f(y + h)} ${f(x + w * 0.04)},${f(y + h)} H${f(x + w - w * 0.04)} Q${f(x + w)},${f(y + h)} ${f(x + w)},${f(y + h - w * 0.04)} V${f(y)}" fill="none" stroke="#000" stroke-width="${f(lw)}" stroke-linejoin="round"/>`, ly}; }
function electrode(x, top, w, bot, el, S, o = {}) { const col = S.mode === 'color' ? (ELCOL[el] || '#bbb') : (o.dark ? '#666' : '#fff'); const lw = Math.max(1, S.lw);
  return `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(bot - top)}" fill="${col}" stroke="#000" stroke-width="${f(lw)}"/>`; }
function bubbles(x, y0, y1, w, r, S) { let g = ''; const n = Math.max(3, Math.floor((y1 - y0) / (r * 3.2))); for (let i = 0; i < n; i++) { const yy = y1 - i * (y1 - y0) / n; const xx = x + (i % 2 ? 1 : -1) * w * 0.25 + Math.sin(i * 2.1) * w * 0.12; g += `<circle cx="${f(xx)}" cy="${f(yy)}" r="${f(r * (0.7 + (i % 3) * 0.2))}" fill="#fff" stroke="#333" stroke-width="${f(Math.max(0.6, S.lw * 0.6))}"/>`; } return g; }
const solCol = (k, S) => S.mode === 'color' ? (HALF[k][5] || '#dfeefa') : '#efefef';
/* ---------- galvanic ---------- */
function galvanic(p, S, W, H, cm) {
  let L = p.left, R = p.right; if (!HALF[L]) L = 'zn'; if (!HALF[R]) R = 'cu'; const anodeLeft = HALF[L][3] < HALF[R][3]; const an = anodeLeft ? L : R, ca = anodeLeft ? R : L;
  const c = cellCalc(an, ca, {cAn: anodeLeft ? p.cL : p.cR, cCa: anodeLeft ? p.cR : p.cL}); const fs = S.fs; const lw = Math.max(1, S.lw * 1.2);
  const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const eqH = (p.halfEqs ? fs * 1.4 : 0) + (p.roles !== 'none' ? fs * 1.4 : 0) + fs * 0.6;
  const bw = W * 0.28, bh = (H - top - eqH) * 0.48, by = H - eqH - bh - fs * 1.6, lx = W * 0.1, rx = W - W * 0.1 - bw; const meterY = top + fs * 1.8, meterR = Math.min(fs * 1.5, (by - meterY) * 0.35);
  let g = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  const side = (k, x, conc) => { const B = beaker(x, by, bw, bh, 0.78, solCol(k, S), S); const exw = bw * 0.16, ex = x + bw * 0.32, etop = by - bh * 0.32, ebot = by + bh * 0.82; return {B, ex, exw, etop, ebot, k, conc, x}; };
  const A = side(L, lx, p.cL), Bc = side(R, rx, p.cR);
  // electrodes sit toward the outside; salt bridge legs toward the inside
  A.ex = lx + bw * 0.3; Bc.ex = rx + bw * 0.7;
  g += A.B.back + Bc.B.back;
  // salt bridge: inverted U tube between the inner halves
  const sbw = bw * 0.14, sl = lx + bw * 0.72, sr = rx + bw * 0.28, sTop = by - bh * 0.18, sBot = by + bh * 0.62; const sbFill = S.mode === 'color' ? '#f4f0dc' : '#f4f4f4';
  const Rr = sbw * 1.2, yT = sTop - sbw; const tp = `M${f(sl)},${f(sBot)} V${f(yT + Rr)} A${f(Rr)},${f(Rr)} 0 0 1 ${f(sl + Rr)},${f(yT)} H${f(sr - Rr)} A${f(Rr)},${f(Rr)} 0 0 1 ${f(sr)},${f(yT + Rr)} V${f(sBot)}`;
  g += `<path d="${tp}" fill="none" stroke="#000" stroke-width="${f(sbw + lw * 2)}"/><path d="${tp}" fill="none" stroke="${sbFill}" stroke-width="${f(sbw)}"/>`;
  [sl, sr].forEach(xx => { g += `<rect x="${f(xx - sbw / 2)}" y="${f(sBot - sbw * 0.5)}" width="${f(sbw)}" height="${f(sbw * 0.5)}" fill="${S.mode === 'color' ? '#e8e2c8' : '#ddd'}" stroke="#000" stroke-width="${f(lw * 0.6)}"/>`; });
  if (p.bridgeLabel) g += text(W / 2, sTop - sbw * 1.6 - fs * 0.4, p.salt === 'none' ? CF.t('salt bridge') : CF.t`salt bridge, ${p.salt}(aq)`, {fs: fs * 0.85, a: 'middle', rich: 'auto', halo: true, id: 'sb'});
  // ion migration in the bridge: anions toward the anode, cations toward the cathode
  if (p.ionFlow && p.salt !== 'none') { const [cat, ani] = {KNO3: ['K^{+}', 'NO_3^{−}'], NaNO3: ['Na^{+}', 'NO_3^{−}'], KCl: ['K^{+}', 'Cl^{−}'], Na2SO4: ['Na^{+}', 'SO_4^{2−}']}[p.salt] || ['K^{+}', 'NO_3^{−}']; const toA = anodeLeft ? -1 : 1; const len = Math.min(fs * 4, (sr - sl) * 0.3);
    const y1 = sTop + fs * 1.6, y2 = y1 + fs * 2.0; const cA = S.mode === 'color' ? '#c0262d' : '#000', cC = S.mode === 'color' ? '#1f5fbf' : '#000';
    g += CF.arrow(W / 2 - toA * len / 2, y1, W / 2 + toA * len / 2, y1, {w: S.lw, hl: fs * 0.5, c: cA}) + text(W / 2, y1 - fs * 0.4, ani + CF.t(' to anode'), {fs: fs * 0.75, a: 'middle', rich: true, halo: true});
    g += CF.arrow(W / 2 + toA * len / 2, y2, W / 2 - toA * len / 2, y2, {w: S.lw, hl: fs * 0.5, c: cC}) + text(W / 2, y2 - fs * 0.4, cat + CF.t(' to cathode'), {fs: fs * 0.75, a: 'middle', rich: true, halo: true}); }
  // electrodes and wire to the meter
  [A, Bc].forEach(s => { const el = HALF[s.k][4]; g += electrode(s.ex, s.etop, s.exw, s.ebot, el, S); if (isGas(s.k) && s.k === 'h') { g += bubbles(s.ex + s.exw * 0.9, s.etop + bh * 0.6, s.ebot, s.exw, s.exw * 0.18, S); }
    if (p.electrodeLabels) { const left = s.x < W / 2; g += text(s.ex + (left ? -1 : 1) * (s.exw * 0.5 + fs * 0.3), s.etop + fs * 0.9, `${el}(s)`, {fs: fs * 0.95, a: left ? 'end' : 'start', b: true, id: 'el' + s.k}); } });
  const wireY = meterY; const mx = W / 2; const wire = `M${f(A.ex)},${f(A.etop)} V${f(wireY)} H${f(mx - meterR)} M${f(mx + meterR)},${f(wireY)} H${f(Bc.ex)} V${f(Bc.etop)}`;
  g += `<path d="${wire}" fill="none" stroke="#000" stroke-width="${f(lw)}"/>`;
  const meter = p.meter === 'bulb' ? `<circle cx="${f(mx)}" cy="${f(wireY)}" r="${f(meterR)}" fill="${S.mode === 'color' ? '#fff8d0' : '#fff'}" stroke="#000" stroke-width="${f(lw)}"/><path d="M${f(mx - meterR * 0.5)},${f(wireY + meterR * 0.3)} q${f(meterR * 0.25)},${f(-meterR)} ${f(meterR * 0.5)},0 t${f(meterR * 0.5)},0" fill="none" stroke="#000" stroke-width="${f(lw * 0.8)}"/>`
    : `<circle cx="${f(mx)}" cy="${f(wireY)}" r="${f(meterR)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/>` + text(mx, wireY + fs * 0.35, p.meter === 'reading' ? CF.t`${c.E.toFixed(2)} V` : CF.t('V'), {fs: p.meter === 'reading' ? fs * 0.8 : fs * 1.1, a: 'middle', b: true});
  g += meter;
  // electron flow along the wire
  if (p.eFlow) { const dir = anodeLeft ? 1 : -1; const y = wireY - fs * 0.9; const x1 = mx - meterR - bw * 0.85, x2 = mx + meterR + bw * 0.85; const ec = S.mode === 'color' ? '#1f4fa3' : '#000';
    [[x1, mx - meterR - fs * 0.6], [mx + meterR + fs * 0.6, x2]].forEach(([a, b]) => { const s0 = dir > 0 ? a : b, s1 = dir > 0 ? b : a; g += CF.arrow(s0, y, s1, y, {w: S.lw * 1.1, hl: fs * 0.55, c: ec}) + text((a + b) / 2, y - fs * 0.35, 'e^{−}', {fs: fs * 0.85, a: 'middle', rich: true, c: ec}); }); }
  // anode and cathode labels, solutions, half reactions
  [A, Bc].forEach((s, i) => { const isAn = s.k === an; const cx = s.x + bw / 2; let ty = by + bh + fs * 1.25;
    if (p.solLabels) { g += text(cx, ty, `${p.showConc ? s.conc + ' M ' : ''}${saltOf(s.k, p.anion)}(aq)`, {fs: fs * 0.9, a: 'middle', rich: 'auto', id: 's' + i}); ty += fs * 1.4; }
    if (p.roles !== 'none') { const t = p.roles === 'blank' ? CF.t('Anode or cathode: ______') : `${isAn ? CF.t('Anode') : CF.t('Cathode')}${p.signs ? (isAn ? ' (−)' : ' (+)') : ''}${p.roles === 'full' ? (isAn ? CF.t(', oxidation') : CF.t(', reduction')) : ''}`; g += text(cx, ty, t, {fs: fs * 0.9, a: 'middle', b: true, id: 'r' + i}); ty += fs * 1.4; }
    if (p.halfEqs) g += text(cx, ty, halfEq(s.k, isAn ? 'ox' : 'red'), {fs: Math.min(fs * 0.85, bw * 1.5 / 22), a: 'middle', rich: 'auto', id: 'h' + i});
    g += s.B.front; });
  const notation = `${HALF[an][4] === 'Pt' ? 'Pt(s) | ' + (an === 'h' ? 'H2(g) | H+(aq)' : HALF[an][1].replace(/[\^{}]/g, '') + '(aq), ' + HALF[an][0] + '(g)') : HALF[an][0] + '(s) | ' + HALF[an][1].replace(/[\^{}]/g, '') + '(aq)'} || ${HALF[ca][4] === 'Pt' ? (ca === 'h' ? 'H+(aq) | H2(g)' : HALF[ca][0] + ', ' + HALF[ca][1].replace(/[\^{}]/g, '') + '(aq)') + ' | Pt(s)' : HALF[ca][1].replace(/[\^{}]/g, '') + '(aq) | ' + HALF[ca][0] + '(s)'}`;
  const facts = [CF.t`Anode: ${HALF[an][0]} (oxidation, E° = ${HALF[an][3].toFixed(2)} V); cathode: ${HALF[ca][0]} (reduction, E° = ${HALF[ca][3].toFixed(2)} V)`, CF.t`E°cell = ${c.Ec.toFixed(2)} V; n = ${c.n}; ΔG° = ${c.dG.toFixed(0)} kJ/mol; K = ${sci(c.K).replace(/\^\{(-?\d+)\}/, (m, e) => CF.sup(+e))}`, CF.t`With the concentrations shown, Ecell = ${c.E.toFixed(3)} V (Nernst)`, CF.t`Cell notation: ${notation}`, CF.t('Electrons flow through the wire from anode to cathode; in the salt bridge anions move toward the anode and cations toward the cathode')];
  return {body: g, facts, key: facts.join('. ')};
}
/* ---------- electrolytic ---------- */
const ELY = {
  nacl_l: {sol: 'NaCl(l)', molten: true, cat: ['Na(l)', 'Na^{+} + e^{−} → Na(l)'], an: ['Cl_2(g)', '2Cl^{−} → Cl_2(g) + 2e^{−}'], gasA: true, Emin: 4.07, metal: 'Na', mm: 22.99, n: 1},
  mgcl2_l: {sol: 'MgCl2(l)', molten: true, cat: ['Mg(l)', 'Mg^{2+} + 2e^{−} → Mg(l)'], an: ['Cl_2(g)', '2Cl^{−} → Cl_2(g) + 2e^{−}'], gasA: true, Emin: 3.73, metal: 'Mg', mm: 24.31, n: 2},
  kbr_l: {sol: 'KBr(l)', molten: true, cat: ['K(l)', 'K^{+} + e^{−} → K(l)'], an: ['Br_2(g)', '2Br^{−} → Br_2(g) + 2e^{−}'], gasA: true, Emin: 4.0, metal: 'K', mm: 39.10, n: 1},
  ki_aq: {sol: 'KI(aq)', cat: ['H_2(g)', '2H_2O(l) + 2e^{−} → H_2(g) + 2OH^{−}(aq)'], an: ['I_2', '2I^{−}(aq) → I_2(s) + 2e^{−}'], gasC: true, Emin: 1.37, color: '#f0f4fa'},
  nacl_aq: {sol: 'NaCl(aq)', cat: ['H_2(g)', '2H_2O(l) + 2e^{−} → H_2(g) + 2OH^{−}(aq)'], an: ['Cl_2(g)', '2Cl^{−}(aq) → Cl_2(g) + 2e^{−}'], gasC: true, gasA: true, Emin: 2.19, color: '#f0f4fa'},
  cuso4_aq: {sol: 'CuSO4(aq)', cat: ['Cu(s)', 'Cu^{2+}(aq) + 2e^{−} → Cu(s)'], an: ['O_2(g)', '2H_2O(l) → O_2(g) + 4H^{+}(aq) + 4e^{−}'], gasA: true, Emin: 0.89, metal: 'Cu', mm: 63.55, n: 2, color: '#8fc3ef'},
  cucl2_aq: {sol: 'CuCl2(aq)', cat: ['Cu(s)', 'Cu^{2+}(aq) + 2e^{−} → Cu(s)'], an: ['Cl_2(g)', '2Cl^{−}(aq) → Cl_2(g) + 2e^{−}'], gasA: true, Emin: 1.02, metal: 'Cu', mm: 63.55, n: 2, color: '#9fd0e8'},
  agno3_aq: {sol: 'AgNO3(aq)', cat: ['Ag(s)', 'Ag^{+}(aq) + e^{−} → Ag(s)'], an: ['O_2(g)', '2H_2O(l) → O_2(g) + 4H^{+}(aq) + 4e^{−}'], gasA: true, Emin: 0.43, metal: 'Ag', mm: 107.87, n: 1, color: '#f0f4fa'},
  water: {sol: 'Na2SO4(aq)', cat: ['H_2(g)', '2H_2O(l) + 2e^{−} → H_2(g) + 2OH^{−}(aq)'], an: ['O_2(g)', '2H_2O(l) → O_2(g) + 4H^{+}(aq) + 4e^{−}'], gasC: true, gasA: true, Emin: 1.23, color: '#f0f4fa'},
  plate_cu: {sol: 'CuSO4(aq)', plate: true, cat: ['Cu(s) on the object', 'Cu^{2+}(aq) + 2e^{−} → Cu(s)'], an: ['Cu^{2+}(aq)', 'Cu(s) → Cu^{2+}(aq) + 2e^{−}'], Emin: 0, metal: 'Cu', mm: 63.55, n: 2, color: '#8fc3ef', anEl: 'Cu'},
  plate_ag: {sol: 'AgNO3(aq)', plate: true, cat: ['Ag(s) on the object', 'Ag^{+}(aq) + e^{−} → Ag(s)'], an: ['Ag^{+}(aq)', 'Ag(s) → Ag^{+}(aq) + e^{−}'], Emin: 0, metal: 'Ag', mm: 107.87, n: 1, color: '#f0f4fa', anEl: 'Ag'}};
const ELY_NAMES = {nacl_l: CF.t('Molten NaCl'), mgcl2_l: CF.t('Molten MgCl₂'), kbr_l: CF.t('Molten KBr'), ki_aq: CF.t('Aqueous KI'), nacl_aq: CF.t('Aqueous NaCl (brine)'), cuso4_aq: CF.t('Aqueous CuSO₄ (inert electrodes)'), cucl2_aq: CF.t('Aqueous CuCl₂'), agno3_aq: CF.t('Aqueous AgNO₃'), water: CF.t('Water with Na₂SO₄'), plate_cu: CF.t('Copper plating'), plate_ag: CF.t('Silver plating')};
function electrolytic(p, S, W, H, cm) {
  const E = ELY[p.ely] || ELY.nacl_l; const fs = S.fs; const lw = Math.max(1, S.lw * 1.2); const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const eqH = p.halfEqs ? fs * 2.6 : 0;
  const bw = Math.min(W * 0.46, (H - top) * 0.9), bh = (H - top - eqH) * 0.5, bx = (W - bw) / 2, by = H - eqH - bh - fs * 2.0;
  const fill = S.mode === 'color' ? (E.molten ? '#f6d9b0' : E.color || '#e8f1fa') : '#efefef';
  let g = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const B = beaker(bx, by, bw, bh, 0.8, fill, S); g += B.back;
  if (E.molten && p.heat) { const hy = by + bh + fs * 0.4; for (let i = 0; i < 5; i++) { const x = bx + bw * (0.18 + i * 0.16); const fh = fs * 1.1, fw = fs * 0.4; g += `<path d="M${f(x)},${f(hy + fh)} Q${f(x - fw * 1.3)},${f(hy + fh * 0.55)} ${f(x)},${f(hy)} Q${f(x + fw * 1.3)},${f(hy + fh * 0.55)} ${f(x)},${f(hy + fh)} Z" fill="${S.mode === 'color' ? '#f39a3d' : '#fff'}" stroke="${S.mode === 'color' ? '#d9541e' : '#000'}" stroke-width="${f(lw * 0.7)}"/>`; } }
  const ew = bw * 0.1, axL = bx + bw * 0.22, axR = bx + bw * 0.78, etop = by - bh * 0.3, ebot = by + bh * 0.82; const anodeLeft = p.anodeSide !== 'right'; const xA = anodeLeft ? axL : axR, xC = anodeLeft ? axR : axL;
  const anEl = E.anEl || p.inert, catEl = E.plate ? 'object' : p.inert;
  g += electrode(xA, etop, ew, ebot, anEl === 'C' ? 'C' : anEl, S, {dark: anEl === 'C'});
  if (E.plate) { g += `<rect x="${f(xC - ew * 0.8)}" y="${f(etop + bh * 0.25)}" width="${f(ew * 1.6)}" height="${f(ebot - etop - bh * 0.25)}" rx="${f(ew * 0.5)}" fill="${S.mode === 'color' ? '#8b8f96' : '#fff'}" stroke="#000" stroke-width="${f(lw)}"/><line x1="${f(xC)}" y1="${f(etop)}" x2="${f(xC)}" y2="${f(etop + bh * 0.25)}" stroke="#000" stroke-width="${f(lw)}"/>`; }
  else g += electrode(xC, etop, ew, ebot, catEl === 'C' ? 'C' : catEl, S, {dark: catEl === 'C'});
  // products: coating on the cathode, bubbles where gas forms
  const ly = B.ly; if (E.metal && p.products) { const cw = E.plate ? ew * 0.8 + 2.5 : ew / 2 + 2.5; const col = S.mode === 'color' ? (ELCOL[E.metal] || '#999') : '#444'; g += `<rect x="${f(xC - cw)}" y="${f(ly + 3)}" width="${f(cw * 2)}" height="${f(ebot - ly - 1)}" rx="${f(2)}" fill="none" stroke="${col}" stroke-width="${f(lw * 2.4)}"/>`; }
  if (p.products) { if (E.gasA) g += bubbles(xA + ew * 0.95, ly + bh * 0.08, ebot, ew, ew * 0.22, S); if (E.gasC) g += bubbles(xC + ew * 0.95, ly + bh * 0.08, ebot, ew, ew * 0.22, S); }
  // power supply
  const py = top + fs * 3.0, pw = fs * 3.2; const px = W / 2; g += `<path d="M${f(xA)},${f(etop)} V${f(py)} H${f(px - pw / 2)} M${f(px + pw / 2)},${f(py)} H${f(xC)} V${f(etop)}" fill="none" stroke="#000" stroke-width="${f(lw)}"/>`;
  const long = fs * 1.4, short = fs * 0.7; const plusLeft = anodeLeft; const lx = px - fs * 0.25, sx = px + fs * 0.25; const L1 = plusLeft ? lx : sx, S1 = plusLeft ? sx : lx;
  g += `<line x1="${f(px - pw / 2)}" y1="${f(py)}" x2="${f(Math.min(L1, S1))}" y2="${f(py)}" stroke="#000" stroke-width="${f(lw)}"/><line x1="${f(Math.max(L1, S1))}" y1="${f(py)}" x2="${f(px + pw / 2)}" y2="${f(py)}" stroke="#000" stroke-width="${f(lw)}"/>`;
  g += `<line x1="${f(L1)}" y1="${f(py - long / 2)}" x2="${f(L1)}" y2="${f(py + long / 2)}" stroke="#000" stroke-width="${f(lw)}"/><line x1="${f(S1)}" y1="${f(py - short / 2)}" x2="${f(S1)}" y2="${f(py + short / 2)}" stroke="#000" stroke-width="${f(lw * 2.2)}"/>`;
  g += text(L1 + (plusLeft ? -1 : 1) * fs * 0.6, py - fs * 0.8, '+', {fs, a: 'middle', b: true}) + text(S1 + (plusLeft ? 1 : -1) * fs * 0.6, py - fs * 0.8, '−', {fs, a: 'middle', b: true});
  if (p.supplyLabel) g += text(px, py + fs * 1.9, p.Emin && E.Emin ? CF.t`power supply (> ${E.Emin.toFixed(2)} V)` : CF.t('power supply'), {fs: fs * 0.75, a: 'middle', c: S.mute, halo: true});
  if (p.eFlow) { const ec = S.mode === 'color' ? '#1f4fa3' : '#000'; const y = py - fs * 1.9; const aX = Math.min(xA, xC), bX = Math.max(xA, xC);
    // electrons leave the anode toward the + terminal, and leave the − terminal toward the cathode
    const segL = [aX + fs * 0.3, px - pw / 2 - fs * 0.3], segR = [px + pw / 2 + fs * 0.3, bX - fs * 0.3];
    if (anodeLeft) { g += CF.arrow(segL[0], y, segL[1], y, {w: S.lw * 1.1, hl: fs * 0.55, c: ec}) + CF.arrow(segR[0], y, segR[1], y, {w: S.lw * 1.1, hl: fs * 0.55, c: ec}); }
    else { g += CF.arrow(segL[1], y, segL[0], y, {w: S.lw * 1.1, hl: fs * 0.55, c: ec}) + CF.arrow(segR[1], y, segR[0], y, {w: S.lw * 1.1, hl: fs * 0.55, c: ec}); }
    g += text((segL[0] + segL[1]) / 2, y - fs * 0.35, 'e^{−}', {fs: fs * 0.85, a: 'middle', rich: true, c: ec}) + text((segR[0] + segR[1]) / 2, y - fs * 0.35, 'e^{−}', {fs: fs * 0.85, a: 'middle', rich: true, c: ec}); }
  if (p.roles !== 'none') { [[xA, true], [xC, false]].forEach(([x, isAn], i) => { const left = x < W / 2; const tx = left ? bx - fs * 0.7 : bx + bw + fs * 0.7; const ly0 = by + fs * 0.6; const t = p.roles === 'blank' ? '______' : `${isAn ? CF.t('Anode') : CF.t('Cathode')}${p.signs ? (isAn ? ' (+)' : ' (−)') : ''}`;
      g += text(tx, ly0, t, {fs: fs * 0.9, a: left ? 'end' : 'start', b: true, id: 'r' + i}); if (p.roles === 'full') g += text(tx, ly0 + fs * 1.15, isAn ? CF.t('oxidation') : CF.t('reduction'), {fs: fs * 0.8, a: left ? 'end' : 'start', c: S.mute});
      if (p.products && p.productLabels) g += text(tx, ly0 + fs * (p.roles === 'full' ? 2.3 : 1.15), (isAn ? E.an[0] : E.cat[0]).replace(' on the object', ''), {fs: fs * 0.85, a: left ? 'end' : 'start', rich: 'auto', c: S.mode === 'color' ? '#1f5fbf' : '#000'}); }); }
  if (p.solLabels) g += text(W / 2, by + bh + fs * (E.molten && p.heat ? 2.7 : 1.2), E.sol, {fs: fs * 0.9, a: 'middle', rich: 'auto', id: 'sol'});
  if (p.halfEqs) { const ty = H - eqH + fs * 1.0; g += text(W * 0.27, ty, (anodeLeft ? E.an : E.cat)[1], {fs: Math.min(fs * 0.82, W * 0.45 / 26), a: 'middle', rich: 'auto'}) + text(W * 0.73, ty, (anodeLeft ? E.cat : E.an)[1], {fs: Math.min(fs * 0.82, W * 0.45 / 26), a: 'middle', rich: 'auto'}); }
  g += B.front;
  const facts = [CF.t`${ELY_NAMES[p.ely]}: anode (+) oxidation ${E.an[1].replace(/[_^{}]/g, '')}; cathode (−) reduction ${E.cat[1].replace(/[_^{}]/g, '')}`];
  if (E.Emin) facts.push(CF.t`Minimum applied voltage about ${E.Emin.toFixed(2)} V`);
  if (E.metal) { const q = p.current * p.minutes * 60; const mol = q / F / E.n; facts.push(CF.t`${p.current} A for ${p.minutes} min = ${q.toFixed(0)} C = ${(q / F).toFixed(4)} mol e⁻ → ${(mol * E.mm).toFixed(3)} g ${E.metal}`); }
  return {body: g, facts, key: facts.join('. ')};
}
function render(p, S, W, H, cm) { return p.cell === 'electrolytic' ? electrolytic(p, S, W, H, cm) : galvanic(p, S, W, H, cm); }
const HOPTS = Object.entries(HALF).map(([k, v]) => [k, CF.t`${v[0]}/${v[1].replace(/[\^{}]/g, '')}  (E° = ${v[3].toFixed(2)} V)`]);
CF.register({
  render, id: 'echem', label: CF.t('Electrochemical cells'), group: 'Electrochemistry',
  defaults: {cell: 'galvanic', left: 'zn', right: 'cu', cL: 1, cR: 1, showConc: true, anion: 'no3', salt: 'KNO3', meter: 'reading', eFlow: true, ionFlow: true, roles: 'full', signs: true, electrodeLabels: true, solLabels: true, bridgeLabel: true, halfEqs: true,
    ely: 'nacl_l', inert: 'Pt', anodeSide: 'left', heat: true, products: true, productLabels: true, supplyLabel: true, Emin: true, current: 2.0, minutes: 30},
  note: CF.t('The anode is chosen from the standard reduction potentials, so the electron flow, signs and salt bridge ions always agree. The answer key has E°cell, ΔG°, K and the Nernst voltage, or for electrolysis the products and the mass plated by the current and time you set.'),
  controls: p => FS(CF.t('Cell'), ctl('fig', 'cell', CF.t('Type'), 'sel', p, {opts: [['galvanic', CF.t('Galvanic (voltaic) cell')], ['electrolytic', CF.t('Electrolytic cell')]]}))
    + FS(CF.t('Galvanic cell'), ctl('fig', 'left', CF.t('Left half-cell'), 'sel', p, {opts: HOPTS}) + ctl('fig', 'right', CF.t('Right half-cell'), 'sel', p, {opts: HOPTS}) + ctl('fig', 'cL', CF.t('Left concentration (M)'), 'num', p, {step: 0.1, min: 0.001}) + ctl('fig', 'cR', CF.t('Right concentration (M)'), 'num', p, {step: 0.1, min: 0.001})
      + ctl('fig', 'anion', CF.t('Salts'), 'sel', p, {opts: [['no3', CF.t('Nitrates')], ['so4', CF.t('Sulfates')]]}) + ctl('fig', 'salt', CF.t('Salt bridge'), 'sel', p, {opts: [['KNO3', 'KNO₃'], ['NaNO3', 'NaNO₃'], ['KCl', 'KCl'], ['Na2SO4', 'Na₂SO₄'], ['none', CF.t('Unlabeled')]]})
      + ctl('fig', 'meter', CF.t('Meter'), 'sel', p, {opts: [['reading', CF.t('Voltmeter with reading')], ['blank', CF.t('Voltmeter, no reading')], ['bulb', CF.t('Light bulb')]]}) + ctl('fig', 'ionFlow', CF.t('Ion flow in the salt bridge'), 'chk', p) + ctl('fig', 'showConc', CF.t('Concentrations on the labels'), 'chk', p) + ctl('fig', 'bridgeLabel', CF.t('Label the salt bridge'), 'chk', p))
    + FS(CF.t('Electrolytic cell'), ctl('fig', 'ely', CF.t('Setup'), 'sel', p, {opts: Object.entries(ELY_NAMES)}) + ctl('fig', 'inert', CF.t('Inert electrodes'), 'sel', p, {opts: [['Pt', CF.t('Platinum')], ['C', CF.t('Graphite')]]}) + ctl('fig', 'anodeSide', CF.t('Anode on the'), 'sel', p, {opts: [['left', CF.t('Left')], ['right', CF.t('Right')]]})
      + ctl('fig', 'products', CF.t('Show products (bubbles, plating)'), 'chk', p) + ctl('fig', 'productLabels', CF.t('Name the products'), 'chk', p) + ctl('fig', 'heat', CF.t('Heat under molten salts'), 'chk', p) + ctl('fig', 'supplyLabel', CF.t('Label the power supply'), 'chk', p) + ctl('fig', 'Emin', CF.t('Minimum voltage on the label'), 'chk', p)
      + ctl('fig', 'current', CF.t('Current for the key (A)'), 'num', p, {step: 0.1, min: 0}) + ctl('fig', 'minutes', CF.t('Time for the key (min)'), 'num', p, {step: 1, min: 0}))
    + FS(CF.t('Labels'), ctl('fig', 'roles', CF.t('Anode and cathode'), 'sel', p, {opts: [['full', CF.t('Name and process')], ['name', CF.t('Name only')], ['blank', CF.t('Blanks to fill in')], ['none', CF.t('None')]]}) + ctl('fig', 'signs', CF.t('Signs (+/−)'), 'chk', p) + ctl('fig', 'eFlow', CF.t('Electron flow arrows'), 'chk', p)
      + ctl('fig', 'electrodeLabels', CF.t('Electrode labels'), 'chk', p) + ctl('fig', 'solLabels', CF.t('Solution labels'), 'chk', p) + ctl('fig', 'halfEqs', CF.t('Half-reactions'), 'chk', p)),
  numeric: ['cL', 'cR', 'current', 'minutes'],
  varyDefaults: {vPair: true},
  varyControls: o => ctl('vt', 'vPair', CF.t('Different metals on each form'), 'chk', o),
  vary: (base, o, r, n) => { const metals = ['zn', 'cu', 'ag', 'ni', 'fe', 'pb', 'sn', 'mg', 'al', 'co', 'cd']; return Array.from({length: n}, () => { if (!o.vPair) return {...base}; if (base.cell === 'electrolytic') return {...base, ely: CF.shuffle(r, Object.keys(ELY))[0]}; const [a, b] = CF.shuffle(r, metals); return {...base, left: a, right: b}; }); },
  fileName: p => p.cell === 'electrolytic' ? 'electrolysis-' + p.ely : `galvanic-${p.left}-${p.right}`,
  test: {cellCalc, HALF, ELY, halfEq}
});
})();

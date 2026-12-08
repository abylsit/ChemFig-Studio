/* Photoelectron spectra from tabulated binding energies. */
(function () {
'use strict';
const {f, sup, text, frame, niceCeil, ctl, fs: FS, tw} = CF;
const EL = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc'];
const ELN = ['', CF.t('hydrogen'), CF.t('helium'), CF.t('lithium'), CF.t('beryllium'), CF.t('boron'), CF.t('carbon'), CF.t('nitrogen'), CF.t('oxygen'), CF.t('fluorine'), CF.t('neon'), CF.t('sodium'), CF.t('magnesium'), CF.t('aluminum'), CF.t('silicon'), CF.t('phosphorus'), CF.t('sulfur'), CF.t('chlorine'), CF.t('argon'), CF.t('potassium'), CF.t('calcium'), CF.t('scandium')];
// Binding energies, MJ/mol, order 1s 2s 2p 3s 3p 4s 3d. Elements 1-20 match the Photoelectron Spectra sim.
const BE = [[], [1.31], [2.37], [6.26, 0.52], [11.5, 0.90], [19.3, 1.36, 0.80], [28.6, 1.72, 1.09], [39.6, 2.45, 1.40], [52.6, 3.12, 1.31], [67.2, 3.88, 1.68], [84.0, 4.68, 2.08], [104, 6.84, 3.67, 0.50], [126, 9.07, 5.31, 0.74], [151, 12.1, 7.19, 1.09, 0.58], [178, 15.1, 10.3, 1.46, 0.79], [208, 18.7, 13.5, 1.95, 1.01], [239, 22.7, 16.5, 2.05, 1.00], [273, 26.8, 20.2, 2.44, 1.25], [309, 31.5, 24.1, 2.82, 1.52], [347, 37.1, 29.1, 3.93, 2.38, 0.42], [390, 42.7, 34.0, 4.65, 2.90, 0.59], [433, 48.5, 39.2, 5.44, 3.24, 0.63, 0.77]];
const SHELLS = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10]];
const peaksOf = Z => { let left = Z; const pk = []; SHELLS.forEach(([n, cap], i) => { if (left <= 0) return; const e = Math.min(cap, left); left -= e; pk.push({sub: n, n: e, E: BE[Z][i]}); }); return pk; };
function render(p, S, W, H, cm) {
  const Z = +p.Z, pk = peaksOf(Z); const Es = pk.map(q => q.E);
  const emin = Math.min(...Es), emax = Math.max(...Es); const brk = p.scale === 'broken' && pk.length > 1; const log = p.scale === 'log';
  // broken axis: split peaks at large energy ratios (up to 3 segments); the lowest segment starts at 0 and gets the most room
  let segsDef = null;
  if (brk) { const srt = [...Es].sort((x, y) => x - y); const gaps = [];
    for (let i = 0; i < srt.length - 1; i++) gaps.push({i, r: srt[i + 1] / srt[i]});
    const cut = gaps.filter(g => g.r > 3.5 && srt[g.i + 1] > 8).sort((x, y) => y.r - x.r).slice(0, 2).map(g => g.i).sort((x, y) => x - y);
    if (!cut.length) cut.push(gaps.sort((x, y) => y.r - x.r)[0].i);
    const groups = []; let st0 = 0; for (const c of cut) { groups.push(srt.slice(st0, c + 1)); st0 = c + 1; } groups.push(srt.slice(st0));
    const gapW = 0.05, hiW = groups.slice(1).map(g => g.length > 1 ? 0.3 : 0.2); const loW = 1 - hiW.reduce((x, y) => x + y, 0) - gapW * hiW.length;
    let u = 0; segsDef = groups.map((g, k) => { const lo = k === 0 ? 0 : Math.min(...g) * 0.88, hi = k === 0 ? niceCeil(Math.max(...g) * 1.15) : Math.max(...g) * 1.1; const w = k === 0 ? loW : hiW[k - 1];
      const d = {lo, hi, u0: u, u1: u + w}; u += w + gapW; return d; }); }
  const U = brk ? E => { let best = segsDef[0]; for (const d of segsDef) if (E >= d.lo - (d.hi - d.lo) * 0.2) best = d; return best.u0 + (best.u1 - best.u0) * (Math.max(E, best.lo) - best.lo) / (best.hi - best.lo); } : E => E;
  const x0 = brk ? 0 : log ? 10 ** (Math.floor(Math.log10(emin / 1.6) * 2) / 2) : 0, x1 = brk ? 1 : log ? 10 ** (Math.ceil(Math.log10(emax * 1.6) * 2) / 2) : niceCeil(emax * 1.08);
  const nmax = Math.max(...pk.map(q => q.n)); const labLines = (p.sub || p.cnt ? 1 : 0) + (p.ev ? 1 : 0); const y1 = nmax + 1 + labLines * 0.9;
  let xt = null;
  if (log) { xt = []; for (let d = Math.floor(Math.log10(x0)); d <= Math.ceil(Math.log10(x1)); d++) for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9]) { const v = m * 10 ** d; if (v < x0 * 0.999 || v > x1 * 1.001) continue; xt.push({v, l: m === 1 ? String(+v.toPrecision(3)) : '', minor: m !== 1}); } }
  if (brk) { xt = []; segsDef.forEach((d, k) => { const nn = CF.nice(d.lo, d.hi, k === 0 ? 4 : 2); nn.t.filter(v => v >= d.lo - 1e-9 && v <= d.hi + 1e-9).forEach(v => xt.push({v: U(v), l: String(+v.toFixed(CF.decs(nn.step)))})); }); }
  const yt = []; for (let v = 0; v <= Math.floor(y1); v += (nmax > 6 ? 2 : 1)) yt.push({v, l: String(v)});
  const nm = p.hideName ? CF.t('element X') : `${ELN[Z]} (${EL[Z]})`;
  const fr = frame(S, W, H, {x0, x1, y0: 0, y1, log, rev: p.dir === 'left', xt, yt, noXl: !p.tickVals, noYl: !p.tickVals, yw: p.tickVals ? 4.2 : 2.6,
    xl: cm.xl || CF.t`Binding energy (MJ/mol)${log ? CF.t(', log scale') : ''}`, yl: cm.yl || CF.t('Relative number of electrons'), title: CF.titleOf(cm, CF.t`Photoelectron spectrum of ${nm}`)});
  const X = brk ? E => fr.X(U(E)) : fr.X, {Y} = fr; const fs = S.fs, sfs = fs * 0.88;
  const lx0 = Math.log10(log ? x0 : Math.max(emin / 4, 1e-3)), lx1 = Math.log10(x1);
  const segOf = E => segsDef.reduce((b0, d) => E >= d.lo - (d.hi - d.lo) * 0.2 ? d : b0, segsDef[0]);
  const sigOf = r => { if (!brk) return p.w * x1 * 0.4; const d = segOf(r.E); return p.w * 0.4 * (d.hi - d.lo) * (0.6 / (d.u1 - d.u0)) * 0.7; };
  const G = x => pk.reduce((s, r) => { const d = log ? (Math.log10(x) - Math.log10(r.E)) / p.w : (x - r.E) / sigOf(r); return s + r.n * Math.exp(-0.5 * d * d); }, 0);
  const segs = []; const N = 2400;
  if (brk) { for (const [a, b2] of segsDef.map(d => [d.lo, d.hi])) { const seg = []; for (let i = 0; i <= N / 2; i++) { const x = a + (b2 - a) * i / (N / 2); seg.push([x, G(x)]); } pk.forEach(q => { if (q.E >= a && q.E <= b2) seg.push([q.E, G(q.E)]); }); seg.sort((m, n2) => m[0] - n2[0]); segs.push(seg); } }
  else { const seg = []; for (let i = 0; i <= N; i++) { const x = log ? 10 ** (lx0 + (lx1 - lx0) * i / N) : x1 * i / N; seg.push([x, G(x)]); } for (const q of pk) seg.push([q.E, G(q.E)]); seg.sort((a, b) => a[0] - b[0]); segs.push(seg); }
  const pts = segs.flat();
  let body = '';
  segs.forEach(seg => { const line = seg.map((q, i) => (i ? 'L' : 'M') + f(X(Math.max(q[0], 1e-9))) + ',' + f(Y(q[1]))).join('');
    if (p.fill && S.fill !== 'none') body += `<path d="${line}L${f(X(seg[seg.length - 1][0]))},${f(Y(0))}L${f(X(Math.max(seg[0][0], 1e-9)))},${f(Y(0))}Z" fill="${S.fill}" stroke="none"/>`;
    body += `<path d="${line}" fill="none" stroke="${S.curve}" stroke-width="${f(S.lw * 1.4)}" stroke-linejoin="round"/>`; });
  let brkMarks = '';
  if (brk) { const yb = Y(0), h = fs * 0.55; for (let k = 1; k < segsDef.length; k++) { const ga = fr.X(segsDef[k - 1].u1), gb = fr.X(segsDef[k].u0); const xa = Math.min(ga, gb), xb2 = Math.max(ga, gb);
    brkMarks += `<rect x="${f(xa + 1)}" y="${f(yb - S.lw * 2)}" width="${f(xb2 - xa - 2)}" height="${f(S.lw * 4)}" fill="#fff"/>` + [xa, xb2].map(x => `<line x1="${f(x - h * 0.35)}" y1="${f(yb + h * 0.6)}" x2="${f(x + h * 0.35)}" y2="${f(yb - h * 0.6)}" stroke="#000" stroke-width="${f(S.lw)}"/>`).join(''); } }
  let ann = ''; const placed = [];
  [...pk].sort((a, b) => X(a.E) - X(b.E)).forEach(q => {
    const x = X(q.E); const lines = []; if (p.ev) lines.push(String(q.E));
    if (p.sub && p.cnt) lines.push(q.sub + sup(q.n)); else if (p.sub) lines.push(q.sub); else if (p.cnt) lines.push(String(q.n));
    if (!lines.length) return;
    const hw = Math.max(...lines.map(l => tw(l, sfs))) / 2 + 2, lh = sfs * 1.2, bh = lines.length * lh;
    let yTop = Y(G(q.E)); for (const pt of pts) if (Math.abs(X(Math.max(pt[0], 1e-9)) - x) < hw) yTop = Math.min(yTop, Y(pt[1]));
    let bot = yTop - sfs * 0.35; let moved = true;
    while (moved) { moved = false; for (const o of placed) if (Math.abs(o.x - x) < o.hw + hw && bot > o.top - 1 && bot - bh < o.bot + 1) { bot = o.top - 2; moved = true; } }
    placed.push({x, hw, bot, top: bot - bh});
    ann += text(x, bot - bh + sfs * 0.95, lines, {fs: sfs, a: 'middle', halo: true, id: 'pk' + q.sub});
  });
  const cfg = pk.map(q => q.sub + sup(q.n)).join(' ');
  const facts = [CF.t`Element: ${ELN[Z]} (${EL[Z]}), Z = ${Z}`, CF.t`Electron configuration: ${cfg}`, ...pk.map(q => CF.t`${q.sub}: ${q.n} e⁻, binding energy ≈ ${q.E} MJ/mol`), CF.t`Peaks from left to right on the figure: ${(p.dir === 'left' ? [...pk].sort((a, b) => b.E - a.E) : [...pk].sort((a, b) => a.E - b.E)).map(q => q.sub).join(', ')}`];
  return {body: fr.under + body + fr.over + brkMarks + ann, facts, key: `${ELN[Z]} (${EL[Z]}), ${cfg}`};
}
CF.register({
  render, id: 'pes', label: CF.t('PES spectrum'), group: 'Graphs',
  defaults: {Z: 11, dir: 'left', scale: 'broken', w: 0.03, sub: true, cnt: true, ev: false, hideName: false, fill: true, tickVals: true},
  note: CF.t('Binding energies are approximate values from standard teaching tables; peak height is proportional to the number of electrons.'),
  controls: p => FS(CF.t('Element'), ctl('fig', 'Z', CF.t('Element'), 'sel', p, {opts: EL.slice(1).map((e, i) => [i + 1, `${i + 1}  ${e}, ${ELN[i + 1]}`])}) + ctl('fig', 'dir', CF.t('Energy axis'), 'sel', p, {opts: [['left', CF.t('Increases to the left (AP style)')], ['right', CF.t('Increases to the right')]]}) + ctl('fig', 'scale', CF.t('Energy scale'), 'sel', p, {opts: [['log', CF.t('Logarithmic')], ['broken', CF.t('Linear with a break (AP style)')], ['linear', CF.t('Linear')]]}) + ctl('fig', 'w', CF.t('Peak width'), 'num', p, {step: 0.005, min: 0.005}))
    + FS(CF.t('Annotations'), ctl('fig', 'sub', CF.t('Label subshells'), 'chk', p) + ctl('fig', 'cnt', CF.t('Show electron counts'), 'chk', p) + ctl('fig', 'ev', CF.t('Show binding energies'), 'chk', p) + ctl('fig', 'fill', CF.t('Fill peaks'), 'chk', p) + ctl('fig', 'tickVals', CF.t('Numbers on axes'), 'chk', p) + ctl('fig', 'hideName', CF.t('Hide element identity'), 'chk', p)),
  numeric: ['Z'],
  varyDefaults: {zLo: 3, zHi: 20},
  varyControls: o => ctl('vt', 'zLo', CF.t('Elements from Z'), 'num', o, {step: 1, min: 1}) + ctl('vt', 'zHi', CF.t('to Z'), 'num', o, {step: 1, min: 1}),
  vary: (base, o, r, n) => { const lo = Math.max(1, Math.min(o.zLo, o.zHi)), hi = Math.min(21, Math.max(o.zLo, o.zHi)); const zs = CF.shuffle(r, Array.from({length: hi - lo + 1}, (_, i) => lo + i)); const out = []; for (let i = 0; i < n; i++) out.push({...base, Z: zs[i % zs.length]}); return out; },
  fileName: p => 'pes-' + EL[p.Z],
  test: {peaksOf}
});
})();

/* Potential energy vs internuclear distance (Morse curves from bond enthalpy, bond length and force constant). */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// bond enthalpy kJ/mol, bond length pm, force constant N/m
const BONDS = {H2: [436, 74, 575], HF: [567, 92, 966], HCl: [431, 127, 516], HBr: [366, 141, 412], HI: [298, 161, 314], F2: [158, 142, 470], Cl2: [242, 199, 323], Br2: [193, 228, 246], I2: [151, 267, 172], N2: [945, 110, 2295], O2: [498, 121, 1177]};
const NA = 6.022e23;
const aOf = (De, k) => Math.sqrt(k / (2 * De * 1000 / NA)) * 1e-12; // per pm
const V = (r, De, re, a) => { const e = Math.exp(-a * (r - re)); return De * ((1 - e) * (1 - e) - 1); };
const mols = p => { const L = String(p.list || '').split(/[,\s]+/).filter(k => BONDS[k]); return L.length ? L : [p.mol in BONDS ? p.mol : 'H2']; };
function bondRender(p, S, W, H, cm) {
  const ks = mols(p); const D = ks.map(k => { const [De, re, kk] = BONDS[k]; return {k, De, re, a: aOf(De, kk)}; });
  const Dmax = Math.max(...D.map(d => d.De)), rmax = Math.max(+p.rmax || 0, CF.niceCeil(Math.max(...D.map(d => d.re + 3.6 / d.a))));
  const y0 = -CF.niceCeil(Dmax * 1.12), y1 = CF.niceCeil(Dmax * (p.cartoons ? 0.75 : 0.55));
  const num = p.numbers; const lettered = p.labels === 'letters';
  const fr = CF.frame(S, W, H, {x0: 0, x1: rmax, y0, y1, noXl: !num, noYl: !num, yw: num ? 4.6 : 2.6, xl: cm.xl || CF.t('Internuclear distance (pm)'), yl: cm.yl || CF.t('Potential energy (kJ/mol)'),
    title: CF.titleOf(cm, ks.length === 1 && !lettered ? CF.t`Potential energy of ${ks[0]}` : CF.t('Potential energy vs internuclear distance'))});
  const {X, Y} = fr; const fs = S.fs; let body = '';
  body += `<line x1="${f(fr.L)}" y1="${f(Y(0))}" x2="${f(fr.L + fr.pw)}" y2="${f(Y(0))}" stroke="#000" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="4 3"/>`;
  const legend = [];
  D.forEach((d, i) => { const sr = CF.series(S, i, S.curve); let path = '', started = false;
    for (let j = 0; j <= 600; j++) { const r = rmax * j / 600; if (r <= 0) continue; const v = V(r, d.De, d.re, d.a); if (v > y1) { started = false; continue; } path += (started ? 'L' : 'M') + f(X(r)) + ',' + f(Y(v)); started = true; }
    body += `<path d="${path}" fill="none" stroke="${sr.c}" stroke-width="${f(S.lw * 1.5)}"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''} stroke-linejoin="round"/>`;
    const name = lettered ? String.fromCharCode(65 + i) : d.k; legend.push({name, c: sr.c, dash: sr.dash});
    if (p.marks) { const xm = X(d.re), ym = Y(-d.De);
      body += `<line x1="${f(xm)}" y1="${f(ym)}" x2="${f(xm)}" y2="${f(Y(y0))}" stroke="${sr.c}" stroke-width="${f(S.lw * 0.7)}" stroke-dasharray="3 3"/>`;
      body += `<circle cx="${f(xm)}" cy="${f(ym)}" r="${f(S.lw * 1.8)}" fill="${sr.c}"/>`;
      if (ks.length === 1) { const xa = fr.L + fr.pw * 0.94, ac = S.mode === 'color' ? S.acc : '#000';
        body += `<line x1="${f(xm)}" y1="${f(ym)}" x2="${f(xa + fs * 0.4)}" y2="${f(ym)}" stroke="${ac}" stroke-width="${f(S.lw * 0.6)}" stroke-dasharray="2 3"/>` + CF.arrow(xa, Y(0), xa, ym, {both: true, w: S.lw * 0.8, hl: fs * 0.55, c: ac});
        body += text(xa - fs * 0.5, (Y(0) + ym) / 2 + fs * 0.35, num ? [CF.t`Bond energy`, CF.t`${d.De} kJ/mol`] : CF.t('Bond energy'), {fs: fs * 0.9, a: 'end', id: 'be', halo: true});
        const lengthY = Y(y0) - fs * (CF.lang === 'kk' ? 0.32 : 0.6);
        body += text(xm + fs * 0.4, lengthY, num ? CF.t`Bond length ${d.re} pm` : CF.t('Bond length'), {fs: fs * 0.9, id: 'bl', halo: true}); } } });
  if (p.cartoons && D.length) { const d = D[0]; const ppp = fr.pw / rmax; const rad0 = d.re / 2 * ppp * 1.12; const sc = Math.min(1, fs * 1.1 / rad0); const rad = rad0 * sc; const col = S.mode === 'color' ? '#9ec5ea' : '#ddd';
    let lo = d.re * 0.2, hi = d.re; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (V(m, d.De, d.re, d.a) > y1 * 0.45) lo = m; else hi = m; }
    [[hi, 'close'], [d.re, 'eq'], [Math.min(rmax * 0.85, d.re + 3.2 / d.a), 'far']].forEach(([r, id]) => { const v = Math.min(V(r, d.De, d.re, d.a), y1); const cx = X(r) + (id === 'close' ? rad * 1.6 : 0), cy = Math.max(fr.T + rad + 2, Y(v) - rad - fs * (id === 'eq' ? 0.9 : 0.7));
      const half = r / 2 * ppp * sc; let g = '';
      [-1, 1].forEach(z => { g += `<circle cx="${f(cx + z * half)}" cy="${f(cy)}" r="${f(rad)}" fill="${col}" fill-opacity="0.75" stroke="#000" stroke-width="${f(S.lw * 0.7)}"/>`; g += `<circle cx="${f(cx + z * half)}" cy="${f(cy)}" r="${f(Math.max(1.2, rad * 0.12))}" fill="#000"/>`; });
      body += `<g data-lid="atoms-${id}"${CF.off['atoms-' + id] ? ` transform="translate(${f(CF.off['atoms-' + id][0])} ${f(CF.off['atoms-' + id][1])})"` : ''}>${g}</g>`; }); }
  if (p.regions && D.length) { const d = D[0]; body += text(X(d.re * 0.55), Y(y1 * 0.5), CF.t('Repulsion'), {fs: fs * 0.85, a: 'end', c: S.mute, id: 'rep'}) + text(X(Math.min(rmax * 0.6, d.re + 1.7 / d.a)), Y(-d.De * 0.8), CF.t('Attraction'), {fs: fs * 0.85, a: 'middle', c: S.mute, id: 'att'}); }
  if (D.length > 1) body += CF.legend(S, fr, legend, 'br', 'legend');
  const facts = D.map((d, i) => CF.t`${lettered ? String.fromCharCode(65 + i) + CF.t(' is ') : ''}${d.k}: bond energy ${d.De} kJ/mol, bond length ${d.re} pm`);
  if (D.length > 1) { const s = [...D].sort((a, b) => b.De - a.De); facts.push(CF.t`Strongest bond (deepest well): ${s[0].k}; longest bond: ${[...D].sort((a, b) => b.re - a.re)[0].k}`); }
  facts.push(CF.t('At the minimum, attraction and repulsion balance; energy must be added equal to the well depth to separate the atoms'));
  return {body: fr.under + body + fr.over, facts, key: facts.slice(0, D.length).join('; ')};
}
CF.register({
  render: bondRender, id: 'bondpe', label: CF.t('Bond energy curve'), group: 'Graphs',
  defaults: {mol: 'H2', list: '', numbers: true, marks: true, cartoons: true, regions: false, labels: 'formula', rmax: 0},
  note: CF.t('Curves are Morse potentials built from the bond enthalpy, bond length and vibrational force constant of each molecule. Several molecules: type H2, Cl2, HCl and so on. Letters hide the identities for "which curve is which" questions.'),
  controls: p => FS(CF.t('Molecules'), ctl('fig', 'mol', CF.t('Molecule'), 'sel', p, {opts: Object.keys(BONDS).map(k => [k, k])}) + ctl('fig', 'list', CF.t('Or several (H2, Cl2, HCl...)'), 'text', p, {wide: true}) + ctl('fig', 'labels', CF.t('Curve names'), 'sel', p, {opts: [['formula', CF.t('Formulas')], ['letters', CF.t('Letters (identity in the key)')]]}) + ctl('fig', 'rmax', CF.t('Distance axis to (pm, 0 = auto)'), 'num', p, {step: 50, min: 0}))
    + FS(CF.t('Annotations'), ctl('fig', 'marks', CF.t('Mark bond length and bond energy'), 'chk', p) + ctl('fig', 'cartoons', CF.t('Draw the atoms at three distances'), 'chk', p) + ctl('fig', 'regions', CF.t('Label repulsion and attraction'), 'chk', p) + ctl('fig', 'numbers', CF.t('Numbers on axes and labels'), 'chk', p)),
  numeric: ['rmax'],
  varyDefaults: {vMol: true},
  varyControls: o => ctl('vt', 'vMol', CF.t('Different molecules on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vMol) return {...base}; const keys = CF.shuffle(r, Object.keys(BONDS)); const cnt = mols(base).length; return cnt > 1 ? {...base, list: keys.slice(0, cnt).join(', ')} : {...base, list: '', mol: keys[0]}; }),
  fileName: p => 'bond-energy-' + (p.list ? 'set' : p.mol),
  test: {BONDS, V, aOf}
});
})();

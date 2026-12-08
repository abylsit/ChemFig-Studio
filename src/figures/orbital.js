/* Orbital box diagrams and electron configurations, with optional planted errors (Hund, Pauli, aufbau). */
(function () {
'use strict';
const {f, text, ctl, fs: FS, tw} = CF; const E = CF.E;
const ORD = E.ORDER;
function species(p) { const L = String(p.list || '').split(/[,;]+/).map(E.parseIon).filter(Boolean); return L.length ? L : [E.parseIon(p.el) || {Z: 8, q: 0}]; }
// boxes for one species: [{sub, boxes: [[up, down], ...]}]; err planted by kind
function boxesOf(cf) { return E.written(cf).sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b)).map(sub => { const n = E.CAP[sub[1]] / 2, e = cf[sub] || 0; const bx = []; for (let i = 0; i < n; i++) bx.push([i < e ? 1 : 0, i < e - n ? -1 : 0]); return {sub, boxes: bx}; }); }
// which errors are possible for a configuration
function errorOptions(cf) { const o = []; const subs = E.written(cf);
  if (subs.some(s => { const n = E.CAP[s[1]] / 2, e = cf[s]; return n > 1 && e >= 2 && e < 2 * n; })) o.push('hund');
  if (subs.some(s => cf[s] >= 2)) o.push('pauli');
  if (subs.length) o.push('aufbau'); return o; }
function plant(cf, kind, r) {
  const opts = errorOptions(cf); if (!opts.length) return {groups: boxesOf(cf), cf, msg: ''};
  if (kind === 'random' || !opts.includes(kind)) kind = CF.pick(r, opts);
  if (kind === 'aufbau') { // one electron sits in a higher subshell while a lower one is not full
    const subs = E.written(cf); const top = subs[subs.length - 1]; const c2 = {...cf}; c2[top]--; const nxt = ORD[ORD.indexOf(top) + 1]; c2[nxt] = (c2[nxt] || 0) + 1; if (!c2[top]) delete c2[top];
    return {groups: boxesOf(c2), cf: c2, msg: CF.t`one electron is placed in ${nxt} while ${top} is not full (violates the aufbau principle)`, kind}; }
  const g = boxesOf(cf);
  if (kind === 'hund') { const cand = g.filter(x => { const n = x.boxes.length, e = cf[x.sub]; return n > 1 && e >= 2 && e < 2 * n; }); const x = CF.pick(r, cand); const n = x.boxes.length, e = cf[x.sub];
    // pair electrons from the left before the other orbitals get one
    x.boxes = x.boxes.map((_, i) => [2 * i < e ? 1 : 0, 2 * i + 1 < e ? -1 : 0]);
    return {groups: g, cf, msg: CF.t`the ${x.sub} electrons are paired before every ${x.sub} orbital has one electron (violates Hund's rule)`, kind}; }
  const cand = []; g.forEach(x => x.boxes.forEach((b, i) => { if (b[0] && b[1]) cand.push([x, i]); })); const [x, i] = CF.pick(r, cand); x.boxes[i] = [1, 1];
  return {groups: g, cf, msg: CF.t`one ${x.sub} orbital holds two electrons with the same spin (violates the Pauli exclusion principle)`, kind};
}
function arrowsIn(x, y, b, spin, S, col) { const lw = Math.max(1, S.lw * 1.1); let g = ''; const h = b * 0.72, hl = b * 0.24;
  const one = (cx, dir) => { const y0 = y + b / 2 + dir * h / 2, y1 = y + b / 2 - dir * h / 2; // dir 1 = up
    g += `<line x1="${f(cx)}" y1="${f(y0)}" x2="${f(cx)}" y2="${f(y1)}" stroke="${col}" stroke-width="${f(lw)}"/>`;
    g += `<path d="M${f(cx)},${f(y1)} L${f(cx - dir * hl * 0.6)},${f(y1 + dir * hl)}" stroke="${col}" stroke-width="${f(lw)}" fill="none" stroke-linecap="round"/>`; };
  if (spin[0] && spin[1]) { one(x + b * 0.34, spin[0]); one(x + b * 0.66, spin[1]); } else if (spin[0]) one(x + b / 2, spin[0]); else if (spin[1]) one(x + b / 2, spin[1]);
  return g; }
function prep(sp, p, r) {
  const cf0 = E.config(sp.Z, sp.q, p.aufbauOnly); let pl = {groups: boxesOf(cf0), cf: cf0, msg: ''};
  if (p.error) pl = plant(cf0, p.error, r);
  let groups = pl.groups, core = '';
  if (p.core) { const tot = Object.values(cf0).reduce((s, v) => s + v, 0); for (const ng of [54, 36, 18, 10, 2]) { if (ng >= tot) continue; const cc = E.config(ng); if (Object.keys(cc).every(k => cf0[k] === cc[k])) { core = '[' + E.SYM[ng] + ']'; groups = groups.filter(g => !(g.sub in cc) || (pl.cf[g.sub] !== cc[g.sub]) || g.boxes.some(b => b[0] === 1 && b[1] === 1)); break; } } }
  return {sp, cf0, pl, groups, core};
}
function orbitalRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const r = CF.rng(+p.errSeed || 1);
  const list = species(p).map(sp => prep(sp, p, r)); const col = S.mode === 'color' ? S.curve : '#000';
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const facts = [];
  const nameOf = d => p.hideName ? (list.length > 1 ? CF.t('Species ') + String.fromCharCode(65 + list.indexOf(d)) : CF.t('Element X')) : E.SYM[d.sp.Z] + (d.sp.q ? '^{' + (Math.abs(d.sp.q) > 1 ? Math.abs(d.sp.q) : '') + (d.sp.q > 0 ? '+' : '-') + '}' : '');
  const cfgOf = d => E.configText(d.pl.cf, {noble: p.notation === 'noble', order: p.order, rich: true});
  const showBoxes = p.style !== 'config', showCfg = p.style === 'config' || p.style === 'both';
  const labW = p.rowLabel && p.style !== 'energy' ? Math.max(...list.map(d => CF.richW(CF.richSegs(nameOf(d) + ':'), fs, true))) + fs * 1.4 : fs * 0.4;
  const n = list.length; const rowH = (H - top - fs * 0.4) / n;
  list.forEach((d, i) => { const y0 = top + i * rowH; let g = '';
    if (showBoxes && p.style !== 'energy') {
      const nb = d.groups.reduce((s, x) => s + x.boxes.length, 0), ng = d.groups.length + (d.core ? 1.4 : 0);
      const avail = W - labW - fs * 0.8; const cfgH = showCfg ? fs * 2.2 : 0; const room = rowH - cfgH - fs * 0.6;
      const b = Math.min(avail / (nb + ng * 0.55 + 0.2), room / 1.7, fs * 2.6) * (p.size || 1);
      const blockH = b + (p.subLabels ? Math.min(fs, b * 0.6) * 1.5 : 0) + cfgH; const yb = y0 + (rowH - blockH) / 2;
      const contentW = nb * b + (ng - 1) * b * 0.55; let x = labW + (n === 1 ? Math.max(0, (avail - contentW) / 2) : 0);
      if (p.rowLabel) g += text(x - fs * 0.5, yb + b / 2 + fs * 0.35, nameOf(d) + ':', {fs, b: true, a: 'end', rich: true});
      const x00 = x;
      if (d.core) { g += text(x + b * 0.6, yb + b * 0.68, d.core, {fs: Math.min(fs * 1.05, b * 0.62), a: 'middle', b: true}); x += b * 1.4 + b * 0.55; }
      d.groups.forEach(gr => { const w = gr.boxes.length * b;
        gr.boxes.forEach((bx, k) => { g += `<rect x="${f(x + k * b)}" y="${f(yb)}" width="${f(b)}" height="${f(b)}" fill="#fff" stroke="#000" stroke-width="${f(Math.max(0.8, S.lw * 0.9))}"/>`; if (!p.blank) g += arrowsIn(x + k * b, yb, b, bx, S, col); });
        if (p.subLabels) g += text(x + w / 2, yb + b + Math.min(fs, b * 0.6) * 1.15, gr.sub, {fs: Math.min(fs, b * 0.6), a: 'middle'});
        x += w + b * 0.55; });
      if (showCfg) g += text(x00, yb + blockH - fs * 0.5, p.blankCfg ? CF.t('Electron configuration: ______________________') : cfgOf(d), {fs: fs * 1.0, id: 'cfg' + i, rich: true});
    } else if (p.style === 'energy') {
      if (p.rowLabel) g += text(fs * 0.4, y0 + fs * 1.1, nameOf(d), {fs, b: true, rich: true});
      // subshells stacked by filling order, columns by s p d f
      const subs = d.groups; const ranks = subs.map(g2 => ORD.indexOf(g2.sub)); const rmin = Math.min(...ranks), rmax = Math.max(...ranks);
      const ax = labW + fs * 2.2; const avail = W - ax - fs * 1.4; const levels = rmax - rmin + 1; const hRoom = rowH - fs * 1.6;
      const b = Math.min(hRoom / (levels * 1.35 + 0.4), avail / 21, fs * 2.4) * (p.size || 1);
      const colX = {s: ax + b * 0.8, p: ax + b * 3.4, d: ax + b * 8.6, f: ax + b * 15.2};
      const ybot = y0 + rowH - fs * 0.9, yOf = rk => ybot - (rk - rmin + 1) * (hRoom / (levels + 0.3));
      g += CF.arrow(ax - fs * 0.6, ybot, ax - fs * 0.6, y0 + fs * 0.5, {w: S.lw, hl: fs * 0.6}) + text(ax - fs * 1.0, (ybot + y0) / 2, CF.t('Energy'), {fs: fs * 0.9, a: 'middle', rot: -90});
      subs.forEach(gr => { const yb = yOf(ORD.indexOf(gr.sub)); const x0 = colX[gr.sub[1]];
        gr.boxes.forEach((bx, k) => { g += `<rect x="${f(x0 + k * b)}" y="${f(yb)}" width="${f(b)}" height="${f(b)}" fill="#fff" stroke="#000" stroke-width="${f(Math.max(0.8, S.lw * 0.9))}"/>`; if (!p.blank) g += arrowsIn(x0 + k * b, yb, b, bx, S, col); });
        if (p.subLabels) g += text(x0 + gr.boxes.length * b + b * 0.3, yb + b * 0.72, gr.sub, {fs: Math.min(fs, b * 0.7)}); });
    } else g += (p.rowLabel ? text(labW - fs * 0.5, y0 + rowH * 0.5 + fs * 0.35, nameOf(d) + ':', {fs, b: true, a: 'end', rich: true}) : '') + text(labW, y0 + rowH * 0.5 + fs * 0.35, p.blankCfg ? '______________________' : cfgOf(d), {fs: fs * 1.1, id: 'cfg' + i, rich: true});
    svg += `<g data-lid="row${i}"${CF.off['row' + i] ? ` transform="translate(${f(CF.off['row' + i][0])} ${f(CF.off['row' + i][1])})"` : ''}>${g}</g>`;
    const cf = d.cf0, up = E.unpaired(cf);
    const unpaired = up === 1 ? CF.t`${up} unpaired electron` : CF.t`${up} unpaired electrons`;
    const error = d.pl.msg ? CF.t`. Planted error: ${d.pl.msg}` : '';
    facts.push(CF.t`${E.ionText(E.SYM[d.sp.Z], d.sp.q)} (${E.NAME[d.sp.Z] || E.SYM[d.sp.Z]}${d.sp.q ? CF.t(' ion') : ''}): ${E.configText(cf)}; shorthand ${E.configText(cf, {noble: true})}; ${unpaired}, ${up ? CF.t('paramagnetic') : CF.t('diamagnetic')}${E.isException(d.sp.Z) && !p.aufbauOnly ? CF.t('; an exception to the aufbau order') : ''}${error}`); });
  return {body: svg, facts, key: facts.join(' | ')};
}
CF.register({
  render: orbitalRender, id: 'orbital', label: CF.t('Orbital diagrams'), group: 'Atoms',
  defaults: {el: 'O', list: '', style: 'both', notation: 'full', order: 'fill', core: false, subLabels: true, rowLabel: true, blank: false, blankCfg: false, hideName: false, error: '', errSeed: 1, aufbauOnly: false, size: 1},
  note: CF.t('Type an element or ion such as Fe, Fe3+ or O2-, or several separated by commas for a row each. Cations lose electrons from the highest n first (4s before 3d). Cr, Cu, Mo and Ag use their real configurations unless you turn on "aufbau order only". A planted error puts one Hund, Pauli or aufbau mistake in the boxes for students to find; the key names it.'),
  controls: p => FS(CF.t('Species'), ctl('fig', 'el', CF.t('Element or ion'), 'text', p, {ph: 'Fe3+'}) + ctl('fig', 'list', CF.t('Or several (N, O, Fe3+)'), 'text', p, {wide: true}) + ctl('fig', 'aufbauOnly', CF.t('Aufbau order only (no Cr and Cu exceptions)'), 'chk', p))
    + FS(CF.t('Drawing'), ctl('fig', 'style', CF.t('Show'), 'sel', p, {opts: [['both', CF.t('Boxes and configuration')], ['boxes', CF.t('Boxes only')], ['energy', CF.t('Boxes on an energy scale')], ['config', CF.t('Configuration only')]]}) + ctl('fig', 'notation', CF.t('Configuration'), 'sel', p, {opts: [['full', CF.t('Full (1s² 2s² 2p⁴)')], ['noble', CF.t('Noble gas shorthand ([He] 2s² 2p⁴)')]]})
      + ctl('fig', 'order', CF.t('Write subshells'), 'sel', p, {opts: [['fill', CF.t('In filling order (4s before 3d)')], ['shell', CF.t('By shell (3d before 4s)')]]}) + ctl('fig', 'core', CF.t('Noble gas core in place of inner boxes'), 'chk', p) + ctl('fig', 'subLabels', CF.t('Subshell labels'), 'chk', p) + ctl('fig', 'size', CF.t('Box size (× auto)'), 'num', p, {step: 0.1, min: 0.3}))
    + FS(CF.t('Quiz options'), ctl('fig', 'blank', CF.t('Empty boxes (students fill in arrows)'), 'chk', p) + ctl('fig', 'blankCfg', CF.t('Blank line for the configuration'), 'chk', p) + ctl('fig', 'rowLabel', CF.t('Label each row'), 'chk', p) + ctl('fig', 'hideName', CF.t('Hide the identity'), 'chk', p)
      + ctl('fig', 'error', CF.t('Planted error'), 'sel', p, {opts: [['', CF.t('None')], ['random', CF.t('Random kind')], ['hund', CF.t("Hund's rule")], ['pauli', CF.t('Pauli exclusion')], ['aufbau', CF.t('Aufbau principle')]]}) + ctl('fig', 'errSeed', CF.t('Error seed'), 'num', p, {step: 1})),
  numeric: ['errSeed'],
  varyDefaults: {zLo: 5, zHi: 30, ions: false},
  varyControls: o => ctl('vt', 'zLo', CF.t('Elements from Z'), 'num', o, {step: 1, min: 1}) + ctl('vt', 'zHi', CF.t('to Z'), 'num', o, {step: 1, min: 1}) + ctl('vt', 'ions', CF.t('Common ions too'), 'chk', o),
  vary: (base, o, r, n) => { const lo = Math.max(1, Math.min(o.zLo, o.zHi)), hi = Math.min(56, Math.max(o.zLo, o.zHi)); const ION = {3: 1, 4: 2, 7: -3, 8: -2, 9: -1, 11: 1, 12: 2, 13: 3, 15: -3, 16: -2, 17: -1, 19: 1, 20: 2, 26: 3, 29: 2, 30: 2, 25: 2, 27: 2, 28: 2, 24: 3, 35: -1, 47: 1};
    const zs = CF.shuffle(r, Array.from({length: hi - lo + 1}, (_, i) => lo + i)); return Array.from({length: n}, (_, i) => { const Z = zs[i % zs.length]; const q = o.ions && ION[Z] && r() < 0.5 ? ION[Z] : 0; return {...base, list: '', el: E.SYM[Z] + (q ? (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-') : ''), errSeed: Math.floor(r() * 1000)}; }); },
  fileName: p => 'orbitals-' + (p.list ? 'set' : String(p.el).replace(/[^A-Za-z0-9]/g, '')),
  test: {boxesOf, plant, species}
});
})();

/* Paper and thin-layer chromatography plates with spots, baseline, solvent front, ruler and Rf values. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
const NAMED = {red: '#d62728', blue: '#1f4fa3', yellow: '#e8b800', green: '#2e8b57', orange: '#ef7d00', purple: '#8e44ad', violet: '#8e44ad', pink: '#e75480', brown: '#8b5a2b', black: '#222'};
const presetLabels = {Red: CF.t('Red'), Blue: CF.t('Blue'), Yellow: CF.t('Yellow'), Mix: CF.t('Mix')};
const SPOT = ['#d62728', '#1f4fa3', '#e0a000', '#2e8b57', '#8e44ad', '#e07b00', '#00838f', '#c2185b'];
function parseLanes(s) { return String(s || '').split(';').map(t => t.trim()).filter(Boolean).map(t => { const i = t.indexOf(':'); const lab = i < 0 ? '' : t.slice(0, i).trim(); const rf = (i < 0 ? t : t.slice(i + 1)).split(',').map(x => parseFloat(x)).filter(x => isFinite(x) && x > 0 && x < 1); return {lab, rf}; }); }
function chromaRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.6; const lanes = parseLanes(p.lanes); if (!lanes.length) lanes.push({lab: 'A', rf: [0.5]});
  const front = Math.max(2, +p.front || 8), base = 1.5, plateH = base + front + 1.0; const laneW = 2.0, plateW = lanes.length * laneW + 0.6;
  const capH = fs * 2.2, rulerW = p.ruler ? (p.chamber ? 2.8 : 2.2) : 0, sideW = p.labelLines ? 5.2 : 0.6;
  const k = Math.min((H - top - capH - fs * 0.6) / (plateH + (p.chamber ? 1.0 : 0)), (W - fs) / (plateW + rulerW + sideW + 0.4));
  const totalW = (plateW + rulerW + sideW) * k; const x0 = (W - totalW) / 2 + rulerW * k, yBot = H - capH - (p.chamber ? 0.6 * k : 0);
  const Xc = c => x0 + c * k, Yc = c => yBot - c * k; const col = S.mode === 'color'; const lw = Math.max(0.8, S.lw);
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  // the same Rf in different lanes is the same substance, so it gets the same color
  const allRf = [...new Set(lanes.flatMap(l => l.rf.map(v => v.toFixed(2))))].sort(); const cmap = {}; lanes.forEach(l => { const nm = NAMED[l.lab.toLowerCase().replace(/ dye$/, '')]; if (nm && l.rf.length === 1) cmap[l.rf[0].toFixed(2)] = nm; });
  let pi = 0; allRf.forEach(v => { if (!cmap[v]) { while (Object.values(cmap).includes(SPOT[pi % SPOT.length]) && pi < 16) pi++; cmap[v] = SPOT[pi++ % SPOT.length]; } }); const colOf = v => col ? cmap[v.toFixed(2)] : '#555';
  if (p.chamber) { const sol = 0.8; const bx0 = Xc(-0.5), bx1 = Xc(plateW + 0.5), byT = Yc(plateH + 0.6), byB = yBot + 0.4 * k;
    svg += `<rect x="${f(bx0)}" y="${f(Yc(sol))}" width="${f(bx1 - bx0)}" height="${f(byB - Yc(sol))}" fill="${col ? '#dcebfa' : '#eee'}"/>`;
    svg += `<path d="M${f(bx0)},${f(byT)} V${f(byB)} H${f(bx1)} V${f(byT)}" fill="none" stroke="#000" stroke-width="${f(lw * 1.3)}"/><rect x="${f(bx0 - k * 0.2)}" y="${f(byT - k * 0.3)}" width="${f(bx1 - bx0 + k * 0.4)}" height="${f(k * 0.3)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/>`; }
  const paper = p.medium === 'paper'; svg += `<rect x="${f(Xc(0))}" y="${f(Yc(plateH))}" width="${f(plateW * k)}" height="${f(plateH * k)}" fill="${paper ? '#fff' : col ? '#f1f1ea' : '#f4f4f4'}" stroke="#000" stroke-width="${f(lw)}"/>`;
  if (p.chamber) svg += `<rect x="${f(Xc(0))}" y="${f(Yc(base + front))}" width="${f(plateW * k)}" height="${f((base + front) * k)}" fill="${col ? '#cfe3f7' : '#e6e6e6'}" fill-opacity="0.35"/>`;
  // baseline in pencil and the solvent front
  svg += `<line x1="${f(Xc(0))}" y1="${f(Yc(base))}" x2="${f(Xc(plateW))}" y2="${f(Yc(base))}" stroke="#666" stroke-width="${f(lw * 0.8)}"/>`;
  if (p.showFront) svg += `<line x1="${f(Xc(0))}" y1="${f(Yc(base + front))}" x2="${f(Xc(plateW))}" y2="${f(Yc(base + front))}" stroke="${col ? '#1f4fa3' : '#000'}" stroke-width="${f(lw * 0.9)}" stroke-dasharray="5 3"/>`;
  const facts = [];
  const label = l => Object.hasOwn(presetLabels, l.lab) ? presetLabels[l.lab] : l.lab;
  lanes.forEach((l, i) => { const cx = Xc(0.3 + laneW * (i + 0.5)); svg += `<circle cx="${f(cx)}" cy="${f(Yc(base))}" r="${f(Math.max(1.2, k * 0.06))}" fill="#666"/>`;
    const dists = l.rf.map(v => Math.round(v * front * 10) / 10);
    dists.forEach((d, j) => { const v = l.rf[j]; const cy = Yc(base + d); const rx = k * 0.32, ry = k * 0.22; const c = colOf(v);
      svg += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" fill-opacity="${col ? 0.85 : 0.6}" stroke="${col ? c : '#000'}" stroke-width="${f(lw * 0.6)}"/>`;
      if (p.showRf) svg += text(cx + rx + fs * 0.25, cy + fs * 0.3, (d / front).toFixed(2), {fs: fs * 0.75, halo: true, id: `rf${i}-${j}`}); });
    const caption = label(l);
    const captionSize = caption === l.lab ? Math.min(fs, laneW * k * 0.95 / Math.max(1, caption.length * 0.6)) : fs * Math.min(1, laneW * k * 0.84 / CF.tw(caption, fs, true, S.font));
    svg += text(cx, yBot + (p.chamber ? 0.4 * k : 0) + fs * 1.4, caption, {fs: captionSize, a: 'middle', b: true, id: 'lane' + i, rich: 'auto'});
    facts.push(`${label(l) || CF.t`Lane ${i + 1}`}: ${dists.map(d => CF.t`spot at ${d.toFixed(1)} cm, Rf = ${(d / front).toFixed(2)}`).join('; ')}`); });
  if (p.labelLines) { const lx = Xc(plateW) + fs * 0.5; svg += text(lx, Yc(base) + fs * 0.35, CF.t('Baseline'), {fs: fs * 0.85, id: 'tbase'}); if (p.showFront) svg += text(lx, Yc(base + front) + fs * 0.35, CF.t('Solvent front'), {fs: fs * 0.85, id: 'tfront'}); }
  if (p.ruler) { const rx = Xc(0) - k * (p.chamber ? 2.5 : 1.9), rw = k * 1.2; const n = Math.ceil(front + 0.5);
    svg += `<rect x="${f(rx)}" y="${f(Yc(base + n + 0.3))}" width="${f(rw)}" height="${f((n + 0.6) * k)}" fill="${col ? '#fbf3d5' : '#fff'}" stroke="#000" stroke-width="${f(lw * 0.8)}"/>`;
    for (let mm = 0; mm <= n * 10; mm++) { const yy = Yc(base + mm / 10); const len = mm % 10 === 0 ? rw * 0.5 : mm % 5 === 0 ? rw * 0.35 : rw * 0.2; if (k / 10 < 1.6 && mm % 5) continue;
      svg += `<line x1="${f(rx + rw)}" y1="${f(yy)}" x2="${f(rx + rw - len)}" y2="${f(yy)}" stroke="#000" stroke-width="${f(mm % 10 ? lw * 0.5 : lw * 0.8)}"/>`;
      if (mm % 10 === 0) svg += text(rx + rw * 0.28, yy + fs * 0.3, String(mm / 10), {fs: Math.min(fs * 0.8, k * 0.45), a: 'middle'}); }
    svg += text(rx + rw / 2, Yc(base - 0.3) + fs * 1.0, CF.t('cm'), {fs: fs * 0.8, a: 'middle'}); }
  facts.unshift(CF.t`Solvent front: ${front.toFixed(1)} cm above the baseline. Rf = distance traveled by the spot ÷ distance traveled by the solvent`);
  // which lanes contain which single-spot standards
  const singles = lanes.filter(l => l.rf.length === 1 && l.lab); lanes.filter(l => l.rf.length > 1 || !singles.includes(l)).forEach(l => { if (singles.includes(l)) return; const has = singles.filter(s => l.rf.some(v => Math.abs(v - s.rf[0]) < 0.005)).map(label); const other = l.rf.filter(v => !singles.some(s => Math.abs(v - s.rf[0]) < 0.005)).length;
    const matches = has.length ? has.join(CF.t(' and ||list')) : CF.t('none of the standards');
    const extra = other > 1 ? CF.t` plus ${other} other substances` : other ? CF.t` plus ${other} other substance` : '';
    if (singles.length) facts.push(CF.t`${label(l) || CF.t('Mixture')} contains ${matches}${extra}`); });
  facts.push(paper ? CF.t('The spot with the largest Rf is attracted least to the paper and most to the solvent') : CF.t('The spot with the largest Rf is attracted least to the polar plate and most to the solvent'));
  return {body: svg, facts, key: facts.slice(1).join('; ')};
}
CF.register({
  render: chromaRender, id: 'chroma', label: CF.t('Chromatography'), group: 'Lab setups',
  defaults: {lanes: 'Red: 0.72; Blue: 0.35; Yellow: 0.55; Mix: 0.35, 0.72', medium: 'paper', front: 8, ruler: true, showFront: true, labelLines: true, showRf: false, chamber: false},
  note: CF.t('Type lanes as label: Rf, Rf separated by semicolons, for example "Red: 0.72; Mix: 0.35, 0.72". Spots are placed to the nearest 0.1 cm so students can measure them with the ruler. Spots with the same Rf get the same color.'),
  controls: p => FS(CF.t('Plate'), ctl('fig', 'lanes', CF.t('Lanes (label: Rf values; ...)'), 'text', p, {wide: true}) + ctl('fig', 'medium', CF.t('Type'), 'sel', p, {opts: [['paper', CF.t('Paper chromatography')], ['tlc', CF.t('Thin-layer chromatography (TLC)')]]}) + ctl('fig', 'front', CF.t('Solvent front (cm above baseline)'), 'num', p, {step: 0.5, min: 2}))
    + FS(CF.t('Labels'), ctl('fig', 'ruler', CF.t('Ruler beside the plate'), 'chk', p) + ctl('fig', 'showFront', CF.t('Solvent front line'), 'chk', p) + ctl('fig', 'labelLines', CF.t('Name the baseline and solvent front'), 'chk', p) + ctl('fig', 'showRf', CF.t('Rf next to each spot (answer key)'), 'chk', p) + ctl('fig', 'chamber', CF.t('In a developing chamber'), 'chk', p)),
  numeric: ['front'],
  varyDefaults: {vRf: true},
  varyControls: o => ctl('vt', 'vRf', CF.t('New Rf values on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vRf) return {...base}; const L = parseLanes(base.lanes); const vals = [...new Set(L.flatMap(l => l.rf.map(v => v.toFixed(2))))];
    const pool = CF.shuffle(r, [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]); const fr = 6 + Math.floor(r() * 5); const map = {}; let used = [];
    vals.forEach(v => { const nv = pool.find(x => used.every(u => Math.abs(u - x) >= 0.1)) || pool.find(x => !used.includes(x)); used.push(nv); map[v] = nv; });
    return {...base, front: fr, lanes: L.map(l => `${l.lab}: ${l.rf.map(v => map[v.toFixed(2)]).join(', ')}`).join('; ')}; }),
  fileName: () => 'chromatography',
  test: {parseLanes}
});
})();

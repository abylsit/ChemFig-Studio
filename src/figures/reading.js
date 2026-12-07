/* Reading measuring instruments: buret, graduated cylinders and thermometer close-ups with a meniscus at any value. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// minor and major divisions, label step, reading precision, range, direction (down = numbers grow downward), unit, window size
const INST = {
  buret: {name: '50 mL buret', minor: 0.1, major: 1, label: 1, dp: 2, lo: 0, hi: 50, down: true, unit: 'mL', win: 3},
  cyl10: {name: '10 mL graduated cylinder', minor: 0.1, major: 1, label: 1, dp: 2, lo: 0, hi: 10, unit: 'mL', win: 2.4},
  cyl25: {name: '25 mL graduated cylinder', minor: 0.5, major: 5, label: 5, dp: 1, lo: 0, hi: 25, unit: 'mL', win: 8},
  cyl50: {name: '50 mL graduated cylinder', minor: 1, major: 5, label: 10, dp: 1, lo: 0, hi: 50, unit: 'mL', win: 14},
  cyl100: {name: '100 mL graduated cylinder', minor: 1, major: 5, label: 10, dp: 1, lo: 0, hi: 100, unit: 'mL', win: 20},
  therm: {name: 'thermometer', minor: 1, major: 5, label: 5, dp: 1, lo: -10, hi: 110, unit: '°C', win: 12},
  thermfine: {name: 'thermometer (0.2 °C divisions)', minor: 0.2, major: 1, label: 1, dp: 2, lo: 0, hi: 50, unit: '°C', win: 3}};
function parseSet(s) { return String(s || '').split(',').map(t => t.trim()).filter(Boolean).map(t => { const [k, v, ...lab] = t.split(':'); return {k: k.trim(), v: parseFloat(v), lab: lab.join(':').trim()}; }).filter(o => INST[o.k] && isFinite(o.v)); }
const fmt = (v, dp) => v.toFixed(dp);
function drawInst(o, x, y, w, h, S, p, i) { const I = INST[o.k]; const fs = S.fs; const lw = Math.max(1, S.lw * 1.1); const col = S.mode === 'color';
  const win = p.win > 0 ? p.win * (I.win / 3) : I.win; let v0 = Math.floor((o.v - win / 2) / I.major) * I.major; v0 = Math.max(I.lo - I.major, v0); const v1 = v0 + win + I.major * 0.0;
  const Y = v => I.down ? y + (v - v0) / (v1 - v0) * h : y + h - (v - v0) / (v1 - v0) * h;
  const therm = o.k.startsWith('therm'); const tw = Math.min(w * (therm ? 0.32 : 0.42), h * 0.36); const tx = x + w / 2 - tw / 2 - (p.eye ? w * 0.08 : 0); let g = '';
  const clip = `rc${i}`; g += `<defs><clipPath id="${clip}"><rect x="${f(tx - tw)}" y="${f(y)}" width="${f(tw * 3)}" height="${f(h)}"/></clipPath></defs><g clip-path="url(#${clip})">`;
  const vm = Math.round(o.v / (I.minor / 10)) * (I.minor / 10); const ym = Y(vm);
  if (therm) { const cw = tw * 0.22, cx = x + w / 2; g += `<rect x="${f(tx)}" y="${f(y - 5)}" width="${f(tw)}" height="${f(h + 10)}" fill="${col ? '#f7fbff' : '#fff'}" stroke="none"/>`;
    g += `<rect x="${f(cx - cw / 2)}" y="${f(y - 5)}" width="${f(cw)}" height="${f(h + 10)}" fill="#fff" stroke="#000" stroke-width="${f(lw * 0.6)}"/>`;
    g += `<rect x="${f(cx - cw / 2)}" y="${f(ym)}" width="${f(cw)}" height="${f(y + h + 5 - ym)}" fill="${col ? '#d22' : '#555'}" stroke="none"/>`; }
  else { const rise = tw * 0.16; const lc = col ? (p.liquid || '#cfe3f7') : '#e6e6e6'; const bottom = I.down ? y + h + 5 : y + h + 5;
    g += `<path d="M${f(tx)},${f(ym - rise)} Q${f(tx + tw * 0.06)},${f(ym)} ${f(tx + tw * 0.25)},${f(ym)} H${f(tx + tw * 0.75)} Q${f(tx + tw * 0.94)},${f(ym)} ${f(tx + tw)},${f(ym - rise)} V${f(bottom)} H${f(tx)} Z" fill="${lc}" stroke="none"/>`;
    g += `<path d="M${f(tx)},${f(ym - rise)} Q${f(tx + tw * 0.06)},${f(ym)} ${f(tx + tw * 0.25)},${f(ym)} H${f(tx + tw * 0.75)} Q${f(tx + tw * 0.94)},${f(ym)} ${f(tx + tw)},${f(ym - rise)}" fill="none" stroke="${col ? '#2a5d9a' : '#000'}" stroke-width="${f(lw * 1.2)}"/>`; }
  // graduations
  const n0 = Math.ceil((v0 - 1e-9) / I.minor), n1 = Math.floor((v1 + 1e-9) / I.minor); const tickX = therm ? tx + tw : tx; const dirX = therm ? -1 : 1;
  for (let n = n0; n <= n1; n++) { const v = +(n * I.minor).toFixed(6); if (v < I.lo - 1e-9 || v > I.hi + 1e-9) continue; const yy = Y(v); const isMaj = Math.abs(v / I.major - Math.round(v / I.major)) < 1e-6, isLab = Math.abs(v / I.label - Math.round(v / I.label)) < 1e-6;
    const half = !isMaj && Math.abs((v / I.major) * 2 - Math.round((v / I.major) * 2)) < 1e-6 && I.major / I.minor >= 10; const len = tw * (isMaj ? 0.5 : half ? 0.36 : 0.24) * (therm ? 0.55 : 1);
    g += `<line x1="${f(tickX)}" y1="${f(yy)}" x2="${f(tickX + dirX * len)}" y2="${f(yy)}" stroke="#000" stroke-width="${f(isMaj ? lw : lw * 0.7)}"/>`;
    if (isLab && yy > y + fs * 0.7 && yy < y + h - fs * 0.5) g += text(therm ? tx + tw + fs * 0.35 : tickX + len + fs * 0.25, yy + fs * 0.33, String(+v.toFixed(3)), {fs: fs * 0.9, a: 'start', halo: !therm}); }
  g += '</g>';
  // glass walls with break marks at the ends of the close-up
  g += `<line x1="${f(tx)}" y1="${f(y)}" x2="${f(tx)}" y2="${f(y + h)}" stroke="#000" stroke-width="${f(lw * 1.3)}"/><line x1="${f(tx + tw)}" y1="${f(y)}" x2="${f(tx + tw)}" y2="${f(y + h)}" stroke="#000" stroke-width="${f(lw * 1.3)}"/>`;
  [y, y + h].forEach(yy => { g += `<path d="M${f(tx - tw * 0.12)},${f(yy)} q${f(tw * 0.155)},${f(-fs * 0.35)} ${f(tw * 0.31)},0 t${f(tw * 0.31)},0 t${f(tw * 0.31)},0 t${f(tw * 0.31)},0" fill="none" stroke="#000" stroke-width="${f(lw * 0.8)}" stroke-dasharray="${f(lw * 2)} ${f(lw * 1.6)}"/>`; });
  if (p.eye) { const ec = col ? '#c0262d' : '#000'; g += `<line x1="${f(tx - tw * 0.55)}" y1="${f(ym)}" x2="${f(tx + tw * 1.15)}" y2="${f(ym)}" stroke="${ec}" stroke-width="${f(lw)}" stroke-dasharray="${f(lw * 3)} ${f(lw * 2)}"/>` + text(x + w - fs * 0.2, ym + (therm ? fs * 1.1 : -fs * 0.35), `${fmt(o.v, I.dp)} ${I.unit}`, {fs: Math.min(fs * 0.85, w * 0.3 / 4), a: 'end', c: ec, b: true, halo: true}); }
  return g; }
function readingRender(p, S, W, H, cm) {
  const list = parseSet(p.set); const items = list.length ? list : [{k: 'buret', v: 23.46, lab: ''}]; const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.8;
  const capLines = (p.caption ? 1 : 0) + (p.blank ? 1 : 0); const capH = fs * (0.6 + capLines * 1.4); const n = items.length; const cw = W / n;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const facts = [];
  items.forEach((o, i) => { const I = INST[o.k]; const h = H - top - capH - fs * 0.6; svg += `<g data-lid="i${i}"${CF.off['i' + i] ? ` transform="translate(${f(CF.off['i' + i][0])} ${f(CF.off['i' + i][1])})"` : ''}>${drawInst(o, i * cw + cw * 0.04, top + fs * 0.3, cw * 0.92, h, S, p, i)}</g>`;
    let ty = top + fs * 0.3 + h + fs * 1.5; const lab = o.lab || (p.caption === 'name' ? I.name[0].toUpperCase() + I.name.slice(1) : '');
    if (p.caption && lab) { svg += text(i * cw + cw / 2, ty, lab, {fs: Math.min(fs, cw * 0.95 / (lab.length * 0.5)), a: 'middle', b: true, id: 'c' + i}); ty += fs * 1.4; }
    if (p.blank) svg += text(i * cw + cw / 2, ty, `Reading: ________ ${I.unit}`, {fs: Math.min(fs * 0.9, cw * 0.92 / 10.5), a: 'middle', id: 'b' + i});
    facts.push(`${o.lab ? o.lab + ' ' : ''}${I.name}: ${fmt(o.v, I.dp)} ${I.unit} (smallest division ${I.minor} ${I.unit}, read to ±${(I.minor / 10).toFixed(I.dp)} ${I.unit}, ${String(fmt(o.v, I.dp)).replace('-', '').replace(/^0\.0*/, '').replace('.', '').length} significant figures)`); });
  if (items.length === 2 && items[0].k === items[1].k && INST[items[0].k].unit === 'mL') facts.push(`Volume delivered: ${fmt(Math.abs(items[1].v - items[0].v), INST[items[0].k].dp)} mL`);
  if (items.length === 2 && items[0].k.startsWith('therm') && items[1].k.startsWith('therm')) facts.push(`ΔT = ${fmt(items[1].v - items[0].v, Math.max(INST[items[0].k].dp, INST[items[1].k].dp))} °C`);
  return {body: svg, facts, key: facts.join('. ')};
}
function randomValue(k, r) { const I = INST[k]; const step = I.minor / 10; const lo = k === 'buret' ? 0.5 : I.lo + (I.hi - I.lo) * 0.1, hi = I.hi - (I.hi - I.lo) * 0.1; const v = lo + r() * (hi - lo); return +(Math.round(v / step) * step).toFixed(I.dp); }
CF.register({
  render: readingRender, id: 'reading', label: 'Reading instruments', group: 'Lab setups',
  defaults: {set: 'buret:1.25:Initial, buret:23.46:Final', win: 3, liquid: '#cfe3f7', eye: false, caption: 'name', blank: true},
  note: 'Type one or more instruments as type:value or type:value:label, separated by commas. Types: buret, cyl10, cyl25, cyl50, cyl100, therm, thermfine. The meniscus is drawn at the exact value; the key gives the reading with the right number of digits, and the volume delivered or ΔT for a pair.',
  controls: p => FS('Instruments', ctl('fig', 'set', 'Instruments and values', 'text', p, {wide: true}) + ctl('fig', 'win', 'Zoom (bigger number shows more of the scale)', 'num', p, {step: 0.5, min: 1}) + ctl('fig', 'liquid', 'Liquid color', 'color', p))
    + FS('Labels', ctl('fig', 'caption', 'Caption', 'sel', p, {opts: [['name', 'Instrument name or your label'], ['', 'None']]}) + ctl('fig', 'blank', 'Blank for the reading', 'chk', p) + ctl('fig', 'eye', 'Show the reading (answer key version)', 'chk', p)),
  varyDefaults: {vVal: true},
  varyControls: o => ctl('vt', 'vVal', 'New random readings on each form', 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vVal) return {...base}; const L = parseSet(base.set); let vals = L.map(x => randomValue(x.k, r)); if (L.length === 2 && L[0].k === L[1].k && L[0].k === 'buret') { vals = vals.sort((a, b) => a - b); vals[0] = +(r() * 4 + 0.2).toFixed(2); }
    return {...base, set: L.map((x, i) => `${x.k}:${vals[i]}${x.lab ? ':' + x.lab : ''}`).join(', ')}; }),
  fileName: () => 'instrument-reading',
  test: {INST, parseSet, randomValue}
});
})();

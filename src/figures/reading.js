/* Reading measuring instruments: buret, graduated cylinders and thermometer close-ups with a meniscus at any value. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF;
// minor and major divisions, label step, reading precision, range, direction (down = numbers grow downward), unit, window size
const INST = {
  buret: {name: CF.t('50 mL buret'), minor: 0.1, major: 1, label: 1, dp: 2, lo: 0, hi: 50, down: true, unit: 'mL', win: 3},
  cyl10: {name: CF.t('10 mL graduated cylinder'), minor: 0.1, major: 1, label: 1, dp: 2, lo: 0, hi: 10, unit: 'mL', win: 2.4},
  cyl25: {name: CF.t('25 mL graduated cylinder'), minor: 0.5, major: 5, label: 5, dp: 1, lo: 0, hi: 25, unit: 'mL', win: 8},
  cyl50: {name: CF.t('50 mL graduated cylinder'), minor: 1, major: 5, label: 10, dp: 1, lo: 0, hi: 50, unit: 'mL', win: 14},
  cyl100: {name: CF.t('100 mL graduated cylinder'), minor: 1, major: 5, label: 10, dp: 1, lo: 0, hi: 100, unit: 'mL', win: 20},
  therm: {name: CF.t('thermometer'), minor: 1, major: 5, label: 5, dp: 1, lo: -10, hi: 110, unit: '°C', win: 12},
  thermfine: {name: CF.t('thermometer (0.2 °C divisions)'), minor: 0.2, major: 1, label: 1, dp: 2, lo: 0, hi: 50, unit: '°C', win: 3},
  syringe: {name: CF.t('gas syringe'), minor: 1, major: 10, label: 10, dp: 1, lo: 0, hi: 100, unit: 'mL'},
  ruler: {name: CF.t('ruler'), minor: 0.1, major: 1, label: 1, dp: 2, lo: 0, hi: 15, unit: 'cm'},
  displace: {name: CF.t('water displacement'), minor: 1, major: 10, label: 10, dp: 1, lo: 0, hi: 100, unit: 'mL'},
  phmeter: {name: CF.t('pH meter'), digital: true, dp: 2, lo: 0, hi: 14, unit: ''},
  balance: {name: CF.t('balance'), digital: true, dp: 3, lo: 0, hi: 200, unit: 'g'}};
function parseSet(s) { return String(s || '').split(',').map(t => t.trim()).filter(Boolean).map(t => { const [k, v, ...lab] = t.split(':'); const o = {k: k.trim(), v: parseFloat(v), lab: lab.join(':').trim()}; if (o.k === 'displace') { o.v2 = parseFloat(lab[0]); o.lab = lab.slice(1).join(':').trim(); if (!isFinite(o.v2)) o.v2 = o.v + 5; } return o; }).filter(o => INST[o.k] && isFinite(o.v)); }
const fmt = (v, dp) => v.toFixed(dp);
const units = {mL: CF.t('mL'), cm: CF.t('cm'), g: CF.t('g')};
const dispUnit = unit => units[unit] || unit;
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
/* ---------- instruments drawn whole: gas syringe, ruler, water displacement, digital pH meter and balance ---------- */
const scaleTicks = (n0, n1, minor, major, label, put) => { for (let n = Math.round(n0 / minor); n <= Math.round(n1 / minor) + 1e-9; n++) { const v = +(n * minor).toFixed(6); const isMaj = Math.abs(v / major - Math.round(v / major)) < 1e-6, isLab = Math.abs(v / label - Math.round(v / label)) < 1e-6, half = !isMaj && Math.abs(v / major * 2 - Math.round(v / major * 2)) < 1e-6; put(v, isMaj, half, isLab); } };
function lcd(x, y, w, h, s, S, unit) { const col = S.mode === 'color'; const fsz = h * 0.62; return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(h * 0.12)}" fill="${col ? '#cfe3c8' : '#eee'}" stroke="#000" stroke-width="${f(S.lw)}"/>`
  + `<text x="${f(x + w - h * 0.25)}" y="${f(y + h * 0.74)}" text-anchor="end" font-family="Consolas, 'Courier New', monospace" font-weight="bold" font-size="${f(fsz)}">${s}</text>` + (unit ? `<text x="${f(x + h * 0.2)}" y="${f(y + h * 0.7)}" font-size="${f(fsz * 0.5)}">${unit}</text>` : ''); }
const red = S => S.mode === 'color' ? '#c0262d' : '#000';
const EXTRA = {
  syringe: (o, x, y, w, h, S, p) => { const fs = S.fs, lw = Math.max(1, S.lw); const col = S.mode === 'color'; const bh = Math.min(h * 0.28, w * 0.16, fs * 4.2); const bx = x + w * 0.06, L = w * 0.74; const by = y + h / 2 - bh / 2; const X = v => bx + bh * 0.25 + v / 100 * (L - bh * 0.4);
    let g = `<path d="M${f(bx)},${f(by + bh * 0.38)} H${f(bx - bh * 0.35)} V${f(by + bh * 0.62)} H${f(bx)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/>`;
    g += `<rect x="${f(bx)}" y="${f(by)}" width="${f(L)}" height="${f(bh)}" fill="${col ? '#f4f9ff' : '#fff'}" stroke="#000" stroke-width="${f(lw * 1.2)}"/>`;
    const xp = X(o.v); g += `<rect x="${f(bx + lw)}" y="${f(by + lw)}" width="${f(Math.max(0, xp - bx - lw))}" height="${f(bh - 2 * lw)}" fill="${col ? '#e3eefb' : '#f2f2f2'}"/>`;
    g += `<rect x="${f(xp)}" y="${f(by + lw)}" width="${f(bh * 0.2)}" height="${f(bh - 2 * lw)}" fill="#444"/><rect x="${f(xp + bh * 0.2)}" y="${f(by + bh * 0.4)}" width="${f(x + w - bh * 0.3 - xp - bh * 0.2)}" height="${f(bh * 0.2)}" fill="#fff" stroke="#000" stroke-width="${f(lw * 0.8)}"/><rect x="${f(x + w - bh * 0.3)}" y="${f(by - bh * 0.05)}" width="${f(bh * 0.18)}" height="${f(bh * 1.1)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/>`;
    scaleTicks(0, 100, 1, 10, 10, (v, maj, half, lab) => { const len = bh * (maj ? 0.34 : half ? 0.24 : 0.14); g += `<line x1="${f(X(v))}" y1="${f(by)}" x2="${f(X(v))}" y2="${f(by + len)}" stroke="#000" stroke-width="${f(maj ? lw * 0.9 : lw * 0.5)}"/>`; if (lab) g += text(X(v), by - fs * 0.35, String(v), {fs: Math.min(fs * 0.85, (L / 11) / 1.6), a: 'middle'}); });
    g += text(bx + L, by - fs * 1.4, 'mL', {fs: fs * 0.8, a: 'end'});
    if (p.eye) g += `<line x1="${f(xp)}" y1="${f(by - fs * 0.2)}" x2="${f(xp)}" y2="${f(by + bh + fs * 0.3)}" stroke="${red(S)}" stroke-width="${f(lw)}" stroke-dasharray="3 2"/>` + text(xp, by + bh + fs * 1.3, `${o.v.toFixed(1)} mL`, {fs: fs * 0.9, a: 'middle', b: true, c: red(S)});
    return g; },
  ruler: (o, x, y, w, h, S, p) => { const fs = S.fs, lw = Math.max(0.8, S.lw); const col = S.mode === 'color'; const n = Math.max(5, Math.ceil(o.v + 1)); const rw = w * 0.94, rx = x + w * 0.03, rh = Math.min(h * 0.24, fs * 3.4); const ry = y + h * 0.5; const X = v => rx + rw * 0.03 + v / n * rw * 0.88;
    let g = `<rect x="${f(rx)}" y="${f(ry)}" width="${f(rw)}" height="${f(rh)}" fill="${col ? '#fbf3d5' : '#fff'}" stroke="#000" stroke-width="${f(lw)}"/>`;
    scaleTicks(0, n, 0.1, 1, 1, (v, maj, half, lab) => { const len = rh * (maj ? 0.42 : half ? 0.3 : 0.18); g += `<line x1="${f(X(v))}" y1="${f(ry)}" x2="${f(X(v))}" y2="${f(ry + len)}" stroke="#000" stroke-width="${f(maj ? lw * 0.9 : lw * 0.45)}"/>`; if (lab) g += text(X(v), ry + rh * 0.84, String(v), {fs: Math.min(fs * 0.85, rh * 0.34), a: 'middle'}); });
    g += text(rx + rw - fs * 0.25, ry + rh * 0.84, CF.t('cm'), {fs: Math.min(fs * 0.7, rh * 0.28), a: 'end'});
    const oh = Math.min(h * 0.14, fs * 1.8); const oy = ry - oh - 1; // the object: a pencil laid on the ruler starting at 0
    g += `<path d="M${f(X(0))},${f(oy)} H${f(X(o.v) - oh * 1.1)} L${f(X(o.v))},${f(oy + oh / 2)} L${f(X(o.v) - oh * 1.1)},${f(oy + oh)} H${f(X(0))} Z" fill="${col ? '#f2c230' : '#ddd'}" stroke="#000" stroke-width="${f(lw)}"/>`;
    g += `<path d="M${f(X(o.v) - oh * 0.38)},${f(oy + oh * 0.33)} L${f(X(o.v))},${f(oy + oh / 2)} L${f(X(o.v) - oh * 0.38)},${f(oy + oh * 0.67)} Z" fill="#333"/>`;
    if (p.eye) g += `<line x1="${f(X(o.v))}" y1="${f(oy - fs * 0.2)}" x2="${f(X(o.v))}" y2="${f(ry + rh * 0.5)}" stroke="${red(S)}" stroke-width="${f(lw)}" stroke-dasharray="3 2"/>` + text(X(o.v), oy - fs * 0.5, `${o.v.toFixed(2)} cm`, {fs: fs * 0.9, a: 'middle', b: true, c: red(S)});
    return g; },
  displace: (o, x, y, w, h, S, p) => { const fs = S.fs, lw = Math.max(1, S.lw); const col = S.mode === 'color'; const cap = Math.max(o.v, o.v2) <= 45 ? 50 : 100; const lc = col ? (p.liquid || '#cfe3f7') : '#e6e6e6'; let g = '';
    [[o.v, false], [o.v2, true]].forEach(([v, rock], j) => { const cwid = Math.min(w * 0.16, h * 0.17); const cx = x + w * (j ? 0.72 : 0.22) - cwid / 2; const top = y + fs * 0.5, bot = y + h - fs * 0.3; const y0v = bot - (bot - top) * 0.03, y1v = top + (bot - top) * 0.06; const Y = vv => y0v - vv / cap * (y0v - y1v);
      g += `<rect x="${f(cx)}" y="${f(Y(v))}" width="${f(cwid)}" height="${f(bot - Y(v))}" fill="${lc}"/>`;
      if (rock) g += `<path d="M${f(cx + cwid * 0.18)},${f(bot - lw)} q${f(-cwid * 0.06)},${f(-cwid * 0.4)} ${f(cwid * 0.28)},${f(-cwid * 0.48)} t${f(cwid * 0.36)},${f(cwid * 0.1)} q${f(cwid * 0.1)},${f(cwid * 0.28)} ${f(-cwid * 0.04)},${f(cwid * 0.38)} Z" fill="${col ? '#8a7f72' : '#888'}" stroke="#000" stroke-width="${f(lw * 0.8)}"/>`;
      g += `<path d="M${f(cx)},${f(top)} V${f(bot)} H${f(cx + cwid)} V${f(top)}" fill="none" stroke="#000" stroke-width="${f(lw * 1.2)}"/><path d="M${f(cx - cwid * 0.4)},${f(bot)} H${f(cx + cwid * 1.4)}" stroke="#000" stroke-width="${f(lw * 2)}"/>`;
      g += `<path d="M${f(cx)},${f(Y(v) - cwid * 0.08)} Q${f(cx + cwid * 0.1)},${f(Y(v))} ${f(cx + cwid * 0.3)},${f(Y(v))} H${f(cx + cwid * 0.7)} Q${f(cx + cwid * 0.9)},${f(Y(v))} ${f(cx + cwid)},${f(Y(v) - cwid * 0.08)}" fill="none" stroke="${col ? '#2a5d9a' : '#000'}" stroke-width="${f(lw)}"/>`;
      scaleTicks(1, cap, 1, 5, 10, (vv, maj, half, lab) => { const len = cwid * (lab ? 0.45 : maj ? 0.32 : 0.18); g += `<line x1="${f(cx)}" y1="${f(Y(vv))}" x2="${f(cx + len)}" y2="${f(Y(vv))}" stroke="#000" stroke-width="${f(maj ? lw * 0.9 : lw * 0.45)}"/>`; if (lab) g += text(cx + cwid + fs * 0.25, Y(vv) + fs * 0.3, String(vv), {fs: fs * 0.8}); });
      g += text(cx + cwid + fs * 0.25, top + fs * 0.2, 'mL', {fs: fs * 0.75});
      if (p.eye) g += text(cx - fs * 0.3, Y(v) + fs * 0.3, v.toFixed(1), {fs: fs * 0.85, a: 'end', b: true, c: red(S)}); });
    g += CF.arrow(x + w * 0.42, y + h * 0.5, x + w * 0.56, y + h * 0.5, {w: lw, hl: fs * 0.6});
    return g; },
  phmeter: (o, x, y, w, h, S, p) => { const fs = S.fs, lw = Math.max(1, S.lw); const col = S.mode === 'color'; const mw = Math.min(w * 0.46, h * 0.6), mh = mw * 0.8; const mx = x + w * 0.04, my = y + h * 0.06;
    let g = `<rect x="${f(mx)}" y="${f(my)}" width="${f(mw)}" height="${f(mh)}" rx="${f(mw * 0.08)}" fill="${col ? '#dfe6ee' : '#f2f2f2'}" stroke="#000" stroke-width="${f(lw * 1.2)}"/>`;
    g += lcd(mx + mw * 0.08, my + mh * 0.12, mw * 0.84, mh * 0.42, o.v.toFixed(2), S, 'pH'); g += text(mx + mw / 2, my + mh * 0.8, CF.t('pH meter'), {fs: Math.min(fs * 0.85, mw / 6), a: 'middle'});
    const bw = Math.min(w * 0.36, h * 0.42), bx = x + w * 0.58, bby = y + h * 0.96; const bt = bby - bw * 1.1; const px = bx + bw * 0.5;
    g += `<path d="M${f(mx + mw)},${f(my + mh * 0.7)} C${f(mx + mw + w * 0.12)},${f(my + mh * 0.7)} ${f(px)},${f(bt - bw * 1.3)} ${f(px)},${f(bt - bw * 0.5)}" fill="none" stroke="#000" stroke-width="${f(lw * 1.2)}"/>`;
    g += `<rect x="${f(bx)}" y="${f(bt + bw * 0.35)}" width="${f(bw)}" height="${f(bby - bt - bw * 0.35)}" fill="${col ? '#e7f1d6' : '#eee'}"/><path d="M${f(bx)},${f(bt)} V${f(bby)} H${f(bx + bw)} V${f(bt)}" fill="none" stroke="#000" stroke-width="${f(lw * 1.2)}"/>`;
    g += `<rect x="${f(px - bw * 0.06)}" y="${f(bt - bw * 0.5)}" width="${f(bw * 0.12)}" height="${f(bw * 1.2)}" rx="${f(bw * 0.05)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/><circle cx="${f(px)}" cy="${f(bt + bw * 0.72)}" r="${f(bw * 0.09)}" fill="#fff" stroke="#000" stroke-width="${f(lw)}"/>`;
    return g; },
  balance: (o, x, y, w, h, S, p) => { const fs = S.fs, lw = Math.max(1, S.lw); const col = S.mode === 'color'; const bw = Math.min(w * 0.9, h * 1.5), bh = bw * 0.34; const bx = x + (w - bw) / 2, by = y + h * 0.95 - bh;
    let g = `<path d="M${f(bx)},${f(by + bh)} L${f(bx + bw * 0.06)},${f(by)} H${f(bx + bw * 0.94)} L${f(bx + bw)},${f(by + bh)} Z" fill="${col ? '#dfe6ee' : '#f2f2f2'}" stroke="#000" stroke-width="${f(lw * 1.2)}"/>`;
    g += lcd(bx + bw * 0.36, by + bh * 0.18, bw * 0.5, bh * 0.56, o.v.toFixed(3), S, ''); g += text(bx + bw * 0.88, by + bh * 0.6, CF.t('g'), {fs: bh * 0.3});
    g += `<rect x="${f(bx + bw * 0.1)}" y="${f(by + bh * 0.3)}" width="${f(bw * 0.16)}" height="${f(bh * 0.3)}" rx="${f(bh * 0.08)}" fill="#fff" stroke="#000" stroke-width="${f(lw * 0.8)}"/>` + text(bx + bw * 0.18, by + bh * 0.51, CF.t('TARE'), {fs: bh * 0.14, a: 'middle'});
    const pw = bw * 0.6, px = bx + (bw - pw) / 2; g += `<rect x="${f(px + pw * 0.4)}" y="${f(by - bh * 0.16)}" width="${f(pw * 0.2)}" height="${f(bh * 0.16)}" fill="#bbb" stroke="#000" stroke-width="${f(lw * 0.8)}"/><rect x="${f(px)}" y="${f(by - bh * 0.26)}" width="${f(pw)}" height="${f(bh * 0.1)}" fill="#ccc" stroke="#000" stroke-width="${f(lw)}"/>`;
    const cw2 = pw * 0.45; g += `<path d="M${f(px + pw / 2 - cw2 / 2)},${f(by - bh * 0.26)} L${f(px + pw / 2 - cw2 * 0.4)},${f(by - bh * 0.26 - cw2 * 0.55)} H${f(px + pw / 2 + cw2 * 0.4)} L${f(px + pw / 2 + cw2 / 2)},${f(by - bh * 0.26)} Z" fill="${col ? '#f6f0e4' : '#fff'}" stroke="#000" stroke-width="${f(lw)}"/>`;
    return g; }};
function factOf(o) { const I = INST[o.k];
  if (o.k === 'displace') { const dv = o.v2 - o.v; return CF.t`${o.lab ? o.lab + ' ' : ''}Water displacement: ${o.v.toFixed(1)} mL before, ${o.v2.toFixed(1)} mL after; volume of the object ${dv.toFixed(1)} mL = ${dv.toFixed(1)} cm³`; }
  if (o.k === 'phmeter') return CF.t`${o.lab ? o.lab + ' ' : ''}pH meter: pH ${o.v.toFixed(2)}; [H₃O⁺] = ${CF.sci(10 ** -o.v, 1)} M (two decimal places in pH means two significant figures)`;
  if (o.k === 'balance') return CF.t`${o.lab ? o.lab + ' ' : ''}Balance: ${o.v.toFixed(3)} g (digital: every digit shown counts, ${o.v.toFixed(3).replace('.', '').replace(/^0+/, '').length} significant figures)`;
  const u = dispUnit(I.unit);
  return CF.t`${o.lab ? o.lab + ' ' : ''}${I.name}: ${fmt(o.v, I.dp)} ${u} (smallest division ${I.minor} ${u}, read to ±${(I.minor / 10).toFixed(I.dp)} ${u}, ${String(fmt(o.v, I.dp)).replace('-', '').replace(/^0\.0*/, '').replace('.', '').length} significant figures)`; }
function readingRender(p, S, W, H, cm) {
  const list = parseSet(p.set); const items = list.length ? list : [{k: 'buret', v: 23.46, lab: ''}]; const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.8;
  const capLines = (p.caption ? 1 : 0) + (p.blank ? 1 : 0); const capH = fs * (0.6 + capLines * 1.4); const n = items.length; const cw = W / n;
  let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''; const facts = [];
  const presetLabels = {Initial: CF.t('Initial'), Final: CF.t('Final')};
  items.forEach((item, i) => { const I = INST[item.k]; const o = item.k === 'buret' && Object.hasOwn(presetLabels, item.lab) ? {...item, lab: presetLabels[item.lab]} : item; const h = H - top - capH - fs * 0.6; svg += `<g data-lid="i${i}"${CF.off['i' + i] ? ` transform="translate(${f(CF.off['i' + i][0])} ${f(CF.off['i' + i][1])})"` : ''}>${(EXTRA[o.k] || drawInst)(o, i * cw + cw * 0.04, top + fs * 0.3, cw * 0.92, h, S, p, i)}</g>`;
    let ty = top + fs * 0.3 + h + fs * 1.5; const lab = o.lab || (p.caption === 'name' ? (I.name.startsWith('pH') ? I.name : I.name[0].toUpperCase() + I.name.slice(1)) : '');
    if (p.caption && lab) { svg += text(i * cw + cw / 2, ty, lab, {fs: Math.min(fs, cw * 0.95 / (lab.length * 0.5)), a: 'middle', b: true, id: 'c' + i}); ty += fs * 1.4; }
    if (p.blank) svg += text(i * cw + cw / 2, ty, o.k === 'displace' ? CF.t('Volume of object: ________ mL') : o.k === 'phmeter' ? CF.t('Reading: pH ________') : CF.t`Reading: ________ ${dispUnit(I.unit)}`, {fs: Math.min(fs * 0.9, cw * 0.92 / 10.5), a: 'middle', id: 'b' + i});
    facts.push(factOf(o)); });
  if (items.length === 2 && items[0].k === items[1].k && INST[items[0].k].unit === 'mL') facts.push(CF.t`Volume delivered: ${fmt(Math.abs(items[1].v - items[0].v), INST[items[0].k].dp)} mL`);
  if (items.length === 2 && items[0].k.startsWith('therm') && items[1].k.startsWith('therm')) facts.push(`ΔT = ${fmt(items[1].v - items[0].v, Math.max(INST[items[0].k].dp, INST[items[1].k].dp))} °C`);
  return {body: svg, facts, key: facts.join('. ')};
}
function randomValue(k, r) { const I = INST[k]; const q = (lo, hi, dp) => +(lo + r() * (hi - lo)).toFixed(dp);
  if (k === 'syringe') return q(8, 92, 1); if (k === 'ruler') return q(2, 13, 2); if (k === 'phmeter') return q(1.5, 12.5, 2); if (k === 'balance') return q(1, 80, 3); if (k === 'displace') return q(15, 30, 1); const step = I.minor / 10; const lo = k === 'buret' ? 0.5 : I.lo + (I.hi - I.lo) * 0.1, hi = I.hi - (I.hi - I.lo) * 0.1; const v = lo + r() * (hi - lo); return +(Math.round(v / step) * step).toFixed(I.dp); }
CF.register({
  render: readingRender, id: 'reading', label: CF.t('Reading instruments'), group: 'Lab setups',
  defaults: {set: 'buret:1.25:Initial, buret:23.46:Final', win: 3, liquid: '#cfe3f7', eye: false, caption: 'name', blank: true},
  note: CF.t('Type one or more instruments as type:value or type:value:label, separated by commas. Types: buret, cyl10, cyl25, cyl50, cyl100, therm, thermfine, syringe (gas syringe), ruler, phmeter, balance, and displace:before:after for water displacement. The meniscus is drawn at the exact value; the key gives the reading with the right number of digits, and the volume delivered or ΔT for a pair.'),
  controls: p => FS(CF.t('Instruments'), ctl('fig', 'set', CF.t('Instruments and values'), 'text', p, {wide: true}) + ctl('fig', 'win', CF.t('Zoom (bigger number shows more of the scale)'), 'num', p, {step: 0.5, min: 1}) + ctl('fig', 'liquid', CF.t('Liquid color'), 'color', p))
    + FS(CF.t('Labels'), ctl('fig', 'caption', CF.t('Caption'), 'sel', p, {opts: [['name', CF.t('Instrument name or your label')], ['', CF.t('None')]]}) + ctl('fig', 'blank', CF.t('Blank for the reading'), 'chk', p) + ctl('fig', 'eye', CF.t('Show the reading (answer key version)'), 'chk', p)),
  varyDefaults: {vVal: true},
  varyControls: o => ctl('vt', 'vVal', CF.t('New random readings on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { if (!o.vVal) return {...base}; const L = parseSet(base.set); let vals = L.map(x => randomValue(x.k, r)); if (L.length === 2 && L[0].k === L[1].k && L[0].k === 'buret') { vals = vals.sort((a, b) => a - b); vals[0] = +(r() * 4 + 0.2).toFixed(2); }
    return {...base, set: L.map((x, i) => x.k === 'displace' ? `displace:${vals[i]}:${+(vals[i] + 3 + r() * 12).toFixed(1)}${x.lab ? ':' + x.lab : ''}` : `${x.k}:${vals[i]}${x.lab ? ':' + x.lab : ''}`).join(', ')}; }),
  fileName: () => 'instrument-reading',
  test: {INST, parseSet, randomValue}
});
})();

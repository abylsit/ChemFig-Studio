/* Lab setups: titration, coffee-cup calorimeter, filtration, distillation, gas collection over water, crucible heating, and a glassware lineup. */
(function () {
'use strict';
const {f, text, ctl, fs: FS, esc} = CF;
const VW = 100, VH = 80;
// path from unit coordinates: [['M',x,y],['L',x,y],['Q',x1,y1,x,y],['C',...],['A',rx,ry,rot,large,sweep,x,y],['Z']]
const pth = (m, cmds) => cmds.map(c => { const [o, ...a] = c; if (o === 'Z') return 'Z'; if (o === 'A') return `A${f(a[0] * m.k)},${f(a[1] * m.k)} ${a[2]} ${a[3]} ${a[4]} ${f(m.X(a[5]))},${f(m.Y(a[6]))}`; const out = []; for (let i = 0; i < a.length; i += 2) out.push(`${f(m.X(a[i]))},${f(m.Y(a[i + 1]))}`); return o + out.join(' '); }).join(' ');
const st = (S, w = 1, extra = '') => `stroke="#000" stroke-width="${f(Math.max(0.8, S.lw * 1.1 * w))}" stroke-linejoin="round" stroke-linecap="round"${extra}`;
const glass = S => S.mode === 'color' ? '#f3f8fc' : '#fff';
function rect(m, x, y, w, h, fill, S, o = '') { return `<rect x="${f(m.X(x))}" y="${f(m.Y(y))}" width="${f(w * m.k)}" height="${f(h * m.k)}" fill="${fill}" ${st(S)}${o}/>`; }
function stand(m, x, base, top, S) { const metal = S.mode === 'color' ? '#8d9399' : '#ddd'; return rect(m, x - 12, base - 2.2, 30, 2.2, metal, S, ' rx="1"') + rect(m, x - 0.8, top, 1.6, base - 2.2 - top, metal, S); }
function clamp(m, x0, y, x1, S) { const metal = S.mode === 'color' ? '#8d9399' : '#ddd'; return rect(m, x0 - 1.4, y - 1.2, 2.8, 2.4, metal, S) + `<path d="${pth(m, [['M', x0, y], ['L', x1 - 2.2, y]])}" fill="none" ${st(S, 2.2)}/>` + `<path d="${pth(m, [['M', x1 - 2.2, y - 1.6], ['L', x1 + 2.2, y - 1.6], ['M', x1 - 2.2, y + 1.6], ['L', x1 + 2.2, y + 1.6]])}" fill="none" ${st(S, 1.6)}/>`; }
function ringOn(m, x0, y, cx, r, S) { return `<path d="${pth(m, [['M', x0, y], ['L', cx - r, y]])}" fill="none" ${st(S, 1.8)}/><ellipse cx="${f(m.X(cx))}" cy="${f(m.Y(y))}" rx="${f(r * m.k)}" ry="${f(r * 0.22 * m.k)}" fill="none" ${st(S, 1.6)}/>`; }
function liquidCol(S, c) { return S.mode === 'color' ? c : '#e8e8e8'; }
function buret(m, cx, top, bot, w, level, lc, S) { let g = rect(m, cx - w / 2, top, w, bot - top, glass(S), S); g += `<rect x="${f(m.X(cx - w / 2))}" y="${f(m.Y(level))}" width="${f(w * m.k)}" height="${f((bot - level) * m.k)}" fill="${lc}" stroke="none"/>`;
  g += `<path d="${pth(m, [['M', cx - w / 2, level - 0.5], ['Q', cx, level + 0.6, cx + w / 2, level - 0.5]])}" fill="none" ${st(S, 0.8)}/>`;
  for (let v = top + 3; v < bot - 1; v += 2.5) g += `<path d="${pth(m, [['M', cx - w / 2, v], ['L', cx - w / 2 + w * 0.4, v]])}" ${st(S, 0.5)}/>`;
  g += rect(m, cx - w / 2, top, w, bot - top, 'none', S);
  g += `<path d="${pth(m, [['M', cx - w / 2, bot], ['L', cx - w * 0.25, bot + 1.5], ['L', cx - w * 0.25, bot + 3.2], ['L', cx - w * 0.12, bot + 7], ['L', cx + w * 0.12, bot + 7], ['L', cx + w * 0.25, bot + 3.2], ['L', cx + w * 0.25, bot + 1.5], ['L', cx + w / 2, bot], ['Z']])}" fill="${lc}" ${st(S)}/>`;
  g += rect(m, cx - w * 1.4, bot + 1.7, w * 2.8, 1.2, S.mode === 'color' ? '#3b6db3' : '#bbb', S, ' rx="0.4"'); return g; }
function erlen(m, cx, bot, w, h, nw, level, lc, S) { const nt = bot - h, ns = bot - h * 0.62; const side = y => nw / 2 + (w / 2 - nw / 2) * Math.max(0, (y - ns) / (bot - ns));
  const ly = bot - level * (bot - ns) * 0.95; const lw2 = side(ly); let g = '';
  const outline = [['M', cx - nw / 2 - 0.8, nt], ['L', cx - nw / 2, nt + 0.8], ['L', cx - nw / 2, ns], ['L', cx - w / 2, bot - 1], ['Q', cx - w / 2, bot, cx - w / 2 + 1, bot], ['L', cx + w / 2 - 1, bot], ['Q', cx + w / 2, bot, cx + w / 2, bot - 1], ['L', cx + nw / 2, ns], ['L', cx + nw / 2, nt + 0.8], ['L', cx + nw / 2 + 0.8, nt]];
  g += `<path d="${pth(m, outline)}" fill="${glass(S)}" stroke="none"/>`;
  if (level > 0) g += `<path d="${pth(m, [['M', cx - lw2, ly], ['L', cx - w / 2, bot - 1], ['Q', cx - w / 2, bot, cx - w / 2 + 1, bot], ['L', cx + w / 2 - 1, bot], ['Q', cx + w / 2, bot, cx + w / 2, bot - 1], ['L', cx + lw2, ly], ['Z']])}" fill="${lc}" stroke="none"/><path d="${pth(m, [['M', cx - lw2, ly], ['L', cx + lw2, ly]])}" ${st(S, 0.6)}/>`;
  g += `<path d="${pth(m, outline)}" fill="none" ${st(S)}/>`; return {svg: g, ly, ns, nt}; }
function beakerU(m, x, top, w, h, level, lc, S, spout = true) { const bot = top + h, ly = bot - level * h; let g = `<path d="${pth(m, [['M', x, top], ['L', x, bot - 1], ['Q', x, bot, x + 1, bot], ['L', x + w - 1, bot], ['Q', x + w, bot, x + w, bot - 1], ['L', x + w, top]])}" fill="${glass(S)}" stroke="none"/>`;
  if (level > 0) g += `<path d="${pth(m, [['M', x, ly], ['L', x, bot - 1], ['Q', x, bot, x + 1, bot], ['L', x + w - 1, bot], ['Q', x + w, bot, x + w, bot - 1], ['L', x + w, ly], ['Z']])}" fill="${lc}" stroke="none"/><path d="${pth(m, [['M', x, ly], ['L', x + w, ly]])}" ${st(S, 0.6)}/>`;
  g += `<path d="${pth(m, [['M', x - (spout ? 1.2 : 0), top - (spout ? 0.8 : 0)], ['Q', x, top - 0.4, x, top + 0.8], ['L', x, bot - 1], ['Q', x, bot, x + 1, bot], ['L', x + w - 1, bot], ['Q', x + w, bot, x + w, bot - 1], ['L', x + w, top]])}" fill="none" ${st(S)}/>`; return {svg: g, ly}; }
function burner(m, cx, base, h, S, flame = true) { const metal = S.mode === 'color' ? '#7c8288' : '#ddd'; let g = `<path d="${pth(m, [['M', cx - 6, base], ['L', cx - 4.5, base - 2.2], ['L', cx + 4.5, base - 2.2], ['L', cx + 6, base], ['Z']])}" fill="${metal}" ${st(S)}/>` + rect(m, cx - 1.6, base - h, 3.2, h - 2.2, metal, S);
  g += `<path d="${pth(m, [['M', cx + 4.5, base - 1.2], ['L', cx + 9, base - 1.2]])}" ${st(S, 2.4)}/>`;
  if (flame) { const fy = base - h; g += `<path d="${pth(m, [['M', cx - 2.2, fy], ['Q', cx - 3.2, fy - 5, cx, fy - 10], ['Q', cx + 3.2, fy - 5, cx + 2.2, fy], ['Z']])}" fill="${S.mode === 'color' ? '#bcd3ff' : '#fff'}" ${st(S, 0.8)}/><path d="${pth(m, [['M', cx - 1.1, fy], ['Q', cx - 1.4, fy - 3, cx, fy - 5.2], ['Q', cx + 1.4, fy - 3, cx + 1.1, fy], ['Z']])}" fill="${S.mode === 'color' ? '#3d6fe0' : '#999'}" ${st(S, 0.5)}/>`; }
  return g; }
function hotplate(m, cx, base, w, S) { const c = S.mode === 'color' ? '#e9ecef' : '#fff'; return rect(m, cx - w / 2, base - 5, w, 5, c, S, ' rx="0.8"') + rect(m, cx - w / 2 + 1, base - 6, w - 2, 1, S.mode === 'color' ? '#c0c4c8' : '#ccc', S) + `<circle cx="${f(m.X(cx - w / 2 + 4))}" cy="${f(m.Y(base - 2.5))}" r="${f(1.2 * m.k)}" fill="#fff" ${st(S, 0.8)}/><circle cx="${f(m.X(cx + w / 2 - 4))}" cy="${f(m.Y(base - 2.5))}" r="${f(1.2 * m.k)}" fill="#fff" ${st(S, 0.8)}/>`; }
function thermo(m, x, top, bot, S, bulbY) { const col = S.mode === 'color' ? '#d22' : '#555'; return rect(m, x - 0.7, top, 1.4, bot - top, '#fff', S, ' rx="0.7"') + `<path d="${pth(m, [['M', x, bot], ['L', x, (bulbY !== undefined ? bulbY : bot) - (bot - top) * 0.45]])}" stroke="${col}" stroke-width="${f(0.5 * m.k)}"/><circle cx="${f(m.X(x))}" cy="${f(m.Y(bot))}" r="${f(1.1 * m.k)}" fill="${col}" ${st(S, 0.8)}/>`; }
function tubeLine(m, pts, S, w = 1.4) { const d = pth(m, pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]])); return `<path d="${d}" fill="none" stroke="#000" stroke-width="${f(w * m.k + Math.max(0.8, S.lw) * 2)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${glass(S)}" stroke-width="${f(w * m.k)}" stroke-linejoin="round"/>`; }
function bubblesU(m, x, y0, y1, S) { let g = ''; for (let i = 0; i < 5; i++) { const y = y1 - (y1 - y0) * i / 5; g += `<circle cx="${f(m.X(x + (i % 2 ? 0.6 : -0.6)))}" cy="${f(m.Y(y))}" r="${f((0.45 + (i % 3) * 0.15) * m.k)}" fill="#fff" ${st(S, 0.6)}/>`; } return g; }
/* ---------- scenes: each returns {svg, labels:[[text, x, y]]} in unit coordinates ---------- */
const SCENES = {
  titration(m, S, p) { let g = stand(m, 28, 78, 4, S); const lc = liquidCol(S, '#dcebfa'); g += clamp(m, 28, 16, 52, S); g += buret(m, 52, 4, 46, 3.2, 10, lc, S);
    const fl = erlen(m, 52, 75.8, 22, 18, 5, 0.42, liquidCol(S, p.indicator === 'none' ? '#eef4fa' : p.indicator === 'phth' ? '#f6c2df' : p.indicator === 'mo' ? '#f2b27a' : '#cfe8b8'), S); g += (p.stir ? hotplate(m, 52, 78, 26, S) : '') + fl.svg;
    if (p.stir) g += `<rect x="${f(m.X(49.5))}" y="${f(m.Y(74.3))}" width="${f(5 * m.k)}" height="${f(1.1 * m.k)}" rx="${f(0.5 * m.k)}" fill="#fff" ${st(S, 0.6)}/>`;
    return {svg: g, labels: [[CF.t('buret'), 53.6, 24, p.titrant], [CF.t('stopcock'), 56, 48.3], [CF.t('ring stand'), 28.8, 30], [CF.t('buret clamp'), 40, 16], [CF.t('Erlenmeyer flask'), 60, 69, p.analyte]].concat(p.stir ? [[CF.t('magnetic stirrer'), 64, 75]] : [])}; },
  calorimeter(m, S, p) { let g = ''; const lc = liquidCol(S, '#dcebfa'); const cup = (dx, dy, c) => `<path d="${pth(m, [['M', 34 + dx, 30 + dy], ['L', 39 + dx, 74], ['L', 61 - dx, 74], ['L', 66 - dx, 30 + dy], ['Z']])}" fill="${c}" ${st(S)}/>`;
    g += beakerU(m, 28, 46, 44, 30, 0, '', S, false).svg; g += cup(0, 0, S.mode === 'color' ? '#fbfbf7' : '#fff') + cup(1.2, 2, S.mode === 'color' ? '#fbfbf7' : '#fff');
    g += `<path d="${pth(m, [['M', 37.4, 50], ['L', 40.4, 73], ['L', 59.6, 73], ['L', 62.6, 50], ['Z']])}" fill="${lc}" stroke="none"/><path d="${pth(m, [['M', 37.4, 50], ['L', 62.6, 50]])}" ${st(S, 0.6)}/>`;
    g += rect(m, 32, 29, 36, 2, S.mode === 'color' ? '#d9c7a3' : '#ddd', S, ' rx="0.5"'); g += thermo(m, 45, 4, 66, S, 40);
    g += `<path d="${pth(m, [['M', 55, 6], ['L', 55, 66], ['M', 51, 66], ['L', 59, 66]])}" fill="none" ${st(S, 1.2)}/><ellipse cx="${f(m.X(55))}" cy="${f(m.Y(66))}" rx="${f(4 * m.k)}" ry="${f(1 * m.k)}" fill="none" ${st(S, 1)}/>`;
    return {svg: g, labels: [[CF.t('thermometer'), 45.7, 12], [CF.t('stirrer'), 55.7, 16], [CF.t('lid'), 67, 30], [CF.t('nested foam cups'), 64.5, 40], [p.solution || CF.t('solution'), 58, 62], [CF.t('beaker for support'), 71, 60]]}; },
  filtration(m, S, p) { let g = stand(m, 22, 78, 4, S); g += ringOn(m, 22, 26, 52, 9, S);
    g += `<path d="${pth(m, [['M', 40, 18], ['L', 64, 18], ['L', 53.4, 34], ['L', 53.4, 46], ['L', 50.6, 47], ['L', 50.6, 34], ['Z']])}" fill="${glass(S)}" ${st(S)}/>`;
    g += `<path d="${pth(m, [['M', 42.5, 19], ['L', 61.5, 19], ['L', 52, 32], ['Z']])}" fill="${S.mode === 'color' ? '#fffdf2' : '#fff'}" ${st(S, 0.7, ' stroke-dasharray="1.5 1"')}/>`;
    g += `<path d="${pth(m, [['M', 49, 28], ['L', 55, 28], ['L', 52, 32], ['Z']])}" fill="${S.mode === 'color' ? '#e9e2a8' : '#bbb'}" ${st(S, 0.6)}/>`;
    const B = beakerU(m, 40, 50, 24, 26, 0.3, liquidCol(S, '#e6f1fb'), S); g += B.svg;
    g += `<path d="${pth(m, [['M', 52, 47], ['L', 52, 70]])}" stroke="${S.mode === 'color' ? '#7fb2e5' : '#999'}" stroke-width="${f(0.5 * m.k)}" stroke-dasharray="${f(1 * m.k)} ${f(1.2 * m.k)}"/>`;
    return {svg: g, labels: [[CF.t('funnel'), 62, 22], [CF.t('filter paper'), 44, 21], [CF.t('residue (precipitate)'), 54, 29.5], [CF.t('ring'), 44, 26], [CF.t('ring stand'), 22.8, 40], [CF.t('filtrate'), 62, 72]]}; },
  distillation(m, S, p) { let g = ''; const lc = liquidCol(S, '#dcebfa'); const heat = p.heat === 'burner' ? burner(m, 22, 79, 13, S) : hotplate(m, 22, 79, 22, S);
    const cy = p.heat === 'burner' ? 54 : 63, r = 9; g += heat;
    g += `<path d="${pth(m, [['M', 19.8, cy - r + 0.4], ['L', 19.8, cy - r - 9], ['L', 24.2, cy - r - 9], ['L', 24.2, cy - r + 0.4]])}" fill="${glass(S)}" ${st(S)}/>`;
    g += `<circle cx="${f(m.X(22))}" cy="${f(m.Y(cy))}" r="${f(r * m.k)}" fill="${glass(S)}" ${st(S)}/>`;
    g += `<path d="${pth(m, [['M', 22 - r * 0.92, cy + r * 0.38], ['A', r, r, 0, 0, 0, 22 + r * 0.92, cy + r * 0.38], ['Z']])}" fill="${lc}" ${st(S, 0.6)}/>`;
    // still head with side arm into the condenser
    const hy = cy - r - 9; g += `<path d="${pth(m, [['M', 19.8, hy], ['L', 19.8, hy - 8], ['L', 24.2, hy - 8], ['L', 24.2, hy - 1.5], ['L', 30, hy + 1.6], ['L', 29, hy + 3.6], ['L', 24.2, hy + 1.2], ['L', 24.2, hy]])}" fill="${glass(S)}" ${st(S)}/>`;
    g += thermo(m, 22, hy - 22, hy - 1, S);
    const cx1 = 30, cy1 = hy + 2.6, cx2 = 70, cy2 = hy + 22; const ang = Math.atan2(cy2 - cy1, cx2 - cx1); const nx = -Math.sin(ang), ny = Math.cos(ang); const J = 3.2, T = 1.1;
    const jac = [[cx1 + 4 * Math.cos(ang) + nx * J, cy1 + 4 * Math.sin(ang) + ny * J], [cx2 - 4 * Math.cos(ang) + nx * J, cy2 - 4 * Math.sin(ang) + ny * J], [cx2 - 4 * Math.cos(ang) - nx * J, cy2 - 4 * Math.sin(ang) - ny * J], [cx1 + 4 * Math.cos(ang) - nx * J, cy1 + 4 * Math.sin(ang) - ny * J]];
    g += `<path d="${pth(m, [['M', ...jac[0]], ['L', ...jac[1]], ['L', ...jac[2]], ['L', ...jac[3]], ['Z']])}" fill="${S.mode === 'color' ? '#e3f0fb' : '#f4f4f4'}" ${st(S)}/>`;
    g += `<path d="${pth(m, [['M', cx1 + nx * T, cy1 + ny * T], ['L', cx2 + 3 * Math.cos(ang) + nx * T, cy2 + 3 * Math.sin(ang) + ny * T], ['M', cx1 - nx * T, cy1 - ny * T], ['L', cx2 + 3 * Math.cos(ang) - nx * T, cy2 + 3 * Math.sin(ang) - ny * T]])}" fill="none" ${st(S, 0.9)}/>`;
    // water in at the low end, out at the high end
    const wIn = [cx2 - 7 * Math.cos(ang) - nx * J, cy2 - 7 * Math.sin(ang) - ny * J], wOut = [cx1 + 7 * Math.cos(ang) + nx * J, cy1 + 7 * Math.sin(ang) + ny * J];
    g += tubeLine(m, [wIn, [wIn[0], wIn[1] + 6]], S, 1.2) + tubeLine(m, [wOut, [wOut[0], wOut[1] - 6]], S, 1.2);
    const wc = S.mode === 'color' ? '#1f5fbf' : '#000'; g += CF.arrow(m.X(wIn[0] + 2.2), m.Y(wIn[1] + 6), m.X(wIn[0] + 2.2), m.Y(wIn[1] + 1.5), {c: wc, w: S.lw, hl: 1.5 * m.k}) + CF.arrow(m.X(wOut[0] - 2.2), m.Y(wOut[1] - 1.5), m.X(wOut[0] - 2.2), m.Y(wOut[1] - 6), {c: wc, w: S.lw, hl: 1.5 * m.k});
    const fl = erlen(m, 76, 79, 16, 14, 4.4, 0.25, lc, S); g += fl.svg; g += `<path d="${pth(m, [['M', cx2 + 3 * Math.cos(ang), cy2 + 3 * Math.sin(ang)], ['L', 75, 70]])}" stroke="${S.mode === 'color' ? '#7fb2e5' : '#999'}" stroke-width="${f(0.45 * m.k)}" stroke-dasharray="${f(0.8 * m.k)} ${f(1 * m.k)}"/>`;
    return {svg: g, labels: [[CF.t('thermometer'), 22.8, hy - 16], [CF.t('distilling flask'), 13, cy], [p.heat === 'burner' ? CF.t('Bunsen burner') : CF.t('hot plate'), 12, p.heat === 'burner' ? 72 : 76], [CF.t('condenser'), 52, hy + 9], [CF.t('water in'), wIn[0] + 1, wIn[1] + 6], [CF.t('water out'), wOut[0] - 1, wOut[1] - 6], [CF.t('distillate'), 80, 74]]}; },
  gasover(m, S, p) { let g = ''; const wc = liquidCol(S, '#cfe3f7');
    g += `<path d="${pth(m, [['M', 44, 52], ['L', 44, 78], ['L', 96, 78], ['L', 96, 52]])}" fill="${glass(S)}" stroke="none"/><rect x="${f(m.X(44))}" y="${f(m.Y(57))}" width="${f(52 * m.k)}" height="${f(21 * m.k)}" fill="${wc}"/><path d="${pth(m, [['M', 44, 57], ['L', 96, 57]])}" ${st(S, 0.6)}/><path d="${pth(m, [['M', 44, 52], ['L', 44, 78], ['L', 96, 78], ['L', 96, 52]])}" fill="none" ${st(S)}/>`;
    const gx = 74, gw = 9, gt = 14, gb = 70, gasY = 14 + (gb - gt) * (1 - p.gas); g += `<rect x="${f(m.X(gx - gw / 2))}" y="${f(m.Y(gt))}" width="${f(gw * m.k)}" height="${f((gb - gt) * m.k)}" fill="${glass(S)}" stroke="none"/><rect x="${f(m.X(gx - gw / 2))}" y="${f(m.Y(gasY))}" width="${f(gw * m.k)}" height="${f((gb - gasY) * m.k)}" fill="${wc}"/>`;
    g += `<path d="${pth(m, [['M', gx - gw / 2, gasY], ['Q', gx, gasY - 0.8, gx + gw / 2, gasY]])}" fill="none" ${st(S, 0.6)}/><path d="${pth(m, [['M', gx - gw / 2, gb], ['L', gx - gw / 2, gt + 1], ['Q', gx - gw / 2, gt, gx - gw / 2 + 1, gt], ['L', gx + gw / 2 - 1, gt], ['Q', gx + gw / 2, gt, gx + gw / 2, gt + 1], ['L', gx + gw / 2, gb]])}" fill="none" ${st(S)}/>`;
    for (let v = gt + 4; v < gb - 2; v += 4) g += `<path d="${pth(m, [['M', gx - gw / 2, v], ['L', gx - gw / 2 + 2, v]])}" ${st(S, 0.5)}/>`;
    const fl = erlen(m, 20, 78, 18, 20, 5, 0.35, liquidCol(S, '#e9f3d9'), S); g += fl.svg; g += rect(m, 17.2, fl.nt - 2.5, 5.6, 3.5, S.mode === 'color' ? '#7a5a3a' : '#888', S, ' rx="0.6"');
    g += tubeLine(m, [[20, fl.nt - 2], [20, 8], [56, 8], [56, 60], [72.5, 72], [73, 66]], S, 1.1); g += bubblesU(m, 73.5, 56, 66, S);
    if (p.ptotal) g += text(m.X(70), m.Y(6), '', {fs: S.fs});
    return {svg: g, labels: [[CF.t('reaction flask'), 11, 68, p.reaction], [CF.t('delivery tube'), 38, 8], [CF.t`gas collected${p.gasName ? ', ' + p.gasName : ''}`, 79, gt + 4], [CF.t('water'), 90, 66], [CF.t('inverted graduated cylinder'), 79, 44], [CF.t('trough of water'), 92, 74]]}; },
  crucible(m, S, p) { let g = stand(m, 22, 78, 4, S); g += ringOn(m, 22, 44, 55, 8, S); g += burner(m, 55, 78, 14, S);
    g += `<path d="${pth(m, [['M', 46, 44.6], ['L', 64, 44.6], ['M', 47.5, 43.2], ['L', 55, 46.2], ['M', 62.5, 43.2], ['L', 55, 46.2]])}" fill="none" stroke="${S.mode === 'color' ? '#c9a27a' : '#999'}" stroke-width="${f(1 * m.k)}" stroke-linecap="round"/>`;
    g += `<path d="${pth(m, [['M', 49, 34], ['L', 51, 44], ['Q', 55, 46, 59, 44], ['L', 61, 34], ['Z']])}" fill="${S.mode === 'color' ? '#f4f1ea' : '#fff'}" ${st(S)}/>`;
    g += `<path d="${pth(m, [['M', 51.6, 41], ['Q', 55, 43, 58.4, 41], ['L', 58.9, 39], ['L', 51.1, 39], ['Z']])}" fill="${S.mode === 'color' ? (p.dehydrated ? '#e8e8e8' : '#4a8fd6') : '#bbb'}" stroke="none"/>`;
    g += `<path d="${pth(m, [['M', 48, 32.6], ['L', 61, 30.2]])}" ${st(S, 2.4)}/><path d="${pth(m, [['M', 54, 31.4], ['L', 54.6, 29.8]])}" ${st(S, 1.4)}/>`;
    return {svg: g, labels: [[CF.t('crucible lid (ajar)'), 61, 30], [CF.t('crucible'), 61, 36, p.sample], [CF.t('clay triangle'), 64.5, 44.6], [CF.t('ring'), 47, 44], [CF.t('Bunsen burner'), 58, 72], [CF.t('ring stand'), 22.8, 30]]}; },
  glassware(m, S, p) { let g = ''; const lc = liquidCol(S, '#dcebfa'); const L = [];
    g += beakerU(m, 2, 50, 12, 26, 0.45, lc, S).svg; L.push([CF.t('beaker'), 8, 78]);
    g += erlen(m, 24, 76, 13, 22, 3.6, 0.35, lc, S).svg; L.push([CF.t('Erlenmeyer flask'), 24, 78]);
    g += rect(m, 37, 20, 5, 54, glass(S), S) + `<rect x="${f(m.X(37))}" y="${f(m.Y(46))}" width="${f(5 * m.k)}" height="${f(28 * m.k)}" fill="${lc}"/>` + rect(m, 37, 20, 5, 54, 'none', S) + `<path d="${pth(m, [['M', 34, 74], ['L', 45, 74], ['L', 45, 76], ['L', 34, 76], ['Z']])}" fill="${glass(S)}" ${st(S)}/>`; for (let v = 24; v < 72; v += 3) g += `<path d="${pth(m, [['M', 37, v], ['L', 38.6, v]])}" ${st(S, 0.5)}/>`; L.push([CF.t('graduated cylinder'), 39.5, 78]);
    g += `<path d="${pth(m, [['M', 54, 20], ['L', 54, 54], ['A', 8, 8, 0, 1, 0, 58, 54], ['L', 58, 20]])}" fill="${glass(S)}" ${st(S)}/><path d="${pth(m, [['M', 48.32, 64], ['A', 8, 8, 0, 0, 0, 63.68, 64], ['Z']])}" fill="${lc}" ${st(S, 0.5)}/><path d="${pth(m, [['M', 53.4, 34], ['L', 58.6, 34]])}" ${st(S, 0.8)}/>`; L.push([CF.t('volumetric flask'), 56, 78]);
    g += buret(m, 72, 6, 66, 2.8, 22, lc, S); L.push([CF.t('buret'), 72, 78]);
    g += `<path d="${pth(m, [['M', 85, 6], ['L', 85, 30], ['Q', 82.5, 33, 82.5, 38], ['Q', 82.5, 43, 85, 46], ['L', 85.4, 72], ['L', 86.6, 72], ['L', 87, 46], ['Q', 89.5, 43, 89.5, 38], ['Q', 89.5, 33, 87, 30], ['L', 87, 6], ['Z']])}" fill="${glass(S)}" ${st(S)}/><path d="${pth(m, [['M', 84.6, 18], ['L', 87.4, 18]])}" ${st(S, 0.8)}/>`; L.push([CF.t('volumetric pipet'), 86, 78]);
    g += `<path d="${pth(m, [['M', 94, 40], ['L', 94, 72], ['A', 2.2, 2.2, 0, 0, 0, 98.4, 72], ['L', 98.4, 40]])}" fill="${glass(S)}" ${st(S)}/>`; L.push([CF.t('test tube'), 96.2, 78]);
    return {svg: g, labels: L, bottom: true}; }
};
const NAMES = {titration: CF.t('Titration'), calorimeter: CF.t('Coffee-cup calorimeter'), filtration: CF.t('Gravity filtration'), distillation: CF.t('Simple distillation'), gasover: CF.t('Collecting a gas over water'), crucible: CF.t('Heating a hydrate in a crucible'), glassware: CF.t('Common glassware')};
function labRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.4; const scene = SCENES[p.scene] ? p.scene : 'titration';
  const side = p.labels !== 'none' && p.scene !== 'glassware' ? W * 0.24 : 0; const bot = p.scene === 'glassware' && p.labels !== 'none' ? fs * 4.0 : fs * 0.4;
  const k = Math.min((W - 2 * side) / VW, (H - top - bot) / VH) * p.size; const ox = W / 2 - VW * k / 2, oy = top + (H - top - bot - VH * k) / 2; const m = {k, X: u => ox + u * k, Y: v => oy + v * k};
  const out = SCENES[scene](m, S, p); let svg = title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : '';
  svg += `<g data-lid="scene"${CF.off.scene ? ` transform="translate(${f(CF.off.scene[0])} ${f(CF.off.scene[1])})"` : ''}>${out.svg}</g>`;
  const facts = [];
  if (p.labels !== 'none') { const labs = out.labels.map((l, i) => ({t: p.labels === 'letters' ? String.fromCharCode(65 + i) : l[0], sub: p.labels === 'names' && l[3] ? l[3] : '', full: l[0] + (l[3] ? ` (${l[3]})` : ''), ax: m.X(l[1]), ay: m.Y(l[2]), i}));
    labs.forEach(l => facts.push(`${p.labels === 'letters' ? l.t + ': ' : ''}${l.full}`));
    if (out.bottom) labs.forEach((l, j) => {
      let fz = Math.min(fs * 0.85, (W / 4) / (l.t.length * 0.5)), x = l.ax;
      if (CF.t('test tube') !== 'test tube') {
        const half = CF.tw(l.t, fz, false, S.font) / 2 + fs * 0.15;
        x = Math.max(half, Math.min(W - half, x));
      }
      svg += text(x, H - bot + fs * (j % 2 ? 2.7 : 1.3), l.t, {fs: fz, a: 'middle', id: 'l' + l.i}); });
    else { const L = labs.filter(l => l.ax < W / 2).sort((a, b) => a.ay - b.ay), R = labs.filter(l => l.ax >= W / 2).sort((a, b) => a.ay - b.ay);
      [[L, side - fs * 0.4, 'end'], [R, W - side + fs * 0.4, 'start']].forEach(([arr, tx, an]) => { let last = -1e9; arr.forEach(l => { let y = Math.max(l.ay, last + fs * (1.35 + (l.prevSub ? 1.0 : 0))); y = Math.min(y, H - fs * 0.6); last = y; const id = 'l' + l.i; const o = CF.off[id] || [0, 0];
        const avail = side - fs * 0.8; const fz = Math.min(fs * 0.9, avail / (Math.max(l.t.length, l.sub.length * 0.85) * 0.5)); const tw = 0; const ex = an === 'end' ? tx + fs * 0.2 + o[0] : tx - fs * 0.2 + o[0];
        svg += `<line x1="${f(ex)}" y1="${f(y - fs * 0.3 + o[1])}" x2="${f(l.ax)}" y2="${f(l.ay)}" stroke="${S.mute}" stroke-width="${f(Math.max(0.6, S.lw * 0.6))}"/><circle cx="${f(l.ax)}" cy="${f(l.ay)}" r="${f(Math.max(1, S.lw))}" fill="${S.mute}"/>`;
        svg += text(tx, y, l.t, {fs: fz, a: an, rich: 'auto', id, b: p.labels === 'letters'}); if (l.sub) { svg += text(tx + o[0], y + o[1] + fs * 1.0, l.sub, {fs: fz * 0.88, a: an, rich: 'auto', c: S.mute}); } void tw; const nx = arr[arr.indexOf(l) + 1]; if (nx) nx.prevSub = !!l.sub; }); }); } }
  if (scene === 'gasover') facts.push(CF.t('P(total) = P(gas) + P(H2O); level the water inside and outside the cylinder before reading the volume'));
  if (scene === 'distillation') facts.push(CF.t('Water enters the condenser at the lower end; the thermometer bulb sits at the side arm to read the vapor temperature'));
  if (scene === 'crucible') facts.push(CF.t('Heat to constant mass; mass lost = water driven off'));
  return {body: svg, facts: facts.length ? facts : [NAMES[scene]], key: facts.join(' | ')};
}
CF.register({
  render: labRender, id: 'lab', label: CF.t('Lab setups'), group: 'Lab setups',
  defaults: {scene: 'titration', labels: 'names', titrant: '0.100 M NaOH', analyte: 'HCl + indicator', indicator: 'phth', stir: false, solution: 'solution', heat: 'burner', gas: 0.45, gasName: 'H2(g)', reaction: 'Mg + HCl', sample: 'hydrate', dehydrated: false, size: 1},
  prose: {analyte: CF.t('HCl + indicator'), solution: CF.t('solution'), sample: CF.t('hydrate')},
  note: CF.t('Labels sit at the sides with leader lines, and you can drag them. Letters instead of names make a "label the equipment" question, with the names in the answer key.'),
  controls: p => FS(CF.t('Setup'), ctl('fig', 'scene', CF.t('Setup'), 'sel', p, {opts: Object.entries(NAMES)}) + ctl('fig', 'labels', CF.t('Labels'), 'sel', p, {opts: [['names', CF.t('Names')], ['letters', CF.t('Letters (for a quiz)')], ['none', CF.t('None')]]}) + ctl('fig', 'size', CF.t('Size (× auto)'), 'num', p, {step: 0.1, min: 0.4}))
    + FS(CF.t('Details'), ctl('fig', 'titrant', CF.t('Titrant (titration)'), 'text', p) + ctl('fig', 'analyte', CF.t('Flask contents (titration)'), 'text', p) + ctl('fig', 'indicator', CF.t('Flask color (titration)'), 'sel', p, {opts: [['phth', CF.t('Pink (phenolphthalein endpoint)')], ['mo', CF.t('Orange (methyl orange)')], ['btb', CF.t('Green (bromothymol blue)')], ['none', CF.t('Colorless')]]}) + ctl('fig', 'stir', CF.t('Magnetic stirrer (titration)'), 'chk', p)
      + ctl('fig', 'solution', CF.t('Solution label (calorimeter)'), 'text', p) + ctl('fig', 'heat', CF.t('Heat source (distillation)'), 'sel', p, {opts: [['burner', CF.t('Bunsen burner')], ['plate', CF.t('Hot plate')]]}) + ctl('fig', 'gas', CF.t('Fraction of the cylinder filled with gas'), 'num', p, {step: 0.05, min: 0, max: 0.95})
      + ctl('fig', 'gasName', CF.t('Gas name'), 'text', p) + ctl('fig', 'reaction', CF.t('Reaction in the flask (gas)'), 'text', p) + ctl('fig', 'sample', CF.t('Sample (crucible)'), 'text', p) + ctl('fig', 'dehydrated', CF.t('Sample already dehydrated (white)'), 'chk', p)),
  numeric: ['gas'],
  varyDefaults: {vLetters: true},
  varyControls: o => ctl('vt', 'vLetters', CF.t('Letters on each form (labels shuffled)'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => ({...base, labels: o.vLetters ? 'letters' : base.labels})),
  fileName: p => 'lab-' + p.scene,
  test: {SCENES}
});
})();

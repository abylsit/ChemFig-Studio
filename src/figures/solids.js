/* Types of solids: ionic lattices, metallic bonding, alloys, covalent network solids, molecular solids and hydrates. */
(function () {
'use strict';
const {f, text, ctl, fs: FS} = CF; const P = CF.P;
// ionic radii (pm) for the lattice pictures
const IONIC = {NaCl: [['Na', 1, 102], ['Cl', -1, 181]], KCl: [['K', 1, 138], ['Cl', -1, 181]], LiF: [['Li', 1, 76], ['F', -1, 133]], MgO: [['Mg', 2, 72], ['O', -2, 140]], CaO: [['Ca', 2, 100], ['O', -2, 140]], KBr: [['K', 1, 138], ['Br', -1, 196]], NaF: [['Na', 1, 102], ['F', -1, 133]]};
const METALS = {Na: [1, 186], Mg: [2, 160], Al: [3, 143], Cu: [2, 128], Fe: [2, 126], K: [1, 227], Ag: [1, 144]};
const SUBST = {brass: ['Cu', 128, 'Zn', 134, CF.t('brass (copper and zinc)')], bronze: ['Cu', 128, 'Sn', 140, CF.t('bronze (copper and tin)')], sterling: ['Ag', 144, 'Cu', 128, CF.t('sterling silver (silver and copper)')], pewter: ['Sn', 140, 'Sb', 140, CF.t('pewter (tin and antimony)')]};
const INTER = {steel: ['Fe', 126, 'C', 77, CF.t('steel (iron and carbon)')], nitride: ['Fe', 126, 'N', 71, CF.t('iron with nitrogen')]};
const MOLEC = {I2: CF.t('iodine, I₂'), CO2: CF.t('dry ice, CO₂'), H2O: CF.t('ice, H₂O'), S8: CF.t('sulfur')};
const HYD = {cuso4: ['Cu^2+', 'SO4^2-', 'CuSO₄·5H₂O', 4], cocl2: ['Co^2+', 'Cl-', 'CoCl₂·6H₂O', 6], bacl2: ['Ba^2+', 'Cl-', 'BaCl₂·2H₂O', 2]};
const KIND = {ionic: CF.t('Ionic solid'), metallic: CF.t('Metallic solid'), subst: CF.t('Substitutional alloy'), inter: CF.t('Interstitial alloy'), diamond: CF.t('Covalent network solid (diamond)'), graphite: CF.t('Covalent network solid (graphite)'), sio2: CF.t('Covalent network solid (SiO₂)'), molecular: CF.t('Molecular solid'), hydrate: CF.t('Hydrate')};
const qstr = q => (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
function shadeDefs(S, pal, ids) { if (S.mode !== 'color') return ''; return '<defs>' + ids.map(e => `<radialGradient id="sh${e}" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.45" stop-color="${pal[e].fill}" stop-opacity="1"/><stop offset="1" stop-color="${pal[e].fill}" stop-opacity="1"/></radialGradient>`).join('') + '</defs>'; }
function ball(x, y, r, el, pal, S, o = {}) { const pp = pal[el] || {fill: '#ccc', pat: ''}; const fill = pp.pat ? `url(#p${pp.pat})` : o.shade && S.mode === 'color' ? `url(#sh${el})` : pp.fill; const sw = Math.max(0.6, S.lw * 0.6);
  let g = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="#1a1a1a" stroke-width="${f(sw)}"/>`;
  if (o.label && r > S.fs * 0.45) { const dark = !pp.pat && S.mode === 'color' && !o.shade && lum(pp.fill) < 0.45; const fsz = Math.min(r * 0.8, S.fs * 0.95); g += `<text x="${f(x)}" y="${f(y + fsz * 0.36)}" text-anchor="middle" font-size="${f(fsz)}" font-weight="bold" fill="${dark ? '#fff' : '#000'}"${pp.pat ? ' stroke="#fff" stroke-width="2.4" paint-order="stroke"' : ''}>${o.label}</text>`; }
  return g; }
const lum = hex => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return 1; const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/* each panel draws into box b = {x, y, w, h} and returns {svg, key: [[el, label]]} */
function ionicPanel(b, p, S) { const [C, A] = IONIC[p.ionic] || IONIC.NaCl; const pal = P.palette(S, [C[0], A[0]]);
  if (p.view === 'cube') { const n = 3, d = C[2] + A[2]; const pts = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) pts.push({i, j, k, c: (i + j + k) % 2 === 0});
    const ox = 0.5, oy = 0.32; const proj = q => [q.i + q.k * ox, -(q.j) + q.k * oy];
    const xs = pts.map(q => proj(q)[0]), ys = pts.map(q => proj(q)[1]); const span = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * A[2] / d, (Math.max(...ys) - Math.min(...ys) + 2 * A[2] / d) * b.w / b.h);
    const s = Math.min(b.w / (Math.max(...xs) - Math.min(...xs) + 2.2 * A[2] / d), b.h / (Math.max(...ys) - Math.min(...ys) + 2.2 * A[2] / d)); const cx = b.x + b.w / 2 - s * (Math.max(...xs) + Math.min(...xs)) / 2, cy = b.y + b.h / 2 - s * (Math.max(...ys) + Math.min(...ys)) / 2;
    let g = shadeDefs(S, pal, [C[0], A[0]]); if (p.lines) { pts.forEach(q => { [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(([di, dj, dk]) => { if (q.i + di < n && q.j + dj < n && q.k + dk < n) { const a = proj(q), c = proj({i: q.i + di, j: q.j + dj, k: q.k + dk}); g += `<line x1="${f(cx + a[0] * s)}" y1="${f(cy + a[1] * s)}" x2="${f(cx + c[0] * s)}" y2="${f(cy + c[1] * s)}" stroke="#888" stroke-width="${f(S.lw * 0.6)}"/>`; } }); }); }
    pts.sort((u, v) => v.k - u.k || u.j - v.j).forEach(q => { const [x, y] = proj(q); const I = q.c ? C : A; g += ball(cx + x * s, cy + y * s, I[2] / d * s * (p.lines ? 0.55 : 0.98), I[0], pal, S, {shade: true, label: p.labels === 'charge' ? qstr(I[1]) : p.labels === 'symbol' ? I[0] + qstr(I[1]) : ''}); });
    return {svg: g, key: [[C[0], C[0] + '^{' + qstr(C[1]) + '}'], [A[0], A[0] + '^{' + qstr(A[1]) + '}']], pal}; }
  const cols = p.cols, rows = p.rows; const d = C[2] + A[2]; const s = Math.min(b.w / ((cols - 1) * d + 2 * A[2]), b.h / ((rows - 1) * d + 2 * A[2])); const x0 = b.x + b.w / 2 - (cols - 1) * d * s / 2, y0 = b.y + b.h / 2 - (rows - 1) * d * s / 2;
  let g = ''; const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({r, c, cat: (r + c) % 2 === 0}); cells.sort((u, v) => u.cat - v.cat);
  cells.forEach(q => { const I = q.cat ? C : A; g += ball(x0 + q.c * d * s, y0 + q.r * d * s, I[2] * s, I[0], pal, S, {label: p.labels === 'charge' ? qstr(I[1]) : p.labels === 'symbol' ? I[0] + qstr(I[1]) : ''}); });
  return {svg: g, key: [[C[0], C[0] + '^{' + qstr(C[1]) + '}'], [A[0], A[0] + '^{' + qstr(A[1]) + '}']], pal}; }
function metallicPanel(b, p, S, r) { const [q, rad] = METALS[p.metal] || METALS.Na; const pal = P.palette(S, [p.metal, 'e']); const cols = p.cols, rows = p.rows; const d = rad * 2 * 1.08;
  const s = Math.min(b.w / (cols * d + d * 0.4), b.h / (rows * d * 0.866 + d * 0.6)); const W = cols * d * s, H = ((rows - 1) * 0.866 * d + d) * s; const x0 = b.x + (b.w - W) / 2 + d * s / 2, y0 = b.y + (b.h - H) / 2 + d * s / 2;
  const sea = S.mode === 'color' ? '#dce9fb' : '#eee'; const rx0 = x0 - d * s * 0.62, ry0 = y0 - d * s * 0.62, rw = (cols - 1) * d * s + d * s * 1.24, rh = (rows - 1) * 0.866 * d * s + d * s * 1.24; let g = `<rect x="${f(rx0)}" y="${f(ry0)}" width="${f(rw)}" height="${f(rh)}" rx="${f(d * s * 0.3)}" fill="${sea}" stroke="${S.mode === 'color' ? '#9db8e6' : '#999'}" stroke-width="${f(S.lw * 0.6)}"/>`;
  const sites = []; for (let i = 0; i < rows; i++) for (let j = 0; j < cols - (i % 2 ? 1 : 0); j++) sites.push([x0 + j * d * s + (i % 2 ? d * s / 2 : 0), y0 + i * 0.866 * d * s]);
  sites.forEach(([x, y]) => { g += ball(x, y, rad * s * 0.78, p.metal, pal, S, {label: p.labels === 'none' ? '' : p.labels === 'symbol' ? p.metal + qstr(q) : qstr(q)}); });
  // electrons in the gaps between cations
  const ne = Math.round(sites.length * q * p.eFrac); const rng = r; const rc = rad * s * 0.78, er = Math.max(S.fs * 0.32, d * s * 0.1); const pick = [];
  const bx0 = rx0 + er, bx1 = rx0 + rw - er, by0 = ry0 + er, by1 = ry0 + rh - er;
  for (let t = 0; t < 4000 && pick.length < ne; t++) { const x = bx0 + rng() * (bx1 - bx0), y = by0 + rng() * (by1 - by0); if (sites.some(([sx2, sy2]) => Math.hypot(x - sx2, y - sy2) < rc + er * 0.9)) continue; if (pick.some(([px, py]) => Math.hypot(x - px, y - py) < er * 2)) continue; pick.push([x, y]); }
  const ec = S.mode === 'color' ? '#1f4fa3' : '#000'; pick.forEach(([x, y]) => { const jx = 0, jy = 0; g += p.eStyle === 'dot' ? `<circle cx="${f(x + jx)}" cy="${f(y + jy)}" r="${f(Math.max(1.4, d * s * 0.06))}" fill="${ec}"/>` : text(x + jx, y + jy + S.fs * 0.25, 'e^{−}', {fs: Math.min(S.fs * 0.8, d * s * 0.26), a: 'middle', rich: true, c: ec}); });
  return {svg: g, key: [[p.metal, CF.t`${p.metal}^{${qstr(q)}} cation`]], pal, extra: CF.t('sea of delocalized electrons')}; }
function packPanel(b, p, S, r, inter) { const [H1, r1, H2, r2] = inter ? INTER[p.inter] || INTER.steel : SUBST[p.subst] || SUBST.brass; const pal = P.palette(S, [H1, H2]); const cols = p.cols + 1, rows = p.rows;
  let g = ''; if (!inter) { const d = 2 * r1; const s = Math.min(b.w / (cols * d + d * 0.6), b.h / ((rows - 1) * 0.866 * d + 2 * Math.max(r1, r2))); const W = (cols - 0.5) * d * s, Hh = (rows - 1) * 0.866 * d * s; const x0 = b.x + (b.w - W) / 2 + d * s / 2, y0 = b.y + (b.h - Hh) / 2;
    const sites = []; for (let i = 0; i < rows; i++) for (let j = 0; j < cols - (i % 2 ? 1 : 0); j++) sites.push([x0 + j * d * s + (i % 2 ? d * s / 2 : 0), y0 + i * 0.866 * d * s]);
    const nSub = Math.round(sites.length * p.frac); const order = CF.shuffle(r, sites.map((_, i) => i)); const sub = new Set(order.slice(0, nSub));
    sites.forEach(([x, y], i) => { const e = sub.has(i) ? H2 : H1; g += ball(x, y, (sub.has(i) ? r2 : r1) * s, e, pal, S, {label: p.labels === 'none' ? '' : e}); }); }
  else { const d = 2 * r1; const s = Math.min(b.w / (cols * d), b.h / (rows * d)); const x0 = b.x + (b.w - (cols - 1) * d * s) / 2, y0 = b.y + (b.h - (rows - 1) * d * s) / 2;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) g += ball(x0 + j * d * s, y0 + i * d * s, r1 * s, H1, pal, S, {label: p.labels === 'none' ? '' : H1});
    const holes = []; for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) holes.push([x0 + (j + 0.5) * d * s, y0 + (i + 0.5) * d * s]); const nI = Math.round(holes.length * p.frac);
    const rs = Math.min(r2, r1 * 0.5) * s; CF.shuffle(r, holes).slice(0, nI).forEach(([x, y]) => { g += ball(x, y, rs, H2, pal, S, {label: p.labels === 'none' ? '' : H2}); }); }
  return {svg: g, key: [[H1, H1], [H2, H2]], pal}; }
function project(pt, yaw, pitch) { const [x, y, z] = pt; const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [x1, -y1, z2]; }
function fitPts(b, pts, pad) { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); const s = Math.min(b.w / (Math.max(...xs) - Math.min(...xs) + 2 * pad), b.h / (Math.max(...ys) - Math.min(...ys) + 2 * pad)); return {s, ox: b.x + b.w / 2 - s * (Math.max(...xs) + Math.min(...xs)) / 2, oy: b.y + b.h / 2 - s * (Math.max(...ys) + Math.min(...ys)) / 2}; }
function diamondPanel(b, p, S) { const base = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0], [.25, .25, .25], [.25, .75, .75], [.75, .25, .75], [.75, .75, .25]]; const N = 2; let atoms = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (let k = 0; k <= 1; k++) base.forEach(q => { const a = [q[0] + i, q[1] + j, q[2] + k]; if (a[0] <= N + 1e-6 && a[1] <= N + 1e-6 && a[2] <= 1 + 1e-6) atoms.push(a); });
  atoms = atoms.filter((a, i) => atoms.findIndex(c => Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) < 1e-6) === i);
  const bl = Math.sqrt(3) / 4; const bonds = []; atoms.forEach((a, i) => atoms.forEach((c, j) => { if (j > i && Math.abs(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) - bl) < 1e-3) bonds.push([i, j]); }));
  // drop atoms with a single bond (dangling corners)
  const deg = atoms.map((_, i) => bonds.filter(bd => bd[0] === i || bd[1] === i).length); const keep = atoms.map((_, i) => deg[i] >= 2);
  const pr = atoms.map(a => project([a[0] - N / 2, a[2] - 0.5, a[1] - N / 2], 0.55, 0.42)); const F = fitPts(b, pr.filter((_, i) => keep[i]), 0.2); const el = p.network === 'sic' ? ['Si', 'C'] : ['C', 'C']; const pal = P.palette(S, [...new Set(el)]);
  let g = shadeDefs(S, pal, [...new Set(el)]); const lw = Math.max(1, S.lw * 1.3);
  const items = []; bonds.forEach(([i, j]) => { if (keep[i] && keep[j]) items.push({z: (pr[i][2] + pr[j][2]) / 2 - 0.01, s: `<line x1="${f(F.ox + pr[i][0] * F.s)}" y1="${f(F.oy + pr[i][1] * F.s)}" x2="${f(F.ox + pr[j][0] * F.s)}" y2="${f(F.oy + pr[j][1] * F.s)}" stroke="#444" stroke-width="${f(lw)}"/>`}); });
  atoms.forEach((a, i) => { if (!keep[i]) return; const sub = Math.round((a[0] + a[1] + a[2]) * 4) % 2; items.push({z: pr[i][2], s: ball(F.ox + pr[i][0] * F.s, F.oy + pr[i][1] * F.s, F.s * 0.075, el[sub], pal, S, {shade: true})}); });
  items.sort((u, v) => u.z - v.z).forEach(it => { g += it.s; });
  return {svg: g, key: [...new Set(el)].map(e => [e, CF.t`${e} atom`]), pal, extra: CF.t('each atom covalently bonded to 4 others')}; }
function graphitePanel(b, p, S) { const layers = 3; const pts = [], bonds = []; const R = 1;
  for (let L = 0; L < layers; L++) { const off = L % 2 ? 1 : 0; const idx = {}; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) for (const t of [0, 1]) { const x = (i + j * 0.5) * Math.sqrt(3) * R + (t ? Math.sqrt(3) / 2 * R : 0) + off * Math.sqrt(3) / 2 * R, z = j * 1.5 * R + (t ? 0.5 * R : 0) + (off ? 0.5 * R : 0);
      if (Math.abs(x) > 5.2 || Math.abs(z) > 3.2) continue; idx[`${i},${j},${t}`] = pts.length; pts.push([x, L * 3.0, z]); }
    Object.entries(idx).forEach(([k, a]) => { const [i, j, t] = k.split(',').map(Number); const nbr = t === 0 ? [[i, j, 1], [i - 1, j, 1], [i, j - 1, 1]] : []; nbr.forEach(n => { const c = idx[n.join(',')]; if (c !== undefined && Math.hypot(pts[a][0] - pts[c][0], pts[a][2] - pts[c][2]) < 1.05) bonds.push([a, c]); }); }); }
  const pr = pts.map(q => project(q, 0.25, 0.32)); const F = fitPts(b, pr, 0.6); const pal = P.palette(S, ['C']); let g = shadeDefs(S, pal, ['C']); const lw = Math.max(1, S.lw * 1.1);
  const items = []; bonds.forEach(([i, j]) => items.push({z: (pr[i][2] + pr[j][2]) / 2 - 0.01, s: `<line x1="${f(F.ox + pr[i][0] * F.s)}" y1="${f(F.oy + pr[i][1] * F.s)}" x2="${f(F.ox + pr[j][0] * F.s)}" y2="${f(F.oy + pr[j][1] * F.s)}" stroke="#444" stroke-width="${f(lw)}"/>`}));
  pts.forEach((q, i) => items.push({z: pr[i][2], s: ball(F.ox + pr[i][0] * F.s, F.oy + pr[i][1] * F.s, F.s * 0.17, 'C', pal, S, {shade: true})}));
  items.sort((u, v) => u.z - v.z).forEach(it => { g += it.s; });
  // dashed lines between layers
  const ex = [[0, 0, 0], [3.4, 0, 0.8]]; ex.forEach(([x, , z]) => { for (let L = 0; L < layers - 1; L++) { const a = project([x, L * 3 + 0.25, z], 0.25, 0.32), c = project([x, (L + 1) * 3 - 0.25, z], 0.25, 0.32); g += `<line x1="${f(F.ox + a[0] * F.s)}" y1="${f(F.oy + a[1] * F.s)}" x2="${f(F.ox + c[0] * F.s)}" y2="${f(F.oy + c[1] * F.s)}" stroke="${S.mode === 'color' ? '#1f5fbf' : '#000'}" stroke-width="${f(S.lw)}" stroke-dasharray="${f(S.lw * 2.5)} ${f(S.lw * 2)}"/>`; } });
  if (p.notes) { const a = project([3.4, 1.5, 0.8], 0.25, 0.32); g += text(b.x + b.w, F.oy + a[1] * F.s + S.fs * 0.3, CF.t('weak forces between layers'), {a: 'end', fs: S.fs * 0.8, c: S.mode === 'color' ? '#1f5fbf' : '#000', halo: true}); }
  return {svg: g, key: [['C', CF.t('C atom')]], pal, extra: CF.t('layers of hexagonal rings; layers slide past each other')}; }
function sio2Panel(b, p, S) { const cols = p.cols, rows = p.rows; const pal = P.palette(S, ['Si', 'O']); const d = 1; const s = Math.min(b.w / (cols * d), b.h / (rows * d)); const x0 = b.x + (b.w - (cols - 1) * d * s) / 2, y0 = b.y + (b.h - (rows - 1) * d * s) / 2; const lw = Math.max(1, S.lw * 1.3);
  let g = ''; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const x = x0 + j * d * s, y = y0 + i * d * s; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dx, dy]) => { const ex = x + dx * d * s * 0.5, ey = y + dy * d * s * 0.5; g += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#444" stroke-width="${f(lw)}"/>`; }); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const x = x0 + j * d * s, y = y0 + i * d * s; [[0.5, 0], [0, 0.5]].forEach(([dx, dy]) => { g += ball(x + dx * d * s, y + dy * d * s, s * 0.14, 'O', pal, S, {label: p.labels === 'none' ? '' : 'O'}); }); if (i === 0) g += ball(x, y - 0.5 * d * s, s * 0.14, 'O', pal, S, {label: p.labels === 'none' ? '' : 'O'}); if (j === 0) g += ball(x - 0.5 * d * s, y, s * 0.14, 'O', pal, S, {label: p.labels === 'none' ? '' : 'O'}); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) g += ball(x0 + j * d * s, y0 + i * d * s, s * 0.2, 'Si', pal, S, {label: p.labels === 'none' ? '' : 'Si'});
  return {svg: g, key: [['Si', CF.t('Si atom')], ['O', CF.t('O atom')]], pal, extra: CF.t('each Si bonded to 4 O, each O bridges 2 Si (drawn flat)')}; }
function molecularPanel(b, p, S) { const sp = P.species(p.molec); const els = [...new Set(sp.atoms.map(a => a[0]))]; const pal = P.palette(S, els); const cols = p.cols, rows = p.rows; const d = sp.r * 2.25;
  const s = Math.min(b.w / (cols * d), b.h / (rows * d)); const x0 = b.x + (b.w - (cols - 1) * d * s) / 2, y0 = b.y + (b.h - (rows - 1) * d * s) / 2; let g = '';
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const rot = p.molec === 'H2O' ? ((i + j) % 2 ? 30 : -150) + i * 20 : (i + j) % 2 ? 40 : -40; g += P.draw(sp, x0 + j * d * s, y0 + i * d * s, s, rot, pal, S, {}); }
  return {svg: g, key: els.map(e => [e, CF.t`${e} atom`]), pal, extra: CF.t('molecules held by intermolecular forces')}; }
function hydratePanel(b, p, S) { const [cat, an, name, nW] = HYD[p.hydrate] || HYD.cuso4; const sc = P.species(cat), sa = P.species(an), sw = P.species('H2O'); const els = [...new Set([...sc.atoms, ...sa.atoms, ...sw.atoms].map(a => a[0]))]; const pal = P.palette(S, els);
  const cols = Math.max(2, p.cols - 2), rows = Math.max(2, p.rows - 1); const d = (sc.r + sa.r) * 1.0 + sw.r * 2.4; const s = Math.min(b.w / (cols * d), b.h / (rows * d)); const x0 = b.x + (b.w - (cols - 1) * d * s) / 2, y0 = b.y + (b.h - (rows - 1) * d * s) / 2; let g = '';
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const x = x0 + j * d * s, y = y0 + i * d * s; if ((i + j) % 2) { g += P.draw(sa, x, y, s, 0, pal, S, {charges: 'corner'}); continue; }
    const k = Math.min(4, nW); for (let w = 0; w < k; w++) { const ang = 45 + w * 360 / k; const R = (sc.r + sw.r * 0.95) * s; const wx = x + Math.cos(ang * Math.PI / 180) * R, wy = y + Math.sin(ang * Math.PI / 180) * R; g += P.draw(sw, wx, wy, s, ang - 90, pal, S, {}); }
    g += P.draw(sc, x, y, s, 0, pal, S, {charges: 'corner'}); }
  return {svg: g, key: [[cat, P.label(cat)], [an, P.label(an)], ['H2O', 'H_2O']], pal, extra: CF.t`water molecules built into the crystal (${name}; drawn schematically)`, species: true}; }
function panel(kind, b, p, S, r) { switch (kind) { case 'ionic': return ionicPanel(b, p, S); case 'metallic': return metallicPanel(b, p, S, r); case 'subst': return packPanel(b, p, S, r, false); case 'inter': return packPanel(b, p, S, r, true);
  case 'diamond': return diamondPanel(b, p, S); case 'graphite': return graphitePanel(b, p, S); case 'sio2': return sio2Panel(b, p, S); case 'molecular': return molecularPanel(b, p, S); case 'hydrate': return hydratePanel(b, p, S); } return {svg: '', key: [], pal: {}}; }
function caption(kind, p) { if (kind === 'ionic') return CF.t`Ionic solid: ${p.ionic.replace(/(\d)/g, '_$1')}`; if (kind === 'subst') return CF.t('Substitutional alloy: ') + (SUBST[p.subst] || SUBST.brass)[4]; if (kind === 'inter') return CF.t('Interstitial alloy: ') + (INTER[p.inter] || INTER.steel)[4];
  if (kind === 'metallic') return CF.t`Metallic solid: ${p.metal}`; if (kind === 'molecular') return CF.t('Molecular solid: ') + MOLEC[p.molec]; if (kind === 'hydrate') return CF.t('Hydrate: ') + (HYD[p.hydrate] || HYD.cuso4)[2]; return KIND[kind]; }
function solidsRender(p, S, W, H, cm) {
  const fs = S.fs; const title = CF.titleOf(cm, ''); const top = title ? fs * 2.6 : fs * 0.5; const kinds = p.kind === 'compare' ? String(p.compare || 'ionic, metallic, diamond, molecular').split(/[,\s]+/).filter(k => KIND[k]) : [p.kind];
  const n = kinds.length; const cols = n <= 2 ? n : n <= 4 ? 2 : 3; const rows = Math.ceil(n / cols); const capH = p.caption !== 'none' ? fs * 2.0 : fs * 0.3; const keyH = p.key && n === 1 ? fs * 2.2 : 0;
  const cw = W / cols, ch = (H - top - keyH) / rows; const r = CF.rng(p.seed || 1);
  let svg = P.defs() + (title ? text(W / 2, fs * 1.7, title, {fs: fs * 1.12, a: 'middle', b: true, id: 'title'}) : ''); const facts = [];
  kinds.forEach((k, i) => { const c = i % cols, rw = Math.floor(i / cols); const pad = fs * 0.6; const b = {x: c * cw + pad, y: top + rw * ch + pad * 0.5, w: cw - 2 * pad, h: ch - capH - pad};
    const out = panel(k, b, p, S, r); svg += `<g data-lid="p${i}"${CF.off['p' + i] ? ` transform="translate(${f(CF.off['p' + i][0])} ${f(CF.off['p' + i][1])})"` : ''}>${out.svg}</g>`;
    if (p.caption !== 'none') { const t = p.caption === 'letter' ? `(${'ABCDEFGHI'[i]})` : caption(k, p); svg += text(c * cw + cw / 2, top + rw * ch + ch - capH + fs * 1.2, t, {fs: Math.min(fs, cw * 0.95 / (t.length * 0.5)), a: 'middle', rich: 'auto', b: p.caption !== 'letter', id: 'c' + i}); }
    facts.push(`${p.caption === 'letter' ? '(' + 'ABCDEFGHI'[i] + ') ' : ''}${caption(k, p).replace(/_/g, '')}${out.extra ? ': ' + out.extra : ''}`);
    if (keyH) { let kx = W / 2; const items = out.key.map(([e, lab]) => ({e, lab, w: CF.richW(CF.richSegs(lab, true), fs * 0.9) + fs * 1.6})); const tot = items.reduce((s2, it) => s2 + it.w + fs, -fs) + (out.extra ? CF.richW(CF.richSegs(out.extra, true), fs * 0.85) + fs * 1.5 : 0); kx = Math.max(fs, (W - tot) / 2); const ky = H - keyH / 2;
      items.forEach(it => { if (out.species) svg += P.draw(P.species(it.e), kx + fs * 0.5, ky, fs * 0.42, 0, out.pal, S, {charges: 'none'}); else svg += ball(kx + fs * 0.5, ky, fs * 0.5, it.e, out.pal, S, {}); svg += text(kx + fs * 1.3, ky + fs * 0.32, it.lab, {fs: fs * 0.9, rich: 'auto'}); kx += it.w + fs; });
      if (out.extra) svg += text(kx + fs * 0.5, ky + fs * 0.32, out.extra, {fs: fs * 0.85, c: S.mute}); } });
  return {body: svg, facts, key: facts.join(' | ')};
}
CF.register({
  render: solidsRender, id: 'solids', label: CF.t('Types of solids'), group: 'Solids',
  defaults: {kind: 'ionic', compare: 'ionic, metallic, diamond, molecular', ionic: 'NaCl', view: 'layer', lines: false, metal: 'Na', eStyle: 'text', eFrac: 0.6, subst: 'brass', inter: 'steel', frac: 0.25, network: 'diamond', molec: 'I2', hydrate: 'cuso4', cols: 7, rows: 5, labels: 'charge', caption: 'name', key: true, notes: true, seed: 1},
  note: CF.t('Sizes follow real ionic and atomic radii (interstitial atoms are capped to fit the holes). The comparison panel takes a list such as "ionic, metallic, diamond, graphite, sio2, molecular, subst, inter, hydrate"; label the panels with letters for a "which is which" question.'),
  controls: p => FS(CF.t('Solid'), ctl('fig', 'kind', CF.t('Type'), 'sel', p, {opts: [...Object.entries(KIND), ['compare', CF.t('Several side by side')]]}) + ctl('fig', 'compare', CF.t('Panels (for several)'), 'text', p, {wide: true})
      + ctl('fig', 'ionic', CF.t('Ionic compound'), 'sel', p, {opts: Object.keys(IONIC).map(k => [k, k])}) + ctl('fig', 'view', CF.t('Ionic view'), 'sel', p, {opts: [['layer', CF.t('One layer (flat)')], ['cube', CF.t('3D cube')]]}) + ctl('fig', 'lines', CF.t('Lattice lines (3D cube)'), 'chk', p)
      + ctl('fig', 'metal', CF.t('Metal'), 'sel', p, {opts: Object.keys(METALS).map(k => [k, k])}) + ctl('fig', 'eStyle', CF.t('Electrons'), 'sel', p, {opts: [['text', CF.t('e⁻ labels')], ['dot', CF.t('Dots')]]}) + ctl('fig', 'eFrac', CF.t('Electrons shown (fraction of valence electrons)'), 'num', p, {step: 0.1, min: 0, max: 1})
      + ctl('fig', 'subst', CF.t('Substitutional alloy'), 'sel', p, {opts: Object.entries(SUBST).map(([k, v]) => [k, v[4]])}) + ctl('fig', 'inter', CF.t('Interstitial alloy'), 'sel', p, {opts: Object.entries(INTER).map(([k, v]) => [k, v[4]])}) + ctl('fig', 'frac', CF.t('Fraction of second element'), 'num', p, {step: 0.05, min: 0, max: 1})
      + ctl('fig', 'network', CF.t('Diamond-type network'), 'sel', p, {opts: [['diamond', CF.t('Diamond (C)')], ['sic', CF.t('Silicon carbide (SiC)')]]}) + ctl('fig', 'molec', CF.t('Molecular solid'), 'sel', p, {opts: Object.entries(MOLEC).filter(([k]) => k !== 'S8').map(([k, v]) => [k, v])}) + ctl('fig', 'hydrate', CF.t('Hydrate'), 'sel', p, {opts: Object.entries(HYD).map(([k, v]) => [k, v[2]])}))
    + FS(CF.t('Layout and labels'), ctl('fig', 'cols', CF.t('Columns'), 'num', p, {step: 1, min: 2, max: 14}) + ctl('fig', 'rows', CF.t('Rows'), 'num', p, {step: 1, min: 2, max: 10}) + ctl('fig', 'labels', CF.t('Labels on particles'), 'sel', p, {opts: [['charge', CF.t('Charges')], ['symbol', CF.t('Symbols')], ['none', CF.t('None')]]})
      + ctl('fig', 'caption', CF.t('Caption'), 'sel', p, {opts: [['name', CF.t('Type of solid')], ['letter', CF.t('Letters (A, B, C...) for a quiz')], ['none', CF.t('None')]]}) + ctl('fig', 'key', CF.t('Key'), 'chk', p) + ctl('fig', 'notes', CF.t('Notes on the drawing'), 'chk', p) + ctl('fig', 'seed', CF.t('Arrangement number'), 'num', p, {step: 1, min: 1})),
  numeric: ['eFrac', 'frac', 'cols', 'rows', 'seed'],
  varyDefaults: {vOrder: true},
  varyControls: o => ctl('vt', 'vOrder', CF.t('Shuffle the panels (several) or the arrangement on each form'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => !o.vOrder ? {...base} : base.kind === 'compare' ? {...base, compare: CF.shuffle(r, String(base.compare).split(/[,\s]+/).filter(Boolean)).join(', '), seed: 1 + Math.floor(r() * 999)} : {...base, seed: 1 + Math.floor(r() * 999)}),
  fileName: p => 'solid-' + (p.kind === 'compare' ? 'compare' : p.kind),
  test: {IONIC, METALS, panel}
});
})();

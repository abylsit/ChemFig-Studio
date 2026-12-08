/* Data tables in a publication style, with chemical formatting and number variation for test forms. */
(function () {
'use strict';
const {f, esc, text, ctl, fs: FS, richSegs, richW, richTspans} = CF;
const PRESETS = {
  rates: [CF.t('Initial rates'), 'Experiment,[A]_0 (M),[B]_0 (M),Initial rate (M/s)\n1,0.100,0.100,2.0e-3\n2,0.200,0.100,8.0e-3\n3,0.100,0.200,4.0e-3'],
  ka: [CF.t('Acid dissociation constants'), 'Acid,Formula,Ka\nAcetic acid,CH3COOH,1.8e-5\nHydrofluoric acid,HF,7.2e-4\nHypochlorous acid,HOCl,3.5e-8\nHydrocyanic acid,HCN,4.9e-10'],
  heat: [CF.t('Specific heats'), 'Substance,Specific heat (J/g·°C)\nWater (l),4.18\nIce,2.09\nAluminum,0.897\nCopper,0.385\nIron,0.449'],
  calor: [CF.t('Calorimetry trial'), 'Measurement,Value\nMass of water (g),100.0\nInitial temperature (°C),22.4\nFinal temperature (°C),29.8\nMass of solid dissolved (g),5.00'],
  e0: [CF.t('Standard reduction potentials'), 'Half-reaction,E° (V)\nAg^+ + e^- → Ag,+0.80\nCu^{2+} + 2e^- → Cu,+0.34\n2H^+ + 2e^- → H2,0.00\nZn^{2+} + 2e^- → Zn,−0.76\nMg^{2+} + 2e^- → Mg,−2.37']
};
// CSV or tab-separated text -> rows of cells (handles quoted cells)
function parse(src) {
  const text = String(src).replace(/\r/g, ''); const tab = text.includes('\t'); const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (tab) { rows.push(line.split('\t').map(s => s.trim())); continue; }
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { cells.push(cur.trim()); cur = ''; } else cur += c; }
    cells.push(cur.trim()); rows.push(cells);
  }
  const n = Math.max(0, ...rows.map(r => r.length)); rows.forEach(r => { while (r.length < n) r.push(''); });
  return rows;
}
const NUM = /^([+\-−]?)(\d*\.?\d+)(?:\s*(?:e|E|×\s*10\^?)\s*([+\-−]?\d+))?$/;
const isNum = s => NUM.test(String(s).trim());
// "2.0e-3" -> "2.0 × 10^{-3}" so the rich text sets the exponent as a superscript
const sciFmt = s => { const m = String(s).trim().match(NUM); if (!m || m[3] == null) return s; return `${m[1] === '−' ? '−' : m[1]}${m[2]} × 10^{${m[3].replace('-', '−')}}`; };
function varyCell(s, r, pct) {
  const m = String(s).trim().match(NUM); if (!m) return s;
  const mant = m[2]; const dec = (mant.split('.')[1] || '').length; const sig = mant.replace('.', '').replace(/^0+/, '').length;
  let v = parseFloat(mant) * (1 + (r() * 2 - 1) * pct / 100);
  let out;
  if (m[3] != null || dec === 0 && sig > 0 && !mant.includes('.')) out = m[3] != null ? v.toFixed(dec) : String(Math.round(v));
  else out = v.toFixed(dec);
  return m[1] + out + (m[3] != null ? 'e' + m[3].replace('−', '-') : '');
}
const displayCells = {
  Experiment: CF.t('Experiment'), 'Initial rate (M/s)': CF.t('Initial rate (M/s)'),
  Acid: CF.t('Acid'), Formula: CF.t('Formula'), 'Acetic acid': CF.t('Acetic acid'), 'Hydrofluoric acid': CF.t('Hydrofluoric acid'), 'Hypochlorous acid': CF.t('Hypochlorous acid'), 'Hydrocyanic acid': CF.t('Hydrocyanic acid'),
  Substance: CF.t('Substance'), 'Specific heat (J/g·°C)': CF.t('Specific heat (J/g·°C)'), 'Water (l)': CF.t('Water (l)'), Ice: CF.t('Ice'), Aluminum: CF.t('Aluminum'), Copper: CF.t('Copper'), Iron: CF.t('Iron'),
  Measurement: CF.t('Measurement'), Value: CF.t('Value'), 'Mass of water (g)': CF.t('Mass of water (g)'), 'Initial temperature (°C)': CF.t('Initial temperature (°C)'), 'Final temperature (°C)': CF.t('Final temperature (°C)'), 'Mass of solid dissolved (g)': CF.t('Mass of solid dissolved (g)'),
  'Half-reaction': CF.t('Half-reaction'), 'E° (V)': CF.t('E° (V)')
};
const examples = Object.values(PRESETS).map(([, csv]) => parse(csv));
function layout(p, S, cm) {
  let rows = parse(p.csv);
  // Recognize example tables even after their numbers have been varied.
  if (examples.some(example => example.length === rows.length && example.every((r, i) => r.length === rows[i].length && r.every((s, j) => isNum(s) ? isNum(rows[i][j]) : s === rows[i][j])))) {
    rows = rows.map(r => r.map(s => Object.hasOwn(displayCells, s) ? displayCells[s] : s));
  }
  const fs = S.fs * p.scale; const auto = p.chem ? 'auto' : false;
  const cells = rows.map((r, ri) => r.map(s => { const disp = p.sci ? sciFmt(s) : s; const segs = richSegs(disp, auto); const bold = p.header && ri === 0; return {s, segs, bold, num: isNum(s), w: richW(segs, fs, bold, S.font)}; }));
  const ncol = rows.length ? rows[0].length : 0; const padX = fs * 0.8, rowH = fs * 1.9;
  const colW = Array.from({length: ncol}, (_, j) => Math.max(fs * 2, ...cells.map(r => r[j].w)) + padX * 2);
  const title = CF.titleOf(cm, ''); const tH = title ? S.fs * 2.2 : 0; const cH = p.caption ? fs * 1.9 : 0;
  const tw = colW.reduce((a, b) => a + b, 0); const th = rows.length * rowH; const pad = S.fs * 0.8;
  return {rows, cells, ncol, colW, rowH, fs, padX, title, tH, cH, tw, th, pad, W: tw + pad * 2, H: th + tH + cH + pad * 2};
}
function render(p, S, W, H, cm) {
  const Lo = layout(p, S, cm); const {fs, rowH, colW, padX} = Lo;
  if (!Lo.rows.length) return {body: text(W / 2, H / 2, CF.t('Type or paste table data'), {fs: S.fs, a: 'middle', c: '#777'}), facts: []};
  const x0 = (W - Lo.tw) / 2, y0 = Lo.pad + Lo.tH + Math.max(0, (H - Lo.H) / 2);
  let g = '';
  if (Lo.title) g += text(W / 2, Lo.pad + S.fs * 1.3, Lo.title, {fs: S.fs * 1.12, a: 'middle', b: true, id: 'title'});
  const lw = S.lw, thick = lw * 1.6, x1 = x0 + Lo.tw;
  // shading
  Lo.rows.forEach((r, i) => { const y = y0 + i * rowH;
    if (p.header && i === 0 && p.headFill && S.fill !== 'none') g += `<rect x="${f(x0)}" y="${f(y)}" width="${f(Lo.tw)}" height="${f(rowH)}" fill="${S.fill}"/>`;
    else if (p.zebra && S.zebra !== 'none' && (i - (p.header ? 1 : 0)) % 2 === 1) g += `<rect x="${f(x0)}" y="${f(y)}" width="${f(Lo.tw)}" height="${f(rowH)}" fill="${S.zebra}"/>`; });
  // rules
  const hl = (y, w) => `<line x1="${f(x0)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}" stroke="#000" stroke-width="${f(w)}"/>`;
  const yb = y0 + Lo.th;
  if (p.style === 'booktabs') { g += hl(y0, thick) + (p.header ? hl(y0 + rowH, lw * 0.8) : '') + hl(yb, thick); }
  else if (p.style === 'grid') {
    for (let i = 0; i <= Lo.rows.length; i++) g += hl(y0 + i * rowH, (i === 1 && p.header) ? lw * 1.3 : lw * 0.8);
    let x = x0; for (let j = 0; j <= Lo.ncol; j++) { g += `<line x1="${f(x)}" y1="${f(y0)}" x2="${f(x)}" y2="${f(yb)}" stroke="#000" stroke-width="${f(lw * 0.8)}"/>`; x += colW[j] || 0; }
  } else if (p.style === 'header') { if (p.header) g += hl(y0 + rowH, lw); }
  // cells
  Lo.cells.forEach((r, i) => { let x = x0; const y = y0 + i * rowH + rowH / 2 + fs * 0.35;
    r.forEach((c, j) => {
      const al = p.align === 'auto' ? (i === 0 && p.header ? 'middle' : c.num ? 'end' : 'start') : p.align === 'left' ? 'start' : 'middle';
      const tx = al === 'start' ? x + padX : al === 'end' ? x + colW[j] - padX : x + colW[j] / 2;
      g += `<text x="${f(tx)}" y="${f(y)}" text-anchor="${al}" font-size="${f(fs)}"${c.bold ? ' font-weight="bold"' : ''}>${richTspans(c.segs, fs)}</text>`;
      x += colW[j];
    }); });
  if (p.caption) g += text(x0, yb + fs * 1.45, p.caption, {fs: fs * 0.9, i: true, rich: p.chem ? 'auto' : true, id: 'caption'});
  const facts = [CF.t`${Lo.rows.length} rows × ${Lo.ncol} columns`, ...Lo.rows.map(r => r.join(' | '))];
  return {body: g, facts, key: Lo.rows.slice(p.header ? 1 : 0).map(r => r.join(', ')).join('; ')};
}
CF.register({
  render, id: 'table', label: CF.t('Data table'), group: 'Text',
  defaults: {csv: PRESETS.rates[1], preset: '', chem: true, sci: true, header: true, headFill: false, style: 'booktabs', zebra: false, align: 'auto', scale: 1, caption: '', fit: true},
  note: CF.t('Type or paste from a spreadsheet (commas or tabs). Formulas such as CH3COOH get subscripts automatically; write ^2+ or ^{2-} for superscripts and _0 for subscripts. Numbers like 2.0e-3 print as 2.0 × 10⁻³.'),
  controls: p => FS(CF.t('Data'), ctl('fig', 'preset', CF.t('Start from an example'), 'sel', p, {opts: [['', CF.t('Choose…')], ...Object.keys(PRESETS).map(k => [k, PRESETS[k][0]])]}) + ctl('fig', 'csv', CF.t('Table (first row = headings)'), 'area', p, {rows: 7, hint: CF.t('Paste straight from Excel or Google Sheets, or separate cells with commas.')}) + ctl('fig', 'caption', CF.t('Caption below (optional)'), 'text', p, {wide: true}))
    + FS(CF.t('Format'), ctl('fig', 'style', CF.t('Rules'), 'sel', p, {opts: [['booktabs', CF.t('Journal style (top, header, bottom rules)')], ['grid', CF.t('Full grid')], ['header', CF.t('Header rule only')], ['none', CF.t('No rules')]]}) + ctl('fig', 'align', CF.t('Alignment'), 'sel', p, {opts: [['auto', CF.t('Numbers right, text left')], ['center', CF.t('Center everything')], ['left', CF.t('Left')]]}) + ctl('fig', 'scale', CF.t('Text size (× font size)'), 'num', p, {step: 0.1, min: 0.5}) + ctl('fig', 'header', CF.t('First row is a header (bold)'), 'chk', p) + ctl('fig', 'headFill', CF.t('Shade the header'), 'chk', p) + ctl('fig', 'zebra', CF.t('Shade alternate rows'), 'chk', p) + ctl('fig', 'chem', CF.t('Chemical formatting (subscripts)'), 'chk', p) + ctl('fig', 'sci', CF.t('Scientific notation as ×10ⁿ'), 'chk', p) + ctl('fig', 'fit', CF.t('Crop image to the table'), 'chk', p)),
  redrawOn: ['preset', 'fit'],
  onChange: (k, p) => { if (k === 'preset' && p.preset) { p.csv = PRESETS[p.preset][1]; p.preset = ''; } },
  measure: (p, S, cm) => { const L = layout(p, S, cm); return [Math.max(L.W, 60), Math.max(L.H, 30)]; },
  usesSize: p => !p.fit,
  varyDefaults: {pct: 10, skipFirst: true},
  varyControls: o => ctl('vt', 'pct', CF.t('Vary numbers by ± (%)'), 'num', o, {step: 1, min: 0}) + ctl('vt', 'skipFirst', CF.t('Keep the first column'), 'chk', o),
  vary: (base, o, r, n) => Array.from({length: n}, () => { const rows = parse(base.csv); const out = rows.map((row, i) => row.map((c, j) => (i === 0 && base.header) || (j === 0 && o.skipFirst) ? c : varyCell(c, r, o.pct)));
    return {...base, csv: out.map(row => row.map(c => /[,"]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',')).join('\n')}; }),
  fileName: () => 'table',
  test: {parse, varyCell, sciFmt}
});
})();

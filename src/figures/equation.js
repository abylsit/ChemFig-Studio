/* Chemical equations typeset with MathJax + mhchem, drawn as SVG paths (no fonts needed). */
(function () {
'use strict';
const {f, esc, text, ctl, fs: FS} = CF;
const PRESETS = [
  ['combustion', CF.t('Combustion of methane'), 'CH4(g) + 2O2(g) -> CO2(g) + 2H2O(l)'],
  ['combustion', CF.t('Combustion of propane'), 'C3H8(g) + 5O2(g) -> 3CO2(g) + 4H2O(l)'],
  ['combustion', CF.t('Combustion of ethanol'), 'C2H5OH(l) + 3O2(g) -> 2CO2(g) + 3H2O(l)'],
  ['combustion', CF.t('Combustion of glucose'), 'C6H12O6(s) + 6O2(g) -> 6CO2(g) + 6H2O(l)'],
  ['precip', CF.t('Silver chloride (net ionic)'), 'Ag+(aq) + Cl-(aq) -> AgCl(s)'],
  ['precip', CF.t('Barium sulfate (net ionic)'), 'Ba^2+(aq) + SO4^2-(aq) -> BaSO4(s)'],
  ['precip', CF.t('Lead(II) iodide (net ionic)'), 'Pb^2+(aq) + 2I-(aq) -> PbI2(s)'],
  ['precip', CF.t('Calcium carbonate (net ionic)'), 'Ca^2+(aq) + CO3^2-(aq) -> CaCO3(s)'],
  ['precip', CF.t('Copper(II) hydroxide (net ionic)'), 'Cu^2+(aq) + 2OH-(aq) -> Cu(OH)2(s)'],
  ['precip', CF.t('Silver chromate (net ionic)'), '2Ag+(aq) + CrO4^2-(aq) -> Ag2CrO4(s)'],
  ['precip', CF.t('Lead(II) iodide (molecular)'), 'Pb(NO3)2(aq) + 2KI(aq) -> PbI2(s) + 2KNO3(aq)'],
  ['acidbase', CF.t('Strong acid with strong base (net ionic)'), 'H+(aq) + OH-(aq) -> H2O(l)'],
  ['acidbase', CF.t('Acetic acid with hydroxide'), 'CH3COOH(aq) + OH-(aq) -> CH3COO-(aq) + H2O(l)'],
  ['acidbase', CF.t('Ammonia with hydronium'), 'NH3(aq) + H3O+(aq) -> NH4+(aq) + H2O(l)'],
  ['acidbase', CF.t('Acetic acid ionization'), 'CH3COOH(aq) + H2O(l) <=> CH3COO-(aq) + H3O+(aq)'],
  ['acidbase', CF.t('Ammonia in water'), 'NH3(aq) + H2O(l) <=> NH4+(aq) + OH-(aq)'],
  ['acidbase', CF.t('Hydrofluoric acid ionization'), 'HF(aq) + H2O(l) <=> F-(aq) + H3O+(aq)'],
  ['equil', CF.t('Haber process'), 'N2(g) + 3H2(g) <=> 2NH3(g)'],
  ['equil', CF.t('Nitrogen dioxide dimerization'), '2NO2(g) <=> N2O4(g)'],
  ['equil', CF.t('Iron(III) thiocyanate'), 'Fe^3+(aq) + SCN-(aq) <=> FeSCN^2+(aq)'],
  ['equil', CF.t('Silver chloride dissolving'), 'AgCl(s) <=> Ag+(aq) + Cl-(aq)'],
  ['equil', CF.t('Haber process, Kc expression'), 'tex: K_c = \\dfrac{[\\ce{NH3}]^2}{[\\ce{N2}][\\ce{H2}]^3}'],
  ['redox', CF.t('Zinc and copper(II)'), 'Zn(s) + Cu^2+(aq) -> Zn^2+(aq) + Cu(s)'],
  ['redox', CF.t('Copper and silver ion'), 'Cu(s) + 2Ag+(aq) -> Cu^2+(aq) + 2Ag(s)'],
  ['redox', CF.t('Magnesium and hydrochloric acid'), 'Mg(s) + 2H+(aq) -> Mg^2+(aq) + H2(g)'],
  ['redox', CF.t('Permanganate and iron(II)'), 'MnO4-(aq) + 5Fe^2+(aq) + 8H+(aq) -> Mn^2+(aq) + 5Fe^3+(aq) + 4H2O(l)'],
  ['redox', CF.t('Reduction half-reaction (copper)'), 'Cu^2+(aq) + 2e- -> Cu(s)'],
  ['thermo', CF.t('Decomposition of calcium carbonate'), 'CaCO3(s) ->[\\Delta] CaO(s) + CO2(g)'],
  ['thermo', CF.t('Methane combustion with ΔH'), 'CH4(g) + 2O2(g) -> CO2(g) + 2H2O(l) $\\quad \\Delta H^\\circ = -890.3\\ \\text{kJ/mol}$'],
  ['thermo', CF.t('Catalyzed decomposition of hydrogen peroxide'), '2H2O2(aq) ->[\\ce{I-}] 2H2O(l) + O2(g)'],
  ['nuclear', CF.t('Alpha decay of uranium-238'), '^{238}_{92}U -> ^{234}_{90}Th + ^{4}_{2}He'],
  ['spect', CF.t('Spectator ions crossed out'), 'tex: \\ce{Ag+(aq)} + \\cancel{\\ce{NO3-(aq)}} + \\cancel{\\ce{Na+(aq)}} + \\ce{Cl-(aq)} \\ce{->} \\ce{AgCl(s)} + \\cancel{\\ce{Na+(aq)}} + \\cancel{\\ce{NO3-(aq)}}']
];
const CATS = [['precip', CF.t('Precipitation')], ['acidbase', CF.t('Acid-base')], ['redox', CF.t('Redox')], ['equil', CF.t('Equilibrium')], ['combustion', CF.t('Combustion')], ['thermo', CF.t('Thermochemistry')]];

/* MathJax glue: tex -> {vb:[x,y,w,h], inner, err} */
const cache = new Map();
CF.mathReady = false;
function texSvg(tex, color) {
  if (!CF.mathReady) return null;
  const k = tex + '|' + color; if (cache.has(k)) return cache.get(k);
  let r;
  try {
    const node = window.MathJax.tex2svg(tex, {display: true});
    const svg = node.querySelector('svg');
    const err = svg.querySelector('[data-mml-node="merror"]');
    const vb = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    let inner = svg.innerHTML.replace(/currentColor/g, color).replace(/<title[\s\S]*?<\/title>/g, '');
    r = {vb, inner, err: err ? (err.getAttribute('title') || err.textContent || CF.t('syntax error')) : ''};
  } catch (e) { r = {vb: [0, -500, 1000, 1000], inner: '', err: String(e.message || e)}; }
  if (cache.size > 300) cache.clear(); cache.set(k, r); return r;
}
const linesOf = p => String(p.src).split('\n').map(s => s.trim()).filter(Boolean);
const texOf = line => line.startsWith('tex:') ? line.slice(4).trim() : '\\ce{' + line + '}';
function layout(p, S, cm) {
  const px = S.fs * p.scale / 1000; const color = p.color === 'curve' ? S.curve : '#000';
  const items = linesOf(p).map(l => ({line: l, m: texSvg(texOf(l), color)}));
  const gap = S.fs * p.scale * p.gap; const pad = S.fs * p.pad;
  const title = CF.titleOf(cm, ''); const tH = title ? S.fs * 2.2 : 0;
  const numW = p.num ? CF.tw('(' + items.length + ')', S.fs * p.scale) + S.fs * 2 : 0;
  let w = 0, h = 0;
  items.forEach((it, i) => { if (!it.m) { it.w = 200; it.h = S.fs * 2; } else { it.w = it.m.vb[2] * px; it.h = it.m.vb[3] * px; } w = Math.max(w, it.w); h += it.h + (i ? gap : 0); });
  return {items, px, gap, pad, title, tH, numW, w, h, W: w + numW * 2 + pad * 2, H: h + pad * 2 + tH};
}
function render(p, S, W, H, cm) {
  const Lo = layout(p, S, cm);
  if (!CF.mathReady) return {body: text(W / 2, H / 2, CF.t('Loading the equation engine…'), {fs: S.fs, a: 'middle', c: '#777'}), facts: []};
  const avail = W - Lo.pad * 2 - Lo.numW * 2; const k = Math.min(1, avail / Math.max(Lo.w, 1), (H - Lo.pad * 2 - Lo.tH) / Math.max(Lo.h, 1));
  let body = '';
  if (Lo.title) body += text(W / 2, Lo.pad + S.fs * 1.3, Lo.title, {fs: S.fs * 1.12, a: 'middle', b: true, id: 'title'});
  let y = Lo.pad + Lo.tH + Math.max(0, (H - Lo.pad * 2 - Lo.tH - Lo.h * k) / 2);
  const errs = [];
  Lo.items.forEach((it, i) => {
    const w = it.w * k, h = it.h * k;
    const x = p.align === 'left' ? Lo.pad + Lo.numW : p.align === 'right' ? W - Lo.pad - Lo.numW - w : (W - w) / 2;
    if (it.m) {
      const s = Lo.px * k; const [vx, vy] = it.m.vb;
      body += `<g data-lid="eq${i}" transform="translate(${f(x + (CF.off['eq' + i] || [0, 0])[0])} ${f(y + (CF.off['eq' + i] || [0, 0])[1])}) scale(${f(s, 5)}) translate(${f(-vx)} ${f(-vy)})">${it.m.inner}</g>`;
      if (it.m.err) errs.push(CF.t`Line ${i + 1}: ${it.m.err}`);
    }
    if (p.num) body += text(W - Lo.pad, y + h / 2 + S.fs * 0.35 * p.scale, `(${i + 1})`, {fs: S.fs * p.scale, a: 'end'});
    y += h + Lo.gap * k;
  });
  const facts = Lo.items.map((it, i) => CF.t`Equation ${i + 1}: ${it.line}`);
  errs.forEach(e => facts.unshift(CF.t('Check: ') + e));
  return {body, facts, key: Lo.items.map(it => it.line).join('  |  ')};
}
const hint = CF.t('One equation per line, in mhchem form: <code>2H2(g) + O2(g) -&gt; 2H2O(l)</code>. Arrows <code>-&gt;</code> <code>&lt;=&gt;</code> <code>&lt;=&gt;&gt;</code>; charges <code>Fe^3+</code> <code>SO4^2-</code>; over the arrow <code>-&gt;[\\Delta]</code> or <code>-&gt;[catalyst][heat]</code>; math <code>$\\Delta H = -92\\ \\text{kJ}$</code>. Start a line with <code>tex:</code> for any LaTeX, such as K expressions or <code>\\cancel{...}</code>.');
CF.register({
  render, id: 'equation', label: CF.t('Equations'), group: 'Text',
  defaults: {src: '2H2(g) + O2(g) -> 2H2O(l)\nN2(g) + 3H2(g) <=> 2NH3(g)', preset: '', scale: 1.5, gap: 0.7, align: 'center', num: false, color: 'ink', fit: true, pad: 0.8, cat: 'precip'},
  note: CF.t('Typeset by MathJax with the mhchem extension, built into the app. Equations are drawn as shapes, so they look the same in any program and never need LaTeX.'),
  controls: p => FS(CF.t('Equations'), CF.ctl('fig', 'preset', CF.t('Add a common reaction'), 'sel', p, {opts: [['', CF.t('Choose…')], ...CATS.map(([c, l]) => `<optgroup label="${CF.esc(l)}">${PRESETS.map((q, i) => [q, i]).filter(([q]) => q[0] === c).map(([q, i]) => CF.opt(String(i), q[1], '')).join('')}</optgroup>`), `<optgroup label="${CF.esc(CF.t('Other'))}">${PRESETS.map((q, i) => [q, i]).filter(([q]) => !CATS.some(c => c[0] === q[0])).map(([q, i]) => CF.opt(String(i), q[1], '')).join('')}</optgroup>`]})
      + ctl('fig', 'src', CF.t('Equations'), 'area', p, {rows: 6, hint}))
    + FS(CF.t('Layout'), ctl('fig', 'scale', CF.t('Equation size (× font size)'), 'num', p, {step: 0.1, min: 0.5}) + ctl('fig', 'gap', CF.t('Space between lines (em)'), 'num', p, {step: 0.1, min: 0}) + ctl('fig', 'align', CF.t('Alignment'), 'sel', p, {opts: [['center', CF.t('Center')], ['left', CF.t('Left')], ['right', CF.t('Right')]]}) + ctl('fig', 'num', CF.t('Number the equations (1), (2)…'), 'chk', p) + ctl('fig', 'color', CF.t('Color'), 'sel', p, {opts: [['ink', CF.t('Black')], ['curve', CF.t('Curve color')]]}) + ctl('fig', 'fit', CF.t('Crop image to the equations'), 'chk', p) + (p.fit ? ctl('fig', 'pad', CF.t('Margin (em)'), 'num', p, {step: 0.1, min: 0}) : '')),
  redrawOn: ['preset', 'fit'],
  onChange: (k, p) => { if (k === 'preset' && p.preset !== '') { const q = PRESETS[+p.preset]; if (q) p.src = (String(p.src).trim() ? String(p.src).trim() + '\n' : '') + q[2]; p.preset = ''; } },
  measure: (p, S, cm) => { if (!CF.mathReady) return [480, 120]; const L = layout(p, S, cm); return [Math.max(L.W, 60), Math.max(L.H, 30)]; },
  usesSize: p => !p.fit,
  varyDefaults: {cat: 'precip'},
  varyControls: o => ctl('vt', 'cat', CF.t('Each form gets a different reaction from'), 'sel', o, {opts: CATS}),
  vary: (base, o, r, n) => { const pool = CF.shuffle(r, PRESETS.filter(q => q[0] === o.cat)); return Array.from({length: n}, (_, i) => ({...base, src: pool[i % pool.length][2]})); },
  fileName: () => 'equation',
  test: {PRESETS}
});
})();

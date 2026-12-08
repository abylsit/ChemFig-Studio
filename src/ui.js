/* ChemFig Studio interface: tabs, controls, preview, label dragging, files, versions. */
(function () {
'use strict';
const {$, esc, ctl, clone, toast, t} = CF;
const CATS = [['Equations & tables', t('Equations & tables'), ['equation', 'table', 'ratetable']], ['Acids & equilibrium', t('Acids & equilibrium'), ['titration', 'species', 'lechatelier', 'gibbs']], ['Kinetics & energy', t('Kinetics & energy'), ['kinetics', 'energy', 'mb', 'heating', 'calor']],
  ['States & solutions', t('States & solutions'), ['phase', 'vapor', 'solubility', 'beer', 'spectrum']], ['Atoms', t('Atoms'), ['pes', 'massspec', 'ionization', 'orbital', 'linespec', 'bohr', 'nuclide', 'decay']], ['Particles', t('Particles'), ['pbox', 'rxparticles', 'precip', 'hydration']], ['Molecules', t('Molecules'), ['lewis', 'vsepr', 'imf', 'acidstrength', 'organic', 'bondpe']], ['Solids', t('Solids'), ['solids']], ['Electrochemistry', t('Electrochemistry'), ['echem']], ['Lab setups', t('Lab setups'), ['lab', 'reading', 'chroma']]];
const SOON = [];
const catOf = id => (CATS.find(c => c[2].includes(id)) || CATS[0]);
const COMMON = {size: 'test', w: 5, h: 3.25, font: 'Arial, Helvetica, sans-serif', fs: 10, lw: 1.25, mode: 'color', curve: '#1f4fa3', grid: false, transp: false, titleMode: 'auto', title: '', xl: '', yl: '', stamp: true};
const KEY = 'chemfig2';
let st; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
if (!st || !st.common) st = {type: 'equation', common: {}, figs: {}, v: {n: 4, seed: 1234}};
st.common = {...COMMON, ...st.common};
for (const id of CF.order) { const fig = CF.figs[id]; st.figs[id] = {...clone(fig.defaults), ...(st.figs[id] || {})}; st.v[id] = {...clone(fig.varyDefaults || {}), ...(st.v[id] || {})}; }
if (!CF.figs[st.type]) st.type = CF.order[0];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const fig = () => CF.figs[st.type]; const P = () => st.figs[st.type];
st.edited = st.edited || {};
const edited = () => st.edited[st.type] || [];
let versions = [], cur = null;

/* ---------- controls ---------- */
function styleControls() {
  const c = st.common, F = fig(); const sized = !F.usesSize || F.usesSize(P());
  return CF.fs(CF.t('Size and style'), (sized ? ctl('common', 'size', CF.t('Size'), 'sel', c, {opts: Object.keys(CF.SIZES).map(k => [k, CF.SIZES[k][0]])}) + (c.size === 'custom' ? ctl('common', 'w', CF.t('Width (in)'), 'num', c, {step: 0.25, min: 1}) + ctl('common', 'h', CF.t('Height (in)'), 'num', c, {step: 0.25, min: 1}) : '') : '')
    + ctl('common', 'font', CF.t('Font'), 'sel', c, {opts: [['Arial, Helvetica, sans-serif', 'Arial / Helvetica'], ['Calibri, Carlito, Arial, sans-serif', 'Calibri'], ['Times New Roman, Times, serif', 'Times New Roman'], ['Georgia, serif', 'Georgia'], ['Verdana, sans-serif', 'Verdana']]})
    + ctl('common', 'fs', CF.t('Font size (pt)'), 'num', c, {step: 0.5, min: 5}) + ctl('common', 'lw', CF.t('Line weight (px)'), 'num', c, {step: 0.25, min: 0.25})
    + ctl('common', 'mode', CF.t('Color'), 'sel', c, {opts: [['color', CF.t('Color')], ['gray', CF.t('Grayscale (photocopy safe)')], ['bw', CF.t('Black and white')]]}) + (c.mode === 'color' ? ctl('common', 'curve', CF.t('Curve color'), 'color', c) : '')
    + (F.group === 'Graphs' ? ctl('common', 'grid', CF.t('Gridlines'), 'chk', c) : '') + ctl('common', 'transp', CF.t('Transparent background (PNG)'), 'chk', c))
  + CF.fs(CF.t('Text'), ctl('common', 'titleMode', CF.t('Title'), 'sel', c, {opts: [['auto', CF.t('Automatic')], ['custom', CF.t('Custom')], ['none', CF.t('No title')]]}) + (c.titleMode === 'custom' ? ctl('common', 'title', CF.t('Title text'), 'text', c, {wide: true}) : '')
    + (F.group === 'Graphs' ? ctl('common', 'xl', CF.t('x-axis label (blank = auto)'), 'text', c, {wide: true}) + ctl('common', 'yl', CF.t('y-axis label (blank = auto)'), 'text', c, {wide: true}) : ''));
}
function drawControls() { $('#ctl').innerHTML = fig().controls(CF.displayParams(fig(), P(), edited())) + styleControls(); }
function drawTabs() {
  // any registered figure not listed in CATS goes into the last group so nothing is hidden
  const listed = CATS.flatMap(c => c[2]); const extra = CF.order.filter(id => !listed.includes(id)); if (extra.length) CATS[CATS.length - 1][2].push(...extra);
  const cur = catOf(st.type);
  $('#tabs').innerHTML = CATS.filter(c => c[2].some(id => CF.figs[id])).map(c => `<button class="tab" role="tab" data-cat="${esc(c[0])}" aria-selected="${c === cur}">${esc(c[1])}</button>`).join('')
    + SOON.map((s, i) => `<button class="tab${i ? '' : ' grp-start'}" disabled title="${esc(t('Coming in a later version'))}">${esc(s)}</button>`).join('');
  $('#chips').innerHTML = cur[2].filter(id => CF.figs[id]).map(id => `<button class="chip" data-type="${id}" aria-pressed="${st.type === id}">${esc(CF.figs[id].label)}</button>`).join('');
}

/* ---------- preview ---------- */
function draw() {
  cur = CF.render(st.type, P(), st.common, undefined, edited());
  $('#paper').innerHTML = cur.svg;
  $('#facts').innerHTML = cur.facts.map(x => `<li>${esc(x)}</li>`).join('');
  $('#fnote').textContent = fig().note || '';
  save();
}
let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
let vt = 0; const soonVersions = () => { if (!versions.length) return; clearTimeout(vt); vt = setTimeout(regen, 250); };
function onCtl(e) {
  const el = e.target; if (!el.dataset || !el.dataset.k) return;
  const common = el.dataset.scope === 'common'; const sc = common ? st.common : P(); const k = el.dataset.k; const F = fig();
  let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) : el.value;
  if (el.type === 'number' && !isFinite(v)) return;
  if (!common && F.numeric && F.numeric.includes(k)) v = +v;
  sc[k] = v;
  if (!common && F.prose && Object.hasOwn(F.prose, k) && !edited().includes(k)) st.edited[st.type] = [...edited(), k];
  let redo = false;
  if (common && k === 'size') { if (v !== 'custom') { sc.w = CF.SIZES[v][1]; sc.h = CF.SIZES[v][2]; } redo = true; }
  if (common && ['titleMode', 'mode'].includes(k)) redo = true;
  if (!common && F.onChange) {
    const prior = edited().map(key => [key, sc[key]]);
    F.onChange(k, sc);
    if (prior.length) st.edited[st.type] = prior.filter(([key, value]) => sc[key] === value).map(([key]) => key);
  }
  if (!common && F.redrawOn && F.redrawOn.includes(k)) redo = true;
  if (redo && e.type === 'change') drawControls();
  soon(); soonVersions();
}
$('#ctl').addEventListener('input', onCtl); $('#ctl').addEventListener('change', onCtl);
CF.pickType = t => pickType(t);
const pickType = t => { st.type = t; versions = []; drawTabs(); drawControls(); drawVHead(); drawVersions(); draw(); };
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; const c = CATS.find(x => x[0] === b.dataset.cat); if (c && !c[2].includes(st.type)) pickType(st.lastIn && c[2].includes(st.lastIn[c[0]]) ? st.lastIn[c[0]] : c[2][0]); });
$('#chips').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (!b) return; st.lastIn = st.lastIn || {}; st.lastIn[catOf(b.dataset.type)[0]] = b.dataset.type; pickType(b.dataset.type); });

/* ---------- drag labels ---------- */
const paper = $('#paper'); let drag = null;
paper.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-lid]'); const svg = paper.querySelector('svg'); if (!g || !svg) return;
  const m = svg.getScreenCTM(); if (!m) return;
  const p = P(); p._off = p._off || {}; const id = g.dataset.lid;
  drag = {id, x: e.clientX, y: e.clientY, k: 1 / m.a, start: (p._off[id] || [0, 0]).slice()};
  paper.setPointerCapture(e.pointerId); e.preventDefault();
});
paper.addEventListener('pointermove', e => { if (!drag) return; const p = P(); p._off[drag.id] = [drag.start[0] + (e.clientX - drag.x) * drag.k, drag.start[1] + (e.clientY - drag.y) * drag.k]; soon(); });
const endDrag = () => { if (drag) { drag = null; soonVersions(); } };
paper.addEventListener('pointerup', endDrag); paper.addEventListener('pointercancel', endDrag);

/* ---------- files and export ---------- */
const base = () => fig().fileName ? fig().fileName(P()) : st.type;
$('#dlSvg').onclick = () => CF.saveFile(base() + '.svg', cur.svg);
$('#dlPng').onclick = async () => { const dpi = +$('#dpi').value; CF.saveFile(`${base()}-${dpi}dpi.png`, await CF.pngBlob(cur.svg, cur.W, cur.H, dpi, st.common.transp)); };
$('#cpSvg').onclick = async () => { try { await navigator.clipboard.writeText(cur.svg); toast(CF.t('SVG code copied')); } catch (e) { toast(CF.t('Copy was blocked by the browser')); } };
$('#cpImg').onclick = async () => { try { const b = CF.pngBlob(cur.svg, cur.W, cur.H, +$('#dpi').value, st.common.transp); await navigator.clipboard.write([new ClipboardItem({'image/png': b})]); toast(CF.t('Image copied. Paste it into your document or slide.')); } catch (e) { toast(CF.t('Image copying is blocked here. Use Save PNG.')); } };
$('#reset').onclick = () => { st.figs[st.type] = clone(fig().defaults); delete st.edited[st.type]; drawControls(); draw(); toast(CF.t('Figure settings reset')); };
$('#resetLabels').onclick = () => { P()._off = {}; draw(); soonVersions(); toast(CF.t('Labels moved back')); };
$('#saveFig').onclick = () => CF.saveFile(base() + '.chemfig', JSON.stringify({app: 'ChemFig Studio', format: 1, type: st.type, common: st.common, params: P()}, null, 1));
$('#openFig').onclick = () => $('#openFile').click();
$('#openFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try { const d = JSON.parse(await file.text()); if (d.app !== 'ChemFig Studio' || !CF.figs[d.type]) throw new Error('not a figure file');
    st.type = d.type; st.common = {...COMMON, ...d.common}; st.figs[d.type] = {...clone(CF.figs[d.type].defaults), ...d.params}; delete st.edited[d.type];
    versions = []; drawTabs(); drawControls(); drawVHead(); drawVersions(); draw(); toast(t`Opened ${file.name}`);
  } catch (err) { toast(CF.t('That file is not a ChemFig figure file.')); }
};

/* ---------- versions ---------- */
function makeVersions() {
  const F = fig(), V = st.v, r = CF.rng(V.seed), n = Math.max(2, Math.min(8, V.n | 0));
  if (!F.vary) return [];
  return F.vary(P(), V[st.type], r, n).map((p, i) => ({p, form: String.fromCharCode(65 + i)}));
}
function regen() { versions = makeVersions(); drawVersions(); }
function drawVHead() {
  const F = fig(), V = st.v;
  $('#vhead').innerHTML = `<h2 style="flex-basis:100%;margin:0">${esc(t('Test versions'))}</h2>${ctl('v', 'n', CF.t('Forms'), 'num', V, {step: 1, min: 2, max: 8})}${ctl('v', 'seed', CF.t('Seed'), 'num', V, {step: 1})}${F.varyControls ? F.varyControls(V[st.type]) : ''}${ctl('common', 'stamp', CF.t('Print "Form A" on each figure'), 'chk', st.common)}<button class="btn pri" id="vgo">${esc(t('Generate versions'))}</button><button class="btn" id="vshuf">${esc(t('New random set'))}</button><button class="btn" id="vzip">${esc(CF.host === 'desktop' ? t('Save all to a folder') : t('Download all (.zip)'))}</button><button class="btn" id="vkey">${esc(t('Copy answer key'))}</button>`;
}
function drawVersions() {
  const g = $('#vgrid');
  if (!versions.length) { g.innerHTML = `<p class="empty">${esc(t('Generate versions to get a different but equivalent figure for each test form, each with its own answer key. Your style, size and label settings carry over to every form.'))}</p>`; return; }
  g.innerHTML = versions.map((v, i) => { const r = CF.render(st.type, v.p, st.common, v.form, edited()); v.r = r; return `<article class="card"><div class="thumb">${r.svg}</div><div class="meta"><b>${esc(t`Form ${v.form}`)}</b><br>${esc(r.key)}</div><div class="acts"><button class="btn" data-va="edit" data-i="${i}">${esc(t('Edit'))}</button><button class="btn" data-va="svg" data-i="${i}">SVG</button><button class="btn" data-va="png" data-i="${i}">PNG</button></div></article>`; }).join('');
}
const keyText = () => t`${fig().label} answer key (seed ${st.v.seed})` + '\n' + versions.map(v => t`Form ${v.form}: ${v.r.key}` + '\n  ' + v.r.facts.join('\n  ')).join('\n\n');
$('#vhead').addEventListener('input', e => {
  const el = e.target; if (!el.dataset.k) return;
  if (el.dataset.scope === 'common') { st.common[el.dataset.k] = el.checked; save(); soonVersions(); return; }
  const o = el.dataset.scope === 'v' ? st.v : st.v[st.type];
  const v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : parseFloat(el.value);
  if (el.type === 'number' && !isFinite(v)) return; o[el.dataset.k] = v; save(); soonVersions();
});
$('#vhead').addEventListener('change', e => { if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', {bubbles: true})); });
$('#vhead').addEventListener('click', async e => {
  const id = e.target.id;
  if (id === 'vgo') regen();
  if (id === 'vshuf') { st.v.seed = Math.floor(Math.random() * 90000) + 10000; $('#v-seed').value = st.v.seed; save(); regen(); }
  if (id === 'vkey') { if (!versions.length) regen(); try { await navigator.clipboard.writeText(keyText()); toast(CF.t('Answer key copied')); } catch (err) { toast(CF.t('Copy was blocked by the browser')); } }
  if (id === 'vzip') { if (!versions.length) regen(); toast(CF.t('Preparing files…')); const dpi = +$('#dpi').value; const files = [];
    for (const v of versions) { files.push([`${st.type}-form${v.form}.svg`, v.r.svg]); files.push([`${st.type}-form${v.form}-${dpi}dpi.png`, await CF.pngBlob(v.r.svg, v.r.W, v.r.H, dpi, st.common.transp)]); }
    files.push(['answer-key.txt', keyText()]); CF.saveMany(`${st.type}-versions.zip`, files); }
});
$('#vgrid').addEventListener('click', async e => {
  const b = e.target.closest('[data-va]'); if (!b) return; const v = versions[+b.dataset.i];
  if (b.dataset.va === 'edit') { st.figs[st.type] = {...v.p}; drawControls(); draw(); window.scrollTo({top: 0, behavior: 'smooth'}); toast(t`Form ${v.form} loaded into the editor`); }
  if (b.dataset.va === 'svg') CF.saveFile(`${st.type}-form${v.form}.svg`, v.r.svg);
  if (b.dataset.va === 'png') { const dpi = +$('#dpi').value; CF.saveFile(`${st.type}-form${v.form}-${dpi}dpi.png`, await CF.pngBlob(v.r.svg, v.r.W, v.r.H, dpi, st.common.transp)); }
});

/* ---------- equation engine ready ---------- */
CF.onMath = () => { CF.mathReady = true; draw(); if (versions.length) regen(); };

/* ---------- self test (open the page with #selftest) ---------- */
CF.selftest = () => {
  const out = [];
  for (const id of CF.order) {
    const F = CF.figs[id];
    try {
      const r = CF.render(id, clone(F.defaults), COMMON);
      if (!/^<svg[\s\S]*<\/svg>$/.test(r.svg) || /\bNaN\b|undefined/.test(r.svg)) throw new Error('bad svg');
      if (F.vary) { const vs = F.vary(clone(F.defaults), clone(F.varyDefaults || {}), CF.rng(7), 4); vs.forEach(p => { const rr = CF.render(id, p, COMMON, 'A'); if (/\bNaN\b|undefined/.test(rr.svg)) throw new Error('bad version svg'); }); }
      out.push(id + ':ok');
    } catch (e) { out.push(id + ':FAIL ' + e.message); }
  }
  return out;
};

CF.localizeShell(save);
drawTabs(); drawControls(); drawVHead(); drawVersions(); draw();
window.MathJax = {loader: {load: []}, options: {enableMenu: false}, svg: {fontCache: 'none'},
  startup: {typeset: false, pageReady: () => window.MathJax.startup.defaultPageReady().then(() => { CF.onMath(); if (location.hash === '#selftest') { const r = CF.selftest(); document.title = (r.every(x => x.endsWith(':ok')) ? 'SELFTEST OK ' : 'SELFTEST FAIL ') + r.join(' '); } })}};
})();

// Renders the figure gallery used by the README and the user guide into docs/gallery.
// node tests/make-gallery.js   (needs puppeteer-core and Chrome, like the other browser checks)
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const out = path.resolve(__dirname, '..', 'docs', 'gallery'); fs.mkdirSync(out, {recursive: true});
const G = [
  ['equation', 'equation', {}], ['table', 'table', {}], ['titration', 'titration', {}], ['heating', 'heating', {}], ['pes', 'pes', {}], ['kinetics', 'kinetics', {}], ['ratetable', 'ratetable', {}],
  ['energy', 'energy', {}], ['maxwell-boltzmann', 'mb', {}], ['phase', 'phase', {}], ['vapor', 'vapor', {}], ['beer', 'beer', {}], ['spectrum', 'spectrum', {}], ['solubility', 'solubility', {}],
  ['gibbs', 'gibbs', {}], ['lechatelier', 'lechatelier', {}], ['species', 'species', {}], ['massspec', 'massspec', {}], ['ionization', 'ionization', {}], ['calorimetry', 'calor', {}],
  ['particle-boxes', 'pbox', {}], ['reaction-particles', 'rxparticles', {}], ['precipitation', 'precip', {}], ['hydration', 'hydration', {}],
  ['lewis', 'lewis', {mol: 'no3'}], ['vsepr', 'vsepr', {list: 'co2, h2o, ch3cl, sf4', bondDip: true, netDip: true}], ['imf', 'imf', {scene: 'network'}], ['acid-strength', 'acidstrength', {series: 'carbox'}],
  ['organic', 'organic', {mol: 'acetic', form: 'three'}], ['solids', 'solids', {kind: 'compare'}], ['galvanic', 'echem', {}], ['electrolysis', 'echem', {cell: 'electrolytic', ely: 'cuso4_aq'}],
  ['reading', 'reading', {}], ['lab-titration', 'lab', {scene: 'titration'}], ['lab-distillation', 'lab', {scene: 'distillation'}], ['lab-gas', 'lab', {scene: 'gasover'}],
  ['orbital', 'orbital', {list: 'N, Fe, Fe3+', core: false, style: 'both', notation: 'noble'}], ['orbital-error', 'orbital', {list: 'C, O, Mg', style: 'boxes', error: 'random', errSeed: 3}], ['line-spectra', 'linespec', {}], ['bohr', 'bohr', {}], ['isotopes', 'nuclide', {}],
  ['decay', 'decay', {}], ['bond-energy', 'bondpe', {}], ['lewis-error', 'lewis', {list: 'h2o, nh3, hcn, co2', error: 'random', errWhich: 'one', errSeed: 4}], ['reading-more', 'reading', {set: 'syringe:47.3, displace:22.0:31.5, balance:12.346'}], ['chromatography', 'chroma', {}]];
(async () => {
  const b = await puppeteer.launch({executablePath: chrome, args: ['--no-sandbox']});
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + path.resolve(__dirname, '..', 'dist', 'chemfig-studio.html'));
  await pg.waitForFunction(() => window.CF && CF.figs && window.MathJax && MathJax.tex2svg, {timeout: 30000});
  await pg.setViewport({width: 1000, height: 800, deviceScaleFactor: 2});
  for (const [name, type, pj] of G) {
    if (!(await pg.evaluate(t => !!CF.figs[t], type))) { console.log('skip', name); continue; }
    await pg.evaluate((type, pj) => { const F = CF.figs[type]; const p = Object.assign({}, F.defaults, pj);
      const c = {size: 'test', w: 5, h: 3.25, font: 'Arial, Helvetica, sans-serif', fs: 10, lw: 1.25, mode: 'color', curve: '#1f4fa3', grid: false, transp: false, titleMode: 'auto', title: '', xl: '', yl: '', stamp: false};
      const o = CF.render(type, p, c, ''); document.body.innerHTML = '<div id=x style="display:inline-block;background:#fff">' + o.svg + '</div>'; document.body.style.margin = 0; }, type, pj);
    const el = await pg.$('#x'); await el.screenshot({path: path.join(out, name + '.png')}); console.log('ok', name);
  }
  if (errs.length) console.log(errs.join('\n'));
  await b.close();
})();

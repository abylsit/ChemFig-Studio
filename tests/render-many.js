// Renders several figures to PNGs for checking layouts by eye.
// node tests/render-many.js <out dir> '<json list of [name, type, params, common]>'
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const [out, lj] = process.argv.slice(2); const L = JSON.parse(lj); fs.mkdirSync(out, {recursive: true});
(async () => {
  const b = await puppeteer.launch({executablePath: chrome, args: ['--no-sandbox']});
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + path.resolve(__dirname, '..', 'dist', 'chemfig-studio.html'));
  await pg.waitForFunction(() => window.CF && CF.figs, {timeout: 20000});
  await pg.setViewport({width: 1000, height: 800, deviceScaleFactor: 1.5});
  for (const [name, type, pj, cj] of L) {
    const r = await pg.evaluate((type, pj, cj) => { try { const F = CF.figs[type]; const p = Object.assign({}, F.defaults, pj);
      const c = Object.assign({size: 'test', w: 5, h: 3.25, font: 'Arial, Helvetica, sans-serif', fs: 10, lw: 1.25, mode: 'color', curve: '#1f4fa3', grid: false, transp: false, titleMode: 'auto', title: '', xl: '', yl: '', stamp: true}, cj || {});
      const o = CF.render(type, p, c, ''); document.body.innerHTML = '<div id=x style="display:inline-block">' + o.svg + '</div>'; document.body.style.margin = 0; return {facts: o.facts, bad: /NaN|undefined/.test(o.svg)}; } catch (e) { return {err: String(e.stack)}; } }, type, pj || {}, cj || {});
    if (r.err) { console.log(name, 'ERROR', r.err); continue; }
    const el = await pg.$('#x'); await el.screenshot({path: path.join(out, name + '.png')});
    console.log(name, r.bad ? 'BAD SVG' : 'ok', '|', r.facts.join(' / ').slice(0, 400));
  }
  if (errs.length) console.log('page errors', errs);
  await b.close();
})();

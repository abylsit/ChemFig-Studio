// Renders one figure with custom settings to a PNG, for checking layouts by eye.
// node tests/render-one.js <type> '<json params>' [out.png] [json common]
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const [type, pj = '{}', outName = 'one.png', cj = '{}'] = process.argv.slice(2);
(async () => {
  const b = await puppeteer.launch({executablePath: chrome, args: ['--no-sandbox']});
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + path.resolve(__dirname, '..', 'dist', 'chemfig-studio.html'));
  await pg.waitForFunction(() => window.CF && CF.figs, {timeout: 20000});
  const r = await pg.evaluate((type, pj, cj) => { const F = CF.figs[type]; const p = Object.assign({}, F.defaults, JSON.parse(pj));
    const c = Object.assign({size: 'test', w: 5, h: 3.25, font: 'Arial, Helvetica, sans-serif', fs: 10, lw: 1.25, mode: 'color', curve: '#1f4fa3', grid: false, transp: false, titleMode: 'auto', title: '', xl: '', yl: '', stamp: true}, JSON.parse(cj));
    const o = CF.render(type, p, c, ''); document.body.innerHTML = '<div id=x style="display:inline-block">' + o.svg + '</div>'; document.body.style.margin = 0; return {facts: o.facts, key: o.key}; }, type, pj, cj);
  const el = await pg.$('#x'); await pg.setViewport({width: 1000, height: 800, deviceScaleFactor: 1.5});
  await el.screenshot({path: path.resolve(__dirname, 'shots', outName)});
  console.log(JSON.stringify(r)); if (errs.length) console.log(errs.join('\n'));
  await b.close();
})();

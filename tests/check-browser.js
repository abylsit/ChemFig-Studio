// Opens the built app in Chrome, runs the self test, and saves screenshots of each figure type.
// Needs Node.js, Chrome, and `npm install puppeteer-core` once.  node tests/check-browser.js [chrome-path]
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const chrome = process.argv[2] || process.env.CHROME || '/usr/bin/google-chrome';
const file = 'file://' + path.resolve(__dirname, '..', 'dist', 'chemfig-studio.html');
(async () => {
  const b = await puppeteer.launch({executablePath: chrome, args: ['--no-sandbox']});
  const pg = await b.newPage(); const errors = [];
  pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.setViewport({width: 1300, height: 1000});
  await pg.goto(file + '#selftest'); await pg.waitForFunction(() => document.title.startsWith('SELFTEST'), {timeout: 30000}).catch(() => {});
  const title = await pg.title(); console.log(title);
  const out = path.resolve(__dirname, 'shots'); fs.mkdirSync(out, {recursive: true});
  for (const id of await pg.evaluate(() => CF.order)) {
    await pg.evaluate(t => CF.pickType(t), id); await new Promise(r => setTimeout(r, 300));
    await pg.screenshot({path: path.join(out, id + '.png')});
  }
  await b.close();
  if (errors.length) { console.log('Errors:\n' + errors.join('\n')); process.exit(1); }
  if (!title.startsWith('SELFTEST OK')) process.exit(1);
})();

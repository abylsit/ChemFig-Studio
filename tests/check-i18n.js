// Run after python3 build.py. An optional argument overrides the read-only English reference.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const puppeteer = require('puppeteer-core');
const acorn = require('acorn');
const root = path.resolve(__dirname, '..');
const original = pathToFileURL(process.argv[2] || path.join(os.homedir(), '.cache/piw/briefs/chemfig-original.html')).href;
const built = pathToFileURL(path.join(root, 'dist/chemfig-studio.html')).href;
const numbers = s => (s.replaceAll('−', '-').match(/[+-]?\d+(?:\.\d+)?/g) || []).sort();

// Proper names and multiword font names are allowed only as complete phrases.
const properNames = /\b(?:ChemFig Studio|Andrew Irvine|PolyForm Noncommercial|Times New Roman|Maxwell–Boltzmann)\b/g;
// File formats, equation software/licence, fonts, language badge, chemistry notation.
const allowed = new Set('ChemFig MathJax Apache SVG PNG zip dpi Arial Helvetica Calibri Carlito Georgia Verdana ENG SMILES mhchem LaTeX NIST pKa pKb Veq'.split(' '));
// Formula tokens (including subscripts split across SVG tspans) consist only of element symbols.
const formula = /^(?:[A-Z](?:[a-z])?)+$/;
const elements = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '));
// Parser vocabulary is allowed only in the corresponding figure, not globally.
const parserWords = {
  equation: /\\(?:Delta|text|dfrac|quad|circ|cancel)\b|\btex:|\bkJ\/mol\b/g,
  lechatelier: /\b(?:add|remove|set|volume)(?=\s+(?:[A-Z]|\d))/g,
  acidstrength: /\b(?:hocl|hcooh|ch3cooh)\b/g,
  reading: /\b(?:buret|cyl(?:10|25|50|100)|therm(?:fine)?|syringe|ruler|phmeter|balance|displace)\b/g,
  imf: /\bhcl\/hcl\b/g,
  solids: /\bionic, metallic, diamond, graphite, sio2, molecular, subst, inter, hydrate\b/g,
};
function english(text, id) {
  if (parserWords[id]) text = text.replace(parserWords[id], '');
  return [...new Set((text.replace(properNames, '').match(/[A-Za-z]{3,}/g) || []).filter(w => !allowed.has(w) && !(formula.test(w) && w.match(/[A-Z][a-z]?/g).every(e => elements.has(e)))))];
}

async function renders(page) {
  return page.evaluate(() => {
    const common = JSON.parse(localStorage.getItem('chemfig2')).common;
    return CF.order.map(id => {
      const F = CF.figs[id];
      const ps = F.vary ? F.vary(CF.clone(F.defaults), CF.clone(F.varyDefaults || {}), CF.rng(7), 4) : [];
      const params = [F.defaults, ...ps];
      return {id, params, samples: params.map((p, i) => CF.render(id, p, common, i ? String.fromCharCode(64 + i) : undefined))};
    });
  });
}

function dictionaryCoverage(languages, shellKeys) {
  const keys = new Set(shellKeys);
  const isT = n => n.type === 'Identifier' && n.name === 't' || n.type === 'MemberExpression' && n.object.name === 'CF' && n.property.name === 't';
  function collect(node) {
    if (!node || !node.type) return;
    if (node.type === 'CallExpression' && isT(node.callee) && typeof node.arguments[0]?.value === 'string') keys.add(node.arguments[0].value);
    if (node.type === 'TaggedTemplateExpression' && isT(node.tag)) keys.add(node.quasi.quasis.map((q, i) => (i ? `{${i - 1}}` : '') + q.value.cooked).join(''));
    for (const value of Object.values(node)) Array.isArray(value) ? value.forEach(collect) : collect(value);
  }
  for (const entry of fs.readdirSync(path.join(root, 'src'), {recursive: true}).filter(p => p.endsWith('.js') && !p.startsWith('lang' + path.sep))) {
    collect(acorn.parse(fs.readFileSync(path.join(root, 'src', entry), 'utf8'), {ecmaVersion: 'latest'}));
  }
  const placeholders = s => (s.match(/\{\d+\}/g) || []).sort();
  // Match whole letter/number runs so a Latin look-alike cannot hide in Cyrillic prose.
  // The Russian heating curve uses Cyrillic abbreviations for fusion and vaporization in ΔH notation.
  const mixedNotation = ['ΔHпл', 'ΔHисп'];
  const mixed = [];
  for (const lang of ['ru', 'kk']) {
    for (const [key, value] of Object.entries(languages[lang])) {
      for (const word of value.match(/[\p{L}\p{M}\p{N}]+/gu) || []) {
        if (lang === 'ru' && key.startsWith('Tm = {0} °C, Tb = {1} °C; ΔHfus =') && mixedNotation.includes(word)) continue;
        if (/\p{Script=Latin}/u.test(word) && /\p{Script=Cyrillic}/u.test(word)) mixed.push({lang, key, word});
      }
    }
  }
  assert.deepEqual(mixed, [], 'Dictionary values contain mixed Latin and Cyrillic words');
  assert.deepEqual(Object.keys(languages.kk).sort(), Object.keys(languages.ru).sort(), 'Kazakh and Russian dictionary keys differ');
  for (const lang of ['ru', 'kk']) {
    const dict = languages[lang];
    const entries = Object.keys(dict);
    const missing = [...keys].filter(k => !Object.hasOwn(dict, k));
    const unused = entries.filter(k => !keys.has(k));
    assert.deepEqual({missing, unused}, {missing: [], unused: []}, `${lang}: dictionary and source keys differ`);
    for (const [key, value] of Object.entries(dict)) assert.deepEqual(placeholders(value), placeholders(key), `${lang}: placeholders for ${key}`);
    console.log(`${lang}: ${entries.length} dictionary keys and placeholders checked`);
  }
}

async function textCoverage(page) {
  return page.evaluate(async () => {
    const common = JSON.parse(localStorage.getItem('chemfig2')).common;
    const next = () => new Promise(requestAnimationFrame);
    function visible() {
      const text = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        // Textareas contain parser input, not interface prose. Keep the branded
        // heading and each SVG label whole even if markup splits their text.
        if (!n.parentElement.closest('script,style,noscript,textarea,svg,h1,#toast:not(.on)') && n.parentElement.getClientRects().length) text.push(n.data);
      }
      for (const el of document.querySelectorAll('[placeholder],[title],[aria-label],option,optgroup')) {
        for (const a of ['placeholder', 'title', 'aria-label']) if (el.hasAttribute(a)) text.push(el.getAttribute(a));
        if (el.tagName === 'OPTION') text.push(el.textContent);
        if (el.tagName === 'OPTGROUP') text.push(el.label);
      }
      for (const el of document.querySelectorAll('h1,svg text')) text.push(el.textContent);
      return text;
    }
    const selector = '#ctl select,#ctl input[type=checkbox],#vhead select,#vhead input[type=checkbox]';
    const controls = () => [...document.querySelectorAll(selector)];
    const set = ([id, val, check]) => {
      const el = document.getElementById(id);
      if (!el) return false;
      if (check) el.checked = val; else el.value = val;
      el.dispatchEvent(new Event(el.closest('#vhead') && check ? 'input' : 'change', {bubbles: true}));
      return true;
    };
    const initial = JSON.parse(localStorage.getItem('chemfig2'));
    const file = document.querySelector('#openFile');
    async function reset(id) {
      const d = new DataTransfer();
      d.items.add(new File([JSON.stringify({app: 'ChemFig Studio', type: id, common, params: initial.figs[id]})], 'test.chemfig'));
      file.files = d.files;
      await file.onchange({target: file});
      document.querySelector('#toast').classList.remove('on');
    }
    const out = [];
    for (const id of CF.order) {
      const text = new Set();
      const seen = new Set();
      const controlStates = [];
      const queue = [[]];
      let width = 0;
      while (queue.length) {
        const steps = queue.shift();
        await reset(id);
        if (steps.length && !steps.every(set)) continue;
        if (steps.some(([name]) => !name.startsWith('vt-'))) await next();
        if (!steps.length || steps.some(([name]) => name.startsWith('vt-'))) document.querySelector('#vgo').click();
        visible().forEach(s => text.add(s));
        const F = CF.figs[id];
        const state = JSON.parse(localStorage.getItem('chemfig2'));
        const r = CF.render(id, state.figs[id], state.common);
        [r.key, ...r.facts, F.note || ''].forEach(s => text.add(s));
        width = Math.max(width, document.documentElement.scrollWidth);
        const active = controls();
        controlStates.push(active.map(el => [el.id, el.type === 'checkbox' ? el.checked : [el.value, [...el.options].map(o => o.value)]]));
        for (const el of active) {
          const check = el.type === 'checkbox';
          for (const val of check ? [!el.checked] : [...el.options].filter(o => !o.disabled).map(o => o.value)) {
            if (!check && el.value === val) continue;
            const key = JSON.stringify([el.id, val]);
            if (seen.has(key)) continue;
            seen.add(key);
            queue.push([...steps, [el.id, val, check]]);
          }
        }
      }
      out.push({id, text: [...text].join('\n'), width, controlStates});
    }
    return out;
  });
}

(async () => {
  const browser = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox']});
  try {
    const page = await browser.newPage();
    await page.setViewport({width: 390, height: 844});
    await page.goto(original);
    // The original drops the exponent sign in K (1.5 × 1037); this version writes 1.5 × 10³⁷.
    const superscript = e => e.replace(/./g, c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
    const baseline = JSON.parse(JSON.stringify(await renders(page)), (k, v) => typeof v === 'string' ? v.replace(/(; K = [\d.]+ × 10)(-?\d+)/g, (m, a, e) => a + superscript(e)) : v);
    const widths = await page.evaluate(() => CF.order.map(id => { CF.pickType(id); return document.documentElement.scrollWidth; }));
    await page.goto(built + '?lang=en');
    assert.equal(await page.$eval('html', el => el.lang), 'en');
    assert.deepEqual(await renders(page), baseline, 'English SVG, facts, and keys differ from the original');
    console.log(`English parity: ${baseline.length} figures, ${baseline.reduce((n, f) => n + f.samples.length, 0)} renders`);

    await page.evaluate(() => localStorage.clear());
    await page.goto(built);
    assert.equal(await page.$eval('html', el => el.lang), 'ru', 'Russian is the default');
    const languages = await page.evaluate(() => CF.languages);
    const shell = fs.readFileSync(path.join(root, 'src', 'shell.html'), 'utf8');
    const shellKeys = await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const keys = [...doc.querySelectorAll('[data-t]')].map(el => el.textContent);
      for (const a of ['title', 'aria-label']) for (const el of doc.querySelectorAll(`[data-t-${a}]`)) keys.push(el.getAttribute(a));
      return keys;
    }, shell);
    dictionaryCoverage(languages, shellKeys);
    assert.ok(Object.keys(languages.ru).length, 'Russian dictionary is empty');
    assert.deepEqual(await page.evaluate(() => {
      const lang = CF.lang;
      CF.languages.fixture = {'{0} before {1}': '{1} → {0}', 'Color||verb': 'Строка с контекстом'};
      CF.lang = 'fixture';
      const result = [CF.t`${1} before ${2}`, CF.t('Color||verb'), CF.t('Color||noun'), CF.t`Missing ${5}`];
      delete CF.languages.fixture; CF.lang = lang;
      return result;
    }), ['2 → 1', 'Строка с контекстом', 'Color', 'Missing 5']);
    const langs = Object.keys(languages).filter(lang => Object.keys(languages[lang]).length);
    await page.goto(built + '?lang=en');
    const englishControls = (await textCoverage(page)).map(f => f.controlStates);
    const untranslated = [];
    const overflow = [];
    for (const lang of langs) {
      await page.goto(built + '?lang=' + lang);
      assert.equal(await page.$eval('html', el => el.lang), lang);
      for (const [i, {id, params, samples}] of (await renders(page)).entries()) {
        assert.deepEqual(params, baseline[i].params, `${lang}: default or generated params changed for ${id}`);
        for (const [j, r] of samples.entries()) {
          assert.doesNotMatch([r.svg, ...r.facts, r.key].join('\n'), /\b(?:NaN|undefined)\b|\{\d+\}/, `${lang}: ${id} ${j}`);
          const en = baseline[i].samples[j];
          assert.deepEqual(numbers([...r.facts, r.key].join(' ')), numbers([...en.facts, en.key].join(' ')), `${lang}: chemistry changed for ${id} ${j}`);
        }
      }
      await page.evaluate(() => localStorage.removeItem('chemfig2'));
      await page.reload();
      const coverage = await textCoverage(page);
      coverage.forEach(({id, controlStates}, i) => assert.deepEqual(controlStates, englishControls[i], `${lang}: control values differ for ${id}`));
      const leftovers = coverage.flatMap(({id, text}) => { const words = english(text, id); return words.length ? [`${id}: ${words.join(' ')}`] : []; });
      untranslated.push(...leftovers.map(s => `${lang}: ${s}`));
      coverage.forEach(({id, width}, i) => { if (width > widths[i]) overflow.push(`${lang}: ${id} ${width} > ${widths[i]}`); });
      console.log(`${lang}: valid renders and unchanged chemistry; ${leftovers.length} figures with untranslated text`);
    }

    await page.goto(built + '?lang=en');
    assert.equal(await page.$eval('html', el => el.lang), 'en');
    const en = await page.evaluate(async () => {
      CF.pickType('heating');
      const input = document.querySelector('#fig-m');
      input.value = 73;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      let data;
      CF.saveFile = async (name, contents) => { data = contents; };
      document.querySelector('#saveFig').click();
      await new Promise(requestAnimationFrame);
      return data;
    });
    await Promise.all([page.waitForNavigation(), page.click('[data-lang="ru"]')]);
    assert.equal(await page.$eval('html', el => el.lang), 'ru');
    assert.equal(await page.$eval('#fig-m', el => el.value), '73');
    await page.evaluate(data => {
      CF.pickType('equation');
      const dt = new DataTransfer();
      dt.items.add(new File([data], 'english.chemfig'));
      const input = document.querySelector('#openFile');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', {bubbles: true}));
    }, en);
    await page.waitForSelector('#fig-m');
    assert.equal(await page.$eval('#fig-m', el => el.value), '73');
    await page.goto(built);
    assert.equal(await page.$eval('html', el => el.lang), 'ru', 'saved language applies without a query');
    await Promise.all([page.waitForNavigation(), page.click('[data-lang="kk"]')]);
    assert.equal(await page.$eval('html', el => el.lang), 'kk');
    assert.equal(await page.evaluate(() => CF.t('Heating')), 'Қыздыру');
    assert.equal(await page.$eval('#fig-m', el => el.value), '73');
    console.log('Language switch, Kazakh locale, and English .chemfig import passed');
    await page.goto(built + '?lang=en');
    const labels = async () => Promise.all(['#fig-uncatLabel', '#fig-catLabel'].map(s => page.$eval(s, el => el.value)));
    await page.evaluate(() => CF.pickType('energy'));
    if (!(await page.$eval('#fig-cat', el => el.checked))) await page.click('#fig-cat');
    assert.deepEqual(await labels(), ['without catalyst', 'with catalyst']);
    await page.$eval('#fig-catLabel', el => {
      el.value = 'Teacher’s label';
      el.dispatchEvent(new Event('input', {bubbles: true}));
    });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await Promise.all([page.waitForNavigation(), page.click('[data-lang="ru"]')]);
    assert.deepEqual(await labels(), ['без катализатора', 'Teacher’s label']);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('chemfig2')).figs.energy);
    assert.equal(saved.uncatLabel, 'without catalyst');
    console.log('Untouched and edited prose defaults survive a language switch correctly');
    assert.deepEqual(overflow, [], `Horizontal page overflow:\n${overflow.join('\n')}`);
    console.log('No extra horizontal page scroll at 390 px');
    assert.equal(untranslated.length, 0, `Untranslated text:\n${untranslated.join('\n')}`);
    console.log('I18n checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

/* Display strings only. Keep model values and file fields language-independent. */
var CF = window.CF = window.CF || {};
(function () {
'use strict';
const langs = ['kk', 'ru', 'en'], storageKey = 'chemfig-lang';
CF.languages = Object.create(null);
let lang;
if (typeof location !== 'undefined') {
  const query = new URLSearchParams(location.search).get('lang');
  let saved; try { saved = localStorage.getItem(storageKey); } catch (e) {}
  lang = langs.includes(query) ? query : langs.includes(saved) ? saved : 'kk';
}
// Headless callers of the rendering library have no page language.
CF.lang = lang || 'en';
CF.t = (message, ...values) => {
  const key = typeof message === 'string' ? message : message.reduce((text, part, i) => text + `{${i - 1}}` + part);
  const english = key.split('||')[0];
  const dict = CF.languages[CF.lang];
  const text = dict && Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : english;
  return values.length ? text.replace(/\{(\d+)\}/g, (match, i) => i < values.length ? values[i] : match) : text;
};
CF.localizeShell = beforeSwitch => {
  document.documentElement.lang = CF.lang;
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = CF.t(el.textContent); });
  for (const attr of ['title', 'aria-label']) {
    document.querySelectorAll(`[data-t-${attr}]`).forEach(el => el.setAttribute(attr, CF.t(el.getAttribute(attr))));
  }
  document.querySelectorAll('[data-lang]').forEach(el => {
    el.setAttribute('aria-pressed', String(el.dataset.lang === CF.lang));
    el.onclick = () => {
      const next = el.dataset.lang;
      beforeSwitch();
      try { localStorage.setItem(storageKey, next); } catch (e) {}
      const url = new URL(location.href);
      url.searchParams.set('lang', next);
      if (url.href === location.href) location.reload(); else location.href = url.href;
    };
  });
};
})();

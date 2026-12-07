/* Form controls shared by every figure module. */
(function () {
'use strict';
const {esc} = CF;
const opt = CF.opt = (v, l, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`;
// kind: chk | sel | num | text | color | area
CF.ctl = (scope, k, label, kind, obj, x = {}) => {
  const id = `${scope}-${k}`, v = obj[k]; const d = `id="${id}" data-scope="${scope}" data-k="${k}"`;
  if (kind === 'chk') return `<label class="chk"><input type="checkbox" ${d}${v ? ' checked' : ''}>${esc(label)}</label>`;
  let inp;
  if (kind === 'sel') inp = `<select ${d}>${x.opts.map(o => Array.isArray(o) ? opt(o[0], o[1], v) : o).join('')}</select>`;
  else if (kind === 'num') inp = `<input type="number" ${d} value="${esc(v)}" step="${x.step || 'any'}"${x.min != null ? ` min="${x.min}"` : ''}${x.max != null ? ` max="${x.max}"` : ''}>`;
  else if (kind === 'color') inp = `<input type="color" ${d} value="${esc(v)}">`;
  else if (kind === 'area') return `<div class="row wide"><label for="${id}">${esc(label)}</label><textarea ${d} rows="${x.rows || 5}" spellcheck="false">${esc(v)}</textarea>${x.hint ? `<p class="hint">${x.hint}</p>` : ''}</div>`;
  else inp = `<input type="text" ${d} value="${esc(v)}" placeholder="${esc(x.ph || '')}">`;
  return `<div class="row${x.wide ? ' wide' : ''}"><label for="${id}">${esc(label)}</label>${inp}</div>`;
};
CF.fs = (legend, inner) => `<fieldset><legend>${esc(legend)}</legend>${inner}</fieldset>`;
})();

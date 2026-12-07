// Science checks against textbook values. Run: node tests/check-science.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {console, Math, JSON, Map, Set, Array, Object, String, Number, TextEncoder, Uint8Array, Uint32Array, DataView, ArrayBuffer};
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['core.js', 'controls.js', 'figures/equation.js', 'figures/table.js', 'figures/titration.js', 'figures/heating.js', 'figures/pes.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), ctx, {filename: f});
const CF = ctx.CF; let fail = 0;
const near = (name, got, want, tol) => { const ok = Math.abs(got - want) <= tol; if (!ok) fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${(+got).toFixed(3)} (expected ${want} ± ${tol})`); };
const T = CF.figs.titration.test, base = {...CF.figs.titration.defaults};
const acetic = T.model(base);
near('acetic acid initial pH (0.100 M)', acetic.pH0, 2.88, 0.01);
near('acetic acid pH at half-equivalence', acetic.halves[0][1], 4.75, 0.02);
near('acetic acid pH at equivalence (sim check 8.72)', acetic.eqs[0][1], 8.72, 0.01);
near('HCl pH at equivalence', T.model({...base, comp: 'hcl'}).eqs[0][1], 7.00, 0.01);
near('ammonia pH at equivalence', T.model({...base, comp: 'nh3'}).eqs[0][1], 5.28, 0.02);
near('phosphoric acid pH at half-eq 2 = pKa2', T.model({...base, comp: 'h3po4'}).halves[1][1], 7.21, 0.03);
const H = CF.figs.heating.test;
const w = {...CF.figs.heating.defaults};
near('50 g water -20 to 120 °C (kJ)', H.model(w).Q / 1000, 154.6, 0.1);
near('100 g ice -50 to steam 150 °C (sim check 321.7 kJ)', H.model({...w, m: 100, T1: -50, T2: 150}).Q / 1000, 321.7, 0.5);
const pk = CF.figs.pes.test.peaksOf(11);
near('sodium electron count from PES peaks', pk.reduce((s, q) => s + q.n, 0), 11, 0);
const tb = CF.figs.table.test;
near('table parser handles quoted commas', tb.parse('a,"b,c",d')[0].length, 3, 0);
const r = CF.rng(1); const v = +tb.varyCell('2.00', r, 10); near('varied number stays within ±10%', Math.abs(v / 2 - 1) <= 0.1 ? 1 : 0, 1, 0);
console.log(fail ? `${fail} check(s) failed` : 'All science checks passed');
process.exit(fail ? 1 : 0);

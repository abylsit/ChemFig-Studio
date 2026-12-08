// Science checks against textbook values. Run: node tests/check-science.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {console, Math, JSON, Map, Set, Array, Object, String, Number, TextEncoder, Uint8Array, Uint32Array, DataView, ArrayBuffer};
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['i18n.js', 'core.js', 'controls.js', 'particles.js', 'molecules.js', 'elements.js', 'figures/equation.js', 'figures/table.js', 'figures/titration.js', 'figures/heating.js', 'figures/pes.js', 'figures/kinetics.js', 'figures/energy.js', 'figures/mb.js', 'figures/phase.js', 'figures/beer.js', 'figures/solubility.js', 'figures/equil.js', 'figures/periodic.js', 'figures/calor.js', 'figures/pbox.js', 'figures/precip.js', 'figures/lewis.js', 'figures/imf.js', 'figures/acid.js', 'figures/organic.js', 'figures/solids.js', 'figures/electrochem.js', 'figures/reading.js', 'figures/lab.js', 'figures/orbital.js', 'figures/linespec.js', 'figures/bondpe.js', 'figures/chroma.js', 'figures/decay.js', 'figures/atoms.js'])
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
const K = CF.figs.kinetics.test;
near('first-order half-life, k = 0.0231 s⁻¹ (s)', K.half(1, 0.0231, 1), 30.0, 0.1);
near('first-order [A] after one half-life', K.conc(1, 0.0231, 1, 30.0), 0.5, 0.001);
near('second-order half-life, k = 0.05, [A]0 = 1 (s)', K.half(2, 0.05, 1), 20, 0.001);
const R = CF.figs.ratetable.test.rateRows({k: 7.1e3, m: 2, n: 1, a0: 0.01, b0: 0.01, fa: 2, fb: 2});
near('rate table: doubling A with order 2 quadruples the rate', R[1][2] / R[0][2], 4, 1e-9);
near('rate table: doubling B with order 1 doubles the rate', R[2][2] / R[0][2], 2, 1e-9);
const M = CF.figs.mb.test;
near('N2 most probable speed at 300 K (m/s)', M.vmp(28.01, 300), 422, 1);
near('N2 rms speed at 300 K (m/s)', M.vrms(28.01, 300), 517, 1);
{ let s = 0; for (let v = 0; v < 4000; v += 0.5) s += M.fv(v, 28, 300) * 0.5; near('speed distribution integrates to 1', s, 1, 1e-3); }
near('fraction with E >= 0 is 1', M.fracAbove(0, 300), 1, 1e-3);
near('fraction above 50 kJ/mol at 300 K vs Arrhenius-like estimate (log10)', Math.log10(M.fracAbove(50, 300)), Math.log10(2 * Math.sqrt(50 / (Math.PI * 2.4942)) * Math.exp(-50 / 2.4942)), 0.05);
const E = CF.figs.energy.test;
near('energy levels parse length', E.levels('0, 80, 20, 60, -40').length, 5, 0);
near('catalyzed barrier is lowered', E.catLevels([0, 80, -40], 0.5)[1], 40, 1e-9);
const V = CF.figs.vapor.test;
near('water vapor pressure at its boiling point (atm)', V.vp(40.7, 100, 100), 1, 1e-9);
near('water vapor pressure at 25 °C, measured-data curve (mmHg)', V.vpL({name: 'Water'}, 25, true) * 760, 23.8, 0.3);
near('ethanol vapor pressure at 78.4 °C (mmHg)', V.vpL({name: 'Ethanol'}, 78.4, true) * 760, 760, 10);
near('ether vapor pressure at 20 °C (mmHg, real ~440)', V.vp(26.5, 34.6, 20) * 760, 440, 25);
{ const ft = CF.figs.beer.test.fit([0.1, 0.2, 0.3], [0.28, 0.56, 0.84], false); near('Beer fit slope', ft.m, 2.8, 1e-9); near('Beer fit R²', ft.r2, 1, 1e-12); }
{ const sp = CF.figs.spectrum.test.parseS('Blue 1, 630 1 40; 410 0.12 30')[0]; near('spectrum peak height at center', CF.figs.spectrum.test.absAt(sp, 630, 1), 1, 1e-3); }
{ const T = CF.figs.solubility.test; near('KNO3 solubility at 40 °C (table value)', T.interp(T.DATA.KNO3, 40), 63.9, 1e-9); near('KNO3 at 45 °C between neighbors', T.interp(T.DATA.KNO3, 45), 74, 2); }
{ const fr = CF.figs.species.test.fractions([4.74], 4.74); near('acetic acid at pH = pKa is half dissociated', fr[1], 0.5, 1e-9); }
{ const fr = CF.figs.species.test.fractions([6.35, 10.33], 8.34); near('bicarbonate dominates at pH 8.34', fr[1], 0.98, 0.01); }
{ const sim = CF.figs.lechatelier.test.simulate({reac: 'N2 + 3H2', prod: '2NH3', K: 0.5, init: '1.0, 3.0, 0', tmax: 300, speed: 0.02, events: ''});
  const c = sim.out[sim.out.length - 1].c; near('simulation reaches Q = K', c[2] ** 2 / (c[0] * c[1] ** 3), 0.5, 0.01);
  near('nitrogen mass balance', c[0] + c[2] / 2, 1.0, 1e-6); }
{ const M = CF.figs.massspec.test; const avg = el => { const pk = M.peaks({el}); return pk.reduce((s, q) => s + q[1] * q[2], 0) / pk.reduce((s, q) => s + q[2], 0); };
  near('Cl average atomic mass from isotopes', avg('Cl'), 35.45, 0.01); near('Cu average atomic mass', avg('Cu'), 63.55, 0.01); near('Mg average atomic mass', avg('Mg'), 24.31, 0.01);
  const c2 = M.peaks({el: 'Cl', diatomic: true}); near('Cl2 peaks 70:72 ratio about 9:6', c2[0][2] / c2[1][2], 1.56, 0.02); }
{ const T = CF.figs.calor.test.temp; const p = {Ti: 22, Tf: 28.6, tmix: 60, tau: 12, drift: 0.008};
  near('calorimetry: extrapolated line meets Tf at mixing', T(p, 400) + 0.008 * 340, 28.6, 0.01); }
{ const T = CF.figs.rxparticles.test; const eq = T.parseEq('2H2 + O2 -> 2H2O'); const r = T.react(eq, [6, 2]);
  near('2H2 + O2 with 6 H2 and 2 O2: 4 water made', r.made[0], 4, 0); near('... 2 H2 left over', r.left[0], 2, 0); near('... O2 is limiting (index 1)', r.limiting, 1, 0);
  near('equation balance check passes', T.balanced(eq) ? 1 : 0, 1, 0); near('unbalanced equation is caught', T.balanced(T.parseEq('H2 + O2 -> H2O')) ? 1 : 0, 0, 0); }
{ const C = CF.figs.pbox.test.classify; const b = CF.figs.pbox.test.parseBoxes('D: 4 N2, 4 O2, 3 Ar\nS: 6 Na+(s), 6 Cl-(s)\nW: 5 H3O+, 5 Cl- (aq)');
  near('mixture classified', C(b[0].items) === 'mixture of 3 elements' ? 1 : 0, 1, 0); near('box state applies to items', b[2].items[0].state === 'aq' ? 1 : 0, 1, 0); }
{ const T = CF.figs.precip.test; const m = T.mix({s1: 'AgNO3', n1: 4, s2: 'NaCl', n2: 3}); near('AgNO3 + NaCl: 3 AgCl precipitate', m.nppt, 3, 0); near('... 1 Ag+ left', m.left['Ag+'], 1, 0);
  const m2 = T.mix({s1: 'Pb(NO3)2', n1: 3, s2: 'KI', n2: 4}); near('Pb(NO3)2 + KI: 2 PbI2', m2.nppt, 2, 0); near('formula PbI2', m2.ppt.formula === 'PbI2' ? 1 : 0, 1, 0);
  near('Ca3(PO4)2 formula', T.formulaOf('Ca2+', 'PO4^3-') === 'Ca3(PO4)2' ? 1 : 0, 1, 0); near('NaNO3 + KCl: no precipitate', T.mix({s1: 'Mg(NO3)2', n1: 2, s2: 'KCl', n2: 2}).ppt ? 1 : 0, 0, 0); }
{ const M = CF.M; const st = k => M.structures(k, 'fc');
  near('CO2: two double bonds', st('co2')[0].orders[0] + st('co2')[0].orders[1], 4, 0);
  near('nitrate has 3 resonance structures', st('no3').length, 3, 0); near('ozone has 2', st('o3').length, 2, 0);
  near('N2O best: N≡N–O (triple first)', st('n2o')[0].orders[0], 3, 0); near('water: 2 lone pairs on O', st('h2o')[0].lps[0], 2, 0);
  const v = CF.figs.vsepr.test.vseprData; near('SF4 is seesaw', v('sf4', 'fc').g.shape[0] === 'seesaw' ? 1 : 0, 1, 0); near('XeF4 is square planar', v('xef4', 'fc').g.shape[0] === 'square planar' ? 1 : 0, 1, 0);
  near('NH3 trigonal pyramidal', v('nh3', 'fc').g.shape[0] === 'trigonal pyramidal' ? 1 : 0, 1, 0); near('ClF3 T-shaped', v('clf3', 'fc').g.shape[0] === 'T-shaped' ? 1 : 0, 1, 0); }
{ const T = CF.figs.imf.test; const has = (a, b, x) => T.forces(a, b).includes(x) ? 1 : 0;
  near('H2O/H2O strongest is H-bonding', T.forces('h2o', 'h2o')[0] === 'hb' ? 1 : 0, 1, 0); near('HCl/HCl dipole-dipole, no H-bond', has('hcl', 'hcl', 'dd') - has('hcl', 'hcl', 'hb'), 1, 0);
  near('CH4/CH4 only dispersion', T.forces('ch4', 'ch4').length, 1, 0); near('Na+/H2O ion-dipole first', T.forces('na+', 'h2o')[0] === 'id' ? 1 : 0, 1, 0);
  near('CH3OCH3 cannot H-bond with itself', has('ch3och3', 'ch3och3', 'hb'), 0, 0); near('CH3OCH3 accepts an H-bond from water', has('ch3och3', 'h2o', 'hb'), 1, 0);
  near('HCl/Ar dipole-induced dipole', has('hcl', 'ar', 'did'), 1, 0);
  const sc = T.pairScene('h2o', 'h2o', {}); const L = sc.links[0]; near('H-bond length 1.75 bond units', Math.hypot(L.a[0] - L.b[0], L.a[1] - L.b[1]), 1.75, 0.01);
  near('water cluster has 5 molecules', T.networkScene('h2o', {}).items.length, 5, 0); }
{ const T = CF.figs.acidstrength.test; const M = CF.M; const ew = k => T.ewArrows(M.LIB[k], M.structures(k, 'fc')[0]);
  near('HOCl arrows: O-H and O-Cl', ew('hocl').length, 2, 0); near('CCl3COOH arrows reach all 3 Cl and the C=O', ew('ccl3cooh').length, 7, 0);
  near('acetic acid arrow only to the C=O O', ew('ch3cooh').length, 3, 0); near('HOCl Ka > HOBr Ka', T.KA.hocl > T.KA.hobr ? 1 : 0, 1, 0); }
{ const T = CF.figs.organic.test; const c = k => T.condensed(T.parse(T.LIB[k][0])); const gs = k => T.groups(T.parse(T.LIB[k][0])).map(g => g.t).sort().join(',');
  near('ethanol condensed CH3CH2OH', c('ethanol') === 'CH3CH2OH' ? 1 : 0, 1, 0); near('acetic acid condensed CH3COOH', c('acetic') === 'CH3COOH' ? 1 : 0, 1, 0); near('methyl ethanoate CH3COOCH3', c('methylacetate') === 'CH3COOCH3' ? 1 : 0, 1, 0);
  near('diethyl ether CH3CH2OCH2CH3', c('diethylether') === 'CH3CH2OCH2CH3' ? 1 : 0, 1, 0); near('propene CH3CH=CH2', c('propene') === 'CH3CH=CH2' ? 1 : 0, 1, 0);
  near('benzene is C6H6', T.hill(T.parse('c1ccccc1')) === 'C6H6' ? 1 : 0, 1, 0); near('glucose-free check: glycine groups', gs('glycine') === 'acid,amine' ? 1 : 0, 1, 0); near('aspirin groups', gs('aspirin') === 'acid,arene,ester' ? 1 : 0, 1, 0);
  near('acetamide is an amide, not an amine', gs('acetamide') === 'amide' ? 1 : 0, 1, 0); near('propanone ketone', gs('propanone') === 'ketone' ? 1 : 0, 1, 0); }
{ const T = CF.figs.solids.test; near('NaCl: Cl- larger than Na+', T.IONIC.NaCl[1][2] > T.IONIC.NaCl[0][2] ? 1 : 0, 1, 0); near('MgO charges 2+/2-', T.IONIC.MgO[0][1] - T.IONIC.MgO[1][1], 4, 0);
  const S = {mode: 'color', fs: 10, lw: 1.25, mute: '#555'}; const b = {x: 0, y: 0, w: 300, h: 200}; ['ionic', 'metallic', 'subst', 'inter', 'diamond', 'graphite', 'sio2', 'molecular', 'hydrate'].forEach(k => { const o = T.panel(k, b, {...CF.figs.solids.defaults}, S, CF.rng(1)); near(k + ' panel draws', o.svg.length > 500 && !/NaN|undefined/.test(o.svg) ? 1 : 0, 1, 0); }); }
{ const T = CF.figs.echem.test; const c1 = T.cellCalc('zn', 'cu', {cAn: 1, cCa: 1}); near('Zn/Cu E°cell 1.10 V', c1.Ec, 1.10, 0.001); near('Zn/Cu ΔG° -212 kJ', c1.dG, -212.3, 0.5); near('Zn/Cu n = 2', c1.n, 2, 0);
  const c2 = T.cellCalc('ni', 'ag', {cAn: 1, cCa: 0.1}); near('Ni/Ag n = 2', c2.n, 2, 0); near('Ni/Ag Nernst with 0.1 M Ag+', c2.E, 1.05 - 0.05916, 0.002);
  const c3 = T.cellCalc('al', 'cu', {cAn: 1, cCa: 1}); near('Al/Cu n = 6', c3.n, 6, 0); near('Al/Cu E° 2.00 V', c3.Ec, 2.00, 0.001); }
{ const T = CF.figs.reading.test; const r = CF.rng(5); for (let i = 0; i < 20; i++) { const v = T.randomValue('buret', r); if (Math.abs(v * 100 - Math.round(v * 100)) > 1e-6 || v < 0 || v > 50) { near('buret random value on the 0.01 grid', v, -1, 0); break; } }
  near('parse set', T.parseSet('buret:1.25:Initial, cyl10:7.35').length, 2, 0); }
{ const S = {mode: 'color', fs: 10, lw: 1.25, mute: '#555'}; ['titration', 'calorimeter', 'filtration', 'distillation', 'gasover', 'crucible', 'glassware'].forEach(sc => { const o = CF.figs.lab.render({...CF.figs.lab.defaults, scene: sc}, S, 360, 234, {titleMode: 'none'}); near('lab ' + sc + ' draws', o.body.length > 800 && !/NaN|undefined/.test(o.body) ? 1 : 0, 1, 0); }); }
{ const E = CF.E; const t = (Z, q, o) => E.configText(E.config(Z, q), o || {});
  near('Fe configuration', t(26, 0) === '1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶' ? 1 : 0, 1, 0); near('Fe3+ loses 4s first: [Ar] 3d5', t(26, 3, {noble: true}) === '[Ar] 3d⁵' ? 1 : 0, 1, 0);
  near('Fe3+ has 5 unpaired electrons', E.unpaired(E.config(26, 3)), 5, 0); near('Cu exception [Ar] 4s1 3d10', t(29, 0, {noble: true}) === '[Ar] 4s¹ 3d¹⁰' ? 1 : 0, 1, 0); near('Cr has 6 unpaired electrons', E.unpaired(E.config(24)), 6, 0);
  near('O2- is isoelectronic with Ne', t(8, -2) === t(10, 0) ? 1 : 0, 1, 0); near('Zn2+ is diamagnetic', E.unpaired(E.config(30, 2)), 0, 0); near('parse Fe3+', E.parseIon('Fe3+').q, 3, 0);
  const O = CF.figs.orbital.test; ['hund', 'pauli', 'aufbau'].forEach(k => { const pl = O.plant(E.config(6), k, CF.rng(2)); near('orbital planted ' + k + ' error is described', pl.msg.length > 10 && pl.kind === k ? 1 : 0, 1, 0); });
  const pl = O.plant(E.config(7), 'hund', CF.rng(1)); near('Hund error on N pairs two 2p electrons', pl.groups.find(g => g.sub === '2p').boxes.filter(b => b[0] && b[1]).length, 1, 0); }
{ const T = CF.figs.linespec.test; near('hydrogen has 4 visible lines', T.LINES.H[1].length, 4, 0); near('656 nm is red', parseInt(T.wlColor(656).slice(1, 3), 16) > 200 && parseInt(T.wlColor(656).slice(3, 5), 16) < 60 ? 1 : 0, 1, 0); }
{ const T = CF.figs.bondpe.test; const [De, re, k] = T.BONDS.H2; const a = T.aOf(De, k); near('H2 Morse a (per pm)', a, 0.0195, 0.0005); near('PE at bond length = -bond energy', T.V(re, De, re, a), -436, 1e-9); near('PE far apart -> 0', T.V(2000, De, re, a), 0, 0.01); near('PE rises steeply when pushed together', T.V(re * 0.5, De, re, a) > 0 ? 1 : 0, 1, 0); }
{ const T = CF.figs.chroma.test; const L = T.parseLanes('Red: 0.72; Mix: 0.35, 0.72'); near('chromatography lanes parse', L.length + L[1].rf.length, 4, 0); }
{ const T = CF.figs.decay.test; near('amount after one half-life', T.amount(100, 8.02, 8.02), 50, 1e-9); near('C-14 after 11460 y (%)', T.amount(100, 5730, 11460), 25, 1e-9); }
{ const T = CF.figs.bohr.test; near('Na shells 2,8,1', T.shells(11, 0).join() === '2,8,1' ? 1 : 0, 1, 0); near('Ca2+ shells 2,8,8', T.shells(20, 2).join() === '2,8,8' ? 1 : 0, 1, 0);
  const n = T.parseNuc('Cl-37 -'); const c = CF.figs.nuclide.test.counts(n); near('Cl-37- neutrons', c.n, 20, 0); near('Cl-37- electrons', c.e, 18, 0); near('Fe-56 3+ electrons', CF.figs.nuclide.test.counts(T.parseNuc('Fe-56 3+')).e, 23, 0); near('default isotope of C is 12', T.parseNuc('C').A, 12, 0); }
{ const T = CF.figs.lewis.test; const M = CF.M; const st = M.structures('h2o', 'fc')[0]; const pl = T.plantLewis(M.LIB.h2o, st, 'lpextra', CF.rng(3)); near('Lewis extra lone pair is reported', /extra lone pair/.test(pl.msg) && /10 valence electrons instead of 8/.test(pl.msg) ? 1 : 0, 1, 0);
  near('the original structure is untouched', st.lps.reduce((a, b) => a + b, 0), 2, 0); }
{ const T = CF.figs.reading.test; const d = T.parseSet('displace:22.0:31.5, phmeter:4.37, balance:12.346, syringe:47.3, ruler:6.43'); near('new instrument types parse', d.length, 5, 0); near('displacement after reading', d[0].v2, 31.5, 0);
  const S = {mode: 'color', fs: 10, lw: 1.25, mute: '#555'}; const o = CF.figs.reading.render({...CF.figs.reading.defaults, set: 'displace:22.0:31.5, phmeter:4.37, balance:12.346, syringe:47.3, ruler:6.43'}, S, 600, 300, {titleMode: 'none'}); near('new instruments draw', !/NaN|undefined/.test(o.body) && /9\.5 mL/.test(o.facts[0]) ? 1 : 0, 1, 0); }
console.log(fail ? `${fail} check(s) failed` : 'All science checks passed');
process.exit(fail ? 1 : 0);

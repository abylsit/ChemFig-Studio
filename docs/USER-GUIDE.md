For teachers. Personal project. Not affiliated with or endorsed by any school.

# ChemFig Studio user guide

ChemFig Studio makes chemistry figures for tests, slides and handouts. You pick a figure type, set the chemistry, and it draws the figure from the real numbers. Then you save it as an image. It works offline and contains no AI.

## Contents

1. [Install or open it](#1-install-or-open-it)
2. [A two-minute tour](#2-a-two-minute-tour)
3. [Saving figures](#3-saving-figures)
4. [Style: size, font, color and black and white](#4-style)
5. [Test versions and answer keys](#5-test-versions-and-answer-keys)
6. [The figure types](#6-the-figure-types)
7. [Tips for test questions](#7-tips-for-test-questions)
8. [Troubleshooting](#8-troubleshooting)
9. [Privacy, AI and license](#9-privacy-ai-and-license)

## 1. Install or open it

| | How |
|---|---|
| **Windows** | Download `ChemFig Studio_x.y.z_x64-setup.exe` from the repository's Releases page and run it. It installs for your account only, so you don't need admin rights. Until the app is code-signed, Windows shows "Windows protected your PC". Click **More info**, then **Run anyway**. The full installer works with no internet at all. A smaller installer is also on each build page under Actions; it uses the WebView2 that Windows 10 and 11 already have. |
| **Mac** | Download `ChemFig Studio_x.y.z_universal.dmg`, open it, and drag the app to Applications. The app isn't signed by Apple yet, so the first launch is blocked. Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**. You only do this once. |
| **Any computer** | Download `chemfig-studio.html` and double-click it. It opens in Chrome, Edge, Safari or Firefox, including on Chromebooks, with nothing to install. The file carries a privacy lock that stops it from sending or loading anything. |

All three are the same app with the same figures.

## 2. A two-minute tour

- **Tabs across the top** group the figure types: Equations & tables, Acids & equilibrium, Kinetics & energy, States & solutions, Atoms, Particles, Molecules, Solids, Electrochemistry and Lab setups.
- **Chips under the tabs** pick the figure within a tab.
- **The left panel** holds every setting for that figure, in labeled groups, with the style settings below them. Each figure has a short note at the top explaining what it computes.
- **The preview** updates as you type.
- **Drag any label** in the preview to move it. **Reset labels** puts them back.
- **Computed values**, under the preview, lists every number the figure used, such as the pH at equivalence, E°cell or the limiting reactant. Check these before a test goes out.
- **Reset figure** returns that figure to its starting settings. Your other figures keep theirs.

The app remembers your settings between sessions.

## 3. Saving figures

| Button | What you get |
|---|---|
| **Save SVG** | A vector image that stays sharp at any size. Word, PowerPoint, Google Docs and Google Slides all accept SVG. This is the best choice for printed tests. |
| **Save PNG** | A picture at 150, 300 or 600 dpi (pick next to the button). Use 300 dpi for print and 150 for slides. Tick the transparent background option in the style settings if you want one. |
| **Copy image** | Copies the figure so you can paste it straight into a document. |
| **Copy SVG code** | Copies the SVG markup, for web pages or editing in Inkscape or Illustrator. |
| **Save figure file / Open figure file** | Saves a `.chemfig` file with every setting, so you can reopen the figure next year and change it. |

## 4. Style

These settings apply to every figure type:

- **Size:** test question (5 × 3.25 in), handout full width (6.5 × 4 in), slide (10 × 5.63 in), square, or any custom size. Text and lines keep their real point sizes, so a figure saved at test size prints at exactly that size.
- **Font and font size:** any font on your computer. Arial is the default because it prints cleanly.
- **Line weight**, **curve color** and **gridlines** for graphs.
- **Color, grayscale or black and white.** Black and white swaps colors for patterns (dots, hatching, crosshatching) and dashed lines, so figures still work on a black-and-white copier.
- **Title:** automatic, your own text, or none.

## 5. Test versions and answer keys

Open **Test versions** under the preview.

1. Choose how many forms you need (2 to 8) and click **Generate versions**.
2. Each form gets a different but equivalent figure. For example: new concentrations for a titration, a new molecule for a Lewis structure, shuffled acids for a ranking question, a new buret reading, or different metals for a galvanic cell. What changes is listed in the options beside the forms.
3. Each form card shows its own answer key. **Copy answer key** copies every form's key at once.
4. **Download all** (or **Save all to a folder** in the desktop app) saves every form as SVG and PNG, plus `answer-key.txt`.
5. **New random set** draws new values. The **seed** number lets you get the same set again later.

Your style, size and label positions carry over to every form.

## 6. The figure types

Each entry names what you can control. Pictures are in [`docs/gallery`](gallery/).

### Equations and tables
- **Equations** ([picture](gallery/equation.png)): type any equation in mhchem form, such as `2H2(g) + O2(g) -> 2H2O(l)`. You get states, charges, conditions over the arrow, equilibrium arrows, K expressions and crossed-out spectator ions. About 30 common AP reactions are there to start from.
- **Data tables** ([picture](gallery/table.png)): paste from Excel or Google Sheets. CH3COOH becomes CH₃COOH automatically.
- **Initial rates tables** ([picture](gallery/ratetable.png)): rows are computed from the rate law you set, so every experiment is consistent.

### Acids and equilibrium
- **Titration curves** ([picture](gallery/titration.png)): strong, weak and polyprotic acids and bases, computed exactly. Equivalence and half-equivalence points, buffer region and indicator range.
- **Species vs pH** ([picture](gallery/species.png)), **equilibrium over time** with Le Chatelier changes ([picture](gallery/lechatelier.png)), and **ΔG vs T** ([picture](gallery/gibbs.png)).

### Kinetics and energy
- **Kinetics plots** ([picture](gallery/kinetics.png)): [A], ln[A] and 1/[A] vs time for zero, first and second order.
- **Energy diagrams** ([picture](gallery/energy.png)): any number of steps, catalyzed path, Ea and ΔH arrows.
- **Maxwell–Boltzmann** ([picture](gallery/maxwell-boltzmann.png)), **heating curves** ([picture](gallery/heating.png)) and **calorimetry curves** ([picture](gallery/calorimetry.png)).

### States and solutions
- **Phase diagrams** ([picture](gallery/phase.png)), **vapor pressure** ([picture](gallery/vapor.png)), **solubility curves** ([picture](gallery/solubility.png)), **Beer's law** ([picture](gallery/beer.png)) and **absorbance spectra** ([picture](gallery/spectrum.png)).

### Atoms
- **Photoelectron spectra** ([picture](gallery/pes.png)), **mass spectra** ([picture](gallery/massspec.png)) and **ionization energies** ([picture](gallery/ionization.png)).
- **Orbital diagrams** ([picture](gallery/orbital.png)): type an element or ion such as `Fe`, `Fe3+` or `O2-`, or several separated by commas. Show boxes with the configuration, boxes alone, boxes on an energy scale, or the configuration alone, in full or noble gas shorthand. Cations lose 4s electrons before 3d. Cr, Cu, Mo and Ag use their real configurations unless you choose "aufbau order only". For quizzes, leave the boxes empty, hide the identity, or plant one Hund, Pauli or aufbau mistake ([picture](gallery/orbital-error.png)); the key names it.
- **Line spectra** ([picture](gallery/line-spectra.png)): reference emission or absorption spectra for H, He, Li, Na, Hg, Ne and Cd, and an unknown made from the elements you list. Letters can stand in for the element names. A single hydrogen spectrum labels each line, and the key gives the Balmer transitions.
- **Bohr models** ([picture](gallery/bohr.png)): type atoms or ions such as `C, Na+, Cl-37-`. The nucleus shows protons and neutrons, the caption can be the nuclide symbol, and empty shells let students add the electrons.
- **Isotope notation** ([picture](gallery/isotopes.png)): type nuclides such as `C-14, Cl-37 -, Fe-56 3+`. The table leaves out the symbol or the counts on each row for students to fill in; the key has every value.
- **Half-life and decay** ([picture](gallery/decay.png)): pick an isotope (C-14, I-131, Co-60 and more) or type a half-life. Dashed lines mark each half-life, and the ln plot gives a straight line with slope −k.

### Particles
- **Particle boxes** ([picture](gallery/particle-boxes.png)): type the contents of each box, such as `A: 4 H2O(l), 2 CO2`. Solids pack, liquids settle and gases spread out.
- **Reaction particles** ([picture](gallery/reaction-particles.png)): before and after boxes for any balanced equation, with the limiting reactant worked out.
- **Precipitation beakers** ([picture](gallery/precipitation.png)) and **hydrated ions** ([picture](gallery/hydration.png)).

### Molecules
- **Lewis structures** ([picture](gallery/lewis.png)): about 95 molecules and ions. Shows every resonance structure, with circled formal charges and brackets for ions. Choose "smallest formal charges" or "octet rule only". Incomplete versions leave out lone pairs or the skeleton's multiple bonds for students to finish. Type several keys, such as `h2o, nh3, ch4`, for a row. **Find the mistake** ([picture](gallery/lewis-error.png)) plants a missing or extra lone pair, a wrong bond or a lone pair on hydrogen, in every structure or in just one of a row; formal charges are hidden so they don't give it away, and the key says what is wrong.
- **VSEPR shapes** ([picture](gallery/vsepr.png)): wedge and dash drawings, lone pairs as lobes or dots, bond angles, bond dipoles, the net dipole and partial charges.
- **Intermolecular forces** ([picture](gallery/imf.png)): two particles, a hydrogen-bonded cluster or chain, or a row of pairs to compare (type `h2o/h2o, hcl/hcl, na+/h2o, ar/ar`). The caption can name the force or show only the particles, for a quiz.
- **Acid strength and structure** ([picture](gallery/acid-strength.png)): hypohalous acids, chlorine oxyacids, chloroacetic acids or hydrogen halides, with electron-withdrawing arrows, Ka or pKa and a trend arrow. Shuffle the order for "rank these acids".
- **Organic molecules** ([picture](gallery/organic.png)): about 45 AP-level compounds, or type SMILES such as `CC(=O)OC`. Structural, condensed or skeletal formulas, or all three side by side, with functional groups boxed and named. With all three, you can leave one view blank for students to draw.
- **Bond energy curves** ([picture](gallery/bond-energy.png)): potential energy vs internuclear distance for H2, HF, HCl, HBr, HI, F2, Cl2, Br2, I2, N2 and O2, built from real bond energies, bond lengths and force constants. Mark the bond length and bond energy, draw the atoms at three distances, label repulsion and attraction, or compare several curves with letters.

### Solids
- **Types of solids** ([picture](gallery/solids.png)): ionic lattices (flat or 3D), metals in a sea of electrons, substitutional and interstitial alloys, diamond, graphite, SiO₂, molecular solids and hydrates. Use several panels with letter captions for "which is which".

### Electrochemistry
- **Galvanic cells** ([picture](gallery/galvanic.png)): pick any two half-cells. The app chooses the anode from E°, so the electron flow, the signs and the salt-bridge ions always agree. The answer key gives E°cell, ΔG°, K, the Nernst voltage at your concentrations, and the cell notation.
- **Electrolytic cells** ([picture](gallery/electrolysis.png)): molten salts, aqueous salts and electroplating, with bubbles and plating at the right electrodes. Set a current and time to get the mass plated in the key.

### Lab setups
- **Reading instruments** ([picture](gallery/reading.png)): type `buret:23.46`, `cyl10:7.35`, `therm:24.6` and so on. The meniscus is drawn at the exact value. A pair like `buret:1.25:Initial, buret:23.46:Final` puts the volume delivered in the key. Also `syringe:47.3` (gas syringe), `ruler:6.43`, `phmeter:4.37`, `balance:12.346`, and `displace:22.0:31.5` for water displacement before and after an object goes in ([picture](gallery/reading-more.png)). Test versions draw new random readings.
- **Chromatography** ([picture](gallery/chromatography.png)): type lanes such as `Red: 0.72; Blue: 0.35; Mix: 0.35, 0.72`. Paper or TLC, with a ruler that starts at the baseline, the solvent front, and an optional developing chamber. Spots land on the nearest millimeter so students can measure them. The key gives each Rf and which standards are in each mixture.
- **Lab setups** ([titration](gallery/lab-titration.png), [distillation](gallery/lab-distillation.png), [gas over water](gallery/lab-gas.png)): titration, coffee-cup calorimeter, filtration, distillation, gas collection over water, heating a hydrate in a crucible, and a glassware lineup. Labels can be names or letters.

## 7. Tips for test questions

- **Hide the answer, keep it in the key.** Most figures can hide names, values or captions ("for a quiz") while the answer key still carries them.
- **Letters instead of names** work for lab equipment, types of solids and phase diagram regions.
- **Make the figure at the size you'll print.** Then the text in the figure matches the text of your test.
- **Use black and white** for anything that goes through the copier.
- **Check Computed values** before printing. The constants are standard textbook values, and textbooks differ slightly on a few of them.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Windows says "Windows protected your PC" | Click **More info**, then **Run anyway**. This shows up because the app isn't code-signed yet. |
| The Mac app "can't be opened" | Use **System Settings → Privacy & Security → Open Anyway**. If that option doesn't appear, use `chemfig-studio.html` instead. |
| Copy image does nothing | Some browsers block clipboard access from a local file. Use **Save PNG** or **Save SVG** instead. |
| A label overlaps something | Drag it. Every label can move, and **Reset labels** puts them back. |
| Equations show raw text for a moment | The equation typesetter is still loading. It takes a second the first time. |

## 9. Privacy, AI and license

ChemFig Studio never connects to the internet. The single-file version carries a lock that blocks any network request, and the desktop app has no network code. It collects nothing.

It contains no AI. It makes figures and does not collect or mark student work. If you ever use AI with student work, the AI should only write a report. A human teacher audits that report and decides every grade and mark.

ChemFig Studio is by Andrew Irvine and is licensed under the PolyForm Noncommercial License 1.0.0. Teachers, schools, districts, nonprofits and students may use, share and adapt it for free, with credit. No selling or other commercial use. MathJax is included under the Apache 2.0 license (see `NOTICE`).

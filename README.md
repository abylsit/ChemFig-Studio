> Бұл — ChemFig Studio қолданбасының қазақ және орыс тілдеріндегі нұсқасы. Это версия ChemFig Studio на русском и казахском языках: **https://abylsit.github.io/ChemFig-Studio/**
>
> Modified version of [ChemFig Studio](https://github.com/redoxkiln/ChemFig-Studio) by Andrew Irvine, with Russian and Kazakh added, under the same noncommercial licenses. Changes: language switch, translations, layout adjustments, and the exponent of K in the electrochemical cell answer key.

For teachers. Personal project. Not affiliated with or endorsed by any school.

# ChemFig Studio

Publication-quality chemistry figures for tests, slide decks and handouts. You design the figure, ChemFig Studio computes it from the real chemistry, draws it cleanly and saves it as an image. No screenshots, no LaTeX, no AI, no internet.

Everything here is original work, built from the science up. AP Chemistry is the benchmark for what it covers.

## Three ways to run it

| | How | Notes |
|---|---|---|
| **Windows app** | Run `ChemFig-Studio_x.y.z_x64-setup.exe` from the Releases page | Installs for your account only, no admin rights needed. Works fully offline. Until the app is code-signed, Windows shows "Windows protected your PC": click **More info**, then **Run anyway**. |
| **Mac app** | Open `ChemFig-Studio_x.y.z_universal.dmg` and drag the app to Applications | Not signed by Apple yet, so macOS blocks the first launch. Open **System Settings → Privacy & Security** and choose **Open Anyway**. If that option doesn't appear, use the single file below instead. |
| **Single file** | Double-click `dist/chemfig-studio.html` | Opens in Chrome, Edge, Safari or Firefox on any computer, including Chromebooks. Nothing to install. The file carries a lock that stops it from sending or loading anything. |

## What it makes (version 1.1)

New in 1.1: orbital diagrams, line spectra, bond energy curves, chromatography, half-life graphs, Bohr models, isotope notation, "find the mistake" Lewis structures, five more lab readings, and a blank-view quiz for organic formulas.

| Figure | What you control |
|---|---|
| **Equations** | Any equation in mhchem form, such as `Ba^2+(aq) + SO4^2-(aq) -> BaSO4(s)`, set to LaTeX quality and saved as an image. Arrows, states, charges, conditions over arrows, K expressions, crossed-out spectator ions, and around 30 common AP reactions to start from. |
| **Data tables** | Paste from Excel or Google Sheets. Journal-style rules or full grid, automatic subscripts (CH3COOH becomes CH₃COOH), superscripts, scientific notation. |
| **Titration curves** | Strong, weak, diprotic and triprotic acids, weak and strong bases. Exact pH from the full charge balance. Equivalence and half-equivalence points, buffer region, indicator range. |
| **Heating and cooling curves** | Any substance and mass, time or heat on the x-axis, phase labels, lettered segments, qualitative mode with no numbers. |
| **Photoelectron spectra** | Elements 1 to 21, AP-style reversed axis with breaks (or log scale), subshell labels, electron counts, binding energies. |
| **Initial rates tables** | Rows computed from the rate law you set, so every experiment is consistent. |
| **Kinetics plots** | Zero, first and second order: [A], ln[A] and 1/[A] vs time, side by side or alone, with half-lives, slopes and data scatter. |
| **Energy diagrams** | One or more steps, intermediates, transition states, a catalyzed path, Ea and ΔH arrows. |
| **Maxwell–Boltzmann** | Speed or kinetic energy distributions for any gases and temperatures, characteristic speeds, the fraction above Ea shaded. |
| **Calorimetry curves** | Temperature vs time with the extrapolation back to mixing, ΔT, and q and ΔH in the answer key. |
| **Species vs pH** | Fraction of each form of a mono-, di- or triprotic acid, pKa lines, the percentages at any pH. |
| **Equilibrium over time** | Concentration vs time from the rate laws, with species added or removed, volume changes and temperature changes (Le Chatelier). |
| **ΔG vs T** | ΔG° = ΔH° − TΔS° lines, the crossover temperature, all four sign combinations. |
| **Phase diagrams** | AP-style schematic diagrams for water, carbon dioxide or your own values, with triple and critical points, the 1 atm line and normal transition points, or letters for questions. |
| **Vapor pressure** | Curves from measured data for common liquids, or ln P vs 1/T straight lines. |
| **Solubility curves** | Twelve common salts and gases, a printed-chart grid, a point to classify as saturated, unsaturated or supersaturated. |
| **Beer's law** | Calibration line from standards with scatter, best-fit equation, R², and an unknown read off the line. |
| **Absorbance spectra** | Food dyes, permanganate, copper(II) sulfate or your own peaks, λmax, a visible color strip. |
| **Mass spectra** | Isotope patterns for 24 elements, diatomic molecules such as Cl₂ and Br₂, the average atomic mass in the key. |
| **Ionization energy** | Successive energies with the big jump highlighted, or first ionization energy across elements 1 to 36. |
| **Orbital diagrams** | Box-and-arrow diagrams and electron configurations for any element or ion to Z = 56 (Fe3+, O2-), full or noble gas shorthand, the Cr and Cu exceptions, boxes on an energy scale, empty boxes for students, and a planted Hund, Pauli or aufbau error to find. |
| **Line spectra** | Emission or absorption spectra for H, He, Li, Na, Hg, Ne and Cd from tabulated lines, plus an unknown mixture to identify. Balmer transitions and photon energy in the key. |
| **Bohr models** | Shells with electrons for any atom or ion, protons and neutrons in the nucleus, nuclide symbol captions, or empty shells to fill in. |
| **Isotope notation** | Nuclide symbols with mass number, atomic number and charge, and a protons, neutrons and electrons table with blanks on each row. |
| **Half-life and decay** | Decay curves for common isotopes or any half-life, dashed lines at each half-life, ln plots, data points. |
| **Particle boxes** | Any particles in any boxes: phases, elements, compounds and mixtures, gas mixtures, strong and weak acids, buffers, Q vs K. Solids pack, liquids settle, gases spread out. Captions can name each box as an element, compound or mixture. |
| **Reaction particles** | Before and after boxes for any balanced equation, with the limiting reactant and leftovers worked out, or an empty after box for students. |
| **Precipitation beakers** | The AP-style picture: two solutions, then the mixture with the solid at the bottom and the spectator and excess ions left in solution. Uses the solubility rules and gives the net ionic equation in the key. |
| **Hydrated ions** | Water molecules around cations and anions with the correct orientation, ion–dipole lines and partial charges. |
| **Lewis structures** | About 95 molecules and ions, found by a search that keeps the smallest formal charges (or octets only). All resonance structures, circled formal charges, brackets for ions, incomplete versions with lone pairs or multiple bonds left out for students, or a planted mistake to find. |
| **VSEPR shapes** | Wedge and dash drawings for every AP shape, lone pairs as lobes or dots, electron-domain geometry beside the shape, bond angles, bond dipole arrows, the net dipole and partial charges. |
| **Intermolecular forces** | Hydrogen bonds from H to a lone pair, dipole–dipole, ion–dipole, dipole–induced dipole and London dispersion between real structures. Hydrogen-bonded clusters and chains, or a row of pairs to compare. |
| **Acid strength and structure** | Hypohalous acids, chlorine oxyacids, chloroacetic acids, hydrogen halides drawn to scale, with electron-withdrawing arrows, Ka or pKa, and a trend arrow. Shuffle for "rank these acids". |
| **Organic molecules** | About 45 AP-level compounds or any SMILES, as structural, condensed or skeletal formulas (or all three, with one left blank for students to draw), with functional groups boxed and named. |
| **Bond energy curves** | Potential energy vs internuclear distance for 11 diatomic molecules from real bond energies, bond lengths and force constants. Bond length and bond energy marked, atoms drawn at three distances, several curves with letters for "which is which". |
| **Types of solids** | Ionic lattices (flat or 3D), metals in a sea of electrons, substitutional and interstitial alloys, diamond, graphite, SiO₂, molecular solids and hydrates, alone or as lettered panels for "which is which". |
| **Electrochemical cells** | Galvanic cells from 19 half-cells with the anode chosen from E°, salt bridge ion flow, electron flow, voltmeter or bulb, cell notation, E°cell, ΔG°, K and the Nernst voltage in the key. Electrolytic cells for molten and aqueous salts and electroplating, with bubbles and plating at the right electrodes and the mass plated for any current and time. |
| **Reading instruments** | Close-ups of a buret, graduated cylinders and thermometers with the meniscus at any value, plus a gas syringe, a ruler, water displacement, a digital pH meter and a balance. Initial and final buret readings give the volume delivered in the key; random readings on each form. |
| **Chromatography** | Paper or TLC plates with standards and mixtures, a ruler to measure from, baseline and solvent front, Rf values in the key and which standards each mixture contains. |
| **Lab setups** | Titration, coffee-cup calorimeter, gravity filtration, simple distillation, collecting a gas over water, heating a hydrate in a crucible, and a glassware lineup, labeled with names or letters. |

Every figure can:

- save as **SVG** (sharp at any size; Word, PowerPoint and Google accept it) or **PNG** at 150, 300 or 600 dpi, or copy straight to the clipboard;
- use preset sizes (test question, handout, slide) or any size, your font, font size, line weight, and color, grayscale or black and white;
- have any label dragged to a new spot;
- hide identities or swap values for letters, for questions;
- make **test versions**: Forms A to H with different but equivalent values, each with its own answer key, saved together in one go;
- be saved as a `.chemfig` file and reopened later, fully editable.

The [user guide](docs/USER-GUIDE.md) walks through every feature, and [`docs/gallery`](docs/gallery/) has a picture of every figure type.

| | | |
|---|---|---|
| ![Titration curve](docs/gallery/titration.png) | ![Lewis structures with resonance](docs/gallery/lewis.png) | ![Galvanic cell](docs/gallery/galvanic.png) |
| ![Precipitation beakers](docs/gallery/precipitation.png) | ![Phase diagram](docs/gallery/phase.png) | ![Lab setup for a titration](docs/gallery/lab-titration.png) |

## Building it yourself

You need Python 3. Run `python build.py`: it puts the source in `src/` and MathJax together into `dist/chemfig-studio.html` (and the desktop app's page). Checks: `node tests/check-science.js`, and `node tests/check-browser.js` after `npm install` (needs Chrome).

The installers are built on GitHub: open the **Actions** tab, choose **Build installers**, then **Run workflow**. The Windows and Mac installers appear under the finished run. Tick **Publish a release** to also make a release named after the `VERSION` file, with the installers and the single file attached. `python build.py` keeps the desktop app's version number in step with `VERSION`. To refresh the gallery, run `node tests/make-gallery.js`. To build the desktop app on your own Windows PC instead, install Rust and Node.js, then run `python build.py` and `npx tauri build`.

## A note on AI and grading

ChemFig Studio makes figures. It does not collect or mark student work, and it contains no AI. If you ever use AI with student work, the AI should only write a report. A human teacher audits that report and decides every grade and mark.

## Limits

These are computed models. Constants are standard textbook values, and textbooks differ slightly on some of them. The "Computed values" panel under each figure lists every number used, so you can check them before a test goes out.

## License

Software (code and apps) is under the PolyForm Noncommercial License 1.0.0. Written materials (guides, worksheets, prompts, docs) are under CC BY-NC-SA 4.0. See LICENSE, LICENSE-CC-BY-NC-SA-4.0.txt and NOTICE at the top of the repository. Teachers, schools (public or private), districts, nonprofits and students may use, share and adapt all of it for free, with credit to Andrew Irvine. No selling and no paywalls. If you have a use that doesn't fit, open an issue and ask. This covers only Andrew Irvine's own work: bundled third-party software keeps its own license (see NOTICE).

"""Build ChemFig Studio into single self-contained HTML files.

python build.py  ->  dist/chemfig-studio.html  (offline file with the privacy lock)
                     dist/app/index.html       (frontend for the desktop app)
                     dist/web/index.html       (online copy, no lock)
"""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
JS = ['src/i18n.js', 'src/lang/ru.js', 'src/lang/kk.js', 'src/core.js', 'src/controls.js', 'src/particles.js', 'src/molecules.js', 'src/elements.js', 'src/figures/equation.js', 'src/figures/table.js',
      'src/figures/titration.js', 'src/figures/heating.js', 'src/figures/pes.js', 'src/figures/kinetics.js', 'src/figures/energy.js', 'src/figures/mb.js', 'src/figures/phase.js', 'src/figures/beer.js', 'src/figures/solubility.js', 'src/figures/equil.js', 'src/figures/periodic.js', 'src/figures/calor.js', 'src/figures/pbox.js', 'src/figures/precip.js', 'src/figures/lewis.js', 'src/figures/imf.js', 'src/figures/acid.js', 'src/figures/organic.js', 'src/figures/solids.js', 'src/figures/electrochem.js', 'src/figures/reading.js', 'src/figures/lab.js', 'src/figures/orbital.js', 'src/figures/linespec.js', 'src/figures/bondpe.js', 'src/figures/chroma.js', 'src/figures/decay.js', 'src/figures/atoms.js', 'src/ui.js']
LOCK = ('<!-- Privacy lock: this page cannot load or send anything over the internet. -->\n'
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; '
        'style-src \'unsafe-inline\'; img-src data: blob:{extra}">')


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as fh:
        return fh.read()


def safe_script(s):
    # an inline script must never contain a closing script tag
    return s.replace('</script', '<\\/script')


def build():
    version = read('VERSION').strip()
    # keep the desktop app's version in step with VERSION
    for cfg, pat, rep in (('src-tauri/tauri.conf.json', r'"version": "[^"]*"', '"version": "%s"'), ('src-tauri/Cargo.toml', r'(?m)^version = "[^"]*"', 'version = "%s"')):
        path = os.path.join(ROOT, cfg)
        if os.path.exists(path):
            txt = open(path, encoding='utf-8').read()
            new = re.sub(pat, rep % version, txt, count=1)
            if new != txt:
                open(path, 'w', encoding='utf-8', newline='\n').write(new)
    shell = read('src/shell.html')
    js = '\n'.join(read(p) for p in JS)
    mathjax = read('vendor/mathjax-tex-svg-full.js')
    base = (shell.replace('@CSS@', read('src/style.css'))
                 .replace('@VERSION@', version)
                 .replace('@JS@', safe_script(js)))
    # MathJax goes in last, with a plain replace so nothing in it is treated as a pattern
    outs = {
        'dist/chemfig-studio.html': LOCK.format(extra=''),
        'dist/app/index.html': LOCK.format(extra='; connect-src ipc: http://ipc.localhost'),
        'dist/web/index.html': '',
        # the online copy served by GitHub Pages from the docs folder (same privacy lock as the single file)
        'docs/index.html': LOCK.format(extra=''),
    }
    for path, csp in outs.items():
        html = base.replace('@CSP@', csp)
        i = html.index('@MATHJAX@')
        html = html[:i] + safe_script(mathjax) + html[i + len('@MATHJAX@'):]
        full = os.path.join(ROOT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(html)
        print(f'{path}  {len(html) // 1024} KB')


if __name__ == '__main__':
    build()

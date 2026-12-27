"""Make self-running browser check pages, one per suite. Synthetic data only.

Each page is the app plus one test suite. Open it in any browser and wait for the PASS or FAIL
line. No automation driver is needed. Never use these pages with real reports.

    python3 scripts/selftest.py <new-or-empty-folder> [layouts checks units ui hostile]
"""
from pathlib import Path
import base64
import json
import sys
import re
from build import assemble, seal

SUITES = {'layouts': ['layout-regressions.js'], 'checks': ['checks.js'], 'units': ['unit-fidelity.js'],
          'ui': ['gate-checks.js', 'interactions.js'], 'hostile': ['hostile-input.js']}
tests = Path(__file__).resolve().parents[1] / 'tests'
read = lambda name: (tests / name).read_text(encoding='utf-8')

REPORT = r"""
__suite.then(raw=>{const rep=JSON.parse(raw);show(rep.results,rep.notes)}).catch(e=>show([{name:'suite ran to the end',ok:false,info:String(e&&e.message||e)}],[]));
function show(results,notes){
 const failed=results.filter(r=>!r.ok),passed=results.length-failed.length,verdict=failed.length||!results.length?'FAIL':'PASS';
 const mode=document.querySelector('#still')&&!document.querySelector('#still').hidden?'2D':'3D';
 const lines=[verdict+' · '+passed+' of '+results.length+' checks · '+__name+' · '+mode+' · '+innerWidth+'px'];
 for(const f of failed)lines.push('FAILED: '+f.name+(f.info?' -> '+f.info:''));
 for(const n of notes)lines.push('note: '+n);
 lines.push(results.filter(r=>r.ok).map(r=>r.name).join(' | '));
 const modal=document.querySelector('#modal');if(modal&&modal.open)modal.close();
 const o=document.createElement('pre');o.id='testResult';
 o.style.cssText='position:fixed;inset:0;z-index:10000;margin:0;white-space:pre-wrap;overflow:auto;background:#081829;color:white;padding:18px;font:16px/1.7 monospace';
 o.textContent=lines.join('\n');document.body.append(o);document.title=verdict+' '+__name;
}
"""


def page(name):
    fixtures = {f.name: base64.b64encode(f.read_bytes()).decode('ascii') for f in sorted((tests / 'fixtures').iterdir()) if f.suffix in ('.pdf', '.png')}
    files = SUITES[name]
    # The test script removes its own element first, so its text is not counted as page text.
    code = ('document.currentScript.remove();const __name=' + json.dumps(name) + ';globalThis.__fixtures=' + json.dumps(fixtures) + ';\n' + read('corpus.js') + '\n;'
            + '\n;'.join(read(f) for f in files[:-1]) + '\n;const __suite=\n' + read(files[-1]) + '\n;' + REPORT)
    # A closing script tag inside test text is escaped the same way build.py escapes app code.
    code = re.sub('</script', r'<\\/script', code, flags=re.I)
    return seal(assemble().replace('</body>\n<!--', '<script>\n' + code + '\n</script></body>\n<!--', 1))


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or list(SUITES):
        target = folder / ('AtlasSelfTest-' + name + '.html')
        text = page(name)
        with target.open('x', encoding='utf-8') as handle:  # never replaces an existing page
            handle.write(text)
        print(target.name, target.stat().st_size, 'bytes')

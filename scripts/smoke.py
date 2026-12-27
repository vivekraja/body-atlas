"""Generate a separate local smoke-test page. Never use the test page with real reports."""
from pathlib import Path
import base64
import sys
import json
from build import assemble, seal

cases = Path(__file__).resolve().parents[1] / 'tests'
assets = {f: base64.b64encode((cases/f).read_bytes()).decode('ascii') for f in ('synthetic.pdf','scan.pdf','synthetic.jpg','layout.pdf','qualifier.pdf','trends.pdf')}
script = '<script>\nconst testFixtures=' + json.dumps(assets) + ';\n' + (cases/'browser.js').read_text(encoding='utf-8') + '\n</script>'
page = assemble().replace('</body>\n<!--',script + '</body>\n<!--',1)
if '--flat' in sys.argv:
    page = page.replace('<script>', '<script>const get=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(k,...a){return k==="webgl2"?null:get.apply(this,[k,...a])}</script><script>',1)
name = 'AtlasTestFlat.html' if '--flat' in sys.argv else 'AtlasTest.html'
Path(name).write_text(seal(page),encoding='utf-8')
print('Open',name,'in a current browser. The synthetic tests will run automatically.')


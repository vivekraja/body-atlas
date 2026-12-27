"""Build a network-free, empty Body Atlas HTML using Python 3.9+ and bundled assets."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def read(name):
    return (ASSETS / name).read_text(encoding='utf-8')


def seal(page):
    """Allow only the scripts present in the page, by hash. Inline event handlers stay blocked."""
    hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(code.encode('utf-8')).digest()).decode('ascii') + "'"
                      for code in re.findall(r'<script>(.*?)</script>', page, flags=re.S))
    sealed, count = re.subn(r"script-src [^;\"]*", lambda _: 'script-src ' + hashes, page, count=1)
    if count != 1 or not hashes:
        raise ValueError("Review shell or content policy before building")
    return sealed


def assemble():
    html = read('shell.html')
    css = read('base.css') + '\n' + read('reader.css')
    for font in ('inter', 'plex'):
        css = css.replace(font.upper() + '_URL', base64.b64encode((ASSETS / (font + '.woff2')).read_bytes()).decode('ascii'))
    stills = json.loads(read('stills.json'))
    if len(stills) != 12 or not all(s.startswith('data:image/png;base64,') for s in stills.values()):
        raise ValueError("Missing illustration")
    scene = ['(()=>{const {T,mergeGeometries}=Atlas3D;', 'const fallbackImages='+json.dumps(stills)+';']
    for f in ('tween','skin','bones','flow','organs','icons','scene'):
        scene.append(read(f+'.js'))
    scene.append('globalThis.AtlasScene={makeScene,icon};})();')
    scripts = [read('graphics.js'), '\n'.join(scene),read('document-bundle.js'),read('parser.js'),read('guide.js'),read('reader.js'),read('intake.js')]
    def script(code):
        return '<script>\n' + re.sub('</script',r'<\\/script',code,flags=re.I) + '\n</script>'
    if "connect-src 'none'" not in html or html.count('<!--SCRIPTS-->') != 1 or html.count('/*STYLES*/') != 1:
        raise ValueError("Review shell or content policy before building")
    body = html.replace('/*STYLES*/', css).replace('<!--SCRIPTS-->', '\n'.join(map(script,scripts)))
    notices = '\n'.join(read(f) for f in ('notices.txt','document-license.txt'))
    return seal(body.replace('</body></html>', '</body>\n<!--\n'+ notices.replace('--','–') + '\n-->\n</html>'))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('destination', nargs='?', type=Path, default=Path('BodyAtlas.html'))
    cli.add_argument('--replace', action='store_true', help='Replace only your own previous generated output')
    args = cli.parse_args()
    path = args.destination
    if path.suffix.lower() != '.html' or path.is_symlink() or ASSETS in path.resolve().parents:
        cli.error("Use a fresh .html destination outside assets")
    payload = assemble().encode('utf-8')
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open('wb' if args.replace else 'xb') as handle:
        handle.write(payload)
    print(path.name, len(payload), 'bytes', hashlib.sha256(payload).hexdigest())


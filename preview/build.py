"""Create a portable, offline comparison from the current home pages."""
from base64 import b64encode
from pathlib import Path
from sys import argv

source = Path(__file__).resolve().parent
root = source.parent
font = b64encode((root / "fonts/geist.woff2").read_bytes()).decode()
styles = (root / "style.css").read_text().replace("fonts/geist.woff2", "data:font/woff2;base64," + font)
styles += (source / "compare.css").read_text()
html = f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Arthur Berquó · Portfolio preview</title>
<style>{styles}</style></head><body>
<aside id="directions" aria-label="Layout">
<button value="ac">A+C<span> · Studio + Executive</span></button>
<button value="a">A<span> · Engineering Studio</span></button>
<button value="b">B<span> · Interactive Developer</span></button>
<button value="c">C<span> · Executive Engineer</span></button>
</aside><div id="portfolio"></div>"""
for lang, path in [('en', 'index.html'), ('pt', 'pt/index.html')]:
    body = (root / path).read_text().split('<body>')[1].split('</body>')[0]
    html += f'<template id="home-{lang}">{body}</template>'
html += '<!-- ' + (root / 'fonts/OFL.txt').read_text() + ' -->'
html += '<script>'  + (source / 'compare.js').read_text() + '</script></body></html>'
Path(argv[1]).write_text(html)

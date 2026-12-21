from pathlib import Path

src = Path('src')
html = (src/'layout.html').read_text(encoding='utf-8')
for name in ('operations','ui','planning','management'):
    html = html.replace('/*'+name.upper()+'*/', (src/(name+'.js')).read_text(encoding='utf-8'))
Path('index.html').write_text(html,encoding='utf-8')

# Dibuja los iconos de la app con el mismo logo. python3 tools/iconos.py
import re,os
from playwright.sync_api import sync_playwright
D=os.path.dirname(__file__)+'/../'; logo=re.search(r"LOGO = '(.*?)';",open(D+'app.js').read()).group(1)
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,t,esc in [('apple-touch-icon',180,.8),('icon-192',192,.8),('icon-512',512,.8),('icon-512-maskable',512,.62),('favicon-32',32,1)]:
        pg=b.new_page(viewport={'width':t,'height':t}); r=0 if n in('apple-touch-icon','icon-512-maskable') else 22
        pg.set_content(f"<style>html{{background:transparent}}body{{margin:0;width:{t}px;height:{t}px;display:grid;place-items:center;border-radius:{r}%;background:radial-gradient(circle at 20% 10%,#fff,transparent 60%),radial-gradient(circle at 90% 100%,#cdd6ff,transparent 70%),#eaf0ff}}svg{{width:{esc*100}%;height:{esc*100}%;filter:drop-shadow(0 {t*.02}px {t*.03}px rgba(40,50,120,.28))}}</style>{logo}")
        pg.screenshot(path=D+f'icons/{n}.png',omit_background=True); pg.close()

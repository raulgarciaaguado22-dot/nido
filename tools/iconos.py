# Dibuja los iconos de la app con el mismo logo. python3 tools/iconos.py
import os,subprocess
from playwright.sync_api import sync_playwright
D=os.path.dirname(__file__)+'/../'; logo='<svg viewBox="0 14 200 186">'+subprocess.check_output(['node','-e','process.stdout.write(require("%sdibujo.js").dibNido())'%os.path.abspath(D+'x')[:-1]],text=True)+'</svg>'
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,t,esc in [('apple-touch-icon',180,.86),('icon-192',192,.86),('icon-512',512,.86),('icon-512-maskable',512,.68),('favicon-32',32,1)]:
        pg=b.new_page(viewport={'width':t,'height':t}); r=0 if n in('apple-touch-icon','icon-512-maskable') else 22
        pg.set_content(f"<style>html{{background:transparent}}body{{margin:0;width:{t}px;height:{t}px;display:grid;place-items:center;border-radius:{r}%;background:radial-gradient(circle at 78% 12%,#fff6d8,transparent 34%),linear-gradient(#a9d6ff,#e3e6ff 52%,#ffd6e2)}}svg{{width:{esc*100}%;height:{esc*100}%;filter:drop-shadow(0 {t*.02}px {t*.03}px rgba(40,50,120,.28))}}</style>{logo}")
        pg.screenshot(path=D+f'icons/{n}.png',omit_background=True); pg.close()

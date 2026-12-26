from base import *
import json
IC=json.load(open('/home/claude/avaldiviai/carteles/vec/iconos.json'))
S='''<html><body style="margin:0;background:transparent"><style>@font-face{font-family:A;src:url(http://127.0.0.1:8103/apps/archivo.woff2);font-weight:100 900;font-stretch:62% 125%}</style>
<svg id="l" xmlns="http://www.w3.org/2000/svg" width="1650" height="946" viewBox="0 0 1650 946"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17915a"/><stop offset="1" stop-color="#0a5535"/></linearGradient></defs>
<path d="M190 150h1270q110 0 90 105l-95 480q-20 105-130 105H165q-110 0-90-105L105 255q18-105 85-105z" fill="#fff"/><path d="M205 192h1230q82 0 68 76l-88 450q-15 78-98 78H185q-82 0-68-76L152 268q14-76 53-76z" fill="url(#g)"/>
<path d="M1120 40c190-30 330 30 370 190-190 40-330-20-370-190z" fill="#fff"/><path d="M1150 68c155-16 262 30 300 138-150 20-258-22-300-138z" fill="#ff8a1f"/><path d="M1165 78c100 30 190 70 275 122" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/>
<g font-family="A" font-style="normal" transform="skewX(-9)"><text x="330" y="430" font-size="210" font-weight="800" style="font-stretch:112%" fill="#ffd34d" letter-spacing="-6">Súper</text><text x="312" y="705" font-size="312" font-weight="900" style="font-stretch:118%" fill="#fff" letter-spacing="-16">Lenga</text></g></svg></body></html>'''
with sync_playwright() as p:
    b,c,pg=abrir(p,1650,946,False,scale=1); pg.goto('http://127.0.0.1:8103/apps/vitrina.css'); pg.set_content(S); pg.wait_for_timeout(700); pg.screenshot(path='cap/lenga.png',omit_background=True); b.close()

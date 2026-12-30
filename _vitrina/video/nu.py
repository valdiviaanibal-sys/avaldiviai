"""Capturas y tomas de Etiquetas con el formato oficial (sello y tabla según los manuales del Minsal)."""
import sys,threading,http.server
from playwright.sync_api import sync_playwright
from rec import Rec
from PIL import Image
RP='/home/claude/avaldiviai/'; O=RP+'apps/img/'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=RP,**k)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); PT=sv.server_address[1]; threading.Thread(target=sv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{PT}/probar/etiquetas/app/'
def web(src,n,w): im=Image.open(src).convert('RGB'); im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).save(O+n+'.webp',quality=86,method=6)
def abre(b,**k):
    g=b.new_context(locale='es-CL',color_scheme='light',**k).new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.route('**/puerta.js',lambda r:r.fulfill(body='/**/',content_type='text/javascript')); g.goto(U)
    g.evaluate("()=>{const S=__estado();S.rec[0].env={a:12,h:18};localStorage.setItem('etiquetas_nutricionales_v1',JSON.stringify(S))}"); g.reload(); g.wait_for_timeout(500); g.add_style_tag(content='::-webkit-scrollbar{display:none}'); return g
ir=lambda s,d=0:f"()=>{{const e={s};scrollTo({{top:e.getBoundingClientRect().top+scrollY-{d},behavior:'instant'}})}}"
H=lambda t:f"[...document.querySelectorAll('h3')].find(e=>e.textContent.toUpperCase().includes('{t}'))"
with sync_playwright() as p:
    b=p.chromium.launch(); g=abre(b,viewport={'width':390,'height':844},device_scale_factor=2.77,is_mobile=True,has_touch=True)
    cab=g.evaluate("document.querySelector('header').offsetHeight")+8
    r=Rec(g,'etiquetas'); r.foto(300); r.toca('#r-lista .item >> nth=0',200,foto=False)
    hoja=ir("document.querySelector('#hoja')",cab)
    g.evaluate(ir(H('INGREDIENTES'),cab)); r.foto(300); g.screenshot(path='n3.png')
    g.evaluate(ir(H('SELLOS ·'),cab)); r.foto(300); g.screenshot(path='n2.png')
    g.evaluate(hoja); r.foto(300); g.screenshot(path='n1.png')
    e=g.locator('#e-ing input[data-c]'); e.nth(5).fill('30'); e.nth(4).fill('30'); g.locator('#e-pf').fill('640'); g.locator('#e-np').fill('21'); g.evaluate("document.activeElement.blur()")
    g.evaluate(ir("document.querySelector('#e-ing tr:nth-child(2)')",cab)); r.foto(300); r.toca(e.nth(5),100,foto=False,click=False)
    g.evaluate(ir(H('SELLOS ·'),cab)); r.foto(300); g.screenshot(path='n4.png'); print(g.inner_text('.ocs').replace('\n',' '))
    g.evaluate(hoja); r.foto(300); r.fin()
    for i in(1,2,3,4): web(f'n{i}.png',f'etiquetas-{i}',620)
    g=abre(b,viewport={'width':1500,'height':938}); g.screenshot(path='nw.png'); web('nw.png','etiquetas-w',1500); b.close()
import json
E=json.load(open('toma/etiquetas.json')); h=Image.new('RGB',(300*len(E),640),'white')
for i,e in enumerate(E): h.paste(Image.open(e['img']).resize((290,628)),(i*300,0))
h.save('nh.png')

import sys; sys.path.insert(0,'/home/claude/nutri')
from rec import *
from semilla import estado
from PIL import Image
KEY='etiquetas_nutricionales_v1';U='file:///home/claude/nutri/app.html';O='/home/claude/avaldiviai/apps/img/'
def web(src,n,w): im=Image.open(src).convert('RGB'); im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).save(O+n+'.webp',quality=84,method=6)
CSS='::-webkit-scrollbar{display:none}'
ir=lambda s,d=0:f"()=>{{const e={s};scrollTo(0,e.getBoundingClientRect().top+scrollY-{d})}}"
H=lambda t:f"[...document.querySelectorAll('h3')].find(e=>e.textContent.toUpperCase().includes('{t}'))"
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2.77,is_mobile=True,has_touch=True,locale='es-CL',color_scheme='light');g=c.new_page();g.goto(U);estado(g,KEY);g.add_style_tag(content=CSS)
    cab=g.evaluate("document.querySelector('header').offsetHeight")+10
    r=Rec(g,'etiquetas');r.foto(300);r.toca('#r-lista .item >> nth=0',200,foto=False)
    g.evaluate(ir(H('INGREDIENTES'),cab));r.foto(300)            #1
    g.evaluate(ir(H('SELLOS'),cab));r.foto(300);g.screenshot(path='n2.png')              #2
    g.evaluate(ir("document.querySelector('#hoja')",cab));r.foto(300);g.screenshot(path='n1.png') #3
    g.evaluate(ir(H('INGREDIENTES'),cab));g.wait_for_timeout(200);g.screenshot(path='n3.png')
    f=g.locator('#e-ing input[data-c]').nth(5);f.fill('30');f2=g.locator('#e-ing input[data-c]').nth(4);f2.fill('30');g.evaluate("document.activeElement.blur()");g.evaluate(ir(H('INGREDIENTES'),cab));r.foto(300) #4
    r.toca(g.locator('#e-ing input[data-c]').nth(5),100,foto=False,click=False)
    g.evaluate(ir(H('SELLOS'),cab));r.foto(300);g.screenshot(path='n4.png')               #5
    print(g.evaluate("[...document.querySelectorAll('.card')].map(c=>c.innerText.replace(/\\n/g,' '))"))
    g.evaluate(ir("document.querySelector('#hoja')",cab));r.foto(300) #6
    r.fin()
    for i in(1,2,3,4): web(f'n{i}.png',f'etiquetas-{i}',620)
    c=b.new_context(viewport={'width':1500,'height':938},locale='es-CL',color_scheme='light');g=c.new_page();g.goto(U);estado(g,KEY);g.click('#r-lista .item');g.wait_for_timeout(400);g.screenshot(path='nw.png');web('nw.png','etiquetas-w',1500);b.close()
S=[Image.open(e['img']).resize((290,628)) for e in r.E];h=Image.new('RGB',(300*len(S),628))
for i,s in enumerate(S):h.paste(s,(i*300,0))
h.save('nh.png')

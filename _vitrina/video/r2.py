from base import *
import json,os,sys
IC=json.load(open('/home/claude/avaldiviai/carteles/vec/iconos.json'))
PROD=[ # sku, desc, disp, precio, cat, icon, promo%
['1001','Galletas de avena 160 g',12,690,'Galletas','cookie'],['1002','Galletas de chocolate 150 g',12,790,'Galletas','waffle'],
['1003','Chocolate de leche 100 g',10,1290,'Chocolates','chocolate-bar'],['1004','Caramelos surtidos 400 g',6,1990,'Confites','candy'],
['1005','Papas fritas 180 g',10,1490,'Snacks','french-fries'],['1006','Maní salado 200 g',12,1190,'Snacks','peanuts'],
['1007','Café instantáneo 170 g',6,4990,'Abarrotes','hot-beverage'],['1008','Miel de ulmo 500 g',6,5490,'Abarrotes','honey-pot'],
['1009','Jugo de naranja 1 L',12,1290,'Bebidas','tangerine'],['1010','Agua mineral 1,6 L',6,890,'Bebidas','droplet'],
['1011','Paletas de fruta',24,190,'Confites','lollipop'],['1012','Conserva de duraznos 820 g',12,2190,'Abarrotes','peach']]
def rumbo(p,**k):
    b,c,pg=abrir(p,**k)
    import datetime; pg.clock.set_fixed_time(datetime.datetime(2026,12,22,14,40,tzinfo=datetime.timezone.utc))
    pg.goto('http://127.0.0.1:8101/index.html'); pg.wait_for_timeout(900)
    pg.locator('button:has-text("Mirar con datos de ejemplo")').click(); pg.wait_for_timeout(400)
    pg.evaluate(open('seed.js').read(), {'prod':PROD,'ic':{x[5]:IC[x[5]] for x in PROD}})
    return b,c,pg
def login(pg,u,c):
    pg.reload(); pg.wait_for_timeout(1200)
    pg.get_by_label('Usuario').fill(u); pg.get_by_label('Contraseña',exact=True).fill(c); pg.get_by_role('button',name='Entrar').click(); pg.wait_for_timeout(1200)
    d=pg.get_by_role('button',name='Después')
    if d.count(): d.first.click(); pg.wait_for_timeout(400)

LIMPIA="""()=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){if(/ICB/.test(n.data))n.data=n.data.replace(/ ?ICB/g,'');}
document.querySelectorAll('*').forEach(e=>{if(e.children.length<2&&/^\\W*(Sin respaldo)\\W*$/.test(e.textContent.trim()))e.style.display='none'})}"""
def fotos(pg):
    import base64
    d={x[0]:'data:image/svg+xml;base64,'+base64.b64encode(('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 42 42" width="300" height="300">'+IC[x[5]]+'</svg>').encode()).decode() for x in PROD}
    pg.evaluate("d=>{Object.assign(FP,d)}",d)
def ver(pg,v,n,t=900):
    pg.evaluate("h=>{location.hash='#'+h}",v); pg.wait_for_timeout(t); pg.evaluate(LIMPIA); pg.screenshot(path=f'cap/{n}.png')

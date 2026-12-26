from rec import *
from ag import LOGO, svg
import re
SEED=re.search(r'pg\.evaluate\("""(\(\[logo,ic\]\).*?)""",',open('ag2.py').read(),re.S).group(1)
AHORA=datetime.datetime(2026,12,22,14,40,tzinfo=datetime.timezone.utc)
def car(c):
    c.route('**/carteles/nube.js*',lambda r:r.fulfill(body='',content_type='text/javascript')); c.route('**/carteles/img/logo.png*',lambda r:r.fulfill(path='cap/lenga.png',content_type='image/png'))
    c.route('**/carteles/app.js*',lambda r:r.fulfill(body=open('/home/claude/avaldiviai/carteles/app.js').read().replace('ancho = 560','ancho = 1100'),content_type='text/javascript'))
    c.add_init_script("localStorage.setItem('dibi.v1',%s)"%json.dumps(json.dumps({'t':1,'items':[{'id':f'p{i}','orden':i,'codigo':str(3001+i),'producto':a,'formato':f,'precio':pr,'estilo':e,'desde':'2026-12-20','hasta':'2027-01-05'} for i,(e,a,f,pr) in enumerate([('OFERTA','Papas fritas artesanales','180 g','2 X $ 2.990'),('ASADO','Longaniza de campo','1 kg','$ 5.990'),('MAYORISTA','Aceite de maravilla','1 L','$ 1.890')])],'borrados':{},'formato':'media','medida2':'chico'})))
def rum(p):
    b,c,pg=rumbo(p,scale=3); pg.emulate_media(reduced_motion='reduce'); login(pg,'C89','C89'); fotos(pg); pg.evaluate("location.hash='#inicio'")
    r=Rec(pg,'rumbo',LIMPIA); r.foto(1200); r.toca('#bottom a.fab'); r.toca(pg.get_by_text('Provisiones La Esquina').first,900)
    for _ in range(2): r.toca('[aria-label^="Agregar uno de Café instantáneo"]',1300)
    r.toca(pg.get_by_text('Cerrar pedido').first,1000); r.toca('[data-a=pk-todos]',900)
    pg.locator('[data-a=pago]').first.scroll_into_view_if_needed(); pg.evaluate("scrollBy(0,250)"); r.foto(600); r.toca(pg.locator('[data-a=pago]').first,600)
    if pg.locator('[data-a=confirmar-pedido]').bounding_box()['y']>740: pg.evaluate("scrollBy(0,500)"); r.foto(500)
    r.toca('[data-a=confirmar-pedido]',1800); pg.wait_for_timeout(1500); pg.evaluate("location.hash='#inicio'"); pg.evaluate("scrollTo(0,0)"); r.foto(3500); r.fin(); b.close()
def cat(p):
    b,c,pg=abrir(p,scale=3); pg.set_content(open('cat.html').read()); pg.wait_for_timeout(900); r=Rec(pg,'catalogo'); r.foto(300)
    a=pg.locator('button:has-text("Agregar"):visible'); r.toca(a.nth(0),500); r.toca(pg.locator('button:has-text("Agregar"):visible').nth(0),500); pg.evaluate("scrollTo(0,document.querySelector('#grid').offsetTop-150)"); r.foto(500)
    r.toca(pg.locator('#grid button:has-text("Agregar")').nth(0),500); r.toca('#ver',900); r.toca(pg.get_by_text('Continuar').first,800)
    i=pg.locator('#sheet input:visible')
    for k,t in enumerate(['Minimarket Las Lengas','76.000.000-0','Calle Magallanes 283']): i.nth(k).fill(t)
    pg.evaluate("document.activeElement.blur()"); r.foto(400); r.E[-1]['tap']=[.5,.89]; r.fin(); b.close()
def ctl(p):
    b,c,pg=abrir(p,scale=3); car(c); pg.goto('http://127.0.0.1:8103/carteles/'); pg.wait_for_timeout(4500); r=Rec(pg,'carteleria',"()=>document.querySelectorAll('*').forEach(e=>{if(e.children.length==0&&/Guardando en este equipo/.test(e.textContent))e.textContent='Todo guardado'})"); r.foto(); r.toca(pg.get_by_text('Cartel nuevo').first,1200)
    for t in ['Tom','Tomates','Tomates de','Tomates de la zona']: pg.fill('#f-producto',t); r.foto(900)
    pg.fill('#f-formato','1 kg'); r.foto(900)
    for t in ['$ 1','$ 1.290']: pg.fill('#f-precio',t); r.foto(900)
    pg.evaluate("document.activeElement.blur()"); r.foto(300)
    for t in ['Mayorista','Frescos']: r.toca('#cambiaDis',1800); r.toca(pg.locator(f'button:has-text("{t}"):visible').first,1500)
    r.fin(); b.close()
def red(p):
    b,c,pg=abrir(p,scale=3); pg.clock.set_fixed_time(AHORA); pg.goto('http://127.0.0.1:8103/redes/'); pg.wait_for_timeout(700); i=pg.locator('input[type=password]'); i.nth(0).fill('demo vitrina 2026'); i.nth(1).fill('demo vitrina 2026'); pg.get_by_text('Crear clave y entrar').click(); pg.wait_for_timeout(5000); pg.locator('input[type=checkbox]').check(); pg.get_by_text('Continuar').click(); pg.wait_for_timeout(1200); pg.evaluate("A.ejemplo()"); pg.wait_for_timeout(900); pg.evaluate("ir('trabajos')"); r=Rec(pg,'redes'); r.foto(700); r.toca(pg.get_by_text('Internet lento').first,900)
    for k in range(3): r.toca(pg.locator('input[type=checkbox]:visible').nth(k),350)
    pg.evaluate("ir('t-ejemplo')"); pg.wait_for_timeout(700); pg.evaluate("()=>{const t=[...document.querySelectorAll('h2,h3')].find(e=>/4 equipos/.test(e.textContent)); scrollTo(0,t.getBoundingClientRect().top+scrollY-20)}"); r.foto(500); pg.evaluate("scrollTo(0,0)"); pg.get_by_text('Informe',exact=True).first.click(); r.foto(900); pg.locator('[data-a=pdf]').scroll_into_view_if_needed(); r.foto(500); q=pg.locator('[data-a=pdf]').bounding_box(); r.E[-1]['tap']=[.5,(q['y']+q['height']/2)/844]; r.fin(); b.close()
def agr(p):
    b,c,pg=abrir(p,scale=3); pg.clock.set_fixed_time(AHORA); pg.goto('http://127.0.0.1:8102/index.html'); pg.wait_for_timeout(1500)
    pg.fill('#iNom','Camila Torres'); pg.fill('#iPin','482913'); pg.fill('#iPin2','482913'); pg.get_by_text('CREAR ADMINISTRADOR').click(); pg.wait_for_timeout(2500); pg.get_by_text('YA LO ANOTÉ').click(); pg.wait_for_timeout(400)
    pg.evaluate(SEED,[LOGO,{k:svg(k) for k in ['pig','chicken','poultry-leg']}])
    r=Rec(pg,'agroscan',"()=>document.querySelectorAll('input').forEach(i=>{if(/^PRUEBA/.test(i.value))i.value='GD-20418'})"); r.foto(700); r.E[-1]['tap']=[.5,.76]
    cj=lambda kg,n: pg.evaluate(f"registrar(['01020108255'+'0000000000000'+'20122026'+'{kg}'+'{n}'],'cámara')"); cie=lambda: (pg.evaluate("cerrarHoja()"),pg.wait_for_timeout(500))
    cj('0970','19999'); r.foto(900); r.toca(pg.get_by_text('CORRECTO',exact=True).first,900); cie(); cj('0970','19999'); r.foto(900); cie(); cj('0970','19998'); r.foto(900); cie()
    pg.evaluate("ir('resumen')"); r.foto(900); pg.evaluate("ir('exportar')"); r.foto(900); r.fin(); b.close()
with sync_playwright() as p:
    for f in (rum,):
        try: f(p)
        except Exception as e: print(f.__name__,str(e)[:500])

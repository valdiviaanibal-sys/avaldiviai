import sys,threading,http.server,datetime,re
from playwright.sync_api import sync_playwright
from rec import Rec
from ag import svg
from PIL import Image
sys.path.insert(0,'/home/claude/vl'); from logo import marca
import base64
RP='/home/claude/repo/'
LOGO='data:image/svg+xml;base64,'+base64.b64encode(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 72" width="240" height="144"><rect width="120" height="72" rx="12" fill="#fff"/>{marca("#0d3b40","#0b7d6b",26,9,.68)}</svg>'.encode()).decode()
SEED=re.search(r'pg\.evaluate\("""(\(\[logo,ic\]\).*?)""",',open('ag2.py').read(),re.S).group(1)
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=RP,**k)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); PT=sv.server_address[1]; threading.Thread(target=sv.serve_forever,daemon=True).start()
AH=datetime.datetime(2026,12,22,14,40,tzinfo=datetime.timezone.utc)
def abre(b,sc):
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=sc,is_mobile=True,has_touch=True,locale='es-CL',timezone_id='America/Punta_Arenas',color_scheme='light',service_workers='block'); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:200])); pg.clock.set_fixed_time(AH)
    pg.route('**/puerta.js',lambda r:r.fulfill(body='/**/',content_type='text/javascript')); pg.goto(f'http://127.0.0.1:{PT}/probar/agroscan/app/'); pg.wait_for_timeout(1500)
    pg.fill('#iNom','Camila Torres'); pg.fill('#iPin','482913'); pg.fill('#iPin2','482913'); pg.get_by_text('CREAR ADMINISTRADOR').click(); pg.wait_for_timeout(2500); pg.get_by_text('YA LO ANOTÉ').click(); pg.wait_for_timeout(400)
    pg.evaluate(SEED,[LOGO,{k:svg(k) for k in ['pig','chicken','poultry-leg']}]); pg.wait_for_timeout(700); return pg
FIX="()=>document.querySelectorAll('input').forEach(i=>{if(/^(PRUEBA|GUIA)/.test(i.value))i.value='GD-20418'})"
def web(n): im=Image.open(f'vlg{n}.png').convert('RGB'); im.resize((620,round(im.height*620/im.width)),Image.LANCZOS).save(RP+f'apps/img/agroscan-{n}.webp',quality=86,method=6)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=abre(b,2); pg.evaluate(FIX)
    pg.screenshot(path='vlg1.png'); pg.evaluate("registrar(['01020108255'+'0000000000000'+'20122026'+'0970'+'19999'],'cámara')"); pg.wait_for_timeout(700); pg.screenshot(path='vlg2.png'); pg.evaluate("cerrarHoja()"); pg.wait_for_timeout(500)
    for v,n in (('resumen',3),('cajas',4)): pg.evaluate("v=>ir(v)",v); pg.wait_for_timeout(700); pg.screenshot(path=f'vlg{n}.png')
    for n in (1,2,3,4): web(n)
    pg=abre(b,3)
    r=Rec(pg,'agroscan',"()=>document.querySelectorAll('input').forEach(i=>{if(/^(PRUEBA|GUIA)/.test(i.value))i.value='GD-20418'})"); r.foto(700); r.E[-1]['tap']=[.5,.76]
    cj=lambda kg,n: pg.evaluate(f"registrar(['01020108255'+'0000000000000'+'20122026'+'{kg}'+'{n}'],'cámara')"); cie=lambda:(pg.evaluate("cerrarHoja()"),pg.wait_for_timeout(500))
    cj('0970','19999'); r.foto(900); r.toca(pg.get_by_text('CORRECTO',exact=True).first,900); cie(); cj('0970','19999'); r.foto(900); cie(); cj('0970','19998'); r.foto(900); cie()
    pg.evaluate("ir('resumen')"); r.foto(900); pg.evaluate("ir('exportar')"); r.foto(900); r.fin(); b.close()
import json
E=json.load(open('toma/agroscan.json')); h=Image.new('RGB',(4*250+7*250,545),'white')
for i in range(4): h.paste(Image.open(RP+f'apps/img/agroscan-{i+1}.webp').resize((245,530)),(i*250,0))
for i,e in enumerate(E[:7]): h.paste(Image.open(e['img']).resize((245,530)),((i+4)*250,0))
h.save('vl_h.png')

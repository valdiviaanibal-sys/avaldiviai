import sys,subprocess,json,os,time,threading,http.server
from playwright.sync_api import sync_playwright
import re
from PIL import Image
src=open('guion.py').read()
import types
# solo se necesitan las fichas de las apps: se leen sin ejecutar la generación del sitio
g=open('/home/claude/avaldiviai/_vitrina/generar.py').read(); i=g.index('APPS'); 
import ast
APPS=None; ns={}
tree=ast.parse(g)
for n in tree.body:
    if isinstance(n,(ast.Assign,ast.Import,ast.ImportFrom,ast.FunctionDef)):
        t=ast.get_source_segment(g,n)
        try: exec(t,ns)
        except Exception as e: pass
        if 'APPS' in ns: break
m=types.ModuleType('generar'); m.APPS=ns['APPS']; sys.modules['generar']=m
for k in ('rumbo','catalogo','pos','agroscan','carteleria','redes'):
    if not os.path.exists(f'toma/{k}.json'):
        Image.new('RGB',(10,10),'white').save('toma/x.jpg'); json.dump([{'img':'toma/x.jpg','tap':None}]*16,open(f'toma/{k}.json','w'))
from guion import film
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='/home/claude/',**k)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); PT=sv.server_address[1]; threading.Thread(target=sv.serve_forever,daemon=True).start()
def ff(o): return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-crf','22','-preset','medium','-tune','animation','-color_range','tv','-movflags','+faststart',o],stdin=subprocess.PIPE)
with sync_playwright() as p:
    b=p.chromium.launch()
    def pag(k):
        pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto(f'http://127.0.0.1:{PT}/vit/film.html'); return pg,pg.evaluate("F=>armar(F)",film(k))
    import io
    pg2,m2=pag('agroscan'); print('agroscan',m2['dur']); json.dump(m2,open('toma/m_agroscan.json','w'))
    f=ff('toma/v_agroscan.mp4')
    for j in range(int(m2['dur']*30)): pg2.evaluate("x=>ver(x)",j/30+.001); f.stdin.write(pg2.screenshot(type='jpeg',quality=92))
    f.stdin.close(); print('film',f.wait(),flush=True)
    pg,M=pag('todas'); print('todas',M['dur'],M['cortes'])
    YF="n=>{const s=[...document.querySelectorAll('.seg')].filter(e=>e.textContent.includes(n)).pop();const c=getComputedStyle(s);if(!s||c.visibility==='hidden'||c.display==='none'||c.opacity==='0')return 1920;const m=c.clipPath.match(/inset\\(([\\d.]+)%/);return m?m[1]*19.2:0}"
    dec=subprocess.Popen(['ffmpeg','-loglevel','error','-i','todas_pub.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE); f=ff('toma/z_todas.mp4'); T=1080*1920*3; q=0; log=[]
    while True:
        d=dec.stdout.read(T)
        if len(d)<T: break
        im=Image.frombytes('RGB',(1080,1920),d)
        if 500<=q<=680:
            pg.evaluate("x=>ver(x)",q/30+.001); y1=round(pg.evaluate(YF,'Veriload')); y2=round(pg.evaluate(YF,'Haz tus carteles')); y1,y2=max(0,min(1920,y1)),max(0,min(1920,y2)); log.append((q,y1,y2))
            if y1<y2: n=Image.open(io.BytesIO(pg.screenshot(type='jpeg',quality=96))).convert('RGB'); im.paste(n.crop((0,y1,1080,y2)),(0,y1))
        o=io.BytesIO(); im.save(o,'JPEG',quality=96); f.stdin.write(o.getvalue()); q+=1
    f.stdin.close(); print('todas',f.wait(),q,[l for a,l in zip(log,log[1:]) if a[1:]!=l[1:]])

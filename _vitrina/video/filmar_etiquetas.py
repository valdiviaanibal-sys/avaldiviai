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
def ff(o): return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-crf','20','-preset','medium','-tune','animation','-color_range','tv','-movflags','+faststart',o],stdin=subprocess.PIPE)
with sync_playwright() as p:
    b=p.chromium.launch()
    def pag(k):
        pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto(f'http://127.0.0.1:{PT}/vit/film.html'); return pg,pg.evaluate("F=>armar(F)",film(k))
    pg,M=pag('todas'); print('todas',M['dur'],M['cortes']); json.dump(M,open('toma/m_todas.json','w'))
    if sys.argv[1]=='prueba':
        for j,x in enumerate((28.6,28.8,28.9,29.0,29.2,30.5,31.9,32.1,34.5)): pg.evaluate("x=>ver(x)",x); pg.screenshot(path=f'toma/z{j}.jpg',type='jpeg')
    pg2,m2=pag('etiquetas'); print('etiquetas',m2['dur']); json.dump(m2,open('toma/m_etiquetas.json','w'))
    if sys.argv[1]=='todas':
        import io
        cap=subprocess.run(['ffmpeg','-loglevel','error','-i','todas_old.mp4','-vf','select=gte(n\\,850)*lte(n\\,900)','-vsync','0','-y','toma/ori_%03d.png'])
        f=ff('toma/z_fin.mp4')
        for q in range(850,int(M['dur']*30)):
            pg.evaluate("x=>ver(x)",q/30+.001); im=Image.open(io.BytesIO(pg.screenshot(type='jpeg',quality=95))).convert('RGB')
            if q<=900:
                y=pg.evaluate("()=>{const s=[...document.querySelectorAll('.seg')].filter(e=>/Etiquetas/.test(e.textContent)).pop();if(!s||getComputedStyle(s).visibility==='hidden')return 1920;const m=getComputedStyle(s).clipPath.match(/inset\\(([\\d.]+)%/);return m?m[1]*19.2:0}"); y=max(0,min(1920,round(y)))
                if y>0:
                    o=Image.open(f'toma/ori_{q-849:03d}.png').convert('RGB'); im.paste(o.crop((0,0,1080,y)),(0,0))
            o=io.BytesIO(); im.save(o,'JPEG',quality=95); f.stdin.write(o.getvalue())
        f.stdin.close(); print(f.wait())
    if sys.argv[1]=='film':
        f=ff('toma/v_etiquetas.mp4')
        for j in range(int(m2['dur']*30)): pg2.evaluate("x=>ver(x)",j/30+.001); f.stdin.write(pg2.screenshot(type='jpeg',quality=92))
        f.stdin.close(); print(f.wait())

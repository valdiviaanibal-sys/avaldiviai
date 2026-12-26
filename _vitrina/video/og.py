import sys; sys.path.insert(0,'/home/claude/avaldiviai/_vitrina')
from generar import APPS
from base import *
B='http://127.0.0.1:8103/apps/'
def H(f,t,a,n,h,im,wide): 
    ims=''.join(f'<img src="{B}img/{i}.webp" style="position:absolute;{"width:760px;left:650px;top:"+str(110)+"px;border-radius:12px" if wide else f"width:250px;left:{650+k*272}px;top:{60+k*50}px;border-radius:22px"};box-shadow:0 20px 50px #0006">' for k,i in enumerate(im))
    return f'<base href="{B}"><style>@font-face{{font-family:A;src:url({B}archivo.woff2);font-weight:100 900;font-stretch:62% 125%}}body{{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:{f};color:{t};font-family:A}}</style><div style="position:absolute;left:60px;top:60px;bottom:60px;width:560px;display:flex;flex-direction:column;justify-content:space-between"><b style="font-size:34px;color:{a}">{n}</b><b style="font-size:60px;line-height:1.03;font-weight:800;font-stretch:112%;letter-spacing:-.02em;text-wrap:balance">{h}</b><span style="font-size:28px;display:flex;gap:16px;align-items:center"><img src="img/icono.svg" width="64" height="64">avaldiviai.cl</span></div>{ims}'
with sync_playwright() as p:
    b,c,pg=abrir(p,1200,630,False,scale=1); pg.goto(B+'vitrina.css')
    pg.set_content('<base href="'+B+'"><body style="margin:0"><img src="img/icono.svg" width=512 height=512 style="display:block">'); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/avaldiviai/apps/img/icono.png',clip=dict(x=0,y=0,width=512,height=512),omit_background=True)
    for a in APPS+[None]:
        if a: w=a['id']=='pos'; h=H(a['f'],a['t'],a['a'],a['n'],a['h'],[x[0] for x in a['g'][:1 if w else 2]],w); n=a['id']
        else: h=H('#101715','#fff','#ff6a1a','Avaldivia','Adiós al cuaderno',['rumbo-1','agroscan-1'],False); n='inicio'; h=h.replace('font-size:60px','font-size:92px')
        pg.set_content(h); pg.wait_for_timeout(500); pg.screenshot(path=f'/home/claude/avaldiviai/apps/img/og-{n}.jpg',type='jpeg',quality=84)

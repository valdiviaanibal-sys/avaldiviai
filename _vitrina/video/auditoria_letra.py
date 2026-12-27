from base import *
import sys
U='http://127.0.0.1:8103/'
AUD="""()=>{const vw=document.documentElement.clientWidth,o=[];const w=document.createTreeWalker(document.body,4);let n;
const vis=e=>{for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false}return true};
while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement;if(/SCRIPT|STYLE|NOSCRIPT/.test(e.tagName)||e.closest('.salto,.flota span,.btn.chico span,.oc,svg')||!vis(e))continue;const r=document.createRange();r.selectNodeContents(n);const R=[...r.getClientRects()];if(!R.length)continue;const l=Math.min(...R.map(a=>a.left)),d=Math.max(...R.map(a=>a.right)),t=Math.min(...R.map(a=>a.top)),b=Math.max(...R.map(a=>a.bottom));
if(!e.closest(".tira,.esc,.lomo,.cart")&&(d>vw-10||l<8))o.push('BORDE '+n.data.trim().slice(0,30)+' '+Math.round(d-vw));
let c=e;while(c&&c!==document.body){const s=getComputedStyle(c);if((s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.backgroundImage!=='none')&&s.display!=='inline'){const q=c.getBoundingClientRect();if(!c.matches('body,main,section,article')&&(d>q.right+1.5||l<q.left-1.5||b>q.bottom+3||t<q.top-3))o.push('CAJA '+(c.className||c.tagName)+' <- '+n.data.trim().slice(0,30)+' '+[d-q.right,b-q.bottom].map(Math.round));break}c=c.parentElement}}
document.querySelectorAll('.esc').forEach(e=>{const q=e.getBoundingClientRect(),h=e.closest('section').getBoundingClientRect();e.querySelectorAll('.lz *').forEach(x=>{const r=x.getBoundingClientRect();if(vis(x)&&r.bottom>h.bottom+1)o.push('ESCENA '+e.dataset.escena+' '+x.className)})});
const m=document.querySelector('.marca'),b=document.querySelector('.top .btn');if(m.getBoundingClientRect().right>b.getBoundingClientRect().left-4)o.push('ENCABEZADO encimado');
return [...new Set(o)]}"""
def paginas(z,w,h=700,tag=''):
    tot=0
    with sync_playwright() as p:
        b,c,pg=abrir(p,w,h,w<800,scale=2 if tag else 1); 
        if z!=1: c.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{-webkit-text-size-adjust:%d%%!important;text-size-adjust:%d%%!important}';document.head.append(s)})"%(z*100,z*100))
        for u in ['index']+['apps/'+x for x in 'rumbo catalogo pos agroscan carteleria redes etiquetas'.split()]:
            pg.goto(U+u+'.html'); pg.wait_for_timeout(1300); H=pg.evaluate("document.documentElement.scrollHeight"); y=0
            while y<H: pg.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})"); pg.wait_for_timeout(120); y+=h*.7
            if u=='index':
                for e in pg.locator('.rep').all(): e.evaluate("e=>e.closest('.esc').scrollIntoView({block:'center',behavior:'instant'})"); e.wait_for(state='visible',timeout=20000)
            if tag:
                pg.evaluate("scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(300); pg.screenshot(path=f"cap/{tag}_{u.split('/')[-1]}.png",full_page=True)
            r=pg.evaluate(AUD); tot+=len(r); print(z,w,u,pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--zt')"),len(r),*r[:9],sep='\n   ' if r else ' ')
        b.close()
    return tot
if __name__=='__main__': print('TOTAL',sum(paginas(float(a.split('x')[0]),int(a.split('x')[1]),tag='z' if a==sys.argv[1] else '') for a in sys.argv[1:]))

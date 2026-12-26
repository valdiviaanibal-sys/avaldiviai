from r2 import *
import base64
def svg(k,bg=''): return 'data:image/svg+xml;base64,'+base64.b64encode(('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 38 38" width="200" height="200">'+bg+IC[k]+'</svg>').encode()).decode()
LOGO='data:image/svg+xml;base64,'+base64.b64encode(b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 72" width="240" height="144"><rect width="120" height="72" rx="12" fill="#fff"/><g fill="#0d5c56"><path d="M20 20h6v32h-6zM30 20h3v32h-3zM37 20h8v32h-8zM49 20h3v32h-3zM56 20h6v32h-6zM66 20h3v32h-3zM73 20h8v32h-8zM85 20h3v32h-3zM92 20h8v32h-8z"/></g><path d="M12 36h96" stroke="#ff8a1f" stroke-width="4"/></svg>').decode()
if __name__=='__main__':
  with sync_playwright() as p:
    b,c,pg=abrir(p)
    import datetime; pg.clock.set_fixed_time(datetime.datetime(2026,12,22,14,40,tzinfo=datetime.timezone.utc))
    pg.goto('http://127.0.0.1:8102/index.html'); pg.wait_for_timeout(1500)
    pg.fill('#iNom','Camila Torres'); pg.fill('#iPin','482913'); pg.fill('#iPin2','482913'); pg.get_by_text('CREAR ADMINISTRADOR').click(); pg.wait_for_timeout(2500); pg.get_by_text('YA LO ANOTÉ').click(); pg.wait_for_timeout(500)
    print(pg.evaluate("""([logo,a,b,c])=>{const o={}; try{ o.m=Object.keys(MARCAS); o.d=Object.keys(datos); o.cat=typeof catalogo+JSON.stringify(catalogo).slice(0,300); o.f=String(typeof datos.factura); o.prov=typeof proveedores!=='undefined'?JSON.stringify(proveedores).slice(0,600):'';}catch(e){o.e=String(e)} return o}""",[LOGO,'','','']))
    print(pg.evaluate("String(prodDe)+'\\n'+String(codigoInterno)+'\\n'+(typeof nombreDe!=='undefined'?String(nombreDe):'')"))
    b.close()

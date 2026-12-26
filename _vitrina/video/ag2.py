from ag import *
from r2 import *
with sync_playwright() as p:
    b,c,pg=abrir(p)
    import datetime; pg.clock.set_fixed_time(datetime.datetime(2026,12,22,14,40,tzinfo=datetime.timezone.utc))
    pg.goto('http://127.0.0.1:8102/index.html'); pg.wait_for_timeout(1500)
    pg.fill('#iNom','Camila Torres'); pg.fill('#iPin','482913'); pg.fill('#iPin2','482913'); pg.get_by_text('CREAR ADMINISTRADOR').click(); pg.wait_for_timeout(2500); pg.get_by_text('YA LO ANOTÉ').click(); pg.wait_for_timeout(400)
    pg.evaluate("""([logo,ic])=>{ localStorage.setItem('agroscan.prueba.logoapp.v1',logo); aplicarLogoApp();
      [['01','Campo Sur','pig'],['02','Granja Austral','chicken'],['03','Los Robles','poultry-leg']].forEach(([k,n,i])=>{MARCAS[k].n=n;MARCAS[k].logo=ic[i]});
      Object.values(PROVS)[0].n='Frigorífico Ejemplo'; Object.values(PROVS)[0].logo=logo;
      Object.keys(catalogo).forEach(k=>delete catalogo[k]); Object.assign(catalogo,{'01020108241':'Paleta de cerdo','01020108255':'Costillar de cerdo','02010109709':'Trutro entero','02010109720':'Pechuga de pollo','03040511332':'Pechuga de pavo cocida'});
      datos.guia='GD-20418'; const S=[['01020108241',1450,14],['02010109709',1210,18],['02010109720',1080,16],['01020108255',980,9],['03040511332',1235,11]]; const f=[]; let t0=Date.now()-95*6e4,q=0;
      S.forEach(([k,g,n],s)=>{let tot=0; for(let i=0;i<n;i++){const kg=(g+((i*137+s*53)%190)-90); tot+=kg*10; const clave=k+'0000000000000'+'20122026'+String(kg).padStart(4,'0')+String(10000+s*100+i); q++;
        datos.lecturas.push({id:'l'+q,t:new Date(t0+((i*5+s)*63e3)).toISOString(),guia:datos.guia,clave,gramos:kg*10,dec:2,nPesos:1,codigo:'',elaboracion:'2026-12-20',codigos:[clave],origen:'cámara',obs:'',por:U.nombre,porId:U.id});}
        f.push({id:'f'+s,desc:catalogo[k],kg:tot+(s===3?19400:0),cajas:n+(s===3?2:0),alc:{t:'prod',id:k}}); });
      datos.factura={nro:'54821',num:'54821',prov:'Frigorífico Ejemplo',fecha:'2026-12-22',lineas:f,pegadas:[],tol:0}; guardar(); pintar(); document.querySelectorAll('input').forEach(i=>{if(/^PRUEBA/.test(i.value))i.value='GD-20418'}); }""",[LOGO,{k:svg(k) for k in ['pig','chicken','poultry-leg']}])
    pg.wait_for_timeout(700); pg.screenshot(path='cap/g_1.png')
    pg.evaluate("registrar(['01020108255'+'0000000000000'+'20122026'+'0970'+'19999'],'cámara')"); pg.wait_for_timeout(700); pg.screenshot(path='cap/g_2.png')
    pg.evaluate("cerrarHoja()"); pg.wait_for_timeout(500)
    for v in ['resumen','cajas','productos']: pg.evaluate("v=>ir(v)",v); pg.wait_for_timeout(700); pg.screenshot(path=f'cap/g_{v}.png')
    pg.evaluate("ir('escanear');window.hojaFactura&&hojaFactura()"); pg.wait_for_timeout(700); pg.screenshot(path='cap/g_z.png')
    b.close()

import re,threading,http.server,random,json
from fractions import Fraction as Fr
from decimal import Decimal,ROUND_HALF_UP
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=''+__import__('pathlib').Path(__file__).resolve().parents[2].as_posix()+'/',**k)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); PT=sv.server_address[1]; threading.Thread(target=sv.serve_forever,daemon=True).start()
random.seed(29122026)
LIM={'solido':(275,10,4,400),'liquido':(70,5,3,100)}; K=('kcal','azu','sat','na'); IX=(0,5,8,13)
def num(x):
    d=0 if x>=100 else 1 if x>=10 else 2
    y=Decimal(repr(x)).quantize(Decimal(1).scaleb(-d),ROUND_HALF_UP)
    if y==100 and d: d=0; y=Decimal(100)
    elif y==10 and d==2: d=1; y=Decimal('10.0')
    s='0' if y==0 else f'{y:f}'
    e,_,f=s.partition('.'); e=re.sub(r'(?<=\d)(?=(\d{3})+$)','.',e) ; return e+(','+f if f else '')
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_context(viewport={'width':1366,'height':900},locale='es-CL',accept_downloads=True).new_page(); er=[]
    g.route('**/puerta.js',lambda r:r.fulfill(body='/**/',content_type='text/javascript')); g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(f'http://127.0.0.1:{PT}/probar/etiquetas/app/')
    A=g.evaluate('__estado().ali'); by={a['id']:a for a in A}
    AD=g.evaluate("()=>{const o={};for(const a of __estado().ali){const m=new Map([[a.id,a]]);const r=__adic({ing:[{a:a.id,b:1,n:1}]},m);o[a.id]=[r.azu,r.gr,r.na]}return o}")
    R=[]
    for i in range(6000):
        ing=[{'a':random.choice(A)['id'],'b':0,'n':random.choice([random.randint(1,900),round(random.random()*50+.01,2)])} for _ in range(random.randint(1,9))]
        s=sum(x['n'] for x in ing); R.append({'id':i,'nombre':'x','tipo':random.choice(['solido','liquido']),'ing':ing,'pesoFinal':random.choice([0,round(s*random.uniform(.5,1),1)]),'porcion':random.choice([0,30,250])})
    out=g.evaluate("""R=>R.map(r=>{const c=__calcular(r,__mapa()),a=__adic(r,__mapa());return {p:c.p100,s:__sellos({...r,azuAdd:a.azu,grAdd:a.gr,naAdd:a.na},c.p100,false).map(x=>x.sello)}})""",R)
    mal=0; nsel=0
    for r,o in zip(R,out):
        base=Fr(str(r['pesoFinal'])) or sum(Fr(str(x['n'])) for x in r['ing'])
        v=[sum(Fr(str(x['n']))*Fr(str(by[x['a']]['v'][k])) for x in r['ing'])/base for k in range(14)]
        ad=[any(AD[str(x['a'])][j] for x in r['ing']) for j in range(3)]
        apl=(ad[0] or ad[1],ad[0],ad[1],ad[2]); esp=[v[i]>l and q for i,l,q in zip(IX,LIM[r['tipo']],apl)]; nsel+=sum(esp)
        if any(abs(float(a)-c)>1e-6*max(1,float(a)) for a,c in zip(v,o['p'])) or esp!=o['s']: mal+=1
    print('recetas 6000, sellos',nsel,'diferencias',mal)
    # límites exactos
    print('justo en el límite no lleva sello:',g.evaluate("""()=>{const v=Array(14).fill(0);v[0]=275;v[5]=10;v[8]=4;v[13]=400;const r={tipo:'solido',azuAdd:1,grAdd:1,naAdd:1};const a=__sellos(r,v,false).map(x=>x.sello);const w=v.map(x=>x*1.001);return [a,__sellos(r,w,false).map(x=>x.sello)]}"""))
    X=[0,.004,.005,.045,.995,.999,1,1.005,9.99,9.994,9.995,9.999,10,10.05,99.94,99.95,99.99,100,100.5,275.4999,1234.5]+[round(random.random()*10**random.randint(0,4),random.randint(0,4)) for _ in range(5000)]
    N=g.evaluate('X=>X.map(__num)',X); D=[(x,num(x),n) for x,n in zip(X,N) if num(x)!=n]; print('números 5021, distintos',len(D),D[:8])
    # detección esperada por alimento
    esp={'Sal de mesa':(0,0,1),'Azúcar':(1,0,0),'Azúcar flor':(1,0,0),'Miel de abeja':(1,0,0),'Mantequilla':(0,1,1),'Aceite de coco':(0,1,0),'Aceite De Oliva':(0,1,0),'Chocolate de leche':(1,1,0),'Manjar':(1,1,0),'Harina de trigo':(0,0,0),'Avena':(0,0,0),'Manzana roja':(0,0,0),'Zanahoria':(0,0,0),'Huevo entero':(0,0,0),'Queso gouda':(0,1,1),'Pan blanco sin sal':(0,0,0),'Maní tostado salado':(0,0,1),'Maní':(0,0,0),'Posta negra':(0,0,0),'Cacao sin azúcar':(0,1,0),'Pechuga pavo ahumado':(0,0,1),'Lomo centro marinado':(0,0,1),'Quesillo sin sal':(0,1,0),'Crema chantilly':(1,1,0),'Palta':(0,0,0),'Nuez moscada':(0,0,0)}
    nm={a['n']:a['id'] for a in A}
    print('detección mal:',[(n,AD[str(nm[n])]) for n,e in esp.items() if tuple(map(int,AD[str(nm[n])]))!=e])
    al=g.evaluate("()=>Object.fromEntries(__estado().ali.map(a=>[a.n,__aler({ing:[{a:a.id,n:1}]}).l]))")
    ea={'Harina de trigo':['Gluten'],'Avena':['Gluten'],'Arroz blanco':[],'Harina de yuca':[],'Harina de almendras':['Nueces'],'Nuez moscada':[],'Mantequilla':['Leche'],'Huevo entero':['Huevo'],'Maní':['Maní'],'Poroto de soya':['Soya'],'Salmón':['Pescado'],'Queso cabeza':[],'Queso gouda':['Leche'],'Chocolate de leche':['Leche'],'Arroz con leche':['Leche'],'Salvado de avena':['Gluten'],'Harina de centeno':['Gluten'],'Maicena':[],'Aceite de maravilla':[]}
    print('alérgenos mal:',[(n,al[n]) for n,e in ea.items() if al[n]!=e])
    A2=g.evaluate("()=>{const T=__fmt,r=[];for(let c=1;c<400;c++)r.push([c,T.tamPorArea(c)]);return r}")
    es=lambda c: None if c<30 else 1.5 if c<60 else 2 if c<100 else 2.5 if c<200 else 3 if c<300 else 3.5
    print('tamaños por cara mal:',[x for x in A2 if es(x[0])!=x[1]])
    g.evaluate("()=>{const r=__estado().rec[0];r.env={a:12,h:18};document.querySelector('.item[data-id=\"'+r.id+'\"]').click()}")
    print('orden sellos',g.eval_on_selector_all('#hoja .sello','e=>e.map(x=>x.dataset.k)'),'mm',g.evaluate("document.querySelector('#hoja .sello svg').getBoundingClientRect().width/3.77953"))
    print([x.split('\t')[0] for x in g.inner_text('#hoja .t1').split('\n') if x.strip()])
    # flujo real: receta nueva con sal y sin tocar casillas
    g.click('#r-nueva'); g.fill('#e-nombre','Papas saladas <b>'); 
    for n in ('Papa cocida','Sal de mesa'): g.fill('#e-add',n); g.dispatch_event('#e-add','change')
    g.fill('#e-ing tr:nth-child(2) [data-c=n]','3'); g.wait_for_timeout(100)
    print('papas: ',g.inner_text('.ocs').split('\n')[-5:],'| sellos',g.locator('#hoja .sello').count(),'| html escapado','<b>' not in g.inner_html('#hoja .hn'))
    g.select_option('[data-m=na]','no'); print('al quitarlo a mano avisa:',g.locator('.ad.ojo').count()==1,'sellos',g.locator('#hoja .sello').count())
    g.select_option('[data-m=na]','auto'); g.click('.datos summary'); g.fill('#d-lote','L-029'); g.fill('#d-venc','2027-01-31'); g.check('#d-on'); g.fill('#e-trz','maní'); print(g.inner_text('#hoja .ing').replace('\n',' / '))
    g.reload(); g.click('.item:has-text("Papas saladas")'); print('persiste',g.input_value('#d-lote'),g.is_checked('#d-on'))
    for pre in ('60x40','80x60','100x50','50x30'): g.select_option('#p-pre',pre); print(pre,g.inner_text('#p-info')[:120])
    # respaldo ida y vuelta, y dañado
    g.click('[data-tab=respaldo]')
    with g.expect_download() as d: g.click('#b-exportar')
    f=d.value.path(); g.set_input_files('#b-importar',f); g.wait_for_timeout(200); print(g.inner_text('#b-msg'))
    g.evaluate("localStorage.setItem('etiquetas_nutricionales_v1','{malo')"); g.reload(); g.wait_for_timeout(200); print('dañado guardado aparte:',g.evaluate("localStorage.getItem('etiquetas_nutricionales_v1_danado')"))
    g.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('lleno')}}"); g.click('#r-nueva'); print('avisa si no guarda:',g.is_visible('#sin-guardar'))
    g.click('[data-tab=alimentos]'); print(g.inner_text('#a-resumen')[:90]); g.click('#a-tabla tr >> nth=3'); g.wait_for_timeout(150); print('errores',er)

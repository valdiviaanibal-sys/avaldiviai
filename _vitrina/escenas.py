"""Demostraciones animadas. El HTML ya es el estado final: si el movimiento falla o está apagado, se ve completo.
Lienzo de 30em x 28em; todo se mide en em, así crece igual en celular y computador."""
import random
def ic(k, c=''): return f'<img class="{c}" src="@img/ic-{k}.svg" alt="" width="64" height="64" loading="lazy">'
def barras(n=46, s=7):
    r = random.Random(s); x = 0; o = ''
    for _ in range(n):
        w = r.choice([1, 1, 2, 3]); o += f'<rect x="{x}" width="{w}" height="40"/>'; x += w + r.choice([1, 1, 2])
    return f'<svg class="cod" viewBox="0 0 {x} 40" preserveAspectRatio="none">{o}</svg>'

PAR = [(52,62,'+$46.940','Almacén Doña Rosa'),(150,46,'+$55.740','Minimarket Las Lengas'),(236,92,'Cerrado','Panadería San Miguel'),(196,158,'+$31.740','Kiosco El Faro')]
rumbo = '''<svg class="mapa" viewBox="0 0 300 280"><g fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="9"><path d="M-10 62h320M-10 158h320M52-10v300M150-10v300M236-10v300M-10 226l330-40"/></g>
<path class="ruta0" d="M20 218C18 150 20 62 52 62S120 46 150 46s86 0 86 46-6 66-40 66"/><path class="ruta" d="M20 218C18 150 20 62 52 62S120 46 150 46s86 0 86 46-6 66-40 66"/></svg>''' + ''.join(
 f'<div class="par{" no" if t=="Cerrado" else ""}" style="left:calc({x/10:.1f}*var(--e));top:calc({y/10:.1f}*var(--e))"><i></i><span><b>{t}</b>{n}</span></div>' for x, y, t, n in PAR) + '''
<svg class="cam" viewBox="0 0 48 34"><path fill="#ff6a1a" d="M2 4h26a2 2 0 0 1 2 2v20H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path fill="#fff" d="M31 11h9l7 8v7H31z"/><path fill="#0b4a39" d="M34 14h5l4 5h-9z"/><circle cx="10" cy="27" r="5" fill="#10201b"/><circle cx="38" cy="27" r="5" fill="#10201b"/><circle cx="10" cy="27" r="2" fill="#fff"/><circle cx="38" cy="27" r="2" fill="#fff"/></svg>
<div class="hoja pie"><div><small>Venta de hoy</small><b class="g">$<span data-n="134420">134.420</span></b></div><div class="der"><small>Meta del día</small><b><span data-n="84">84</span>%</b></div><div class="bar"><i style="width:84%"></i></div><p class="ok">Sin señal: todo guardado en el teléfono</p></div>'''

PC = [('cookie','Galletas de avena','8.280'),('tangerine','Jugo de naranja','15.480'),('peach','Conserva de duraznos','26.280')]
catalogo = '<div class="tel"><p class="tt">Tu catálogo</p>' + ''.join(f'<div class="prod">{ic(k)}<div><b>{n}</b><span>${p}</span></div><i class="mas">1</i></div>' for k, n, p in PC) + '''<div class="carro"><span>Ver pedido</span><b>$<span data-n="50040">50.040</span></b></div></div>
<div class="chat"><p class="quien">Pedido nuevo</p><div class="glo"><b>Hola, quiero hacer un pedido:</b>''' + ''.join(f'<span>1 display {n.lower()}</span>' for _, n, _ in PC) + '''<b>Total: $50.040</b><small>10:42</small></div><div class="glo mio">¡Recibido! Va en la ruta de mañana.<small>10:43</small></div></div>'''

PP = [('cup-with-straw','Bebida cola','1.990',1),('french-fries','Papas fritas','1.990',1),('bread','Pan','2.863',1),('tomato','Tomate','2.488',1),('cookie','Galletas','1.490',0),('spaghetti','Fideos','890',1),('glass-of-milk','Leche','1.090',0),('strawberry','Yogur','390',0),('cheese-wedge','Queso','3.290',0)]
pos = '<div class="caja"><div class="tiles">' + ''.join(f'<div class="ti{" si" if s else ""}">{ic(k)}<b>{n}</b></div>' for k, n, _, s in PP) + '''</div></div><div class="papel"><p><b>Minimarket Ejemplo</b></p>''' + ''.join(f'<p class="li"><span>{n}{" 1,25 kg" if n in ("Pan","Tomate") else ""}</span><span>{p}</span></p>' for _, n, p, s in PP if s) + '''<p class="tot"><span>Total</span><b>$<span data-n="10221">10.221</span></b></p><p class="pago"><span>Efectivo</span><span>20.000</span></p><p class="pago"><b>Vuelto</b><b>$9.780</b></p></div>'''

agroscan = f'''<div class="cinta"></div><div class="carton"><div class="etq"><b class="pn">Trutro entero</b><p>Elab. 20-12 <b><span class="kg">8,90</span> kg</b></p>{barras()}</div></div><div class="laser"></div>
<div class="visto"><svg viewBox="0 0 24 24"><path d="m5 12.5 5 5L19.500 7"/></svg><span><b><span class="kg">8,90</span> kg</b> Caja guardada</span></div>
<div class="hoja pie"><div><small>Escaneado</small><b class="g"><span class="esc-kg">836,330</span> kg</b></div><div class="der"><small>Factura</small><b>836,330 kg</b></div><div class="bar"><i style="width:100%"></i></div><p class="ok">Cuadra con la factura</p></div>'''

carteleria = ''.join(f'<img class="pst" src="@img/cartel-{n}.webp" width="820" height="531" alt="" loading="lazy" style="left:calc({x}*var(--e));top:calc({y}*var(--e));rotate:{r}deg">' for n, x, y, r in [(6,0,17.6,-3),(5,15.4,17.8,2.5),(3,.4,8.9,2),(4,15,9.2,-2.5),(2,0,.4,-2),(1,14.800,.3,3)])

ND = [(5.2,5,'Caja 1','Remoto abierto','al'),(24.8,5,'Cámara','Clave de fábrica','me'),(5.2,15.4,'Impresora','En línea','ok'),(24.8,15.4,'Router','Telnet abierto','al'),(15,18.7,'Notebook','En línea','ok')]
redes = '<svg class="lin" viewBox="0 0 300 280">' + ''.join(f'<path d="M150 105L{x*10:.0f} {y*10:.0f}"/>' for x, y, *_ in ND) + '</svg><div class="onda"></div><div class="nucleo"><svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5.500 12.700a10 10 0 0 1 13 0M9 16.300a5 5 0 0 1 6 0"/><circle cx="12" cy="19.500" r="1.200"/></svg></div>' + ''.join(f'<div class="nodo {c}" style="left:calc({x}*var(--e));top:calc({y}*var(--e))"><b>{n}</b><span>{d}</span></div>' for x, y, n, d, c in ND) + '<div class="informe"><b>Informe listo</b><span>2 riesgos altos</span><span>1 por revisar</span><span>2 equipos sin observación</span></div>'

# sello con las proporciones del manual gráfico del Minsal (21 módulos de ancho)
def sello(t, c=''):
    y = ([(9.68,2.28),(12.97,2.75)] if len(t) == 2 else [(8.65,2.28),(11.39,2.45),(14,2.43)]) + [(16.98,1.25),(18.05,1.25)]
    return f'<svg class="se {c}" viewBox="0 0 21 21"><path class="bl" d="M14.83 0.05L20.95 6.17L20.95 14.83L14.83 20.95L6.17 20.95L0.05 14.83L0.05 6.17L6.17 0.05z"/><path class="bo" d="M14.39 1.1L19.9 6.61L19.9 14.39L14.39 19.9L6.61 19.9L1.1 14.39L1.1 6.61L6.61 1.1z"/><path d="M14.02 2L19 6.98L19 14.02L14.02 19L6.98 19L2 14.02L2 6.98L6.98 2z"/>' + ''.join(f'<text x="10.5" y="{a}" style="font-size:calc({f}px/var(--zt,1))">{l}</text>' for (a, f), l in zip(y, t + ['Ministerio','de Salud'])) + '</svg>'
RE = [('Avena','200'),('Harina','150'),('Azúcar','150'),('Mantequilla','150'),('Chocolate','100')]
TB = [('Energía','509','kcal'),('Azúcares','24,2','g'),('Grasas saturadas','14,7','g'),('Sodio','311','mg')]
etiquetas = f'<div class="rec"><p class="rt">{ic("cookie")}<b>Galletas de avena</b></p>' + ''.join(f'<p class="ri"><span>{n}</span><b>{g} g</b></p>' for n, g in RE) + '</div><div class="rot"><b class="ro">Información nutricional</b><p class="rp">Por 100 g</p>' + ''.join(f'<p class="rf"><span>{n}</span><b>{v} {u}</b></p>' for n, v, u in TB) + '</div>' + sello(['ALTO EN','AZÚCARES'],'s1') + sello(['ALTO EN','GRASAS','SATURADAS'],'s2') + sello(['ALTO EN','CALORÍAS'],'s3')

TXT = dict(etiquetas='La receta de unas galletas se convierte en su tabla nutricional y aparecen tres sellos ALTO EN', rumbo='Un camión recorre cuatro clientes y la venta del día sube hasta $134.420', catalogo='Un cliente agrega tres productos y el pedido llega como mensaje con el total', pos='Se agregan productos y sale el ticket con total y vuelto', agroscan='Una caja se escanea, se toma el peso y los kilos cuadran con la factura', carteleria='Seis carteles de oferta se van sumando a la mesa', redes='La app revisa los equipos de una red y marca los riesgos')
def escena(i, img): return f'<div class="esc" data-escena="{i}"><div class="lz e-{i}" role="img" aria-label="{TXT[i]}">{globals()[i].replace("@img/", img)}</div><button type="button" class="rep" hidden>Repetir</button></div>'

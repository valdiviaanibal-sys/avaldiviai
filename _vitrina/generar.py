"""Genera la portada anterior (anterior/index.html) y una ficha por app en apps/.
Uso: python3 _vitrina/generar.py   (desde la raíz del repositorio)
Regla: ninguna página de la vitrina enlaza a las apps, al catálogo real ni a descargas."""
from pathlib import Path
from html import escape as e
from urllib.parse import quote
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from escenas import escena
R = Path(__file__).resolve().parent.parent
WA = '56975662920'
SITIO = 'https://avaldiviai.cl/'

APPS = [
 dict(id='rumbo', n='Rumbo', q='Venta en ruta', f='#0b4a39', t='#fff', a='#ffb48a',
  h='El día completo del vendedor, en su teléfono',
  d='Rumbo acompaña al vendedor desde que abre la jornada hasta que cuadra la caja: a quién visitar, qué ofrecer, quién debe y cuánto falta para la meta.',
  p=['Toma pedidos aunque no haya señal', 'Imprime el comprobante por Bluetooth', 'Muestra la deuda de cada cliente antes de venderle'],
  g=[('rumbo-1','Mi día: visitas, efectividad y venta contra la meta'),('rumbo-2','Pedido por display o unidad, con el stock del camión'),('rumbo-3','Clientes que tocan hoy y cuál es la siguiente visita'),('rumbo-4','Cobranza ordenada por lo más vencido'),('rumbo-5','Avance del mes y proyección de cierre')],
  w=('rumbo-w','El administrador ve todas las rutas juntas, desde el computador'),
  k=[('Para quién','Distribuidoras y vendedores que salen a terreno con su stock.'),('Qué incluye','Pedidos, clientes por día de visita, cobranza, stock, traspasos entre vendedores, caja, cierre y tablero de ventas.'),('Qué necesitas','Un teléfono Android. Para imprimir, una impresora térmica Bluetooth compatible.'),('Cómo se empieza','Se cargan productos, precios y clientes desde Excel.')]),
 dict(id='catalogo', n='Catálogo', q='Pedidos por WhatsApp', f='#a83211', t='#fff', a='#ffd38a',
  h='Tus clientes arman el pedido solos',
  d='Un catálogo con tus productos, precios y ofertas que el cliente abre con un enlace o un QR. Elige, revisa el total y te manda el pedido por WhatsApp.',
  p=['Un solo QR que sirve siempre', 'Las ofertas aparecen primero', 'El pedido llega escrito y con el total'],
  g=[('catalogo-1','Portada con las ofertas de la semana'),('catalogo-2','Productos con precio por unidad y por display'),('catalogo-3','El cliente revisa su pedido antes de enviarlo')],
  k=[('Para quién','Quien recibe pedidos por WhatsApp y repite precios todo el día.'),('Qué incluye','Buscador, categorías, ofertas, productos sin stock marcados y pedido por WhatsApp o QR.'),('Qué necesitas','Tu lista de productos con precios. Las fotos son opcionales.'),('Cómo se actualiza','Desde Rumbo: cambias un precio y el catálogo queda al día.')]),
 dict(id='pos', n='RUTA360 POS', q='Caja para locales', f='#bfe3d2', t='#0a3428', a='#0a5f48',
  h='La caja del local, sin depender de internet',
  d='Punto de venta para Windows con fotos, pantalla táctil y control de stock. Todo queda en el computador del local, sin servidor.',
  p=['Cobra en efectivo, tarjeta o transferencia', 'Vende por unidad o por kilo', 'Sugiere qué comprar antes de que falte'],
  g=[('pos-1','Venta: toca la foto o pasa el lector de código'),('pos-2','Cobro con vuelto, redondeo y pago mixto'),('pos-3','Panel de ventas, medios de pago y horas de más movimiento'),('pos-4','Sugerido de compra por proveedor')],
  k=[('Para quién','Almacenes, minimarkets, botillerías y verdulerías.'),('Qué incluye','Ventas, stock, compras a proveedores, varios cajeros con permisos, cierre de caja con correo al dueño y varias cajas en red en el mismo local.'),('Qué necesitas','Un computador con Windows. Lector de código, impresora térmica y cajón son opcionales.'),('Ten en cuenta','Imprime un comprobante interno. No emite boleta electrónica.')]),
 dict(id='agroscan', n='Veriload', q='Recepción de mercadería', f='#0c3539', t='#fff', a='#5fe0c0',
  h='Recibe cientos de cajas y cuadra con la factura',
  d='Lee la etiqueta de cada caja con la cámara, toma el peso exacto y suma los kilos por producto. Si falta o sobra algo contra la factura, lo ves mientras recibes.',
  p=['Peso exacto leído de la etiqueta', 'Avisa si una caja se escanea dos veces', 'Muestra la diferencia con la factura por producto'],
  g=[('agroscan-1','Recepción en curso: cuánto llegó y cuánto falta'),('agroscan-2','Cada caja se aprueba o se marca para revisar'),('agroscan-3','Cuadre con la factura, producto por producto'),('agroscan-4','Todas las cajas, con peso y fecha de elaboración')],
  k=[('Para quién','Quien recibe carnes, aves o fiambres en cajas de peso variable.'),('Qué incluye','Lectura con cámara, cuadre con factura, avisos de vencimiento, usuarios con PIN y exportación a Excel.'),('Qué necesitas','Un teléfono con cámara. No requiere lector aparte.'),('Cómo se empieza','Se prueba con etiquetas de tus proveedores para confirmar que se leen bien.')]),
 dict(id='carteleria', n='Cartelería', q='Carteles y ofertas', f='#ffc61a', t='#10264d', a='#10264d',
  h='Carteles de oferta listos para imprimir en minutos',
  d='Escribes el producto y el precio, o cargas tu Excel, y la app diseña el cartel. Descargas el PDF para imprimir o la imagen para compartir.',
  p=['20 campañas: oferta, asado, navidad, verano y más', 'Calcula el precio por kilo o por litro', 'Cada cartel puede llevar un QR'],
  g=[('carteleria-1','Todos los carteles del local en una lista'),('carteleria-2','Cambias el texto o el diseño y lo ves al instante')],
  m=['cartel-1','cartel-2','cartel-3','cartel-4','cartel-5','cartel-6','cartel-7','cartel-8'],
  k=[('Para quién','Supermercados, distribuidoras y locales que cambian ofertas seguido.'),('Qué incluye','Carga desde Excel, ilustraciones, fotos con fondo removido, varios formatos de impresión y catálogos en PDF.'),('Qué necesitas','Un teléfono o computador, y una impresora para los carteles.'),('Quién la usa','Cada persona entra con su clave y tú decides qué puede hacer.')]),
 dict(id='redes', n='Maletín de Redes', q='Soporte de redes', f='#0b4fb3', t='#fff', a='#ffb27a',
  h='Un cliente llama sin internet y la respuesta está a mano',
  d='Todo lo que un técnico necesita cuando suena el teléfono: guías por problema, ficha del cliente, autorización firmada, revisión de equipos e informe en PDF.',
  p=['Guías para resolver mientras hablas', 'Marca en color los riesgos de cada equipo', 'Informe en PDF para el cliente'],
  g=[('redes-1','Se parte por el problema del cliente'),('redes-2','Equipos encontrados y sus puertos, por prioridad'),('redes-3','Comandos listos para copiar'),('redes-4','Cada trabajo guarda guía, autorización, escaneo e informe')],
  k=[('Para quién','Técnicos y administradores de redes, y empresas que necesitan ese servicio.'),('Qué incluye','Diagnóstico guiado, fichas, calculadora de subredes, lectura de escaneos y PDF.'),('Qué necesitas','Un teléfono. Funciona sin internet.'),('Seguridad','Los datos de clientes se guardan cifrados con una clave maestra.')]),
 dict(id='etiquetas', n='Etiquetas Nutricionales', q='Sellos y tabla nutricional', f='#f4e7d0', t='#1d1610', a='#b3341f',
  h='Tu producto con su tabla nutricional y sus sellos',
  d='Anotas la receta con sus gramos y la app calcula los valores por 100 g y por porción, avisa qué sellos ALTO EN corresponden y arma la etiqueta para imprimir.',
  p=['Calcula la tabla nutricional desde tu receta', 'Avisa si lleva sellos ALTO EN y los dibuja', 'Imprime en rollo térmico o en etiquetas de varios tamaños'],
  g=[('etiquetas-1','La etiqueta lista: sellos, tabla e ingredientes'),('etiquetas-2','Cada valor contra su límite, por 100 g'),('etiquetas-3','La receta, con el peso de cada ingrediente'),('etiquetas-4','Con menos azúcar, un sello menos')],
  w=('etiquetas-w','En el computador ves la receta, los sellos y la etiqueta juntos'),
  k=[('Para quién','Quien elabora y vende sus propios alimentos: pastelerías, panaderías, cocinerías y emprendedores.'),('Qué incluye','Recetas, cálculo por 100 g y por porción, los cuatro sellos, lista de ingredientes, código de barras y varios tamaños de etiqueta.'),('Qué necesitas','Un computador o teléfono con navegador y una impresora de etiquetas. Funciona sin internet.'),('Ten en cuenta','Es una ayuda de cálculo. Antes de vender, confirma la etiqueta con un nutricionista o con la Seremi de Salud.')]),
]
SIETE = list(APPS)  # las del recorrido y del video; la portada anterior solo muestra estas
APPS.append(dict(id='credenciales', n='ID Card Studio', q='Credenciales de identificación', f='#dfa93a', t='#12352b', a='#12352b',
  h='La credencial de tu gente, lista en minutos',
  d='Eliges una plantilla, pones la foto y los datos, y la app arma la credencial con su QR. La descargas en PDF o imagen y cualquiera puede comprobar si sigue vigente.',
  p=['Siete plantillas que puedes cambiar por completo', 'QR para comprobar si la credencial es válida', 'Carga a todo tu personal desde Excel'],
  g=[('credenciales-1','La credencial lista, por los dos lados'),('credenciales-3','Cambias textos, fotos y colores a tu gusto'),('credenciales-2','Partes desde una plantilla'),('credenciales-4','Todas las credenciales, con su estado y vencimiento')],
  u='../credenciales-prueba/',
  k=[('Para quién','Empresas, colegios, eventos y contratistas que identifican a su gente.'),('Qué incluye','Editor visual, QR y código de barras, carga desde Excel, vencimientos, renovación y verificación pública.'),('Qué necesitas','Un teléfono o computador con internet, y una impresora si la quieres en papel o PVC.'),('Quién la usa','Cada persona entra con su cuenta autorizada y tú decides qué puede hacer.')]))
WS = '<svg class="ws" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>'  # logo oficial, desde simple-icons
LETRA = '<svg class="la" viewBox="4 6 56 52" aria-hidden="true"><path fill="#17915a" d="M4 58 24 6h13L18 58z"/><path fill="#ff6a1a" d="M60 58 40 6H27l19 52z"/><path fill="#ffc61a" d="M21.500 40h21l3.300 9H18.200z"/></svg>'
arch = lambda a: {'agroscan': 'veriload'}.get(a['id'], a['id'])  # la ficha cambió de nombre; el id interno sigue
def marca(resto): return f'<span class="oc">A{resto}</span><span aria-hidden="true">{LETRA}{resto}</span>'
def wa(t): return f'https://wa.me/{WA}?text={quote(t)}'
def pedir(a): return wa(f'Hola, vi {a["n"]} en avaldiviai.cl y quiero una demostración.')
def var(a): return f'--f:{a["f"]};--t:{a["t"]};--a:{a["a"]}'
def ancho(i): return i.startswith('pos-') or i.endswith('-w')
def img(i, alt, b, lazy=True):
    w, h = (1500, 938) if ancho(i) else (820, 531) if i.startswith('cartel-') else (620, 1342)
    return f'<img src="{b}img/{i}.webp" width="{w}" height="{h}" alt="{e(alt)}"{" loading=lazy" if lazy else ""}>'

def pagina(titulo, desc, og, url, busca, cuerpo, b, inicio):
    return f'''<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8">
<title>{e(titulo)}</title>
<meta name="claude:search" content="{e(busca)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#101715">
<link rel="icon" href="{b}img/icono.svg" type="image/svg+xml"><link rel="alternate icon" href="{b}img/icono.png"><link rel="apple-touch-icon" href="{b}img/icono.png">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_CL">
<meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITIO}apps/img/{og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="{b}archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{b}vitrina.css">
</head><body>
<a class="salto" href="#contenido">Ir al contenido</a>
<header class="top"><a class="marca" href="{inicio}">{marca("valdivia")}</a><a class="btn wa chico" href="#mensaje">{WS}<span><i>Déjame un </i>mensaje</span></a></header>
<main id="contenido">{cuerpo}</main>
<a class="btn wa flota no" href="#mensaje">{WS}<span>Déjame un mensaje</span></a>
<footer><p class="gran">{marca('valdivia')}</p><p>© 2026 Anibal Valdivia. Todos los derechos reservados.</p><p>Punta Arenas, Chile</p><p>Las pantallas usan clientes, precios y productos ficticios.</p></footer>
<dialog id="visor" aria-label="Pantalla ampliada"><button type="button" class="cerrar">Cerrar</button><img alt=""></dialog>
<script defer src="{b}gsap.min.js"></script><script defer src="{b}ScrollTrigger.min.js"></script><script defer src="{b}vitrina.js"></script>{'<script defer src="pruebas.js"></script>' if not b and 'data-demo' in cuerpo else ""}
</body></html>
'''
def lomo(a):
    i = a['g'][0][0]
    return f'<a class="lomo{" ancha" if ancho(i) else ""}{" abre" if a is APPS[0] else ""}{" dos" if len(a["n"]) > 16 else ""}" href="apps/{arch(a)}.html" style="{var(a)};view-transition-name:v-{a["id"]}"><span class="tx"><b>{a["n"]}</b><small>{a["q"]}</small></span>{img(i,"","apps/",False)}</a>'
def capitulo(a):
    return f'''<section class="cap" id="{a["id"]}" style="{var(a)}"><div class="in"><div class="dice"><p class="nom">{a["n"]}</p><h2>{a["h"]}</h2>
<ul>{"".join(f"<li>{x}</li>" for x in a["p"])}</ul><p class="acc"><a class="btn" href="apps/{arch(a)}.html#probar">Probar {a["n"]}</a><a class="lnk" href="#mensaje" data-app="{a["n"]}">Pedir demostración</a></p></div>{escena(a["id"], "apps/img/")}</div></section>'''
def mensaje(t, a=None):
    ops = ''.join(f'<label class="op"><input type="checkbox" name="app" value="{x["n"]}"{" checked" if a and x["id"] == a["id"] else ""}><span>{x["n"]}</span></label>' for x in APPS)
    hs = ''.join(f'<label class="op"><input type="radio" name="hora" value="{v}"{" checked" if k == 0 else ""}><span>{l}</span></label>' for k, (l, v) in enumerate([('A cualquier hora','a cualquier hora'),('En la mañana','en la mañana'),('En la tarde','en la tarde'),('Después de las 19:00','después de las 19:00')]))
    return f'''<section class="fin" id="mensaje"><div class="in"><div class="izq"><h2>{t}</h2><p>Cuéntame qué te está haciendo perder tiempo o plata y te muestro la app funcionando con tus propios productos. Deja tu mensaje a cualquier hora y te respondo por WhatsApp.</p>
<form id="fm" autocomplete="on"><label class="cp" for="f-nom">Tu nombre<input id="f-nom" name="name" autocomplete="name" maxlength="60" enterkeyhint="next"></label>
<label class="cp" for="f-neg"><span>Tu negocio <em>(opcional)</em></span><input id="f-neg" name="organization" autocomplete="organization" maxlength="80" placeholder="Ej.: minimarket en Puerto Natales"></label>
<fieldset><legend>¿Qué te interesa?</legend><div class="ops">{ops}</div></fieldset><fieldset><legend>¿Cuándo te acomoda que te responda?</legend><div class="ops">{hs}</div></fieldset>
<label class="cp" for="f-msg"><span>Cuéntame qué necesitas <em>(opcional)</em></span><textarea id="f-msg" rows="3" maxlength="500"></textarea></label></form></div>
<div class="prev"><p class="ptt">Así me llegará tu mensaje</p><div class="chatv"><p class="chc"><img src="{"" if a else "apps/"}img/icono.svg" alt="" width="46" height="46"><span><b>Anibal Valdivia</b>Avaldivia, apps para negocios</span></p><div class="burb" id="burb" aria-live="off">Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.</div></div>
<a class="btn wa" id="enviar" href="{pedir(a) if a else wa("Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.")}">{WS}Enviar por WhatsApp</a><p class="err" id="err" role="alert"></p>
<p class="num">Se abre tu WhatsApp con el mensaje escrito. Esta página no guarda tus datos.<br>Mi número: <a href="{wa("Hola Anibal, vi tus apps en avaldiviai.cl.")}">+56 9 7566 2920</a></p></div></div></section>'''
import json
VID = json.loads((R/'_vitrina'/'videos.json').read_text(encoding='utf8'))
def video(k, b, dur, extra=''):
    return f'<div class="vid"><video src="{b}video/{k}.mp4" poster="{b}video/{k}.webp" width="1080" height="1920" preload="none" playsinline controls aria-label="Video de demostración, {dur} segundos, sin voz: el texto va en pantalla"></video><button type="button" class="play" aria-label="Reproducir video"><svg viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z"/></svg></button></div>'
def enaccion(a):
    if a['id'] not in VID: return ''
    v = VID[a['id']]
    return f'<section class="accion" id="video"><div class="in">{video(a["id"], "", v["dur"])}<div><h2>Mírala en acción en {v["dur"]} segundos</h2><p>Es la app real, con datos ficticios. Toca una parte para saltar a ella.</p><ol class="hitos">' + ''.join(f'<li><button type="button" data-seg="{t}">{x}</button></li>' for t, x in v['c']) + '</ol></div></div></section>'
PR = dict(rumbo='Haz la ruta de hoy', catalogo='Arma un pedido como si fueras el cliente', pos='Cobra una venta', agroscan='Recibe un camión de mercadería', carteleria='Haz un cartel con el nombre de tu local', redes='Atiende a un cliente que llama', etiquetas='Cambia la receta y mira los sellos')
def prueba(a):
    if a.get('u'): return f'<section class="prueba" id="probar"><div class="in"><h2>Crea una credencial ahora</h2><p>Se abre una muestra con datos ficticios. Puedes crear y personalizar credenciales, pero no guardarlas ni descargarlas.</p><p class="acc"><a class="btn" href="{a["u"]}">Abrir la muestra</a></p></div></section>'
    return f'<section class="prueba" id="probar" hidden><div class="in"><h2>{PR[a["id"]]}</h2><p>Úsala aquí mismo. Es una muestra simplificada con datos ficticios y no guarda nada.</p><div class="demo d-{a["id"]}" data-demo="{a["id"]}"></div></div></section>'
def ficha(a):
    b = ''; ix = APPS.index(a); s = APPS[(ix + 1) % len(APPS)]
    fig = ''.join(f'<figure class="{"ancha" if ancho(i) else ""}"><button type="button" class="ver" aria-label="Ampliar: {e(t)}">{img(i,t,b,k>1)}</button><figcaption>{t}</figcaption></figure>' for k, (i, t) in enumerate(a['g']))
    extra = f'<section class="plana"><div class="in"><h2>{a["w"][1]}</h2><button type="button" class="ver" aria-label="Ampliar">{img(a["w"][0],a["w"][1],b)}</button></div></section>' if a.get('w') else ''
    if a.get('m'): extra = '<section class="plana"><div class="in"><h2>Carteles hechos con la app</h2><div class="rej">' + ''.join(f'<button type="button" class="ver" aria-label="Ampliar cartel">{img(i,"Cartel de oferta de ejemplo",b)}</button>' for i in a['m']) + '</div></div></section>'
    return f'''<article style="{var(a)}"><section class="cab" style="view-transition-name:v-{a["id"]}"><div class="{"corta" if len(a["g"]) < 4 else ""}"><div class="in"><a class="volver" href="../index.html">Todas las apps</a><p class="nom">{a["n"]}, {a["q"][0].lower()+a["q"][1:]}</p><h1>{a["h"]}</h1><p class="baj">{a["d"]}</p>
<p class="acc"><a class="btn" href="#probar">Probarla ahora</a><a class="btn wa" href="#mensaje">{WS}Pedir demostración</a><button type="button" class="lnk" data-compartir="{SITIO}apps/{arch(a)}.html" data-titulo="{a["n"]}">Compartir esta ficha</button></p></div>
{'<p class="flechas"><button type="button" data-mueve="-1" aria-label="Pantalla anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-mueve="1" aria-label="Pantalla siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></p>' if len(a["g"]) > 3 else ''}<div class="tira" tabindex="0" role="region" aria-label="Pantallas de {a["n"]}">{fig}</div></div></section>
{enaccion(a)}{prueba(a)}{extra}<section class="datos"><div class="in"><dl>{"".join(f"<div><dt>{x}</dt><dd>{y}</dd></div>" for x, y in a["k"])}</dl></div></section></article>
{mensaje('¿Quieres verla con tus productos?', a)}<a class="sig" style="{var(s)}" href="{arch(s)}.html"><span>Siguiente: <b>{s["n"]}</b></span><span>{s["q"]}</span></a>'''

d = 'Adiós al cuaderno. Siete apps que ponen a la vista tus pedidos, cobros, stock y mercadería antes de que un olvido te cueste plata. Pruébalas en línea.'
inicio = f'''<section class="hero"><div class="in"><h1><span class="oc">A</span>{LETRA}diós al cuaderno</h1><p>Pedidos, cobros, stock y mercadería a la vista, antes de que un olvido te cueste plata. Prueba las siete apps aquí mismo.</p><p class="acc"><button type="button" class="btn osc" id="abreVideo"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.500v15l13-7.500z"/></svg>Míralas en 36 segundos</button></p></div>
<nav class="marcas" aria-label="Ir a una app">{"".join(f'<a href="#{a["id"]}" style="{var(a)}"><span>{a["n"]}</span></a>' for a in SIETE)}</nav><nav class="libro" aria-label="Apps">{"".join(map(lomo, SIETE))}</nav></section>{"".join(map(capitulo, SIETE))}{mensaje("¿Te sirve alguna para tu negocio?")}<dialog id="cine" aria-label="Video de presentación"><button type="button" class="cerrar">Cerrar</button>{video("todas", "apps/", 36)}</dialog>'''
# la portada vigente la genera dia.py; esta es la anterior ("libro"), guardada en anterior/
def respaldo(h, encoding='utf8'): (R/'anterior').mkdir(exist_ok=True); (R/'anterior/index.html').write_text(h.replace('"apps/', '"../apps/').replace('href="index.html"', 'href="../"').replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'))
respaldo(pagina('Avaldivia: apps para ventas y comercio', d, 'og-inicio.jpg', SITIO, 'Vitrina o portafolio de siete apps para negocios chilenos: venta en ruta, catálogo con pedidos, punto de venta, recepción de cajas, carteles de oferta, soporte de redes y etiquetas nutricionales. Se recorre como un libro de lomos de color, con pantallas de cada app y contacto para pedir demostración.', inicio, 'apps/', 'index.html'), encoding='utf8')
for a in APPS:
    (R/'apps'/f'{arch(a)}.html').write_text(pagina(f'{a["n"]}: {a["q"][0].lower()+a["q"][1:]}', a['d'], f'og-{a["id"]}.jpg', f'{SITIO}apps/{arch(a)}.html', f'Ficha de {a["n"]}. {a["d"]} Muestra pantallas, qué incluye y qué se necesita, con contacto para pedir demostración.', ficha(a), '', '../index.html'), encoding='utf8')
print('Listo:', 1 + len(APPS), 'páginas')

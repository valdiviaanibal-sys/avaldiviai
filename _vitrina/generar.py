"""Genera la vitrina de avaldiviai.cl: index.html y una ficha por app en apps/.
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
 dict(id='agroscan', n='AGROSCAN', q='Recepción de mercadería', f='#0c3539', t='#fff', a='#5fe0c0',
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
  d='La herramienta con la que atiendo trabajos de redes: guías por problema, ficha del cliente, autorización firmada, revisión de equipos e informe en PDF.',
  p=['Guías para resolver mientras hablas', 'Marca en color los riesgos de cada equipo', 'Informe en PDF para el cliente'],
  g=[('redes-1','Se parte por el problema del cliente'),('redes-2','Equipos encontrados y sus puertos, por prioridad'),('redes-3','Comandos listos para copiar'),('redes-4','Cada trabajo guarda guía, autorización, escaneo e informe')],
  k=[('Para quién','Técnicos y administradores de redes, y empresas que necesitan ese servicio.'),('Qué incluye','Diagnóstico guiado, fichas, calculadora de subredes, lectura de escaneos y PDF.'),('Qué necesitas','Un teléfono. Funciona sin internet.'),('Seguridad','Los datos de clientes se guardan cifrados con una clave maestra.')]),
]
WS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.3 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2c0 1.2.9 2.3 1 2.5.1.1 1.7 2.6 4.1 3.7 1.5.6 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.4z"/></svg>'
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
<link rel="icon" href="{b}img/icono.png"><link rel="apple-touch-icon" href="{b}img/icono.png">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_CL">
<meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITIO}apps/img/{og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="{b}archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{b}vitrina.css">
</head><body>
<a class="salto" href="#contenido">Ir al contenido</a>
<header class="top"><a class="marca" href="{inicio}">Avaldivia</a><a class="btn chico" href="#mensaje">{WS}Déjame un mensaje</a></header>
<main id="contenido">{cuerpo}</main>
<a class="btn flota no" href="#mensaje">{WS}<span>Déjame un mensaje</span></a>
<footer><p>© 2026 Anibal Valdivia. Todos los derechos reservados.</p><p>Punta Arenas, Chile</p><p>Las pantallas usan clientes, precios y productos ficticios.</p></footer>
<dialog id="visor" aria-label="Pantalla ampliada"><button type="button" class="cerrar">Cerrar</button><img alt=""></dialog>
<script defer src="{b}gsap.min.js"></script><script defer src="{b}ScrollTrigger.min.js"></script><script defer src="{b}vitrina.js"></script>
</body></html>
'''
def lomo(a):
    i = a['g'][0][0]
    return f'<a class="lomo{" ancha" if ancho(i) else ""}{" abre" if a is APPS[0] else ""}" href="apps/{a["id"]}.html" style="{var(a)};view-transition-name:v-{a["id"]}"><span class="tx"><b>{a["n"]}</b><small>{a["q"]}</small></span>{img(i,"","apps/",False)}</a>'
def capitulo(a):
    return f'''<section class="cap" id="{a["id"]}" style="{var(a)}"><div class="in"><div class="dice"><p class="nom">{a["n"]}</p><h2>{a["h"]}</h2>
<ul>{"".join(f"<li>{x}</li>" for x in a["p"])}</ul><p class="acc"><a class="btn" href="apps/{a["id"]}.html">Ver {a["n"]} por dentro</a><a class="lnk" href="#mensaje" data-app="{a["n"]}">Pedir demostración</a></p></div>{escena(a["id"], "apps/img/")}</div></section>'''
def mensaje(t, a=None):
    ops = ''.join(f'<label class="op"><input type="checkbox" name="app" value="{x["n"]}"{" checked" if a and x["id"] == a["id"] else ""}><span>{x["n"]}</span></label>' for x in APPS)
    hs = ''.join(f'<label class="op"><input type="radio" name="hora" value="{v}"{" checked" if k == 0 else ""}><span>{l}</span></label>' for k, (l, v) in enumerate([('A cualquier hora','a cualquier hora'),('En la mañana','en la mañana'),('En la tarde','en la tarde'),('Después de las 19:00','después de las 19:00')]))
    return f'''<section class="fin" id="mensaje"><div class="in"><div class="izq"><h2>{t}</h2><p>Muchas veces ando en ruta y no alcanzo a contestar llamadas. Déjame un mensaje por WhatsApp con estos datos y te respondo cuando me desocupe.</p>
<form id="fm" autocomplete="on"><label class="cp" for="f-nom">Tu nombre<input id="f-nom" name="name" autocomplete="name" maxlength="60" enterkeyhint="next"></label>
<label class="cp" for="f-neg"><span>Tu negocio <em>(opcional)</em></span><input id="f-neg" name="organization" autocomplete="organization" maxlength="80" placeholder="Ej.: minimarket en Puerto Natales"></label>
<fieldset><legend>¿Qué te interesa?</legend><div class="ops">{ops}</div></fieldset><fieldset><legend>¿Cuándo te acomoda que te responda?</legend><div class="ops">{hs}</div></fieldset>
<label class="cp" for="f-msg"><span>Cuéntame qué necesitas <em>(opcional)</em></span><textarea id="f-msg" rows="3" maxlength="500"></textarea></label></form></div>
<div class="prev"><p class="ptt">Así me llegará tu mensaje</p><div class="burb" id="burb" aria-live="off">Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.</div>
<a class="btn" id="enviar" href="{pedir(a) if a else wa("Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.")}">{WS}Enviar por WhatsApp</a><p class="err" id="err" role="alert"></p>
<p class="num">Se abre tu WhatsApp con el mensaje escrito. Esta página no guarda tus datos.<br>Mi número: <a href="{wa("Hola Anibal, vi tus apps en avaldiviai.cl.")}">+56 9 7566 2920</a></p></div></div></section>'''
def ficha(a):
    b = ''; ix = APPS.index(a); s = APPS[(ix + 1) % len(APPS)]
    fig = ''.join(f'<figure class="{"ancha" if ancho(i) else ""}"><button type="button" class="ver" aria-label="Ampliar: {e(t)}">{img(i,t,b,k>1)}</button><figcaption>{t}</figcaption></figure>' for k, (i, t) in enumerate(a['g']))
    extra = f'<section class="plana"><div class="in"><h2>{a["w"][1]}</h2><button type="button" class="ver" aria-label="Ampliar">{img(a["w"][0],a["w"][1],b)}</button></div></section>' if a.get('w') else ''
    if a.get('m'): extra = '<section class="plana"><div class="in"><h2>Carteles hechos con la app</h2><div class="rej">' + ''.join(f'<button type="button" class="ver" aria-label="Ampliar cartel">{img(i,"Cartel de oferta de ejemplo",b)}</button>' for i in a['m']) + '</div></div></section>'
    return f'''<article style="{var(a)}"><section class="cab" style="view-transition-name:v-{a["id"]}"><div class="{"corta" if len(a["g"]) < 4 else ""}"><div class="in"><a class="volver" href="../index.html">Todas las apps</a><p class="nom">{a["n"]}, {a["q"][0].lower()+a["q"][1:]}</p><h1>{a["h"]}</h1><p class="baj">{a["d"]}</p>
<p class="acc"><a class="btn" href="#mensaje">{WS}Pedir demostración</a><button type="button" class="lnk" data-compartir="{SITIO}apps/{a["id"]}.html" data-titulo="{a["n"]}">Compartir esta ficha</button></p></div>
{'<p class="flechas"><button type="button" data-mueve="-1" aria-label="Pantalla anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-mueve="1" aria-label="Pantalla siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></p>' if len(a["g"]) > 3 else ''}<div class="tira" tabindex="0" role="region" aria-label="Pantallas de {a["n"]}">{fig}</div></div></section>
{extra}<section class="datos"><div class="in"><dl>{"".join(f"<div><dt>{x}</dt><dd>{y}</dd></div>" for x, y in a["k"])}</dl></div></section></article>
{mensaje('¿Quieres verla con tus productos?', a)}<a class="sig" style="{var(s)}" href="{s["id"]}.html"><span>Siguiente: <b>{s["n"]}</b></span><span>{s["q"]}</span></a>'''

d = 'Seis herramientas para vender en ruta, recibir pedidos, atender la caja, controlar mercadería, hacer carteles y dar soporte de redes. Mira sus pantallas y pide una demostración.'
inicio = f'''<section class="hero"><div class="in"><h1>Apps para vender, cobrar y recibir mercadería</h1><p>Las hago en Punta Arenas, desde el trabajo en terreno. Toca una para verla por dentro.</p></div>
<nav class="libro" aria-label="Apps">{"".join(map(lomo, APPS))}</nav></section>{"".join(map(capitulo, APPS))}{mensaje("¿Te sirve alguna para tu negocio?")}'''
(R/'index.html').write_text(pagina('Avaldivia: apps para ventas y comercio', d, 'og-inicio.jpg', SITIO, 'Vitrina o portafolio de seis apps para negocios chilenos: venta en ruta, catálogo con pedidos, punto de venta, recepción de cajas, carteles de oferta y soporte de redes. Se recorre como un libro de lomos de color, con pantallas de cada app y contacto para pedir demostración.', inicio, 'apps/', 'index.html'), encoding='utf8')
for a in APPS:
    (R/'apps'/f'{a["id"]}.html').write_text(pagina(f'{a["n"]}: {a["q"][0].lower()+a["q"][1:]}', a['d'], f'og-{a["id"]}.jpg', f'{SITIO}apps/{a["id"]}.html', f'Ficha de {a["n"]}. {a["d"]} Muestra pantallas, qué incluye y qué se necesita, con contacto para pedir demostración.', ficha(a), '', '../index.html'), encoding='utf8')
print('Listo:', 1 + len(APPS), 'páginas')

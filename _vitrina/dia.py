"""Portada en 3D "Un día de trabajo". Genera index.html (con --nueva, una copia de prueba en nueva/).
Textos y datos aquí; escena en dia/mundo.js; comportamiento en dia/pagina.js."""
import sys, json, urllib.parse as u, pathlib
RAIZ = pathlib.Path(__file__).resolve().parent.parent
WA = "https://wa.me/56975662920?text="
wa = lambda t: WA + u.quote(t)
APPS = [  # id, hora, nombre, oficio, titular, texto, nota, segundos, fondo, tinta, acento, para quién, qué necesitas
 ("agroscan","07:30","Veriload","Recepción de mercadería","Llega el camión y los kilos se suman solos","La cámara lee la etiqueta de cada caja, toma el peso exacto y lo compara con la factura. Si falta o sobra algo, lo ves mientras recibes.","",21,"#0c3539","#fff","#5fe0c0","Quien recibe carnes, aves o fiambres en cajas de peso variable","Un teléfono con cámara"),
 ("etiquetas","08:45","Etiquetas Nutricionales","Sellos y tabla nutricional","La horneada sale con su tabla y sus sellos","Anotas la receta en gramos. La app calcula los valores, avisa qué sellos ALTO EN corresponden y deja la etiqueta lista para imprimir.","",23,"#f4e7d0","#1d1610","#b3341f","Quien elabora y vende sus propios alimentos","Un computador o teléfono y una impresora de etiquetas. Funciona sin internet"),
 ("carteleria","10:00","Cartelería","Carteles y ofertas","Cambió el precio y el cartel ya está en la vitrina","Escribes producto y precio, o cargas tu Excel. Eliges entre 20 campañas y descargas el PDF para imprimir.","",21,"#ffc61a","#10264d","#10264d","Supermercados, distribuidoras y locales que cambian ofertas seguido","Un teléfono o computador, y una impresora"),
 ("rumbo","11:30","Rumbo","Venta en ruta","El vendedor sabe a quién visitar y quién le debe","Toma pedidos aunque no haya señal, cobra, imprime el comprobante por Bluetooth y ve cuánto le falta para la meta.","",23,"#0b4a39","#fff","#ffb48a","Distribuidoras y vendedores que salen a terreno con su stock","Un teléfono Android. Funciona sin señal"),
 ("catalogo","15:00","Catálogo","Pedidos por WhatsApp","El pedido te llega escrito y sumado","Tu cliente abre un enlace o un QR, elige y te lo manda por WhatsApp. Tú dejas de repetir precios todo el día.","",20,"#a83211","#fff","#ffd38a","Quien recibe pedidos por WhatsApp","Tu lista de productos con precios. Las fotos son opcionales"),
 ("redes","17:40","Maletín de Redes","Soporte de redes","Se cae internet y sabes qué preguntar","Guías por problema para resolver mientras hablas, riesgos de cada equipo marcados en color e informe en PDF para el cliente.","",20,"#0b4fb3","#fff","#ffb27a","Técnicos y administradores de redes","Un teléfono. Funciona sin internet"),
 ("pos","21:30","RUTA360 POS","Caja para locales","Cierras la caja y el resumen le llega al dueño","Cobra en efectivo, tarjeta o transferencia sin depender de internet. Al cerrar, el resumen se imprime y sale por correo.","No emite boleta electrónica.",22,"#bfe3d2","#0a3428","#0a5f48","Almacenes, minimarkets, botillerías y verdulerías","Un computador con Windows. Lector, impresora y cajón son opcionales"),
]
# apps sin parada en la calle 3D ni video: van en la lista, el formulario y el pie
EXTRA = [("credenciales","","ID Card Studio","Credenciales de identificación","","","",0,"#dfa93a","#12352b","#12352b","Empresas, colegios, eventos y contratistas que identifican a su gente","Un teléfono o computador con internet, y una impresora")]
TODAS = EXTRA + APPS
CORTO = {"etiquetas":"Etiquetas","redes":"Redes","pos":"POS"}
N = {a[0]: a[2] for a in APPS}
RUBROS = [("Almacén o minimarket",{"pos":"Para vender, controlar stock y cerrar la caja","carteleria":"Para mostrar las ofertas de la semana","catalogo":"Para recibir pedidos escritos por WhatsApp"}),
 ("Distribuidora",{"rumbo":"Para que cada vendedor lleve su ruta","catalogo":"Para que tus clientes pidan solos","agroscan":"Para cuadrar los kilos que recibes","carteleria":"Para apoyar las ofertas en cada local"}),
 ("Carnicería",{"agroscan":"Para cuadrar cada caja con la factura","pos":"Para vender por kilo","carteleria":"Para el cartel del corte en oferta"}),
 ("Panadería o cocina",{"etiquetas":"Para la tabla nutricional y los sellos","pos":"Para cobrar en el mesón","catalogo":"Para tomar encargos por WhatsApp"}),
 ("Supermercado",{"carteleria":"Para cambiar carteles en minutos","agroscan":"Para recibir carnes sin sumar a mano","etiquetas":"Para lo que elaboras en el local"}),
 ("Soporte técnico",{"redes":"Para atender, revisar y entregar el informe"})]
FAQ = [("¿Funcionan sin internet?","Rumbo guarda los pedidos en el teléfono y los envía cuando vuelve la señal. RUTA360 POS trabaja en el computador del local, sin servidor. El Maletín de Redes y las Etiquetas Nutricionales también funcionan sin conexión. El Catálogo necesita internet porque tu cliente lo abre desde su teléfono."),
 ("¿Puedo cargar lo que ya tengo en Excel?","Sí. Rumbo carga productos, precios y clientes desde Excel. Cartelería arma los carteles desde tu planilla. Veriload hace el camino contrario: te entrega en Excel todo lo que recibiste."),
 ("¿El POS emite boleta electrónica?","No. RUTA360 POS imprime un comprobante interno. Si necesitas boleta electrónica, sigues usando tu sistema de emisión para eso."),
 ("¿Tengo que comprar equipos?","Para la mayoría basta el teléfono que ya usas. El POS necesita un computador con Windows. La impresora solo hace falta si quieres imprimir carteles, etiquetas o comprobantes."),
 ("¿Cuánto cuesta?","Depende de la app y del tamaño de tu negocio, por ejemplo cuántas rutas o cuántas cajas tienes. Escríbeme con ese dato y te doy un valor cerrado."),
 ("¿Puedo verla antes de decidir?","Sí. En la ficha de cada app hay una muestra para usar, y casi todas traen un video corto. Si te interesa, te la muestro funcionando con tus propios productos.")]
A = '<svg class="la" viewBox="4 6 56 52" aria-hidden="true"><path fill="#17915a" d="M4 58 24 6h13L18 58z"/><path fill="#ff6a1a" d="M60 58 40 6H27l19 52z"/><path fill="#ffc61a" d="M21.5 40h21l3.3 9H18.2z"/></svg>'
MARCA = f'<span class="oc">Avaldivia</span><span aria-hidden="true">{A}valdivia</span>'
WS = '<svg class="ws" aria-hidden="true"><use href="#ws"/></svg>'
SITIO = "https://avaldiviai.cl/"; ficha = lambda i, h="": f"{SITIO}apps/{ {'agroscan': 'veriload'}.get(i, i) }.html{h}"
DESC = "Ocho apps para recibir mercadería, vender en ruta, tomar pedidos, cobrar, cerrar la caja y hacer credenciales. Recorre un día completo de trabajo en una ciudad en 3D y mira cuál te sirve."

def parada(i, a):
    id, hora, nom, ofi, tit, txt, nota, seg, f, t, ac, *_ = a
    return f'''<section class="parada" id="{id}" data-p="{i+1}" aria-label="{hora}, {nom}" style="--f:{f};--t:{t};--a:{ac}"><div class="hueco"></div><div class="senal"><p class="hr"><time>{hora}</time><span><b>{nom}</b>{ofi}</span></p><div class="dice"><h2>{tit}</h2><p>{txt}{f' <b>{nota}</b>' if nota else ''}</p></div>
<p class="acc"><a class="b" href="{ficha(id,'#probar')}">Probar {CORTO.get(id,nom)}</a><a class="l" href="{ficha(id,'#video')}">Video de {seg} s</a><button type="button" class="l otra" data-otra="{i}">Otra pantalla</button><a class="l pide" href="#mensaje" data-pide="{nom}">Pedir demostración</a></p></div></section>'''

def pagina(pre, url, robots):
    ld = {"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":SITIO+"#org","name":"Avaldivia","url":SITIO,"logo":SITIO+"apps/img/icono.png","founder":{"@type":"Person","name":"Anibal Valdivia"},"areaServed":"CL","address":{"@type":"PostalAddress","addressLocality":"Punta Arenas","addressCountry":"CL"},"contactPoint":{"@type":"ContactPoint","telephone":"+56975662920","contactType":"sales","availableLanguage":"es"}},
      {"@type":"ItemList","name":"Apps de Avaldivia","itemListElement":[{"@type":"ListItem","position":i+1,"name":a[2],"url":ficha(a[0])} for i,a in enumerate(TODAS)]}]}
    tramo = "".join(f'<a href="#{a[0]}" data-t="{i+1}" style="--f:{a[8]};--t:{a[9]}"><span>{a[1]}</span> {CORTO.get(a[0],a[2])}</a>' for i,a in enumerate(APPS))
    filas = "".join(f'''<li style="--f:{a[8]};--t:{a[9]}"><a class="lam" href="{ficha(a[0])}"><b>{a[2]}</b>{a[3]}</a><p><b>Para quién</b>{a[11]}.</p><p><b>Qué necesitas</b>{a[12]}.</p><p class="ls"><a href="{ficha(a[0])}">Ver ficha</a><a href="{ficha(a[0],'#probar')}">Probar</a>{f'<a href="{ficha(a[0],"#video")}">Video</a>' if a[7] else ''}</p></li>''' for a in TODAS)
    menu = '<a href="#agroscan">Un día completo</a><a href="#rubro">¿Cuál me sirve?</a><a href="#cuaderno">Calculadora</a><a href="#apps">Las ocho apps</a><a href="#preguntas">Preguntas</a>'
    h = f'''<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8">
<title>Avaldivia: apps para vender, recibir y cobrar</title>
<meta name="claude:search" content="Sitio de Avaldivia, ocho apps para negocios chilenos, contado como un día de trabajo en una calle en 3D que se recorre deslizando hacia el lado: un camión pasa por bodega, panadería, supermercado, ruta, almacén, soporte de redes y minimarket mientras cambia la luz. Incluye selector por rubro, calculadora de horas perdidas, fichas, preguntas y contacto por WhatsApp.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{DESC}"><meta name="theme-color" content="#101715">{robots}
<link rel="icon" href="apps/img/icono.svg" type="image/svg+xml"><link rel="alternate icon" href="apps/img/icono.png"><link rel="apple-touch-icon" href="apps/img/icono.png"><link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_CL"><meta property="og:title" content="De la primera caja al cierre del día"><meta property="og:description" content="{DESC}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITIO}dia/img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="apps/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="dia/estilo.css?v=7">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="ws" viewBox="0 0 24 24"><path fill="currentColor" d="%%WS%%"/></symbol></svg>
<a class="salto" href="#contenido">Ir al contenido</a>
<header><div class="barra"><a class="marca" href="#inicio">{MARCA}</a><p class="reloj" aria-hidden="true"><span id="reloj">05:40</span></p><nav class="ancho" aria-label="Principal">{menu}</nav><a class="b wa" href="#mensaje" aria-label="Escríbeme por WhatsApp">{WS}<span>Escríbeme</span></a><details class="menu"><summary aria-label="Menú"><i></i></summary><nav aria-label="Menú">{menu}</nav></details></div><nav class="tramo" aria-label="Paradas del día">{tramo}</nav></header>
<main id="contenido"><section id="viaje" aria-label="Un día de trabajo, parada por parada"><div class="escena" id="escena"><picture><source media="(max-width: 47.99rem)" srcset="dia/img/m0.webp"><img id="foto" src="dia/img/d0.webp" alt="" fetchpriority="high"></picture><canvas aria-hidden="true"></canvas></div>
<div class="carril" id="carril" tabindex="0" role="group" aria-label="Desliza hacia el lado para recorrer el día"><section class="parada inicio" id="inicio" data-p="0"><div class="hueco"></div><div class="senal"><div class="dice"><h1>De la primera caja al cierre del día</h1><p>Apps para recibir mercadería, vender, tomar pedidos y cobrar. Desliza hacia el lado y recorre un día de trabajo.</p></div><p class="acc"><a class="b" href="#agroscan">Empezar el día</a><button type="button" class="b claro" id="cinebtn">Ver el video de 36 s</button><a class="l" href="{ficha("credenciales")}">Nueva: ID Card Studio</a></p></div></section>
{"".join(parada(i,a) for i,a in enumerate(APPS))}
<section class="parada noche" id="rubro" data-p="8" aria-label="¿Cuál es tu negocio?"><div class="hueco"></div><div class="senal"><div class="dice"><h2>¿Cuál es tu negocio?</h2><p id="pista">Elígelo y la calle enciende lo que te sirve.</p><div id="sirve" aria-live="polite"></div></div><div class="rubros" role="group" aria-label="Tipo de negocio">{"".join(f'<button type="button" aria-pressed="false" data-r="{i}">{r[0]}</button>' for i,r in enumerate(RUBROS))}</div></div></section></div>
<button type="button" class="fl ant" id="ant" aria-label="Parada anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="fl sig" id="sig" aria-label="Parada siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></section>
<section class="calc" id="cuaderno"><div class="in"><div><h2>¿Cuánto te cuesta anotar todo dos veces?</h2><p>Primero en el cuaderno, después en limpio. Pon tus números y mira cuánto se va al mes.</p>
<label for="c-min"><span>Minutos al día pasando pedidos, stock o cobros en limpio</span><output id="o-min" for="c-min">45 min</output></label><input id="c-min" type="range" min="5" max="240" step="5" value="45">
<label for="c-per"><span>Personas que lo hacen</span><output id="o-per" for="c-per">2</output></label><input id="c-per" type="range" min="1" max="20" value="2">
<label for="c-dia"><span>Días de trabajo al mes</span><output id="o-dia" for="c-dia">24</output></label><input id="c-dia" type="range" min="4" max="31" value="24">
<label for="c-val"><span>Cuánto vale una hora de trabajo, en pesos</span></label><input id="c-val" inputmode="numeric" autocomplete="off" value="4.000" maxlength="9"></div>
<div class="hoja" aria-live="polite"><p>Se van en papel</p><p class="gr"><b id="r-h">36</b> horas al mes</p><p class="gr2"><b id="r-p">$144.000</b> al mes</p><p id="r-j">Son 4,5 jornadas de 8 horas.</p><a class="b wa" id="r-wa" href="{wa('Hola Anibal, usé la calculadora de avaldiviai.cl.')}">{WS}Enviar este cálculo</a><small>Es una cuenta con tus datos, no una promesa de ahorro.</small></div></div></section>
<section class="lista" id="apps"><div class="in"><h2>Las ocho apps</h2><p>Cada ficha trae pantallas y una muestra que puedes usar ahora.</p><ul>{filas}</ul></div></section>
<section class="faq" id="preguntas"><div class="in"><h2>Lo que me preguntan antes de partir</h2><div>{"".join(f'<details><summary>{q}</summary><p>{r}</p></details>' for q,r in FAQ)}</div></div></section>
<section class="fin" id="mensaje"><div class="in"><div><h2>Cuéntame qué te quita más tiempo</h2><p>Hablas directo con quien hace las apps. Deja tu mensaje a cualquier hora y te respondo por WhatsApp.</p>
<form id="fm"><label for="f-nom">Tu nombre</label><input id="f-nom" autocomplete="name" maxlength="60"><label for="f-neg">Tu negocio (opcional)</label><input id="f-neg" autocomplete="organization" maxlength="80" placeholder="Ej.: minimarket en Puerto Natales">
<fieldset><legend>¿Qué app te interesa?</legend>{"".join(f'<label class="op" for="a-{a[0]}"><input type="checkbox" id="a-{a[0]}" value="{a[2]}"><span>{a[2]}</span></label>' for a in TODAS)}</fieldset>
<label for="f-msg">Qué necesitas (opcional)</label><textarea id="f-msg" rows="3" maxlength="500"></textarea></form></div>
<div class="previa"><p>Así me llega tu mensaje</p><p class="globo" id="globo">Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.</p><a class="b wa" id="enviar" href="{wa('Hola Anibal, vi tus apps en avaldiviai.cl y quiero una demostración.')}">{WS}Enviar por WhatsApp</a><p class="err" id="err" role="alert"></p><small>Se abre tu WhatsApp con el mensaje escrito. Esta página no guarda tus datos. Mi número: <a href="{wa('Hola Anibal, vi tus apps en avaldiviai.cl.')}">+56 9 7566 2920</a></small></div></div></section></main>
<footer><div class="in"><p class="gran">{MARCA}</p><nav aria-label="Apps">{"".join(f'<a href="{ficha(a[0])}">{a[2]}</a>' for a in TODAS)}</nav><p>© 2026 Anibal Valdivia. Todos los derechos reservados. Punta Arenas, Chile.</p><p>Las pantallas, los locales y los precios de la ciudad son ficticios.</p></div></footer>
<dialog id="cine" aria-label="Video de presentación"><button type="button" class="b claro">Cerrar</button><video src="apps/video/todas.mp4" poster="apps/video/todas.webp" width="1080" height="1920" preload="none" playsinline controls aria-label="Presentación de las siete apps, 36 segundos, sin voz: el texto va en pantalla"></video></dialog>
<script type="application/json" id="rubros">{json.dumps([[n,[[k,N[k],v] for k,v in d.items()]] for n,d in RUBROS],ensure_ascii=False)}</script>
<script type="module" src="dia/pagina.js?v=7"></script></body></html>'''
    import re
    ws = re.search(r'<path fill="currentColor" d="(M17\.472[^"]+)"', (RAIZ/"apps/rumbo.html").read_text()).group(1)
    h = h.replace("%%WS%%", ws)
    return h.replace('"apps/', f'"{pre}apps/').replace('"dia/', f'"{pre}dia/')
if "--muestra" in sys.argv: pathlib.Path(sys.argv[-1]).write_text(pagina("", SITIO, ""))
elif "--nueva" in sys.argv: (RAIZ/"nueva").mkdir(exist_ok=True); (RAIZ/"nueva/index.html").write_text(pagina("../", SITIO+"nueva/", '<meta name="robots" content="noindex">'))
else: (RAIZ/"index.html").write_text(pagina("", SITIO, ""))

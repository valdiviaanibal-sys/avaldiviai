# Vitrina de avaldiviai.cl
- Idea: un libro de siete lomos; cada app ocupa un campo del color de su propia interfaz.
- Letra: Archivo variable (licencia OFL), títulos anchos 112%. Naranjo #ff6a1a solo para contacto.
- Regla: la vitrina no enlaza a las apps, al catálogo real ni a descargas. Los accesos quedan en /accesos/ (sin enlazar, noindex).
- Pantallas: capturas reales de las apps con datos ficticios. Nunca usar datos de clientes ni marcas de terceros.
- Excepción: ID Card Studio enlaza a `/credenciales-prueba/`, una muestra limitada que no guarda ni descarga; nunca publicar ahí la app completa (pedido el 01-01-2027). No tiene parada en la calle 3D ni video; va en `EXTRA` de `dia.py`.
- Editar textos en `_vitrina/generar.py` y ejecutar `python3 _vitrina/generar.py`.
- Demostraciones animadas en `_vitrina/escenas.py` (HTML final) y `apps/vitrina.js` (movimiento, GSAP 3.15.1 local). Sin JS o con movimiento reducido se ve el estado final.
- Logo ficticio "Súper Lenga" en Cartelería. No usar logos de clientes.
- Contacto: WhatsApp +56 9 7566 2920. El formulario solo arma el mensaje; no guarda datos.
- Marca Avaldivia: letra A de tres tapas de libro (verde, naranjo, amarillo): `apps/img/marca.svg`. Verde WhatsApp solo en botones que abren el mensaje.
- Muestras interactivas por ficha en `apps/pruebas.js`: independientes de las apps reales, sin conexión a datos.
- Videos en `apps/video/` (1080x1920, música propia sintetizada). Fuentes en `_vitrina/video/`: `f2.py`/`f3.py` graban las apps con datos ficticios, `guion.py` define textos y tiempos, `filmar.py` filma, `sonido.py` crea la música. `videos.json` guarda los tiempos de cada parte.
- La "A" de la marca reemplaza la A del nombre y del título principal (`LETRA` en generar.py).
- Letra grande: `--zt` mide cuánto agranda la letra el teléfono. Dibujos y títulos lo compensan; textos de lectura no. Antes de publicar, correr `auditoria_letra.py` con 1.3x318 y 1.5x318.

## Portada en 3D "Un día de trabajo" (/nueva/)
- Es una página promocional para negocios chilenos, se ve en el celular, con lenguaje de señales de ruta. Energía 3, Ritmo 3, Movimiento 3.
- Recorrido horizontal (pedido por Valdivia): cada parada es una lámina; arriba la calle, abajo la información. Nunca se sobreponen. El desplazamiento marca la hora.
- Textos en `_vitrina/dia.py` (sin opciones crea `index.html`, la portada vigente desde el 29-12-2026; con `--nueva`, una copia de prueba en `nueva/`). La portada anterior quedo en `anterior/` y en el historial de git, commit `1dd7f33`.
- Modelos en `_vitrina/modelo/` (Python con `pip install bpy scipy`): `forma.py` piezas, `calle.py` paradas, `hornear.py` calcula la luz de día y de noche con Cycles y exporta `dia/calle/`. Todo: `hornear.py 40` (unos 35 min). Un tramo: `hornear.py 40 0`.
- `dia/mundo.js` (Three.js r180 local, MIT) mezcla día y noche según la hora y anima camión, cajas, sellos, carteles y mar.
- Sin WebGL, con ahorro de datos o con `?sin3d` se usan las fotos `dia/img/d0-8` y `m0-8`.
- Clase `apretado`: con letra muy grande se oculta el párrafo para no achicar la calle.
- La barra superior tiene fondo casi opaco (fc): opaco del todo, Chromium cortaba el 3D.
- Realismo (29-dic-2026): `modelo/vehiculos.py` arma camión, SUV y camioneta con superficies curvas (diseño propio, sin marca); `modelo/detalle.py` genera el desgaste de madera, zinc, estuco, ladrillo y cartón. `mundo.js` suma reflejos según el material y dibuja el pasto con viento. `hornear.py 26` guarda avances en /tmp/horno (borrarlo si cambia un modelo).

## Personas y tránsito (29-12-2026)

- Personas y perro: Microsoft Rocketbox (MIT, licencia en `dia/gente/LICENCIA.txt`). `_vitrina/modelo/personas.py` las aligera y saca los movimientos capturados de personas reales. `posa()` en `dia/mundo.js` calcula el esqueleto. Cada peatón avanza a la velocidad de su paso para que el pie no resbale.
- `PUESTOS` dice quién está en cada local y qué hace; `ANDAN` y `VUELVEN`, quiénes caminan.
- Las personas de `calle.py` solo aportan su sombra: `hornear.py` no las exporta.
- Calzada de tres pistas: al fondo vienen, la del medio adelanta y la de adelante es del camión de la marca. `FLOTA` define vehículos y colores.

## Realismo (29-12-2026)

Referencia: reel de Nino Director (12 tecnicas: ruido, normales, rugosidad, oclusion, sombras, malla, barniz, reflejo planar, niebla, desenfoque, resplandor, ACES). Aplicadas en `dia/mundo.js`:
- `relieve()` da volumen a muros, techos, roca y asfalto. `MOJA` define cuanto brilla de mojado el pavimento en cada parada.
- `dibuja()`: silueta de lo que se mueve para su sombra, reflejo del pavimento a media resolucion, escena y acabado (resplandor, desenfoque al deslizar, vineta, grano). El tono ACES va en `CAB`/`FIN`; las pantallas de las apps no pasan por el, para que sus colores sean los reales.
- Si el equipo va lento, `ciclo()` baja en orden: resolucion, reflejo, resolucion otra vez y acabado.

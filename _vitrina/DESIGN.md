# Vitrina de avaldiviai.cl
- Idea: un libro de siete lomos; cada app ocupa un campo del color de su propia interfaz.
- Letra: Archivo variable (licencia OFL), títulos anchos 112%. Naranjo #ff6a1a solo para contacto.
- Regla: la vitrina no enlaza a las apps, al catálogo real ni a descargas. Los accesos quedan en /accesos/ (sin enlazar, noindex).
- Pantallas: capturas reales de las apps con datos ficticios. Nunca usar datos de clientes ni marcas de terceros.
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
- Idea: el desplazamiento es el reloj. Un camión recorre siete paradas, de 07:30 a 21:30, y termina en la ciudad de noche. Motivo: la señal de ruta con borde interior.
- Textos y datos en `_vitrina/dia.py` (sin opciones crea `nueva/index.html`; con `--portada` reemplaza `index.html`). Escena en `dia/mundo.js` (Three.js r180 local, licencia MIT). Comportamiento en `dia/pagina.js`.
- Sin WebGL, con ahorro de datos o con `?sin3d` se usan las fotos `dia/img/d0-8` y `m0-8`. Con movimiento reducido no hay animación continua.
- La barra superior tiene fondo casi opaco (fc) a propósito: opaco del todo, Chromium cortaba el borde inferior del 3D.
- Clase `apretado`: se activa sola con letra muy grande; primero se ve la parada y después sube la señal.

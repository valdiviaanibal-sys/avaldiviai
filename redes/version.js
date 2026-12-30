'use strict';
/* Al publicar: cambiar VERSION aquí, en version.json y en sw.js (los tres iguales). */
const VERSION = '4.5', VFECHA = '29-12-2026';
const CAMBIOS = ['El celular del administrador queda autorizado sin vencimiento, y la app pide al teléfono que no borre sus datos por falta de espacio.', 'Más subdominios: comandos listos para Amass en el notebook o Findomain en Termux. Pegas el resultado y la app dice cuáles siguen activos y cuáles conviene cerrar.', 'Mejorar el WiFi: lee las redes vecinas, dice qué canal usar y por qué, y compara la velocidad y la señal de cada lugar antes y después, con resultado para el cliente e informe.', 'Revisar antes de cambiar: pega los comandos para Cisco o MikroTik y la app avisa si cortan la red, borran algo o te dejan afuera, con los pasos para volver atrás.', 'Separar la red: visitas, cámaras, cajas y teléfonos aparte del trabajo, con direcciones, comandos, pruebas y propuesta para el cliente.', 'Cable o puerto con fallas: con preguntas de sí o no indica la causa probable, los pasos y qué explicarle al cliente. También compara los errores del puerto en Cisco, MikroTik y Linux.', 'Exposición en internet: con el dominio del cliente muestra si pueden suplantar su correo, qué accesos dejó a la vista y qué dominios lo imitan, con el registro exacto para corregirlo.', 'Vista desde afuera: comprueba qué puertos del local se ven desde internet, con autorización firmada.', 'Enlace sospechoso: analiza el mensaje raro que recibió el cliente sin abrirlo.', 'Seguimiento mensual: avisa cuándo repetir la revisión y muestra lo resuelto y lo nuevo.', 'Arreglo: en modo oscuro los avisos ahora se leen.', 'Arreglo: al actualizarse ya no borra los archivos sin conexión de las otras apps del dominio.', 'Autorización: la app solo se abre y se instala con permiso de Anibal, con una clave distinta para cada equipo. Quienes ya la usan siguen igual.', 'Redes del perímetro: si Android bloquea la lectura porque Termux está en segundo plano, la app lo explica, espera y las muestra sola al volver. Avisa si falta actualizar el ayudante.', 'Arreglo importante: vuelven el funcionamiento sin señal, la instalación y las actualizaciones automáticas.', 'Entrada nueva: avisa si lo escrito no es la clave maestra, no se confunde con la clave de administrador que guarda el navegador, y permite buscar actualizaciones sin entrar.', 'Perímetro WiFi: reconoce las bandas de un mismo router y no las marca como sospechosas. Mensajes exactos si falta un permiso. Sin sombra en el borde izquierdo.', 'Opción Cerrar sesión en el menú lateral.', 'Menú lateral al 100%: buscador de cliente o trabajo y sección En curso con tus trabajos abiertos.', 'El menú lateral de vidrio ahora abre con animación en cascada, más fluido.', 'PIN de acceso rápido de 6 dígitos (Liquid Glass) para re-entrar tras el bloqueo, en Respaldo y datos.', 'Nuevo menú lateral de vidrio (Liquid Glass): toca el botón de menú arriba a la derecha.', 'Colores de riesgo más claros y vívidos, con leyenda de puntos de color en el escaneo.', 'Cada equipo del escaneo muestra qué parece ser (cámara, PC, impresora, router…) según sus puertos.', 'Botón "Actualizar ahora" al abrir Respaldo y datos, con la versión instalada y la publicada.', 'Puntaje de seguridad rediseñado (panel con nivel y conteos) y títulos con acento de marca; insignia de puntaje en el PDF.', 'Nuevo diseño de acceso: pantalla de inicio más profesional, con el escudo y la marca.', 'Arreglo: el perímetro WiFi ahora espera lo suficiente a que el ayudante lea las redes.', 'Perímetro WiFi: ve las redes vecinas y detecta posibles redes falsas (evil twin).', 'Autoprueba del motor de detección.', 'Comparación antes/después: equipos y puertos nuevos o cerrados.', 'Modo administrador: una segunda clave protege la revisión profunda.', 'Diseño renovado: barra con vidrio esmerilado, tarjetas con profundidad y transiciones suaves.', 'WhatsApp seguro del cliente en las costumbres del negocio.', 'Exposición del dominio: SPF, DMARC y DNSSEC con un toque.', 'Logo propio en la app y en el informe.', 'Avisos por tipo de equipo, no solo por marca.', 'Revisión profunda de vulnerabilidades, opcional.', 'Auditoría de seguridad: puntaje, pasos e informe completo.', 'La versión se ve arriba en todas las pantallas.', 'La app se actualiza sola al entrar.', 'Clave olvidada, con sitios oficiales y frases fáciles de recordar.', 'Plan de mejora y envío del informe por WhatsApp o correo.'];
let NUEVAV = false, REG = null;
const esPWA = () => 'serviceWorker' in navigator && !!document.querySelector('link[rel=manifest]');
// Sin sesión abierta ni nada escrito, se recarga sola. Si estás trabajando, espera tu toque.
function hayNueva() {
  // En la entrada solo importa si estás escribiendo: una clave rellenada por el navegador no cuenta
  NUEVAV = true; const ent = document.querySelector('[data-form=entrar]'), ae = document.activeElement;
  const libre = !DEK && (ent ? !ent.dataset.o && !(ae?.id === 'p1' && ae.value) : ![...document.querySelectorAll('input')].some(i => i.type !== 'hidden' && !i.hidden && i.type !== 'checkbox' && i.value));
  const bt = document.querySelector('#actE'); if (bt) bt.textContent = 'Instalar versión nueva';
  if (libre) return location.reload(); pintaNueva();
}
const pintaNueva = () => { const b = document.querySelector('#nueva'); if (b) b.hidden = !NUEVAV; };
const publicada = async () => { try { const r = await fetch('version.json', { cache: 'no-store' }); return r.ok ? (await r.json()).version : null; } catch (e) { return null; } };
if (esPWA()) {
  let habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) hayNueva(); habia = true; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { REG = r; const ver = () => r.update().catch(() => {}); ver(); document.addEventListener('visibilitychange', () => document.hidden || ver()); setInterval(ver, 18e5); }).catch(() => {});
}
const versionHtml = () => `<h2 id="ver" style="margin-top:0">Actualizar la app</h2><dl><dt>Instalada</dt><dd>${VERSION}</dd><dt>Publicada</dt><dd id="vpub">Buscando…</dd><dt>Fecha</dt><dd>${VFECHA}</dd></dl><p id="vmsg" role="status"></p>
  <button class="b p w" data-a="buscaV">Actualizar ahora</button><p><button class="b w" data-a="reparaV">Descargar la app de nuevo</button></p><p class="mut ch">Ninguna de las dos opciones borra tus clientes ni trabajos.</p>
  <details class="nota"><summary><b>Qué trae la ${VERSION}</b></summary><ul class="pl">${CAMBIOS.map(x => `<li>${x}</li>`).join('')}</ul></details>`;
async function compara() {
  const p = await publicada(), a = document.querySelector('#vpub'), g = document.querySelector('#vmsg'); if (!a) return p;
  a.textContent = p || 'Sin conexión'; g.className = p === VERSION ? 'ver0' : 'ver2'; g.textContent = !p ? 'Conéctate a internet para comprobar.' : p === VERSION ? 'Tienes la última versión.' : `Falta instalar la ${p}. Toca Actualizar ahora.`; return p;
}
const AV = {
  async actEntrada(b) {
    if (NUEVAV) return location.reload();
    b.textContent = 'Buscando…'; const p = await publicada();
    if (!p) return b.textContent = 'Sin conexión. Reintentar'; if (p === VERSION) return b.textContent = 'Tienes la última versión';
    b.textContent = `Instalando la ${p}…`; try { await REG?.update(); } catch (e) {}
    setTimeout(() => NUEVAV ? location.reload() : AV.reparaV(b), 9000);
  },
  irVersion() { ir('ajustes'); setTimeout(() => document.querySelector('#ver')?.scrollIntoView(), 60); },
  async buscaV(b) {
    b.textContent = 'Buscando…'; const p = await compara(); b.textContent = 'Actualizar ahora';
    if (!p || p === VERSION) return; if (NUEVAV) return AV.recargaV(); await vaciar(); await cola;
    try { await REG?.update(); } catch (e) {} document.querySelector('#vmsg').textContent = `Descargando la ${p}…`;
    setTimeout(() => { const g = document.querySelector('#vmsg'); if (NUEVAV) AV.recargaV(); else if (g) g.textContent = 'No se instaló. GitHub puede tardar unos minutos; si sigue igual, toca "Descargar la app de nuevo".'; }, 9000);
  },
  async recargaV() { await vaciar(); await cola; location.reload(); },
  async reparaV(b) {
    b.textContent = 'Descargando…'; if (!await publicada()) { b.textContent = 'Descargar la app de nuevo'; return aviso('Necesitas internet para esto.'); }
    await vaciar(); await cola; // solo se borran archivos de la app; los datos están en otro lugar
    for (const k of await caches.keys()) if (k.startsWith('maletin-')) await caches.delete(k);
    for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope.endsWith('/redes/')) await r.unregister(); location.reload();
  }
};

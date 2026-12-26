'use strict';
/* Clave olvidada: recuperar por la vía oficial y crear una clave que se recuerde.
   [texto, enlace oficial o ''  , comando o ''] */
const RECU = {
  wifi: ['WiFi', ['Mira la etiqueta del router: si nunca la cambiaron, ahí está la clave.', ['En un celular Android que ya esté conectado: Ajustes, WiFi, toca la red y luego Compartir o Código QR.'], ['En un PC del cliente que ya esté conectado, muestra la clave guardada. Cambia NOMBRE por el de la red. Sale en "Contenido de la clave".', '', 'netsh wlan show profile name="NOMBRE" key=clear'], 'Si nada resulta, entra al router por cable y pon una clave nueva.']],
  router: ['Router', ['Prueba el usuario y la clave de la etiqueta del equipo.', 'Pregunta si el router es del proveedor. Si lo es, pídeles a ellos el cambio.', 'Anota o fotografía la configuración antes de seguir: tipo de conexión, usuario del proveedor y nombre del WiFi.', 'Último recurso: mantén presionado el botón Reset hasta que parpadeen las luces. Borra toda la configuración y habrá que hacerla de nuevo.']],
  google: ['Correo Gmail o Google', ['Usa un celular o PC donde el cliente ya haya entrado antes, y su WiFi de siempre: ayuda a que Google lo reconozca.', ['Abre la recuperación oficial. El cliente responde las preguntas.', 'https://accounts.google.com/signin/recovery'], 'El código llega al teléfono o correo del cliente. Que lo escriba él; nunca se lo pidas por mensaje.', 'Al entrar, actualiza el teléfono y el correo de recuperación.']],
  windows: ['Windows o Outlook', ['Si entra con un correo, es cuenta Microsoft. Si entra solo con un nombre, es cuenta local.', ['Cuenta Microsoft: abre la recuperación oficial desde cualquier equipo.', 'https://account.live.com/password/reset'], 'Cuenta local: escribe una clave cualquiera, toca Aceptar y luego Restablecer contraseña. Responde las preguntas de seguridad.', 'Sin preguntas de seguridad: usa otro usuario administrador del mismo PC. Si no hay, toca respaldar los datos y reinstalar Windows.']],
  camaras: ['Cámaras o DVR', ['En la pantalla del grabador toca "¿Olvidó su contraseña?".', 'En Hikvision elige verificar con la app Hik-Connect, con el correo registrado o con las preguntas de seguridad.', ['Si no resulta, usa el programa oficial SADP en la misma red y envía el archivo a soporte con una foto de la etiqueta.', 'https://www.hikvision.com/au-en/support/faq/how-to-reset-password'], 'En otra marca, pide el cambio al soporte oficial con el número de serie y la boleta.']],
  redes: ['Facebook o Instagram', [['Facebook: abre la recuperación oficial.', 'https://www.facebook.com/login/identify'], ['Instagram: abre la recuperación oficial.', 'https://www.instagram.com/accounts/password/reset/'], 'El código llega al teléfono o correo del cliente. Que lo escriba él.', 'Al entrar, cierra las sesiones que el cliente no reconozca.']],
  apple: ['iPhone o iCloud', [['Abre la recuperación oficial de Apple.', 'https://iforgot.apple.com'], 'Es más rápido desde un iPhone o iPad del cliente: Ajustes, su nombre, Iniciar sesión y seguridad, Cambiar contraseña.']],
  unica: ['ClaveÚnica', [['Abre el sitio oficial. El cliente escribe su RUN y el código que le llega al correo.', 'https://claveunica.gob.cl/recuperar'], 'Si perdió ese correo, debe pedir ayuda al Registro Civil o ChileAtiende.']],
  banco: ['Banco', ['Esta la hace solo el cliente, sin que mires ni toques la pantalla.', 'Que use la app oficial del banco o llame al número impreso en su tarjeta.', 'Que no entre por enlaces de correos, mensajes o avisos.']],
  otra: ['Otra cuenta', ['Entra a la página o app oficial y toca "¿Olvidaste tu contraseña?".', 'Si el código llega a un correo que tampoco recuerda, recupera primero ese correo.', 'Si es un sistema de la empresa, el administrador debe crear la clave nueva.']]
};
/* Frase absurda: se imagina una vez y se recuerda. Las palabras las elige el azar, no la persona. */
const F = {
  s: 'puma zorro pinguino condor huemul delfin tigre lobo pato caballo gato perro oso conejo loro buho sapo burro mono leon ganso cordero castor ciervo topo erizo canguro camello elefante cocodrilo pulpo cangrejo caracol grillo dragon robot pirata payaso marinero panadero bombero astronauta cartero pintor vaquero mago vampiro duende abuelo vecino cocinero carpintero pescador jinete chofer doctor profesor guardia rey ninja vikingo fantasma marciano granjero',
  a: 'azul verde rojo feliz gordo flaco veloz lento valiente timido elegante dormido famoso gigante chico alegre enojado peludo mojado brillante antiguo travieso hambriento curioso silencioso ruidoso dorado morado despeinado resfriado distraido invisible',
  v: 'pinta compra vende esconde persigue cocina regala colecciona lava cuenta empuja dibuja plancha muerde saluda busca pierde encuentra abraza repara carga riega corta amarra congela mezcla guarda lanza barre hornea patea fotografia',
  o: 'zapatos sombreros globos limones relojes paraguas tambores helados botones ladrillos quesos guantes espejos barcos trenes cuadernos tornillos pasteles colchones calcetines platos martillos faroles cohetes melones tomates baldes lapices anteojos libros camiones bigotes duraznos maletines violines pianos aviones castillos volcanes cajones sillones imanes dados peines jarros sobres parches clavos pinos hongos panes huevos nidos trompos tazones candados cables patines remos trineos cactus sofas timbres tenedores',
  l: 'playa luna cocina nieve plaza selva isla oficina escuela carretera piscina montana azotea biblioteca panaderia granja cancha feria cueva iglesia bodega torre fabrica laguna terraza estacion peluqueria farmacia esquina carpa lancha ducha'
}; for (const k in F) F[k] = F[k].split(' ');
const uno = l => l[alAzar(l.length)], plural = a => a.endsWith('z') ? a.slice(0, -1) + 'ces' : /[aeiou]$/.test(a) ? a + 's' : a + 'es';
function frase(larga) { // el WiFi se puede atacar sin conexión: lleva más azar
  const s = uno(F.s), p = [s[0].toUpperCase() + s.slice(1), uno(F.a), uno(F.v), larga ? 100 + alAzar(900) : 10 + alAzar(90), uno(F.o)]; if (larga) p.push(plural(uno(F.a)));
  return [...p, 'en', 'la', uno(F.l)].join('-');
}
let NUEVA = null; // { t, c, ok }: solo en memoria, se borra al salir o bloquear
const rAct = t => (t.recu ||= []).find(x => x.id === t.recAct);
function recuHtml(t) {
  const r = rAct(t), hechas = (t.recu || []).filter(x => x.id !== t.recAct);
  const lista = hechas.length ? `<ul class="lis">${hechas.map(x => `<li><a class="f" href="#t-${esc(t.id)}" data-a="abreR" data-v="${esc(x.id)}"><div><b>${esc(RECU[x.k]?.[0])}</b></div><span class="et ${x.ok ? 'ok' : 'n'}">${x.ok ? 'Recuperada' : 'Pendiente'}</span></a></li>`).join('')}</ul>` : '';
  if (!r) return `<h2>¿Qué clave olvidó?</h2><div class="opc">${Object.entries(RECU).map(([k, x]) => `<button class="b" data-a="olvidoDe" data-v="${k}">${x[0]}</button>`).join('')}</div>${lista}`;
  const [nom, ps] = RECU[r.k], banco = r.k === 'banco', larga = ['wifi', 'router', 'camaras'].includes(r.k), nv = NUEVA?.t === t.id && NUEVA.r === r.id ? NUEVA : null;
  return `<h2>Recuperar: ${esc(nom)}</h2><div class="paso"><label><input type="checkbox" data-c="dueno"${r.dueno ? ' checked' : ''}><span style="text-decoration:none">Comprobé que la cuenta o el equipo es del cliente</span></label></div>
  ${r.dueno ? `${ps.map((p, i) => { p = [].concat(p); return `<div class="paso"><label><input type="checkbox" data-c="pasoR" data-k="${i}"${r.pasos?.[i] ? ' checked' : ''}><span>${esc(p[0])}</span></label></div>${p[1] ? `<p><a class="b enl" href="${esc(p[1])}" target="_blank" rel="noopener">Abrir sitio oficial</a></p>` : ''}${p[2] ? cmdHtml(p[2]) : ''}`; }).join('')}
  ${banco ? '' : `<h2>Clave nueva, fácil de recordar</h2>${nv ? `<div class="nota"><p class="fra">${esc(nv.c)}</p><p>Que el cliente se imagine la escena y la cuente en voz alta. Mientras más ridícula, mejor se recuerda.</p><div class="fila"><button class="b" data-a="otraF">Otra frase</button><button class="b" data-a="copiaF">Copiar</button></div>
  <label for="mem">Ahora, que la escriba de memoria</label><input id="mem" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="b w" data-a="memoria" style="margin-top:10px">Comprobar</button><p id="memr" role="status"></p></div>
  <p class="mut ch">${larga ? 'Si pide menos letras, usa las primeras palabras y el número.' : 'Actívale también la verificación en dos pasos.'} La frase no se guarda ni sale en el informe.</p>` : '<button class="b p w" data-a="otraF">Crear una clave</button><p class="mut ch">Se arma una frase con palabras al azar. No uses nombres, fechas ni RUT.</p>'}`}
  <button class="b ${nv || banco ? 'p' : ''} w" data-a="listaR" style="margin-top:16px">${r.ok ? 'Marcada como recuperada' : 'Listo, ya puede entrar'}</button>` : '<p class="mut">Pide que lo muestre en su equipo, o una boleta, contrato o carnet que coincida.</p>'}
  <button class="b w" data-a="otraCta" style="margin-top:10px">Elegir otra cuenta</button>${lista}`;
}

/* ---------- Plan de mejora para el informe ---------- */
function plan(t) {
  const h = [], s = [], b = [], pon = (n, x) => (n === 3 ? h : n === 2 ? s : []).push(x);
  if (t.diag) veredicto(t.diag).forEach(v => v[0] === 0 ? b.push(v[1]) : pon(v[0], v[1] + ' ' + v[2]));
  (t.recu || []).forEach(r => { const n = RECU[r.k]?.[0]; r.ok ? b.push(`Se recuperó el acceso a: ${n}.`) : pon(3, `Terminar de recuperar el acceso a: ${n}.`); });
  (t.claves || []).forEach(x => x.niv ? pon(x.niv, `Clave de ${x.cta}. ${accion(x)}`) : b.push(`La clave de ${x.cta} es segura.`));
  PRACT.forEach(q => { const v = t.pract?.[q[0]]; if (v === 'no') pon(q[3], q[2]); else if (v === 'si') b.push(PBIEN[q[0]]); });
  hallazgos(t).forEach(x => pon(x.r[0], `${x.r[1]} en ${x.ips.join(', ')}. ${x.r[3]}`));
  if (typeof avisosEquipos === 'function') avisosEquipos(t).forEach(([n, x]) => pon(n, x));
  if (typeof vulnDe === 'function') vulnDe(t).forEach(([n, x]) => pon(n, x));
  if (typeof perimetroEnPlan === 'function') perimetroEnPlan(t, pon);
  if (typeof expoDe === 'function') { expoDe(t).forEach(([n, x]) => pon(n, x)); const e = t.expo; if (e && !e.error) { if (e.spf.ok && e.dmarc.ok && e.dmarc.pol && e.dmarc.pol !== 'none') b.push('El correo del dominio está protegido (SPF y DMARC).'); if (e.dnssec) b.push('El dominio usa DNSSEC.'); } }
  const w = t.diag?.wifi;
  if (w && w.seg) { if (w.seg === 'abierta') pon(3, 'El WiFi está abierto, sin clave. Poner una clave WPA2 o WPA3.'); else if (w.seg === 'wep') pon(3, 'El WiFi usa WEP, que es inseguro. Cambiar a WPA2 o WPA3.'); else if (w.seg === 'wpa') pon(2, 'El WiFi usa WPA antiguo. Cambiar a WPA2 o WPA3.'); else b.push('El WiFi usa cifrado actual (' + w.seg.toUpperCase() + ').'); if (w.wps) pon(2, 'El WiFi tiene WPS activo. Conviene apagarlo.'); }
  if ((t.recu || []).length && !t.pract?.ges) pon(2, 'Usar un gestor de contraseñas, para recordar una sola clave.');
  return { h: [...new Set(h)], s: [...new Set(s)], b: [...new Set(b)] };
}
const PBIEN = { fab: 'Las claves de fábrica ya fueron cambiadas.', dist: 'Cada cuenta tiene una clave distinta.', ex: 'Los exempleados ya no tienen acceso.', dos: 'El correo y el banco piden un segundo paso.', per: 'Cada persona tiene su propio usuario.', inv: 'El WiFi de clientes está separado.', wpa: 'El WiFi usa cifrado actual, sin WPS.', ges: 'Las claves se guardan en un gestor.', resp: 'Se hacen respaldos de la información.', act: 'Windows y el antivirus están al día.', vpn: 'El acceso remoto entra por VPN.', wa2: 'El WhatsApp del negocio tiene verificación en dos pasos.', wavinc: 'Los dispositivos vinculados al WhatsApp están revisados.', waemp: 'Las cuentas están a nombre de la empresa.' };
const CONSEJOS = ['Usa una frase con palabras al azar, no nombres, fechas ni RUT.', 'Imagina la escena de la frase y escríbela varias veces el primer día.', 'Guarda tus claves en un gestor de contraseñas. Así memorizas una sola.', 'Mantén al día el teléfono y el correo de recuperación de tus cuentas.', 'No compartas claves ni códigos por WhatsApp, correo o teléfono, aunque digan ser del banco o de soporte.'];
const planHtml = t => { const p = plan(t), l = (n, x, c) => x.length ? `<h3 class="${c}" style="margin-top:16px">${n}</h3><ul class="pl">${x.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''; return p.h.length + p.s.length + p.b.length ? `<h2>Plan de mejora</h2>${l('Hoy', p.h, 'ver3')}${l('Esta semana', p.s, 'ver2')}${l('Lo que está bien', p.b, 'ver0')}` : ''; };

/* ---------- Enviar el informe ---------- */
let PDFL = null;
async function enviar(t) {
  const c = cli(t), nom = (c?.cont || c?.nom || '').split(' ')[0];
  if (PDFL?.t !== t.id || PDFL.mod !== t.mod) PDFL = { ...(await pdf(t, 1)), t: t.id, mod: t.mod };
  const f = new File([PDFL.blob], PDFL.nom, { type: 'application/pdf' }), text = `Hola${nom ? ' ' + nom : ''}, te envío el informe de tu revisión con lo que conviene mejorar.${D.conf.tec ? ' ' + D.conf.tec : ''}`;
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], text }); aviso('Informe entregado a la app que elegiste.'); }
    catch (e) { if (e.name === 'NotAllowedError') aviso('El informe ya está listo. Toca Enviar otra vez.'); else if (e.name !== 'AbortError') throw e; }
  } else { await descargar(PDFL.nom, PDFL.blob); aviso('Este navegador no permite compartir. Se descargó: adjúntalo en WhatsApp o correo.'); }
}
const AR = {
  async olvidoDe(b) { const t = actual(), r = { id: uid(), k: b.dataset.v, pasos: {}, f: Date.now() }; (t.recu ||= []).push(r); t.recAct = r.id; await guardar('trabajos', t); pintar(1); $('.tabs').scrollIntoView(); },
  async abreR(b) { const t = actual(); t.recAct = b.dataset.v; NUEVA = null; await guardar('trabajos', t); pintar(1); $('.tabs').scrollIntoView(); },
  async otraCta() { const t = actual(), r = rAct(t); if (r && !r.dueno && !r.ok) t.recu = t.recu.filter(x => x !== r); t.recAct = ''; NUEVA = null; await guardar('trabajos', t); pintar(1); },
  otraF() { const t = actual(), r = rAct(t); NUEVA = { t: t.id, r: r.id, c: frase(['wifi', 'router', 'camaras'].includes(r.k)) }; pintar(1); },
  async copiaF(b) { try { await navigator.clipboard.writeText(NUEVA.c); b.textContent = 'Copiada'; } catch (e) { aviso('Mantén presionada la frase para copiarla.'); } },
  memoria() { const v = $('#mem').value.trim(), p = $('#memr'), n = x => x.toLowerCase(); if (!v) return; const ok = v === NUEVA.c; p.className = ok ? 'ver0' : 'ver2'; p.textContent = ok ? 'Perfecto, la recuerda.' : n(v) === n(NUEVA.c) ? 'Casi: revisa la mayúscula del comienzo.' : 'No coincide. Que repase la escena y pruebe otra vez.'; if (ok) $('#mem').value = ''; },
  async listaR() { const t = actual(), r = rAct(t); r.ok = Date.now(); t.recAct = ''; NUEVA = null; await guardar('trabajos', t); pintar(1); aviso('Acceso recuperado. Quedó en el informe.'); },
  async enviarI(b) { const x = b.textContent; b.textContent = 'Preparando…'; try { await enviar(actual()); } catch (e) { console.error(e); aviso('No se pudo enviar. ' + (e.message || '')); } b.textContent = x; }
};
document.addEventListener('change', async e => {
  const d = e.target.dataset; if (d.c !== 'dueno' && d.c !== 'pasoR') return; const t = actual(), r = rAct(t);
  if (d.c === 'dueno') r.dueno = e.target.checked ? Date.now() : 0; else (r.pasos ||= {})[d.k] = e.target.checked ? 1 : 0;
  await guardar('trabajos', t); if (d.c === 'dueno') pintar(1);
});

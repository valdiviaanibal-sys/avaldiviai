'use strict';
/* Revisión de claves. La clave se evalúa en este equipo y se descarta: nunca se guarda ni se envía.
   Para saber si está filtrada se consulta Have I Been Pwned solo con 5 caracteres de su huella SHA-1. */
const CUENTAS = ['WiFi', 'Router', 'Cámaras o DVR', 'Correo', 'Computador', 'Servidor o NAS', 'Sistema de ventas', 'Redes sociales', 'Otra cuenta'];
const NCL = { 3: 'Cambiar hoy', 2: 'Reforzar', 0: 'Segura' };
const PRACT = [
  ['fab', '¿Cambiaron las claves de fábrica del router, cámaras y DVR?', 'Cambiar hoy las claves de fábrica del router, cámaras y DVR.', 3],
  ['dist', '¿Usan una clave distinta en cada cuenta?', 'Usar una clave distinta en cada cuenta. Si una se filtra, las demás siguen protegidas.', 3],
  ['ex', '¿Quitaron el acceso a quienes ya no trabajan ahí?', 'Cerrar los accesos de exempleados y cambiar las claves que conocían.', 3],
  ['dos', '¿El correo y el banco piden un segundo paso para entrar?', 'Activar la verificación en dos pasos, partiendo por el correo y el banco.', 3],
  ['per', '¿Cada persona entra con su propio usuario?', 'Crear un usuario para cada persona, sin cuentas compartidas.', 2],
  ['inv', '¿Los clientes usan un WiFi separado del negocio?', 'Separar el WiFi de visitas de la red del negocio.', 2],
  ['wpa', '¿El WiFi usa WPA2 o WPA3, con WPS apagado?', 'Configurar el WiFi en WPA2 o WPA3 y apagar WPS.', 2],
  ['ges', '¿Guardan las claves en un gestor, y no en papel o WhatsApp?', 'Guardar las claves en un gestor de contraseñas.', 2]
];
const cl = t => (t.claves ||= [], t.pract ||= {}, t);
const cargaFuerza = () => window.evaluaClave ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'fuerza.js'; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar el evaluador. Conéctate una vez y vuelve a abrir la app.')); document.head.append(s); });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
// Verdadero, falso, o null si no hubo internet para comprobarlo
async function filtrada(c) {
  const h = hex(await crypto.subtle.digest('SHA-1', enc.encode(c))), a = new AbortController(), t = setTimeout(() => a.abort(), 7000);
  try { const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true' }, signal: a.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) return null; return (await r.text()).split(/\r?\n/).some(l => { const [s, n] = l.split(':'); return s === h.slice(5) && +n > 0; }); }
  catch (e) { return null; } finally { clearTimeout(t); }
}
function juzgar(c, pistas) {
  const r = window.evaluaClave(c.slice(0, 100), pistas), s = r.sequence || [], q = [];
  if (c.length < 8) q.push('Es muy corta.'); else if (c.length < 12) q.push('Le falta largo: conviene llegar a 12 o más.');
  if (s.some(x => x.pattern === 'dictionary')) q.push('Contiene palabras o claves fáciles de adivinar.');
  if (s.some(x => x.pattern === 'date' || x.regexName === 'recentYear')) q.push('Contiene un año o una fecha.');
  if (s.some(x => x.pattern === 'sequence' || x.pattern === 'repeat')) q.push('Tiene repeticiones o secuencias.');
  if (s.some(x => x.pattern === 'spatial')) q.push('Sigue teclas vecinas del teclado.');
  const niv = r.score <= 1 || c.length < 8 ? 3 : r.score < 4 || c.length < 12 ? 2 : 0;
  return { niv, q: niv ? q : [] };
}
// Para notar claves repetidas se compara una huella que vive solo en memoria y muere al bloquear
let HUE = { sal: null, t: '', m: new Map() };
const olvidaHue = () => HUE = { sal: null, t: '', m: new Map() };
async function repetida(t, c, cta) {
  if (HUE.t !== t.id) HUE = { sal: azar(16), t: t.id, m: new Map() };
  const u = enc.encode(c), b = new Uint8Array(16 + u.length); b.set(HUE.sal); b.set(u, 16); const h = hex(await crypto.subtle.digest('SHA-256', b)), antes = HUE.m.get(h); if (!antes) HUE.m.set(h, cta); return antes || '';
}
let ULT = null;
const accion = x => x.filt ? 'Aparece en filtraciones conocidas: no volver a usarla.' : x.rep ? 'Se repite en otra cuenta: usar una distinta.' : x.niv === 3 ? 'Es fácil de adivinar: reemplazarla.' : x.niv === 2 ? 'Usar una más larga, de 4 palabras al azar o 12 caracteres o más.' : 'Mantenerla y no repetirla en otra cuenta.';
function tCla(t) {
  cl(t); const l = [...t.claves].sort((a, b) => b.niv - a.niv);
  return `<h2>Que el cliente escriba su clave aquí</h2><p class="mut">Pásale el celular. No te la debe decir. La app la evalúa y la borra: solo guarda el resultado.</p>
  <label for="ccta">¿De qué es la clave?</label><select id="ccta">${CUENTAS.map(x => `<option${x === (ULT?.t === t.id ? ULT.cta : '') ? ' selected' : ''}>${x}</option>`).join('')}</select>
  <label for="cv">Clave</label><input id="cv" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
  <label style="display:flex;gap:12px;align-items:center;font-weight:500"><input type="checkbox" data-c="verc">Mostrar mientras escribe</label>
  <button class="b p w" data-a="evalua" style="margin-top:10px">Evaluar clave</button>
  ${ULT?.t === t.id ? `<div class="nota" id="ult" role="status"><b class="ver${ULT.niv}" style="font-size:22px">${NCL[ULT.niv]}</b><p>${esc(ULT.cta)}. ${esc(accion(ULT))}</p>${ULT.q.map(x => `<p class="ch">${esc(x)}</p>`).join('')}${ULT.filt === null ? '<p class="mut ch">No se pudo comprobar si está filtrada. Para eso se necesita internet.</p>' : ULT.filt ? '' : '<p class="mut ch">No aparece en las filtraciones conocidas.</p>'}${ULT.niv ? '<button class="b w" data-a="propon">Proponer una clave segura</button><div id="prop"></div>' : ''}</div>` : ''}
  ${l.length ? `<h2>Claves evaluadas</h2>${l.map(x => `<div class="hal"><div class="fila" style="justify-content:space-between"><b>${esc(x.cta)}</b><b class="ver${x.niv}">${NCL[x.niv]}</b></div><p class="ch">${esc(accion(x))}</p><button class="b d" data-a="quitaC" data-v="${esc(x.id)}">Quitar</button></div>`).join('')}` : ''}
  <h2>Costumbres del negocio</h2>${PRACT.map(p => `<div class="it"><p>${esc(p[1])}</p><div class="so">${[['si', 'Sí'], ['no', 'No']].map(o => `<button class="b" data-a="pract" data-k="${p[0]}" data-v="${o[0]}" aria-pressed="${t.pract[p[0]] === o[0]}">${o[1]}</button>`).join('')}</div>${t.pract[p[0]] === 'no' ? `<p class="ver${p[3]} ch">${esc(p[2])}</p>` : ''}</div>`).join('')}
  <p class="mut ch">El resultado sale en el informe PDF, sin ninguna clave.</p>`;
}
const PAL = 'abeja acero agua ajedrez alerce algodon ancla arena arpa avena azufre balsa bambu barco bosque botella brisa bronce bruma cabra cacao calafate caldera camino campana canasta canela canoa caracol carbon carpa cascada castor cebada cedro ceniza cereza cesta ciervo cobre cofre cometa condor coral corcho cordero cuarzo cumbre dado delfin diente domingo duna durazno eclipse enchufe escalera escoba esfera espejo espiga esponja estufa faro fideo flauta foca fogata fresa frutilla galleta ganso garza gaviota girasol globo gorro granito grillo guante guitarra harina helecho hielo hongo huemul imán isla jabon jarro jinete junco kayak lagarto lampara lana lapiz laurel lechuza lenga lenteja limon linterna lobo loza luna madera maleta mango manta mapa marea martillo menta metal miel molino montura mora musgo naranja nido niebla nogal nube nuez nutria olivo olla orca oveja pala palmera pan papel parche pato peine pera perla pez piedra pimiento pinguino pino pluma polen poncho puente puma quinoa quena rama rana raton regla reloj remo resina rio roble rosca ruibarbo sabado sal sandia sauce semilla serrucho silla sombra sopa tambor taza teja telar tenedor tigre timon tiza tomate toronja torre trebol trigo trineo trompo trueno tuerca turrón uva vaca vela veleta ventana viento violin volcan yate yeso zanahoria zapato zorro'.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' ');
const alAzar = n => { const l = Math.floor(4294967296 / n) * n; let x; do x = crypto.getRandomValues(new Uint32Array(1))[0]; while (x >= l); return x % n; };
const propuesta = () => { const w = Array.from({ length: 5 }, () => PAL[alAzar(PAL.length)]); w[alAzar(5)] += alAzar(90) + 10; const i = alAzar(5); w[i] = w[i][0].toUpperCase() + w[i].slice(1); return w.join('-'); };
const ACL = {
  async evalua(b) {
    const i = $('#cv'), c = i.value, cta = $('#ccta').value, t = cl(actual()); if (!c) return aviso('Falta escribir la clave.');
    i.value = ''; i.blur(); b.textContent = 'Evaluando…';
    try { await cargaFuerza(); } catch (e) { b.textContent = 'Evaluar clave'; return aviso(e.message); }
    const n = cli(t), j = juzgar(c, [n?.nom, n?.cont, n?.fono, n?.dir].filter(Boolean).flatMap(x => [x, ...x.split(/\s+/)]).filter(x => x.length > 2)), rep = await repetida(t, c, cta), filt = await filtrada(c);
    if (!DEK) return; if (filt || rep) j.niv = 3;
    const x = { id: uid(), cta, niv: j.niv, filt, rep: !!rep, f: Date.now() }; ULT = { ...x, q: rep ? ['Es la misma que en: ' + rep + '.', ...j.q] : j.q, t: t.id };
    t.claves.push(x); await guardar('trabajos', t); if (ruta === 't-' + t.id) { pintar(1); $('#ult')?.scrollIntoView({ block: 'center' }); }
  },
  propon() { $('#prop').innerHTML = cmdHtml(propuesta()) + '<p class="mut ch">Se crea al azar y no queda guardada. Que el cliente la anote en su gestor de contraseñas.</p>'; },
  async quitaC(b) { if (!seguro(b)) return; const t = actual(); t.claves = t.claves.filter(x => x.id !== b.dataset.v); if (ULT?.id === b.dataset.v) ULT = null; await guardar('trabajos', t); pintar(1); },
  async pract(b) { const t = cl(actual()), { k, v } = b.dataset; t.pract[k] = t.pract[k] === v ? '' : v; await guardar('trabajos', t); pintar(1); }
};
document.addEventListener('change', e => { if (e.target.dataset.c === 'verc') $('#cv').type = e.target.checked ? 'text' : 'password'; });

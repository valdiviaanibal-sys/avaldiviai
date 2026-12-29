'use strict';
const $ = s => document.querySelector(s), m = $('#m');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const z = n => String(n).padStart(2, '0');
const fecha = t => { const d = new Date(t); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()}`; };
const hora = t => { const d = new Date(t); return `${z(d.getHours())}:${z(d.getMinutes())}`; };
const ico = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
let avisoT; const aviso = t => { $('#aviso').textContent = t; clearTimeout(avisoT); avisoT = setTimeout(() => $('#aviso').textContent = '', 4500); };

/* ---------- Datos: IndexedDB en este equipo ---------- */
const D = { clientes: new Map(), trabajos: new Map(), conf: { id: 'conf', tec: '', fono: '', so: 'w', obj: '', dom: 'google.com', pto: '443', sub: '192.168.1.0', pre: 24, respaldo: 0, bloqueo: 15 } };
const CONF0 = structuredClone(D.conf);
let base;
const abrir = () => new Promise((ok, no) => {
  const r = indexedDB.open('maletin-redes', 1);
  r.onupgradeneeded = () => ['clientes', 'trabajos', 'conf'].forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueada'));
});
const leer = s => new Promise((ok, no) => { const r = base.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = fn => new Promise((ok, no) => {
  if (!base) return no(new Error('sin base'));
  const t = base.transaction(['clientes', 'trabajos', 'conf'], 'readwrite');
  t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); fn(t);
});
const estado = (t, mal) => { $('#est').textContent = t; if (mal) aviso(t); };
let cola = Promise.resolve();
async function guardar(s, o) {
  if (!DEK) { aviso('La app se bloqueó y ese último cambio no se guardó. Entra y repítelo.'); return false; }
  if (s !== 'conf') { o.mod = Date.now(); D[s].set(o.id, o); }
  // Se cifra y guarda en orden, para que un cambio antiguo nunca pise a uno nuevo
  const llave = DEK, copia = cifrar(o, llave), antes = cola; const fin = (async () => { await antes; const c = await copia; await tx(t => t.objectStore(s).put(c)); })(); cola = fin.catch(() => {});
  try { await fin; if (s !== 'conf') estado('Guardado en este equipo, ' + hora(Date.now())); return true; }
  catch (e) { estado('No se pudo guardar. Puede faltar espacio: haz un respaldo ahora.', 1); return false; }
}
async function borrar(s, id) {
  try { await cola; await tx(t => t.objectStore(s).delete(id)); D[s].delete(id); return true; } catch (e) { estado('No se pudo eliminar.', 1); return false; }
}
const conf = () => guardar('conf', D.conf);

/* ---------- Red: IP, subredes y alcance ---------- */
const ipn = s => { const p = String(s).trim().split('.'); if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return p.reduce((a, x) => a * 256 + +x, 0); };
const nip = n => [24, 16, 8, 0].map(b => Math.floor(n / 2 ** b) % 256).join('.');
function subred(ip, pre) {
  const n = ipn(ip); if (n === null || !(pre >= 0 && pre <= 32)) return null;
  const t = 2 ** (32 - pre), red = Math.floor(n / t) * t, fin = red + t - 1;
  return { red, fin, total: t, masc: nip(2 ** 32 - t), comod: nip(t - 1), pri: pre >= 31 ? red : red + 1, ult: pre >= 31 ? fin : fin - 1, usa: pre >= 31 ? t : t - 2 };
}
function rango(s) {
  s = s.trim(); let r = s.match(/^([\d.]+)\/(\d{1,2})$/);
  if (r) { const x = subred(r[1], +r[2]); return x && [x.red, x.fin]; }
  r = s.match(/^((?:\d{1,3}\.){3})(\d{1,3})-(\d{1,3})$/);
  if (r) { const a = ipn(r[1] + r[2]), b = ipn(r[1] + r[3]); return a !== null && b !== null && a <= b ? [a, b] : null; }
  const n = ipn(s); return n === null ? null : [n, n];
}
const partes = s => String(s || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean);
// Verdadero solo cuando todo el alcance son IP y la dirección queda fuera
function fuera(ip, alc) { const l = partes(alc).map(rango), n = ipn(ip); return n !== null && l.length > 0 && l.every(Boolean) && !l.some(r => n >= r[0] && n <= r[1]); }

/* ---------- Lector de Nmap: XML (-oX) o texto copiado ---------- */
function leerNmap(txt) {
  const hosts = []; let cmd = '', cuando = 0;
  if (/<nmaprun/.test(txt)) {
    const x = new DOMParser().parseFromString(txt.slice(txt.indexOf('<nmaprun')), 'text/xml');
    if (x.querySelector('parsererror')) throw new Error('El archivo está incompleto. Espera a que Nmap termine y vuelve a cargarlo.');
    const r = x.documentElement; cmd = r.getAttribute('args') || ''; cuando = (+r.getAttribute('start') || 0) * 1000;
    r.querySelectorAll(':scope > host').forEach(h => {
      if (h.querySelector('status')?.getAttribute('state') === 'down') return;
      const o = { ip: '', mac: '', fab: '', nom: h.querySelector('hostname')?.getAttribute('name') || '', so: h.querySelector('osmatch')?.getAttribute('name') || '', ptos: [] };
      h.querySelectorAll('address').forEach(a => { if (a.getAttribute('addrtype') === 'mac') { o.mac = a.getAttribute('addr'); o.fab = a.getAttribute('vendor') || ''; } else o.ip = o.ip || a.getAttribute('addr'); });
      h.querySelectorAll('ports > port').forEach(p => {
        if (p.querySelector('state')?.getAttribute('state') !== 'open') return;
        const s = p.querySelector('service'), g = k => s?.getAttribute(k) || '';
        o.ptos.push({ n: +p.getAttribute('portid'), pr: p.getAttribute('protocol'), s: g('name'), v: [g('product'), g('version')].filter(Boolean).join(' ') });
      });
      hosts.push(o);
    });
  } else {
    let o; cmd = txt.match(/^(?:.*?[$#>]\s*)?((?:sudo )?nmap .+)$/m)?.[1] || '';
    for (const l of txt.split(/\r?\n/)) {
      let r = l.match(/^Nmap scan report for (?:(\S+) \()?([^\s()]+)\)?(.*)$/);
      if (r) { o = /host down/.test(r[3]) ? null : { ip: r[2], nom: r[1] || '', mac: '', fab: '', so: '', ptos: [] }; if (o) hosts.push(o); continue; }
      if (!o) continue;
      if ((r = l.match(/^(\d+)\/(tcp|udp)\s+open\s+(\S+)\s*(.*)$/))) o.ptos.push({ n: +r[1], pr: r[2], s: r[3], v: r[4].trim() });
      else if ((r = l.match(/^MAC Address: (\S+)(?: \((.*)\))?/))) { o.mac = r[1]; o.fab = r[2] || ''; }
      else if ((r = l.match(/^(?:OS details|Running): (.+)$/))) o.so = o.so || r[1];
    }
    if (!hosts.length && !/Nmap done/.test(txt)) throw new Error('No reconozco ese contenido. Carga el archivo .xml o pega la salida completa de Nmap.');
  }
  return { id: uid(), f: cuando || Date.now(), cmd, hosts };
}
const nivel = (p) => RIESGOS[p.n]?.[0] || 0;
const NIV = ['', 'Baja', 'Media', 'Alta'];
function hallazgos(t) { // agrupa por puerto en el último dato de cada equipo
  const g = new Map(), ult = new Map();
  [...t.escaneos].sort((a, b) => a.f - b.f).forEach(e => e.hosts.forEach(h => h.ptos.forEach(p => ult.set(h.ip + '|' + p.n, 1))));
  for (const k of ult.keys()) { const [ip, n] = k.split('|'), r = RIESGOS[n]; if (!r) continue; if (!g.has(n)) g.set(n, { n: +n, r, ips: [] }); g.get(n).ips.push(ip); }
  return [...g.values()].sort((a, b) => b.r[0] - a.r[0] || a.n - b.n);
}

/* ---------- Pantallas ---------- */
const NAV = [['trabajos', 'Trabajos', 'M4 8h16v12H4zM9 8V4h6v4M4 13h16'], ['clientes', 'Clientes', 'M4 21V6l8-3 8 3v15M9 21v-5h6v5M9 9h.01M15 9h.01M9 12.5h.01M15 12.5h.01'], ['comandos', 'Comandos', 'M5 7l5 5-5 5M12 18h7'], ['calcular', 'Subredes', 'M12 4v5M5 20v-5h14v5M12 9v6M10 4h4M3 20h4M17 20h4M10 20h4M12 15v5']];
let ruta = '', tab = {}, ctx = null, filtro = '', busca = '';
const cli = t => D.clientes.get(t?.cli);
const nomS = t => GUIAS[t.sint]?.t || { red: 'Revisión de red', claves: 'Revisión de claves', olvido: 'Clave olvidada', auditoria: 'Auditoría de seguridad', exposicion: 'Exposición en internet', cable: 'Cable o puerto con fallas', cambio: 'Cambio de configuración', separar: 'Separar la red', mejwifi: 'Mejorar el WiFi' }[t.sint] || 'Trabajo';
const nomT = t => cli(t)?.nom || 'Cliente sin asignar';
const autOk = t => !!t?.aut?.firma;
const cab = (tit, atras) => { $('#tit').textContent = tit; $('#top').innerHTML = (atras ? `<button data-ir="${atras}">‹ Volver</button>` : '') + `<button data-a="irVersion" aria-label="Versión ${VERSION}, ver detalles">v${VERSION}</button><button data-a="abreLat" class="mbtn" aria-label="Abrir menú">${ico('M4 7h16M4 12h16M4 17h16')}</button>`; pintaNueva(); };
const ir = r => { if (location.hash === '#' + r) pintar(); else location.hash = r; };
const cmdHtml = c => `<div class="cmd"><code>${esc(c)}</code><button data-a="copiar">Copiar</button></div>`;
const todos = COMANDOS.flatMap(c => c[1]), porId = Object.fromEntries(todos.map(c => [c.id, c]));
const limpio = (s, d) => String(s || '').replace(/[^\w.:\/,\- ]/g, '').trim().replace(/^-+/, '') || d;
const SO = { w: 'Windows', l: 'Linux', m: 'Celular' };
const para = (c, o) => o === 'm' ? c.m ?? c.c?.replace(/-oX (\S+)/, '-oX ~/storage/downloads/$1') : c.c || c[o];
const texto = c => rellena(para(c, D.conf.so) || para(c, 'w') || para(c, 'l'), c.u);
// Aviso cuando el comando no existe en el equipo elegido
const solo = c => c.web || para(c, D.conf.so) ? '' : 'Solo ' + (para(c, 'w') && para(c, 'l') ? 'en notebook' : para(c, 'w') ? 'Windows' : 'Linux y celular');
// Los comandos de un solo equipo usan la primera IP cuando arriba hay una red completa
const unEquipo = () => { const o = limpio(D.conf.obj, '192.168.1.1').split(/[ ,]+/)[0], r = rango(o); return r && r[1] > r[0] ? nip(o.includes('/') && r[1] - r[0] > 1 ? r[0] + 1 : r[0]) : o; };
const rellena = (s, u) => s.replace('{obj}', u ? unEquipo() : limpio(D.conf.obj, '192.168.1.0/24').replace(/\s*,\s*/g, ' ')).replace(/\{dom\}/g, limpio(D.conf.dom, 'google.com')).replace('{pto}', limpio(D.conf.pto, '443'));

function pintar(mant) {
  delete document.documentElement.dataset.auth;
  { const l = $('#lat'), bg = $('#latbg'); if (l) { l.classList.remove('on'); l.hidden = true; bg.classList.remove('on'); bg.hidden = true; } }
  if (!DEK) return;
  const y = scrollY; ruta = location.hash.slice(1) || 'trabajos'; $('#est').textContent = '';
  const [k, id] = [ruta.slice(0, 2), ruta.slice(2)];
  const v = { trabajos: vTrabajos, clientes: vClientes, comandos: vComandos, calcular: vCalcular, ajustes: vAjustes, conectar: vConectar, enlace: vEnlace }[ruta];
  if (v) v(); else if (k === 't-' && D.trabajos.has(id)) vTrabajo(D.trabajos.get(id)); else if (k === 'c-' && D.clientes.has(id)) vCliente(D.clientes.get(id));
  else { ruta = 'trabajos'; vTrabajos(); }
  document.querySelector('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const act = k === 't-' ? 'trabajos' : k === 'c-' ? 'clientes' : ['conectar', 'enlace'].includes(ruta) ? 'trabajos' : ruta;
  $('#nav').innerHTML = NAV.map(n => `<a href="#${n[0]}"${n[0] === act ? ' aria-current="page"' : ''}>${ico(n[2])}${n[1]}</a>`).join('');
  scrollTo(0, mant ? y : 0);
}

function filaT(t) {
  const g = GUIAS[t.sint]; return `<li><a class="f" href="#t-${esc(t.id)}"><div><b>${esc(nomT(t))}</b><div class="mut ch">${esc(nomS(t))} · ${fecha(t.f)} ${hora(t.f)}</div></div><span class="et ${t.cerrado ? 'ok' : 'n'}">${t.cerrado ? 'Terminado' : 'Abierto'}</span></a></li>`;
}
function vTrabajos() {
  cab('Maletín de Redes');
  const l = [...D.trabajos.values()].sort((a, b) => !!a.cerrado - !!b.cerrado || b.f - a.f), dias = (Date.now() - D.conf.respaldo) / 864e5;
  m.innerHTML = `${AUTO ? `<button class="b p w grande" data-a="revisar">${ico(ICOR)}Ver la revisión en marcha</button>` : botonAuto()}<p class="mut ch">Conéctate al WiFi del cliente y toca el botón. Busca los equipos, prueba internet y marca lo que conviene revisar.</p>${vencidasHtml()}<h2>¿Qué le pasa al cliente?</h2><div class="sint"><button data-a="nuevoT" data-v="olvido" class="olv">${ico('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2')}Olvidó su clave</button>${Object.entries(GUIAS).map(([k, g]) => `<button data-a="nuevoT" data-v="${k}">${ico(g.i)}${g.t}</button>`).join('')}</div>
  <p class="mut ch">Toca el problema mientras hablas: se abre la guía con qué preguntar. El cliente lo asignas después.</p>
  <button class="audbtn" data-a="nuevoT" data-v="auditoria">${ico('M12 3l7 3v5c0 4-3 7-7 9-4-2-7-5-7-9V6z')}<span><b>Auditoría de seguridad</b><br><small>Revisa la red, las claves y las costumbres, y entrega un informe con puntaje</small></span></button>
  <button class="audbtn" data-a="nuevoT" data-v="exposicion">${ico(AREAS.web[1])}<span><b>Exposición en internet</b><br><small>Con solo el dominio del cliente, muestra qué ve un atacante y cómo corregirlo</small></span></button>
  <button class="audbtn" data-a="nuevoT" data-v="mejwifi">${ico('M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01')}<span><b>Mejorar el WiFi</b><br><small>Te dice qué canal usar y muestra al cliente la velocidad antes y después</small></span></button>
  <button class="audbtn" data-a="nuevoT" data-v="cable">${ico('M5 4h14v11h-3v4H8v-4H5zM9 4v4M12 4v4M15 4v4')}<span><b>Cable o puerto con fallas</b><br><small>Responde sí o no y te dice la causa probable, qué hacer y qué explicarle al cliente</small></span></button>
  <button class="audbtn" data-a="nuevoT" data-v="cambio">${ico('M9 4h6v3H9zM15 5h3v16H6V5h3M9 14l2 2 4-4')}<span><b>Revisar antes de cambiar</b><br><small>Pega los comandos para Cisco o MikroTik y te avisa si cortan la red o te dejan afuera</small></span></button>
  <button class="audbtn" data-a="nuevoT" data-v="separar">${ico('M4 5h16v14H4zM9.5 5v14M14.5 5v14')}<span><b>Separar la red</b><br><small>Visitas, cámaras y cajas aparte del trabajo, con el plan, los comandos y la propuesta</small></span></button>
  <button class="audbtn" data-a="irEnlace">${ico('M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1')}<span><b>Enlace sospechoso</b><br><small>¿Le llegó un mensaje raro al cliente? Analízalo sin abrirlo</small></span></button>
  <button class="b w" data-a="nuevoT" data-v="claves" style="margin-bottom:10px">Revisar claves del cliente</button>
  <button class="b w" data-a="nuevoT" data-v="otro">Otro trabajo o visita</button>
  ${l.length && dias > 7 ? `<div class="nota">${D.conf.respaldo ? 'Tu último respaldo es del ' + fecha(D.conf.respaldo) + '.' : 'Aún no tienes respaldo.'} Tus datos están solo en este equipo. <a href="#ajustes">Respaldar ahora</a></div>` : ''}
  <h2>Tus trabajos</h2>${l.length ? `<ul class="lis">${l.slice(0, 100).map(filaT).join('')}</ul>${l.length > 100 ? '<p class="mut">Se muestran 100. Los demás están en la ficha de cada cliente.</p>' : ''}` : `<p class="mut">Todavía no hay trabajos. Toca un problema para empezar o mira cómo queda uno completo.</p><button class="b" data-a="ejemplo">Cargar un ejemplo</button>`}`;
}

const TABS = [['guia', 'Guía'], ['aut', 'Autorización'], ['esc', 'Escaneo'], ['cla', 'Claves'], ['exp', 'Exposición'], ['inf', 'Informe']];
const tabsDe = t => t.sint === 'auditoria' ? [['aud', 'Auditoría'], ...TABS.slice(1)] : t.sint === 'exposicion' ? [['exp', 'Exposición'], ['aut', 'Autorización'], ['inf', 'Informe']] : t.sint === 'cable' ? [['cab', 'Diagnóstico'], ['inf', 'Informe']] : t.sint === 'cambio' ? [['cam', 'Revisar cambio'], ['inf', 'Informe']] : t.sint === 'separar' ? [['sep', 'Plan'], ['cam', 'Revisar cambio'], ['inf', 'Informe']] : t.sint === 'mejwifi' ? [['wif', 'WiFi'], ['inf', 'Informe']] : t.sint === 'wifi' ? [TABS[0], ['wif', 'Mejorar WiFi'], ...TABS.slice(1)] : t.sint === 'lento' ? [TABS[0], ['wif', 'WiFi'], ['cab', 'Cable'], ...TABS.slice(1)] : ['equipo', 'camaras', 'impresora', 'sininternet'].includes(t.sint) ? [TABS[0], ['cab', 'Cable'], ...TABS.slice(1)] : TABS;
function vTrabajo(t) {
  const c = cli(t), a = tab[t.id] || (t.sint === 'auditoria' ? 'aud' : t.sint === 'exposicion' ? 'exp' : t.sint === 'cable' ? 'cab' : t.sint === 'cambio' ? 'cam' : t.sint === 'separar' ? 'sep' : t.sint === 'mejwifi' ? 'wif' : GUIAS[t.sint] ? 'guia' : ['claves', 'olvido'].includes(t.sint) ? 'cla' : 'esc'), g = GUIAS[t.sint]; cab(nomT(t), 'trabajos');
  m.innerHTML = `<div class="fila"><span>${esc(nomS(t))} · ${fecha(t.f)} ${hora(t.f)}</span>${c?.fono ? `<a href="tel:${esc(c.fono.replace(/[^\d+]/g, ''))}">${esc(c.fono)}</a>` : ''}</div>
  ${c ? `<p><a href="#c-${esc(c.id)}">Ver ficha del cliente</a></p>` : `<label for="selc">Cliente</label><div class="fila"><select id="selc" data-c="asignar" style="flex:2 1 180px"><option value="">Elegir cliente</option>${[...D.clientes.values()].sort((x, y) => x.nom.localeCompare(y.nom)).map(x => `<option value="${esc(x.id)}">${esc(x.nom || 'Sin nombre')}</option>`).join('')}</select><button class="b" data-a="cliDeT">Cliente nuevo</button></div>`}
  <div class="tabs" role="tablist">${tabsDe(t).map(x => `<button role="tab" aria-selected="${x[0] === a}" data-a="tab" data-v="${x[0]}">${x[1]}${x[0] === 'aut' && autOk(t) ? ' ✓' : ''}</button>`).join('')}</div>
  <div>${{ aud: tAud, guia: tGuia, cab: tCab, cam: tCam, sep: tSep, wif: tWif, aut: tAut, esc: tEsc, cla: tCla, exp: tExp, inf: tInf }[a](t, g)}</div>`;
  if (a === 'aut' && !autOk(t)) firma();
}
const paso = (t, k, s, id) => `<div class="paso"><label><input type="checkbox" data-c="paso" data-k="${k}"${t.pasos[k] ? ' checked' : ''}><span>${esc(s)}</span></label></div>${id ? (solo(porId[id]) ? `<span class="et n">${solo(porId[id])}</span>` : '') + cmdHtml(texto(porId[id])) : ''}`;
function tGuia(t, g) {
  return `${g ? `<h2>Pregunta por teléfono</h2>${g.tel.map((s, i) => paso(t, 'p' + i, s)).join('')}` : ''}
  <label for="prob">Qué te contó el cliente</label><textarea id="prob" data-f="prob">${esc(t.prob)}</textarea>
  ${g ? `<h2>En terreno, primero esto</h2>${autoHtml(t)}<h2>Después, en este orden</h2>${so()}${g.ter.map((x, i) => paso(t, 't' + i, x[0], x[1])).join('')}` : ''}
  <button class="b w" data-a="cmdT" style="margin-top:16px">Ver todos los comandos</button>`;
}
function tAut(t) {
  const a = t.aut, c = cli(t);
  if (autOk(t)) return `<h2>Autorización firmada</h2><dl><dt>Autoriza</dt><dd>${esc(a.nom)}</dd>${a.cargo ? `<dt>Cargo</dt><dd>${esc(a.cargo)}</dd>` : ''}<dt>Alcance</dt><dd>${partes(a.alc).map(esc).join('<br>')}</dd><dt>Fecha</dt><dd>${fecha(a.f)} ${hora(a.f)}</dd></dl><img class="firma" src="${esc(a.firma)}" alt="Firma de ${esc(a.nom)}"><p><button class="b" data-a="rehacer">Hacer una nueva</button></p>`;
  const alc = a.alc ?? ((c?.redes || []).map(r => r.ip).filter(Boolean).join('\n') || t.diag?.red || '');
  return `<h2>Antes de escanear, que firme el cliente</h2><p class="mut">Debe firmar alguien que pueda autorizar trabajos en esa red.</p>
  <label for="alc">Redes o equipos autorizados, uno por línea</label><textarea id="alc" data-fa="alc" placeholder="192.168.1.0/24" autocapitalize="off" spellcheck="false">${esc(alc)}</textarea>
  <label for="anom">Nombre de quien autoriza</label><input id="anom" data-fa="nom" value="${esc(a.nom ?? c?.cont ?? '')}" autocomplete="off">
  <label for="acar">Cargo</label><input id="acar" data-fa="cargo" value="${esc(a.cargo)}" autocomplete="off">
  <p class="nota">Autorizo ${D.conf.tec ? 'a ' + esc(D.conf.tec) : 'al técnico'} a revisar y escanear las redes y equipos indicados arriba, para diagnosticar su funcionamiento y seguridad.</p>
  <label>Firma con el dedo</label><canvas class="firma" id="firma" aria-label="Espacio para firmar"></canvas>
  <div class="fila" style="margin-top:12px"><button class="b" data-a="limpiarF">Borrar firma</button><button class="b p" data-a="firmar">Guardar autorización</button></div>`;
}
const COLNIV = ['#22c55e', '#4ba3f5', '#f5a623', '#ef4444'];
const jack = p => { const n = nivel(p), col = COLNIV[n]; return `<div class="jack" title="${esc(p.v || p.s)}"><svg viewBox="0 0 50 42" aria-hidden="true"><rect width="50" height="42" rx="5" fill="#0c1a30" stroke="#5a6f94"/><path d="M8 35V15h8V9h18v6h8v20z" fill="${col}"/><path d="M13 35v-9M18 35v-9M23 35v-9M28 35v-9M33 35v-9M38 35v-9" stroke="#0c1a30" stroke-width="2"/></svg>${p.n}<br><span class="mut">${esc(p.s || p.pr)}</span></div>`; };
function tEsc(t) {
  const e = [...t.escaneos].sort((a, b) => b.f - a.f);
  return `${autOk(t) || t.permiso ? '' : `<p class="mut">Sin autorización firmada. Para un cliente, conviene pedirla en la pestaña Autorización.</p>`}
  <div style="margin-top:16px">${autoHtml(t)}</div>
  ${t.sint === 'auditoria' ? toggleProfundo(t) : ''}
  <h2>Perímetro WiFi</h2><p class="mut ch">Mira las redes a tu alrededor. Una red con el mismo nombre que la del cliente puede ser un ataque desde afuera.</p>
  <button class="b w" data-a="verPerimetro">Ver redes del perímetro</button>${perimetroPanel(t)}
  <details class="nota"><summary><b>Hacerlo con el notebook</b></summary>${so()}${cmdHtml(texto(porId.nmred))}${cmdHtml(texto(porId.nmsv))}
  <p class="mut ch">Pasa el archivo .xml al celular o pega el texto que muestra Nmap.</p><button class="b w" data-a="cargarX">Cargar archivo</button>
  <label for="pega">O pega el resultado</label><textarea id="pega" spellcheck="false" autocapitalize="off" placeholder="Nmap scan report for…"></textarea><button class="b" data-a="pegar">Leer lo pegado</button></details>
  ${panelCambios(t)}
  ${e.map(x => `<h2>${x.hosts.length} ${x.hosts.length === 1 ? 'equipo' : 'equipos'} el ${fecha(x.f)} a las ${hora(x.f)}</h2>${x.cmd ? `<p class="mut ch"><code>${esc(x.cmd)}</code></p>` : ''}${x.hosts.some(h => h.ptos.length) ? `<div class="leyenda"><span><i style="background:${COLNIV[3]}"></i>Prioridad alta</span><span><i style="background:${COLNIV[2]}"></i>Media</span><span><i style="background:${COLNIV[1]}"></i>Baja</span><span><i style="background:${COLNIV[0]}"></i>Sin observación</span></div>` : ''}
   ${x.hosts.slice(0, 256).map(h => `<div class="host"><span class="ip">${esc(h.ip)}</span> <b>${esc(h.nom)}</b>${(() => { const tp = h.nom ? '' : (typeof tipoEquipo === 'function' && tipoEquipo(h)); return tp ? `<div class="et tipo">Parece ${tp}</div>` : ''; })()}${autOk(t) && fuera(h.ip, t.aut.alc) ? '<div class="et n3">Fuera del alcance autorizado</div>' : ''}<div class="mut ch">${esc([h.fab, h.mac, h.so].filter(Boolean).join(' · '))}</div>${h.ptos.length ? `<div class="jacks">${h.ptos.map(jack).join('')}</div>` : ''}</div>`).join('') || '<p>Ningún equipo respondió. Revisa el rango o prueba agregando -Pn.</p>'}
   ${x.hosts.length > 256 ? '<p class="mut">Se muestran los primeros 256.</p>' : ''}<button class="b d" data-a="borraE" data-v="${esc(x.id)}" style="margin-top:12px">Eliminar este escaneo</button>`).join('')}`;
}
function tInf(t) {
  const h = hallazgos(t);
  return `${typeof puntaje === 'function' && evaluado(t) ? anillo(puntaje(t)) : ''}${planHtml(t)}<h2>${h.length ? 'Puntos por revisar' : 'Informe para el cliente'}</h2>
  ${h.map(x => `<div class="hal"><b class="n${x.r[0]}">${NIV[x.r[0]]}: ${esc(x.r[1])} (puerto ${x.n})</b><p>${esc(x.r[2])} ${esc(x.r[3])}</p><p class="mut ch">${x.ips.map(esc).join(', ')}</p></div>`).join('')}
  <p class="mut ch">${h.length ? 'Un puerto abierto no es una falla por sí solo. Confirma cada punto antes de entregarlo.' : 'Si cargas un escaneo, los puertos que conviene revisar aparecen aquí solos.'}</p>
  <label for="hecho">Qué hiciste</label><textarea id="hecho" data-f="hecho">${esc(t.hecho)}</textarea>
  <label for="recom">Qué recomiendas</label><textarea id="recom" data-f="recom">${esc(t.recom)}</textarea>
  <h2>Fotos</h2><button class="b" data-a="foto">Agregar foto</button><div class="fotos">${t.fotos.map(f => `<div><img src="${esc(f.src)}" alt="Foto del trabajo"><button class="b d w" data-a="borraF" data-v="${esc(f.id)}">Quitar</button></div>`).join('')}</div>
  <button class="b p w grande" data-a="enviarI">Enviar informe al cliente</button><p class="mut ch">Se abre la lista para elegir WhatsApp o correo.</p>
  <button class="b w" data-a="pdf">Descargar PDF</button>
  <div class="fila" style="margin-top:12px"><button class="b" data-a="cerrar">${t.cerrado ? 'Volver a abrir' : 'Marcar terminado'}</button><button class="b d" data-a="borraT">Eliminar trabajo</button></div>`;
}

function vClientes() {
  cab('Clientes'); const q = filtro.toLowerCase();
  const l = [...D.clientes.values()].filter(c => (c.nom + ' ' + c.cont + ' ' + c.fono + ' ' + c.dir).toLowerCase().includes(q)).sort((a, b) => a.nom.localeCompare(b.nom));
  m.innerHTML = `<div class="fila"><input id="fil" data-c="filtro" type="search" placeholder="Buscar cliente" aria-label="Buscar cliente" value="${esc(filtro)}" style="flex:2 1 180px"><button class="b p" data-a="nuevoC">Cliente nuevo</button></div>
  ${l.length ? `<ul class="lis" style="margin-top:10px">${l.slice(0, 200).map(c => `<li><a class="f" href="#c-${esc(c.id)}"><div><b>${esc(c.nom || 'Sin nombre')}</b><div class="mut ch">${esc([c.cont, c.fono].filter(Boolean).join(' · ') || 'Sin contacto')}</div></div></a></li>`).join('')}</ul>` : `<p class="mut" style="margin-top:20px">${filtro ? 'Ningún cliente coincide con la búsqueda.' : 'Agrega tu primer cliente con sus redes. Los comandos usarán esas direcciones.'}</p>`}`;
}
function vCliente(c) {
  cab(c.nom || 'Cliente nuevo', 'clientes'); const ts = [...D.trabajos.values()].filter(t => t.cli === c.id).sort((a, b) => b.f - a.f);
  const f = (k, l, x = '') => `<label for="c${k}">${l}</label><input id="c${k}" data-fc="${k}" value="${esc(c[k])}" autocomplete="off" ${x}>`;
  m.innerHTML = `${f('nom', 'Nombre o empresa')}${f('cont', 'Contacto')}${f('fono', 'Teléfono', 'type="tel"')}${f('dir', 'Dirección')}
  <h2>Redes</h2>${c.redes.map((r, i) => `<div class="fr"><input data-fr="redes" data-i="${i}" data-k="sede" value="${esc(r.sede)}" placeholder="Sede" aria-label="Sede"><input data-fr="redes" data-i="${i}" data-k="ip" value="${esc(r.ip)}" placeholder="192.168.1.0/24" aria-label="Rango" autocapitalize="off"><button class="b d" data-a="quita" data-k="redes" data-v="${i}" aria-label="Quitar red">✕</button></div>`).join('')}<button class="b" data-a="mas" data-v="redes">Agregar red</button>
  <h2>Equipos</h2>${c.equipos.map((r, i) => `<div class="fr e"><input data-fr="equipos" data-i="${i}" data-k="nom" value="${esc(r.nom)}" placeholder="Router, switch…" aria-label="Equipo"><input data-fr="equipos" data-i="${i}" data-k="ip" value="${esc(r.ip)}" placeholder="IP" aria-label="IP"><input data-fr="equipos" data-i="${i}" data-k="mod" value="${esc(r.mod)}" placeholder="Marca y modelo" aria-label="Marca y modelo"><input data-fr="equipos" data-i="${i}" data-k="lug" value="${esc(r.lug)}" placeholder="Ubicación" aria-label="Ubicación"><button class="b d" data-a="quita" data-k="equipos" data-v="${i}">Quitar equipo</button></div>`).join('')}<button class="b" data-a="mas" data-v="equipos">Agregar equipo</button>
  <label for="cnotas" style="margin-top:28px">Notas</label><textarea id="cnotas" data-fc="notas">${esc(c.notas)}</textarea><p class="mut ch">No anotes claves aquí. Guárdalas en un gestor de contraseñas.</p>
  <h2>Trabajos</h2>${ts.length ? `<ul class="lis">${ts.map(filaT).join('')}</ul>` : '<p class="mut">Sin trabajos todavía.</p>'}
  <div class="fila" style="margin-top:20px"><button class="b p" data-a="tDeCli">Nuevo trabajo</button><button class="b d" data-a="borraC">Eliminar cliente</button></div>`;
}

const so = () => `<div class="so" style="margin:10px 0">${Object.entries(SO).map(x => `<button class="b" data-a="so" data-v="${x[0]}" aria-pressed="${D.conf.so === x[0]}">${x[1]}</button>`).join('')}</div>`;
function listaCmd() {
  const q = busca.toLowerCase(), sin = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const l = COMANDOS.map(([t, cs]) => [t, cs.filter(c => sin((t + c.t + c.d + [c.c, c.w, c.l, c.m, c.web].join(' ')).toLowerCase()).includes(sin(q)))]).filter(x => x[1].length);
  return l.map(([t, cs]) => `<h2>${t}</h2>${t.includes('Nmap') ? `<p class="mut ch">Solo en redes con autorización. Guardan un archivo .xml que esta app puede leer${D.conf.so === 'm' ? ' y que queda en Descargas' : ''}.</p>` : ''}${cs.map(c => `<div class="it"><h3>${esc(c.t)}</h3>${c.x ? '<span class="et n">Hace cambios</span>' : ''}${solo(c) ? `<span class="et n">${solo(c)}</span>` : ''}${c.web ? `<p><a href="${esc(encodeURI(rellena(c.web)))}" target="_blank" rel="noopener">Abrir en el navegador</a></p>` : cmdHtml(texto(c))}<p class="mut ch">${esc(c.d)}${D.conf.so === 'm' && c.dm ? ' ' + esc(c.dm) : ''}</p></div>`).join('')}`).join('') || '<p class="mut">Ningún comando coincide. Prueba con otra palabra.</p>';
}
const TERMUX = () => `<details class="nota"><summary><b>Preparar Termux la primera vez</b></summary><p>Pega esta línea en Termux y espera a que diga LISTO.</p>${cmdHtml(LINEA)}
  <p>Para que los comandos guarden en Descargas, pega también esta y acepta el permiso.</p>${cmdHtml('termux-setup-storage')}<p class="mut ch">Android limita algunas pruebas: esas aparecen como "Solo en notebook".</p></details>`;
function vComandos() {
  cab('Comandos listos'); const t = D.trabajos.get(ctx), k = D.conf;
  m.innerHTML = `${t ? `<p class="nota${autOk(t) ? '' : ' r'}">Para ${esc(nomT(t))}. ${autOk(t) ? 'Con autorización firmada.' : 'Sin autorización firmada: pídela antes de escanear.'} <a href="#t-${esc(t.id)}">Volver al trabajo</a></p>` : ''}
  <div class="par"><div><label for="kobj" style="margin-top:0">IP o red</label><input id="kobj" data-k="obj" value="${esc(k.obj)}" placeholder="192.168.1.0/24" autocapitalize="off" autocomplete="off" spellcheck="false"></div><div><label for="kdom">Dominio</label><input id="kdom" data-k="dom" value="${esc(k.dom)}" autocapitalize="off" autocomplete="off" inputmode="url"></div><div><label for="kpto">Puerto</label><input id="kpto" data-k="pto" value="${esc(k.pto)}" inputmode="numeric" autocomplete="off"></div></div>
  ${so()}<input id="bus" data-c="busca" type="search" placeholder="Buscar: velocidad, VLAN, correo…" aria-label="Buscar comando" value="${esc(busca)}">${k.so === 'm' ? TERMUX() : ''}<div id="lc">${listaCmd()}</div>`;
}

function calc() {
  const k = D.conf, s = subred(k.sub, +k.pre); if (!s) return '<p class="nota r">Escribe una IP completa, por ejemplo 192.168.1.0</p>';
  const n = ipn(k.sub), pre = +k.pre, bin = n.toString(2).padStart(32, '0'), f = x => x.toLocaleString('es-CL', { useGrouping: 'always' });
  const div = pre <= 29 ? [pre + 1, pre + 2] : [];
  return `<div class="bits" aria-hidden="true">${[0, 1, 2, 3].map(o => `<div class="oct">${[...bin.slice(o * 8, o * 8 + 8)].map((b, i) => `<i class="${o * 8 + i >= pre ? 'h' : ''}">${b}</i>`).join('')}<b>${k.sub.trim().split('.')[o]}</b></div>`).join('')}</div>
  <p class="mut ch">Azul: ${pre} bits de red. Naranjo: ${32 - pre} bits para equipos.</p>
  <dl><dt>Equipos posibles</dt><dd style="font-size:24px">${f(s.usa)}</dd><dt>Red</dt><dd>${nip(s.red)}/${pre}</dd><dt>Primera IP</dt><dd>${nip(s.pri)}</dd><dt>Última IP</dt><dd>${nip(s.ult)}</dd>${pre < 31 ? `<dt>Difusión</dt><dd>${nip(s.fin)}</dd>` : ''}<dt>Máscara</dt><dd>${s.masc}</dd><dt>Wildcard</dt><dd>${s.comod}</dd></dl>
  <button class="b w" data-a="usaRed">Usar esta red en los comandos</button>
  ${div.length ? `<h2>Si la divides</h2>${div.map(p => { const c = 2 ** (p - pre), t = 2 ** (32 - p); return `<p><b>${c} redes /${p}</b>, ${f(t - 2)} equipos cada una</p><p class="mut">${Array.from({ length: c }, (_, i) => nip(s.red + i * t)).join(' · ')}</p>`; }).join('')}` : ''}`;
}
const PIN = [['bn', '#f28c28'], ['n', '#f28c28'], ['bv', '#1f9d55'], ['a', '#1d6fe0'], ['ba', '#1d6fe0'], ['v', '#1f9d55'], ['bc', '#8a5a34'], ['c', '#8a5a34']], NPIN = { bn: 'Bl/Nar', n: 'Nar', bv: 'Bl/Ver', a: 'Azul', ba: 'Bl/Az', v: 'Ver', bc: 'Bl/Caf', c: 'Café' };
const pines = o => `<div class="pin">${o.map((i, k) => { const [n, c] = PIN[i]; return `<div><i style="background:${n[0] === 'b' ? `repeating-linear-gradient(#fff 0 9px,${c} 9px 18px)` : c}"></i>${k + 1}<br>${NPIN[n]}</div>`; }).join('')}</div>`;
function vCalcular() {
  cab('Calculadora de subredes'); const k = D.conf;
  m.innerHTML = `<label for="ksub" style="margin-top:0">Dirección IP</label><input id="ksub" data-k="sub" value="${esc(k.sub)}" inputmode="decimal" autocomplete="off"><label for="kpre">Prefijo: <span id="pv">/${k.pre}</span></label><input type="range" id="kpre" data-k="pre" min="8" max="32" value="${k.pre}"><div id="cal">${calc()}</div>
  <h2>Orden de colores T568B</h2>${pines([0, 1, 2, 3, 4, 5, 6, 7])}<h2>Orden de colores T568A</h2>${pines([2, 5, 0, 3, 4, 1, 6, 7])}<p class="mut ch">Con el conector mirando sus contactos y la pestaña atrás, el 1 queda a la izquierda. Usa el mismo orden en ambas puntas.</p>`;
}
function vAjustes() {
  cab('Respaldo y datos', 'trabajos'); const k = D.conf;
  m.innerHTML = `${versionHtml()}<h2>Tus datos en el informe</h2><label for="ktec">Tu nombre o empresa</label><input id="ktec" data-k="tec" value="${esc(k.tec)}" autocomplete="name"><label for="kfono">Tu teléfono</label><input id="kfono" data-k="fono" type="tel" value="${esc(k.fono)}" autocomplete="tel">
  <h2>Respaldo</h2><p>${D.clientes.size} clientes y ${D.trabajos.size} trabajos, guardados solo en este equipo. ${k.respaldo ? 'Último respaldo: ' + fecha(k.respaldo) + ' ' + hora(k.respaldo) + '.' : 'Aún no hay respaldo.'}</p>
  <div class="fila"><button class="b p" data-a="exportar">Descargar respaldo</button><button class="b" data-a="importar">Restaurar respaldo</button></div>
  ${RESP ? `<form data-form="resp" class="nota"><b>Ese respaldo usa otra clave</b>${usuario}${campo('pr', 'Clave o código del respaldo', 'off')}${malo}<button class="b p w">Abrir respaldo</button></form>` : ''}
  <p class="mut ch">El archivo va cifrado con tu clave actual. Sin esa clave o tu código de recuperación no se puede abrir. Restaurar suma lo que falta y deja la versión más nueva de cada ficha. También sirve para pasar los datos al notebook.</p>
  ${ajClave()}
  <h2>Autoprueba</h2><p class="mut">Verifica que la detección funciona en este equipo, con un caso de prueba. No toca ninguna red.</p><button class="b w" data-a="autoprueba">Probar la app</button>${pruebaHtml()}
  ${[...D.clientes.keys()].includes('ejemplo') ? '<h2>Ejemplo</h2><button class="b d" data-a="sinEjemplo">Quitar datos de ejemplo</button>' : ''}`;
  compara();
}

/* ---------- Firma ---------- */
let trazos = 0;
function firma() {
  const c = $('#firma'), g = c.getContext('2d'), r = devicePixelRatio || 1; trazos = 0;
  c.width = c.clientWidth * r; c.height = c.clientHeight * r; g.scale(r, r); g.lineWidth = 2.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0c1a30';
  let on = 0; const p = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left - c.clientLeft, e.clientY - b.top - c.clientTop]; };
  c.onpointerdown = e => { on = 1; c.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...p(e)); };
  c.onpointermove = e => { if (!on) return; g.lineTo(...p(e)); g.stroke(); trazos++; };
  c.onpointerup = c.onpointercancel = () => on = 0;
}

/* ---------- Archivos ---------- */
let bajar;
async function descargar(nom, blob) {
  if (bajar === undefined) bajar = window.claude?.use ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 8000, null))]).catch(() => null) : false;
  if (bajar) { await bajar.save({ filename: nom, data: blob }); return; }
  if (window.claude?.use) throw new Error('Esta vista no permite descargas.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const pedir = (acc, fn) => { const i = $('#archivo'); i.accept = acc; i.value = ''; i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); };
async function achicar(f) {
  const b = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return { id: uid(), src: c.toDataURL('image/jpeg', .72), w: c.width, h: c.height };
}
const cargaPdf = () => window.jspdf ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jspdf.js'; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar el generador de PDF.')); document.head.append(s); });
async function pdf(t, soloArchivo) {
  await cargaPdf(); const d = new jspdf.jsPDF({ unit: 'mm', format: 'letter' }), W = 216, X = 18, A = W - 36, c = cli(t); let y = 0;
  const ok = s => String(s ?? '').replace(/[^\n\x20-\x7e\xa0-\xff]/g, x => ({ '–': '-', '—': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...' }[x] || ''));
  const cabe = h => { if (y + h > 262) { d.addPage(); y = 20; } };
  const p = (s, { z: tz = 11, b = 0, col = [12, 26, 48], x = X, a = A } = {}) => { d.setFontSize(tz).setFont('helvetica', b ? 'bold' : 'normal'); d.splitTextToSize(ok(s), a).forEach(l => { cabe(tz * .45); d.setFontSize(tz).setFont('helvetica', b ? 'bold' : 'normal').setTextColor(...col); d.text(l, x, y); y += tz * .45; }); };
  const h = s => { cabe(22); y += 6; p(s, { z: 15, b: 1, col: [11, 79, 179] }); y += 1.5; };
  d.setFillColor(11, 79, 179).rect(0, 0, W, 38, 'F'); const lx = typeof LOGO === 'string' ? X + 28 : X; try { if (typeof LOGO === 'string') d.addImage(LOGO, 'PNG', X, 8, 22, 22); } catch (e) {}
  y = 16; p(t.sint === 'auditoria' ? 'Informe de auditoría de seguridad' : t.sint === 'exposicion' ? 'Informe de exposición en internet' : 'Informe de revisión de red', { z: 19, b: 1, col: [255, 255, 255], x: lx, a: W - lx - 12 }); y = 26; p([D.conf.tec, D.conf.fono].filter(Boolean).join('  |  ') || 'Maletín de Redes', { col: [255, 255, 255], x: lx, a: W - lx - 12 }); y = 48;
  p(nomT(t), { z: 16, b: 1 }); y += 1; p([nomS(t), `Atendido el ${fecha(t.f)}`, c?.dir].filter(Boolean).join('  |  '));
  if (typeof puntaje === 'function' && evaluado(t)) { const pz = puntaje(t); const col = [[11, 107, 58], [74, 90, 116], [138, 75, 0], [179, 20, 29]][pz.niv]; y += 5; cabe(16); d.setFillColor(...col).roundedRect(X, y, 70, 13, 2.5, 2.5, 'F'); d.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(12).text(`${pz.s}/100   ${pz.txt}`, X + 6, y + 8.7); d.setFontSize(8).setFont('helvetica', 'normal').text('Puntaje de seguridad', X + 74, y + 8.5); y += 19; }
  const pl = plan(t), bl = (n, l, col) => { if (!l.length) return; cabe(16); y += 2; p(n, { b: 1, col }); l.forEach(i => p('- ' + i)); };
  if (pl.h.length + pl.s.length + pl.b.length) { h('Plan de mejora'); bl('Hoy', pl.h, [179, 20, 29]); bl('Esta semana', pl.s, [138, 75, 0]); bl('Lo que está bien', pl.b, [11, 107, 58]); }
  pdfExpo(t, { h, p, cabe, sal: n => { y += n; } });
  if (t.wifi) pdfWifi(t, { h, p, cabe, sal: n => { y += n; } });
  if (t.prob) { h('Problema informado'); p(t.prob); } if (t.hecho) { h('Trabajo realizado'); p(t.hecho); }
  if (t.diag) { h('Estado de la conexión'); veredicto(t.diag).forEach(v => p(v[1] + ' ' + v[2], { b: v[0] > 1 })); filasDiag(t.diag).forEach(f => p(f[0] + ': ' + f[1], { z: 10, col: [74, 90, 116] })); }
  const g = hallazgos(t);
  if (g.length) { h('Puntos por revisar'); g.forEach(x => { cabe(20); p(`Prioridad ${NIV[x.r[0]].toLowerCase()}: ${x.r[1]} (puerto ${x.n})`, { b: 1, col: [[0, 0, 0], [74, 90, 116], [138, 75, 0], [179, 20, 29]][x.r[0]] }); p(x.r[2] + ' ' + x.r[3]); p('Equipos: ' + x.ips.join(', '), { z: 10, col: [74, 90, 116] }); y += 2.5; }); p('Un puerto abierto no es una falla por sí solo. Las prioridades son una orientación según el servicio encontrado.', { z: 9, col: [74, 90, 116] }); }
  if (t.claves?.length) { h('Revisión de claves'); [...t.claves].sort((a, b) => b.niv - a.niv).forEach(x => p(`${x.cta}: ${NCL[x.niv]}. ${accion(x)}`, { b: x.niv === 3 })); y += 1; p('Las claves se evaluaron en el equipo del técnico y no se guardaron.', { z: 9, col: [74, 90, 116] }); }
  if (t.claves?.length || t.recu?.length) { h('Para no olvidar tus claves'); CONSEJOS.forEach(x => p('- ' + x)); }
  if (t.recom) { h('Recomendaciones'); p(t.recom); }
  const eq = new Map(); [...t.escaneos].sort((a, b) => a.f - b.f).forEach(e => e.hosts.forEach(x => { const o = eq.get(x.ip) || { ...x, ps: new Set() }; o.nom = x.nom || o.nom; o.fab = x.fab || o.fab; x.ptos.forEach(q => o.ps.add(q.n + (q.s ? ' ' + q.s : ''))); eq.set(x.ip, o); }));
  if (eq.size) { h(`Equipos encontrados (${eq.size})`); eq.forEach(o => { cabe(10); const tp = !o.nom && typeof tipoEquipo === 'function' ? tipoEquipo({ ptos: [...o.ps].map(x => ({ n: parseInt(x), s: x.split(' ')[1] || '' })) }) : ''; p([o.ip, o.nom, tp ? 'parece ' + tp : '', o.fab, autOk(t) && fuera(o.ip, t.aut.alc) ? 'Fuera del alcance autorizado' : ''].filter(Boolean).join('  |  '), { z: 10, b: 1 }); if (o.ps.size) p('Puertos abiertos: ' + [...o.ps].join(', '), { z: 10 }); y += 1.5; }); }
  const pm = typeof perimetroDe === 'function' && perimetroDe(t);
  if (pm && (pm.gemelaInsegura || pm.otras.length || pm.abiertas.length)) { h('Perímetro WiFi'); if (pm.gemelaInsegura) p(`Red sin protección con el nombre "${pm.ssidC}": posible red falsa (evil twin). Verificar.`, { b: 1, col: [179, 20, 29] }); else if (pm.otras.length) p(`${pm.otras.length} antena(s) más con el nombre "${pm.ssidC}": confirmar que sean repetidores.`, { col: [138, 75, 0] }); p(`${pm.total} redes alrededor, ${pm.abiertas.length} abiertas.`, { z: 10, col: [74, 90, 116] }); }
  const camb = typeof cambiosDe === 'function' && cambiosDe(t);
  if (camb && (camb.nuevos.length || camb.pn.length || camb.pc.length || camb.idos.length)) { h('Cambios desde la revisión anterior'); if (camb.nuevos.length) p('Equipos nuevos (revisar): ' + camb.nuevos.join(', '), { b: 1, col: [179, 20, 29] }); if (camb.pn.length) p('Puertos nuevos abiertos (revisar): ' + camb.pn.join(', '), { b: 1, col: [179, 20, 29] }); if (camb.pc.length) p('Puertos que se cerraron: ' + camb.pc.join(', '), { col: [11, 107, 58] }); if (camb.idos.length) p('Equipos que ya no están: ' + camb.idos.join(', '), { col: [74, 90, 116] }); }
  if (t.fotos.length) { h('Fotos'); let col = 0, alto = 0; t.fotos.forEach((f, i) => { const w = 86, hh = Math.min(100, w * f.h / f.w), ww = hh * f.w / f.h; if (!col) { alto = Math.max(hh, t.fotos[i + 1] ? Math.min(100, w * t.fotos[i + 1].h / t.fotos[i + 1].w) : 0); cabe(alto + 4); } d.addImage(f.src, 'JPEG', X + col * 94, y, ww, hh); if (col || i === t.fotos.length - 1) y += alto + 6; col = 1 - col; }); }
  if (autOk(t)) { const a = t.aut; cabe(68); h('Autorización del cliente'); p(`${a.nom}${a.cargo ? ', ' + a.cargo : ''}, autorizó el ${fecha(a.f)} a las ${hora(a.f)} la revisión y el escaneo de: ${partes(a.alc).join(', ')}.`); cabe(32); d.addImage(a.firma, 'PNG', X, y, 60, 60 * a.prop); y += 60 * a.prop + 3; }
  const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i).setFontSize(9).setFont('helvetica', 'normal').setTextColor(74, 90, 116); d.text(`Página ${i} de ${n}`, W - X, 272, { align: 'right' }); }
  const nomA = `Informe ${ok(nomT(t)).replace(/[^\wáéíóúñÁÉÍÓÚÑ -]/g, '').slice(0, 50).trim()} ${fecha(t.f)}.pdf`, blob = d.output('blob');
  if (soloArchivo) return { nom: nomA, blob }; await descargar(nomA, blob);
}

/* ---------- Acciones ---------- */
let RESP = null; // respaldo cifrado con otra clave, esperando que la persona la escriba
async function restaurar(j) {
  if (!Array.isArray(j.clientes) || !Array.isArray(j.trabajos)) throw new Error('respaldo');
  const cs = j.clientes.map(c => ({ ...nuevoCli(), ...c })), ts = j.trabajos.map(t => ({ ...nuevoTrab(''), ...t }));
  const nv = (s, l) => l.filter(o => typeof o.id === 'string' && !(D[s].has(o.id) && (D[s].get(o.id).mod || 0) >= (o.mod || 0))), a = nv('clientes', cs), b = nv('trabajos', ts);
  const ca = await Promise.all(a.map(o => cifrar(o))), cb = await Promise.all(b.map(o => cifrar(o)));
  await tx(t => { ca.forEach(o => t.objectStore('clientes').put(o)); cb.forEach(o => t.objectStore('trabajos').put(o)); });
  a.forEach(o => D.clientes.set(o.id, o)); b.forEach(o => D.trabajos.set(o.id, o)); RESP = null; pintar(); aviso(`Restaurado: ${a.length} clientes y ${b.length} trabajos.`);
}
const actual = () => D.trabajos.get(ruta.slice(2)), actC = () => D.clientes.get(ruta.slice(2));
// Si la ficha no tiene redes, anota la que se acaba de revisar
const redAlCliente = async t => { const c = cli(t); if (c && t.diag?.red && !c.redes.some(r => r.ip)) { c.redes = [{ sede: '', ip: t.diag.red }]; await guardar('clientes', c); } };
const nuevoTrab = (sint, c) => ({ id: uid(), f: Date.now(), sint, cli: c || '', prob: '', hecho: '', recom: '', pasos: {}, aut: {}, escaneos: [], fotos: [], cerrado: 0 });
const nuevoCli = () => ({ id: uid(), nom: '', cont: '', fono: '', dir: '', notas: '', redes: [{ sede: '', ip: '' }], equipos: [] });
const usarRed = t => { const r = partes(t.aut?.alc)[0] || cli(t)?.redes.find(x => x.ip)?.ip; if (r && ctx !== t.id) { D.conf.obj = r; conf(); } ctx = t.id; };
// Eliminar pide un segundo toque en el mismo botón
const seguro = b => { if (b.dataset.s) return true; const t = b.textContent; b.dataset.s = 1; b.textContent = 'Toca otra vez para eliminar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.s; b.textContent = t; } }, 3500); return false; };
async function sumarEsc(t, txt) { try { const e = leerNmap(txt); t.escaneos.push(e); if (await guardar('trabajos', t)) { pintar(); aviso(`Escaneo leído: ${e.hosts.length} equipos.`); } } catch (e) { aviso(e.message); } }
const A = {
  async nuevoT(b) { const t = nuevoTrab(b.dataset.v); await guardar('trabajos', t); ir('t-' + t.id); },
  async tDeCli() { const t = nuevoTrab('otro', actC().id); await guardar('trabajos', t); ir('t-' + t.id); },
  async nuevoC() { const c = nuevoCli(); await guardar('clientes', c); ir('c-' + c.id); },
  async cliDeT() { const t = actual(), c = nuevoCli(); await guardar('clientes', c); t.cli = c.id; await redAlCliente(t); await guardar('trabajos', t); ir('c-' + c.id); },
  tab(b) { const t = actual(); tab[t.id] = b.dataset.v; if (b.dataset.v === 'esc') usarRed(t); pintar(1); },
  cmdT() { usarRed(actual()); ir('comandos'); },
  so(b) { D.conf.so = b.dataset.v; conf(); pintar(1); },
  async copiar(b) { const c = b.previousElementSibling; try { await navigator.clipboard.writeText(c.textContent); b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar', 1500); } catch (e) { getSelection().selectAllChildren(c); aviso('Quedó seleccionado: mantén presionado y elige Copiar.'); } },
  limpiarF() { firma(); },
  async firmar() {
    const t = actual(), alc = $('#alc').value.trim(), nom = $('#anom').value.trim();
    if (!alc) return aviso('Falta indicar qué redes o equipos autoriza.'); if (!nom) return aviso('Falta el nombre de quien autoriza.'); if (trazos < 8) return aviso('Falta la firma.');
    const malas = partes(alc).filter(x => /^[\d.\/-]+$/.test(x) && !rango(x)); if (malas.length) return aviso('Revisa esta dirección: ' + malas[0]);
    const c = $('#firma'); t.aut = { alc, nom, cargo: $('#acar').value.trim(), f: Date.now(), firma: c.toDataURL('image/png'), prop: c.height / c.width };
    if (await guardar('trabajos', t)) { pintar(); aviso('Autorización guardada.'); } else t.aut = { alc, nom };
  },
  async rehacer(b) { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Se borrará la firma actual. Toca otra vez'; return; } const t = actual(); t.aut = { alc: t.aut.alc, nom: t.aut.nom, cargo: t.aut.cargo }; await guardar('trabajos', t); pintar(); },
  cargarX() { const t = actual(); pedir('.xml,.nmap,.txt,text/xml,text/plain', async f => sumarEsc(t, await f.text())); },
  pegar() { const v = $('#pega').value; if (!v.trim()) return aviso('Pega primero el resultado de Nmap.'); return sumarEsc(actual(), v); },
  async borraE(b) { if (!seguro(b)) return; const t = actual(); t.escaneos = t.escaneos.filter(x => x.id !== b.dataset.v); await guardar('trabajos', t); pintar(1); },
  foto() { const t = actual(); pedir('image/*', async f => { try { t.fotos.push(await achicar(f)); await guardar('trabajos', t); pintar(1); } catch (e) { aviso('No se pudo leer esa imagen. Prueba con otra.'); } }); },
  async borraF(b) { if (!seguro(b)) return; const t = actual(); t.fotos = t.fotos.filter(x => x.id !== b.dataset.v); await guardar('trabajos', t); pintar(1); },
  async pdf(b) { b.textContent = 'Creando informe…'; try { await pdf(actual()); aviso('Informe creado.'); } catch (e) { aviso('No se creó el informe. ' + (e.message || 'Intenta de nuevo.')); } b.textContent = 'Descargar PDF'; },
  async cerrar() { const t = actual(); t.cerrado = t.cerrado ? 0 : Date.now(); if (await guardar('trabajos', t)) { pintar(1); aviso(t.cerrado ? 'Trabajo terminado.' : 'Trabajo abierto de nuevo.'); } },
  async borraT(b) { if (seguro(b) && await borrar('trabajos', actual().id)) ir('trabajos'); },
  async borraC(b) { const c = actC(); if ([...D.trabajos.values()].some(t => t.cli === c.id)) return aviso('Este cliente tiene trabajos. Elimínalos primero.'); if (seguro(b) && await borrar('clientes', c.id)) ir('clientes'); },
  async mas(b) { const c = actC(); c[b.dataset.v].push(b.dataset.v === 'redes' ? { sede: '', ip: '' } : { nom: '', ip: '', mod: '', lug: '' }); await guardar('clientes', c); pintar(1); },
  async quita(b) { const c = actC(); if (c[b.dataset.k][+b.dataset.v] && Object.values(c[b.dataset.k][+b.dataset.v]).some(Boolean) && !b.dataset.s) { b.dataset.s = 1; aviso('Toca otra vez para quitarlo.'); return; } c[b.dataset.k].splice(+b.dataset.v, 1); await guardar('clientes', c); pintar(1); },
  olvide() { vRecuperar(); }, volverE() { vEntrar(); }, bloquear() { return bloquear(); },
  codOk() { if (!$('#okc').checked) return aviso('Marca la casilla cuando lo hayas guardado.'); $('nav').hidden = false; pintar(); },
  async deCero() { if ($('#bor').value.trim().toUpperCase() !== 'BORRAR') return aviso('Escribe BORRAR para confirmar.'); await tx(t => ['clientes', 'trabajos', 'conf'].forEach(s => t.objectStore(s).clear())); anota(0, 0); location.hash = ''; location.reload(); },
  usaRed() { const s = subred(D.conf.sub, +D.conf.pre); D.conf.obj = nip(s.red) + '/' + D.conf.pre; ctx = null; conf(); ir('comandos'); },
  async exportar() {
    const f = Date.now(), c = await cifrar({ clientes: [...D.clientes.values()], trabajos: [...D.trabajos.values()] });
    const j = JSON.stringify({ app: 'maletin-redes', v: 2, f, clave: reg.clave, cod: reg.cod, iv: b64(c.iv), c: b64(c.c) });
    try { await descargar(`Respaldo Maletin ${fecha(f)}.json`, new Blob([j], { type: 'application/json' })); D.conf.respaldo = f; await conf(); pintar(1); aviso('Respaldo creado. Comprueba que quedó en tus descargas.'); } catch (e) { aviso('No se creó el respaldo. ' + (e.message || '')); }
  },
  importar() {
    pedir('.json,application/json', async f => {
      try {
        const j = JSON.parse(await f.text()); if (j.app !== 'maletin-redes') throw 0;
        if (j.v !== 2) return await restaurar(j);
        let o; try { o = await descifrar({ iv: u8(j.iv), c: u8(j.c) }); } catch (e) { RESP = j; pintar(); $('#pr').focus(); return; }
        await restaurar(o);
      } catch (e) { aviso('Ese archivo no es un respaldo válido o no hay espacio. No se cambió nada.'); }
    });
  },
  async ejemplo() {
    const c = { ...nuevoCli(), id: 'ejemplo', nom: 'Ejemplo: Ferretería Sur', cont: 'Persona de ejemplo', redes: [{ sede: 'Local', ip: '192.168.10.0/24' }], equipos: [{ nom: 'Router', ip: '192.168.10.1', mod: 'MikroTik hEX', lug: 'Bodega' }] };
    const p = (n, s, v = '') => ({ n, pr: 'tcp', s, v }), h = (ip, nom, fab, ptos) => ({ ip, nom, fab, mac: '', so: '', ptos });
    const t = { ...nuevoTrab('lento', 'ejemplo'), id: 'ejemplo', prob: 'La caja se demora y las cámaras se cortan desde ayer.', hecho: 'Se midió la red por cable y se revisaron los equipos conectados.', escaneos: [{ id: uid(), f: Date.now(), cmd: 'nmap -sV 192.168.10.0/24 -oX puertos.xml', hosts: [h('192.168.10.1', 'router', 'Routerboard.com', [p(22, 'ssh'), p(23, 'telnet'), p(80, 'http'), p(8291, 'winbox')]), h('192.168.10.20', 'caja1', 'Dell', [p(445, 'microsoft-ds'), p(3389, 'ms-wbt-server')]), h('192.168.10.51', 'camara1', 'Hikvision', [p(80, 'http'), p(554, 'rtsp')]), h('192.168.10.60', 'impresora', 'Brother', [p(631, 'ipp'), p(9100, 'jetdirect')])] }] };
    await guardar('clientes', c); await guardar('trabajos', t); tab.ejemplo = 'esc'; ir('t-ejemplo');
  },
  async sinEjemplo() { for (const t of [...D.trabajos.values()]) if (t.cli === 'ejemplo') await borrar('trabajos', t.id); await borrar('clientes', 'ejemplo'); pintar(); aviso('Ejemplo eliminado.'); }
};
Object.assign(A, ACC, ACL, AR, AV, AA);
const latItem = (route, iconD, title, sub) => `<button class="lat-item" data-a="vaLat" data-v="${route}">${ico(iconD)}<span class="lat-it-t"><span class="lat-it-n">${esc(title)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
const ICO_CLOUD = 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.5A3.5 3.5 0 0 1 17 18zM12 11v6M9.5 14.5 12 17l2.5-2.5';
function pintaLat() {
  const tec = D.conf.tec;
  const abiertos = [...D.trabajos.values()].filter(t => !t.cerrado).sort((a, b) => b.f - a.f).slice(0, 5);
  $('#lat').innerHTML = `<div class="lat-ws">${typeof MARCA === 'string' ? MARCA : ''}<div class="lat-ws-t"><b>Maletín de Redes</b><small>${esc(tec || 'Herramientas de red')}</small></div><button class="lat-x" data-a="cierraLat" aria-label="Cerrar menú">${ico('M6 6l12 12M18 6 6 18')}</button></div>
  <div class="lat-search">${ico('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4')}<input id="latq" placeholder="Buscar cliente o trabajo" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Buscar"></div>
  <div id="latres"></div>
  <div class="lat-rest">
  <div class="lat-grid">${NAV.map(n => `<button class="lat-tile${n[0] === ruta ? ' on' : ''}" data-a="vaLat" data-v="${n[0]}">${ico(n[2])}<span>${n[1]}</span></button>`).join('')}</div>
  ${abiertos.length ? `<p class="lat-sec">En curso</p><div class="lat-list">${abiertos.map(t => latItem('t-' + t.id, NAV[0][2], nomT(t), nomS(t) + ' · ' + fecha(t.f))).join('')}</div>` : ''}
  <p class="lat-sec">Datos y app</p>
  <div class="lat-list">${latItem('ajustes', ICO_CLOUD, 'Respaldo y datos')}<button class="lat-item lat-salir" data-a="salir">${ico('M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M14 12H5')}<span class="lat-it-t"><span class="lat-it-n">Cerrar sesión</span></span></button></div>
  <div class="lat-foot">Maletín de Redes · v${VERSION}</div></div>`;
}
function latBuscar(q) {
  q = q.trim().toLowerCase(); const r = $('#latres'), rest = $('#lat .lat-rest');
  if (!q) { r.innerHTML = ''; if (rest) rest.hidden = false; return; }
  if (rest) rest.hidden = true;
  const cs = [...D.clientes.values()].filter(c => (c.nom || '').toLowerCase().includes(q)).slice(0, 6);
  const ts = [...D.trabajos.values()].filter(t => (nomT(t) + ' ' + nomS(t) + ' ' + (t.prob || '')).toLowerCase().includes(q)).slice(0, 8);
  if (!cs.length && !ts.length) { r.innerHTML = '<p class="mut ch" style="padding:10px 8px 0">Nada encontrado.</p>'; return; }
  r.innerHTML = `${cs.length ? `<p class="lat-sec">Clientes</p><div class="lat-list">${cs.map(c => latItem('c-' + c.id, NAV[1][2], c.nom || 'Sin nombre', 'Cliente')).join('')}</div>` : ''}${ts.length ? `<p class="lat-sec">Trabajos</p><div class="lat-list">${ts.map(t => latItem('t-' + t.id, NAV[0][2], nomT(t), nomS(t))).join('')}</div>` : ''}`;
}
document.addEventListener('input', e => { if (e.target.id === 'latq') latBuscar(e.target.value); });
const cerrarLat = () => { const bg = $('#latbg'), l = $('#lat'); if (!bg) return; bg.classList.remove('on'); l.classList.remove('on'); setTimeout(() => { bg.hidden = true; l.hidden = true; }, 280); };
Object.assign(A, {
  salir() { cerrarLat(); return bloquear(); },
  salirPin() { quitaSoft(); return bloquear(); },
  async pinoff() { delete D.conf.pin; await conf(); pintar(); aviso('PIN quitado.'); },
  abreLat() { pintaLat(); const bg = $('#latbg'), l = $('#lat'); bg.hidden = false; l.hidden = false; requestAnimationFrame(() => { bg.classList.add('on'); l.classList.add('on'); }); },
  cierraLat: cerrarLat,
  vaLat(b) { cerrarLat(); ir(b.dataset.v); }
});
let ocupado = 0;
document.addEventListener('click', async e => {
  const r = e.target.closest('[data-ir]'); if (r) return ir(r.dataset.ir);
  const b = e.target.closest('[data-a]'); if (!b || ocupado) return; ocupado = 1;
  try { await A[b.dataset.a](b); } catch (x) { console.error(x); aviso('Algo falló. Intenta de nuevo.'); } finally { ocupado = 0; }
});
let gT, pend = null; var despues = (s, o) => { if (pend && pend[1] !== o) guardar(...pend); pend = [s, o]; clearTimeout(gT); gT = setTimeout(vaciar, 350); };
const vaciar = () => { clearTimeout(gT); if (pend) { const p = pend; pend = null; return guardar(...p); } };
addEventListener('pagehide', vaciar); document.addEventListener('visibilitychange', () => document.hidden && vaciar());
document.addEventListener('input', e => {
  const x = e.target, d = x.dataset;
  if (d.f) { const t = actual(); t[d.f] = x.value; despues('trabajos', t); }
  else if (d.fa) { const t = actual(); t.aut[d.fa] = x.value; despues('trabajos', t); }
  else if (d.fc) { const c = actC(); c[d.fc] = x.value; if (d.fc === 'nom') $('#tit').textContent = x.value || 'Cliente nuevo'; despues('clientes', c); }
  else if (d.fr) { const c = actC(); c[d.fr][+d.i][d.k] = x.value; despues('clientes', c); }
  else if (d.k && x.id[0] === 'k') { D.conf[d.k] = d.k === 'pre' ? +x.value : x.value; despues('conf', D.conf); if ($('#lc')) $('#lc').innerHTML = listaCmd(); if ($('#cal')) { $('#cal').innerHTML = calc(); $('#pv').textContent = '/' + D.conf.pre; } }
  else if (d.c === 'filtro') { filtro = x.value; const p = x.selectionStart; vClientes(); const n = $('#fil'); n.focus(); n.setSelectionRange(p, p); }
  else if (d.c === 'busca') { busca = x.value; $('#lc').innerHTML = listaCmd(); }
});
document.addEventListener('change', async e => {
  const d = e.target.dataset;
  if (d.c === 'paso') { const t = actual(); t.pasos[d.k] = e.target.checked ? 1 : 0; guardar('trabajos', t); }
  if (d.c === 'prof') { const t = actual(); t.profundo = e.target.checked ? 1 : 0; guardar('trabajos', t); }
  if (d.c === 'ver') e.target.form.querySelectorAll('input[id^=p]').forEach(i => i.type = e.target.checked ? 'text' : 'password');
  if (d.c === 'bloqueo') { D.conf.bloqueo = +e.target.value; conf(); }
  if (d.c === 'asignar' && e.target.value) { const t = actual(); t.cli = e.target.value; await redAlCliente(t); await guardar('trabajos', t); pintar(1); }
});
addEventListener('hashchange', () => { vaciar(); pintar(); });
(async () => {
  try {
    base = await abrir(); base.onversionchange = () => base.close();
    if (!crypto.subtle) throw new Error('sin cifrado'); navigator.storage?.persist?.().catch(() => {});
    reg = (await leer('conf')).find(x => x.id === 'llave') || null;
    if (reg) vEntrar(); else vCrear((await leer('trabajos')).length + (await leer('clientes')).length > 0);
  } catch (e) { console.error(e); sinMenu('No se puede abrir'); m.innerHTML = '<p>Este navegador no deja guardar datos cifrados. Abre la app en Chrome, fuera del modo incógnito.</p>'; }
})();

'use strict';
/* Auditoría de seguridad: junta todo (red, claves, costumbres) en un puntaje y un plan. */
// Marcas frecuentes (zona franca: llega equipo de todas partes). La lista ayuda, pero el aviso por tipo de equipo cubre lo que no reconoce.
const VEND = [['hikvision', 'Hikvision'], ['dahua', 'Dahua'], ['ezviz', 'EZVIZ'], ['imou', 'Imou'], ['uniview', 'Uniview'], ['reolink', 'Reolink'], ['foscam', 'Foscam'], ['longse', 'Longse'], ['provision', 'Provision'], ['jovision', 'Jovision'], ['tiandy', 'Tiandy'], ['xiongmai', 'XiongMai'], ['tenvis', 'Tenvis'], ['annke', 'Annke'], ['tp-link', 'TP-Link'], ['tplink', 'TP-Link'], ['mercusys', 'Mercusys'], ['tenda', 'Tenda'], ['totolink', 'Totolink'], ['cudy', 'Cudy'], ['ruijie', 'Ruijie'], ['d-link', 'D-Link'], ['dlink', 'D-Link'], ['mikrotik', 'MikroTik'], ['routerboard', 'MikroTik'], ['ubiquiti', 'Ubiquiti'], ['huawei', 'Huawei'], ['zte', 'ZTE'], ['nokia', 'Nokia'], ['technicolor', 'Technicolor'], ['arris', 'Arris'], ['zyxel', 'Zyxel'], ['netgear', 'Netgear'], ['linksys', 'Linksys'], ['cisco', 'Cisco'], ['aruba', 'Aruba'], ['grandstream', 'Grandstream'], ['yealink', 'Yealink'], ['nexxt', 'Nexxt'], ['xiaomi', 'Xiaomi'], ['redmi', 'Xiaomi']];
// Por tipo de equipo, según puertos: cubre marcas importadas que no están en la lista
const TIPO = [
  { ps: [554, 34567, 37777, 8899, 37778, 10554], sv: ['rtsp'], t: 'una cámara o grabador' },
  { ps: [9100, 515, 631], sv: ['ipp', 'jetdirect', 'printer'], t: 'una impresora de red' },
  { ps: [445, 139, 3389], sv: ['microsoft-ds', 'netbios-ssn', 'ms-wbt-server'], t: 'un computador o servidor Windows' },
  { ps: [548, 2049, 873], sv: ['afp', 'nfs'], t: 'un servidor de archivos o NAS' },
  { ps: [5060], sv: ['sip'], t: 'un teléfono IP o central telefónica' },
  { ps: [23, 2323, 8291, 7547, 161], sv: ['winbox', 'telnet', 'snmp'], t: 'un router o equipo de red' }
];
function tipoEquipo(h) { const ps = new Set((h.ptos || []).map(p => p.n)); const svs = (h.ptos || []).map(p => (p.s || '').toLowerCase()); const t = TIPO.find(x => x.ps.some(n => ps.has(n)) || x.sv.some(v => svs.includes(v))); return t ? t.t : ''; }
// Avisos por equipo que no salen del puerto: equipos que suelen traer clave de fábrica
function avisosEquipos(t) {
  const eq = new Map(); [...(t.escaneos || [])].forEach(e => e.hosts.forEach(h => eq.set(h.ip, h)));
  const out = [];
  eq.forEach(h => {
    const txt = ((h.fab || '') + ' ' + (h.nom || '') + ' ' + (h.ptos || []).map(p => p.v).join(' ')).toLowerCase();
    const v = VEND.find(x => txt.includes(x[0])), tipo = tipoEquipo(h);
    if (v) out.push([3, `Confirmar que se cambió la clave de fábrica del equipo ${v[1]} (${h.ip}).`]);
    else if (tipo) out.push([3, `El equipo en ${h.ip} parece ${tipo}, de marca no reconocida. Confirma que la clave de fábrica fue cambiada y que no quede abierto a internet.`]);
  });
  return out;
}
// ¿Hay algo que auditar ya medido?
const evaluado = t => !!(t.escaneos?.length || t.claves?.length || t.diag || t.expo || Object.values(t.pract || {}).some(Boolean));
// Puntaje a partir del plan: cada acción de hoy pesa más que una de esta semana
function puntaje(t) {
  const p = plan(t), s = Math.max(0, Math.min(100, 100 - 13 * p.h.length - 5 * p.s.length));
  const n = s >= 85 ? ['Buena', 0] : s >= 65 ? ['Aceptable', 2] : s >= 45 ? ['Débil', 2] : ['Crítica', 3];
  return { s, txt: n[0], niv: n[1], p };
}
const anillo = pz => { const c = pz.niv === 0 ? 'var(--ok)' : pz.niv === 3 ? 'var(--alta)' : 'var(--media)'; const pp = pz.p || { h: [], s: [], b: [] }; const pill = (n, l, cl) => `<span class="pz-pill ${cl}"><b>${n}</b> ${l}</span>`; return `<div class="score niv${pz.niv}"><div class="ring" style="--c:${c};--p:${pz.s}"><b>${pz.s}</b></div><div class="score-d"><b class="ver${pz.niv} big">${esc(pz.txt)}</b><p class="mut ch">Puntaje de seguridad, de 0 a 100</p><div class="pz-pills">${pill(pp.h.length, 'hoy', 'a3')}${pill(pp.s.length, 'esta semana', 'a2')}${pill(pp.b.length, 'bien', 'a0')}</div></div></div>`; };

function tAud(t) {
  const au = autOk(t) || t.permiso, ev = evaluado(t), pz = ev ? puntaje(t) : null, esc0 = t.escaneos?.length;
  const paso = (ok, tit, sub, bot) => `<div class="it apaso"><span class="chk ${ok ? 'si' : ''}">${ok ? '✓' : ''}</span><div style="flex:1"><b>${tit}</b><p class="mut ch">${sub}</p>${bot}</div></div>`;
  return `${ev ? anillo(pz) : '<p class="nota">Aún no hay nada medido. Sigue los pasos y el puntaje aparece solo.</p>'}
  <h2>Pasos de la auditoría</h2>
  ${paso(autOk(t), '1. Autorización del cliente', autOk(t) ? 'Firmada.' : 'Que el dueño autorice la revisión.', `<button class="b w" data-a="tab" data-v="aut">${autOk(t) ? 'Ver autorización' : 'Pedir autorización'}</button>`)}
  ${paso(esc0, '2. Revisar la red', esc0 ? `${[...t.escaneos].at(-1).hosts.length} equipos encontrados.` : 'Busca equipos y puertos inseguros.', au ? `<button class="b p w" data-a="revisar">${esc0 ? 'Revisar de nuevo' : 'Revisar la red ahora'}</button>` : '<span class="et n3">Falta la autorización</span>')}
  ${paso(t.claves?.length, '3. Revisar las claves', t.claves?.length ? `${t.claves.length} evaluadas.` : 'El cliente escribe sus claves y la app las evalúa.', '<button class="b w" data-a="tab" data-v="cla">Ir a Claves</button>')}
  ${paso(Object.values(t.pract || {}).some(Boolean), '4. Costumbres del negocio', 'Respaldos, accesos, dos pasos y más.', '<button class="b w" data-a="irPract">Responder</button>')}
  ${paso(t.expo && !t.expo.error, '5. Exposición del dominio', 'Revisa si el correo del cliente se puede suplantar (SPF, DMARC) y qué hay publicado.', `<input id="expod" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="empresa.cl" value="${esc(t.expo?.dom || '')}"><button class="b w" data-a="revisarExpo" style="margin-top:8px">Revisar dominio</button>${expoPanel(t)}`)}
  ${ev ? `<h2>Resumen</h2>${resumenPlan(t)}<button class="b p w grande" data-a="tab" data-v="inf" style="margin-top:12px">Ver informe y enviarlo</button>` : ''}`;
}
const resumenPlan = t => { const p = plan(t), c = (n, l, cl) => l.length ? `<p class="${cl}"><b>${n}: ${l.length}</b></p>` : ''; return `${c('Hoy', p.h, 'ver3')}${c('Esta semana', p.s, 'ver2')}${c('Está bien', p.b, 'ver0')}` || '<p class="mut">Sin observaciones.</p>'; };
const AA = {
  async revisarExpo(b) {
    const d = document.querySelector('#expod')?.value || ''; if (!d.trim()) return aviso('Escribe el dominio del cliente, como empresa.cl');
    b.textContent = 'Revisando…'; b.disabled = true; let e;
    try { e = await expoDominio(d); } catch (x) { e = { error: 'No se pudo consultar. Revisa tu internet.' }; }
    if (!DEK) return; const t = actual(); t.expo = e; await guardar('trabajos', t); if (ruta === 't-' + t.id) { pintar(1); document.querySelector('#expod') && null; }
    if (e.error) aviso(e.error);
  },
  irPract() { const t = actual(); tab[t.id] = 'cla'; pintar(1); setTimeout(() => [...document.querySelectorAll('h2')].find(h => h.textContent.includes('Costumbres'))?.scrollIntoView(), 60); } };

/* ---------- Revisión profunda (opcional): lee scripts NSE del XML ---------- */
function leerVuln(xml) {
  const out = [];
  try {
    const x = new DOMParser().parseFromString(xml.slice(xml.indexOf('<nmaprun')), 'text/xml');
    x.querySelectorAll('host').forEach(h => {
      if (h.querySelector('status')?.getAttribute('state') === 'down') return;
      let ip = ''; h.querySelectorAll('address').forEach(a => { if (a.getAttribute('addrtype') !== 'mac') ip = ip || a.getAttribute('addr'); });
      h.querySelectorAll('script').forEach(sc => out.push({ ip, id: sc.getAttribute('id') || '', o: (sc.getAttribute('output') || '').trim() }));
    });
  } catch (e) {}
  return out;
}
// Reglas: de la salida cruda a un aviso claro con prioridad
function interpretarVuln(scripts) {
  const r = [], add = (niv, ip, txt) => r.push([niv, `${txt} (${ip}).`]);
  scripts.forEach(s => {
    const o = s.o.toUpperCase();
    if (s.id === 'smb-vuln-ms17-010' && o.includes('VULNERABLE')) add(3, s.ip, 'Vulnerable a EternalBlue (MS17-010), la falla que usan los secuestros de datos. Actualizar Windows urgente');
    else if (s.id === 'ftp-anon' && o.includes('ANONYMOUS')) add(3, s.ip, 'El FTP permite entrar sin clave (anónimo). Desactivarlo');
    else if (s.id === 'smb-protocols' && (o.includes('SMBV1') || o.includes('NT LM 0.12'))) add(3, s.ip, 'Acepta SMBv1, un protocolo antiguo e inseguro. Desactivarlo');
    else if (s.id === 'telnet-encryption' && o.includes('NO ENCRYPTION')) add(3, s.ip, 'El Telnet va sin cifrar. Cambiar a SSH');
    else if (s.id === 'rdp-ntlm-info') add(2, s.ip, 'Tiene escritorio remoto (RDP) accesible. Dejarlo solo tras una VPN');
    else if (s.id === 'ssl-enum-ciphers' && /\bF\b/.test(s.o)) add(2, s.ip, 'El cifrado web tiene configuraciones débiles (grado F). Actualizar el certificado y los protocolos');
    else if (s.id === 'ssl-cert' && /expired|caducad/i.test(s.o)) add(2, s.ip, 'El certificado web está vencido. Renovarlo');
    else if (/VULNERABLE/.test(o)) add(3, s.ip, `Posible vulnerabilidad detectada (${s.id})`);
  });
  // sin duplicar
  const vis = new Set();
  return r.filter(x => { const k = x[1]; if (vis.has(k)) return false; vis.add(k); return true; });
}
// Todos los hallazgos profundos de un trabajo
function vulnDe(t) {
  const sc = []; (t.escaneos || []).forEach(e => { if (e.vulnxml) sc.push(...leerVuln(e.vulnxml)); if (e.vuln) sc.push(...[]); });
  return interpretarVuln(sc);
}

/* ---------- Exposición del dominio: SPF, DMARC, MX y DNSSEC por DNS-over-HTTPS ---------- */
async function doh(name, type) {
  for (const u of ['https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + type, 'https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(name) + '&type=' + type]) {
    try { const c = new AbortController(), t = setTimeout(() => c.abort(), 7000); const r = await fetch(u, { headers: { accept: 'application/dns-json' }, signal: c.signal }); clearTimeout(t); if (r.ok) return await r.json(); } catch (e) {}
  }
  return null;
}
const txts = j => (j?.Answer || []).map(a => String(a.data || '').replace(/^"|"$/g, '').replace(/" +"/g, ''));
const limpiaDom = d => String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
async function expoDominio(dom) {
  dom = limpiaDom(dom);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dom)) return { error: 'Escribe un dominio válido, como empresa.cl' };
  const [spfJ, dmJ, mxJ] = await Promise.all([doh(dom, 'TXT'), doh('_dmarc.' + dom, 'TXT'), doh(dom, 'MX')]);
  if (!spfJ && !dmJ && !mxJ) return { error: 'No se pudo consultar. Revisa tu internet y el nombre del dominio.' };
  if (spfJ?.Status === 3 && mxJ?.Status === 3) return { error: 'El dominio no existe o está mal escrito. Revisa el nombre.' };
  const spf = txts(spfJ).find(x => /^v=spf1/i.test(x)) || '', dm = txts(dmJ).find(x => /^v=DMARC1/i.test(x)) || '';
  const pol = ((dm.match(/p=(\w+)/i) || [])[1] || '').toLowerCase();
  const mx = (mxJ?.Answer || []).filter(a => a.type === 15).map(a => String(a.data).replace(/^\d+\s+/, '').replace(/\.$/, ''));
  return { dom, f: Date.now(), spf: { ok: !!spf }, dmarc: { ok: !!dm, pol }, mx, dnssec: !!(spfJ?.AD || mxJ?.AD) };
}
// Problemas para el puntaje y el plan (solo los que suman al puntaje)
function expoDe(t) {
  const e = t.expo, r = []; if (!e || e.error) return r;
  if (!e.spf.ok) r.push([2, `El correo de ${e.dom} no tiene SPF: otros pueden enviar correos haciéndose pasar por el cliente. Agregar un registro SPF.`]);
  if (!e.dmarc.ok) r.push([2, `El correo de ${e.dom} no tiene DMARC. Agregarlo para frenar la suplantación.`]);
  else if (e.dmarc.pol === 'none') r.push([2, `El DMARC de ${e.dom} solo observa (p=none). Subirlo a quarantine o reject.`]);
  return r;
}
const si = b => b ? '<span class="ver0">✓</span>' : '<span class="ver3">✗</span>';
function expoPanel(t) {
  const e = t.expo; if (!e) return '';
  if (e.error) return `<p class="ver2">${esc(e.error)}</p>`;
  return `<div class="nota"><b>${esc(e.dom)}</b>
  <p>${si(e.spf.ok)} SPF del correo ${e.spf.ok ? '(configurado)' : '(falta)'}</p>
  <p>${si(e.dmarc.ok && e.dmarc.pol !== 'none')} DMARC ${e.dmarc.ok ? '(' + (e.dmarc.pol || 'sin política') + ')' : '(falta)'}</p>
  <p>${si(e.dnssec)} DNSSEC ${e.dnssec ? '(activo)' : '(no detectado)'}</p>
  <p>${si(e.mx.length > 0)} Correo propio ${e.mx.length ? '(' + e.mx.length + ' servidor' + (e.mx.length > 1 ? 'es' : '') + ')' : '(sin MX)'}</p>
  <p><a href="https://crt.sh/?q=${encodeURIComponent(e.dom)}" target="_blank" rel="noopener">Ver subdominios publicados (crt.sh)</a></p>
  <p class="mut ch">El vencimiento del certificado se revisa en Comandos → Dominio del cliente. Medido el ${fecha(e.f)}.</p></div>`;
}


/* ---------- Modo administrador: puerta de la revisión profunda ---------- */
function toggleProfundo(t) {
  if (D.conf.admin && !adminUnlocked)
    return `<div class="prof">${ico('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z')}<div><b>Revisión profunda (solo administrador)</b><br><small class="mut">Desbloquéala con tu clave de administrador.</small><input id="adminp" type="password" autocomplete="one-time-code" inputmode="text" placeholder="Clave de administrador"><button class="b w" data-a="adminUnlock" style="margin-top:8px">Desbloquear</button></div></div>`;
  return `<label class="prof"><input type="checkbox" data-c="prof"${t.profundo ? ' checked' : ''}><span><b>Revisión profunda de vulnerabilidades</b>${D.conf.admin ? ' <span class="ver0 ch">(administrador)</span>' : ''}<br><small class="mut">Busca fallas conocidas (EternalBlue, SMBv1, cifrado débil, FTP abierto). Tarda más y es intrusiva: úsala solo cuando el cliente pida algo más profundo, y con cuidado en equipos antiguos o frágiles.</small></span></label>`;
}
Object.assign(AA, {
  async adminUnlock(b) {
    const p = document.querySelector('#adminp')?.value || ''; if (!p) return aviso('Escribe tu clave de administrador.');
    b.disabled = true; b.textContent = 'Comprobando…';
    const ok = await adminOk(D.conf.admin, p); if (!DEK) return;
    if (ok) { adminUnlocked = true; aviso('Modo administrador desbloqueado.'); pintar(1); }
    else { b.disabled = false; b.textContent = 'Desbloquear'; aviso('Clave de administrador incorrecta.'); }
  }
});

/* ---------- Autoprueba: verifica el motor de detección sobre un caso conocido ---------- */
let PRUEBA = null;
async function autoprueba() {
  await cargaFuerza();
  const X = '<?xml version="1.0"?><nmaprun start="1"><host><status state="up"/><address addr="10.0.0.1" addrtype="ipv4"/><address addr="AA:BB:CC:DD:EE:01" addrtype="mac" vendor="Routerboard.com"/><ports><port protocol="tcp" portid="23"><state state="open"/><service name="telnet"/></port></ports></host><host><status state="up"/><address addr="10.0.0.2" addrtype="ipv4"/><ports><port protocol="tcp" portid="445"><state state="open"/><service name="microsoft-ds"/></port></ports></host></nmaprun>';
  const V = '<?xml version="1.0"?><nmaprun start="1"><host><status state="up"/><address addr="10.0.0.2" addrtype="ipv4"/><ports><port portid="445"><script id="smb-vuln-ms17-010" output="VULNERABLE"/></port></ports></host></nmaprun>';
  const t = { escaneos: [{ id: 'p', f: Date.now(), hosts: leerNmap(X).hosts, vulnxml: V }], diag: { wifi: { seg: 'wep', wps: true } }, claves: [], pract: { resp: 'no' }, expo: { dom: 'prueba.cl', f: Date.now(), spf: { ok: false }, dmarc: { ok: false, pol: '' }, mx: [], dnssec: false } };
  const txt = plan(t).h.concat(plan(t).s).join(' | ');
  return [
    ['Detecta puertos inseguros (Telnet)', hallazgos(t).some(x => x.n === 23)],
    ['Detecta vulnerabilidad crítica (EternalBlue)', /EternalBlue/i.test(txt)],
    ['Detecta equipo con clave de fábrica', avisosEquipos(t).length > 0],
    ['Detecta WiFi inseguro (WEP/WPS)', /WEP|WPS/i.test(txt)],
    ['Detecta dominio sin SPF/DMARC', /SPF|DMARC/i.test(txt)],
    ['Detecta falta de respaldo', /respaldo/i.test(txt)],
    ['Rechaza una clave muy débil', juzgar('123456', []).niv === 3],
    ['Aprueba una clave fuerte', juzgar('Gato-azul-corre-7431-globos', []).niv === 0]
  ];
}
const pruebaHtml = () => { if (!PRUEBA) return ''; const bien = PRUEBA.filter(x => x[1]).length; return `<div class="nota"><b class="${bien === PRUEBA.length ? 'ver0' : 'ver3'}">${bien} de ${PRUEBA.length} detecciones correctas</b>${PRUEBA.map(x => `<p class="ch">${x[1] ? '<span class="ver0">✓</span>' : '<span class="ver3">✗</span>'} ${esc(x[0])}</p>`).join('')}<p class="mut ch">Prueba el motor en este equipo con un caso conocido. No toca ninguna red.</p></div>`; };

/* ---------- Comparación antes/después: cambios desde la revisión anterior ---------- */
function baselineDe(t) {
  const sc = [...(t.escaneos || [])].sort((a, b) => a.f - b.f);
  if (sc.length >= 2) return sc[sc.length - 2];
  if (t.cli) { const o = [...D.trabajos.values()].filter(x => x.id !== t.id && x.cli === t.cli && x.escaneos?.length && x.f < t.f).sort((a, b) => b.f - a.f)[0]; if (o) return [...o.escaneos].sort((a, b) => a.f - b.f).at(-1); }
  return null;
}
function comparar(act, base) {
  const setIp = s => new Set(s.hosts.map(h => h.ip)), pmap = s => { const m = new Map(); s.hosts.forEach(h => m.set(h.ip, new Set((h.ptos || []).map(p => p.n)))); return m; };
  const A = setIp(act), B = setIp(base), ma = pmap(act), mb = pmap(base), pn = [], pc = [];
  A.forEach(ip => { if (!B.has(ip)) return; const a = ma.get(ip), b = mb.get(ip); a.forEach(p => { if (!b.has(p)) pn.push(ip + ':' + p); }); b.forEach(p => { if (!a.has(p)) pc.push(ip + ':' + p); }); });
  return { nuevos: [...A].filter(x => !B.has(x)), idos: [...B].filter(x => !A.has(x)), pn, pc };
}
function cambiosDe(t) {
  const sc = [...(t.escaneos || [])].sort((a, b) => a.f - b.f), base = baselineDe(t); if (!sc.length || !base) return null;
  return { f: base.f, ...comparar(sc.at(-1), base) };
}
function panelCambios(t) {
  const c = cambiosDe(t); if (!c) return '';
  const fila = (cl, et, l) => l.length ? `<p class="${cl}"><b>${et}:</b> ${l.map(esc).join(', ')}</p>` : '';
  const hay = c.nuevos.length || c.idos.length || c.pn.length || c.pc.length;
  return `<div class="nota"><b>Cambios desde la revisión del ${fecha(c.f)}</b>
  ${fila('ver3', 'Equipos nuevos (revisar)', c.nuevos)}${fila('ver3', 'Puertos nuevos abiertos (revisar)', c.pn)}
  ${fila('ver0', 'Puertos que se cerraron', c.pc)}${fila('mut', 'Equipos que ya no están', c.idos)}
  ${hay ? '<p class="mut ch">Un equipo o puerto nuevo que el cliente no reconozca puede ser una intrusión.</p>' : '<p class="ver0">Sin cambios respecto a la vez anterior.</p>'}</div>`;
}
Object.assign(AA, {
  async autoprueba(b) { b.disabled = true; b.textContent = 'Probando…'; try { PRUEBA = await autoprueba(); } catch (e) { aviso('No se pudo correr la prueba.'); } if (DEK) pintar(1); }
});

/* ---------- Perímetro WiFi: redes vecinas y posibles redes falsas ---------- */
function perimetroDe(t) {
  const pm = t.perimetro; if (!pm || !Array.isArray(pm.redes)) return null;
  const red = [...pm.redes].sort((a, b) => (b.nivel || -999) - (a.nivel || -999));
  const ssidC = pm.ssid || '', con = pm.bssid || '';
  const mismoNombre = ssidC ? red.filter(r => r.ssid === ssidC && r.bssid !== con) : [];
  // Un router emite varias antenas (2.4 y 5 GHz) con direcciones casi iguales: cambian el primer y el último bloque
  const raiz = b => String(b || '').split(':').slice(1, 5).join(':');
  mismoNombre.forEach(r => r.propia = !!con && raiz(r.bssid) === raiz(con));
  const otras = mismoNombre.filter(r => !r.propia), floja = r => r.seg === 'abierta' || r.seg === 'wep';
  const mia = red.find(r => r.bssid === con), gemelaInsegura = !(mia && floja(mia)) && mismoNombre.some(floja);
  const abiertas = red.filter(r => r.seg === 'abierta' && r.ssid);
  return { ssidC, con, total: red.length, red, mismoNombre, otras, gemelaInsegura, abiertas };
}
function perimetroEnPlan(t, pon) {
  const pm = perimetroDe(t); if (!pm) return;
  if (pm.gemelaInsegura) pon(3, `Hay una red sin protección con el mismo nombre que la del cliente ("${pm.ssidC}"). Puede ser una red falsa para robar datos (evil twin). Verifícalo en el lugar.`);
  else if (pm.otras.length) pon(2, `Hay ${pm.otras.length} antena(s) más con el nombre "${pm.ssidC}". Si el cliente no instaló repetidores, puede ser una red falsa.`);
}
const barras = n => { n = +n || -100; const b = n >= -55 ? 4 : n >= -67 ? 3 : n >= -75 ? 2 : 1; return '▮'.repeat(b) + '▯'.repeat(4 - b); };
const SEGN = { wpa3: 'WPA3', wpa2: 'WPA2', wpa: 'WPA', wep: 'WEP', abierta: 'Abierta' };
const AYV = 2; // versión mínima del ayudante para el perímetro
let PERI = null; // { tid, viejo, hasta }: esperando que se abra Termux, o que se actualice el ayudante
const periHtml = t => PERI?.tid !== t.id ? '' : PERI.viejo ? `<div class="nota" id="peri"><b>Actualiza el ayudante de Termux</b><p>El que tienes es de una versión anterior. Se hace una vez y no borra nada.</p><ol class="pasos"><li>Copia esta línea.${cmdHtml(LINEA)}</li><li>Pégala en Termux y espera a que diga <b>LISTO</b>.</li><li>Vuelve aquí y toca otra vez el botón.</li></ol></div>`
  : `<div class="nota" id="peri"><b>${PERI.hasta > Date.now() ? 'Abre Termux 10 segundos y vuelve' : 'Termux no alcanzó a leer las redes'}</b><p>${PERI.hasta > Date.now() ? 'Android no entrega las redes si Termux no está en pantalla. Al volver, aparecen solas aquí.' : 'Toca otra vez el botón, abre Termux 10 segundos y vuelve.'}</p>
  <p><b>Para no tener que hacerlo nunca más:</b></p><ol class="pasos"><li>Ajustes del teléfono, Aplicaciones, <b>Termux:API</b>.</li><li>Permisos, Ubicación, <b>Permitir todo el tiempo</b>.</li><li>Haz lo mismo con la app <b>Termux</b>, si aparece Ubicación.</li></ol></div>`;
async function guardaPeri(t, r) {
  t.perimetro = { f: r.f || Date.now(), ssid: r.ssid, bssid: r.bssid, redes: r.redes }; if (PERI?.tid === t.id) PERI = null;
  await guardar('trabajos', t); if (ruta === 't-' + t.id) pintar(1);
  aviso(`${r.redes.length} redes detectadas${r.guardado ? ', medidas a las ' + hora(r.f) : ''}.`);
}
let periT, periO = 0;
async function esperaPeri() {
  clearTimeout(periT); const p = PERI; if (!DEK || !p || p.viejo) return;
  const t = D.trabajos.get(p.tid); if (!t) { PERI = null; return; }
  if (periO) return; periO = 1; let r; try { r = await ayu('/perimetro/listo'); } catch (e) {} finally { periO = 0; }
  if (!DEK || PERI !== p) return;
  if (r?.redes?.length) return guardaPeri(t, r);
  if (Date.now() > p.hasta) { if (ruta === 't-' + t.id) pintar(1); return; }
  periT = setTimeout(esperaPeri, 2500);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) esperaPeri(); });
function perimetroPanel(t) { return periHtml(t) + listaPeri(t); }
function listaPeri(t) {
  const pm = perimetroDe(t); if (!pm) return '';
  if (!pm.total) return '<div class="nota">No se detectaron redes. Enciende la ubicación del teléfono y Termux:API, y toca de nuevo.</div>';
  const fila = r => { const mn = r.ssid === pm.ssidC, yo = r.bssid === pm.con, mal = r.seg === 'abierta' || r.seg === 'wep'; return `<div class="wrow"><span class="wb">${barras(r.nivel)}</span><div style="flex:1"><b>${esc(r.ssid || '(oculta)')}</b>${yo ? ' <span class="ver0 ch">(esta)</span>' : r.propia && !mal ? ' <span class="ver0 ch">mismo router</span>' : mn ? ` <span class="${mal ? 'ver3' : 'ver2'} ch">mismo nombre</span>` : ''}<div class="mut ch">Canal ${esc(r.canal)} · <span class="${mal ? 'ver3' : ''}">${SEGN[r.seg] || r.seg}</span>${r.wps ? ' · WPS' : ''}</div></div></div>`; };
  return `<div class="nota">${pm.gemelaInsegura ? `<p class="ver3"><b>Cuidado:</b> hay una red sin protección con el nombre "${esc(pm.ssidC)}". Puede ser una red falsa para engañar al cliente.</p>` : pm.otras.length ? `<p class="ver2">Hay ${pm.otras.length} antena(s) de otro equipo con el nombre "${esc(pm.ssidC)}". Confirma que sean repetidores del cliente.</p>` : pm.ssidC ? `<p class="ver0">No hay otros equipos usando el nombre "${esc(pm.ssidC)}".</p>` : '<p class="ver2">No se pudo saber a qué WiFi estás conectado, así que no se comparó el nombre.</p>'}
  <p class="mut ch">${pm.total} redes alrededor · ${pm.abiertas.length} abiertas · medido ${hora(t.perimetro.f)}</p>
  ${pm.red.slice(0, 40).map(fila).join('')}</div>`;
}
Object.assign(AA, {
  async verPerimetro(b) {
    const h = await hola(); if (!DEK) return;
    if (!h || h.negado) { conectar(ruta); if (h?.negado) setTimeout(negado, 100); return; }
    const t = actual(), muestra = () => { if (ruta === 't-' + t.id) { pintar(1); document.querySelector('#peri')?.scrollIntoView({ block: 'center' }); } };
    if ((h.v || 1) < AYV) { PERI = { tid: t.id, viejo: 1 }; return muestra(); }
    b.disabled = true; b.textContent = 'Buscando redes…';
    let r; try { r = await ayu('/perimetro', 0, 25000); } catch (e) { r = null; }
    if (!DEK) return;
    b.disabled = false; b.textContent = 'Ver redes del perímetro';
    if (!r || r.cod >= 400) return aviso('El ayudante no respondió. Suele ser una versión vieja: en Termux pega otra vez la línea de instalación y vuelve a intentar.');
    if (r.error) return aviso(r.error);
    if (r.redes?.length) return guardaPeri(t, r);
    PERI = { tid: t.id, hasta: Date.now() + 15e4 }; muestra(); esperaPeri();
  }
});

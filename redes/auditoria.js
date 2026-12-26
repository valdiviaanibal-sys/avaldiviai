'use strict';
/* Auditoría de seguridad: junta todo (red, claves, costumbres) en un puntaje y un plan. */
// Marcas frecuentes (zona franca: llega equipo de todas partes). La lista ayuda, pero el aviso por tipo de equipo cubre lo que no reconoce.
const VEND = [['hikvision', 'Hikvision'], ['dahua', 'Dahua'], ['ezviz', 'EZVIZ'], ['imou', 'Imou'], ['uniview', 'Uniview'], ['reolink', 'Reolink'], ['foscam', 'Foscam'], ['longse', 'Longse'], ['provision', 'Provision'], ['jovision', 'Jovision'], ['tiandy', 'Tiandy'], ['xiongmai', 'XiongMai'], ['tenvis', 'Tenvis'], ['annke', 'Annke'], ['tp-link', 'TP-Link'], ['tplink', 'TP-Link'], ['mercusys', 'Mercusys'], ['tenda', 'Tenda'], ['totolink', 'Totolink'], ['cudy', 'Cudy'], ['ruijie', 'Ruijie'], ['d-link', 'D-Link'], ['dlink', 'D-Link'], ['mikrotik', 'MikroTik'], ['routerboard', 'MikroTik'], ['ubiquiti', 'Ubiquiti'], ['huawei', 'Huawei'], ['zte', 'ZTE'], ['nokia', 'Nokia'], ['technicolor', 'Technicolor'], ['arris', 'Arris'], ['zyxel', 'Zyxel'], ['netgear', 'Netgear'], ['linksys', 'Linksys'], ['cisco', 'Cisco'], ['aruba', 'Aruba'], ['grandstream', 'Grandstream'], ['yealink', 'Yealink'], ['nexxt', 'Nexxt'], ['xiaomi', 'Xiaomi'], ['redmi', 'Xiaomi']];
// Por tipo de equipo, según puertos: cubre marcas importadas que no están en la lista
const TIPO = [[[554, 8000, 34567, 37777, 8899, 9000], 'una cámara o grabador'], [[23, 2323, 8291, 7547], 'un router o equipo de red'], [[9100, 515, 631], 'una impresora de red']];
function tipoEquipo(h) { const ps = new Set((h.ptos || []).map(p => p.n)); const t = TIPO.find(x => x[0].some(n => ps.has(n))); return t ? t[1] : ''; }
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
const anillo = pz => { const c = pz.niv === 0 ? 'var(--ok)' : pz.niv === 3 ? 'var(--alta)' : 'var(--media)'; return `<div class="score"><div class="ring" style="--c:${c};--p:${pz.s}"><b>${pz.s}</b></div><div><b class="ver${pz.niv} big">${esc(pz.txt)}</b><p class="mut ch">Puntaje de seguridad, de 0 a 100</p></div></div>`; };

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
    return `<div class="prof">${ico('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z')}<div><b>Revisión profunda (solo administrador)</b><br><small class="mut">Desbloquéala con tu clave de administrador.</small><input id="adminp" type="password" autocomplete="off" inputmode="text" placeholder="Clave de administrador"><button class="b w" data-a="adminUnlock" style="margin-top:8px">Desbloquear</button></div></div>`;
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

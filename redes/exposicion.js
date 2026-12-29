'use strict';
/* Exposición en internet: lo que un atacante ve del cliente sin entrar a ninguna parte.
   Radiografía del dominio (solo fuentes públicas), vista desde afuera (con el ayudante) y enlaces sospechosos.
   Regla: lo que no se pudo consultar se informa como "sin comprobar", nunca como bueno. */
const AREAS = { correo: ['Correo', 'M4 6h16v12H4zM4 7l8 6 8-6'], web: ['Sitio web', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'], subs: ['Subdominios', 'M12 4v5M5 20v-5h14v5M12 9v6'], pare: ['Parecidos', 'M8 4h11v11H8zM5 9v11h11'], dns: ['Dominio', 'M12 3l7 3v5c0 4-3 7-7 9-4-2-7-5-7-9V6z'] };
const enTandas = async (l, n, fn) => { const r = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, l.length) }, async () => { while (i < l.length) { const k = i++; r[k] = await fn(l[k], k); } })); return r; };
const pideJson = async (u, ms = 9000, headers = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { headers, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? await r.json() : { _http: r.status }; } catch (e) { return null; } finally { clearTimeout(t); } };
const datos = (j, tipo) => (j?.Answer || []).filter(a => a.type === tipo).map(a => String(a.data).replace(/\.$/, '').toLowerCase());
const COM2 = ['com', 'co', 'gob', 'gov', 'org', 'net', 'edu', 'ac', 'mil'];
const raizDom = h => { const p = h.split('.'); return p.slice(p.length > 2 && p.at(-1).length === 2 && COM2.includes(p.at(-2)) ? -3 : -2).join('.'); };
const privada = ip => { const n = ipn(ip); return n !== null && ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '169.254.0.0/16'].some(r => { const x = rango(r); return n >= x[0] && n <= x[1]; }); };

/* ---------- Correo ---------- */
const PROV = [[/google(mail)?\.com$/, 'Google Workspace', 'include:_spf.google.com'], [/outlook\.com$/, 'Microsoft 365', 'include:spf.protection.outlook.com'], [/zoho\./, 'Zoho Mail', 'include:zohomail.com'], [/protonmail\.ch$/, 'Proton Mail', 'include:_spf.protonmail.ch'], [/titan\.email$/, 'Titan', 'include:spf.titan.email'], [/hostinger\.com$/, 'Hostinger', 'include:_spf.mail.hostinger.com'], [/mx\.cloudflare\.net$/, 'Cloudflare (reenvío)', 'include:_spf.mx.cloudflare.net'], [/icloud\.com$/, 'iCloud', 'include:icloud.com']];
const SELEC = ['google', 'selector1', 'selector2', 'default', 'dkim', 'mail', 'k1', 'k2', 's1', 's2', 'zoho', 'zmail', 'protonmail', 'titan1', 'hostingermail1', 'sig1', 'smtp', 'x'];
// Cuenta las consultas que obliga a hacer un SPF (máximo 10; si se pasa, los correos fallan). null: no se pudo contar
async function cuentaSpf(reg, vistos = new Set()) {
  let n = 0;
  for (const p of reg.split(/\s+/).slice(1)) {
    const m = p.match(/^[+?~-]?(include|a|mx|ptr|exists|redirect)(?:[:=\/]|$)/i); if (!m) continue; n++;
    const d = /^(include|redirect)$/i.test(m[1]) && p.replace(/^[^:=]*[:=]/, '').toLowerCase();
    if (d && !d.includes('%') && !vistos.has(d) && vistos.size < 25) { vistos.add(d); const j = await doh(d, 'TXT'); if (!j) return null; const s = txts(j).find(x => /^v=spf1/i.test(x)); if (s) { const k = await cuentaSpf(s, vistos); if (k === null) return null; n += k; } }
  }
  return n;
}
async function verCorreo(dom, R) {
  const [tx, mxJ, dmJ] = await Promise.all([doh(dom, 'TXT'), doh(dom, 'MX'), doh('_dmarc.' + dom, 'TXT')]);
  const { hall: H, bien: B, falta: F } = R;
  R.mx = datos(mxJ, 15).map(x => x.replace(/^\d+\s+/, '')).filter(x => x && x !== '.');
  const pv = PROV.find(p => R.mx.some(x => p[0].test(x))); R.prov = pv?.[1] || (R.mx.some(x => x.endsWith(dom)) ? 'Servidor propio o del hosting' : R.mx[0] || '');
  const recibe = mxJ ? R.mx.length > 0 : null, sug = recibe === false ? 'v=spf1 -all' : `v=spf1 ${pv ? pv[2] : 'mx a'} ~all`;
  const spfs = txts(tx).filter(x => /^v=spf1(\s|$)/i.test(x)), spf = spfs[0] || '';
  R.spf = { ok: !!spf, reg: spf };
  if (!tx) F.push('SPF del correo');
  else if (!spf) H.push({ k: 'spf', a: 'correo', n: 2, t: 'Falta SPF en el correo.', p: 'Nadie puede distinguir un correo real del cliente de uno falso enviado con su nombre.', f: 'Agregar un registro SPF en el DNS.', r: ['TXT', '@', sug], x: recibe && !pv ? 'Confirma con el proveedor del correo antes de guardarlo: si falta un servidor, sus correos podrían ir a spam.' : recibe ? 'Si además envían desde un sistema de facturas o de boletines, agrégalo también.' : '' });
  else {
    const all = (spf.match(/(?:^|\s)([+?~-]?)all(?=\s|$)/i) || [])[1], red = /redirect=/i.test(spf);
    if (spfs.length > 1) H.push({ k: 'spf2', a: 'correo', n: 2, t: `Hay ${spfs.length} registros SPF.`, p: 'Solo puede haber uno. Con dos, los servidores los descartan y el correo queda sin protección.', f: 'Unirlos en un solo registro SPF.' });
    else if (all === '+' || all === '') H.push({ k: 'spfall', a: 'correo', n: 3, t: 'El SPF autoriza a todo internet.', p: 'Termina en "+all": cualquier servidor del mundo puede enviar como el cliente.', f: 'Cambiar el final del registro SPF por "~all".' });
    else if (all === '?' || (all === undefined && !red)) H.push({ k: 'spfneu', a: 'correo', n: 2, t: 'El SPF no define qué hacer con los correos falsos.', p: 'Sin "~all" o "-all" al final, el registro no protege.', f: 'Terminar el registro SPF en "~all".' });
    else B.push('El correo tiene SPF.');
    const c = await cuentaSpf(spf); if (c > 10) H.push({ k: 'spf10', a: 'correo', n: 2, t: `El SPF hace ${c} consultas y el máximo es 10.`, p: 'Al pasarse, los servidores lo dan por fallido y los correos buenos pueden llegar a spam.', f: 'Quitar del SPF los servicios que ya no usan.' });
  }
  let dj = dmJ, dm = txts(dmJ).find(x => /^v=DMARC1/i.test(x)) || '', hered = false; const rz = raizDom(dom);
  if (dmJ && !dm && rz !== dom) { dj = await doh('_dmarc.' + rz, 'TXT'); dm = txts(dj).find(x => /^v=DMARC1/i.test(x)) || ''; hered = !!dm; }
  const g = k => ((dm.match(new RegExp('(?:^|;)\\s*' + k + '\\s*=\\s*([^;]+)', 'i')) || [])[1] || '').trim(), pol = ((hered && g('sp')) || g('p')).toLowerCase();
  R.dmarc = { ok: !!dm, pol, reg: dm };
  if (!dj) F.push('DMARC del correo');
  else if (!dm) H.push({ k: 'dmarc', a: 'correo', n: 2, t: 'Falta DMARC en el correo.', p: 'Un estafador puede escribir a los clientes o al contador con el correo de la empresa y pedir una transferencia.', f: 'Agregar DMARC en modo observación y, tras dos semanas sin problemas, subirlo a "quarantine".', r: ['TXT', '_dmarc', recibe === false ? 'v=DMARC1; p=reject' : `v=DMARC1; p=none; rua=mailto:dmarc@${dom}`], x: recibe === false ? '' : `Crea antes la casilla dmarc@${dom}, o cambia esa dirección por una que exista.` });
  else if (pol !== 'quarantine' && pol !== 'reject') H.push({ k: 'dmarcnone', a: 'correo', n: 2, t: 'DMARC solo observa, todavía no bloquea.', p: 'Los correos falsos con el nombre del cliente siguen llegando.', f: 'Revisar los informes y subir la política a "quarantine".', r: hered ? null : ['TXT', '_dmarc', /p\s*=/i.test(dm) ? dm.replace(/(^|;)(\s*)p\s*=\s*[^;]+/i, '$1$2p=quarantine') : `v=DMARC1; p=quarantine`], x: 'Hazlo solo cuando SPF y DKIM funcionen en todo lo que envía correos.' });
  else { B.push('DMARC frena los correos falsos.'); if (g('pct') && +g('pct') < 100) H.push({ k: 'pct', a: 'correo', n: 1, t: `DMARC se aplica solo al ${g('pct')}% de los correos.`, p: 'El resto pasa sin control.', f: 'Quitar "pct" del registro DMARC.' }); }
  if (recibe) {
    const dk = await enTandas(SELEC, 6, async s => { const j = await doh(s + '._domainkey.' + dom, 'TXT'); if (!j) return null; const v = txts(j).find(x => /(^|;)\s*p=/i.test(x)); return v ? { s, l: ((v.match(/p=([A-Za-z0-9+\/=\s]*)/) || [])[1] || '').replace(/\s/g, '').length, ed: /k=ed25519/i.test(v) } : 0; });
    const ok = dk.filter(x => x && x.l); R.dkim = ok.map(x => x.s);
    if (ok.length) { B.push('El correo va firmado con DKIM.'); if (ok.every(x => !x.ed && x.l < 300)) H.push({ k: 'dkim1024', a: 'correo', n: 1, t: 'La firma DKIM usa una llave corta.', p: 'Hoy se recomienda de 2048 bits.', f: 'Generar una llave DKIM de 2048 bits en el panel del correo.' }); }
    else F.push('DKIM: no apareció con los nombres habituales. Confírmalo en el panel del correo');
  }
  if (!mxJ) F.push('Servidores de correo');
}

/* ---------- Dominio y sitio web ---------- */
async function verDominio(dom, R) {
  const { hall: H, bien: B, falta: F } = R, rz = raizDom(dom);
  const [ns, a, caa, seg] = await Promise.all([doh(rz, 'NS'), doh(dom, 'A'), doh(rz, 'CAA'), pideJson('https://security.cloudflare-dns.com/dns-query?name=' + encodeURIComponent(dom) + '&type=A', 7000, { accept: 'application/dns-json' })]);
  R.ns = datos(ns, 2).sort(); R.ips = datos(a, 1);
  if (!ns) F.push('Servidores DNS'); else if (R.ns.length === 1) H.push({ k: 'ns1', a: 'dns', n: 1, t: 'El dominio depende de un solo servidor DNS.', p: 'Si falla, se caen la web y el correo a la vez.', f: 'Agregar un segundo servidor DNS.' });
  R.dnssec = !!ns?.AD; if (R.dnssec) B.push('El dominio usa DNSSEC.'); else if (ns) H.push({ k: 'dnssec', a: 'dns', n: 1, t: 'El dominio no usa DNSSEC.', p: 'Evita que alguien desvíe a los visitantes hacia un sitio falso.', f: 'Activarlo en el panel del DNS y registrar la clave donde se compró el dominio.' });
  if (caa && !(caa.Answer || []).some(x => x.type === 257)) H.push({ k: 'caa', a: 'dns', n: 1, t: 'Cualquier entidad puede emitir certificados para el dominio.', p: 'Un registro CAA limita quién puede hacerlo.', f: 'Agregar un registro CAA con la entidad que usa el sitio.' });
  const bloq = seg && datos(seg, 1).includes('0.0.0.0') && !R.ips.includes('0.0.0.0');
  if (!seg || seg._http) F.push('Listas de sitios peligrosos');
  else if (bloq) H.push({ k: 'negra', a: 'web', n: 3, t: 'El DNS de seguridad de Cloudflare bloquea este dominio.', p: 'Puede estar en una lista de sitios peligrosos. Suele pasar cuando un sitio fue intervenido.', f: 'Revisar hoy si el sitio tiene archivos o páginas ajenas, limpiarlo y pedir la revisión del bloqueo.' });
  else if (R.ips.length) B.push('El dominio no aparece bloqueado por el DNS de seguridad de Cloudflare.');
  if (!a) F.push('Dirección del sitio web');
}
async function verWeb(dom, R) {
  const { hall: H, bien: B, falta: F } = R, rz = raizDom(dom), cs = await pideJson('https://api.certspotter.com/v1/issuances?domain=' + encodeURIComponent(rz) + '&include_subdomains=true&expand=dns_names', 15000);
  const lista = Array.isArray(cs) ? cs : null; if (!lista) F.push(cs?._http === 429 ? 'Certificados: se llegó al límite de consultas, prueba en una hora' : 'Certificados publicados');
  const cubre = (n, h) => n === h || (n.startsWith('*.') && h.endsWith(n.slice(1)) && !h.slice(0, -n.length + 1).includes('.'));
  const vig = (lista || []).filter(c => !c.revoked && new Date(c.not_after) > Date.now() && c.dns_names.some(n => cubre(n, dom) || cubre(n, 'www.' + dom))).map(c => +new Date(c.not_after));
  R.nombres = [...new Set((lista || []).flatMap(c => c.dns_names))].map(n => n.toLowerCase()).filter(n => !n.startsWith('*.') && n !== rz && n !== 'www.' + rz && n.endsWith('.' + rz));
  if (!R.ips.length) { R.sinWeb = true; return; }
  // Sin leer el contenido: si el celular logra abrir https, el certificado es válido
  const abre = async h => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { await fetch('https://' + h + '/', { mode: 'no-cors', signal: c.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }); return true; } catch (e) { return false; } finally { clearTimeout(t); } };
  R.https = await abre(dom) || await abre('www.' + dom);
  if (R.https) B.push('El sitio abre con conexión segura (HTTPS).');
  else if (lista && lista.length < 100 && !vig.length) H.push({ k: 'https', a: 'web', n: 2, t: 'El sitio no tiene un certificado vigente a la vista.', p: 'Los navegadores muestran "No es seguro" y los formularios viajan sin protección.', f: 'Instalar un certificado gratuito, como Let\'s Encrypt, con renovación automática.' });
  else F.push('HTTPS: el sitio no respondió a la prueba. Ábrelo en el navegador para confirmarlo');
  if (vig.length) { R.cert = Math.max(...vig); const d = Math.floor((R.cert - Date.now()) / 864e5); if (d < 14) H.push({ k: 'cert', a: 'web', n: 2, t: `El certificado del sitio vence en ${d} ${d === 1 ? 'día' : 'días'}.`, p: 'Si no se renueva, el navegador bloqueará el sitio.', f: 'Comprobar que la renovación automática funcione.' }); }
}

/* ---------- Subdominios: puertas que quedaron a la vista ---------- */
const PUERTAS = { cpanel: 'panel del hosting', whm: 'panel del servidor', webmail: 'correo web', admin: 'panel de administración', panel: 'panel de administración', phpmyadmin: 'base de datos', mysql: 'base de datos', db: 'base de datos', sql: 'base de datos', ftp: 'transferencia de archivos', vpn: 'acceso remoto', remoto: 'acceso remoto', remote: 'acceso remoto', rdp: 'escritorio remoto', escritorio: 'escritorio remoto', ts: 'escritorio remoto', router: 'router', mikrotik: 'router', camaras: 'cámaras', camara: 'cámaras', cctv: 'cámaras', dvr: 'cámaras', nvr: 'cámaras', nas: 'archivos', archivos: 'archivos', backup: 'respaldos', respaldo: 'respaldos', test: 'sitio de prueba', prueba: 'sitio de prueba', dev: 'sitio de prueba', staging: 'sitio de prueba', demo: 'sitio de prueba', old: 'sitio antiguo', antiguo: 'sitio antiguo', intranet: 'sistema interno', erp: 'sistema interno', sistema: 'sistema interno', ventas: 'sistema interno', pos: 'sistema interno', facturacion: 'sistema interno', servidor: 'servidor', server: 'servidor' };
const COMUN = ['mail', 'correo', 'autodiscover', 'tienda', 'shop', 'app', 'api', 'blog', 'portal', 'clientes', 'm', 'wiki', 'soporte', 'ns1'];
const SOLTABLE = /(github\.io|herokuapp\.com|herokudns\.com|azurewebsites\.net|cloudapp\.net|trafficmanager\.net|blob\.core\.windows\.net|s3[.\w-]*\.amazonaws\.com|elasticbeanstalk\.com|netlify\.app|vercel\.app|pages\.dev|myshopify\.com|wordpress\.com|surge\.sh|fly\.dev|web\.app)$/;
async function verSubs(dom, R) {
  const { hall: H, falta: F } = R, rz = raizDom(dom), com = await doh('zz' + uid().slice(0, 8).replace(/\W/g, '') + '.' + rz, 'A'), comodin = datos(com, 1).concat(datos(com, 5));
  const nombres = [...new Set([...R.nombres, ...[...Object.keys(PUERTAS), ...COMUN].map(x => x + '.' + rz)])].slice(0, 140); let nulos = 0, van = 0;
  if (R.mas?.length) nombres.push(...R.mas.filter(x => !nombres.includes(x)));
  const r = await enTandas(nombres, 10, async h => {
    const j = await doh(h, 'A'); R.avisa?.(++van, nombres.length); if (!j) { nulos++; return null; }
    const ip = datos(j, 1), cn = datos(j, 5); if (!ip.length && !cn.length) return null;
    const pub = R.nombres.includes(h); if (comodin.length && !pub && ip.concat(cn).every(x => comodin.includes(x))) return null;
    const et = h.slice(0, -rz.length - 1).split('.'); return { h, ip, cn: cn.at(-1) || '', que: et.map(x => PUERTAS[x]).find(Boolean) || '', priv: ip.length > 0 && ip.every(privada), huer: !!cn.length && !ip.length && j.Status === 3 };
  });
  R.comodin = comodin.length > 0; R.subs = r.filter(Boolean); if (nulos > nombres.length * .2) F.push('Algunos subdominios no respondieron');
  const di = l => l.slice(0, 6).map(x => x.h).join(', ') + (l.length > 6 ? ` y ${l.length - 6} más` : '');
  const hu = R.subs.filter(x => x.huer), toma = hu.filter(x => SOLTABLE.test(x.cn)), solo = hu.filter(x => !SOLTABLE.test(x.cn));
  if (toma.length) H.push({ k: 'toma', a: 'subs', n: 3, t: `Subdominio abandonado que otra persona podría tomar: ${di(toma)}.`, p: 'Apunta a un servicio dado de baja. Alguien puede registrarlo y publicar un sitio falso con el nombre del cliente.', f: 'Borrar ese registro del DNS.' });
  if (solo.length) H.push({ k: 'huer', a: 'subs', n: 1, t: `Subdominio que apunta a un lugar que ya no existe: ${di(solo)}.`, p: 'Es un resto de algo que se dejó de usar.', f: 'Borrarlo del DNS si nadie lo necesita.' });
  const pr = R.subs.filter(x => x.priv); if (pr.length) H.push({ k: 'priv', a: 'subs', n: 1, t: `El DNS público muestra direcciones internas: ${di(pr)}.`, p: 'Le entrega a cualquiera un mapa de la red del local.', f: 'Quitar esos registros del DNS público.' });
  const ri = R.subs.filter(x => x.que && !x.priv && !x.huer && !/correo web|panel del hosting/.test(x.que));
  if (ri.length) H.push({ k: 'puertas', a: 'subs', n: 2, t: `Accesos internos fáciles de encontrar: ${di(ri)}.`, p: `Por el nombre parecen: ${[...new Set(ri.map(x => x.que))].join(', ')}. Son los primeros que prueba un atacante.`, f: 'Confirmar cuáles se usan, borrar los demás y dejar el resto detrás de una VPN o con verificación en dos pasos.' });
}

/* ---------- Dominios parecidos: para estafar a clientes y proveedores ---------- */
const TECLAS = { a: 'sq', b: 'vn', c: 'xv', d: 'sf', e: 'wr', f: 'dg', g: 'fh', h: 'gj', i: 'uo', j: 'hk', k: 'jl', l: 'k', m: 'n', n: 'mb', o: 'ip', p: 'o', q: 'w', r: 'et', s: 'ad', t: 'ry', u: 'yi', v: 'cb', w: 'qe', x: 'zc', y: 'tu', z: 'x' };
function parecidos(dom) {
  const rz = raizDom(dom), i = rz.indexOf('.'), n = rz.slice(0, i), t = rz.slice(i), s = new Map(), pon = (x, tipo) => { if (x !== rz && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?\.[a-z.]+$/.test(x) && !s.has(x)) s.set(x, tipo); };
  ['.cl', '.com', '.net', '.org', '.shop', '.online', '.store', '.com.ar'].forEach(x => pon(n + x, 'ext'));
  if (n.length >= 5) {
    for (const [a, b] of [['o', '0'], ['l', '1'], ['i', '1'], ['i', 'l'], ['l', 'i'], ['m', 'rn'], ['rn', 'm'], ['e', '3'], ['s', '5'], ['v', 'b'], ['b', 'v'], ['s', 'z'], ['z', 's'], ['c', 'k'], ['y', 'i']]) if (n.includes(a)) pon(n.replace(a, b) + t, 'typo');
    for (let k = 1; k < n.length; k++) { pon(n.slice(0, k) + n.slice(k + 1) + t, 'typo'); if (k < n.length - 1) pon(n.slice(0, k) + n[k + 1] + n[k] + n.slice(k + 2) + t, 'typo'); }
    if (n.includes('-')) pon(n.replace(/-/g, '') + t, 'typo');
    ['pagos', 'clientes', 'ventas', 'chile'].forEach(x => pon(`${n}-${x}${t}`, 'typo')); pon(n + 's' + t, 'typo');
    for (let k = 0; k < n.length; k++) for (const c of TECLAS[n[k]] || '') pon(n.slice(0, k) + c + n.slice(k + 1) + t, 'typo');
  }
  const l = [...s]; return [...l.filter(x => x[1] === 'ext'), ...l.filter(x => x[1] === 'typo').slice(0, 60)];
}
async function verParecidos(dom, R) {
  const { hall: H, falta: F, bien: B } = R; let nulos = 0; const l = parecidos(dom);
  const r = await enTandas(l, 10, async ([d, tipo]) => { const j = await doh(d, 'NS'); if (!j) { nulos++; return { d, tipo, nulo: 1 }; } const ns = datos(j, 2).sort(); if (!ns.length) return { d, tipo, libre: j.Status === 3 }; const mx = datos(await doh(d, 'MX'), 15).filter(x => !/^0\s*\.?$/.test(x)); return { d, tipo, mx: mx.length > 0, mismo: ns.join() === R.ns.join() }; });
  R.pare = r.filter(x => !x.nulo && !x.libre && 'mx' in x); R.libres = r.filter(x => x.libre && x.tipo === 'ext' && /\.(cl|com)$/.test(x.d)).map(x => x.d);
  if (nulos > l.length * .2) F.push('Algunos dominios parecidos no respondieron');
  else if (!R.pare.some(x => x.tipo === 'typo')) B.push('No aparecieron dominios que imiten el nombre con errores de escritura.');
}
const ajenos = e => (e.pare || []).filter(x => !(e.propios || []).includes(x.d));
// Los parecidos dependen de lo que confirme el cliente, así que se calculan al mostrar
function hallDe(e) {
  const l = [...(e.hall || [])], ty = ajenos(e).filter(x => x.tipo === 'typo' && !x.mismo), mx = ty.filter(x => x.mx), di = a => a.slice(0, 5).map(x => x.d).join(', ') + (a.length > 5 ? ` y ${a.length - 5} más` : '');
  if (mx.length) l.push({ k: 'pare', a: 'pare', n: 2, t: `Hay dominios casi iguales que pueden enviar correos: ${di(mx)}.`, p: 'Pueden ser de otra empresa o estar listos para una estafa. Se usan para cambiar los datos de una transferencia.', f: 'Preguntar al cliente si los reconoce. Si no, avisar a sus clientes y proveedores.' });
  else if (ty.length) l.push({ k: 'pare', a: 'pare', n: 1, t: `Hay dominios casi iguales registrados: ${di(ty)}.`, p: 'No significa que sean una estafa, pero conviene vigilarlos.', f: 'Preguntar al cliente si los reconoce y revisarlos cada mes.' });
  if (e.filtra === 'si') l.push({ k: 'filtra', a: 'correo', n: 3, t: 'Hay correos del cliente en filtraciones conocidas.', p: 'Si reutilizó esa clave, pueden entrar a sus otras cuentas.', f: 'Cambiar hoy la clave de esos servicios y de toda cuenta que use la misma, y activar la verificación en dos pasos.' });
  return l.sort((a, b) => b.n - a.n);
}

/* ---------- Radiografía completa ---------- */
const FASES = [['correo', 'Correo y suplantación'], ['dns', 'Dominio y listas de peligro'], ['web', 'Sitio web y certificado'], ['subs', 'Subdominios a la vista'], ['pare', 'Dominios parecidos']];
async function radiografia(ent, avisa = () => {}, mas = []) {
  const dom = limpiaDom(ent).replace(/^.*@/, '').replace(/[:?#].*$/, '').replace(/\.$/, '');
  if (dom.length > 253 || !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(dom)) return { error: 'Escribe un dominio válido, como empresa.cl' };
  if (/^(gmail|hotmail|outlook|yahoo|live|icloud)\.(com|cl|es)$/.test(dom)) return { error: 'Ese correo es de un servicio público. Escribe el dominio propio del cliente, si tiene.' };
  avisa('correo'); const so = await doh(dom, 'SOA'); if (!so) return { error: 'No se pudo consultar. Revisa tu internet.' }; if (so.Status === 3) return { error: 'El dominio no existe o está mal escrito. Revisa el nombre.' };
  const R = { v: 2, dom, f: Date.now(), hall: [], bien: [], falta: [], ips: [], ns: [], nombres: [], subs: [], pare: [], libres: [], mx: [] };
  const suyos = [...new Set(mas)].filter(x => x.endsWith('.' + raizDom(dom))).slice(0, 500); if (suyos.length) R.mas = suyos;
  for (const [k, fn] of [['correo', verCorreo], ['dns', verDominio], ['web', verWeb], ['subs', verSubs], ['pare', verParecidos]]) { avisa(k); try { await fn(dom, R); } catch (e) { console.error(e); R.falta.push(FASES.find(x => x[0] === k)[1]); } }
  delete R.nombres; return R;
}
// Compatibles con trabajos guardados antes de la 4.0
expoDe = t => { const e = t.expo; if (!e || e.error) return []; if (e.v === 2) return hallDe(e).filter(x => x.n >= 2).map(x => [x.n, `${x.t} ${x.f}`]); return expoVieja(t); };
const bienDe = t => { const e = t.expo, r = []; if (e?.v === 2) { r.push(...e.bien); if (e.filtra === 'no') r.push('Los correos comprobados no aparecen en filtraciones conocidas.'); } else if (e && !e.error) { if (e.spf.ok && e.dmarc.ok && e.dmarc.pol && e.dmarc.pol !== 'none') r.push('El correo del dominio está protegido (SPF y DMARC).'); if (e.dnssec) r.push('El dominio usa DNSSEC.'); } if (t.afuera?.f && !t.afuera.ptos.length) r.push('Desde internet no se encontraron puertos abiertos entre los revisados.'); return r; };

/* ---------- Seguimiento: qué cambió desde la vez anterior ---------- */
const expoAntes = t => { const e = t.expo; if (e?.v !== 2) return null; return [...(t.expoAnt ? [t.expoAnt] : []), ...[...D.trabajos.values()].filter(x => x.id !== t.id && x.expo?.v === 2 && x.expo.dom === e.dom).map(x => x.expo)].filter(x => x.v === 2 && x.dom === e.dom && x.f < e.f).sort((a, b) => b.f - a.f)[0] || null; };
function cambiosExpo(t) {
  const a = expoAntes(t); if (!a) return null; const e = t.expo, A = hallDe(a), B = hallDe(e), ka = new Set(A.map(x => x.k)), kb = new Set(B.map(x => x.k)), sa = new Set(a.subs.map(x => x.h)), da = new Set(a.pare.map(x => x.d));
  // Algo que no se pudo volver a comprobar no cuenta como resuelto
  const dudosa = new Set(e.falta.length ? A.filter(x => !kb.has(x.k) && e.falta.some(f => ({ correo: /SPF|DMARC|correo/i, web: /HTTPS|Certif|sitio|listas/i, subs: /subdom/i, pare: /parecid/i, dns: /DNS|Dominio/i }[x.a]).test(f))).map(x => x.k) : []);
  return { f: a.f, listo: A.filter(x => !kb.has(x.k) && !dudosa.has(x.k)), nuevo: B.filter(x => !ka.has(x.k)), subs: e.subs.filter(x => !sa.has(x.h)).map(x => x.h), pare: ajenos(e).filter(x => !da.has(x.d)).map(x => x.d) };
}
const vencidas = () => { const u = new Map(); [...D.trabajos.values()].forEach(t => { if (t.expo?.v === 2 && t.cli && t.cli !== 'ejemplo' && D.clientes.has(t.cli) && (u.get(t.cli + t.expo.dom)?.expo.f || 0) < t.expo.f) u.set(t.cli + t.expo.dom, t); }); return [...u.values()].filter(t => Date.now() - t.expo.f > 30 * 864e5).sort((a, b) => a.expo.f - b.expo.f); };
const vencidasHtml = () => { const l = vencidas(); return l.length ? `<div class="nota"><b>Toca la revisión mensual</b>${l.slice(0, 3).map(t => `<div class="fila" style="margin-top:8px"><span style="flex:1 1 150px">${esc(nomT(t))}<br><small class="mut">${esc(t.expo.dom)}, hace ${Math.floor((Date.now() - t.expo.f) / 864e5)} días</small></span><button class="b" style="flex:none" data-a="mensual" data-v="${esc(t.id)}">Revisar</button></div>`).join('')}${l.length > 3 ? `<p class="mut ch">Y ${l.length - 3} más.</p>` : ''}</div>` : ''; };

/* ---------- Pantalla ---------- */
let EXPO = null; // { tid, k }: radiografía en marcha
const NIVT = ['Bien', 'Mejora', 'Esta semana', 'Hoy'];
const estArea = (e, k) => { const l = hallDe(e).filter(x => x.a === k); if (l.length) return Math.max(...l.map(x => x.n)); const re = { correo: /SPF|DMARC|correo/i, web: /HTTPS|Certif|sitio|listas/i, subs: /subdom/i, pare: /parecid/i, dns: /DNS|Dominio/i }[k]; return e.falta.some(f => re.test(f) && !/^DKIM/.test(f)) ? -1 : k === 'web' && e.sinWeb ? -2 : 0; };
const marcha = () => { const i = FASES.findIndex(x => x[0] === EXPO.k); return `<div class="nota" id="expom" role="status"><b>Revisando lo que se ve desde internet</b><ol class="efases">${FASES.map((x, j) => `<li class="${j < i ? 'ok' : j === i ? 'va' : ''}">${x[1]}</li>`).join('')}</ol><p class="mut ch">Tarda menos de un minuto con buena señal. No toca los equipos del cliente.</p></div>`; };
const tarjeta = x => `<details class="eh n${x.n}"${x.n === 3 ? ' open' : ''}><summary><span class="ep a${x.n}">${NIVT[x.n]}</span><span>${esc(x.t)}</span></summary><p>${esc(x.p)}</p><p><b>Qué hacer:</b> ${esc(x.f)}</p>${x.r ? `<p class="mut ch">Registro ${x.r[0]}, nombre <b>${esc(x.r[1])}</b>, contenido:</p>${cmdHtml(x.r[2])}` : ''}${x.x ? `<p class="ver2 ch">${esc(x.x)}</p>` : ''}</details>`;
function tExp(t) {
  if (EXPO?.tid === t.id) return marcha();
  const e = t.expo?.v === 2 ? t.expo : null, d0 = t.expo?.dom || cli(t)?.dom || '', viejo = t.expo && !e && !t.expo.error;
  const pide = `<label for="expod">Dominio o correo del cliente</label><input id="expod" type="text" inputmode="url" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="empresa.cl" value="${esc(d0)}" enterkeyhint="go"><button class="b ${e ? '' : 'p '}w" data-a="radio" style="margin-top:10px">${e ? 'Revisar de nuevo' : 'Revisar exposición'}</button>${t.expo?.error ? `<p class="ver2" role="alert">${esc(t.expo.error)}</p>` : ''}`;
  if (!e) return `${pide}<p class="mut ch">${viejo ? 'La revisión guardada es de una versión anterior. Repítela para ver el detalle nuevo. ' : ''}Muestra si pueden suplantar su correo, qué accesos dejó a la vista y qué dominios lo imitan. Usa solo información pública.</p>${tAfuera(t)}`;
  const H = hallDe(e), ur = H.filter(x => x.n >= 2), me = H.filter(x => x.n < 2), c = cambiosExpo(t), aj = ajenos(e), pro = (e.pare || []).filter(x => !aj.includes(x));
  const tit = ur.length ? ur[0].n === 3 ? 'Hay algo que resolver hoy' : `${ur.length} ${ur.length === 1 ? 'punto' : 'puntos'} para esta semana` : e.falta.length ? 'Sin problemas en lo que se pudo revisar' : 'Buena protección hacia afuera';
  return `<div class="ex niv${ur[0]?.n || 0}"><p class="edom">${esc(e.dom)}</p><p class="etit">${tit}</p><div class="eareas">${Object.entries(AREAS).map(([k, x]) => { const n = estArea(e, k); return `<div class="ea ${n < 0 ? 'nn' : 'e' + n}">${ico(x[1])}<b>${x[0]}</b><small>${n === -1 ? 'Sin comprobar' : n === -2 ? 'Sin sitio' : NIVT[n]}</small></div>`; }).join('')}</div><p class="mut ch">Revisado el ${fecha(e.f)} a las ${hora(e.f)}${e.prov ? '. Correo en ' + esc(e.prov) : ''}.</p></div>
  ${c ? `<h2>Desde el ${fecha(c.f)}</h2>${c.listo.length ? `<p class="ver0"><b>Resuelto:</b> ${c.listo.map(x => esc(x.t)).join(' ')}</p>` : ''}${c.nuevo.length ? `<p class="ver3"><b>Nuevo:</b> ${c.nuevo.map(x => esc(x.t)).join(' ')}</p>` : ''}${c.subs.length ? `<p class="ver2"><b>Subdominios nuevos:</b> ${c.subs.map(esc).join(', ')}</p>` : ''}${c.pare.length ? `<p class="ver2"><b>Dominios parecidos nuevos:</b> ${c.pare.map(esc).join(', ')}</p>` : ''}${c.listo.length + c.nuevo.length + c.subs.length + c.pare.length ? '' : '<p class="mut">Sin cambios desde la revisión anterior.</p>'}` : ''}
  ${ur.length ? `<h2>Lo que hay que corregir</h2>${ur.map(tarjeta).join('')}` : ''}
  ${me.length ? `<h2>Mejoras recomendadas</h2>${me.map(tarjeta).join('')}` : ''}
  <h2>Correos filtrados</h2><p>Con el cliente al lado, comprueba sus correos en el sitio oficial. Es gratis y no pide claves.</p><a class="b enl" href="https://haveibeenpwned.com/" target="_blank" rel="noopener noreferrer">Abrir Have I Been Pwned</a><p style="margin-top:14px">¿Apareció alguno?</p><div class="so">${[['si', 'Sí'], ['no', 'No']].map(o => `<button class="b" data-a="filtra" data-v="${o[0]}" aria-pressed="${e.filtra === o[0]}">${o[1]}</button>`).join('')}</div>
  ${amaHtml(t)}
  ${tAfuera(t)}
  ${e.subs.length ? `<h2>Subdominios encontrados (${e.subs.length})</h2><ul class="lis elis">${e.subs.slice(0, 200).map(x => `<li><b>${esc(x.h)}</b><div class="mut ch">${x.huer ? '<span class="ver2">Apunta a algo que ya no existe</span>' : x.priv ? '<span class="ver2">Muestra una dirección interna</span>' : x.que ? 'Parece ' + esc(x.que) : 'Activo'}</div></li>`).join('')}</ul>${e.subs.length > 200 ? `<p class="mut ch">Y ${e.subs.length - 200} más.</p>` : ''}${e.comodin ? '<p class="mut ch">El dominio responde a cualquier subdominio, así que se muestran solo los comprobados.</p>' : ''}` : ''}
  ${e.pare.length ? `<h2>Dominios parecidos</h2><p class="mut ch">Existir no los hace falsos. Pregúntale al cliente cuáles son suyos.</p><ul class="lis elis">${[...aj, ...pro].map(x => `<li class="fila"><span style="flex:1 1 150px"><b>${esc(x.d)}</b><br><small class="mut">${x.mismo ? 'Usa el mismo DNS que el cliente' : x.mx ? 'Puede enviar y recibir correos' : 'Registrado, sin correo'}</small></span><button class="b" style="flex:none" data-a="propio" data-v="${esc(x.d)}" aria-pressed="${!aj.includes(x)}">${aj.includes(x) ? 'Es del cliente' : 'Del cliente ✓'}</button></li>`).join('')}</ul>` : ''}
  ${e.libres.length ? `<p class="nota">Sin uso visible, conviene ver si están libres y registrarlos: <b>${e.libres.map(esc).join(', ')}</b>.</p>` : ''}
  ${e.bien.length ? `<h2>Lo que está bien</h2><ul class="pl">${e.bien.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${e.falta.length ? `<h2>Sin comprobar</h2><ul class="pl mut">${e.falta.map(x => `<li>${esc(x)}.</li>`).join('')}</ul>` : ''}
  <button class="b p w grande" data-a="tab" data-v="inf" style="margin:24px 0">Ver informe y enviarlo</button>${pide}`;
}

/* ---------- Vista desde afuera: puertos del cliente abiertos a internet ---------- */
const AYX = 3; let AFU = null; // { tid, id, fase, pct } o { tid, viejo }
const GRAVE = { 21: 1, 23: 1, 69: 1, 139: 1, 161: 1, 445: 1, 554: 1, 1433: 1, 2323: 1, 2375: 1, 3306: 1, 3389: 1, 5432: 1, 5555: 1, 5900: 1, 5985: 1, 6379: 1, 8291: 1, 8728: 1, 9200: 1, 27017: 1, 34567: 1, 37777: 1 };
const nivAf = n => GRAVE[n] ? 3 : n === 80 || n === 443 ? 1 : 2;
const QUEAF = { 34567: 'Cámaras o DVR', 37777: 'Cámaras Dahua', 5555: 'Depuración de Android', 5985: 'Administración de Windows', 8728: 'API de MikroTik', 443: 'Sitio web seguro', 22: 'SSH' };
const nomAf = p => RIESGOS[p.n]?.[1] || QUEAF[p.n] || p.s || 'Servicio';
const afueraDe = t => (t.afuera?.f ? t.afuera.ptos : []).filter(p => nivAf(p.n) > 1).map(p => [nivAf(p.n), `Puerto ${p.n} abierto a internet: ${nomAf(p)}. ${nivAf(p.n) === 3 ? 'Cerrarlo en el router hoy y entrar solo por VPN.' : 'Confirmar que se necesita; si no, cerrarlo en el router.'}`]);
const enAlc = (ip, alc) => { const n = ipn(ip); return n !== null && partes(alc).map(rango).some(r => r && n >= r[0] && n <= r[1]); };
function tAfuera(t) {
  const a = t.afuera, m = t.marca, vig = m && Date.now() - m.f < 3 * 36e5, ok = vig && autOk(t) && enAlc(m.ip, t.aut.alc); let c;
  if (AFU?.tid === t.id && AFU.viejo) c = `<div class="nota"><b>Actualiza el ayudante de Termux</b><p>Pega esta línea en Termux, espera a que diga <b>LISTO</b> y vuelve.</p>${cmdHtml(LINEA)}<button class="b w" data-a="afMarca">Ya lo actualicé</button></div>`;
  else if (AFU?.tid === t.id) c = `<div class="nota" id="afm" role="status"><b>${esc(AFU.fase || 'Empezando')}</b><div class="bar"><i style="width:${AFU.pct || 2}%"></i></div><p class="mut ch">Mantén el WiFi apagado y Termux abierto. Tarda entre 1 y 5 minutos.</p><button class="b w" data-a="pararAuto">Detener</button></div>`;
  else if (!vig) c = `<ol class="pasos"><li>En el local, conectado al WiFi del cliente, toca <b>Tomar su dirección</b>.</li><li>Después apaga el WiFi y revisa con los datos del celular.</li></ol><button class="b w" data-a="afMarca">Tomar su dirección</button>`;
  else if (m.cgnat) c = `<p class="ver2">El proveedor comparte la dirección ${esc(m.ip)} entre varios clientes. Revisarla sería escanear a otras personas, así que la app no lo hace.</p><p class="mut ch">Con este tipo de conexión, los puertos del local normalmente no se ven desde internet.</p><button class="b w" data-a="afMarca">Tomarla de nuevo</button>`;
  else if (!ok) c = `<p>Dirección del local: <b>${esc(m.ip)}</b></p>${m.duda ? '<p class="ver2">Hay otra red interna entre el router y el proveedor. Compara esta dirección con la WAN del router: si no son iguales, no sigas.</p>' : ''}<p>Falta que el cliente autorice revisar esa dirección.</p><button class="b p w" data-a="afAut">Pedir la autorización</button>`;
  else c = `<p>Dirección autorizada: <b>${esc(m.ip)}</b></p><p>Ahora <b>apaga el WiFi</b> y deja solo los datos del celular.</p>${m.duda ? '<label class="prof"><input type="checkbox" id="afwan"><span>Comprobé que es la misma dirección WAN que muestra el router.</span></label>' : ''}<button class="b p w" data-a="afVer">Revisar desde afuera</button><button class="b w" data-a="afMarca" style="margin-top:10px">Tomar la dirección de nuevo</button>`;
  const res = a?.f ? `${a.ptos.length ? `<div class="jacks">${a.ptos.map(p => jackAf(p)).join('')}</div>${afueraDe(t).map(x => `<p class="ver${x[0]}">${esc(x[1])}</p>`).join('')}` : '<p class="ver0"><b>No se encontró ningún puerto abierto entre los revisados.</b></p>'}<p class="mut ch">${esc(a.ip)}, revisada desde internet el ${fecha(a.f)} a las ${hora(a.f)}.</p>` : '';
  return `<h2>Vista desde afuera</h2><p class="mut ch">Comprueba si cámaras, escritorio remoto o bases de datos del local quedaron abiertos a todo internet.</p>${res}${c}`;
}
const jackAf = p => { const col = COLNIV[nivAf(p.n)]; return `<div class="jack"><svg viewBox="0 0 50 42" aria-hidden="true"><rect width="50" height="42" rx="5" fill="#0c1a30" stroke="#5a6f94"/><path d="M8 35V15h8V9h18v6h8v20z" fill="${col}"/></svg>${p.n}<br><span class="mut">${esc(nomAf(p))}</span></div>`; };
let afT, afC = 0;
async function mirarAf() {
  clearTimeout(afT); const a = AFU, t = a && D.trabajos.get(a.tid); if (!DEK || !t || a.viejo) { if (!DEK || !t) AFU = null; return; }
  const fin = async txt => { AFU = null; delete t.revAf; await guardar('trabajos', t); if (ruta === 't-' + t.id) pintar(1); aviso(txt); };
  let e; try { e = await ayu('/estado'); afC = 0; } catch (x) { if (++afC < 6) { afT = setTimeout(mirarAf, 2500); return; } return fin('Se perdió la conexión con Termux. Ábrelo y revisa otra vez.'); }
  if (!DEK || AFU !== a) return; if (e.id !== a.id) return fin('La revisión no terminó. Toca el botón otra vez.');
  if (e.activo) { a.fase = e.fase; a.pct = e.pct; const b = document.querySelector('#afm .bar i'); if (b && ruta === 't-' + t.id) { b.style.width = Math.max(2, e.pct) + '%'; document.querySelector('#afm b').textContent = `${e.fase} (${e.pct}%)`; } afT = setTimeout(mirarAf, 1300); return; }
  if (e.error || !e.res?.afuera) return fin(e.error || 'La revisión no entregó resultados. Intenta de nuevo.');
  try { const h = leerNmap(e.res.afuera).hosts; t.afuera = { ip: e.res.ip, f: e.res.f, ptos: h.flatMap(x => x.ptos) }; } catch (x) { return fin('No pude leer el resultado. Intenta de nuevo.'); }
  await fin(t.afuera.ptos.length ? `Listo: ${t.afuera.ptos.length} ${t.afuera.ptos.length === 1 ? 'puerto visible' : 'puertos visibles'} desde internet.` : 'Listo: no se vieron puertos abiertos.'); ayu('/olvidar', 1).catch(() => {});
}
function retomarAf() { const t = [...D.trabajos.values()].find(x => x.revAf); if (t && !AFU) { AFU = { tid: t.id, id: t.revAf, fase: 'Retomando la revisión', pct: 2 }; mirarAf(); } }
async function conAyudante(t) {
  const h = await hola(); if (!DEK) return null; if (!h || h.negado) { conectar('t-' + t.id); if (h?.negado) setTimeout(negado, 100); return null; }
  if ((h.v || 1) < AYX) { AFU = { tid: t.id, viejo: 1 }; mostrar(t); return null; } if (AFU?.viejo) AFU = null; return h;
}

/* ---------- Enlace sospechoso: se analiza sin abrirlo ---------- */
const MARCAS = [['BancoEstado', ['bancoestado'], ['bancoestado.cl']], ['Santander', ['santander'], ['santander.cl', 'santander.com']], ['Banco de Chile', ['bancochile', 'bancodechile', 'bancoedwards'], ['bancochile.cl', 'bancoedwards.cl']], ['BCI', ['bci'], ['bci.cl']], ['Scotiabank', ['scotiabank'], ['scotiabank.cl', 'scotiabankchile.cl', 'scotiabank.com']], ['Itaú', ['itau'], ['itau.cl', 'itau.com']], ['Falabella', ['falabella'], ['falabella.com', 'falabella.cl', 'bancofalabella.cl', 'bancofalabella.com']], ['SII', ['sii'], ['sii.cl']], ['Tesorería', ['tgr', 'tesoreria'], ['tgr.cl', 'tesoreria.cl']], ['ClaveÚnica', ['claveunica'], ['claveunica.gob.cl']], ['Correos de Chile', ['correoschile', 'correosdechile', 'correos'], ['correos.cl', 'correos.es']], ['Chilexpress', ['chilexpress'], ['chilexpress.cl']], ['Starken', ['starken'], ['starken.cl']], ['Mercado Libre', ['mercadolibre'], ['mercadolibre.cl', 'mercadolibre.com']], ['Mercado Pago', ['mercadopago'], ['mercadopago.cl', 'mercadopago.com']], ['Transbank', ['webpay', 'transbank'], ['webpay.cl', 'transbank.cl']], ['Netflix', ['netflix'], ['netflix.com']], ['WhatsApp', ['whatsapp'], ['whatsapp.com', 'whatsapp.net']], ['Facebook', ['facebook'], ['facebook.com']], ['Instagram', ['instagram'], ['instagram.com']], ['Microsoft', ['microsoft', 'outlook', 'office365'], ['microsoft.com', 'outlook.com', 'office.com', 'office365.com', 'microsoftonline.com']], ['Google', ['google', 'gmail'], ['google.com', 'google.cl', 'gmail.com']], ['Apple', ['icloud', 'appleid'], ['icloud.com', 'apple.com']], ['PayPal', ['paypal'], ['paypal.com']]];
const CORTOS = ['bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'is.gd', 'goo.su', 'rb.gy', 'shorturl.at', 'ow.ly', 'n9.cl', 'acortar.link', 's.id', 't.ly', 'tiny.cc'];
const GRATIS = /(\.|^)(github\.io|pages\.dev|web\.app|firebaseapp\.com|netlify\.app|vercel\.app|weebly\.com|wixsite\.com|blogspot\.com|workers\.dev|000webhostapp\.com|sites\.google\.com|duckdns\.org|ngrok(-free)?\.(io|app))$/;
const sinAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function leerEnlace(txt) { const x = (txt.match(/https?:\/\/[^\s<>"']+/i) || txt.match(/(?:[a-z0-9\u00a1-\uffff-]+\.)+[a-z\u00a1-\uffff]{2,}(?::\d+)?(?:\/[^\s<>"']*)?/i) || [])[0]; if (!x) return null; try { const u = new URL(/^https?:/i.test(x) ? x.replace(/[).,;!?]+$/, '') : 'https://' + x.replace(/[).,;!?]+$/, '')); return u.hostname.includes('.') ? { u, sin: !/^https?:/i.test(x) } : null; } catch (e) { return null; } }
async function analizaEnlace(txt) {
  const l = leerEnlace(txt); if (!l) return { error: 'No veo ningún enlace en ese texto. Pega el mensaje o la dirección completa.' };
  const { u } = l, h = u.hostname.toLowerCase().replace(/\.$/, ''), esIp = ipn(h) !== null || h.includes(':'), rz = esIp ? h : raizDom(h), S = [], F = [], add = (n, t) => S.push([n, t]);
  if (esIp) add(3, 'Usa un número de IP en vez de un nombre. Ninguna empresa seria envía enlaces así.');
  if (u.username) add(3, `Lo que va antes de la @ es un engaño. El sitio real es ${h}.`);
  if (h.includes('xn--')) add(3, 'Usa letras de otro alfabeto que se ven casi iguales a las normales.');
  const tok = h.split(/[.-]/), jun = sinAc(h.replace(/[.-]/g, '')).replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
  const mk = esIp ? null : MARCAS.find(([, ks, of]) => !of.some(o => h === o || h.endsWith('.' + o)) && ks.some(k => k.length > 5 ? jun.includes(k) : tok.includes(k))), ofi = MARCAS.find(([, , of]) => of.some(o => h === o || h.endsWith('.' + o)));
  if (mk) add(3, `Menciona a ${mk[0]}, pero no es su sitio oficial (${mk[2][0]}).`);
  if (CORTOS.includes(rz)) add(2, 'Es un enlace acortado: esconde a dónde lleva de verdad.');
  if (GRATIS.test(h)) add(2, 'Está en un servicio gratuito donde cualquiera publica una página en minutos.');
  if (u.protocol === 'http:') add(2, 'No usa conexión segura. No se debe escribir ninguna clave ahí.');
  if (u.port) add(2, `Usa un puerto poco común (${u.port}).`);
  if (/\.(apk|exe|scr|msi|bat|cmd|js|vbs|iso|jar|lnk)$/i.test(u.pathname)) add(3, 'Descarga un programa. Puede instalar un virus en el equipo.');
  if (h.split('.').length > 4) add(1, 'Tiene muchos nombres encadenados, para que no se note el sitio real.');
  const men = sinAc(txt.replace(/https?:\/\/\S+/g, ' ')); if (/urgente|suspendid|bloquead|ultimo aviso|premio|ganador|multa|retenid|verifi(que|car|ca) (su|tu)|24 horas|deuda pendiente/.test(men)) add(1, 'El mensaje mete miedo o apuro, algo típico de las estafas.');
  let edad = null, vivo = null;
  if (!esIp) {
    const [n, s, rd] = await Promise.all([doh(h, 'A'), pideJson('https://security.cloudflare-dns.com/dns-query?name=' + encodeURIComponent(h) + '&type=A', 7000, { accept: 'application/dns-json' }), pideJson('https://rdap.org/domain/' + encodeURIComponent(rz), 9000)]);
    if (n) vivo = n.Status !== 3; if (vivo === false) add(1, 'Ese sitio ya no existe. Puede que lo hayan dado de baja.');
    if (!s || s._http) F.push('No se pudo consultar la lista de sitios peligrosos.'); else if (datos(s, 1).includes('0.0.0.0') && !datos(n, 1).includes('0.0.0.0')) add(3, 'El DNS de seguridad de Cloudflare lo bloquea por peligroso.');
    const ev = rd?.events?.find(x => x.eventAction === 'registration'), dd = ev && Math.floor((Date.now() - new Date(ev.eventDate)) / 864e5);
    if (dd >= 0) { edad = dd; if (dd < 60) add(3, `El dominio se creó hace solo ${dd} ${dd === 1 ? 'día' : 'días'}. Las estafas usan dominios recién creados.`); else if (dd < 180) add(2, `El dominio es nuevo: tiene ${Math.round(dd / 30)} meses.`); }
    else F.push(rz.endsWith('.cl') ? 'Los dominios .cl no publican su antigüedad por esta vía. Se puede ver en nic.cl.' : 'No se pudo saber la antigüedad del dominio.');
  }
  S.sort((a, b) => b[0] - a[0]); const top = S[0]?.[0] || 0; return { h, rz, ofi: ofi?.[0], S, F, edad, niv: top === 3 ? 3 : top === 2 || S.length > 1 ? 2 : 0 };
}
let ENL = null; const VEN = { 3: ['No lo abras', 'Tiene señales claras de estafa.'], 2: ['Desconfía', 'Hay algo raro. Confirma con la empresa por su sitio o teléfono oficial.'], 0: ['Sin señales de alerta', 'Eso no garantiza que sea seguro. Si pide claves o pagos, entra escribiendo tú la dirección oficial.'] };
function vEnlace() {
  cab('Enlace sospechoso', 'trabajos');
  m.innerHTML = `<label for="enl" style="margin-top:0">Pega el mensaje o el enlace</label><textarea id="enl" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Su paquete está retenido, pague en https://…">${esc(ENL?.txt || '')}</textarea><button class="b p w" data-a="verEnl" style="margin-top:10px">Analizar sin abrirlo</button><p class="mut ch">La app no abre el enlace. Solo consulta el nombre del sitio en registros públicos; el mensaje no sale del celular.</p><div id="enlr" aria-live="polite">${enlHtml()}</div>`;
}
const enlHtml = () => { const r = ENL?.r; if (!r) return ''; if (r.error) return `<p class="ver2">${esc(r.error)}</p>`; const v = VEN[r.niv]; return `<div class="ex niv${r.niv}"><p class="etit ver${r.niv}">${v[0]}</p><p>${v[1]}</p><p class="mut ch">Sitio real</p><p class="edom">${esc(r.h)}</p>${r.ofi && r.niv < 3 ? `<p class="ver0">Pertenece al dominio oficial de ${esc(r.ofi)}.</p>` : ''}</div>${r.S.length ? `<h2>Por qué</h2>${r.S.map(x => `<p class="ver${x[0] === 1 ? 2 : x[0]}">${esc(x[1])}</p>`).join('')}` : ''}${r.edad >= 180 ? `<p>El dominio existe hace ${r.edad >= 730 ? Math.floor(r.edad / 365) + ' años' : Math.round(r.edad / 30) + ' meses'}.</p>` : ''}${r.F.map(x => `<p class="mut ch">${esc(x)}</p>`).join('')}<button class="b w" data-a="mandaEnl" style="margin-top:12px">Enviar respuesta al cliente</button>${r.niv ? '<details class="nota"><summary><b>Si el cliente ya entró</b></summary><ol class="pasos"><li>Si escribió una clave, que la cambie ahora desde el sitio oficial.</li><li>Si dio datos de tarjeta o banco, que llame al número impreso en la tarjeta y la bloquee.</li><li>Si instaló algo, desconecta ese equipo de internet y revísalo antes de volver a usarlo.</li></ol></details>' : ''}`; };

Object.assign(AA, {
  async radio() {
    const t = actual(), d = document.querySelector('#expod')?.value || ''; if (!d.trim()) return aviso('Escribe el dominio del cliente, como empresa.cl'); if (EXPO) return aviso('Ya hay una revisión en marcha.');
    const E = EXPO = { tid: t.id, k: 'correo' }, ver = () => { if (ruta === 't-' + t.id && (tab[t.id] || '') === 'exp') pintar(1); }; tab[t.id] = 'exp'; ver();
    // Corre aparte para no bloquear los demás botones
    (async () => {
      let e; try { e = await radiografia(d, k => { if (EXPO === E) { E.k = k; const x = document.querySelector('#expom'); if (x && ruta === 't-' + t.id) x.outerHTML = marcha(); } }, [t, ...D.trabajos.values()].flatMap(x => x.expo?.mas || [])); } catch (x) { console.error(x); e = { error: 'No se pudo terminar la revisión. Intenta de nuevo.' }; }
      if (EXPO === E) EXPO = null; if (!DEK || !D.trabajos.has(t.id)) return; const a = t.expo;
      if (e.error) { if (a?.v === 2) { ver(); return aviso(e.error); } t.expo = { ...e, dom: limpiaDom(d) }; }
      else { const pv = a?.v === 2 && a.dom === e.dom ? a : [...D.trabajos.values()].filter(x => x.id !== t.id && x.expo?.v === 2 && x.expo.dom === e.dom).map(x => x.expo).sort((x, y) => y.f - x.f)[0]; if (pv?.propios) e.propios = pv.propios; if (pv?.filtra) e.filtra = pv.filtra; if (pv?.masR && e.mas) e.masR = pv.masR; if (a?.v === 2 && a.dom === e.dom) t.expoAnt = a; else delete t.expoAnt; t.expo = e; }
      await guardar('trabajos', t); const c = cli(t); if (c && !e.error && c.dom !== e.dom) { c.dom = e.dom; await guardar('clientes', c); }
      ver(); if (!e.error) aviso('Revisión de exposición lista.');
    })();
  },
  revisarExpo() { const t = actual(); tab[t.id] = 'exp'; pintar(); },
  async filtra(b) { const t = actual(); t.expo.filtra = t.expo.filtra === b.dataset.v ? '' : b.dataset.v; await guardar('trabajos', t); pintar(1); },
  async propio(b) { const t = actual(), p = t.expo.propios ||= [], d = b.dataset.v; t.expo.propios = p.includes(d) ? p.filter(x => x !== d) : [...p, d]; await guardar('trabajos', t); pintar(1); },
  async mensual(b) { const o = D.trabajos.get(b.dataset.v), t = nuevoTrab('exposicion', o.cli); await guardar('trabajos', t); tab[t.id] = 'exp'; ir('t-' + t.id); setTimeout(() => { const i = document.querySelector('#expod'); if (i && actual()?.id === t.id) { i.value = o.expo.dom; AA.radio(); } }, 150); },
  async afMarca(b) {
    const t = actual(), x = b.textContent; b.textContent = 'Un momento…'; const h = await conAyudante(t); if (!h) { if (b.isConnected) b.textContent = x; return; }
    let r; try { r = await ayu('/afuera/marcar', 1, 30000); } catch (e) { r = { error: 'El ayudante no respondió. Abre Termux y prueba otra vez.' }; } if (!DEK) return;
    if (r.error) { b.textContent = x; return aviso(r.error); } t.marca = { ip: r.ip, cgnat: r.cgnat, duda: r.duda, f: r.f }; await guardar('trabajos', t); if (ruta === 't-' + t.id) pintar(1);
  },
  async afAut() { const t = actual(), alc = partes(t.aut?.alc || t.diag?.red || ''); if (!enAlc(t.marca.ip, alc.join('\n'))) alc.push(t.marca.ip); t.aut = { alc: alc.join('\n'), nom: t.aut?.nom, cargo: t.aut?.cargo }; await guardar('trabajos', t); tab[t.id] = 'aut'; pintar(); aviso('Agregué la dirección al alcance. Falta la firma.'); },
  async afVer(b) {
    const t = actual(), mk = t.marca; if (!mk || mk.cgnat || !autOk(t) || !enAlc(mk.ip, t.aut.alc)) return pintar(1); if (mk.duda && !document.querySelector('#afwan')?.checked) return aviso('Primero compara la dirección con la WAN del router y marca la casilla.');
    const x = b.textContent; b.textContent = 'Un momento…'; if (!await conAyudante(t)) { if (b.isConnected) b.textContent = x; return; }
    let r; try { r = await ayu('/afuera/revisar', 1, 25000); } catch (e) { r = { error: 'El ayudante no respondió. Abre Termux y prueba otra vez.' }; } if (!DEK) return;
    if (r.error || r.ip !== mk.ip) { b.textContent = x; if (r.id && r.ip !== mk.ip) ayu('/detener', 1).catch(() => {}); return aviso(r.error || 'La dirección guardada es de otro trabajo. Tómala de nuevo en el local.'); }
    t.revAf = r.id; await guardar('trabajos', t); AFU = { tid: t.id, id: r.id, fase: 'Empezando', pct: 2 }; pintar(1); afC = 0; mirarAf();
  },
  irEnlace() { ENL = null; ir('enlace'); },
  async verEnl(b) { const txt = document.querySelector('#enl').value; if (!txt.trim()) return aviso('Pega primero el mensaje o el enlace.'); b.textContent = 'Analizando…'; const r = await analizaEnlace(txt); if (!DEK) return; ENL = { txt, r }; if (ruta === 'enlace') { b.textContent = 'Analizar sin abrirlo'; document.querySelector('#enlr').innerHTML = enlHtml(); document.querySelector('#enlr').scrollIntoView({ block: 'start' }); } },
  async mandaEnl() { const r = ENL.r, v = VEN[r.niv], text = `Revisé el enlace que me mandaste (sitio: ${r.h.replace(/\./g, '[.]')}).\n\n${v[0]}. ${v[1]}${r.S.length ? '\n\n' + r.S.map(x => '- ' + x[1]).join('\n') : ''}${D.conf.tec ? '\n\n' + D.conf.tec : ''}`; if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { await navigator.clipboard.writeText(text); aviso('Respuesta copiada. Pégala en WhatsApp o correo.'); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'expod') { e.preventDefault(); AA.radio(); } });

/* ---------- Informe ---------- */
function pdfExpo(t, { h, p, cabe, sal }) {
  const e = t.expo, g = [74, 90, 116], col = [[11, 107, 58], g, [138, 75, 0], [179, 20, 29]];
  if (e?.v === 2) {
    h('Exposición en internet: ' + e.dom); p(`Qué puede ver y aprovechar un atacante sin entrar a la empresa. Revisado el ${fecha(e.f)} con fuentes públicas.`, { z: 10, col: g }); sal(2);
    Object.entries(AREAS).forEach(([k, x]) => { const n = estArea(e, k); p(`${x[0]}: ${n === -1 ? 'sin comprobar' : n === -2 ? 'sin sitio web' : ['bien', 'con mejoras', 'corregir esta semana', 'corregir hoy'][n]}`, { b: 1, col: col[Math.max(0, n)] === col[0] && n < 0 ? g : col[Math.max(0, n)] }); }); sal(3);
    hallDe(e).forEach(x => { cabe(24); p(x.t, { b: 1, col: col[x.n] }); p(x.p); p('Qué hacer: ' + x.f); if (x.r) p(`Registro ${x.r[0]}, nombre ${x.r[1]}: ${x.r[2]}`, { z: 9.5, col: g }); if (x.x) p(x.x, { z: 9.5, col: g }); sal(3); });
    if (e.subs.length) { p(`Subdominios encontrados (${e.subs.length})`, { b: 1 }); p(e.subs.slice(0, 40).map(x => x.h).join(', ') + (e.subs.length > 40 ? ` y ${e.subs.length - 40} más` : ''), { z: 10 }); if (e.masR) p(`Incluye una búsqueda ampliada del ${fecha(e.masR.f)}: ${e.masR.n} ${e.masR.n === 1 ? 'nombre leído' : 'nombres leídos'} y ${e.masR.nuevos.length} ${e.masR.nuevos.length === 1 ? 'activo nuevo' : 'activos nuevos'}.`, { z: 9.5, col: g }); sal(2); }
    if (ajenos(e).length) { p('Dominios parecidos registrados', { b: 1 }); p(ajenos(e).map(x => x.d + (x.mx ? ' (con correo)' : '')).join(', '), { z: 10 }); p('Que existan no significa que sean una estafa.', { z: 9, col: g }); sal(2); }
    if (e.falta.length) { p('Sin comprobar', { b: 1 }); e.falta.forEach(x => p('- ' + x, { z: 10, col: g })); }
    const c = cambiosExpo(t); if (c) { h('Avance desde el ' + fecha(c.f)); if (c.listo.length) { p('Resuelto', { b: 1, col: col[0] }); c.listo.forEach(x => p('- ' + x.t)); } if (c.nuevo.length) { p('Nuevo', { b: 1, col: col[3] }); c.nuevo.forEach(x => p('- ' + x.t)); } if (c.subs.length) p('Subdominios nuevos: ' + c.subs.join(', ')); if (c.pare.length) p('Dominios parecidos nuevos: ' + c.pare.join(', ')); if (!(c.listo.length + c.nuevo.length + c.subs.length + c.pare.length)) p('Sin cambios.'); }
  }
  if (t.afuera?.f) { h('Vista desde internet'); p(`Dirección ${t.afuera.ip}, revisada el ${fecha(t.afuera.f)} a las ${hora(t.afuera.f)}.`, { z: 10, col: g }); if (t.afuera.ptos.length) t.afuera.ptos.forEach(x => p(`Puerto ${x.n}: ${nomAf(x)}`, { b: nivAf(x.n) === 3, col: col[nivAf(x.n)] })); else p('No se encontraron puertos abiertos entre los revisados.', { col: col[0] }); }
}

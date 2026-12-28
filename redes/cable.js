'use strict';
/* Cable o puerto con fallas: síntoma + preguntas cortas = causa probable, pasos y texto para el cliente.
   También compara dos lecturas de contadores (Cisco, MikroTik o Linux): lo que importa es si los errores suben.
   Tabla de contadores adaptada de network-interface-health, ECC (MIT, (c) 2026 Affaan Mustafa, github.com/affaan-m/ECC). */

/* ---------- Causas: z = dónde está la falla en el dibujo ---------- */
const CAUSAS = {
  cable: { z: 'cab', t: 'Cable o conector dañado', p: ['Reemplaza el cable por uno corto que sepas que funciona', 'Si con ese funciona, revisa la pestaña y los hilos de los conectores del cable original', 'Si el cable va por el muro, rearma ambas puntas con el mismo orden de colores (T568B) y pruébalo con un tester'], c: 'el cable de red está dañado', h: 'Cambiar el cable de red y dejarlo protegido, sin dobleces ni peso encima.' },
  pares: { z: 'cab', t: 'Cable con uno o más hilos malos', p: ['Cambia el cable por uno Cat5e o superior: para 1.000 Mb/s deben funcionar los 8 hilos', 'Rearma las puntas si el cable es fijo', 'Vuelve a mirar la velocidad del puerto: debe decir 1.000 Mb/s o 1 Gb/s'], c: 'el cable tiene hilos dañados y por eso trabaja a una velocidad menor', h: 'Reemplazar el cable por uno Cat5e o superior.' },
  largo: { z: 'cab', t: 'Cable muy largo o con interferencia', p: ['Mide el recorrido: el máximo por cobre es de 100 metros en total', 'Separa el cable de motores, tubos fluorescentes y cables eléctricos', 'Si pasa de 100 metros, pon un switch intermedio o usa fibra'], c: 'el cable es muy largo o pasa junto a instalaciones eléctricas que lo afectan', h: 'Cambiar el recorrido del cable, o usar un switch intermedio o fibra.' },
  puerto: { z: 'pto', t: 'Puerto del switch o router dañado', p: ['Conecta el mismo cable en otro puerto', 'Si funciona ahí, deja el equipo en ese puerto y marca el malo para que nadie lo use', 'Si fallan varios puertos, planifica cambiar el switch'], c: 'el puerto donde estaba conectado el equipo está dañado', h: 'No usar el puerto marcado y evaluar el cambio del switch si aparecen más puertos malos.' },
  equipo: { z: 'eq', t: 'Tarjeta de red del equipo', p: ['Conecta un notebook en el mismo cable: si navega, la falla está en el equipo', 'Revisa que la tarjeta de red esté activada y actualiza su controlador', 'Prueba con un adaptador USB a red. Si funciona, reemplaza la tarjeta'], c: 'la tarjeta de red del equipo está fallando', h: 'Reemplazar la tarjeta de red del equipo o usar un adaptador USB.' },
  apagado: { z: 'eq', t: 'Equipo o puerto sin encender', p: ['Confirma que ambos equipos tengan corriente y estén encendidos', 'Revisa si el puerto fue desactivado en el switch', 'Si estaba desactivado, pregunta por qué antes de activarlo'], c: 'uno de los equipos estaba apagado o con el puerto desactivado', h: 'Identificar los enchufes de los equipos de red para que nadie los desconecte.' },
  bloqueado: { z: 'pto', t: 'El switch bloqueó el puerto', p: ['Mira el motivo antes de reactivarlo: puede ser un bucle, seguridad del puerto o energía PoE', 'Corrige esa causa primero', 'Después apaga y enciende el puerto en el switch'], c: 'el switch bloqueó el puerto para proteger la red', h: 'Corregir la causa del bloqueo antes de volver a usar ese puerto.' },
  cap: { z: 'sw', t: 'Uno de los equipos solo llega a 100 Mb/s', p: ['Revisa el modelo de ambos equipos: busca "Gigabit" o "10/100/1000"', 'Si dice "10/100", ese es su máximo y no hay falla', 'Evalúa cambiarlo si el internet contratado supera los 100 Mb/s'], c: 'uno de los equipos es antiguo y no permite más velocidad', h: 'Cambiar el equipo de 100 Mb/s por uno Gigabit si se necesita más velocidad.' },
  duplex: { z: 'pto', t: 'Velocidad o dúplex distintos en cada punta', p: ['Anota cómo están configuradas las dos puntas antes de cambiar algo', 'Deja ambas en automático, o ambas fijas con el mismo valor', 'Comprueba que las dos digan "full" y que los errores dejen de subir'], c: 'los dos extremos de la conexión estaban configurados distinto', h: 'Mantener ambos extremos en negociación automática.' },
  energia: { z: 'sw', t: 'Corriente inestable en el switch o router', p: ['Mira si las luces del switch se apagan y vuelven', 'Prueba con otro enchufe y otro adaptador del mismo voltaje y con amperaje igual o mayor', 'Conéctalo a una UPS'], c: 'el equipo de red recibe corriente inestable', h: 'Conectar los equipos de red a una UPS.' },
  potencia: { z: 'sw', t: 'Al switch no le alcanza la energía PoE', p: ['Suma el consumo de los equipos PoE y compáralo con el máximo del switch', 'Desconecta uno y mira si los demás se estabilizan', 'Usa un inyector aparte o un switch con más potencia'], c: 'el switch no entrega energía suficiente para todos los equipos conectados', h: 'Agregar un inyector PoE o un switch con mayor potencia.' },
  sinpoe: { z: 'pto', t: 'Ese puerto no entrega energía PoE', p: ['Confirma en el modelo qué puertos tienen PoE y de qué tipo', 'Conecta el equipo en un puerto PoE', 'Si no hay, usa un inyector compatible con ese equipo'], c: 'el puerto donde estaba conectado no entrega energía', h: 'Usar un puerto PoE o un inyector compatible.' },
  bucle: { z: 'red', t: 'Bucle: un cable une la red consigo misma', p: ['Busca un cable con sus dos puntas en el mismo switch, o dos cables entre los mismos switches', 'Desconecta los cables agregados hace poco, uno por uno, hasta que las luces se calmen', 'Rotula los cables y activa la protección contra bucles si el switch la tiene'], c: 'un cable conectado por error estaba saturando toda la red', h: 'Rotular los cables y activar la protección contra bucles en el switch.' },
  otrorouter: { z: 'red', t: 'Otro router está repartiendo direcciones', p: ['Busca un router o repetidor agregado hace poco', 'Desconéctalo y pide direcciones nuevas en los equipos', 'Si se necesita, configúralo como punto de acceso, con su DHCP apagado'], c: 'un segundo router estaba entregando direcciones equivocadas', h: 'No conectar routers sin configurarlos antes como punto de acceso.' },
  congest: { z: 'sw', t: 'El enlace está saturado', p: ['Mira qué equipo consume más en ese momento', 'Mueve respaldos y descargas a la noche', 'Si siempre está lleno, sube la velocidad del enlace'], c: 'el enlace recibe más tráfico del que puede pasar', h: 'Programar respaldos de noche y evaluar un enlace más rápido.' },
  mtu: { z: 'pto', t: 'Paquetes más grandes de lo permitido', p: ['Compara el MTU en ambas puntas: lo normal es 1500', 'Deja el mismo valor en todos los equipos del tramo'], c: 'los equipos estaban configurados con tamaños de paquete distintos', h: 'Usar el mismo MTU en todos los equipos del tramo.' },
  viejo: { z: '', t: 'Son errores antiguos, no una falla actual', p: ['Anota los números de hoy', 'Vuelve a leerlos mañana: si no suben, no hay que cambiar nada en este puerto', 'Busca la causa del problema en otra parte: WiFi, proveedor o el propio equipo'], c: 'la conexión por cable está funcionando sin errores nuevos', h: 'Volver a revisar los contadores en la próxima visita.' }
};

/* ---------- Síntomas: b = puntos de partida, q = [id, pregunta, efectos del sí, efectos del no] ---------- */
const SINT = {
  sinluz: { t: 'Sin luz en el puerto', b: { cable: 3, puerto: 1, equipo: 1, apagado: 1 }, q: [
    ['on', '¿Los dos equipos están encendidos?', { apagado: -3 }, { apagado: 12 }],
    ['cab', '¿Prende la luz con otro cable?', { cable: 8 }, { cable: -5, puerto: 2, equipo: 2 }],
    ['pto', '¿Prende la luz en otro puerto del switch?', { puerto: 8, cable: -4, equipo: -4 }, { puerto: -5 }],
    ['eq', '¿Otro equipo funciona con ese mismo cable y puerto?', { equipo: 9, cable: -6, puerto: -6 }, { equipo: -5 }]] },
  corta: { t: 'Se corta a ratos', b: { cable: 3, puerto: 1, equipo: 1, energia: 1, largo: 1 }, q: [
    ['mov', '¿Se corta al mover el cable o el conector?', { cable: 8 }, { cable: -1 }],
    ['var', '¿Se cortan varios equipos al mismo tiempo?', { energia: 6, bucle: 2, cable: -5, equipo: -6, puerto: -4 }, { energia: -4 }],
    ['cab', '¿Deja de cortarse con otro cable?', { cable: 8 }, { cable: -5, puerto: 3, equipo: 3 }],
    ['lar', '¿Mide más de 100 metros o pasa junto a motores o cables eléctricos?', { largo: 6 }, { largo: -4 }]] },
  cien: { t: 'Queda en 100 Mb/s', b: { pares: 3, cap: 2, duplex: 1 }, q: [
    ['gig', '¿Los dos equipos son de 1.000 Mb/s (Gigabit)?', { cap: -6, pares: 2 }, { cap: 10 }],
    ['cab', '¿Sube a 1.000 con otro cable?', { pares: 9 }, { pares: -6, duplex: 2, cap: 2 }],
    ['fij', '¿Alguien fijó la velocidad a mano en el switch o el equipo?', { duplex: 6 }, { duplex: -3 }]] },
  errores: { t: 'Lento o con errores', b: { cable: 3, duplex: 1, puerto: 1, largo: 1 }, q: [
    ['sub', '¿Los errores del puerto siguen subiendo?', {}, { viejo: 11 }],
    ['cab', '¿Dejan de subir con otro cable?', { cable: 8 }, { cable: -5, puerto: 3, equipo: 2 }],
    ['dup', '¿La velocidad y el dúplex son iguales en las dos puntas?', { duplex: -4 }, { duplex: 10 }],
    ['lar', '¿Mide más de 100 metros o pasa junto a motores o cables eléctricos?', { largo: 6 }, { largo: -4 }]] },
  poe: { t: 'Cámara o teléfono PoE se apaga', b: { potencia: 2, cable: 2, sinpoe: 1, equipo: 1 }, q: [
    ['nun', '¿Alguna vez funcionó en ese puerto?', { sinpoe: -6 }, { sinpoe: 8 }],
    ['cab', '¿Funciona bien con un cable corto?', { cable: 8 }, { cable: -4 }],
    ['ady', '¿Funciona con su propio adaptador o inyector?', { equipo: -6, potencia: 3, sinpoe: 1 }, { equipo: 8, potencia: -3 }],
    ['noc', '¿Se apaga más de noche o cuando hay muchos equipos PoE conectados?', { potencia: 6 }, { potencia: -2 }]] },
  toda: { t: 'Se cae toda la red', b: { bucle: 2, energia: 1, otrorouter: 1 }, q: [
    ['luc', '¿Todas las luces del switch parpadean rápido y a la vez?', { bucle: 6 }, { bucle: -3, energia: 2 }],
    ['nue', '¿Conectaron un cable, switch o router hace poco?', { bucle: 3, otrorouter: 3 }, {}],
    ['des', '¿Se normaliza al desconectar un cable del switch?', { bucle: 5 }, { bucle: -3 }],
    ['ips', '¿Los equipos reciben una dirección IP distinta a la habitual?', { otrorouter: 9, bucle: -3 }, { otrorouter: -3 }],
    ['lsw', '¿Las luces del switch se apagan y vuelven?', { energia: 9 }, { energia: -4 }]] }
};

/* ---------- Lector de contadores ---------- */
// Devuelve un puerto por elemento: { p, vel, dup, link, bloq, crc, tar, col, gig, des, rei, otr }
function leerPto(txt) {
  const s = String(txt || '').replace(/\r/g, ''), out = [], nu = x => { const n = Number(String(x).replace(/[ ,.](?=\d{3}\b)/g, '')); return Number.isFinite(n) ? n : null; };
  const pon = (o, k, v) => { v = nu(v); if (v !== null) o[k] = (o[k] || 0) + v; };
  const busca = (o, t, k, re) => { const r = t.match(re); if (r) pon(o, k, r[1]); };
  const mbs = (n, u) => Math.round(+n * (/^g/i.test(u) ? 1000 : /^k/i.test(u) ? .001 : 1));
  // Cisco: show interfaces counters errors (tabla de todos los puertos, en uno o dos bloques)
  if (/^\s*Port\s+.*(FCS-Err|Rcv-Err|Late-Col)/mi.test(s)) {
    const M = {}, K = { 'fcs-err': 'crc', 'align-err': 'ali', 'late-col': 'tar', giants: 'gig', outdiscards: 'des', runts: 'run', 'rcv-err': 'rcv', 'single-col': 'col', 'multi-col': 'col' }; let cab = null;
    for (const l of s.split('\n')) { const c = l.trim().split(/\s+/); if (/^port$/i.test(c[0])) { cab = c.map(x => x.toLowerCase()); continue; } if (!cab || c.length !== cab.length || !/^[a-z]+[\d/.]+$/i.test(c[0])) continue; const o = M[c[0]] ||= { p: c[0] }; c.forEach((x, i) => i && K[cab[i]] && pon(o, K[cab[i]], x)); }
    return Object.values(M);
  }
  // Cisco: show interfaces (uno o varios)
  const bl = s.split(/^(?=\S+ is (?:up|down|administratively down|reset))/m).filter(b => /^\S+ is .*line protocol/.test(b));
  if (bl.length) {
    for (const b of bl) {
      const o = { p: b.match(/^\S+/)[0], link: / is up, line protocol is up/.test(b) }; if (/err-?disabled/i.test(b)) o.bloq = 1; if (/administratively down/.test(b)) o.apag = 1;
      const v = b.match(/(Full|Half|Auto)-duplex,\s*(?:(\d+)\s*([MGk])b\/s)?/i); if (v) { if (!/auto/i.test(v[1])) o.dup = v[1].toLowerCase(); if (v[2]) o.vel = mbs(v[2], v[3]); }
      [['crc', /([\d,]+) CRC/], ['run', /([\d,]+) runts/], ['gig', /([\d,]+) giants/], ['tar', /([\d,]+) late collision/], ['col', /([\d,]+) collisions/], ['rei', /([\d,]+) interface resets/], ['des', /Total output drops:\s*([\d,]+)/], ['ent', /([\d,]+) input errors/], ['dep', /Input queue: \d+\/\d+\/([\d,]+)/]].forEach(([k, r]) => busca(o, b, k, r)); out.push(o);
    }
    return out;
  }
  // MikroTik: ethernet print stats / monitor
  if (/rx-fcs-error|tx-late-collision|rx-align-error|^\s*(?:status: (?:link-ok|no-link)|auto-negotiation:)/m.test(s)) {
    const o = { p: s.match(/name:\s*"?([\w.-]+)/)?.[1] || 'puerto' }; [['crc', /rx-fcs-error:\s*([\d ]+)/], ['ali', /rx-align-error:\s*([\d ]+)/], ['tar', /tx-late-collision:\s*([\d ]+)/], ['col', /tx-collision:\s*([\d ]+)/], ['gig', /rx-too-long:\s*([\d ]+)/], ['run', /rx-too-short:\s*([\d ]+)/], ['dep', /rx-overflow:\s*([\d ]+)/]].forEach(([k, r]) => { const x = s.match(r); if (x) pon(o, k, x[1].trim().replace(/ /g, '')); });
    const st = s.match(/status:\s*(\S+)/), v = s.match(/^\s*rate:\s*([\d.]+)\s*([MGk])bps/mi), d = s.match(/full-duplex:\s*(yes|no)/); if (st) o.link = st[1] === 'link-ok'; if (v) o.vel = mbs(v[1], v[2]); if (d) o.dup = d[1] === 'yes' ? 'full' : 'half'; return [o];
  }
  // Linux: ethtool, ethtool -S, ip -s link
  if (/Link detected:|rx_crc_errors|^\s*RX:\s+bytes/m.test(s)) {
    const o = { p: s.match(/^Settings for (\S+):/m)?.[1] || s.match(/^\d+:\s*([^:@\s]+)/m)?.[1] || 'puerto' }, l = s.match(/Link detected:\s*(yes|no)/), v = s.match(/Speed:\s*(\d+)\s*([MG])b\/s/), d = s.match(/Duplex:\s*(Full|Half)/i);
    if (l) o.link = l[1] === 'yes'; if (v) o.vel = mbs(v[1], v[2]); if (d) o.dup = d[1].toLowerCase();
    [['crc', /^\s*rx_crc_errors:\s*(\d+)/m], ['tar', /^\s*tx_(?:late_collisions?|window_errors):\s*(\d+)/m], ['ent', /^\s*rx_errors:\s*(\d+)/m], ['des', /^\s*tx_dropped:\s*(\d+)/m], ['dep', /^\s*rx_dropped:\s*(\d+)/m]].forEach(([k, r]) => busca(o, s, k, r));
    const fi = (n, ks) => { const r = s.match(new RegExp('^\\s*' + n + ':\\s+(bytes.*)\\n\\s*([\\d ]+)', 'm')); if (!r) return; const c = r[1].trim().split(/\s+/), x = r[2].trim().split(/\s+/); c.forEach((h, i) => ks[h] && x[i] !== undefined && pon(o, ks[h], x[i])); };
    fi('RX', { errors: 'ent', dropped: 'dep' }); fi('TX', { errors: 'sal', dropped: 'des', carrier: 'por', collsns: 'col' }); return [o];
  }
  return out;
}
const NOMC = { crc: 'Errores CRC', ali: 'Errores de alineación', ent: 'Errores de entrada', rcv: 'Errores de recepción', sal: 'Errores de salida', tar: 'Colisiones tardías', col: 'Colisiones', run: 'Paquetes muy cortos', gig: 'Paquetes muy grandes', des: 'Descartes de salida', dep: 'Descartes de entrada', rei: 'Reinicios del puerto', por: 'Pérdidas de señal' };
const cuentas = o => Object.keys(NOMC).filter(k => o[k] !== undefined);
/* Compara un puerto entre dos lecturas. Sin la segunda solo se puede opinar de velocidad, dúplex y bloqueo. */
function comparaPto(a, b) {
  const o = b || a, d = {}; let menos = 0, hay = 0; if (b) for (const k of cuentas(b)) if (a[k] !== undefined) { hay++; const x = b[k] - a[k]; if (x < 0) menos = 1; else d[k] = x; }
  const r = { p: o.p, d: menos ? {} : d, menos, hay, dos: !!b, vel: o.vel, dup: o.dup, c: [] }, su = k => !menos && (d[k] || 0) > 0;
  if (o.bloq) r.c.push('bloqueado'); else if (o.apag) r.c.push('apagado'); else if (o.link === false) r.c.push('cable');
  if (o.dup === 'half' || su('tar')) r.c.push('duplex');
  if (su('crc') || su('ali')) r.c.push('cable'); else if (su('ent') || su('rcv') || su('sal') || su('por')) r.c.push('cable');
  if (su('gig')) r.c.push('mtu'); if (su('des') || su('dep')) r.c.push('congest'); if (su('rei')) r.c.push('cable'); if (o.vel && o.vel < 1000 && o.link !== false) r.c.push('pares');
  if (!r.c.length && b && hay && !menos) r.c.push('viejo'); r.c = [...new Set(r.c)]; return r;
}
function comparaTodo(a, b) { const A = leerPto(a), B = b ? leerPto(b) : null; return (B || A).map(x => { const y = B ? A.find(z => z.p === x.p) : x; return y ? comparaPto(y, B ? x : null) : null; }).filter(Boolean); }

/* ---------- Resultado ---------- */
function diagCable(c) {
  const s = SINT[c?.s]; if (!s) return null; const n = { ...s.b }; let r = 0;
  for (const [id, , si, no] of s.q) { const v = c.r?.[id]; if (!v) continue; if (v !== 'x') { r++; for (const [k, x] of Object.entries(v === 's' ? si : no)) n[k] = (n[k] || 0) + x; } }
  const l = Object.entries(n).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); if (!l.length) return { r, l: [], seg: 0 };
  return { r, l: l.map(x => x[0]), seg: r && l[0][1] >= 6 && l[0][1] - (l[1]?.[1] || 0) >= 3 ? 2 : r ? 1 : 0 };
}
const lecDe = t => { const l = comparaTodo(t.cab?.l1, t.cab?.l2); return l.find(x => x.p === t.cab.lp) || [...l].sort((a, b) => pesoL(b) - pesoL(a))[0] || null; };
const pesoL = x => x.c.includes('bloqueado') ? 9 : x.c.includes('duplex') ? 8 : x.c.includes('cable') ? 7 : x.c.includes('viejo') || !x.c.length ? 0 : 3;

/* ---------- Dibujo del enlace: marca dónde está la falla ---------- */
const dibCable = z => { const c = k => `class="${z === k ? 'dz' : ''}"`; return `<svg class="dcab" viewBox="0 0 360 118" role="img" aria-label="${z ? 'Falla en: ' + { eq: 'el equipo', cab: 'el cable', pto: 'el puerto del switch', sw: 'el switch o router', red: 'toda la red' }[z] : 'Equipo, cable, puerto y switch'}">
  <g ${c('eq')}><rect x="10" y="22" width="74" height="50" rx="5"/><path d="M34 86h26M47 72v14"/></g>
  <g ${c('cab')}><path d="M84 52c40 0 40 26 74 26s34-26 66-26" class="hilo"/><path d="M84 45h12v14H84M224 45h-12v14h12"/></g>
  <g ${z === 'sw' || z === 'red' ? 'class="dz"' : ''}><rect x="224" y="26" width="126" height="52" rx="5"/><path d="M270 44h12v14h-12zM292 44h12v14h-12zM314 44h12v14h-12z"/>${z === 'red' ? '<path d="M276 58v36h44V58" class="hilo"/>' : ''}</g>
  <g ${c('pto')}><path d="M240 44h20v16h-20z" class="lleno"/></g>
  <text x="47" y="108">Equipo</text><text x="154" y="108">Cable</text><text x="250" y="${z === 'red' ? 18 : 108}">Puerto</text><text x="${z === 'red' ? 298 : 318}" y="${z === 'red' ? 112 : 108}">${z === 'red' ? 'Toda la red' : 'Switch'}</text></svg>`; };

/* ---------- Pantalla ---------- */
const LEEP = { c: ['Cisco', p => `show interfaces ${p || 'GigabitEthernet0/1'}`, 'Para ver todos los puertos a la vez: show interfaces counters errors'], m: ['MikroTik', p => `/interface ethernet print stats where name=${p || 'ether1'}`, 'Para ver velocidad y dúplex: /interface ethernet monitor ether1 once'], l: ['Linux', p => `ip -s link show ${p || 'eth0'}`, 'Para ver velocidad y dúplex: ethtool eth0'] };
function causaHtml(t, k, seg) {
  const x = CAUSAS[k], hechos = t.cab.h?.[k] || {}, sol = t.cab.sol === k;
  return `<section class="cres" aria-live="polite"><p class="ctop">${sol ? 'Causa confirmada' : seg === 2 ? 'Lo más probable' : seg === 1 ? 'Por ahora, apunta a' : 'Parte por aquí'}</p><p class="ctit">${esc(x.t)}</p>${dibCable(x.z)}</section>
  <h2>Qué hacer, en este orden</h2>${x.p.map((s, i) => `<div class="paso"><label><input type="checkbox" data-cab="${k}" data-i="${i}"${hechos[i] ? ' checked' : ''}><span>${esc(s)}</span></label></div>`).join('')}
  ${sol ? `<p class="nota"><b>Quedó en el informe.</b> Se anotó la causa y la recomendación para el cliente.</p><button class="b w" data-a="cabNo">No era esto, seguir buscando</button>` : `<button class="b p w grande" data-a="cabSi" data-v="${k}" style="margin-top:18px">${k === 'viejo' ? 'Confirmado, el cable está bien' : 'Esto era, quedó resuelto'}</button>`}
  <button class="b w" data-a="cabMsj" data-v="${k}" style="margin-top:10px">Enviar explicación al cliente</button>`;
}
function tCab(t) {
  const c = t.cab ||= { r: {} };
  if (c.lec) return tLec(t);
  const s = SINT[c.s];
  if (!s) return `<h2>¿Qué se ve en el puerto?</h2><div class="opc">${Object.entries(SINT).map(([k, x]) => `<button class="b" data-a="cabS" data-v="${k}">${esc(x.t)}</button>`).join('')}</div>
  <p class="mut ch">Sirve por teléfono: las preguntas las puede responder el cliente.</p>
  <h2>¿Estás frente al switch?</h2><button class="audbtn" data-a="cabL">${ico('M5 19V9M12 19V5M19 19v-7')}<span><b>Leer los errores del puerto</b><br><small>Pega lo que muestra Cisco, MikroTik o Linux y la app dice si el problema sigue activo</small></span></button>`;
  const d = diagCable(c), top = c.sol || d.l[0], otras = d.l.filter(k => k !== top).slice(0, 2);
  return `<div class="fila" style="margin-top:14px"><b class="big" style="flex:1">${esc(s.t)}</b><button class="b" style="flex:none" data-a="cabS" data-v="">Cambiar</button></div>
  <h2>Pregunta o prueba esto</h2>${s.q.map(([id, q]) => `<div class="it"><p id="q-${id}"><b>${esc(q)}</b></p><div class="so" role="group" aria-labelledby="q-${id}">${[['s', 'Sí'], ['n', 'No'], ['x', 'No sé']].map(o => `<button class="b" data-a="cabR" data-q="${id}" data-v="${o[0]}" aria-pressed="${c.r[id] === o[0]}">${o[1]}</button>`).join('')}</div></div>`).join('')}
  <div id="cres">${top ? causaHtml(t, top, d.seg) : `<p class="nota">Con esas respuestas no aparece una causa clara. Revisa las respuestas o lee los errores del puerto.</p>`}</div>
  ${!c.sol && otras.length ? `<p class="nota"><b>Si no era eso, sigue con:</b> ${otras.map(k => esc(CAUSAS[k].t.charAt(0).toLowerCase() + CAUSAS[k].t.slice(1))).join('; ')}.</p>` : ''}
  <button class="b w" data-a="cabL" style="margin-top:10px">Leer los errores del puerto</button>`;
}
function tLec(t) {
  const c = t.cab, l = comparaTodo(c.l1, c.l2), x = lecDe(t), m = LEEP[c.eq || 'c'], n = v => v.toLocaleString('es-CL', { useGrouping: 'always' }), malos = l.filter(y => pesoL(y) > 0);
  const campo = (id, tit, v, ay) => `<label for="${id}">${tit}</label><textarea id="${id}" data-lec="${id}" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${ay}">${esc(v)}</textarea>`;
  let r = '';
  if (c.l1 && !leerPto(c.l1).length) r = '<p class="nota r">No reconozco la primera lectura. Copia la respuesta completa del comando.</p>';
  else if (c.l2 && !leerPto(c.l2).length) r = '<p class="nota r">No reconozco la segunda lectura. Copia la respuesta completa del comando.</p>';
  else if (c.l2 && !x) r = '<p class="nota r">Las dos lecturas son de puertos distintos. Repite el mismo comando en el mismo puerto.</p>';
  else if (x) {
    const sub = Object.entries(x.d).filter(y => y[1] > 0);
    r = `${l.length > 1 ? `<label for="lp">Puerto (${malos.length ? malos.length + ' por revisar' : 'ninguno con errores nuevos'})</label><select id="lp" data-lec="lp">${[...l].sort((a, b) => pesoL(b) - pesoL(a)).map(y => `<option value="${esc(y.p)}"${y.p === x.p ? ' selected' : ''}>${esc(y.p)}${pesoL(y) ? ', revisar' : ''}</option>`).join('')}</select>` : ''}
    <dl><dt>Puerto</dt><dd>${esc(x.p)}</dd>${x.vel ? `<dt>Velocidad</dt><dd>${n(x.vel)} Mb/s</dd>` : ''}${x.dup ? `<dt>Dúplex</dt><dd class="${x.dup === 'half' ? 'ver3' : ''}">${x.dup === 'half' ? 'Half (revisar)' : 'Full'}</dd>` : ''}${sub.map(([k, v]) => `<dt>${NOMC[k]}</dt><dd class="ver3">+${n(v)}</dd>`).join('')}</dl>
    ${x.menos ? '<p class="nota r">Los números bajaron: alguien reinició los contadores o el equipo. Toma la primera lectura otra vez.</p>' : !x.dos ? `<p class="nota"><b>Falta la segunda lectura.</b> Los números pueden ser de hace meses. Espera 5 minutos con la red en uso, repite el comando y pégalo abajo.</p>` : !x.hay ? '<p class="nota r">Estas lecturas no traen contadores de errores. Usa el comando de arriba.</p>' : sub.length ? '' : '<p class="ver0"><b>Ningún error subió entre las dos lecturas.</b></p>'}
    ${x.c.length && !x.menos ? causaHtml(t, c.sol && x.c.includes(c.sol) ? c.sol : x.c[0], x.dos ? 2 : 1) + (x.c.length > 1 && !c.sol ? `<p class="nota"><b>También revisa:</b> ${x.c.slice(1).map(k => esc(CAUSAS[k].t.charAt(0).toLowerCase() + CAUSAS[k].t.slice(1))).join('; ')}.</p>` : '') : ''}`;
  }
  return `<button class="b" data-a="cabV" style="margin-top:14px">‹ Volver a las preguntas</button><h2>Lee el mismo puerto dos veces</h2><p>Lo que importa no es el número, sino si <b>sube</b>.</p>
  <div class="so" style="margin:10px 0">${Object.entries(LEEP).map(([k, y]) => `<button class="b" data-a="cabE" data-v="${k}" aria-pressed="${(c.eq || 'c') === k}">${y[0]}</button>`).join('')}</div>
  <label for="cpt">Nombre del puerto</label><input id="cpt" data-lec="pt" value="${esc(c.pt)}" placeholder="${{ c: 'GigabitEthernet0/1', m: 'ether1', l: 'eth0' }[c.eq || 'c']}" autocapitalize="off" autocomplete="off" spellcheck="false">
  <div id="lcmd">${cmdHtml(m[1](limpPto(c.pt)))}</div><p class="mut ch">Solo lee, no cambia nada. ${esc(m[2])}</p>
  ${campo('l1', 'Primera lectura', c.l1, 'Pega aquí la respuesta')}<p class="mut ch">${c.f1 ? `Pegada a las ${hora(c.f1)}.` : 'Después espera 5 minutos y repite el comando.'}</p>${campo('l2', 'Segunda lectura, 5 minutos después', c.l2, 'Pega aquí la nueva respuesta')}
  <button class="b p w" data-a="cabC" style="margin-top:12px">Comparar lecturas</button><div id="cres">${r}</div>`;
}
const limpPto = s => String(s || '').replace(/[^\w./-]/g, '').replace(/^-+/, '').slice(0, 40);
const msjCable = (t, k) => { const x = CAUSAS[k], c = cli(t), n = (c?.cont || c?.nom || '').split(' ')[0], sol = t.cab.sol === k; return `Hola${n ? ' ' + n : ''}, revisé la conexión. ${k === 'viejo' ? 'Por ahora' : sol ? 'El problema era que' : 'Todo apunta a que'} ${x.c}.${k === 'viejo' ? '' : sol ? ' Ya quedó resuelto.' : ' Lo voy a confirmar con una prueba.'}\n\nRecomendación: ${x.h}${D.conf.tec ? '\n\n' + D.conf.tec : ''}`; };
// Lo que la app anotó en el informe se puede retirar sin tocar lo que escribió la persona
const anotaInf = (t, k) => { const x = CAUSAS[k], a = [`${k === 'viejo' ? 'Revisión de cable y puerto' : 'Falla encontrada'}: ${x.c}.`, x.h], ag = (v, s) => (v || '').includes(s) ? v : [v?.trim(), s].filter(Boolean).join('\n'); t.hecho = ag(t.hecho, a[0]); t.recom = ag(t.recom, a[1]); t.cab.an = a; };
const quitaInf = t => { const a = t.cab.an; if (!a) return; const q = (v, s) => (v || '').split('\n').filter(l => l !== s).join('\n').trim(); t.hecho = q(t.hecho, a[0]); t.recom = q(t.recom, a[1]); delete t.cab.an; };

Object.assign(AA, {
  async cabS(b) { const t = actual(); quitaInf(t); const { eq, pt } = t.cab; t.cab = { r: {}, s: b.dataset.v, eq, pt }; await guardar('trabajos', t); pintar(1); $('.tabs').scrollIntoView(); },
  async cabR(b) { const t = actual(), q = b.dataset.q, v = b.dataset.v; if (t.cab.sol) { quitaInf(t); delete t.cab.sol; } if (t.cab.r[q] === v) delete t.cab.r[q]; else t.cab.r[q] = v; await guardar('trabajos', t); pintar(1); document.querySelector(`[data-q="${q}"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  async cabSi(b) { const t = actual(); quitaInf(t); t.cab.sol = b.dataset.v; anotaInf(t, b.dataset.v); if (await guardar('trabajos', t)) { pintar(1); aviso('Anotado en el informe.'); } },
  async cabNo() { const t = actual(); quitaInf(t); delete t.cab.sol; await guardar('trabajos', t); pintar(1); },
  async cabL() { const t = actual(); quitaInf(t); delete t.cab.sol; t.cab.lec = 1; await guardar('trabajos', t); pintar(1); $('.tabs').scrollIntoView(); },
  async cabV() { const t = actual(); quitaInf(t); delete t.cab.sol; delete t.cab.lec; await guardar('trabajos', t); pintar(1); $('.tabs').scrollIntoView(); },
  async cabE(b) { const t = actual(); t.cab.eq = b.dataset.v; await guardar('trabajos', t); pintar(1); },
  async cabC() { const t = actual(); await vaciar(); if (!t.cab.l1?.trim()) return aviso('Pega primero la respuesta del comando.'); quitaInf(t); delete t.cab.sol; delete t.cab.lp; await guardar('trabajos', t); pintar(1); document.querySelector('#cres')?.scrollIntoView({ block: 'start' }); },
  async cabMsj(b) { const text = msjCable(actual(), b.dataset.v); if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { await navigator.clipboard.writeText(text); aviso('Mensaje copiado. Pégalo en WhatsApp o correo.'); } }
});
document.addEventListener('input', e => { const k = e.target.dataset.lec; if (!k || k === 'lp') return; const t = actual(), v = e.target.value; if (!t?.cab) return; t.cab[k] = k === 'pt' ? v : v.slice(0, 60000); if (k === 'l1') t.cab.f1 = v.trim() ? Date.now() : 0; if (k === 'pt') $('#lcmd').innerHTML = cmdHtml(LEEP[t.cab.eq || 'c'][1](limpPto(v))); despues('trabajos', t); });
document.addEventListener('change', async e => {
  const d = e.target.dataset; if (d.lec === 'lp') { const t = actual(); quitaInf(t); delete t.cab.sol; t.cab.lp = e.target.value; await guardar('trabajos', t); pintar(1); }
  if (d.cab) { const t = actual(); ((t.cab.h ||= {})[d.cab] ||= {})[d.i] = e.target.checked ? 1 : 0; guardar('trabajos', t); }
});

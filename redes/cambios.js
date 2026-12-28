'use strict';
/* Revisar un cambio antes de aplicarlo y separar la red del cliente en grupos.
   La revisión busca errores conocidos en comandos de Cisco IOS y MikroTik; no ejecuta nada.
   Listas de control adaptadas de network-config-validation, cisco-ios-patterns y homelab-vlan-segmentation,
   ECC (MIT, (c) 2026 Affaan Mustafa, github.com/affaan-m/ECC). */

/* ---------- Lectura de comandos ---------- */
// Une líneas cortadas con \ y quita el nombre del equipo que queda al copiar desde la consola
function lineasCmd(txt) {
  const out = []; let ac = '', n0 = 0;
  String(txt || '').replace(/\r/g, '').split('\n').forEach((l, i) => {
    l = l.replace(/^\s*\[[^\]]+@[^\]]*\]\s*(?:<SAFE>\s*)?[^>]*>\s?/, '').replace(/^\s*[\w.-]+(?:\([\w-]+\))?#\s?(?=\S)/, '').replace(/^\s*[\w.-]+(?:\([\w-]+\))?[#>]\s*$/, '');
    if (!ac) n0 = i + 1;
    if (/\\\s*$/.test(l)) { ac += l.replace(/\\\s*$/, '') + ' '; return; }
    l = (ac + l).trim(); ac = ''; if (l) out.push({ n: n0, s: l.replace(/\s+/g, ' ') });
  });
  if (ac.trim()) out.push({ n: n0, s: ac.trim() });
  return out;
}
const TIFC = { gi: 'Gi', ge: 'Gi', fa: 'Fa', te: 'Te', et: 'Et', vl: 'Vlan', po: 'Po', lo: 'Lo', tu: 'Tu', se: 'Se', tw: 'Tw', fo: 'Fo', hu: 'Hu', di: 'Di' };
const ifc = s => { const r = String(s).trim().match(/^([a-z]+)[a-z-]*\s*([\d/.:]*)$/i); return r ? (TIFC[r[1].slice(0, 2).toLowerCase()] || r[1]) + r[2] : String(s).trim(); };
// "range Gi0/1 - 4, Gi0/7" se convierte en la lista de puertos
function ifcs(s) {
  const l = [];
  s.replace(/^range\s+/i, '').split(',').forEach(x => {
    const r = x.trim().match(/^([a-z-]+\s*(?:\d+\/)*)(\d+)\s*-\s*(\d+)$/i);
    if (r && +r[3] >= +r[2] && r[3] - r[2] < 100) for (let i = +r[2]; i <= +r[3]; i++) l.push(ifc(r[1] + i)); else l.push(ifc(x));
  });
  return l;
}
const vlans = s => { const o = new Set(); String(s).split(',').forEach(x => { const r = x.trim().match(/^(\d+)(?:-(\d+))?$/); if (r) for (let i = +r[1]; i <= Math.min(+(r[2] || r[1]), 4094); i++) o.add(i); }); return o; };
const largoC = s => { // abreviaturas habituales de Cisco
  s = s.replace(/^do\s+/i, '');
  if (/^no\s+/i.test(s)) return 'no ' + largoC(s.replace(/^no\s+/i, ''));
  s = s.replace(/^conf(?:i\w*)?\s+t\w*$/i, 'configure terminal').replace(/^int(?:e\w*)?\s+(?=\S)/i, 'interface ').replace(/^(?:shu\w*|sh)$/i, 'shutdown').replace(/^wr(?:i\w*)?(?:\s+m\w*)?$/i, 'write memory').replace(/^wr(?:i\w*)?\s+er\w*$/i, 'write erase').replace(/^copy\s+run\S*\s+st\S*$/i, 'copy running-config startup-config').replace(/^(?:rel|relo|reloa)(?=\s|$)/i, 'reload').replace(/^ip\s+add\w*/i, 'ip address');
  if (/^sw(?:i\w*)?\s/i.test(s)) s = s.replace(/^sw\w*/i, 'switchport').replace(/\str\w*/i, ' trunk').replace(/\sal\w*/i, ' allowed').replace(/\svl(?:an?)?(?=\s|$)/i, ' vlan').replace(/\sacc?\w*/i, ' access').replace(/\smo\w*/i, ' mode').replace(/\sna\w*/i, ' native');
  return s;
};
const CONC = /^(?:no |default )?(?:interface|vlan|line|router|ip|ipv6|switchport|shutdown|description|name|spanning-tree|access-list|permit|deny|remark|\d+ (?:permit|deny|remark)|username|enable|hostname|service|snmp-server|ntp|logging|banner|aaa|crypto|vtp|channel-group|channel-protocol|duplex|speed|mdix|power|storm-control|exit|end|configure|write|copy|reload|erase|format|delete|debug|undebug|clear|show|ping|transport|login|password|exec-timeout|access-class|privilege|network|encapsulation|standby|cdp|lldp|errdisable|udld|mls|qos|service-policy|class-map|policy-map|route-map|match|set|default-router|dns-server|lease|domain-name|archive|boot|clock|monitor|redundancy|default|version|current|building|passive-interface|neighbor|redistribute|router-id|bandwidth|mtu|negotiation|dot1x|authentication|mab|radius|tacacs|keepalive|key|state|media-type|load-interval|carrier-delay|auto|no|switch|stack|license|tunnel|dialer|ppp|pppoe|peer|zone|zone-member|object-group|object|track|event|alias|terminal|file|end)\b/i;
function leerCisco(txt) {
  const l = []; let ctx = '', ifs = [];
  for (const { n, s } of lineasCmd(txt)) {
    if (/^!/.test(s) || /^(?:building configuration|current configuration)/i.test(s)) continue;
    const c = largoC(s); let r;
    if ((r = c.match(/^interface\s+(.+)$/i))) { ctx = 'if'; ifs = ifcs(r[1]); l.push({ n, s, c, ctx: '', ifs, abre: 1 }); continue; }
    if ((r = c.match(/^(line|router|vlan|ip access-list|ip dhcp pool|policy-map|class-map|route-map)\s+(.+)$/i)) && !/^vlan\s+(?:internal|accounting|dot1q)/i.test(c)) { ctx = r[1].toLowerCase() + ' ' + r[2].toLowerCase(); ifs = []; l.push({ n, s, c, ctx: '', ifs, abre: 1 }); continue; }
    if (/^(?:exit|end)$/i.test(c)) { ctx = ''; ifs = []; continue; }
    if (/^(?:no )?(?:ip route|ip default-gateway|ip http|ip ssh|ip nat inside source|access-list|username|enable|hostname|service|snmp-server|ntp|logging|banner|aaa|crypto|vtp|write|copy|reload|no interface|no vlan|no router|spanning-tree (?:mode|vlan|extend))\b/i.test(c)) { ctx = ''; ifs = []; }
    l.push({ n, s, c, ctx, ifs, raro: !CONC.test(c) });
  }
  return l;
}
const VERBM = /^(?:add|set|remove|disable|enable|print|export|import|reset-configuration|reboot|shutdown|save|load|install|upgrade|download|move|comment|unset|edit|find|monitor|check-for-updates|cancel|run|fetch|ping|get|reset|release|renew|flush|reset-counters|reset-counters-all|make-static|sign|quit|undo|redo|password)$/;
function leerMk(txt) {
  const l = []; let ctx = '';
  for (const { n, s } of lineasCmd(txt)) {
    if (/^#/.test(s)) continue;
    for (const parte of s.split(/\s*;\s*(?=(?:[^"]*"[^"]*")*[^"]*$)/).filter(Boolean)) {
      const t = parte.match(/(?:[^\s"[]+|"[^"]*"|\[[^\]]*\])+/g) || []; let ruta = ctx, i = 0;
      if (parte[0] === '/') {
        const p = []; let fin = 0;
        for (; i < t.length && !fin; i++) { if (/=/.test(t[i])) break; for (const w of t[i].split('/').filter(Boolean)) { if (VERBM.test(w)) { fin = 1; p.v = w; } else if (!fin) p.push(w); } }
        ruta = p.join(' '); if (!p.v) { if (i >= t.length) ctx = ruta; l.push({ n, s: parte, ruta, v: '', a: {}, arg: '', abre: 1 }); continue; }
        l.push(mkCmd(n, parte, ruta, p.v, t.slice(i))); continue;
      }
      if (VERBM.test(t[0])) l.push(mkCmd(n, parte, ruta, t[0], t.slice(1))); else l.push({ n, s: parte, ruta, v: '', a: {}, arg: '', raro: 1 });
    }
  }
  return l;
}
function mkCmd(n, s, ruta, v, t) {
  const a = {}, pos = []; t.forEach(x => { const r = x.match(/^([\w.-]+)=(.*)$/); if (r && x[0] !== '[') a[r[1]] = r[2].replace(/^"|"$/g, ''); else pos.push(x); });
  return { n, s, ruta, v, a, arg: pos.join(' ') };
}

/* ---------- Direcciones ---------- */
const preM = m => { const n = ipn(m); if (n === null) return null; const b = n.toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? b.lastIndexOf('1') + 1 : null; };
// Estado de direcciones después del cambio: Map de "interfaz" a [{ip, pre}]
function dirs(eq, listas) {
  const M = new Map(), pon = (k, o, sec) => { if (!sec) M.set(k, []); if (!M.has(k)) M.set(k, []); if (!M.get(k).some(x => x.ip === o.ip)) M.get(k).push(o); };
  listas.forEach((l, nuevo) => l.forEach(x => {
    if (eq === 'c') {
      const r = x.c.match(/^ip address ([\d.]+) ([\d.]+)( secondary)?/i);
      if (r && x.ifs.length) { const p = preM(r[2]); if (ipn(r[1]) !== null && p !== null) x.ifs.forEach(k => pon(k, { ip: r[1], pre: p, n: nuevo ? x.n : 0 }, r[3])); }
      else if (/^no ip address\s*$/i.test(x.c)) x.ifs.forEach(k => M.delete(k));
      else if (x.abre && !nuevo) x.ifs.forEach(k => M.has(k) || M.set(k, []));
    } else if (x.ruta === 'ip address' && x.v === 'add' && x.a.address && x.a.interface && x.a.disabled !== 'yes') {
      const [ip, p] = x.a.address.split('/'); if (ipn(ip) !== null) pon(x.a.interface, { ip, pre: +(p ?? 32), n: nuevo ? x.n : 0 }, 1);
    }
  }));
  return M;
}
function choques(M) {
  const l = [...M].flatMap(([k, v]) => v.map(o => ({ k, ...o, s: subred(o.ip, o.pre) }))).filter(o => o.s), r = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]; if (a.k === b.k || !(a.n || b.n)) continue;
    if (a.ip === b.ip) r.push([b.n || a.n, `La dirección ${a.ip} queda en ${a.k} y en ${b.k}`, 'Dos interfaces no pueden tener la misma dirección: el equipo rechazará una o se perderá la conexión.']);
    else if (a.s.red <= b.s.fin && b.s.red <= a.s.fin) r.push([b.n || a.n, `Las redes de ${a.k} y ${b.k} se cruzan`, `${nip(a.s.red)}/${a.pre} y ${nip(b.s.red)}/${b.pre} comparten direcciones. Usa rangos distintos.`]);
  }
  return r;
}

/* ---------- Reglas: [expresión, nivel, qué pasa, qué hacer] ---------- */
const REGC = [
  [/^reload\b(?! (?:in|at|cancel))/i, 3, 'Reinicia el equipo', 'Se corta la red varios minutos. Quítalo del cambio y reinicia solo si hace falta, avisando antes.'],
  [/^(?:write erase|erase\b|format\b|delete\b)/i, 3, 'Borra la configuración o archivos del equipo', 'Quítalo. No se puede deshacer sin un respaldo guardado fuera del equipo.'],
  [/^default interface/i, 3, 'Deja la interfaz como de fábrica', 'Se pierden su dirección, VLAN y permisos. Respalda esa interfaz antes.'],
  [/^no interface/i, 3, 'Elimina una interfaz', 'Todo lo que pasa por ella deja de funcionar. Confirma que no se usa.'],
  [/^no vlan\s+\d/i, 3, 'Elimina una VLAN', 'Los puertos que la usan quedan sin conexión. Mira antes: show vlan brief'],
  [/^no router\b/i, 3, 'Elimina un protocolo de rutas', 'Se pueden perder las rutas a otras sedes.'],
  [/^no ip route 0\.0\.0\.0/i, 3, 'Quita la salida a internet', 'Escribe primero la ruta nueva y después quita la antigua.'],
  [/^no ip nat inside source/i, 3, 'Quita la traducción que da internet', 'Los equipos quedan sin internet hasta que agregues la nueva.'],
  [/^vtp (?:mode (?:server|client)|domain)/i, 3, 'VTP puede reemplazar las VLAN de todos los switches', 'Si no usas VTP a propósito, déjalo con: vtp mode transparent'],
  [/^aaa new-model/i, 3, 'Cambia cómo se entra al equipo', 'Crea antes un usuario con username y secret, y deja abierta otra sesión hasta comprobar que puedes entrar.'],
  [/^crypto key zeroize/i, 3, 'Borra las llaves de SSH', 'Pierdes la entrada por SSH. Hazlo solo por consola.'],
  [/^boot system/i, 3, 'Cambia el sistema con que arranca', 'Si el archivo no existe, el equipo no parte. Confirma con: dir flash:'],
  [/^debug all/i, 3, 'Puede congelar el equipo', 'Quítalo. Usa un debug específico o show logging.'],
  [/^(?:no spanning-tree(?: vlan.*)?$|spanning-tree bpdufilter enable)/i, 3, 'Quita la protección contra bucles', 'Un cable mal puesto puede botar toda la red. No lo apliques sin una razón clara.'],
  [/^snmp-server community (?:public|private)\b/i, 2, 'SNMP con el nombre de fábrica', 'Cualquiera en la red puede leer datos del equipo. Usa SNMPv3 o quítalo.'],
  [/^enable password/i, 2, 'Clave de administrador poco protegida', 'Usa enable secret en vez de enable password.'],
  [/^username \S+ (?:privilege \d+ )?password/i, 2, 'Clave de usuario poco protegida', 'Usa secret en vez de password.'],
  [/^ip ssh version 1/i, 2, 'SSH antiguo e inseguro', 'Usa ip ssh version 2.'],
  [/^ip http server/i, 2, 'Activa la página de administración sin cifrar', 'Usa ip http secure-server, o déjala apagada.'],
  [/^exec-timeout 0(?: 0)?$/i, 2, 'La sesión nunca se cierra', 'Deja un límite, por ejemplo: exec-timeout 10 0'],
  [/^(?:duplex (?:full|half)|speed (?:10|100|1000))$/i, 2, 'Fija la velocidad o el dúplex', 'La otra punta debe quedar igual, o el enlace se pondrá lento. Lo normal es dejar ambas en auto.'],
  [/^switchport trunk native vlan/i, 2, 'Cambia la VLAN nativa del troncal', 'Debe ser la misma en las dos puntas.'],
  [/^channel-group/i, 2, 'Agrupa puertos', 'Configura las dos puntas antes de conectar el segundo cable, para no crear un bucle.'],
  [/^(?:write memory|copy running-config startup-config)/i, 2, 'Guarda antes de probar', 'Quítalo de aquí. Si algo sale mal, reiniciar ya no te devuelve al estado anterior.']
];
const enmascara = s => s.replace(/\b((?:password|secret|passphrase|key-string|pre-shared-key|wpa2?-pre-shared-key|community)(?:\s+[057-9])?(?:=|\s+))("[^"]*"|\S+)/gi, (x, a, b) => /^(?:public|private)$/i.test(b) ? x : a + '****');

function revisarCisco(l, cfg, adm) {
  const h = [], pon = (x, niv, t, q) => h.push({ n: x.n, s: enmascara(x.s), niv, t, q });
  const toca = x => adm && x.ifs.some(k => k === ifc(adm) || (M0.get(k) || []).some(o => o.ip === adm));
  const M0 = dirs('c', [cfg]), hay = cfg.length > 0;
  const aclDe = L => { const o = new Map(); L.forEach(x => { const q = x.ctx.match(/^ip access-list (?:standard|extended) (\S+)/); let r = x.c.match(/^access-list (\S+) (permit|deny)/i) || q && [0, q[1], (x.c.match(/^(?:\d+ )?(permit|deny)/i) || [])[1]]; if (r?.[2]) { const k = r[1].toLowerCase(); o.set(k, [...(o.get(k) || []), r[2].toLowerCase()]); } else if ((r = x.c.match(/^ip access-list (?:standard|extended) (\S+)/i))) o.has(r[1].toLowerCase()) || o.set(r[1].toLowerCase(), []); }); return o; };
  const A1 = aclDe(l), A0 = aclDe(cfg);
  const permAct = k => { const x = cfg.filter(y => y.ifs.includes(k)); if (!x.length) return null; const s = new Set(); let v = 0; x.forEach(y => { const r = y.c.match(/^switchport trunk allowed vlan (?:(add) )?([\d,-]+)$/i); if (r) { v = 1; vlans(r[2]).forEach(i => s.add(i)); } }); return v ? s : 'todas'; };
  for (const x of l) {
    if (x.raro) continue; const c = x.c; let r;
    for (const [re, niv, t, q] of REGC) if (re.test(c)) pon(x, niv, t, q);
    if (/^shutdown$/i.test(c) && x.ctx === 'if') pon(x, toca(x) ? 3 : 2, toca(x) ? 'Apaga la interfaz por donde estás conectado' : `Apaga ${x.ifs.slice(0, 3).join(', ')}${x.ifs.length > 3 ? ` y ${x.ifs.length - 3} más` : ''}`, toca(x) ? 'Te quedarás afuera. Hazlo por consola o desde otra interfaz.' : 'Confirma qué hay conectado ahí antes de apagar.');
    if (/^(?:no )?ip address\b/i.test(c) && x.ctx === 'if' && toca(x) && !/secondary/i.test(c)) pon(x, 3, 'Cambia la dirección con que entras al equipo', 'Perderás la sesión al instante. Ten a mano la dirección nueva y la red de seguridad de más abajo.');
    if ((r = c.match(/^switchport trunk allowed vlan ([\d,-]+)$/i))) {
      const nv = vlans(r[1]), pierde = x.ifs.map(k => [k, permAct(k)]).filter(([, a]) => a instanceof Set).map(([k, a]) => [k, [...a].filter(v => !nv.has(v))]).filter(y => y[1].length);
      if (pierde.length) pon(x, 3, `${pierde[0][0]} pierde ${pierde[0][1].length === 1 ? 'la VLAN' : 'las VLAN'} ${pierde[0][1].slice(0, 8).join(', ')}`, `Este comando reemplaza la lista completa. Para agregar sin borrar: switchport trunk allowed vlan add ${r[1]}`);
      else if (!x.ifs.some(k => permAct(k) instanceof Set)) pon(x, 3, 'Reemplaza la lista completa de VLAN del troncal', `Las que no estén escritas dejan de pasar. Para agregar sin borrar: switchport trunk allowed vlan add ${r[1]}`);
    }
    if (/^switchport (?:access vlan|mode)/i.test(c) && toca(x)) pon(x, 3, 'Cambia el puerto por donde estás conectado', 'Puedes perder la sesión. Hazlo por consola o desde otro puerto.');
    if (/^line vty/.test(x.ctx)) {
      if (/^transport input (?:.*\btelnet\b|all)/i.test(c)) pon(x, 2, 'Permite entrar por Telnet', 'La clave viaja sin cifrar. Usa: transport input ssh');
      if (/^transport input none/i.test(c)) pon(x, 3, 'Cierra toda entrada remota', 'Solo podrás entrar por consola.');
      if (/^no login$/i.test(c)) pon(x, 3, 'Deja entrar sin clave', 'Usa: login local');
    }
    if ((r = c.match(/^ip access-group (\S+) (in|out)/i) || c.match(/^access-class (\S+) (in|out)/i))) {
      const k = r[1].toLowerCase(), e = [...(A0.get(k) || []), ...(A1.get(k) || [])], ex = A0.has(k) || A1.has(k);
      if (!ex) pon(x, hay ? 3 : 2, `La lista ${r[1]} no aparece`, hay ? 'No está en la configuración actual ni en el cambio. Créala antes de aplicarla.' : 'Pega la configuración actual para comprobarlo, o mira: show ip access-lists');
      else if (e.length && !e.includes('permit')) pon(x, 3, `La lista ${r[1]} bloquea todo`, 'Solo tiene reglas deny, y al final Cisco agrega otra que niega el resto. Falta al menos un permit.');
      if (/^access-class/i.test(c)) pon(x, 2, 'Limita quién puede entrar al equipo', 'Confirma que tu propia dirección esté permitida antes de aplicarlo.');
    }
    const en = /^ip access-list/.test(x.ctx) || /^access-list/i.test(c);
    if (en && /\s(?!255\.255\.255\.255)255\.\d+\.\d+\.\d+(?:\s|$)/.test(c)) { const m = c.match(/\s(255\.\d+\.\d+\.\d+)(?:\s|$)/)[1], p = preM(m); pon(x, 3, 'Usa máscara normal en vez de wildcard', p === null ? 'Las listas de Cisco usan la máscara invertida.' : `Las listas de Cisco usan la máscara invertida. Escribe ${nip(2 ** (32 - p) - 1)} en vez de ${m}.`); }
    if (/^no (?:access-list|ip access-list)/i.test(c)) pon(x, 3, 'Elimina una lista de acceso completa', 'Si está aplicada en una interfaz, cambia lo que se permite. Quita primero su access-group.');
  }
  choques(dirs('c', [cfg, l])).forEach(([n, t, q]) => { const x = l.find(y => y.n === n); if (x) pon(x, 3, t, q); });
  return h;
}
const FILT = ['in-interface', 'in-interface-list', 'src-address', 'src-address-list', 'dst-address', 'dst-address-list', 'dst-port', 'src-port', 'port', 'protocol', 'connection-state', 'connection-nat-state', 'connection-type', 'src-mac-address', 'layer7-protocol', 'out-interface', 'out-interface-list', 'ipsec-policy', 'packet-mark', 'connection-mark', 'content', 'limit', 'connection-limit', 'time', 'tcp-flags', 'dst-limit', 'psd'];
const PADM = /(?:^|,)(?:21|22|23|80|443|8291|8728|8729)(?:,|$)/;
function revisarMk(l, cfg, adm) {
  const h = [], pon = (x, niv, t, q) => h.push({ n: x.n, s: enmascara(x.s), niv, t, q }), corte = {}, ult = l.filter(x => x.v).at(-1);
  const M0 = dirs('m', [cfg]), admIf = ipn(adm) !== null ? [...M0].find(([, v]) => v.some(o => o.ip === adm))?.[0] : adm;
  for (const x of l) {
    if (x.raro || !x.v) continue; const { ruta: p, v, a, s } = x, quita = v === 'remove' || v === 'disable' || a.disabled === 'yes' && v === 'set';
    const todoF = /\[\s*(?:\/?[\w\s/-]*\s)?find\s*\]/.test(s);
    if (v === 'reset-configuration') pon(x, 3, 'Deja el equipo como de fábrica', 'Se borra toda la configuración. Quítalo del cambio.');
    if (p === 'system' && /^(?:reboot|shutdown)$/.test(v)) pon(x, 3, v === 'reboot' ? 'Reinicia el equipo' : 'Apaga el equipo', 'Se corta la red. Hazlo aparte, avisando antes.');
    if (/^system (?:package|routerboard)/.test(p) && /^(?:install|upgrade|download)$/.test(v)) pon(x, 3, 'Actualiza el sistema', 'Reinicia el equipo y puede cambiar funciones. Hazlo aparte y con respaldo.');
    if (/^system backup/.test(p) && v === 'load') pon(x, 3, 'Carga un respaldo completo', 'Reemplaza todo y reinicia el equipo.');
    if (v === 'import' || p === 'tool' && v === 'fetch' || p === 'tool fetch' || /\/tool\/?\s*fetch/.test(s)) pon(x, 3, 'Trae o ejecuta un archivo externo', 'No se puede revisar aquí lo que hace. Abre el archivo y revisa su contenido primero.');
    if (todoF && /^(?:remove|disable|set|enable)$/.test(v)) pon(x, 3, `Afecta a todas las entradas de ${p}`, 'Ese find no tiene filtro. Indica cuál, por ejemplo: [find name="…"]');
    else if (quita) {
      const n3 = /^(?:interface(?: (?!list|bridge vlan).*)?|ip address|ip route|ip dhcp-client|ip dhcp-server(?: network)?|user|ip firewall nat|ip pool)$/;
      if (n3.test(p)) pon(x, 3, { 'ip address': 'Quita una dirección del equipo', 'ip route': 'Quita una ruta', user: 'Quita o bloquea un usuario', 'ip firewall nat': 'Quita una regla que da internet o abre puertos', 'ip dhcp-client': 'Puede dejar sin internet', 'ip dhcp-server': 'Los equipos dejarán de recibir dirección', 'ip dhcp-server network': 'Los equipos dejarán de recibir dirección', 'ip pool': 'Los equipos dejarán de recibir dirección' }[p] || 'Quita o apaga una interfaz', { user: 'Confirma que te queda otro usuario con permiso total.' }[p] || 'Confirma con print cuál es y qué depende de ella.');
      else if (p === 'ip firewall filter') pon(x, 2, 'Quita una regla de protección', 'Mira primero qué hace esa regla con print.');
      else if (p === 'ip service' && /winbox|ssh/.test(x.arg)) pon(x, 2, 'Cierra una entrada al equipo', 'Confirma que puedes entrar por otra vía antes de cerrarla.');
      if (v === 'remove' && /^\d+(?:,\d+)*$/.test(x.arg)) pon(x, 2, 'Borra por número', 'Los números cambian cada vez que se lista. Usa [find …] con un nombre o comentario.');
    }
    if (p === 'ip firewall filter' && v === 'add' && a.disabled !== 'yes') {
      const ch = a.chain, f = FILT.some(k => a[k] !== undefined), ac = a.action || 'accept';
      if (corte[ch] && a['place-before'] === undefined) pon(x, 2, 'Esta regla no se alcanza', `Queda después de la línea ${corte[ch]}, que ya bloquea todo. Muévela antes.`);
      if (/^(?:drop|reject)$/.test(ac) && !f) {
        const previo = l.some(y => y.n < x.n && y.ruta === p && y.a.chain === ch && (y.a.action || 'accept') === 'accept' && (ch !== 'input' || ['src-address', 'src-address-list', 'in-interface', 'in-interface-list'].some(k => y.a[k])));
        if (ch === 'input') pon(x, previo ? 2 : 3, previo ? 'Bloquea toda entrada que no esté permitida antes' : 'Te deja afuera del equipo', previo ? 'Comprueba que las reglas anteriores incluyan tu dirección.' : 'Bloquea toda entrada sin permitir antes la tuya. Agrega primero una regla que acepte tu red.');
        if (ch === 'forward') pon(x, previo ? 2 : 3, previo ? 'Bloquea todo lo que no esté permitido antes' : 'Corta internet a toda la red', previo ? 'Prueba internet, impresoras y cajas después de aplicarla.' : 'No hay reglas previas que permitan el tráfico. Agrégalas antes de esta.');
        corte[ch] = x.n;
      }
      if (ac === 'accept' && ch === 'input' && a.protocol !== 'icmp' && !['src-address', 'src-address-list', 'in-interface', 'in-interface-list', 'connection-state'].some(k => a[k] !== undefined) && (!a['dst-port'] || PADM.test(a['dst-port']))) pon(x, 3, 'Deja entrar al equipo desde internet', 'Limítala a tu red con src-address o in-interface-list=LAN.');
    }
    if (p === 'ip firewall nat' && v === 'add' && a.action === 'dst-nat') {
      const pu = a['dst-port'] || '', d = /(?:^|,)(?:3389|445|23|139|5900)(?:,|$)/.test(pu);
      if (!a['src-address'] && !a['src-address-list']) pon(x, d ? 3 : 2, `Abre ${pu ? 'el puerto ' + pu : 'un equipo completo'} hacia internet`, d ? 'Es de los más atacados. Usa una VPN en vez de abrirlo.' : 'Si se puede, limita desde qué direcciones se usa, o reemplázalo por una VPN.');
    }
    if (p === 'ip service' && (v === 'enable' && /telnet|ftp|www(?!-ssl)|api(?!-ssl)/.test(x.arg) || v === 'set' && a.disabled === 'no' && /telnet|ftp|www(?!-ssl)|api(?!-ssl)/.test(x.arg))) pon(x, 2, 'Activa una entrada sin cifrar', 'La clave se puede leer en la red. Usa Winbox o SSH.');
    if (p === 'ip dns' && a['allow-remote-requests'] === 'yes') pon(x, 2, 'El router responde consultas DNS', 'Confirma que el puerto 53 esté bloqueado desde internet, o lo usarán para atacar a otros.');
    if (p === 'snmp community' && (a.name === 'public' || /public/.test(s))) pon(x, 2, 'SNMP con el nombre de fábrica', 'Cambia el nombre y limita desde dónde se consulta.');
    if (/^interface bridge$/.test(p) && a['vlan-filtering'] === 'yes') pon(x, x === ult ? 2 : 3, 'Activa la separación por VLAN', x === ult ? 'Es el paso que puede cortar la conexión. Está bien al final: aplícalo en Safe Mode.' : 'Debe ser el último comando, cuando los puertos ya estén listos. Si no, puedes quedar afuera.');
    if (admIf && p === 'interface bridge port' && /^(?:set|add|remove)$/.test(v) && (a.interface === admIf || new RegExp(`interface="?${admIf.replace(/[^\w-]/g, '.')}"?[\\]\\s]`).test(s))) pon(x, 3, 'Cambia el puerto por donde estás conectado', 'Puedes perder la sesión. Conéctate por otro puerto o usa Safe Mode.');
    if (a.password !== undefined && p === 'user' && a.password.length < 10) pon(x, 2, 'Clave de administrador corta', 'Usa una frase de al menos 12 caracteres.');
  }
  choques(dirs('m', [cfg, l])).forEach(([n, t, q]) => { const x = l.find(y => y.n === n && y.ruta === 'ip address'); if (x) pon(x, 3, t, q); });
  return h;
}
function revisarCambio(eq, cmd, cfg, adm) {
  const f = eq === 'm' ? leerMk : leerCisco, l = f(cmd), c = f(cfg || ''), ad = String(adm || '').trim();
  const h = (eq === 'm' ? revisarMk : revisarCisco)(l, c, ad), v = new Set();
  const u = h.filter(x => { const k = x.n + x.t; return !v.has(k) && v.add(k); }).sort((a, b) => b.niv - a.niv || a.n - b.n), mk = lineasCmd(cmd).filter(x => x.s[0] === '/').length;
  return { l: l.length, raras: l.filter(x => x.raro), h: u, niv: u[0]?.niv || 0, otro: eq === 'c' && mk > 1 ? 'm' : eq === 'm' && l.length > 1 && l.every(x => x.raro) ? 'c' : '' };
}

/* ---------- Pantalla: revisar un cambio ---------- */
const CFGS = {}; // la configuración actual puede traer claves: solo vive en memoria y no se guarda
const EQC = { c: 'Cisco', m: 'MikroTik', o: 'Otro, por menú' };
const PLANC = {
  c: [['Guarda la configuración que funciona hoy', 'copy running-config startup-config'], ['Deja una copia aparte', 'copy running-config flash:antes.cfg'], ['Activa la red de seguridad: si pierdes la conexión, el equipo se reinicia solo en 10 minutos y vuelve a como estaba', 'reload in 10'], ['Pega el cambio por partes y revisa que no aparezcan errores'], ['Prueba internet, impresoras, cámaras y cajas'], ['Todo bien: cancela el reinicio', 'reload cancel'], ['Recién ahora guarda el cambio', 'copy running-config startup-config']],
  m: [['Respalda en el equipo y descarga los dos archivos', '/export file=antes\n/system backup save name=antes'], ['Activa Safe Mode: tecla Ctrl + X en la terminal o el botón de Winbox. Si pierdes la conexión, el equipo deshace el cambio solo'], ['Pega el cambio por partes y revisa que no aparezcan errores'], ['Prueba internet, impresoras, cámaras y cajas'], ['Todo bien: sal de Safe Mode con Ctrl + X para que el cambio quede'], ['Si algo falla después, vuelve al respaldo. El equipo se reinicia', '/system backup load name=antes']],
  o: [['Descarga el respaldo desde el menú del equipo, normalmente en Sistema o Administración'], ['Saca una foto a las pantallas que vas a cambiar'], ['Conéctate por cable, no por WiFi'], ['Ten a mano la dirección y la clave del equipo, y ubica el botón de reinicio'], ['Haz un cambio a la vez y prueba antes de seguir'], ['Prueba internet, impresoras, cámaras y cajas'], ['Si algo falla, restaura el respaldo']]
};
const cmds = s => s.split('\n').map(cmdHtml).join('');
const listaP = (l, k, h) => l.map((x, i) => `<div class="paso"><label><input type="checkbox" data-ch="${k}" data-i="${i}"${h?.[i] ? ' checked' : ''}><span>${esc(x[0])}</span></label></div>${x[1] ? cmds(x[1]) : ''}`).join('');
const VERC = [['ver0', 'Sin errores conocidos', 'No encontré nada de la lista de errores comunes. Igual sigue los pasos: la app no conoce toda la red.'], ['ver0', 'Sin errores conocidos', ''], ['ver2', 'Se puede, con cuidado', 'Revisa cada punto antes de pegar los comandos.'], ['ver3', 'No lo apliques todavía', 'Corrige lo marcado como grave y vuelve a revisar.']];
function resCambio(t) {
  const c = t.cam, r = revisarCambio(c.eq, c.cmd, CFGS[t.id], c.adm), v = VERC[r.niv];
  if (r.otro) return `<p class="nota r">Esto parece de ${EQC[r.otro]}. Cambia el equipo arriba y revisa otra vez.</p>`;
  const g = r.h.filter(x => x.niv === 3).length;
  return `<section class="cres" aria-live="polite"><p class="ctop">${r.l} ${r.l === 1 ? 'comando leído' : 'comandos leídos'}${r.h.length ? ` · ${g} ${g === 1 ? 'grave' : 'graves'} y ${r.h.length - g} por revisar` : ''}</p><p class="ctit ${v[0]}">${v[1]}</p><p style="margin-top:6px">${v[2]}</p></section>
  ${r.h.map(x => `<div class="hal"><b class="n${x.niv}">${x.niv === 3 ? 'Grave' : 'Revisar'}, línea ${x.n}: ${esc(x.t)}</b><p class="lin"><code>${esc(x.s.slice(0, 220))}</code></p><p>${esc(x.q)}</p></div>`).join('')}
  ${r.raras.length ? `<p class="nota"><b>${r.raras.length === 1 ? 'Una línea que no conozco' : r.raras.length + ' líneas que no conozco'}, sin revisar:</b> ${r.raras.slice(0, 6).map(x => `${x.n}: ${esc(enmascara(x.s).slice(0, 60))}`).join('; ')}${r.raras.length > 6 ? '…' : ''}</p>` : ''}
  ${!CFGS[t.id] ? '<p class="mut ch">Con la configuración actual pegada también compruebo direcciones repetidas, redes que se cruzan y qué VLAN se perderían.</p>' : ''}`;
}
function tCam(t) {
  const c = t.cam ||= {}, eq = c.eq || 'c'; c.eq = eq;
  const campo = (id, tit, v, ay, al) => `<label for="${id}">${tit}</label><textarea id="${id}" data-cam="${id}" class="cons" style="min-height:${al}px" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${ay}">${esc(v)}</textarea>`;
  return `<label for="cobj">¿Qué quieres lograr?</label><input id="cobj" data-cam="obj" value="${esc(c.obj)}" placeholder="Crear una red para visitas" autocomplete="off">
  <label>Equipo que vas a cambiar</label><div class="so">${Object.entries(EQC).map(([k, x]) => `<button class="b" data-a="camE" data-v="${k}" aria-pressed="${eq === k}">${x}</button>`).join('')}</div>
  ${eq === 'o' ? '' : `${campo('cmd', 'Comandos que vas a pegar', c.cmd, eq === 'c' ? 'interface GigabitEthernet0/1&#10; switchport trunk allowed vlan 20' : '/ip firewall filter&#10;add chain=input action=drop', 170)}
  <label for="cadm">¿Por dónde estás conectado? (opcional)</label><input id="cadm" data-cam="adm" value="${esc(c.adm)}" placeholder="${eq === 'c' ? 'Gi0/24 o la IP del equipo' : 'ether2 o la IP del equipo'}" autocapitalize="off" autocomplete="off" spellcheck="false"><p class="mut ch">Sirve para avisarte si el cambio te deja afuera.</p>
  <details class="nota"${CFGS[t.id] ? ' open' : ''}><summary><b>Agregar la configuración actual</b></summary><p class="mut ch">Opcional. Hace la revisión más completa. No se guarda en la app ni sale de este equipo.</p>${cmdHtml(eq === 'c' ? 'show running-config' : '/export')}${campo('cfg', 'Configuración actual', CFGS[t.id], 'Pega aquí la respuesta', 110)}</details>
  <button class="b p w grande" data-a="camR" style="margin-top:12px">Revisar el cambio</button><div id="camres">${c.rev && c.cmd?.trim() ? resCambio(t) : ''}</div>`}
  <h2>Hazlo en este orden</h2>${listaP(PLANC[eq], 'cam', c.h)}
  ${eq === 'c' ? '<p class="mut ch">El reinicio de seguridad corta la red unos minutos si no lo cancelas a tiempo.</p>' : ''}
  <button class="b w" data-a="camA" style="margin-top:18px">Avisar al cliente antes de empezar</button>
  ${c.an ? '<p class="nota"><b>Quedó en el informe.</b></p><button class="b w" data-a="camN">Quitar del informe</button>' : '<button class="b w" data-a="camI" style="margin-top:10px">Cambio aplicado y probado</button>'}`;
}

/* ---------- Separar la red ---------- */
const GRUPOS = {
  vis: { id: 40, t: 'Visitas', c: 'visitas', d: 'WiFi de clientes y visitas', p: 'Solo internet', q: 'Las visitas navegan, pero no ven tus equipos.' },
  cam: { id: 20, t: 'Cámaras y TV', c: 'camaras', d: 'Cámaras, grabador, televisores, alarmas', p: 'Trabajo puede verlas; ellas no entran a Trabajo', q: 'Si alguien entra por una cámara, no llega a los computadores.' },
  caj: { id: 30, t: 'Cajas y pagos', c: 'cajas', d: 'Cajas, máquinas de pago', p: 'Solo internet y lo que autorices', q: 'Los pagos quedan aparte del resto de la red.' },
  tel: { id: 50, t: 'Teléfonos IP', c: 'telefonos', d: 'Teléfonos y central', p: 'Solo internet', q: 'Las llamadas no compiten con el resto y quedan aisladas.' }
};
const EQS = { m: 'MikroTik', c: 'Switch Cisco', u: 'UniFi u Omada', s: 'Router básico' };
const redTxt = (r, p) => nip(r) + '/' + p;
const redAct = t => t.sep.act ?? (cli(t)?.redes.find(r => rango(r.ip || ''))?.ip || t.diag?.red || '192.168.1.0/24');
// Plan de direcciones: el tercer número es la VLAN; si choca con una red que ya existe, usa 10.10.x
function planRed(t) {
  const s = t.sep, usadas = [redAct(t), ...(cli(t)?.redes || []).map(r => r.ip)].map(x => rango(x || '')).filter(Boolean);
  return Object.keys(GRUPOS).filter(k => s.g?.[k]).map(k => {
    const g = GRUPOS[k], n = Math.max(0, Math.min(+(s.n?.[k]) || 0, 5000)), pre = n > 450 ? 22 : n > 200 ? 23 : 24;
    let r = null; for (const b of ['192.168.', '10.10.', '172.20.']) { const x = subred(b + g.id + '.0', pre); if (!usadas.some(u => x.red <= u[1] && u[0] <= x.fin)) { r = x; break; } }
    if (!r) return null; usadas.push([r.red, r.fin]);
    return { k, ...g, n, pre, red: r.red, gw: nip(r.pri), ini: nip(r.red + 20), fin: nip(r.fin - 5), net: redTxt(r.red, pre), masc: r.masc, if: 'vlan' + g.id };
  }).filter(Boolean);
}
const nomIf = (s, d) => String(s ?? '').replace(/[^\w./-]/g, '').slice(0, 40) || d;
const lisIf = s => [...new Set(String(s || '').split(/[\s,;]+/).map(x => nomIf(x, '')).filter(Boolean))];
const redOk = x => /\/\d+$/.test(String(x || '').trim()) && !!rango(x);
function faltaSep(t) {
  const s = t.sep, l = planRed(t), v = {}; let e = '';
  if (!redOk(redAct(t))) return 'Escribe la red actual completa, por ejemplo 192.168.1.0/24.';
  if (!l.length) return 'Elige al menos un grupo para separar.';
  if (!['m', 'c'].includes(s.eq)) return '';
  const tr = lisIf(s.tr), wan = nomIf(s.wan, 'ether1');
  l.forEach(g => lisIf(s.p?.[g.k]).forEach(p => { if (v[p]) e ||= `El puerto ${p} está en ${v[p]} y en ${g.t}. Déjalo en uno solo.`; v[p] = g.t; if (tr.includes(p)) e ||= `El puerto ${p} no puede ser de ${g.t} y también ir al switch o antena.`; if (s.eq === 'm' && p === wan) e ||= `El puerto ${p} es el de internet. Elige otro para ${g.t}.`; }));
  if (s.eq === 'm' && tr.includes(wan)) e ||= `El puerto ${wan} es el de internet, no puede ir al switch o antena.`;
  if (!e && !tr.length && !Object.keys(v).length) e = 'Indica al menos un puerto: el de un grupo o el que va al switch o antena WiFi.';
  if (!e && s.g.caj && s.srv && (ipn(s.srv) === null || fuera(s.srv, redAct(t)))) e = 'La dirección del servidor de las cajas debe ser de la red actual.';
  return e;
}
function cmdSep(t) {
  const s = t.sep, l = planRed(t), tr = lisIf(s.tr);
  if (s.eq === 'm') {
    const br = nomIf(s.br, 'bridge'), wan = nomIf(s.wan, 'ether1'), o = [], b = (r, ...x) => { x = x.filter(Boolean); if (x.length) o.push(r, ...x); };
    b('/interface vlan', ...l.map(g => `add name=${g.if} vlan-id=${g.id} interface=${br} comment="${g.t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}"`));
    b('/ip address', ...l.map(g => `add address=${g.gw}/${g.pre} interface=${g.if}`));
    b('/ip pool', ...l.map(g => `add name=pool-${g.c} ranges=${g.ini}-${g.fin}`));
    b('/ip dhcp-server', ...l.map(g => `add name=dhcp-${g.c} interface=${g.if} address-pool=pool-${g.c} disabled=no`));
    b('/ip dhcp-server network', ...l.map(g => `add address=${g.net} gateway=${g.gw} dns-server=1.1.1.1,8.8.8.8`));
    b('/interface list', 'add name=SEPARADAS');
    b('/interface list member', ...l.map(g => `add list=SEPARADAS interface=${g.if}`));
    b('/ip firewall filter',
      'add chain=forward action=accept connection-state=established,related comment="Respuestas permitidas"',
      s.g.caj && s.srv && `add chain=forward action=accept in-interface=vlan30 dst-address=${s.srv.trim()} comment="Cajas a su servidor"`,
      s.g.cam && s.net === 'n' && 'add chain=forward action=drop in-interface=vlan20 comment="Camaras sin internet"',
      `add chain=forward action=drop in-interface-list=SEPARADAS out-interface=!${wan} comment="Grupos separados: solo internet"`,
      'add chain=input action=accept protocol=udp dst-port=67 in-interface-list=SEPARADAS comment="Entregar direcciones"',
      'add chain=input action=drop in-interface-list=SEPARADAS comment="No administrar el router desde grupos"');
    b('/interface bridge port', ...l.flatMap(g => lisIf(s.p?.[g.k]).map(p => `set [find interface=${p}] pvid=${g.id} frame-types=admit-only-untagged-and-priority-tagged`)));
    b('/interface bridge vlan', ...l.map(g => { const u = lisIf(s.p?.[g.k]); return `add bridge=${br} vlan-ids=${g.id} tagged=${[br, ...tr].join(',')}${u.length ? ' untagged=' + u.join(',') : ''}`; }));
    b('/interface bridge', `set [find name=${br}] vlan-filtering=yes`);
    return o.join('\n');
  }
  if (s.eq === 'c') {
    const o = ['configure terminal']; l.forEach(g => o.push(`vlan ${g.id}`, ` name ${g.c.toUpperCase()}`));
    l.forEach(g => lisIf(s.p?.[g.k]).forEach(p => o.push(`interface ${p}`, ` description ${g.c.toUpperCase()}`, ' switchport mode access', ` switchport access vlan ${g.id}`, ' spanning-tree portfast')));
    tr.forEach(p => o.push(`interface ${p}`, ` switchport trunk allowed vlan add ${l.map(g => g.id).sort((a, b) => a - b).join(',')}`)); o.push('end');
    return o.join('\n');
  }
  return '';
}
function pasosSep(t) {
  const s = t.sep, l = planRed(t), vis = l.find(g => g.k === 'vis') || l[0], p = [];
  if (s.eq === 'm') p.push(['Confirma los nombres de puertos y del bridge', '/interface bridge port print'], ['Aplica el cambio con los pasos de "Revisar cambio", en Safe Mode']);
  if (s.eq === 'c') p.push(['Confirma que los puertos al router y a la antena ya sean troncales', 'show interfaces trunk'], ['Aplica el cambio con los pasos de "Revisar cambio"'], ['En el router, crea las redes de la tabla y bloquea el paso entre ellas. El switch separa los puertos, pero no entrega direcciones ni filtra']);
  if (s.eq === 'u') p.push(...l.map(g => [`Crea la red ${g.t}: VLAN ${g.id}, puerta de enlace ${g.gw}/${g.pre}, DHCP activado`]), [`Aísla cada red nueva: bloquea su paso a ${redAct(t)} y a las demás redes, y permite internet`], ['Asigna cada puerto del switch a su red']);
  if (s.eq === 's') p.push(['Activa la red de invitados del router, con clave propia'], ['Marca la opción de aislar invitados o de no permitir acceso a la red local'], ['Conecta ahí a las visitas y lo que solo necesite internet']);
  if (s.eq !== 's' && l.some(g => g.k === 'vis')) p.push([`En la antena WiFi, crea la red de visitas con clave propia y asígnala a la VLAN 40`]);
  if (s.eq !== 's') p.push([`Mueve un solo grupo primero: ${vis?.t || 'Visitas'}. Si funciona, sigue con los demás`]);
  p.push([`Prueba 1: desde ${s.eq === 's' ? 'invitados' : vis?.t || 'un grupo'}, abre una página web. Debe cargar`], [`Prueba 2: desde ahí, intenta llegar a un equipo de Trabajo. No debe responder${s.eq === 'm' ? '. Si responde, mueve las reglas nuevas al comienzo del firewall' : ''}`, 'ping ' + nip((rango(redAct(t)) || [ipn('192.168.1.0')])[0] + 1)]);
  if (s.g?.cam && s.eq !== 's') p.push([`Prueba 3: desde Trabajo, abre las cámaras${s.net === 'n' ? '' : ' y míralas también desde el celular'}`]);
  if (s.g?.caj && s.eq !== 's') p.push(['Prueba 4: haz una venta y un pago de prueba en cada caja']);
  return p;
}
const dibSep = l => {
  const g = [{ t: 'Trabajo', x: 1 }, ...l], w = 340 / g.length, cx = i => 10 + w * i + w / 2;
  return `<svg class="dcab dsep" viewBox="0 0 360 168" role="img" aria-label="Internet y router arriba; abajo, ${g.map(x => x.t).join(', ')}, separados por muros"><path d="M180 14v18"/><rect x="132" y="32" width="96" height="28" rx="5"/><text x="180" y="51">Router</text>
  <path d="M${cx(0)} 78H${cx(g.length - 1)}M180 60v18${g.map((x, i) => `M${cx(i)} 78v18`).join('')}"/>
  ${g.map((x, i) => `<rect x="${cx(i) - 17}" y="96" width="34" height="28" rx="4"/><path d="M${cx(i) - 9} 118v-10h4v-4h10v4h4v10z" class="${x.x ? '' : 'lleno'}"/><text x="${cx(i)}" y="142">${esc(x.t.split(' ')[0])}</text><text x="${cx(i)}" y="160" class="vl">${x.x ? 'como hoy' : 'VLAN ' + x.id}</text>`).join('')}
  <g class="dz">${g.slice(1).map((x, i) => `<path d="M${10 + w * (i + 1)} 92v36"/>`).join('')}</g></svg>`;
};
function tSep(t) {
  const s = t.sep ||= { g: { vis: 1, cam: 1 }, eq: 'm' }, l = planRed(t), con = ['m', 'c'].includes(s.eq), e = faltaSep(t), k = con && !e ? cmdSep(t) : '';
  const inp = (id, tit, v, ph, x = '') => `<label for="${id}">${tit}</label><input id="${id}" data-sep="${id}" value="${esc(v)}" placeholder="${ph}" autocapitalize="off" autocomplete="off" spellcheck="false" ${x}>`;
  return `<h2>¿Qué quieres separar?</h2><p>Los computadores e impresoras de Trabajo quedan como están. Solo se mueve lo que elijas.</p>
  ${Object.entries(GRUPOS).map(([q, g]) => `<div class="paso"><label><input type="checkbox" data-sg="${q}"${s.g?.[q] ? ' checked' : ''}><span class="sgt"><b>${g.t}</b><br><small class="mut">${g.d}</small></span></label></div>`).join('')}
  ${s.g?.cam ? `<p style="margin-top:14px"><b>¿El cliente mira las cámaras desde fuera del local?</b></p><div class="so">${[['s', 'Sí'], ['n', 'No']].map(o => `<button class="b" data-a="sepN" data-v="${o[0]}" aria-pressed="${(s.net || 's') === o[0]}">${o[1]}</button>`).join('')}</div>` : ''}
  <h2>Datos de la red</h2><label>Equipo del cliente</label><div class="opc">${Object.entries(EQS).map(([q, x]) => `<button class="b" data-a="sepE" data-v="${q}" aria-pressed="${s.eq === q}">${x}</button>`).join('')}</div>
  ${inp('act', 'Red actual', redAct(t), '192.168.1.0/24')}
  ${s.eq === 'm' ? inp('wan', 'Interfaz de internet', s.wan ?? 'ether1', 'ether1') + '<p class="mut ch">Si el proveedor usa usuario y clave, suele ser pppoe-out1.</p>' + inp('br', 'Nombre del bridge', s.br ?? 'bridge', 'bridge') : ''}
  ${con ? inp('tr', 'Puertos que van a otro switch o antena WiFi', s.tr, s.eq === 'm' ? 'ether5' : 'Gi0/24') + l.map(g => inp('p-' + g.k, `Puertos de ${g.t}`, s.p?.[g.k], s.eq === 'm' ? 'ether3, ether4' : 'Gi0/3, Gi0/4')).join('') : ''}
  ${s.eq === 'm' && s.g?.caj ? inp('srv', 'Servidor que usan las cajas (opcional)', s.srv, '192.168.1.10', 'inputmode="decimal"') : ''}
  ${s.eq !== 's' && l.length ? `<details><summary><b>Más de 200 equipos en un grupo</b></summary>${l.map(g => inp('n-' + g.k, `Equipos en ${g.t}`, s.n?.[g.k], '50', 'inputmode="numeric"')).join('')}</details>` : ''}
  <button class="b p w grande" data-a="sepV" style="margin-top:16px">Crear el plan</button>
  <div id="sepres">${s.ver ? (e ? `<p class="nota r">${esc(e)}</p>` : resSep(t, l, k)) : ''}</div>`;
}
function resSep(t, l, k) {
  const s = t.sep, bas = s.eq === 's';
  return `<section class="cres"><p class="ctop">Plan para ${esc(nomT(t))}</p><p class="ctit">${bas ? 'Trabajo y visitas, por separado' : `${l.length + 1} grupos, cada uno en su espacio`}</p>${dibSep(bas ? [GRUPOS.vis].map(g => ({ ...g })) : l)}</section>
  ${bas ? '<p class="nota"><b>Límite:</b> un router básico solo separa a los invitados del WiFi. Para aislar cámaras o cajas por cable necesitas un router y un switch con VLAN.</p>' : `<h2>Direcciones y permisos</h2>${[{ t: 'Trabajo', net: redAct(t), p: 'Internet, impresoras, y puede entrar a los demás grupos', x: 1 }, ...l].map(g => `<div class="hal"><b>${g.t}${g.x ? '' : `, VLAN ${g.id}`}</b><dl><dt>Red</dt><dd>${esc(g.net)}</dd>${g.x ? '' : `<dt>Puerta de enlace</dt><dd>${g.gw}</dd><dt>Entrega</dt><dd>${g.ini} a ${g.fin}</dd>`}<dt>Permiso</dt><dd>${g.k === 'cam' && s.net === 'n' ? 'Sin internet; solo Trabajo puede verlas' : g.k === 'caj' && s.srv && s.eq === 'm' ? `Internet y el servidor ${esc(s.srv)}` : esc(g.p)}</dd></dl></div>`).join('')}`}
  ${k ? `<h2>Comandos para ${EQS[s.eq]}</h2><details class="nota"><summary><b>Ver los comandos</b></summary>${cmdHtml(k)}</details><button class="b p w" data-a="sepR">Revisar estos comandos antes de pegarlos</button>${s.eq === 'm' ? '<p class="mut ch">Suponen que los puertos ya están en el bridge y que el router entrega internet. En equipos antiguos, separar por VLAN puede bajar la velocidad del cable.</p>' : ''}` : ''}
  <h2>Pasos y pruebas</h2>${listaP(pasosSep(t), 'sep', s.h)}
  <button class="b w" data-a="sepP" style="margin-top:18px">Enviar la propuesta al cliente</button>
  ${s.an ? '<p class="nota"><b>Quedó en el informe.</b></p><button class="b w" data-a="sepX">Quitar del informe</button>' : `<div class="fila" style="margin-top:10px"><button class="b" data-a="sepI" data-v="recom">Anotar como propuesta</button><button class="b" data-a="sepI" data-v="hecho">Quedó funcionando</button></div>`}`;
}

/* ---------- Textos para el cliente y el informe ---------- */
const saludo = t => { const c = cli(t), n = (c?.cont || c?.nom || '').split(' ')[0]; return `Hola${n ? ' ' + n : ''}`; };
const firmaT = () => D.conf.tec ? '\n\n' + D.conf.tec : '';
const minus = s => s ? s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, '') : '';
const msjCam = t => `${saludo(t)}, voy a hacer un cambio en la red${t.cam.obj?.trim() ? ': ' + minus(t.cam.obj.trim()) : ''}. Internet puede cortarse unos minutos.\n\nAntes de empezar dejo un respaldo para poder volver atrás. Por favor, guarda lo que tengas abierto y espera mi aviso para seguir con cajas y pagos.${firmaT()}`;
const gruposDe = t => t.sep.eq === 's' ? [GRUPOS.vis] : planRed(t);
const msjSep = t => { const l = gruposDe(t); return `${saludo(t)}, te propongo separar la red del local. Hoy todos los equipos comparten la misma: si uno se infecta, puede llegar a los demás.\n\n${l.map(g => `• ${g.t}: ${minus(g.q)}.`).join('\n')}\n\nLos computadores e impresoras de trabajo siguen igual. Durante el cambio puede haber cortes breves, así que conviene hacerlo fuera del horario de atención.${firmaT()}`; };
const anotaL = (t, o, l) => { l.forEach(([k, s]) => { if (!(t[k] || '').split('\n').includes(s)) t[k] = [(t[k] || '').trim(), s].filter(Boolean).join('\n'); }); o.an = l; };
const quitaL = (t, o) => { (o?.an || []).forEach(([k, s]) => { const v = (t[k] || '').split('\n'), i = v.indexOf(s); if (i >= 0) { v.splice(i, 1); t[k] = v.join('\n').trim(); } }); if (o) delete o.an; };
async function comparte(text) {
  if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
  else { await navigator.clipboard.writeText(text); aviso('Mensaje copiado. Pégalo en WhatsApp o correo.'); }
}
const alRes = id => document.querySelector(id)?.scrollIntoView({ block: 'start' });
Object.assign(AA, {
  async camE(b) { const t = actual(); t.cam.eq = b.dataset.v; t.cam.rev = 0; t.cam.h = {}; await guardar('trabajos', t); pintar(1); },
  async camR() { const t = actual(); await vaciar(); if (!t.cam.cmd?.trim()) return aviso('Pega primero los comandos del cambio.'); t.cam.rev = 1; await guardar('trabajos', t); pintar(1); alRes('#camres'); },
  async camA() { await vaciar(); await comparte(msjCam(actual())); },
  async camI() { const t = actual(); await vaciar(); quitaL(t, t.cam); const o = t.cam.obj?.trim(); anotaL(t, t.cam, [['hecho', `Cambio de configuración aplicado y probado${o ? ': ' + minus(o) : ''}. Se dejó un respaldo previo.`], ['recom', 'Guardar el respaldo de la configuración fuera del equipo y actualizarlo después de cada cambio.']]); if (await guardar('trabajos', t)) { pintar(1); aviso('Anotado en el informe.'); } },
  async camN() { const t = actual(); quitaL(t, t.cam); await guardar('trabajos', t); pintar(1); },
  async sepE(b) { const t = actual(); await vaciar(); const s = t.sep; if (s.eq !== b.dataset.v) { s.eq = b.dataset.v; s.p = {}; s.tr = ''; s.h = {}; } await guardar('trabajos', t); pintar(1); },
  async sepN(b) { const t = actual(); t.sep.net = b.dataset.v; await guardar('trabajos', t); pintar(1); },
  async sepV() { const t = actual(); await vaciar(); t.sep.ver = 1; await guardar('trabajos', t); pintar(1); alRes('#sepres'); },
  async sepR() { const t = actual(); await vaciar(); t.cam = { ...(t.cam?.an ? { an: t.cam.an } : {}), eq: t.sep.eq, cmd: cmdSep(t), obj: 'Separar la red en grupos: ' + planRed(t).map(g => g.t).join(', '), adm: t.cam?.adm || '', rev: 1, h: {} }; tab[t.id] = 'cam'; await guardar('trabajos', t); pintar(); alRes('#camres'); },
  async sepP() { await vaciar(); await comparte(msjSep(actual())); },
  async sepI(b) {
    const t = actual(), f = b.dataset.v, l = gruposDe(t); await vaciar(); quitaL(t, t.sep);
    anotaL(t, t.sep, [[f, f === 'hecho' ? 'Se separó la red en grupos y se probó que no se vean entre sí:' : 'Separar la red en grupos, para que un equipo infectado no llegue a los demás:'], ...l.map(g => [f, `- ${g.t}: ${minus(g.q)}.${g.net ? ` Red ${g.net}, VLAN ${g.id}.` : ''}`])]);
    if (await guardar('trabajos', t)) { pintar(1); aviso('Anotado en el informe.'); }
  },
  async sepX() { const t = actual(); quitaL(t, t.sep); await guardar('trabajos', t); pintar(1); }
});
const viejo = id => { const r = document.querySelector(id); if (r?.innerHTML) r.innerHTML = '<p class="nota">Cambiaste los datos. Toca el botón de arriba para actualizar.</p>'; };
document.addEventListener('input', e => {
  const d = e.target.dataset, v = e.target.value; if (!d.cam && !d.sep) return; const t = actual(); if (!t) return;
  if (d.cam === 'cfg') { CFGS[t.id] = v.slice(0, 400000); if (t.cam.rev) { t.cam.rev = 0; viejo('#camres'); } return; }
  if (d.cam) { t.cam[d.cam] = v.slice(0, 60000); if (d.cam !== 'obj' && t.cam.rev) { t.cam.rev = 0; viejo('#camres'); } return despues('trabajos', t); }
  const r = d.sep.match(/^([pn])-(\w+)$/); if (r) (t.sep[r[1]] ||= {})[r[2]] = v; else t.sep[d.sep] = v;
  if (t.sep.ver) { t.sep.ver = 0; viejo('#sepres'); } despues('trabajos', t);
});
document.addEventListener('change', async e => {
  const d = e.target.dataset, t = actual(); if (!t) return;
  if (d.ch) { (t[d.ch].h ||= {})[d.i] = e.target.checked ? 1 : 0; guardar('trabajos', t); }
  if (d.sg) { (t.sep.g ||= {})[d.sg] = e.target.checked ? 1 : 0; t.sep.h = {}; await guardar('trabajos', t); pintar(1); document.querySelector(`[data-sg="${d.sg}"]`)?.focus({ preventScroll: true }); }
});

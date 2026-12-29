'use strict';
/* Revisión con un botón. La app le habla al ayudante instalado en Termux, dentro del mismo celular. */
const AYU = 'http://127.0.0.1:8765', LINEA = 'curl -fsSL https://avaldiviai.cl/redes/instalar.sh | bash';
let AUTO = null, volverA = null; // AUTO: revisión en marcha { tid, id, fase, pct }
async function ayu(ruta, post, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || (post ? 8000 : 5000));
  try {
    const r = await fetch(AYU + ruta, { method: post ? 'POST' : 'GET', headers: post ? { 'X-Maletin': '1' } : {}, signal: c.signal, cache: 'no-store' }), j = await r.json();
    if (!r.ok && r.status !== 409) throw new Error(j.error); return { ...j, cod: r.status };
  } finally { clearTimeout(t); }
}
// La primera vez Chrome pregunta: se espera la respuesta de la persona antes de rendirse
async function hola() {
  let pide = false; for (const n of ['loopback-network', 'local-network-access']) try { const p = await navigator.permissions.query({ name: n }); if (p.state === 'denied') return { negado: 1 }; pide = p.state === 'prompt'; break; } catch (e) {}
  for (let i = 0; i < (pide ? 6 : 1); i++) try { const h = await ayu('/hola'); if (!D.conf.ay) { D.conf.ay = 1; conf(); } return h; } catch (e) { if (e.name !== 'AbortError') break; }
  return null;
}
const ICOR = 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l7-7';
const botonAuto = () => `<button class="b p w grande" data-a="revisar">${ico(ICOR)}Revisar esta red</button>`;

/* ---------- Resultado en palabras simples ---------- */
function veredicto(d) {
  const r = [], pr = d.pr?.perdida, pi = d.pi?.perdida, web = d.web?.ok, mr = d.pr?.ms, mi = d.pi?.ms;
  if (web === false && (pi === 100 || pi == null)) r.push([3, 'No hay salida a internet.', pr != null && pr < 100 ? 'El router responde: revisa el módem o llama al proveedor.' : 'El router tampoco responde: revisa el router, su energía y el WiFi.']);
  else {
    if (d.dns && !d.dns.ok) r.push([3, 'Hay internet, pero falla el DNS.', 'Las páginas no abren por nombre. Cambia el DNS del router y prueba de nuevo.']);
    if (pr >= 10 && pr < 100) r.push([3, `Se pierde ${pr}% hasta el router.`, 'El problema está dentro del local: señal WiFi, interferencia o cable.']);
    else if (pi >= 10 && pi < 100) r.push([3, `Se pierde ${pi}% hacia internet, pero no hasta el router.`, 'Apunta al módem o al proveedor. Repite la medición por cable para confirmarlo.']);
    if (pr < 100 && mr > 40) r.push([2, `El router tarda ${Math.round(mr)} ms en responder.`, 'Lo normal es menos de 10. Acércate al router o cambia de canal WiFi.']);
    else if (mi > 120) r.push([2, `Internet tarda ${Math.round(mi)} ms en responder.`, 'La conexión está cargada o el proveedor tiene demoras.']);
  }
  if (!r.length) r.push(pr == null && pi == null ? [1, 'No se pudo medir la pérdida.', 'La salida a internet funciona.'] : [0, 'La conexión funciona bien en esta medición.', pi === 100 ? 'El ping a internet está bloqueado, pero se puede navegar.' : 'Si la falla va y viene, repite la prueba cuando ocurra.']);
  return r;
}
const med = x => !x || x.perdida == null ? 'Sin medir' : x.perdida === 100 ? 'No responde al ping' : `${x.ms == null ? '' : Math.round(x.ms * 10) / 10 + ' ms, '}${x.perdida}% de pérdida`.replace('.', ',');
const filasDiag = d => [['Red', d.red], ['Router', d.router + (d.routerSeguro ? '' : ' (estimado)')], ['Hasta el router', med(d.pr)], ['Hasta internet', med(d.pi)], ['DNS', d.dns?.ok ? 'Funciona' : 'No responde']];
const diagHtml = d => `<div class="diag">${veredicto(d).map(v => `<p class="ver${v[0]}"><b>${esc(v[1])}</b><br>${esc(v[2])}</p>`).join('')}<dl>${filasDiag(d).map(f => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl><p class="mut ch">Medido el ${fecha(d.f)} a las ${hora(d.f)}.${d.parcial ? ' La red es muy grande: se buscaron equipos solo en ' + esc(d.parcial) + '.' : ''}</p></div>`;

/* ---------- Tarjeta dentro del trabajo ---------- */
const barra = () => `<div class="nota" id="marcha"><b id="mfase">${esc(AUTO.fase || 'Empezando')}</b><div class="bar"><i style="width:${AUTO.pct || 2}%"></i></div><p class="mut ch">Puedes seguir usando la app. No cierres Termux ni cambies de WiFi.</p><button class="b w" data-a="pararAuto">Detener</button></div>`;
function autoHtml(t) {
  if (AUTO?.tid === t.id) return barra();
  if (t.pide) return `<div class="nota"><b>Estás en la red ${esc(t.pide)}</b><p>${t.fueraRed ? 'No está en lo que autorizó el cliente. Revisa que sea el WiFi correcto o haz una autorización nueva.' : '¿El dueño de esta red te autorizó a revisarla?'}</p>${t.fueraRed ? '<button class="b w" data-a="noPide">Entendido</button>' : '<button class="b p w" data-a="siPide">Sí, revisar ahora</button><p><button class="b w" data-a="noPide">Cancelar</button></p>'}</div>`;
  return `${botonAuto()}<button class="b w" data-a="soloNet" style="margin-top:10px">Solo probar internet</button>${t.diag ? diagHtml(t.diag) : ''}`;
}
function vConectar() {
  cab(D.conf.ay ? 'Enciende el ayudante' : 'Prepara el botón', volverA || 'trabajos');
  m.innerHTML = D.conf.ay ? `<ol class="pasos"><li>Abre la app <b>Termux</b>. Verás "Maletín encendido".</li><li>Vuelve aquí.</li></ol><button class="b p w" data-a="probarAy">Ya lo abrí, continuar</button>
    <p id="ayr" class="n2" role="alert"></p><details class="nota"><summary><b>Sigue sin funcionar</b></summary><p>Pega esta línea en Termux para instalarlo de nuevo. No borra nada.</p>${cmdHtml(LINEA)}</details>`
    : `<p>Se hace una sola vez. Después, todo es con el botón.</p><ol class="pasos"><li>Copia esta línea.${cmdHtml(LINEA)}</li><li>Abre <b>Termux</b>, mantén presionada la pantalla, toca <b>Paste</b> (Pegar) y luego Enter.</li><li>Espera a que diga <b>LISTO</b>. Tarda unos minutos.</li><li>Vuelve aquí y toca el botón. Si Chrome pide permiso para conectarse a apps de este dispositivo, toca <b>Permitir</b>.</li></ol><button class="b p w" data-a="probarAy">Ya dice LISTO, continuar</button><p id="ayr" class="n2" role="alert"></p>
    <p class="mut ch">Si no tienes Termux, <a href="https://f-droid.org/packages/com.termux/" target="_blank" rel="noopener">descárgalo desde F-Droid</a>.</p>`;
}

/* ---------- Marcha ---------- */
const conectar = desde => { volverA = desde; ir('conectar'); };
async function empezar(t, modo) {
  const h = await hola(); if (!DEK) return;
  if (!h || h.negado) { t.quiere = modo; conectar('t-' + t.id); if (h?.negado) setTimeout(negado, 100); return; }
  if (h.aviso) return aviso(h.aviso);
  delete t.quiere;
  if (modo === 'todo') {
    const r = rango(h.red), l = autOk(t) ? partes(t.aut.alc).map(rango) : [];
    const dentro = l.length && l.some(a => a && a[0] <= r[0] && a[1] >= r[1]);
    t.fueraRed = l.length > 0 && l.every(Boolean) && !dentro;
    if (!dentro && t.permiso?.red !== h.red) { t.pide = h.red; tab[t.id] = 'esc'; mostrar(t); return; }
  }
  const deep = modo === 'todo' && t.profundo && (!D.conf.admin || adminUnlocked); const e = await ayu('/' + modo + (deep ? '?deep=1' : ''), 1); if (e.cod === 409) return aviso('El ayudante ya está haciendo otra revisión. Espera a que termine.');
  t.rev = e.id; t.revModo = modo; await guardar('trabajos', t); AUTO = { tid: t.id, id: e.id, fase: 'Empezando', pct: 2 }; tab[t.id] = 'esc'; mostrar(t); seguir();
}
const mostrar = t => { if (ruta === 't-' + t.id) pintar(1); else ir('t-' + t.id); };
const negado = () => { const p = $('#ayr'); if (p) p.textContent = 'Chrome tiene bloqueado el permiso. Toca el candado o ícono junto a la dirección, entra a Permisos y permite el acceso a apps de este dispositivo.'; };
let sigT, cortes = 0;
function seguir() { clearTimeout(sigT); cortes = 0; sigT = setTimeout(mirar, 700); }
async function mirar() {
  if (!DEK || !AUTO) { AUTO = null; return; }
  const a = AUTO, t = D.trabajos.get(a.tid); if (!t) { AUTO = null; ayu('/detener', 1).catch(() => {}); return; }
  let e; try { e = await ayu('/estado'); cortes = 0; } catch (x) { if (++cortes < 5) { sigT = setTimeout(mirar, 2500); return; } return cerrarAuto(t, 'Se perdió la conexión con Termux. Ábrelo y toca el botón otra vez.'); }
  if (!DEK || AUTO !== a) return;
  if (e.id !== a.id) return cerrarAuto(t, 'La revisión anterior no terminó. Toca el botón otra vez.');
  if (e.activo) { a.fase = e.fase; a.pct = e.pct; const b = $('#marcha .bar i'); if (b && ruta === 't-' + t.id) { b.style.width = Math.max(2, e.pct) + '%'; $('#mfase').textContent = `${e.fase} (${e.pct}%)`; } sigT = setTimeout(mirar, 1300); return; }
  if (e.error || !e.res) return cerrarAuto(t, e.error || 'La revisión no entregó resultados. Intenta de nuevo.');
  try {
    const { equipos, puertos, nombres = {}, vulnxml, ...d } = e.res; t.diag = d;
    if (equipos) {
      const s = leerNmap(equipos), p = new Map((puertos ? leerNmap(puertos).hosts : []).map(h => [h.ip, h]));
      s.hosts.forEach(h => { h.ptos = p.get(h.ip)?.ptos || []; h.nom = nombres[h.ip] || h.nom || (h.ip === d.router ? 'Router' : h.ip === d.ip ? 'Este celular' : ''); });
      s.f = d.f; s.cmd = 'Revisión automática desde el celular'; if (vulnxml) s.vulnxml = vulnxml; t.escaneos.push(s);
    }
    delete t.rev; AUTO = null; if (await guardar('trabajos', t)) ayu('/olvidar', 1).catch(() => {});
    if (ruta === 't-' + t.id) { pintar(1); $('.diag')?.scrollIntoView({ block: 'center' }); }
    const nv = (typeof vulnDe === 'function' && vulnxml) ? vulnDe({ escaneos: [t.escaneos.at(-1)] }).length : 0; const n = equipos ? hallazgos(t).length + nv : 0; aviso(equipos ? `Listo: ${t.escaneos.at(-1).hosts.length} equipos y ${n} ${n === 1 ? 'punto' : 'puntos'} por revisar.` : 'Prueba de internet lista.');
  } catch (x) { console.error(x); cerrarAuto(t, 'No pude leer el resultado. Intenta de nuevo.'); }
}
async function cerrarAuto(t, txt) { AUTO = null; delete t.rev; await guardar('trabajos', t); if (ruta === 't-' + t.id) pintar(1); aviso(txt); }
// Al volver a entrar, retoma la revisión que quedó en marcha
function retomar() { const t = [...D.trabajos.values()].find(x => x.rev); if (t) { AUTO = { tid: t.id, id: t.rev, fase: 'Retomando la revisión', pct: 2 }; seguir(); } }

const ACC = {
  async revisar() {
    if (ruta.startsWith('t-')) return empezar(actual(), 'todo');
    if (AUTO) return ir('t-' + AUTO.tid);
    const h = await hola(); if (!DEK) return;
    if (!h || h.negado) { conectar('trabajos'); if (h?.negado) setTimeout(negado, 100); return; }
    if (h.aviso) return aviso(h.aviso);
    const t = nuevoTrab('red'); await guardar('trabajos', t); return empezar(t, 'todo');
  },
  soloNet() { return empezar(actual(), 'internet'); },
  async siPide() { const t = actual(); t.permiso = { red: t.pide, f: Date.now() }; delete t.pide; await guardar('trabajos', t); return empezar(t, 'todo'); },
  noPide() { const t = actual(); delete t.pide; delete t.fueraRed; pintar(1); },
  async pararAuto() { try { await ayu('/detener', 1); } catch (e) {} },
  async probarAy(b) {
    const x = b.textContent; b.textContent = 'Buscando…'; const h = await hola(); if (!DEK) return;
    if (!h || h.negado) { b.textContent = x; if (h?.negado) return negado(); $('#ayr').textContent = 'Todavía no responde. Abre Termux, comprueba que no muestre un error y vuelve a intentar.'; return; }
    aviso('Conectado.'); const t = volverA?.startsWith('t-') && D.trabajos.get(volverA.slice(2)), q = t?.quiere;
    if (q) { ir('t-' + t.id); return empezar(t, q); }
    if (t) return ir('t-' + t.id);
    const n = nuevoTrab('red'); await guardar('trabajos', n); return empezar(n, 'todo');
  }
};

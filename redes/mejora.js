'use strict';
/* Mejorar el WiFi: elige el canal a partir de las redes vecinas y compara cada lugar antes y después.
   La velocidad se mide contra speed.cloudflare.com; no se envía ningún dato del cliente. */
const raizB = b => String(b || '').toLowerCase().split(':').slice(1, 5).join(':');
const bandaDe = r => r.b6 || r.canal > 177 ? 6 : r.canal >= 1 && r.canal <= 14 ? 2 : r.canal >= 32 ? 5 : 0;
const canalF = f => f === 2484 ? 14 : f >= 2412 && f < 2484 ? (f - 2407) / 5 : f >= 5160 && f <= 5885 ? (f - 5000) / 5 : 0;

/* ---------- Lectura de redes vecinas ---------- */
function leerWifi(txt) {
  const s = String(txt || '').replace(/\r/g, ''), redes = []; let ssid = '', bssid = '';
  const i = s.indexOf('['), j = s.lastIndexOf(']');
  if (i >= 0 && /"bssid"/i.test(s)) { // Termux
    try { JSON.parse(s.slice(i, j + 1)).forEach(n => { const f = +(n.frequency_mhz || n.frequency || 0), b6 = f >= 5925, canal = b6 ? 1 : canalF(f); if (canal) redes.push({ ssid: n.ssid || '', bssid: String(n.bssid || '').toLowerCase(), nivel: +(n.rssi ?? n.level), canal, b6 }); }); } catch (e) { return null; }
  } else if (/^\s*BSSID\s*\d+\s*:/mi.test(s)) { // Windows, en español o inglés
    let nom = '', o = null;
    for (const l of s.split('\n')) {
      let r = l.match(/^\s*SSID\s*\d+\s*:\s?(.*)$/i); if (r) { nom = r[1].trim(); o = null; continue; }
      if ((r = l.match(/^\s*BSSID\s*\d+\s*:\s*([\da-f:-]{17})/i))) { o = { ssid: nom, bssid: r[1].toLowerCase().replace(/-/g, ':'), nivel: null, canal: 0 }; redes.push(o); continue; }
      if (!o) continue;
      if ((r = l.match(/^\s*(?:Se.{1,3}al|Signal)\s*:\s*(\d+)\s*%/i))) o.nivel = Math.round(r[1] / 2 - 100);
      else if ((r = l.match(/^\s*(?:Canal|Channel)\s*:\s*(\d+)/i))) o.canal = +r[1];
      else if (/^\s*(?:Banda|Band)\s*:\s*6\b/i.test(l)) o.b6 = true;
    }
  } else for (const l of s.split('\n')) { // Linux: nmcli -t
    const c = l.trim().match(/(?:\\.|[^:\\])+|(?<=^|:)(?=:|$)/g)?.map(x => x.replace(/\\(.)/g, '$1')); if (!c || c.length < 5) continue;
    const [sg, ca, bs] = [c.at(-1), c.at(-2), c.at(-3)]; if (!/^[\da-f]{2}(?::[\da-f]{2}){5}$/i.test(bs) || !/^\d+$/.test(ca + sg)) continue;
    const o = { ssid: c.slice(1, -3).join(':'), bssid: bs.toLowerCase(), nivel: Math.round(sg / 2 - 100), canal: +ca }; redes.push(o); if (/^(?:yes|s[ií]|\*)$/i.test(c[0])) { ssid = o.ssid; bssid = o.bssid; }
  }
  const l = redes.filter(r => bandaDe(r) && Number.isFinite(r.nivel) && r.nivel !== null && r.nivel < 0);
  return l.length ? { f: Date.now(), ssid, bssid, redes: l } : null;
}

/* ---------- Elección del canal ---------- */
const SOLAPE = [1, .9, .7, .4, .15], pesoW = r => 10 ** ((Math.max(-95, Math.min(-30, r.nivel)) + 90) / 30);
const carga2 = (l, c) => l.reduce((s, r) => s + pesoW(r) * (SOLAPE[Math.abs(r.canal - c)] || 0), 0);
const rivales2 = (l, c) => l.filter(r => r.nivel > -88 && Math.abs(r.canal - c) < 5).length;
const BL5 = [['36 a 48', [36, 40, 44, 48]], ['52 a 64', [52, 56, 60, 64], 1], ['100 a 144', [100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144], 1], ['149 a 161', [149, 153, 157, 161]]];
const bloque = c => BL5.find(b => c >= b[1][0] - 2 && c <= b[1].at(-1) + 2) || (c >= 163 ? BL5[3] : null);
const carga5 = (l, b) => l.filter(r => bloque(r.canal) === b).reduce((s, r) => s + pesoW(r), 0);
function eligeCanal(sc, ssid) {
  if (!sc?.redes?.length) return null;
  const R = sc.redes.filter(r => Number.isFinite(+r.nivel)).map(r => ({ ...r, nivel: +r.nivel, canal: +r.canal, bssid: String(r.bssid || '').toLowerCase() })), nom = ssid || sc.ssid || '', con = String(sc.bssid || '').toLowerCase(), o = { nom, b2: null, b5: null };
  const mias = nom ? R.filter(r => r.ssid === nom) : [], fuerte = l => [...l].sort((a, b) => b.nivel - a.nivel)[0];
  const base = mias.find(r => r.bssid === con) || fuerte(mias), mia = (r, p) => p && (r.bssid === p.bssid || raizB(r.bssid) === raizB(p.bssid) && raizB(p.bssid).length === 11);
  for (const [k, n] of [['b2', 2], ['b5', 5]]) {
    const enB = R.filter(r => bandaDe(r) === n), m = mias.filter(r => bandaDe(r) === n), p = m.find(r => r.bssid === con) || m.find(r => mia(r, base)) || fuerte(m), v = enB.filter(r => !mia(r, p) && !mia(r, base)), act = p?.canal || 0;
    const x = o[k] = { act, p, v, reps: v.filter(r => nom && r.ssid === nom).length };
    if (n === 2) {
      x.op = [1, 6, 11].map(c => ({ c, s: carga2(v, c), n: rivales2(v, c) })); const s = [...x.op].sort((a, b) => a.s - b.s)[0], ha = act ? carga2(v, act) : 0;
      x.mejor = s.c; x.n = s.n; x.nAct = act ? rivales2(v, act) : 0; x.raro = !!act && ![1, 6, 11].includes(act); x.dejar = !!act && !x.raro && (act === s.c || s.s >= ha * .7); if (x.dejar) { x.mejor = act; x.n = x.nAct; }
      x.lleno = v.filter(r => r.nivel > -75 && Math.abs(r.canal - x.mejor) < 5).length >= 4;
    } else {
      x.op = BL5.map(b => ({ b, s: carga5(v, b), n: v.filter(r => r.nivel > -88 && bloque(r.canal) === b).length })); const ab = x.op.filter(y => !y.b[2]).sort((a, b) => a.s - b.s)[0], yo = act ? x.op.find(y => y.b === bloque(act)) : null;
      x.dfs = !!yo?.b[2]; x.dejar = !!yo && (yo === ab || ab.s >= yo.s * .7); const el = x.dejar ? yo : ab; x.n = el.n; x.nAct = yo?.n || 0; x.blo = el.b[0];
      x.mejor = x.dejar ? act : [...el.b[1]].map(c => [c, v.filter(r => r.canal === c).reduce((s, r) => s + pesoW(r), 0)]).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0][0];
    }
  }
  return o;
}
const redesN = n => n === 0 ? 'ninguna red cercana' : n === 1 ? 'una red cercana' : n + ' redes cercanas';
function motivo(k, x) {
  if (!x.act) return `Es el menos ocupado: ${redesN(x.n)}. No veo la red del cliente en esta banda.`;
  if (x.dejar) return x.n ? `Compite con ${redesN(x.n)}, y los otros no mejoran lo suficiente.` : 'Está libre de redes cercanas.';
  if (k === 'b2') return `${x.raro ? `El ${x.act} se cruza con varios canales a la vez. ` : ''}Hoy compite con ${redesN(x.nAct)}; en el ${x.mejor}, con ${redesN(x.n)}${x.nAct === x.n ? ', pero más débiles' : ''}.`;
  return `Hoy comparte espacio con ${redesN(x.nAct)}; en los canales ${x.blo}, con ${redesN(x.n)}${x.nAct === x.n ? ', pero más débiles' : ''}.`;
}
function dibCanal(x) {
  const X = c => 30 + (c - 1) * 25, Y = 132, al = n => Math.max(8, (Math.min(-30, n) + 95) * 1.75), arco = (r, k) => `<path class="${k}" d="M${X(r.canal - 2)} ${Y}Q${X(r.canal)} ${Y - al(r.nivel) * 2} ${X(r.canal + 2)} ${Y}"/>`;
  const l = [...x.v].sort((a, b) => b.nivel - a.nivel).slice(0, 25);
  return `<svg class="dcab dwif" viewBox="0 0 360 160" role="img" aria-label="Canales de 2,4 GHz. Recomendado: ${x.mejor}. ${x.act ? `Hoy usa el ${x.act}.` : ''}"><rect class="rec" x="${X(x.mejor) - 50}" y="6" width="100" height="126" rx="8"/>${l.map(r => arco(r, 've')).join('')}${x.p ? arco(x.p, 'yo') : ''}<path d="M4 ${Y}h352"/>${Array.from({ length: 13 }, (_, i) => `<text x="${X(i + 1)}" y="152" class="${i + 1 === x.mejor ? 'si' : ''}">${i + 1}</text>`).join('')}</svg><p class="mut ch lwif"><span><i class="l1"></i>Recomendado</span>${x.p ? '<span><i class="l2"></i>Cliente hoy</span>' : ''}<span><i class="l3"></i>Vecinos</span></p>`;
}

/* ---------- Medición ---------- */
const CF = 'https://speed.cloudflare.com/__down?bytes=';
async function midevel(tope = 8000) {
  const ac = new AbortController(), t0 = performance.now(), MAX = 1e8; let by = 0, b1 = 0, t1 = 0, tf = 0; const lat = [];
  const corta = setTimeout(() => ac.abort(), tope + 6000);
  try {
    for (let i = 0; i < 6; i++) { const a = performance.now(); const r = await fetch(CF + '0&r=' + Math.random(), { cache: 'no-store', signal: ac.signal }); await r.arrayBuffer(); if (!r.ok) throw new Error('servidor'); if (i) lat.push(performance.now() - a); }
    const ini = performance.now(), hilo = async () => {
      while (performance.now() - ini < tope && by < MAX) {
        const r = await fetch(CF + '10000000&r=' + Math.random(), { cache: 'no-store', signal: ac.signal }); if (!r.ok || !r.body) throw new Error('servidor'); const g = r.body.getReader();
        for (;;) { const { done, value } = await g.read(); if (done) break; by += value.length; tf = performance.now(); if (!t1 && tf - ini > 1500) { t1 = tf; b1 = by; } if (tf - ini > tope || by > MAX) { g.cancel().catch(() => {}); break; } }
      }
    };
    const r = await Promise.allSettled([hilo(), hilo(), hilo(), hilo()]); if (!by) throw r.find(x => x.reason)?.reason || new Error('sin datos');
    const usa = t1 && tf - t1 > 1000, mb = usa ? (by - b1) * 8 / (tf - t1) / 1000 : by * 8 / (tf - ini) / 1000;
    return { mb: mb < 10 ? Math.round(mb * 10) / 10 : Math.round(mb), ms: Math.round(lat.sort((a, b) => a - b)[2]) };
  } finally { clearTimeout(corta); }
}
let MIDE = null; // { tid, id, v, txt }
async function medirPunto(t, p, v) {
  const e = MIDE = { tid: t.id, id: p.id, v, txt: 'Midiendo…' }, pon = s => { e.txt = s; const b = document.querySelector('#wfmide'); if (b) b.textContent = s; }; let r = null, err = '', sen = '';
  pintar(1);
  try { r = await midevel(); } catch (x) { err = navigator.onLine === false ? 'No hay internet en este lugar.' : 'No pude medir la velocidad. Escríbela a mano o intenta de nuevo.'; }
  if (r && D.conf.ay) { pon('Leyendo señal…'); try { const s = await ayu('/perimetro', 0, 20000), y = s.redes?.find(x => x.bssid === s.bssid); if (y && +y.nivel < 0) { r.db = +y.nivel; t.wifi.scan = { f: Date.now(), ssid: s.ssid, bssid: s.bssid, redes: s.redes }; } else sen = ' La señal no se pudo leer: escríbela si la tienes.'; } catch (x) { sen = ' La señal no se pudo leer: escríbela si la tienes.'; } }
  MIDE = null; if (!DEK || !D.trabajos.has(t.id)) return; const q = t.wifi.pts.find(x => x.id === p.id);
  if (r && q) { q[v] = { ...(q[v] || {}), ...r, f: Date.now() }; await guardar('trabajos', t); }
  if (ruta === 't-' + t.id) pintar(1); aviso(err || `${coma(r.mb)} Mb/s y ${r.ms} ms.${sen}`);
}

/* ---------- Resultados ---------- */
const coma = n => String(n).replace('.', ','), numE = s => { const n = parseFloat(String(s).replace(',', '.').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; };
const scanDe = t => { const a = t.wifi?.scan, b = t.perimetro; return a && b ? (a.f >= b.f ? a : b) : a || b || null; };
const puntosW = t => (t.wifi?.pts || []).filter(p => p.a?.mb > 0 || p.d?.mb > 0);
const paresW = t => puntosW(t).filter(p => p.a?.mb > 0 && p.d?.mb > 0);
function cambioW(p) { // [nivel, texto corto]
  const k = p.d.mb / p.a.mb; if (k >= 1.95) return [0, `${coma(Math.round(k * 10) / 10)} veces más rápido`.replace(/,0 veces/, ' veces')]; if (k >= 1.1) return [0, `${Math.round((k - 1) * 100)}% más rápido`]; if (k > .9) return [1, 'Sin cambio importante']; return [2, `${Math.round((1 - k) * 100)}% más lento`];
}
const nomP = (p, i) => p.lug?.trim() || 'Lugar ' + (i + 1);
const lineaW = (p, i) => `${nomP(p, i)}: ${coma(p.a.mb)} a ${coma(p.d.mb)} Mb/s${p.a.db && p.d.db ? `, señal ${p.a.db} a ${p.d.db} dBm` : ''}. ${cambioW(p)[1]}.`;
function consejosW(t) {
  const c = [], pts = t.wifi.pts, w = t.wifi, plan = numE(w.plan), ult = p => p.d?.mb > 0 || p.d?.db ? p.d : p.a, deb = pts.map((p, i) => [p, i]).filter(([p]) => ult(p)?.db <= -70), mx = Math.max(0, ...pts.map(p => ult(p)?.mb || 0));
  if (deb.length) c.push([2, `Señal débil en ${deb.map(([p, i]) => nomP(p, i)).join(', ')}.`, 'Ahí el canal no basta: acerca el punto de acceso o agrega otro conectado por cable.']);
  if (plan && mx >= plan * .85) c.push([0, 'El WiFi ya entrega lo contratado.', 'Para subir más hay que cambiar el plan con el proveedor.']);
  else if (plan && mx && !deb.length && pts.every(p => (ult(p)?.mb || 0) < plan * .5)) c.push([2, 'Ningún lugar llega a la mitad de lo contratado.', 'Mide por cable en el router. Si también es bajo, el problema es del proveedor o del router.']);
  if (paresW(t).some(p => cambioW(p)[0] === 2)) c.push([2, 'Hay lugares que quedaron más lentos.', 'Repite la medición. Si se mantiene, vuelve al canal anterior.']);
  return c;
}
const PASW = [['Anota el canal actual o saca una foto a la pantalla del router'], ['Cambia los canales en el menú WiFi del router y déjalos fijos, no en automático'], ['En 2,4 GHz deja el ancho en 20 MHz'], ['Espera un minuto y vuelve a conectarte'], ['Mide otra vez en los mismos lugares, con la misma cantidad de gente conectada']];
function canalHtml(t) {
  const w = t.wifi, sc = scanDe(t); if (!sc) return ''; const noms = [...new Set(sc.redes.map(r => r.ssid).filter(Boolean))].sort((a, b) => a.localeCompare(b)), nom = noms.includes(w.ssid) ? w.ssid : noms.includes(sc.ssid) ? sc.ssid : '', e = eligeCanal(sc, nom); if (!e) return '';
  const caja = (tit, k, x) => `<section class="cres"><p class="ctop">${tit}</p><p class="ctit">${x.act ? x.dejar ? `Déjalo en el ${x.act}` : `Cambia del ${x.act} al ${x.mejor}` : `Usa el canal ${x.mejor}`}</p><p style="margin-top:6px">${motivo(k, x)}</p>${k === 'b2' ? dibCanal(x) : ''}${x.dfs ? '<p class="ver2" style="margin-top:8px">Este canal es compartido con radares: si detecta uno, el WiFi se corta y cambia solo.</p>' : ''}</section>`;
  const tips = []; if (e.b2.lleno) tips.push('Los canales de 2,4 GHz están llenos. Pasa los equipos que puedas a 5 GHz.'); if (nom && !e.b5.act) tips.push('No veo la red del cliente en 5 GHz. Si el router la tiene, actívala: es más rápida y con menos interferencia.'); if (e.b2.reps + e.b5.reps) tips.push('Hay más antenas con el mismo nombre. Si son del cliente, deja cada una en un canal distinto.');
  return `<label for="wssid">WiFi del cliente</label><select id="wssid" data-wf="ssid"><option value="">Elegir red</option>${noms.map(n => `<option${n === nom ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><p class="mut ch">${sc.redes.length} redes leídas a las ${hora(sc.f)}.</p>
  ${nom ? '' : '<p class="nota r">Elige la red del cliente para compararla con las vecinas.</p>'}${caja('2,4 GHz: llega más lejos', 'b2', e.b2)}${caja('5 GHz: más rápido y de cerca', 'b5', e.b5)}${tips.map(x => `<p class="nota">${x}</p>`).join('')}`;
}
const cmpW = p => p.a?.mb > 0 && p.d?.mb > 0 ? `<p class="ver${[0, 2, 3][cambioW(p)[0]]}"><b>${cambioW(p)[1]}</b></p>` : '';
function tWif(t) {
  const w = t.wifi ||= { pts: [{ id: uid(), lug: '' }] }; if (!w.pts?.length) w.pts = [{ id: uid(), lug: '' }]; const so1 = D.conf.so === 'l' ? 'nmcli -t -f ACTIVE,SSID,BSSID,CHAN,SIGNAL dev wifi' : 'netsh wlan show networks mode=bssid';
  const lado = (p, i, v, tit) => { const x = p[v] || {}, m = MIDE?.id === p.id && MIDE.v === v; return `<div class="wl"><b>${tit}</b><label for="${v}mb${i}">Mb/s</label><input id="${v}mb${i}" data-wp="${i}" data-v="${v}" data-k2="mb" inputmode="decimal" autocomplete="off" value="${x.mb ? coma(x.mb) : ''}"><label for="${v}db${i}">Señal dBm</label><input id="${v}db${i}" data-wp="${i}" data-v="${v}" data-k2="db" autocomplete="off" placeholder="-60" value="${x.db || ''}"><button class="b w"${m ? ' id="wfmide"' : ''} data-a="wfMide" data-i="${i}" data-v="${v}"${MIDE ? ' disabled' : ''}>${m ? MIDE.txt : 'Medir'}</button></div>`; };
  return `<h2>1. Mide antes de cambiar</h2><p>Párate donde se quejan y toca <b>Medir</b>, conectado al WiFi del cliente.</p>
  <label for="wplan">Velocidad contratada, en Mb/s (opcional)</label><input id="wplan" data-wf="plan" inputmode="numeric" autocomplete="off" value="${esc(w.plan)}" placeholder="500">
  ${w.pts.map((p, i) => `<div class="wpt"><div class="fila"><input data-wp="${i}" data-k2="lug" value="${esc(p.lug)}" placeholder="${['Mesón', 'Bodega', 'Oficina', 'Terraza'][i % 4]}" aria-label="Lugar ${i + 1}" style="flex:1 1 140px">${w.pts.length > 1 ? `<button class="b d" style="flex:none" data-a="wfQuita" data-i="${i}" aria-label="Quitar ${esc(nomP(p, i))}">✕</button>` : ''}</div><div class="wls">${lado(p, i, 'a', 'Antes')}${lado(p, i, 'd', 'Después')}</div><div id="wc${i}">${cmpW(p)}</div></div>`).join('')}
  <button class="b w" data-a="wfMas">Agregar otro lugar</button><p class="mut ch">Cada medición usa hasta 100 MB. ${D.conf.ay ? 'La señal se lee con Termux abierto.' : 'La señal la puedes ver en los ajustes WiFi del notebook o con una app.'}</p>
  <h2>2. Elige el canal</h2><button class="b p w" data-a="wfScan">${scanDe(t) ? 'Leer otra vez las redes' : 'Leer las redes de alrededor'}</button>${periHtml(t)}
  <details class="nota"><summary><b>Hacerlo con el notebook</b></summary>${cmdHtml(so1)}<label for="wpeg">Pega la respuesta</label><textarea id="wpeg" class="cons" spellcheck="false" autocapitalize="off"></textarea><button class="b w" data-a="wfPega" style="margin-top:8px">Leer lo pegado</button></details>
  ${canalHtml(t)}
  <h2>3. Aplica y mide de nuevo</h2>${PASW.map((x, i) => `<div class="paso"><label><input type="checkbox" data-wh="${i}"${w.h?.[i] ? ' checked' : ''}><span>${x[0]}</span></label></div>`).join('')}
  <div id="wres">${resW(t)}</div>`;
}
function resW(t) {
  const w = t.wifi, pr = paresW(t);
  return `${consejosW(t).map(c => `<p class="nota"><b class="ver${c[0]}">${esc(c[1])}</b><br>${esc(c[2])}</p>`).join('')}
  ${pr.length ? `<section class="cres"><p class="ctop">Resultado</p><p class="ctit">${pr.filter(p => cambioW(p)[0] === 0).length} de ${pr.length} ${pr.length === 1 ? 'lugar mejoró' : 'lugares mejoraron'}</p><dl>${pr.map(p => `<dt>${esc(nomP(p, w.pts.indexOf(p)))}</dt><dd>${coma(p.a.mb)} → ${coma(p.d.mb)} Mb/s</dd>`).join('')}</dl></section><button class="b p w grande" data-a="wfMsj">Enviar resultado al cliente</button>
  ${w.an ? '<p class="nota"><b>Quedó en el informe.</b></p><button class="b w" data-a="wfNo">Quitar del informe</button>' : '<button class="b w" data-a="wfInf" style="margin-top:10px">Anotar en el informe</button>'}` : '<p class="mut ch">Cuando un lugar tenga las dos mediciones, aquí aparece el resultado para el cliente.</p>'}`;
}
const msjWif = t => `${saludo(t)}, revisé el WiFi. Así quedó la velocidad:\n\n${paresW(t).map(p => '• ' + lineaW(p, t.wifi.pts.indexOf(p))).join('\n')}${consejosW(t).filter(c => c[0] === 2).map(c => `\n\n${c[1]} ${c[2]}`).join('')}\n\nLa velocidad varía según la hora y cuánta gente esté conectada.${firmaT()}`;
function pdfWifi(t, { h, p, cabe, sal }) {
  const l = puntosW(t); if (!l.length) return; const g = [74, 90, 116], uno = x => x?.mb > 0 ? `${coma(x.mb)} Mb/s${x.ms ? `, ${x.ms} ms` : ''}${x.db ? `, señal ${x.db} dBm` : ''}` : 'sin medir';
  h('Velocidad del WiFi'); if (numE(t.wifi.plan)) p(`Velocidad contratada: ${coma(numE(t.wifi.plan))} Mb/s`);
  l.forEach(x => { cabe(18); const c = x.a?.mb > 0 && x.d?.mb > 0 ? cambioW(x) : null; p(nomP(x, t.wifi.pts.indexOf(x)) + (c ? ': ' + c[1] : ''), { b: 1, col: c ? [[11, 107, 58], g, [179, 20, 29]][c[0]] : [12, 26, 48] }); p(`Antes: ${uno(x.a)}`); if (x.d?.mb > 0) p(`Después: ${uno(x.d)}`); sal(2); });
  p('Mediciones hechas en el lugar. La velocidad varía según la hora y los equipos conectados.', { z: 9, col: g });
}
const actW = () => { const t = actual(); return t?.wifi ? t : null; };
Object.assign(AA, {
  wfMide(b) { // sin esperar: la app sigue respondiendo mientras mide
    if (MIDE) return; const t = actW(), p = t.wifi.pts[+b.dataset.i]; vaciar(); if (navigator.connection?.type === 'cellular' && !b.dataset.ok) { b.dataset.ok = 1; return aviso('Estás con datos móviles. Conéctate al WiFi del cliente, o toca otra vez para medir igual.'); }
    medirPunto(t, p, b.dataset.v).catch(x => { console.error(x); MIDE = null; if (DEK) pintar(1); aviso('La medición no terminó. Intenta de nuevo.'); });
  },
  async wfMas() { const t = actW(); await vaciar(); if (t.wifi.pts.length >= 20) return aviso('Máximo 20 lugares.'); t.wifi.pts.push({ id: uid(), lug: '' }); await guardar('trabajos', t); pintar(1); },
  async wfQuita(b) { const t = actW(), p = t.wifi.pts[+b.dataset.i]; if ((p.a || p.d || p.lug) && !b.dataset.s) { b.dataset.s = 1; return aviso('Toca otra vez para quitarlo.'); } await vaciar(); t.wifi.pts.splice(+b.dataset.i, 1); await guardar('trabajos', t); pintar(1); },
  async wfScan(b) { const x = b.textContent; await vaciar(); await AA.verPerimetro(b); if (b.isConnected) { b.disabled = false; b.textContent = x; } },
  async wfPega() { const t = actW(), v = $('#wpeg').value; if (!v.trim()) return aviso('Pega primero la respuesta del comando.'); const r = leerWifi(v); if (!r) return aviso('No reconozco esas redes. Copia la respuesta completa.'); t.wifi.scan = r; await guardar('trabajos', t); pintar(1); aviso(`${r.redes.length} redes leídas.`); },
  async wfMsj() { await vaciar(); await comparte(msjWif(actW())); },
  async wfInf() {
    const t = actW(), w = t.wifi; await vaciar(); quitaL(t, w); const e = eligeCanal(scanDe(t), w.ssid), cs = consejosW(t).filter(c => c[0] === 2);
    anotaL(t, w, [['hecho', 'Se ajustó el WiFi y se midió la velocidad antes y después:'], ...paresW(t).map(p => ['hecho', '- ' + lineaW(p, w.pts.indexOf(p))]), ...cs.map(c => ['recom', `${c[1]} ${c[2]}`]), ...(e?.b2.lleno ? [['recom', 'Usar 5 GHz en los equipos que lo permitan: los canales de 2,4 GHz están ocupados por redes vecinas.']] : [])]);
    if (await guardar('trabajos', t)) { pintar(1); aviso('Anotado en el informe.'); }
  },
  async wfNo() { const t = actW(); quitaL(t, t.wifi); await guardar('trabajos', t); pintar(1); }
});
document.addEventListener('input', e => {
  const d = e.target.dataset, v = e.target.value, t = (d.wf || d.wp) && actW(); if (!t || d.wf === 'ssid') return;
  if (d.wf) t.wifi[d.wf] = v; else { const p = t.wifi.pts[+d.wp]; if (!p) return; if (d.k2 === 'lug') p.lug = v; else { const n = numE(v), o = p[d.v] ||= {}; if (n === null || n === 0) delete o[d.k2]; else o[d.k2] = d.k2 === 'db' ? -Math.min(100, Math.abs(Math.round(n))) : Math.min(1e5, Math.abs(n)); if (d.k2 === 'mb') delete o.ms; o.f = Date.now(); } }
  despues('trabajos', t);
});
document.addEventListener('change', async e => {
  const d = e.target.dataset, t = (d.wf || d.wp || d.wh) && actW(); if (!t) return;
  if (d.wh) { (t.wifi.h ||= {})[d.wh] = e.target.checked ? 1 : 0; return guardar('trabajos', t); }
  if (d.wf === 'ssid') { t.wifi.ssid = e.target.value; await guardar('trabajos', t); pintar(1); return $('#wssid')?.focus({ preventScroll: true }); }
  // Se actualizan solo los resultados, y un instante después, para no perder el foco ni el toque en un botón
  setTimeout(() => { if (actW() !== t || !$('#wres')) return; t.wifi.pts.forEach((p, i) => { const x = $('#wc' + i); if (x) x.innerHTML = cmpW(p); }); $('#wres').innerHTML = resW(t); }, 400);
});

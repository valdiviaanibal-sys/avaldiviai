'use strict';
/* Auditoría de seguridad: junta todo (red, claves, costumbres) en un puntaje y un plan. */
const VEND = [['hikvision', 'Hikvision'], ['dahua', 'Dahua'], ['tp-link', 'TP-Link'], ['tplink', 'TP-Link'], ['d-link', 'D-Link'], ['dlink', 'D-Link'], ['mikrotik', 'MikroTik'], ['routerboard', 'MikroTik'], ['huawei', 'Huawei'], ['zte', 'ZTE'], ['tenda', 'Tenda'], ['ubiquiti', 'Ubiquiti'], ['cisco', 'Cisco'], ['netgear', 'Netgear'], ['totolink', 'Totolink'], ['nexxt', 'Nexxt'], ['mercusys', 'Mercusys'], ['xiaomi', 'Xiaomi'], ['technicolor', 'Technicolor'], ['arris', 'Arris'], ['reolink', 'Reolink'], ['tenvis', 'Tenvis']];
// Avisos por equipo que no salen del puerto: equipos que suelen traer clave de fábrica
function avisosEquipos(t) {
  const eq = new Map(); [...(t.escaneos || [])].forEach(e => e.hosts.forEach(h => eq.set(h.ip, h)));
  const out = [], vistos = new Set();
  eq.forEach(h => {
    const txt = ((h.fab || '') + ' ' + (h.nom || '') + ' ' + (h.ptos || []).map(p => p.v).join(' ')).toLowerCase();
    const v = VEND.find(x => txt.includes(x[0]));
    if (v && !vistos.has(v[1])) { vistos.add(v[1]); out.push([3, `Confirmar que se cambió la clave de fábrica del equipo ${v[1]} (${h.ip}).`]); }
  });
  return out;
}
// ¿Hay algo que auditar ya medido?
const evaluado = t => !!(t.escaneos?.length || t.claves?.length || t.diag || Object.values(t.pract || {}).some(Boolean));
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
  ${ev ? `<h2>Resumen</h2>${resumenPlan(t)}<button class="b p w grande" data-a="tab" data-v="inf" style="margin-top:12px">Ver informe y enviarlo</button>` : ''}`;
}
const resumenPlan = t => { const p = plan(t), c = (n, l, cl) => l.length ? `<p class="${cl}"><b>${n}: ${l.length}</b></p>` : ''; return `${c('Hoy', p.h, 'ver3')}${c('Esta semana', p.s, 'ver2')}${c('Está bien', p.b, 'ver0')}` || '<p class="mut">Sin observaciones.</p>'; };
const AA = { irPract() { const t = actual(); tab[t.id] = 'cla'; pintar(1); setTimeout(() => [...document.querySelectorAll('h2')].find(h => h.textContent.includes('Costumbres'))?.scrollIntoView(), 60); } };

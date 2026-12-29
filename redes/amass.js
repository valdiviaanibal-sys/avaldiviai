'use strict';
/* Buscar más subdominios: comandos para Amass (notebook) o Findomain (Termux) y lectura del resultado.
   La app comprueba cada nombre en el DNS: lo que ya no responde se cuenta aparte, nunca como activo. */
const AMAX = 500, AMURL = 'https://github.com/owasp-amass/amass/releases/latest/download/amass_';
const amCmd = (so, d) => so === 'w' ? [`cd $HOME; mkdir amass -Force; curl.exe -L -o amass.tar.gz ${AMURL}windows_amd64.tar.gz; tar -xf amass.tar.gz -C amass --strip-components=1; .\\amass\\amass.exe --version`, `cd $HOME; .\\amass\\amass.exe enum -d ${d} -timeout 5; .\\amass\\amass.exe subs -d ${d} -names -o ${d}.txt; Stop-Process -Name amass -ErrorAction SilentlyContinue; Get-Content ${d}.txt | Set-Clipboard; Get-Content ${d}.txt`]
  : so === 'l' ? [`mkdir -p ~/amass && curl -fL ${AMURL}linux_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz | tar xz -C ~/amass --strip-components=1 && ~/amass/amass --version`, `~/amass/amass enum -d ${d} -timeout 5; ~/amass/amass subs -d ${d} -names -o ~/${d}.txt; pkill -x amass; cat ~/${d}.txt`]
  : ['pkg install -y findomain', `findomain -q -t ${d} | tee ~/${d}.txt; termux-clipboard-set < ~/${d}.txt`];
// Sirve la salida de Amass 3, 4 y 5, Findomain, Subfinder o una lista cualquiera: solo importan los nombres del dominio
function leerNombres(txt, rz) {
  const s = String(txt || '').slice(0, 5e6).replace(/\x1b\[[\d;]*[A-Za-z]/g, '').toLowerCase(), l = new Set(), otros = new Set(); let comando = false;
  for (const lin of s.split(/\r?\n/)) {
    if (/\b(amass(\.exe)?["']?\s+(enum|subs)|findomain)\s+-/.test(lin)) { comando = true; continue; }
    for (const m of lin.matchAll(/(?:^|[^a-z0-9._@-])((?:\*\.)?(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?\.){1,20}[a-z][a-z0-9-]{1,62})\.?(?=$|[^a-z0-9._@-])/g)) {
      const h = m[1].replace(/^\*\./, ''); if (h.length > 253) continue;
      if (h.endsWith('.' + rz)) { if (h !== 'www.' + rz && !h.split('.').some(x => x[0] === '_')) l.add(h); } else if (h !== rz) otros.add(raizDom(h));
    }
  }
  return { l: [...l].sort(), otro: l.size ? '' : [...otros][0] || '', comando };
}
let AMA = null; // { tid, ab: abierto, va: [hechos, total] }
async function sumaNombres(e, l, avisa) {
  const R = { ...e, nombres: e.subs.map(x => x.h), mas: [...new Set([...(e.mas || []), ...l])].slice(0, AMAX), hall: [], falta: [], avisa }; await verSubs(e.dom, R);
  if (R.falta.length) return null; // con mala señal no se toca lo que ya estaba guardado
  const antes = new Set(e.subs.map(x => x.h)), viv = new Set(R.subs.map(x => x.h)), leidos = l.slice(0, AMAX);
  return { subs: R.subs, comodin: R.comodin, mas: R.mas, hall: [...e.hall.filter(x => x.a !== 'subs'), ...R.hall], falta: e.falta.filter(x => !/subdom/i.test(x)), masR: { f: Date.now(), n: l.length, nuevos: R.subs.map(x => x.h).filter(h => !antes.has(h)), ya: leidos.filter(h => antes.has(h) && viv.has(h)).length, muertos: leidos.filter(h => !viv.has(h)).length, corto: l.length > AMAX || R.mas.length < new Set([...(e.mas || []), ...l]).size } };
}
const cuantos = (n, u, v) => `${n} ${n === 1 ? u : v}`;
function resAma(r) {
  const nu = r.nuevos;
  return `<div class="ex niv0"><p class="etit">${nu.length ? cuantos(nu.length, 'subdominio nuevo', 'subdominios nuevos') : 'Sin subdominios nuevos'}</p>${nu.length ? `<ul class="lis elis">${nu.slice(0, 30).map(h => `<li><b>${esc(h)}</b></li>`).join('')}</ul>${nu.length > 30 ? `<p class="mut ch">Y ${nu.length - 30} más, en la lista de abajo.</p>` : ''}` : ''}<p>De ${cuantos(r.n, 'nombre leído', 'nombres leídos')}: ${r.ya} ya ${r.ya === 1 ? 'aparecía' : 'aparecían'} y ${r.muertos} ${r.muertos === 1 ? 'no responde' : 'no responden'} hoy.</p>${r.corto ? `<p class="ver2">Se comprobaron los primeros ${AMAX}.</p>` : ''}<p class="mut ch">Leído el ${fecha(r.f)} a las ${hora(r.f)}.</p></div>`;
}
function amaHtml(t) {
  const e = t.expo, y = AMA?.tid === t.id ? AMA : {}, d = raizDom(e.dom), so1 = SO[D.conf.so] ? D.conf.so : 'm', c = amCmd(so1, d), r = e.masR;
  if (y.va) return `<h2 id="ama" style="scroll-margin-top:96px">Buscar más subdominios</h2><div class="nota" role="status"><b id="amaf">Comprobando ${y.va[0]} de ${y.va[1]}</b><div class="bar"><i id="amab" style="width:${Math.max(2, 100 * y.va[0] / y.va[1])}%"></i></div></div>`;
  return `<h2 id="ama" style="scroll-margin-top:96px">Buscar más subdominios</h2>${r ? resAma(r) : ''}${y.ab ? `${so()}<p>${so1 === 'm' ? 'Amass no tiene versión para Android. En Termux se usa <b>Findomain</b>, que también busca en fuentes públicas.' : '<b>Amass</b> reúne nombres desde muchas fuentes públicas. Puede tardar varios minutos.'}</p>
  <details class="nota"><summary><b>Instalar la primera vez</b></summary>${so1 === 'w' ? '<p>En PowerShell:</p>' : ''}${cmdHtml(c[0])}</details>
  <p><b>1. Busca</b></p>${cmdHtml(c[1])}<p class="mut ch">${so1 === 'l' ? `Al final muestra los nombres y los guarda en ${esc(d)}.txt.` : `Al final muestra los nombres y los deja copiados.${so1 === 'm' ? ' Si no se copiaron, selecciónalos en Termux.' : ''}`}${so1 === 'm' ? '' : ' Si la app está en otro equipo, mándate ese archivo.'}</p>
  <label for="amt">2. Pega el resultado</label><textarea id="amt" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="correo.${esc(d)}"></textarea><button class="b p w" data-a="amLee" style="margin-top:10px">Comprobar los nombres</button><button class="b w" data-a="amArch" style="margin-top:10px">Abrir el archivo .txt</button>` : `<p class="mut ch">${r ? '' : 'La revisión ya probó los nombres más comunes. Amass encuentra otros que no se adivinan.'}</p><button class="b w" data-a="amAbre">${r ? 'Buscar otra vez' : 'Buscar con Amass'}</button>`}`;
}
function leeAma(txt) {
  const t = actual(), e = t?.expo; if (e?.v !== 2) return; if (AMA?.va || EXPO) return aviso('Ya hay una revisión en marcha.');
  const rz = raizDom(e.dom), r = leerNombres(txt, rz);
  if (!r.l.length) return aviso(r.otro ? `Esos nombres son de ${r.otro}, no de ${rz}.` : r.comando ? 'Eso es el comando. Ejecútalo en la terminal y pega lo que responde.' : `No encontré subdominios de ${rz} en ese texto.`);
  const E = AMA = { tid: t.id, ab: true, va: [0, r.l.length] }, ver = () => { if (ruta === 't-' + t.id) pintar(1); }; ver(); const guarda = txt;
  // Corre aparte para no bloquear los demás botones
  (async () => {
    let x = null; try { x = await sumaNombres(e, r.l, (a, b) => { E.va = [a, b]; const f = document.querySelector('#amaf'), g = document.querySelector('#amab'); if (f && g && ruta === 't-' + t.id) { f.textContent = `Comprobando ${a} de ${b}`; g.style.width = Math.max(2, 100 * a / b) + '%'; } }); } catch (q) { console.error(q); }
    if (AMA !== E) return; AMA = { tid: t.id, ab: !x }; if (!DEK || !D.trabajos.has(t.id)) return;
    if (!x) { ver(); const c = document.querySelector('#amt'); if (c && ruta === 't-' + t.id) c.value = guarda; return aviso('Muchos nombres no respondieron. Revisa tu internet e intenta de nuevo. No se cambió nada.'); }
    if (t.expo !== e) return ver(); Object.assign(e, x); await guardar('trabajos', t); ver(); if (ruta === 't-' + t.id) document.querySelector('#ama')?.scrollIntoView({ block: 'start' });
    aviso(x.masR.nuevos.length ? `${cuantos(x.masR.nuevos.length, 'subdominio nuevo', 'subdominios nuevos')}.` : 'No aparecieron subdominios nuevos.');
  })();
}
Object.assign(AA, {
  amAbre() { AMA = { tid: actual().id, ab: true }; pintar(1); },
  amLee() { const v = document.querySelector('#amt').value; if (!v.trim()) return aviso('Pega primero los nombres que entregó el comando.'); leeAma(v); },
  amArch() { const i = document.createElement('input'), id = actual().id; i.type = 'file'; i.accept = '.txt,.json,.csv,text/plain'; i.onchange = async () => { const f = i.files[0]; if (!f) return; if (f.size > 5e6) return aviso('Ese archivo es demasiado grande.'); try { const x = await f.text(); if (DEK && actual()?.id === id) leeAma(x); } catch (e) { aviso('No pude abrir el archivo.'); } }; i.click(); }
});

/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
{
const $ = id => document.getElementById(id), hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CAMPOS = ['codigo', 'producto', 'formato', 'precio', 'normal', 'estilo', 'sello', 'desde', 'hasta', 'stock', 'medida', 'qr', 'unidades', 'zoom', 'alto', 'letra', 'numeros', 'foto', 'foto2', 'orden', 'sinqr', 'web', 'lista'];
const DEMO = ['OFERTA', 'MAYORISTA', 'FUTURO', 'LIQUIDACION', 'FRESCO', 'FIESTAS'].map((estilo, i) => ({ id: 'demo' + i, demo: true, orden: i, producto: 'Papas fritas artesanales', formato: '180 g', precio: '2 X $ 2.990', estilo })).concat([['ASADO', 'Longaniza de campo', '1 kg', '$ 5.990'], ['LIMPIEZA', 'Detergente líquido', '3 L', '$ 6.990'], ['ESCOLAR', 'Cuaderno universitario', '100 hojas', '3 X $ 2.500']].map(([estilo, producto, formato, precio], i) => ({ id: 'demo' + (i + 6), demo: true, orden: i + 6, producto, formato, precio, estilo })));
const E = { items: [], actual: null, vista: 'Lista', formato: 'media', ppum: 'chico', sel: new Map(), logo: null, fuentes: null, db: null, assets: null, bajar: null, claude: null, vec: {}, ajustes: {}, perfil: null };
const N = window.NUBE || null, puede = q => !N || !!E.perfil && (E.perfil.admin || q === 'ver' || !!E.perfil['p_' + q]);
E.urlFoto = id => N ? N.urlFoto(id) : '/_blob/' + id;

// ------------------------------------------------------------------ fotos y guardado local
const idb = new Promise(ok => { try { const r = indexedDB.open('cartnube-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const enMem = new Map();                              // si el equipo no deja guardar, la foto queda en memoria hasta subirla
const fotoLocal = async (k, v) => {
  const d = await idb, r = !d ? null : await new Promise(ok => { try { const x = d.transaction('f', v ? 'readwrite' : 'readonly'), q = v ? x.objectStore('f').put(v, k) : x.objectStore('f').get(k); let r; q.onsuccess = () => { r = v ? true : q.result; if (!v) ok(r); }; x.oncomplete = () => ok(r); x.onerror = x.onabort = () => ok(null); } catch { ok(null); } });
  if (v) { r ? enMem.delete(k) : enMem.set(k, v); return r; } return r ?? enMem.get(k) ?? null;
};
const memoria = new Map();
const deBlob = b => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => ok(i); i.onerror = () => no(new Error('imagen dañada')); i.src = u; });
const deUrl = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no cargó la foto')); i.src = u; });
function verFoto(f) {
  if (!f) return null; if (f.v) return Vectores.imagen(f.v); const k = f.k || f.id || f.url;
  if (memoria.size > 260) memoria.delete(memoria.keys().next().value);
  if (!memoria.has(k)) memoria.set(k, (async () => {
    let img = null, b = f.k && await fotoLocal(f.k);
    if (!b && f.id) { try { const r = await fetch(E.urlFoto(f.id)); if (r.ok) { b = await r.blob(); if (f.k) fotoLocal(f.k, b); } } catch { } }
    img = b ? await deBlob(b) : await deUrl(f.url || E.urlFoto(f.id));
    img.recortada = f.url ? true : f.recortada !== false; return img;
  })().catch(() => { memoria.delete(k); return null; }));
  return memoria.get(k);
}
const fotosDe = async p => { const l = (await Promise.all([verFoto(p.foto), verFoto(p.foto2)])).filter(Boolean); return l.length ? l : [await Vectores.imagen(Vectores.de(p).icono)]; };
/* QR de arriba: el propio del cartel, o el que definió el administrador. */
function enlaceQR(p) {
  if (p.sinqr) return ''; if (p.qr) return p.qr; const q = E.ajustes.qr || {}, v = String(q.valor || '');
  if (q.modo === 'wa' && v) return `https://wa.me/${v.replace(/\D/g, '')}` + (p.producto ? '?text=' + encodeURIComponent('Hola, me interesa: ' + p.producto) : ''); if (q.modo === 'link' && v) return v;
  return N ? N.ofertas() + (p.id && p.web !== 'no' && !p.demo ? '&' + p.id : '') : '';
}
const conQR = p => ({ ...p, qr: enlaceQR(p) });
const limpio = p => Object.fromEntries(CAMPOS.filter(c => p[c] !== undefined && p[c] !== '' && p[c] !== null).map(c => [c, p[c]]));
/* Se guarda en dos lugares. "Guardado en este equipo" solo se dice si al menos uno resultó. */
let espacio = true, relojE;
function guardarLocal() {
  const d = { t: Date.now(), items: E.items.filter(p => !p.demo), borrados: E.borrados, formato: E.formato, medida2: E.ppum, guias: E.guias }; let ok = false; try { localStorage.setItem('cartnube.v1', JSON.stringify(d)); ok = true; } catch { }
  clearTimeout(relojE); const otra = async () => { const r = await fotoLocal('estado', JSON.parse(JSON.stringify(d))); const antes = espacio; espacio = ok || r === true; if (espacio !== antes || !espacio) estado(espacio ? textoNube() : SINESPACIO); }; if (ok) relojE = setTimeout(otra, 400); else return otra();
}
const SINESPACIO = 'El equipo no tiene espacio: no cierres la app hasta que diga Todo guardado';
const sinFoto = p => !!N && !p.demo && !p.pend && ['foto', 'foto2'].some(c => p[c]?.k && !p[c].id);
const textoNube = () => { if (!E.db) return 'Guardado en este equipo'; const f = E.items.filter(sinFoto).length; return E.items.some(q => q.pend) ? 'Guardando' : f ? `Guardado, pero falta subir ${f} ${f === 1 ? 'foto' : 'fotos'}` : 'Todo guardado'; };
E.borrados = [];

const cola = new Map();
function estado(t) { $('est').textContent = t; }
function guardar(p) {                                // local al tiro; en la nube tras una pausa
  if (p.demo) { delete p.demo; p.id = nuevoId(); E.items = E.items.filter(q => !q.demo); if (!E.items.includes(p)) E.items.push(p); }
  p.pend = true; guardarLocal(); if (!E.db) { estado('Guardado en este equipo'); return; }
  estado('Guardando'); clearTimeout(cola.get(p.id)); cola.set(p.id, setTimeout(() => subir(p), 700));
}
const enCurso = new Set();
async function subir(p) {
  if (enCurso.has(p.id)) { cola.set(p.id, setTimeout(() => subir(p), 500)); return; }
  enCurso.add(p.id);
  try {
    for (const c of ['foto', 'foto2']) if (p[c]?.k && !p[c].id && E.assets) { const b = await fotoLocal(p[c].k); if (b) p[c] = { ...p[c], id: (await E.assets.upload(b)).id }; }
    /* Solo viaja lo que cambió aquí: si otra persona cambió otro dato del mismo cartel, se conservan los dos. */
    const mio = structuredClone(limpio(p)), fin = E.db.mezclar ? await E.db.mezclar(p.id, p.base || null, mio) : (await E.db.doc('carteles/' + p.id).set(mio), mio), ahora = limpio(p), igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), sigue = CAMPOS.some(c => !igual(ahora[c], mio[c])); let ajeno = false;
    CAMPOS.forEach(c => { if (igual(ahora[c], mio[c]) && !igual(fin[c], mio[c])) { ajeno = true; if (fin[c] === undefined) delete p[c]; else p[c] = structuredClone(fin[c]); } }); p.base = structuredClone(fin);
    if (!sigue || !E.items.includes(p)) delete p.pend; else cola.set(p.id, setTimeout(() => subir(p), 300));
    if (ajeno) { pintarLista(); if (E.vista === 'Editar' && actual() === p) llenar(); } estado(textoNube()); guardarLocal(); if (E.vista === 'Editar' && actual() === p) revision(p);
  } catch (e) {
    const red = navigator.onLine === false || /fetch|network|load failed|conexi/i.test(e.message || '');
    if (e.permiso) estado('No tienes permiso: el cambio quedó solo en este equipo'); else { estado(!espacio ? SINESPACIO : red ? 'Sin conexión, guardado en este equipo' : 'La nube no aceptó el cambio; se reintentará'); cola.set(p.id, setTimeout(() => subir(p), 15000)); }
  }
  finally { enCurso.delete(p.id); }
}
async function quitarNube(id) { if (!E.db) return; try { await E.db.doc('carteles/' + id).delete(); E.borrados = E.borrados.filter(b => b !== id); guardarLocal(); } catch { } }

// ------------------------------------------------------------------ revisión
function revisar(p) {
  const a = [], pr = Motor.leerPrecio(p.precio), um = Motor.ppum(p);
  if (!p.producto) a.push('Falta el nombre del producto');
  if (!p.precio) a.push('Falta el precio'); else if (pr.libre !== undefined) a.push('El precio no trae un monto en pesos');
  
  if (p.normal && !Motor.ahorro(p)) a.push('El precio normal no es mayor que la oferta');
  if (!p.hasta && !p.stock) a.push('Falta la vigencia de la oferta'); else if (p.hasta && p.hasta < hoy()) a.push('La oferta ya venció');
  if (sinFoto(p)) a.push('La foto no está en la nube: vuelve a subirla');
  if (cambioPrecio(p)) a.push('El precio de tu lista cambió');
  if (p.desde && p.hasta && p.desde > p.hasta) a.push('La fecha de inicio es posterior al término');
  if (p.qr && !/^https?:\/\/\S+\.\S+/.test(p.qr)) a.push('El enlace del QR debe partir con https://');
  if (E.ppum !== 'no' && !um.texto && um.motivo !== 'desactivado' && p.precio && p.formato) a.push('Sin precio por medida: ' + um.motivo);
  if (!p.formato && E.ppum !== 'no') a.push('Falta el formato, no se puede calcular el precio por kilo o litro');
  return a;
}

// ------------------------------------------------------------------ dibujo
async function pintar(cv, p, formato = 'media', ancho = 560) {
  const z = Motor.lienzo(formato), ficha = cv._t = {}, fotos = await fotosDe(p); if (cv._t !== ficha) return;
  cv.width = Math.round(ancho); cv.height = Math.round(ancho * z.H / z.W);
  return Motor.dibujar(cv.getContext('2d'), conQR(p), { W: z.W, H: z.H, s: cv.width / z.W, logo: E.logo, fotos, ppum: E.ppum, vec: E.vec });
}
const ojo = new IntersectionObserver(es => es.forEach(e => { const c = e.target; if (e.isIntersecting) { if (!c._listo && c._p) { c._listo = true; pintar(c, c._p); } } else if (c._listo) { c._listo = false; c._t = null; c.width = c.height = 1; } }), { rootMargin: '500px' });
const nodos = new Map();
function pintarLista() {
  const q = $('buscar').value.trim().toLowerCase(), ver = E.items.filter(p => !q || `${p.producto} ${p.codigo}`.toLowerCase().includes(q)), vivos = new Set(ver.map(p => p.id));
  $('demo').hidden = !E.items.some(p => p.demo); $('buscar').hidden = E.items.length < 8 && !q;
  alertas(); $('cuenta').textContent = E.items.some(p => p.demo) ? 'Ejemplos' : E.items.length === 1 ? '1 cartel' : `${E.items.length} carteles`;
  for (const [id, n] of nodos) if (!vivos.has(id)) { ojo.unobserve(n.cv); n.b.remove(); nodos.delete(id); }
  ver.forEach((p, i) => {
    let n = nodos.get(p.id);
    if (!n) { const b = document.createElement('button'), cv = document.createElement('canvas'), t = document.createElement('b'), a = document.createElement('span'); b.className = 'cartel'; b.append(cv, t, a); b.onclick = () => editar(p.id); n = { b, cv, t, a }; nodos.set(p.id, n); }
    const h = JSON.stringify(limpio(p)) + E.ppum + E.version + JSON.stringify(E.ajustes.qr || 0);
    if (n.h !== h) { n.h = h; n.cv._p = p; n.cv._listo = false; ojo.unobserve(n.cv); ojo.observe(n.cv); n.t.textContent = p.producto || 'Sin nombre'; }
    { const v = revisar(p), x = v.length ? v[0] + (v.length > 1 ? ` y ${v.length - 1} más` : '') : 'Listo para imprimir'; if (n.a.textContent !== x) { n.a.textContent = x; n.a.className = 'nota' + (v.length ? '' : ' ok'); } }
    n.b.classList.toggle('sel', E.actual === p.id && E.vista === 'Editar');
    if ($('lista').children[i] !== n.b) $('lista').insertBefore(n.b, $('lista').children[i] || null);
  });
}
E.version = 0;

// ------------------------------------------------------------------ secciones que se minimizan
{
  let g = {}; try { g = JSON.parse(localStorage.cartnubePliegues || '{}'); } catch { }
  document.querySelectorAll('.op[data-k]').forEach(o => {
    const d = document.createElement('details'), s = document.createElement('summary'), c = document.createElement('div'), t = o.querySelector(':scope>h3'); d.className = 'pl'; d.dataset.k = o.dataset.k; d.open = !!o.dataset.a; c.className = 'cuerpo';
    s.append(t); s.insertAdjacentHTML('beforeend', '<svg class="i ch"><path d="m6 9 6 6 6-6"/></svg>'); c.append(...o.childNodes); d.append(s, c); o.append(d); o.classList.add('plegada');
  });
  document.querySelectorAll('details.pl').forEach(d => { const k = d.dataset.k; if (k in g) d.open = g[k]; d.querySelector('summary').addEventListener('click', () => setTimeout(() => { g[k] = d.open; try { localStorage.cartnubePliegues = JSON.stringify(g); } catch { } })); });
}

// ------------------------------------------------------------------ autoría
{ const a = new Date().getFullYear(); document.querySelectorAll('.vista').forEach(v => { const f = document.createElement('footer'); f.className = 'pie'; f.innerHTML = `© 2026${a > 2026 ? '-' + a : ''} Anibal Valdivia.<br>Todos los derechos reservados.`; v.append(f); }); }

// ------------------------------------------------------------------ navegación
const ancha = matchMedia('(min-width:940px)');
function ir(v, sinNota) {
  if (!sinNota) anotar(v);
  E.vista = v; const lado = v === 'Lista' && ancha.matches ? (E.actual && E.items.some(p => p.id === E.actual) ? 'Editar' : E.items[0] ? (E.actual = E.items[0].id, 'Editar') : 'Agregar') : v; E.vista = lado;
  for (const n of ['Lista', 'Editar', 'Agregar', 'Catalogos', 'Imprimir', 'Panel']) $('v' + n).hidden = n !== lado;
  limpiarVacios(); lado === 'Panel' ? $('cuenta-b').setAttribute('aria-current', 'page') : $('cuenta-b').removeAttribute('aria-current');
  document.querySelectorAll('nav button').forEach(b => { const s = b.dataset.v === lado || (lado === 'Editar' && b.dataset.v === 'Lista'); s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  if (lado === 'Editar') llenar(); if (lado === 'Imprimir') imprimir(); if (lado === 'Agregar') verCatalogo(); if (lado === 'Catalogos') verCatalogos(); if (lado === 'Panel') verPanel(); permisos(); pintarLista();
}
/* Volver: el botón Atrás del teléfono recorre lo que se fue abriendo, en vez de cerrar la app.
   El historial del navegador solo lleva la cuenta de pasos; qué hay en cada paso vive aquí. */
let camino = [{ v: 'Lista' }], abiertos = [], hondo = history.state?.n || 0, esperando = false, tocado = false, saliendo = false, relojS;
if (!history.state?.n) history.replaceState({ n: 0 }, '');
function anotar(v) {
  const id = v === 'Editar' ? E.actual : null;
  camino = v === 'Lista' ? [{ v }] : [...camino.filter(x => x.v !== v), { v, id }]; if (camino[0].v !== 'Lista') camino.unshift({ v: 'Lista' }); sincroniza();
}
const pasoDe = d => d.querySelector('[data-volver]');
const pasos = () => !tocado || saliendo ? 0 : camino.length + abiertos.reduce((a, d) => a + (pasoDe(d) ? 2 : 1), 0);
let relojH; function sincroniza() {
  $('volver').hidden = camino.length < 2; $('marca').hidden = camino.length > 1; clearTimeout(relojH);
  relojH = setTimeout(() => { if (esperando) return; const n = pasos(); if (n < hondo) { esperando = true; history.go(n - hondo); } else while (hondo < n) history.pushState({ n: ++hondo }, ''); });
}
function atras() {
  const d = abiertos.at(-1);
  if (d) { const b = pasoDe(d); if (b) b.click(); else d.close(); return true; }
  while (camino.length > 1) { camino.pop(); const x = camino.at(-1); if (x.v === 'Editar') { if (!E.items.some(p => p.id === x.id)) continue; E.actual = x.id; } ir(x.v, true); return true; }
  return false;
}
addEventListener('popstate', e => {
  const m = e.state?.n ?? 0, k = hondo - m; hondo = m; if (esperando) { esperando = false; return sincroniza(); }
  for (let i = 0; i < k; i++) if (!atras()) { saliendo = true; avisar('Toca Atrás otra vez para salir'); clearTimeout(relojS); relojS = setTimeout(() => { saliendo = false; sincroniza(); }, 3500); break; }
  abiertos = abiertos.filter(d => d.open); sincroniza();
});
for (const t of ['click', 'keydown']) addEventListener(t, () => { if (tocado && !saliendo) return; tocado = true; saliendo = false; clearTimeout(relojS); sincroniza(); }, true);
document.querySelectorAll('dialog').forEach(d => {
  new MutationObserver(() => { abiertos = [...abiertos.filter(x => x !== d && x.open), ...(d.open ? [d] : [])]; sincroniza(); }).observe(d, { attributes: true, attributeFilter: ['open'], childList: true, subtree: true });
  d.addEventListener('cancel', e => { const b = pasoDe(d); if (b && e.target === d) { e.preventDefault(); b.click(); } });
});
$('volver').onclick = () => { atras(); sincroniza(); }; sincroniza();
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) ir(b.dataset.v); };
ancha.addEventListener('change', () => ir(E.vista, true));
function permisos() {
  document.querySelectorAll('[data-p]').forEach(e => e.classList.toggle('sinpermiso', !puede(e.dataset.p))); document.querySelectorAll('[data-nube]').forEach(e => e.classList.toggle('sinnube', !N));
  $('ficha').inert = !puede('carteles'); $('ficha').hidden = !puede('carteles'); $('soloVer').hidden = puede('carteles'); $('sinCatPermiso').hidden = puede('catalogos');
}
/* Un cartel que quedó sin ningún dato no se guarda ni se publica. */
const vacio = p => !p.demo && !p.foto && !['producto', 'precio', 'formato', 'codigo', 'normal', 'stock', 'hasta'].some(c => p[c]);
function limpiarVacios() { if (!puede('carteles')) return; const v = E.items.filter(p => vacio(p) && !(E.vista === 'Editar' && p.id === E.actual)); if (!v.length) return; v.forEach(p => { clearTimeout(cola.get(p.id)); E.sel.delete(p.id); E.borrados.push(p.id); quitarNube(p.id); }); E.items = E.items.filter(p => !v.includes(p)); guardarLocal(); }
const editar = id => { E.actual = id; ir('Editar'); $('vEditar').scrollTop = 0; };
const actual = () => E.items.find(p => p.id === E.actual);
let relojT; function avisar(t, accion, fn) { const c = $('tostada'); c.textContent = t; if (accion) { const b = document.createElement('button'); b.textContent = accion; b.onclick = () => { c.hidden = true; fn(); }; c.append(b); } c.hidden = false; clearTimeout(relojT); relojT = setTimeout(() => c.hidden = true, accion ? 7000 : 3500); }

// ------------------------------------------------------------------ editor
$('temas').innerHTML = Object.entries(Motor.TEMAS).map(([k, t]) => `<button data-t="${k}"><i style="background:linear-gradient(115deg,${t.muestra[0]} 58%,${t.muestra[1]} 58%)"></i>${t.nombre}</button>`).join('');
const TXT = ['producto', 'formato', 'precio', 'normal', 'codigo', 'desde', 'hasta', 'stock', 'sello', 'medida', 'qr'];
let cuadro = 0;
function refrescar() { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(() => { const p = actual(); if (!p) return; const g = $('grande'), f = Motor.FORMATOS[E.formato] ? E.formato : 'media', z = Motor.lienzo(f), alto = Math.min(innerHeight * .42, 460), w = Math.min($('vEditar').clientWidth - 32, alto * z.W / z.H); g.style.width = w + 'px'; pintar(g, p, f, w * Math.min(2, devicePixelRatio || 1)).then(r => { if (r && actual() === p) { lleno = { N: r.llenoN, P: r.llenoP }; ajustes(p); } }); revision(p); pintarLista(); }); }
function revision(p) { botonProducto(p); $('resCamp').textContent = Motor.TEMAS[p.estilo]?.nombre || ''; const v = revisar(p), um = Motor.ppum(p); $('avisos').replaceChildren(...[...v, ...(um.texto ? ['Precio por medida calculado: ' + um.texto.toLowerCase()] : []), ...(v.length ? [] : ['Listo para imprimir'])].map(t => { const l = document.createElement('li'); l.textContent = t; return l; })); }
function llenar() {
  const p = actual(); if (!p) return ir('Lista');
  for (const c of TXT) if (document.activeElement !== $('f-' + c)) $('f-' + c).value = p[c] ?? ''; $('f-zoom').value = p.zoom || 100; $('f-alto').value = p.alto || 0; $('f-letra').value = p.letra || 100; $('f-numeros').value = p.numeros || 100; ajustes(p); $('f-sello').placeholder = Motor.TEMAS[p.estilo]?.sello || '';
  $('elegirProd').hidden = !E.cat.length; $('f-sinqr').value = p.sinqr || ''; $('f-web').value = p.web || ''; controles(p); refrescar();
}
/* Lo que el último dibujo informó: si el nombre o el precio ya llegaron a lo más grande que cabe. */
let lleno = {}; const pctTxt = (n, tope) => n === 100 ? 'Automático' : n + ' %' + (tope ? ', es lo máximo que cabe' : '');
function ajustes(p) {
  const a = +p.alto || 0; $('altoTxt').textContent = a ? `${a > 0 ? 'Arriba' : 'Abajo'} ${Math.abs(a)} %` : 'Normal'; $('zoomTxt').textContent = `${p.zoom || 100} %`;
  const le = +p.letra || 100; $('letraTxt').textContent = pctTxt(le, lleno.N); $('letraCero').style.visibility = le === 100 ? 'hidden' : ''; $('letraMenos').disabled = le <= 60; $('letraMas').disabled = le >= 200 || lleno.N;
  const nu = +p.numeros || 100; $('numTxt').textContent = pctTxt(nu, lleno.P); $('numCero').style.visibility = nu === 100 ? 'hidden' : ''; $('numMenos').disabled = nu <= 50; $('numMas').disabled = nu >= 200 || lleno.P;
  $('altoCero').style.visibility = a ? '' : 'hidden'; $('altoBaja').disabled = a <= -100; $('altoSube').disabled = a >= 100;
}
const ponNum = v => { const r = $('f-numeros'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
$('numMas').onclick = () => ponNum(+$('f-numeros').value + 10); $('numMenos').onclick = () => ponNum(+$('f-numeros').value - 10); $('numCero').onclick = () => { ponNum(100); $('f-numeros').focus({ preventScroll: true }); };
const ponLetra = v => { const r = $('f-letra'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
$('letraMas').onclick = () => ponLetra(+$('f-letra').value + 10); $('letraMenos').onclick = () => ponLetra(+$('f-letra').value - 10); $('letraCero').onclick = () => { ponLetra(100); $('f-letra').focus({ preventScroll: true }); };
{ const mover = v => { const r = $('f-alto'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }; $('altoSube').onclick = () => mover(+$('f-alto').value + 10); $('altoBaja').onclick = () => mover(+$('f-alto').value - 10); $('altoCero').onclick = () => { mover(0); $('f-alto').focus({ preventScroll: true }); }; }
function controles(p) {
  document.querySelectorAll('#temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === p.estilo)); { const m = Motor.TEMAS[p.estilo]?.muestra; if (m) $('cambiaDis').firstElementChild.style.background = `linear-gradient(115deg,${m[0]} 58%,${m[1]} 58%)`; }
  $('unidades').innerHTML = [['', 'Auto'], [1, '1'], [2, '2'], [3, '3']].map(([v, t]) => `<button data-u="${v}" aria-pressed="${(p.unidades || '') == v}">${t}</button>`).join('');
  const f = $('fotos'); f.replaceChildren();
  for (const c of ['foto', 'foto2']) if (p[c]) { const d = document.createElement('div'); d.className = 'foto'; f.append(d); verFoto(p[c]).then(i => { if (i) { const m = new Image(); m.src = i.src; m.alt = c === 'foto' ? 'Foto principal' : 'Segunda foto'; d.append(m); } else d.textContent = 'No cargó'; }); }
  const pon = (t, c, varias) => { const l = document.createElement('label'); l.className = 'boton'; l.textContent = t; const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => i.files[0] && ponerFoto(p, c, i.files[0]); l.append(i); f.append(l); };
  pon(p.foto ? 'Cambiar foto' : 'Poner foto', 'foto'); if (p.foto) pon(p.foto2 ? 'Cambiar segunda' : 'Segunda foto', 'foto2');
  const bt = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; f.append(b); };
  if (p.foto?.o) { bt(p.foto.recortada === false ? 'Quitar fondo' : 'Dejar con fondo', () => rehacer(p, p.foto.recortada === false)); if (p.foto.recortada !== false && p.foto.m !== 'ia') bt('Recortar con IA', () => rehacer(p, true, true)); }
  bt('Elegir ilustración', () => { const d = $('dibujos'); d.hidden = !d.hidden; if (!d.hidden) dibujos(p); });
  if (p.foto) bt('Sacar foto', () => cambiar(q => { delete q.foto; delete q.foto2; }));
  if (p.foto2) bt('Sacar segunda', () => { delete p.foto2; guardar(p); llenar(); });
}
function dibujos(p) {
  const g = Vectores.grupos(), c = $('dibCat'); if (!c.options.length) Object.keys(g).forEach(k => c.append(new Option(k, k))); c.value = g[Vectores.de(p).categoria] ? Vectores.de(p).categoria : 'Más dibujos';
  const ver = () => { $('dibLista').replaceChildren(...[...g[c.value]].map(n => { const b = document.createElement('button'), i = new Image(); i.alt = n.replace(/-/g, ' '); Vectores.imagen(n).then(v => i.src = v.src); b.append(i); b.onclick = () => { $('dibujos').hidden = true; cambiar(q => { q.foto = { v: n }; delete q.foto2; }); }; return b; })); }; c.onchange = ver; ver();
}
$('ficha').addEventListener('input', e => { const p = actual(), c = e.target.id?.slice(2); if (!p || !e.target.id.startsWith('f-')) return; if (c === 'zoom') p.zoom = +e.target.value; else if (c === 'numeros') p.numeros = +e.target.value === 100 ? '' : +e.target.value; else if (c === 'letra') p.letra = +e.target.value === 100 ? '' : +e.target.value; else if (c === 'alto') p.alto = +e.target.value || ''; else p[c] = c === 'stock' ? e.target.value.replace(/\D/g, '') : e.target.value; const eraDemo = p.demo; guardar(p); if (eraDemo) E.actual = p.id; ajustes(p); refrescar(); });
$('f-precio').onblur = $('f-normal').onblur = e => { const v = e.target.value.trim(); if (/^\d[\d.]*$/.test(v)) { e.target.value = '$ ' + (+v.replace(/\./g, '')).toLocaleString('es-CL', { useGrouping: 'always' }); e.target.dispatchEvent(new Event('input', { bubbles: true })); } };
const cambiar = fn => { const p = actual(); if (!p) return; fn(p); guardar(p); E.actual = p.id; llenar(); };
/* Todos los diseños, dibujados con el cartel que se está editando. */
function verDisenos() {
  const p = actual(); if (!p || !puede('carteles')) return; const g = nodo('div', { id: 'disenos' });
  g.append(...Object.entries(Motor.TEMAS).map(([k, t]) => { const c = nodo('canvas'), b = nodo('button', { type: 'button', onclick: () => { const antes = p.estilo; $('ventana').close(); if (antes === k) return; E.actual = p.id; cambiar(q => q.estilo = k); const n = actual(); avisar('Diseño ' + t.nombre, 'Deshacer', () => { if (!E.items.includes(n)) return; n.estilo = antes; guardar(n); if (actual() === n && E.vista === 'Editar') llenar(); else pintarLista(); }); } }, c, nodo('span', {}, t.nombre)); b.dataset.t = k; b.setAttribute('aria-pressed', k === p.estilo); c._p = { ...p, estilo: k, sello: p.sello }; ojo.observe(c); return b; }));
  ventana('Elige el diseño', g); g.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' });
}
$('ventana').addEventListener('close', () => { $('venCuerpo').querySelectorAll('canvas').forEach(c => ojo.unobserve(c)); });
$('temasTodos').textContent = `Ver los ${Object.keys(Motor.TEMAS).length} diseños`; $('temasTodos').onclick = $('cambiaDis').onclick = () => verDisenos();
/* Vista previa que se puede minimizar para tener más espacio. */
{ const b = $('previaMin'), t = s => { $('grande').hidden = !s; b.setAttribute('aria-expanded', s); b.querySelector('span').textContent = s ? 'Minimizar' : 'Ver cartel'; try { localStorage.cartnubePrevia = s ? '' : 'no'; } catch { } }; let ini = true; try { ini = localStorage.cartnubePrevia !== 'no'; } catch { } t(ini); b.onclick = () => t($('grande').hidden); }

// ------------------------------------------------------------------ elegir un producto y completar el cartel
const datosDe = p => [[p.precio || 'Sin precio', 'b'], [p.formato, 'span'], [p.codigo && 'Cód. ' + p.codigo, 'span']].filter(x => x[0]).map(([t, e]) => { const n = document.createElement(e); n.textContent = t; return n; });
function filaProducto(p, fn, foto = true) {
  const b = document.createElement('button'), t = document.createElement('span'), n = document.createElement('span'), s = document.createElement('small'); b.type = 'button'; n.className = 'nom'; n.textContent = p.producto; s.append(...datosDe(p)); t.append(n, s);
  if (foto) { const im = new Image(); im.className = 'mini'; im.alt = ''; (p.foto ? verFoto(p.foto) : Promise.resolve(null)).then(v => v || Vectores.imagen(Vectores.de(p).icono)).then(v => im.src = v.src).catch(() => { }); b.append(im); } b.append(t); b.onclick = () => fn(p); return b;
}
const buscarProductos = (texto, cat, foto) => { const q = sinT(texto).split(/\s+/).filter(Boolean); return E.cat.filter(p => (!cat || catDe(p) === cat) && (!foto || (foto === '1') === !!(p.foto && !p.foto.v)) && (!q.length || (t => q.every(x => t.includes(x)))(sinT(`${p.codigo} ${p.barra || ''} ${p.producto} ${p.formato}`)))).sort((a, b) => a.producto.localeCompare(b.producto, 'es') || String(a.codigo).localeCompare(String(b.codigo))); };
let elegirFin = null;
/* Abre el buscador. Devuelve el producto, 'mano' o null si se cerró. */
function elegirProducto(titulo, { mano = false, texto = '' } = {}) {
  const d = $('elegir'); let tope = 40; if (!E.cats) contar(); $('elTit').textContent = titulo; $('elBus').value = texto; $('elFoto').value = ''; $('elMano').hidden = !mano;
  $('elCat').replaceChildren(new Option('Categorías', ''), ...[...E.cats].sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([c, n]) => new Option(`${c} (${n})`, c)));
  return new Promise(ok => {
    elegirFin = v => { elegirFin = null; if (d.open) d.close(); ok(v); };
    const ver = () => { const l = buscarProductos($('elBus').value, $('elCat').value, $('elFoto').value); $('elN').textContent = l.length ? `${l.length.toLocaleString('es-CL')} ${l.length === 1 ? 'producto' : 'productos'}` : 'Ningún producto coincide. Prueba con menos letras o cambia la categoría.'; $('elLista').replaceChildren(...l.slice(0, tope).map(p => { const b = filaProducto(p, x => elegirFin?.(x)); b.className = 'elige'; return b; })); $('elMas').hidden = l.length <= tope; };
    const otra = () => { tope = 40; ver(); d.querySelector('.elCuerpo').scrollTop = 0; }; $('elBus').oninput = otra; $('elCat').onchange = otra; $('elFoto').onchange = otra; $('elMas').onclick = () => { tope += 80; ver(); };
    ver(); d.showModal(); d.querySelector('.elCuerpo').scrollTop = 0; if (matchMedia('(pointer:coarse)').matches) $('elTit').focus?.(); else $('elBus').focus();
  });
}
$('elNo').onclick = () => elegirFin?.(null); $('elMano').onclick = () => elegirFin?.('mano'); $('elegir').addEventListener('close', () => elegirFin?.(null));
/* Completa todo lo que sabe el catálogo. La vigencia se copia del último cartel vigente. */
function completar(x) {
  document.activeElement?.blur?.(); $('sug').hidden = true;
  cambiar(q => {
    q.producto = x.producto; q.formato = x.formato || ''; q.precio = x.precio || ''; q.normal = Motor.ahorro(x) ? x.normal : ''; q.codigo = x.codigo || ''; q.lista = x.precio || '';
    const f = x.foto || (x.codigo && E.items.find(o => o !== q && !o.demo && o.codigo === x.codigo && o.foto)?.foto); if (f) q.foto = f; else delete q.foto; delete q.foto2;
    q.desde = q.desde || hoy(); if (!q.hasta) { const u = E.items.filter(o => o !== q && !o.demo && o.hasta >= hoy()).sort((a, b) => (b.orden || 0) - (a.orden || 0))[0]; if (u) q.hasta = u.hasta; }
  });
}
async function elegirParaCartel() { const r = await elegirProducto('Elegir producto', { mano: true }); if (r === 'mano') { $('f-producto').focus(); return; } if (r) { completar(r); avisar('Cartel completado'); } }
$('elegirProd').onclick = elegirParaCartel;
{
  const c = $('f-producto'), s = $('sug'), ver = () => { const t = c.value.trim(), l = t.length > 1 ? buscarProductos(t).slice(0, 5) : []; s.hidden = !l.length || l.length === 1 && l[0].producto === t && l[0].codigo === $('f-codigo').value; s.replaceChildren(...l.map(p => filaProducto(p, x => { completar(x); avisar('Cartel completado'); }, false))); };
  c.addEventListener('input', ver); c.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== c) s.hidden = true; }, 250));
}
/* Desde el cartel se corrige el nombre en el catálogo o se agrega un producto que no estaba. El precio de oferta no toca el de la lista. */
function botonProducto(p) {
  const b = $('aProd'), v = p.producto && E.cat.find(q => clave(q) === clave(p)), dif = v && p.codigo && (v.producto !== p.producto.trim() || p.formato && v.formato !== p.formato.trim()), nuevo = !v && p.producto && p.precio && E.cat.length;
  b.hidden = p.demo || !puede('productos') || !(dif || nuevo); b.textContent = dif ? 'Corregir este nombre en mis productos' : 'Agregar a mis productos';
  b.onclick = async () => { b.disabled = true; try { await registrar([limpioP(dif ? { ...v, producto: p.producto.trim(), formato: p.formato?.trim() || v.formato, foto: v.foto || p.foto } : { ...p, producto: p.producto.trim() })]); avisar(dif ? 'Nombre corregido en tus productos' : 'Agregado a tus productos'); } finally { b.disabled = false; botonProducto(p); } };
}
$('temas').onclick = e => { const b = e.target.closest('button'); if (b) cambiar(p => p.estilo = b.dataset.t); };
$('unidades').onclick = e => { const b = e.target.closest('button'); if (b) cambiar(p => p.unidades = b.dataset.u); };
$('duplicar').onclick = () => { if (rebote()) return; const p = actual(), n = { ...structuredClone(limpio(p)), id: nuevoId(), orden: Date.now() }; E.items = E.items.filter(q => !q.demo); E.items.push(n); guardar(n); editar(n.id); avisar('Cartel duplicado'); };
$('borrar').onclick = () => { const p = actual(), i = E.items.indexOf(p); E.items.splice(i, 1); E.sel.delete(p.id); clearTimeout(cola.get(p.id)); if (!p.demo) { E.borrados.push(p.id); quitarNube(p.id); } guardarLocal(); E.actual = null; ir('Lista'); avisar('Cartel eliminado', 'Deshacer', () => { E.borrados = E.borrados.filter(b => b !== p.id); E.items.splice(i, 0, p); if (!p.demo) { delete p.base; guardar(p); } editar(p.id); }); };

const aBlob = c => new Promise(ok => c.toBlob(b => ok(b), 'image/webp', .92));
async function guardarImagen(cv, extra) { const k = nuevoId(), b = await aBlob(cv); await fotoLocal(k, b); const i = await deBlob(b); i.recortada = extra.recortada !== false; memoria.set(k, Promise.resolve(i)); return { k, ...extra }; }
async function ponerFoto(p, campo, archivo, silencioso) {
  const m = t => { if (!silencioso) $('fotoMsg').textContent = t; }; m('Leyendo la foto');
  try {
    const img = await deBlob(archivo), o = 'o' + nuevoId(); await fotoLocal(o, await aBlob(Recorte.preparar(img, 1600)));
    let f; try { const r = await Recorte.quitar(img, m); f = await guardarImagen(r.canvas, { o, m: r.metodo }); } catch (e) { f = await guardarImagen(Recorte.preparar(img), { o, recortada: false }); if (!silencioso) avisar('No se pudo quitar el fondo: ' + e.message); }
    p[campo] = f; guardar(p); if (!silencioso) E.actual = p.id; if (actual() === p && E.vista === 'Editar') llenar(); m(''); return true;
  } catch { m('Esa foto no se pudo abrir. Prueba con JPG o PNG.'); return false; }
}
async function rehacer(p, quitar, ia) {
  const b = await fotoLocal(p.foto.o), m = t => $('fotoMsg').textContent = t; if (!b) return avisar('La foto original está en otro equipo; vuelve a subirla');
  try { const img = await deBlob(b); if (!quitar) p.foto = await guardarImagen(Recorte.preparar(img), { o: p.foto.o, recortada: false }); else { const r = await Recorte.quitar(img, m, ia); p.foto = await guardarImagen(r.canvas, { o: p.foto.o, m: r.metodo }); } guardar(p); llenar(); m(''); } catch (e) { m('No se pudo quitar el fondo: ' + e.message); }
}

// ------------------------------------------------------------------ agregar
function sumar(lista) {
  let nuevos = 0, act = 0; if (!lista.length || !puede('carteles')) return; if (lista.length > 400) { avisar('Crea hasta 400 carteles por vez. Para más productos, usa Catálogos.'); lista = lista.slice(0, 400); } E.items = E.items.filter(p => !p.demo);
  lista.forEach((d, i) => { const v = limpio(d), ya = v.codigo && E.items.find(p => p.codigo === v.codigo && p.estilo === (v.estilo || 'OFERTA')); if (ya) { Object.assign(ya, v); guardar(ya); act++; } else { const p = { estilo: 'OFERTA', ...v, id: nuevoId(), orden: Date.now() + i }; const f = !p.foto && v.codigo && E.items.find(q => q.codigo === v.codigo && q.foto); if (f) p.foto = f.foto; E.items.push(p); guardar(p); nuevos++; } });
  ir('Lista'); avisar([nuevos && `${nuevos} ${nuevos === 1 ? 'cartel nuevo' : 'carteles nuevos'}`, act && `${act} actualizados`].filter(Boolean).join(', '));
}
let herrTocada = false;
function herramienta(id, abrir) { document.querySelectorAll('#herr button').forEach(b => { const si = b.dataset.h === id && (abrir ?? $(id).hidden); $(b.dataset.h).hidden = !si; b.setAttribute('aria-expanded', si); }); }
$('herr').onclick = e => { const b = e.target.closest('button'); if (b) { herrTocada = true; herramienta(b.dataset.h); } };
document.querySelectorAll('[data-cierra]').forEach(b => b.onclick = () => { herrTocada = true; herramienta(b.dataset.cierra, false); });
$('pegar-b').onclick = () => { herrTocada = true; ir('Agregar'); herramienta('opPegar', true); $('vAgregar').scrollTop = 0; $('pegado').focus(); };
$('nuevo').onclick = async () => { if (rebote()) return; E.items = E.items.filter(p => !p.demo); const p = { id: nuevoId(), estilo: 'OFERTA', orden: Date.now(), desde: hoy() }; E.items.push(p); guardar(p); editar(p.id); if (E.cat.length) await elegirParaCartel(); else $('f-producto').focus(); };
function leerLinea(l) {
  let s = l.replace(/^[\s\-•*·\d]*[.)]\s+|^[\s\-•*·]+/, '').trim(); if (!s) return null;
  const pr = [...s.matchAll(/(?:(desde)\s+)?(?:(\d{1,2})\s*[xX×]\s*)?\$\s*(\d[\d.]*)(\s*c\/?u)?|(?:(\d{1,2})\s*(?:[xX×]|por)\s*)(\d{1,3}(?:\.\d{3})+|\d{3,6})(?=\s*$)|(\d{1,3}(?:\.\d{3})+|\d{3,6})(?=\s*$)/gi)].pop(); if (!pr) return { producto: s };
  const n = (pr[3] || pr[6] || pr[7]).replace(/\./g, ''), q = pr[2] || pr[5]; s = (s.slice(0, pr.index) + ' ' + s.slice(pr.index + pr[0].length)).trim();
  const f = /((?:pack|caja|bolsa|saco|display)\s+)?(?:\d+\s*(?:un\w*|uds?)?\s*[xX×]\s*)?\d+(?:[.,]\d+)?\s*(?:kgs?|kilos?|grs?|gramos?|g|lts?|litros?|l|ml|cc|mts?|un|uds?|unidades)\b\.?/i.exec(s);
  if (f) s = (s.slice(0, f.index) + ' ' + s.slice(f.index + f[0].length));
  return { producto: s.replace(/\s+/g, ' ').replace(/[\s:;,\-–=]+$/, '').replace(/\s+(a|por|x)$/i, '').replace(/[\s:;,\-–=]+$/, '').trim(), formato: f ? f[0].trim() : '', precio: `${pr[1] ? 'DESDE ' : ''}${q ? q + ' X ' : ''}$ ${(+n).toLocaleString('es-CL', { useGrouping: 'always' })}${pr[4] ? ' c/u' : ''}` };
}
$('leer').onclick = () => { const l = $('pegado').value.split('\n').map(leerLinea).filter(p => p && p.producto); if (!l.length) return avisar('Pega primero la lista'); $('pegado').value = ''; sumar(l); };
const PEDIDO = 'Extrae los productos en oferta y responde solo un arreglo JSON. Cada elemento: {"codigo","producto","formato","precio","normal"}. producto: nombre y marca, sin el formato. formato: contenido del envase como "200 g", "1 L" o "6 x 350 ml". precio: tal como se ofrece, por ejemplo "$ 990", "2 X $ 850" o "DESDE $ 1.990". normal: precio normal si aparece. Usa cadena vacía si un dato no aparece; no inventes ni completes nada.';
async function conClaude(texto, imagenes) {
  const m = $('iaMsg'); m.textContent = 'Leyendo la lista'; $('leerIA').disabled = true;
  try { const r = await E.claude.json(PEDIDO + (texto ? '\n\nLista:\n' + texto : '\n\nLa lista está en la imagen.'), imagenes ? { images: imagenes } : {}); const l = (Array.isArray(r) ? r : []).map(o => Object.fromEntries(['codigo', 'producto', 'formato', 'precio', 'normal'].map(k => [k, String(o?.[k] ?? '').slice(0, 120)]))).filter(o => o.producto); m.textContent = ''; if (!l.length) m.textContent = 'No encontré productos. Revisa que se lea el nombre y el precio.'; else { $('pegado').value = ''; sumar(l); avisar(`${l.length} productos leídos. Revisa los precios antes de imprimir.`); } }
  catch (e) { m.textContent = e.code === 'rate_limited' ? 'Llegaste al límite de uso por ahora. Usa Crear carteles.' : 'Claude no pudo leerla. Usa Crear carteles o inténtalo de nuevo.'; } finally { $('leerIA').disabled = false; }
}
$('leerIA').onclick = () => $('pegado').value.trim() ? conClaude($('pegado').value) : avisar('Pega primero la lista');
$('fotoLista').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const c = Recorte.preparar(await deBlob(f), 1500); c.toBlob(b => conClaude('', [b]), 'image/jpeg', .88); };

const COL = { CODIGO: 'codigo', PRODUCTO: 'producto', FORMATO: 'formato', PRECIO: 'precio', ESTILO: 'estilo', LINK_QR: 'qr', PRECIO_NORMAL: 'normal', DESDE: 'desde', HASTA: 'hasta', STOCK: 'stock', SELLO: 'sello' };
const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase().replace(/\s+/g, '_');
const cargarXLSX = () => Exportar.guion('/carteles/lib/xlsx.full.min.js'), clp = n => '$ ' + Math.round(n).toLocaleString('es-CL', { useGrouping: 'always' });
// Reconoce cada columna por su título. El orden de los patrones es la prioridad.
const PISTAS = {
  barra: [/BARRA|^EAN|GTIN|^UPC/],
  codigo: [/^(COD(IGO)?|SKU|ID|ITEM|ARTICULO|REF(ERENCIA)?|PLU)$/, /^COD.*(PROD|ART|INT|ITEM)/, /SKU|^COD/],
  categoria: [/^(CATEGORIA|FAMILIA|RUBRO|LINEA|DEPARTAMENTO|SECCION|GRUPO|TIPO)S?$/],
  producto: [/^(PRODUCTO|DESCRIPCION|NOMBRE|DETALLE|GLOSA|ARTICULO)S?$/, /(NOMBRE|DESCRIP|DETALLE|GLOSA)/, /PRODUCTO/, /ARTICULO|ITEM/],
  formato: [/^(FORMATO|GRAMAJE|CONTENIDO|PRESENTACION|ENVASE|PESO|MEDIDA)$/, /FORMATO|GRAMAJE|CONTENIDO|PRESENTACION/],
  precio: [/OFERTA|PROMO/, /PRECIO.*(VENTA|PUBLICO|FINAL|IVA_INC|C\/?_?IVA|CON_IVA|BRUTO|SALA)|^(PVP|P\.?_?VENTA)$/, /^(PRECIO|VALOR)S?(_UNITARIO|_UNIT\.?|_\$)?$/, /^PRECIO(?!.*(COSTO|COMPRA|NORMAL))/, /VALOR|NETO/, /PRECIO/],
  normal: [/PRECIO_?(NORMAL|ANTES|ANTERIOR|REFERENCIA|LISTA)/, /^(NORMAL|ANTES)$/],
  estilo: [/^(ESTILO|CAMPANA|PLANTILLA)$/], qr: [/^(LINK_QR|QR|LINK|URL|ENLACE)$/], desde: [/^(DESDE|INICIO|VIGENCIA_DESDE)$/], hasta: [/^(HASTA|TERMINO|VENCE_OFERTA|VIGENCIA_HASTA|VIGENCIA)$/], stock: [/^STOCK/], sello: [/^SELLO$/]
};
const NOMBRES = { producto: 'Nombre del producto', precio: 'Precio', codigo: 'Código', formato: 'Formato o gramaje', normal: 'Precio normal', categoria: 'Categoría', barra: 'Código de barras' };
function detectar(fila) {
  const c = fila.map(plano), m = {}, usadas = new Set();
  for (const k of ['barra', 'codigo', 'categoria', 'producto', 'normal', 'precio', 'formato', 'estilo', 'qr', 'desde', 'hasta', 'stock', 'sello']) for (const re of PISTAS[k]) { const i = c.findIndex((t, j) => t && t.length < 45 && !usadas.has(j) && re.test(t)); if (i >= 0) { m[k] = i; usadas.add(i); break; } }
  return m;
}
const FMT = /(?:\b(?:pack|caja|bolsa|saco|display|bidon|bidón)\s+)?(?:\b\d+\s*(?:un\w*|uds?)?\s*[xX×]\s*|\b)\d+(?:[.,]\d+)?\s*(?:kgs?|kilos?|grs?|gramos?|g|lts?|litros?|l|ml|cc|mts?|un|uds?|unid|unidades)\b\.?/gi;
function separar(nombre) {                              // "SALSA SAN REMO X 200GR" -> nombre y formato
  const f = [...nombre.matchAll(FMT)].pop(); if (!f) return [nombre, ''];
  const n = (nombre.slice(0, f.index) + ' ' + nombre.slice(f.index + f[0].length)).replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/[\s:;,\-–=]+$/, '').replace(/\s+[xX]$/, '').replace(/[\s:;,\-–=]+$/, '').trim();
  return n ? [n, f[0].trim().replace(/(\d)([a-zA-Z])/g, '$1 $2').replace(/([xX])(\d)/g, '$1 $2')] : [nombre, ''];
}
/* Devuelve {t: texto del precio} o {duda}. Nunca adivina un precio ambiguo. */
function precioDe(v, iva) {
  if (v === '' || v === null || v === undefined) return {}; if (v instanceof Date) return { duda: 1 };
  const k = iva ? 1.19 : 1; let n;
  if (typeof v === 'number') { if (!(v > 0) || (v < 100 && !Number.isInteger(v))) return { duda: 1 }; n = v; }
  else {
    const s = String(v).trim(); let m = /^\$?\s*(\d+)$/.exec(s) || /^\$?\s*(\d{1,3}(?:[.,]\d{3})+)$/.exec(s), d;
    if (m) n = +m[1].replace(/[.,]/g, ''); else if ((d = /^\$?\s*(\d{1,3}(?:\.\d{3})+|\d+),(\d{1,2})$/.exec(s))) n = +(d[1].replace(/\./g, '') + '.' + d[2]); else if ((d = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d{3,})\.(\d{1,2})$/.exec(s))) n = +(d[1].replace(/,/g, '') + '.' + d[2]);
    else if (/\d/.test(s) && /[xX×$]|desde|lleva/i.test(s)) return iva ? { duda: 1 } : { t: s }; else return { duda: 1 };
    if (!n) return { duda: 1 };
  }
  return { t: clp(n * k) };
}
const fechaDe = v => { if (v instanceof Date) { const d = new Date(+v + 432e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); } const m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(String(v).trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const X = { t: null, fila: 0, m: null };
$('excel').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const msg = $('xlMsg'); msg.textContent = 'Leyendo ' + f.name; $('mapa').hidden = true;
  try {
    await cargarXLSX(); const b = await f.arrayBuffer(); let w;
    if (/\.(csv|txt)$/i.test(f.name)) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } w = XLSX.read(t, { type: 'string', raw: true }); }
    else w = XLSX.read(b, { cellDates: true });
    let mejor = null;                                    // hoja y fila de títulos que más columnas reconocen
    for (const n of w.SheetNames) { const t = XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, raw: true, defval: '' }); t.slice(0, 25).forEach((fila, i) => { const m = detectar(fila), p = Object.keys(m).length + (m.producto !== undefined ? 3 : 0) + (m.precio !== undefined ? 3 : 0) + Math.min(1, (t.length - i) / 1000); if (!mejor || p > mejor.p) mejor = { p, t, fila: i, m }; }); }
    if (!mejor || mejor.t.length < 2) throw new Error('El archivo no trae filas con productos');
    Object.assign(X, mejor); msg.textContent = '';
    if (X.m.estilo !== undefined && X.m.producto !== undefined && X.m.precio !== undefined) { const { lista, dudas } = convertir(); if (!lista.length) throw new Error('La planilla no trae productos'); sumar(lista.map(o => ({ ...o, estilo: Motor.TEMAS[plano(o.estilo)] ? plano(o.estilo) : 'OFERTA' }))); if (dudas.length) avisar('Revisa el precio en: ' + dudas.slice(0, 3).join(', ') + (dudas.length > 3 ? ` y ${dudas.length - 3} más` : '')); return; }
    afinar(); mostrarMapa();
  } catch (x) { msg.textContent = /password|encrypt/i.test(x.message) ? 'El archivo tiene clave. Guárdalo sin clave y vuelve a subirlo.' : x.message?.startsWith('El ') ? x.message : x.message?.startsWith('La ') ? x.message : 'No se pudo leer el archivo. Guárdalo como .xlsx e inténtalo de nuevo.'; }
};
/* El título de una columna engaña: se revisa también lo que trae adentro. */
const numero = v => typeof v === 'number' ? v : +String(v ?? '').replace(/[^\d,]/g, '').replace(',', '.') || 0;
function perfilCol(i) { const v = X.t.slice(X.fila + 1).map(r => r[i]).filter(x => typeof x === 'string' && /[a-záéíóúñ]{3}/i.test(x)).map(x => x.trim().toLowerCase()); return { n: v.length, unicos: new Set(v).size, largo: v.reduce((a, x) => a + x.length, 0) / (v.length || 1) }; }
const repetido = c => c.n >= 12 && c.unicos < c.n * .6;
function afinar() {
  X.aviso = ''; const m = X.m, tit = i => String(X.t[X.fila][i] || 'Columna ' + (i + 1)).trim(), cols = Math.max(...X.t.slice(X.fila, X.fila + 30).map(r => r.length));
  if (m.producto !== undefined) {
    const a = perfilCol(m.producto);
    if (repetido(a)) {
      const ocupa = new Set(['barra', 'codigo', 'precio', 'normal', 'qr', 'desde', 'hasta', 'stock'].map(k => m[k])), op = [...Array(cols).keys()].filter(i => i !== m.producto && !ocupa.has(i)).map(i => ({ i, ...perfilCol(i) })).filter(c => c.n >= a.n * .6 && c.unicos > a.unicos * 1.4).sort((x, y) => y.unicos * Math.sqrt(y.largo) - x.unicos * Math.sqrt(x.largo))[0];
      if (op) { const fam = m.producto; for (const k of ['formato', 'categoria']) if (m[k] === op.i) delete m[k]; m.producto = op.i; if (m.categoria === undefined) m.categoria = fam; X.aviso = `La columna "${tit(fam)}" repite nombres, parece la familia. Usé "${tit(op.i)}" como nombre del producto.`; }
    }
  }
  if (m.normal !== undefined && m.precio !== undefined) { const f = X.t.slice(X.fila + 1).filter(r => numero(r[m.normal]) > 0 && numero(r[m.precio]) > 0); if (f.length && f.filter(r => numero(r[m.normal]) < numero(r[m.precio])).length > f.length / 2) { X.aviso += `${X.aviso ? ' ' : ''}"${tit(m.normal)}" es menor que el precio de venta, parece tu costo o valor neto. No se guarda.`; delete m.normal; } }
}
function convertir() {
  const { t, fila, m } = X, iva = $('iva').checked, lista = [], dudas = [], sinPrecio = [], tx = (r, k) => m[k] === undefined ? '' : r[m[k]] instanceof Date ? '' : String(r[m[k]] ?? '').replace(/\s+/g, ' ').trim();
  for (const r of t.slice(fila + 1)) {
    let nombre = tx(r, 'producto'); if (!nombre || !/[a-záéíóúñ]/i.test(nombre)) continue;
    const pr = precioDe(m.precio === undefined ? '' : r[m.precio], iva), ba = tx(r, 'barra').replace(/\D/g, ''), cod = tx(r, 'codigo') || ba; if (!pr.t && !pr.duda && (!cod || /^(sub)?total/i.test(nombre))) continue;   // títulos de categoría y totales
    let fo = tx(r, 'formato'); if (/^\d+([.,]\d+)?$/.test(fo)) fo = ''; if (!fo) [nombre, fo] = separar(nombre);
    const o = { codigo: cod.slice(0, 60), barra: ba.slice(0, 20), categoria: categoriaLimpia(tx(r, 'categoria')), producto: nombre.slice(0, 200), formato: fo.slice(0, 80), precio: pr.t || '', normal: precioDe(m.normal === undefined ? '' : r[m.normal], iva).t || '' };
    if (o.normal && !Motor.ahorro(o)) o.normal = '';     // un valor menor que el precio no es un precio normal
    if (pr.duda) dudas.push(nombre); else if (!pr.t) sinPrecio.push(nombre);
    if (m.estilo !== undefined) Object.assign(o, { estilo: tx(r, 'estilo'), qr: tx(r, 'qr'), stock: tx(r, 'stock').replace(/\D/g, ''), sello: tx(r, 'sello'), desde: m.desde === undefined ? '' : fechaDe(r[m.desde]), hasta: m.hasta === undefined ? '' : fechaDe(r[m.hasta]) });
    lista.push(o);
  }
  return { lista, dudas, sinPrecio };
}
const categoriaLimpia = c => { c = c.slice(0, 60); return c && c === c.toUpperCase() ? c[0] + c.slice(1).toLowerCase() : c; };
const esNeto = i => i !== undefined && /NETO|SIN_IVA|S\/?_?IVA|\+_?IVA/.test(plano(X.t[X.fila][i]));
function mostrarMapa() {
  herramienta('opExcel', true);
  const cab = X.t[X.fila], cols = Math.max(...X.t.slice(X.fila, X.fila + 30).map(r => r.length)), op = [...Array(cols).keys()].map(i => { const ej = X.t.slice(X.fila + 1, X.fila + 40).map(r => r[i]).find(v => v !== '' && v !== undefined); return [i, String(cab[i] || 'Columna ' + (i + 1)).slice(0, 28), ej instanceof Date ? 'fecha' : String(ej ?? 'vacía').slice(0, 22)]; });
  $('mapaCampos').replaceChildren(...Object.entries(NOMBRES).map(([k, n]) => { const l = document.createElement('label'), sp = document.createElement('span'), s = document.createElement('select'); l.className = 'campo' + (k === 'producto' ? ' todo' : ''); sp.textContent = n; s.id = 'm-' + k; s.append(new Option(k === 'producto' || k === 'precio' ? 'Elige la columna' : 'No tiene', ''), ...op.map(([i, a, b]) => new Option(`${a} (${b})`, i))); s.value = X.m[k] ?? ''; s.onchange = () => { if (s.value === '') delete X.m[k]; else X.m[k] = +s.value; if (k === 'precio') $('iva').checked = esNeto(X.m.precio); vistaMapa(); }; l.append(sp, s); return l; }));
  $('iva').checked = esNeto(X.m.precio); $('mapa').hidden = false; $('catalogo').hidden = true; $('lblFaltan').hidden = !E.cat.length; $('faltan').checked = false; vistaMapa(); $('mapa').scrollIntoView({ block: 'start' });
}
function vistaMapa() {
  const r = convertir(), un = new Map(), rep = new Map(), ok = X.m.producto !== undefined && X.m.precio !== undefined && r.lista.length; r.lista.forEach(o => { const k = clave(o), a = un.get(k); if (a && (a.producto !== o.producto || a.formato !== o.formato || a.precio !== o.precio)) rep.set(k, [a, o]); un.set(k, o); }); const tb = $('mapaVista'); tb.replaceChildren();
  const fila = (cs, t) => { const tr = document.createElement('tr'); cs.forEach(c => { const d = document.createElement(t); d.textContent = c; tr.append(d); }); tb.append(tr); };
  if (ok) { fila(['Producto', 'Formato', 'Precio'], 'th'); r.lista.slice(0, 5).forEach(o => fila([o.producto, o.formato || '-', o.precio || 'sin precio'], 'td')); }
  $('mapaMsg').textContent = !ok ? 'Elige qué columna trae el nombre y cuál trae el precio.' : [r.dudas.length && `${r.dudas.length} con precio dudoso, quedarán sin precio (${r.dudas.slice(0, 2).join(', ')})`, r.sinPrecio.length && `${r.sinPrecio.length} sin precio`].filter(Boolean).join('. ');
  const pc = X.m.producto === undefined ? null : perfilCol(X.m.producto), fam = pc && repetido(pc), av = [X.aviso, rep.size && `${rep.size} ${rep.size === 1 ? 'código viene repetido' : 'códigos vienen repetidos'} con datos distintos y queda solo la última fila: ${[...rep.values()].slice(0, 2).map(([a, o]) => `${o.codigo || ''} (${a.producto} / ${o.producto})`).join(', ')}.`, fam && E.cat.some(p => p.incluye) && 'Este Excel trae familias en vez de nombres: conservo tus nombres completos y actualizo solo los precios.', fam && !E.cat.some(p => p.incluye) && `Hay ${r.lista.length} productos y solo ${pc.unicos} nombres distintos. Elige arriba la columna que trae el nombre completo.`].filter(Boolean); $('mapaOjo').hidden = !av.length; $('mapaOjo').textContent = av.join(' ');
  $('mapaOk').disabled = !ok; $('mapaOk').textContent = ok ? `Guardar ${un.size} ${un.size === 1 ? 'producto' : 'productos'}` : 'Faltan columnas';
}
$('iva').onchange = vistaMapa;
$('mapaNo').onclick = () => { $('mapa').hidden = true; verCatalogo(); };

// ------------------------------------------------------------------ catálogo
E.cat = []; E.catV = ''; const marcados = new Set(), clave = p => p.codigo ? 'c' + p.codigo.toLowerCase() : 'n' + (p.producto + '|' + p.formato).toLowerCase();
$('mapaOk').onclick = async () => {
  const m = new Map(), antes = new Map(E.cat.map(p => [clave(p), p])), cambios = [], pc = X.m.producto === undefined ? null : perfilCol(X.m.producto), fam = !!pc && repetido(pc); convertir().lista.forEach(o => m.set(clave(o), o));
  for (const [k, o] of m) { const a = antes.get(k), n = a ? { ...a, ...Object.fromEntries(Object.entries(o).filter(([c, v]) => (v !== '' || c === 'normal') && !(fam && a?.incluye && ['producto', 'formato', 'categoria'].includes(c)))) } : o; if (!a || JSON.stringify(limpioP(a)) !== JSON.stringify(limpioP(n))) cambios.push(n); }
  const fuera = $('faltan').checked ? [...antes.keys()].filter(k => !m.has(k)) : [], total = m.size; marcados.clear(); $('mapa').hidden = true; $('catBuscar').value = ''; E.catFiltro = '';
  await registrar(cambios, fuera); verCatalogo();
  pintarLista(); const cambia = puede('carteles') ? preciosNuevos().length : 0, tx = `${total} productos guardados` + (fuera.length ? `, ${fuera.length} quitados` : '');
  if (cambia) avisar(`${tx}. ${cambia} ${cambia === 1 ? 'cartel tiene' : 'carteles tienen'} precio nuevo`, 'Ver', verPrecios); else avisar(tx);
};
const CP = ['codigo', 'barra', 'producto', 'formato', 'precio', 'normal', 'categoria', 'incluye', 'caja', 'pack_tipo', 'pack_un', 'foto'], limpioP = p => Object.fromEntries(CP.map(c => [c, ['incluye', 'caja', 'pack_un'].includes(c) ? +p[c] || null : p[c] || (c === 'foto' || c === 'pack_tipo' ? null : '')]));
E.catPend = new Set(); E.catFuera = new Set(); E.catDesde = '';
const guardarCat = () => fotoLocal('catalogo', { v: E.catV, l: E.cat, desde: E.catDesde, pendientes: [...E.catPend], fuera: [...E.catFuera], ...(!N && E.catLocal ? { pend: true } : {}) });
/* Cambia el catálogo aquí al tiro y después en la nube. */
async function registrar(cambios, fuera = []) {
  sembrar();
  const m = new Map(E.cat.map(p => [clave(p), p])); cambios.forEach(p => { m.set(clave(p), p); E.catPend.add(clave(p)); E.catFuera.delete(clave(p)); }); fuera.forEach(k => { m.delete(k); E.catFuera.add(k); E.catPend.delete(k); });
  E.cat = [...m.values()]; E.catV = nuevoId(); E.catLocal = true; contar(); await guardarCat(); if (N) subirProductos(); else subirCatalogo();
}
const contar = () => { E.cats = new Map(); let f = 0; E.cat.forEach(p => { const c = catDe(p); E.cats.set(c, (E.cats.get(c) || 0) + 1); if (p.foto && !p.foto.v) f++; }); E.conFoto = f; };
const catDe = p => p.categoria || Vectores.de(p).categoria;
let subiendo = false;
async function subirProductos() {
  if (!N || subiendo || !puede('productos') || !(E.catPend.size || E.catFuera.size)) return; subiendo = true; const msg = $('xlMsg');
  try {
    const m = new Map(E.cat.map(p => [clave(p), p])), l = [...E.catPend], total = l.length;
    for (const k of l) { const f = m.get(k)?.foto; if (f?.k && !f.id) { const b = await fotoLocal(f.k); if (b) m.get(k).foto = { ...f, id: (await N.assets.upload(b)).id }; } }
    for (let i = 0; i < l.length; i += 500) { if (total > 500) msg.textContent = `Subiendo a la nube ${Math.min(i + 500, total)} de ${total}`; const t = l.slice(i, i + 500), env = t.map(k => [k, m.get(k)]).filter(e => e[1]); const fo = env.map(([, p]) => JSON.stringify(limpioP(p))); await N.guardarProductos(env.map(([k, p]) => ({ clave: k.slice(0, 200), ...limpioP(p), activo: true }))); const ya = new Map(E.cat.map(p => [clave(p), p])); t.forEach((k, j) => { const p = ya.get(k); if (!p || !fo[j] || JSON.stringify(limpioP(p)) === fo[j]) E.catPend.delete(k); }); }
    const f = [...E.catFuera]; for (let i = 0; i < f.length; i += 100) { await N.quitarProductos(f.slice(i, i + 100)); f.slice(i, i + 100).forEach(k => E.catFuera.delete(k)); }
    msg.textContent = ''; await guardarCat();
  } catch (e) { msg.textContent = e.permiso ? 'No tienes permiso para cambiar productos.' : 'Los cambios quedaron en este equipo. Se subirán cuando haya conexión.'; } finally { subiendo = false; }
}
async function bajarProductos() {
  if (!N) return; try {
    const filas = await N.productos(E.catDesde); if (filas.length) { const m = new Map(E.cat.map(p => [clave(p), p])); let cambio = false; filas.forEach(f => { if (E.catPend.has(f.clave) || E.catFuera.has(f.clave)) return; const a = m.get(f.clave); if (!f.activo) { if (a) { m.delete(f.clave); cambio = true; } return; } const n = Object.fromEntries(CP.map(c => [c, f[c] || (c === 'foto' ? undefined : '')])); if (!a || JSON.stringify(limpioP(a)) !== JSON.stringify(limpioP(n))) { if (a) Object.assign(a, n); else m.set(f.clave, n); cambio = true; } }); E.catDesde = filas.reduce((x, f) => f.actualizado > x ? f.actualizado : x, E.catDesde); if (cambio) { E.cat = [...m.values()]; contar(); if (E.vista === 'Agregar' && document.activeElement?.id !== 'catBuscar') verCatalogo(); } await guardarCat(); }
    sembrar(); pintarLista(); subirProductos();
  } catch { }
}
async function subirCatalogo() {
  if (N || !E.db || !E.cat.length) return; const v = E.catV, LOTE = 250, n = Math.ceil(E.cat.length / LOTE);
  try { const vieja = await E.db.doc('catalogo/info').get(), a = vieja.exists ? vieja.data() : null; for (let i = 0; i < n; i++) { if (E.catV !== v) return; await E.db.doc(`catalogo/${v}-${i}`).set({ l: E.cat.slice(i * LOTE, i * LOTE + LOTE) }); } await E.db.doc('catalogo/info').set({ v, n, total: E.cat.length }); E.catLocal = false; await guardarCat(); if (a && a.v !== v) for (let i = 0; i < a.n; i++) await E.db.doc(`catalogo/${a.v}-${i}`).delete(); }
  catch { $('xlMsg').textContent = 'El catálogo quedó en este equipo. Se subirá al volver a abrir la app.'; }
}
async function bajarCatalogo() {
  if (N) return bajarProductos();
  const l = await fotoLocal('catalogo'); if (l?.pend) return subirCatalogo();
  try { const s = await E.db.doc('catalogo/info').get(); if (!s.exists) return E.cat.length ? subirCatalogo() : null; const { v, n } = s.data(); if (v === E.catV) return; const p = []; for (let i = 0; i < n; i++) { const d = await E.db.doc(`catalogo/${v}-${i}`).get(); if (!d.exists) return; p.push(...d.data().l); } E.cat = p; E.catV = v; E.catLocal = false; contar(); await guardarCat(); verCatalogo(); } catch { }
}
const sinT = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
E.catFiltro = '';
function filtrados() { const q = sinT($('catBuscar').value).split(/\s+/).filter(Boolean), f = E.catFiltro; return E.cat.filter(p => (!f || (f === '*sin' ? !p.foto || p.foto.v : catDe(p) === f)) && (!q.length || (t => q.every(x => t.includes(x)))(sinT(`${p.codigo} ${p.barra || ''} ${p.producto} ${p.formato}`)))); }
function verCatalogo() {
  avisoNombres();
  const hay = E.cat.length > 0; if (!E.cats) contar(); $('catalogo').hidden = !hay || !$('mapa').hidden; $('catTit').textContent = hay ? `Tu catálogo: ${E.cat.length.toLocaleString('es-CL', { useGrouping: 'always' })} productos` : 'Productos'; if (!hay && !herrTocada && puede('productos') && $('opExcel').hidden) herramienta('opExcel', true); if (hay && !herrTocada && $('mapa').hidden && !$('opExcel').hidden) herramienta('opExcel', false); $('catBtn').textContent = hay ? 'Actualizar con otro Excel' : 'Elegir archivo de Excel'; $('lblExcel').classList.toggle('pri', !hay);
  $('catTxt').textContent = hay ? `${E.conFoto} con foto propia; el resto sale con una ilustración.` : puede('productos') ? 'Sirve tu propia lista de precios, en cualquier orden de columnas. Queda guardada como catálogo y de ahí eliges qué carteles crear.' : 'Todavía no hay productos cargados. Pídele a un administrador que suba la lista.';
  const nombres = new Set(E.cat.map(p => p.producto)).size, mal = E.cat.length >= 30 && nombres < E.cat.length * .6 && $('mapa').hidden; let vistoOjo = ''; try { vistoOjo = localStorage.cartnubeOjo || ''; } catch { } const marcaOjo = E.cat.length + '-' + nombres; $('catOjo').hidden = !mal || vistoOjo === marcaOjo || porNombrar().length > 0; $('catOjoT').textContent = `${E.cat.length} productos y solo ${nombres} nombres distintos: el Excel se leyó con la familia. ` + (puede('productos') ? 'Cárgalo de nuevo y revisa la columna del nombre.' : 'Avísale a un administrador.'); $('ojoVer').onclick = () => { herrTocada = true; herramienta('opExcel', true); $('vAgregar').scrollTop = 0; }; $('ojoNo').onclick = () => { try { localStorage.cartnubeOjo = marcaOjo; } catch { } $('catOjo').hidden = true; };
  if (!hay) return; const r = filtrados(), con = new Set(E.items.filter(p => !p.demo).map(clave)), pf = puede('productos');
  const ch = [['', 'Todos', E.cat.length], ['*sin', 'Sin foto', E.cat.length - E.conFoto], ...[...E.cats].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, c, n])]; $('chips').replaceChildren(...ch.map(([v, t, n]) => { const b = document.createElement('button'); b.textContent = `${t} ${n}`; b.setAttribute('aria-pressed', v === E.catFiltro); b.onclick = () => { E.catFiltro = v; verCatalogo(); }; return b; }));
  $('catLista').replaceChildren(...r.slice(0, 40).map(p => {
    const f = document.createElement('div'), d = document.createElement('label'), i = document.createElement('input'), im = new Image(), t = document.createElement('span'), s = document.createElement('small'); f.className = 'linea'; d.style.flex = 1; i.type = 'checkbox'; i.checked = marcados.has(clave(p)); i.onchange = () => { i.checked ? marcados.add(clave(p)) : marcados.delete(clave(p)); pieCatalogo(); }; im.className = 'mini'; im.alt = ''; (p.foto ? verFoto(p.foto) : Promise.resolve(null)).then(v => v || Vectores.imagen(Vectores.de(p).icono)).then(v => im.src = v.src).catch(() => { });
    const nm = document.createElement('span'); nm.className = 'nom'; nm.textContent = p.producto; s.className = 'dato'; [[p.precio || 'Sin precio', 'b'], [p.formato, 'span'], [p.codigo && 'Cód. ' + p.codigo, 'span'], [con.has(clave(p)) && 'Con cartel', 'span']].forEach(([x, e]) => { if (x) { const n = document.createElement(e); n.textContent = x; s.append(n); } }); t.append(nm, s); d.append(i, im, t); f.append(d);
    if (pf) { const l = document.createElement('label'), a = document.createElement('input'); l.className = 'boton cam'; l.innerHTML = '<svg class="i"><path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/></svg>'; a.type = 'file'; a.accept = 'image/*'; a.setAttribute('aria-label', 'Foto de ' + p.producto); a.onchange = async () => { if (a.files[0]) { avisar('Preparando la foto'); await fotoProducto(p, a.files[0]) ? avisar('Foto guardada') : avisar('Esa foto no se pudo abrir'); verCatalogo(); } }; l.append(a); f.append(l); } return f; }));
  $('marcarTodo').textContent = `Marcar ${r.length === E.cat.length ? 'todos' : 'estos ' + r.length}`; $('marcarTodo').onclick = () => { r.forEach(p => marcados.add(clave(p))); verCatalogo(); };
  $('catPie').textContent = !r.length ? 'Ningún producto coincide con la búsqueda.' : r.length > 40 ? `Mostrando 40 de ${r.length}. Escribe el nombre o el código para encontrar el resto.` : ''; pieCatalogo();
}
$('catMas').onclick = () => { const s = $('catOpc').hidden; $('catOpc').hidden = !s; $('catMas').setAttribute('aria-expanded', s); $('catMas').querySelector('span').textContent = s ? 'Minimizar' : 'Opciones'; };
$('catTema').onchange = $('catHasta').onchange = () => pieCatalogo();
function pieCatalogo() { $('catRes').textContent = `Campaña ${Motor.TEMAS[$('catTema').value]?.nombre || 'Oferta'}, ${$('catHasta').value ? 'hasta el ' + $('catHasta').value.split('-').reverse().join('-') : 'sin fecha de término'}`; $('catCrear').hidden = !marcados.size; $('catOk').textContent = `Crear ${marcados.size} ${marcados.size === 1 ? 'cartel' : 'carteles'}`; $('catACat').textContent = `Catálogo con ${marcados.size}`; }
$('catLimpiar').onclick = () => { marcados.clear(); verCatalogo(); };
$('catACat').onclick = () => { C.modo = 'marcados'; ir('Catalogos'); };
async function prepararFoto(archivo, m = () => { }) { const img = await deBlob(archivo); try { const r = await Recorte.quitar(img, m); return await guardarImagen(chico(r.canvas), { m: r.metodo }); } catch { return guardarImagen(chico(Recorte.preparar(img, 1000)), { recortada: false }); } }
/* pares: [producto, foto]. Actualiza el catálogo de una vez y los carteles que usaban la foto anterior o una ilustración. */
async function asignarFotos(pares) {
  const ya = new Map(E.cat.map(p => [clave(p), p])), n = [], van = new Map(); for (const [p, f] of pares) { const v = ya.get(clave(p)); if (v) { n.push({ ...v, foto: f }); van.set(clave(p), [f, v.foto?.k]); } }
  if (!n.length) return 0; await registrar(n); E.items.forEach(q => { const x = !q.demo && van.get(clave(q)); if (x && (!q.foto || q.foto.v || x[1] && q.foto.k === x[1])) { q.foto = x[0]; if (puede('carteles')) guardar(q); } }); return n.length;
}
async function fotoProducto(p, archivo) { try { return await asignarFotos([[p, await prepararFoto(archivo, t => avisar(t))]]) > 0; } catch { return false; } }
const chico = c => { const k = Math.min(1, 1000 / Math.max(c.width, c.height)); if (k === 1) return c; const d = document.createElement('canvas'); d.width = c.width * k; d.height = c.height * k; const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); return d; };
/* Sesión de fotos: un producto tras otro, solo tocar y disparar. */
$('sesion-b').onclick = () => { herrTocada = true; herramienta('opFotos', false); const l = filtrados().filter(p => !p.foto || p.foto.v), s = $('sesion'); if (!l.length) return avisar('Todos estos productos ya tienen foto'); let i = 0, hechas = 0; s.hidden = false;
  const ver = async () => { if (i >= l.length) { s.hidden = true; avisar(`Sesión terminada: ${hechas} fotos`); return verCatalogo(); } const p = l[i]; s.innerHTML = '<h3></h3><p class="sua"></p><img alt=""><div class="barra"><i></i></div><label class="boton pri" style="width:100%">Sacar foto<input type="file" accept="image/*" capture="environment"></label><div class="fila" style="width:100%"><button class="crece">Saltar</button><button class="crece">Terminar</button></div>'; s.querySelector('h3').textContent = p.producto; s.querySelector('p').textContent = [p.formato, p.codigo && 'cód. ' + p.codigo, `${i + 1} de ${l.length}`].filter(Boolean).join(' · '); s.querySelector('.barra i').style.width = 100 * i / l.length + '%'; s.querySelector('img').src = (await Vectores.imagen(Vectores.de(p).icono)).src;
    s.querySelector('input').onchange = e => { const f = e.target.files[0]; if (!f) return; i++; fotoProducto(p, f).then(ok => { ok ? hechas++ : avisar('No se pudo guardar la foto de ' + p.producto); }); ver(); }; const [a, b] = s.querySelectorAll('button'); a.onclick = () => { i++; ver(); }; b.onclick = () => { i = l.length; ver(); }; }; ver(); s.scrollIntoView({ block: 'center' }); };
$('catTema').innerHTML = Object.entries(Motor.TEMAS).map(([k, t]) => `<option value="${k}">${t.nombre}</option>`).join('');
$('catBuscar').oninput = verCatalogo;
$('catOk').onclick = () => { const l = E.cat.filter(p => marcados.has(clave(p))).map(({ barra, categoria, incluye, caja, pack_tipo, pack_un, ...p }) => ({ ...p, normal: Motor.ahorro(p) ? p.normal : '', lista: p.precio, desde: hoy(), ...($('catHasta').value ? { hasta: $('catHasta').value } : {}), estilo: $('catTema').value })); marcados.clear(); $('catBuscar').value = ''; sumar(l); verCatalogo(); };
$('irExcel').onclick = () => { ir('Agregar'); herramienta('opExcel', true); $('vAgregar').scrollTop = 0; };
async function entregar(filename, data) {
  if (!window.claude && /\.jpg$/.test(filename) && matchMedia('(pointer:coarse)').matches) {    // en el teléfono abre WhatsApp y las demás apps
    const f = new File([data], filename, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  if (!E.bajar) { if (window.claude) { avisar('Aquí no se pueden guardar archivos'); return false; } const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); return true; }
  try { await E.bajar.save({ filename, data }); return true; } catch (e) { if (e.code !== 'declined') avisar(e.code === 'host_unavailable' ? 'Esta versión de la app no guarda archivos. Abre la página en Chrome.' : 'No se pudo guardar el archivo'); return false; }
}
$('plantilla').onclick = async () => { try { await cargarXLSX(); const c = Object.keys(COL), propios = E.items.filter(p => !p.demo), h = XLSX.utils.aoa_to_sheet([c, ...(propios.length ? propios : DEMO.slice(0, 1)).map(p => c.map(k => String(p[COL[k]] ?? '')))]); h['!cols'] = c.map(k => ({ wch: k === 'PRODUCTO' ? 36 : 15 })); const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, h, 'Productos'); await entregar('productos.xlsx', new Blob([XLSX.write(w, { type: 'array', bookType: 'xlsx' })])); } catch (e) { avisar(e.message); } };

// ------------------------------------------------------------------ muchas fotos: carpeta, selección o ZIP
const FOTO = /\.(jpe?g|png|webp|avif|heic|heif|bmp|gif)$/i, RUIDO = /^(img|image|imagen|foto|fotos|photo|dsc|dcim|whatsapp|screenshot|captura|copia|copy|at|am|pm|de|del|la|el|los|las|con|y|en|un)$/;
const palabras = s => sinT(String(s)).replace(/(\d)\s+(g|gr|grs|kg|ml|l|lt|cc|un)\b/g, '$1$2').split(/[^a-z0-9]+/).filter(x => x && !RUIDO.test(x));
function indiceFotos() {
  const cod = new Map(), pal = new Map(), todos = [...E.cat], enCat = new Set(E.cat.map(clave)); E.items.forEach(p => { if (!p.demo && p.codigo && !enCat.has(clave(p))) { enCat.add(clave(p)); todos.push(p); } });
  todos.forEach(p => { [p.codigo, p.barra].forEach(c => { if (c) cod.set(sinT(String(c)).trim(), p); }); const w = new Set(palabras(p.producto + ' ' + (p.formato || ''))); w.forEach(x => { if (!pal.has(x)) pal.set(x, []); pal.get(x).push([p, w.size]); }); });
  return { cod, pal };
}
/* Primero el código exacto, después un código dentro del nombre y al final el parecido del nombre. Con dudas no se asigna sola. */
function reconocer(texto, ix) {
  const t = sinT(texto).trim(); if (!t) return null; if (ix.cod.has(t)) return { p: ix.cod.get(t), como: 'codigo' };
  const s = /^(.+?)[_\- ]2$/.exec(t); if (s && ix.cod.has(s[1])) return { p: ix.cod.get(s[1]), como: 'codigo', seg: true };
  for (const x of t.split(/[^a-z0-9]+/)) if (x.length >= 4 && ix.cod.has(x)) return { p: ix.cod.get(x), como: 'codigo' };
  const q = [...new Set(palabras(t))]; if (!q.some(x => /[a-z]{3}/.test(x))) return null; const pt = new Map(); q.forEach(x => (ix.pal.get(x) || []).forEach(([p, n]) => { const a = pt.get(p) || [0, n]; a[0]++; pt.set(p, a); }));
  const l = [...pt].map(([p, [m, n]]) => [p, 2 * m / (q.length + n)]).sort((a, b) => b[1] - a[1]); if (!l.length || l[0][1] < .45) return null;
  return { p: l[0][0], como: l[0][1] >= .66 && (!l[1] || l[0][1] - l[1][1] > .08) ? 'nombre' : 'duda' };
}
let L = [], loteVer = 'si', loteTope = 30, parar = false, corriendo = false;
const tieneFoto = p => !!(p.foto && !p.foto.v);
async function abrirLote(archivos) {
  const m = $('loteMsg'); L.forEach(x => x.url && URL.revokeObjectURL(x.url)); if (!archivos.length) { m.textContent = 'No encontré fotos ahí. Sirven JPG, PNG y WEBP.'; return; }
  m.textContent = `Reconociendo ${archivos.length} fotos`; await new Promise(r => setTimeout(r, 30)); const ix = indiceFotos(), vistos = new Set();
  L = archivos.map(a => { const d = a.ruta.split('/'), nom = d.pop().replace(/\.[^.]+$/, ''), r = reconocer(nom, ix) || reconocer(d.pop() || '', ix) || {}, x = { ...a, nom, p: r.p || null, como: r.como || '', seg: !!r.seg }; if (x.p && x.como !== 'duda' && !x.seg) { const k = clave(x.p); if (vistos.has(k)) x.como = 'repetida'; else vistos.add(k); } x.usar = x.como === 'codigo' || x.como === 'nombre'; return x; });
  m.textContent = ''; loteVer = L.some(x => x.usar) ? 'si' : 'no'; loteTope = 30; $('loteElegir').hidden = true; verLote();
}
function verLote() {
  const r = $('loteRev'); r.hidden = !L.length; $('loteElegir').hidden = !!L.length; if (!L.length) { r.replaceChildren(); return; }
  const si = L.filter(x => x.usar), no = L.filter(x => !x.usar), choque = si.filter(x => !x.seg && tieneFoto(x.p)).length, l = loteVer === 'si' ? si : no, rem = r.querySelector('#loteRem')?.checked ?? true;
  r.innerHTML = '<div class="seg"><button data-s="si"></button><button data-s="no"></button></div><p class="sua" style="margin:10px 0 0"></p><div class="filas"></div><button class="mas" style="width:100%;margin-top:10px">Mostrar más</button><label class="linea" style="border:0"><input type="checkbox" id="loteRem"><span></span></label><div class="fila"><button class="pri crece" id="loteOk"></button><button id="loteNo">Cancelar</button></div>';
  const [a, b] = r.querySelectorAll('.seg button'); a.textContent = `Listas ${si.length}`; b.textContent = `Por revisar ${no.length}`; for (const x of [a, b]) { x.setAttribute('aria-pressed', x.dataset.s === loteVer); x.onclick = () => { loteVer = x.dataset.s; loteTope = 30; verLote(); }; }
  r.querySelector('p').textContent = loteVer === 'si' ? (si.length ? 'Revisa que cada foto corresponda al producto.' : 'Ninguna foto se reconoció sola. Asígnalas en Por revisar.') : (no.length ? 'Elige el producto de cada foto. Las que dejes aquí no se guardan.' : 'No queda ninguna por revisar.'); if (no.filter(x => /^\d{9,}$/.test(x.nom) && !x.p).length > L.length / 2) r.querySelector('p').textContent += ' Estas fotos traen números de la Galería y no el código. Si las eliges desde Archivos, la carpeta o un ZIP, se reconocen solas.';
  r.querySelector('.filas').replaceChildren(...l.slice(0, loteTope).map(x => {
    const d = document.createElement('div'), im = new Image(), t = document.createElement('span'), n = document.createElement('span'), s = document.createElement('small'), c = document.createElement('span'); d.className = 'fot'; im.alt = ''; c.style.cssText = 'display:grid;gap:6px'; (x.url ? Promise.resolve(x.url) : x.leer().then(v => x.url = URL.createObjectURL(v))).then(u => im.src = u).catch(() => { });
    n.className = 'nom'; n.textContent = x.p ? (x.como === 'duda' ? '¿' + x.p.producto + '?' : x.p.producto) : 'Sin producto'; s.textContent = [x.p?.codigo && 'Cód. ' + x.p.codigo, x.como === 'repetida' && 'ya hay otra foto para este producto', x.seg && 'segunda foto', x.nom].filter(Boolean).join(' · '); t.append(n, s);
    const bt = (tx, fn, cl) => { const q = document.createElement('button'); q.textContent = tx; if (cl) q.className = cl; q.onclick = fn; c.append(q); }, usar = p => { L.forEach(o => { if (o !== x && o.usar && !o.seg && clave(o.p) === clave(p)) { o.usar = false; o.como = 'repetida'; } }); x.p = p; x.usar = true; x.como = 'mano'; x.seg = false; verLote(); };
    if (!x.usar && x.p) bt('Usar', () => usar(x.p), 'pri'); bt(x.p ? 'Cambiar' : 'Elegir', async () => { const p = await elegirProducto('¿De qué producto es la foto?'); if (p && p !== 'mano') usar(p); }); if (x.usar) bt('Quitar', () => { x.usar = false; x.como = x.como === 'mano' ? 'duda' : x.como; verLote(); });
    d.append(im, t, c); return d;
  }));
  const mas = r.querySelector('.mas'); mas.hidden = l.length <= loteTope; mas.onclick = () => { loteTope += 60; verLote(); }; const lr = $('loteRem'); lr.checked = rem; lr.parentNode.hidden = !choque; lr.nextSibling.textContent = `Reemplazar la foto de ${choque} ${choque === 1 ? 'producto que ya tiene' : 'productos que ya tienen'}`;
  const van = () => si.filter(x => x.seg || lr.checked || !tieneFoto(x.p)), ok = $('loteOk'), tx = () => { const n = van().length; ok.disabled = !n; ok.textContent = n ? `Guardar ${n} ${n === 1 ? 'foto' : 'fotos'}` : 'Nada para guardar'; }; lr.onchange = tx; tx(); ok.onclick = () => guardarLote(van()); $('loteNo').onclick = () => { L.forEach(x => x.url && URL.revokeObjectURL(x.url)); L = []; verLote(); };
}
async function guardarLote(l) {
  const r = $('loteRev'), m = $('loteMsg'); r.innerHTML = '<div class="avance"><i></i></div><p class="sua" style="margin:10px 0" role="status"></p><button style="width:100%">Detener</button>'; const b = r.querySelector('i'), t = r.querySelector('p'), malas = [], solas = []; let ok = 0, tanda = [], luz; parar = false; corriendo = true; r.querySelector('button').onclick = () => { parar = true; t.textContent = 'Deteniendo'; };
  const volcar = async () => { if (!tanda.length) return; const x = tanda; tanda = []; try { ok += await asignarFotos(x); } catch { malas.push(...x.map(y => y[0].producto)); } }; try { luz = await navigator.wakeLock?.request('screen'); } catch { }
  for (const [i, x] of l.entries()) {
    if (parar) break; b.style.width = 100 * i / l.length + '%'; t.textContent = `Foto ${i + 1} de ${l.length}. Puedes seguir usando la app, pero no la cierres.`;
    try {
      const f = await x.leer(), enCat = E.cat.some(p => clave(p) === clave(x.p));
      if (x.seg || !enCat) { const ps = E.items.filter(p => !p.demo && clave(p) === clave(x.p)), c = x.seg ? 'foto2' : 'foto'; if (!ps.length) { solas.push(x.nom); continue; } if (!await ponerFoto(ps[0], c, f, true)) throw 0; ps.slice(1).forEach(p => { p[c] = ps[0][c]; guardar(p); }); ok++; }
      else { tanda.push([x.p, await prepararFoto(f)]); if (tanda.length >= 10) await volcar(); }
    } catch { malas.push(x.nom); }
    await new Promise(q => setTimeout(q, 0));
  }
  await volcar(); try { await luz?.release(); } catch { } corriendo = false; L.forEach(x => x.url && URL.revokeObjectURL(x.url)); L = []; verLote(); contar(); verCatalogo(); pintarLista();
  m.textContent = `${ok} ${ok === 1 ? 'foto guardada' : 'fotos guardadas'}.` + (parar ? ' Lo detuviste antes de terminar.' : '') + (solas.length ? ` ${solas.length === 1 ? 'Una segunda foto no se usó porque ese producto aún no tiene' : solas.length + ' segundas fotos no se usaron porque esos productos aún no tienen'} cartel.` : '') + (malas.length ? ` No se pudieron abrir: ${malas.slice(0, 5).join(', ')}${malas.length > 5 ? ` y ${malas.length - 5} más` : ''}.` : ''); avisar(m.textContent);
}
addEventListener('beforeunload', e => { if (corriendo) e.preventDefault(); });
$('lote').onchange = $('loteCarpeta').onchange = e => { const zip = [...e.target.files].find(f => /\.zip$/i.test(f.name)); if (zip && e.target.files.length === 1) { e.target.value = ''; return abrirZip(zip); } const fs = [...e.target.files].filter(f => FOTO.test(f.name) || f.type.startsWith('image/')).map(f => ({ ruta: f.webkitRelativePath || f.name, leer: async () => f })); e.target.value = ''; abrirLote(fs); };
$('loteZip').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirZip(f); };
async function abrirZip(f) {
  const m = $('loteMsg'); m.textContent = 'Abriendo el ZIP';
  try { await Exportar.guion('/carteles/lib/jszip.min.js'); const z = await JSZip.loadAsync(f); abrirLote(Object.values(z.files).filter(x => !x.dir && FOTO.test(x.name) && !/(^|\/)(__MACOSX|\._)/.test(x.name)).map(x => ({ ruta: x.name, leer: async () => new Blob([await x.async('arraybuffer')], { type: 'image/' + x.name.split('.').pop().toLowerCase().replace('jpg', 'jpeg') }) }))); }
  catch { m.textContent = 'No se pudo abrir ese ZIP. Revisa que no tenga clave.'; }
}
/* Cambia solo ese ajuste: lee primero lo que hay en la nube para no borrar el resto. */
const ajustar = async c => { if (N) E.ajustes = await N.ajustar(c); else { E.ajustes = { ...E.ajustes, ...c }; if (E.db) await E.db.doc('ajustes/general').set(E.ajustes); } };
async function usarLogo(img) { E.logo = img; $('marca').src = img.src; E.version++; pintarLista(); }
$('logoNuevo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const r = await Recorte.quitar(await deBlob(f)), b = await aBlob(r.canvas); await fotoLocal('logo', b); await usarLogo(await deBlob(b)); if (E.assets && E.db) { const a = await E.assets.upload(b); await ajustar({ logo: a.id }); } avisar('Logo actualizado en todos los carteles'); } catch { avisar('No se pudo usar ese logo. Prueba con un PNG.'); } };

// ------------------------------------------------------------------ respaldo
const aTexto = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const deTexto = t => { const [c, d] = t.split(','), x = atob(d), u = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return new Blob([u], { type: /data:([^;]+)/.exec(c)[1] }); };
$('respaldar').onclick = async () => {
  const m = $('resMsg'), items = E.items.filter(p => !p.demo), fotos = {}; m.textContent = 'Preparando el respaldo';
  try {
    for (const p of items) for (const c of ['foto', 'foto2']) { const f = p[c]; if (!f) continue; await verFoto(f); for (const k of [f.k, f.o]) if (k && !fotos[k]) { const b = await fotoLocal(k); if (b) fotos[k] = await aTexto(b); } }
    for (const p of E.cat) if (p.foto?.k && !p.foto.id && !fotos[p.foto.k]) { const b = await fotoLocal(p.foto.k); if (b) fotos[p.foto.k] = await aTexto(b); }
    const lg = await fotoLocal('logo'); if (lg) fotos.logo = await aTexto(lg);
    const ok = await entregar(`respaldo_carteles_${hoy()}.json`, new Blob([JSON.stringify({ app: 'carteles-prueba', items: items.map(p => ({ ...limpio(p), id: p.id })), catalogo: E.cat, fotos })], { type: 'application/json' })); m.textContent = ok ? `Respaldo con ${items.length} carteles y ${E.cat.length} productos.` : '';
  } catch { m.textContent = 'No se pudo preparar el respaldo'; }
};
$('restaurar').onchange = async e => {
  const f = e.target.files[0], m = $('resMsg'); e.target.value = ''; if (!f) return; m.textContent = 'Restaurando';
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'carteles-prueba' || !Array.isArray(d.items)) throw 0;
    for (const [k, t] of Object.entries(d.fotos || {})) if (typeof t === 'string' && t.startsWith('data:image/')) { await fotoLocal(k, deTexto(t)); memoria.delete(k); }
    E.items = E.items.filter(p => !p.demo); for (const o of d.items) { const v = limpio(o); if (!Motor.TEMAS[v.estilo]) v.estilo = 'OFERTA'; for (const c of ['foto', 'foto2']) if (v[c]?.k && d.fotos?.[v[c].k]) { v[c] = { ...v[c] }; delete v[c].id; } const id = String(o.id || nuevoId()), y = E.items.find(p => p.id === id); if (y) { CAMPOS.forEach(c => delete y[c]); Object.assign(y, v); guardar(y); } else { const n = { ...v, id }; E.items.push(n); guardar(n); } }
    if (Array.isArray(d.catalogo) && d.catalogo.length) await registrar(d.catalogo.filter(p => p && p.producto).map(limpioP));
    if (d.fotos?.logo) await usarLogo(await deBlob(await fotoLocal('logo'))); m.textContent = ''; ir('Lista'); avisar(`Respaldo restaurado: ${d.items.length} ${d.items.length === 1 ? "cartel" : "carteles"}`);
  } catch { m.textContent = 'Ese archivo no es un respaldo de esta app'; }
};

// ------------------------------------------------------------------ imprimir
const dib = f => { const [w, h] = f.px ? [f.px[0] / 24, f.px[1] / 24] : f.hoja.map(v => v / 14), c = f.col || 1, r = f.fil || 1; return `<svg viewBox="0 0 80 84" width="42" height="44" fill="none" stroke="currentColor" stroke-width="3">${Array.from({ length: c * r }, (_, i) => `<rect x="${40 - w / 2 + (i % c) * w / c}" y="${42 - h / 2 + Math.floor(i / c) * h / r}" width="${w / c}" height="${h / r}"/>`).join('')}</svg>`; };
$('formatos').innerHTML = Object.entries(Motor.FORMATOS).map(([k, f]) => `<button data-f="${k}">${dib(f)}<span>${f.nombre}<br><small>${f.detalle}</small></span></button>`).join('');
$('ppum').innerHTML = [['chico', 'Pequeño'], ['legal', 'Tamaño legal'], ['no', 'Ocultar']].map(([k, t]) => `<button data-p="${k}">${t}</button>`).join('');
const PT = { chico: 'Recomendado para la distribuidora: como microempresa está exceptuada del tamaño que exige la norma, y así el precio de oferta se ve más grande.', legal: 'Mide al menos la mitad que el precio de venta y nunca menos de 5 mm (Decreto 38/2024). Úsalo si dejan de ser microempresa o si el cartel va a un local que no lo es.', no: 'El cartel muestra solo el precio de oferta.' };
const sirve = p => !!(p.producto && p.precio);
const elegidos = () => E.items.filter(sirve).flatMap(p => Array(E.sel.get(p.id) || 0).fill(p));
function imprimir() {
  const f = Motor.FORMATOS[E.formato]; E.items.forEach(p => E.sel.has(p.id) || E.sel.set(p.id, vencida(p) ? 0 : 1));
  document.querySelectorAll('#formatos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === E.formato)); document.querySelectorAll('#ppum button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === E.ppum)); $('ppumTxt').textContent = PT[E.ppum];
  const varios = !f.px && Motor.multiple(E.formato); $('opGuias').hidden = !!f.px; $('guias').disabled = !varios; $('guias').checked = varios && conGuias();
  $('guiasTxt').textContent = !varios ? 'Este formato usa la hoja completa, no hay nada que cortar.' : conGuias() ? 'Líneas punteadas, cruces en las esquinas y margen de 4 mm para que el corte no toque textos ni precios.' : 'Sin líneas ni margen: los carteles llegan limpios hasta el borde.';
  $('cuales').replaceChildren(...E.items.map(p => { const n = sirve(p) ? E.sel.get(p.id) || 0 : 0, d = document.createElement('div'); d.className = 'linea'; d.innerHTML = '<label><input type="checkbox"><span></span></label><div class="cant"><button aria-label="Menos copias">−</button><b></b><button aria-label="Más copias">+</button></div>'; d.querySelector('span').textContent = `${p.producto || 'Sin nombre'} · ${sirve(p) ? Motor.TEMAS[p.estilo]?.nombre || '' : p.precio ? 'falta el nombre' : 'falta el precio, no se imprime'}${vencida(p) ? ' · venció el ' + dmy(p.hasta) : p.desde > hoy() ? ' · parte el ' + dmy(p.desde) : ''}`; if (!sirve(p)) d.querySelectorAll('input,button').forEach(x => x.disabled = true); d.querySelector('b').textContent = n; const c = d.querySelector('input'); c.checked = n > 0; const pon = v => { E.sel.set(p.id, Math.max(0, Math.min(99, v))); imprimir(); }; c.onchange = () => pon(c.checked ? 1 : 0); const [a, b] = d.querySelectorAll('button'); a.onclick = () => pon(n - 1); b.onclick = () => pon(n + 1); if (f.px) d.querySelector('.cant').hidden = true; return d; }));
  const l = elegidos(), un = new Set(l).size, hojas = f.px ? un : Math.ceil(l.length / (f.col * f.fil)); $('todos').textContent = l.length ? 'Ninguno' : 'Todos';
  $('hojaZoom').hidden = !l.length; $('descargar').disabled = !l.length; $('descargar').textContent = !l.length ? 'Elige al menos un cartel' : f.px ? (un === 1 ? 'Descargar imagen' : `Descargar ${un} imágenes`) : `Descargar PDF de ${hojas} ${hojas === 1 ? 'hoja' : 'hojas'}`; $('hojaTxt').textContent = f.px ? 'Primera imagen' : 'Primera hoja'; verHoja(l);
}
const conGuias = () => E.guias !== false && Motor.multiple(E.formato);
async function verHoja(l, cv = $('hoja'), alto = 900) {
  const t = cv._t = {}, f = Motor.FORMATOS[E.formato], z = Motor.lienzo(E.formato), [PW, PH] = f.px ? [z.W, z.H] : f.hoja, esc = alto / PH, n = f.px ? 1 : f.col * f.fil, ls = l.slice(0, n), fo = await Promise.all(ls.map(fotosDe)); if (cv._t !== t) return;
  cv.width = PW * esc; cv.height = PH * esc; const c = cv.getContext('2d'), k = f.px ? 1 : 1 / z.k; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
  ls.forEach((p, i) => Motor.dibujar(c, conQR(p), { vec: E.vec, W: z.W, H: z.H, s: esc * k, x: (i % (f.col || 1)) * z.W, y: Math.floor(i / (f.col || 1)) * z.H, logo: E.logo, fotos: fo[i], ppum: E.ppum, margen: !f.px && conGuias() ? Motor.margenCorte(E.formato) : 0 }));
  if (!f.px && conGuias() && ls.length) Motor.dibujarGuias(c, E.formato, ls.length, esc);
}
$('formatos').onclick = e => { const b = e.target.closest('button'); if (b) { E.formato = b.dataset.f; guardarLocal(); imprimir(); } };
$('guias').onchange = e => { E.guias = e.target.checked; guardarLocal(); imprimir(); };
$('ppum').onclick = e => { const b = e.target.closest('button'); if (b) { E.ppum = b.dataset.p; guardarLocal(); imprimir(); pintarLista(); } };
$('todos').onclick = () => { const v = elegidos().length ? 0 : 1; E.items.forEach(p => E.sel.set(p.id, v && vencida(p) ? 0 : v)); imprimir(); };
$('descargar').onclick = async () => {
  const l = elegidos().map((q => p => q.get(p) || q.set(p, conQR(p)).get(p))(new Map())), f = Motor.FORMATOS[E.formato], m = $('impMsg'), op = { formato: E.formato, ppum: E.ppum, logo: E.logo, fotos: fotosDe, vec: E.vec, fuentes: E.fuentes, guias: !f.px && conGuias(), avance: (a, b) => m.textContent = `Preparando cartel ${a} de ${b}` }; $('descargar').disabled = true;
  try {
    if (!f.px) { const b = await Exportar.pdf(l, op); m.textContent = 'Imprime en Carta, tamaño real o 100 %.'; await entregar(`carteles_${E.formato}.pdf`, b); }
    else { const u = [...new Set(l)]; if (u.length === 1) await entregar(nombreArchivo(u[0]), await Exportar.imagen(u[0], op)); else { await Exportar.guion('/carteles/lib/jszip.min.js'); const z = new JSZip(); for (const [i, p] of u.entries()) { op.avance(i + 1, u.length); z.file(`${i + 1}_${nombreArchivo(p)}`, await Exportar.imagen(p, op)); } await entregar('carteles_whatsapp.zip', await z.generateAsync({ type: 'blob' })); } m.textContent = ''; }
  } catch (e) { m.textContent = e.message || 'No se pudo preparar el archivo'; } finally { $('descargar').disabled = false; }
};
const nombreArchivo = p => `${(p.producto || 'cartel').normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '_').toLowerCase()}_${p.estilo.toLowerCase()}.jpg`;
$('bajarUno').onclick = async () => { const p = actual(), f = Motor.FORMATOS[E.formato].px ? E.formato : 'post'; $('bajarUno').disabled = true; try { await entregar(nombreArchivo(p), await Exportar.imagen(conQR(p), { formato: f, ppum: E.ppum, logo: E.logo, fotos: fotosDe, vec: E.vec })); } catch (e) { avisar(e.message); } $('bajarUno').disabled = false; };
$('buscar').oninput = pintarLista;

// ------------------------------------------------------------------ catálogos
const C = { modo: 'todo', cats: [], claves: [], dis: 'clasico', color: 'azul', portada: true, precios: true, codigos: true, empaque: true, medida: false, soloFoto: false, titulo: '', sub: '', validez: '' }; let pags = [], numP = 0, idCat = null; E.guardados = [];
$('c-dis').innerHTML = Object.entries(Catalogo.DISENOS).map(([k, d]) => `<button data-v="${k}">${d.nombre}<small>${d.n}</small></button>`).join('');
$('c-color').innerHTML = Object.entries(Catalogo.COLORES).map(([k, d]) => `<button data-v="${k}" aria-label="${d.nombre}"><i style="background:linear-gradient(115deg,${d.f[1]} 60%,${d.a} 60%)"></i></button>`).join('');
$('c-op').innerHTML = [['portada', 'Portada'], ['precios', 'Precios'], ['empaque', 'Unidad, display y caja'], ['codigos', 'Códigos'], ['medida', 'Precio por kilo o litro'], ['soloFoto', 'Solo con foto propia']].map(([k, t]) => `<label class="linea"><input type="checkbox" data-c="${k}"><span>${t}</span></label>`).join('');
function delCatalogo() { const k = C.modo === 'marcados' ? new Set(marcados.size ? marcados : C.claves) : null, g = C.modo === 'cats' ? new Set(C.cats) : null; return E.cat.filter(p => (!k || k.has(clave(p))) && (!g || g.has(catDe(p))) && (!C.soloFoto || p.foto && !p.foto.v)); }
async function verCatalogos() {
  avisoNombres();
  if (!E.cats) contar(); listarCatalogos(); const mk = marcados.size || C.claves.length;
  $('c-modo').innerHTML = [['todo', `Todo ${E.cat.length}`], ['cats', 'Por categoría'], ['marcados', `Marcados ${mk}`]].map(([k, t]) => `<button data-v="${k}" aria-pressed="${C.modo === k}">${t}</button>`).join('');
  $('c-cats').hidden = C.modo !== 'cats'; $('c-cats').replaceChildren(...[...E.cats].sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([c, n]) => { const l = document.createElement('label'), i = document.createElement('input'), t = document.createElement('span'); l.className = 'linea'; i.type = 'checkbox'; i.checked = C.cats.includes(c); i.onchange = () => { C.cats = i.checked ? [...C.cats, c] : C.cats.filter(x => x !== c); armar(); }; t.textContent = `${c} (${n})`; l.append(i, t); return l; }));
  for (const [id, k] of [['c-dis', 'dis'], ['c-color', 'color']]) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === C[k])); $('c-op').querySelectorAll('input').forEach(i => i.checked = !!C[i.dataset.c]); for (const k of ['titulo', 'sub', 'validez']) if (document.activeElement !== $('c-' + k)) $('c-' + k).value = C[k] || ''; armar();
}
function armar() { const l = delCatalogo(); pags = l.length ? Catalogo.paginar(l, C, catDe) : []; numP = Math.min(numP, Math.max(0, pags.length - 1)); $('verCat').hidden = !puede('catalogos') && !idCat; $('catCuenta').textContent = !E.cat.length ? 'Primero carga tus productos en la pestaña Productos' : l.length ? `${l.length.toLocaleString('es-CL', { useGrouping: 'always' })} productos en ${pags.length} ${pags.length === 1 ? 'página' : 'páginas'}` : C.modo === 'marcados' ? 'Marca productos en la pestaña Productos' : 'Elige al menos una categoría'; $('catPdf').disabled = $('catGuardar').disabled = !l.length; verPagina(); }
async function recursos(pag) { const fotos = new Map(), iconos = {}; await Promise.all(Catalogo.productosDe(pag).map(async p => fotos.set(p, (p.foto && await verFoto(p.foto)) || await Vectores.imagen(Vectores.de(p).icono)))); for (const z of pag.piezas || []) if (z.titulo) iconos[z.titulo] = await Vectores.imagen(iconoCat(z.titulo)); return { logo: E.logo, qr: enlaceQR({}), fotos, iconos, portada: pag.cats ? await Promise.all(pag.cats.slice(0, 9).map(c => Vectores.imagen(iconoCat(c)))) : [] }; }
const iconoCat = c => Vectores.CATEGORIAS.includes(c) ? Vectores.iconoDe(c) : Vectores.de({ producto: c }).icono;
async function paginaEn(cv, pag, s) { const t = cv._t = {}, o = await recursos(pag); if (cv._t !== t) return; cv.width = 612 * s; cv.height = 792 * s; Catalogo.dibujar(cv.getContext('2d'), pag, C, { ...o, s }); }
async function verPagina() { const cv = $('catPag'), pag = pags[numP]; cv.hidden = $('catZoom').hidden = !pag; $('catNum').textContent = pag ? `${numP + 1} de ${pags.length}` : ''; $('catAnt').disabled = !numP; $('catSig').disabled = numP >= pags.length - 1; if (pag) await paginaEn(cv, pag, 1.7); }
$('catAnt').onclick = () => { numP--; verPagina(); }; $('catSig').onclick = () => { numP++; verPagina(); };
$('c-modo').onclick = e => { const b = e.target.closest('button'); if (b) { C.modo = b.dataset.v; numP = 0; verCatalogos(); } };
for (const [id, k] of [['c-dis', 'dis'], ['c-color', 'color']]) $(id).onclick = e => { const b = e.target.closest('button'); if (b) { C[k] = b.dataset.v; if (k === 'dis' && !numP) numP = 1; verCatalogos(); } };
$('c-op').onchange = e => { C[e.target.dataset.c] = e.target.checked; armar(); }; let relojC; for (const k of ['titulo', 'sub', 'validez']) $('c-' + k).oninput = e => { C[k] = e.target.value; clearTimeout(relojC); relojC = setTimeout(armar, 250); };
$('catPdf').onclick = async () => {
  const m = $('catMsg'), b = $('catPdf'), base = 'catalogo_' + ((C.titulo || 'productos').normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '_').toLowerCase() || 'productos'); b.disabled = true;
  try { const p = await Exportar.catalogo(pags, C, { recursos, fuentes: E.fuentes, avance: (a, t) => m.textContent = `Página ${a} de ${t}` }); if (p.length === 1) await entregar(base + '.pdf', p[0]); else { await Exportar.guion('/carteles/lib/jszip.min.js'); const z = new JSZip(); p.forEach((x, i) => z.file(`${base}_parte_${i + 1}.pdf`, x)); await entregar(base + '.zip', await z.generateAsync({ type: 'blob' })); } m.textContent = p.length > 1 ? `Quedó en ${p.length} archivos dentro de un ZIP.` : ''; }
  catch (e) { m.textContent = e.message || 'No se pudo preparar el catálogo'; } finally { b.disabled = false; }
};
async function listarCatalogos() { try { E.guardados = N ? await N.catalogos() : JSON.parse(localStorage.getItem('cartnube.catalogos') || '[]'); if (N) localStorage.setItem('cartnube.catCache', JSON.stringify(E.guardados)); } catch { try { E.guardados = JSON.parse(localStorage.getItem('cartnube.catCache') || '[]'); } catch { } }
  $('guardados').replaceChildren(...(E.guardados.length ? E.guardados.map(g => { const d = document.createElement('div'), t = document.createElement('b'), a = document.createElement('button'); d.className = 'linea'; t.className = 'crece'; t.textContent = g.nombre; a.textContent = 'Abrir'; a.onclick = () => { Object.assign(C, { cats: [], claves: [] }, g.datos); marcados.clear(); idCat = g.id; numP = 0; verCatalogos(); $('verCat').scrollIntoView({ block: 'start' }); }; d.append(t, a); if (puede('catalogos')) { const x = document.createElement('button'); x.className = 'rojo'; x.textContent = 'Eliminar'; x.onclick = async () => { if (x.dataset.s) { try { if (N) await N.quitarCatalogo(g.id); else localStorage.setItem('cartnube.catalogos', JSON.stringify(E.guardados.filter(q => q.id !== g.id))); listarCatalogos(); } catch { avisar('No se pudo eliminar'); } } else { x.dataset.s = 1; x.textContent = 'Confirmar'; setTimeout(() => { delete x.dataset.s; x.textContent = 'Eliminar'; }, 4000); } }; d.append(x); } return d; }) : [Object.assign(document.createElement('p'), { className: 'sua', textContent: 'Todavía no hay catálogos guardados.' })])); }
$('catGuardar').onclick = async () => { const nombre = (C.titulo || 'Catálogo de productos').slice(0, 80), datos = { ...C, claves: C.modo === 'marcados' ? delCatalogo().map(clave) : [] }, ya = E.guardados.find(g => g.nombre === nombre), g = { id: ya?.id || nuevoId(), nombre, datos }; if (JSON.stringify(datos).length > 190000) return avisar('Son demasiados productos marcados. Usa categorías.'); try { if (N) await N.guardarCatalogo(g); else localStorage.setItem('cartnube.catalogos', JSON.stringify([...E.guardados.filter(q => q.id !== g.id), g])); C.claves = datos.claves; idCat = g.id; await listarCatalogos(); avisar(ya ? 'Catálogo actualizado' : 'Catálogo guardado'); } catch (e) { avisar(e.permiso ? 'No tienes permiso para guardar catálogos' : 'No se pudo guardar. Revisa la conexión.'); } };

// ------------------------------------------------------------------ cuenta y panel
$('cuenta-b').onclick = () => ir('Panel');
const PERM = [['p_carteles', 'Hacer carteles'], ['p_catalogos', 'Hacer catálogos'], ['p_productos', 'Productos y precios'], ['admin', 'Administrar todo']];
$('pPermisos').innerHTML = PERM.map(([k, t]) => `<label class="linea"><input type="checkbox" data-k="${k}"><span>${t}</span></label>`).join('');
async function verPanel() {
  $('panTit').textContent = puede('admin') && N ? 'Administración' : 'Cuenta'; const q = E.ajustes.qr || {}; $('a-modo').value = q.modo || (N ? 'web' : 'link'); $('a-modo').options[0].hidden = !N; $('a-valor').value = q.valor || ''; modoQR(); if (!N) return;
  $('quien').textContent = `${E.perfil.nombre} (${E.perfil.usuario}), ${E.perfil.admin ? 'administrador' : 'personal'}`; if (!puede('admin')) return;
  try { const [ps, rg] = await Promise.all([N.personal(), N.registro()]);
    $('personal').replaceChildren(...ps.map(persona)); $('registro').replaceChildren(...rg.map(g => { const l = document.createElement('li'), s = document.createElement('small'); l.textContent = `${g.nombre} ${g.accion}${g.detalle ? ': ' + g.detalle : ''}`; s.textContent = new Date(g.cuando).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }); l.append(s); return l; }));
  } catch { $('personal').textContent = 'No se pudo cargar. Revisa la conexión.'; }
}
function persona(p) {
  const d = document.createElement('div'), t = document.createElement('div'), n = document.createElement('b'), u = document.createElement('span'), g = document.createElement('div'), f = document.createElement('div'); d.className = 'persona' + (p.activo ? '' : ' off'); n.textContent = p.nombre; u.className = 'sua'; u.textContent = `  ${p.usuario}${p.activo ? '' : ', desactivado'}`; t.append(n, u); g.className = 'marcas'; const yo = p.id === E.perfil.id;
  for (const [k, x] of PERM) { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); l.className = 'linea'; i.type = 'checkbox'; i.checked = p.admin || p[k]; i.disabled = yo || !p.activo || (p.admin && k !== 'admin'); i.onchange = () => accion({ accion: 'permisos', id: p.id, [k]: i.checked }, 'Permisos guardados'); s.textContent = x; l.append(i, s); g.append(l); }
  f.className = 'fila'; if (!yo) { const a = document.createElement('button'), b = document.createElement('button'), fo = document.createElement('form'); a.textContent = 'Cambiar clave'; b.textContent = p.activo ? 'Desactivar' : 'Reactivar'; if (p.activo) b.className = 'rojo'; fo.className = 'form'; fo.hidden = true; fo.innerHTML = '<label class="campo todo"><span>Clave nueva, mínimo 8 caracteres</span><input type="password" autocomplete="new-password" minlength="8" required></label><button class="pri todo">Guardar clave</button>'; a.onclick = () => fo.hidden = !fo.hidden; fo.onsubmit = e => { e.preventDefault(); accion({ accion: 'clave', id: p.id, clave: fo.querySelector('input').value }, 'Clave cambiada'); }; b.onclick = () => accion({ accion: 'permisos', id: p.id, activo: !p.activo }, p.activo ? 'Acceso desactivado' : 'Acceso reactivado'); f.append(a, b); d.append(t, g, f, fo); } else d.append(t, g); return d;
}
async function accion(d, bien) { try { await N.accion(d); avisar(bien); verPanel(); return true; } catch (e) { avisar(e.message); verPanel(); return false; } }
$('fPersona').onsubmit = async e => { e.preventDefault(); const d = { accion: 'crear', nombre: $('pNombre').value, usuario: $('pUsuario').value, clave: $('pClave').value }; $('pPermisos').querySelectorAll('input').forEach(i => d[i.dataset.k] = i.checked); $('pMsg').textContent = 'Creando'; try { await N.accion(d); e.target.reset(); $('pMsg').textContent = `Listo. ${d.nombre} entra con el usuario ${d.usuario.trim().toLowerCase()} y la clave que elegiste.`; verPanel(); } catch (x) { $('pMsg').textContent = x.message; } };
$('miClave').onclick = () => $('fClave').hidden = !$('fClave').hidden;
$('fClave').onsubmit = async e => { e.preventDefault(); try { await N.cambiarClave($('claveNueva').value); e.target.reset(); e.target.hidden = true; avisar('Clave cambiada'); } catch (x) { avisar(x.message); } };
$('salir').onclick = async () => { const f = E.items.filter(p => p.pend).length + E.catPend.size; if (f && !$('salir').dataset.s) { $('salir').dataset.s = 1; $('salir').textContent = `Hay ${f} cambios sin subir. Tocar para salir igual`; return; } const d = await idb; if (d) await new Promise(ok => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').clear(); t.oncomplete = t.onerror = ok; }); await N.salir(); };
function modoQR() { const m = $('a-modo').value; $('a-lbl').hidden = m === 'web'; $('a-t').textContent = m === 'wa' ? 'Número de WhatsApp, con código de país' : 'Enlace'; $('a-valor').placeholder = m === 'wa' ? '56912345678' : 'https://'; }
$('a-modo').onchange = modoQR;
$('a-ok').onclick = async () => { const modo = $('a-modo').value; let valor = $('a-valor').value.trim(); if (modo === 'wa') { valor = valor.replace(/\D/g, ''); if (valor.length === 9) valor = '56' + valor; if (valor.length < 10) return $('a-msg').textContent = 'Escribe el número completo, por ejemplo 56912345678'; } if (modo === 'link' && !/^https?:\/\/\S+\.\S+/.test(valor)) return $('a-msg').textContent = 'El enlace debe partir con https://'; $('a-msg').textContent = 'Guardando'; try { await ajustar({ qr: { modo, valor: modo === 'web' ? '' : valor } }); $('a-msg').textContent = 'Listo. Todos los carteles usan este QR.'; pintarLista(); } catch { $('a-msg').textContent = 'No se pudo guardar. Revisa la conexión y prueba otra vez.'; } };

// ------------------------------------------------------------------ 2.8: visor con zoom
/* Muestra el trabajo terminado en pantalla completa. Al acercar se vuelve a dibujar, así la letra se ve nítida. */
const Lupa = (() => {
  const d = $('lupa'), z = $('lupaZona'), cv = $('lupaCv'); let k = 1, base = 0, o = null, reloj, dedos = null, ult = 0, tapa = {};
  const pinta = () => { clearTimeout(reloj); reloj = setTimeout(() => d.open && o.pinta(cv, Math.round(Math.min(2600, base * k * Math.min(3, devicePixelRatio || 1))))?.then?.(r => { if (r && o.letra) { tapa = { N: r.llenoN, P: r.llenoP }; letra(); } }), 120); };
  const mide = () => { base = Math.min(z.clientWidth - 24, (z.clientHeight - 24) * o.razon); cv.style.width = base * k + 'px'; cv.style.height = base * k / o.razon + 'px'; $('lupaPct').textContent = Math.round(k * 100) + ' %'; $('lupaMenos').disabled = k <= 1; $('lupaMas').disabled = k >= 6; };
  const a = (n, x, y) => { n = Math.max(1, Math.min(6, n)); const r = z.getBoundingClientRect(), b = cv.getBoundingClientRect(); x ??= r.left + r.width / 2; y ??= r.top + r.height / 2; const u = (x - b.left) / b.width, w = (y - b.top) / b.height; k = n; mide(); const q = cv.getBoundingClientRect(); z.scrollLeft += q.left + u * q.width - x; z.scrollTop += q.top + w * q.height - y; pinta(); };
  const dos = t => [Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  z.addEventListener('touchstart', e => { if (e.touches.length === 2) { dedos = [dos(e.touches)[0], k]; e.preventDefault(); } }, { passive: false });
  z.addEventListener('touchmove', e => { if (dedos && e.touches.length === 2) { e.preventDefault(); const [l, x, y] = dos(e.touches); a(dedos[1] * l / dedos[0], x, y); } }, { passive: false });
  z.addEventListener('touchend', e => { if (e.touches.length < 2) { if (dedos) ult = 0; dedos = null; } });
  z.addEventListener('click', e => { const t = e.timeStamp; if (t - ult < 320) { ult = 0; a(k > 1.05 ? 1 : 2.5, e.clientX, e.clientY); } else ult = t; });
  z.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); a(k * (e.deltaY < 0 ? 1.15 : .87), e.clientX, e.clientY); } }, { passive: false });
  $('lupaMas').onclick = () => a(k * 1.4); $('lupaMenos').onclick = () => a(k / 1.4 < 1.05 ? 1 : k / 1.4); $('lupaPct').onclick = () => a(1); $('lupaNo').onclick = () => d.close();
  d.addEventListener('close', () => { clearTimeout(reloj); cv._t = null; cv.width = cv.height = 1; }); addEventListener('resize', () => { if (d.open) { mide(); pinta(); } });
  const letra = () => { const p = actual(), v = +p?.letra || 100; $('lupaLetraTxt').textContent = v === 100 ? 'Automático' : v + ' %' + (tapa.N ? ', máximo' : ''); $('lupaA').disabled = v <= 60; $('lupaB').disabled = v >= 200 || tapa.N;
    const u = +p?.numeros || 100; $('lupaNumTxt').textContent = u === 100 ? 'Automático' : u + ' %' + (tapa.P ? ', máximo' : ''); $('lupaC').disabled = u <= 50; $('lupaD').disabled = u >= 200 || tapa.P; };
  const mueveN = n => { ponNum((+actual().numeros || 100) + n); letra(); pinta(); }; $('lupaC').onclick = () => mueveN(-10); $('lupaD').onclick = () => mueveN(10);
  const mueve = n => { ponLetra((+actual().letra || 100) + n); letra(); pinta(); }; $('lupaA').onclick = () => mueve(-10); $('lupaB').onclick = () => mueve(10);
  return op => { o = op; k = 1; $('lupaTit').textContent = o.titulo; $('lupaLetra').hidden = $('lupaNum').hidden = !o.letra; tapa = {}; if (o.letra) letra(); if (!d.open) d.showModal(); mide(); z.scrollTo(0, 0); pinta(); };
})();
const verGrande = () => { const f = Motor.FORMATOS[E.formato] ? E.formato : 'media', l = Motor.lienzo(f); if (actual()) Lupa({ titulo: actual().producto || 'Cartel', razon: l.W / l.H, letra: puede('carteles'), pinta: (c, w) => pintar(c, actual(), f, w) }); };
$('grande').onclick = $('ampliar').onclick = verGrande;
$('hoja').onclick = $('hojaZoom').onclick = () => { const f = Motor.FORMATOS[E.formato], l = Motor.lienzo(E.formato), r = f.px ? l.W / l.H : f.hoja[0] / f.hoja[1]; if (elegidos().length) Lupa({ titulo: $('hojaTxt').textContent, razon: r, pinta: (c, w) => verHoja(elegidos(), c, w / r) }); };
$('catPag').onclick = $('catZoom').onclick = () => { if (pags[numP]) Lupa({ titulo: `Página ${numP + 1}`, razon: 612 / 792, pinta: (c, w) => paginaEn(c, pags[numP], w / 612) }); };

// ------------------------------------------------------------------ 2.7: ventana común, consulta, nombres, precios y vigencia
const nodo = (t, o = {}, ...h) => { const n = document.createElement(t); for (const [k, v] of Object.entries(o)) k in n && k !== 'list' ? n[k] = v : n.setAttribute(k, v); n.append(...h.filter(x => x !== null && x !== undefined && x !== false)); return n; };
const boton = (t, fn, c = '') => nodo('button', { type: 'button', className: c, onclick: fn }, t);
function ventana(titulo, ...h) { const d = $('ventana'); $('venTit').textContent = titulo; $('venCab').replaceChildren(); $('venCuerpo').replaceChildren(...h); $('venPie').replaceChildren(); $('venPie').hidden = true; if (!d.open) d.showModal(); $('venCuerpo').scrollTop = 0; return d; }
const pieVentana = (...h) => { $('venPie').replaceChildren(...h); $('venPie').hidden = !h.length; };
$('venNo').onclick = () => $('ventana').close();
const valorDe = t => { const v = Motor.leerPrecio(t || ''); return v.valor || 0; };
const dmy = f => f ? f.split('-').reverse().join('-') : '';
const miniDe = p => { const im = new Image(); im.className = 'mini'; im.alt = ''; (p.foto ? verFoto(p.foto) : Promise.resolve(null)).then(v => v || Vectores.imagen(Vectores.de(p).icono)).then(v => im.src = v.src).catch(() => { }); return im; };

/* Consulta: se escribe y los datos aparecen solos (lo que en Excel haría Worksheet_Change). */
function datosProducto(p) {
  const inc = +p.incluye || 1, caja = +p.caja || 0, v = /^\$ ?[\d.]+$/.test(p.precio || '') ? valorDe(p.precio) : 0, um = Motor.ppum(p), cs = E.items.filter(q => !q.demo && p.codigo && q.codigo === p.codigo), ult = cs.filter(q => !q.hasta || q.hasta >= hoy());
  return [['SKU', p.codigo || 'Sin dato'], p.barra && ['Código de barras', p.barra], ['Descripción', p.producto], ['Formato', p.formato || 'Sin dato'],
    ['Se vende por', p.incluye ? Catalogo.empaques(p).map(e => e.t).join(', ') : 'Sin dato'], [inc > 1 ? 'Precio del display' : 'Precio', p.precio || 'Sin precio'], inc > 1 && v && ['Precio por unidad', Motor.pesos(v / inc)], ...Catalogo.empaques(p).slice(1).filter(e => e.v).map(e => [`${e.t}, calculado`, e.v]),
    um.texto && ['Precio por medida', um.texto.toLowerCase()], ['Categoría', catDe(p)], ['Carteles', !cs.length ? 'Ninguno' : ult.length ? `${ult.length} vigente${ult.length > 1 ? 's' : ''}, ${ult[0].precio}${ult[0].hasta ? ' hasta el ' + dmy(ult[0].hasta) : ''}` : 'Con fecha vencida']].filter(Boolean);
}
function consultar(texto = '') {
  const bus = nodo('input', { type: 'search', id: 'conBus', placeholder: 'Nombre, marca o código', 'aria-label': 'Buscar un producto', autocomplete: 'off', enterkeyhint: 'search', value: texto }), n = nodo('p', { className: 'sua', role: 'status' }), res = nodo('div', { id: 'conRes' }); let tope = 30;
  ventana('Consultar producto', n, res); $('venCab').replaceChildren(bus);
  const uno = (p, varios) => { n.textContent = ''; res.replaceChildren(ficha(p, varios)); };
  const ficha = (p, varios) => {
    const f = nodo('div', { className: 'fichaP' }, nodo('div', { className: 'fCab' }, miniDe(p), nodo('div', {}, nodo('b', { className: 'fNom' }, p.producto), nodo('div', { className: 'fPre' }, p.precio || 'Sin precio', +p.incluye > 1 && nodo('small', {}, ` display de ${p.incluye}`)))),
      nodo('dl', {}, ...datosProducto(p).flatMap(([a, b]) => [nodo('dt', {}, a), nodo('dd', {}, b)])));
    pieVentana(...[varios && nodo('button', { type: 'button', onclick: ver, 'data-volver': '' }, 'Volver a la lista'), puede('carteles') && boton('Hacer cartel', () => { $('ventana').close(); cartelDe(p); }, 'pri'), boton('Copiar datos', async () => { try { await navigator.clipboard.writeText(datosProducto(p).filter(x => x[1] !== 'Sin dato').map(x => x.join(': ')).join('\n')); aviso('Datos copiados'); } catch { aviso('No se pudo copiar'); } }), puede('productos') && boton('Corregir', () => corregirProducto(p, q => { bus.value = q.codigo || q.producto; consultar(bus.value); }))].filter(Boolean));
    return f;
  };
  const aviso = t => { n.textContent = t; setTimeout(() => { if (n.textContent === t) n.textContent = ''; }, 3000); };
  function ver() {
    const t = bus.value.trim(); pieVentana(); if (!E.cat.length) { n.textContent = 'Todavía no hay productos cargados.'; res.replaceChildren(); return; }
    if (!t) { n.textContent = `Escribe un nombre, una marca o un código. Hay ${E.cat.length.toLocaleString('es-CL')} productos.`; res.replaceChildren(); return; }
    const ex = E.cat.find(p => p.codigo && sinT(p.codigo) === sinT(t) || p.barra && p.barra === t.replace(/\D/g, '')), l = ex ? [ex] : buscarProductos(t); if (l.length === 1) return uno(l[0]);
    n.textContent = l.length ? `${l.length} productos. Toca uno para ver sus datos.` : 'Ningún producto coincide. Prueba con menos letras.';
    res.replaceChildren(...l.slice(0, tope).map(p => { const b = filaProducto(p, x => { document.activeElement?.blur?.(); uno(x, true); $('venCuerpo').scrollTop = 0; }); b.className = 'elige'; return b; }), ...(l.length > tope ? [Object.assign(boton('Mostrar más', () => { tope += 60; ver(); }), { style: 'width:100%;margin-top:10px' })] : []));
  }
  bus.oninput = () => { tope = 30; ver(); }; bus.onkeydown = e => { if (e.key === 'Enter') bus.blur(); }; ver(); if (!texto) bus.focus();
}
$('consultar').onclick = () => consultar();
let ultimoToque = 0; const rebote = () => { const t = Date.now(), r = t - ultimoToque < 900; if (!r) ultimoToque = t; return r; };      // un doble toque no crea dos carteles
function cartelDe(x) { if (rebote()) return; E.items = E.items.filter(p => !p.demo); const p = { id: nuevoId(), estilo: 'OFERTA', orden: Date.now(), desde: hoy() }; E.items.push(p); E.actual = p.id; completar(x); editar(p.id); avisar('Cartel creado'); }
function corregirProducto(p, fin) {
  const v = {}, campo = (k, t, o = {}) => { v[k] = nodo('input', { value: p[k] ?? '', autocomplete: 'off', ...o }); return nodo('label', { className: 'campo' + (o.ancho ? ' todo' : '') }, nodo('span', {}, t), v[k]); }, m = nodo('p', { className: 'sua todo', role: 'alert' });
  const f = nodo('form', { className: 'form' }, campo('producto', 'Descripción', { ancho: 1, maxLength: 200 }), campo('formato', 'Formato', { placeholder: '250 g', maxLength: 80 }), campo('precio', 'Precio', { placeholder: '$ 1.990' }), campo('incluye', 'Unidades que incluye el precio', { inputMode: 'numeric', placeholder: '1' }), campo('caja', 'Unidades por caja', { inputMode: 'numeric' }), nodo('label', { className: 'campo' }, nodo('span', {}, 'También se vende por'), v.pack_tipo = nodo('select', {}, ...['', 'Pack', 'Display', 'Tira'].map(t => new Option(t || 'Nada más', t, false, t === (p.pack_tipo || ''))))), campo('pack_un', 'Unidades que trae', { inputMode: 'numeric', placeholder: '12' }), campo('categoria', 'Categoría', { ancho: 1, maxLength: 60 }), m, nodo('button', { className: 'pri todo' }, 'Guardar'));
  f.onsubmit = async e => { e.preventDefault(); const n = v.producto.value.trim(), pr = precioDe(v.precio.value.trim()); if (!n) return m.textContent = 'Falta la descripción'; if (v.precio.value.trim() && !pr.t) return m.textContent = 'No entiendo ese precio. Escríbelo como 1.990';
    const q = limpioP({ ...p, producto: n, formato: v.formato.value.trim(), precio: pr.t || '', incluye: +v.incluye.value.replace(/\D/g, '') || 1, caja: +v.caja.value.replace(/\D/g, '') || null, pack_tipo: v.pack_tipo.value || null, pack_un: v.pack_tipo.value ? +v.pack_un.value.replace(/\D/g, '') || null : null, categoria: v.categoria.value.trim() }); q.foto = p.foto; const antes = clave(p); await registrar([q], clave(q) !== antes ? [antes] : []); verCatalogo(); pintarLista(); avisar('Producto corregido'); fin(q); };
  ventana('Corregir producto', f);
}

/* Nombres completos: la lista maestra trae nombre, formato, cantidad y categoría de cada código. */
let NOM = null; const porNombrar = () => NOM && puede('productos') ? E.cat.filter(p => NOM[p.codigo] && !p.incluye) : [];
function avisoNombres() { const l = porNombrar().length; $('avNom').hidden = $('avCat').hidden = !l; if (l) $('avCatT').textContent = `A ${l} ${l === 1 ? 'producto le falta' : 'productos les falta'} el nombre completo, el contenido y cómo se ${l === 1 ? 'vende' : 'venden'}: unidad, display o caja.`; if (l) $('avNomT').textContent = `Puedo completar ${l} ${l === 1 ? 'producto' : 'productos'} con su nombre completo, formato, cantidad y categoría.`; }
function verNombres() {
  const l = porNombrar().sort((a, b) => a.producto.localeCompare(b.producto, 'es') || a.codigo.localeCompare(b.codigo)).map(p => { const [n, f, inc, caja, cat, duda, tipo, un] = NOM[p.codigo]; return { p, n, f, inc, caja, cat, duda, tipo, un, si: true }; }); let solo = '', tope = 40;
  const t = nodo('p', { className: 'sua' }), seg = nodo('div', { className: 'seg' }), li = nodo('div'); ventana('Completar nombres', t, seg, li);
  const falso = l.filter(x => valorDe(x.p.normal) > valorDe(x.p.precio)).length; t.textContent = 'Revisa y aplica. Nada cambia hasta que toques Aplicar.' + (falso ? ` También se quita el "precio normal" que venía del Excel: en ${falso} productos mostraría un descuento que no es real.` : '');
  const pie = () => { const n = l.filter(x => x.si).length, b = boton(n ? `Aplicar a ${n}` : 'Marca al menos uno', aplicar, 'pri crece'); b.disabled = !n; pieVentana(b); };
  function ver() {
    const pack = x => x.inc > 1, q = solo === 'duda' ? l.filter(x => x.duda) : solo === 'pack' ? l.filter(pack) : l;
    seg.replaceChildren(...[['', `Todos ${l.length}`], ['duda', `Con dudas ${l.filter(x => x.duda).length}`], ['pack', `Por display ${l.filter(pack).length}`]].map(([k, tx]) => { const b = boton(tx, () => { solo = k; tope = 40; ver(); }); b.setAttribute('aria-pressed', k === solo); return b; }));
    li.replaceChildren(...q.slice(0, tope).map(x => {
      const c = nodo('input', { type: 'checkbox', checked: x.si, onchange: () => { x.si = c.checked; pie(); }, 'aria-label': 'Aplicar a ' + x.n }), nom = nodo('b', {}, x.n), det = nodo('small'), pinta = () => { nom.textContent = x.n; det.textContent = [x.f || 'sin formato', x.inc > 1 && `${x.p.precio} es el display de ${x.inc}`, x.un > 1 && x.inc === 1 && `${x.tipo.toLowerCase()} de ${x.un}`, x.caja && `caja de ${x.caja}`, x.cat].filter(Boolean).join(' · '); }; pinta();
      const a = nodo('input', { value: x.n, 'aria-label': 'Nombre', oninput: () => { x.n = a.value.trim(); pinta(); } }), b = nodo('input', { value: x.f, 'aria-label': 'Formato', oninput: () => { x.f = b.value.trim(); pinta(); } }), ed = nodo('div', { className: 'form', hidden: true }, nodo('label', { className: 'campo todo' }, nodo('span', {}, 'Nombre'), a), nodo('label', { className: 'campo todo' }, nodo('span', {}, 'Formato'), b));
      return nodo('div', { className: 'nomF' }, nodo('div', { className: 'linea', style: 'border:0' }, nodo('label', {}, c, nodo('span', {}, nodo('small', {}, `Antes: ${x.p.producto} · ${x.p.codigo}`), nom, det, x.duda && nodo('small', { className: 'duda' }, x.duda))), boton('Editar', () => { ed.hidden = !ed.hidden; if (!ed.hidden) a.focus(); })), ed);
    }), ...(q.length > tope ? [Object.assign(boton(`Mostrar más (${q.length - tope})`, () => { tope += 80; ver(); }), { style: 'width:100%;margin-top:10px' })] : [])); pie();
  }
  async function aplicar() {
    const s = l.filter(x => x.si && x.n), viejos = new Map(s.map(x => [x.p.codigo, x])); pieVentana(); await registrar(s.map(x => ({ ...x.p, producto: x.n, formato: x.f || x.p.formato || '', incluye: x.inc, caja: x.caja || null, pack_tipo: x.tipo || null, pack_un: x.un || null, categoria: x.cat, normal: '' })));
    let k = 0; if (puede('carteles')) E.items.forEach(q => { const x = !q.demo && viejos.get(q.codigo); if (x && q.producto === x.p.producto) { q.producto = x.n; if (!q.formato) q.formato = x.f; if (q.normal && q.normal === x.p.normal) q.normal = ''; guardar(q); k++; } });
    $('ventana').close(); E.catFiltro = ''; verCatalogo(); pintarLista(); if (E.vista === 'Catalogos') verCatalogos(); if (E.vista === 'Editar') llenar(); avisar(`${s.length} productos completados` + (k ? ` y ${k} ${k === 1 ? 'cartel' : 'carteles'}` : ''));
  }
  ver();
}
$('nomVer').onclick = $('avCatB').onclick = verNombres;

/* Precios que cambiaron en la lista desde que se hizo el cartel. */
let listaDe = null, listaM = new Map(); const enLista = c => { if (listaDe !== E.cat) { listaDe = E.cat; listaM = new Map(E.cat.filter(p => p.codigo).map(p => [p.codigo, p])); } return listaM.get(c); };
const cambioPrecio = p => { const x = !p.demo && p.codigo && p.precio && enLista(p.codigo); return x && /^\$ [\d.]+$/.test(x.precio || '') && (p.lista ? p.lista !== x.precio : /^\$ ?[\d.]+$/.test(p.precio) && valorDe(p.precio) > valorDe(x.precio)) ? x : null; };
/* Los carteles hechos antes de la 2.7 no recuerdan el precio de lista: si hoy coincide, se anota para detectar el próximo cambio. */
const sembrar = () => { if (puede('carteles')) E.items.forEach(p => { if (!p.demo && !p.lista && p.codigo && p.precio && enLista(p.codigo)?.precio === p.precio) { p.lista = p.precio; guardar(p); } }); };
function preciosNuevos() {
  return E.cat.length ? E.items.map(p => [p, cambioPrecio(p)]).filter(x => x[1]).map(([p, x]) => ({ p, x, si: !p.lista || p.precio === p.lista })) : [];
}
function verPrecios() {
  const l = preciosNuevos(); if (!l.length) return; const li = nodo('div'); ventana('Precios por actualizar', nodo('p', { className: 'sua' }, 'Tu lista cambió después de hacer estos carteles. Los marcados toman el precio nuevo; los demás conservan su oferta.'), li);
  const pie = () => { const n = l.filter(x => x.si).length; pieVentana(boton(n ? `Actualizar ${n} e imprimir` : 'Conservar todos', () => {
    l.forEach(x => { if (x.si) x.p.precio = x.x.precio; x.p.lista = x.x.precio; guardar(x.p); }); $('ventana').close(); pintarLista(); if (!n) return avisar('Los carteles conservan su precio');
    E.items.forEach(q => E.sel.set(q.id, 0)); l.forEach(x => x.si && E.sel.set(x.p.id, 1)); ir('Imprimir'); avisar(`${n} ${n === 1 ? 'cartel actualizado' : 'carteles actualizados'}, listos para imprimir`); }, 'pri crece')); };
  li.replaceChildren(...l.map(x => { const c = nodo('input', { type: 'checkbox', checked: x.si, onchange: () => { x.si = c.checked; pie(); } }); return nodo('div', { className: 'linea' }, nodo('label', {}, c, nodo('span', {}, nodo('b', {}, x.p.producto), nodo('small', {}, `Cartel ${x.p.precio} · lista ${x.p.lista ? x.p.lista + ' → ' : ''}${x.x.precio}`), !x.si && nodo('small', {}, 'Es una oferta distinta a la lista: se conserva')))); })); pie();
}
/* Ofertas vencidas o por vencer. */
const enDias = n => { const d = new Date(hoy() + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }, vencida = p => !!p.hasta && p.hasta < hoy();
function verVigencia(que) {
  const l = E.items.filter(p => !p.demo && (que === 'vencidas' ? vencida(p) : p.hasta >= hoy() && p.hasta <= enDias(3))).map(p => ({ p, si: true })); if (!l.length) return;
  const f = nodo('input', { type: 'date', min: hoy(), value: enDias(7), 'aria-label': 'Nueva fecha' }), li = nodo('div'), pie = () => { const n = l.filter(x => x.si).length, a = boton(`Extender ${n}`, () => { if (!f.value || f.value < hoy()) return f.focus(); l.filter(x => x.si).forEach(x => { x.p.hasta = f.value; if (vencida({ hasta: x.p.desde })) x.p.desde = hoy(); guardar(x.p); E.sel.set(x.p.id, 1); }); fin(`${n} ${n === 1 ? 'oferta extendida' : 'ofertas extendidas'} hasta el ${dmy(f.value)}`); }, 'pri crece'), b = boton(`Eliminar ${n}`, () => { const q = l.filter(x => x.si).map(x => x.p); q.forEach(quitarCartel); fin(`${q.length} ${q.length === 1 ? 'cartel eliminado' : 'carteles eliminados'}`, 'Deshacer', () => { q.forEach(p => { E.borrados = E.borrados.filter(x => x !== p.id); delete p.base; E.items.push(p); guardar(p); }); E.items.sort((a, b) => (a.orden || 0) - (b.orden || 0)); pintarLista(); }); }, 'rojo crece'); a.disabled = b.disabled = !n; pieVentana(a, b); }, fin = (...a) => { $('ventana').close(); guardarLocal(); ir('Lista'); avisar(...a); };
  li.append(...l.map(x => { const c = nodo('input', { type: 'checkbox', checked: true, onchange: () => { x.si = c.checked; pie(); } }); return nodo('div', { className: 'linea' }, nodo('label', {}, c, nodo('span', {}, nodo('b', {}, x.p.producto || 'Sin nombre'), nodo('small', {}, `${x.p.precio || ''} · ${que === 'vencidas' ? 'venció' : 'vence'} el ${dmy(x.p.hasta)}`)))); }));
  ventana(que === 'vencidas' ? 'Ofertas vencidas' : 'Ofertas por vencer', nodo('label', { className: 'campo' }, nodo('span', {}, 'Extender hasta'), f), li); pie();
}
function quitarCartel(p) { const i = E.items.indexOf(p); if (i >= 0) E.items.splice(i, 1); E.sel.delete(p.id); clearTimeout(cola.get(p.id)); if (!p.demo) { E.borrados.push(p.id); quitarNube(p.id); } if (E.actual === p.id) E.actual = null; }
let hAl = ''; function alertas() {
  const v = E.items.filter(p => !p.demo && vencida(p)).length, w = E.items.filter(p => !p.demo && p.hasta >= hoy() && p.hasta <= enDias(3)).length, n = preciosNuevos().length, h = puede('carteles') ? `${n}|${v}|${w}` : ''; if (h === hAl) return; hAl = h; const s = (c, a, b) => `${c} ${c === 1 ? a : b}`;
  $('alertas').replaceChildren(...(h ? [n && [s(n, 'cartel con precio por actualizar', 'carteles con precio por actualizar'), verPrecios], v && [s(v, 'oferta vencida', 'ofertas vencidas'), () => verVigencia('vencidas')], w && [s(w, 'oferta vence', 'ofertas vencen') + ' en 3 días o menos', () => verVigencia('porvencer')]] : []).filter(Boolean).map(([t, fn]) => { const b = boton(t, fn, 'alerta'); b.insertAdjacentHTML('beforeend', '<svg class="i"><path d="m9 6 6 6-6 6"/></svg>'); return b; }));
}

// ------------------------------------------------------------------ arranque
async function nube() {
  if (N) { E.assets = N.assets; N.db.doc('ajustes/general').get().then(async s => { E.ajustes = s.exists ? s.data() : {}; pintarLista(); if (E.vista === 'Editar') refrescar(); }).catch(() => { }); bajarProductos(); setInterval(() => document.visibilityState === 'visible' && bajarProductos(), 60000); addEventListener('online', () => { bajarProductos(); E.items.filter(p => p.pend).forEach(subir); }); }
  const usar = n => window.claude?.use ? claude.use(n).catch(() => null) : null;
  usar('downloads')?.then(d => E.bajar = d);
  usar('sample')?.then(async s => { if (!s) return; E.claude = s; $('leerIA').hidden = false; try { if ((await s.limits()).images) $('lblFotoLista').hidden = false; } catch { } });
  const lento = setTimeout(() => estado('Guardando en este equipo'), 10000), [db, as] = N ? [N.db, N.assets] : await Promise.all([usar('db'), usar('assets')]); clearTimeout(lento);
  if (!db) return estado('Guardando en este equipo'); E.assets = as; let primera = true;
  db.collection('carteles').onSnapshot(s => {
    if (s.metadata?.fromCache && !s.docs.length) return;
    E.db = db; const docs = new Map(s.docs.map(d => [d.id, d.data()])), mios = new Map(E.items.filter(p => !p.demo).map(p => [p.id, p])), sal = [];
    for (const [id, d] of docs) { if (E.borrados.includes(id)) { quitarNube(id); continue; } const y = mios.get(id); if (y?.pend) sal.push(y); else if (y) { CAMPOS.forEach(c => delete y[c]); Object.assign(y, structuredClone(d)); y.base = structuredClone(d); sal.push(y); } else sal.push({ ...structuredClone(d), id, base: structuredClone(d) }); }
    for (const [id, p] of mios) if (!docs.has(id) && p.pend) sal.push(p);
    E.items = sal.length ? sal.sort((a, b) => (a.orden || 0) - (b.orden || 0)) : E.items.some(p => p.demo) ? E.items : DEMO.map(d => ({ ...d }));
    if (primera) { primera = false; bajarCatalogo(); E.items.filter(p => p.pend).forEach(subir); } estado(textoNube()); guardarLocal(); pintarLista();
    if (E.vista === 'Editar') { if (!actual()) ir('Lista'); else if (!actual().pend) llenar(); } if (E.vista === 'Imprimir') imprimir();
  }, () => estado('Sin conexión, guardado en este equipo'));
  db.doc('ajustes/general').get().then(async s => { const id = s.exists && s.data().logo; if (s.exists) E.ajustes = s.data(); if (id) { const i = await verFoto({ id }); if (i) usarLogo(i); } }).catch(() => { });
}
(async () => {
  if (N) E.perfil = await N.entrar();
  try { let g = {}; try { g = JSON.parse(localStorage.getItem('cartnube.v1') || '{}'); } catch { } const o = await fotoLocal('estado'); if (o?.t > (g.t || 0)) g = o; E.items = Array.isArray(g.items) ? g.items : []; E.borrados = g.borrados || []; if (Motor.FORMATOS[g.formato]) E.formato = g.formato; if (PT[g.medida2]) E.ppum = g.medida2; E.guias = g.guias !== false; } catch { }
  if (!E.items.length) E.items = DEMO.map(d => ({ ...d }));
  const cat = await fotoLocal('catalogo'); if (cat?.l) { E.cat = cat.l; E.catV = cat.v; E.catDesde = cat.desde || ''; E.catLocal = !!cat.pend; E.catPend = new Set(cat.pendientes || (N && !cat.desde ? cat.l.map(clave) : [])); E.catFuera = new Set(cat.fuera || []); }
  try { await Vectores.cargar(); contar(); for (const n of new Set(Object.values(Motor.TEMAS).flatMap(t => t.v || []))) E.vec[n] = await Vectores.imagen(n); } catch { }
  nube(); fetch('nombres.json').then(r => r.ok ? r.json() : null).then(j => { NOM = j; if (E.vista === 'Agregar') verCatalogo(); else avisoNombres(); }).catch(() => { });
  try { [E.fuentes, E.logo] = await Promise.all([Motor.fuentes(), E.logo]); const b = await fotoLocal('logo'); if (b) { E.logo = await deBlob(b); $('marca').src = E.logo.src; } E.version++; } catch (e) { estado('Faltó cargar parte de la app. Vuelve a abrirla.'); }
  const h = location.hash.slice(1); $('cuenta-b').hidden = false; if (E.perfil) { const c = $('cuenta-t'); c.textContent = E.perfil.nombre.trim().split(/\s+/).slice(0, 2).map(x => x[0].toUpperCase()).join(''); c.hidden = false; $('cuenta-b').querySelector('svg').style.display = 'none'; $('cuenta-b').setAttribute('aria-label', `Cuenta de ${E.perfil.nombre} y administración`); } if (E.perfil) $('quienEmp').textContent = window.NEGOCIO; ir(h === 'imprimir' ? 'Imprimir' : h === 'agregar' ? 'Agregar' : 'Lista'); window.APP = E;
})();
}

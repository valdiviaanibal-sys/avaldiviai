{
const $ = id => document.getElementById(id), hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CAMPOS = ['codigo', 'producto', 'formato', 'precio', 'normal', 'estilo', 'sello', 'desde', 'hasta', 'stock', 'medida', 'qr', 'unidades', 'zoom', 'foto', 'foto2', 'orden'];
const DEMO = ['OFERTA', 'MAYORISTA', 'FUTURO', 'LIQUIDACION', 'FRESCO', 'FIESTAS'].map((estilo, i) => ({ id: 'demo' + i, demo: true, orden: i, codigo: 'SANREMO', producto: 'Salsa San Remo', formato: '200 g', precio: '2 X $ 850', estilo, foto: { url: 'img/sanremo.jpg' } }));
const E = { items: [], actual: null, vista: 'Lista', formato: 'media', ppum: 'chico', sel: new Map(), logo: null, fuentes: null, db: null, assets: null, bajar: null, claude: null };

// ------------------------------------------------------------------ fotos y guardado local
const idb = new Promise(ok => { try { const r = indexedDB.open('dibi-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const fotoLocal = async (k, v) => { const d = await idb; if (!d) return null; return new Promise(ok => { const t = d.transaction('f', v ? 'readwrite' : 'readonly').objectStore('f'), r = v ? t.put(v, k) : t.get(k); r.onsuccess = () => ok(v ? true : r.result); r.onerror = () => ok(null); }); };
const memoria = new Map();
const deBlob = b => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => ok(i); i.onerror = () => no(new Error('imagen dañada')); i.src = u; });
const deUrl = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no cargó la foto')); i.src = u; });
function verFoto(f) {
  if (!f) return null; const k = f.k || f.id || f.url;
  if (!memoria.has(k)) memoria.set(k, (async () => {
    let img = null, b = f.k && await fotoLocal(f.k);
    if (!b && f.id) { try { const r = await fetch('/_blob/' + f.id); if (r.ok) { b = await r.blob(); if (f.k) fotoLocal(f.k, b); } } catch { } }
    img = b ? await deBlob(b) : await deUrl(f.url || '/_blob/' + f.id);
    img.recortada = f.url ? true : f.recortada !== false; return img;
  })().catch(() => { memoria.delete(k); return null; }));
  return memoria.get(k);
}
const fotosDe = async p => (await Promise.all([verFoto(p.foto), verFoto(p.foto2)])).filter(Boolean);
const limpio = p => Object.fromEntries(CAMPOS.filter(c => p[c] !== undefined && p[c] !== '' && p[c] !== null).map(c => [c, p[c]]));
function guardarLocal() { try { localStorage.setItem('dibi.v1', JSON.stringify({ items: E.items.filter(p => !p.demo), borrados: E.borrados, formato: E.formato, medida2: E.ppum })); } catch { } }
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
  enCurso.add(p.id); const antes = JSON.stringify(limpio(p));
  try {
    for (const c of ['foto', 'foto2']) if (p[c]?.k && !p[c].id && E.assets) { const b = await fotoLocal(p[c].k); if (b) p[c] = { ...p[c], id: (await E.assets.upload(b)).id }; }
    await E.db.doc('carteles/' + p.id).set(limpio(p));
    if (JSON.stringify({ ...limpio(p), foto: 0, foto2: 0 }) === JSON.stringify({ ...JSON.parse(antes), foto: 0, foto2: 0 }) || !E.items.includes(p)) delete p.pend; else cola.set(p.id, setTimeout(() => subir(p), 300));
    guardarLocal(); estado(E.items.some(q => q.pend) ? 'Guardando' : 'Todo guardado');
  } catch (e) { estado('Sin conexión, guardado en este equipo'); cola.set(p.id, setTimeout(() => subir(p), 15000)); }
  finally { enCurso.delete(p.id); }
}
async function quitarNube(id) { if (!E.db) return; try { await E.db.doc('carteles/' + id).delete(); E.borrados = E.borrados.filter(b => b !== id); guardarLocal(); } catch { } }

// ------------------------------------------------------------------ revisión
function revisar(p) {
  const a = [], pr = Motor.leerPrecio(p.precio), um = Motor.ppum(p);
  if (!p.producto) a.push('Falta el nombre del producto');
  if (!p.precio) a.push('Falta el precio'); else if (pr.libre !== undefined) a.push('El precio no trae un monto en pesos');
  if (!p.foto) a.push('Falta la foto');
  if (p.normal && !Motor.ahorro(p)) a.push('El precio normal no es mayor que la oferta');
  if (!p.hasta && !p.stock) a.push('Falta la vigencia de la oferta'); else if (p.hasta && p.hasta < hoy()) a.push('La oferta ya venció');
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
  Motor.dibujar(cv.getContext('2d'), p, { W: z.W, H: z.H, s: cv.width / z.W, logo: E.logo, fotos, ppum: E.ppum });
}
const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target._p) { const c = e.target, p = c._p; c._p = null; pintar(c, p); } }), { rootMargin: '300px' });
const nodos = new Map();
function pintarLista() {
  const q = $('buscar').value.trim().toLowerCase(), ver = E.items.filter(p => !q || `${p.producto} ${p.codigo}`.toLowerCase().includes(q)), vivos = new Set(ver.map(p => p.id));
  $('demo').hidden = !E.items.some(p => p.demo); $('buscar').hidden = E.items.length < 8 && !q;
  $('cuenta').textContent = E.items.some(p => p.demo) ? 'Ejemplos' : E.items.length === 1 ? '1 cartel' : `${E.items.length} carteles`;
  for (const [id, n] of nodos) if (!vivos.has(id)) { ojo.unobserve(n.cv); n.b.remove(); nodos.delete(id); }
  ver.forEach((p, i) => {
    let n = nodos.get(p.id);
    if (!n) { const b = document.createElement('button'), cv = document.createElement('canvas'), t = document.createElement('b'), a = document.createElement('span'); b.className = 'cartel'; b.append(cv, t, a); b.onclick = () => editar(p.id); n = { b, cv, t, a }; nodos.set(p.id, n); }
    const h = JSON.stringify(limpio(p)) + E.ppum + E.version;
    if (n.h !== h) { n.h = h; n.cv._p = p; ojo.unobserve(n.cv); ojo.observe(n.cv); n.t.textContent = p.producto || 'Sin nombre'; const v = revisar(p); n.a.textContent = v.length ? v[0] + (v.length > 1 ? ` y ${v.length - 1} más` : '') : 'Listo para imprimir'; n.a.className = 'nota' + (v.length ? '' : ' ok'); }
    n.b.classList.toggle('sel', E.actual === p.id && E.vista === 'Editar');
    if ($('lista').children[i] !== n.b) $('lista').insertBefore(n.b, $('lista').children[i] || null);
  });
}
E.version = 0;

// ------------------------------------------------------------------ navegación
const ancha = matchMedia('(min-width:940px)');
function ir(v) {
  E.vista = v; const lado = v === 'Lista' && ancha.matches ? (E.actual && E.items.some(p => p.id === E.actual) ? 'Editar' : E.items[0] ? (E.actual = E.items[0].id, 'Editar') : 'Agregar') : v; E.vista = lado;
  for (const n of ['Lista', 'Editar', 'Agregar', 'Imprimir']) $('v' + n).hidden = n !== lado;
  document.querySelectorAll('nav button').forEach(b => { const s = b.dataset.v === lado || (lado === 'Editar' && b.dataset.v === 'Lista'); s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  if (lado === 'Editar') llenar(); if (lado === 'Imprimir') imprimir(); if (lado === 'Agregar') verCatalogo(); pintarLista();
}
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) ir(b.dataset.v); };
ancha.addEventListener('change', () => ir(E.vista));
const editar = id => { E.actual = id; ir('Editar'); $('vEditar').scrollTop = 0; };
const actual = () => E.items.find(p => p.id === E.actual);
let relojT; function avisar(t, accion, fn) { const c = $('tostada'); c.textContent = t; if (accion) { const b = document.createElement('button'); b.textContent = accion; b.onclick = () => { c.hidden = true; fn(); }; c.append(b); } c.hidden = false; clearTimeout(relojT); relojT = setTimeout(() => c.hidden = true, accion ? 7000 : 3500); }

// ------------------------------------------------------------------ editor
$('temas').innerHTML = Object.entries(Motor.TEMAS).map(([k, t]) => `<button data-t="${k}"><i style="background:linear-gradient(115deg,${t.muestra[0]} 58%,${t.muestra[1]} 58%)"></i>${t.nombre}</button>`).join('');
const TXT = ['producto', 'formato', 'precio', 'normal', 'codigo', 'desde', 'hasta', 'stock', 'sello', 'medida', 'qr'];
let cuadro = 0;
function refrescar() { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(() => { const p = actual(); if (!p) return; const g = $('grande'), f = Motor.FORMATOS[E.formato] ? E.formato : 'media', z = Motor.lienzo(f), alto = Math.min(innerHeight * .42, 460), w = Math.min($('vEditar').clientWidth - 32, alto * z.W / z.H); g.style.width = w + 'px'; pintar(g, p, f, w * Math.min(2, devicePixelRatio || 1)); revision(p); pintarLista(); }); }
function revision(p) { const v = revisar(p), um = Motor.ppum(p); $('avisos').replaceChildren(...[...v, ...(um.texto ? ['Precio por medida calculado: ' + um.texto.toLowerCase()] : []), ...(v.length ? [] : ['Listo para imprimir'])].map(t => { const l = document.createElement('li'); l.textContent = t; return l; })); }
function llenar() {
  const p = actual(); if (!p) return ir('Lista');
  for (const c of TXT) if (document.activeElement !== $('f-' + c)) $('f-' + c).value = p[c] ?? ''; $('f-zoom').value = p.zoom || 100; $('f-sello').placeholder = Motor.TEMAS[p.estilo]?.sello || '';
  controles(p); refrescar();
}
function controles(p) {
  document.querySelectorAll('#temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === p.estilo));
  $('unidades').innerHTML = [['', 'Auto'], [1, '1'], [2, '2'], [3, '3']].map(([v, t]) => `<button data-u="${v}" aria-pressed="${(p.unidades || '') == v}">${t}</button>`).join('');
  const f = $('fotos'); f.replaceChildren();
  for (const c of ['foto', 'foto2']) if (p[c]) { const d = document.createElement('div'); d.className = 'foto'; f.append(d); verFoto(p[c]).then(i => { if (i) { const m = new Image(); m.src = i.src; m.alt = c === 'foto' ? 'Foto principal' : 'Segunda foto'; d.append(m); } else d.textContent = 'No cargó'; }); }
  const pon = (t, c, varias) => { const l = document.createElement('label'); l.className = 'boton'; l.textContent = t; const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => i.files[0] && ponerFoto(p, c, i.files[0]); l.append(i); f.append(l); };
  pon(p.foto ? 'Cambiar foto' : 'Poner foto', 'foto'); if (p.foto) pon(p.foto2 ? 'Cambiar segunda' : 'Segunda foto', 'foto2');
  const bt = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; f.append(b); };
  if (p.foto?.o) { bt(p.foto.recortada === false ? 'Quitar fondo' : 'Dejar con fondo', () => rehacer(p, p.foto.recortada === false)); if (p.foto.recortada !== false && p.foto.m !== 'ia') bt('Recortar con IA', () => rehacer(p, true, true)); }
  if (p.foto2) bt('Sacar segunda', () => { delete p.foto2; guardar(p); llenar(); });
}
$('ficha').addEventListener('input', e => { const p = actual(), c = e.target.id?.slice(2); if (!p || !e.target.id.startsWith('f-')) return; if (c === 'zoom') p.zoom = +e.target.value; else p[c] = c === 'stock' ? e.target.value.replace(/\D/g, '') : e.target.value; const eraDemo = p.demo; guardar(p); if (eraDemo) E.actual = p.id; refrescar(); });
$('f-precio').onblur = $('f-normal').onblur = e => { const v = e.target.value.trim(); if (/^\d[\d.]*$/.test(v)) { e.target.value = '$ ' + (+v.replace(/\./g, '')).toLocaleString('es-CL', { useGrouping: 'always' }); e.target.dispatchEvent(new Event('input', { bubbles: true })); } };
const cambiar = fn => { const p = actual(); if (!p) return; fn(p); guardar(p); E.actual = p.id; llenar(); };
$('temas').onclick = e => { const b = e.target.closest('button'); if (b) cambiar(p => p.estilo = b.dataset.t); };
$('unidades').onclick = e => { const b = e.target.closest('button'); if (b) cambiar(p => p.unidades = b.dataset.u); };
$('duplicar').onclick = () => { const p = actual(), n = { ...structuredClone(limpio(p)), id: nuevoId(), orden: Date.now() }; E.items = E.items.filter(q => !q.demo); E.items.push(n); guardar(n); editar(n.id); avisar('Cartel duplicado'); };
$('borrar').onclick = () => { const p = actual(), i = E.items.indexOf(p); E.items.splice(i, 1); E.sel.delete(p.id); clearTimeout(cola.get(p.id)); if (!p.demo) { E.borrados.push(p.id); quitarNube(p.id); } guardarLocal(); E.actual = null; ir('Lista'); avisar('Cartel eliminado', 'Deshacer', () => { E.borrados = E.borrados.filter(b => b !== p.id); E.items.splice(i, 0, p); if (!p.demo) guardar(p); editar(p.id); }); };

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
  let nuevos = 0, act = 0; if (!lista.length) return; E.items = E.items.filter(p => !p.demo);
  lista.forEach((d, i) => { const v = limpio(d), ya = v.codigo && E.items.find(p => p.codigo === v.codigo && p.estilo === (v.estilo || 'OFERTA')); if (ya) { Object.assign(ya, v); guardar(ya); act++; } else { const p = { estilo: 'OFERTA', ...v, id: nuevoId(), orden: Date.now() + i }; const f = v.codigo && E.items.find(q => q.codigo === v.codigo && q.foto); if (f) p.foto = f.foto; E.items.push(p); guardar(p); nuevos++; } });
  ir('Lista'); avisar([nuevos && `${nuevos} ${nuevos === 1 ? 'cartel nuevo' : 'carteles nuevos'}`, act && `${act} actualizados`].filter(Boolean).join(', '));
}
$('nuevo').onclick = () => { E.items = E.items.filter(p => !p.demo); const p = { id: nuevoId(), estilo: 'OFERTA', orden: Date.now(), desde: hoy() }; E.items.push(p); guardar(p); editar(p.id); $('f-producto').focus(); };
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
const cargarXLSX = () => Exportar.guion('lib/xlsx.full.min.js'), clp = n => '$ ' + Math.round(n).toLocaleString('es-CL', { useGrouping: 'always' });
// Reconoce cada columna por su título. El orden de los patrones es la prioridad.
const PISTAS = {
  codigo: [/^(COD(IGO)?|SKU|ID|ITEM|ARTICULO|REF(ERENCIA)?|PLU)$/, /^COD.*(PROD|ART|INT|ITEM)/, /SKU|^COD/, /BARRA|EAN/],
  producto: [/^(PRODUCTO|DESCRIPCION|NOMBRE|DETALLE|GLOSA|ARTICULO)S?$/, /(NOMBRE|DESCRIP|DETALLE|GLOSA)/, /PRODUCTO/, /ARTICULO|ITEM/],
  formato: [/^(FORMATO|GRAMAJE|CONTENIDO|PRESENTACION|ENVASE|PESO|MEDIDA)$/, /FORMATO|GRAMAJE|CONTENIDO|PRESENTACION/],
  precio: [/OFERTA|PROMO/, /PRECIO.*(VENTA|PUBLICO|FINAL|IVA_INC|C\/?_?IVA|CON_IVA|BRUTO|SALA)|^(PVP|P\.?_?VENTA)$/, /^(PRECIO|VALOR)S?(_UNITARIO|_UNIT\.?|_\$)?$/, /^PRECIO(?!.*(COSTO|COMPRA|NORMAL))/, /VALOR|NETO/, /PRECIO/],
  normal: [/PRECIO_?(NORMAL|ANTES|ANTERIOR|REFERENCIA|LISTA)/, /^(NORMAL|ANTES)$/],
  estilo: [/^(ESTILO|CAMPANA|PLANTILLA)$/], qr: [/^(LINK_QR|QR|LINK|URL|ENLACE)$/], desde: [/^(DESDE|INICIO|VIGENCIA_DESDE)$/], hasta: [/^(HASTA|TERMINO|VENCE_OFERTA|VIGENCIA_HASTA|VIGENCIA)$/], stock: [/^STOCK/], sello: [/^SELLO$/]
};
const NOMBRES = { producto: 'Nombre del producto', precio: 'Precio', codigo: 'Código', formato: 'Formato o gramaje', normal: 'Precio normal' };
function detectar(fila) {
  const c = fila.map(plano), m = {}, usadas = new Set();
  for (const k of ['codigo', 'producto', 'normal', 'precio', 'formato', 'estilo', 'qr', 'desde', 'hasta', 'stock', 'sello']) for (const re of PISTAS[k]) { const i = c.findIndex((t, j) => t && t.length < 45 && !usadas.has(j) && re.test(t)); if (i >= 0) { m[k] = i; usadas.add(i); break; } }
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
    mostrarMapa();
  } catch (x) { msg.textContent = /password|encrypt/i.test(x.message) ? 'El archivo tiene clave. Guárdalo sin clave y vuelve a subirlo.' : x.message?.startsWith('El ') ? x.message : x.message?.startsWith('La ') ? x.message : 'No se pudo leer el archivo. Guárdalo como .xlsx e inténtalo de nuevo.'; }
};
function convertir() {
  const { t, fila, m } = X, iva = $('iva').checked, lista = [], dudas = [], sinPrecio = [], tx = (r, k) => m[k] === undefined ? '' : r[m[k]] instanceof Date ? '' : String(r[m[k]] ?? '').replace(/\s+/g, ' ').trim();
  for (const r of t.slice(fila + 1)) {
    let nombre = tx(r, 'producto'); if (!nombre || !/[a-záéíóúñ]/i.test(nombre)) continue;
    const pr = precioDe(m.precio === undefined ? '' : r[m.precio], iva), cod = tx(r, 'codigo'); if (!pr.t && !pr.duda && (!cod || /^(sub)?total/i.test(nombre))) continue;   // títulos de categoría y totales
    let fo = tx(r, 'formato'); if (/^\d+([.,]\d+)?$/.test(fo)) fo = ''; if (!fo) [nombre, fo] = separar(nombre);
    const o = { codigo: cod, producto: nombre, formato: fo, precio: pr.t || '', normal: precioDe(m.normal === undefined ? '' : r[m.normal], iva).t || '' };
    if (pr.duda) dudas.push(nombre); else if (!pr.t) sinPrecio.push(nombre);
    if (m.estilo !== undefined) Object.assign(o, { estilo: tx(r, 'estilo'), qr: tx(r, 'qr'), stock: tx(r, 'stock').replace(/\D/g, ''), sello: tx(r, 'sello'), desde: m.desde === undefined ? '' : fechaDe(r[m.desde]), hasta: m.hasta === undefined ? '' : fechaDe(r[m.hasta]) });
    lista.push(o);
  }
  return { lista, dudas, sinPrecio };
}
const esNeto = i => i !== undefined && /NETO|SIN_IVA|S\/?_?IVA|\+_?IVA/.test(plano(X.t[X.fila][i]));
function mostrarMapa() {
  const cab = X.t[X.fila], cols = Math.max(...X.t.slice(X.fila, X.fila + 30).map(r => r.length)), op = [...Array(cols).keys()].map(i => { const ej = X.t.slice(X.fila + 1, X.fila + 40).map(r => r[i]).find(v => v !== '' && v !== undefined); return [i, String(cab[i] || 'Columna ' + (i + 1)).slice(0, 28), ej instanceof Date ? 'fecha' : String(ej ?? 'vacía').slice(0, 22)]; });
  $('mapaCampos').replaceChildren(...Object.entries(NOMBRES).map(([k, n]) => { const l = document.createElement('label'), sp = document.createElement('span'), s = document.createElement('select'); l.className = 'campo' + (k === 'producto' ? ' todo' : ''); sp.textContent = n; s.id = 'm-' + k; s.append(new Option(k === 'producto' || k === 'precio' ? 'Elige la columna' : 'No tiene', ''), ...op.map(([i, a, b]) => new Option(`${a} (${b})`, i))); s.value = X.m[k] ?? ''; s.onchange = () => { if (s.value === '') delete X.m[k]; else X.m[k] = +s.value; if (k === 'precio') $('iva').checked = esNeto(X.m.precio); vistaMapa(); }; l.append(sp, s); return l; }));
  $('iva').checked = esNeto(X.m.precio); $('mapa').hidden = false; $('catalogo').hidden = true; vistaMapa(); $('mapa').scrollIntoView({ block: 'start' });
}
function vistaMapa() {
  const r = convertir(), ok = X.m.producto !== undefined && X.m.precio !== undefined && r.lista.length, tb = $('mapaVista'); tb.replaceChildren();
  const fila = (cs, t) => { const tr = document.createElement('tr'); cs.forEach(c => { const d = document.createElement(t); d.textContent = c; tr.append(d); }); tb.append(tr); };
  if (ok) { fila(['Producto', 'Formato', 'Precio'], 'th'); r.lista.slice(0, 5).forEach(o => fila([o.producto, o.formato || '-', o.precio || 'sin precio'], 'td')); }
  $('mapaMsg').textContent = !ok ? 'Elige qué columna trae el nombre y cuál trae el precio.' : [r.dudas.length && `${r.dudas.length} con precio dudoso, quedarán sin precio (${r.dudas.slice(0, 2).join(', ')})`, r.sinPrecio.length && `${r.sinPrecio.length} sin precio`].filter(Boolean).join('. ');
  $('mapaOk').disabled = !ok; $('mapaOk').textContent = ok ? `Guardar ${r.lista.length} ${r.lista.length === 1 ? 'producto' : 'productos'}` : 'Faltan columnas';
}
$('iva').onchange = vistaMapa;
$('mapaNo').onclick = () => { $('mapa').hidden = true; verCatalogo(); };

// ------------------------------------------------------------------ catálogo
E.cat = []; E.catV = ''; const marcados = new Set(), clave = p => p.codigo ? 'c' + p.codigo.toLowerCase() : 'n' + (p.producto + '|' + p.formato).toLowerCase();
$('mapaOk').onclick = async () => {
  const m = new Map(); convertir().lista.forEach(o => m.set(clave(o), o)); E.cat = [...m.values()]; E.catV = nuevoId(); marcados.clear(); $('mapa').hidden = true; $('catBuscar').value = ''; verCatalogo(); await fotoLocal('catalogo', { v: E.catV, l: E.cat, pend: true });
  const cambia = E.items.filter(p => !p.demo).map(p => [p, p.codigo && m.get('c' + p.codigo.toLowerCase())]).filter(([p, o]) => o?.precio && /^\$ [\d.]+$/.test(p.precio || '') && p.precio !== o.precio);
  if (cambia.length) avisar(`${cambia.length} ${cambia.length === 1 ? 'cartel tiene' : 'carteles tienen'} precio nuevo`, 'Actualizar', () => { cambia.forEach(([p, o]) => { p.precio = o.precio; guardar(p); }); pintarLista(); avisar('Precios actualizados'); }); else avisar(`${E.cat.length} productos guardados`);
  subirCatalogo();
};
async function subirCatalogo() {
  if (!E.db || !E.cat.length) return; const v = E.catV, N = 250, n = Math.ceil(E.cat.length / N);
  try { const vieja = await E.db.doc('catalogo/info').get(), a = vieja.exists ? vieja.data() : null; for (let i = 0; i < n; i++) { if (E.catV !== v) return; await E.db.doc(`catalogo/${v}-${i}`).set({ l: E.cat.slice(i * N, i * N + N) }); } await E.db.doc('catalogo/info').set({ v, n, total: E.cat.length }); await fotoLocal('catalogo', { v, l: E.cat }); if (a && a.v !== v) for (let i = 0; i < a.n; i++) await E.db.doc(`catalogo/${a.v}-${i}`).delete(); }
  catch { $('xlMsg').textContent = 'El catálogo quedó en este equipo. Se subirá al volver a abrir la app.'; }
}
async function bajarCatalogo() {
  const l = await fotoLocal('catalogo'); if (l?.pend) return subirCatalogo();
  try { const s = await E.db.doc('catalogo/info').get(); if (!s.exists) return E.cat.length ? subirCatalogo() : null; const { v, n } = s.data(); if (v === E.catV) return; const p = []; for (let i = 0; i < n; i++) { const d = await E.db.doc(`catalogo/${v}-${i}`).get(); if (!d.exists) return; p.push(...d.data().l); } E.cat = p; E.catV = v; await fotoLocal('catalogo', { v, l: p }); verCatalogo(); } catch { }
}
const sinT = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function verCatalogo() {
  const hay = E.cat.length > 0; $('catalogo').hidden = !hay || !$('mapa').hidden; $('catTit').textContent = hay ? `Tu catálogo: ${E.cat.length} productos` : 'Cargar tu Excel'; $('catBtn').textContent = hay ? 'Actualizar con otro Excel' : 'Elegir archivo de Excel'; $('lblExcel').classList.toggle('pri', !hay);
  $('catTxt').textContent = hay ? 'Marca los productos que quieres en cartel. Si vuelves a subir tu lista, se actualizan los precios.' : 'Sirve tu propia lista de precios, en cualquier orden de columnas. Queda guardada como catálogo y de ahí eliges qué carteles crear.';
  if (!hay) return; const q = sinT($('catBuscar').value).split(/\s+/).filter(Boolean), r = E.cat.filter(p => { const t = sinT(`${p.codigo} ${p.producto} ${p.formato}`); return q.every(x => t.includes(x)); }), con = new Set(E.items.filter(p => !p.demo).map(clave));
  $('catLista').replaceChildren(...r.slice(0, 40).map(p => { const d = document.createElement('label'), i = document.createElement('input'), t = document.createElement('span'), s = document.createElement('small'); d.className = 'linea'; i.type = 'checkbox'; i.checked = marcados.has(p); i.onchange = () => { i.checked ? marcados.add(p) : marcados.delete(p); pieCatalogo(); }; t.textContent = p.producto; s.textContent = [p.formato, p.precio || 'sin precio', p.codigo && 'cód. ' + p.codigo, con.has(clave(p)) && 'ya tiene cartel'].filter(Boolean).join(' · '); t.append(s); d.append(i, t); return d; }));
  $('catPie').textContent = !r.length ? 'Ningún producto coincide con la búsqueda.' : r.length > 40 ? `Mostrando 40 de ${r.length}. Escribe el nombre o el código para encontrar el resto.` : ''; pieCatalogo();
}
function pieCatalogo() { $('catCrear').hidden = !marcados.size; $('catOk').textContent = `Crear ${marcados.size} ${marcados.size === 1 ? 'cartel' : 'carteles'}`; }
$('catTema').innerHTML = Object.entries(Motor.TEMAS).map(([k, t]) => `<option value="${k}">${t.nombre}</option>`).join('');
$('catBuscar').oninput = verCatalogo;
$('catOk').onclick = () => { const l = [...marcados].map(p => ({ ...p, estilo: $('catTema').value })); marcados.clear(); $('catBuscar').value = ''; sumar(l); verCatalogo(); };
$('irExcel').onclick = () => { ir('Agregar'); $('vAgregar').scrollTop = 0; };
async function entregar(filename, data) {
  if (!window.claude && /\.jpg$/.test(filename) && matchMedia('(pointer:coarse)').matches) {    // en el teléfono abre WhatsApp y las demás apps
    const f = new File([data], filename, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  if (!E.bajar) { if (window.claude) { avisar('Aquí no se pueden guardar archivos'); return false; } const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); return true; }
  try { await E.bajar.save({ filename, data }); return true; } catch (e) { if (e.code !== 'declined') avisar(e.code === 'host_unavailable' ? 'Esta versión de la app no guarda archivos. Abre la página en Chrome.' : 'No se pudo guardar el archivo'); return false; }
}
$('plantilla').onclick = async () => { try { await cargarXLSX(); const c = Object.keys(COL), propios = E.items.filter(p => !p.demo), h = XLSX.utils.aoa_to_sheet([c, ...(propios.length ? propios : DEMO.slice(0, 1)).map(p => c.map(k => String(p[COL[k]] ?? '')))]); h['!cols'] = c.map(k => ({ wch: k === 'PRODUCTO' ? 36 : 15 })); const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, h, 'Productos'); await entregar('productos.xlsx', new Blob([XLSX.write(w, { type: 'array', bookType: 'xlsx' })])); } catch (e) { avisar(e.message); } };
$('lote').onchange = async e => {
  const fs = [...e.target.files], sin = []; e.target.value = ''; let ok = 0;
  for (const [i, f] of fs.entries()) { $('loteMsg').textContent = `Foto ${i + 1} de ${fs.length}`; const m = /^(.*?)(_2)?\.[^.]+$/.exec(f.name), cod = (m?.[1] || '').trim().toLowerCase(), ps = E.items.filter(p => !p.demo && p.codigo?.toLowerCase() === cod); if (!ps.length) { sin.push(f.name); continue; } const c = m[2] ? 'foto2' : 'foto'; if (await ponerFoto(ps[0], c, f, true)) { ok++; ps.slice(1).forEach(p => { p[c] = ps[0][c]; guardar(p); }); } }
  $('loteMsg').textContent = `${ok} fotos asignadas.` + (sin.length ? ` Sin producto con ese código: ${sin.slice(0, 6).join(', ')}${sin.length > 6 ? ` y ${sin.length - 6} más` : ''}` : ''); pintarLista();
};
async function usarLogo(img) { E.logo = img; $('marca').src = img.src; E.version++; pintarLista(); }
$('logoNuevo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const r = await Recorte.quitar(await deBlob(f)), b = await aBlob(r.canvas); await fotoLocal('logo', b); await usarLogo(await deBlob(b)); if (E.assets && E.db) { const a = await E.assets.upload(b); await E.db.doc('ajustes/general').set({ logo: a.id }); } avisar('Logo actualizado en todos los carteles'); } catch { avisar('No se pudo usar ese logo. Prueba con un PNG.'); } };

// ------------------------------------------------------------------ respaldo
const aTexto = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const deTexto = t => { const [c, d] = t.split(','), x = atob(d), u = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return new Blob([u], { type: /data:([^;]+)/.exec(c)[1] }); };
$('respaldar').onclick = async () => {
  const m = $('resMsg'), items = E.items.filter(p => !p.demo), fotos = {}; m.textContent = 'Preparando el respaldo';
  try {
    for (const p of items) for (const c of ['foto', 'foto2']) { const f = p[c]; if (!f) continue; await verFoto(f); for (const k of [f.k, f.o]) if (k && !fotos[k]) { const b = await fotoLocal(k); if (b) fotos[k] = await aTexto(b); } }
    const lg = await fotoLocal('logo'); if (lg) fotos.logo = await aTexto(lg);
    const ok = await entregar(`respaldo_carteles_${hoy()}.json`, new Blob([JSON.stringify({ app: 'carteles-dibi', items: items.map(p => ({ ...limpio(p), id: p.id })), catalogo: E.cat, fotos })], { type: 'application/json' })); m.textContent = ok ? `Respaldo con ${items.length} carteles y ${E.cat.length} productos.` : '';
  } catch { m.textContent = 'No se pudo preparar el respaldo'; }
};
$('restaurar').onchange = async e => {
  const f = e.target.files[0], m = $('resMsg'); e.target.value = ''; if (!f) return; m.textContent = 'Restaurando';
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'carteles-dibi' || !Array.isArray(d.items)) throw 0;
    for (const [k, t] of Object.entries(d.fotos || {})) if (typeof t === 'string' && t.startsWith('data:image/')) { await fotoLocal(k, deTexto(t)); memoria.delete(k); }
    E.items = E.items.filter(p => !p.demo); for (const o of d.items) { const v = limpio(o); if (!Motor.TEMAS[v.estilo]) v.estilo = 'OFERTA'; for (const c of ['foto', 'foto2']) if (v[c]?.k && d.fotos?.[v[c].k]) { v[c] = { ...v[c] }; delete v[c].id; } const id = String(o.id || nuevoId()), y = E.items.find(p => p.id === id); if (y) { CAMPOS.forEach(c => delete y[c]); Object.assign(y, v); guardar(y); } else { const n = { ...v, id }; E.items.push(n); guardar(n); } }
    if (Array.isArray(d.catalogo) && d.catalogo.length) { E.cat = d.catalogo; E.catV = nuevoId(); await fotoLocal('catalogo', { v: E.catV, l: E.cat, pend: true }); subirCatalogo(); }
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
  const f = Motor.FORMATOS[E.formato]; E.items.forEach(p => E.sel.has(p.id) || E.sel.set(p.id, 1));
  document.querySelectorAll('#formatos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === E.formato)); document.querySelectorAll('#ppum button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === E.ppum)); $('ppumTxt').textContent = PT[E.ppum];
  $('cuales').replaceChildren(...E.items.map(p => { const n = sirve(p) ? E.sel.get(p.id) || 0 : 0, d = document.createElement('div'); d.className = 'linea'; d.innerHTML = '<label><input type="checkbox"><span></span></label><div class="cant"><button aria-label="Menos copias">−</button><b></b><button aria-label="Más copias">+</button></div>'; d.querySelector('span').textContent = `${p.producto || 'Sin nombre'} · ${sirve(p) ? Motor.TEMAS[p.estilo]?.nombre || '' : p.precio ? 'falta el nombre' : 'falta el precio, no se imprime'}`; if (!sirve(p)) d.querySelectorAll('input,button').forEach(x => x.disabled = true); d.querySelector('b').textContent = n; const c = d.querySelector('input'); c.checked = n > 0; const pon = v => { E.sel.set(p.id, Math.max(0, Math.min(99, v))); imprimir(); }; c.onchange = () => pon(c.checked ? 1 : 0); const [a, b] = d.querySelectorAll('button'); a.onclick = () => pon(n - 1); b.onclick = () => pon(n + 1); if (f.px) d.querySelector('.cant').hidden = true; return d; }));
  const l = elegidos(), un = new Set(l).size, hojas = f.px ? un : Math.ceil(l.length / (f.col * f.fil)); $('todos').textContent = l.length ? 'Ninguno' : 'Todos';
  $('descargar').disabled = !l.length; $('descargar').textContent = !l.length ? 'Elige al menos un cartel' : f.px ? (un === 1 ? 'Descargar imagen' : `Descargar ${un} imágenes`) : `Descargar PDF de ${hojas} ${hojas === 1 ? 'hoja' : 'hojas'}`; $('hojaTxt').textContent = f.px ? 'Primera imagen' : 'Primera hoja'; verHoja(l);
}
async function verHoja(l) {
  const cv = $('hoja'), t = cv._t = {}, f = Motor.FORMATOS[E.formato], z = Motor.lienzo(E.formato), [PW, PH] = f.px ? [z.W, z.H] : f.hoja, esc = 900 / PH, n = f.px ? 1 : f.col * f.fil, ls = l.slice(0, n), fo = await Promise.all(ls.map(fotosDe)); if (cv._t !== t) return;
  cv.width = PW * esc; cv.height = PH * esc; const c = cv.getContext('2d'), k = f.px ? 1 : 1 / z.k; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
  ls.forEach((p, i) => Motor.dibujar(c, p, { W: z.W, H: z.H, s: esc * k, x: (i % (f.col || 1)) * z.W, y: Math.floor(i / (f.col || 1)) * z.H, logo: E.logo, fotos: fo[i], ppum: E.ppum }));
}
$('formatos').onclick = e => { const b = e.target.closest('button'); if (b) { E.formato = b.dataset.f; guardarLocal(); imprimir(); } };
$('ppum').onclick = e => { const b = e.target.closest('button'); if (b) { E.ppum = b.dataset.p; guardarLocal(); imprimir(); pintarLista(); } };
$('todos').onclick = () => { const v = elegidos().length ? 0 : 1; E.items.forEach(p => E.sel.set(p.id, v)); imprimir(); };
$('descargar').onclick = async () => {
  const l = elegidos(), f = Motor.FORMATOS[E.formato], m = $('impMsg'), op = { formato: E.formato, ppum: E.ppum, logo: E.logo, fotos: fotosDe, fuentes: E.fuentes, avance: (a, b) => m.textContent = `Preparando cartel ${a} de ${b}` }; $('descargar').disabled = true;
  try {
    if (!f.px) { const b = await Exportar.pdf(l, op); m.textContent = 'Imprime en Carta, tamaño real o 100 %.'; await entregar(`carteles_dibi_bianco_${E.formato}.pdf`, b); }
    else { const u = [...new Set(l)]; if (u.length === 1) await entregar(nombreArchivo(u[0]), await Exportar.imagen(u[0], op)); else { await Exportar.guion('lib/jszip.min.js'); const z = new JSZip(); for (const [i, p] of u.entries()) { op.avance(i + 1, u.length); z.file(`${i + 1}_${nombreArchivo(p)}`, await Exportar.imagen(p, op)); } await entregar('carteles_whatsapp.zip', await z.generateAsync({ type: 'blob' })); } m.textContent = ''; }
  } catch (e) { m.textContent = e.message || 'No se pudo preparar el archivo'; } finally { $('descargar').disabled = false; }
};
const nombreArchivo = p => `${(p.producto || 'cartel').normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '_').toLowerCase()}_${p.estilo.toLowerCase()}.jpg`;
$('bajarUno').onclick = async () => { const p = actual(), f = Motor.FORMATOS[E.formato].px ? E.formato : 'post'; $('bajarUno').disabled = true; try { await entregar(nombreArchivo(p), await Exportar.imagen(p, { formato: f, ppum: E.ppum, logo: E.logo, fotos: fotosDe })); } catch (e) { avisar(e.message); } $('bajarUno').disabled = false; };
$('buscar').oninput = pintarLista;

// ------------------------------------------------------------------ arranque
async function nube() {
  const usar = n => window.claude?.use ? claude.use(n).catch(() => null) : null;
  usar('downloads')?.then(d => E.bajar = d);
  usar('sample')?.then(async s => { if (!s) return; E.claude = s; $('leerIA').hidden = false; try { if ((await s.limits()).images) $('lblFotoLista').hidden = false; } catch { } });
  const lento = setTimeout(() => estado('Guardando en este equipo'), 10000), [db, as] = await Promise.all([usar('db'), usar('assets')]); clearTimeout(lento);
  if (!db) return estado('Guardando en este equipo'); E.assets = as; let primera = true;
  db.collection('carteles').onSnapshot(s => {
    if (s.metadata?.fromCache && !s.docs.length) return;
    E.db = db; const docs = new Map(s.docs.map(d => [d.id, d.data()])), mios = new Map(E.items.filter(p => !p.demo).map(p => [p.id, p])), sal = [];
    for (const [id, d] of docs) { if (E.borrados.includes(id)) { quitarNube(id); continue; } const y = mios.get(id); if (y?.pend) sal.push(y); else if (y) { CAMPOS.forEach(c => delete y[c]); Object.assign(y, structuredClone(d)); sal.push(y); } else sal.push({ ...structuredClone(d), id }); }
    for (const [id, p] of mios) if (!docs.has(id) && p.pend) sal.push(p);
    E.items = sal.length ? sal.sort((a, b) => (a.orden || 0) - (b.orden || 0)) : E.items.some(p => p.demo) ? E.items : DEMO.map(d => ({ ...d }));
    if (primera) { primera = false; bajarCatalogo(); E.items.filter(p => p.pend).forEach(subir); } estado(E.items.some(p => p.pend) ? 'Guardando' : 'Todo guardado'); guardarLocal(); pintarLista();
    if (E.vista === 'Editar') { if (!actual()) ir('Lista'); else if (!actual().pend) llenar(); } if (E.vista === 'Imprimir') imprimir();
  }, () => estado('Sin conexión, guardado en este equipo'));
  db.doc('ajustes/general').get().then(async s => { const id = s.exists && s.data().logo; if (id) { const i = await verFoto({ id }); if (i) usarLogo(i); } }).catch(() => { });
}
(async () => {
  try { const g = JSON.parse(localStorage.getItem('dibi.v1') || '{}'); E.items = Array.isArray(g.items) ? g.items : []; E.borrados = g.borrados || []; if (Motor.FORMATOS[g.formato]) E.formato = g.formato; if (PT[g.medida2]) E.ppum = g.medida2; } catch { }
  if (!E.items.length) E.items = DEMO.map(d => ({ ...d }));
  const cat = await fotoLocal('catalogo'); if (cat?.l) { E.cat = cat.l; E.catV = cat.v; }
  nube();
  try { [E.fuentes, E.logo] = await Promise.all([Motor.fuentes(), deUrl('img/logo.png')]); const b = await fotoLocal('logo'); if (b) { E.logo = await deBlob(b); $('marca').src = E.logo.src; } } catch (e) { estado('Faltó cargar parte de la app. Vuelve a abrirla.'); }
  const h = location.hash.slice(1); ir(h === 'imprimir' ? 'Imprimir' : h === 'agregar' ? 'Agregar' : 'Lista'); window.APP = E;
})();
}

/* Comportamiento de la portada. Nada se guarda ni se envía: el mensaje se abre en WhatsApp. */
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], raiz = document.documentElement;
const clp = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }), dec = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
const wa = t => 'https://wa.me/56975662920?text=' + encodeURIComponent(t), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* el recorrido es horizontal y marca la hora */
const carril = $('#carril'), viaje = $('#viaje'), laminas = $$('.parada'), HORAS = [340, 450, 525, 600, 690, 900, 1060, 1290, 1410], reloj = $('#reloj'), camino = $$('.tramo a'), foto = $('#foto'), ant = $('#ant'), sig = $('#sig');
let mundo = null, actual = -1, t = 0, meta = null;
function mide() {
  /* la calle ocupa todo lo que la información deja libre, y nunca se tapan */
  const cab = parseFloat(getComputedStyle(viaje).paddingTop), libre = raiz.clientHeight - cab, alto = () => Math.max(...laminas.map(l => { const s = l.querySelector('.senal'); s.style.alignSelf = 'start'; const h = s.offsetHeight; s.style.alignSelf = ''; return h; }));
  raiz.classList.remove('apretado'); let a = alto(); if (innerWidth < 768 && a > libre * .56) { raiz.classList.add('apretado'); a = alto(); }
  viaje.style.setProperty('--he', Math.round(Math.max(libre - a, Math.min(libre * .42, 420), 220)) + 'px'); carril.scrollLeft = Math.max(0, actual) * carril.clientWidth;
}
function mira() {
  t = Math.min(8, Math.max(0, carril.scrollLeft / (carril.clientWidth || 1))); const i = Math.min(7, Math.floor(t)), k = t - i, m = Math.round(HORAS[i] + (HORAS[i + 1] - HORAS[i]) * k);
  reloj.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); mundo?.ir(t);
  const p = Math.round(t); if (meta === p && Math.abs(t - p) < .02) meta = null; if (p !== actual) { actual = p; camino.forEach((a, j) => { a.classList.toggle('ya', j + 1 < p); a.classList.toggle('es', j + 1 === p); j + 1 === p ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); }); ant.disabled = p === 0; sig.disabled = p === 8; sig.classList.toggle('llama', p === 0); laminas.forEach((l, j) => { l.inert = j !== p; }); if (raiz.classList.contains('sin3d')) ponFoto(p); }
}
const ponFoto = p => { foto.previousElementSibling?.remove(); foto.src = new URL(`img/${innerWidth < 768 ? 'm' : 'd'}${p}.webp`, import.meta.url).href; };
const va = p => { p = Math.max(0, Math.min(8, p)); meta = p; carril.scrollTo({ left: p * carril.clientWidth, behavior: quieto || Math.abs(p - t) > 2.5 ? 'auto' : 'smooth' }); };
let pend = false; carril.addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; mira(); }); } }, { passive: true });
addEventListener('scroll', () => raiz.classList.toggle('fuera', scrollY > viaje.offsetHeight - 160), { passive: true });
ant.addEventListener('click', () => va((meta ?? actual) - 1)); sig.addEventListener('click', () => va((meta ?? actual) + 1));
let ancho = 0, altoV = 0; const revisa = () => { if (innerWidth !== ancho || Math.abs(innerHeight - altoV) > 120) { ancho = innerWidth; altoV = innerHeight; mide(); mira(); } }; addEventListener('resize', revisa); revisa(); document.fonts?.ready.then(() => { mide(); mira(); });
/* en computador, la rueda avanza de parada en parada; después de la última sigue la página */
let quietoHasta = 0; viaje.addEventListener('wheel', e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || scrollY > 60) return; const d = Math.sign(e.deltaY), ahora = performance.now(), p = meta ?? actual; if ((d > 0 && p >= 8 && ahora > quietoHasta) || (d < 0 && p <= 0)) return; e.preventDefault(); if (Math.abs(e.deltaY) < 6 || ahora < quietoHasta) return; quietoHasta = ahora + 750; va(p + d); }, { passive: false });
addEventListener('keydown', e => { if (scrollY > viaje.offsetHeight / 2 || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || $('#cine').open) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); va((meta ?? actual) + (e.key === 'ArrowRight' ? 1 : -1)); } });

const irA = (id, foco) => { const s = document.getElementById(id); if (!s) return; if (viaje.contains(s)) { scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); va(+s.dataset.p); } else { scrollTo({ top: s.getBoundingClientRect().top + scrollY - ($('.barra').offsetHeight + 6), behavior: quieto ? 'auto' : 'smooth' }); if (foco) { s.tabIndex = -1; s.focus({ preventScroll: true }); } } };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (id === 'contenido') return; e.preventDefault(); $('.menu').open = false; if (a.dataset.pide) { $$('.op input').forEach(c => { c.checked = c.value === a.dataset.pide; }); arma(); } irA(id, true); });
document.addEventListener('click', e => { if (!e.target.closest('.menu')) $('.menu').open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('.menu').open) { $('.menu').open = false; $('.menu summary').focus(); } });

/* ciudad en 3D; si el equipo no puede, quedan las fotos de cada parada */
const puede = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const sin = () => { raiz.classList.remove('con3d'); raiz.classList.add('sin3d'); ponFoto(Math.max(0, actual)); };
if (new URLSearchParams(location.search).has('sin3d') || !puede() || navigator.connection?.saveData) sin();
else import('./mundo.js?v=5').then(async m => { mundo = await m.crear($('#escena'), carril); mundo.ir(t); raiz.classList.add('con3d'); mundo.alTocar((i, noche) => noche ? irA(m.PARADAS[i].id) : mundo.pantalla(i)); $('#escena canvas').addEventListener('webglcontextlost', () => { mundo = null; sin(); }); if (new URLSearchParams(location.search).has('foto')) window.mundo = mundo; }).catch(e => { console.warn('Sin 3D:', e); sin(); });
$$('[data-otra]').forEach(b => b.addEventListener('click', () => mundo?.pantalla(+b.dataset.otra)));

/* elige tu negocio */
const RUBROS = JSON.parse($('#rubros').textContent), sirve = $('#sirve');
$$('[data-r]').forEach(b => b.addEventListener('click', () => {
  const ya = b.getAttribute('aria-pressed') === 'true'; $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', String(x === b && !ya))); sirve.replaceChildren(); $('#pista').hidden = !ya; if (ya) { mundo?.enciende(null); mide(); return; }
  const [rubro, lista] = RUBROS[+b.dataset.r]; mundo?.enciende(lista.map(l => l[0])); const ul = document.createElement('ul');
  for (const [id, nom, por] of lista) { const li = document.createElement('li'), a = document.createElement('a'); a.href = `https://avaldiviai.cl/apps/${id}.html`; a.textContent = nom; const r = document.createElement('span'); r.textContent = '. ' + por + '.'; li.append(a, r); ul.append(li); }
  const nombres = new Intl.ListFormat('es', { type: 'conjunction' }).format(lista.map(l => l[1])), c = document.createElement('a'); c.className = 'b wa'; c.href = wa(`Hola Anibal, tengo: ${rubro.toLowerCase()}. Quiero ver ${nombres}.`); c.textContent = lista.length > 1 ? `Pedir demostración de estas ${lista.length}` : 'Pedir demostración'; sirve.append(ul, c); mide();
}));

/* calculadora */
const val = $('#c-val'), num = () => +val.value.replace(/\D/g, '') || 0;
function calcula() {
  const m = +$('#c-min').value, p = +$('#c-per').value, d = +$('#c-dia').value, h = m * p * d / 60, v = num(); $('#o-min').textContent = m + ' min'; $('#o-per').textContent = p; $('#o-dia').textContent = d;
  const horas = dec.format(h), plata = '$' + clp.format(h * v), jor = dec.format(h / 8); $('#r-h').textContent = horas; $('#r-p').textContent = plata; $('#r-j').textContent = `Son ${jor} jornadas de 8 horas.`;
  $('#r-wa').href = wa(`Hola Anibal, usé la calculadora de avaldiviai.cl. Se nos van ${horas} horas al mes pasando cosas en limpio (${m} minutos al día, ${p} ${p === 1 ? 'persona' : 'personas'}). ¿Qué app me sirve?`);
}
$$('.calc input').forEach(i => i.addEventListener('input', () => { if (i === val) val.value = num() ? clp.format(num()) : ''; calcula(); })); calcula();

/* mensaje */
const texto = () => { const n = $('#f-nom').value.trim(), g = $('#f-neg').value.trim(), a = $$('.op input:checked').map(c => c.value), m = $('#f-msg').value.trim(); return `Hola Anibal${n ? `, soy ${n}` : ''}${g ? ` (${g})` : ''}. ${a.length ? `Quiero una demostración de ${new Intl.ListFormat('es').format(a)}.` : 'Vi tus apps en avaldiviai.cl y quiero una demostración.'}${m ? `\n${m}` : ''}`; };
function arma() { const x = texto(); $('#globo').textContent = x; $('#enviar').href = wa(x); if ($('#f-nom').value.trim()) $('#err').textContent = ''; }
$('#fm').addEventListener('input', arma); $('#fm').addEventListener('submit', e => { e.preventDefault(); $('#enviar').click(); });
$('#enviar').addEventListener('click', e => { if (!$('#f-nom').value.trim()) { e.preventDefault(); $('#err').textContent = 'Escribe tu nombre para saber con quién hablo.'; $('#f-nom').focus(); } });

/* video */
const cine = $('#cine'), vid = cine.querySelector('video'); $('#cinebtn').addEventListener('click', () => { cine.showModal(); vid.play().catch(() => {}); });
cine.querySelector('button').addEventListener('click', () => cine.close()); cine.addEventListener('click', e => { if (e.target === cine) cine.close(); }); cine.addEventListener('close', () => vid.pause());

/* si la página se actualiza mientras alguien escribe, no pierde lo escrito */
const campos = $$('#fm input, #fm textarea, .calc input'), hot = window.claude?.hot;
hot?.snapshot?.(() => ({ c: campos.map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value]) }));
hot?.ready?.(d => { for (const [id, v] of d?.c ?? []) { const e = document.getElementById(id); if (e) e.type === 'checkbox' ? e.checked = v : e.value = v; } calcula(); arma(); });
if (location.hash.length > 1) setTimeout(() => irA(location.hash.slice(1)), 60);

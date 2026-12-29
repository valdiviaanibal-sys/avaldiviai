/* Comportamiento de la portada. Nada se guarda ni se envía: el mensaje se abre en WhatsApp. */
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], raiz = document.documentElement;
const clp = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }), dec = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
const wa = t => 'https://wa.me/56975662920?text=' + encodeURIComponent(t), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* el desplazamiento es el reloj */
const tramos = $$('[data-p]'), HORAS = [340, 450, 525, 600, 690, 900, 1060, 1290, 1410], reloj = $('#reloj'), camino = $$('.tramo a'), foto = $('#foto'), viaje = $('#viaje');
let topes = [], mundo = null, paso = -1, t = 0;
const medir = () => { raiz.classList.toggle('apretado', $$('.senal').slice(0, 7).some(e => e.offsetHeight > innerHeight * .64)); topes = tramos.map(s => s.getBoundingClientRect().top + scrollY); topes.push(viaje.getBoundingClientRect().bottom + scrollY); mira(); };
function mira() {
  const y = scrollY + 1; let i = 0; while (i < 8 && y >= topes[i + 1]) i++;
  t = Math.min(8, i + Math.max(0, Math.min(1, (y - topes[i]) / (topes[i + 1] - topes[i])))); if (i === 8) t = 8;
  const f = t - i, k = i < 8 ? Math.max(0, Math.min(1, (f - .42) / .5)) : 0, m = Math.round(HORAS[i] + ((HORAS[i + 1] ?? HORAS[i]) - HORAS[i]) * k * k * (3 - 2 * k));
  reloj.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  raiz.classList.toggle('fuera', y > topes[9] - innerHeight * .4); mundo?.ir(t);
  const p = Math.min(8, i + (k > .5 ? 1 : 0)); if (p !== paso) { paso = p; camino.forEach((a, j) => { a.classList.toggle('ya', j + 1 < p); a.classList.toggle('es', j + 1 === p); if (j + 1 === p) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); if (raiz.classList.contains('sin3d')) ponFoto(p); }
}
const ponFoto = p => { const v = matchMedia('(max-aspect-ratio: 19/20)').matches ? 'm' : 'd'; foto.previousElementSibling?.remove(); foto.src = new URL(`img/${v}${p}.webp`, import.meta.url).href; };
let pend = false; addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; mira(); }); } }, { passive: true });
new ResizeObserver(medir).observe(document.body); medir();

/* llegar a una parada con el camión ya detenido y la señal a la vista */
const irA = (id, foco) => { const s = document.getElementById(id); if (!s) return; const dentro = viaje.contains(s); scrollTo({ top: s.getBoundingClientRect().top + scrollY + (dentro ? (id === 'inicio' ? 0 : 4) : -(document.querySelector('header').offsetHeight - 2)), behavior: quieto ? 'auto' : 'smooth' }); if (foco) { s.tabIndex = -1; s.focus({ preventScroll: true }); } };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (id === 'contenido') return; e.preventDefault(); $('.menu').open = false; if (a.dataset.pide) { $$('.op input').forEach(c => { c.checked = c.value === a.dataset.pide; }); arma(); } irA(id, true); });
document.addEventListener('click', e => { if (!e.target.closest('.menu')) $('.menu').open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('.menu').open) { $('.menu').open = false; $('.menu summary').focus(); } });

/* ciudad en 3D; si el equipo no puede, quedan las fotos de cada parada */
const puede = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const sin = () => { raiz.classList.remove('con3d'); raiz.classList.add('sin3d'); ponFoto(Math.max(0, paso)); };
if (new URLSearchParams(location.search).has('sin3d') || !puede() || navigator.connection?.saveData) sin();
else import('./mundo.js').then(async m => { mundo = await m.crear($('#escena')); mundo.ir(t); raiz.classList.add('con3d'); mundo.alTocar((i, noche) => noche ? irA(m.PARADAS[i].id) : mundo.pantalla(i)); $('#escena canvas').addEventListener('webglcontextlost', () => { mundo = null; sin(); }); if (new URLSearchParams(location.search).has('foto')) window.mundo = mundo; }).catch(e => { console.warn('Sin 3D:', e); sin(); });
$$('[data-otra]').forEach(b => b.addEventListener('click', () => mundo?.pantalla(+b.dataset.otra)));

/* elige tu negocio */
const RUBROS = JSON.parse($('#rubros').textContent), sirve = $('#sirve');
$$('[data-r]').forEach(b => b.addEventListener('click', () => {
  const ya = b.getAttribute('aria-pressed') === 'true'; $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', String(x === b && !ya))); sirve.replaceChildren(); if (ya) { mundo?.enciende(null); return; }
  const [rubro, lista] = RUBROS[+b.dataset.r]; mundo?.enciende(lista.map(l => l[0])); const ul = document.createElement('ul');
  for (const [id, nom, por] of lista) { const li = document.createElement('li'), a = document.createElement('a'); a.href = `https://avaldiviai.cl/apps/${id}.html`; a.textContent = nom; li.append(a, '. ' + por + '.'); ul.append(li); }
  const nombres = new Intl.ListFormat('es', { type: 'conjunction' }).format(lista.map(l => l[1])), c = document.createElement('a'); c.className = 'b wa'; c.href = wa(`Hola Anibal, tengo: ${rubro.toLowerCase()}. Quiero ver ${nombres}.`); c.textContent = lista.length > 1 ? `Pedir demostración de estas ${lista.length}` : 'Pedir demostración'; sirve.append(ul, c);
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

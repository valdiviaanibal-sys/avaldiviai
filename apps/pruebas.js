/* Muestras que se usan con el dedo en cada ficha. © 2026 Anibal Valdivia. Datos ficticios; nada se guarda ni se envía. */
{
  const caja = document.querySelector('[data-demo]'), clp = n => '$' + new Intl.NumberFormat('es-CL').format(n), kgs = n => new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n / 100) + ' kg';
  const h = (tag, at = {}, ...hijos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(at)) k === 'on' ? e.addEventListener('click', v) : k === 'cls' ? e.className = v : e.setAttribute(k, v); e.append(...hijos.filter(x => x != null)); return e; };
  const ic = k => h('img', { src: `img/ic-${k}.svg`, alt: '', width: 64, height: 64 }), linea = (a, b, c = 'ln') => h('p', { cls: c }, h('span', {}, a), c.includes(' t') ? h('b', {}, b) : h('span', {}, b));
  const salta = e => { if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) { gsap.killTweensOf(e); gsap.fromTo(e, { scale: 1.12 }, { scale: 1, duration: .3, ease: 'back.out(3)', clearProps: 'transform' }); } };
  const izq = h('div'), der = h('div', { cls: 'pn2' }); caja.append(izq, der); caja.closest('section').hidden = false;
  const PRODS = [['cup-with-straw', 'Bebida cola', 1990], ['french-fries', 'Papas fritas', 1990], ['cookie', 'Galletas', 890], ['tomato', 'Tomate 1 kg', 1990], ['bread', 'Pan 1 kg', 2290], ['cheese-wedge', 'Queso', 3290], ['glass-of-milk', 'Leche 1 L', 1090], ['strawberry', 'Yogur', 390], ['spaghetti', 'Fideos', 890]];
  /* grilla de productos con contador, usada por la caja y el catálogo */
  const grilla = (l, alTocar) => { const g = h('div', { cls: 'gt' }), pon = []; l.forEach(([k, n, p], i) => { const c = h('span', { cls: 'cta' }); pon.push(v => { c.textContent = v || ''; }); g.append(h('button', { type: 'button', 'aria-label': `Agregar ${n}, ${clp(p)}`, on: e => { alTocar(i); salta(e.currentTarget); } }, ic(k), n, h('small', {}, clp(p)), c)); }); return [g, pon]; };

  const D = {
    pos() {
      const q = PRODS.map(() => 0); let pago = 0;
      const [g, pon] = grilla(PRODS, i => { if (pago) { q.fill(0); pago = 0; } q[i]++; pinta(); });
      izq.append(h('h3', {}, 'Toca los productos'), g);
      const pinta = () => { const t = q.reduce((a, n, i) => a + n * PRODS[i][2], 0), ef = Math.floor(t / 10) * 10 + (t % 10 > 5 ? 10 : 0); pon.forEach((f, i) => f(q[i])); der.replaceChildren(h('h3', {}, 'Ticket'));
        if (!t) return der.append(h('p', { cls: 'vac' }, 'Agrega algo para empezar la venta.'));
        q.forEach((n, i) => n && der.append(linea(`${n} ${PRODS[i][1]}`, clp(n * PRODS[i][2])))); der.append(linea('Total', clp(t), 'ln t'));
        if (pago) return der.append(linea(`Efectivo`, clp(pago)), h('p', { cls: 'av', role: 'status' }, pago > ef ? `Vuelto: ${clp(pago - ef)}` : 'Pago exacto, sin vuelto'), h('div', { cls: 'bt' }, h('button', { type: 'button', on: () => { q.fill(0); pago = 0; pinta(); } }, 'Nueva venta')));
        der.append(h('p', {}, `¿Con cuánto paga? En efectivo son ${clp(ef)}.`), h('div', { cls: 'bt' }, ...[...new Set([ef, ...[1000, 2000, 5000, 10000, 20000, 50000].filter(b => b > ef).slice(0, 3)])].map(b => h('button', { type: 'button', on: () => { pago = b; pinta(); } }, b === ef ? 'Exacto' : clp(b)))), h('div', { cls: 'bt' }, h('button', { type: 'button', on: () => { q.fill(0); pinta(); } }, 'Vaciar'))); };
      pinta();
    },
    catalogo() {
      const L = [['cookie', 'Galletas de avena', 8280], ['tangerine', 'Jugo de naranja', 15480], ['peach', 'Conserva de duraznos', 26280], ['cheese-wedge', 'Queso laminado', 19740], ['strawberry', 'Yogur frutilla', 9360], ['french-fries', 'Papas fritas', 14900]], q = L.map(() => 0);
      const [g, pon] = grilla(L, i => { q[i]++; pinta(); }); izq.append(h('h3', {}, 'Precio por display. Toca para agregar'), g);
      const pinta = () => { const t = q.reduce((a, n, i) => a + n * L[i][2], 0); pon.forEach((f, i) => f(q[i])); der.replaceChildren(h('h3', {}, 'Así le llega al vendedor'));
        if (!t) return der.append(h('p', { cls: 'vac' }, 'El pedido se escribe solo a medida que eliges.'));
        der.append(h('div', { cls: 'msg' }, 'Hola, quiero hacer un pedido:\n' + q.map((n, i) => n && `${n} display ${L[i][1]}`).filter(Boolean).join('\n') + `\nTotal: ${clp(t)}`), h('div', { cls: 'bt' }, h('button', { type: 'button', on: () => { q.fill(0); pinta(); } }, 'Empezar de nuevo'))); };
      pinta();
    },
    rumbo() {
      const C = [['Almacén Doña Rosa', 46940, 'Al día'], ['Minimarket Las Lengas', 55740, 'Debe $126.320'], ['Kiosco El Faro', 31740, 'Al día'], ['Botillería Austral', 38200, 'Al día']], r = C.map(() => 0), META = 160000;
      const lista = h('div'), aro = (c, f, t, n) => { const d = h('div'); d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" style="--c:${c}" stroke-dasharray="264" stroke-dashoffset="264"/><text x="50" y="57"></text></svg>`; d.append(n); return { d, pon: (v, tx) => { requestAnimationFrame(() => { d.querySelector('.v').style.strokeDashoffset = 264 * (1 - Math.min(1, v)); }); d.querySelector('text').textContent = tx; } }; };
      const A = [aro('#17915a', 0, '', 'Visitas'), aro('#ff8a3d', 0, '', 'Efectividad'), aro('#7a5cd6', 0, '', 'Meta del día')], tot = h('div'); izq.append(h('h3', {}, 'Clientes de hoy'), lista); der.append(h('div', { cls: 'med' }, ...A.map(a => a.d)), tot);
      const pinta = () => { lista.replaceChildren(...C.map(([n, v, deu], i) => h('div', { cls: 'cl' + (r[i] === 1 ? ' si' : r[i] === 2 ? ' nn' : '') }, h('div', {}, h('b', {}, n), r[i] === 1 ? `Compró ${clp(v)}` : r[i] === 2 ? 'No compró' : deu), r[i] ? h('button', { type: 'button', on: () => { r[i] = 0; pinta(); } }, 'Deshacer') : h('div', { cls: 'bt', style: 'margin:0' }, h('button', { type: 'button', on: () => { r[i] = 1; pinta(); } }, 'Vendí'), h('button', { type: 'button', on: () => { r[i] = 2; pinta(); } }, 'No compró')))));
        const vis = r.filter(Boolean).length, ven = r.filter(x => x === 1).length, s = r.reduce((a, x, i) => a + (x === 1 ? C[i][1] : 0), 0); A[0].pon(vis / 4, `${vis}/4`); A[1].pon(vis ? ven / vis : 0, `${vis ? Math.round(ven / vis * 100) : 0}%`); A[2].pon(s / META, `${Math.round(s / META * 100)}%`);
        tot.replaceChildren(linea('Venta de hoy', clp(s), 'ln t'), h('p', { cls: 'av', role: 'status' }, vis === 4 ? (s >= META ? 'Ruta completa y meta cumplida.' : `Ruta completa. Faltaron ${clp(META - s)} para la meta.`) : `Siguiente visita: ${C[r.indexOf(0)][0]}`)); };
      pinta();
    },
    agroscan() {
      const B = [['Costillar de cerdo', 970], ['Pechuga de pollo', 1235], ['Trutro entero', 890], ['Costillar de cerdo', 1012], ['Pechuga de pollo', 1180]], FAC = B.reduce((a, b) => a + b[1], 0); let i = 0, s = 0, rep = false, oc = false;
      const cx = h('div', { cls: 'cx' }), et = h('div', { cls: 'et' }), res = h('div'), esc = h('button', { type: 'button', cls: 'p' }, 'Escanear caja'); cx.append(et, h('div', { cls: 'ls' })); izq.append(cx, esc); der.append(res);
      const cod = k => { let x = 0, o = '', z = k * 7919 + 13; for (let n = 0; n < 52; n++) { z = z * 48271 % 2147483647; const w = 1 + z % 3; o += `<rect x="${x}" width="${w}" height="40"/>`; x += w + 1 + z % 2; } return `<svg class="cod" viewBox="0 0 ${x} 40" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`; };
      const etiqueta = () => { const k = Math.min(i, B.length - 1); et.innerHTML = cod(rep ? k - 1 : k); et.prepend(h('b', {}, B[rep ? k - 1 : k][0]), h('span', {}, `Peso neto ${kgs(B[rep ? k - 1 : k][1])}`)); };
      const pinta = (t, mal) => { res.replaceChildren(h('h3', {}, 'Factura contra lo recibido'), linea('Factura', kgs(FAC)), linea('Cajas', `${i} de ${B.length}`), linea('Recibido', kgs(s), 'ln t')); const b = h('i'); b.style.width = s / FAC * 100 + '%'; res.append(h('div', { cls: 'bar2' }, b), h('p', { cls: 'av' + (mal ? ' mal' : ''), role: 'status' }, t)); };
      let vioRep = false;
      esc.onclick = () => { if (oc) return; if (i === B.length) { i = 0; s = 0; vioRep = false; esc.textContent = 'Escanear caja'; etiqueta(); return pinta('Camión nuevo. Escanea la primera caja.'); }
        oc = true; cx.classList.remove('lee'); void cx.offsetWidth; cx.classList.add('lee');
        setTimeout(() => { oc = false; if (rep) { rep = false; pinta('Esa caja ya estaba escaneada. No se sumó otra vez.', true); return etiqueta(); }
          s += B[i][1]; i++; const fin = i === B.length; pinta(fin ? 'Cuadra con la factura. Recepción lista.' : `Caja guardada: ${kgs(B[i - 1][1])}. Faltan ${kgs(FAC - s)}.`);
          if (i === 3 && !vioRep) { vioRep = rep = true; } if (fin) esc.textContent = 'Recibir otro camión'; etiqueta(); }, 520); };
      etiqueta(); pinta('Escanea la primera caja.');
    },
    carteleria() {
      const T = { Oferta: ['OFERTA', '#ffcf1f', '#ff9d0a', '#ffe14a', '#7a0c12', '#c4122b'], Asado: ['PARA EL ASADO', '#c5401a', '#8f2408', '#ffd34d', '#4a1204', '#4a1204'], Fresco: ['BIEN FRESCO', '#3aa94a', '#1c7f36', '#fff36b', '#0c4a20', '#0c4a20'], Navidad: ['NAVIDAD', '#b4182c', '#840d1f', '#fff', '#0c5a34', '#0c5a34'] }, I = ['french-fries', 'tomato', 'bread', 'cheese-wedge', 'strawberry', 'cookie'];
      let tema = 'Oferta', icono = I[0]; const campo = (id, l, v, mx, ex = {}) => { const i = h('input', { id, value: v, maxlength: mx, autocomplete: 'off', ...ex }); i.addEventListener('input', pinta); return [h('label', { cls: 'cp', for: id }, l, i), i]; };
      const loc = h('div', { cls: 'loc' }), cin = h('div', { cls: 'cin' }), img = h('img', { alt: '' }), pro = h('div', { cls: 'pro' }), pre = h('div', { cls: 'pre' }), cart = h('div', { cls: 'cart', role: 'img' }, img, cin, loc, pro, pre, h('div', { cls: 'pie2' }, 'Oferta válida hasta agotar stock'));
      const [l1, i1] = campo('c-loc', 'Nombre de tu local', 'Mi Local', 24), [l2, i2] = campo('c-pro', 'Producto', 'Papas fritas artesanales', 40), [l3, i3] = campo('c-pre', 'Precio', '2.990', 10, { inputmode: 'numeric' });
      const bT = Object.keys(T).map(k => h('button', { type: 'button', cls: 'tx2', on: () => { tema = k; pinta(); salta(cin); } }, k)), bI = I.map((k, n) => h('button', { type: 'button', 'aria-label': `Ilustración ${n + 1}`, on: () => { icono = k; pinta(); salta(img); } }, ic(k)));
      function pinta() { const n = Number(i3.value.replace(/\D/g, '')), t = T[tema], P = n ? clp(n) : '$0'; i3.value = n ? clp(n).slice(1) : ''; loc.textContent = i1.value.trim() || 'Mi Local'; pro.textContent = i2.value.trim() || 'Tu producto'; pre.textContent = P; pre.style.fontSize = `calc(${Math.min(21, 98 / P.length)} * 1cqw / var(--zt, 1))`; pro.style.fontSize = `calc(${(pro.textContent.length > 26 ? 4.9 : 6)} * 1cqw / var(--zt, 1))`; cin.textContent = t[0]; cin.style.fontSize = `calc(${Math.min(6.2, 52 / t[0].length)} * 1cqw / var(--zt, 1))`; img.src = `img/ic-${icono}.svg`; ['--k1', '--k2', '--k3', '--k4', '--k5'].forEach((v, k) => cart.style.setProperty(v, t[k + 1])); cart.setAttribute('aria-label', `Cartel: ${pro.textContent} a ${P}, ${loc.textContent}`); bT.forEach(b => b.setAttribute('aria-pressed', b.textContent === tema)); bI.forEach((b, k) => b.setAttribute('aria-pressed', I[k] === icono)); }
      izq.append(cart); der.append(l1, l2, l3, h('h3', {}, 'Campaña'), h('div', { cls: 'opi' }, ...bT), h('h3', {}, 'Ilustración'), h('div', { cls: 'opi' }, ...bI)); pinta();
    },
    etiquetas() {
      /* por 100 g: energía (kcal), azúcares (g), grasas saturadas (g), sodio (mg). Valores aproximados */
      const L = [['Avena', 200, 25, 389, 0, 1.2, 2], ['Harina', 150, 25, 364, .3, .2, 2], ['Azúcar', 150, 25, 387, 100, 0, 1], ['Mantequilla', 150, 25, 717, .1, 51, 643], ['Chocolate', 100, 25, 579, 37, 22, 10], ['Sal', 3, 1, 0, 0, 0, 38758]], q = L.map(x => x[1]);
      const N = [['Energía', 275, 'kcal', ['CALORÍAS'], 0], ['Azúcares', 10, 'g', ['AZÚCARES'], 1], ['Grasas saturadas', 4, 'g', ['GRASAS', 'SATURADAS'], 1], ['Sodio', 400, 'mg', ['SODIO'], 0]];
      const NS = 'http://www.w3.org/2000/svg', sello = t => { /* proporciones del manual gráfico del Minsal: 21 módulos de ancho */ const s = document.createElementNS(NS, 'svg'), l = ['ALTO EN', ...t]; s.setAttribute('viewBox', '0 0 21 21'); s.setAttribute('class', 'dse'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', l.join(' ')); [['bl', 'M14.83 0.05L20.95 6.17L20.95 14.83L14.83 20.95L6.17 20.95L0.05 14.83L0.05 6.17L6.17 0.05z'], ['bo', 'M14.39 1.1L19.9 6.61L19.9 14.39L14.39 19.9L6.61 19.9L1.1 14.39L1.1 6.61L6.61 1.1z'], ['', 'M14.02 2L19 6.98L19 14.02L14.02 19L6.98 19L2 14.02L2 6.98L6.98 2z']].forEach(([c, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); s.append(p); }); [...(t.length === 1 ? [[9.68, 2.28], [12.97, 2.75]] : [[8.65, 2.28], [11.39, 2.45], [14, 2.43]]), [16.98, 1.25], [18.05, 1.25]].forEach(([y, f], i) => { const e = document.createElementNS(NS, 'text'); e.setAttribute('x', 10.5); e.setAttribute('y', y); e.style.fontSize = `calc(${f}px / var(--zt, 1))`; e.textContent = [...l, 'Ministerio', 'de Salud'][i]; s.append(e); }); return s; };
      const g = h('div', { cls: 'ig' }), T = L.map(([n, , paso], i) => { const b = h('b', {}), cambia = d => () => { q[i] = Math.max(0, Math.min(500, q[i] + d * paso)); pinta(); }; g.append(h('span', {}, n), h('button', { type: 'button', 'aria-label': `Menos ${n}`, on: cambia(-1) }, '−'), b, h('button', { type: 'button', 'aria-label': `Más ${n}`, on: cambia(1) }, '+')); return b; });
      izq.append(h('h3', {}, 'Receta de galletas'), g, h('div', { cls: 'bt' }, h('button', { type: 'button', on: () => { L.forEach((x, i) => { q[i] = x[1]; }); pinta(); } }, 'Volver a la receta original')));
      let antes = -1;
      const pinta = () => { const peso = q.reduce((a, b) => a + b, 0), v = N.map((_, k) => peso ? q.reduce((a, c, i) => a + c * L[i][3 + k], 0) / peso : 0), alto = N.filter((n, k) => v[k] > n[1]); T.forEach((b, i) => { b.textContent = `${q[i]} g`; });
        const ss = h('div', { cls: 'dss' + (alto.length === 1 ? ' uno' : '') }, ...[1, 2, 3, 0].map(k => N[k]).filter(n => alto.includes(n)).map(n => sello(n[3]))), f = (x, d) => new Intl.NumberFormat('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }).format(x);
        der.replaceChildren(h('h3', {}, 'Por 100 g de producto'), ...N.map((n, k) => { const i = h('i'); i.style.width = Math.min(100, v[k] / n[1] * 80) + '%'; return h('div', { cls: 'nv' + (v[k] > n[1] ? ' x' : '') }, h('p', {}, h('span', {}, n[0]), h('b', {}, `${f(v[k], n[4])} ${n[2]}`)), h('div', { cls: 'bar2' }, i), h('small', {}, `Límite: ${n[1]} ${n[2]}`)); }), h('h3', {}, 'Sellos que lleva'), alto.length ? ss : '', h('p', { cls: 'av' + (alto.length ? ' mal' : ''), role: 'status' }, !peso ? 'Agrega ingredientes para calcular.' : alto.length ? `Lleva ${alto.length} ${alto.length === 1 ? 'sello' : 'sellos'}.` : 'No lleva sellos.'), h('small', {}, 'Cálculo de ejemplo, con el peso antes de hornear.'));
        if (antes >= 0 && alto.length > antes) ss.querySelectorAll('.dse').forEach(salta); antes = alto.length; };
      pinta();
    },
    redes() {
      const G = { 'Sin internet': ['Pregunta si le pasa a todos los equipos o solo a uno', 'Pide que mire las luces del router', 'Apagar el router, esperar 30 segundos y encender', 'Probar un equipo conectado por cable', 'Si nada funciona, revisar con el proveedor'], 'Internet lento': ['Pregunta desde cuándo y a qué hora empeora', 'Medir la velocidad por cable', 'Medir la velocidad por WiFi, cerca del router', 'Revisar si hay un equipo descargando o respaldando', 'Comparar con el plan contratado'], 'Cámaras cortadas': ['Pregunta si fallan todas o una sola', 'Revisar energía y cable de la cámara', 'Confirmar que el grabador está encendido', 'Revisar que la cámara conserve su dirección de red', 'Probar la vista desde el mismo local'], 'Impresora perdida': ['Confirmar que está encendida y con papel', 'Imprimir la página de red desde la impresora', 'Comparar su dirección con la configurada en el PC', 'Reiniciar la cola de impresión', 'Dejarle una dirección fija'] };
      let act = 'Sin internet'; const pb = Object.keys(G).map(k => h('button', { type: 'button', on: () => { act = k; pinta(); } }, k)); izq.append(h('h3', {}, '¿Qué le pasa al cliente?'), h('div', { cls: 'pb' }, ...pb));
      const pinta = () => { pb.forEach(b => b.setAttribute('aria-pressed', b.textContent === act)); const est = h('p', { cls: 'av', role: 'status' }), ch = [], cuenta = () => { const n = ch.filter(c => c.checked).length; est.textContent = n === ch.length ? 'Revisión completa. La app arma el informe en PDF.' : `${n} de ${ch.length} pasos hechos`; };
        der.replaceChildren(h('h3', {}, act), h('ol', {}, ...G[act].map(t => { const c = h('input', { type: 'checkbox' }); c.addEventListener('change', cuenta); ch.push(c); return h('li', {}, h('label', {}, c, h('span', {}, t))); })), est); cuenta(); };
      pinta();
    }
  };
  D[caja.dataset.demo]();
  if (location.hash === '#probar') caja.closest('section').scrollIntoView();
}

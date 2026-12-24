/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Motor gráfico de los carteles. Todas las medidas van en puntos (72 = 1 pulgada).
   Motor.dibujar(ctx, cartel, opciones) pinta un cartel completo en un canvas. */
const Motor = (() => {
  const F = { precio: 'Anton', nombre: 'Montserrat', cursiva: 'MontserratIt', chica: 'RobotoC' };
  const TAU = Math.PI * 2;
  let S = 1;                       // píxeles por punto del dibujo en curso
  const cap = {};                  // alto de mayúscula por fuente

  // ---------------------------------------------------------------- utilidades
  const fuente = (c, f, t) => { c.font = `${t}px "${f}"`; };
  const ancho = (c, s, f, t = 100) => { fuente(c, f, 100); return c.measureText(s).width * t / 100; };
  function alto(c, f) {
    if (!cap[f]) { fuente(c, f, 200); cap[f] = c.measureText('H').actualBoundingBoxAscent / 200; }
    return cap[f];
  }
  const sombra = (c, col, b = 0, x = 0, y = 0) => {
    c.shadowColor = col || 'transparent'; c.shadowBlur = b * S; c.shadowOffsetX = x * S; c.shadowOffsetY = y * S;
  };
  const sinSombra = c => sombra(c, null);
  function lineal(c, x0, y0, x1, y1, ...p) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    p.forEach((v, i) => Array.isArray(v) ? g.addColorStop(v[0], v[1]) : g.addColorStop(i / (p.length - 1), v));
    return g;
  }
  function radial(c, x, y, r0, r1, ...p) {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    p.forEach((v, i) => g.addColorStop(i / (p.length - 1), v));
    return g;
  }
  function poli(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); }
  function redondo(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function estrella(c, x, y, r1, r2, n, giro = 0) {
    poli(c, Array.from({ length: n * 2 }, (_, i) => {
      const a = giro + i * Math.PI / n, r = i % 2 ? r2 : r1;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    }));
  }
  function azar(semilla) { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function rayos(c, x, y, n, col, largo = 1100, giro = 0) {
    c.fillStyle = radial(c, x, y, 0, largo * .7, ...col);
    for (let i = 0; i < n; i++) {
      const a = giro + i * TAU / n, b = a + Math.PI / n;
      poli(c, [[x, y], [x + largo * Math.cos(a), y + largo * Math.sin(a)], [x + largo * Math.cos(b), y + largo * Math.sin(b)]]);
      c.fill();
    }
  }
  /* Trama de puntos de imprenta: crecen a medida que se acercan a (x, y). */
  function trama(c, W, H, x, y, radio, col, paso = 9, max = 4.4) {
    c.fillStyle = col; c.beginPath();
    for (let j = 0, f = 0; j < H + paso; j += paso * .87, f++)
      for (let i = f % 2 ? paso / 2 : 0; i < W + paso; i += paso) {
        const r = max * (1 - Math.hypot(i - x, j - y) / radio);
        if (r > .35) { c.moveTo(i + r, j); c.arc(i, j, r, 0, TAU); }
      }
    c.fill();
  }

  // ---------------------------------------------------------------- texto
  function partir(c, texto, f, n) {            // n líneas lo más parejas posible
    const p = texto.split(/\s+/).filter(Boolean), m = s => ancho(c, s, f);
    let mejor = null;
    const ir = (i, k, ls) => {
      if (k === 1) {
        const l = [...ls, p.slice(i).join(' ')], w = Math.max(...l.map(m));
        if (!mejor || w < mejor.w) mejor = { w, l };
        return;
      }
      for (let j = i + 1; j <= p.length - k + 1; j++) ir(j, k - 1, [...ls, p.slice(i, j).join(' ')]);
    };
    if (p.length >= n) ir(0, n, []);
    return mejor;
  }
  function ajustar(c, texto, f, w, h, max, lineas = 3, inter = 1.04) {
    const k = alto(c, f);
    let r = { t: 0, l: [texto] };
    for (let n = 1; n <= lineas; n++) {
      const p = partir(c, texto, f, n);
      if (!p) break;
      const t = Math.min(max, w / (p.w / 100), h / (k + (n - 1) * inter));
      if (t > r.t * 1.06) r = { t, l: p.l };
    }
    return r;
  }
  /* Texto plano. En el PDF estos textos se escriben como letra real, no como imagen. */
  function plano(c, o, s, x, y, f, t, color, alinea = 'left') {
    const w = ancho(c, s, f, t), px = alinea === 'center' ? x - w / 2 : alinea === 'right' ? x - w : x;
    if (o.textos) { o.textos.push({ s, x: px, y, f, t, color }); return; }
    fuente(c, f, t); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = color; c.fillText(s, px, y);
  }

  // ---------------------------------------------------------------- datos
  const RE = /^(.*?)\s*\$\s*(\d[\d.,]*)\s*(.*)$/;
  function leerPrecio(t) {
    const m = RE.exec((t || '').trim());
    if (!m) return { libre: (t || '').trim() };
    const q = /^(\d+)\s*[xX×]$/.exec(m[1].trim());
    return { cant: q ? +q[1] : 0, antes: q ? '' : m[1].trim(), monto: m[2], valor: +m[2].replace(/\D/g, ''), despues: m[3].trim(), cu: /^(c\/?u|cada un[oa])\b/i.test(m[3].trim()) };
  }
  const UN = [[/^(kg|kgs|kilos?|kilogramos?)$/, 'kg', 1], [/^(g|gr|grs|gramos?)$/, 'kg', .001],
    [/^(l|lt|lts|litros?)$/, 'litro', 1], [/^(ml|cc|mls)$/, 'litro', .001],
    [/^(m|mt|mts|metros?)$/, 'metro', 1], [/^(un|u|und|uds?|unid|unidad(es)?|sobres?|bolsas?|huevos?)$/, 'unidad', 1]];
  function leerFormato(t) {                    // "Pack 6 x 350 ml" -> 2,1 litros
    const s = (t || '').toLowerCase().replace(/(\d)[.](\d{3})(?!\d)/g, '$1$2').replace(/,/g, '.');
    let medida = null, unidades = 1, hay = false;
    for (const m of s.matchAll(/(\d+(?:\.\d+)?)\s*([a-zñ]+)?/g)) {
      const u = UN.find(e => e[0].test(m[2] || ''));
      if (u && u[1] !== 'unidad' && !medida) medida = { base: u[1], n: +m[1] * u[2] };
      else if (u && u[1] === 'unidad' || (!u && /^\s*[x×]\s*\d/.test(s.slice(m.index + m[1].length)))) { unidades *= +m[1]; hay = true; }
    }
    if (medida) return { base: medida.base, n: medida.n * unidades, envase: medida.n };
    return hay ? { base: 'unidad', n: unidades } : null;
  }
  const pesos = n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
  const MEDIDAS = { '100 g': ['kg', .1], '10 g': ['kg', .01], '100 ml': ['litro', .1], '10 ml': ['litro', .01], '100 unidades': ['unidad', 100] };
  /* Precio por unidad de medida (Decreto 38/2024). Devuelve {texto} o {motivo}. */
  function ppum(p) {
    if (p.medida === 'no') return { motivo: 'desactivado' };
    const pr = leerPrecio(p.precio), f = leerFormato(p.formato);
    if (pr.libre !== undefined) return { motivo: 'el precio no trae un monto en pesos' };
    if (/desde/i.test(pr.antes)) return { motivo: 'el precio es "desde"' };
    if (!f || !f.n) return { motivo: 'el formato no indica peso, volumen ni unidades' };
    if (f.envase && f.envase < .05 && f.base !== 'metro' && !p.medida) return { motivo: 'envases de menos de 50 g o ml están exentos' };
    let base = f.base, div = 1;
    if (MEDIDAS[p.medida] && MEDIDAS[p.medida][0] === f.base) { base = p.medida; div = MEDIDAS[p.medida][1]; }
    else if (base === 'unidad' && f.n >= 51) { base = '100 unidades'; div = 100; }
    if (base === 'unidad' && f.n === 1) return { motivo: 'es una sola unidad' };
    const v = pr.valor / ((pr.cu ? 1 : pr.cant || 1) * f.n) * div;
    return { valor: v, base, texto: `${pesos(v)} POR ${base.toUpperCase()}` };
  }
  const fecha = f => f ? f.split('-').reverse().join('-') : '';
  function vigencia(p) {
    const d = fecha(p.desde), h = fecha(p.hasta);
    let s = d && h ? `Oferta válida del ${d} al ${h}` : h ? `Oferta válida hasta el ${h}` : '';
    if (p.stock) s += (s ? ' o hasta agotar stock de ' : 'Stock: ') + `${p.stock} unidades`;
    return s;
  }
  function ahorro(p) {
    const a = leerPrecio(p.normal), b = leerPrecio(p.precio);
    if (!a.valor || !b.valor) return null;
    const total = a.valor * (b.cu ? 1 : b.cant || 1), dif = total - b.valor;
    return dif > 0 ? { dif, pct: Math.floor(dif / total * 100), normal: '$' + a.monto } : null;
  }

  // ---------------------------------------------------------------- campañas
  const TEMAS = {
    OFERTA: { nombre: 'Oferta', sello: 'SUPER OFERTA', muestra: ['#FFE600', '#D90429'], texto: '#111111', pildora: ['#D90429', '#FFFFFF'],
      precio: { cara: ['#FF2A45', '#D90429', '#B00020'], borde: '#FFFFFF', canto: '#7A0015' }, barra: ['#111111', '#FFE600'], pie: ['#D90429', '#FFFFFF'],
      cant: ['#111111', '#FFE600'], ahorro: ['#111111', '#FFE600'], normal: '#111111', giro: -2 },
    MAYORISTA: { nombre: 'Mayorista', sello: 'PRECIO MAYORISTA', muestra: ['#00296B', '#FDC500'], texto: '#FFFFFF', pildora: ['#FDC500', '#00296B'],
      precio: { cara: ['#FFF3B0', '#FDC500', '#F0A800'], borde: '#001438', canto: '#8A5A00' }, barra: ['#FFFFFF', '#00296B'], pie: ['#FDC500', '#00296B'],
      cant: ['#FFFFFF', '#00296B'], ahorro: ['#FFFFFF', '#00296B'], normal: '#FFFFFF', giro: 0, oscuro: 1 },
    FUTURO: { nombre: 'Futuro', sello: 'PRECIO ESPECIAL', muestra: ['#121212', '#CCFF00'], texto: '#FFFFFF', pildora: ['#CCFF00', '#121212'],
      precio: { cara: ['#EEFF9A', '#CCFF00', '#B4E600'], borde: '#121212', canto: '#4C6000', luz: '#CCFF00' }, barra: ['#CCFF00', '#121212'], pie: ['#1E1E1E', '#FFFFFF'],
      cant: ['#FFFFFF', '#121212'], ahorro: ['#FFFFFF', '#121212'], normal: '#FFFFFF', giro: 0, oscuro: 1 },
    LIQUIDACION: { nombre: 'Liquidación', sello: 'LIQUIDACIÓN', muestra: ['#FF5A00', '#111111'], texto: '#FFFFFF', pildora: ['#111111', '#FFFFFF'],
      precio: { cara: ['#2B2B2B', '#111111', '#000000'], borde: '#FFFFFF', canto: '#8F2E00' }, barra: ['#111111', '#FFFFFF'], pie: ['#111111', '#FFFFFF'],
      cant: ['#FFFFFF', '#111111'], ahorro: ['#FFFFFF', '#111111'], normal: '#111111', giro: -2 },
    FRESCO: { nombre: 'Frescos', sello: 'BIEN FRESCO', muestra: ['#1E8E3E', '#FFF3C4'], texto: '#FFFFFF', pildora: ['#FFD93B', '#0B4A20'],
      precio: { cara: ['#FFFFFF', '#FFF6CF', '#FFE27A'], borde: '#0B4A20', canto: '#062E13' }, barra: ['#FFD93B', '#0B4A20'], pie: ['#0B4A20', '#FFFFFF'],
      cant: ['#E4572E', '#FFFFFF'], ahorro: ['#E4572E', '#FFFFFF'], normal: '#FFFFFF', giro: -1, oscuro: 1 },
    FIESTAS: { nombre: 'Fiestas', sello: 'ESPECIAL FIESTAS', muestra: ['#A3001E', '#FFD166'], texto: '#FFFFFF', pildora: ['#FFD166', '#6B0014'],
      precio: { cara: ['#FFFFFF', '#FFF0C2', '#FFD166'], borde: '#4A000E', canto: '#2C0008' }, barra: ['#FFD166', '#6B0014'], pie: ['#4A000E', '#FFFFFF'],
      cant: ['#FFD166', '#6B0014'], ahorro: ['#FFFFFF', '#A3001E'], normal: '#FFFFFF', giro: -1, oscuro: 1 }
  };
  /* Campañas con escena ilustrada. f: fondo (centro, medio, borde); a: acento; o: tono oscuro; v: vectores; s: forma del sello. */
  const claro = (nombre, sello, f, a, o, v, s, rayo) => ({ nombre, sello, f, v, forma: s, rayo, muestra: [f[1], a], texto: o, pildora: [a, '#FFFFFF'], precio: { cara: [a, a, o], borde: '#FFFFFF', canto: o }, barra: [o, '#FFFFFF'], pie: [o, '#FFFFFF'], cant: [o, '#FFFFFF'], ahorro: [o, '#FFFFFF'], normal: o, giro: -2, podio: ['#FFFFFF', '#F1F1F1', '#BDBDBD', a], a, o });
  const fuerte = (nombre, sello, f, a, o, v, s, rayo) => ({ nombre, sello, f, v, forma: s, rayo, muestra: [f[1], a], texto: '#FFFFFF', pildora: [a, o], precio: { cara: ['#FFFFFF', '#FFFDF0', a], borde: o, canto: o }, barra: [a, o], pie: [o, '#FFFFFF'], cant: [a, o], ahorro: ['#FFFFFF', o], normal: '#FFFFFF', giro: -1, oscuro: 1, podio: ['#FFFFFF', a, o, '#FFFFFF'], a, o });
  Object.assign(TEMAS, {
    ASADO: fuerte('Asado', 'PARA EL ASADO', ['#FF8A3D', '#C2320F', '#4A0E05'], '#FFC93C', '#3A0A03', ['fire', 'cut-of-meat', 'meat-on-bone', 'hot-pepper', 'beer-mug', 'fire'], 'chapa', 'rgba(255,200,80,.35)'),
    DIECIOCHO: fuerte('Fiestas Patrias', 'FIESTAS PATRIAS', ['#3F7BE8', '#0B3FA8', '#06245F'], '#FFFFFF', '#B3121D', ['kite', 'wine-glass', 'meat-on-bone', 'guitar', 'confetti-ball', 'kite'], 'cinta', 'rgba(255,255,255,.28)'),
    NAVIDAD: fuerte('Navidad', 'OFERTA NAVIDEÑA', ['#2FA35B', '#0B6B36', '#04331A'], '#FFD84D', '#9C0F1E', ['christmas-tree', 'wrapped-gift', 'star', 'snowflake', 'evergreen-tree', 'wrapped-gift'], 'cinta', 'rgba(255,255,255,.22)'),
    ESCOLAR: claro('Vuelta a clases', 'VUELTA A CLASES', ['#E3F6FF', '#8FD6FF', '#4DB4F0'], '#E4460B', '#0B2F66', ['pencil', 'backpack', 'books', 'crayon', 'triangular-ruler', 'graduation-cap'], 'globo', 'rgba(255,255,255,.7)'),
    MAMA: claro('Con cariño', 'PARA MAMÁ', ['#FFF0F5', '#FFC2D6', '#FF94B8'], '#D01257', '#6E0A33', ['bouquet', 'red-heart', 'tulip', 'rose', 'heart-with-ribbon', 'red-heart'], 'globo', 'rgba(255,255,255,.65)'),
    HALLOWEEN: fuerte('Halloween', 'NOCHE DE DULCES', ['#8A3FD1', '#43157A', '#1A0633'], '#FF9A1F', '#1C0636', ['jack-o-lantern', 'ghost', 'candy', 'bat', 'lollipop', 'black-cat'], 'chapa', 'rgba(255,154,31,.25)'),
    FRIO: claro('Bajo cero', 'BAJO CERO', ['#F4FCFF', '#A9E3FA', '#4FB9E6'], '#0067B8', '#062F5C', ['snowflake', 'ice', 'soft-ice-cream', 'snowman', 'penguin', 'snowflake'], 'chapa', 'rgba(255,255,255,.75)'),
    LIMPIEZA: fuerte('Hogar limpio', 'HOGAR LIMPIO', ['#4FE0D6', '#0FA3A8', '#045A66'], '#FFF07A', '#033E47', ['bubbles', 'soap', 'sponge', 'broom', 'sparkles', 'bubbles'], 'globo', 'rgba(255,255,255,.35)'),
    DESAYUNO: claro('Desayuno', 'RICO DESAYUNO', ['#FFF8E6', '#FFD98A', '#FFB74A'], '#C2410C', '#4A1D06', ['croissant', 'hot-beverage', 'bread', 'glass-of-milk', 'egg', 'pancakes'], 'cinta', 'rgba(255,255,255,.6)'),
    NUEVO: fuerte('Nuevo', '¡LLEGÓ LO NUEVO!', ['#FF6AD5', '#C01AA0', '#4F0A5E'], '#FFE83D', '#3B0647', ['sparkles', 'party-popper', 'glowing-star', 'rocket', 'star', 'confetti-ball'], 'globo', 'rgba(255,255,255,.3)'),
    MASCOTAS: claro('Mascotas', 'PARA TU MASCOTA', ['#FFF9EC', '#CDE9A6', '#93C95A'], '#D9480F', '#23410C', ['paw-prints', 'dog', 'bone', 'cat', 'paw-prints', 'bone'], 'globo', 'rgba(255,255,255,.6)'),
    FUTBOL: fuerte('Día de fútbol', 'DÍA DE FÚTBOL', ['#6BD35A', '#1D8A36', '#0A4419'], '#FFF05A', '#06300F', ['soccer-ball', 'beer-mug', 'popcorn', 'trophy', 'pizza', 'soccer-ball'], 'chapa', 'rgba(255,255,255,.18)')
  });

  /* Escena: luz, rayos, trama de imprenta y vectores alrededor del producto. */
  function escena(c, W, H, g, T, vec) {
    c.fillStyle = radial(c, g.px, g.py, 10, Math.max(W, H) * .92, ...T.f); c.fillRect(0, 0, W, H);
    rayos(c, g.px, g.py, 16, [T.rayo, 'rgba(255,255,255,0)'], 1100, .12);
    trama(c, W, H, W, H, Math.min(W, H) * .85, T.oscuro ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.5)');
    const v = T.v.map(n => vec && vec[n]).filter(Boolean); if (!v.length) return;
    const pon = (i, x, y, t, giro, al = 1) => { c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(giro); if (al === 1) sombra(c, 'rgba(0,0,0,.28)', 7, 2, 4); c.drawImage(v[i % v.length], -t / 2, -t / 2, t, t); c.restore(); };
    const R = azar(7), vertical = H > W;
    if (!vertical) { for (const [i, x, y, t, a] of [[0, W - 22, H * .50, 58, .3], [1, W - 12, H * .80, 64, .34], [2, W * .47, H * .47, 40, .34], [3, W * .985, H * .16, 56, .42]]) pon(i, x, y, t, R() - .5, a); }
    else for (const [i, x, y, t] of [[0, W * .97, H * .44, 70], [1, W * .03, H * .60, 64], [2, W * .96, H * .86, 66], [3, W * .04, H * .90, 60]]) pon(i, x, y, t, R() - .5, .36);
    const n = 6, rx = g.pw * .47, ry = g.ph * .5;           // corona de vectores detrás del producto
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 + .96 * i / (n - 1)), t = 38 + (i % 2) * 10; pon(i, g.px + Math.cos(a) * rx, g.base - 24 + Math.sin(a) * ry * 1.42, t, (i - 2.5) * .16); }
  }
  const FONDOS = {
    OFERTA(c, W, H, g) {
      c.fillStyle = radial(c, g.px, g.py, 10, Math.max(W, H) * .95, '#FFF79A', '#FFE600', '#FFD000'); c.fillRect(0, 0, W, H);
      rayos(c, g.px, g.py, 16, ['rgba(255,255,255,.75)', 'rgba(255,255,255,.12)'], 1100, .1);
      trama(c, W, H, W, H, Math.min(W, H) * .95, 'rgba(255,140,0,.42)');
      trama(c, W, H, 0, 0, Math.min(W, H) * .5, 'rgba(255,140,0,.30)');
    },
    MAYORISTA(c, W, H, g) {
      c.fillStyle = lineal(c, 0, 0, W, H, '#0046B0', '#00296B', '#001A48'); c.fillRect(0, 0, W, H);
      c.fillStyle = radial(c, g.px, g.py, 0, 260, 'rgba(90,160,255,.65)', 'rgba(90,160,255,0)'); c.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) {
        const x = W * (.35 + i * .17);
        c.fillStyle = lineal(c, 0, 0, 0, H, 'rgba(255,255,255,.10)', 'rgba(255,255,255,0)');
        poli(c, [[x, 0], [x + 38 + i * 9, 0], [x - H * .55 + 38 + i * 9, H], [x - H * .55, H]]); c.fill();
      }
      trama(c, W, H, W, H, Math.min(W, H) * .8, 'rgba(253,197,0,.20)', 11, 3.4);
      c.strokeStyle = lineal(c, 0, 0, W, 0, '#8A5A00', '#FFF3B0', '#FDC500', '#8A5A00'); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-5, H * .93); c.bezierCurveTo(W * .3, H * .80, W * .42, H * .99, W + 5, H * .89 + 30); c.stroke();
    },
    FUTURO(c, W, H, g) {
      c.fillStyle = '#121212'; c.fillRect(0, 0, W, H);
      const y = g.base - 26;
      c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip();
      c.fillStyle = lineal(c, 0, y, 0, H, '#26300A', '#121212'); c.fillRect(0, y, W, H - y);
      c.strokeStyle = 'rgba(204,255,0,.42)'; c.lineWidth = .8; c.beginPath();
      for (let i = -26; i <= 26; i++) { c.moveTo(g.px + i * 13, y); c.lineTo(g.px + i * 74, H + 30); }
      for (let i = 0, k = y; i < 12; i++) { k += 2.2 + i * i * .85; c.moveTo(0, k); c.lineTo(W, k); }
      c.stroke(); c.restore();
      c.fillStyle = lineal(c, 0, 0, W, 0, 'rgba(204,255,0,.1)', 'rgba(204,255,0,.95)', 'rgba(204,255,0,.1)'); c.fillRect(0, y - .8, W, 1.6);
      c.fillStyle = radial(c, g.px, g.py, 0, 215, 'rgba(204,255,0,.50)', 'rgba(204,255,0,.13)', 'rgba(204,255,0,0)'); c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(204,255,0,.9)'; c.lineWidth = 2; sombra(c, '#CCFF00', 9);
      c.beginPath(); c.arc(g.px, g.py, Math.min(g.pw, g.ph) * .52, 0, TAU); c.stroke();
      sinSombra(c); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .8;
      c.beginPath(); c.arc(g.px, g.py, Math.min(g.pw, g.ph) * .57, -.6, 1.3); c.stroke();
      c.beginPath(); c.arc(g.px, g.py, Math.min(g.pw, g.ph) * .57, 2.4, 4.1); c.stroke();
    },
    LIQUIDACION(c, W, H, g) {
      c.fillStyle = radial(c, g.px, g.py, 10, Math.max(W, H) * .95, '#FF9A3D', '#FF5A00', '#F04400'); c.fillRect(0, 0, W, H);
      rayos(c, g.px, g.py, 14, ['rgba(255,220,120,.42)', 'rgba(255,220,120,0)'], 1000, .2);
      trama(c, W, H, W, 0, Math.min(W, H) * .75, 'rgba(120,20,0,.26)');
      trama(c, W, H, W, H, Math.min(W, H) * .7, 'rgba(120,20,0,.26)');
      const v = H / W > 1.45; c.save(); if (!v) { c.beginPath(); c.rect(0, 0, W, g.base + 4); c.clip(); }
      cinta(c, g.px, g.py + 6, 900, 27, v ? 13 : 58, 'LIQUIDACIÓN', '#111111', '#FFFFFF');
      cinta(c, g.px, g.py - 4, 900, 27, v ? -16 : -58, 'LIQUIDACIÓN', '#FFFFFF', '#111111'); c.restore();
    },
    FRESCO(c, W, H, g) {
      c.fillStyle = radial(c, g.px, g.py, 10, Math.max(W, H), '#A6DE4B', '#2FA043', '#0F6B2B'); c.fillRect(0, 0, W, H);
      rayos(c, g.px, g.py, 18, ['rgba(255,255,220,.5)', 'rgba(255,255,220,0)'], 900);
      const hoja = (x, y, l, a, col) => {
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = lineal(c, 0, -l * .3, 0, l * .3, ...col);
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .25, -l * .42, l * .8, -l * .34, l, 0); c.bezierCurveTo(l * .8, l * .34, l * .25, l * .42, 0, 0); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(l * .05, 0); c.lineTo(l * .93, 0);
        for (let i = 1; i < 6; i++) { const q = l * i * .15; c.moveTo(q, 0); c.lineTo(q + l * .12, -l * .17); c.moveTo(q, 0); c.lineTo(q + l * .12, l * .17); }
        c.stroke(); c.restore();
      };
      const o = ['#1E8E3E', '#0B5A25'], v = ['#7CC93A', '#2E9A3F'];
      sombra(c, 'rgba(0,40,10,.35)', 10, 0, 4);
      hoja(W + 14, -8, 130, 2.5, o); hoja(W + 10, 30, 105, 2.95, v); hoja(W - 30, -14, 90, 2.0, v);
      hoja(-14, H + 4, 130, -.75, o); hoja(-14, H - 40, 105, -.25, v); hoja(30, H + 12, 95, -1.2, v);
      sinSombra(c);
    },
    FIESTAS(c, W, H, g) {
      c.fillStyle = radial(c, g.px, g.py, 10, Math.max(W, H), '#E5173F', '#A3001E', '#5A0011'); c.fillRect(0, 0, W, H);
      const r = azar(11);
      for (let i = 0; i < 46; i++) {                     // luces desenfocadas
        const x = r() * W, y = r() * H, q = 4 + r() * 17;
        c.fillStyle = radial(c, x, y, 0, q, `rgba(255,209,102,${.10 + r() * .22})`, 'rgba(255,209,102,.05)', 'rgba(255,209,102,0)');
        c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill();
      }
      const fuego = (x, y, R, n) => {
        for (let i = 0; i < n; i++) {
          const a = i * TAU / n, k = R * (i % 2 ? .72 : 1);
          c.strokeStyle = lineal(c, x, y, x + k * Math.cos(a), y + k * Math.sin(a), 'rgba(255,209,102,0)', '#FFD166'); c.lineWidth = 1.5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x + k * .25 * Math.cos(a), y + k * .25 * Math.sin(a)); c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)); c.stroke();
          c.fillStyle = '#FFF3CF'; c.beginPath(); c.arc(x + k * Math.cos(a), y + k * Math.sin(a), 1.7, 0, TAU); c.fill();
        }
        c.lineCap = 'butt';
      };
      fuego(W * .93, H * .2, 62, 26); fuego(W * .47, H * .12, 44, 22); fuego(W * .05, H * .55, 52, 24);
      for (let i = 0; i < 70; i++) {                     // confeti
        c.save(); c.translate(r() * W, r() * H); c.rotate(r() * TAU);
        c.fillStyle = ['#FFD166', '#FFFFFF', '#FF6B7F', '#F2A900'][i % 4]; c.globalAlpha = .75; c.fillRect(-3, -1.2, 6, 2.4); c.restore();
      }
    }
  };

  function cinta(c, x, y, l, h, giro, texto, fondo, tinta) {
    c.save(); c.translate(x, y); c.rotate(giro * Math.PI / 180);
    sombra(c, 'rgba(60,10,0,.45)', 8, 0, 4); c.fillStyle = fondo; c.fillRect(-l / 2, -h / 2, l, h); sinSombra(c);
    c.fillStyle = tinta; c.fillRect(-l / 2, -h / 2 + 2, l, 1); c.fillRect(-l / 2, h / 2 - 3, l, 1);
    const t = h * .56 / alto(c, F.precio); fuente(c, F.precio, t); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const paso = c.measureText(texto).width + h * .9;
    for (let q = -l / 2; q < l / 2; q += paso) {
      c.fillText(texto, q, h * .28);
      estrella(c, q + paso - h * .45, 0, h * .19, h * .08, 5, -Math.PI / 2); c.fill();
    }
    c.restore();
  }

  // ---------------------------------------------------------------- podio y productos
  function podio(c, tema, x, y, r) {
    const a = r * .20, h = 17;
    const col = { OFERTA: ['#FF3B52', '#D90429', '#7A0015', '#FFFFFF'], MAYORISTA: ['#1C63D6', '#003C94', '#001438', '#FDC500'],
      FUTURO: ['#2C2C2C', '#1B1B1B', '#050505', '#CCFF00'], LIQUIDACION: ['#3A3A3A', '#1B1B1B', '#000000', '#FFFFFF'],
      FRESCO: ['#E9B872', '#C98F45', '#7C4F1D', '#FFE9C4'], FIESTAS: ['#FFE39A', '#FFD166', '#A86E00', '#FFFFFF'] }[tema] || TEMAS[tema].podio;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.28)'; sombra(c, 'rgba(0,0,0,.45)', 12, 0, 5);
    c.beginPath(); c.ellipse(x, y + h, r, a, 0, 0, TAU); c.fill(); sinSombra(c);
    c.fillStyle = lineal(c, x - r, 0, x + r, 0, col[2], col[1], col[0], col[1], col[2]);
    c.beginPath(); c.ellipse(x, y + h, r, a, 0, 0, Math.PI); c.lineTo(x - r, y); c.ellipse(x, y, r, a, 0, Math.PI, 0, true); c.closePath(); c.fill();
    c.fillStyle = radial(c, x, y - a * .4, 0, r, col[0], col[1]); c.beginPath(); c.ellipse(x, y, r, a, 0, 0, TAU); c.fill();
    c.strokeStyle = col[3]; c.lineWidth = 2; if (tema === 'FUTURO') sombra(c, '#CCFF00', 10);
    c.beginPath(); c.ellipse(x, y, r - 1, a - 1, 0, 0, TAU); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y + h - 4, r, a, 0, .12, Math.PI - .12); c.stroke();
    c.restore();
  }
  function productos(c, tema, fotos, p, g) {
    const { px, pw, ph, base } = g;
    if (!fotos || !fotos.length) { faltaFoto(c, p, g); return; }
    const pr = leerPrecio(p.precio);
    const n = fotos.length > 1 ? 2 : p.unidades ? +p.unidades : pr.cant >= 3 ? 3 : fotos[0].vector && pr.cant < 2 ? 1 : 2;
    const lista = n === 1 ? [fotos[0]] : n === 2 ? [fotos[1] || fotos[0], fotos[0]] : [fotos[0], fotos[0], fotos[0]];
    const A = lista.map(f => f.width / f.height), a = Math.max(...A);
    const zoom = (p.zoom || 100) / 100;
    // ancho total del grupo para una altura h
    const f = n === 1 ? 1.12 : n === 2 ? 1.80 : 2.15;
    let h = Math.min(ph - 14, (pw - 10) / (a * f)) * zoom, r = Math.min(pw * .5, a * f * h * .56 + 10);
    podio(c, tema, px, base, Math.max(r, 64));
    const pinta = (img, x, esc, giro, oscuro) => {
      const hh = h * esc, ww = hh * img.width / img.height;
      c.save(); c.translate(x, base + 5); c.rotate(giro);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, ww * .5, 6, 0, 0, TAU); sombra(c, 'rgba(0,0,0,.6)', 7); c.fill();
      sombra(c, 'rgba(0,0,0,.42)', 11, 4, 5);
      c.imageSmoothingQuality = 'high';
      if (img.vector) { c.translate(0, hh * .06); }
      if (!img.recortada) { c.fillStyle = '#fff'; redondo(c, -ww / 2 - 5, -hh - 5, ww + 10, hh + 10, 7); c.fill(); sinSombra(c); }
      c.drawImage(img, -ww / 2, -hh, ww, hh); sinSombra(c);
      c.restore();
    };
    const w = a * h;
    if (n === 1) pinta(lista[0], px, 1, 0);
    else if (n === 2) { pinta(lista[0], px + w * .42, .95, .045); pinta(lista[1], px - w * .38, 1, -.035); }
    else { pinta(lista[0], px - w * .58, .88, -.07); pinta(lista[1], px + w * .58, .88, .07); pinta(lista[2], px, 1, 0); }
  }
  function faltaFoto(c, p, g) {
    const w = Math.min(g.pw - 20, 190), h = Math.min(g.ph - 20, 150), x = g.px - w / 2, y = g.base - h;
    c.save(); c.fillStyle = 'rgba(255,255,255,.94)'; sombra(c, 'rgba(0,0,0,.3)', 8, 0, 3); redondo(c, x, y, w, h, 10); c.fill(); sinSombra(c);
    c.strokeStyle = '#D90429'; c.lineWidth = 2; c.setLineDash([7, 5]); redondo(c, x + 5, y + 5, w - 10, h - 10, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#D90429'; c.textAlign = 'center'; fuente(c, F.precio, 21); c.fillText('FALTA LA FOTO', g.px, y + h / 2 + 2);
    c.fillStyle = '#111'; fuente(c, F.chica, 12); c.fillText(p.codigo ? 'Código ' + p.codigo : 'Sin código', g.px, y + h / 2 + 22); c.restore();
  }

  // ---------------------------------------------------------------- sellos
  function dosLineas(c, t, f) { const p = partir(c, t, f, 2); return p ? p.l : [t]; }
  const mejores = (c, t, f, w, h) => ajustar(c, t, f, w, h, 200, 2, .98).l;
  const SELLOS = {
    OFERTA(c, w, h, texto) {                              // letrero de flecha con ampolletas
      c.rotate(-.06);
      const flecha = d => { const i = -w * .47 + d, k = w * .23 + d * .3, p = w * .49 - d * 1.35, a = h * .41 - d, b = h * .54 - d * 1.5;
        return [[i, -a], [k, -a], [k, -b], [p, 0], [k, b], [k, a], [i, a]]; };
      const via = (d, r) => { const v = flecha(d); c.beginPath(); c.moveTo((v[6][0] + v[0][0]) / 2, 0); for (let i = 0; i < 7; i++) c.arcTo(...v[i], ...v[(i + 1) % 7], r); c.closePath(); };
      sombra(c, 'rgba(90,0,0,.55)', 12, 3, 8);
      for (let k = 7; k > 0; k -= .8) { c.fillStyle = k > 6 ? '#4A000D' : '#7A0015'; c.save(); c.translate(k * .35, k); via(0, 7); c.fill(); c.restore(); sinSombra(c); }
      c.fillStyle = lineal(c, 0, -h / 2, 0, h / 2, '#FF4B5F', '#D90429', '#A8001D'); via(0, 7); c.fill();
      c.fillStyle = radial(c, 0, 0, 0, w * .5, '#B80020', '#6E0012'); via(6, 5); c.fill();
      c.lineWidth = 3; c.strokeStyle = '#FFB800'; sombra(c, '#FF9D00', 8); via(6, 5); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = '#FFFCE0'; via(6, 5); c.stroke(); sinSombra(c);
      const v = flecha(11), L = v.map((q, i) => Math.hypot(v[(i + 1) % 7][0] - q[0], v[(i + 1) % 7][1] - q[1])), T = L.reduce((a, b) => a + b), n = Math.round(T / 17);
      for (let i = 0; i < n; i++) {
        let d = (i + .5) * T / n, k = 0; while (d > L[k]) d -= L[k++];
        const q = v[k], z = v[(k + 1) % 7], r = d / L[k], x = q[0] + (z[0] - q[0]) * r, y = q[1] + (z[1] - q[1]) * r;
        sombra(c, '#FFC400', 7); c.fillStyle = radial(c, x - .5, y - .5, 0, 2.6, '#FFFFFF', '#FFE98A', '#FFB800'); c.beginPath(); c.arc(x, y, 2.3, 0, TAU); c.fill();
      }
      sinSombra(c);
      const l = dosLineas(c, texto, F.cursiva), hh = (h * .82 - 31) / l.length;
      l.forEach((s, i) => {
        const k = alto(c, F.cursiva), an = w * (i ? .78 : .66), t = Math.min(hh * .9 / k, an / ancho(c, s, F.cursiva, 1)), y = (i - (l.length - 1) / 2) * hh + k * t / 2;
        c.save(); c.translate(-w * .47 + 17, 0); c.scale(Math.min(1.5, an / ancho(c, s, F.cursiva, t)), 1);
        fuente(c, F.cursiva, t); c.textAlign = 'left'; const x = 0;
        c.fillStyle = '#3D0009'; for (let q = 2.4; q > 0; q -= .6) c.fillText(s, x + q * .6, y + q);
        c.fillStyle = i ? lineal(c, 0, y - k * t, 0, y, '#FFF9A8', '#FFE600', '#FFC400') : '#FFFFFF'; c.fillText(s, x, y); c.restore();
      });
    },
    MAYORISTA(c, w, h, texto) {                           // cinta con pliegues dorada
      const a = w * .42, b = h * .33, oro = lineal(c, -a, -b, a, b, '#F3B200', '#FFF1A6', '#FDC500', '#FFE98A', '#D99A00');
      for (const s of [-1, 1]) {
        c.fillStyle = '#C98C00'; poli(c, [[s * (a - 16), -b + 13], [s * (a + 20), -b + 13], [s * (a + 9), 13], [s * (a + 20), b + 13], [s * (a - 16), b + 13]]); sombra(c, 'rgba(0,0,0,.4)', 7, 0, 4); c.fill(); sinSombra(c);
        c.fillStyle = '#6B4700'; poli(c, [[s * a, b], [s * (a - 16), b], [s * (a - 16), b + 13]]); c.fill();
      }
      sombra(c, 'rgba(0,0,0,.45)', 9, 0, 5); c.fillStyle = oro; c.fillRect(-a, -b, 2 * a, 2 * b); sinSombra(c);
      c.strokeStyle = 'rgba(0,41,107,.75)'; c.lineWidth = 1; c.strokeRect(-a + 4, -b + 4, 2 * a - 8, 2 * b - 8);
      const l = dosLineas(c, texto, F.precio), k = alto(c, F.precio); c.fillStyle = '#00296B'; c.textAlign = 'center';
      if (l.length > 1) {
        fuente(c, F.precio, 14); c.fillText(l[0], 0, -b + 21); const q = c.measureText(l[0]).width / 2 + 13;
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { estrella(c, s * (q + i * 14), -b + 15.5, 5, 2.1, 5, -Math.PI / 2); c.fill(); }
        const t = Math.min((2 * b - 38) / k, (2 * a - 24) / ancho(c, l[1], F.precio, 1)); fuente(c, F.precio, t); c.fillText(l[1], 0, b - 9);
      } else { const t = Math.min((2 * b - 22) / k, (2 * a - 24) / ancho(c, l[0], F.precio, 1)); fuente(c, F.precio, t); c.fillText(l[0], 0, k * t / 2); }
    },
    FUTURO(c, w, h, texto) {                              // letrero de neón
      const a = w * .46, b = h * .36, k = 13, via = d => poli(c, [[-a + k, -b + d], [a - d, -b + d], [a - d, b - k], [a - k, b - d], [-a + d, b - d], [-a + d, -b + k]]);
      c.fillStyle = 'rgba(10,10,10,.85)'; via(0); c.fill();
      sombra(c, '#CCFF00', 16); c.strokeStyle = '#CCFF00'; c.lineWidth = 4; via(2); c.stroke(); via(2); c.stroke();
      sombra(c, '#CCFF00', 4); c.strokeStyle = '#F7FFD6'; c.lineWidth = 1.3; via(2); c.stroke();
      const l = mejores(c, texto, F.precio, 2 * a - 30, 2 * b - 20), q = alto(c, F.precio), hh = (2 * b - 18) / l.length; c.textAlign = 'center';
      l.forEach((s, i) => { const t = Math.min(hh * .84 / q, 38, (2 * a - 26) / ancho(c, s, F.precio, 1)), y = (i - (l.length - 1) / 2) * hh + q * t / 2; fuente(c, F.precio, t);
        sombra(c, '#CCFF00', 12); c.fillStyle = i || l.length < 2 ? '#CCFF00' : '#FFFFFF'; c.fillText(s, 0, y); c.fillText(s, 0, y); });
      sinSombra(c);
    },
    LIQUIDACION(c, w, h, texto) {                         // placa de peligro
      c.rotate(-.055); const a = w * .47, b = h * .36;
      sombra(c, 'rgba(60,10,0,.55)', 11, 3, 7); c.fillStyle = '#111'; redondo(c, -a, -b, 2 * a, 2 * b, 5); c.fill(); sinSombra(c);
      c.save(); redondo(c, -a, -b, 2 * a, 2 * b, 5); c.clip();
      for (const y of [-b, b - 11]) { c.fillStyle = '#FFFFFF'; c.fillRect(-a, y, 2 * a, 11); c.fillStyle = '#111';
        for (let x = -a - 20; x < a; x += 20) { poli(c, [[x, y + 11], [x + 10, y + 11], [x + 21, y], [x + 11, y]]); c.fill(); } }
      c.restore();
      const l = mejores(c, texto, F.precio, 2 * a - 22, 2 * b - 30), q = alto(c, F.precio), hh = (2 * b - 30) / l.length; c.textAlign = 'center';
      l.forEach((s, i) => { const t = Math.min(hh * .9 / q, (2 * a - 22) / ancho(c, s, F.precio, 1)); fuente(c, F.precio, t);
        const y = (i - (l.length - 1) / 2) * hh + q * t / 2; c.fillStyle = '#FF5A00'; c.fillText(s, 1.6, y + 1.8); c.fillStyle = '#FFF'; c.fillText(s, 0, y); });
    },
    FRESCO(c, w, h, texto) {                              // tabla de feria
      c.rotate(-.04); const a = w * .45, b = h * .35;
      sombra(c, 'rgba(0,30,8,.5)', 10, 2, 6); c.fillStyle = lineal(c, 0, -b, 0, b, '#F2CB8E', '#DDA75E', '#C48A40'); redondo(c, -a, -b, 2 * a, 2 * b, 9); c.fill(); sinSombra(c);
      c.strokeStyle = 'rgba(110,65,15,.35)'; c.lineWidth = .9; const r = azar(5);
      for (let i = 0; i < 9; i++) { const y = -b + 6 + i * (2 * b - 10) / 9; c.beginPath(); c.moveTo(-a + 4, y); c.bezierCurveTo(-a / 2, y + r() * 7 - 3, a / 3, y - r() * 7 + 3, a - 4, y + r() * 4 - 2); c.stroke(); }
      c.strokeStyle = '#7C4F1D'; c.lineWidth = 2; redondo(c, -a + 1, -b + 1, 2 * a - 2, 2 * b - 2, 8); c.stroke();
      for (const s of [-1, 1]) for (const y of [-1, 1]) { c.fillStyle = '#5B3712'; c.beginPath(); c.arc(s * (a - 9), y * (b - 9), 2.3, 0, TAU); c.fill(); }
      const l = mejores(c, texto, F.cursiva, 2 * a - 34, 2 * b - 20), q = alto(c, F.cursiva), hh = (2 * b - 18) / l.length; c.textAlign = 'center';
      l.forEach((s, i) => { const t = Math.min(hh * .82 / q, (2 * a - 34) / ancho(c, s, F.cursiva, 1)); fuente(c, F.cursiva, t); c.fillStyle = '#0B4A20'; c.fillText(s, 0, (i - (l.length - 1) / 2) * hh + q * t / 2); });
    },
    FIESTAS(c, w, h, texto) {                             // medallón con destellos
      const a = w * .45, b = h * .42;
      const forma = k => { const n = 22; c.beginPath(); for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8) * TAU, r = 1 + .045 * Math.cos(t * n); c.lineTo(a * k * r * Math.cos(t), b * k * r * Math.sin(t)); } c.closePath(); };
      sombra(c, 'rgba(0,0,0,.5)', 11, 0, 5); c.fillStyle = lineal(c, -a, -b, a, b, '#FFF3C4', '#FFD166', '#E0A020', '#FFE9A8'); forma(1); c.fill(); sinSombra(c);
      c.fillStyle = radial(c, 0, 0, 0, a, '#C2002A', '#7A0016'); forma(.88); c.fill(); c.strokeStyle = '#FFE9A8'; c.lineWidth = 1; forma(.82); c.stroke();
      const l = dosLineas(c, texto, F.precio), q = alto(c, F.precio), hh = b * 1.34 / l.length; c.textAlign = 'center';
      l.forEach((s, i) => { const t = Math.min(hh * .84 / q, a * (l.length > 1 ? 1.3 : 1.5) / ancho(c, s, F.precio, 1)); fuente(c, F.precio, t); c.fillStyle = i ? '#FFD166' : '#FFFFFF'; c.fillText(s, 0, (i - (l.length - 1) / 2) * hh + q * t / 2); });
    }
  };

  function selloEscena(c, w, h, texto, T) {
    const a = w * .46, b = h * .38, f = T.forma, fo = T.oscuro ? T.a : T.a, ti = T.oscuro ? T.o : '#FFFFFF', F1 = f === 'globo' ? F.cursiva : F.precio;
    c.rotate(f === 'cinta' ? 0 : -.045); sombra(c, 'rgba(0,0,0,.42)', 10, 2, 6);
    if (f === 'cinta') {
      for (const s of [-1, 1]) { c.fillStyle = T.o; poli(c, [[s * (a - 18), -b + 15], [s * (a + 12), -b + 15], [s * (a + 1), 14], [s * (a + 12), b + 14], [s * (a - 18), b + 14]]); c.fill(); }
      sinSombra(c); sombra(c, 'rgba(0,0,0,.35)', 7, 0, 4); c.fillStyle = fo; redondo(c, -a + 8, -b, 2 * a - 16, 2 * b, 3); c.fill();
    } else if (f === 'globo') {
      c.fillStyle = fo; redondo(c, -a, -b, 2 * a, 2 * b, b * .62); c.fill(); sinSombra(c); poli(c, [[-a * .38, b - 2], [-a * .1, b - 2], [-a * .42, b + 15]]); c.fill();
    } else {
      c.fillStyle = fo; const n = 30; c.beginPath(); for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * TAU, r = i % 2 ? 1 : .93; c.lineTo(a * 1.02 * r * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), .62), b * 1.14 * r * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), .62)); } c.closePath(); c.fill();
    }
    sinSombra(c); c.strokeStyle = ti; c.globalAlpha = .55; c.lineWidth = 1.3; const m = f === 'chapa' ? 13 : 5; redondo(c, -a + (f === 'cinta' ? 13 : m), -b + m, 2 * a - 2 * (f === 'cinta' ? 13 : m), 2 * b - 2 * m, f === 'globo' ? b * .5 : 6); c.stroke(); c.globalAlpha = 1;
    const l = ajustar(c, texto, F1, 2 * a - 52, 2 * b - 24, 200, 2, .98).l, q = alto(c, F1), hh = (2 * b - 20) / l.length; c.textAlign = 'center'; c.fillStyle = ti;
    l.forEach((s, i) => { const t = Math.min(hh * .82 / q, 44, (2 * a - 46) / ancho(c, s, F1, 1)); fuente(c, F1, t); c.fillText(s, 0, (i - (l.length - 1) / 2) * hh + q * t / 2); });
  }

  // ---------------------------------------------------------------- logo
  const calcos = new WeakMap();
  function calco(logo) {                       // silueta blanca tipo autoadhesivo troquelado
    if (calcos.has(logo)) return calcos.get(logo);
    const k = 420 / logo.width, w = 420, h = Math.round(logo.height * k), m = 18, a = document.createElement('canvas');
    a.width = w + m * 2; a.height = h + m * 2; const x = a.getContext('2d');
    for (let r = m - 2; r > 0; r -= 4) for (let i = 0; i < 28; i++) x.drawImage(logo, m + r * Math.cos(i * TAU / 28), m + r * Math.sin(i * TAU / 28), w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, a.width, a.height);
    const o = { img: a, m: m / w }; calcos.set(logo, o); return o;
  }
  function logotipo(c, tema, logo, x, y, w, h, o) {
    if (!logo) { const r = ajustar(c, 'DISTRIBUIDORA DIBI BIANCO', F.nombre, w, h, 22, 2); r.l.forEach((s, i) => plano(c, o, s, x + w / 2, y + h / 2 + (i - (r.l.length - 1) / 2) * r.t * 1.1 + r.t * .35, F.nombre, r.t, TEMAS[tema].texto, 'center')); return; }
    const borde = .043, e = Math.min(w / (logo.width * (1 + 2 * borde)), h / (logo.height + 2 * borde * logo.width)), lw = logo.width * e, lh = logo.height * e, lx = x + (w - lw) / 2, ly = y + (h - lh) / 2;
    const k = calco(logo), m = k.m * lw;
    sombra(c, 'rgba(0,0,0,.35)', 7, 0, 3); c.drawImage(k.img, lx - m, ly - m, lw + 2 * m, lh + 2 * m); sinSombra(c);
    c.imageSmoothingQuality = 'high'; c.drawImage(logo, lx, ly, lw, lh);
  }

  // ---------------------------------------------------------------- precio
  function letras3D(c, piezas, k, e, giroLuz) {
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const cada = fn => piezas.forEach(q => { fuente(c, F.precio, q.t); fn(q); });
    const B = k * .115, D = Math.max(3, k * .075);
    if (e.luz) { sombra(c, e.luz, 20); c.fillStyle = e.luz; cada(q => { c.fillText(q.s, q.x, q.y); c.fillText(q.s, q.x, q.y); }); sinSombra(c); }
    c.lineWidth = B * 1.15; c.strokeStyle = c.fillStyle = e.canto;
    sombra(c, 'rgba(0,0,0,.42)', 9, D * .6, D * 1.1);
    for (let d = D; d > 0; d -= Math.max(.7, 1 / S)) { cada(q => c.strokeText(q.s, q.x + d * .75, q.y + d)); sinSombra(c); }
    c.strokeStyle = e.borde; c.lineWidth = B; cada(q => c.strokeText(q.s, q.x, q.y));
    cada(q => { const a = alto(c, F.precio) * q.t; c.fillStyle = lineal(c, 0, q.y - a, 0, q.y, ...e.cara); c.fillText(q.s, q.x, q.y); });
  }
  function bloquePrecio(c, tema, p, x, y, w, h, o) {
    const T = TEMAS[tema], K = alto(c, F.precio), pr = leerPrecio(p.precio), ah = ahorro(p);
    const um = o.ppum === 'no' ? {} : ppum(p), legal = o.ppum !== 'chico';
    if (ah) {                                             // precio normal tachado
      const s = 'Normal ' + ah.normal + (pr.cant ? ' c/u' : ''), t = 15, sw = ancho(c, s, F.chica, t), sx = x + (w - sw) / 2;
      plano(c, o, s, sx, y + 12, F.chica, t, T.normal);
      const q = ancho(c, 'Normal ', F.chica, t); (o.trazos ? o.trazos : (o.trazos = [])).push([sx + q - 1, y + 7.4, sw - q + 2, 1.5, T.precio.cara[1] === T.normal ? '#FFFFFF' : tema === 'OFERTA' ? '#D90429' : T.normal]);
      y += 17; h -= 17;
    }
    let capUM = 0, tUM = 0;
    const aire = 9;
    if (um.texto) {
      tUM = (w - 26) / ancho(c, um.texto, F.precio, 1); capUM = tUM * K;
      const tope = legal ? (h - aire - 12) / 3 : 15; if (capUM > tope) capUM = tope;
    }
    const hBarra = um.texto ? capUM + 12 : 0; let hP = h - (um.texto ? hBarra + aire : 0) - 6;
    if (um.texto && legal) hP = Math.min(hP, capUM / .5);
    const e = T.precio; let cp, yP = y + 3;
    c.save();
    if (pr.libre !== undefined) {
      const r = ajustar(c, pr.libre || ' ', F.precio, w - 14, hP, 200, 2, 1.12); cp = r.t * K;
      const total = cp + (r.l.length - 1) * r.t * 1.12;
      letras3D(c, r.l.map((s, i) => ({ s, t: r.t, x: x + (w - ancho(c, s, F.precio, r.t)) / 2, y: yP + (hP - total) / 2 + cp + i * r.t * 1.12 })), cp, e);
    } else {
      const ant = pr.antes ? 17 : 0; hP -= ant; yP += ant;
      const uM = ancho(c, pr.monto, F.precio, 1) / K, uS = ancho(c, '$', F.precio, .52) / K, uC = pr.cant ? .98 : 0;
      const post = pr.despues ? ancho(c, pr.despues, F.precio, .26) / K + .06 : 0;
      const unidad = uC + (uC ? .13 : 0) + uS + .05 + uM + post + .14;
      cp = Math.min(hP, w / unidad);
      let q = x + (w - (unidad - .14) * cp) / 2; const b = yP + (hP + cp) / 2;
      if (T.giro) { c.translate(x + w / 2, b - cp / 2); c.rotate(T.giro * Math.PI / 180); c.translate(-x - w / 2, -b + cp / 2); }
      if (pr.antes) { const t = 15 / K; c.save(); fuente(c, F.precio, t); const aw = c.measureText(pr.antes).width; c.fillStyle = T.cant[0]; poli(c, [[q - 7, b - cp - 24], [q + aw + 12, b - cp - 24], [q + aw + 7, b - cp - 3], [q - 7, b - cp - 3]]); sombra(c, 'rgba(0,0,0,.3)', 4, 0, 2); c.fill(); sinSombra(c); c.fillStyle = T.cant[1]; c.textAlign = 'left'; c.fillText(pr.antes, q + 1, b - cp - 6.5); c.restore(); }
      let insignia = null;
      if (uC) { insignia = [q + uC * cp / 2, b - cp / 2, uC * cp / 2]; q += (uC + .13) * cp; }
      const t = cp / K, piezas = [{ s: '$', t: t * .52, x: q, y: b - cp * .48 }]; q += (uS + .05) * cp;
      piezas.push({ s: pr.monto, t, x: q, y: b }); q += uM * cp;
      if (pr.despues) piezas.push({ s: pr.despues, t: t * .26, x: q + .06 * cp, y: b });
      letras3D(c, piezas, cp, e);
      if (insignia) {                                     // cantidad en un estallido: 2 X
        const [ix, iy, r] = insignia; sombra(c, 'rgba(0,0,0,.4)', 7, 2, 4); c.fillStyle = T.cant[0]; estrella(c, ix, iy, r * 1.06, r * .92, 18, .1); c.fill(); sinSombra(c);
        c.strokeStyle = T.cant[1]; c.lineWidth = 1.2; c.beginPath(); c.arc(ix, iy, r * .82, 0, TAU); c.stroke();
        const s = pr.cant + ' X', tt = Math.min(r * .95 / K, r * 1.32 / ancho(c, s, F.precio, 1)); fuente(c, F.precio, tt); c.fillStyle = T.cant[1]; c.textAlign = 'center'; c.fillText(s, ix, iy + K * tt / 2);
      }
    }
    c.restore();
    let fin = null;
    if (um.texto) {                                       // precio por kilo o litro
      if (legal) capUM = Math.max(Math.min(capUM, (h - cp - aire - 14)), cp * .5);
      const t = capUM / K, aw = ancho(c, um.texto, F.precio, t), bw = Math.min(w, aw + 26), by = y + h - capUM - 12;
      c.save(); sombra(c, 'rgba(0,0,0,.28)', 6, 0, 3); c.fillStyle = T.barra[0]; redondo(c, x + (w - bw) / 2, by, bw, capUM + 12, 6); c.fill(); c.restore();
      plano(c, o, um.texto, x + w / 2, by + 6 + capUM, F.precio, t, T.barra[1], 'center'); fin = capUM;
    }
    return { capPrecio: cp, capPPUM: fin };
  }
  function insigniaAhorro(c, tema, p, x, y, r) {
    const a = ahorro(p); if (!a || a.pct < 3) return; const T = TEMAS[tema], K = alto(c, F.precio);
    c.save(); c.translate(x, y); c.rotate(.14); sombra(c, 'rgba(0,0,0,.42)', 8, 2, 5); c.fillStyle = T.ahorro[0]; estrella(c, 0, 0, r, r * .87, 20); c.fill(); sinSombra(c);
    c.strokeStyle = T.ahorro[1]; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * .79, 0, TAU); c.stroke();
    c.fillStyle = T.ahorro[1]; c.textAlign = 'center'; fuente(c, F.chica, r * .27); c.fillText('AHORRAS', 0, -r * .28);
    const s = a.pct + '%', t = Math.min(r * .68 / K, r * 1.3 / ancho(c, s, F.precio, 1)); fuente(c, F.precio, t); c.fillText(s, 0, r * .47); c.restore();
  }

  // ---------------------------------------------------------------- QR
  function codigoQR(c, o, link, x, y, l) {
    if (!link || typeof qrcode === 'undefined') return;
    const q = qrcode(0, 'M'); try { q.addData(unescape(encodeURIComponent(link))); q.make(); } catch { return; }
    c.save(); sombra(c, 'rgba(0,0,0,.3)', 5, 0, 2); c.fillStyle = '#fff'; redondo(c, x, y, l, l, 4); c.fill(); c.restore();
    const n = q.getModuleCount(), u = l / (n + 8), R = o.trazos || (o.trazos = []);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (q.isDark(j, i)) { let k = i; while (k < n && q.isDark(j, k)) k++; R.push([x + (i + 4) * u, y + (j + 4) * u, (k - i) * u, u, '#000000']); i = k; }
  }

  // ---------------------------------------------------------------- cartel completo
  /* W, H en puntos de diseño: horizontales miden 396 de alto, verticales 396 de ancho. */
  function dibujar(c, p, o) {
    const { W, H } = o, vertical = H > W, tema = TEMAS[p.estilo] ? p.estilo : 'OFERTA', T = TEMAS[tema];
    S = o.s; o.trazos = null;
    c.save(); c.setTransform(S, 0, 0, S, (o.x || 0) * S, (o.y || 0) * S); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const M = 18, pie = 24, legal = vigencia(p), cod = p.codigo ? 'Cód. ' + p.codigo : '';
    let g, sello, logo, col, medidas;
    if (!vertical) {
      const L = W * .435;
      sello = [M - 2, 12, L - M + 4, 96]; g = { px: M + (L - M) / 2, pw: L - M, base: H - pie - 36, ph: H - pie - 36 - 112 };
      const X = L + 14, A = W - M - X, q = p.qr ? 54 : 0;
      logo = [X, 10, A - (q ? q + 10 : 0), 92]; col = { x: X, w: A, nombre: [108, 60], pildora: 174, precio: [203, H - pie - 9 - 203], qr: [W - M - q, 14, q] };
    } else {
      const corto = H / W < 1.45, alt = Math.min(H * .165, 100), bajo = corto ? H * .345 : 176, y0 = H - pie - bajo;
      sello = [M - 4, 12, W * .56, alt]; logo = [W * .6, 10, W * .4 - M, alt];
      if (corto) {
        const m = W * .56, a = y0 - 14 - (alt + 22);
        g = { px: M + (m - M) / 2, pw: m - M, base: y0 - 38, ph: y0 - 38 - alt - 22 };
        col = { x: M, w: W - 2 * M, nx: m + 8, nw: W - M - m - 8, nombre: [alt + 26, a - 36], pildora: y0 - 44, precio: [y0, bajo - 9], qr: [W - M - 54, alt + 20, p.qr ? 50 : 0] };
        if (p.qr) col.nombre = [alt + 78, a - 98];
      } else {
        g = { px: W / 2, pw: W - 2 * M, base: y0 - 132, ph: y0 - 132 - alt - 34 };
        col = { x: M, w: W - 2 * M, nombre: [y0 - 94, 56], pildora: y0 - 32, precio: [y0, bajo - 9], qr: [W - M - 52, alt + 26, 52] };
      }
    }
    g.py = g.base - g.ph * .5;
    FONDOS[tema] ? FONDOS[tema](c, W, H, g) : escena(c, W, H, g, T, o.vec);
    productos(c, tema, o.fotos, p, g);
    c.save(); c.translate(sello[0] + sello[2] / 2, sello[1] + sello[3] / 2);
    c.textBaseline = 'alphabetic'; const st = (p.sello || T.sello).toUpperCase().trim() || T.sello; SELLOS[tema] ? SELLOS[tema](c, sello[2], sello[3], st) : selloEscena(c, sello[2], sello[3], st, T); c.restore();
    logotipo(c, tema, o.logo, ...logo, o);
    const chico = col.nx || !vertical;
    insigniaAhorro(c, tema, p, chico ? g.px + g.pw / 2 - 24 : W - M - 40, chico ? g.base - g.ph + 24 : g.base - 20, chico ? 32 : 40);
    const nx = col.nx || col.x, nw = col.nw || col.w;
    // nombre
    const nom = ajustar(c, (p.producto || 'Nombre del producto').toUpperCase(), F.nombre, nw, col.nombre[1], 38, col.nx ? 5 : 3), kn = alto(c, F.nombre);
    const tot = kn * nom.t + (nom.l.length - 1) * nom.t * 1.04;
    nom.l.forEach((s, i) => plano(c, o, s, nx + nw / 2, col.nombre[0] + (col.nombre[1] - tot) / 2 + kn * nom.t + i * nom.t * 1.04, F.nombre, nom.t, T.texto, 'center'));
    // formato
    if (p.formato) {
      const s = p.formato.trim(), t = Math.min(17, (nw - 26) / ancho(c, s, F.chica, 1)), aw = ancho(c, s, F.chica, t) + 26;
      c.save(); sombra(c, 'rgba(0,0,0,.25)', 4, 0, 2); c.fillStyle = T.pildora[0]; redondo(c, nx + (nw - aw) / 2, col.pildora, aw, 23, 11.5); c.fill(); c.restore();
      plano(c, o, s, nx + nw / 2, col.pildora + 11.5 + t * alto(c, F.chica) / 2, F.chica, t, T.pildora[1], 'center');
    }
    medidas = bloquePrecio(c, tema, p, col.x, col.precio[0], col.w, col.precio[1], o);
    if (p.qr) codigoQR(c, o, p.qr, ...col.qr);
    // pie: vigencia, stock y código
    c.fillStyle = T.pie[0]; c.fillRect(0, H - pie, W, pie);
    const tc = 9.5, cw = cod ? ancho(c, cod, F.chica, tc) : 0;
    if (cod) plano(c, o, cod, W - M, H - pie + 13.6, F.chica, tc, T.pie[1], 'right');
    if (legal) plano(c, o, legal, M, H - pie + 13.6, F.chica, Math.min(11, (W - 2 * M - cw - 14) / ancho(c, legal, F.chica, 1)), T.pie[1]);
    if (!o.textos) (o.trazos || []).forEach(r => { c.fillStyle = r[4]; c.fillRect(r[0], r[1], r[2] + .04, r[3] + .04); });
    c.restore();
    return { ...medidas, nombre: nom.t };
  }

  const FORMATOS = {
    media: { nombre: 'Media carta', detalle: '2 por hoja', hoja: [612, 792], col: 1, fil: 2 },
    carta: { nombre: 'Carta completa', detalle: '1 por hoja', hoja: [792, 612], col: 1, fil: 1 },
    cuarto: { nombre: 'Cuarto vertical', detalle: '4 por hoja', hoja: [612, 792], col: 2, fil: 2 },
    fleje: { nombre: 'Góndola chico', detalle: '8 por hoja', hoja: [612, 792], col: 2, fil: 4 },
    post: { nombre: 'Post', detalle: 'WhatsApp e Instagram', px: [1080, 1350] },
    historia: { nombre: 'Historia', detalle: 'Estado de WhatsApp', px: [1080, 1920] }
  };
  function lienzo(f) {                         // tamaño de diseño de un formato
    const q = FORMATOS[f], [w, h] = q.px || [q.hoja[0] / q.col, q.hoja[1] / q.fil], k = 396 / Math.min(w, h);
    return { W: w * k, H: h * k, real: [w, h], k };
  }
  async function fuentes(ruta = 'fuentes/') {
    const l = { Anton: 'anton', Montserrat: 'montserrat', MontserratIt: 'montserrat-it', RobotoC: 'roboto' };
    const bin = {};
    await Promise.all(Object.entries(l).map(async ([n, a]) => {
      const r = await fetch(ruta + a + '.ttf'); if (!r.ok) throw new Error('No cargó la fuente ' + n);
      bin[n] = await r.arrayBuffer(); const f = new FontFace(n, bin[n].slice(0)); await f.load(); document.fonts.add(f);
    }));
    return bin;
  }
  return { dibujar, TEMAS, FORMATOS, lienzo, fuentes, leerPrecio, leerFormato, ppum, ahorro, vigencia, pesos, util: { ajustar, ancho, alto, plano, redondo, lineal, radial, sombra, sinSombra, trama, rayos, estrella, F, escala: v => S = v } };
})();
if (typeof module !== 'undefined') module.exports = Motor;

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
    p.forEach((v, i) => Array.isArray(v) ? g.addColorStop(v[0], v[1]) : g.addColorStop(i / (p.length - 1), v));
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
        const l = [...ls, p.slice(i).join(' ')], an = l.map(m), w = Math.max(...an), corta = Math.min(...an);      // a igual ancho, la que no deja una palabra sola
        if (!mejor || w < mejor.w - .01 || (w < mejor.w + .01 && corta > mejor.corta)) mejor = { w, l, corta };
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
  /* Los colores y formas de cada campaña están en temas.js. */
  const TEMAS = Campanas.LISTA;
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const mezcla = (h, g, k) => { const u = i => parseInt(h.slice(i, i + 2), 16), v = i => parseInt(g.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(u(i) + (v(i) - u(i)) * k).toString(16).padStart(2, '0')).join(''); };

  // ---------------------------------------------------------------- fondo
  /* Haz de foco: muchas pasadas finas, de ancha a angosta, para que el borde se funda. (x, y) es el foco y (dx, dy) hacia donde apunta. */
  function haz(c, x, y, dx, dy, abre, col, fuerza) {
    const largo = Math.hypot(dx - x, dy - y) * 1.25, a = Math.atan2(dy - y, dx - x), cero = col.replace(/[\d.]+\)$/, '0)');
    c.save(); c.fillStyle = radial(c, x, y, 0, largo, col, col, cero);
    for (let i = 0; i < 22; i++) { c.globalAlpha = fuerza * .3; const m = abre * (1 - i / 23); poli(c, [[x, y], [x + largo * 1.1 * Math.cos(a - m), y + largo * 1.1 * Math.sin(a - m)], [x + largo * 1.1 * Math.cos(a + m), y + largo * 1.1 * Math.sin(a + m)]]); c.fill(); }
    c.restore();
  }
  const CAPAS = {
    circuito(c, W, H, g, T) {
      const r = azar(17); c.save(); c.lineWidth = 1.1;
      for (let i = 0; i < 15; i++) {
        let x = W * (.45 + r() * .55), y = r() * H * .72; const d = r() < .5 ? -1 : 1, a = 18 + r() * 40, b = 12 + r() * 20, e = 14 + r() * 40, col = i % 3 ? T.acento : '#FF3CDC';
        c.strokeStyle = rgba(col, .38); c.beginPath(); c.moveTo(x, y); c.lineTo(x + a, y); c.lineTo(x + a + b, y + d * b); c.lineTo(x + a + b + e, y + d * b); c.stroke();
        c.fillStyle = rgba(col, .8); sombra(c, col, 5); for (const [u, v] of [[x, y], [x + a + b + e, y + d * b]]) { c.beginPath(); c.arc(u, v, 1.9, 0, TAU); c.fill(); } sinSombra(c);
      } c.restore();
    },
    sol(c, W, H) {
      const x = W * .985, y = H * .02; c.fillStyle = radial(c, x, y, 0, 190, 'rgba(255,240,150,.95)', 'rgba(255,214,70,.45)', 'rgba(255,214,70,0)'); c.fillRect(0, 0, W, H);
      c.fillStyle = radial(c, x - 10, y - 8, 4, 62, '#FFFCE0', '#FFE04A', '#FFB400'); c.beginPath(); c.arc(x, y, 60, 0, TAU); c.fill();
    },
    olas(c, W, H, g) {
      [[.0, '#0A7FB5', .55, 0], [18, '#0B9CC9', .6, 1.7], [36, '#F7DDA0', 1, .8]].forEach(([d, col, al, f]) => {
        c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, g.base - 8 + d + Math.sin(x / 46 + f) * 5); c.lineTo(W, H); c.closePath(); c.fill();
        c.globalAlpha = al * .7; c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); for (let x = -8; x <= W + 8; x += 8) c.lineTo(x, g.base - 8 + d + Math.sin(x / 46 + f) * 5); c.stroke();
      }); c.globalAlpha = 1;
    },
    franjas(c, W, H, g, T) {
      const v = H / W > 1.45; c.save(); if (!v && !g.movido) { c.beginPath(); c.rect(0, 0, W, g.base + 4); c.clip(); }
      cinta(c, g.px, g.py + 6, 900, 27, v ? 13 : 58, T.sello, '#111111', '#FFFFFF'); cinta(c, g.px, g.py - 4, 900, 27, v ? -16 : -58, T.sello, '#FFFFFF', '#111111'); c.restore();
    },
    hojas(c, W, H) {
      const hoja = (x, y, l, a, col) => {
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = lineal(c, 0, -l * .3, 0, l * .3, ...col);
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .25, -l * .42, l * .8, -l * .34, l, 0); c.bezierCurveTo(l * .8, l * .34, l * .25, l * .42, 0, 0); c.fill(); sinSombra(c);
        c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(l * .05, 0); c.lineTo(l * .93, 0);
        for (let i = 1; i < 6; i++) { const q = l * i * .15; c.moveTo(q, 0); c.lineTo(q + l * .12, -l * .17); c.moveTo(q, 0); c.lineTo(q + l * .12, l * .17); }
        c.stroke(); c.restore();
      };
      const o = ['#2AA24B', '#0B5A25'], v = ['#A4E85A', '#2E9A3F'], s = () => sombra(c, 'rgba(0,30,8,.5)', 12, 2, 5);
      for (const q of [[W + 14, -8, 130, 2.5, o], [W + 10, 30, 105, 2.95, v], [W - 30, -14, 90, 2.0, v], [-14, H + 4, 130, -.75, o], [-14, H - 40, 105, -.25, v], [30, H + 12, 95, -1.2, v]]) { s(); hoja(...q); } sinSombra(c);
    },
    luces(c, W, H, g, T) {                               // luces desenfocadas
      const r = azar(11), col = T.oscuro ? T.acento : '#FFFFFF';
      for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, q = 4 + r() * 18, a = (T.oscuro ? .08 : .22) + r() * .22;
        c.fillStyle = radial(c, x, y, 0, q, rgba(col, a), rgba(col, a * .75), rgba(col, 0)); c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
    },
    fuegos(c, W, H) {
      const fuego = (x, y, R, n) => {
        c.fillStyle = radial(c, x, y, 0, R * .9, 'rgba(255,209,102,.38)', 'rgba(255,209,102,0)'); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
        for (let i = 0; i < n; i++) {
          const a = i * TAU / n, k = R * (i % 2 ? .72 : 1);
          c.strokeStyle = lineal(c, x, y, x + k * Math.cos(a), y + k * Math.sin(a), 'rgba(255,209,102,0)', '#FFD166'); c.lineWidth = 1.5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x + k * .25 * Math.cos(a), y + k * .25 * Math.sin(a)); c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)); c.stroke();
          c.fillStyle = '#FFF3CF'; c.beginPath(); c.arc(x + k * Math.cos(a), y + k * Math.sin(a), 1.7, 0, TAU); c.fill();
        }
        c.lineCap = 'butt';
      };
      fuego(W * .93, H * .2, 62, 26); fuego(W * .47, H * .12, 44, 22); fuego(W * .05, H * .55, 52, 24);
    },
    confeti(c, W, H, g, T) {
      const r = azar(23), col = [T.acento, '#FFFFFF', mezcla(T.fondo[0], '#FFFFFF', .3), T.profundo];
      for (let i = 0; i < 80; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * TAU); c.fillStyle = col[i % 4]; c.globalAlpha = .75; const e = .7 + r() * .8; c.scale(e, e * (.4 + r() * .6)); c.fillRect(-3.4, -1.5, 6.8, 3); c.restore(); }
    }
  };
  /* Estudio fotográfico: pared iluminada, dos focos en las esquinas de arriba y un suelo continuo, sin línea de horizonte ni tarimas.
     El degradado cubre todo el cartel en cualquier proporción (equivale a preserveAspectRatio="xMidYMid slice"). */
  function fondo(c, W, H, g, T, vec, zona) {
    const D = Math.max(W, H), [f0, f1, f2] = T.fondo, k = T.oscuro, suelo = g.base + 5, y0 = suelo - Math.min(92, g.ph * .42), luz = mezcla(f0, '#FFFFFF', k ? .22 : .62);
    c.fillStyle = f1; c.fillRect(0, 0, W, H);
    const cx = g.px + (W / 2 - g.px) * .25; c.save(); c.translate(cx, g.py); c.scale(1.12, 1);                  // pared
    c.fillStyle = radial(c, 0, 0, 0, D * .92, [0, f0], [.2, mezcla(f0, f1, .5)], [.45, f1], [.74, mezcla(f1, f2, .62)], [1, f2]); c.fillRect(-W * 2, -H * 2, W * 4, H * 4); c.restore();
    const q = T.rayos, fz = k ? .42 : .30;                                                                     // focos
    haz(c, -W * .05, -H * .10, g.px + g.pw * .30, suelo, .25, q, fz); haz(c, W * 1.05, -H * .10, g.px + g.pw * .1, suelo, .21, q, fz); haz(c, W * 1.02, -H * .14, W * .78, H, .17, q, fz * .7);
    T.capas.forEach(n => CAPAS[n] && CAPAS[n](c, W, H, g, T));
    if (!T.capas.includes('olas')) {                                                                           // suelo: la pared se curva y recibe la luz
      c.fillStyle = lineal(c, 0, y0, 0, H, [0, rgba(f2, 0)], [.30, rgba(mezcla(f1, f2, .55), k ? .34 : .30)], [.52, rgba(mezcla(f1, f0, .35), .42)], [1, rgba(mezcla(f1, f2, .8), .92)]); c.fillRect(0, y0, W, H - y0);
      c.save(); c.translate(g.px + g.pw * .12, suelo + 2); c.scale(W * .62, Math.min(58, H - y0)); c.fillStyle = radial(c, 0, 0, 0, 1, rgba(luz, k ? .50 : .62), rgba(luz, k ? .17 : .24), rgba(luz, 0)); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
    }
    const m = Math.min(W, H); trama(c, W, H, W, H, m * .86, T.trama, 7.4, 3.3); trama(c, W, H, 0, 0, m * .55, T.trama, 7.4, 3);
    if (zona) { const z = k ? f2 : f0; c.save(); c.translate(zona[0] + zona[2] / 2, zona[1] + zona[3] / 2); c.scale(zona[2] * .72, zona[3] * .62); c.fillStyle = radial(c, 0, 0, 0, 1, rgba(z, .30), rgba(z, .16), rgba(z, 0)); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
    const vi = T.vineta || (k ? rgba(mezcla(f2, '#000000', .42), .62) : rgba(mezcla(f2, T.profundo, .16), .5)), v0 = vi.replace(/[\d.]+\)$/, '0)');
    c.save(); c.translate(W / 2, H / 2); c.scale(W / 2, H / 2); c.fillStyle = radial(c, 0, 0, 0, 1.42, [0, v0], [.6, v0], [1, vi]); c.fillRect(-1, -1, 2, 2); c.restore();
    c.fillStyle = radial(c, g.px, g.py, 0, Math.min(g.pw, g.ph) * .85, rgba(luz, .62), rgba(luz, .2), rgba(luz, 0)); c.fillRect(0, 0, W, H);      // contraluz del producto
    ilustraciones(c, W, H, g, T, vec);
  }
  function ilustraciones(c, W, H, g, T, vec) {
    const v = T.v.map(n => vec && vec[n]).filter(Boolean); if (!v.length) return;
    const pon = (i, x, y, t, giro, al = 1) => { c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(giro); if (al === 1) sombra(c, 'rgba(0,0,0,.38)', 8, 3, 6); c.drawImage(v[i % v.length], -t / 2, -t / 2, t, t); c.restore(); };
    const R = azar(7), vertical = H > W;
    if (!vertical) { for (const [i, x, y, t, a] of [[0, W - 22, H * .50, 58, .3], [1, W - 12, H * .80, 64, .34], [2, W * .47, H * .47, 40, .34], [3, W * .985, H * .16, 56, .42]]) pon(i, x, y, t, R() - .5, a); }
    else for (const [i, x, y, t] of [[0, W * .97, H * .44, 70], [1, W * .03, H * .60, 64], [2, W * .96, H * .86, 66], [3, W * .04, H * .90, 60]]) pon(i, x, y, t, R() - .5, .36);
    const n = 6, rx = g.pw * .47, ry = g.ph * .5;           // corona de vectores detrás del producto
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 + .96 * i / (n - 1)), t = 38 + (i % 2) * 10; pon(i, g.px + Math.cos(a) * rx, g.base - 24 + Math.sin(a) * ry * 1.42, t, (i - 2.5) * .16); }
  }
  function cinta(c, x, y, l, h, giro, texto, fondo, tinta) {
    c.save(); c.translate(x, y); c.rotate(giro * Math.PI / 180);
    sombra(c, 'rgba(60,10,0,.55)', 10, 0, 5); c.fillStyle = fondo; c.fillRect(-l / 2, -h / 2, l, h); sinSombra(c);
    c.fillStyle = tinta; c.fillRect(-l / 2, -h / 2 + 2, l, 1); c.fillRect(-l / 2, h / 2 - 3, l, 1);
    const t = h * .56 / alto(c, F.precio); fuente(c, F.precio, t); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const paso = c.measureText(texto).width + h * .9;
    for (let q = -l / 2; q < l / 2; q += paso) { c.fillText(texto, q, h * .28); estrella(c, q + paso - h * .45, 0, h * .19, h * .08, 5, -Math.PI / 2); c.fill(); }
    c.fillStyle = lineal(c, 0, -h / 2, 0, h / 2, 'rgba(255,255,255,.22)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.18)'); c.fillRect(-l / 2, -h / 2, l, h); c.restore();
  }

  // ---------------------------------------------------------------- productos
  /* Huella: dónde termina de verdad el envase dentro de la foto y qué ancho apoya. Silueta: versión negra y chica para proyectar sombra. */
  const huellas = new WeakMap();
  function huella(img) {
    if (huellas.has(img)) return huellas.get(img);
    const w = 72, h = Math.max(8, Math.round(w * img.height / img.width)), k = document.createElement('canvas'); k.width = w; k.height = h;
    const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
    let r = { x0: 0, x1: 1, vacio: 0, sil: k };
    try {
      const d = x.getImageData(0, 0, w, h).data, lleno = (i, j) => d[(j * w + i) * 4 + 3] > 110; let b = h - 1;
      const fila = j => { for (let i = 0; i < w; i++) if (lleno(i, j)) return true; return false; };
      while (b > h * .6 && !fila(b)) b--;
      let a = w, z = -1; for (let j = Math.max(0, b - Math.round(h * .05)); j <= b; j++) for (let i = 0; i < w; i++) if (lleno(i, j)) { a = Math.min(a, i); z = Math.max(z, i); }
      if (z >= a) r = { x0: a / w, x1: (z + 1) / w, vacio: (h - 1 - b) / h, sil: k };
    } catch { }                                            // foto de otro sitio sin permiso de lectura: se usa el ancho completo
    x.globalCompositeOperation = 'source-in'; x.fillStyle = lineal(x, 0, 0, 0, h, [0, 'rgba(0,0,0,0)'], [.35, 'rgba(0,0,0,.35)'], [1, '#000']); x.fillRect(0, 0, w, h); huellas.set(img, r); return r;
  }
  function productos(c, T, fotos, p, g) {
    const { px, pw, ph, base } = g;
    if (!fotos || !fotos.length) { faltaFoto(c, p, g); return; }
    const pr = leerPrecio(p.precio);
    const n = fotos.length > 1 ? 2 : p.unidades ? +p.unidades : pr.cant >= 3 ? 3 : fotos[0].vector && pr.cant < 2 ? 1 : 2;
    const lista = n === 1 ? [fotos[0]] : n === 2 ? [fotos[1] || fotos[0], fotos[0]] : [fotos[0], fotos[0], fotos[0]];
    const a = Math.max(...lista.map(f => f.width / f.height)), zoom = (p.zoom || 100) / 100;
    const f = n === 1 ? 1.12 : n === 2 ? 1.80 : 2.15;       // ancho total del grupo para una altura h
    const h = Math.min(ph - 14, (pw - 10) / (a * f)) * zoom, w = a * h;
    const sitio = n === 1 ? [[lista[0], px, 1, 0]] : n === 2 ? [[lista[0], px + w * .42, .94, -5], [lista[1], px - w * .38, 1, 0]] : [[lista[0], px - w * .58, .88, -6], [lista[1], px + w * .58, .88, -6], [lista[2], px, 1, 0]];
    /* Altura elegida: -100 deja el producto en el límite de abajo (sin tapar pie, nombre ni precio) y 100 lo sube hasta detrás de la etiqueta. La sombra se mueve con él. */
    const al = Math.max(-100, Math.min(100, +p.alto || 0)) / 100, sube = Math.max(0, ph - 14 - h) + ph * .2, PISO = base + 5 - (al > 0 ? al * sube : al * g.baja), tomas = sitio.map(([img, x, esc, atras]) => { const q = img.recortada || img.vector ? huella(img) : { x0: 0, x1: 1, vacio: 0, sil: huella(img).sil }, hh = h * esc, ww = hh * img.width / img.height; return { img, x, y: PISO + atras, hh, ww, q, baja: hh * q.vacio, cx: ((q.x0 + q.x1) / 2 - .5) * ww, an: (q.x1 - q.x0) * ww }; });
    c.save(); c.imageSmoothingQuality = 'high';
    for (const t of tomas) for (const [al, incl, alto] of [[.20, -.46, .20], [.20, -.36, .15], [.16, -.28, .10]]) {                     // sombra proyectada: se tiende hacia atrás sobre el suelo
      c.save(); c.globalAlpha = al; c.translate(t.x, t.y); c.transform(1, 0, incl, alto, 0, 0); c.drawImage(t.q.sil, -t.ww / 2, -t.hh + t.baja, t.ww, t.hh); c.restore();
    }
    c.restore();
    for (const t of tomas) {
      c.save(); c.translate(t.x, t.y);
      for (const [ex, ey, al, sx, sy] of [[.84, 18, .40, 4, 2.5], [.64, 10, .62, 2, 1.8], [.545, 4.6, .95, 0, .8]]) {       // elipses de contacto: ambiente, media y línea de apoyo
        const u = Math.max(8, t.an * ex); c.save(); c.translate(t.cx + sx, sy); c.scale(u, ey); c.fillStyle = radial(c, 0, 0, 0, 1, [0, `rgba(0,0,0,${al})`], [.6, `rgba(0,0,0,${al * .72})`], [.85, `rgba(0,0,0,${al * .22})`], [1, 'rgba(0,0,0,0)']); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
      }
      const dibuja = () => c.drawImage(t.img, -t.ww / 2, -t.hh + t.baja, t.ww, t.hh);
      c.imageSmoothingQuality = 'high';
      if (!t.img.recortada && !t.img.vector) { sombra(c, 'rgba(0,0,0,.42)', 16, 6, 8); c.fillStyle = '#fff'; redondo(c, -t.ww / 2 - 5, -t.hh - 5, t.ww + 10, t.hh + 10, 7); c.fill(); sinSombra(c); dibuja(); }
      else { sombra(c, 'rgba(0,0,0,.34)', 20, 8, 7); dibuja(); sombra(c, 'rgba(0,0,0,.46)', 5, 2, 1.5); dibuja(); sinSombra(c); }
      c.restore();
    }
  }
  function faltaFoto(c, p, g) {
    const w = Math.min(g.pw - 20, 190), h = Math.min(g.ph - 20, 150), x = g.px - w / 2, y = g.base - h;
    c.save(); c.fillStyle = 'rgba(255,255,255,.94)'; sombra(c, 'rgba(0,0,0,.3)', 8, 0, 3); redondo(c, x, y, w, h, 10); c.fill(); sinSombra(c);
    c.strokeStyle = '#D90429'; c.lineWidth = 2; c.setLineDash([7, 5]); redondo(c, x + 5, y + 5, w - 10, h - 10, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#D90429'; c.textAlign = 'center'; fuente(c, F.precio, 21); c.fillText('FALTA LA FOTO', g.px, y + h / 2 + 2);
    c.fillStyle = '#111'; fuente(c, F.chica, 12); c.fillText(p.codigo ? 'Código ' + p.codigo : 'Sin código', g.px, y + h / 2 + 22); c.restore();
  }

  // ---------------------------------------------------------------- etiquetas superiores
  function dosLineas(c, t, f) { const p = partir(c, t, f, 2); return p ? p.l : [t]; }
  const mejores = (c, t, f, w, h) => ajustar(c, t, f, w, h, 200, 2, .98).l;
  /* Autoadhesivo: sombra dura, borde blanco, filete de color, cara con degradado y reflejo. via() traza la forma. */
  function adhesivo(c, via, P, b, g = 1) {
    c.save(); c.lineJoin = 'round';
    c.save(); c.translate(3.4 * g, 4.6 * g); sombra(c, 'rgba(0,0,0,.5)', 9, 2, 5); c.fillStyle = c.strokeStyle = 'rgba(0,0,0,.62)'; c.lineWidth = 9 * g; via(); c.stroke(); sinSombra(c); via(); c.fill(); c.restore();
    c.strokeStyle = P.borde; c.lineWidth = 9 * g; via(); c.stroke(); c.strokeStyle = P.filete; c.lineWidth = 4.4 * g; via(); c.stroke();
    c.fillStyle = lineal(c, 0, -b, 0, b, ...P.cara); via(); c.fill();
    c.save(); via(); c.clip(); c.fillStyle = lineal(c, 0, -b, 0, b * .1, 'rgba(255,255,255,.26)', 'rgba(255,255,255,.05)'); c.beginPath(); c.ellipse(0, -b * 1.02, 400, b * .98, 0, 0, TAU); c.fill();
    c.fillStyle = lineal(c, 0, b * .35, 0, b, 'rgba(0,0,0,0)', 'rgba(0,0,0,.22)'); c.fillRect(-400, 0, 800, b * 1.3); c.restore(); c.restore();
  }
  /* Letra de etiqueta: volumen duro, contorno, degradado y brillo en la mitad superior. y = línea base. */
  function rotulo(c, s, x, y, f, t, P, estira = 1) {
    const k = alto(c, f) * t; c.save(); c.translate(x, y); c.scale(estira, 1); fuente(c, f, t); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const g = Math.max(2.6, t * .15), d = Math.max(1.8, t * .085); c.strokeStyle = P.linea; c.lineWidth = g; for (let q = d; q > 0; q -= .6) c.strokeText(s, q * .75, q); c.strokeText(s, 0, 0);
    c.fillStyle = lineal(c, 0, -k, 0, 0, ...P.tinta); c.fillText(s, 0, 0);
    c.fillStyle = lineal(c, 0, -k, 0, 0, [0, 'rgba(255,255,255,.30)'], [.44, 'rgba(255,255,255,.10)'], [.45, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']); c.fillText(s, 0, 0); c.restore();
  }
  function lineas(c, l, f, an, al, P, tope = 60, llena = .8) {
    const q = alto(c, f), hh = al / l.length;
    l.forEach((s, i) => { const t = Math.min(hh * llena / q, tope, an / ancho(c, s, f, 1)); rotulo(c, s, 0, (i - (l.length - 1) / 2) * hh + q * t / 2, f, t, P); });
  }
  /* "PRECIO MAYORISTA", "OFERTA NAVIDEÑA": la primera palabra va chica entre estrellas y la segunda manda. */
  function dosNiveles(c, texto, an, al, P) {
    const m = /^(PRECIO|OFERTA|OFERTAS|FIESTAS)\s+(\S+)$/.exec(texto); if (!m) return false;
    const q = alto(c, F.precio), t1 = al * .235 / q, t2 = Math.min(al * .56 / q, an / ancho(c, m[2], F.precio, 1)), alto2 = q * t2, y0 = -(al * .235 + al * .11 + alto2) / 2 + al * .235, w1 = ancho(c, m[1], F.precio, t1) / 2;
    rotulo(c, m[1], 0, y0, F.precio, t1, { ...P, tinta: [P.tinta[0], P.tinta[0], P.tinta[1]] });
    c.fillStyle = P.tinta[1]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (w1 + 16 + i * 14 < an / 2) { estrella(c, s * (w1 + 13 + i * 13), y0 - al * .117, al * .085, al * .036, 5, -Math.PI / 2); c.fill(); }
    rotulo(c, m[2], 0, y0 + al * .11 + alto2, F.precio, t2, P); return true;
  }
  const FORMAS = {
    chapa(c, w, h, texto, T) {                            // estallido troquelado
      c.rotate(-.045); const a = w * .45, b = h * .40, P = T.placa, n = 30;
      const via = () => { c.beginPath(); for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * TAU, r = i % 2 ? 1 : .93; c.lineTo(a * r * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), .62), b * r * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), .62)); } c.closePath(); };
      adhesivo(c, via, P, b, .85); c.strokeStyle = rgba(P.filete, .8); c.lineWidth = 1.2; redondo(c, -a + 13, -b + 9, 2 * a - 26, 2 * b - 18, 6); c.stroke();
      lineas(c, mejores(c, texto, F.precio, 2 * a - 46, 2 * b - 24), F.precio, 2 * a - 42, 2 * b - 20, P, 46);
    },
    cinta(c, w, h, texto, T) {                            // cinta plegada
      const a = w * .405, b = h * .34, P = T.placa;
      for (const s of [-1, 1]) {
        c.fillStyle = lineal(c, 0, -b, 0, b + 14, P.cara[1], P.cara[2]); poli(c, [[s * (a - 16), -b + 13], [s * (a + 17), -b + 13], [s * (a + 9), 13], [s * (a + 17), b + 13], [s * (a - 16), b + 13]]); sombra(c, 'rgba(0,0,0,.5)', 8, 2, 5); c.fill(); sinSombra(c);
        c.strokeStyle = P.borde; c.lineWidth = 1.6; c.stroke(); c.fillStyle = 'rgba(0,0,0,.6)'; poli(c, [[s * a, b], [s * (a - 16), b], [s * (a - 16), b + 13]]); c.fill();
      }
      adhesivo(c, () => redondo(c, -a, -b, 2 * a, 2 * b, 3), P, b, .8); c.strokeStyle = rgba(P.linea, .5); c.lineWidth = 1; c.strokeRect(-a + 6, -b + 6, 2 * a - 12, 2 * b - 12);
      dosNiveles(c, texto, 2 * a - 34, 2 * b - 8, P) || lineas(c, mejores(c, texto, F.precio, 2 * a - 30, 2 * b - 20), F.precio, 2 * a - 28, 2 * b - 15, P, 44, .84);
    },
    globo(c, w, h, texto, T) {
      c.rotate(-.045); const a = w * .45, b = h * .37, P = T.placa, r = b * .62;
      const via = () => { c.beginPath(); c.moveTo(-a + r, -b); c.lineTo(a - r, -b); c.arcTo(a, -b, a, -b + r, r); c.lineTo(a, b - r); c.arcTo(a, b, a - r, b, r); c.lineTo(-a * .12, b); c.lineTo(-a * .42, b + 13); c.lineTo(-a * .40, b); c.lineTo(-a + r, b); c.arcTo(-a, b, -a, b - r, r); c.lineTo(-a, -b + r); c.arcTo(-a, -b, -a + r, -b, r); c.closePath(); };
      adhesivo(c, via, P, b, .9); lineas(c, mejores(c, texto, F.cursiva, 2 * a - 40, 2 * b - 18), F.cursiva, 2 * a - 32, 2 * b - 14, P, 44, .82);
    },
    flecha(c, w, h, texto, T) {                           // letrero de flecha con ampolletas
      c.rotate(-.06); const P = T.placa;
      const flecha = d => { const i = -w * .46 + d, k = w * .23 + d * .3, p = w * .48 - d * 1.35, a = h * .39 - d, b = h * .52 - d * 1.5; return [[i, -a], [k, -a], [k, -b], [p, 0], [k, b], [k, a], [i, a]]; };
      const via = (d, r) => { const v = flecha(d); c.beginPath(); c.moveTo((v[6][0] + v[0][0]) / 2, 0); for (let i = 0; i < 7; i++) c.arcTo(...v[i], ...v[(i + 1) % 7], r); c.closePath(); };
      adhesivo(c, () => via(0, 7), P, h / 2, .85);
      c.fillStyle = radial(c, 0, 0, 0, w * .5, mezcla(P.cara[2], P.cara[1], .5), mezcla(P.cara[2], '#000000', .35)); via(6, 5); c.fill();
      c.lineWidth = 3; c.strokeStyle = P.filete; sombra(c, P.filete, 8); via(6, 5); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = '#FFFCE0'; via(6, 5); c.stroke(); sinSombra(c);
      const v = flecha(11), L = v.map((q, i) => Math.hypot(v[(i + 1) % 7][0] - q[0], v[(i + 1) % 7][1] - q[1])), S0 = L.reduce((a, b) => a + b), n = Math.round(S0 / 17);
      for (let i = 0; i < n; i++) {
        let d = (i + .5) * S0 / n, k = 0; while (d > L[k]) d -= L[k++];
        const q = v[k], z = v[(k + 1) % 7], r = d / L[k], x = q[0] + (z[0] - q[0]) * r, y = q[1] + (z[1] - q[1]) * r;
        sombra(c, P.filete, 7); c.fillStyle = radial(c, x - .5, y - .5, 0, 2.6, '#FFFFFF', '#FFE98A', P.filete); c.beginPath(); c.arc(x, y, 2.3, 0, TAU); c.fill();
      }
      sinSombra(c); const l = dosLineas(c, texto, F.cursiva), hh = (h * .80 - 30) / l.length, k = alto(c, F.cursiva);
      l.forEach((s, i) => { const an = w * (i ? .76 : .64), t = Math.min(hh * .9 / k, an / ancho(c, s, F.cursiva, 1)), e = Math.min(1.5, an / ancho(c, s, F.cursiva, t)); rotulo(c, s, -w * .455 + 17 + ancho(c, s, F.cursiva, t) * e / 2, (i - (l.length - 1) / 2) * hh + k * t / 2, F.cursiva, t, i ? P : { ...P, tinta: ['#FFFFFF', '#FFFFFF', '#FFE3E6'] }, e); });
    },
    neon(c, w, h, texto, T) {
      const a = w * .45, b = h * .36, k = 13, N = T.acento, B = mezcla(N, '#FFFFFF', .82), via = d => poli(c, [[-a + k, -b + d], [a - d, -b + d], [a - d, b - k], [a - k, b - d], [-a + d, b - d], [-a + d, -b + k]]);
      c.save(); c.translate(3, 5); sombra(c, 'rgba(0,0,0,.7)', 12, 2, 5); c.fillStyle = 'rgba(0,0,0,.7)'; via(-3); c.fill(); c.restore();
      c.fillStyle = lineal(c, 0, -b, 0, b, mezcla(T.profundo, '#FFFFFF', .16), T.profundo, '#000000'); via(-3); c.fill(); c.strokeStyle = mezcla(N, '#000000', .55); c.lineWidth = 1.4; via(-3); c.stroke();
      sombra(c, N, 18); c.strokeStyle = N; c.lineWidth = 4; via(4); c.stroke(); via(4); c.stroke(); sombra(c, N, 4); c.strokeStyle = B; c.lineWidth = 1.5; via(4); c.stroke(); sinSombra(c);
      c.fillStyle = lineal(c, 0, -b, 0, 0, 'rgba(255,255,255,.20)', 'rgba(255,255,255,.02)'); poli(c, [[-a + k + 6, -b + 8], [a - 9, -b + 8], [a - 9, -b * .35], [-a + 9, b * .1], [-a + 9, -b + k + 5]]); c.fill();
      const l = mejores(c, texto, F.precio, 2 * a - 30, 2 * b - 22), q = alto(c, F.precio), hh = (2 * b - 20) / l.length;
      l.forEach((s, i) => { const t = Math.min(hh * .84 / q, 38, (2 * a - 30) / ancho(c, s, F.precio, 1)), y = (i - (l.length - 1) / 2) * hh + q * t / 2, tono = i || l.length < 2 ? N : '#FFFFFF'; fuente(c, F.precio, t); c.textAlign = 'center';
        sombra(c, tono, 11); c.fillStyle = tono; c.fillText(s, 0, y); sinSombra(c); c.lineJoin = 'round'; c.strokeStyle = mezcla(T.profundo, '#000000', .4); c.lineWidth = t * .09; c.strokeText(s, 0, y); c.fillStyle = lineal(c, 0, y - q * t, 0, y, '#FFFFFF', mezcla(tono, '#FFFFFF', .35), tono); c.fillText(s, 0, y); });
    },
    peligro(c, w, h, texto, T) {
      c.rotate(-.055); const a = w * .455, b = h * .37, P = T.placa, via = () => redondo(c, -a, -b, 2 * a, 2 * b, 6);
      adhesivo(c, via, P, b, .85); c.save(); via(); c.clip();
      for (const y of [-b, b - 11]) { c.fillStyle = '#FFFFFF'; c.fillRect(-a, y, 2 * a, 11); c.fillStyle = P.cara[2]; for (let x = -a - 20; x < a; x += 20) { poli(c, [[x, y + 11], [x + 10, y + 11], [x + 21, y], [x + 11, y]]); c.fill(); } c.fillStyle = lineal(c, 0, y, 0, y + 11, 'rgba(255,255,255,.35)', 'rgba(0,0,0,.25)'); c.fillRect(-a, y, 2 * a, 11); }
      c.restore(); lineas(c, mejores(c, texto, F.precio, 2 * a - 24, 2 * b - 32), F.precio, 2 * a - 24, 2 * b - 29, P, 60, .9);
    },
    tabla(c, w, h, texto, T) {                            // tabla de feria
      c.rotate(-.04); const a = w * .445, b = h * .37, [m0, m1, m2, m3] = Campanas.METALES.madera, P = { cara: [m0, m1, m2], borde: '#FFFFFF', filete: m3 }, via = () => redondo(c, -a, -b, 2 * a, 2 * b, 9);
      adhesivo(c, via, P, b, .85); c.save(); via(); c.clip(); c.strokeStyle = 'rgba(90,50,10,.34)'; const r = azar(5);
      for (let i = 0; i < 12; i++) { const y = -b + 4 + i * (2 * b - 6) / 12; c.lineWidth = .6 + r() * .8; c.beginPath(); c.moveTo(-a, y); c.bezierCurveTo(-a / 2, y + r() * 7 - 3, a / 3, y - r() * 7 + 3, a, y + r() * 4 - 2); c.stroke(); } c.restore();
      for (const s of [-1, 1]) for (const y of [-1, 1]) { c.fillStyle = radial(c, s * (a - 9) - .8, y * (b - 9) - .8, 0, 3, '#FFFFFF', '#8B8F96', '#33363B'); c.beginPath(); c.arc(s * (a - 9), y * (b - 9), 2.6, 0, TAU); c.fill(); }
      lineas(c, mejores(c, texto, F.cursiva, 2 * a - 34, 2 * b - 18), F.cursiva, 2 * a - 34, 2 * b - 14, { tinta: ['#23913F', '#0B5A25', '#052E12'], linea: '#FFF8E4' }, 60, .84);
    },
    medallon(c, w, h, texto, T) {
      const a = w * .445, b = h * .43, O = Campanas.METALES.oro, forma = k => { const n = 22; c.beginPath(); for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8) * TAU, r = 1 + .045 * Math.cos(t * n); c.lineTo(a * k * r * Math.cos(t), b * k * r * Math.sin(t)); } c.closePath(); };
      adhesivo(c, () => forma(.99), { cara: [O[0], O[1], O[2]], borde: O[0], filete: O[3] }, b, .55);
      c.fillStyle = radial(c, 0, -b * .3, 0, a, T.fondo[0], T.fondo[1], T.fondo[2]); forma(.88); c.fill(); c.strokeStyle = O[0]; c.lineWidth = 1.2; forma(.82); c.stroke();
      const l = dosLineas(c, texto, F.precio), q = alto(c, F.precio), hh = b * 1.36 / l.length;
      l.forEach((s, i) => { const t = Math.min(hh * .84 / q, a * (l.length > 1 ? 1.3 : 1.5) / ancho(c, s, F.precio, 1)); rotulo(c, s, 0, (i - (l.length - 1) / 2) * hh + q * t / 2, F.precio, t, { linea: T.profundo, tinta: i ? [O[0], T.acento, O[1]] : ['#FFFFFF', '#FFFFFF', '#FFE9C9'] }); });
    }
  };

  // ---------------------------------------------------------------- logo
  const calcos = new WeakMap();
  function calco(logo) {                       // silueta blanca tipo autoadhesivo troquelado
    if (calcos.has(logo)) return calcos.get(logo);
    const w = Math.min(1000, logo.width), k = w / logo.width, h = Math.round(logo.height * k), m = Math.round(w * .043), a = document.createElement('canvas');
    a.width = w + m * 2; a.height = h + m * 2; const x = a.getContext('2d');
    for (let r = m - 2, n = 220; r > 0; r -= m / 4, n = 60) for (let i = 0; i < n; i++) x.drawImage(logo, m + r * Math.cos(i * TAU / n), m + r * Math.sin(i * TAU / n), w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, a.width, a.height);
    const o = { img: a, m: m / w }; calcos.set(logo, o); return o;
  }
  function logotipo(c, tema, logo, x, y, w, h, o) {
    if (!logo) { const r = ajustar(c, String(window.NEGOCIO || 'Tu negocio').toUpperCase(), F.nombre, w, h, 22, 2); r.l.forEach((s, i) => plano(c, o, s, x + w / 2, y + h / 2 + (i - (r.l.length - 1) / 2) * r.t * 1.1 + r.t * .35, F.nombre, r.t, TEMAS[tema].texto, 'center')); return; }
    const borde = .043, e = Math.min(w / (logo.width * (1 + 2 * borde)), h / (logo.height + 2 * borde * logo.width)), lw = logo.width * e, lh = logo.height * e, lx = x + (w - lw) / 2, ly = y + (h - lh) / 2;
    const k = calco(logo), m = k.m * lw;
    sombra(c, 'rgba(0,0,0,.35)', 7, 0, 3); c.drawImage(k.img, lx - m, ly - m, lw + 2 * m, lh + 2 * m); sinSombra(c);
    c.imageSmoothingQuality = 'high'; c.drawImage(logo, lx, ly, lw, lh);
  }

  // ---------------------------------------------------------------- precio
  function letras3D(c, piezas, k, e, giroLuz) {
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const cada = fn => piezas.forEach(q => { fuente(c, F.precio, q.t); fn(q); });
    const B = Math.min(k * .088, 8.6), B2 = Math.min(k * .165, 15.5), D = Math.min(Math.max(3.2, k * .085), 8);           // borde, filete exterior y volumen
    if (e.luz) { sombra(c, e.luz, 22); c.fillStyle = e.luz; cada(q => { c.fillText(q.s, q.x, q.y); c.fillText(q.s, q.x, q.y); }); sinSombra(c); }
    c.lineWidth = B2; c.strokeStyle = e.canto; sombra(c, 'rgba(0,0,0,.55)', 13, D * .9, D * 1.5);
    for (let d = D; d > 0; d -= Math.max(.7, 1 / S)) { cada(q => c.strokeText(q.s, q.x + d * .75, q.y + d)); sinSombra(c); }       // sombra dura tipo autoadhesivo
    c.strokeStyle = e.filete; cada(q => c.strokeText(q.s, q.x, q.y)); c.strokeStyle = e.borde; c.lineWidth = B; cada(q => c.strokeText(q.s, q.x, q.y));
    cada(q => {
      const a = alto(c, F.precio) * q.t, y0 = q.y - a, V = (...p) => lineal(c, 0, y0, 0, q.y, ...p);
      c.fillStyle = V(...e.cara); c.fillText(q.s, q.x, q.y);
      c.fillStyle = V([0, 'rgba(255,255,255,.20)'], [.43, 'rgba(255,255,255,.07)'], [.44, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']); c.fillText(q.s, q.x, q.y);     // reflejo
      c.fillStyle = V([0, 'rgba(0,0,0,0)'], [.72, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.07)']); c.fillText(q.s, q.x, q.y);
      c.strokeStyle = V([0, 'rgba(255,255,255,.95)'], [.35, 'rgba(255,255,255,.25)'], [.6, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']); c.lineWidth = Math.max(.6, a * .013); c.strokeText(q.s, q.x, q.y);   // canto iluminado
    });
  }
  /* Estallido con borde doble, volumen y brillo: cantidad (2 X) y ahorro. */
  function estallido(c, x, y, r, n, [cara, tinta]) {
    const claro = parseInt(cara.slice(1, 3), 16) * .3 + parseInt(cara.slice(3, 5), 16) * .59 + parseInt(cara.slice(5, 7), 16) * .11 > 140, via = q => estrella(c, x, y, r * q, r * q * .87, n, .1);
    c.save(); c.lineJoin = 'round'; sombra(c, 'rgba(0,0,0,.5)', 9, 2, 5); c.fillStyle = 'rgba(0,0,0,.7)'; c.translate(2.2, 3.2); via(1.02); c.fill(); sinSombra(c); c.translate(-2.2, -3.2);
    c.fillStyle = tinta; via(1.03); c.fill(); c.fillStyle = claro ? tinta : '#FFFFFF'; via(.985); c.fill();
    c.fillStyle = lineal(c, 0, y - r, 0, y + r, mezcla(cara, '#FFFFFF', claro ? .5 : .28), cara, mezcla(cara, '#000000', claro ? .09 : .25)); via(.93); c.fill();
    c.save(); via(.93); c.clip(); c.fillStyle = lineal(c, 0, y - r, 0, y, `rgba(255,255,255,${claro ? .6 : .32})`, 'rgba(255,255,255,.03)'); c.beginPath(); c.ellipse(x, y - r * .72, r * 1.2, r * .74, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = tinta; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r * .76, 0, TAU); c.stroke(); c.restore();
  }
  /* Píldora del formato y barra del precio por kilo: el color bajo el texto se mantiene pleno para que se lea. */
  function etiqueta(c, x, y, w, h, r, [cara, tinta]) {
    sombra(c, 'rgba(0,0,0,.42)', 5, 1.5, 3); c.fillStyle = cara; redondo(c, x, y, w, h, r); c.fill(); sinSombra(c);
    c.fillStyle = lineal(c, 0, y, 0, y + h, [0, 'rgba(255,255,255,.30)'], [.5, 'rgba(255,255,255,.04)'], [1, 'rgba(0,0,0,.12)']); redondo(c, x, y, w, h, r); c.fill();
    c.strokeStyle = rgba(tinta, .55); c.lineWidth = .9; redondo(c, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2)); c.stroke();
  }
  /* tope: altura máxima de los números. Con solo = true mide sin dibujar. */
  function bloquePrecio(c, tema, p, x, y, w, h, o, tope = 999, solo = false) {
    const T = TEMAS[tema], K = alto(c, F.precio), pr = leerPrecio(p.precio), ah = ahorro(p);
    const um = o.ppum === 'no' ? {} : ppum(p), legal = o.ppum !== 'chico';
    if (ah) {                                             // precio normal tachado
      if (!solo) { const s = 'Normal ' + ah.normal + (pr.cant ? ' c/u' : ''), t = 15, sw = ancho(c, s, F.chica, t), sx = x + (w - sw) / 2;
      plano(c, o, s, sx, y + 12, F.chica, t, T.normal);
      const q = ancho(c, 'Normal ', F.chica, t); (o.trazos ? o.trazos : (o.trazos = [])).push([sx + q - 1, y + 7.4, sw - q + 2, 1.5, T.precio.cara[1] === T.normal ? '#FFFFFF' : tema === 'OFERTA' ? '#D90429' : T.normal]); }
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
      const r = ajustar(c, pr.libre || ' ', F.precio, w - 14, hP, Math.min(200, tope / K), 2, 1.12); cp = r.t * K; if (solo) { c.restore(); return cp; }
      const total = cp + (r.l.length - 1) * r.t * 1.12;
      letras3D(c, r.l.map((s, i) => ({ s, t: r.t, x: x + (w - ancho(c, s, F.precio, r.t)) / 2, y: yP + (hP - total) / 2 + cp + i * r.t * 1.12 })), cp, e);
    } else {
      const ant = pr.antes ? 17 : 0; hP -= ant; yP += ant;
      const uM = ancho(c, pr.monto, F.precio, 1) / K, uS = ancho(c, '$', F.precio, .52) / K, uC = pr.cant ? .98 : 0;
      const post = pr.despues ? ancho(c, pr.despues, F.precio, .26) / K + .06 : 0;
      const unidad = uC + (uC ? .13 : 0) + uS + .05 + uM + post + .14;
      cp = Math.min(hP, w / unidad, tope); if (solo) { c.restore(); return cp; }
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
        const [ix, iy, r] = insignia; estallido(c, ix, iy, r * 1.06, 18, T.cant);
        const s = pr.cant + ' X', tt = Math.min(r * .95 / K, r * 1.26 / ancho(c, s, F.precio, 1)); fuente(c, F.precio, tt); c.fillStyle = T.cant[1]; c.textAlign = 'center'; c.fillText(s, ix, iy + K * tt / 2);
      }
    }
    c.restore();
    let fin = null;
    if (um.texto) {                                       // precio por kilo o litro
      if (legal) capUM = Math.max(Math.min(capUM, (h - cp - aire - 14)), cp * .5);
      const t = capUM / K, aw = ancho(c, um.texto, F.precio, t), bw = Math.min(w, aw + 26), by = y + h - capUM - 12;
      c.save(); etiqueta(c, x + (w - bw) / 2, by, bw, capUM + 12, 6, T.barra); c.restore();
      plano(c, o, um.texto, x + w / 2, by + 6 + capUM, F.precio, t, T.barra[1], 'center'); fin = capUM;
    }
    return { capPrecio: cp, capPPUM: fin };
  }
  function insigniaAhorro(c, tema, p, x, y, r) {
    const a = ahorro(p); if (!a || a.pct < 3) return; const T = TEMAS[tema], K = alto(c, F.precio);
    c.save(); c.translate(x, y); c.rotate(.14); estallido(c, 0, 0, r, 20, T.ahorro);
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
    const mar = o.margen || 0, z = Math.min(1 - 2 * mar / W, 1 - 2 * mar / H), dx = W * (1 - z) / 2, dy = H * (1 - z) / 2;      // margen de seguridad: el fondo sangra hasta el corte y el contenido se recoge
    S = o.s; o.trazos = null;
    c.save(); c.setTransform(S, 0, 0, S, (o.x || 0) * S, (o.y || 0) * S); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const M = 18, pie = 24, legal = vigencia(p), cod = p.codigo ? 'Cód. ' + p.codigo : '';
    let g, sello, logo, col, medidas;
    /* v va de 0 a 1: cuánto espacio le ceden la foto y el precio al nombre. */
    const reparto = (v, u = 0) => {      // u: de 0 a 1, cuánto espacio toma el precio cuando se agranda a mano
      if (!vertical) {
        const L = W * .435, baja = 7 * Math.max(v > .4 ? 1 : 0, u);      // al ensancharse, el nombre baja para no tocar la etiqueta
        sello = [M - 2, 12, L - M + 4, 96];
        const X0 = L + 14, A0 = W - M - X0, q = p.qr ? 54 : 0, X = X0 - W * Math.max(.1 * v, .17 * u), A = W - M - X, mas = 50 * v - (14 + 30 * v) * u;
        g = { px: M + (X - 14 - M) / 2, pw: X - 14 - M, base: H - pie - 36, ph: H - pie - 36 - 112, baja: 13 };
        logo = [X0, 10, A0 - (q ? q + 10 : 0), 92]; col = { x: X, w: A, nombre: [108 + baja, 60 + mas - baja], pildora: 174 + mas, precio: [203 + mas, H - pie - 9 - 203 - mas], qr: [W - M - q, 14, q] };
      } else {
        const corto = H / W < 1.45, alt = Math.min(H * .165, 100), bajo = (corto ? H * .345 : 176) * (1 + .3 * u), y0 = H - pie - bajo;
        sello = [M - 4, 12, W * .56, alt]; logo = [W * .6, 10, W * .4 - M, alt];
        if (corto) {
          const m = W * (.56 - .13 * v), a = y0 - 14 - (alt + 22);
          g = { px: M + (m - M) / 2, pw: m - M, base: y0 - 38, ph: y0 - 38 - alt - 22, baja: 14 };
          col = { x: M, w: W - 2 * M, nx: m + 8, nw: W - M - m - 8, nombre: [alt + 26, a - 44], pildora: y0 - 44, precio: [y0, bajo - 9], qr: [W - M - 54, alt + 20, p.qr ? 50 : 0] };
          if (p.qr) col.nombre = [alt + 78, a - 104];
        } else {
          const mas = 80 * v;
          g = { px: W / 2, pw: W - 2 * M, base: y0 - 132 - mas, ph: y0 - 132 - alt - 34 - mas, baja: 17 };
          col = { x: M, w: W - 2 * M, nombre: [y0 - 94 - mas, 56 + mas], pildora: y0 - 32, precio: [y0, bajo - 9], qr: [W - M - 52, alt + 26, 52] };
        }
      }
    };
    /* Nombre: si queda chico toma espacio de a poco. Con el tamaño elegido a mano puede tomar más y, al final, usar letra angosta. */
    const pct = Math.max(60, Math.min(200, +p.letra || 100)) / 100, NOM = (p.producto || 'Nombre del producto').toUpperCase();
    let fn = F.nombre;
    const cabe = (v, f, max) => { reparto(v); return ajustar(c, NOM, f, col.nw || col.w, col.nombre[1], max, col.nx ? 5 : vertical ? 4 : 3); };
    const busca = (meta, max, pasos, fs) => { let r = null; for (const f of fs) for (const v of pasos) { const n = cabe(v, f, max); if (!r || n.t > r.n.t * 1.01) r = { n, v, f }; if (n.t >= meta) return r; } return r; };
    const auto = vertical ? [0, .2, .4, .6] : [0, .2, .35];
    let el = busca(32, 38, auto, [F.nombre]);
    if (el.n.t < 26) { const b = busca(28, 28, auto, [F.chica]); if (b.n.t > el.n.t * 1.1) el = b; }
    const autoT = el.n.t, autoV = el.v;
    if (pct < 1) { const t = el.n.t * pct; el = busca(t, t, [0, el.v], [el.f]); }
    else if (pct > 1) { const t = el.n.t * pct; el = busca(t * .99, t, [el.v, .6, .8, 1].filter((v, i) => !i || v > el.v), [F.nombre, F.chica]); }
    reparto(el.v); fn = el.f; let nom = el.n;
    /* Precio: el tamaño elegido se mide contra el automático. Si no cabe, le pide espacio a la foto y al nombre. */
    const pctP = Math.max(50, Math.min(200, +p.numeros || 100)) / 100, mideP = max => bloquePrecio(c, tema, p, col.x, col.precio[0], col.w, col.precio[1], o, max, true);
    let topeP = 999, logroP = 1;
    if (pctP !== 1) {
      reparto(autoV); const antes = mideP(999); reparto(el.v); const ya = mideP(999); topeP = antes * pctP;      // siempre contra el tamaño automático, aunque la letra esté agrandada
      if (pctP > 1) { let mejor = [Math.min(ya, topeP), 0]; for (const u of [0, .2, .4, .6, .8, 1]) { reparto(el.v, u); const t = mideP(topeP); if (t > mejor[0] * 1.01) mejor = [t, u]; if (t >= topeP * .99) break; } reparto(el.v, mejor[1]); logroP = mejor[0] / antes;
        const cabeN = f => ajustar(c, NOM, f, col.nw || col.w, col.nombre[1], el.n.t, col.nx ? 5 : vertical ? 4 : 3); nom = cabeN(fn); if (nom.t < el.n.t * .9 && fn !== F.chica) { const b = cabeN(F.chica); if (b.t > nom.t * 1.1) { nom = b; fn = F.chica; } } }
    }
    const base0 = g.base; g.base += 14; g.ph += 14; g.py = g.base - g.ph * .5;          // sin tarima, el producto baja hasta el suelo
    const nx = col.nx || col.x, nw = col.nw || col.w;
    fondo(c, W, H, { px: dx + g.px * z, py: dy + g.py * z, base: dy + g.base * z, pw: g.pw * z, ph: g.ph * z, movido: +p.alto > 0 }, T, o.vec, [dx + nx * z, dy + col.nombre[0] * z, nw * z, (H - pie - col.nombre[0]) * z]);
    if (mar) { c.translate(dx, dy); c.scale(z, z); S = o.s * z; }
    productos(c, T, o.fotos, p, g);
    c.save(); c.translate(sello[0] + sello[2] / 2, sello[1] + sello[3] / 2);
    c.textBaseline = 'alphabetic'; const st = (p.sello || T.sello).toUpperCase().trim() || T.sello; (FORMAS[T.forma] || FORMAS.chapa)(c, sello[2], sello[3], st, T); c.restore();
    logotipo(c, tema, o.logo, ...logo, o);
    const chico = col.nx || !vertical;
    const cede = chico && pctP > 1; insigniaAhorro(c, tema, p, chico ? g.px + g.pw / 2 - (cede ? 30 : 24) : W - M - 40, chico ? g.base - g.ph + 24 : base0 - 20, cede ? 27 : chico ? 32 : 40);
    // nombre
    const kn = alto(c, fn), tot = kn * nom.t + (nom.l.length - 1) * nom.t * 1.04;
    nom.l.forEach((s, i) => plano(c, o, s, nx + nw / 2, col.nombre[0] + (col.nombre[1] - tot) / 2 + kn * nom.t + i * nom.t * 1.04, fn, nom.t, T.texto, 'center'));
    // formato
    if (p.formato) {
      const s = p.formato.trim(), t = Math.min(17, (nw - 26) / ancho(c, s, F.chica, 1)), aw = ancho(c, s, F.chica, t) + 26;
      c.save(); etiqueta(c, nx + (nw - aw) / 2, col.pildora, aw, 23, 11.5, T.pildora); c.restore();
      plano(c, o, s, nx + nw / 2, col.pildora + 11.5 + t * alto(c, F.chica) / 2, F.chica, t, T.pildora[1], 'center');
    }
    medidas = bloquePrecio(c, tema, p, col.x, col.precio[0], col.w, col.precio[1], o, topeP);
    if (p.qr) codigoQR(c, o, p.qr, ...col.qr);
    // pie: vigencia, stock y código
    c.fillStyle = T.pie[0]; c.fillRect(-dx / z, H - pie, W / z, pie + dy / z + 1); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-dx / z, H - pie, W / z, .9);
    const tc = 9.5, cw = cod ? ancho(c, cod, F.chica, tc) : 0;
    if (cod) plano(c, o, cod, W - M, H - pie + 13.6, F.chica, tc, T.pie[1], 'right');
    if (legal) plano(c, o, legal, M, H - pie + 13.6, F.chica, Math.min(11, (W - 2 * M - cw - 14) / ancho(c, legal, F.chica, 1)), T.pie[1]);
    if (!o.textos) (o.trazos || []).forEach(r => { c.fillStyle = r[4]; c.fillRect(r[0], r[1], r[2] + .04, r[3] + .04); });
    c.restore();
    if (mar && o.textos) { o.textos.forEach(t => { t.x = dx + t.x * z; t.y = dy + t.y * z; t.t *= z; }); (o.trazos || []).forEach(r => { r[0] = dx + r[0] * z; r[1] = dy + r[1] * z; r[2] *= z; r[3] *= z; }); }
    return { ...medidas, nombre: nom.t, escala: z, llenoN: pct > 1 && el.n.t < autoT * pct * .97, llenoP: pctP > 1 && logroP < pctP * .97 };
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
  async function fuentes(ruta = '/carteles/fuentes/') {
    const l = { Anton: 'anton', Montserrat: 'montserrat', MontserratIt: 'montserrat-it', RobotoC: 'roboto' };
    const bin = {};
    await Promise.all(Object.entries(l).map(async ([n, a]) => {
      const r = await fetch(ruta + a + '.ttf'); if (!r.ok) throw new Error('No cargó la fuente ' + n);
      bin[n] = await r.arrayBuffer(); const f = new FontFace(n, bin[n].slice(0)); await f.load(); document.fonts.add(f);
    }));
    return bin;
  }
  /* Guías de corte. El margen deja todo texto a 12 pt (4,2 mm) o más del borde; las guías son trazos en puntos de la hoja,
     iguales para la vista previa y para el PDF. Las cruces van sobre la línea de corte para que no quede marca en el cartel. */
  const multiple = f => (FORMATOS[f].col || 1) * (FORMATOS[f].fil || 1) > 1;
  const margenCorte = f => multiple(f) ? Math.max(0, 12 * lienzo(f).k - 10) : 0;
  function guias(f, n) {
    const { hoja: [PW, PH], col: C, fil: L } = FORMATOS[f], cw = PW / C, ch = PH / L, hay = (i, j) => i >= 0 && j >= 0 && i < C && j < L && j * C + i < n, corte = [], marca = [];
    for (let j = 1; j < L; j++) for (let i = 0; i < C; i++) if (hay(i, j - 1) || hay(i, j)) corte.push([i * cw, j * ch, (i + 1) * cw, j * ch]);
    for (let i = 1; i < C; i++) for (let j = 0; j < L; j++) if (hay(i - 1, j) || hay(i, j)) corte.push([i * cw, j * ch, i * cw, (j + 1) * ch]);
    const b = 8, e = 26, m = new Set();
    for (const [x1, y1, x2, y2] of corte) for (const [x, y, s] of [[x1, y1, 1], [x2, y2, -1]]) { const l = (x === 0 || y === 0 || x > PW - .1 || y > PH - .1) ? e : b; m.add([x, y, x + (x1 === x2 ? 0 : s * l), y + (x1 === x2 ? s * l : 0)].join()); }
    m.forEach(q => marca.push(q.split(',').map(Number)));
    return [...corte.map(q => ({ q, w: .75, c: '#FFFFFF' })), ...corte.map(q => ({ q, w: .75, c: '#000000', dash: [4, 3] })), ...marca.map(q => ({ q, w: 2, c: '#FFFFFF' })), ...marca.map(q => ({ q, w: .9, c: '#000000' }))];
  }
  function dibujarGuias(c, f, n, esc) { c.save(); c.setTransform(esc, 0, 0, esc, 0, 0); for (const { q, w, c: col, dash } of guias(f, n)) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); } c.restore(); }
  return { dibujar, multiple, margenCorte, guias, dibujarGuias, TEMAS, FORMATOS, lienzo, fuentes, leerPrecio, leerFormato, ppum, ahorro, vigencia, pesos, util: { ajustar, ancho, alto, plano, redondo, lineal, radial, sombra, sinSombra, trama, rayos, estrella, F, escala: v => S = v } };
})();
if (typeof module !== 'undefined') module.exports = Motor;

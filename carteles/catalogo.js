/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Catálogo de productos en Carta: portada, secciones por categoría, precios y QR arriba. */
const Catalogo = (() => {
  const { ajustar, ancho, alto, plano, redondo, lineal, radial, sombra, sinSombra, trama, rayos, F, escala } = Motor.util, W = 612, H = 792, M = 26, TOPE = 74, FIN = 756;
  const COLORES = {
    azul: { nombre: 'Azul', f: ['#1F63D8', '#00296B', '#001A48'], a: '#FFD500', t: '#00296B', p: '#D90429' }, rojo: { nombre: 'Rojo', f: ['#FF4B5F', '#C10322', '#6E0012'], a: '#FFE600', t: '#7A0015', p: '#C10322' },
    verde: { nombre: 'Verde', f: ['#5CC34A', '#1E7F38', '#0B4A20'], a: '#FFE27A', t: '#0B4A20', p: '#C2410C' }, naranja: { nombre: 'Naranja', f: ['#FF9A3D', '#EE5200', '#8F2E00'], a: '#FFF0A0', t: '#7A2600', p: '#C2320F' },
    negro: { nombre: 'Negro', f: ['#3A3A3A', '#151515', '#000000'], a: '#CCFF00', t: '#151515', p: '#151515' }, fiesta: { nombre: 'Fiesta', f: ['#E5173F', '#A3001E', '#5A0011'], a: '#FFD166', t: '#6B0014', p: '#A3001E' }
  };
  const DISENOS = { revista: { nombre: 'Revista', n: '6 por página', c: 2, h: 222 }, clasico: { nombre: 'Clásico', n: '12 por página', c: 3, h: 164 }, compacto: { nombre: 'Compacto', n: '24 por página', c: 4, h: 106 }, lista: { nombre: 'Lista de precios', n: '50 por página', c: 2, h: 24 } };
  const EN = 32;                                 // alto del título de categoría
  /* Reparte los productos en páginas. Nunca deja un título de categoría solo al final. */
  function paginar(prods, cfg, catDe) {
    const d = DISENOS[cfg.dis] || DISENOS.clasico, g = new Map(), pags = []; let pag = null, y = 0;
    prods.forEach(p => { const c = catDe(p); (g.get(c) || g.set(c, []).get(c)).push(p); });
    const orden = [...Vectores.CATEGORIAS], cats = [...g.keys()].sort((a, b) => ((orden.indexOf(a) + 1) || 99) - ((orden.indexOf(b) + 1) || 99) || a.localeCompare(b, 'es'));
    const nueva = c => { pag = { tipo: 'productos', cat: c, piezas: [] }; pags.push(pag); y = TOPE; };
    if (cfg.portada !== false) pags.push({ tipo: 'portada', cats, total: prods.length });
    for (const c of cats) {
      const l = g.get(c).sort((a, b) => a.producto.localeCompare(b.producto, 'es')); if (!pag || y + EN + d.h > FIN) nueva(c);
      pag.piezas.push({ y, titulo: c, n: l.length }); y += EN;
      for (let i = 0; i < l.length; i += d.c) { if (y + d.h > FIN) { nueva(c); pag.piezas.push({ y, titulo: c, sigue: true }); y += EN; } pag.piezas.push({ y, fila: l.slice(i, i + d.c) }); y += d.h; }
      y += 6;
    }
    let n = 0; pags.forEach(p => { if (p.tipo !== 'portada') p.n = ++n; }); pags.forEach(p => p.de = n); return pags;
  }
  const productosDe = pag => (pag.piezas || []).flatMap(z => z.fila || []);

  function qr(c, o, x, y, l) {
    if (!o.qr) return; const q = qrcode(0, 'M'); q.addData(o.qr); q.make(); c.fillStyle = '#fff'; redondo(c, x, y, l, l, 4); c.fill();
    const n = q.getModuleCount(), u = l / (n + 6), R = o.trazos || (o.trazos = []); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (q.isDark(j, i)) { let k = i; while (k < n && q.isDark(j, k)) k++; R.push([x + (i + 3) * u, y + (j + 3) * u, (k - i) * u, u, '#000000']); i = k; }
  }
  function logo(c, l, x, y, w, h) { if (!l) return; const e = Math.min(w / l.width, h / l.height), a = l.width * e, b = l.height * e; c.imageSmoothingQuality = 'high'; c.drawImage(l, x + (w - a) / 2, y + (h - b) / 2, a, b); }

  function portada(c, pag, cfg, o, K) {
    c.fillStyle = radial(c, W / 2, 470, 20, 620, ...K.f); c.fillRect(0, 0, W, H); rayos(c, W / 2, 470, 20, ['rgba(255,255,255,.24)', 'rgba(255,255,255,0)'], 1100, .08); trama(c, W, H, W, H, 520, 'rgba(0,0,0,.16)', 11, 5); trama(c, W, H, 0, 0, 380, 'rgba(255,255,255,.12)', 11, 5);
    sombra(c, 'rgba(0,0,0,.4)', 16, 0, 7); c.fillStyle = '#fff'; redondo(c, W / 2 - 168, 44, 336, 212, 26); c.fill(); sinSombra(c); logo(c, o.logo, W / 2 - 150, 56, 300, 188);
    const t = ajustar(c, (cfg.titulo || 'Catálogo de productos').toUpperCase(), F.precio, W - 90, 118, 92, 2, 1.1), k = alto(c, F.precio), tot = k * t.t + (t.l.length - 1) * t.t * 1.1; let y = 286 + (118 - tot) / 2 + k * t.t;
    for (const s of t.l) { const w = ancho(c, s, F.precio, t.t); c.fillStyle = 'rgba(0,0,0,.4)'; c.font = `${t.t}px "${F.precio}"`; c.textAlign = 'left'; c.fillText(s, W / 2 - w / 2 + 3, y + 5); plano(c, o, s, W / 2, y, F.precio, t.t, '#FFFFFF', 'center'); y += t.t * 1.1; }
    if (cfg.sub) { const q = Math.min(20, (W - 130) / ancho(c, cfg.sub, F.nombre, 1)), w = ancho(c, cfg.sub, F.nombre, q) + 36; c.fillStyle = K.a; redondo(c, W / 2 - w / 2, 418, w, 34, 17); c.fill(); plano(c, o, cfg.sub, W / 2, 435 + q * .36, F.nombre, q, K.t, 'center'); }
    const v = (o.portada || []).slice(0, 9), pos = [[306, 575, 172], [172, 590, 124], [440, 590, 124], [84, 520, 84], [528, 520, 84], [232, 500, 74], [380, 500, 74], [98, 650, 70], [514, 650, 70]];
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(W / 2, 672, 258, 26, 0, 0, 7); c.fill(); [...v.keys()].reverse().forEach(i => { const [x, y2, s] = pos[i]; sombra(c, 'rgba(0,0,0,.35)', 10, 2, 6); c.drawImage(v[i], x - s / 2, y2 - s / 2, s, s); sinSombra(c); });
    c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(0, 704, W, 88); qr(c, o, W - 26 - 68, 714, 68);
    plano(c, o, `${pag.total.toLocaleString('es-CL', { useGrouping: 'always' })} ${pag.total === 1 ? 'producto' : 'productos'}`, 30, 742, F.precio, 25, '#FFFFFF'); const s2 = cfg.validez || (o.qr ? 'Escanea y mira las ofertas de hoy' : ''); if (s2) plano(c, o, s2, 30, 766, F.chica, Math.min(14, (W - 160) / ancho(c, s2, F.chica, 1)), '#FFFFFF');
  }
  function tarjeta(c, p, im, x, y, w, h, cfg, o, K) {
    const pr = p.precio || '', ver = cfg.precios !== false, um = cfg.medida && ver ? Motor.ppum(p).texto : '', cod = cfg.codigos !== false && p.codigo ? 'Cód. ' + p.codigo : '';
    if (cfg.dis === 'lista') {
      c.fillStyle = '#DDE3EC'; c.fillRect(x, y + h - 1, w, .7); if (im) { const e = Math.min(19 / im.width, 19 / im.height); c.drawImage(im, x + (20 - im.width * e) / 2, y + 2 + (19 - im.height * e) / 2, im.width * e, im.height * e); }
      const t = ver ? pr || 'Consultar' : '', tw = t ? ancho(c, t, F.precio, 12.5) : 0; if (t) plano(c, o, t, x + w - tw, y + 16, F.precio, 12.5, K.p); const mx = w - 26 - tw - 10, n = [p.producto, p.formato].filter(Boolean).join(' '), nt = Math.min(9.6, mx / ancho(c, n, F.chica, 1)); let s = n, z = nt; if (z < 7) { z = 7; while (s.length > 4 && ancho(c, s + '...', F.chica, z) > mx) s = s.slice(0, -1); s += '...'; } plano(c, o, s, x + 25, y + (cod ? 11.5 : 15), F.chica, z, '#1B2536'); if (cod) plano(c, o, cod, x + 25, y + 19.6, F.chica, 6.6, '#5A6675'); return;
    }
    const g = 5, X = x + g / 2, Y = y + g / 2, A = w - g, B = h - g, grande = cfg.dis === 'revista', chico = cfg.dis === 'compacto';
    sombra(c, 'rgba(10,25,60,.16)', 5, 0, 2); c.fillStyle = '#FFFFFF'; redondo(c, X, Y, A, B, 9); c.fill(); sinSombra(c);
    const hi = B * (chico ? .43 : .50), pie = ver ? (chico ? 20 : grande ? 38 : 28) : 4; c.save(); redondo(c, X, Y, A, hi, [9, 9, 0, 0]); c.clip(); c.fillStyle = radial(c, X + A / 2, Y + hi / 2, 0, A * .62, '#FFFFFF', '#E9EEF7'); c.fillRect(X, Y, A, hi); c.restore();
    if (im) { const e = Math.min((A - 16) / im.width, (hi - 10) / im.height), a = im.width * e, b = im.height * e; c.imageSmoothingQuality = 'high'; sombra(c, 'rgba(0,0,0,.22)', 4, 1, 3); c.drawImage(im, X + (A - a) / 2, Y + 5 + (hi - 10 - b) / 2, a, b); sinSombra(c); }
    const ex = [p.formato, chico ? '' : cod].filter(Boolean).join('  ·  '), te = chico ? 7.4 : grande ? 11 : 8.8, ny = Y + hi + 4, nh = B - hi - pie - 8 - (ex ? te + 4 : 0) - (um && !chico ? te + 2 : 0), n = ajustar(c, p.producto.toUpperCase(), F.nombre, A - 12, Math.max(8, nh - 3), chico ? 9 : grande ? 17 : 12, chico ? 2 : 3, 1.08), k = alto(c, F.nombre), tot = k * n.t + (n.l.length - 1) * n.t * 1.08;
    n.l.forEach((s, i) => plano(c, o, s, X + A / 2, ny + (nh - 3 - tot) / 2 + k * n.t + i * n.t * 1.08, F.nombre, n.t, K.t, 'center'));
    let yy = ny + nh + te; if (ex) { plano(c, o, ex, X + A / 2, yy, F.chica, Math.min(te, (A - 10) / ancho(c, ex, F.chica, 1)), '#4A5870', 'center'); yy += te + 2; } if (um && !chico) plano(c, o, um, X + A / 2, yy, F.chica, te - .8, '#4A5870', 'center');
    if (!ver) return; const kp = alto(c, F.precio), t = pr || 'Consultar', ah = Motor.ahorro(p), wn = ah && !chico ? ancho(c, ah.normal, F.chica, te + 1) + 8 : 0, tp = Math.min((pie - (chico ? 7 : 11)) / kp, (A - 18 - wn) / ancho(c, t, F.precio, 1)), y0 = Y + B - pie;
    c.fillStyle = K.p; redondo(c, X, y0, A, pie, [0, 0, 9, 9]); c.fill(); const wt = ancho(c, t, F.precio, tp), x0 = X + (A - wt - wn) / 2; plano(c, o, t, x0, y0 + pie / 2 + kp * tp / 2, F.precio, tp, '#FFFFFF');
    if (wn) { const xn = x0 + wt + 8, yn = y0 + pie / 2 + (te + 1) * .36; plano(c, o, ah.normal, xn, yn, F.chica, te + 1, '#FFFFFF'); (o.trazos || (o.trazos = [])).push([xn - 1, yn - (te + 1) * .3, wn - 6, 1.1, '#FFFFFF']); }
  }
  /* o: {s, logo, qr, fotos: Map(producto -> imagen), portada: [imágenes], textos?} */
  function dibujar(c, pag, cfg, o) {
    const K = COLORES[cfg.color] || COLORES.azul; escala(o.s); o.trazos = null; c.save(); c.setTransform(o.s, 0, 0, o.s, 0, 0);
    if (pag.tipo === 'portada') portada(c, pag, cfg, o, K);
    else {
      const d = DISENOS[cfg.dis] || DISENOS.clasico, w = (W - 2 * M - (cfg.dis === 'lista' ? 20 : 0)) / d.c; c.fillStyle = cfg.dis === 'lista' ? '#FFFFFF' : '#F1F4FA'; c.fillRect(0, 0, W, H);
      c.fillStyle = lineal(c, 0, 0, W, 0, K.f[1], K.f[0], K.f[1]); c.fillRect(0, 0, W, 60); c.fillStyle = K.a; c.fillRect(0, 60, W, 4); c.fillStyle = '#FFFFFF'; redondo(c, M, 7, 74, 46, 7); c.fill(); logo(c, o.logo, M + 3, 9, 68, 42);
      const x1 = W - M - (o.qr ? 56 : 0), t = cfg.titulo || 'Catálogo de productos', tt = Math.min(22, (x1 - M - 92) / ancho(c, t, F.nombre, 1)); plano(c, o, t, M + 86, 36 + (cfg.validez ? -5 : 2), F.nombre, tt, '#FFFFFF'); if (cfg.validez) plano(c, o, cfg.validez, M + 86, 48, F.chica, Math.min(11, (x1 - M - 92) / ancho(c, cfg.validez, F.chica, 1)), '#FFFFFF'); qr(c, o, W - M - 50, 5, 50);
      for (const z of pag.piezas) {
        if (z.titulo) { const im = o.iconos && o.iconos[z.titulo]; if (im) c.drawImage(im, M, z.y + 3, 25, 25); plano(c, o, z.titulo + (z.sigue ? ' (continuación)' : ''), M + 32, z.y + 21.5, F.nombre, 16, K.t); c.fillStyle = K.a; c.fillRect(M, z.y + EN - 3, W - 2 * M, 2); }
        else z.fila.forEach((p, i) => tarjeta(c, p, o.fotos.get(p), M + i * (w + (cfg.dis === 'lista' ? 20 : 0)), z.y, w, d.h, cfg, o, K));
      }
      plano(c, o, `Página ${pag.n} de ${pag.de}`, W - M, 779, F.chica, 9, '#4A5870', 'right'); plano(c, o, cfg.pie || 'Distribuidora Dibi Bianco', M, 779, F.chica, 9, '#4A5870');
    }
    if (!o.textos) (o.trazos || []).forEach(r => { c.fillStyle = r[4]; c.fillRect(r[0], r[1], r[2] + .04, r[3] + .04); }); c.restore();
  }
  return { paginar, productosDe, dibujar, COLORES, DISENOS, W, H };
})();

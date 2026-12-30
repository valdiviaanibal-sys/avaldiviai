/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Catálogo de productos en Carta: portada, secciones por categoría, precios y QR arriba. */
const Catalogo = (() => {
  const { ajustar, ancho, alto, plano, redondo, lineal, radial, sombra, sinSombra, trama, rayos, F, escala } = Motor.util, W = 612, H = 792, M = 26, TOPE = 74, FIN = 756;
  const COLORES = {
    azul: { nombre: 'Azul', f: ['#1F63D8', '#00296B', '#001A48'], a: '#FFD500', t: '#00296B', p: '#D90429' }, rojo: { nombre: 'Rojo', f: ['#FF4B5F', '#C10322', '#6E0012'], a: '#FFE600', t: '#7A0015', p: '#C10322' },
    verde: { nombre: 'Verde', f: ['#5CC34A', '#1E7F38', '#0B4A20'], a: '#FFE27A', t: '#0B4A20', p: '#C2410C' }, naranja: { nombre: 'Naranja', f: ['#FF9A3D', '#EE5200', '#8F2E00'], a: '#FFF0A0', t: '#7A2600', p: '#C2320F' },
    negro: { nombre: 'Negro', f: ['#3A3A3A', '#151515', '#000000'], a: '#CCFF00', t: '#151515', p: '#151515' }, fiesta: { nombre: 'Fiesta', f: ['#E5173F', '#A3001E', '#5A0011'], a: '#FFD166', t: '#6B0014', p: '#A3001E' }
  };
  const DISENOS = { revista: { nombre: 'Revista', n: '6 por página', c: 2, h: 216 }, clasico: { nombre: 'Clásico', n: '9 por página', c: 3, h: 214 }, compacto: { nombre: 'Compacto', n: '20 por página', c: 4, h: 128 }, lista: { nombre: 'Lista de precios', n: '46 por página', c: 2, h: 27 } };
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
  /* Cómo se vende: la unidad (o el display, si el precio ya es del display) y después pack, display o tira, y caja, con su precio calculado. */
  function empaques(p) {
    const inc = +p.incluye || 0, v = /^\$ ?[\d.]+$/.test(p.precio || '') ? +p.precio.replace(/\D/g, '') : 0, tipo = p.pack_tipo || 'Display', pu = +p.pack_un || 0, caja = +p.caja || 0, r = []; if (!inc) return r;
    const precio = n => v ? Motor.pesos(Math.round(v / inc * n)) : '';
    r.push({ t: inc > 1 ? `${tipo} de ${inc}` : 'Unidad', n: inc, v: p.precio || '' });
    if (pu > 1 && pu !== inc) r.push({ t: `${tipo} de ${pu}`, n: pu, v: precio(pu) });
    if (caja > 1 && caja !== inc && caja !== pu) r.push({ t: `Caja de ${caja}`, n: caja, v: precio(caja) });
    return r;
  }
  function tarjeta(c, p, im, x, y, w, h, cfg, o, K) {
    const pr = p.precio || '', ver = cfg.precios !== false, um = cfg.medida && ver ? Motor.ppum(p).texto : '', cod = cfg.codigos !== false && p.codigo ? 'Cód. ' + p.codigo : '', emp = cfg.empaque === false ? [] : empaques(p), otros = emp.slice(1);
    const cabe = (t, f, z, mx) => Math.min(z, mx / ancho(c, t, f, 1));
    if (cfg.dis === 'lista') {
      c.fillStyle = '#DDE3EC'; c.fillRect(x, y + h - 1, w, .7); if (im) { const e = Math.min(21 / im.width, 21 / im.height); c.drawImage(im, x + (22 - im.width * e) / 2, y + 3 + (21 - im.height * e) / 2, im.width * e, im.height * e); }
      const t = ver ? pr || 'Consultar' : '', tw = t ? ancho(c, t, F.precio, 13) : 0, un = emp[0] ? emp[0].t : '', uw = un ? ancho(c, un, F.chica, 6.8) : 0; if (t) plano(c, o, t, x + w - tw, y + 14.5, F.precio, 13, K.p); if (un) plano(c, o, un, x + w - uw, y + 23, F.chica, 6.8, '#4A5870');
      const mx = w - 28 - Math.max(tw, uw) - 8, n = [p.producto, p.formato].filter(Boolean).join(' '), nt = cabe(n, F.chica, 9.8, mx); let s = n, z = nt; if (z < 7) { z = 7; while (s.length > 4 && ancho(c, s + '...', F.chica, z) > mx) s = s.slice(0, -1); s += '...'; }
      const l2 = [...otros.map(e => e.t + (ver && e.v ? ' ' + e.v : '')), cod].filter(Boolean).join('  ·  '); plano(c, o, s, x + 27, y + (l2 ? 12.5 : 17), F.chica, z, '#1B2536'); if (l2) plano(c, o, l2, x + 27, y + 22.5, F.chica, cabe(l2, F.chica, 7.4, mx), '#4A5870'); return;
    }
    const g = 5, X = x + g / 2, Y = y + g / 2, A = w - g, B = h - g, grande = cfg.dis === 'revista', chico = cfg.dis === 'compacto';
    sombra(c, 'rgba(10,25,60,.16)', 5, 0, 2); c.fillStyle = '#FFFFFF'; redondo(c, X, Y, A, B, 9); c.fill(); sinSombra(c);
    const hi = B * (chico ? .36 : .40), pie = ver ? (chico ? 19 : grande ? 34 : 30) : emp[0] ? (chico ? 13 : 18) : 4; c.save(); redondo(c, X, Y, A, hi, [9, 9, 0, 0]); c.clip(); c.fillStyle = radial(c, X + A / 2, Y + hi / 2, 0, A * .62, '#FFFFFF', '#E9EEF7'); c.fillRect(X, Y, A, hi); c.restore();
    if (im) { const e = Math.min((A - 16) / im.width, (hi - 8) / im.height), a = im.width * e, b = im.height * e; c.imageSmoothingQuality = 'high'; sombra(c, 'rgba(0,0,0,.22)', 4, 1, 3); c.drawImage(im, X + (A - a) / 2, Y + 4 + (hi - 8 - b) / 2, a, b); sinSombra(c); }
    /* de abajo hacia arriba: precio, otros empaques, código, contenido; el nombre usa todo lo que queda */
    const y0 = Y + B - pie; let yy = y0 - (otros.length ? 3 : 5);
    if (otros.length && chico) { const t = otros.map(e => e.t).join(' · '); plano(c, o, t, X + A / 2, yy - 1, F.chica, cabe(t, F.chica, 7.6, A - 10), K.t, 'center'); yy -= 9.5; }
    else if (otros.length) { const al = grande ? 16 : 14.5, z = grande ? 11 : 9.6; [...otros].reverse().forEach((e, i) => { const y1 = yy - al; c.fillStyle = '#EEF2FA'; redondo(c, X + 6, y1, A - 12, al - 1.5, 4); c.fill(); const vw = ver && e.v ? ancho(c, e.v, F.precio, z) : 0; plano(c, o, e.t, vw ? X + 11 : X + A / 2, y1 + al / 2 + z * .28, F.chica, cabe(e.t, F.chica, z, A - 30 - vw), '#1B2536', vw ? 'left' : 'center'); if (vw) plano(c, o, e.v, X + A - 11, y1 + al / 2 + z * .32, F.precio, z, K.p, 'right'); yy = y1; }); yy -= 3; }
    const te = chico ? 6.4 : grande ? 9 : 8; if (um && !chico) { plano(c, o, um, X + A / 2, yy, F.chica, cabe(um, F.chica, te, A - 12), '#4A5870', 'center'); yy -= te + 2; } if (cod) { plano(c, o, cod, X + A / 2, yy, F.chica, te, '#5A6675', 'center'); yy -= te + 2; }
    if (p.formato) { const z = chico ? 8.6 : grande ? 14 : 11.5; plano(c, o, p.formato, X + A / 2, yy, F.chica, cabe(p.formato, F.chica, z, A - 12), '#1B2536', 'center'); yy -= z + (chico ? 0 : 1); }
    const ny = Y + hi + 3, nh = yy + (chico ? 1 : 0) - ny, n = ajustar(c, p.producto.toUpperCase(), F.nombre, A - 12, Math.max(7, nh), chico ? 9 : grande ? 18 : 13, 3, 1.08), k = alto(c, F.nombre), tot = k * n.t + (n.l.length - 1) * n.t * 1.08;
    n.l.forEach((s, i) => plano(c, o, s, X + A / 2, ny + (nh - tot) / 2 + k * n.t + i * n.t * 1.08, F.nombre, n.t, K.t, 'center'));
    const un = emp[0] ? emp[0].t : '';
    if (!ver) { if (un) { c.fillStyle = K.p; redondo(c, X, y0, A, pie, [0, 0, 9, 9]); c.fill(); const z = chico ? 8 : 10.5; plano(c, o, un, X + A / 2, y0 + pie / 2 + z * .36, F.chica, z, '#FFFFFF', 'center'); } return; }
    const kp = alto(c, F.precio), t = pr || 'Consultar', ah = Motor.ahorro(p), zu = chico ? 6.8 : grande ? 11.5 : 9.6, wu = un ? ancho(c, un, F.chica, zu) + (chico ? 5 : 9) : 0, wn = ah && !chico ? ancho(c, ah.normal, F.chica, 9.6) + 8 : 0, tp = Math.min((pie - (chico ? 7 : 11)) / kp, (A - 16 - wn - wu) / ancho(c, t, F.precio, 1));
    c.fillStyle = K.p; redondo(c, X, y0, A, pie, [0, 0, 9, 9]); c.fill(); const wt = ancho(c, t, F.precio, tp), x0 = X + (A - wt - wn - wu) / 2; if (un) plano(c, o, un, x0, y0 + pie / 2 + zu * .36, F.chica, zu, '#FFFFFF'); plano(c, o, t, x0 + wu, y0 + pie / 2 + kp * tp / 2, F.precio, tp, '#FFFFFF');
    if (wn) { const xn = x0 + wu + wt + 8, yn = y0 + pie / 2 + 3.5; plano(c, o, ah.normal, xn, yn, F.chica, 9.6, '#FFFFFF'); (o.trazos || (o.trazos = [])).push([xn - 1, yn - 2.9, wn - 6, 1.1, '#FFFFFF']); }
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
      plano(c, o, `Página ${pag.n} de ${pag.de}`, W - M, 779, F.chica, 9, '#4A5870', 'right'); plano(c, o, cfg.pie || window.NEGOCIO || 'Tu negocio', M, 779, F.chica, 9, '#4A5870');
    }
    if (!o.textos) (o.trazos || []).forEach(r => { c.fillStyle = r[4]; c.fillRect(r[0], r[1], r[2] + .04, r[3] + .04); }); c.restore();
  }
  return { paginar, productosDe, empaques, dibujar, COLORES, DISENOS, W, H };
})();

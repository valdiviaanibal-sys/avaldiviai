/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Arma el PDF: fondo e ilustración a 300 dpi, textos y QR como vectores. */
const Exportar = (() => {
  const guion = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)?.dataset.ok) return ok(); const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => no(new Error('No hay conexión para preparar el archivo')); document.head.append(s); });
  const blob = (c, t, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('El teléfono no tiene memoria suficiente; prueba con calidad normal')), t, q));

  async function pdf(lista, { formato, dpi, ppum, logo, fotos, vec, fuentes, guias = false, avance = () => {} }) {
    await guion('/carteles/lib/pdf-lib.min.js'); await guion('/carteles/lib/fontkit.umd.min.js');
    const L = PDFLib, F = Motor.FORMATOS[formato], Z = Motor.lienzo(formato), [PW, PH] = F.hoja, doc = await L.PDFDocument.create();
    doc.registerFontkit(fontkit); doc.setTitle('Carteles ' + (window.NEGOCIO || '')); doc.setCreator('Cartelería, avaldiviai.cl');
    doc.catalog.getOrCreateViewerPreferences().setPrintScaling(L.PrintScaling.None);
    const fu = {}; for (const [n, b] of Object.entries(fuentes)) fu[n] = await doc.embedFont(b, { subset: true, features: { liga: false } });
    const color = h => L.rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
    /* Nitidez: los carteles chicos se dibujan a más resolución, con el mismo peso en memoria que una carta a 300 dpi. Con muchos carteles distintos se baja para que el archivo se pueda abrir en el teléfono. */
    const distintos = new Set(lista).size; dpi ||= Math.min(distintos > 120 ? 300 : distintos > 40 ? 400 : 600, Math.round(300 * Math.sqrt(F.col * F.fil)));
    const porHoja = F.col * F.fil, [cw, ch] = Z.real, e = 1 / Z.k, s = dpi / 72 * e;
    const c = document.createElement('canvas'); c.width = Math.round(cw * dpi / 72); c.height = Math.round(ch * dpi / 72); const x = c.getContext('2d');
    const hechos = new Map(); let hoja, n = 0;
    for (const p of lista) {
      const k = n % porHoja; if (!k) hoja = doc.addPage([PW, PH]);
      avance(n + 1, lista.length); await new Promise(r => setTimeout(r, 0));
      let h = hechos.get(p);
      if (!h) {
        const o = { W: Z.W, H: Z.H, s, logo, fotos: await fotos(p), ppum, vec, margen: guias ? Motor.margenCorte(formato) : 0, textos: [] }; Motor.dibujar(x, p, o);
        h = { img: await doc.embedJpg(await (await blob(c, 'image/jpeg', .93)).arrayBuffer()), textos: o.textos, trazos: o.trazos || [] }; hechos.set(p, h);
      }
      const X = (k % F.col) * cw, Y = PH - (Math.floor(k / F.col) + 1) * ch, y = v => Y + ch - v * e;
      hoja.drawImage(h.img, { x: X, y: Y, width: cw, height: ch });
      for (const t of h.textos) hoja.drawText(t.s, { x: X + t.x * e, y: y(t.y), size: t.t * e, font: fu[t.f], color: color(t.color) });
      const grupos = {}; h.trazos.forEach(r => (grupos[r[4]] ||= []).push(r));
      for (const [col, rs] of Object.entries(grupos)) {      // un solo trazado: QR sin líneas finas entre módulos
        const q = color(col);
        hoja.pushOperators(L.pushGraphicsState(), L.setFillingRgbColor(q.red, q.green, q.blue), ...rs.flatMap(r => { const a = X + r[0] * e, b = y(r[1]), w = r[2] * e, a2 = r[3] * e; return [L.moveTo(a, b), L.lineTo(a + w, b), L.lineTo(a + w, b - a2), L.lineTo(a, b - a2), L.closePath()]; }), L.fill(), L.popGraphicsState());
      }
      n++;
      if (guias && (k === porHoja - 1 || n === lista.length)) for (const { q, w, c: col, dash } of Motor.guias(formato, k + 1)) hoja.drawLine({ start: { x: q[0], y: PH - q[1] }, end: { x: q[2], y: PH - q[3] }, thickness: w, color: color(col), dashArray: dash });
    }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }
  async function imagen(p, { formato, ppum, logo, fotos, vec }) {
    const Z = Motor.lienzo(formato), px = Motor.FORMATOS[formato].px || Z.real.map(v => v * 2.5), c = document.createElement('canvas'); c.width = Math.round(px[0]); c.height = Math.round(px[1]);
    Motor.dibujar(c.getContext('2d'), p, { W: Z.W, H: Z.H, s: c.width / Z.W, logo, fotos: await fotos(p), ppum, vec }); return blob(c, 'image/jpeg', .94);
  }
  return { pdf, imagen, guion };
})();
/* Catálogo a PDF, en partes de 150 páginas para no agotar la memoria del teléfono. */
Exportar.catalogo = async (pags, cfg, { recursos, fuentes, avance, dpi = 150 }) => {
  await Exportar.guion('/carteles/lib/pdf-lib.min.js'); await Exportar.guion('/carteles/lib/fontkit.umd.min.js');
  const L = PDFLib, partes = [], c = document.createElement('canvas'), s = dpi / 72, col = h => L.rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); c.width = Math.round(612 * s); c.height = Math.round(792 * s); const x = c.getContext('2d');
  for (let a = 0; a < pags.length; a += 150) {
    const doc = await L.PDFDocument.create(), fu = {}; doc.registerFontkit(fontkit); doc.setTitle(cfg.titulo || 'Catálogo de productos');
    for (const [n, b] of Object.entries(fuentes)) fu[n] = await doc.embedFont(b, { subset: true, features: { liga: false } });
    for (const [i, pag] of pags.slice(a, a + 150).entries()) {
      avance(a + i + 1, pags.length); await new Promise(r => setTimeout(r, 0)); const o = { ...await recursos(pag), s, textos: [] }; Catalogo.dibujar(x, pag, cfg, o);
      const b = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Falta memoria; prueba con menos productos')), 'image/jpeg', .86)), h = doc.addPage([612, 792]); h.drawImage(await doc.embedJpg(await b.arrayBuffer()), { x: 0, y: 0, width: 612, height: 792 });
      const g = {}; (o.trazos || []).forEach(r => (g[r[4]] ||= []).push(r));
      for (const [k, rs] of Object.entries(g)) { const q = col(k); h.pushOperators(L.pushGraphicsState(), L.setFillingRgbColor(q.red, q.green, q.blue), ...rs.flatMap(r => [L.moveTo(r[0], 792 - r[1]), L.lineTo(r[0] + r[2], 792 - r[1]), L.lineTo(r[0] + r[2], 792 - r[1] - r[3]), L.lineTo(r[0], 792 - r[1] - r[3]), L.closePath()]), L.fill(), L.popGraphicsState()); }
      for (const t of o.textos) h.drawText(t.s, { x: t.x, y: 792 - t.y, size: t.t, font: fu[t.f], color: col(t.color) });
    }
    partes.push(new Blob([await doc.save()], { type: 'application/pdf' }));
  }
  return partes;
};

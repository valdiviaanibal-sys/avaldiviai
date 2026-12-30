/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Quita el fondo de una foto de producto, dentro del mismo teléfono.
   1) Fondo parejo (foto de catálogo): lo borra desde los bordes.
   2) Fondo real (repisa, mesa): usa el modelo U²-Net-p (Apache 2.0). */
const Recorte = (() => {
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx = c => c.getContext('2d', { willReadFrequently: true });

  function preparar(img, max = 1500) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h));
    const c = lienzo(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), x = ctx(c); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
  }
  function tieneAlfa(c) {
    const { width: w, height: h } = c, d = ctx(c).getImageData(0, 0, w, h).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 20) n++;
    return n > w * h * .02;
  }
  function recortar(c, margen = 2) {           // deja solo la zona con contenido
    const { width: w, height: h } = c, d = ctx(c).getImageData(0, 0, w, h).data; let a = w, b = h, e = -1, f = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
    if (e < 0) return null;
    a = Math.max(0, a - margen); b = Math.max(0, b - margen); e = Math.min(w - 1, e + margen); f = Math.min(h - 1, f + margen);
    const o = lienzo(e - a + 1, f - b + 1); ctx(o).drawImage(c, -a, -b); return o;
  }
  function suavizar(m, w, h) {                 // borde de la máscara con un pixel de transición
    const o = new Uint8ClampedArray(m.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) { s += m[Y * w + X]; n++; } }
      o[y * w + x] = Math.max(0, (s / n - 96) * 1.6);
    }
    return o;
  }
  function parejo(c, tol = 34) {
    const { width: w, height: h } = c, im = ctx(c).getImageData(0, 0, w, h), d = im.data, borde = [];
    for (let x = 0; x < w; x += 3) borde.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y += 3) borde.push(y * w, y * w + w - 1);
    const med = k => borde.map(i => d[i * 4 + k]).sort((a, b) => a - b)[borde.length >> 1], R = med(0), G = med(1), B = med(2);
    const dist = i => Math.hypot(d[i * 4] - R, d[i * 4 + 1] - G, d[i * 4 + 2] - B);
    if (borde.filter(i => dist(i) < tol).length < borde.length * .86) return null;
    const m = new Uint8ClampedArray(w * h).fill(255), pila = new Int32Array(w * h); let n = 0, quitados = 0;
    const ver = i => { if (m[i] && dist(i) < tol) { m[i] = 0; pila[n++] = i; quitados++; } };
    borde.length = 0; for (let x = 0; x < w; x++) { ver(x); ver((h - 1) * w + x); } for (let y = 0; y < h; y++) { ver(y * w); ver(y * w + w - 1); }
    while (n) { const i = pila[--n], x = i % w; if (x) ver(i - 1); if (x < w - 1) ver(i + 1); if (i >= w) ver(i - w); if (i < w * (h - 1)) ver(i + w); }
    const q = quitados / (w * h); if (q < .03 || q > .97) return null;
    const s = suavizar(m, w, h); for (let i = 0; i < s.length; i++) d[i * 4 + 3] = Math.min(d[i * 4 + 3], s[i]);
    const o = lienzo(w, h); ctx(o).putImageData(im, 0, 0); return o;
  }

  let sesion = null;
  const guion = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('sin conexión')); document.head.append(s); });
  async function bajar(url, avance) {
    const r = await fetch(url); if (!r.ok) throw new Error('no se pudo descargar el modelo');
    const l = r.body.getReader(), p = []; let n = 0;
    for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); n += value.length; avance(n); }
    return new Uint8Array(await new Blob(p).arrayBuffer());
  }
  async function cargar(avisar) {
    if (sesion) return sesion;
    if (!window.ort) await guion('/carteles/lib/ort.wasm.min.js');
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('/carteles/ia/', document.baseURI).href;
    const j = await bajar('/carteles/ia/modelo.json', n => avisar(`Preparando el recorte (${(n / 1e6).toFixed(1)} MB)`));
    avisar('Preparando el recorte');
    const t = atob(JSON.parse(new TextDecoder().decode(j)).datos), m = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) m[i] = t.charCodeAt(i);
    return sesion = await ort.InferenceSession.create(m, { executionProviders: ['wasm'] });
  }
  async function conIA(c, avisar) {
    const s = await cargar(avisar); avisar('Quitando el fondo'); await new Promise(r => setTimeout(r, 30));
    const N = 320, q = lienzo(N, N); ctx(q).drawImage(c, 0, 0, N, N); const d = ctx(q).getImageData(0, 0, N, N).data, t = new Float32Array(3 * N * N);
    let mx = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > mx) mx = d[i];
    const me = [.485, .456, .406], de = [.229, .224, .225];
    for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) t[k * N * N + i] = (d[i * 4 + k] / mx - me[k]) / de[k];
    const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, N, N]) }), o = r[s.outputNames[0]].data;
    let a = Infinity, b = -Infinity; for (let i = 0; i < N * N; i++) { if (o[i] < a) a = o[i]; if (o[i] > b) b = o[i]; }
    const mi = ctx(q).createImageData(N, N); let area = 0;
    for (let i = 0; i < N * N; i++) { const v = (o[i] - a) / (b - a || 1); if (v > .5) area++; mi.data[i * 4 + 3] = v * 255; }
    if (area < N * N * .02) throw new Error('no se distingue el producto');
    ctx(q).putImageData(mi, 0, 0);
    const { width: w, height: h } = c, g = lienzo(w, h); ctx(g).imageSmoothingQuality = 'high'; ctx(g).drawImage(q, 0, 0, w, h);
    const ma = ctx(g).getImageData(0, 0, w, h).data, im = ctx(c).getImageData(0, 0, w, h);
    for (let i = 3; i < ma.length; i += 4) { const v = ma[i] / 255; im.data[i] = 255 * Math.max(0, Math.min(1, (v - .38) / .28)); }
    const f = lienzo(w, h); ctx(f).putImageData(im, 0, 0); return f;
  }
  /* Devuelve {canvas, metodo}. metodo: transparente | parejo | ia */
  async function quitar(img, avisar = () => {}, forzarIA) {
    const c = preparar(img);
    if (tieneAlfa(c)) return { canvas: recortar(c), metodo: 'transparente' };
    if (!forzarIA) { const p = parejo(c); if (p) return { canvas: recortar(p), metodo: 'parejo' }; }
    return { canvas: recortar(await conIA(c, avisar)), metodo: 'ia' };
  }
  return { quitar, preparar, tieneAlfa };
})();

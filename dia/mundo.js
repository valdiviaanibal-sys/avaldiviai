/* La ciudad de Avaldivia: un día de trabajo en 3D. © 2026 Anibal Valdivia.
   Todo el dibujo se arma por código; solo las pantallas y los carteles son imágenes de las apps. */
import * as T from './lib/three.module.min.js';

const AQUI = import.meta.url, IMG = n => new URL('../apps/img/' + n, AQUI).href;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mezcla = (a, b, k) => a + (b - a) * k, tope = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = k => k * k * (3 - 2 * k);
let semilla = 7; const azar = (a = 1, b) => { semilla = (semilla * 16807) % 2147483647; const r = semilla / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

/* Orden del día. x = lugar en el camino; pantallas = capturas reales */
export const PARADAS = [
  { id: 'agroscan', x: -78, pantallas: ['agroscan-1', 'agroscan-2', 'agroscan-3', 'agroscan-4'] },
  { id: 'etiquetas', x: -52, pantallas: ['etiquetas-1', 'etiquetas-2', 'etiquetas-3', 'etiquetas-4'] },
  { id: 'carteleria', x: -26, pantallas: ['carteleria-1', 'carteleria-2'] },
  { id: 'rumbo', x: 0, pantallas: ['rumbo-1', 'rumbo-3', 'rumbo-2', 'rumbo-4', 'rumbo-5'] },
  { id: 'catalogo', x: 26, pantallas: ['catalogo-2', 'catalogo-1', 'catalogo-3'] },
  { id: 'redes', x: 52, pantallas: ['redes-1', 'redes-2', 'redes-4', 'redes-3'] },
  { id: 'pos', x: 78, ancha: true, pantallas: ['pos-1', 'pos-2', 'pos-3', 'pos-4'] },
];
/* Luz de cada momento: cielo alto, horizonte, sol, fuerza, relleno, noche, posición del sol */
const LUZ = [
  ['#24457c', '#ffae86', '#ffb48a', 2.1, 1.25, .45, [-60, 16, 34]],
  ['#3f7fbd', '#ffdcae', '#ffdcae', 2.7, 1.5, .1, [-60, 30, 46]],
  ['#3d8fd6', '#d9eef2', '#fff0d6', 2.9, 1.6, 0, [-46, 44, 50]],
  ['#2f86d6', '#cdebf5', '#fff6e6', 3, 1.7, 0, [-26, 56, 48]],
  ['#2a80d4', '#cbeaf6', '#ffffff', 3, 1.75, 0, [4, 60, 46]],
  ['#2f83cf', '#d6ecf0', '#fff4dc', 3, 1.65, 0, [30, 52, 46]],
  ['#3b78bb', '#f6dfb4', '#ffe3b0', 2.9, 1.45, .05, [50, 34, 44]],
  ['#2c3d7c', '#ff9560', '#ff9a62', 1.9, 1.15, .7, [62, 14, 34]],
  ['#071229', '#1f4468', '#7fa4e0', .75, .75, 1, [-30, 50, 40]],
].map(([a, h, s, f, r, n, p]) => ({ a: new T.Color(a), h: new T.Color(h), s: new T.Color(s), f, r, n, p }));

const via = x => 5 * Math.sin(x * .042) + 2 * Math.sin(x * .11), rumboVia = x => Math.atan2(-(via(x + .5) - via(x - .5)), 1);

/* Junta muchas piezas quietas en una sola malla: la ciudad completa se dibuja de una vez */
class Lote {
  constructor() { this.p = []; this.n = []; this.c = []; }
  pon(g, color, m) {
    g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); g.computeVertexNormals();
    const c = new T.Color(color), k = g.attributes.position.count;
    for (const v of g.attributes.position.array) this.p.push(v); for (const v of g.attributes.normal.array) this.n.push(v);
    for (let i = 0; i < k; i++) this.c.push(c.r, c.g, c.b); return this;
  }
  malla(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return new T.Mesh(g, mat); }
}
const M = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
/* y es la base de la pieza, no el centro */
const caja = (l, x, y, z, w, h, d, c, ry = 0) => l.pon(new T.BoxGeometry(w, h, d), c, M(x, y + h / 2, z, ry));
const tubo = (l, x, y, z, r, h, c, lados = 8, r2 = r) => l.pon(new T.CylinderGeometry(r2, r, h, lados), c, M(x, y + h / 2, z));
function techo(l, x, y, z, w, h, d, c, alero = .5) {
  const s = new T.Shape(); s.moveTo(-d / 2 - alero, 0); s.lineTo(0, h); s.lineTo(d / 2 + alero, 0); s.lineTo(d / 2 + alero, -.18); s.lineTo(0, h - .22); s.lineTo(-d / 2 - alero, -.18);
  const g = new T.ExtrudeGeometry(s, { depth: w + alero * 2, bevelEnabled: false }); g.translate(0, 0, -w / 2 - alero); l.pon(g, c, M(x, y, z, Math.PI / 2));
}
function fronton(l, x, y, z, w, h, d, c) { const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); l.pon(g, c, M(x, y, z, Math.PI / 2)); }
function redondo(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }

function dibujo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const LETRA = 'Archivo, system-ui, sans-serif';
function rotulo(texto, w, h, fondo, tinta, tam = 6) {
  const px = 64, t = dibujo(w * px, h * px, (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .62; g.font = `800 ${s}px ${LETRA}`; const a = g.measureText(texto).width; if (a > W * .88) { s *= W * .88 / a; g.font = `800 ${s}px ${LETRA}`; } g.fillText(texto, W / 2, H / 2 + s * .04); });
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
}

export async function crear(escena, alListo) {
  const lienzo = escena.querySelector('canvas');
  const R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  await Promise.race([document.fonts?.load('800 40px Archivo'), new Promise(r => setTimeout(r, 1200))]);

  const S = new T.Scene(); S.fog = new T.Fog('#fff', 60, 210);
  const cam = new T.PerspectiveCamera(30, 1, 1, 420);
  const sol = new T.DirectionalLight('#fff', 3), relleno = new T.HemisphereLight('#dcefff', '#8a8a5a', 1.6);
  sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 30, bottom: -26, near: 5, far: 190 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06;
  S.add(sol, sol.target, relleno);
  const mate = new T.MeshLambertMaterial({ vertexColors: true });

  /* cielo */
  const uC = { a: { value: new T.Color() }, h: { value: new T.Color() } };
  const cielo = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uC, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 a,h;void main(){gl_FragColor=vec4(mix(h,a,smoothstep(-.02,.3,y)),1.);\n#include <colorspace_fragment>\n}' }));
  S.add(cielo);
  const pe = []; for (let i = 0; i < 420; i++) { const a = azar(Math.PI, Math.PI * 2), y = azar(.05, .8), r = Math.sqrt(1 - y * y); pe.push(Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280); }
  const estrellas = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pe, 3)), new T.PointsMaterial({ color: '#fff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); S.add(estrellas);

  /* terreno: coirón, orilla y cerros bajos */
  {
    const g = new T.PlaneGeometry(330, 230, 110, 72).rotateX(-Math.PI / 2).translate(0, 0, 60).toNonIndexed(), p = g.attributes.position, col = [], c = new T.Color(), alt = (x, z) => {
      const orilla = -31 + 3 * Math.sin(x * .07) + 2 * Math.sin(x * .19), d = Math.abs(z - via(x));
      let y = d < 17 || z > 40 ? 0 : (Math.sin(x * .21 + z * .3) + Math.sin(x * .09 - z * .17)) * .5 * Math.min(1, (d - 17) / 8);
      if (z < orilla + 4) y = mezcla(y, -3, tope((orilla + 4 - z) / 7, 0, 1)); return y;
    };
    for (let i = 0; i < p.count; i += 3) {
      let mz = 0, mx = 0, my = 0; for (let j = i; j < i + 3; j++) { const x = p.getX(j), z = p.getZ(j), y = alt(x, z); p.setY(j, y); mz += z / 3; mx += x / 3; my += y / 3; }
      c.set(my < -.5 && mz < 0 ? '#c9b98c' : Math.sin(mx * .13) + Math.sin(mz * .2 + mx * .05) > .5 ? '#a9ad58' : '#8fa858'); c.multiplyScalar(.94 + azar(.12)); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mate); m.receiveShadow = true; S.add(m);
  }
  /* el Estrecho */
  const mar = new T.Mesh(new T.PlaneGeometry(420, 170, 56, 20).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ color: '#2c7a94', flatShading: true, shininess: 60, specular: '#5a7f8c' })); mar.position.set(0, -1.5, -112); S.add(mar);
  const olas = mar.geometry.attributes.position, base = olas.array.slice();
  const L = new Lote();
  for (let i = 0; i < 26; i++) { const x = -190 + i * 15 + azar(-5, 5), h = azar(7, 17); L.pon(new T.ConeGeometry(azar(17, 27), h, 5), i % 3 ? '#6d8a8f' : '#5d7c86', M(x, h / 2 - 3, azar(-172, -186), azar(3))); if (h > 12) L.pon(new T.ConeGeometry(6, h * .3, 5), '#f4f8fa', M(x, h * .86 - 2.6, -178, azar(3))); }

  /* camino */
  const cinta = (a, b, y, col, desde = -165, hasta = 165, paso = 2) => { const v = []; for (let x = desde; x < hasta; x += paso) { const z = via(x), z2 = via(x + paso); v.push(x, y, z + a, x + paso, y, z2 + a, x + paso, y, z2 + b, x, y, z + a, x + paso, y, z2 + b, x, y, z + b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); L.pon(g, col); };
  cinta(3.1, -3.1, .05, '#3a4147'); cinta(-3.1, -5.6, .12, '#c7c9c2'); cinta(4, 3.1, .08, '#b9b48c');
  for (let x = -160; x < 160; x += 5) cinta(.1, -.1, .08, '#f3efe2', x, x + 2, 2);

  /* ventanas: de día vidrio, de noche luz. Una malla por parada para poder encenderlas por separado */
  const VID = PARADAS.map(() => new Lote()), resto = new Lote();
  const vidrio = (l, x, y, z, w, h) => l.pon(new T.PlaneGeometry(w, h), '#fff', M(x, y + h / 2, z));
  /* casas de lata de color, con techo a dos aguas */
  const TECHOS = ['#c0392b', '#2f6f8f', '#3f7d58', '#d9822b', '#8c3b2e', '#4a5560', '#e0b23a'], MUROS = ['#f3ead8', '#e8c46a', '#d9e4e2', '#c96b4b', '#86b3b8', '#e9e5da', '#7fa27a', '#b8483b'];
  function casa(x, z, w, h, d, i) {
    const c = MUROS[i % MUROS.length], t = TECHOS[(i * 3 + 1) % TECHOS.length], th = azar(1.4, 2.3); caja(L, x, 0, z, w, h, d, c); fronton(L, x, h, z, w, th, d, c); techo(L, x, h, z, w, th, d, t, .4);
    caja(L, x + w * .28, h + .3, z - .6, .5, th + .7, .5, '#8a8f92'); caja(L, x - w * .27, 0, z + d / 2 + .04, .95, 1.95, .1, '#4b3a31');
    for (const k of [.06, .33]) { caja(L, x + w * k, 1.05, z + d / 2 + .03, 1.15, 1.25, .1, '#fbf8f0'); vidrio(resto, x + w * k, 1.15, z + d / 2 + .1, .92, 1.02); }
  }
  let n = 0;
  for (let x = -148; x < 150; x += azar(7, 9.4)) if (azar() < .9) casa(x, via(x) - azar(18, 22), azar(4.4, 6.2), azar(2.6, 3.6), azar(4, 5), n++);
  for (const h of [-13, 13]) for (const p of [-78, -52, 26, 52]) if (Math.abs(p + h) < 90) casa(p + h, via(p + h) - 9.6, 4.8, azar(2.8, 3.4), 4.4, n++);
  for (const x of [-101, -110, 99, 108, 117, -120]) casa(x, via(x) - 9.6, 5, 3, 4.4, n++);

  /* barrio del sur: solo se ve en la noche, detrás de las cámaras del día */
  for (const [k, z0] of [46, 62, 78].entries()) { cinta(z0 + 7.6, z0 + 4.4, .06, '#3a4147', -150, 150, 5); for (let x = -140 + k * 3; x < 140; x += azar(7.4, 10)) if (!(x > -96 && x < 6 && z0 < 70) && azar() < .86) casa(x, via(x) + z0, azar(4.4, 6.4), azar(2.6, 3.6), azar(4, 5), n++); }
  /* árboles bandera: el viento los inclina siempre al mismo lado */
  const arbol = (x, z, s) => { L.pon(new T.CylinderGeometry(.11, .22, 2.6, 5).translate(0, 1.3, 0), '#6b4a35', M(x, 0, z, 0, 0, -.32, s)); for (const [a, b, r] of [[1.2, 2.6, 1.15], [2.2, 2.95, .9], [.55, 2.2, .75]]) L.pon(new T.IcosahedronGeometry(r, 0), azar() < .5 ? '#3f6f45' : '#4f7f46', M(x + a * s, b * s, z, azar(3), 0, -.2, [1.35 * s, .62 * s, .9 * s])); };
  for (let i = 0; i < 95; i++) { const x = azar(-150, 150), lejos = i % 3; if (!lejos && PARADAS.some(p => Math.abs(p.x + 1 - x) < 11.5)) continue; const z = lejos ? via(x) - azar(24, 29) : via(x) + azar(8, 15); arbol(x, z, azar(.7, 1.25)); }
  for (const x of [-66, -39, -13.5, -7, 13.5, 39, 65]) arbol(x, via(x) - 6.8, 1.1);
  for (let i = 0; i < 260; i++) { const x = azar(-140, 140), z = via(x) + azar(5, 24); L.pon(new T.ConeGeometry(.26, .55, 4), azar() < .5 ? '#c9b95e' : '#b2a94e', M(x, .22, z, azar(3), 0, -.3)); }

  /* postes, cables y luminarias */
  const cable = [], focos = [];
  for (let x = -154; x <= 154; x += 13) { const z = via(x) - 5.2; tubo(L, x, 0, z, .11, 7.4, '#5b4a3e', 6); caja(L, x, 6.6, z, .12, .12, 1.7, '#5b4a3e'); caja(L, x, 5.7, z + .9, .12, .1, 1.9, '#73797d'); focos.push(x, 5.6, z + 1.8); for (const d of [50, 66, 82]) focos.push(x + d % 9, 4.4, via(x) + d);
    for (const k of [-.7, .7]) for (let j = 0; j < 8; j++) { const q = t => { const X = x + 13 * t; return [X, 6.75 - Math.sin(Math.PI * t) * .7, mezcla(z, via(x + 13) - 5.2, t) + k]; }; if (x < 150) cable.push(...q(j / 8), ...q((j + 1) / 8)); } }
  S.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cable, 3)), new T.LineBasicMaterial({ color: '#2a3036', transparent: true, opacity: .55 })));
  const halo = dibujo(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const luces = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(focos, 3)), new T.PointsMaterial({ map: halo, color: '#ffc983', size: 7, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); S.add(luces);

  /* teléfonos y pantalla gigantes: muestran la app real */
  const cargador = new T.TextureLoader(), guardadas = {};
  const textura = nombre => guardadas[nombre] ??= new Promise((ok, mal) => cargador.load(IMG(nombre + '.webp'), t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, mal));
  function equipo(ancha) {
    const w = ancha ? 9.6 : 4.1, h = ancha ? 6 : 8.87, g = new T.Group(), m = .22;
    const c = new T.ExtrudeGeometry(redondo(w + m * 2, h + m * 2, ancha ? .4 : .68), { depth: .4, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 8 }); c.translate(0, 0, -.42);
    const cuerpo = new T.Mesh(c, new T.MeshLambertMaterial({ color: '#15191b' })); cuerpo.castShadow = true;
    const ge = new T.ShapeGeometry(redondo(w, h, ancha ? .22 : .5), 8), p = ge.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / w + .5, p.getY(i) / h + .5); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const pan = new T.Mesh(ge, new T.MeshBasicMaterial({ color: '#26302f', fog: false })); pan.position.z = .06; g.add(cuerpo, pan); g.userData = { pan, h }; return g;
  }
  const movil = [], P = PARADAS.map((p, i) => {
    const g = new T.Group(), z = via(p.x) - 6.4; g.position.set(p.x, 0, z); S.add(g);
    const eq = equipo(p.ancha); eq.position.set(p.ancha ? 6.6 : 6.4, (p.ancha ? 1.5 : .9) + eq.userData.h / 2, p.ancha ? 1.9 : 2.5); eq.rotation.y = p.ancha ? -.16 : -.2; g.add(eq); eq.traverse(o => { o.userData.parada = i; });
    if (p.ancha) for (const k of [3, 10.2]) caja(L, p.x + k, 0, z + (k > 5 ? 2.5 : 1.3), .35, 1.6, .35, '#15191b'); else caja(L, p.x + 6.4, 0, z + 2.4, 2.2, .75, 1, '#15191b', -.2);
    return { ...p, i, g, eq, z, cual: 0, brillo: 1 };
  });
  async function pantalla(i, k = P[i].cual) { const p = P[i]; p.cual = (k + p.pantallas.length) % p.pantallas.length; const cual = p.cual; try { const t = await textura(p.pantallas[cual]); if (cual !== p.cual) return; const m = p.eq.userData.pan.material; m.map = t; m.color.set('#fff'); m.needsUpdate = true; pide(); } catch { /* sin imagen: queda la pantalla apagada */ } }
  const grupoL = (i, f) => { const l = new Lote(), v = new Lote(); f(l, v); const m = l.malla(mate); m.castShadow = m.receiveShadow = true; P[i].g.add(m); if (v.p.length) { const k = v.malla(new T.MeshLambertMaterial({ color: '#6fa0ae', emissive: '#ffc46b', emissiveIntensity: 0 })); P[i].g.add(k); P[i].vid = k.material; } return m; };
  const suelta = (g, f, sombra = true) => { const l = new Lote(); f(l); const m = l.malla(mate); m.castShadow = sombra; g.add(m); return m; };
  const letrero = (i, t, w, h, x, y, z, f, c) => { const m = rotulo(t, w, h, f, c); m.position.set(x, y, z); P[i].g.add(m); return m; };

  /* 1. Bodega: las cajas pasan por el lector y se ponen en verde */
  grupoL(0, (l, v) => {
    caja(l, -3.4, 0, -4, 13, 5.6, 7.6, '#145056'); for (let k = -9.4; k < 3; k += .8) caja(l, k, 0, -.16, .16, 5.6, .12, '#1b626a'); fronton(l, -3.4, 5.6, -4, 13, 1.5, 7.6, '#145056'); techo(l, -3.4, 5.6, -4, 13, 1.5, 7.6, '#dfe5e6', .5);
    for (const x of [-7.4, -3]) { caja(l, x, 0, -.1, 3.2, 3.5, .3, '#f2f4f2'); caja(l, x, .1, .05, 2.8, 3.1, .12, '#0a2023'); } v.pon(new T.PlaneGeometry(2.8, 1), '#fff', M(-7.4, 2.6, .13)); v.pon(new T.PlaneGeometry(2.8, 1), '#fff', M(-3, 2.6, .13));
    caja(l, -3.2, .75, 2.1, 11.4, .16, 1.3, '#2b3336'); for (let x = -8.4; x < 2.6; x += 2.1) for (const z of [1.6, 2.6]) caja(l, x, 0, z, .14, .75, .14, '#6b7478');
    for (const z of [1.2, 3]) caja(l, -3, .1, z, .3, 3, .22, '#ff6a1a'); caja(l, -3, 3, 2.1, .5, .4, 2.1, '#ff6a1a');
    for (const [x, y] of [[0, 0], [1.15, 0], [.55, .95], [0, 1.9]]) caja(l, x + .5, y + .15, .9, 1.05, .9, 1, '#c99a62'); caja(l, 1, 0, .9, 2.6, .15, 1.3, '#94714a');
  }); letrero(0, 'BODEGA', 5.2, 1.1, -5.2, 4.75, .04, '#f2f4f2', '#0c3539');
  const cajas = [], visto = suelta(P[0].g, l => { for (const z of [1.1, 3.1]) tubo(l, -3, 3.4, z, .16, .4, '#2ee6a0', 8); }, false); visto.material = new T.MeshBasicMaterial({ color: '#26e39a' });
  for (let k = 0; k < 6; k++) { const m = suelta(P[0].g, l => { caja(l, 0, 0, 0, 1.15, .95, .95, '#d2a369'); caja(l, 0, .3, .48, .62, .42, .04, '#ffffff'); caja(l, 0, .955, 0, .22, .01, .96, '#e8c795'); }); m.position.set(0, .92, 2.1); cajas.push(m); }
  const listo = cajas.map(m => { const t = suelta(m, l => { l.pon(new T.CylinderGeometry(.42, .42, .1, 16), '#2ee6a0', M(0, 1.7, .3, 0, Math.PI / 2)); l.pon(new T.BoxGeometry(.09, .24, .05), '#07362a', M(-.13, 1.64, .37, 0, 0, .75)); l.pon(new T.BoxGeometry(.09, .46, .05), '#07362a', M(.09, 1.71, .37, 0, 0, -.7)); }, false); return t; });
  movil.push(s => { cajas.forEach((m, k) => { const u = ((s * .085 + k / 6) % 1); m.position.x = mezcla(-8.7, 2.4, u); const w = tope((u - .515) * 14, 0, 1); listo[k].scale.setScalar(Math.max(.001, w)); m.scale.setScalar(tope(Math.min(u * 16, (1 - u) * 16), .001, 1)); }); visto.material.color.set((s * .085 * 6 + .1) % 1 < .3 ? '#26e39a' : '#8a3b17'); });

  /* 2. Panadería: horno encendido y sellos ALTO EN girando en el techo */
  grupoL(1, (l, v) => {
    caja(l, -3, 0, -3, 9, 4, 6, '#f4e7d0'); fronton(l, -3, 4, -3, 9, 2.3, 6, '#f4e7d0'); techo(l, -3, 4, -3, 9, 2.3, 6, '#b3341f', .55); caja(l, -5.6, 5, -4, 1.1, 3, 1.1, '#9a5a44'); caja(l, -5.6, 7.9, -4, 1.4, .25, 1.4, '#7a4434');
    caja(l, -.2, 0, .04, 1.5, 2.6, .12, '#7a3b22'); caja(l, -4.4, .7, .05, 5, 2, .12, '#7a3b22'); v.pon(new T.PlaneGeometry(4.6, 1.7), '#fff', M(-4.4, 1.7, .13));
    for (let k = 0; k < 8; k++) l.pon(new T.BoxGeometry(.95, .1, 1.5), k % 2 ? '#fff8ec' : '#b3341f', M(-6.6 + k * .95, 3, .72, 0, .42));
    for (let k = 0; k < 4; k++) l.pon(new T.SphereGeometry(.42, 7, 5), k % 2 ? '#d58a3c' : '#c97830', M(-6 + k * 1.05, 1.15, .22, 0, 0, 0, [1.05, .65, .6]));
    caja(l, -3.4, 4.1, .5, 5.9, 1.45, .2, '#4b1409'); caja(l, 1.2, 0, 1.4, 1.5, .8, .9, '#94714a'); l.pon(new T.SphereGeometry(.55, 8, 6), '#d58a3c', M(1.2, 1.05, 1.4, 0, 0, 0, [1.15, .7, .8]));
  }); letrero(1, 'PANADERÍA', 5.6, 1.15, -3.4, 4.85, .62, '#7a2213', '#fff8ec');
  const sellos = ['CALORÍAS', 'AZÚCARES', 'SODIO'].map((t, k) => { const f = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, .2, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ color: '#0b0b0b' })); const cara = new T.Mesh(new T.CircleGeometry(1, 8, Math.PI / 8), new T.MeshBasicMaterial({ map: dibujo(256, 256, g => { g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); for (let a = 0; a < 9; a++) g.lineTo(128 + 112 * Math.cos(Math.PI / 8 + a * Math.PI / 4), 128 + 112 * Math.sin(Math.PI / 8 + a * Math.PI / 4)); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 40px ${LETRA}`; g.fillText('ALTO EN', 128, 118); g.font = `800 34px ${LETRA}`; g.fillText(t, 128, 160); }) })); cara.position.z = .11; const o = new T.Group(); o.add(f, cara); o.position.set(-4.6 + k * 2.4, 7.6, .9); f.castShadow = true; P[1].g.add(o); return o; });
  const humo = [...Array(6)].map(() => { const m = new T.Mesh(new T.IcosahedronGeometry(.6, 1), new T.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .6 })); P[1].g.add(m); return m; });
  movil.push(s => { sellos.forEach((o, k) => { const c = (s * .22) % 4, cae = k === 1 ? tope((c - 2) * 3, 0, 1) * tope((4 - c) * 3, 0, 1) : 0; o.scale.setScalar(Math.max(.001, 1 - cae)); o.rotation.y = Math.sin(s * .9 + k) * .28; o.position.y = 7.6 + Math.sin(s * 1.3 + k) * .1; }); humo.forEach((m, k) => { const u = (s * .16 + k / 6) % 1; m.position.set(-5.6 + u * u * 7, 8.3 + u * 4, -4); m.scale.setScalar(.5 + u * 1.5); m.material.opacity = .55 * (1 - u); }); });

  /* 3. Supermercado: carteles hechos con la app en la vitrina y en el techo */
  grupoL(2, (l, v) => {
    caja(l, -3.4, 0, -3.8, 14, 5, 7.6, '#f7f3e6'); caja(l, -3.4, 4.1, -3.6, 14.5, 1.5, 8.2, '#ffc61a'); caja(l, -3.4, 5.6, -3.6, 14.7, .16, 8.4, '#10264d'); caja(l, -3.4, .4, .02, 12.8, 3.4, .1, '#10264d'); v.pon(new T.PlaneGeometry(12.4, 3), '#fff', M(-3.4, 2.1, .09));
    for (const x of [-7, -1.4]) { tubo(l, x, 5.7, -3, .13, 1.4, '#4a5560'); } caja(l, -4.2, 7, -3, 7.6, 5, .3, '#10264d');
    for (const [x, c] of [[-9, '#e4572e'], [-8.1, '#f2a541'], [1.7, '#7fb069'], [2.6, '#e4572e']]) { caja(l, x, 0, 1.2, .85, .7, .8, '#94714a'); for (let k = 0; k < 4; k++) l.pon(new T.IcosahedronGeometry(.2, 0), c, M(x - .22 + (k % 2) * .44, .82, 1.02 + (k >> 1) * .36)); }
  }); letrero(2, 'SUPERMERCADO', 7.6, 1, -3.4, 4.85, .52, '#ffc61a', '#10264d');
  const vit = [1, 2, 3, 4].map((k, j) => { const m = new T.Mesh(new T.PlaneGeometry(2.8, 1.813), new T.MeshBasicMaterial({ color: '#ffc61a' })); m.position.set(-8 + j * 3.05, 2.15, .16); P[2].g.add(m); return m; });
  const valla = new T.Mesh(new T.PlaneGeometry(7.2, 4.662), new T.MeshBasicMaterial({ color: '#ffc61a' })); valla.position.set(-4.2, 9.5, -2.82); P[2].g.add(valla);
  let carteles = null; const cargaCarteles = () => carteles ??= Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(k => textura('cartel-' + k))).then(t => { vit.forEach((m, j) => { m.material.map = t[j]; m.material.color.set('#fff'); m.material.needsUpdate = true; }); valla.material.color.set('#fff'); valla.userData.t = t; valla.material.map = t[4]; valla.material.needsUpdate = true; pide(); return t; }).catch(() => {});
  let ult = -1; movil.push(s => { const t = valla.userData.t; if (!t) return; const u = (s / 3.2) % 1, k = 4 + Math.floor(s / 3.2) % 4; valla.scale.x = u > .92 ? Math.max(.01, (1 - u) / .08) : u < .08 ? Math.max(.01, u / .08) : 1; if (k !== ult) { ult = k; valla.material.map = t[k]; } });

  /* 4. Ruta: tres clientes con su marca en el mapa */
  grupoL(3, (l, v) => {
    [[-8.4, '#86b3b8', '#c0392b'], [-3.2, '#e8c46a', '#2f6f8f'], [1.6, '#f3ead8', '#3f7d58']].forEach(([x, m, t], k) => { caja(l, x, 0, -2.4, 4, 2.9, 4, m); fronton(l, x, 2.9, -2.4, 4, 1.5, 4, m); techo(l, x, 2.9, -2.4, 4, 1.5, 4, t, .35); caja(l, x - 1, 0, -.36, .9, 1.9, .1, '#3b2c25'); caja(l, x + .7, .85, -.36, 1.7, 1.3, .1, '#fbf8f0'); v.pon(new T.PlaneGeometry(1.5, 1.1), '#fff', M(x + .7, 1.5, -.29)); caja(l, x + .7, 2.25, .1, 2, .12, .9, t); });
  });
  const marcas = [-8.4, -3.2, 1.6].map(x => { const m = new T.Mesh((() => { const l = new Lote(); l.pon(new T.SphereGeometry(.95, 14, 10), '#fff', M(0, 2.3, 0)); l.pon(new T.ConeGeometry(.82, 1.9, 14), '#fff', M(0, .98, 0, 0, Math.PI)); return l.malla(mate).geometry; })(), new T.MeshLambertMaterial({ color: '#ff6a1a' })); m.position.set(x, 5, -1.6); m.castShadow = true; const c = new T.Mesh(new T.CircleGeometry(.5, 20), new T.MeshBasicMaterial({ color: '#fff' })); c.position.set(0, 2.35, .93); m.add(c); P[3].g.add(m); return m; });
  movil.push(s => { const c = (s * .5) % 5; marcas.forEach((m, k) => { const d = c - k - .6, si = d > 0; m.material.color.set(si ? '#17915a' : '#ff6a1a'); m.position.y = 4.9 + (d > 0 && d < .6 ? Math.sin(d / .6 * Math.PI) * 1.1 : 0); m.rotation.y = d > 0 && d < .6 ? d / .6 * Math.PI * 2 : 0; }); });

  /* 5. Almacén: los pedidos salen escritos del teléfono */
  grupoL(4, (l, v) => {
    caja(l, -3.6, 0, -3, 9.4, 3.9, 6, '#d9572f'); caja(l, -3.6, 3.9, -2.9, 9.8, .5, 6.4, '#fff2df'); caja(l, -3.6, 4.4, .02, 6.4, 1.5, .3, '#a83211'); caja(l, -6, .6, .04, 3.4, 2.1, .12, '#fff2df'); caja(l, -1.6, 0, .04, 1.4, 2.7, .12, '#5a2414'); caja(l, .2, .6, .04, 1.3, 2.1, .12, '#fff2df'); v.pon(new T.PlaneGeometry(3.1, 1.8), '#fff', M(-6, 1.65, .12)); v.pon(new T.PlaneGeometry(1.05, 1.8), '#fff', M(.2, 1.65, .12));
    caja(l, -7.8, 0, 1.3, .9, 1, .8, '#2b6cb0'); caja(l, -6.7, 0, 1.3, .9, 1, .8, '#e0b23a'); for (let k = 0; k < 6; k++) caja(l, -7.95 + k * .34, 1, 1.3, .14, .5, .14, '#f3f5f5');
  }); letrero(4, 'ALMACÉN DOÑA ROSA', 6, 1.1, -3.6, 5.15, .19, '#a83211', '#fff2df');
  const globos = [['1 display galletas de avena', '#e3f7e4'], ['1 display jugo de naranja', '#e3f7e4'], ['Total: $23.760', '#25d366']].map(([t, f], k) => { const w = 6.2, h = 1.25, tx = dibujo(512, 104, (g, W, H) => { g.fillStyle = f; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 26); g.fill(); g.fillStyle = '#0a2a1a'; g.font = `${k === 2 ? 800 : 600} 33px ${LETRA}`; g.textBaseline = 'middle'; g.fillText(t, 28, H / 2 + 2); }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, fog: false })); P[4].g.add(m); return m; });
  movil.push(s => { const c = (s * .55) % 6; globos.forEach((m, k) => { const d = tope((c - k * .8 - .2) * 2.2, 0, 1), e = suave(d) * tope((6 - c) * 3, 0, 1); m.position.set(mezcla(4, -1.4, suave(d)), 9.6 - k * 1.45, 2.2); m.scale.setScalar(Math.max(.001, e)); m.material.opacity = e; }); });

  /* 6. Soporte de redes: antena, ondas y equipos que pasan de rojo a verde */
  grupoL(5, (l, v) => {
    caja(l, -4.2, 0, -3, 7.6, 6.2, 6, '#1a5fc4'); caja(l, -4.2, 6.2, -3, 8, .35, 6.4, '#0a3478'); caja(l, -1.8, 0, .04, 1.4, 2.5, .12, '#08275a'); for (const x of [-6.7, -4.2, -1.8]) for (const y of x === -1.8 ? [3.7] : [.9, 3.7]) { caja(l, x, y, .04, 1.7, 1.6, .12, '#e8f0fb'); v.pon(new T.PlaneGeometry(1.45, 1.35), '#fff', M(x, y + .8, .12)); }
    for (const [x, z] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) l.pon(new T.CylinderGeometry(.05, .08, 6.4, 5), '#d8dde0', M(-6.2 + x * .7, 9.7, -3 + z * .7)); for (let y = 7; y < 12.6; y += 1.05) caja(l, -6.2, y, -3, .7, .07, .7, y % 2 > 1 ? '#ff6a1a' : '#fff'); tubo(l, -6.2, 12.8, -3, .05, 1.5, '#fff', 5);
  }); letrero(5, 'SOPORTE DE REDES', 5.6, .8, -4.2, 2.95, .1, '#1a5fc4', '#ffffff');
  const ondas = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, .09, 6, 40), new T.MeshBasicMaterial({ color: '#2ee6a0', transparent: true })); m.position.set(-6.2, 14, -2.6); P[5].g.add(m); return m; });
  const puertos = [0, 1, 2, 3, 4].map(k => { const g = new T.Group(); suelta(g, l => { caja(l, 0, 0, 0, 1.05, .95, .5, '#10151c'); }); const m = new T.Mesh(new T.PlaneGeometry(.7, .5), new T.MeshBasicMaterial({ color: '#e23b3b' })); m.position.set(0, .48, .26); g.add(m); g.position.set(-7.4 + k * 1.35, .1, 1.7); P[5].g.add(g); return m; });
  movil.push(s => { const c = (s * .6) % 7, ok = c > 5; ondas.forEach((m, k) => { const u = (s * .35 + k / 3) % 1; m.scale.setScalar(.3 + u * 3.6); m.material.opacity = 1 - u; m.material.color.set(ok ? '#2ee6a0' : '#ff6b4a'); }); puertos.forEach((m, k) => m.material.color.set(c > k + .5 ? '#2ee6a0' : k % 2 ? '#ff9f2e' : '#e23b3b')); });

  /* 7. Minimarket: neón y boleta interna que baja al cerrar la caja */
  grupoL(6, (l, v) => {
    caja(l, -4.6, 0, -3, 9.6, 4.2, 6, '#bfe3d2'); caja(l, -4.6, 4.2, -2.9, 10, .45, 6.4, '#0a5f48'); caja(l, -6.4, .5, .04, 5, 2.4, .12, '#0a3428'); caja(l, -2, 0, .04, 1.5, 2.8, .12, '#0a3428'); v.pon(new T.PlaneGeometry(4.7, 2.1), '#fff', M(-6.4, 1.7, .12)); v.pon(new T.PlaneGeometry(1.2, 1.7), '#fff', M(-2, 1.75, .12)); caja(l, -5.4, 4.65, -.4, 5.8, 1.7, .3, '#0a3428');
    for (let k = 0; k < 6; k++) { caja(l, -8.2 + k * .7, .62, .14, .5, .5 + (k % 3) * .2, .08, ['#e4572e', '#ffc61a', '#1a5fc4', '#17915a', '#fff', '#c96b4b'][k]); }
  });
  const neon = letrero(6, 'MINIMARKET', 5.4, 1.3, -5.4, 5.5, -.23, '#0a3428', '#7dffc9');
  const tira = dibujo(256, 1024, (g, W, H) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b2321'; g.font = `800 30px ${LETRA}`; g.fillText('CIERRE DE CAJA', 14, 60); g.font = `500 26px ${LETRA}`; [['Efectivo', '186.400'], ['Tarjetas', '241.750'], ['Transfer.', '73.900'], ['Ventas', '63'], ['Diferencia', '0']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 14, 130 + i * 50); g.textAlign = 'right'; g.fillText(b, W - 14, 130 + i * 50); }); g.textAlign = 'left'; g.fillRect(14, 372, W - 28, 3); g.font = `800 34px ${LETRA}`; g.fillText('$502.050', 14, 424); for (let i = 0; i < 30; i++) g.fillRect(18 + i * 7.4, 470, i % 3 ? 3 : 5, 70); });
  tira.wrapT = T.ClampToEdgeWrapping; tira.repeat.set(1, .55); const papel = new T.Mesh(new T.PlaneGeometry(2.1, 4.6).translate(0, -2.3, 0), new T.MeshBasicMaterial({ map: tira, side: T.DoubleSide })); papel.position.set(.2, 5, 1.3); P[6].g.add(papel); suelta(P[6].g, l => { caja(l, .2, 4.9, 1.1, 2.7, .9, 1, '#20282a'); caja(l, .2, 0, .9, .4, 4.9, .3, '#20282a'); });
  movil.push(s => { const c = (s * .28) % 2, u = suave(tope(c * 1.4, 0, 1)); papel.scale.y = Math.max(.01, u); tira.repeat.y = .55 * u; tira.offset.y = 1 - .55 * u; neon.material.color.setScalar(Math.sin(s * 9) > .97 ? .55 : 1); });

  /* el camión de la marca */
  const camion = new T.Group(), ruedas = []; camion.scale.setScalar(.84); S.add(camion);
  { const cu = suelta(camion, l => { caja(l, -1, .75, 0, 4.4, 2.7, 2.2, '#fbfaf5'); caja(l, 2, .75, 0, 1.5, 1.95, 2.05, '#ff6a1a'); caja(l, 2.6, .75, 0, .9, .95, 2, '#ff6a1a'); caja(l, 0, .5, 0, 6, .3, 1.9, '#20282a'); caja(l, 3.05, .8, 0, .1, .35, 1.7, '#20282a'); caja(l, 2.1, 1.75, 0, 1.36, .75, 2.1, '#1d3a44'); }); cu.receiveShadow = true;
    const marca = dibujo(512, 256, g => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 512, 256); g.save(); g.translate(18, 42); g.scale(2.45, 2.45); for (const [c, d] of [['#17915a', 'M4 58 24 6h13L18 58z'], ['#ff6a1a', 'M60 58 40 6H27l19 52z'], ['#ffc61a', 'M21.5 40h21l3.3 9H18.2z']]) { g.fillStyle = c; g.fill(new Path2D(d)); } g.restore(); g.fillStyle = '#101715'; g.font = `800 82px ${LETRA}`; g.fillText('valdivia', 168, 183); });
    for (const k of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(4.2, 2.1), new T.MeshLambertMaterial({ map: marca })); m.position.set(-1, 2.15, k * 1.115); if (k < 0) m.rotation.y = Math.PI; camion.add(m); }
    for (const x of [-2.2, 2]) for (const z of [-1, 1]) { const r = suelta(camion, l => { l.pon(new T.CylinderGeometry(.56, .56, .4, 14).rotateX(Math.PI / 2), '#171b1d'); l.pon(new T.BoxGeometry(.5, .16, .42), '#c9ced0'); }); r.position.set(x, .56, z); ruedas.push(r); }
  }
  const faros = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([3.2, 1.05, .7, 3.2, 1.05, -.7], 3)), new T.PointsMaterial({ map: halo, color: '#fff0c4', size: 4, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); camion.add(faros);
  const haz = new T.Mesh(new T.ConeGeometry(2.6, 11, 18, 1, true).rotateZ(Math.PI / 2).translate(8.6, .9, 0), new T.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); camion.add(haz);

  /* barco, nubes, gaviotas y banderas: todo se mueve con el viento */
  const barco = suelta(S, l => { caja(l, 0, 0, 0, 22, 2.4, 5, '#b8352a'); caja(l, 0, 2.4, 0, 21, .5, 4.8, '#f5f3ec'); caja(l, -6, 2.9, 0, 6, 4, 4, '#f5f3ec'); caja(l, -6, 6.9, 0, 3, 1.2, 3, '#ff6a1a'); for (let k = 0; k < 4; k++) caja(l, 1 + k * 2.6, 2.9, 0, 2.3, 1.6, 3.4, ['#17915a', '#1a5fc4', '#ffc61a', '#b8352a'][k]); }, false); barco.position.set(20, -1.7, -84);
  suelta(S, l => { for (let k = 0; k < 9; k++) { caja(l, 38, .6, -34 - k * 4, 3.4, .25, 4, '#8a6b50'); for (const x of [-1.4, 1.4]) tubo(l, 38 + x, -2.5, -34 - k * 4, .18, 3.2, '#6b5240', 5); } }, false);
  const nubes = [...Array(11)].map((_, i) => { const m = suelta(S, l => { for (let k = 0; k < 4; k++) l.pon(new T.IcosahedronGeometry(azar(2.6, 4.6), 1), '#ffffff', M(k * 4.4 - 6, azar(-.6, .8), azar(-1, 1), azar(3), 0, 0, [1.5, .52, .8])); }, false); m.material = new T.MeshLambertMaterial({ color: '#fff', fog: false, transparent: true, opacity: .92 }); m.position.set(-170 + i * 31, azar(27, 44), azar(-110, -70)); return m; });
  const gaviotas = [...Array(7)].map((_, i) => { const g = new T.Group(); for (const k of [1, -1]) { const a = new T.Mesh(new T.PlaneGeometry(1.5, .42).translate(.75, 0, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide })); a.scale.x = k; g.add(a); } g.userData = { f: i * 1.7, r: azar(9, 24), y: azar(12, 19), x: -84 + i * 28 }; S.add(g); return g; });
  const banderas = [[-10.9, 2, '#1a5fc4'], [3.9, 2, '#ff6a1a'], [-9.6, 6, '#ff6a1a']].map(([x, i, c]) => { const l = new Lote(); tubo(l, x, 0, .6, .07, 7.6, '#f1f1ec', 6); P[i].g.add(l.malla(mate)); const m = new T.Mesh(new T.PlaneGeometry(2.3, 1.3, 8, 1).translate(1.15, 0, 0), new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, 6.8, .6); P[i].g.add(m); m.userData.b = m.geometry.attributes.position.array.slice(); return m; });

  const ciudad = L.malla(mate); ciudad.castShadow = ciudad.receiveShadow = true; S.add(ciudad);
  const vr = resto.malla(new T.MeshLambertMaterial({ color: '#7fa9b4', emissive: '#ffbd5e', emissiveIntensity: 0 })); S.add(vr);

  /* cámaras: 0 portada, 1 a 7 paradas, 8 la ciudad de noche */
  let W = 1, H = 1, alto = false, fuera = 0;
  const vista = k => {
    if (k === 0) return alto ? { p: [-34, 22, 64], m: [-26, 6, -12], f: 34 } : { p: [-55, 18, 50], m: [-35, 9.5, -12], f: 34 };
    if (k === 8) return alto ? { p: [142, 66, 92], m: [26, 0, -14], f: 52 } : { p: [92, 44, 104], m: [4, 1, -8], f: 40 };
    const q = P[k - 1], z = q.z; if (alto) return q.ancha ? { p: [q.x + 6.4, 9, z + 46], m: [q.x + 5.6, 5.4, z], f: 32 } : { p: [q.x + 6, 9.5, z + 43], m: [q.x + 3.5, 5.6, z], f: 32 };
    return { p: [q.x + 7, 12, z + (q.ancha ? 40 : 35)], m: [q.x + (q.ancha ? 1.8 : -.6), 5.4, z], f: 29 };
  };
  let V = []; const correr = [0, 0];
  function medir() {
    const r = escena.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h) return; if (w === W && h === H) return;
    W = w; H = h; alto = W / H < .95; R.setPixelRatio(Math.min(devicePixelRatio || 1, escala)); R.setSize(W, H, false); cam.aspect = W / H; V = PARADAS.map((_, i) => i).concat(7, 8).map(vista); pide();
  }
  let escala = 1.75, t = 0, meta = 0, mx = 0, my = 0, sucio = 3, vivo = true, elegidas = null; const pide = () => { sucio = 3; };

  const A = new T.Vector3(), B = new T.Vector3(), qp = new T.Vector3(), cA = new T.Color(), col = new T.Color();
  let xCam = null;
  function pinta(s, dt) {
    const i = Math.min(7, Math.floor(t)), k = suave(tope((t - i - .42) / .5, 0, 1)), a = V[i], b = V[i + 1], la = LUZ[i], lb = LUZ[i + 1]; if (!a) return;
    A.fromArray(a.p).lerp(qp.fromArray(b.p), k); B.fromArray(a.m).lerp(qp.fromArray(b.m), k); const salto = Math.sin(Math.PI * k) * (i > 0 && i < 7 ? 1 : 0); A.y += salto * 2.6; A.z += salto * 5;
    cam.position.set(A.x + mx * 1.6, A.y - my * .9, A.z); cam.lookAt(B); cam.fov = mezcla(a.f, b.f, k);
    /* deja libre la zona donde va el texto */
    const mt = t <= 0 ? 0 : t < 1 ? k : t > 7 ? 1 - k : 1; correr[0] = alto ? 0 : -.17 * mt * W; correr[1] = alto ? mezcla(-.02, .19, mt) * H : 0; if (alto && t > 7) correr[1] = mezcla(.19, .17, k) * H; cam.setViewOffset(W, H, correr[0], correr[1], W, H);
    uC.a.value.copy(la.a).lerp(lb.a, k); uC.h.value.copy(la.h).lerp(lb.h, k); S.fog.color.copy(uC.h.value).lerp(uC.a.value, .12); const lejos = t > 7 ? k : t < 1 ? 1 - k : 0; S.fog.near = mezcla(62, 120, lejos); S.fog.far = mezcla(215, 330, lejos);
    sol.color.copy(la.s).lerp(lb.s, k); sol.intensity = mezcla(la.f, lb.f, k); relleno.intensity = mezcla(la.r, lb.r, k); relleno.color.copy(cA.set('#dcefff')).lerp(uC.a.value, .35); const noche = mezcla(la.n, lb.n, k);
    sol.target.position.set(B.x, 0, B.z); sol.position.set(B.x + mezcla(la.p[0], lb.p[0], k), mezcla(la.p[1], lb.p[1], k), B.z + mezcla(la.p[2], lb.p[2], k)); sol.castShadow = t < 7.6 && sombras;
    cielo.position.copy(cam.position).setY(0); estrellas.position.copy(cielo.position); estrellas.material.opacity = tope((noche - .6) * 2.4, 0, .9); luces.material.opacity = noche * .95; vr.material.emissiveIntensity = noche * (elegidas ? .35 : 1.05);
    mar.material.color.set('#2c7a94').lerp(col.set('#0d2c46'), noche); nubes.forEach(m => m.material.color.set('#ffffff').lerp(uC.h.value, .25 + noche * .5));
    /* el camión llega a cada parada junto con la cámara */
    const xs = [-94, ...P.map(p => p.x - (alto ? -1 : 3.4)), 104], xc = mezcla(xs[i], xs[i + 1], k); camion.position.set(xc, .06, via(xc) + 1.35); camion.rotation.y = rumboVia(xc); if (xCam !== null) ruedas.forEach(r => { r.rotation.z -= (xc - xCam) / .56; }); xCam = xc; camion.position.y += Math.abs(Math.sin(xc * 2.2)) * .035;
    faros.material.opacity = noche * .9; haz.material.opacity = noche * .07;
    P.forEach((p, j) => { const si = elegidas && t > 7.5 ? elegidas.has(p.id) : true; p.brillo += ((si ? 1 : .16) - p.brillo) * Math.min(1, dt * 5); const m = p.eq.userData.pan.material; if (m.map) m.color.setScalar(p.brillo * (noche > .8 ? 1 : 1)); if (p.vid) p.vid.emissiveIntensity = noche * 1.5 * p.brillo * (elegidas && si ? 1.35 : 1); const fin = t > 7 ? k : 0, alza = 1 + fin * (elegidas ? si ? .95 : .1 : .45); p.eq.rotation.y = mezcla(p.ancha ? -.16 : -.2, Math.atan2(A.x - p.x, A.z - p.z) * .85, fin); p.eq.scale.setScalar(p.eq.scale.x + (alza - p.eq.scale.x) * Math.min(1, dt * 6)); if (Math.abs(p.brillo - (si ? 1 : .16)) > .01) pide(); p.g.visible = Math.abs(p.x - A.x) < 74 || t > 6.9 || t < 1; });
    movil.forEach((f, j) => { if (Math.abs(t - 1 - j) < 1.1 || lejos > .3) f(s); });
    barco.position.x = 60 - (s * .9) % 190; barco.position.y = -1.7 + Math.sin(s * .8) * .16; barco.rotation.z = Math.sin(s * .6) * .012; nubes.forEach(m => { m.position.x += dt * 1.5; if (m.position.x > 190) m.position.x = -180; });
    gaviotas.forEach(g => { const u = g.userData, w = s * .3 + u.f; g.position.set(u.x + Math.cos(w) * u.r, u.y + Math.sin(w * 1.7), -14 + Math.sin(w) * u.r * .5); g.rotation.y = -w - Math.PI / 2; const f = Math.sin(s * 6 + u.f) * .5; g.children[0].rotation.z = f; g.children[1].rotation.z = -f; g.visible = noche < .75; });
    banderas.forEach(m => { const p = m.geometry.attributes.position, b = m.userData.b; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(b[j * 3] * 2.6 - s * 7) * .22 * b[j * 3] / 2); p.needsUpdate = true; });
    if (!quieto) { for (let j = 0; j < olas.count; j++) { const x = base[j * 3], z = base[j * 3 + 2]; olas.setY(j, Math.sin(x * .16 + s * 1.2) * .34 + Math.sin(z * .28 - s * .9 + x * .05) * .34); } olas.needsUpdate = true; }
    R.render(S, cam);
  }
  let antes = 0, reloj = 0, lentos = 0, cuadros = 0, suma = 0, sombras = true;
  function ciclo(ahora) {
    requestAnimationFrame(ciclo); if (!vivo || document.hidden || manual) { antes = ahora; return; } const real = ahora - antes, dt = Math.min(.05, real / 1000); antes = ahora;
    if (quieto) { const d = Math.round(meta); if (d !== t) { t = d; sucio = 2; } if (sucio-- <= 0) return; pinta(6.2, .05); return; }
    reloj += dt; t += (meta - t) * (1 - Math.exp(-dt * 6)); if (Math.abs(meta - t) < .0005) t = meta; pinta(reloj, dt);
    /* si el teléfono va lento, baja la definición antes que la fluidez */
    if (real < 200) { suma += real; if (++cuadros === 50) { const m = suma / 50; cuadros = suma = 0; if (m > 25 && ++lentos <= 4) { if (escala > 1) { escala = Math.max(1, escala - .4); W = 0; medir(); } else if (sombras) { sombras = false; R.shadowMap.enabled = false; mate.needsUpdate = true; } } } }
  }
  let manual = false;
  new ResizeObserver(medir).observe(escena); medir();
  new IntersectionObserver(e => { vivo = e[0].isIntersecting; }, { rootMargin: '80px' }).observe(escena);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !quieto) addEventListener('pointermove', e => { mx += ((e.clientX / innerWidth - .5) * 2 - mx) * .08; my += ((e.clientY / innerHeight - .5) * 2 - my) * .08; }, { passive: true });

  /* tocar un teléfono gigante cambia su pantalla; de noche, lleva a esa app */
  const rayo = new T.Raycaster(), pun = new T.Vector2(), cual = e => { const r = lienzo.getBoundingClientRect(); pun.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rayo.setFromCamera(pun, cam); const h = rayo.intersectObjects(P.filter(p => p.g.visible).map(p => p.eq), true)[0]; return h ? h.object.userData.parada : -1; };
  const oyentes = [];
  lienzo.addEventListener('click', e => { const i = cual(e); if (i >= 0) oyentes.forEach(f => f(i, t > 7.4)); });
  lienzo.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lienzo.style.cursor = cual(e) >= 0 ? 'pointer' : ''; });
  requestAnimationFrame(ciclo);

  await Promise.allSettled([pantalla(0), pantalla(1), pantalla(2), cargaCarteles()]); medir(); pide();
  const api = {
    ir(v) { meta = tope(v, 0, 8); pide(); const i = Math.round(meta) - 1; for (const k of [i, i + 1, i - 1]) if (P[k] && !P[k].pedida) { P[k].pedida = true; pantalla(k); } if (i >= 1) cargaCarteles(); if (i >= 5) P.forEach((p, k) => { if (!p.pedida) { p.pedida = true; pantalla(k); } }); },
    pantalla(i, d = 1) { return pantalla(i, P[i].cual + d); }, enciende(ids) { elegidas = ids && ids.length ? new Set(ids) : null; pide(); }, alTocar: f => oyentes.push(f),
    /* solo para revisar: congela un momento exacto */
    async foto(v, s = 6.2) { manual = true; await Promise.all([...P.keys()].map(k => pantalla(k)).concat(cargaCarteles())); t = meta = v; W = 0; medir(); for (let j = 0; j < 25; j++) pinta(s, .05); },
  };
  alListo?.(api); return api;
}

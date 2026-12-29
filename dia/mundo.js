/* La calle de Avaldivia en 3D. © 2026 Anibal Valdivia.
   Los modelos y su luz (día y noche) se calculan antes con Blender (_vitrina/modelo); aquí se dibujan, se mezclan según la hora y se mueven. */
import * as T from './lib/three.module.min.js';
const AQUI = import.meta.url, IMG = n => new URL('../apps/img/' + n, AQUI).href, CALLE = n => new URL('calle/' + n, AQUI).href;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mezcla = (a, b, k) => a + (b - a) * k, tope = (v, a, b) => Math.min(b, Math.max(a, v)), suave = k => k * k * (3 - 2 * k), paso = (a, b, v) => suave(tope((v - a) / (b - a), 0, 1));
export const PARADAS = [
  { id: 'agroscan', pantallas: ['agroscan-1', 'agroscan-2', 'agroscan-3', 'agroscan-4'] },
  { id: 'etiquetas', pantallas: ['etiquetas-1', 'etiquetas-2', 'etiquetas-3', 'etiquetas-4'] },
  { id: 'carteleria', pantallas: ['carteleria-1', 'carteleria-2'] },
  { id: 'rumbo', pantallas: ['rumbo-1', 'rumbo-3', 'rumbo-2', 'rumbo-4', 'rumbo-5'] },
  { id: 'catalogo', pantallas: ['catalogo-2', 'catalogo-1', 'catalogo-3'] },
  { id: 'redes', pantallas: ['redes-1', 'redes-2', 'redes-4', 'redes-3'] },
  { id: 'pos', ancha: true, pantallas: ['pos-1', 'pos-2', 'pos-3', 'pos-4'] },
].map((p, i) => ({ ...p, x: -78 + 26 * i }));
/* cada momento: cielo alto, horizonte, tinte del sol, cuánto día, cuánta noche, sol (x, y), nubes */
const LUZ = [
  ['#2b4a86', '#ffb184', '#ffb48e', .66, .9, [.55, .05], '#ffcfb0'],
  ['#4d8cc9', '#ffe0b5', '#ffe2bd', .95, .12, [-.7, .16], '#fff0dc'],
  ['#3f8fd8', '#dbeef5', '#fff4e2', 1.05, 0, [-.6, .3], '#ffffff'],
  ['#3388da', '#cfeaf6', '#fffaf0', 1.1, 0, [-.4, .42], '#ffffff'],
  ['#2f84d6', '#cdeaf6', '#ffffff', 1.12, 0, [-.1, .5], '#ffffff'],
  ['#3585d0', '#d8edf2', '#fff6e4', 1.08, 0, [.3, .4], '#ffffff'],
  ['#4a86c4', '#ffe3b6', '#ffdfaf', .95, .1, [.55, .2], '#fff0da'],
  ['#34498c', '#ffa57c', '#ffb893', .42, 1.6, [.3, .045], '#ff9f86'],
  ['#0a1734', '#26507a', '#8fb0e8', .1, 2.5, [-.3, .5], '#33496f'],
].map(([a, h, s, d, n, p, c]) => ({ a: new T.Color(a), h: new T.Color(h), s: new T.Color(s), d, n, p, c: new T.Color(c) }));

const U = { dia: { value: new T.Color() }, noche: { value: 0 }, hor: { value: new T.Color() }, alto: { value: new T.Color() }, sol: { value: new T.Vector3() }, solc: { value: new T.Color() }, nube: { value: new T.Color() }, t: { value: 0 }, bruma: { value: new T.Vector2(70, 330) } };
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const BRUMA = 'float b=smoothstep(bruma.x,bruma.y,vD);c=mix(c,hor,b*.86);';
const mate = () => new T.ShaderMaterial({ uniforms: { ...U, k: { value: new T.Color(1, 1, 1) } }, vertexShader: `attribute vec3 dia_,noche_;uniform vec3 dia,k;uniform float noche;varying vec3 vC;varying float vD;void main(){vC=(dia_*dia_*4.*dia+noche_*noche_*4.*noche)*k;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`, fragmentShader: `varying vec3 vC;varying float vD;uniform vec3 hor;uniform vec2 bruma;void main(){vec3 c=vC;${BRUMA}gl_FragColor=vec4(c,1.);${FIN}}` });
const mSuelo = (d, n) => new T.ShaderMaterial({ uniforms: { ...U, d: { value: d }, n: { value: n } }, vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 vU;varying float vD;uniform sampler2D d,n;uniform vec3 dia,hor;uniform float noche;uniform vec2 bruma;void main(){vec3 a=texture2D(d,vU).rgb,e=texture2D(n,vU).rgb;vec3 c=a*a*4.*dia+e*e*4.*noche;${BRUMA}gl_FragColor=vec4(c,1.);${FIN}}` });
const RUIDO = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}';
function dibujo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const LETRA = 'Archivo, system-ui, sans-serif', plano = o => new T.MeshBasicMaterial({ toneMapped: false, ...o });

async function trae(nombre) {
  const r = await fetch(CALLE(nombre + '.bin')); if (!r.ok) throw new Error(nombre); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const nc = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, nc))), u = new Uint8Array(b, 4 + nc), n = c.v, pos = new Float32Array(n * 3), dia = new Uint8Array(n * 3), noc = new Uint8Array(n * 3); let o = 0;
  for (let k = 0; k < 3; k++) { let s = 0; const e = (c.hi[k] - c.lo[k]) / 65535; for (let i = 0; i < n; i++) { s = (s + u[k * n + i] + (u[(3 + k) * n + i] << 8)) & 65535; pos[i * 3 + k] = c.lo[k] + s * e; } } o = 6 * n;
  for (const a of [dia, noc]) { for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < n; i++) { s = (s + u[o++]) & 255; a[i * 3 + k] = s; } } }
  const idx = new Uint32Array(c.i); let s = 0; for (let i = 0; i < c.i; i++) { const z = u[o + i] | (u[o + c.i + i] << 8) | (u[o + 2 * c.i + i] << 16); s += (z >>> 1) ^ -(z & 1); idx[i] = s; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('dia_', new T.BufferAttribute(dia, 3, true)); g.setAttribute('noche_', new T.BufferAttribute(noc, 3, true)); g.setIndex(new T.BufferAttribute(idx, 1)); g.userData = c; return g;
}

export async function crear(escena, toques, avance) {
  const lienzo = escena.querySelector('canvas'), R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .92;
  await Promise.race([document.fonts?.load('800 40px Archivo'), new Promise(r => setTimeout(r, 1200))]);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1.5, 700), cargador = new T.TextureLoader(), tex = {};
  let sucio = 3; const pide = () => { sucio = 3; };
  const textura = (url, srgb = true) => tex[url] ??= new Promise((ok, mal) => cargador.load(url, t => { t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, mal));

  /* cielo con nubes que corren, sol y estrellas */
  const cielo = new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 hor,alto,sol,solc,nube;uniform float t,noche;${RUIDO}void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,alto,pow(smoothstep(0.,.42,y),.72));float s=max(dot(v,normalize(sol)),0.);float cl=1.-smoothstep(1.5,2.3,noche);c+=solc*(pow(s,7.)*.20+pow(s,60.)*.4+smoothstep(.9994,.9998,s)*1.2)*cl;vec2 q=v.xz/(y+.16)*1.15+vec2(t*.012,0.);float n=fbm(q*1.5),m=fbm(q*1.5+sol.xz*.12);float a=smoothstep(.50,.78,n)*smoothstep(.015,.14,y);vec3 k=nube*mix(.86,1.1,smoothstep(-.1,.14,n-m+.04));c=mix(c,mix(k,hor,.22),a*.82);if(noche>1.6){vec2 u=v.xy*260.,g=floor(u);float e=step(.985,h2(g))*smoothstep(.34,.0,length(fract(u)-.5))*smoothstep(.05,.3,y)*(1.-a);c+=vec3(e*(noche-1.6)*1.1*(.6+.4*sin(t*2.+g.x)));}gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); S.add(cielo);
  /* el Estrecho: refleja el cielo y brilla hacia el sol */
  const mar = new T.Mesh(new T.PlaneGeometry(900, 260).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;varying float vD;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 q=viewMatrix*p;vD=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec3 w;varying float vD;uniform vec3 hor,alto,sol,solc;uniform float t,noche;uniform vec2 bruma;${RUIDO}float ol(vec2 p){return fbm(p*vec2(.09,.3)+vec2(t*.16,t*.08))+.35*fbm(p*vec2(.31,.8)-vec2(t*.2,t*.11));}void main(){vec2 p=w.xz;float e=.35;float a=ol(p),b=ol(p+vec2(e,0.)),g=ol(p+vec2(0.,e));vec3 n=normalize(vec3((a-b)*.6,1.,(a-g)*.6));vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);vec3 r=reflect(-v,n);vec3 cs=mix(hor,alto,smoothstep(0.,.5,r.y));vec3 pr=mix(vec3(.018,.12,.17),vec3(.004,.014,.035),smoothstep(.5,2.2,noche));vec3 c=mix(pr,cs,.16+.74*f);c+=solc*pow(max(dot(r,normalize(sol)),0.),90.)*1.6*(1.-smoothstep(1.6,2.3,noche));c+=vec3(.8)*smoothstep(.98,1.15,a)*.05*(1.-min(noche,1.2)*.7);float bb=smoothstep(bruma.x,bruma.y*1.15,vD);c=mix(c,hor,bb*.7);gl_FragColor=vec4(c,1.);${FIN}}` })); mar.position.set(0, -1.3, -160); S.add(mar);

  /* tramos de la calle */
  const mMate = mate(), vidrio = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform vec3 hor,alto;uniform float noche;${RUIDO}void main(){vec3 v=normalize(cameraPosition-w);float s=(w.x+v.x*7.)*.55+w.y*.8;float f=smoothstep(.62,.7,fract(s*.34))*(1.-smoothstep(.86,.92,fract(s*.34)))+.5*smoothstep(.2,.24,fract(s*.34))*(1.-smoothstep(.29,.33,fract(s*.34)));float a=(.10+.20*f)*(1.-smoothstep(.5,2.2,noche)*.7);gl_FragColor=vec4(mix(hor,vec3(1.),.4),a);\n#include <colorspace_fragment>\n}` });
  const Z0 = -5.7, Z1 = 10, gSuelo = (() => { const p = [], u = [], ix = []; for (const [a, b, y] of [[Z0, -3.1, .16], [-3.1, 3.3, 0], [3.3, Z1, .1]]) { const k = p.length / 3; p.push(-13, y, a, 13, y, a, 13, y, b, -13, y, b); const v = z => 1 - (z - Z0) / (Z1 - Z0); u.push(0, v(a), 1, v(a), 1, v(b), 0, v(b)); ix.push(k, k + 3, k + 2, k, k + 2, k + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; })();
  const tramos = {}; let hechos = 0;
  async function tramo(i, xs) {
    if (tramos[i]) return tramos[i];
    return tramos[i] = (async () => { const [g, d, n] = await Promise.all([trae('t' + i), textura(CALLE(`s${i}d.webp`), false), textura(CALLE(`s${i}n.webp`), false)]), ms = mSuelo(d, n), v = g.userData.vid ?? [], gv = new T.BufferGeometry(); gv.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); gv.setIndex(v.flatMap((_, k) => [0, 1, 2, 0, 2, 3].map(a => a + k * 4)));
      for (const x of xs) { const o = new T.Group(); o.position.x = x; o.add(new T.Mesh(g, mMate), new T.Mesh(gSuelo, ms)); const c = new T.Mesh(gv, vidrio); c.renderOrder = 2; o.add(c); S.add(o); } avance?.(++hechos); pide(); })();
  }
  const pieza = {}; const usa = async n => pieza[n] ??= trae(n);
  const [gCam, gRue, gCaja, gPin, gCel, gMon, gAuto, gFon] = await Promise.all(['camion', 'rueda', 'caja', 'pin', 'celular', 'monitor', 'auto', 'fondo'].map(usa));
  { const p = gFon.attributes.position, d = gFon.attributes.dia_.array, n = gFon.attributes.noche_.array; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 9.5 && p.getY(i) < .4) [1.2, 1.12, 1.3].forEach((k, j) => { d[i * 3 + j] = Math.min(255, d[i * 3 + j] * k); n[i * 3 + j] = Math.min(255, n[i * 3 + j] * 1.3); }); }
  S.add(new T.Mesh(gFon, mMate));

  /* sombra suave para lo que se mueve */
  const tSom = dibujo(128, 128, g => { g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(26, 26, 76, 76, 12); g.fill(); }), sombra = (w, d, a = .5) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tSom, transparent: true, opacity: a, depthWrite: false })); m.renderOrder = 1; return m; };
  const halo = dibujo(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.14, 'rgba(255,255,255,.42)'); r.addColorStop(.45, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const luzP = (pts, col, tam) => { const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.PointsMaterial({ map: halo, color: col, size: tam, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.renderOrder = 4; return m; };
  const faroles = luzP(await fetch(CALLE('faroles.json')).then(r => r.json()).then(l => l.flat()), '#ffc98a', 4.6); S.add(faroles);
  const neones = luzP(PARADAS.flatMap((p, i) => [[-5.3, 5.2], [-3.3, 4.75], [-4.6, 9.4], [-3, 3.3], [-3.7, 5], [-3.75, 3.3], [-5.2, 5.2]][i].reduce((a, v, k) => (k ? [p.x + a[0], v, -4.4] : [v]), [])), '#ffd9a8', 11); S.add(neones);

  /* paradas: pantallas gigantes con la app real y lo que se anima en cada una */
  const movil = [], P = PARADAS.map((p, i) => {
    const g = new T.Group(); g.position.x = p.x; S.add(g); const e = new T.Group(), w = p.ancha ? 9.6 : 4.1, h = p.ancha ? 6 : 8.87; e.position.set(p.ancha ? 8.3 : 7.2, p.ancha ? 2.1 : 1.75, p.ancha ? -4.6 : -4.3); const mc = mate(), cuerpo = new T.Mesh(p.ancha ? gMon : gCel, mc);
    const s = new T.Shape(), r = p.ancha ? .16 : .42, X = -w / 2, Y = .25; s.moveTo(X + r, Y); s.lineTo(X + w - r, Y); s.absarc(X + w - r, Y + r, r, -Math.PI / 2, 0); s.lineTo(X + w, Y + h - r); s.absarc(X + w - r, Y + h - r, r, 0, Math.PI / 2); s.lineTo(X + r, Y + h); s.absarc(X + r, Y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(X, Y + r); s.absarc(X + r, Y + r, r, Math.PI, Math.PI * 1.5);
    const gs = new T.ShapeGeometry(s, 8), q = gs.attributes.position, uv = []; for (let k = 0; k < q.count; k++) uv.push((q.getX(k) - X) / w, (q.getY(k) - Y) / h); gs.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); const pan = new T.Mesh(gs, plano({ color: '#1d2a2c' })); pan.position.z = .29; e.add(cuerpo, pan); g.add(e);
    const pie = new T.Mesh(new T.BoxGeometry(p.ancha ? 5 : 1.7, 2, .7), plano({ color: '#1a1f21', toneMapped: true })); pie.position.set(e.position.x, p.ancha ? 1.1 : .95, e.position.z - .05); g.add(pie); const so = sombra(p.ancha ? 12.5 : 6.6, 3.2, .55); so.position.set(e.position.x + .3, .175, e.position.z + .35); g.add(so); g.traverse(o => { o.userData.parada = i; }); return { ...p, i, g, e, pan, mc, cual: 0, brillo: 1 };
  });
  async function pantalla(i, k = P[i].cual) { const p = P[i], cual = p.cual = (k + p.pantallas.length) % p.pantallas.length; try { const t = await textura(IMG(p.pantallas[cual] + '.webp')); if (cual !== p.cual) return; p.pan.material.map = t; p.pan.material.color.set('#fff'); p.pan.material.needsUpdate = true; p.giro = 1; pide(); } catch { /* sin imagen queda apagada */ } }

  { /* 1. cajas por la cinta */
    const mv = new T.Mesh(new T.CircleGeometry(.36, 28), plano({ map: dibujo(96, 96, g => { g.fillStyle = '#19c98a'; g.fillRect(0, 0, 96, 96); g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(27, 50); g.lineTo(42, 65); g.lineTo(70, 34); g.stroke(); }) }));
    const l = [...Array(7)].map(() => { const o = new T.Group(), v = mv.clone(); v.position.set(0, 1.15, .1); o.add(new T.Mesh(gCaja, mMate), v); o.position.set(0, 1.02, -4.05); P[0].g.add(o); return [o, v]; });
    const haz = new T.Mesh(new T.PlaneGeometry(.06, 1.35), new T.MeshBasicMaterial({ color: '#2effb0', transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); haz.position.set(-3.1, 1.7, -3.4); haz.scale.x = 3; P[0].g.add(haz);
    movil.push(s => { let on = 0; l.forEach(([o, v], k) => { const u = (s * .07 + k / 7) % 1, x = o.position.x = mezcla(-9, 2.2, u); o.scale.setScalar(tope(Math.min(u, 1 - u) * 22, .001, 1)); const c = tope((x + 2.75) * 3, 0, 1); v.scale.setScalar(Math.max(.001, c < 1 ? c * 1.25 : 1)); v.position.y = 1.12 + Math.sin(s * 2 + k) * .03; on = Math.max(on, 1 - Math.min(1, Math.abs(x + 3.1) * 1.6)); }); haz.material.opacity = .25 + on * .75; });
  }
  { /* 2. sellos y humo del horno */
    const f = t => dibujo(320, 320, g => { const oc = (r, c, l) => { g.beginPath(); for (let a = 0; a < 8; a++) g.lineTo(160 + r * Math.cos(Math.PI / 8 + a * Math.PI / 4), 160 + r * Math.sin(Math.PI / 8 + a * Math.PI / 4)); g.closePath(); g.fillStyle = c; l ? (g.strokeStyle = c, g.lineWidth = l, g.stroke()) : g.fill(); }; oc(160, '#0c0c0c'); oc(144, '#fff', 8); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 50px ${LETRA}`; g.fillText('ALTO EN', 160, 150); g.font = `800 ${t.length > 7 ? 41 : 48}px ${LETRA}`; g.fillText(t, 160, 202); });
    const l = ['CALORÍAS', 'AZÚCARES', 'SODIO'].map((t, k) => { const o = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, .22, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), plano({ color: '#1b1b1b' })), a = new T.Mesh(new T.CircleGeometry(1.0, 8, Math.PI / 8), plano({ map: f(t) })); a.position.z = .115; o.add(c, a); o.position.set(-5.6 + k * 2.35, 7.75, -5.4); P[1].g.add(o); return o; });
    const h = [...Array(7)].map(() => { const m = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#fff', transparent: true, depthWrite: false })); P[1].g.add(m); return m; });
    movil.push(s => { l.forEach((o, k) => { const c = (s * .22) % 4, z = k === 1 ? tope((c - 2) * 3, 0, 1) * tope((4 - c) * 3, 0, 1) : 0; o.scale.setScalar(Math.max(.001, 1 - z)); o.rotation.y = Math.sin(s * .8 + k) * .3; o.position.y = 7.75 + Math.sin(s * 1.2 + k) * .1; }); h.forEach((m, k) => { const u = (s * .11 + k / 7) % 1; m.position.set(-6.2 + u * u * 6, 8.8 + u * 3.6, -10.2); m.scale.setScalar(1 + u * 4.2); m.material.opacity = .5 * (1 - u) * Math.min(1, u * 8); m.material.color.copy(U.nube.value); }); });
  }
  /* 3. carteles reales en vitrina y techo */
  const vit = [0, 1, 2, 3].map(j => { const m = new T.Mesh(new T.PlaneGeometry(1.62, 1.05), plano({ color: '#ffc61a' })); m.position.set([-9.72, -7.97, -6.22, .32][j], 2.55, -5.3); P[2].g.add(m); return m; }), valla = new T.Mesh(new T.PlaneGeometry(7.75, 5.02), plano({ color: '#ffc61a' })); valla.position.set(-4.6, 9.6, -7.68); P[2].g.add(valla);
  let carteles = null; const cargaCarteles = () => carteles ??= Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(k => textura(IMG(`cartel-${k}.webp`)))).then(t => { [...vit, valla].forEach((m, j) => { m.material.map = t[j]; m.material.color.set('#fff'); m.material.needsUpdate = true; }); valla.userData.t = t; pide(); }).catch(() => {});
  movil.push(s => { const t = valla.userData.t; if (!t) return; const u = (s / 3.6) % 1; valla.scale.x = u > .93 ? Math.max(.01, (1 - u) / .07) : u < .07 ? Math.max(.01, u / .07) : 1; valla.material.map = t[4 + Math.floor(s / 3.6) % 4]; });
  { /* 4. clientes en el mapa */
    const ch = dibujo(96, 96, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 47, 0, 7); g.fill(); g.strokeStyle = '#17915a'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(28, 50); g.lineTo(43, 64); g.lineTo(69, 34); g.stroke(); });
    const l = [-8.6, -2.95, 2.05].map(x => { const o = new T.Group(), m = mate(), a = new T.Mesh(new T.CircleGeometry(.46, 28), new T.MeshBasicMaterial({ color: '#fff', toneMapped: false })), b = new T.Mesh(new T.CircleGeometry(.46, 28), new T.MeshBasicMaterial({ map: ch, transparent: true, toneMapped: false })); a.position.set(0, 2.38, .82); b.position.set(0, 2.38, .83); o.add(new T.Mesh(gPin, m), a, b); o.position.set(x, 5.6, -6.4); P[3].g.add(o); return { o, m, a, b }; }), na = new T.Color('#ff5a10'), ve = new T.Color('#0f9a58');
    movil.push(s => { const c = (s * .45) % 5.4; l.forEach(({ o, m, b }, k) => { const d = c - k - .5, si = d > 0, z = tope(d / .6, 0, 1); m.uniforms.k.value.copy(si ? ve : na); b.visible = si; o.position.y = 5.5 + (z < 1 ? Math.sin(z * Math.PI) * 1.1 : 0) + Math.sin(s * 1.6 + k) * .06; o.rotation.y = z < 1 ? suave(z) * Math.PI * 2 : 0; }); });
  }
  { /* 5. el pedido llega escrito */
    const l = [['1 display galletas de avena', '#ffffff'], ['1 display jugo de naranja', '#ffffff'], ['Total: $23.760', '#25d366']].map(([t, f], k) => { const m = new T.Mesh(new T.PlaneGeometry(6.4, 1.3), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: dibujo(640, 130, (g, W, H) => { g.shadowColor = 'rgba(0,30,20,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = f; g.beginPath(); g.roundRect(14, 10, W - 28, H - 30, 26); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#082418'; g.font = `${k === 2 ? 800 : 600} 40px ${LETRA}`; g.textBaseline = 'middle'; g.fillText(t, 44, H / 2 - 3); }) })); m.renderOrder = 5; P[4].g.add(m); return m; });
    movil.push(s => { const c = (s * .5) % 6; l.forEach((m, k) => { const d = tope((c - k * .8 - .2) * 2.2, 0, 1), e = suave(d) * tope((6 - c) * 3, 0, 1); m.position.set(mezcla(5, -1.3, suave(d)), 9.9 - k * 1.28, -3.6); m.scale.setScalar(Math.max(.001, e)); m.material.opacity = e; }); });
  }
  { /* 6. señal de la antena y equipos */
    const an = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.93, 1, 64), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.position.set(-6.4, 15.65, -8.6); P[5].g.add(m); return m; }), le = [0, 1, 2, 3, 4].map(k => { const m = new T.Mesh(new T.PlaneGeometry(.66, .36), plano({})); m.position.set(-8 + k * 1.15, .47, -3.82); P[5].g.add(m); return m; }), ll = le.map(m => { const h = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); h.position.copy(m.position); h.position.z += .1; h.scale.setScalar(1.7); P[5].g.add(h); return h; });
    movil.push(s => { const c = (s * .55) % 7.5; an.forEach((m, k) => { const u = (s * .32 + k / 3) % 1; m.scale.setScalar(.4 + u * 3.4); m.material.opacity = (1 - u) * .9; m.material.color.set(c > 5 ? '#12b877' : '#ff4b33'); }); le.forEach((m, k) => { const o = c > k + .5 ? '#2ee6a0' : k % 2 ? '#ff9f2e' : '#ff4433'; m.material.color.set(o); ll[k].material.color.set(o); ll[k].material.opacity = .35 + .25 * Math.sin(s * 5 + k); }); });
  }
  { /* 7. boleta interna del cierre */
    const t = dibujo(300, 620, (g, W, H) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b2321'; g.textAlign = 'center'; g.font = `800 32px ${LETRA}`; g.fillText('CIERRE DE CAJA', W / 2, 54); g.font = `500 28px ${LETRA}`; [['Efectivo', '186.400'], ['Tarjetas', '241.750'], ['Transfer.', '73.900'], ['Ventas', '63'], ['Diferencia', '0']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 18, 124 + i * 52); g.textAlign = 'right'; g.fillText(b, W - 18, 124 + i * 52); }); g.fillRect(18, 372, W - 36, 3); g.textAlign = 'left'; g.font = `800 34px ${LETRA}`; g.fillText('Total', 18, 424); g.textAlign = 'right'; g.fillText('$502.050', W - 18, 424); for (let i = 0; i < 34; i++) g.fillRect(24 + i * 7.5, 470, i % 3 ? 3 : 5, 84); });
    const m = new T.Mesh(new T.PlaneGeometry(2.1, 4.34, 1, 24).translate(0, -2.17, 0), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, toneMapped: false })), b = new T.Mesh(gCaja, mate()); b.material.uniforms.k.value.set('#3a4a4a'); b.scale.set(2.9, 1.3, 1.2); b.position.set(-.35, 5.7, -4.25); m.position.set(-.35, 5.75, -3.65); P[6].g.add(m, b); const p = m.geometry.attributes.position, z = p.array.slice();
    movil.push(s => { const u = suave(tope(((s * .24) % 2) * 1.4, 0, 1)); t.repeat.y = Math.max(.01, u); m.scale.y = Math.max(.01, u); for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(z[j * 3 + 1] * 1.5 + s * 1.5) * .07 * -z[j * 3 + 1] * .4); p.needsUpdate = true; });
  }

  /* camión de la marca y un auto que pasa */
  const camion = new T.Group(), ruedas = []; S.add(camion); { const m = new T.Mesh(gCam, mMate); camion.add(m); const marca = dibujo(640, 340, g => { g.save(); g.translate(20, 78); g.scale(3, 3); for (const [c, d] of [['#17915a', 'M4 58 24 6h13L18 58z'], ['#ff6a1a', 'M60 58 40 6H27l19 52z'], ['#ffc61a', 'M21.5 40h21l3.3 9H18.2z']]) { g.fillStyle = c; g.fill(new Path2D(d)); } g.restore(); g.fillStyle = '#101715'; g.font = `800 104px ${LETRA}`; g.fillText('valdivia', 204, 252); });
    const lona = new T.MeshBasicMaterial({ map: marca, transparent: true }); camion.userData.lona = lona; const pl = new T.Mesh(new T.PlaneGeometry(4.3, 2.28), lona); pl.position.set(-1.1, 2.3, 1.145); camion.add(pl); for (const x of [-2.35, 2.15]) for (const z of [-.93, .93]) { const r = new T.Mesh(gRue, mMate); r.position.set(x, .56, z); camion.add(r); ruedas.push(r); } const so = sombra(9.4, 4.4, .75); so.position.set(0, .03, .2); camion.add(so); }
  const focos = luzP([3.35, 1.15, .8, 3.35, 1.15, -.8], '#fff0c8', 3.4); camion.add(focos); const pozo = sombra(9, 5, 0); pozo.material = new T.MeshBasicMaterial({ map: halo, color: '#ffe2a6', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }); pozo.position.set(7.4, .04, 0); camion.add(pozo); camion.scale.setScalar(.82);
  const auto = new T.Group(); auto.add(new T.Mesh(gAuto, mMate)); { const s = sombra(6, 3.4, .7); s.position.y = .03; auto.add(s); } const fAuto = luzP([2.1, .65, .6, 2.1, .65, -.6], '#fff0c8', 2.4); auto.add(fAuto); auto.rotation.y = Math.PI; S.add(auto);
  /* gaviotas */
  const aves = [...Array(9)].map((_, i) => { const g = new T.Group(); for (const k of [1, -1]) { const s = new T.Shape(); s.moveTo(0, .16); s.quadraticCurveTo(.6, .3, 1.25, -.08); s.quadraticCurveTo(.6, .06, 0, -.12); const a = new T.Mesh(new T.ShapeGeometry(s, 5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#f7f9fa', side: T.DoubleSide })); a.scale.x = k; g.add(a); } g.userData = { f: i * 1.7, r: 8 + (i * 7) % 15, y: 11 + (i * 3) % 7, x: -96 + i * 24 }; S.add(g); return g; });

  /* cámara: encuadra lo importante según la forma de la pantalla */
  let W = 1, H = 1, V = [], escala = 2;
  const encuadre = (x, y, an, al, f, dx, dy) => { const a = W / H, th = Math.tan(f * Math.PI / 360), d = Math.max(al / 2 / th, an / 2 / th / a); y += Math.max(0, 2 * d * th - al) * .3; return { p: [x + dx * d, y + dy * d, -4 + d], m: [x, y, -4], f }; };
  const vista = k => k === 0 ? (W / H > 1.6 ? { p: [-101, 6, 7.5], m: [-74, 4.7, -7], f: 34 } : { p: [-101, 6.6, 11.5], m: [-74, 5.2, -5.5], f: 46 }) : k === 8 ? (W / H > 1.6 ? { p: [110, 15, 17], m: [66, 2.6, -8.5], f: 36 } : { p: [110, 17, 20], m: [64, 2.4, -6], f: 48 }) : encuadre(P[k - 1].x + (k === 7 ? 1.7 : .1), k === 6 ? 6.3 : k === 3 ? 5.6 : 5, k === 7 ? 24 : 21.2, k === 6 ? 16 : k === 3 ? 14.6 : 13.6, 28, .06, .13);
  function medir() { const r = escena.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h || (w === W && h === H)) return; W = w; H = h; R.setPixelRatio(Math.min(devicePixelRatio || 1, escala)); R.setSize(W, H, false); cam.aspect = W / H; V = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(vista); pide(); }
  let t = 0, meta = 0, mx = 0, my = 0, vivo = true, elegidas = null, manual = false, xAnt = null; const BLANCO = new T.Color(1, 1, 1), A = new T.Vector3(), B = new T.Vector3(), q = new T.Vector3(), c1 = new T.Color();
  function pinta(s, dt) {
    const i = Math.min(7, Math.floor(t)), k = suave(tope(t - i, 0, 1)), a = V[i], b = V[i + 1], l = LUZ[i], m = LUZ[i + 1]; if (!a) return;
    A.fromArray(a.p).lerp(q.fromArray(b.p), k); B.fromArray(a.m).lerp(q.fromArray(b.m), k); const viaje = Math.sin(Math.PI * k); A.z += viaje * 2.5; A.y += viaje * .8; A.x -= viaje * 1.6; cam.position.set(A.x + mx * 1.3, A.y - my * .7, A.z); cam.fov = mezcla(a.f, b.f, k); cam.updateProjectionMatrix(); cam.lookAt(B);
    const d = mezcla(l.d, m.d, k), n = mezcla(l.n, m.n, k); U.dia.value.copy(l.s).lerp(m.s, k).multiplyScalar(d); U.noche.value = n; U.alto.value.copy(l.a).lerp(m.a, k); U.hor.value.copy(l.h).lerp(m.h, k); U.nube.value.copy(l.c).lerp(m.c, k); U.solc.value.copy(l.s).lerp(m.s, k); U.sol.value.set(mezcla(l.p[0], m.p[0], k), mezcla(l.p[1], m.p[1], k), -.8).normalize(); U.t.value = s; const ex = Math.max(i === 0 ? 1 - k : 0, i === 7 ? k : 0); U.bruma.value.set(80, mezcla(430, 480, ex)); gFon.setDrawRange(0, ex > 0 ? Infinity : 72360 * 3);
    cielo.position.copy(cam.position); mar.position.x = cam.position.x; faroles.material.opacity = tope(n * .8 - .4, 0, 1); neones.material.opacity = tope(n * .6 - .3, 0, 1) * .22; const luzO = tope(d + n * .16, .3, 1); camion.userData.lona.color.setScalar(luzO).multiply(c1.copy(U.solc.value).lerp(BLANCO, .5));
    const xs = [-88, ...P.map(p => p.x + 7.7), 118], xc = mezcla(xs[i], xs[i + 1], k); camion.position.set(xc, Math.abs(Math.sin(xc * 2)) * .02, 2.1); if (xAnt !== null) ruedas.forEach(r => { r.rotation.z -= (xc - xAnt) / .52; }); xAnt = xc; focos.material.opacity = fAuto.material.opacity = tope(n, 0, 1) * .9; pozo.material.opacity = tope(n, 0, 1) * .3;
    auto.position.set(B.x + 34 - (s * 5.5) % 110, 0, -1.55);
    P.forEach((p, j) => { const si = !elegidas || t < 7.4 || elegidas.has(p.id), f = i === 7 ? k : i === 0 ? 1 - k : 0; p.brillo += ((si ? 1 : .1) - p.brillo) * Math.min(1, dt * 5); if (Math.abs(p.brillo - (si ? 1 : .1)) > .01) pide(); if (p.pan.material.map) p.pan.material.color.setScalar(p.brillo); p.giro = Math.max(0, (p.giro ?? 0) - dt * 2.2); p.e.rotation.y = mezcla(-.1, Math.atan2(A.x - p.x - 6.4, A.z + 4.3) * .9, f) + Math.sin(suave(p.giro) * Math.PI) * .5; const z = (p.ancha ? 1 - .32 * (i === 7 ? k : 0) : 1) + (i === 7 && elegidas && si ? k * .3 : 0); p.e.scale.setScalar(p.e.scale.x + (z - p.e.scale.x) * Math.min(1, dt * 6)); p.g.visible = f > 0 || Math.abs(p.x - A.x) < 46; if (p.g.visible && (Math.abs(t - 1 - j) < 1.2 || f > 0)) movil[j](s); });
    aves.forEach(g => { const u = g.userData, w = s * .28 + u.f; g.position.set(u.x + Math.cos(w) * u.r, u.y + Math.sin(w * 1.7), -18 + Math.sin(w) * u.r * .5); g.rotation.y = -w - Math.PI / 2; const f = Math.sin(s * 5.5 + u.f) * .5; g.children[0].rotation.z = f; g.children[1].rotation.z = -f; g.visible = n < 1.6; }); R.render(S, cam);
  }
  let antes = 0, reloj = 0, cuadros = 0, suma = 0;
  function ciclo(ahora) {
    requestAnimationFrame(ciclo); if (!vivo || document.hidden || manual) { antes = ahora; return; } const real = ahora - antes, dt = Math.min(.05, real / 1000); antes = ahora;
    if (quieto) { const d = Math.round(meta); if (d !== t) { t = d; sucio = 2; } if (sucio-- <= 0) return; return pinta(6.2, .05); }
    reloj += dt; t += (meta - t) * (1 - Math.exp(-dt * 11)); if (Math.abs(meta - t) < .0004) t = meta; pinta(reloj, dt);
    if (real < 200) { suma += real; if (++cuadros === 45) { const m = suma / 45; cuadros = suma = 0; if (m > 24 && escala > 1) { escala = Math.max(1, escala - .35); W = 0; medir(); } } }
  }
  new ResizeObserver(medir).observe(escena); medir(); new IntersectionObserver(e => { vivo = e[0].isIntersecting; }, { rootMargin: '40px' }).observe(escena);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !quieto) addEventListener('pointermove', e => { mx += ((e.clientX / innerWidth - .5) * 2 - mx) * .06; my += ((e.clientY / innerHeight - .5) * 2 - my) * .06; }, { passive: true });
  const rayo = new T.Raycaster(), pt = new T.Vector2(), cual = e => { const r = lienzo.getBoundingClientRect(); if (e.clientY > r.bottom) return -1; pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rayo.setFromCamera(pt, cam); const h = rayo.intersectObjects(P.filter(p => p.g.visible).map(p => p.pan), false)[0]; return h ? h.object.userData.parada : -1; }, oyentes = [];
  toques.addEventListener('click', e => { if (e.target.closest('a,button')) return; const i = cual(e); if (i >= 0) oyentes.forEach(f => f(i, t > 7.4 || t < .4)); }); toques.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') toques.style.cursor = cual(e) >= 0 ? 'pointer' : ''; });

  const orden = c => [0, 1, 2, 3, 4, 5, 6].sort((a, b) => Math.abs(a - c) - Math.abs(b - c));
  await Promise.all([tramo(0, [-78]), tramo(1, [-52]), tramo(7, [-104, -130, 104, 130]), pantalla(0), pantalla(1)]); requestAnimationFrame(ciclo); medir(); pide();
  const todo = (async () => { for (const i of orden(Math.max(0, Math.round(meta) - 1))) { await tramo(i, [PARADAS[i].x]).catch(() => {}); pantalla(i); if (i === 2) cargaCarteles(); } })();
  return {
    ir(v) { meta = tope(v, 0, 8); pide(); const i = Math.round(meta) - 1; if (i >= 0 && i < 7) { tramo(i, [PARADAS[i].x]); if (!P[i].pan.material.map) pantalla(i); if (i === 2) cargaCarteles(); } },
    pantalla: (i, d = 1) => pantalla(i, P[i].cual + d), enciende(ids) { elegidas = ids?.length ? new Set(ids) : null; pide(); }, alTocar: f => oyentes.push(f),
    async foto(v, s = 6.2) { manual = true; await todo; await cargaCarteles(); t = meta = v; W = 0; medir(); for (let j = 0; j < 20; j++) pinta(s, .05); },
  };
}

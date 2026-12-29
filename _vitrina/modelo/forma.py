"""Piezas para modelar la calle. Coordenadas: x a la derecha, y arriba, z hacia la cámara."""
import numpy as np, math, bpy, pathlib
AQUI = pathlib.Path(__file__).resolve().parent
rng = np.random.default_rng(11)
def lin(h):
    if not isinstance(h, str): return np.array(h, float)
    c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def giro(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
class Forma:
    def __init__(s): s.v, s.n, s.c, s.d, s.e, s.f, s.k, s.vid, s.let, s.mt, s.hu, s.gente, s.q, s.m, s.pila = [], [], [], [], [], [], 0, [], [], [], [], [], None, 0, [(np.eye(3), np.zeros(3))]
    # transformaciones anidadas: with f.en(x,y,z,ry)
    def en(s, x=0, y=0, z=0, ry=0, esc=1, rx=0, rz=0):
        R, t = s.pila[-1]; r = giro(rx, ry, rz) * esc
        class C:
            def __enter__(_): s.pila.append((R @ r, R @ np.array([x, y, z], float) + t))
            def __exit__(_, *a): s.pila.pop()
        return C()
    def de(s, k):
        """material de lo que se dibuja: 0 liso, 1 madera, 2 zinc, 3 estuco, 4 ladrillo, 5 hoja, 6 en adelante vehículos, 12 cartón, 13 terreno"""
        class C:
            def __enter__(_): _.a = s.m; s.m = k
            def __exit__(_, *a): s.m = _.a
        return C()
    def malla(s, o, col, mat=None, ang=50, borra=True, **k):
        """agrega un objeto de Blender"""
        m = o.data; m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(ang)); m.calc_loop_triangles(); co = np.array([v.co for v in m.vertices]); vi = np.array([t.vertices[:] for t in m.loop_triangles]); li = np.array([t.loops[:] for t in m.loop_triangles]); cn = np.array([c.vector for c in m.corner_normals]); q = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        with s.de(s.m if mat is None else mat): s.mete(q(co[vi].reshape(-1, 3)), q(cn[li].reshape(-1, 3)), np.arange(len(vi)*3).reshape(-1, 3), col, **k)
        if borra: bpy.data.objects.remove(o)
    def mete(s, v, n, f, col, luz=0, luzd=0, var=.04):
        R, t = s.pila[-1]; v = np.asarray(v, float); n = np.asarray(n, float); m = len(v); v0 = v
        n = n @ R.T; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        c = lin(col); c = c * (1 + rng.uniform(-var, var)) if c.ndim == 1 else c
        if 1 <= s.m <= 4: g = (c * [.21, .72, .07]).sum(-1, keepdims=True); c = (c*.76 + g*.24)*.9  # pintura gastada por el clima
        c = np.broadcast_to(np.clip(c, 0, 1), (m, 3)); s.v.append(v @ R.T + t); s.n.append(n); s.c.append(c); s.d.append(c * luzd); s.e.append(c * luz); s.mt.append(np.full(m, s.m)); s.hu.append(np.stack([np.full(m, s.q[0]), *s.q[1](v0)], 1) if s.q else np.zeros((m, 3)))
        s.f.append(np.asarray(f, int) + s.k); s.k += m
    @staticmethod
    def _malla(a, b): i = np.arange(a * b).reshape(a, b); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    def _orienta(s, v, n, f):
        g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = (g * n[f[:, 0]]).sum(1) < 0; f = f.copy(); f[m] = f[m][:, ::-1]; return f
    def caja(s, x, y, z, w, h, d, col, b=.035, paso=.7, luz=0, luzd=0, ry=0, rx=0, rz=0, afina=1, var=.04, sin=''):
        """y = base. b = bisel. afina = achica la parte de arriba. sin = caras que no se ven"""
        H = np.array([w, h, d]) / 2; b = min(b, *(H * .98)); R = giro(rx, ry, rz)
        def eje(k):
            L = 2 * (H[k] - b); n = max(1, int(round(L / paso))); inn = np.linspace(-H[k] + b, H[k] - b, n + 1); return np.concatenate([[-H[k]], inn, [H[k]]]) if b > .012 else inn * H[k] / max(H[k] - b, 1e-6)
        ej = [eje(0), eje(1), eje(2)]
        for a, sg, nom in ((0, 1, 'd'), (0, -1, 'i'), (1, 1, 'a'), (1, -1, 'b'), (2, 1, 'f'), (2, -1, 't')):
            if nom in sin: continue
            u, w_ = [k for k in range(3) if k != a]; U, W = np.meshgrid(ej[u], ej[w_], indexing='ij'); p = np.zeros((U.size, 3)); p[:, u] = U.ravel(); p[:, w_] = W.ravel(); p[:, a] = sg * H[a]
            if b > .012: q = np.clip(p, -(H - b), H - b); n = p - q; n /= np.linalg.norm(n, axis=1, keepdims=True); p = q + b * n
            else: n = np.zeros_like(p); n[:, a] = sg
            f = s._orienta(p, n, s._malla(*U.shape))
            if afina != 1: k = 1 + (afina - 1) * (p[:, 1] / H[1] + 1) / 2; p[:, 0] *= k; p[:, 2] *= k
            s.mete(p @ R.T + [x, y + H[1], z], n @ R.T, f, lin(col) * (1 + rng.uniform(-var, var) * .3), luz, luzd, 0)
    def tubo(s, p, q, r, col, r2=None, lados=8, tapas=True, tramos=1, luz=0, luzd=0):
        p, q = np.array(p, float), np.array(q, float); r2 = r if r2 is None else r2; e = q - p; L = np.linalg.norm(e); e /= L; a = np.cross(e, [0, 0, 1] if abs(e[2]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(e, a)
        t = np.linspace(0, 2 * np.pi, lados + 1); o = np.outer(np.cos(t), a) + np.outer(np.sin(t), b); k = np.linspace(0, 1, tramos + 1); v = np.concatenate([p + e * L * i + o * (r + (r2 - r) * i) for i in k]); n = np.concatenate([o] * (tramos + 1))
        s.mete(v, n, s._orienta(v, n, s._malla(tramos + 1, lados + 1)), col, luz, luzd)
        if tapas:
            for c, rr, nn in ((p, r, -e), (q, r2, e)):
                if rr < .01: continue
                v = np.concatenate([[c], c + o * rr]); n = np.tile(nn, (len(v), 1)); f = np.array([[0, i, i + 1] for i in range(1, lados + 1)]); s.mete(v, n, s._orienta(v, n, f), col, luz, luzd)
    def bola(s, x, y, z, r, col, esc=(1, 1, 1), nx=10, ny=7, ruido=0, luz=0, medio=False, ry=0):
        u = np.linspace(0, 2 * np.pi, nx + 1); w = np.linspace(0 if not medio else 0, np.pi / (2 if medio else 1), ny + 1); W, U = np.meshgrid(w, u, indexing='ij'); d = np.stack([np.sin(W) * np.cos(U), np.cos(W), np.sin(W) * np.sin(U)], -1).reshape(-1, 3)
        k = 1 + ruido * (np.sin(d[:, 0] * 5 + x * 3) * np.sin(d[:, 1] * 6 + z) + .6 * np.sin(d[:, 2] * 9 + x) * np.cos(d[:, 0] * 8)); esc = np.array(esc); v = d * k[:, None] * r * esc; f = s._malla(ny + 1, nx + 1)
        n = np.zeros_like(v); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); [np.add.at(n, f[:, i], g) for i in range(3)]; n = np.where((n * d).sum(1, keepdims=True) < 0, -n, n)
        g2 = n.reshape(ny + 1, nx + 1, 3); m = g2[:, 0] + g2[:, -1]; g2[:, 0] = m; g2[:, -1] = m; g2[0] = g2[0].sum(0); g2[-1] = g2[-1].sum(0) if not medio else g2[-1]; R = giro(0, ry); f = s._orienta(v, g2.reshape(-1, 3), f); s.mete(v @ R.T + [x, y, z], g2.reshape(-1, 3) @ R.T, f, col, luz)
    def plano(s, o, u, w, nu, nw, col, perfil=None, luz=0, luzd=0, var=.03):
        """lámina desde la esquina o, por los vectores u y w. perfil(i, j) -> relieve"""
        o, u, w = (np.array(k, float) for k in (o, u, w)); n = np.cross(u, w); n /= np.linalg.norm(n); a, b = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nw + 1), indexing='ij'); v = o + a[..., None] * u + b[..., None] * w
        N = np.broadcast_to(n, v.shape).copy()
        if perfil is not None: h, dh = perfil(a, b); v = v + h[..., None] * n; N = n - dh[..., None] * u / np.linalg.norm(u)
        v = v.reshape(-1, 3); N = N.reshape(-1, 3); s.mete(v, N, s._orienta(v, N, s._malla(nu + 1, nw + 1)), col, luz, luzd, var)
    def zinc(s, o, u, w, col, onda=.3, alto=.045, paso=.55, var=.03):
        """plancha acanalada; las ondas avanzan por u"""
        L = np.linalg.norm(u); m = max(2, round(L / onda)); nu = m * 5; a_, s.m = s.m, 2
        s.plano(o, u, w, nu, max(1, round(np.linalg.norm(w) / paso)), col, lambda a, b: (alto * np.sin(a * m * 2 * np.pi), alto * m * 2 * np.pi / L * np.cos(a * m * 2 * np.pi)), var=var); s.m = a_
    def tablas(s, o, u, h, col, alto=.26, sale=.045, paso=.6):
        """tinglado de madera: tablas horizontales montadas"""
        o, u = np.array(o, float), np.array(u, float); n = np.cross(u, [0, 1, 0]); n /= np.linalg.norm(n); m = max(1, round(h / alto)); a = h / m; k = max(1, round(np.linalg.norm(u) / paso)); base = lin(col); a_, s.m = s.m, 1
        for i in range(m):
            c = base * (1 + rng.uniform(-.05, .05)); p = o + [0, i * a, 0] + n * sale; s.plano(p, u, np.array([0, a, 0]) - n * sale, k, 1, c, var=0); s.plano(o + [0, i * a, 0], u, n * sale, k, 1, c * .8, var=0) if i else 0
        s.m = a_
    def texto(s, t, x, y, z, alto, col, fondo=.12, luz=0, ry=0, centro=True, rx=0):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(str(AQUI / 'archivo800.ttf'), check_existing=True); cu.size = alto / .7; cu.extrude = fondo / 2; cu.bevel_depth = min(.018, alto * .02); cu.bevel_resolution = 0; cu.resolution_u = 4; cu.align_x = 'CENTER' if centro else 'LEFT'
        o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); co = np.array([v.co for v in m.vertices]); tr = np.array([l.vertices[:] for l in m.loop_triangles]); v = co[tr].reshape(-1, 3); g = np.cross(co[tr[:, 1]] - co[tr[:, 0]], co[tr[:, 2]] - co[tr[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-10; v = v.reshape(-1, 3, 3)[ok].reshape(-1, 3); n = np.repeat(g[ok], 3, 0)
        bpy.data.objects.remove(o); R = giro(rx, ry); s.let.append((s.k, s.k+len(v))); s.mete(v @ R.T + [x, y, z], n @ R.T, np.arange(len(v)).reshape(-1, 3), col, luz, 0, 0)
    def hastial(s, a, b, c, n, col, nu=8, nw=6):
        """triángulo del techo, con puntos interiores para que la luz no se manche"""
        a, b, c = (np.array(k, float) for k in (a, b, c)); u, w = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, .985, nw+1), indexing='ij'); v = ((a+(b-a)*u[..., None])*(1-w[..., None])+c*w[..., None]).reshape(-1, 3); N = np.tile(np.array(n, float), (len(v), 1)); q = s.m; s.m = 1; s.mete(v, N, s._orienta(v, N, s._malla(nu+1, nw+1)), col, var=0); s.m = q
    def cristal(s, x, y, z, w, h, ry=0): R, t = s.pila[-1]; q = np.array([[-w/2, 0, 0], [w/2, 0, 0], [w/2, h, 0], [-w/2, h, 0]]) @ giro(0, ry).T + [x, y, z]; s.vid.append(q @ R.T + t)
    def junta(s): return [np.concatenate(a) for a in (s.v, s.n, s.c, s.d, s.e, s.f)]

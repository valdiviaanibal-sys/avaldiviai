"""La calle: siete paradas de 26 de ancho y un tramo de relleno. Cada función recibe la Forma y dibuja en x local -13..13."""
from forma import *; from vehiculos import aplica
F0 = -5.4  # línea de fachadas
CREMA, BLANCO, NEGRO, ACERO, MADERA = '#f1e6cf', '#f4f1e8', '#1d2224', '#8d979b', '#8a5a36'
NOCHE = '#ffd08a'
def elige(l): return l[rng.integers(len(l))]

# ---------- piezas chicas ----------
def cuerpo(f, nodos, aristas, col, sub=2):
    """malla orgánica a partir de un esqueleto con radios (x, y, z, rx, rz)"""
    m = bpy.data.meshes.new('q'); m.from_pydata([(a[0], -a[2], a[1]) for a in nodos], aristas, []); o = bpy.data.objects.new('q', m); bpy.context.collection.objects.link(o); q = o.modifiers.new('s', 'SKIN'); q.use_smooth_shade = True; q.branch_smoothing = .6
    if not m.skin_vertices: m.skin_vertices.new()
    for k, a in enumerate(nodos): m.skin_vertices[0].data[k].radius = (a[3], a[4]); m.skin_vertices[0].data[k].use_root = k == 0
    u = o.modifiers.new('u', 'SUBSURF'); u.levels = sub; aplica(o); f.malla(o, col, 0, 80)
def persona(f, x, z, ry=0, polera='#d9572f', pantalon='#2c3e57', piel='#c98f6b', pelo='#2e1d14', y=.16, brazo=(.25, .25), gorro=None, falda=False, esc=1.0, lleva=None, mochila=None):
    """cada vértice lleva quién es, qué hueso lo mueve (1 torso, 2 cabeza, 3-4 brazos, 5-6 piernas) y cuánto; el movimiento lo hace mundo.js"""
    if F0 < z and y == .16: z = min(z, -4.25)  # la vereda de afuera queda libre para los que caminan
    q = len(f.gente); f.gente.append([x+f.pila[-1][1][0], z, ry]); sm = lambda a, b, t: (lambda k: k*k*(3-2*k))(np.clip((t-a)/(b-a), 0, 1))
    def hueso(h): f.q = None if h is None else (q, h if callable(h) else (lambda v: (np.full(len(v), h), np.full(len(v), 255))))
    piernas = lambda v: (np.where(v[:, 0] < 0, 5, 6), np.full(len(v), 255)); camisa = lambda v: (np.where(v[:, 0] < 0, 3, 4), 255*np.maximum(sm(.145, .20, np.abs(v[:, 0])), sm(.115, .165, v[:, 2]))*(v[:, 1] < 1.52)); cuello = lambda v: (np.full(len(v), 2), 255*sm(1.44, 1.56, v[:, 1]))
    with f.en(x, y, z, ry, esc):
        hueso(piernas)
        pierna = lambda k, a: [(k*.088, .86, 0, .092, .10), (k*.10, .52, .02+a, .072, .078), (k*.105, .10, -.02+a*.4, .052, .055)]
        a = rng.uniform(-.05, .05); A, B_ = pierna(-1, a), pierna(1, -a); cuerpo(f, [(0, .95, 0, .112, .082), *A, *B_], [(0, 1), (1, 2), (2, 3), (0, 4), (4, 5), (5, 6)], pantalon)
        for k, P in ((-1, A), (1, B_)): f.caja(k*.108, 0, P[2][2]+.055, .10, .10, .27, '#2a221d', .045, .1)
        hueso(1)
        if falda: f.tubo([0, .56, 0], [0, .93, 0], .235, pantalon, .165, 24, False, 3)
        N = [(0, .86, 0, .172, .128), (0, .96, 0, .160, .118), (0, 1.12, .01, .142, .102), (0, 1.30, .015, .165, .115), (0, 1.45, 0, .078, .072)]; E = [(0, 1), (1, 2), (2, 3), (3, 4)]; M = []
        for k, b in zip((-1, 1), brazo):
            h = np.array([k*.185, 1.385, 0]); e = h+np.array([k*(.075-.02*b), -.255+.09*b, .02+.17*b]); d = np.array([-k*.05*b, -.25+.42*b, .05+.2*b]); w = e+d/np.linalg.norm(d)*.24; n = len(N); N += [(*h, .072, .072), (*e, .052, .054), (*(e+(w-e)*.86), .04, .042)]; E += [(3, n), (n, n+1), (n+1, n+2)]; M.append((w, (w-e)/.24))
        hueso(camisa); cuerpo(f, N, E, polera); hueso(cuello); cuerpo(f, [(0, 1.36, 0, .056, .056), (0, 1.48, .006, .052, .054), (0, 1.60, .010, .052, .056)], [(0, 1), (1, 2)], piel, 1)
        for (w, d), k in zip(M, (-1, 1)): hueso(3 if k < 0 else 4); cuerpo(f, [(*(w-d*.05), .032, .03), (*(w+d*.03), .042, .024), (*(w+d*.115), .030, .016), (*(w+d*.05+[-k*.045, 0, .02]), .013, .013)], [(0, 1), (1, 2), (1, 3)], piel, 1)
        w = M[1][0]
        if lleva == 'fono': f.caja(w[0]-.02, w[1]-.02, w[2]+.06, .075, .15, .012, NEGRO, .004, rx=-.5)
        elif lleva == 'tablet': f.caja(w[0]-.08, w[1]-.05, w[2]+.08, .20, .27, .014, NEGRO, .005, rx=-.7); f.caja(w[0]-.08, w[1]-.03, w[2]+.074, .17, .23, .008, '#bfe6da', 0, rx=-.7)
        elif lleva == 'bolsa': f.caja(w[0]+.02, w[1]-.47, w[2], .13, .34, .26, '#cdb48a', .012); [f.tubo([w[0]+.02, w[1]-.14, w[2]+s_*.07], [w[0]+.01, w[1]-.03, w[2]], .006, '#8a6f49', lados=5) for s_ in (-1, 1)]
        if mochila: hueso(1); f.caja(0, 1.02, -.18, .30, .42, .17, mochila, .06, .1); f.caja(0, 1.06, -.275, .20, .20, .05, mochila, .02); [f.tubo([k*.10, 1.42, -.08], [k*.11, 1.40, .105], .018, mochila, lados=6) for k in (-1, 1)]; [f.tubo([k*.11, 1.40, .105], [k*.12, 1.10, .10], .018, mochila, lados=6) for k in (-1, 1)]
        hueso(2); f.bola(0, 1.635, .012, .098, piel, (.80, 1.16, .98), 18, 14); f.bola(0, 1.575, .038, .062, piel, (.92, .85, .95), 14, 10); f.bola(0, 1.615, .112, .016, piel, (.8, 1.3, 1), 8, 6); [f.bola(k*.080, 1.622, .0, .020, piel, (.45, 1.3, .8), 8, 6) for k in (-1, 1)]
        for k in (-1, 1): f.bola(k*.031, 1.645, .092, .0115, '#f3efe9', (1.3, .8, .7), 8, 6); f.bola(k*.031, 1.645, .1, .0065, '#20150f', nx=8, ny=6); f.bola(k*.032, 1.668, .096, .016, pelo, (1.3, .3, .5), 8, 5)
        f.bola(0, 1.578, .097, .020, '#a45f52', (1.25, .28, .45), 8, 5)
        f.bola(0, 1.662, -.012, .104, pelo, (.86, 1.05, 1.0), 18, 10, .03, medio=True); f.bola(0, 1.625, -.040, .092, pelo, (.88, 1.12, .82), 14, 10, .04)
        if falda: f.bola(0, 1.55, -.062, .085, pelo, (.95, 1.5, .6), 12, 9, .06)
        if gorro == 'chef': f.tubo([0, 1.70, 0], [0, 1.79, 0], .097, BLANCO, .10, 20); f.bola(0, 1.83, 0, .135, BLANCO, (1, .55, 1), 16, 9, .05); hueso(1); f.caja(0, .62, .118, .30, .60, .012, BLANCO, .006); hueso(2)
        elif gorro: f.bola(0, 1.675, -.004, .112, gorro, (.92, .95, 1.06), 20, 9, medio=True); f.caja(0, 1.672, .125, .165, .014, .10, gorro, .006, .1)
        hueso(None)
def perro(f, x, z, ry, col='#a8713d'):
    """solo deja su sombra: el que se ve sale de personas.py"""
    q = len(f.gente); f.gente.append([x+f.pila[-1][1][0], z, ry])
    with f.en(x, .16, z, ry):
        T = [(0, .43, -.20, .075, .085), (0, .42, 0, .08, .088), (0, .44, .20, .088, .105), (0, .56, .31, .055, .062), (0, .66, .37, .058, .062), (0, .635, .47, .032, .030)]; N = list(T); E = [(k, k+1) for k in range(5)]
        for k in (-1, 1):
            for b, zz, d in ((2, .20, .02), (0, -.20, -.05)): n = len(N); N += [(k*.075, .27, zz+d*.6, .036, .042), (k*.075, .13, zz+d*.2, .022, .024), (k*.075, .025, zz+.03, .026, .034)]; E += [(b, n), (n, n+1), (n+1, n+2)]
        f.q = (q, lambda v: (np.full(len(v), 1), np.full(len(v), 255))); cuerpo(f, N, E, col); [f.bola(k*.055, .70, .345, .035, '#7a4d28', (.5, 1.5, .9), 10, 8) for k in (-1, 1)]; [f.bola(k*.030, .675, .425, .009, '#120c08', nx=8, ny=6) for k in (-1, 1)]; f.bola(0, .645, .505, .015, '#120c08', nx=8, ny=6); f.tubo([0, .52, .275], [0, .55, .30], .068, '#b3341f', lados=16)
        f.q = (q, lambda v: (np.full(len(v), 7), 255*np.clip((-.24-v[:, 2])/.24, 0, 1))); cuerpo(f, [(0, .46, -.26, .026, .026), (0, .55, -.36, .021, .021), (0, .66, -.41, .013, .013)], [(0, 1), (1, 2)], col); f.q = None
def auto(f, x, z, col, ry=0, furgon=False, y=0):
    with f.en(x, y, z, ry):
        L = 4.1 if not furgon else 4.6
        f.caja(0, .34, 0, L, .62, 1.72, col, .2, .4); f.caja(0, .3, 0, L*.98, .2, 1.76, NEGRO, .08)
        if furgon: f.caja(-.45, .9, 0, L*.78, 1.15, 1.66, col, .22, .4); f.caja(1.45, .9, 0, 1.0, .75, 1.5, NEGRO, .2, afina=.72)
        else: f.caja(-.2, .9, 0, 2.35, .6, 1.5, '#1b2a31', .16, .4, afina=.8); f.caja(-.2, 1.45, 0, 1.85, .08, 1.2, col, .04)
        if not furgon:
            for k in (-.95, -.15, .62): f.caja(k, .92, 0, .09, .54, 1.44, col, .02)
        for k in (-L*.32, L*.32):
            for s in (-1, 1): f.tubo([k, .33, s*.68], [k, .33, s*.9], .33, '#17191a', lados=14); f.tubo([k, .33, s*.9], [k, .33, s*.92], .18, '#b9c0c3', lados=10)
        for s in (-.6, .6): f.caja(L/2-.01, .55, s, .06, .17, .34, '#fff4d8', .03, luz=1.5); f.caja(-L/2+.01, .58, s, .06, .16, .3, '#c22a1e', .03, luz=1)
        f.caja(L/2, .36, 0, .05, .14, .5, BLANCO, 0)
def hojas(f, x, y, z, r, n, tam=.13, esc=(1, 1, 1), cols=('#5d8038', '#71933f', '#4d7034', '#86a24c', '#648844')):
    """copa: núcleo oscuro y cientos de hojas sueltas alrededor"""
    esc = np.array(esc); f.bola(x, y, z, r*.72, '#34491f', esc, 9, 7, .15); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); c = np.array([x, y, z])+d*r*esc*rng.uniform(.68, 1.10, (n, 1))*(1+.16*np.sin(d[:, :1]*7+x)*np.cos(d[:, 1:2]*6+z))
    a = np.cross(d+rng.normal(size=(n, 3))*.8, rng.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(a, d+rng.normal(size=(n, 3))*.5); b /= np.linalg.norm(b, axis=1, keepdims=True); t = tam*rng.uniform(.6, 1.25, (n, 1)); v = np.stack([c-a*t, c-b*t*.42+a*t*.05, c+a*t, c+b*t*.42+a*t*.05], 1).reshape(-1, 3); m = d*.8+rng.normal(size=(n, 3))*.35; k = np.arange(n)[:, None]*4
    col = np.stack([lin(q) for q in cols])[rng.integers(0, len(cols), n)]*rng.uniform(.72, 1.25, (n, 1))
    ge = np.cross(v[1::4]-v[0::4], v[2::4]-v[0::4]); ge /= np.linalg.norm(ge, axis=1, keepdims=True); ge *= np.sign((ge*d).sum(1, keepdims=True)+1e-6); m = (ge*.55+d*.7).repeat(4, 0); F = np.concatenate([k+[0, 1, 2], k+[0, 2, 3]])
    with f.de(5): f.mete(v, m, f._orienta(v, m, F), np.clip(col.repeat(4, 0), 0, 1), var=0)
def arbol(f, x, z, s=1, y=.1, n=150):
    with f.en(x, y, z, rng.uniform(-.25, .25), s):
        p = [np.array([0, 0, 0.]), np.array([.10, .55, .02]), np.array([.30, 1.2, -.03]), np.array([.78, 2.0, .05]), np.array([1.3, 2.6, 0])]
        for a, b, r1, r2 in zip(p, p[1:], (.24, .17, .145, .11), (.17, .145, .11, .07)): f.tubo(a, b, r1, '#5a4636', r2, 10, False, 3)
        C = ((1.45, 2.95, 0, .62), (2.15, 3.05, .25, .52), (.75, 2.9, .3, .55), (1.2, 3.35, -.25, .5), (1.9, 3.4, -.15, .46), (.3, 2.6, -.2, .42), (2.75, 2.95, -.05, .4), (1.6, 2.75, .55, .44), (.9, 3.15, -.55, .42), (2.4, 3.3, .1, .36), (3.15, 2.75, .1, .27), (.05, 2.35, .15, .28))
        for a, b, c, r in C: f.tubo(p[3] if a > .7 else p[2], [a, b, c], .05, '#5a4636', .02, 6, False, 2); hojas(f, a, b, c, r, int(n*r/.45), .12 if n > 90 else .2, (1.3, .62, 1.05))
def lupino(f, x, z, y=.1):
    c = lin(elige(['#6a48b0', '#94418f', '#c9588a', '#5450bb', '#d9bfd6', '#7b59c4'])); h = rng.uniform(.5, .95); dx = rng.uniform(.03, .1); f.tubo([x, y, z], [x+dx, y+h, z], .012, '#5a7a40', .006, 5, False, 2); n = 44; t = np.linspace(.36, 1, n); a = np.arange(n)*2.4; r = .075*(1-t)**.6+.012; o = np.stack([np.cos(a), .5+0*a, np.sin(a)], 1); P = np.stack([x+dx*t, y+h*t, 0*t+z], 1)+o*r[:, None]*[1, 0, 1]; tg = np.stack([-np.sin(a), 0*a, np.cos(a)], 1); q = (.034*(1.15-t*.6))[:, None]
    v = np.stack([P-tg*q, P+o*q*1.1, P+tg*q, P-[0, .02, 0]-o*q*.3], 1).reshape(-1, 3); k = np.arange(n)[:, None]*4; col = (c*(1-t[:, None]*.25)+t[:, None]**3*.22*lin('#dfe8c0'))*rng.uniform(.75, 1.2, (n, 1)); f.mete(v, o.repeat(4, 0), f._orienta(v, o.repeat(4, 0), np.concatenate([k+[0, 1, 2], k+[0, 2, 3]])), np.clip(col.repeat(4, 0), 0, 1), var=0)
    m = 9; a = rng.uniform(0, 6.3, m); L = rng.uniform(.12, .22, m); d = np.stack([np.cos(a), .35+0*a, np.sin(a)], 1); g = np.stack([-np.sin(a), 0*a, np.cos(a)], 1)*.028; b = np.array([x, y+.02, z]); v = np.stack([b+0*d, b+d*L[:, None]*.6-g, b+d*L[:, None], b+d*L[:, None]*.6+g], 1).reshape(-1, 3); k = np.arange(m)[:, None]*4
    with f.de(5): f.mete(v, np.tile([0, 1., .3], (m*4, 1)), np.concatenate([k+[0, 1, 2], k+[0, 2, 3]]), '#55773a')
def pasto(f, x0, x1, z0, z1, n, y=.1, alto=.32):
    x, z = rng.uniform(x0, x1, n), rng.uniform(z0, z1, n); m = n*7; bx, bz = x.repeat(7)+rng.normal(0, .06, m), z.repeat(7)+rng.normal(0, .06, m); t = rng.uniform(0, 6.3, m); h = alto*rng.uniform(.5, 1.25, m); w = np.stack([np.cos(t), 0*t, np.sin(t)], 1)*.012; b = np.stack([bx, 0*bx+y, bz], 1); p = b+np.stack([h*.35+rng.normal(0, .05, m), h, rng.normal(0, .07, m)], 1); v = np.stack([b-w, b+w, p], 1).reshape(-1, 3); c = np.stack([lin(q) for q in ('#7d8a45', '#948f4d', '#6c7f3c', '#a89a5a')])[rng.integers(0, 4, m)]
    ge = np.cross(v[1::3]-v[0::3], v[2::3]-v[0::3]); ge /= np.linalg.norm(ge, axis=1, keepdims=True); ge *= np.where(ge[:, 2:] < 0, -1, 1); N = (ge*.6+[0, .8, 0]).repeat(3, 0)
    with f.de(5): f.mete(v, N, f._orienta(v, N, np.arange(m*3).reshape(-1, 3)), np.stack([c*.5, c*.5, c], 1).reshape(-1, 3), var=0)
def farol(f, x, z=-3.7):
    f.tubo([x, .1, z], [x, .5, z], .12, NEGRO, .09, 8); f.tubo([x, .5, z], [x, 4.6, z], .055, NEGRO, .045, 7, False, 3); f.tubo([x, 4.55, z], [x+.55, 4.95, z], .035, NEGRO, lados=5); f.caja(x+.75, 4.86, z, .62, .1, .26, NEGRO, .04); f.caja(x+.75, 4.82, z, .5, .05, .2, '#fff1cf', .01, luz=14, luzd=.3); FAROLES.append((f.pila[-1][1][0]+x+.75, 4.75, z))
def poste(f, x, z=-13.2, cruz=True):
    f.__setattr__('m', 1); f.tubo([x, 0, z], [x, 8.3, z], .16, '#6a5747', .11, 7, True, 5); f.__setattr__('m', 0); f.caja(x, 7.5, z, .12, .14, 1.8, '#5b4a3c', .02, ry=0)
    for k in (-.75, 0, .75): f.tubo([x, 7.64, z+k], [x, 7.86, z+k], .06, '#dfe6e4', .04, 6)
    if cruz: f.tubo([x+.32, 5.9, z], [x+.32, 6.9, z], .24, '#9aa5a6', lados=10)
def ventana(f, x, y, z, w, h, col=BLANCO, luz=2.2, div=2, cortina=True, prof=.05):
    """z = plano del muro; mira a +z"""
    f.plano([x-w/2, y, z+.03], [w, 0, 0], [0, h, 0], 1, 3, '#2c4550', luz=0); f.plano([x-w/2, y, z+.04], [w, 0, 0], [0, h, 0], 2, 3, '#caa468', luz=luz) if luz else 0
    if cortina: 
        for s in (-1, 1): f.zinc([x+s*w*.34-w*.15, y, z+.06], [w*.3, 0, 0], [0, h, 0], elige(['#f3ead9', '#e7c9b0', '#cfdde0']), .09, .02, .6)
    g = .09
    for a in (-1, 1): f.caja(x+a*(w/2+g/2), y-g, z+.06, g, h+2*g, .14, col, .02)
    f.caja(x, y+h, z+.06, w, g, .14, col, .02); f.caja(x, y-g-.03, z+.11, w+.34, .09, .26, col, .02)
    for i in range(1, div): f.caja(x-w/2+w*i/div, y, z+.075, .05, h, .08, col, .012)
    f.caja(x, y+h*.55, z+.075, w, .045, .07, col, .012); f.cristal(x, y, z+.085, w, h)
def puerta(f, x, z, w=1.05, h=2.3, col='#7a3b2a', y=.16, vidrio=True):
    f.caja(x, y, z+.06, w, h, .1, col, .02); [f.caja(x+a*(w/2+.06), y, z+.08, .12, h+.1, .18, BLANCO, .02) for a in (-1, 1)]; f.caja(x, y+h, z+.08, w+.24, .12, .18, BLANCO, .02)
    f.caja(x, y+.2, z+.12, w*.66, h*.3, .04, col, .015, var=.1)
    if vidrio: f.caja(x, y+h*.45, z+.12, w*.66, h*.46, .03, '#caa468', .01, luz=1.6); f.caja(x, y+h*.45, z+.145, .04, h*.46, .03, col, 0)
    f.bola(x+w*.38, y+h*.45, z+.16, .05, '#d8b25a', nx=6, ny=4); f.caja(x, .0, z+.35, w+.5, y+.02, .6, '#b9b3a6', .03)
def casa(f, x, z, w, h, d, muro, techo, det=True, y=0, porche=False):
    """z = fachada"""
    with f.en(x, y, z):
        th = rng.uniform(1.5, 2.3); f.m = 3; f.caja(0, 0, -d/2, w+.12, .3, d+.12, '#8d8a82', .02); f.m = 0; f.caja(0, .2, -d/2, w-.02, h-.2, d-.02, muro, 0, 1.2)
        f.tablas([-w/2, .3, 0], [w, 0, 0], h-.3, muro, .24); f.tablas([w/2, .3, 0], [0, 0, -d], h-.3, muro, .24, paso=1); f.tablas([-w/2, .3, -d], [0, 0, d], h-.3, muro, .24, paso=1)
        for s in (-1, 1): f.caja(s*w/2, .25, .03, .16, h-.2, .16, BLANCO, .02); f.hastial([s*w/2, h, 0], [s*w/2, h, -d], [s*w/2, h+th, -d/2], [s, 0, 0], muro)
        a = .4; k = 1+a/(d/2); f.zinc([-w/2-a, h-(k-1)*th, a], [w+2*a, 0, 0], [0, th*k, -d/2*k], techo, .34); f.zinc([w/2+a, h-(k-1)*th, -d-a], [-w-2*a, 0, 0], [0, th*k, d/2*k], techo, .34)
        f.tubo([-w/2-a, h+th+.02, -d/2], [w/2+a, h+th+.02, -d/2], .09, techo, lados=6, tramos=4); f.tubo([-w/2-a, h-(k-1)*th-.03, a], [w/2+a, h-(k-1)*th-.03, a], .07, BLANCO, lados=6, tramos=5)
        f.m = 4; f.caja(w*.27, h+th*.45, -d*.33, .6, th*.75, .55, '#9a6350', .015); f.m = 0; f.caja(w*.27, h+th*1.2, -d*.33, .74, .12, .68, '#7b7f80', .02)
        lu = rng.uniform(1.2, 2.8) if rng.random() < .8 else 0
        puerta(f, -w*.27, 0, 1.0, 2.1, elige(['#8a3b2a', '#2f5a6a', '#3f6b45', '#d08a2c']), .3); [ventana(f, w*q, 1.15, 0, 1.05, 1.15, luz=lu) for q in (.06, .33)]
        f.caja(-w*.27, 2.62, .45, 1.6, .08, .95, techo, .02, rx=.18)
        if det: [hojas(f, w*q+rng.uniform(-.4, .4), .32, .38, .30, 90, .09, (1.2, .95, .9)) for q in (.06, .2, .36)]
def cerca(f, x0, x1, z, col=BLANCO, y=.1):
    f.m = 1
    for a in np.arange(x0, x1, .24): f.caja(a, y, z, .11, .78, .045, col, .012); 
    for h in (.22, .58): f.caja((x0+x1)/2, y+h, z-.045, x1-x0, .07, .04, col, .01, .8)
    f.m = 0
def cajon(f, x, y, z, w=.85, d=.6, h=.42, fruta=None, col='#a67c4e', ry=0):
    with f.en(x, y, z, ry), f.de(1):
        for s in (-1, 1):
            for k in range(3): f.caja(0, k*h/3, s*d/2, w, h/3-.025, .035, col, .008, 2); f.caja(s*w/2, k*h/3, 0, .035, h/3-.025, d, col, .008, 2)
        f.caja(0, .02, 0, w*.95, h*.6, d*.95, '#5b4630', 0, 2)
        if fruta:
            for i in range(5):
                for j in range(3): f.bola(-w*.38+i*w*.19, h*.86+rng.uniform(0, .06), -d*.3+j*d*.3, .1, fruta, nx=7, ny=5)
def carton(f, x, y, z, s=.8, h=None, ry=0):
    h = h or s*.75
    with f.en(x, y, z, ry), f.de(12): f.caja(0, 0, 0, s*1.15, h, s, elige(['#b98d5c', '#a97d4e', '#c09a69']), .02); f.caja(0, h, 0, .14, .012, s*.99, '#e3c693', 0); f.caja(-s*.2, h*.3, s/2, s*.42, h*.38, .012, BLANCO, 0); f.caja(-s*.22, h*.36, s/2+.01, s*.3, h*.12, .006, NEGRO, 0)
def estante(f, x, z, w, niveles=4, h=2.3, d=.5, y=.16, llena='mix', col='#e9ecec', ry=0):
    PAL = dict(mix=['#e4572e', '#ffc61a', '#1a5fc4', '#17915a', '#f3f0e6', '#c43b7a', '#7fc4d8', '#8a4bb0'], pan=['#d58a3c', '#c97830', '#e3a856', '#b5642a'], frio=['#e8483c', '#3fa7dd', '#f6f3ea', '#58b368', '#ffd34d', '#f08a24'])[llena]
    with f.en(x, y, z, ry):
        for s in (-1, 1): f.caja(s*w/2, 0, 0, .06, h, d, col, .012)
        f.caja(0, 0, -d/2, w, h, .04, col, 0, 1)
        for i in range(niveles):
            a = i*h/niveles; f.caja(0, a, 0, w, .05, d, col, .012); X = -w/2+.12
            while X < w/2-.14:
                c = elige(PAL); bw = rng.uniform(.13, .26); bh = min(h/niveles*.74, rng.uniform(.2, .42)); rep = rng.integers(2, 4)
                for _ in range(rep):
                    if X > w/2-.14: break
                    if llena == 'pan': f.bola(X+.1, a+.12, .05, .13, c, (1.25, .7, 1.5), 7, 5); X += .3
                    elif rng.random() < .35: f.tubo([X+.07, a+.05, .1], [X+.07, a+.05+bh, .1], .07, c, .05, 7); X += .16
                    else: f.caja(X+bw/2, a+.05, .06, bw*.93, bh, .3, c, .012, 2); X += bw
def aire(f, x, y, z): f.caja(x, y, z, 1.5, .8, 1.1, '#cfd5d5', .04); f.tubo([x, y+.8, z], [x, y+.88, z], .38, NEGRO, lados=16); [f.caja(x, y+.15+k*.12, z+.56, 1.2, .03, .02, ACERO, 0) for k in range(5)]
def macetero(f, x, z, w=1.2, y=.16):
    with f.de(1): f.caja(x, y, z, w, .42, .42, '#6f4a32', .03)
    f.caja(x, y+.40, z, w*.94, .03, .36, '#33261c', 0)
    for i in range(int(w*2.6)+1): hojas(f, x-w*.38+i*w*.76/max(1, int(w*2.6)), y+.54, z, .17, 60, .06)
    for i in range(int(w*13)): f.bola(x+rng.uniform(-w*.45, w*.45), y+.60+rng.uniform(-.06, .12), z+rng.uniform(-.1, .2), rng.uniform(.028, .045), elige(['#c93a55', '#e8b93a', '#efe9df', '#b5459a']), (1, .7, 1), 7, 5, .2)
def silla_mesa(f, x, z):
    f.tubo([x, .16, z], [x, .92, z], .045, NEGRO, lados=6); f.tubo([x, .92, z], [x, .97, z], .46, '#b98a55', lados=18); f.tubo([x, .16, z], [x, .2, z], .28, NEGRO, lados=12); f.tubo([x-.12, .97, z+.05], [x-.12, 1.07, z+.05], .055, BLANCO, .065, 8); f.bola(x+.15, 1.0, z, .1, '#d58a3c', (1.3, .7, 1), 7, 5)
    for s in (-1, 1): f.caja(x+s*.72, .58, z, .42, .05, .42, '#b3341f', .02); f.caja(x+s*.91, .62, z, .05, .5, .42, '#b3341f', .02); [f.tubo([x+s*.72+a, .16, z+b], [x+s*.72+a*.9, .58, z+b*.9], .02, NEGRO, lados=4, tapas=False) for a in (-.17, .17) for b in (-.17, .17)]
def toldo(f, x0, x1, y, z, sal=1.25, cae=.5, a='#b3341f', b=BLANCO, n=None):
    n = n or max(3, round((x1-x0)/.42)); w = (x1-x0)/n
    for i in range(n):
        c = a if i % 2 == 0 else b; f.plano([x0+i*w, y-cae, z+sal], [w, 0, 0], [0, cae, -sal], 1, 4, c, lambda p, q: (.09*np.sin(q*np.pi), 0*p)); f.plano([x0+i*w, y-cae-.22, z+sal+.005], [w, 0, 0], [0, .22, 0], 1, 1, c); f.plano([x0+i*w+w, y-cae-.05, z+sal], [-w, 0, 0], [0, cae, -sal], 1, 4, lin(c)*.6)
def local(f, x0, x1, h, d, huecos, muro, piso='#cdb89a', dentro='#efe6d6', luz=5, tipo='liso', z=F0, luzd=.8, lado=True, tapa=True):
    """local abierto con fachada, vidrio e interior"""
    w, xm = x1-x0, (x0+x1)/2
    f.caja(xm, 0, z-d/2, w, .16, d, piso, 0, .8); f.plano([x0, .1, z-d+.1], [w, 0, 0], [0, h, 0], round(w/.8), round(h/.8), dentro); f.plano([x0+.12, .1, z], [0, 0, -d], [0, h, 0], round(d/.8), 5, dentro); f.plano([x1-.12, .1, z-d], [0, 0, d], [0, h, 0], round(d/.8), 5, dentro)
    f.plano([x0, h-.1, z-d], [w, 0, 0], [0, 0, d], round(w/.8), round(d/.8), BLANCO)
    for q in np.arange(x0+1.2, x1-.6, 2.4): f.caja(q, h-.2, z-d*.4, 1.5, .06, .3, '#fff3d8', .01, luz=luz, luzd=luzd)
    if tapa: f.caja(xm, h, z-d/2, w, .22, d, muro, .02, 1.2)
    def paño(a, b, y0, y1):
        if b-a < .02 or y1-y0 < .02: return
        if tipo == 'tablas': f.tablas([a, y0, z], [b-a, 0, 0], y1-y0, muro); f.caja((a+b)/2, y0, z-.12, b-a, y1-y0, .2, muro, 0, 1)
        elif tipo == 'zinc': f.caja((a+b)/2, y0, z-.12, b-a, y1-y0, .2, muro, 0, 1); f.zinc([a, y0, z+.03], [b-a, 0, 0], [0, y1-y0, 0], muro, .26, .04)
        else:
            f.m = 3; f.caja((a+b)/2, y0, z-.1, b-a, y1-y0, .24, muro, .015, .45); f.m = 0
    X = x0
    for a, b, y0, y1 in sorted(huecos): paño(X, a, .1, h); paño(a, b, .1, y0); paño(a, b, y1, h); X = b
    paño(X, x1, .1, h)
    if lado:
        for s, a, u in ((1, x1, [0, 0, -d]), (-1, x0, [0, 0, d])):
            o = [a, .1, z if s > 0 else z-d]; (f.tablas(o, u, h-.1, muro, paso=1) if tipo == 'tablas' else f.zinc(o, u, [0, h-.1, 0], muro, .3, .04, .9) if tipo == 'zinc' else f.plano(o, u, [0, h+.1, 0], 6, 6, muro))
def techo2(f, x0, x1, y, th, d, col, muro, a=.5, z=F0, onda=.3):
    w = x1-x0; k = 1+a/(d/2)
    for s in (-1, 1): X = x1 if s > 0 else x0; f.hastial([X, y, z], [X, y, z-d], [X, y+th, z-d/2], [s, 0, 0], muro)
    f.zinc([x0-a, y-(k-1)*th, z+a], [w+2*a, 0, 0], [0, th*k, -d/2*k], col, onda); f.zinc([x1+a, y-(k-1)*th, z-d-a], [-w-2*a, 0, 0], [0, th*k, d/2*k], col, onda)
    f.tubo([x0-a, y+th+.03, z-d/2], [x1+a, y+th+.03, z-d/2], .11, col, lados=7, tramos=8); f.caja((x0+x1)/2, y-(k-1)*th-.16, z+a, w+2*a, .16, .06, BLANCO, .02); f.tubo([x0-a, y-(k-1)*th-.04, z+a+.08], [x1+a, y-(k-1)*th-.04, z+a+.08], .08, '#dfe3e2', lados=6, tramos=8)
    for s in (-1, 1):
        for e in (0, 1): X = x1+a if s > 0 else x0-a; p = [X, y-(k-1)*th, z+a if not e else z-d-a]; q = [X, y+th, z-d/2]; f.tubo(p, q, .07, BLANCO, lados=5, tramos=4)
def marco(f, x0, x1, y0, y1, col, n=2, z=F0):
    w = x1-x0; xm = (x0+x1)/2
    for i in range(n+1): f.caja(x0+w*i/n, y0, z+.03, .1, y1-y0, .16, col, .02)
    for h in (y0-.04, y1-.05): f.caja(xm, h, z+.03, w+.1, .1, .18, col, .02)
    f.cristal(xm, y0, z+.02, w, y1-y0)
def fondo_comun(f, i):
    """casas y árboles de atrás, postes"""
    r = [('#f1e6cf', '#b3341f'), ('#e4b84d', '#3c6f8a'), ('#9cc0c4', '#7b3b2f'), ('#d97b56', '#54636a'), ('#dfe5e0', '#3f7d58'), ('#8fb08a', '#c4702e'), ('#c6574a', '#dfe3e2'), ('#7f9fc0', '#8c3b2e')]
    for k, x in enumerate((-9.6, -1.2, 7.4)): m, t = r[(i*3+k*5) % 8]; casa(f, x+rng.uniform(-.6, .6), -15.2-(k % 2)*2.2, rng.uniform(5.2, 6.4), rng.uniform(2.9, 3.7), rng.uniform(4.4, 5.4), m, t)
    for x in (-13+4.3, 3.2, 11.6): arbol(f, x+rng.uniform(-.5, .5), -24.5+rng.uniform(-1.5, 1.5), rng.uniform(1.1, 1.5), -.1)
    arbol(f, -5.6, -14.3 if i != 2 else -21, 1.1); arbol(f, 11.5, -13.7, 1.0); poste(f, -13); pasto(f, -13, 13, -14.5, -11.8, 170); pasto(f, 3.6, 13, -11.8, -5.9, 190); pasto(f, -13, -10.9, -11.8, -5.9, 60); cerca(f, -4.8, 2.6, -12.6)
def frente_comun(f, i, llena=True):
    f.m = 3
    for x in np.arange(-13+.65, 13, 1.3): f.caja(x, .0, -3.12, 1.27, .17, .2, '#c9c6bd', .03); f.caja(x, 0, 6.9, 1.27, .15, .2, '#c9c6bd', .03)
    f.m = 0
    for _ in range(46): c = elige([-10, -8.4, 2.2, 10.8]); lupino(f, c+rng.normal(0, .8), 8.5+rng.normal(0, .45))
    for _ in range(9): x, z = rng.uniform(-13, 13), rng.uniform(7.5, 9.6); f.bola(x, .06, z, rng.uniform(.14, .34), '#a29c90', (1.3, .7, 1), 7, 4, .2)
    farol(f, -12.1); farol(f, 3.4) if i != 6 else farol(f, 2.2)

# ---------- las siete paradas ----------
def bodega(f):
    M_, h = '#1d6468', 5.7
    local(f, -10.6, 2.9, h, 8, [(-9.6, -6.2, .16, 4.1), (-5.0, -1.6, .16, 4.1)], M_, '#9a9c98', '#b9c4c2', 6, 'zinc', tapa=False); techo2(f, -10.6, 2.9, h, 1.7, 8, '#d9dfdf', M_)
    for a, b in ((-9.6, -6.2), (-5, -1.6)):
        for s in (a, b): f.caja(s, .16, F0+.06, .22, 4.05, .24, '#ffc61a', .03)
        f.caja((a+b)/2, 4.1, F0+.1, b-a+.3, .5, .4, '#e8ecec', .05); [f.caja((a+b)/2, 3.72+k*.13, F0-.05, b-a, .11, .06, '#cfd6d6', .02) for k in range(3)]
        for q in range(6): f.caja(a, .2+q*.64, F0+.19, .2, .3, .02, NEGRO, 0); f.caja(b, .2+q*.64, F0+.19, .2, .3, .02, NEGRO, 0)
    f.caja(-5.3, 4.95, F0+.72, 6.2, 1.25, .16, '#0f3b3f', .05); [f.caja(-5.3+s*2.4, 5.2, F0+.45, .08, .08, .5, ACERO, .01) for s in (-1, 1)]; f.texto('BODEGA', -5.3, 5.2, F0+.86, .78, BLANCO, .12, 2.4)
    ventana(f, 1.0, 1.3, F0+.06, 1.7, 1.2, luz=3, div=3, cortina=False)
    for z in (F0-6.6, F0-4.4):  # racks
        for x in np.arange(-10, 2.4, 2.4):
            for s in (0,): f.caja(x, .16, z, .1, 4.6, .1, '#ff6a1a', .015); f.caja(x, .16, z-1, .1, 4.6, .1, '#ff6a1a', .015)
        for y in (1.7, 3.3): f.caja(-3.9, y, z, 12.4, .12, .1, '#1a5fc4', .02, 1.2); f.caja(-3.9, y, z-.5, 12.4, .05, 1, '#b98a55', 0, 1.2)
        for x in np.arange(-9.4, 1.8, 1.02):
            for y in (.16, 1.85, 3.45):
                if rng.random() < .88: carton(f, x, y, z-.45, rng.uniform(.62, .82))
    # cinta y arco lector
    f.caja(-3.4, .92, -4.05, 11.6, .1, .95, '#2b3336', .03, .9); [f.tubo([x, .97, -4.45], [x, .97, -3.65], .055, '#a9b2b5', lados=6) for x in np.arange(-9, 2.3, .28)]
    for s in (-.5, .5): f.caja(-3.4, .9, -4.05+s, 11.6, .2, .07, '#ff6a1a', .02, .9)
    for x in np.arange(-8.8, 2.4, 2.2): [f.caja(x, .16, -4.05+s, .1, .78, .1, ACERO, .015) for s in (-.42, .42)]
    for s in (-.72, .72): f.caja(-3.1, .16, -4.05+s, .34, 2.6, .16, '#23303a', .04); f.caja(-3.1, 1.2, -4.05+s*.86, .16, 1.0, .03, '#2ee6a0', .01, luz=5, luzd=1.2)
    f.caja(-3.1, 2.7, -4.05, .44, .34, 1.7, '#23303a', .06)
    for x, y, r in ((1.0, .32, .1), (2.0, .32, -.1), (1.45, .95, .25), (.95, .95, .0)): carton(f, x-.2, y, -4.75+.0, .8, ry=r)
    f.__setattr__('m', 1); f.caja(1.3, .16, -4.75, 2.6, .14, 1.0, '#94714a', .02); f.__setattr__('m', 0)
    persona(f, -1.5, -4.85, .15, '#ff6a1a', '#27323a', gorro='#ffc61a', brazo=(.9, .5)); persona(f, -7.6, -6.6, .3, '#1a5fc4', '#2b2b2b', brazo=(.7, .7), gorro='#f4f1e8')
    with f.en(-7.7, .16, -8.1, 0):  # grúa horquilla
        f.caja(0, .3, 0, 1.2, .75, 1.7, '#ffc61a', .1); f.caja(0, 1.0, -.5, 1.1, .4, .6, NEGRO, .08); [f.tubo([a, 1, b], [a*.9, 2.2, b*.7], .04, NEGRO, lados=5) for a in (-.5, .5) for b in (-.7, .6)]; f.caja(0, 2.18, 0, 1.1, .06, 1.2, NEGRO, .02); [f.caja(a, .1, 1.0, .1, 2.6, .1, NEGRO, .02) for a in (-.35, .35)]; [f.caja(a, .35, 1.5, .14, .06, 1.0, ACERO, .01) for a in (-.3, .3)]; carton(f, 0, .42, 1.55, .9); [f.tubo([s*.5, .25, q], [s*.64, .25, q], .25, NEGRO, lados=10) for s in (-1, 1) for q in (-.6, .55)]
    for x in (-10.3, -5.6, -1.0): f.tubo([x, .16, -4.95], [x, 1.05, -4.95], .1, '#ffc61a', lados=10); f.tubo([x, .5, -4.95], [x, .72, -4.95], .104, NEGRO, lados=10)
def panaderia(f):
    M_, h = '#f3e3c3', 3.9
    local(f, -8.4, 1.8, h, 7, [(-7.6, -3.3, .95, 3.0), (-.95, .2, .16, 2.6)], M_, '#b98a5a', '#f6ead2', 6, 'tablas', tapa=False); techo2(f, -8.4, 1.8, h, 2.7, 7, '#b8402c', M_)
    marco(f, -7.6, -3.3, .95, 3.0, '#7a3324', 3); puerta(f, -.37, F0, 1.05, 2.35, '#7a3324')
    [f.caja(x, .1, F0+.05, .2, h, .2, BLANCO, .02) for x in (-8.35, 1.75)]
    f.caja(-5.45, .16, F0+.02, 4.5, .78, .2, '#a8472f', .03); [f.caja(-7.2+k*.9, .28, F0+.13, .7, .52, .04, '#c0573a', .02) for k in range(5)]
    toldo(f, -7.9, -3.0, 3.5, F0+.05, 1.35, .55, '#b8402c')
    f.caja(-3.3, 4.15, F0+.62, 6.6, 1.12, .16, '#6e2317', .06); f.caja(-3.3, 4.22, F0+.71, 6.4, .98, .04, '#8a2f20', .03); f.texto('PANADERÍA', -3.3, 4.42, F0+.8, .62, '#fff3d6', .12, 2.6)
    # vitrina
    f.caja(-5.45, .9, F0-.45, 4.2, .08, .8, '#e6c79a', .02)
    for i in range(9): f.bola(-7.2+i*.44, 1.08, F0-.35, .17, elige(['#d58a3c', '#c97830', '#e3a856']), (1.15, .75, 1.6), 9, 6, .05)
    for i in range(3): f.tubo([-6.9+i*1.4, 1.42, F0-.6], [-6.9+i*1.4, 1.46, F0-.6], .33, BLANCO, lados=16); f.tubo([-6.9+i*1.4, .98, F0-.6], [-6.9+i*1.4, 1.42, F0-.6], .03, ACERO, lados=5); f.tubo([-6.9+i*1.4, 1.46, F0-.6], [-6.9+i*1.4, 1.72, F0-.6], .25, ['#f2b7c4', '#fff3d6', '#7a4326'][i], lados=16); f.bola(-6.9+i*1.4, 1.76, F0-.6, .06, '#d62839', nx=6, ny=4)
    estante(f, -6.4, F0-6.3, 3.2, 4, 2.7, .6, llena='pan', col='#8a5a36'); estante(f, -3, F0-6.3, 3, 4, 2.7, .6, llena='pan', col='#8a5a36'); f.caja(-4.6, .16, F0-3.6, 5.6, 1.05, .8, '#8a5a36', .04); f.caja(-4.6, 1.2, F0-3.6, 5.8, .08, .95, '#f4efe2', .02)
    persona(f, -4.9, F0-4.6, .1, BLANCO, BLANCO, gorro='chef', brazo=(.7, .7)); persona(f, -5.9, F0-2.3, 2.9, '#3f7d58', '#4a3a5a', pelo='#7a4a22', falda=True); persona(f, 1.0, -4.3, -.35, BLANCO, '#e8e4da', gorro='chef', brazo=(.95, .3), pelo='#2b1a12')
    silla_mesa(f, -6.6, -4.15); silla_mesa(f, -3.9, -4.15); macetero(f, -8.2, -4.7, .8); macetero(f, .75, -5.0, .6)
    with f.en(-2.0, .16, -4.2, .25, rx=-.0): f.caja(0, 0, 0, .75, 1.15, .06, '#6b4326', .02, rx=-.16); f.caja(0, .15, .05, .6, .85, .03, '#22302b', .01, rx=-.16); f.texto('PAN', 0, .72, .07, .17, BLANCO, .01, 0, rx=-.16); f.texto('CALIENTE', 0, .45, .11, .09, '#ffd34d', .01, 0, rx=-.16)
    f.m = 4; f.caja(-6.2, 5.4, F0-4.8, .95, 3.0, .95, '#9a6350', .015, .5); f.m = 0; f.caja(-6.2, 8.4, F0-4.8, 1.15, .18, 1.15, '#7c7f7e', .03)
def supermercado(f):
    h = 4.6; local(f, -11, 3.4, h, 9, [(-10.6, -3.6, .3, 3.5), (-3.3, -.9, .16, 3.3), (-.6, 3.0, .3, 3.5)], '#f4efe2', '#dfe2de', '#f7f5ee', 9, luzd=1.4)
    marco(f, -10.6, -3.6, .3, 3.5, '#10264d', 4); marco(f, -.6, 3.0, .3, 3.5, '#10264d', 2); marco(f, -3.3, -.9, .16, 3.3, '#10264d', 2)
    f.caja(-3.8, 3.75, F0+.3, 14.9, 1.75, .9, '#ffc61a', .06, .4); f.caja(-3.8, 5.5, F0+.25, 15.1, .16, 1.1, '#10264d', .03, .8); f.caja(-3.8, 3.66, F0+.35, 15.0, .1, 1.05, '#10264d', .03, .8); f.texto('SUPERMERCADO', -3.8, 4.2, F0+.86, .95, '#10264d', .16, .0); f.caja(-3.8, 3.62, F0+.62, 13.5, .05, .12, '#fff3d8', .01, .8, luz=6, luzd=.4)
    f.caja(-3.8, h+.2, F0-4.5, 14.6, .5, 9.2, '#e3ded0', .04, 1.2); aire(f, -9.2, 5.3, F0-3.6); aire(f, 1.8, 5.3, F0-4.4)
    for z in (F0-2.7, F0-4.6, F0-6.5): estante(f, -7.4, z, 5.6, 4, 1.9, .7); estante(f, .8, z, 3.6, 4, 1.9, .7)
    estante(f, -3.8, F0-8.5, 14, 4, 2.7, .6, llena='frio')
    for x in (-6.8, 1.4): f.caja(x, .16, F0-1.35, 1.9, .95, .7, '#d9dedd', .04); f.caja(x, 1.1, F0-1.35, 1.6, .06, .5, NEGRO, .01); f.caja(x+.6, 1.15, F0-1.35, .4, .4, .08, NEGRO, .02); persona(f, x+.2, F0-2.0, .0, '#ffc61a', '#10264d', brazo=(.5, .5), pelo=elige(['#5a2f1a', '#1d1410']))
    # letrero del techo
    for x in (-7.6, -4.6, -1.6): f.caja(x, 5.2, F0-2.6, .2, 2.0, .2, ACERO, .02); f.tubo([x, 5.3, F0-4.6], [x, 9.6, F0-2.7], .06, ACERO, lados=5)
    f.caja(-4.6, 6.9, F0-2.45, 8.1, 5.4, .3, '#10264d', .08, .9); [f.tubo([x, 6.9, F0-2.3], [x, 6.6, F0-1.5], .035, NEGRO, lados=5) for x in (-7.2, -4.6, -2)]; [f.caja(x, 6.52, F0-1.45, .5, .12, .24, NEGRO, .03, rx=-.5) for x in (-7.2, -4.6, -2)]
    for k, (x, c) in enumerate(((-10.2, '#d8402c'), (-9.2, '#f2a13b'), (-8.2, '#7fb24f'), (2.2, '#d8402c'), (3.1, '#f3cf45'))): cajon(f, x, .72, -4.55, fruta=c, ry=rng.uniform(-.05, .05)); f.caja(x, .16, -4.6, .9, .55, .62, '#94714a', .02)
    toldo(f, -10.8, -7.6, 3.6, F0+.5, .9, .35, '#17915a')
    for k in range(4):  # carros
        with f.en(-.35+k*.0+2.0-k*.42, .16, -3.95, 0): [f.caja(0, .5+q*.11, s*.24, .62, .02, .02, ACERO, 0) for q in range(4) for s in (-1, 1)]; [f.caja(s*.31, .5+q*.11, 0, .02, .02, .48, ACERO, 0) for q in range(4) for s in (-1, 1)]; [f.tubo([a, .06, b], [a, .84, b], .014, ACERO, lados=4) for a in (-.3, .3) for b in (-.23, .23)]; f.caja(.36, .86, 0, .05, .05, .52, '#d8402c', .01)
    persona(f, -2.4, -4.4, .5, '#c43b7a', '#2c3e57', pelo='#1d1410', falda=True, brazo=(.5, .05), lleva='bolsa'); persona(f, -5.1, -3.9, -1.3, '#4f8fb8', '#3a3a3a', brazo=(.3, .3))
def ruta(f):
    D = ((-8.6, '#8fbcc0', '#b8402c', 'KIOSCO'), (-2.95, '#e6bb52', '#35708f', 'ALMACÉN'), (2.05, '#eee2ca', '#3f7d58', 'BAZAR'))
    for k, (x, m, t, n) in enumerate(D):
        w, h = 4.5, 3.1; local(f, x-w/2, x+w/2, h, 5, [(x-1.9, x-.85, .16, 2.4), (x-.45, x+1.85, .9, 2.4)], m, '#a8855c', '#f3ead9', 5, 'tablas', tapa=False); techo2(f, x-w/2, x+w/2, h, 1.9, 5, t, m, .38); puerta(f, x-1.37, F0, .95, 2.2, ['#7a3324', '#2f5a45', '#a8472f'][k]); marco(f, x-.45, x+1.85, .9, 2.4, BLANCO, 3)
        [f.caja(x+s*w/2, .1, F0+.04, .16, h, .18, BLANCO, .02) for s in (-1, 1)]; toldo(f, x-.6, x+2.0, 2.85, F0+.05, .85, .35, t); f.caja(x, 3.02, F0+.46, 2.5, .5, .1, t, .03); f.texto(n, x, 3.13, F0+.53, .27, BLANCO, .05, 1.6)
        estante(f, x+.6, F0-2.4, 2.4, 4, 2.0, .5); f.caja(x+.6, .16, F0-1.0, 2.5, .85, .5, '#94714a', .03)
        for q in (.1, .75, 1.4): cajon(f, x+q, .16, F0+.75, .58, .45, .34, elige(['#d8402c', '#f2a13b', '#7fb24f', '#f3cf45']))
    persona(f, -9.6, -4.2, .5, '#7a5cd6', '#2b2b2b', brazo=(1.3, .2), pelo='#9a9a96'); persona(f, -5.6, -4.0, .9, '#ff6a1a', '#27323a', gorro='#ff6a1a', brazo=(.9, .6), lleva='tablet'); persona(f, -.35, -4.2, -.6, '#3f7d58', '#4a3a5a', brazo=(.4, .4), pelo='#6b3a1c', falda=True)
    perro(f, .55, -4.3, 1.35)
    macetero(f, -6.3, -5.0, .9); macetero(f, -.6, -5.05, .7)
def almacen(f):
    M_ = '#cf5a38'; h = 3.9; local(f, -9.2, 1.9, h, 7, [(-8.6, -4.6, .85, 2.9), (-3.4, -2.1, .16, 2.75), (-1.3, 1.3, .85, 2.9)], M_, '#8a5f3c', '#f3e3c3', 6)
    [f.caja(x, .1, F0+.08, .42, h+1.0, .3, '#f3e3c3', .04) for x in (-9.0, -4.05, -1.7+.0, 1.7)]; f.caja(-3.65, h-.05, F0+.12, 11.6, .28, .42, '#f3e3c3', .05, .8); f.__setattr__('m', 3); f.caja(-3.65, h+.2, F0-.05, 11.2, 1.0, .3, M_, .03, .8); f.__setattr__('m', 0); f.caja(-3.65, h+1.15, F0+.0, 11.6, .2, .5, '#f3e3c3', .04, .8); f.caja(-3.65, h, F0-3.7, 11, .3, 6.6, '#77706a', 0, 1.5)
    f.caja(-3.65, h+.28, F0+.2, 7.4, 1.55, .16, '#7f2411', .07); f.texto('ALMACÉN', -3.65, h+1.12, F0+.32, .46, '#fff2df', .1, 2.4); f.texto('DOÑA ROSA', -3.65, h+.43, F0+.32, .46, '#ffd38a', .1, 2.4)
    marco(f, -8.6, -4.6, .85, 2.9, '#fff2df', 3); marco(f, -1.3, 1.3, .85, 2.9, '#fff2df', 2); puerta(f, -2.75, F0, 1.15, 2.45, '#2f5a45'); toldo(f, -8.9, -4.4, 3.55, F0+.1, 1.3, .5, '#2f7a55', '#fff2df'); toldo(f, -1.5, 1.5, 3.55, F0+.1, 1.3, .5, '#2f7a55', '#fff2df')
    estante(f, -6.6, F0-3.2, 4.4, 5, 2.8, .5, col='#8a5a36'); estante(f, 0, F0-3.2, 2.8, 5, 2.8, .5, col='#8a5a36'); f.caja(-6.6, .16, F0-1.6, 4.2, 1.0, .6, '#8a5a36', .04); persona(f, -6.3, F0-2.4, 0, '#c43b7a', '#3a3a3a', pelo='#d8d5cf', brazo=(.6, .6)); [f.tubo([-7.8+k*.4, 1.16, F0-1.6], [-7.8+k*.4, 1.5, F0-1.6], .11, '#cfe3e0', lados=8) for k in range(3)]
    f.caja(-.6, .16, -4.9, 1.35, .85, .7, '#eef3f4', .06); f.caja(-.6, 1.0, -4.9, 1.3, .06, .66, '#86c5e0', .02); f.caja(-.6, .4, -4.54, 1.0, .32, .02, '#1a5fc4', 0); f.texto('HELADOS', -.6, .47, -4.52, .17, BLANCO, .01)
    for i in range(3):
        for j in range(3-i): 
            X = -8.7+j*.62+i*.3; Y = .16+i*.4; f.caja(X, Y, -4.75, .58, .36, .44, ['#d8402c', '#1a5fc4', '#ffc61a'][(i+j) % 3], .02); [f.tubo([X-.18+q*.12, Y+.3, -4.75+s], [X-.18+q*.12, Y+.47, -4.75+s], .04, '#3f6b45', .022, 5) for q in range(4) for s in (-.1, .1)]
    with f.en(-5.7, .16, -4.65): f.caja(0, .42, 0, 1.9, .07, .5, '#94714a', .02); f.caja(0, .62, -.24, 1.9, .4, .06, '#94714a', .02, rx=-.1); [f.caja(s*.8, 0, 0, .08, .44, .46, NEGRO, .02) for s in (-1, 1)]
    persona(f, .75, -4.0, -.25, '#1a5fc4', '#2b2b2b', brazo=(.3, 1.0), pelo='#1d1410', lleva='fono'); macetero(f, 1.55, -5.0, .7); macetero(f, -9.0, -4.9, .6) if False else None
    for s in (0, .36): f.tubo([-3.95+s, .16, -4.95], [-3.95+s, .95, -4.95], .16, ['#d8d5cf', '#e8a22e'][s > 0], lados=10); f.tubo([-3.95+s, .95, -4.95], [-3.95+s, 1.1, -4.95], .06, ACERO, lados=8)
def redes(f):
    M_ = '#2563c0'; h = 6.6; local(f, -8.4, .9, 3.4, 6.5, [(-7.8, -3.4, .5, 2.8), (-1.6, -.3, .16, 2.65)], M_, '#8a96a0', '#e6edf5', 7)
    f.__setattr__('m', 3); f.caja(-3.75, 3.4, F0-3.25, 9.3, 3.3, 6.5, M_, .05, .33); f.__setattr__('m', 0); f.caja(-3.75, 6.7, F0-3.25, 9.7, .3, 6.9, '#0d3a86', .05, 1); f.caja(-3.75, 3.32, F0+.08, 9.5, .16, .3, BLANCO, .03, .8)
    for x in (-7.2, -4.95, -2.6, -.4): ventana(f, x, 4.2, F0, 1.45, 1.6, luz=3 if x != -4.95 else 1.4, div=2, cortina=x != -.4)
    marco(f, -7.8, -3.4, .5, 2.8, BLANCO, 3); puerta(f, -.95, F0, 1.15, 2.4, '#0d3a86'); f.caja(-3.75, 2.92, F0+.2, 8.2, .8, .22, '#0d3a86', .05); f.texto('SOPORTE DE REDES', -3.75, 3.09, F0+.34, .48, BLANCO, .1, 2.6)
    for x in (-7.0, -5.9, -4.8):  # gabinetes con luces
        f.caja(x, .16, F0-1.6, .9, 2.2, .7, NEGRO, .03)
        for k in range(11): f.caja(x, .3+k*.18, F0-1.24, .78, .13, .02, '#39434a', 0); [f.caja(x-.32+q*.09, .34+k*.18, F0-1.22, .045, .04, .015, elige(['#2ee6a0', '#2ee6a0', '#ff9f2e', '#4db8ff']), 0, luz=9, luzd=2) for q in range(rng.integers(3, 8))]
    f.caja(-4, .16, F0-4.6, 3.2, .85, .8, '#c9b48e', .03); [f.caja(-4.9+k*.95, 1.05, F0-4.7, .8, .5, .05, NEGRO, .02) for k in range(3)]; [f.caja(-4.9+k*.95, 1.09, F0-4.66, .72, .42, .02, '#7fc4ff', 0, luz=4, luzd=1.2) for k in range(3)]; persona(f, -3.9, F0-3.6, 2.9, '#ff6a1a', '#27323a')
    T = (-6.4, F0-3.2)
    for q in range(7):
        a, b = .62-q*.06, .62-(q+1)*.06; y = 7+q*1.05
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)): f.tubo([T[0]+sx*a, y, T[1]+sz*a], [T[0]+sx*b, y+1.05, T[1]+sz*b], .05, '#d8402c' if q % 2 else BLANCO, lados=5, tapas=False)
        for (p, r) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))): f.tubo([T[0]+p[0]*a, y, T[1]+p[1]*a], [T[0]+r[0]*b, y+1.05, T[1]+r[1]*b], .028, '#d8402c' if q % 2 else BLANCO, lados=4, tapas=False); f.tubo([T[0]+p[0]*a, y, T[1]+p[1]*a], [T[0]+r[0]*a, y, T[1]+r[1]*a], .028, ACERO, lados=4, tapas=False)
    f.tubo([T[0], 14.3, T[1]], [T[0], 15.6, T[1]], .045, BLANCO, lados=5); f.bola(T[0], 15.65, T[1], .12, '#ff3b2e', nx=7, ny=5, luz=12)
    for s, y in ((-1, 11.2), (1, 12.4)): f.tubo([T[0]+s*.3, y, T[1]+.3], [T[0]+s*.75, y, T[1]+.6], .32, BLANCO, .38, 12)
    with f.en(-1.6, 7.0, F0-2, -.5): f.tubo([0, 0, 0], [0, .7, 0], .06, ACERO, lados=6); f.bola(0, .95, .1, .75, '#e9eded', (1, .32, 1), 14, 5, medio=True) if False else f.tubo([0, .9, .05], [0, 1.05, .38], .12, '#e9eded', .85, 18, False, 3); f.tubo([0, .95, .1], [0, 1.3, .9], .02, ACERO, lados=4); f.bola(0, 1.3, .9, .08, NEGRO, nx=6, ny=4)
    aire(f, .0-1.0, 7.0, F0-4.6)
    for k in range(5): f.caja(-8.0+k*1.15, .16, -4.1, .92, .62, .55, '#161d25', .05)
    f.caja(-5.7, .16, -4.42, 5.8, .1, .12, '#ffc61a', .03, .8)
    auto(f, -.9+2.0, -1.95+.0, BLANCO, 0, True) if False else None
    persona(f, .6, -4.1, -.4, '#ff6a1a', '#27323a', gorro=BLANCO, brazo=(.9, .5), pelo='#3a2418'); f.caja(1.3, .16, -4.6, .75, .4, .4, '#d8402c', .05); f.tubo([1.1, .6, -4.6], [1.5, .6, -4.6], .03, NEGRO, lados=5)
    for k in range(4): a = np.linspace(0, 2*np.pi, 13); [f.tubo([-8.9+.3*math.cos(p), .2+k*.07, -4.3+.3*math.sin(p)], [-8.9+.3*math.cos(q), .2+k*.07, -4.3+.3*math.sin(q)], .035, '#ffc61a', lados=4, tapas=False) for p, q in zip(a, a[1:])]
def minimarket(f):
    M_ = '#bfe3d2'; h = 3.9; local(f, -10.2, -.2, h, 6.5, [(-9.6, -3.9, .45, 3.0), (-2.7, -1.1, .16, 2.8)], M_, '#d7d9d2', '#eefaf4', 9)
    marco(f, -9.6, -3.9, .45, 3.0, '#0a3428', 4); marco(f, -2.7, -1.1, .16, 2.8, '#0a3428', 2); f.caja(-5.2, 3.2, F0+.25, 10.4, .34, .8, '#0a5f48', .05, .7); f.caja(-5.2, 3.14, F0+.4, 9.4, .05, .14, '#fff3d8', .01, .8, luz=7, luzd=.4); f.caja(-5.2, h+.1, F0-3.2, 10.4, .4, 6.9, '#0a5f48', .04, 1); f.caja(-5.2, h+.45, F0+.05, 7.6, 1.55, .22, '#0a3428', .06); f.texto('MINIMARKET', -5.2, h+.85, F0+.26, .78, '#7dffc9', .12, 9)
    [f.caja(-5.2, h+a, F0+.18, 7.3, .05, .05, '#ff6a9a', .01, .7, luz=9) for a in (.55, 1.86)]
    for k in range(4): x = -9.0+k*1.55; f.caja(x, .16, F0-5.9, 1.5, 2.6, .7, '#20302c', .04); f.caja(x, .3, F0-5.52, 1.36, 2.3, .02, '#dff6ff', 0, .7, luz=3.2, luzd=1.1); estante(f, x, F0-5.3, 1.34, 5, 2.2, .3, .32, 'frio', '#dfe8e6')
    estante(f, -7.6, F0-3.4, 3.4, 4, 1.7, .6); estante(f, -7.6, F0-1.5, 3.2, 3, 1.1, .5); f.caja(-3.4, .16, F0-2.4, 2.2, 1.0, .7, '#0a5f48', .04); f.caja(-3.4, 1.16, F0-2.4, 2.3, .07, .8, BLANCO, .02); f.caja(-3.0, 1.22, F0-2.4, .5, .42, .06, NEGRO, .02, rx=-.2); persona(f, -3.3, F0-3.1, .0, '#0a5f48', '#27323a', brazo=(.6, .6), pelo='#6b3a1c'); persona(f, -5.0, F0-2.5, .8, '#7a5cd6', '#3a3a3a')
    estante(f, -1.7, F0-5.9, 2.6, 5, 2.6, .5); aire(f, -8.4, 4.3, F0-4.4); aire(f, -2.2, 4.3, F0-4.6)
    f.caja(.55, .16, -5.0, 1.0, 2.0, .8, '#d8402c', .06); f.caja(.55, .6, -4.58, .8, 1.35, .03, '#ffe9e2', .01, luz=4.5, luzd=.6); f.texto('BEBIDAS', .55, 1.2, -4.55, .15, '#d8402c', .01)
    persona(f, -2.6, -3.9, -.9, '#1a5fc4', '#2b2b2b', brazo=(.3, .05), lleva='bolsa'); cajon(f, -9.4, .16, -4.7, fruta='#f3cf45'); cajon(f, -8.4, .16, -4.7, fruta='#7fb24f'); macetero(f, -.1, -4.5, .5) if False else None
def relleno(f):
    for x, m, t, w in ((-8.8, '#e6bb52', '#7b3b2f', 6.2), (-1.3, '#9cc0c4', '#b8402c', 5.6), (6.6, '#f1e6cf', '#3f7d58', 6.4)): casa(f, x, F0-1.2, w, 3.4, 5.2, m, t)
    cerca(f, -12, -5.6, F0+.5); cerca(f, 3.6, 9.8, F0+.5); arbol(f, -5.4, F0-.4, 1.0); arbol(f, 2.0, F0-.6, 1.15); [lupino(f, rng.uniform(-12, 10), F0+.1+rng.uniform(-.4, .2)) for _ in range(24)]; persona(f, 2.4, -4.0, 1.2, '#d9572f'); persona(f, -4.2, -4.3, -1, '#4f8fb8')
TRAMOS = [bodega, panaderia, supermercado, ruta, almacen, redes, minimarket, relleno]
FAROLES = []

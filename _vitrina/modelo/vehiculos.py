"""Vehículos de diseño propio, sin marca. Superficies curvas (subdivisión) y piezas calzadas con booleanas.
Ejes de Blender: x adelante, y a la izquierda, z arriba. Devuelve listas (vértices, normales, triángulos, color, material)."""
import bpy, bmesh, math, numpy as np
from mathutils import Vector
PINTURA, VIDRIO, METAL, GOMA, PLAST, LUZ, MATE = 6, 7, 8, 9, 10, 11, 0
def nuevo(nom, v, f): m = bpy.data.meshes.new(nom); m.from_pydata([tuple(p) for p in v], [], [tuple(c) for c in f]); m.update(); o = bpy.data.objects.new(nom, m); bpy.context.collection.objects.link(o); return o
def aplica(o):
    d = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(d), depsgraph=d); o.modifiers.clear(); o.data = m; return o
def orienta(o): b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def subdiv(o, n=3): m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; return aplica(o)
def copia(o, infla=0):
    c = bpy.data.objects.new(o.name+'c', o.data.copy()); bpy.context.collection.objects.link(c)
    if infla: m = c.modifiers.new('d', 'DISPLACE'); m.strength = infla; m.mid_level = 0; aplica(c)
    return c
def bool_(a, b, op='DIFFERENCE', borra=True): m = a.modifiers.new('b', 'BOOLEAN'); m.object = b; m.operation = op; m.solver = 'EXACT'; aplica(a); (bpy.data.objects.remove(b) if borra else None); return a
def prisma(pts, eje, a, b, r=0, seg=4):
    """polígono 2D con esquinas redondeadas, extruido por un eje. pts en los otros dos ejes, en orden (x,y,z)"""
    P = [np.array(p, float) for p in pts]; q = []
    for i, p in enumerate(P):
        if r <= 0: q.append(p); continue
        u, w = P[i-1]-p, P[(i+1) % len(P)]-p; lu, lw = np.linalg.norm(u), np.linalg.norm(w); k = min(r, lu*.45, lw*.45); s, e = p+u/lu*k, p+w/lw*k
        for t in np.linspace(0, 1, seg+1): q.append((1-t)**2*s+2*t*(1-t)*p+t*t*e)
    n = len(q); ins = lambda c, h: {'x': (h, *c), 'y': (c[0], h, c[1]), 'z': (*c, h)}[eje]; v = [ins(c, a) for c in q]+[ins(c, b) for c in q]; f = [list(range(n)), list(range(n, 2*n))[::-1]]+[[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]
    return orienta(nuevo('p', v, f))
def cil(c, r, y0, y1, n=40, r2=None): r2 = r2 or r; v = [(c[0]+r*math.cos(t), y0, c[1]+r*math.sin(t)) for t in np.linspace(0, 2*math.pi, n, False)]+[(c[0]+r2*math.cos(t), y1, c[1]+r2*math.sin(t)) for t in np.linspace(0, 2*math.pi, n, False)]; return orienta(nuevo('c', v, [list(range(n)), list(range(n, 2*n))]+[[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]))
def casco(est, n=3):
    """est: lista de (x, [(y, z)...]) medio perfil desde abajo al centro hasta arriba al centro; se espeja"""
    k = len(est[0][1]); an = []
    for x, p in est: an.append([(x if len(c) < 3 else x+c[2], c[0], c[1]) for c in p]+[(x if len(c) < 3 else x+c[2], -c[0], c[1]) for c in p[-2:0:-1]])
    m = len(an[0]); v = [q for a in an for q in a]; f = [[i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j] for i in range(len(an)-1) for j in range(m)]
    for base, s in ((0, 1), ((len(an)-1)*m, -1)):  # tapas en franjas de cuadriláteros
        for j in range(k-1): a, b, c, d = j, j+1, (m-j-1) % m, (m-j) % m; q = [base+a, base+b, base+c, base+d]; q = list(dict.fromkeys(q)); f.append(q[::s])
    o = orienta(nuevo('casco', v, f)); return subdiv(o, n)
class Auto:
    def __init__(s): s.p = []
    def pon(s, o, col, mat, ang=32, borra=True):
        m = o.data; m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(ang)); m.calc_loop_triangles(); co = np.array([v.co for v in m.vertices]); lt = m.loop_triangles
        if len(lt) and len(co): vi = np.array([t.vertices[:] for t in lt]); li = np.array([t.loops[:] for t in lt]); cn = np.array([c.vector for c in m.corner_normals]); s.p.append((co[vi].reshape(-1, 3), cn[li].reshape(-1, 3), col, mat))
        if borra: bpy.data.objects.remove(o)
    def parche(s, base, corta, col, mat, sale=.006, ang=32): s.pon(bool_(copia(base, sale), corta, 'INTERSECT'), col, mat, ang)
    def caja(s, c, d, col, mat, b=.02, rot=None, seg=3, cortes=0):
        x, y, z = [k/2 for k in d]; o = nuevo('k', [(a*x, e*y, i*z) for a in (-1, 1) for e in (-1, 1) for i in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); orienta(o)
        if b: m = o.modifiers.new('b', 'BEVEL'); m.width = b; m.segments = seg; aplica(o)
        if cortes: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 1], cuts=cortes, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
        if rot: o.data.transform(__import__('mathutils').Euler(rot).to_matrix().to_4x4())
        o.data.transform(__import__('mathutils').Matrix.Translation(c)); s.pon(o, col, mat, 40)
    def tubo(s, a, b, r, col, mat, n=12):
        a, b = Vector(a), Vector(b); d = b-a; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length); m = bpy.data.meshes.new('t'); bm.to_mesh(m); bm.free(); m.transform(__import__('mathutils').Matrix.Translation((a+b)/2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); o = bpy.data.objects.new('t', m); bpy.context.collection.objects.link(o); s.pon(o, col, mat)
def torno(perfil, n=48, a0=0, a1=2*math.pi, tapas=False):
    """perfil (y, r) girado en torno al eje y; sin tapas"""
    lleno = a1-a0 > 6.28; T = np.linspace(a0, a1, n, not lleno); v = [(r*math.cos(t), y, r*math.sin(t)) for y, r in perfil for t in T]; f = [[i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j] for i in range(len(perfil)-1) for j in range(n if lleno else n-1)]
    if tapas: f += [list(range(n)), list(range((len(perfil)-1)*n, len(perfil)*n))]
    o = nuevo('torno', v, f)
    if tapas: return orienta(o)
    # orienta hacia afuera del centro del perfil
    c = np.mean(perfil, 0); m = o.data; q = np.array(v); ok = 0
    for p in list(m.polygons)[:: max(1, len(m.polygons)//60)]: k = np.array(p.center); t = math.atan2(k[2], k[0]); ce = np.array([c[1]*math.cos(t), c[0], c[1]*math.sin(t)]); ok += np.sign(np.dot(np.array(p.normal), k-ce))
    if ok < 0: m.flip_normals()
    return o
def rueda(R=.36, an=.24, rayos=5, doble=False, camion=False):
    a = Auto(); w = an/2; r0 = R*(.62 if not camion else .58)
    a.pon(torno([(-w*.8, r0), (-w, r0+.03), (-w, R*.86), (-w*.86, R*.965), (-w*.6, R), (-w*.2, R), (-w*.2+.006, R-.012), (-w*.1, R-.012), (-w*.1+.006, R), (w*.1, R), (w*.1+.006, R-.012), (w*.2, R-.012), (w*.2+.006, R), (w*.6, R), (w*.86, R*.965), (w, R*.86), (w, r0+.03), (w*.8, r0)], 56), '#15171a', GOMA, 28)
    a.pon(torno([(w*.35, .04), (w*.35, r0*.9), (w*.72, r0*.95), (w*.86, r0*1.02), (w*.93, r0*1.05), (w*.80, r0*1.06)], 48), '#8b9196', METAL, 30); a.pon(cil((0, 0), r0*.93, -w*.7, w*.2, 32), '#1b1e21', MATE)
    if camion:
        d = torno([(w*.3, .03), (w*.62, r0*.34), (w*.62, r0*.42), (w*.34, r0*.62), (w*.34, r0*.93), (w*.30, r0*.95)], 48, tapas=True)
        for t in np.linspace(0, 2*math.pi, 8, False): bool_(d, cil((r0*.77*math.cos(t), r0*.77*math.sin(t)), r0*.1, 0, .3, 16))
        a.pon(d, '#c9cdd0', METAL, 30); [a.pon(cil((r0*.38*math.cos(t), r0*.38*math.sin(t)), .018, w*.5, w*.78, 6), '#7d848a', METAL) for t in np.linspace(0, 2*math.pi, 10, False)]; a.pon(cil((0, 0), r0*.22, w*.5, w*.98, 24, r0*.17), '#5d646a', METAL)
    else:
        for t in np.linspace(0, 2*math.pi, rayos, False):
            for q in (-.17, .17):
                o = nuevo('r', [(r*math.cos(t+q*k+s*g), y, r*math.sin(t+q*k+s*g)) for r, k, g, ys in ((r0*.16, .4, .30, (.40, .82)), (r0*.6, .8, .10, (.44, .80)), (r0*.98, 1.25, .075, (.46, .84))) for s in (-1, 1) for y in (w*ys[0], w*ys[1])], [(0, 1, 3, 2), (8, 10, 11, 9)]+[f for b in (0, 4) for f in ((b, b+4, b+5, b+1), (b+2, b+3, b+7, b+6), (b, b+2, b+6, b+4), (b+1, b+5, b+7, b+3))]); a.pon(orienta(o), '#a9afb4', METAL, 40)
        a.pon(cil((0, 0), r0*.2, w*.3, w*.88, 24, r0*.16), '#60676c', METAL)
    return a
def camioneta_o_suv(tipo='suv', col='#7c8a92'):
    a = Auto(); pick = tipo == 'pickup'; L = 4.5 if not pick else 5.25; f, t = L/2, -L/2; ej = (f-.88, t+(.86 if not pick else 1.12)); R = .37; W = .93; capo = .98; cint = 1.02
    # medio perfil: 9 puntos de abajo a arriba
    def per(w, y0, yc, top, cen, punta=0): return [(0, y0), (w*.72, y0), (w*.93, y0+.05), (w*.99, y0+.22), (w, (y0+yc)/2+.08), (w*.985, yc-.10), (w*.93, yc-.015), (w*.80, top), (0, cen)]
    atras = .98 if pick else 1.04
    est = [(t, per(W*.86, .44, atras-.10, atras-.08, atras-.07)), (t+.05, per(W*.93, .36, atras-.03, atras-.01, atras)), (t+.3, per(W*.985, .29, atras, atras+.02, atras+.03)), (t+1.0, per(W, .27, 1.02, 1.05, 1.06)), (-.3, per(W, .27, 1.01, 1.04, 1.05)), (.75, per(W, .27, 1.0, 1.03, 1.05)), (f-1.35, per(W*.995, .27, .97, 1.02, 1.05)), (f-.75, per(W*.985, .28, .92, .97, 1.0)), (f-.25, per(W*.94, .30, .83, .885, .92)), (f-.05, per(W*.84, .36, .74, .79, .83)), (f, per(W*.76, .42, .68, .71, .74))]
    c = casco(est, 3)
    xr = (-1.98, .82) if not pick else (-.98, .98)  # cabina
    if pick: w0, w1, x0, x1, xt0, xt1, alt = .84, .62, -1.02, 1.28, -.86, .42, 1.78
    else: w0, w1, x0, x1, xt0, xt1, alt = .84, .60, -2.12, 1.22, -1.72, .30, 1.70
    def cab(x, k, w, y): return (x, [(0, .92), (w, .92), (w*k[0], (.92+y)/2), (w*k[1], y-.06), (w*k[1]*.78, y-.005), (0, y)])
    g = casco([(x0, [(0, .92), (w0*.86, .92), (w0*.85, .97), (w0*.84, 1.0), (w0*.6, 1.02), (0, 1.03)]), (x0+.08, [(0, .9), (w0*.95, .9), (w0*.90, 1.15, .07), (w0*.84, 1.32, .16), (w0*.6, 1.36, .19), (0, 1.37, .2)]), (xt0, [(0, .9), (w0, .9), (w0*.93, 1.3), (w1*1.06, alt-.09), (w1*.8, alt-.03), (0, alt-.015)]), (xt0+.5, [(0, .9), (w0*1.01, .9), (w0*.95, 1.32), (w1*1.12, alt-.06), (w1*.86, alt), (0, alt+.02)]), (xt1-.45, [(0, .9), (w0*1.01, .9), (w0*.95, 1.32), (w1*1.12, alt-.06), (w1*.86, alt), (0, alt+.02)]), (xt1, [(0, .9), (w0, .9), (w0*.93, 1.3), (w1*1.07, alt-.10), (w1*.82, alt-.04), (0, alt-.02)]), (x1-.42, [(0, .9), (w0*.98, .9), (w0*.92, 1.12), (w0*.86, 1.33, -.05), (w0*.62, 1.38, -.05), (0, 1.40, -.04)]), (x1, [(0, .92), (w0*.92, .92), (w0*.90, .97), (w0*.88, 1.0), (w0*.62, 1.03), (0, 1.05)])], 3)
    if pick: bool_(c, prisma([(-W*.79, .62), (W*.79, .62), (W*.79, 1.4), (-W*.79, 1.4)], 'x', t+.10, x0-.05, .05)); c2 = None
    for x in ej: bool_(c, cil((x, R), R*1.17, -1.2, 1.2, 48))
    base = copia(c)
    # líneas de puertas y capó: ranuras reales
    dx = [x1-.42, .06, -.92] if not pick else [x1-.42, .02, -.98]
    for x in dx: bool_(c, prisma([(x, .40), (x+.012, .40), (x+.012, 1.2), (x, 1.2)], 'y', -1.1, 1.1)) if x < dx[0] or True else 0
    bool_(c, prisma([(dx[-1], .392), (dx[0], .392), (dx[0], .404), (dx[-1], .404)], 'y', -1.1, 1.1))
    for s in (-1, 1): bool_(c, prisma([(f-.30, s*.70), (f-1.36, s*.79), (f-1.36, s*.802), (f-.30, s*.712)], 'z', .8, 1.3))
    bool_(c, prisma([(f-.305, -.71), (f-.293, -.71), (f-.293, .71), (f-.305, .71)], 'z', .8, 1.3)); a.pon(copia(base, -.014), '#0c0e10', MATE); a.pon(c, col, PINTURA, 30)
    for x in ej:
        a.pon(cil((x, R), R*1.17, -.86, .86, 40), '#0d0f10', MATE)
        for s in (-1, 1): o = torno([(s*W*.955, R*1.15), (s*W*1.0, R*1.16), (s*W*1.012, R*1.2), (s*W*1.0, R*1.30), (s*W*.95, R*1.31)], 40, -.2, math.pi+.2); o.data.transform(__import__('mathutils').Matrix.Translation((x, 0, R))); a.pon(o, '#1d2023', PLAST)
    # zócalos y parachoques en plástico
    P = lambda *k, **z: prisma(*k, **z)
    a.parche(base, P([(t-.1, .2), (f+.1, .2), (f+.1, .40), (t-.1, .40)], 'y', -1.2, 1.2), '#1d2023', PLAST, .008)
    a.parche(base, P([(-.62, .42), (.62, .42), (.56, .56), (-.56, .56)], 'x', f-.4, f+.2, .04), '#101214', PLAST, .010); a.parche(base, P([(-.50, .625), (.50, .625), (.46, .745), (-.46, .745)], 'x', f-.4, f+.2, .035), '#14171a', PLAST, .012)
    for k in range(3): a.parche(base, P([(-.47, .645+k*.032), (.47, .645+k*.032), (.47, .655+k*.032), (-.47, .655+k*.032)], 'x', f-.4, f+.2), '#aeb4b8', METAL, .017)
    for s in (-1, 1):
        a.parche(base, P([(s*.52, .655), (s*.90, .69), (s*.93, .80), (s*.55, .765)], 'x', f-.62, f+.2, .04), '#e9f1f4', LUZ, .012); a.parche(base, P([(s*.56, .69), (s*.74, .70), (s*.74, .75), (s*.56, .735)], 'x', f-.62, f+.2, .02), '#2a3036', PLAST, .015); a.parche(base, P([(s*.62, .45), (s*.76, .45), (s*.76, .53), (s*.62, .53)], 'x', f-.4, f+.2, .03), '#dfe6e8', LUZ, .012)
        a.parche(base, P([(s*.62, .74), (s*.95, .72), (s*.95, .93), (s*.66, .92)], 'x', t-.2, t+.34, .04), '#a3141a', LUZ, .012); a.caja((x1-.36, s*.97, 1.08), (.13, .2, .15), col, PINTURA, .05); a.caja((x1-.42, s*.97, 1.08), (.02, .17, .12), '#9fb0ba', VIDRIO, .02); a.tubo((x1-.36, s*.84, 1.03), (x1-.36, s*.93, 1.06), .02, '#15181b', PLAST)
        for x in dx[1:]: a.caja((x+.13, s*W*1.012, .90), (.19, .035, .032), col, PINTURA, .014)
        a.tubo((xt0+.15, s*w1*.93, alt-.012), (xt1-.2, s*w1*.93, alt-.012), .018, '#23272a', PLAST) if not pick else None
    a.caja((f+.008, 0, .585), (.012, .36, .12), '#f4f5f2', MATE, .01); a.caja((t-.005, 0, .64), (.012, .36, .12), '#f4f5f2', MATE, .01); a.caja((t-.02, 0, .46), (.1, 1.5, .12), '#1d2023', PLAST, .03)
    # cabina: vidrio oscuro y marco pintado con los huecos cortados
    a.pon(copia(g, -.012), '#0e1519', VIDRIO, 40); m = copia(g, .004); by = 1.045
    if pick: V = [[(.88, by), (.30, 1.63), (.06, 1.66), (.06, by)], [(-.02, by), (-.02, 1.66), (-.56, 1.64), (-.78, 1.5), (-.84, by)]]
    else: V = [[(.80, by), (.16, 1.58), (.10, 1.60), (.10, by)], [(.02, by), (.02, 1.60), (-.86, 1.60), (-.86, by)], [(-.94, by), (-.94, 1.59), (-1.42, 1.54), (-1.72, 1.28), (-1.60, by+.05)]]
    for v in V: bool_(m, prisma(v, 'y', -1.2, 1.2, .05))
    bool_(m, prisma([(-w0*.80, 1.06), (w0*.80, 1.06), (w1*.93, alt-.10), (-w1*.93, alt-.10)], 'x', xt1-.06, x1+.3, .06)); bool_(m, prisma([(-w0*.76, 1.12), (w0*.76, 1.12), (w1*.88, alt-.12), (-w1*.88, alt-.12)], 'x', x0-.3, xt0+.05, .06)); a.pon(m, col, PINTURA, 30)
    for v in V: a.parche(g, prisma([(v[0][0]+.05, by-.02), (v[-1][0]-.0, by-.02), (v[-1][0], by-.004), (v[0][0]+.05, by-.004)], 'y', -1.2, 1.2), '#c5cbce', METAL, .008) if False else None
    for s in (-.35, .35): a.tubo((x1-.12, s, 1.07), (x1-.40, s+.42, 1.30), .008, '#101214', PLAST, 6)
    if pick: a.caja(((t+x0)/2+.02, 0, .66), (x0-t-.2, W*1.56, .05), '#1b1e20', PLAST, .01); a.tubo((x0-.10, -.62, 1.02), (x0-.10, -.62, 1.62), .03, '#15181b', PLAST); a.tubo((x0-.10, .62, 1.02), (x0-.10, .62, 1.62), .03, '#15181b', PLAST); a.tubo((x0-.10, -.62, 1.62), (x0-.10, .62, 1.62), .03, '#15181b', PLAST); [a.caja((t+.65+k*.62, .1-k*.2, .92), (.55, .6, .46), '#c08f58', MATE, .015) for k in range(2)]
    return a, ej, R, W-.13
def camion(col='#ff6a1a'):
    a = Auto(); f = 3.25; W = 1.06; R = .44; ej = (2.18, -2.05)
    def p(w, y0, y1, dx=0): return [(0, y0), (w*.8, y0), (w*.97, y0+.08), (w, y0+.4), (w, 1.35), (w*.985, 1.55), (w*.93, 2.1, dx*.6), (w*.88, y1-.16, dx), (w*.74, y1-.03, dx), (0, y1, dx)]
    c = casco([(1.42, p(W*.95, .62, 2.52)), (1.46, p(W, .56, 2.56)), (1.7, p(W, .55, 2.60)), (2.5, p(W, .55, 2.60)), (2.95, p(W*.995, .55, 2.55, -.18)), (3.18, p(W*.965, .56, 2.48, -.36)), (3.27, p(W*.90, .62, 2.40, -.44))], 3)
    bool_(c, cil((ej[0], R), R*1.2, -1.4, 1.4, 48)); base = copia(c); P = prisma
    for x in (1.66, 2.72): bool_(c, P([(x, .98 if x > 2 else .75), (x+.013, .98 if x > 2 else .75), (x+.013, 2.36), (x, 2.36)], 'y', -1.3, 1.3))
    bool_(c, P([(1.66, 2.35), (2.72, 2.35), (2.72, 2.362), (1.66, 2.362)], 'y', -1.3, 1.3)); bool_(c, P([(-1.2, 1.375), (1.2, 1.375), (1.2, 1.388), (-1.2, 1.388)], 'x', 2.9, 3.6)); a.pon(copia(base, -.015), '#0c0e10', MATE); a.pon(c, col, PINTURA, 30)
    a.parche(base, P([(-.90, 1.50), (.90, 1.50), (.80, 2.30), (-.80, 2.30)], 'x', 2.6, 3.6, .09), '#0e1519', VIDRIO, .008)
    for s in (-1, 1):
        yy = sorted((s*.6, s*1.3)); a.parche(base, P([(1.80, 1.50), (2.98, 1.42), (2.74, 2.26), (1.80, 2.28)], 'y', *yy, .07), '#0e1519', VIDRIO, .008); a.parche(base, P([(s*.60, .98), (s*1.02, .98), (s*1.02, 1.24), (s*.64, 1.24)], 'x', 2.86, 3.6, .05), '#eaf1f3', LUZ, .014); a.parche(base, P([(s*.66, 1.03), (s*.83, 1.03), (s*.83, 1.19), (s*.68, 1.19)], 'x', 2.86, 3.6, .05), '#2b3238', PLAST, .018); a.parche(base, P([(s*.93, 1.02), (s*1.1, 1.02), (s*1.1, 1.2), (s*.93, 1.2)], 'x', 2.8, 3.2, .02), '#ff9620', LUZ, .018)
        a.caja((1.83, s*W*1.012, 1.28), (.2, .04, .04), '#15181b', PLAST, .016); a.caja((2.95, s*1.30, 1.92), (.09, .24, .46), '#15181b', PLAST, .04); a.caja((2.90, s*1.30, 1.92), (.02, .19, .38), '#a5b5be', VIDRIO, .02); a.tubo((2.86, s*.98, 2.2), (2.95, s*1.28, 2.12), .016, '#15181b', PLAST); a.tubo((2.90, s*1.02, 1.62), (2.95, s*1.28, 1.72), .016, '#15181b', PLAST)
        a.caja((1.62, s*.98, .62), (.32, .2, .05), '#33393d', METAL, .015); a.caja((1.62, s*.98, .92), (.3, .16, .04), '#33393d', METAL, .015)
        o = torno([(s*W*.96, R*1.18), (s*W*1.005, R*1.19), (s*W*1.012, R*1.23), (s*W*1.0, R*1.31), (s*W*.95, R*1.32)], 40, -.05, math.pi+.05); o.data.transform(__import__('mathutils').Matrix.Translation((ej[0], 0, R))); a.pon(o, '#1d2023', PLAST)
    a.pon(cil((ej[0], R), R*1.2, -.98, .98, 40), '#0d0f10', MATE); a.parche(base, P([(-.56, 1.02), (.56, 1.02), (.60, 1.30), (-.60, 1.30)], 'x', 2.9, 3.6, .05), '#14171a', PLAST, .012); [a.parche(base, P([(-.52, 1.06+k*.06), (.52, 1.06+k*.06), (.52, 1.085+k*.06), (-.52, 1.085+k*.06)], 'x', 2.9, 3.6), '#c3c9cc', METAL, .022) for k in range(4)]
    bp = casco([(2.84, [(0, .42), (.9, .42), (1.05, .46), (1.08, .62), (1.05, .80), (.9, .84), (0, .84)]), (3.05, [(0, .42), (.9, .42), (1.06, .46), (1.09, .62), (1.06, .80), (.9, .84), (0, .84)]), (3.30, [(0, .42), (.8, .42), (.98, .46), (1.01, .62), (.98, .80), (.8, .84), (0, .84)]), (3.40, [(0, .47), (.7, .47), (.84, .50), (.86, .62), (.84, .76), (.7, .79), (0, .79)])], 2); b2 = copia(bp); a.pon(bp, '#e8ebec', PINTURA, 40)
    a.parche(b2, P([(-.5, .5), (.5, .5), (.5, .74), (-.5, .74)], 'x', 3.1, 3.6, .04), '#15181b', PLAST, .008); a.caja((3.415, 0, .62), (.012, .36, .13), '#f4f5f2', MATE, .01); [a.parche(b2, P([(s*.66, .55), (s*.80, .55), (s*.80, .68), (s*.66, .68)], 'x', 3.0, 3.6, .04), '#eef4f5', LUZ, .008) for s in (-1, 1)]; bpy.data.objects.remove(b2)
    for s in (-.45, .45): a.tubo((3.24, s-.2, 1.47), (3.10, s+.28, 1.80), .010, '#101214', PLAST, 6)
    for s in (-.7, -.35, 0, .35, .7): a.caja((2.62, s, 2.575), (.12, .1, .05), '#ff9620', LUZ, .02)
    # deflector y caja de carga
    d = casco([(1.42, [(0, 2.5), (.85, 2.5), (.86, 2.9), (.82, 3.22), (.7, 3.30), (0, 3.32)]), (1.7, [(0, 2.5), (.86, 2.5), (.86, 2.85), (.82, 3.14), (.7, 3.22), (0, 3.25)]), (2.3, [(0, 2.5), (.8, 2.5), (.8, 2.62), (.76, 2.72), (.64, 2.78), (0, 2.80)]), (2.55, [(0, 2.5), (.7, 2.5), (.7, 2.54), (.68, 2.57), (.6, 2.59), (0, 2.60)])], 2); a.pon(d, col, PINTURA, 40)
    x0, x1, z0, z1 = -3.45, 1.22, 1.0, 3.42; H = z1-z0; a.caja(((x0+x1)/2, 0, (z0+z1)/2), (x1-x0, 2.2, H), '#f3f4f1', PINTURA, .035, cortes=12)
    for s in (-1, 1):
        for z in (z0+.05, z1-.05): a.caja(((x0+x1)/2, s*1.105, z), (x1-x0+.02, .05, .11), '#b9bfc2', METAL, .015)
        for x in (x0+.04, x1-.04): a.caja((x, s*1.105, (z0+z1)/2), (.09, .05, H), '#b9bfc2', METAL, .015)
        for x in np.arange(x0+.2, x1-.1, .16): a.caja((x, s*1.133, z0+.05), (.018, .008, .018), '#8a9196', METAL, 0); a.caja((x, s*1.133, z1-.05), (.018, .008, .018), '#8a9196', METAL, 0)
        for x in np.arange(x0+.35, x1-.2, .75): a.caja((x, s*1.133, z0+.05), (.12, .008, .035), '#ffb020', LUZ, .006)
        a.caja((-.35, s*1.04, .74), (1.75, .04, .34), '#c9ced0', METAL, .015); [a.caja((-.35, s*1.07, .62+k*.12), (1.75, .03, .03), '#8a9196', METAL, .01) for k in range(3)]; a.caja((ej[1], s*.90, 1.0), (1.15, .32, .04), '#17191b', PLAST, .015); a.caja((ej[1]-.60, s*.90, .72), (.02, .32, .42), '#17191b', GOMA, .005)
        a.caja((x0-.03, s*.92, .82), (.05, .3, .14), '#a3141a', LUZ, .02); a.tubo((x0-.03, s*.5, z0+.1), (x0-.03, s*.5, z1-.1), .018, '#8a9196', METAL, 8)
    for s in (-.36, .36): a.caja((-1.1, s, .78), (4.9, .09, .2), '#1b1e20', PLAST, .01)
    a.tubo((.75, -.62, .70), (.05, -.62, .70), .2, '#9aa1a5', METAL, 24); a.tubo((ej[1], -.8, R), (ej[1], .8, R), .07, '#202427', PLAST); a.caja((x0-.02, 0, .55), (.06, 1.9, .12), '#23282b', PLAST, .02); a.caja((x0-.025, 0, (z0+z1)/2), (.02, .02, H-.12), '#6d7478', MATE, 0); a.caja((x0-.035, 0, .82), (.012, .36, .13), '#f4f5f2', MATE, .01)
    return a, ej, R, W-.16

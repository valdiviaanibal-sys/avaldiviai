"""Arma la calle, calcula la luz de día y de noche con Cycles y exporta dia/calle/*.bin y suelos. Uso: hornear.py [muestras] [tramos...]"""
import os, sys, json, gzip, time, struct
from calle import *; import calle; from PIL import Image; from scipy.ndimage import gaussian_filter
SPP = int(sys.argv[1]) if len(sys.argv) > 1 else 48; SOLO = [int(a) for a in sys.argv[2:]] or list(range(8))
SAL = AQUI.parent.parent / 'dia' / 'calle'; SAL.mkdir(exist_ok=True); B = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = SPP; C.max_bounces = 4; C.diffuse_bounces = 3; C.sample_clamp_indirect = 4; C.use_denoising = False; S.view_settings.view_transform = 'Standard'
def material(nom, img=None):
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o, d, e, a = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfDiffuse'), N.new('ShaderNodeEmission'), N.new('ShaderNodeAddShader'); L.new(d.outputs[0], a.inputs[0]); L.new(e.outputs[0], a.inputs[1]); L.new(a.outputs[0], o.inputs[0])
    if img: t = N.new('ShaderNodeTexImage'); t.image = img; L.new(t.outputs[0], d.inputs[0]); e.inputs[1].default_value = 0; b = N.new('ShaderNodeTexImage'); b.name = 'horno'
    else: c, k = N.new('ShaderNodeAttribute'), N.new('ShaderNodeAttribute'); c.attribute_name = 'alb'; k.attribute_name = 'ed'; k.name = 'emi'; L.new(c.outputs[0], d.inputs[0]); L.new(k.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1
    return m
MAT = material('pieza')
def objeto(nom, v, n, c, ed, en, f, mat=MAT):
    m = bpy.data.meshes.new(nom); m.vertices.add(len(v)); m.vertices.foreach_set('co', B(v).astype('f4').ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.astype('i4').ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype='i4')); m.update(); m.validate()
    for k, a in (('alb', c), ('ed', ed), ('en', en), ('luz', c*0)): at = m.attributes.new(k, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([a, np.ones((len(a), 1))], 1).astype('f4').ravel())
    m.shade_smooth(); m.normals_split_custom_set_from_vertices(B(n)); o = bpy.data.objects.new(nom, m); bpy.context.collection.objects.link(o); m.materials.append(mat); return o
def ruido(h, w, s, sem): r = np.random.default_rng(sem).standard_normal((h, w)); r = gaussian_filter(r, s, mode='wrap'); return r / r.std()
PX = 60; Z0, Z1 = -5.7, 10.0; W, H = 26*PX, int((Z1-Z0)*PX)
def suelo_img(i):
    z = np.linspace(Z0, Z1, H)[:, None]*np.ones((1, W)); x = (np.arange(W)/PX-13)[None]*np.ones((H, 1)); im = np.zeros((H, W, 3)); s = lambda h: lin(h)
    asf = s('#565550')*(1+.10*ruido(H, W, .7, i)+.07*ruido(H, W, 14, i+9)+.05*ruido(H, W, 50, i+3))[..., None]; asf = asf*(1+.10*np.exp(-((np.abs(np.abs(z)-1.6)-.75)/.35)**2))[..., None]
    ver = s('#86984a')*(1+.16*ruido(H, W, 1.2, i+20)+.16*ruido(H, W, 22, i+30))[..., None]; q = np.clip((ruido(H, W, 30, i+40)-.5)*1.2, 0, 1)[..., None]; ver = ver*(1-q)+s('#b7a462')*q*(1+.1*ruido(H, W, 1, i+50))[..., None]
    b = np.floor((x+13)/1.3).astype(int); c = np.floor((z+5.7)/1.3).astype(int); jr = np.random.default_rng(i+70).uniform(-.09, .09, (40, 40)); bal = s('#c3bdb0')*(1+jr[b % 40, c % 40]+.05*ruido(H, W, 1.2, i+60)+.04*ruido(H, W, 12, i+61))[..., None]; j = (np.abs(((x+13) % 1.3)-.65) > .625) | (np.abs(((z+5.7) % 1.3)-.65) > .625); bal = np.where(j[..., None], bal*.55, bal)
    im = np.where((z < -3.1)[..., None], bal, np.where((z < 3.3)[..., None], asf, ver)); u = (x+13) % 5.2; ra = (np.abs(z) < .075) & (u < 2.4); im = np.where((ra & (ruido(H, W, 1.6, i+80) < 1.7))[..., None], s('#e9e4d2'), im)
    for k in (-2.85, 2.85): im = np.where(((np.abs(z-k) < .05) & (ruido(H, W, 1.6, i+81) < 1.8))[..., None], s('#d9d4c4'), im)
    if i in (2, 5): pc = (np.abs(x-(-2 if i == 2 else -7.5)) < 1.6) & (np.abs(z) < 2.7) & (((z+2.7) % .9) < .5); im = np.where(pc[..., None], s('#efeadb')*(1+.05*ruido(H, W, 2, 5))[..., None], im)
    from PIL import ImageDraw; g = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(g); q = np.random.default_rng(i+200)
    for _ in range(13):
        a, b, t = q.uniform(0, W), q.uniform((-2.9-Z0)*PX, (3.1-Z0)*PX), q.uniform(0, 6.3); L = [(a, b)]
        for _ in range(q.integers(12, 45)): t += q.normal(0, .45); a += math.cos(t)*9; b += math.sin(t)*9; L.append((a, b))
        dr.line(L, fill=int(q.uniform(120, 230)), width=int(q.integers(1, 4)))
    en = (np.abs(z) < 3.0)[..., None]; im = np.where(en, im*(1-.6*(np.asarray(g)/255.)[..., None]), im)
    for _ in range(3): a, b, w_, h_ = q.uniform(-12, 10), q.uniform(-2.4, 1.6), q.uniform(1, 3), q.uniform(.7, 1.5); m_ = ((x > a) & (x < a+w_) & (z > b) & (z < b+h_))[..., None]; im = np.where(m_ & en, im*.74, im)
    for _ in range(9): a, b, w_ = q.uniform(-13, 13), q.uniform(-5.4, 2.8), q.uniform(.1, .5); im = im*(1-.4*np.exp(-(((x-a)/w_)**2+((z-b)/(w_*.7))**2)))[..., None]
    r = np.hypot(x-9, z-1.2); im = np.where((r < .42)[..., None], s('#33383b')*(1+.5*(((x*9).astype(int)+(z*9).astype(int)) % 2))[..., None], im); im = np.where((np.abs(r-.45) < .035)[..., None], s('#23272a'), im); im = np.where(((np.abs(x+4) < .35) & (np.abs(z+2.86) < .16))[..., None], s('#1b1e20'), im)
    return np.clip(im, 0, 1)
def suelo(i, cx):
    a = suelo_img(i); im = bpy.data.images.new(f's{i}', W, H, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([a[::-1], np.ones((H, W, 1))], 2).astype('f4').ravel()); mt = material(f'suelo{i}', im); v, t, f = [], [], []
    for z0, z1, y in ((Z0, -3.1, .16), (-3.1, 3.3, 0), (3.3, Z1, .1)): k = len(v); v += [[cx-13, y, z0], [cx+13, y, z0], [cx+13, y, z1], [cx-13, y, z1]]; f.append([k, k+3, k+2, k+1]); t += [[0, z0], [1, z0], [1, z1], [0, z1]]
    m = bpy.data.meshes.new(f'suelo{i}'); m.from_pydata(B(np.array(v, float)).tolist(), [], f); uv = m.uv_layers.new(); t = np.array(t, float); t[:, 1] = 1-(t[:, 1]-Z0)/(Z1-Z0)
    for l in m.loops: uv.data[l.index].uv = t[l.vertex_index]
    m.materials.append(mt); o = bpy.data.objects.new(f'suelo{i}', m); bpy.context.collection.objects.link(o); return o
CX = [-78+26*i for i in range(7)]+[104]; import forma; obs, sue, info = {}, {}, {}; t0 = time.time()
def arma(i, cx, n=None):
    global rng
    import forma; forma.rng = calle.rng = np.random.default_rng(100+i); f = Forma()
    with f.en(cx, 0, 0): TRAMOS[i](f); fondo_comun(f, i); frente_comun(f, i)
    return f
def separa(nom, f):
    v, n, c, ed, en, F = f.junta(); q = np.zeros(len(v), bool)
    for a, b in f.let: q[a:b] = True
    m = q[F[:, 0]]; o = []
    for cual, kk in ((~m, ~q), (m, q)):
        if not kk.any(): continue
        ren = np.cumsum(kk)-1; ob = objeto(nom+('L' if cual is not None and kk is q else ''), v[kk], n[kk], c[kk], ed[kk], en[kk], ren[F[cual]]); ob['ver'] = 0; o.append((ob, kk))
    if len(o) > 1: ob = o[1][0]; ob.visible_shadow = ob.visible_diffuse = False; ob.visible_camera = True
    return o
for i in range(8): f = arma(i, CX[i]); d = f.junta(); obs[i] = separa(f't{i}', f); sue[i] = suelo(i, CX[i]); info[i] = f; print(i, len(d[0]), 'vértices', len(d[5]), 'triángulos', flush=True)
# entorno de la izquierda para que el primer tramo no reciba luz de más
f = arma(7, -104); objeto('izq', *f.junta()); suelo(17, -104)
# terreno de atrás, orilla y cordillera
g = Forma(); g.m = 13; nx, nz = 330, 40; X, Z = np.meshgrid(np.linspace(-190, 190, nx+1), np.linspace(-5.6, -44, nz+1), indexing='ij'); or_ = -33+3*np.sin(X*.07)+2*np.sin(X*.19); Y = np.where(Z > -11, .02, .1*np.sin(X*.4)*np.sin(Z*.6)); k = np.clip((or_+4-Z)/7, 0, 1); Y = Y*(1-k)-3*k; v = np.stack([X, Y, Z], -1).reshape(-1, 3); c = np.where((Y.ravel()[:, None] < -.45), lin('#cbbb92'), lin('#8a9c4c')); r2 = np.random.default_rng(5); c = c*(1+r2.uniform(-.14, .14, (len(v), 1))); F = Forma._malla(nx+1, nz+1); n = np.tile([0., 1, 0], (len(v), 1)); g.mete(v, n, g._orienta(v, n, F), c, var=0)
nx, nz = 420, 44; X, Z = np.meshgrid(np.linspace(-330, 330, nx+1), np.linspace(-190, -270, nz+1), indexing='ij'); q = (270+Z)/80; rid = lambda a, b, s: 1-np.abs(np.sin(X*a+s+1.7*np.sin(Z*b*.7+s))*np.cos(Z*b+s*2+1.3*np.sin(X*a*.6))); Y = (rid(.021, .05, 1)**2*30+rid(.052, .11, 3)**2*13+rid(.13, .23, 5)*5+rid(.31, .5, 2)*2.2)*np.sin(np.clip(q, 0, 1)*np.pi)**.8*(.72+.28*np.sin(X*.013+1))-4; v = np.stack([X, Y, Z], -1).reshape(-1, 3); F = Forma._malla(nx+1, nz+1); G = np.cross(v[F[:, 1]]-v[F[:, 0]], v[F[:, 2]]-v[F[:, 0]]); G[G[:, 1] < 0] *= -1; n = np.zeros_like(v); [np.add.at(n, F[:, j], G) for j in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True)
niv = np.clip((v[:, 1]+4*np.sin(v[:, 0]*.2)-19+9*(.62-n[:, 1]))/3, 0, 1)[:, None]; c = (lin('#5f7074')*(1-niv)+lin('#f4f8fb')*niv)*(1+r2.uniform(-.05, .05, (len(v), 1))); c = np.where(v[:, 1:2] < 3, lin('#5f7a55')*(1+r2.uniform(-.1, .1, (len(v), 1))), c); g.mete(v, n, g._orienta(v, n, F), c, var=0); 
nx, nz = 150, 30; X, Z = np.meshgrid(np.linspace(-190, 190, nx+1), np.linspace(9.9, 86, nz+1), indexing='ij'); Y = np.where(Z < 14, .08, .25*np.sin(X*.13)*np.sin(Z*.21)-.02); v = np.stack([X, Y, Z], -1).reshape(-1, 3); c = lin('#7f9246')*(1+r2.uniform(-.13, .13, (len(v), 1))); n = np.tile([0., 1, 0], (len(v), 1)); g.m = 13; g.mete(v, n, g._orienta(v, n, Forma._malla(nx+1, nz+1)), c, var=0); g.m = 0
obs['fondo'] = objeto('fondo', *g.junta()); info['fondo'] = g; g = Forma()
forma.rng = calle.rng = np.random.default_rng(77)
for fila, zz in enumerate((41, 56, 71)):
    for k, x in enumerate(np.arange(-112+fila*4, 128, 11.5)):
        if calle.rng.random() < .85:
            with g.en(x, 0, zz, math.pi): casa(g, 0, 0, 5.6, 3.2, 4.6, *[('#f1e6cf', '#b3341f'), ('#e4b84d', '#3c6f8a'), ('#9cc0c4', '#7b3b2f'), ('#d97b56', '#54636a'), ('#8fb08a', '#c4702e')][(k+fila*2) % 5], det=False)
        if calle.rng.random() < .7: arbol(g, x+5.6, zz+calle.rng.uniform(-3, 3), 1.2, 0, 45)
obs['sur'] = objeto('sur', *g.junta()); info['sur'] = g
# piezas que se mueven: se hornean solas, lejos
import vehiculos as V
def vehiculo(a):
    def g(f):
        q = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
        for v, n, c, m in a.p:
            with f.de(m): f.mete(q(v), q(n), np.arange(len(v)).reshape(-1, 3), c, var=0)
    return g
_antes = set(bpy.data.objects)
_cam, _suv, _pick = V.camion(), V.camioneta_o_suv('suv', '#5d7480'), V.camioneta_o_suv('pickup', '#8e2a24')
json.dump({k: dict(ejes=[round(float(e), 3) for e in a[1]], r=a[2], z=round(float(a[3]), 3)) for k, a in (('camion', _cam), ('suv', _suv), ('pickup', _pick))}, open(SAL/'vehiculos.json', 'w'))
_rue, _ruc = V.rueda(.37, .25), V.rueda(.44, .27, camion=True)
for o in set(bpy.data.objects)-_antes: bpy.data.objects.remove(o)  # restos de las booleanas
def paso(*a, **k): return lambda f: persona(f, 0, 0, 0, *a, y=0, brazo=(0, 0), **k)
ANDAN = dict(anda0=paso('#3d5a73', '#2b2f36', mochila='#7a3b2a'), anda1=paso('#b5485f', '#2f3a4d', pelo='#20130d', falda=True, lleva='bolsa'), anda2=paso('#d9d3c4', '#5b4a3a', gorro='#33424c', pelo='#6e6a66', piel='#b87f5e'), anda3=paso('#ff6a1a', '#27323a', gorro='#ff6a1a', lleva='tablet'), anda4=paso('#4f7a5a', '#3b4658', pelo='#7a4a22', piel='#dba784', mochila='#24303a'), anda5=paso('#8a6db0', '#23262c', pelo='#a8763f', piel='#e0b091', lleva='bolsa'), anda6=paso('#2a2d33', '#6b6f73', pelo='#141010', piel='#a8714f', lleva='fono'), anda7=paso('#e0b23a', '#3a5a78', pelo='#3a2418', mochila='#a8322a', esc=.72))
def cajita(f): carton(f, 0, 0, 0, .78, .62)
def pin(f): f.bola(0, 2.35, 0, .85, '#ffffff', nx=24, ny=16); f.tubo([0, 0, 0], [0, 1.95, 0], .02, '#ffffff', .74, 24, False, 6)
def equipo(w, h):
    def g(f):
        r = .3; f.caja(0, .0, 0, w+.5, h+.5, .5, '#171b1d', .22, .7); f.caja(0, .06, .03, w+.38, h+.38, .47, '#3a4246', .2, .9)
        f.caja(w/2+.26, h*.62, 0, .06, .8, .16, '#3a4246', .02)
    return g
PIEZAS = dict(**ANDAN, camion=vehiculo(_cam[0]), suv=vehiculo(_suv[0]), pickup=vehiculo(_pick[0]), rueda=vehiculo(_rue), ruedac=vehiculo(_ruc), caja=cajita, pin=pin, celular=equipo(4.1, 8.87), monitor=equipo(9.6, 6))
FORMAS = {}
for j, (k, fn) in enumerate(PIEZAS.items()): import forma; f = Forma(); fn(f); FORMAS[k] = f; d = f.junta(); d[0] = d[0]+[j*60-150, 400 if k != 'rueda' and k != 'camion' else 400, 0]; obs[k] = objeto(k, *d); info[k] = (j*60-150, 400)
# luces
W_ = bpy.data.worlds.new('w'); S.world = W_; W_.use_nodes = True; T = W_.node_tree; bg = T.nodes.get('Background') or T.nodes.new('ShaderNodeBackground')
sun = bpy.data.lights.new('sol', 'SUN'); so = bpy.data.objects.new('sol', sun); bpy.context.collection.objects.link(so); from mathutils import Vector; so.rotation_euler = Vector((.52, .62, -.72)).to_track_quat('-Z', 'Y').to_euler()
noct = []
def lampara(tipo, p, col, w, hacia=(0, 0, -1), **k): l = bpy.data.lights.new('l', tipo); l.color = lin(col); l.energy = w; [setattr(l, a, b) for a, b in k.items()]; o = bpy.data.objects.new('l', l); o.location = (p[0], -p[2], p[1]); o.rotation_euler = Vector((hacia[0], -hacia[2], hacia[1]) if hacia != (0, 0, -1) else (0, 0, -1)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); noct.append((l, w)); return l
for x, y, z in FAROLES: lampara('SPOT', (x, y, z), '#ffc37a', 420, spot_size=2.5, spot_blend=.7, shadow_soft_size=.18)
DIM = [(-10.6, 2.9, 5.2, 8), (-8.4, 1.8, 3.6, 7), (-11, 3.4, 4.3, 9), (-10.8, 4.3, 2.8, 5), (-9.2, 1.9, 3.6, 7), (-8.4, .9, 3.1, 6.5), (-10.2, -.2, 3.6, 6.5)]
for i, (a, b, h, d) in enumerate(DIM): lampara('AREA', (CX[i]+(a+b)/2, h-.35, F0-d*.42), ['#ffe2ad', '#ffd596', '#fff1d4', '#ffd9a0', '#ffd596', '#e4f0ff', '#eafff6'][i], 330, size=(b-a)*.8, size_y=d*.5, shape='RECTANGLE')
for i in range(7): an = i == 6; lampara('AREA', (CX[i]+(6.6 if an else 6.4), 4.6 if an else 5.2, -2.6), ['#bfeee0', '#dff2ea', '#ffe6b8', '#a9e6c8', '#e6eefc', '#8fb8ff', '#dff5ea'][i], 170, (0, -.35, 1), size=8 if an else 3.6, size_y=5 if an else 8, shape='RECTANGLE')
lampara('AREA', (CX[2]-4.6, 6.4, F0-1.3), '#fff0cf', 160, (0, .8, -.4), size=7, size_y=.4, shape='RECTANGLE'); lampara('AREA', (CX[6]-5.2, 5.3, F0+.5), '#7dffc9', 150, (0, -.5, 1), size=7, size_y=1, shape='RECTANGLE')
def modo(noche):
    bg.inputs[0].default_value = (*lin('#16315f'), 1) if noche else (*lin('#a9cdf2'), 1); bg.inputs[1].default_value = .32 if noche else 1.05; sun.energy = .10 if noche else 4.2; sun.color = lin('#9dbcff') if noche else lin('#ffe9c6'); sun.angle = .1; MAT.node_tree.nodes['emi'].attribute_name = 'en' if noche else 'ed'
    for l, w in noct: l.energy = w if noche else 0
    for l, w in noct[len(FAROLES):len(FAROLES)+7]: l.energy = w if noche else 90
R = S.render.bake; R.use_pass_direct = R.use_pass_indirect = R.use_pass_diffuse = R.use_pass_color = R.use_pass_emit = True; R.use_pass_glossy = R.use_pass_transmission = False; R.margin = 2
def activa(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def vert(o, spp): C.samples = spp; m = o.data; m.attributes.active_color = m.attributes['luz']; activa(o); bpy.ops.object.bake(type='COMBINED', target='VERTEX_COLORS'); a = np.zeros(len(m.vertices)*4, 'f4'); m.attributes['luz'].data.foreach_get('color', a); return a.reshape(-1, 4)[:, :3]
def une(l, spp):
    o = np.zeros((len(l[0][1]), 3))
    for ob, q in l: o[q] = vert(ob, spp)
    return o
def codifica(c): return np.clip(np.sqrt(np.clip(c, 0, 4)/4)*255+.5, 0, 255).astype('u1')
def exporta(nom, v, n, f, d, e, extra, centro, mt, alb, hu=None, gente=()):
    hu = np.zeros((len(v), 3)) if hu is None or not len(gente) else hu
    # une vértices casi iguales y promedia el ruido
    k = np.concatenate([np.round(v*400), np.round(n*6), mt[:, None], np.round(np.sqrt(alb)*24), hu[:, :2]], 1).astype('i4'); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); c = np.bincount(inv)[:, None]; m = lambda a: np.stack([np.bincount(inv, a[:, j]) for j in range(3)], 1)/c; v, n, d, e, mt = v[i]-centro, n[i], m(d), m(e), mt[i]; hu = hu[i]; f = inv[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    orden = np.full(len(v), -1); u, pr = np.unique(f.ravel(), return_index=True); sec = u[np.argsort(pr)]; orden[sec] = np.arange(len(sec)); v, n, d, e, mt, f = v[sec], n[sec], d[sec], e[sec], mt[sec], orden[f]; hu = hu[sec]; lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-6)*65535).astype('i8')
    dl = lambda a, t: np.diff(a, axis=0, prepend=0*a[:1]).astype(t); pl = dl(q, 'i4').astype('u2'); par = [((pl >> 0) & 255).astype('u1').T.tobytes(), (pl >> 8).astype('u1').T.tobytes(), dl(codifica(d).astype('i2'), 'u1').T.tobytes(), dl(codifica(e).astype('i2'), 'u1').T.tobytes(), dl(np.round(n*28).astype('i2'), 'u1').T.tobytes(), dl(mt.astype('i2')[:, None], 'u1').tobytes()] + ([dl(np.round(hu).astype('i2'), 'u1').T.tobytes()] if len(gente) else []); idx = np.diff(f.ravel(), prepend=0).astype('i4'); zz = ((idx << 1) ^ (idx >> 31)).astype('u4'); par += [((zz >> s) & 255).astype('u1').tobytes() for s in (0, 8, 16)]
    cab = json.dumps(dict(v=len(v), i=f.size, gente=[[round(float(p[0]-centro[0]), 3), round(float(p[1]), 3), p[2]] for p in gente], lo=lo.round(4).tolist(), hi=hi.round(4).tolist(), **extra)).encode(); b = gzip.compress(struct.pack('<I', len(cab))+cab+b''.join(par), 9); (SAL/f'{nom}.bin').write_bytes(b); print('  ', nom, len(v), f.size//3, len(b)//1024, 'KB', round(time.time()-t0), 's', flush=True)
# guarda cada paso para poder retomar; borrar /tmp/horno si cambia un modelo
TMP = __import__('pathlib').Path('/tmp/horno'); TMP.mkdir(exist_ok=True)
largo = lambda k: len(obs[k][0][1]) if isinstance(obs[k], list) else len(obs[k].data.vertices)
def solo(k):
    """al hornear un tramo solo se cargan sus vecinos: mucho más rápido"""
    ver = set() if k in PIEZAS else {'fondo', 'sur'} if k in ('fondo', 'sur') else {k-1, k, k+1, 'fondo'} if isinstance(k, int) and k < 7 else {7, 6, 'fondo'}
    ver.add(k)
    for c, o in obs.items():
        for q in (o if isinstance(o, list) else [(o, 0)]): q[0].hide_render = c not in ver
    for c, o in sue.items(): o.hide_render = c not in ver
    for o in bpy.data.objects:
        if o.name.startswith(('izq', 'suelo17')): o.hide_render = k != 0
res = {}
for noche in (0, 1):
    modo(noche)
    for k in ([*PIEZAS, *SOLO, 'fondo', 'sur'] if (len(sys.argv) < 3 or os.environ.get('PIEZAS')) else SOLO):
        ar = TMP/f'{k}_{noche}.npy'
        if ar.exists() and len(q := np.load(ar)) == largo(k): res[k, noche] = q; continue
        solo(k); modo(noche)
        if str(k).startswith('anda'): bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1; sun.energy = 0  # solo color y sombra propia: la luz la pone mundo.js según hacia dónde camina
        res[k, noche] = une(obs[k], SPP) if isinstance(obs[k], list) else vert(obs[k], SPP); np.save(ar, res[k, noche]); print('  luz', k, noche, round(time.time()-t0), 's', flush=True)
    modo(noche)
    for i in ([] if os.environ.get("SINSUELO") else [int(a) for a in os.environ["SUELOS"].split(",")] if os.environ.get("SUELOS") else SOLO):
        # la luz del suelo se calcula a media resolución y se multiplica por la textura completa
        solo(i); h, w = H//2, W//2; o = sue[i]; b = bpy.data.images.new(f'h{i}{noche}', w, h, float_buffer=True); N = o.data.materials[0].node_tree.nodes; N['horno'].image = b; N.active = N['horno']; C.samples = max(8, SPP//3); activa(o); R.use_pass_color = R.use_pass_emit = False; bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES'); R.use_pass_color = R.use_pass_emit = True; a = np.zeros(w*h*4, 'f4'); b.pixels.foreach_get(a); il = np.minimum(a.reshape(h, w, 4)[::-1, :, :3], 14)
        fr = [int((q-Z0)*PX/2) for q in (-3.1, 3.3)]; il = np.concatenate([gaussian_filter(p, (1.5, 1.5, 0), mode='nearest') for p in np.split(il, fr)]); il = il.repeat(2, 0).repeat(2, 1)[:H, :W]; fr = [2*q for q in fr]; il = np.concatenate([il, il[-1:].repeat(max(0, H-len(il)), 0)]); il = np.concatenate([gaussian_filter(p, (1, 1, 0), mode='nearest') for p in np.split(il, fr)])
        Image.fromarray(codifica(il*suelo_img(i))).save(SAL/f's{i}{"n" if noche else "d"}.webp', quality=82, method=6); print('  suelo', i, noche, round(time.time()-t0), 's', flush=True)
for k in {a for a, _ in res}:
    fo = info[k]
    if isinstance(fo, tuple): o = obs[k]; f = FORMAS[k]; d = f.junta(); exporta(k, d[0], d[1], d[5], res[k, 0], res[k, 1], {}, np.zeros(3), np.concatenate(f.mt), d[2], np.concatenate(f.hu), f.gente); continue
    d = fo.junta(); exporta(f't{k}' if isinstance(k, int) else k, d[0], d[1], d[5], res[k, 0], res[k, 1], dict(vid=[[round(float(q), 3) for q in (p-[CX[k] if isinstance(k, int) else 0, 0, 0]).ravel()] for p in fo.vid]), np.array([CX[k] if isinstance(k, int) else 0, 0, 0]), np.concatenate(fo.mt), d[2], np.concatenate(fo.hu), fo.gente)
json.dump([[round(a, 2) for a in p] for p in FAROLES], open(SAL/'faroles.json', 'w')); print('listo', round(time.time()-t0))

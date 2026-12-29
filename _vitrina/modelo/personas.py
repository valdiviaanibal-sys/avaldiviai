"""Personas y movimientos para la calle 3D. Fuente: Microsoft Rocketbox Avatar Library (MIT, (c) 2020 Microsoft), github.com/microsoft/Microsoft-Rocketbox
Uso: personas.py <carpeta Assets de Rocketbox>. Aligera cada persona, junta sus texturas en una y saca dia/gente/*.bin, *.webp y movimientos.bin
Ejes de salida: x derecha, y arriba, z adelante."""
import bpy, sys, json, gzip, struct, glob, pathlib, numpy as np
from mathutils import Matrix
from PIL import Image
A = pathlib.Path(sys.argv[1]); SAL = pathlib.Path(__file__).resolve().parents[2]/'dia'/'gente'; SAL.mkdir(exist_ok=True)
SOLO = sys.argv[2:]
H = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']+[f'{l} {n}' for l in 'LR' for n in ('Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger2', 'Finger21')]+[f'{l} {n}' for l in 'LR' for n in ('Thigh', 'Calf', 'Foot', 'Toe0')]
PADRE = {'Pelvis': None, 'Spine': 'Pelvis', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck'}
for l in 'LR': PADRE |= {f'{l} Clavicle': 'Neck', f'{l} UpperArm': f'{l} Clavicle', f'{l} Forearm': f'{l} UpperArm', f'{l} Hand': f'{l} Forearm', f'{l} Finger0': f'{l} Hand', f'{l} Finger2': f'{l} Hand', f'{l} Finger21': f'{l} Finger2', f'{l} Thigh': 'Pelvis', f'{l} Calf': f'{l} Thigh', f'{l} Foot': f'{l} Calf', f'{l} Toe0': f'{l} Foot'}
IH = {h: i for i, h in enumerate(H)}; PA = [-1 if PADRE[h] is None else IH[PADRE[h]] for h in H]
def reduce_(n):
    n = n.replace('Bip01 ', '')
    if n in IH: return IH[n]
    if n[2:8] == 'Finger': d = n[8:]; return IH[n[:2]+('Finger0' if d[0] == '0' else 'Finger2' if len(d) == 1 else 'Finger21')]
    return IH['Head']
EJ = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # de Blender a la página
def limpia(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mundo(ar, pose):
    """rotación y lugar de cada hueso, en ejes de la página"""
    Q, P = [], []
    for h in H: b = (ar.pose if pose else ar.data).bones['Bip01 '+h]; m = np.array(ar.matrix_world @ (b.matrix if pose else b.matrix_local)); r = m[:3, :3]/np.linalg.norm(m[:3, :3], axis=0); Q.append(EJ@r); P.append(EJ@m[:3, 3])
    return np.array(Q), np.array(P)
def quat(R): return np.array([[*(q := Matrix(r.tolist()).to_quaternion())][1:]+[q.w] for r in R])
def empaca(ruta, cab, partes): c = json.dumps(cab, separators=(',', ':')).encode(); c += b' '*(-len(c) % 4); b = gzip.compress(struct.pack('<I', len(c))+c+b''.join(partes), 9); ruta.write_bytes(b); return len(b)//1024
def d16(a): return np.diff(np.round(a).astype('i4'), axis=0, prepend=0*np.round(a[:1]).astype('i4')).astype('i2')
def mitades(a): u = a.astype('<i2').T.copy(order='C').view('u1').reshape(-1, 2); return u[:, 0].tobytes()+u[:, 1].tobytes()

MOV = dict(  # nombre: (archivo, cuadros por segundo de salida, segundos; 0 = ciclo completo de caminata)
    fa=('f_walk_neutral_01', 30, 0), fb=('f_walk_neutral_02', 30, 0), fc=('f_walk_neutral_03', 30, 0), fd=('f_walk_stroll_01', 30, 0), ma=('m_walk_neutral_01', 30, 0), mb=('m_walk_neutral_02', 30, 0), mc=('m_walk_neutral_03', 30, 0), md=('m_walk_stroll_01', 30, 0),
    fq=('f_idle_neutral_02', 10, 11), fm=('f_idle_look_around_02', 10, 0.01), ft=('f_gestic_talk_neutral_01', 10, 12), fw=('f_work_mid', 10, 12), fx=('f_cell_phone_textmessage', 10, 9),
    mq=('m_idle_neutral_01', 10, 11), mm=('m_idle_look_around_03', 10, 11), mt=('m_gestic_talk_neutral_01', 10, 12), mw=('m_work_mid', 10, 11), mv=('m_work_table', 10, 11), mx=('m_cell_phone_textmessage', 10, 9), mp=('m_cell_phone_talk_01', 10, 10), md2=('m_documents_idle', 10, 10), ml=('m_gestic_listen_neutral_01', 10, 10))
def movimientos():
    cab, par = {}, []; o = 0
    for k, (arch, fps, seg) in MOV.items():
        limpia(); bpy.ops.import_scene.fbx(filepath=glob.glob(str(A/f'Animations/*/{arch}.max.fbx'))[0]); ar = next(a for a in bpy.data.objects if a.type == 'ARMATURE'); S = bpy.context.scene; ini, fin = ar.animation_data.action.frame_range; ay = next((a for a in bpy.data.objects if a.name.startswith('MotionExtr')), None)
        _, rep = mundo(ar, False); camina = fps == 30; n = fin-ini; largo = n if seg < .1 else min(n, seg*30); mezcla = 0 if largo >= n else 24; T = np.arange(ini, ini+largo+(1e-6 if camina else 0), 30/fps)
        def lee(t): S.frame_set(int(t), subframe=t-int(t)); q, p = mundo(ar, True); return q, p[0], (EJ@np.array(ay.matrix_world.translation) if ay else np.zeros(3))
        L = [lee(t) for t in T]; Q = np.array([quat(l[0]) for l in L]); R = np.array([l[1] for l in L]); M = np.array([l[2] for l in L])
        for i in range(1, len(Q)): s = np.sign((Q[i]*Q[i-1]).sum(-1, keepdims=True)); Q[i] *= np.where(s == 0, 1, s)
        if mezcla:  # el final se funde con lo que venía antes del principio: el gesto vuelve a empezar sin saltos
            m = mezcla*fps//30; qf = Q[-m:].copy(); w = (np.arange(1, m+1)/(m+1))[:, None, None]; w = w*w*(3-2*w); q0 = Q[:1]*np.where((Q[:1]*Q[-1:]).sum(-1, keepdims=True) < 0, -1, 1); Q[-m:] = qf*(1-w)+q0*w; Q /= np.linalg.norm(Q, axis=-1, keepdims=True); R[-m:] = R[-m:]*(1-w[:, 0])+R[:1]*w[:, 0]
        if camina:
            dr = R[-1]-R[0]; tot = np.linalg.norm(dr[[0, 2]]); lin_ = np.linspace(0, 1, len(R))[:, None]*dr; R[:, [0, 2]] -= lin_[:, [0, 2]]; R[:, [0, 2]] -= R[:, [0, 2]].mean(0); vel = tot/(n/30)
        else: R[:, [0, 2]] -= R[:1, [0, 2]]; vel = 0
        b = [mitades(d16(Q.reshape(len(Q), -1)*32000)), mitades(d16(R*8000))]; cab[k] = dict(n=len(Q), fps=fps, v=round(float(vel), 4), alto=round(float(rep[0, 1]), 4), o=o); o += sum(map(len, b)); par += b; print(k, arch, len(Q), 'vel', round(float(vel), 2), 'avance', (M[-1]-M[0]).round(2), 'cadera', rep[0].round(2), R[:, 1].min().round(3), R[:, 1].max().round(3), flush=True)
    print('movimientos', empaca(SAL/'movimientos.bin', cab, par), 'KB')

def caja(c, d):
    v, f = [], []
    for e in range(3):
        for s in (-1, 1): n = np.zeros(3); n[e] = s; u = np.roll(np.eye(3)[e], 1); w = np.cross(n, u); k = len(v); v += [(c+(n+a*u+b*w)*d/2, n) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f += [[k, k+1, k+2], [k, k+2, k+3]]
    return np.array([a for a, _ in v]), np.array([b for _, b in v]), np.array(f)
def persona(ruta, tris=3400, fono=False):
    limpia(); nom = ruta.name; bpy.ops.import_scene.fbx(filepath=str(ruta/'Export'/f'{nom}.fbx')); ar = next(a for a in bpy.data.objects if a.type == 'ARMATURE'); ob = max((a for a in bpy.data.objects if a.type == 'MESH'), key=lambda a: len(a.data.polygons)); ar.data.pose_position = 'REST'; bpy.context.view_layer.update()
    me = ob.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); [ob.modifiers.remove(m) for m in list(ob.modifiers)]
    tex = {}
    for t in (ruta/'Textures').glob('*_color.tga'): tex['body' if '_body' in t.name else 'head' if '_head' in t.name else 'opacity'] = Image.open(t)
    # una sola imagen: cuerpo a la izquierda, cara y pelo a la derecha
    W, Hh = (1024, 512) if 'opacity' in tex or 'head' in tex else (512, 512); at = Image.new('RGBA', (W, Hh), (90, 70, 60, 255)); zona = {'body': (0, 0, 512, 512), 'head': (512, 0, 256, 256), 'opacity': (768, 0, 256, 256)}
    zona = {'body': (0, 0, 512, 512), 'head': (512, 0, 512, 256), 'opacity': (512, 256, 512, 256)}
    for k, im in tex.items():
        x, y, w, h = zona[k]; im = im.convert('RGBA' if k == 'opacity' else 'RGB')
        if k == 'opacity': al = np.asarray(im).astype(float); from scipy.ndimage import gaussian_filter as g; w_ = al[..., 3:]/255; s_ = g(al[..., :3]*w_, (12, 12, 0))/np.maximum(g(w_, (12, 12, 0)), 1e-3); im = Image.fromarray(np.concatenate([np.where(w_ > .5, al[..., :3], np.clip(s_, 0, 255)), al[..., 3:]], -1).astype('u1'))
        at.paste(im.resize((w, h), Image.LANCZOS).convert('RGBA'), (x, y))
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris/nt); m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); ev = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg); ev.calc_loop_triangles(); mw = np.array(ob.matrix_world); co = np.array([v.co for v in ev.vertices]); co = (EJ@(mw[:3, :3]@co.T+mw[:3, 3:])).T; nv = np.array([v.normal for v in ev.vertices]); nv = (EJ@(mw[:3, :3]@nv.T)).T; nv /= np.maximum(np.linalg.norm(nv, axis=1, keepdims=True), 1e-9)
    # el pelo y la ropa vienen por láminas: une normales de puntos iguales
    _, inv = np.unique(np.round(co*2000), axis=0, return_inverse=True); inv = inv.ravel(); s = np.stack([np.bincount(inv, nv[:, j]) for j in range(3)], 1)[inv]; l = np.linalg.norm(s, axis=1, keepdims=True); nv = np.where(l > .3, s/np.maximum(l, 1e-9), nv)
    gr = [reduce_(g.name) for g in ob.vertex_groups]; we = np.zeros((len(co), len(H)))
    for v in ev.vertices:
        for g in v.groups: we[v.index, gr[g.group]] += g.weight
    we /= np.maximum(we.sum(1, keepdims=True), 1e-9); uvl = ev.uv_layers.active.data; mats = [('opacity' if 'opacity' in (m.name if m else '') else 'head' if 'head' in (m.name if m else '') else 'body') for m in ev.materials]; clave, V, F = {}, [], []
    for t in ev.loop_triangles:
        zz = zona[mats[t.material_index] if mats[t.material_index] in tex else 'body']; f = []
        for li, vi in zip(t.loops, t.vertices):
            u, w = uvl[li].uv; u, w = (min(max(u, .001), .999) if -.01 <= u <= 1.01 else u % 1), (min(max(w, .001), .999) if -.01 <= w <= 1.01 else w % 1); q = (vi, round((zz[0]+u*zz[2])/W*4095), round((zz[1]+(1-w)*zz[3])/Hh*4095))
            if q not in clave: clave[q] = len(V); V.append(q)
            f.append(clave[q])
        if len(set(f)) == 3: F.append(f)
    V = np.array(V); F = np.array(F); vi = V[:, 0]; pos, nor, uv, we = co[vi], nv[vi], V[:, 1:].astype(float), we[vi]; Rq, Rp = mundo(ar, False)
    if fono:
        i, j, k_ = (IH[f'{fono} {n}'] for n in ('Hand', 'Finger2', 'Finger0')); ej = Rp[j]-Rp[i]; ej /= np.linalg.norm(ej); pu = Rp[k_]-Rp[i]; pu -= ej*pu.dot(ej); pu /= np.linalg.norm(pu); pal = np.cross(ej, pu); pal *= np.sign(pal[1])*-1; cv, cn, cf = caja(np.zeros(3), np.array([.15, .075, .012])); B = np.stack([ej, pu, pal], 1); px = at.load()
        for x in range(1016, 1024):
            for y in range(504, 512): px[x, y] = (22, 24, 27, 255)
        k = len(pos); pos = np.concatenate([pos, cv@B.T+Rp[j]+pal*.028+ej*.01+pu*.015]); nor = np.concatenate([nor, cn@B.T]); uv = np.concatenate([uv, np.tile([1020/1024*4095, 508/512*4095], (len(cv), 1))]); q = np.zeros((len(cv), len(H))); q[:, i] = 1; we = np.concatenate([we, q]); F = np.concatenate([F, cf+k])
    # orden de aparición y pesos de 4 huesos
    u, pr = np.unique(F.ravel(), return_index=True); sec = u[np.argsort(pr)]; orden = np.full(len(pos), -1); orden[sec] = np.arange(len(sec)); F = orden[F]; pos, nor, uv, we = pos[sec], nor[sec], uv[sec], we[sec]; ih = np.argsort(-we, 1)[:, :4]; pe = np.take_along_axis(we, ih, 1); pe /= pe.sum(1, keepdims=True); pe = np.round(pe*255); pe[:, 0] += 255-pe.sum(1)
    lo, hi = pos.min(0), pos.max(0); q = (pos-lo)/(hi-lo)*65535; n8 = np.round(nor*120).astype('i1'); idx = np.diff(F.ravel(), prepend=0); d8 = lambda a: np.diff(a.astype('i2'), axis=0, prepend=0*a[:1].astype('i2')).astype('u1').T.tobytes()
    corto = nom.replace('_Adult_', '').replace('Construction_Male_', 'Obra').replace('Chef_Female_', 'Chef').replace('Female', 'F').replace('Male', 'M'); at.save(SAL/f'{corto}.webp', quality=80, method=6)
    kb = empaca(SAL/f'{corto}.bin', dict(v=len(pos), i=F.size, lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), q=quat(Rq).round(5).ravel().tolist(), p=Rp.round(5).ravel().tolist()), [mitades(d16(q)), d8(n8), mitades(d16(uv)), d8(ih), d8(pe), mitades(idx.astype('i2')[:, None])]); print(corto, nt, '->', len(F), len(pos), kb, 'KB', (SAL/f'{corto}.webp').stat().st_size//1024, 'KB', 'alto', hi.round(2), 'cadera', Rp[0].round(2), max(abs(idx)), flush=True)
def perro():
    limpia(); d = A/'Animals'/'Dog_Beagle_01'; bpy.ops.import_scene.fbx(filepath=str(d/'Export'/'Dog_Beagle_01.fbx')); ar = next(a for a in bpy.data.objects if a.type == 'ARMATURE'); ob = next(a for a in bpy.data.objects if a.type == 'MESH'); me = ob.data; me.calc_loop_triangles(); mw = np.array(ob.matrix_world); M = lambda v: (EJ@(mw[:3, :3]@np.array(v).T+mw[:3, 3:])).T; co = M([v.co for v in me.vertices]); nv = (EJ@(mw[:3, :3]@np.array([v.normal for v in me.vertices]).T)).T; nv /= np.linalg.norm(nv, axis=1, keepdims=True)
    hijos = lambda n: [b.name for b in [ar.data.bones[n], *ar.data.bones[n].children_recursive]]; gr = {g.index: 1 if g.name in hijos('beagle Tail') else 2 if g.name in hijos('beagle Neck2') else 0 for g in ob.vertex_groups}; we = np.zeros((len(co), 4))
    for v in me.vertices:
        for g in v.groups: we[v.index, gr[g.group]] += g.weight
    we /= np.maximum(we.sum(1, keepdims=True), 1e-9); uvl = me.uv_layers.active.data; k, V, F = {}, [], []
    for t in me.loop_triangles:
        f = []
        for li, vi in zip(t.loops, t.vertices):
            u, w = uvl[li].uv; q = (vi, round((u % 1)*4095), round((1-(w % 1))*4095)); q in k or (k.__setitem__(q, len(V)), V.append(q)); f.append(k[q])
        F.append(f)
    V, F = np.array(V), np.array(F); vi = V[:, 0]; pos, nor, uv, pe = co[vi], nv[vi], V[:, 1:].astype(float), np.round(we[vi]*255); pe[:, 0] += 255-pe.sum(1); pos[:, 1] -= pos[:, 1].min(); lo, hi = pos.min(0), pos.max(0); d8 = lambda a: np.diff(a.astype('i2'), axis=0, prepend=0*a[:1].astype('i2')).astype('u1').T.tobytes(); J = [(EJ@np.array(ar.matrix_world@ar.data.bones['beagle '+n].head_local)).round(4).tolist() for n in ('Spine', 'Tail', 'Neck2')]
    Image.open(d/'Textures'/'beagle_color.tga').convert('RGB').resize((256, 256), Image.LANCZOS).save(SAL/'perro.webp', quality=82, method=6); print('perro', len(F), empaca(SAL/'perro.bin', dict(v=len(pos), i=F.size, lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), p=sum(J, [])), [mitades(d16((pos-lo)/(hi-lo)*65535)), d8(np.round(nor*120)), mitades(d16(uv)), d8(np.tile([0, 1, 2, 3], (len(pos), 1))), d8(pe), mitades(np.diff(F.ravel(), prepend=0).astype('i2')[:, None])]), 'KB', hi.round(2), lo.round(2))
if not SOLO or 'mov' in SOLO: movimientos()
if not SOLO or 'perro' in SOLO: perro()
for l in open(A.parent.parent/'lista.txt').read().split():
    r = A/'Avatars'/l
    if not SOLO or r.name in SOLO: persona(r, fono='R' if r.name in ('Male_Adult_20', 'Female_Adult_05', 'Construction_Male_07') else False)
print('PA', PA)

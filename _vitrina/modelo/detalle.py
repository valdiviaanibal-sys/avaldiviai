"""Desgaste de los materiales: 5 capas de 512 (madera, zinc, estuco, ladrillo, cartón). R = tono (128 neutro), G = óxido o suciedad."""
import numpy as np; from scipy.ndimage import gaussian_filter as g; from PIL import Image; import pathlib
N = 512; r = np.random.default_rng(3); n = lambda a, b: (lambda q: q/q.std())(g(r.standard_normal((N, N)), (a, b), mode='wrap')); y, x = np.mgrid[0:N, 0:N]; S = lambda t: 1/(1+np.exp(-t))
veta = n(.8, 26)*.5+n(1.6, 60)*.6; pel = S((n(3, 7)+n(1.2, 3)*.5-1.75)*6); chor = np.clip(n(70, 2.2), 0, 9)*.5; mad = 1+.045*veta-.05*chor+.03*n(1, 1)*.6; mad = mad*(1-pel*.38)
rayas = np.clip(n(90, 1.6)*.8+n(40, 5)*.5-.35, 0, 3); ox = S((n(14, 9)+n(3, 3)*.55+n(60, 3)*.5-1.35)*3.2); junta = np.exp(-((y % 256-4)/3.)**2); clavo = np.exp(-(((x+16) % 32-16)**2+((y % 128)-20)**2)/5.); zin = (1+.035*n(1.2, 1.2)-.09*rayas+.05*n(20, 30))*(1-.45*junta)*(1-.5*clavo); ox = np.clip(ox+junta*.35+clavo*.5+rayas*.10, 0, 1)
est = 1+.05*n(1, 1)+.05*n(9, 9)+.05*n(45, 45)-.05*np.clip(n(60, 3), 0, 9); gr = S((1.15-np.abs(n(9, 9)*7))*4)*S((n(40, 40)-.9)*5); est = est*(1-.3*gr)
h, w = 32, 64; f = y//h; xx = (x+(f % 2)*w//2) % N; lad = np.random.default_rng(9).uniform(-.16, .16, (16, 8))[f, (xx//w)]; m = (y % h < 4) | (xx % w < 4); la = np.where(m, 1.42+.05*n(1, 1), 1+lad+.07*n(1.5, 1.5)); la *= 1+.05*n(30, 30)
car = 1+.035*np.sin(x*2*np.pi/8)+.04*n(.8, 9)+.05*n(30, 30); car = np.where(np.abs(y-256) < 1.5, car*.8, car)
su = lambda k: np.clip(n(50, 40)*.18+k, 0, 1)
C = [(mad, np.clip(pel*.75+chor*.10, 0, 1)), (zin, ox), (est, np.clip(np.clip(n(70, 4), 0, 9)*.14+gr*.3, 0, 1)), (la, su(.05)), (car, su(.02))]
A = np.concatenate([np.stack([np.clip(t*128, 0, 255), np.clip(o*255, 0, 255), 0*t], -1) for t, o in C]).astype('u1'); Image.fromarray(A).save(pathlib.Path(__file__).resolve().parents[2]/'dia/calle/detalle.webp', quality=86, method=6)

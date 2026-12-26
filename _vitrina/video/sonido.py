"""Música y toques sintetizados aquí mismo: sin derechos de terceros."""
import numpy as np, json, sys, wave
SR=44100; rng=np.random.default_rng(4)
def nota(f,d,tipo='pluck'):
    t=np.arange(int(SR*d))/SR
    if tipo=='pluck': return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-6*t)+.12*np.sin(8*np.pi*f*t)*np.exp(-14*t))*np.exp(-4.2*t)*np.minimum(1,t/.004)
    if tipo=='pad': return (np.sin(2*np.pi*f*t)+np.sin(2*np.pi*f*1.003*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,t/.35)*np.minimum(1,(d-t)/.35)
    if tipo=='bajo': return (np.sin(2*np.pi*f*t)+.2*np.sin(4*np.pi*f*t))*np.exp(-3*t)*np.minimum(1,t/.006)
def hz(m): return 440*2**((m-69)/12)
def hacer(k):
    m=json.load(open(f'toma/m_{k}.json')); D=m['dur']; N=int(SR*D); L=np.zeros(N+SR*3); R=np.zeros(N+SR*3)
    def pon(s,t,g,pan=0):
        i=int(t*SR)
        if i>=N: return
        L[i:i+len(s)]+=(s*g*(1-max(0,pan)))[:len(L)-i]; R[i:i+len(s)]+=(s*g*(1+min(0,pan)))[:len(R)-i]
    b=60/104; prog=[(57,60,64,69),(53,57,60,65),(48,55,60,64),(55,59,62,67)]; c=4*b; j=0; T=0
    pat=[0,2,1,3,2,1,3,2]
    while T<D:
        ac=prog[j%4]
        for n in ac[:3]: pon(nota(hz(n),c,'pad'),T,.035)
        for q in (0,1.5,2.5): pon(nota(hz(ac[0]-12),.7,'bajo'),T+q*b,.22)
        for h in range(8):
            if T<b*2 and h<2: continue
            pon(nota(hz(ac[pat[h]]+12),.9),T+h*b/2,.1 if h%2 else .13,(-.4 if h%2 else .4))
        for q in range(4):
            tt=np.arange(int(SR*.22))/SR; pon(np.sin(2*np.pi*(45*tt+38*(1-np.exp(-28*tt))/28*1.6))*np.exp(-16*tt),T+q*b,.34 if q%2==0 else .16)
            n=rng.standard_normal(int(SR*.05)); n=np.diff(n,prepend=0); pon(n*np.exp(-np.arange(len(n))/SR*90),T+(q+.5)*b,.028)
        T+=c; j+=1
    for t in m['taps']:
        tt=np.arange(int(SR*.12))/SR; pon((np.sin(2*np.pi*1250*tt)+.5*np.sin(2*np.pi*2100*tt))*np.exp(-55*tt),t,.2)
    for t in m['cortes']:
        d=.55; tt=np.arange(int(SR*d))/SR; n=np.convolve(rng.standard_normal(len(tt)),np.ones(14)/14,'same'); pon(n*np.sin(np.pi*tt/d)**2,t-.05,.2)
    x=np.stack([L,R],1)[:N]; fade=int(SR*1.4); x[-fade:]*=np.linspace(1,0,fade)[:,None]**1.5; x=np.tanh(x*1.2); x*=.8/np.abs(x).max()
    w=wave.open(f'toma/a_{k}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
for k in sys.argv[1:]: hacer(k)

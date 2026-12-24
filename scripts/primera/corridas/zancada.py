"""Pasa las tomas al esqueleto del juego y saca de cada corrida una zancada pareja, promediada con su espejo."""
from bvh import *
HUE=['pelvis','sp1','sp2','sp3','neck','head']+[x+s for s in('_r','_l') for x in('clav','arm','fore','hand')]+[x+s for s in('_r','_l') for x in('thigh','calf','foot','ball')]
MAPA={'pelvis':'Hips','sp1':'LowerBack','sp2':'Spine','sp3':'Spine1','neck':'Neck1','head':'Head'}
for s,L in(('_r','Right'),('_l','Left')): MAPA|={'clav'+s:L+'Shoulder','arm'+s:L+'Arm','fore'+s:L+'ForeArm','hand'+s:L+'Hand','thigh'+s:L+'UpLeg','calf'+s:L+'Leg','foot'+s:L+'Foot','ball'+s:L+'ToeBase'}
K=np.array([[0,0,1],[0,1,0],[-1,0,0]],float)
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def suave(x,dt,fc=9):
    # filtro gaussiano en el tiempo, con bordes reflejados
    sg=1/(2*np.pi*fc)/dt; r=int(4*sg)+1; k=np.exp(-.5*(np.arange(-r,r+1)/sg)**2); k/=k.sum(); p=np.concatenate([2*x[0]-x[r:0:-1],x,2*x[-1]-x[-2:-r-2:-1]]); return np.apply_along_axis(lambda q:np.convolve(q,k,'valid'),0,p)
def orto(R): u,_,v=np.linalg.svd(R); d=np.sign(np.linalg.det(u@v)); u[...,:,2]*=d[...,None]; return u@v
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;X=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]); return np.eye(3)+X+X@X/(1+d)
def tramo(t,rumbo=None):
    """giros de cada hueso respecto de la pose colgante, en ejes del juego (x adelante, y arriba, z derecha)"""
    h=t.p('Hips'); d=h[-1]-h[0] if rumbo is None else rumbo; a=-np.arctan2(d[0],d[2]); G=K@ry(a); out=np.zeros((t.N,22,3,3)); P0=t.P0
    for j,n in enumerate(HUE):
        i=t.I[MAPA[n]]; R=t.R[:,i]@t.R0[i].T
        hijo={'arm':'fore','fore':'hand','thigh':'calf','calf':'foot'}.get(n[:-2]); base=np.eye(3)
        if hijo: v=P0[t.I[MAPA[hijo+n[-2:]]]]-P0[i]; base=arc(np.array([0,-1,0.]),v)
        if n[:-2]=='hand': v=P0[i]-P0[t.I[MAPA['fore'+n[-2:]]]]; base=arc(np.array([0,-1,0.]),v)
        out[:,j]=G@R@base@K.T
    pos=np.einsum('ij,nkj->nki',G,t.P-h[:1]); return orto(suave(out.reshape(t.N,-1),t.dt).reshape(out.shape)),suave(pos.reshape(t.N,-1),t.dt).reshape(pos.shape)
ang=lambda R:np.degrees(np.arctan2(-R[...,0,1],R[...,1,1]))   # inclinacion hacia adelante de lo que cuelga es +: ver signo abajo
def curvas(R):
    f=lambda n:np.degrees(np.arctan2(-R[:,HUE.index(n)][:,0,1],R[:,HUE.index(n)][:,1,1])) # direccion colgante = -col y ; x de -coly = -R[0,1]
    return {n:f(n) for n in HUE}
def periodo(R,dt):
    q=np.stack([curvas(R)[n] for n in('thigh_r','thigh_l','calf_r','calf_l','arm_r','arm_l')],1); best=None
    for T in range(int(.5/dt),min(len(q)-8,int(1.3/dt))):
        e=np.sqrt(((q[T:]-q[:-T])**2).mean(1)); w=max(4,len(e)//4); e=e.min() if len(e)<w else np.convolve(e,np.ones(w)/w,'valid').min()
        if best is None or e<best[0]: best=(e,T)
    return best
def lerpR(A,B,k): return orto(A*(1-k)[...,None,None]+B*k[...,None,None]) if np.ndim(k) else orto(A*(1-k)+B*k)
MZ=np.diag([1,1,-1.]); LADO=[*range(6),*range(10,14),*range(6,10),*range(18,22),*range(14,18)]
espejo=lambda R:MZ@R[:,LADO]@MZ
N=32
def vuelta(n):
    t=Toma(n); R,P=tramo(t); e,T=periodo(R,t.dt); c=curvas(R); d=c['thigh_r']-c['thigh_l']
    q=np.stack([c[k] for k in('thigh_r','thigh_l','calf_r','calf_l')],1); er=((q[T:]-q[:-T])**2).mean(1); s=int(np.argmin(er)); 
    u=s+np.arange(N)*T/N; i=u.astype(int); k=u-i; A=lerpR(R[i],R[np.minimum(i+1,len(R)-1)],np.broadcast_to(k[:,None],(N,22)))
    A2=lerpR(R[np.minimum(i+T,len(R)-1)],R[np.minimum(i+T,len(R)-1)],np.zeros((N,22))) if 0 else None
    # cierra la vuelta: reparte la diferencia entre el final y el principio
    C=np.einsum('jab,jcb->jac',R[s],R[s+T]); I=np.eye(3)
    for m in range(N): w=m/N; A[m]=orto(I*(1-w)+C*w)@A[m]
    c=curvas(A); f=np.fft.fft(c['thigh_r']-c['thigh_l'])[1]; ph=-np.angle(f)/(2*np.pi)  # maximo del muslo derecho adelante en fase 0
    F=np.fft.fft(A.reshape(N,-1),axis=0); fr=np.fft.fftfreq(N,1/N); A=orto(np.fft.ifft(F*np.exp(2j*np.pi*fr*ph)[:,None],axis=0).real.reshape(A.shape))
    h=t.p('Hips'); v=np.linalg.norm((h[s+T]-h[s])[[0,2]])/(T*t.dt)
    y=suave(h[:,1:2],t.dt)[:,0]; y=y[i]*(1-k)+y[np.minimum(i+1,len(y)-1)]*k; y-=np.arange(N)/N*(np.interp(s+T,np.arange(len(h)),suave(h[:,1:2],t.dt)[:,0])-y[0]); Y=np.fft.fft(y-y.mean()); y=np.fft.ifft(Y*np.exp(2j*np.pi*fr*ph)).real*.88/.86
    ALTO[n]=(y+np.roll(y,N//2))/2; return A,v,T*t.dt,e
ALTO={}
def media(ns):
    L=[vuelta(n) for n in ns]; A=[];
    for a,v,T,e in L: A+=[a,np.roll(espejo(a),N//2,0)]
    return orto(np.mean(A,0)),np.mean([l[1] for l in L]),np.mean([l[2] for l in L]),[(n,round(l[1],2),round(l[2],2),round(l[3],1)) for n,l in zip(ns,L)]
def resumen(nm,R,v,T):
    c=curvas(R); r=lambda a:f"{a.min():5.0f}..{a.max():4.0f}"
    print(f"{nm:9} v {v:.2f} T {T:.2f} paso {v*T:.2f} | muslo {r(c['thigh_r'])} | rodilla {r(c['thigh_r']-c['calf_r'])} | brazo {r(c['arm_r'])} | codo {r(c['fore_r']-c['arm_r'])} | torso {(-c['sp3']).mean():.0f} pelvis {(-c['pelvis']).mean():.0f} | hombros giro {np.degrees(np.arctan2(R[:,3,0,2],R[:,3,2,2])).std()*1.41:.0f} cadera {np.degrees(np.arctan2(R[:,0,0,2],R[:,0,2,2])).std()*1.41:.0f}")

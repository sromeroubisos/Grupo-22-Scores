"""Arma src/features/primera/render/gaits.ts: las corridas y la patada. TOMAS=<carpeta con los .bvh> python arma.py <raíz del repo>"""
import sys,base64; from zancada import *
r=lambda s,a,b:['%s_%02d'%(s,i) for i in range(a,b+1)]
J={n:i for i,n in enumerate(HUE)}
def rz(a): a=np.radians(a);c,s,o,z=np.cos(a),np.sin(a),np.ones_like(a),np.zeros_like(a); return np.moveaxis(np.array([[c,-s,z],[s,c,z],[z,z,o]]),(0,1),(-2,-1))
def ryy(a): a=np.radians(a);c,s,o,z=np.cos(a),np.sin(a),np.ones_like(a),np.zeros_like(a); return np.moveaxis(np.array([[c,z,s],[z,o,z],[-s,z,c]]),(0,1),(-2,-1))
def suma(R,n,d): R[:,J[n]]=rz(np.broadcast_to(d,(len(R),)))@R[:,J[n]]
def pies(R):
    """la planta, plana cuando la cadera pasa por arriba del pie; los dedos quedan en el piso al despegar"""
    for s in('_r','_l'):
        c=curvas(R); x=.45*np.sin(np.radians(c['thigh'+s]))+.43*np.sin(np.radians(c['calf'+s])); y=.45*np.cos(np.radians(c['thigh'+s]))+.43*np.cos(np.radians(c['calf'+s]))
        ap=np.argsort(np.abs(x)+(1-y)*6)[:2]; d=-c['foot'+s][ap].mean(); suma(R,'foot'+s,d); suma(R,'ball'+s,d); print('   planta',s,'corregida',round(float(d),1),'pie',np.round(curvas(R)['foot'+s][::4]).astype(int),'dedos',np.round(curvas(R)['ball'+s][::4]).astype(int))
def lleva(R,n,lo,hi,hijos=()):
    """estira la curva de un hueso a [lo, hi] sin tocarle la forma"""
    c=curvas(R)[n]; q=lo+(c-c.min())/(c.max()-c.min())*(hi-lo); d=q-c; suma(R,n,d); return d
def torso(R,pel,pecho,cabeza=0):
    c=curvas(R); a,b=-c['pelvis'].mean(),-c['sp3'].mean()
    for n,k in(('pelvis',0),('sp1',.35),('sp2',.7),('sp3',1),('neck',.75),('head',0)):
        want={'pelvis':pel,'head':cabeza}.get(n,pel+(pecho-pel)*k); suma(R,n,-(want+c[n].mean()))
def patada(n,antes=.24,desp=.72,paso=1/30):
    """la patada entera alrededor del golpe, que es cuando el pie derecho va más rápido, mirando hacia donde sale la pelota"""
    t=Toma(n); h,pie=suave(t.p('Hips'),t.dt),suave(t.p('RightFoot'),t.dt); v=np.gradient(pie,t.dt,axis=0); a=int(np.argmax(np.linalg.norm(v,axis=1))); v=v[a]; d=np.array([v[0],0,v[2]])/np.hypot(v[0],v[2])
    R,_=tramo(t,d); ts=a+np.arange(-antes,desp,paso)/t.dt; i=np.clip(ts.astype(int),0,len(R)-2); return lerpR(R[i],R[i+1],np.broadcast_to((ts-i)[:,None],(len(i),22)))
CL={}; AL={}
alto=lambda *n:np.mean([ALTO[x] for x in n],0)
R,v,T,_=media(['16_47']); CL['walk']=(R,1.32); AL['walk']=alto('16_47')
R,v,T,_=media(['16_35','16_36']); R2,_,_,_=media(r('35',17,20)); CL['jog']=(lerpR(R,R2,.5),2.9); AL['jog']=alto('16_35','16_36',*r('35',17,20))
A,_,_,_=media(['16_45','16_46']); B,_,_,_=media(r('09',1,11)); R=lerpR(A,B,.5); CL['run']=(R,4.1); AL['run']=alto('16_45','16_46',*r('09',1,11)); AL['sprint']=AL['run']*.85
# A fondo: la misma corrida estirada a los ángulos de un velocista.
Z,_,_,_=media(['127_07','127_08']); S=lerpR(R,Z,.35); base=S.copy(); cu=curvas(base)
for s in('_r','_l'):
    rod=cu['thigh'+s]-cu['calf'+s]; tob=cu['foot'+s]-cu['calf'+s]; codo=cu['fore'+s]-cu['arm'+s]
    lleva(S,'thigh'+s,-28,68); m=curvas(S)['thigh'+s]; u=(rod-rod.min())/(rod.max()-rod.min()); flex=22+u**.86*(124-22); suma(S,'calf'+s,m-flex-curvas(S)['calf'+s])
    for n in('foot','ball'): suma(S,n+s,curvas(S)['calf'+s]+(cu[n+s]-cu['calf'+s])-curvas(S)[n+s])
    f=curvas(S)['foot'+s]; g=np.where(f>4,4+(f-4)*.12,f); suma(S,'foot'+s,g-f); suma(S,'ball'+s,g-f)
    lleva(S,'arm'+s,-72,26); m=curvas(S)['arm'+s]; f=72+(codo-codo.min())/(codo.max()-codo.min())*(116-72); d=m+f-curvas(S)['fore'+s]; suma(S,'fore'+s,d); suma(S,'hand'+s,d)
CL['sprint']=(S,8.4)
for k,(R,v) in CL.items():
    if k!='walk': torso(R,*{'jog':(6,12),'run':(9,18),'sprint':(12,25)}[k],cabeza=4)
    print(k); pies(R); resumen(k,R,v,0); print('   cadera cm',np.round(AL[k][:16:2]*100,1))
def quat(M_):
    w=np.sqrt(np.maximum(0,1+M_[0,0]+M_[1,1]+M_[2,2]))/2; x=np.sqrt(np.maximum(0,1+M_[0,0]-M_[1,1]-M_[2,2]))/2; y=np.sqrt(np.maximum(0,1-M_[0,0]+M_[1,1]-M_[2,2]))/2; z=np.sqrt(np.maximum(0,1-M_[0,0]-M_[1,1]+M_[2,2]))/2
    return np.array([np.copysign(x,M_[2,1]-M_[1,2]),np.copysign(y,M_[0,2]-M_[2,0]),np.copysign(z,M_[1,0]-M_[0,1])])
if __name__=='__main__':
    o=["/*"," * Las corridas: una zancada por ritmo, sacada de personas reales. Lo escribe scripts/primera/corridas/arma.py: no se edita a mano."," * Los datos salen de mocap.cs.cmu.edu. La base se creó con fondos de la NSF, EIA-0196217."," */","/** Media vuelta (la otra media es el espejo): 16 cuadros de 22 huesos, tres enteros de 16 bits por giro. `v` es a cuántos metros por segundo se corrió; `y`, cuánto sube y baja la cadera. */","export const GAITS: { v: number; y: number[]; d: string }[] = ["]
    for k,(R,v) in CL.items():
        q=np.array([[quat(R[i,j]) for j in range(22)] for i in range(N//2)]); d=base64.b64encode(np.round(q*32767).astype('<i2').tobytes()).decode(); o.append(f"    /* {k} */ {{ v: {v}, y: [{', '.join(str(round(float(a),3)) for a in AL[k][:N//2])}], d: '{d}' }},")
    K_=orto(np.mean([patada(n) for n in ('10_01','10_02','10_03','10_05','10_06')],0)); q=np.array([[quat(K_[i,j]) for j in range(22)] for i in range(len(K_))]); d=base64.b64encode(np.round(q*32767).astype('<i2').tobytes()).decode()
    o+=["];","/** Una patada entera, a treinta cuadros por segundo. El botín le pega a la pelota a los `hit` segundos. */",f"export const KICK = {{ hit: 0.24, d: '{d}' }};",""]; open(sys.argv[1]+'/src/features/primera/render/gaits.ts','w',encoding='utf8',newline='\n').write('\n'.join(o)); print('largo',len('\n'.join(o)))

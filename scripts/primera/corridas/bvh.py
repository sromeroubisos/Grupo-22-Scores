"""Lee una toma de movimiento (.bvh) y la deja en giros y posiciones por cuadro. La carpeta con las tomas va en la variable TOMAS."""
import os
import numpy as np
D=os.environ['TOMAS'].rstrip('/')+'/'; U=.05644
def lee(n):
    t=open(D+n+'.bvh').read(); a,b=t.split('MOTION'); nom=[];par=[];off=[];ch=[];pila=[]
    for l in a.split('\n'):
        w=l.split()
        if not w: continue
        if w[0] in('ROOT','JOINT'): nom.append(w[1]);par.append(pila[-1] if pila else -1);act=len(nom)-1;ch.append([]);off.append(None)
        elif w[0]=='End': act=-9
        elif w[0]=='{': pila.append(act)
        elif w[0]=='}': pila.pop()
        elif w[0]=='OFFSET' and act>=0: off[act]=[float(x) for x in w[1:]]
        elif w[0]=='CHANNELS': ch[act]=w[2:]
    f=b.split('\n'); dt=float(f[2].split()[-1]); M=np.array([[float(x) for x in l.split()] for l in f[3:] if l.strip()]); return nom,par,np.array(off)*U,ch,dt,M
def ejes(e,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);o,z=np.ones_like(a),np.zeros_like(a)
    m={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[e]; return np.moveaxis(np.array(m),2,0)
class Toma:
    def __init__(s,n):
        s.n=n; s.nom,s.par,s.off,s.ch,s.dt,M=lee(n); s.I={x:i for i,x in enumerate(s.nom)}; N=len(M); J=len(s.nom); s.R=np.zeros((N,J,3,3)); s.P=np.zeros((N,J,3)); k=0
        for j in range(J):
            r=np.broadcast_to(np.eye(3),(N,3,3)); p=np.broadcast_to(s.off[j],(N,3)).copy()
            for c in s.ch[j]:
                if c.endswith('position'): p[:,'XYZ'.index(c[0])]=M[:,k]*U+(0 if j==0 else s.off[j]['XYZ'.index(c[0])])
                else: r=r@ejes(c[0],M[:,k])
                k+=1
            q=s.par[j]
            if q<0: s.R[:,j]=r; s.P[:,j]=p
            else: s.R[:,j]=s.R[:,q]@r; s.P[:,j]=s.P[:,q]+np.einsum('nij,nj->ni',s.R[:,q],p)
        s.R0=s.R[0].copy(); s.P0=s.P[0].copy(); s.R=s.R[1:]; s.P=s.P[1:]; s.N=N-1
    def p(s,x): return s.P[:,s.I[x]]

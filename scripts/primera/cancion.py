# Recorta la canción de los menús a un bucle: python cancion.py original.mp3 salida.mp3
import subprocess,sys,os,numpy as np
R=44100; src,out=sys.argv[1:3]
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
H=441; n=len(x)//H; w=np.hanning(2048)
S=np.array([np.abs(np.fft.rfft(np.pad(x[i*H:i*H+2048],(0,max(0,2048-len(x[i*H:i*H+2048]))))*w))[:400] for i in range(n)]); L=np.log1p(20*S)
on=np.maximum(0,np.diff(L,axis=0)).sum(1); on-=on.mean()
print('volumen cada 10 s (dB):',[round(20*np.log10(np.sqrt((x[i*R:(i+10)*R]**2).mean())+1e-9),1) for i in range(0,n//100-5,10)])
ac=np.correlate(on,on,'full')[len(on)-1:]; best=max(((sum(np.interp(k*6000/b,np.arange(len(ac)),ac) for k in (1,2,4,8,16,32,64)),b) for b in np.arange(100,125,.02))); bpm=best[1]; print('bpm',round(bpm,2))
# Punto A sobre un golpe fuerte y B a una cantidad entera de compases, donde lo que sigue suena más parecido.
F=L-L.mean(1,keepdims=True); F/=np.linalg.norm(F,axis=1,keepdims=True)+1e-9; W=400; c=[]
for bars in (16,24,32):
    d=bars*4*6000/bpm
    for a in range(300,int(n-d-W-400),2):
        if on[a]<on.std()*1.5: continue
        for j in (-1,0,1):
            b=int(round(a+d))+j; c.append(((F[a:a+W:4]*F[b:b+W:4]).sum(1).mean(),bars,a,b))
c.sort(reverse=True); print('mejores',[(round(q[0],4),q[1],q[2]/100,q[3]/100) for q in c[:5]]); _,bars,a,b=c[0]
a*=H; b*=H
# Ajuste fino por forma de onda y cruce de 60 ms.
k=2205; sh=max(range(-441,442),key=lambda s:(x[a:a+k]*x[b+s:b+s+k]).sum()); b+=sh; f=int(.06*R); y=x[a:b].copy(); t=np.linspace(0,np.pi/2,f); y[-f:]=y[-f:]*np.cos(t)+x[a-f:a]*np.sin(t)
# 50 ms de más en cada punta, copiados del otro extremo: el juego repite entre 0,05 y el final menos 0,05.
p=int(.05*R); y=np.concatenate([y[-p:],y,y[:p]]); y*=.8/np.abs(y).max()
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','96k',out],input=y.astype(np.float32).tobytes(),check=True)
print(bars,'compases',round(len(y)/R,2),'s',os.path.getsize(out)//1024,'KB')

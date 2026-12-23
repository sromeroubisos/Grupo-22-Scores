# Recorta y normaliza. Todo lo de archive.org es CC0; el silbato y la bocina se sintetizan acá.
import subprocess,sys,numpy as np,os
S=sys.argv[1]  # carpeta con ia/ (los originales bajados); escribe en out/
D=S+'/ia/'; O=S+'/out/'; os.makedirs(O,exist_ok=True); R=44100
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',D+f+'.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(np.float64)
def save(n,x,peak=.9,br='80k'):
    x=x/np.abs(x).max()*peak; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a',br,O+n+'.mp3'],input=x.astype(np.float32).tobytes(),check=True); print(n,round(len(x)/R,2),'s',os.path.getsize(O+n+'.mp3')//1024,'KB')
def cut(x,a,b,i=.01,o=.3):
    y=x[int(a*R):int(b*R)].copy(); n=int(i*R); m=int(o*R); y[:n]*=np.linspace(0,1,n); y[-m:]*=np.linspace(1,0,m)**1.5; return y
def loop(x,a,b,f=2.0):
    y=x[int(a*R):int(b*R)].copy(); n=int(f*R); t=np.linspace(0,np.pi/2,n); y[:n]=y[:n]*np.sin(t)+y[-n:]*np.cos(t); return y[:-n]
def even(x,w=1.5):
    n=int(w*R); c=np.cumsum(np.concatenate([np.zeros(n//2+1),x**2,np.zeros(n-n//2-1)])); e=np.sqrt(np.maximum(0,(c[n:]-c[:-n])/n)[:len(x)]+1e-9); e=np.pad(e,(0,len(x)-len(e)),'edge'); return x*np.clip(np.median(e)/e,.4,2.2)
q=load('cancha'); save('cancha',even(loop(q,10,36)),.6,'64k')
save('festejo',cut(load('festejo'),5.2,12.5,.03,2.5)); save('festejo2',cut(load('festejo'),35.5,42,.03,2.2))
r=load('reaccion'); save('uh',cut(r,43.8,47.6,.02,.9)); save('uh2',cut(r,50.4,53.6,.02,.9))
save('abucheo',cut(load('abucheo'),.2,6,.05,1.5)); save('aliento',cut(load('aliento'),1,15.5,.6,1.5),.8,'64k'); save('aplauso',cut(load('aplauso'),.2,7,.05,2))
def hits(f,at,n,L,o=.12):
    x=load(f)
    for i,a in enumerate(at): save(f'{n}{i+1}',cut(x,a-.012,a+L,.004,o),.95,'96k')
hits('golpes',[.63,1.45,4.94],'golpe',.34); hits('caida',[2.60],'caida',.5,.2); hits('pelota',[5.25,18.31,19.53],'patada',.3); hits('palo',[.37,4.04,7.71],'palo',.22,.08)
# Silbato de árbitro: dos tonos altos que baten y la bolita que tiembla a unos 32 Hz.
def pito(d):
    n=int(d*R); t=np.arange(n)/R; tr=.5+.5*np.sin(2*np.pi*32*t+.6*np.sin(2*np.pi*5*t)); f=3150*(1-.07*np.exp(-t*40))+70*tr; ph=2*np.pi*np.cumsum(f)/R; rg=np.random.default_rng(7)
    x=(np.sin(ph)+.7*np.sin(ph*1.115)+.12*np.sin(2*ph))*(.35+.65*tr); w=rg.normal(size=n); w=w-np.convolve(w,np.ones(6)/6,'same'); x+=.18*w*tr
    return x*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.05)
g=np.zeros(int(.12*R)); save('silbato',pito(.42),.7); save('final',np.concatenate([pito(.3),g,pito(.3),g,pito(1.05)]),.7)

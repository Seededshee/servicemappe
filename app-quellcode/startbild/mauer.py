# Eine Backsteinmauer, gerechnet: Höhenbild, Farbe je Stein, Licht von oben links, Schmutz. Kachelbar (wiederholt sich ohne Naht).
import numpy as np
from scipy import ndimage as nd
from PIL import Image
N=1200; BW,BH=150,50; FUGE=9; R=np.random.default_rng(11)
def rausch(beta,seed,ax=1.0,ay=1.0,lo=0):
    'Rauschen mit Spektrum 1/f^beta, kachelbar, Mittel 0, Streuung 1'
    r=np.random.default_rng(seed); f=np.fft.rfft2(r.standard_normal((N,N))); ky=np.fft.fftfreq(N)[:,None]*ay; kx=np.fft.rfftfreq(N)[None,:]*ax; k=np.sqrt(kx*kx+ky*ky); k[0,0]=1; a=k**(-beta/2); a[k<lo]=0; a[0,0]=0
    x=np.fft.irfft2(f*a,s=(N,N)); return (x-x.mean())/x.std()
def weich(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mauer():
    y,x=np.mgrid[0:N,0:N].astype(float)
    n1=rausch(2.2,1); n2=rausch(1.2,2); n3=rausch(.4,3); gr=rausch(3.2,4); warp=rausch(2.6,5); wx=rausch(2.6,6)
    xx=x+warp*1.5; yy=y+wx*1.2
    zeile=np.floor(yy/BH).astype(int); versatz=(zeile%2)*(BW/2); spalte=np.floor((xx-versatz)/BW).astype(int)
    z=zeile%(N//BH); s=spalte%(N//BW); id_=z*(N//BW)+s; M=(N//BH)*(N//BW)
    u=(xx-versatz)-spalte*BW-BW/2; v=yy-zeile*BH-BH/2
    jx=R.normal(0,1.3,M)[id_]; jy=R.normal(0,1.0,M)[id_]; ro=R.normal(0,.010,M)[id_]; hx=(BW-FUGE)/2+R.normal(0,1.2,M)[id_]; hy=(BH-FUGE)/2+R.normal(0,.9,M)[id_]
    uu=(u-jx)*np.cos(ro)+(v-jy)*np.sin(ro); vv=-(u-jx)*np.sin(ro)+(v-jy)*np.cos(ro); rad=6.5
    qx=np.abs(uu)-(hx-rad); qy=np.abs(vv)-(hy-rad); d=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad)
    d=d+1.7*n2*.6+1.3*n1*.8                      # ausgefranste Kanten
    ecke=weich(1.35,2.1,rausch(1.7,8))*weich(16,4,d); d=d-ecke*9   # abgeplatzte Ecken
    stein=weich(-1.2,2.4,d); rund=weich(0,8.5,d)
    kipp=(R.normal(0,.030,M)[id_]*u/70+R.normal(0,.04,M)[id_]*v/22); hoch=R.normal(0,.10,M)[id_]
    poren=weich(1.75,2.9,rausch(1.1,9)); riss=weich(.055,.0,np.abs(rausch(2.4,10)))*weich(.6,1.6,rausch(2.8,12))
    HS=.92+.16*rund+hoch+kipp*3+.055*n1+.036*n2+.008*n3-.24*poren-.20*riss
    HM=.42+.055*n2+.020*n3+.06*n1-.10*weich(.8,1.8,rausch(1.6,13))
    Hh=HM*(1-stein)+HS*stein
    # Licht
    Hg=nd.gaussian_filter(Hh,.7,mode='wrap')*9.5; gy=np.roll(Hg,-1,0)-np.roll(Hg,1,0); gx=np.roll(Hg,-1,1)-np.roll(Hg,1,1); nz=1/np.sqrt(1+(gx*.5)**2+(gy*.5)**2); nx=-gx*.5*nz; ny=-gy*.5*nz
    L=np.array([-.46,-.62,.64]); L/=np.linalg.norm(L); diff=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)
    ao=np.clip(1-1.05*np.clip(nd.gaussian_filter(Hh,7,mode='wrap')-Hh,0,1),.35,1); schatten=np.clip(1-.8*np.clip(np.roll(np.roll(nd.gaussian_filter(Hh,1.4,mode='wrap'),5,0),4,1)-Hh-.12,0,1),.45,1)
    licht=(.50+.78*diff)*ao*schatten
    # Farbe
    P=np.array([[150,82,62],[136,72,56],[163,96,73],[121,64,52],[172,108,84],[128,76,62],[146,90,74],[108,60,50],[158,84,60]],float); w=R.choice(len(P),M,p=[.17,.17,.13,.12,.09,.11,.10,.05,.06]); f=P[w]*(1+R.normal(0,.055,(M,1)))
    C=f[id_]; hell=(1+.085*n1+.06*n2+.025*n3)[...,None]; C=C*hell
    brand=weich(.7,2.0,rausch(2.0,14))[...,None]; C=C*(1-.38*brand)+np.array([70,52,50])*.38*brand      # dunkle Brandstellen
    salz=(weich(.9,2.2,rausch(2.1,15))*.42)[...,None]; C=C*(1-salz)+np.array([206,192,178])*salz          # helle Ausblühungen
    korn=weich(2.1,3.0,rausch(.5,16))[...,None]; C=C*(1-.5*korn)+np.array([214,190,168])*.5*korn; C=C*(1-.45*poren[...,None])
    MO=np.array([172,162,147])*(1+.08*n2+.035*n3+.07*n1)[...,None]
    K=MO*.90*(1-stein[...,None])+C*stein[...,None]; g_=K.mean(-1,keepdims=True); K=g_+(K-g_)*.80; K=K*np.array([.97,1.0,1.05])
    schmutz=np.clip(.93+.10*gr,.66,1.10); lauf=np.clip(1-.13*weich(.3,1.9,rausch(2.0,17,ax=1.0,ay=.09)),.78,1)
    alles=licht*schmutz*lauf; B=K*alles[...,None]*.96
    return np.clip(B,0,255),alles,Hh,stein
if __name__=='__main__':
    import os; HIER=os.path.dirname(os.path.abspath(__file__))
    B,L,Hh,st=mauer(); np.savez_compressed(HIER+'/mauer.npz',L=L.astype('f4'),S=st.astype('f4'))   # Zwischenstand für relief.py
    Image.fromarray(B.astype('uint8')).save(HIER+'/mauer.webp',quality=66,method=6); print(os.path.getsize(HIER+'/mauer.webp')//1024,'KB')

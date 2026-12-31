# Relief der Mauer für die Farbe: Licht (hell und dunkel) und Deckkraft (in den Fugen dünner, kleine Fehlstellen) in einem Bild. Rot minus Grün = fehlende Farbe.
import numpy as np
from scipy import ndimage as nd
from PIL import Image
from mauer import rausch,weich,N
import os; HIER=os.path.dirname(os.path.abspath(__file__))
M=np.load(HIER+'/mauer.npz'); L=M['L']; S=M['S']
l=nd.gaussian_filter(L,.6,mode='wrap'); l=l/np.median(l); licht=np.clip(.42+.67*l,.47,1.14)*(1+.035*rausch(2.8,37)*.8)
deck=np.clip(.84+.20*S+.06*rausch(2.4,35),.0,1)*(1-.55*weich(1.9,2.9,rausch(1.5,36)))
v=np.clip((licht-.4)/.8,0,1)*200; r=v+(1-deck)*55/.62; o=np.dstack([np.clip(r,0,255),v,v]).astype('uint8')
im=Image.fromarray(o).resize((900,900),Image.LANCZOS); im.save(HIER+'/relief.webp',quality=46,method=6)
print(os.path.getsize(HIER+'/relief.webp')//1024,'KB')

# Startbild in allen Sprachen: setzt die vier Zeilen und den goldenen Schriftzug und schreibt sie als Umrisse (graf.json). Deutsch steht genau wie im Entwurf.
import json,re,io,glob,math,unicodedata,os,sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen,RecordingPen
from fontTools.pens.transformPen import TransformPen
from texte import T
HIER=os.path.dirname(os.path.abspath(__file__)); F1=HIER+'/f/%s/files/'; F2=HIER+'/npm/x/%s/files/'
def dat(n,g=400,*art): return [p for a in art for p in glob.glob((F1 if os.path.isdir(F1%n) else F2)%n+'%s-%s-%d-normal.woff2'%(n,a,g))]
def datz(n,g,z):   # Schrift in vielen kleinen Dateien: nur die nehmen, in denen die gebrauchten Zeichen liegen
    return dat(n,g,'latin')+[p for p in sorted(glob.glob((F2%n)+'*-%d-normal-*.woff2'%g)) if set(map(ord,z))&set(TTFont(p).getBestCmap())]
RTL=('ar','fa')
class Schrift:
    'mehrere Dateien einer Schrift (lateinisch, erweitert, …) wie eine'
    def __init__(s,name,dateien):
        s.name=name; s.f=[]
        for d in dateien:
            t=TTFont(d); t.flavor=None; b=io.BytesIO(); t.save(b); s.f.append((t,hb.Font(hb.Face(b.getvalue())),t.getBestCmap(),t.getGlyphSet(),t.getGlyphOrder(),1000/t['head'].unitsPerEm))
        assert s.f,name
    def wo(s,c):
        for i,x in enumerate(s.f):
            if ord(c) in x[2]: return i
        return None
G=[]; GI={}
def glyph(key,mal):
    'Umriss eintragen (Schriftgrösse 1000, y nach unten, ganze Zahlen): Nummer und Kasten'
    if key not in GI:
        rec=DecomposingRecordingPen({}) if 0 else RecordingPen(); mal(rec); pen=SVGPathPen(None,ntos=lambda v:str(int(round(v)))); rec.replay(pen); bp=BoundsPen(None); rec.replay(bp); d=pen.getCommands(); b=bp.bounds or(0,0,0,0)
        GI[key]=(len(G) if d else None,b); 
        if d: G.append(d)
    return GI[key]
def umriss(S,i,nm,nur=None,dy=0,dx=0):
    t,_,_,gs,_,k=S.f[i]
    def mal(pen):
        r=DecomposingRecordingPen(gs); gs[nm].draw(TransformPen(r,(k,0,0,-k,dx,-dy)))
        if nur is None: r.replay(pen); return
        K=[]; 
        for op in r.value:
            if op[0]=='moveTo': K.append([])
            K[-1].append(op)
        for j in nur(K): 
            q=RecordingPen(); q.value=K[j]; q.replay(pen)
    return mal
def kasten(ops):
    r=RecordingPen(); r.value=ops; b=BoundsPen(None); r.replay(b); return b.bounds
def setze(S,t,rtl=False):
    'Zeichenfolge setzen: Liste (Nummer, x, y, Kasten, Zeichen), Breite; Schriftgrösse 1000'
    t=unicodedata.normalize('NFC',t); L=[]; laeufe=[]
    for c in re.findall('.[\u0300\u0301\u0323]*',t,re.S):
        if c[0] in '\u200c\u200d' and laeufe: laeufe[-1][1]+=c; continue
        i=S.wo(c[0]); basis=None
        if len(c)>1 or i is None:   # Buchstabe fehlt: aus Grundbuchstabe, Punkt darunter und Akzent zusammensetzen
            basis=unicodedata.normalize('NFD',c)
        if basis: laeufe.append(['zs',basis]); continue
        if laeufe and laeufe[-1][0]==i: laeufe[-1][1]+=c
        else: laeufe.append([i,c])
    if rtl: laeufe=laeufe[::-1]
    x=0
    for i,tt in laeufe:
        if i=='zs':
            if tt[0]=='ɗ': j=S.wo('d'); nm=S.f[j][2][ord('d')]; n0,b=glyph((S.name,'d'),umriss(S,j,nm)); L.append((n0,x,0,b,'ɗ')); L.append((glyph((S.name,'haken'),lambda p:(p.moveTo((0,0)),p.curveTo((14,-60),(74,-92),(128,-66)),p.curveTo((146,-56),(150,-34),(140,-12)),p.curveTo((112,-34),(80,-24),(62,18)),p.closePath()))[0],x+b[2]-88,b[1]+30,(0,-92,150,18),'')); x+=S.f[j][3][nm].width*S.f[j][5]; continue
            g=tt[0]; j=S.wo(g); nm=S.f[j][2][ord(g)]; n0,b=glyph((S.name,g),umriss(S,j,nm)); adv=S.f[j][3][nm].width*S.f[j][5]; L.append((n0,x,0,b,g)); mitte=x+(b[0]+b[2])/2; oben=b[1]
            for z in tt[1:]:
                if z=='\u0323': j2=S.wo('.'); q,bb=glyph((S.name,'.'),umriss(S,j2,S.f[j2][2][46])); L.append((q,mitte-(bb[0]+bb[2])/2,60-bb[1]+(max(0,b[3]) if g in'ọẹ' else 0),bb,''))
                else:
                    a='´' if z=='\u0301' else '`'; j2=S.wo(a); q,bb=glyph((S.name,a),umriss(S,j2,S.f[j2][2][ord(a)])); L.append((q,mitte-(bb[0]+bb[2])/2,oben-34-bb[3],bb,'')); oben-=bb[3]-bb[1]+30
            x+=adv; continue
        t_,F,cm,gs,GO,k=S.f[i]; B=hb.Buffer(); B.add_str(tt); B.guess_segment_properties(); 
        if rtl: B.direction='rtl'
        hb.shape(F,B,{'kern':True,'liga':rtl or ord(tt[0])>0x900})
        for o,p in zip(B.glyph_infos,B.glyph_positions):
            nm=GO[o.codepoint]; n0,b=glyph((S.name,i,nm),umriss(S,i,nm)); 
            if n0 is not None: L.append((n0,x+p.x_offset*k,-p.y_offset*k,b,tt[o.cluster]))
            x+=p.x_advance*k
    return L,x
FRE=Schrift('fre',dat('freckle-face',400,'latin','latin-ext','extra')); KAU=Schrift('kau',dat('kaushan-script',400,'latin','latin-ext','extra'))
KYR=lambda:Schrift('sha',dat('shantell-sans',800,'cyrillic','latin')); ARA=lambda:Schrift('lal',dat('lalezar',400,'arabic','latin'))
# je Sprache: Schrift der Buchstaben, übliche Schmalheit, engste, weiteste, Sperrung; Schrift des goldenen Schriftzugs
BAU={'ru':(KYR,.66,.5,.92,1.03,lambda:Schrift('pac',dat('pacifico',400,'cyrillic','latin'))),'ar':(ARA,.95,.7,1.25,1,lambda:Schrift('rak',dat('rakkas',400,'arabic','latin'))),
 'hi':(lambda:Schrift('bal',dat('baloo-2',800,'devanagari','latin')),.8,.58,1.05,1,lambda:Schrift('til',dat('tillana',800,'devanagari','latin'))),'zh':(lambda:Schrift('wdx',datz('wdxl-lubrifont-tc',400,''.join(T['zh'][0]))),1,.62,1.3,1.02,lambda:Schrift('yub',datz('yuji-boku',400,T['zh'][1]))),
 'ja':(lambda:Schrift('reg',dat('reggae-one',400,'japanese','latin')),1,.62,1.15,1.0,lambda:Schrift('yus',dat('yusei-magic',400,'japanese','latin'))),'th':(lambda:Schrift('kan',dat('kanit',800,'thai','latin')),.78,.55,1.05,1.02,lambda:Schrift('pat',dat('pattaya',400,'thai','latin')))}
BAU['mk']=BAU['ru']; BAU['fa']=BAU['ar']; CACHE={}
def bau(l):
    b=BAU.get(l)
    if not b: return (FRE,.66,.5,.86,1.045,KAU)
    k=id(b); 
    if k not in CACHE: CACHE[k]=(b[0](),b[1],b[2],b[3],b[4],b[5]())
    return CACHE[k]
STB=.47
# Fächer der vier Zeilen aus dem deutschen Entwurf: links, Breite, oben, Grundlinie, Schriftgrösse dort
FACH=[(0,1000,21,196,247.6),(0,1000,226,424,264.8),(0,1000,484,672,266.4),(566,430,710,872,220.3)]
def zeile(l,t,i):
    S,e0,emin,emax,SP,_=bau(l); rtl=l in RTL; lx,br,oben,grund,gde=FACH[i]; lx,br=(lx,br) if S is FRE or i==3 else (lx+12,br-24); teile=[x for x in re.split(r'(\*+)',t) if x]; 
    if rtl: teile=teile[::-1]
    satz=[(p,None if p[0]=='*' else setze(S,p,rtl)) for p in teile]
    # Tinte der Buchstaben ohne Satzzeichen
    B=[(y+b[1],y+b[3]) for p,s in satz if s for(n,x,y,b,c) in s[0] if c not in',.،'] or[(-700,0)]; to=min(b[0] for b in B)/1000; un=max(b[1] for b in B)/1000
    if S is FRE: gmax=gde*(1 if to>-.80 else .80/-to)*(1 if un<.17 or i==0 else .9)
    else: gmax=(grund-oben+24)/(un-to) if un-to>0 else gde
    stern=.47*gde*min(1,gmax*(un-to)/(.72*gde)); nat=sum(s[1]*SP for p,s in satz if s)/1000; stk=sum(len(p) for p,s in satz if not s)
    def breite(g,e,st): return nat*g*e+stk*st+(.05*g if stk else 0)
    e=e0; g=gmax; st=stern
    if l=='de': g=None
    if g is None:   # Deutsch: Schmalheit fest, Grösse aus der Breite, genau wie im Entwurf
        e=e0; g=br/((nat*e)+stk*STB+(.05 if stk else 0)); st=STB*g
    else:
        frei=br-stk*st-(.05*g if stk else 0); e=min(emax,frei/(nat*g))
        if e<emin: e=emin; f=br/breite(g,e,st); g*=f; st*=f
    x=0; Q=[]; Stn=[]; w=breite(g,e,st); x0=lx+(br-w if (i==3 and not rtl) or (rtl and i<3) else 0); 
    if rtl and i==3: x0=0
    if S is FRE: gy=grund
    else: gy=grund-un*g*(.55 if un>.08 else 1)+(0 if un>.08 else 0); gy=max(gy,oben-to*g-10)
    my=-.27*g if S is FRE else (to*.40)*g
    for p,s in satz:
        if s is None:
            x+=.02*g
            for _ in p: Stn.append((x0+x+st/2,gy+my,st)); Q.append(('s',len(Stn)-1)); x+=st
            x+=.03*g; continue
        for(n,a,y,b,c) in s[0]: Q.append(('b',(n,x+a*SP*g*e/1000,y*g/1000,b,c)))
        x+=s[1]*SP*g*e/1000
    return dict(x=x0,y=gy,kx=g*e/1000,ky=g/1000,f=(g if S is FRE else min(gde,(un-to)*g/.72))/190,q=Q,s=Stn,w=w,g=g,e=e)
def rund(v): return int(round(v))
def sprache(l):
    zeilen,gold=T[l]; rtl=l in RTL; W=[]; ST=[]; BX=[]; info=[]
    for i,t in enumerate(zeilen):
        z=zeile(l,t,i); info.append('%s g=%d e=%.2f w=%d'%(t,z['g'],z['e'],z['w'])); W.append([rund(z['x']*10)/10,rund(z['y']*10)/10,round(z['kx'],4),round(z['ky'],4),round(z['f'],3),[v for a,q in z['q'] if a=='b' for v in(q[0],rund(q[1]*10)/10,rund(q[2]*10)/10)]])
        K=[]
        for a,q in z['q']:
            if a=='s': s=z['s'][q]; ST+= [rund(s[0]),rund(s[1]),rund(s[2])]; K.append(['s',s[0]-s[2]/2,s[0]+s[2]/2,s]); continue
            n,x,y,b,c=q; x0=z['x']+x+b[0]*z['kx']; x1=z['x']+x+b[2]*z['kx']; y0=z['y']+y+b[1]*z['ky']; y1=z['y']+y+b[3]*z['ky']; 
            if K and K[-1][0]=='b' and c not in ',.،' and (min(K[-1][2],x1)-max(K[-1][1],x0))>.35*min(x1-x0,K[-1][2]-K[-1][1]): k=K[-1]; k[1]=min(k[1],x0); k[2]=max(k[2],x1); k[3]=min(k[3],y0); k[4]=max(k[4],y1); continue
            K.append(['b',x0,x1,y0,y1,c in ',.،'])
        if rtl: K=K[::-1]
        for k in K: BX.append([rund(k[3][0]),rund(k[3][1])] if k[0]=='s' else [rund(k[1]),rund(k[3]),rund(k[2]),rund(k[4])]+([1] if k[5] else []))
    # goldener Schriftzug: Der Punkt des letzten Ausrufezeichens ist der Stern
    S=bau(l)[5]; L,w=setze(S,gold,rtl); aus=[k for k in L if k[4]=='!']; az=aus[0 if rtl else -1]; j=S.wo('!'); nm=S.f[j][2][33]
    def strich(K): h=[kasten(k) for k in K]; return [max(range(len(K)),key=lambda q:h[q][3]-h[q][1])]
    def punkt(K): h=[kasten(k) for k in K]; return [min(range(len(K)),key=lambda q:h[q][3]-h[q][1])]
    _q=RecordingPen(); umriss(S,j,nm,punkt)(_q); bp=kasten(_q.value)
    ns,bs=glyph((S.name,'strich'),umriss(S,j,nm,strich)); L=[k if k is not az else(ns,k[1],k[2],bs,'!') for k in L]
    to=min(k[2]+k[3][1] for k in L)/1000; un=max(k[2]+k[3][3] for k in L)/1000; s4=min(933.5/w*1000,(236 if S is KAU else 176)/(un-to)); br=w*s4/1000; x4=-10+(933.5-br)*(.5 if br<933 else 0); 
    if rtl: x4=1000-(-10)-br-(933.5-br)*.5
    y4=1032 if S is KAU else 1032+88-min(88,max(40,un*s4))-(.0*s4); 
    if S is not KAU: y4=min(1040,1086-max(un*s4,34))   # Tinte bleibt zwischen der Zeile darüber und dem Unterstrich
    r=3.4 if rtl else -3.4
    def dreh(x,y): a=math.radians(r); dx,dy=x-500,y-y4; return 500+dx*math.cos(a)-dy*math.sin(a),y4+dx*math.sin(a)+dy*math.cos(a)
    m=az[1]+(bp[0]+bp[2])/2; ex,ey=dreh(x4+m*s4/1000,y4+(4 if S is KAU else 2)); END=(ex+(4 if not rtl else -4),ey+(16 if S is KAU else 14))
    if l=='de': info.append('END %.0f %.0f x4 %.0f s4 %.1f'%(END+(x4,s4)))
    vorn=L[-1] if rtl else L[0]; tief=(vorn[2]+vorn[3][3])*s4/1000+y4+30; u4=1120 if tief<1100 else 1132; ein=0 if tief<1100 else rund((vorn[3][2]-vorn[3][0])*s4/1000)+10
    info.append('%s s=%d w=%d oben %d unten %d'%(gold,s4,br,y4+to*s4,y4+un*s4))
    mi=[-46,86] if S is KAU else [rund((to+un)/2*s4),rund(max(86,(un-to)*s4*.5+22))]
    return dict(m=mi,w=W,s=ST,b=BX,g=[rund(x4),rund(y4),round(s4/1000,4),rund(br),[v for k in L for v in(k[0],rund(k[1]),rund(k[2]))]],e=[rund(END[0]),rund(END[1]),rund(u4),ein],**({'r':1} if rtl else {})),info
if __name__=='__main__':
    L={}
    for l in T:
        L[l],info=sprache(l); print(l,' | '.join(info))
    d=json.dumps(dict(G=G,L=L),separators=(',',':'),ensure_ascii=False); open(HIER+'/graf.json','w',encoding='utf-8').write(d); print(len(G),'Umrisse',sum(map(len,G))//1024,'KB; ganz',len(d)//1024,'KB')

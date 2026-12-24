#!/usr/bin/env python3
# Bilder für den Eintrag im Microsoft Store: sechs Bilder in vier Sprachen, 1920 × 1080, mit einer erfundenen Firma.
#   python3 app-quellcode/windows-store/bilder.py ZIELORDNER [de en fr it]
# Bedient die fertige App (www/index.html) in einem unsichtbaren Chrome; nichts geht ins Internet. Braucht dasselbe wie tests/pruefen.py.
# GitHub macht die Bilder zusammen mit dem Paket: Actions › «Paket für den Microsoft Store».
import os, sys
HIER_S = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2: sys.exit('Aufruf: bilder.py ZIELORDNER [de en fr it]')
ZIEL, SPRACHEN = os.path.abspath(sys.argv[1]), sys.argv[2:] or ['de', 'en', 'fr', 'it']
sys.argv = [os.path.join(HIER_S, '..', 'tests', 'pruefen.py')]
with open(sys.argv[0], encoding='utf-8') as _f: _q = _f.read().split('PRUEFUNGEN = [')[0]      # die Bedienung (Geraet) kommt aus dem Prüfprogramm
__file__ = sys.argv[0]; exec(compile(_q, sys.argv[0], 'exec'))

ORDNER = {'de': 'Deutsch', 'en': 'Englisch', 'fr': 'Franzoesisch', 'it': 'Italienisch'}
BILD6 = {'de': 'en', 'en': 'fr', 'fr': 'de', 'it': 'en'}      # Bild 6 zeigt die App in einer anderen Sprache
WANN = '2026-12-15T08:50:00+01:00'                            # fester Tag, damit Termine und Fristen auf jedem Bild gleich liegen
RUHE = '*,*::before,*::after{animation:none!important;transition:none!important}.seg.filters::after{display:none!important}.lzbar,.toast,.probebanner,.umfirma{display:none!important}*{caret-color:transparent!important}'

# ---------- Uhr anhalten, App bedienen ----------
UHR="""(()=>{var D=Date,ziel=%s,off=ziel-D.now();function fmt(x){return new Proxy(D,{})}
 window.Date=new Proxy(D,{construct(t,a,n){return a.length?Reflect.construct(t,a,n===window.Date?D:n):new D(D.now()+off)},apply(){return new D(D.now()+off).toString()},get(t,k){return k==='now'?()=>D.now()+off:(typeof t[k]==='function'?t[k].bind(t):t[k])}});window.Date.prototype=D.prototype})()"""
class Pc(Geraet):
    async def an(s, sprache):
        s.ctx = None
        o = dict(args=['--no-sandbox', '--lang=de-CH', '--disable-features=PasswordLeakDetection'], viewport={'width': 1440, 'height': 810}, device_scale_factor=4 / 3, locale='de-CH', timezone_id='Europe/Zurich', accept_downloads=True)
        try: s.ctx = await s.p.chromium.launch_persistent_context(s.ordner, channel='chrome', **o)
        except Exception: s.ctx = await s.p.chromium.launch_persistent_context(s.ordner, **o)
        await s.ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())
        await s.ctx.add_init_script(UHR % int(datetime.datetime.fromisoformat(WANN).timestamp() * 1000))
        await s.ctx.add_init_script("try{localStorage.setItem('servicemappe.geraete','{\"nie\":1}');localStorage.setItem('servicemappe.exbOff','1')}catch(e){}")
        s.pg = s.ctx.pages[0]; s.pg.on('pageerror', lambda e: s.fehler.append(str(e)[:300])); s.pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await s.pg.goto(URL); await s.pg.wait_for_selector('#sprOk', timeout=90000)
        await s.pg.click('[data-spr="%s"]' % sprache); await s.pg.click('#sprOk'); await s.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=60000)
        await s.pg.add_style_tag(content=RUHE); return s
    async def ruhig(s, ms=450): await s.pg.wait_for_timeout(ms)
    async def bild(s, name): await s.ruhig(250); await s.pg.screenshot(path=os.path.join(s.roh, name + '.png')); print('   ', name, flush=True)
    async def nav(s, t): await s.js("t=>{try{closeDialog()}catch(e){}navTo(t)}", t); await s.ruhig()
    async def zu(s): await s.js("()=>{try{closeDialog()}catch(e){}}")

async def gruenden(g,vor='Anna',nach='Muster'):
    await g.tippe('[data-act="oeff-neu-team"]'); await g.pg.wait_for_selector('#mkVor')
    for f,w in (('#mkVor',vor),('#mkNach',nach),('#mkPw',PASSWORT),('#mkPw2',PASSWORT)): await g.pg.fill(f,w)
    await g.tippe('[data-act="mk-ok2"]'); await g.pg.wait_for_selector('#rcOk',timeout=90000); g.code=await g.js("(document.querySelector('#scrim').innerText.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){4}/)||[''])[0]")
    await g.tippe('#rcOk'); await g.pg.wait_for_timeout(600); await g.zu()

# ---------- Beispieldaten: Kunden, Aufträge, Termine, E-Mails ----------
DATEN=r"""async()=>{
  var st=settings();Object.assign(st,{firma:'Beispiel Haustechnik GmbH',firmaZeile:'Service · Montage · Verkauf',kStrasse:'Bahnhofstrasse',kHausnr:'12',kPlz:'8400',kOrt:'Winterthur',adresse:'Bahnhofstrasse 12, 8400 Winterthur',telefon:'052 000 00 00',antwortMail:'info@beispiel-haustechnik.example',email:'info@beispiel-haustechnik.example',web:'beispiel-haustechnik.example',mwst:8.1,uid:'CHE-123.456.789 MWST',iban:'CH4431999123000889012',steuerMethode:'vereinbart'});saveSettings(st);
  var D=864e5,now=Date.now(),wer=userName()||'Anna Muster';function tag(n,h,m){var d=new Date(now+n*D);d.setHours(h||0,m||0,0,0);return d.getTime()}
  async function kunde(o){o.plz=o.plz||'8400';o.ort=o.ort||'Winterthur';var k=newRec('kunde',o);kTelSync(k);try{await signKunde(k)}catch(e){}touch(k,{now:true});return k}
  function auftrag(k,art,titel,anf){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:art,status:'offen',docs:[],titel:titel||'',abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein',at:now,by:wer}});if(anf)a.anfrage={text:anf,at:now-2*D,von:wer,quelle:'Telefon'};logEvent(a,'Auftrag erfasst');touch(a,{now:true});return a}
  function gang(a,typ,t0,min,f,rows,anf,st2){var e=neuerEinsatz(a,typ,{datum:isoOf(t0),zeit:pad2(new Date(t0).getHours())+':'+pad2(new Date(t0).getMinutes())},st2||'laufend');e.f=Object.assign(e.f||{},{datum:isoOf(t0)},f||{});e.f[SCHEMA[typ].staffKey]=wer;
    e.zeit=Object.assign(e.zeit||{},{segs:min?[{start:t0,stop:t0+min*6e4}]:[],korr:0,ansatz:120,anfahrtMin:anf||null});e.rows=(rows||[]).map(r=>Object.assign({artnr:'',bemerkung:'',einheit:'Stk.'},r));e.kosten={alle:true,notiz:''};
    if(!st2){e.status='erledigt';e.erledigtAt=t0+min*6e4}if(Auth.user){e.zugewiesen=Auth.user.id;e.zugewiesenVon=wer;e.zugewiesenAt=now}touch(e,{now:true,keepStatus:true});return e}
  function zu(a,t){try{closeAuftrag(a)}catch(e){}if(a.status!=='abgeschlossen'){a.status='abgeschlossen';a.closeLog=(a.closeLog||[]).concat([{at:t,action:'abgeschlossen',by:wer}])}a.closedAt=t;touch(a,{now:true})}
  function re(a,t){var r=ensureRechnung(a);r.datum=isoOf(t);touch(a,{now:true});return r}
  function weg(a,t){var r=a.rechnung;r.versandt=1;r.versandAt=t;r.versandLog=[{at:t,stufe:0,via:'E-Mail',to:''}];r.status='verrechnet';r.verrechnetAt=t;logEvent(a,'Rechnung verschickt');touch(a,{now:true})}
  function bez(a,t){a.rechnung.bezahltAt=t;a.rechnung.bezahltAm=isoOf(t);logEvent(a,'Rechnung als bezahlt markiert');touch(a,{now:true})}
  var K={};
  K.laura=await kunde({anrede:'Frau',vorname:'Laura',nachname:'Beispiel',strasse:'Musterweg 3',mobil:'079 000 00 01',email:'laura.beispiel@example.com'});
  K.marco=await kunde({anrede:'Herr',vorname:'Marco',nachname:'Testmann',strasse:'Testgasse 7',plz:'8404',mobil:'079 000 00 02',email:'marco.testmann@example.com'});
  K.cafe=await kunde({anrede:'Firma',firma:'Café Muster GmbH',vorname:'Sara',nachname:'Muster',strasse:'Marktgasse 21',festnetz:'052 000 00 03',email:'info@cafe-muster.example'});
  K.probe=await kunde({anrede:'Familie',nachname:'Probe',strasse:'Rosenweg 14',plz:'8406',festnetz:'052 000 00 04'});
  K.vorlage=await kunde({anrede:'Frau',vorname:'Nora',nachname:'Vorlage',strasse:'Seestrasse 5',plz:'8610',ort:'Uster',mobil:'079 000 00 05',email:'nora.vorlage@example.com'});
  K.schreiner=await kunde({anrede:'Firma',firma:'Schreinerei Exempel AG',strasse:'Industriestrasse 9',plz:'8352',ort:'Elsau',festnetz:'052 000 00 06',email:'werkstatt@exempel.example'});
  K.praxis=await kunde({anrede:'Firma',firma:'Praxis Dr. Test',strasse:'Bahnhofplatz 2',festnetz:'052 000 00 07'});
  K.beat=await kunde({anrede:'Herr',vorname:'Beat',nachname:'Exempel',strasse:'Lindenstrasse 40',plz:'8307',ort:'Effretikon',mobil:'079 000 00 08'});
  var A={};
  /* erledigt und bezahlt / offen / überfällig */
  A.a1=auftrag(K.schreiner,'reparatur','Absauganlage Steuerung');gang(A.a1,'SR',tag(-47,8,0),150,{fehler_kunde:'Absauganlage schaltet nach kurzer Zeit ab.',arbeiten:'Steuerung geprüft, Schütz ersetzt, Probelauf in Ordnung.'},[{menge:'1',bezeichnung:'Schütz 24 V',preis:'68.00'}],25);zu(A.a1,tag(-47,11,0));re(A.a1,tag(-46,9));weg(A.a1,tag(-46,9));
  A.a2=auftrag(K.praxis,'installation','WLAN im Wartezimmer');gang(A.a2,'IA',tag(-29,9,0),180,{},[{menge:'2',bezeichnung:'Zugangspunkt WLAN',preis:'189.00'}],15);zu(A.a2,tag(-29,12,0));re(A.a2,tag(-28,9));weg(A.a2,tag(-28,9));bez(A.a2,tag(-9,8));
  A.a3=auftrag(K.probe,'reparatur','Geschirrspüler');gang(A.a3,'SR',tag(-13,13,30),75,{fehler_kunde:'Geschirrspüler pumpt nicht ab.',arbeiten:'Laugenpumpe ersetzt, Siebe gereinigt, Testlauf.'},[{menge:'1',bezeichnung:'Laugenpumpe',preis:'94.50'}],20);zu(A.a3,tag(-13,15,0));re(A.a3,tag(-12,9));weg(A.a3,tag(-12,9));bez(A.a3,tag(-3,8));
  A.a4=auftrag(K.vorlage,'installation','Heimkino');gang(A.a4,'IA',tag(-6,8,30),240,{},[{menge:'1',bezeichnung:'Soundbar',preis:'649.00'},{menge:'1',bezeichnung:'Wandhalterung',preis:'89.00'}],30);zu(A.a4,tag(-6,13,0));re(A.a4,tag(-5,9));weg(A.a4,tag(-5,9));
  A.a5=auftrag(K.cafe,'reparatur','Kaffeemaschine');gang(A.a5,'SR',tag(-1,14,0),90,{fehler_kunde:'Kaffeemaschine meldet «Wasser fehlt», obwohl der Tank voll ist.',arbeiten:'Durchflussmesser ersetzt, entkalkt, Probelauf mit Kundin.'},[{menge:'1',bezeichnung:'Durchflussmesser',preis:'42.00'}],10);zu(A.a5,tag(-1,15,30));
  /* heute und diese Woche */
  A.a6=auftrag(K.laura,'reparatur','Fernseher','Nach einem Stromausfall zeigt der Fernseher kein Bild mehr.');
  A.a7=auftrag(K.marco,'werkstatt','Funklautsprecher Muster 300','Geht nach zehn Minuten aus, die rote LED blinkt.');
  A.a8=auftrag(K.cafe,'installation','Neue Beschallung im Café','Vier Lautsprecher und Verstärker montieren.');gang(A.a8,'IA',tag(1,8,0),0,{},[],null,'geplant');
  A.a9=auftrag(K.beat,'reparatur','Storen','Store im Wohnzimmer fährt nicht mehr hoch.');gang(A.a9,'SR',tag(0,14,0),0,{},[],null,'geplant');
  A.a10=auftrag(K.schreiner,'reparatur','Wartung Kompressor');gang(A.a10,'SR',tag(3,10,30),0,{},[],null,'geplant');
  A.a11=auftrag(K.probe,'reparatur','Waschmaschine','Trommel dreht nicht.');gang(A.a11,'SR',tag(2,13,30),0,{},[],null,'geplant');
  A.a12=auftrag(K.vorlage,'reparatur','Router tauschen');gang(A.a12,'SR',tag(6,9,0),0,{},[],null,'geplant');
  gang(A.a6,'SF',tag(0,10,0),0,{},[],null,'geplant');
  newRec('kaleintrag',{datum:isoOf(tag(0)),zeit:'16:30',ca:true,text:'Angebot nachfassen: Beschallung Café Muster',ort:'',fuer:'',erledigt:false});
  newRec('kaleintrag',{datum:isoOf(tag(7)),zeit:'08:00',ca:false,text:'Inventar Lager',ort:'',fuer:'',erledigt:false});
  newRec('spese',{userId:Auth.user.id,userName:wer,datum:isoOf(tag(-4)),monat:isoOf(tag(-4)).slice(0,7),kategorie:'material',betrag:38.4,text:'Schrauben und Dübel',fotos:[]});
  newRec('spese',{userId:Auth.user.id,userName:wer,datum:isoOf(tag(-1)),monat:isoOf(tag(-1)).slice(0,7),kategorie:'verpflegung',betrag:21.5,text:'Mittagessen Elsau',fotos:[]});
  S.standortHide=true;S.stack=[];S.view='home';S.tab='dash';render();
  return {K:Object.fromEntries(Object.entries(K).map(x=>[x[0],x[1].id])),A:Object.fromEntries(Object.entries(A).map(x=>[x[0],x[1].id]))}}"""
MAILS=r"""async(ids)=>{
  window.__K={id:'kt1',adresse:'info@beispiel-haustechnik.example',name:'Beispiel Haustechnik GmbH',inh:'team'};ekAlle=function(){return [window.__K]};e2Status=function(){return 'direkt'};e2MeineKonten=function(){return [window.__K]};peAbrufen=async function(){};
  var K=ids.K,A=ids.A,H=36e5,now=Date.now(),mk=function(id,o){var m=newRec('mailin',Object.assign({id:id,konto:'kt1',kadr:window.__K.adresse,uid:id,proto:'imap',an:[{a:window.__K.adresse}],anh:[],gelesen:true,am:now},o));touch(m,{now:true});return m};
  mk('ms1',{von:{n:'Laura Beispiel',a:'laura.beispiel@example.com'},betreff:'Fernseher zeigt kein Bild mehr',datum:now-.4*H,text:'Guten Tag\nSeit dem Stromausfall bleibt der Bildschirm schwarz, der Ton läuft aber.\nPasst Ihnen heute um 10 Uhr?\n\nFreundliche Grüsse\nLaura Beispiel',gelesen:false,kundeId:K.laura,auftragId:A.a6});
  mk('ms2',{von:{n:'Elektromaterial Müller AG',a:'rechnung@elektromaterial.example'},betreff:'Rechnung X.66711/8824',datum:now-1.1*H,text:'Guten Tag\nIm Anhang finden Sie unsere Rechnung. Zahlbar innert 30 Tagen, 2 % Skonto innert 10 Tagen.\nElektromaterial Müller AG',gelesen:false,anh:[{name:'Rechnung_8824.pdf',typ:'application/pdf',gr:184000}]});
  mk('ms3',{von:{n:'Café Muster GmbH',a:'info@cafe-muster.example'},betreff:'Danke, die Maschine läuft wieder',datum:now-15*H,text:'Hallo zusammen\nDie Kaffeemaschine läuft wieder tadellos. Bitte die Rechnung an diese Adresse.\nSara Muster',kundeId:K.cafe,auftragId:A.a5});
  mk('ms4',{von:{n:'Nora Vorlage',a:'nora.vorlage@example.com'},betreff:'Termin am Montag bestätigt',datum:now-22*H,text:'Danke, Montag um 9 Uhr passt gut.\nNora Vorlage',kundeId:K.vorlage,auftragId:A.a12});
  mk('ms5',{von:{n:'Timo Neumann',a:'timo.neumann@example.com'},betreff:'Anfrage: Lampen im Treppenhaus',datum:now-26*H,text:'Guten Tag\nWir suchen jemanden, der drei Lampen im Treppenhaus ersetzt. Was kostet das ungefähr?\nTimo Neumann',anh:[{name:'Treppenhaus.jpg',typ:'image/jpeg',gr:1250000}]});
  PE.ordner='eingang';PE.wahl=true;PE.kf=null;PE.q='';PE.suchen=false}"""

# ---------- dieselben Beispieldaten auf Englisch, Französisch, Italienisch (Deutsch|Englisch|Französisch|Italienisch) ----------
T='''Beispiel Haustechnik GmbH|Example Home Services GmbH|Exemple Technique Sàrl|Esempio Domotica Sagl
Service · Montage · Verkauf|Service · Installation · Sales|Service · Montage · Vente|Assistenza · Montaggio · Vendita
beispiel-haustechnik.example|example-services.example|exemple-technique.example|esempio-domotica.example
Bahnhofstrasse 12, 8400 Winterthur|Bahnhofstrasse 12, 8400 Winterthur|Rue de la Gare 12, 1003 Lausanne|Via Stazione 12, 6900 Lugano
kStrasse:'Bahnhofstrasse'|kStrasse:'Bahnhofstrasse'|kStrasse:'Rue de la Gare'|kStrasse:'Via Stazione'
'8400'|'8400'|'1003'|'6900'
'Winterthur'|'Winterthur'|'Lausanne'|'Lugano'
nachname:'Beispiel'|nachname:'Example'|nachname:'Exemple'|nachname:'Esempio'
laura.beispiel@|laura.example@|laura.exemple@|laura.esempio@
Laura Beispiel|Laura Example|Laura Exemple|Laura Esempio
nachname:'Testmann'|nachname:'Testman'|nachname:'Essai'|nachname:'Prova'
marco.testmann@|marco.testman@|marco.essai@|marco.prova@
Café Muster GmbH|Café Sample GmbH|Café Modèle Sàrl|Caffè Modello Sagl
info@cafe-muster.example|info@cafe-sample.example|info@cafe-modele.example|info@caffe-modello.example
Sara Muster|Sara Sample|Sara Modèle|Sara Modello
vorname:'Sara',nachname:'Muster'|vorname:'Sara',nachname:'Sample'|vorname:'Sara',nachname:'Modèle'|vorname:'Sara',nachname:'Modello'
nachname:'Probe'|nachname:'Specimen'|nachname:'Specimen'|nachname:'Campione'
nachname:'Vorlage'|nachname:'Muster'|nachname:'Muster'|nachname:'Muster'
nora.vorlage@|nora.muster@|nora.muster@|nora.muster@
Nora Vorlage|Nora Muster|Nora Muster|Nora Muster
Schreinerei Exempel AG|Exempel Joinery AG|Menuiserie Exemple SA|Falegnameria Esempio SA
Praxis Dr. Test|Dr Test Medical Practice|Cabinet Dr Test|Studio medico Dr. Test
vorname:'Beat',nachname:'Exempel'|vorname:'Ben',nachname:'Exempel'|vorname:'Luc',nachname:'Exemple'|vorname:'Luca',nachname:'Esempio'
Musterweg 3|Musterweg 3|Chemin du Lac 3|Via al Lago 3
Testgasse 7|Testgasse 7|Rue du Test 7|Via Prova 7
Marktgasse 21|Marktgasse 21|Rue du Marché 21|Via del Mercato 21
Rosenweg 14|Rosenweg 14|Chemin des Roses 14|Via delle Rose 14
Seestrasse 5|Seestrasse 5|Rue du Port 5|Via Riva 5
Industriestrasse 9|Industriestrasse 9|Rue de l’Industrie 9|Via Industria 9
Bahnhofplatz 2|Bahnhofplatz 2|Place de la Gare 2|Piazza Stazione 2
Lindenstrasse 40|Lindenstrasse 40|Avenue des Tilleuls 40|Viale dei Tigli 40
'8404'|'8404'|'1004'|'6900'
'8406'|'8406'|'1005'|'6900'
plz:'8610',ort:'Uster'|plz:'8610',ort:'Uster'|plz:'1110',ort:'Morges'|plz:'6600',ort:'Locarno'
plz:'8352',ort:'Elsau'|plz:'8352',ort:'Elsau'|plz:'1023',ort:'Crissier'|plz:'6928',ort:'Manno'
plz:'8307',ort:'Effretikon'|plz:'8307',ort:'Effretikon'|plz:'1020',ort:'Renens'|plz:'6962',ort:'Viganello'
Absauganlage Steuerung|Extraction system controls|Commande de l’aspiration|Comando aspirazione
Absauganlage schaltet nach kurzer Zeit ab.|The extraction system switches off after a short time.|L’aspiration s’arrête après peu de temps.|L’aspirazione si spegne dopo poco tempo.
Steuerung geprüft, Schütz ersetzt, Probelauf in Ordnung.|Controls checked, contactor replaced, test run OK.|Commande contrôlée, contacteur remplacé, essai en ordre.|Comando controllato, contattore sostituito, prova in ordine.
Schütz 24 V|Contactor 24 V|Contacteur 24 V|Contattore 24 V
WLAN im Wartezimmer|Wi-Fi in the waiting room|Wi-Fi dans la salle d’attente|Wi-Fi in sala d’attesa
Zugangspunkt WLAN|Wi-Fi access point|Point d’accès Wi-Fi|Access point Wi-Fi
Geschirrspüler pumpt nicht ab.|The dishwasher does not drain.|Le lave-vaisselle ne vidange pas.|La lavastoviglie non scarica.
'Geschirrspüler'|'Dishwasher'|'Lave-vaisselle'|'Lavastoviglie'
Laugenpumpe ersetzt, Siebe gereinigt, Testlauf.|Drain pump replaced, filters cleaned, test run.|Pompe de vidange remplacée, filtres nettoyés, essai.|Pompa di scarico sostituita, filtri puliti, prova.
Laugenpumpe|Drain pump|Pompe de vidange|Pompa di scarico
Heimkino|Home cinema|Home cinéma|Home cinema
Soundbar|Soundbar|Barre de son|Soundbar
Wandhalterung|Wall mount|Support mural|Supporto a parete
Kaffeemaschine meldet «Wasser fehlt», obwohl der Tank voll ist.|The coffee machine says “no water” although the tank is full.|La machine à café signale « pas d’eau » alors que le réservoir est plein.|La macchina segnala «manca acqua» anche se il serbatoio è pieno.
'Kaffeemaschine'|'Coffee machine'|'Machine à café'|'Macchina del caffè'
Durchflussmesser ersetzt, entkalkt, Probelauf mit Kundin.|Flow meter replaced, descaled, test run with the customer.|Débitmètre remplacé, détartrage, essai avec la cliente.|Flussometro sostituito, decalcificata, prova con la cliente.
Durchflussmesser|Flow meter|Débitmètre|Flussometro
Nach einem Stromausfall zeigt der Fernseher kein Bild mehr.|No picture on the television since a power cut.|Le téléviseur n’affiche plus d’image depuis une panne de courant.|Dopo un blackout il televisore non mostra più l’immagine.
'Fernseher'|'Television'|'Téléviseur'|'Televisore'
Funklautsprecher Muster 300|Wireless speaker Sample 300|Enceinte sans fil Modèle 300|Altoparlante wireless Modello 300
Geht nach zehn Minuten aus, die rote LED blinkt.|Switches off after ten minutes, the red LED flashes.|S’éteint après dix minutes, la LED rouge clignote.|Si spegne dopo dieci minuti, il LED rosso lampeggia.
Neue Beschallung im Café|New sound system in the café|Nouvelle sonorisation du café|Nuovo impianto audio nel caffè
Vier Lautsprecher und Verstärker montieren.|Install four speakers and an amplifier.|Monter quatre enceintes et un amplificateur.|Montare quattro altoparlanti e un amplificatore.
'Storen'|'Blinds'|'Stores'|'Tapparelle'
Store im Wohnzimmer fährt nicht mehr hoch.|The living-room blind no longer goes up.|Le store du salon ne remonte plus.|La tapparella del soggiorno non sale più.
Wartung Kompressor|Compressor maintenance|Entretien du compresseur|Manutenzione compressore
Waschmaschine|Washing machine|Lave-linge|Lavatrice
Trommel dreht nicht.|The drum does not turn.|Le tambour ne tourne pas.|Il cestello non gira.
Router tauschen|Replace the router|Remplacer le routeur|Sostituire il router
Angebot nachfassen: Beschallung Café Muster|Follow up on the quotation: sound system, Café Sample|Relancer le devis : sonorisation, Café Modèle|Seguire il preventivo: impianto audio, Caffè Modello
Inventar Lager|Stock inventory|Inventaire du stock|Inventario del magazzino
Schrauben und Dübel|Screws and plugs|Vis et chevilles|Viti e tasselli
Mittagessen Elsau|Lunch in Elsau|Repas de midi à Crissier|Pranzo a Manno
Fernseher zeigt kein Bild mehr|No picture on the television|Le téléviseur n’affiche plus d’image|Il televisore non mostra più l’immagine
Danke, die Maschine läuft wieder|Thank you, the machine works again|Merci, la machine fonctionne à nouveau|Grazie, la macchina funziona di nuovo
Elektromaterial Müller AG|Electrical Supplies Müller AG|Matériel électrique Müller SA|Materiale elettrico Müller SA'''
TAB=[z.split('|') for z in T.split('\n')]; assert all(len(z)==4 for z in TAB),[z for z in TAB if len(z)!=4]

def uebersetzt(js, l):
    if l == 'de': return js
    k = {'en': 1, 'fr': 2, 'it': 3}[l]
    for z in sorted(TAB, key=lambda z: -len(z[0])): js = js.replace(z[0], z[k].replace("'", "\\'") if not z[0].startswith(("'", 'k', 'n', 'v', 'p')) or "'" not in z[0] else z[k])
    return js

async def aufnehmen(p, l, roh):
    g = Pc(p, tempfile.mkdtemp(prefix='store_')); g.roh = roh; await g.an(l); await g.js("()=>{ZE_NEU_AB='2026-01-01';lsSet('davidsapp.waehrung','CHF')}"); await gruenden(g)
    ids = await g.js(uebersetzt(DATEN, l).replace("async function kunde(o){", "async function kunde(o){o.sprache='%s';" % l)); await g.ruhig(600); await g.zu(); await g.js(uebersetzt(MAILS, l), ids); await g.ruhig(500)
    await g.js("([i,n])=>{(rec(i.A.a4).geraete=[{name:n}]);touch(rec(i.A.a4),{now:true});lsSet('servicemappe.textmaske','0')}", [ids, {'de': 'Heimkino', 'en': 'Home cinema', 'fr': 'Home cinéma', 'it': 'Home cinema'}[l]])
    await g.nav('dash'); await g.ruhig(700); await g.bild(l + '_1')                                                        # 1: Heute
    await g.js("i=>go('kunde',{id:i})", ids['K']['cafe']); await g.ruhig(700); await g.bild(l + '_2')                       # 2: Kundenkarte
    await g.js("i=>{closeDialog();S.stack=[];S.view='auftrag';S.id=i;S.asec='rech';render()}", ids['A']['a4']); await g.ruhig(600)
    k = await g.js("async i=>{var a=rec(i);var d=await docCreate(a,'rechnung',null,false,{silent:true});return 'd:'+a.id+':'+d.id}", ids['A']['a4']); await g.js("k=>docPopup(k)", k); await g.ruhig(3500)
    await g.js("()=>{var r=document.querySelector('#scrim');[...r.querySelectorAll('*')].filter(x=>x.scrollHeight>x.clientHeight+60&&x.clientHeight>200).forEach(x=>{x.scrollTop=x.scrollHeight})}")
    await g.ruhig(900); await g.bild(l + '_3'); await g.zu()                                                               # 3: Rechnung mit QR-Zahlteil
    await g.js("w=>bilSetup(w,w,'')", 'Mein Test Schluesselwort 2026'); await g.js("()=>{BIL.tab='vorschlag';S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='bilanz';render()}")
    await g.ruhig(900); await g.zu(); await g.bild(l + '_4')                                                               # 4: Buchhaltung
    await g.nav('kal'); await g.ruhig(700); await g.bild(l + '_5')                                                         # 5: Kalender
    await g.aus()
    if g.fehler: raise SystemExit('Programmfehler auf %s: %s' % (l, g.fehler[:3]))

async def alle():
    roh = tempfile.mkdtemp(prefix='store_roh_')
    async with async_playwright() as p:
        for l in sorted(set(SPRACHEN) | {BILD6[l] for l in SPRACHEN}): print(l, flush=True); await aufnehmen(p, l, roh)
    for l in SPRACHEN:
        z = os.path.join(ZIEL, ORDNER[l]); os.makedirs(z, exist_ok=True)
        for n in range(1, 6): shutil.copy(os.path.join(roh, '%s_%d.png' % (l, n)), os.path.join(z, '%d.png' % n))
        shutil.copy(os.path.join(roh, BILD6[l] + '_1.png'), os.path.join(z, '6.png'))
        t = os.path.join(HIER_S, 'texte', l + '.md')
        with open(t, encoding='utf-8') as a, open(os.path.join(z, 'Texte.txt'), 'w', encoding='utf-8-sig', newline='\r\n') as b: b.write(a.read())
    print('Fertig:', ZIEL)
asyncio.run(alle())

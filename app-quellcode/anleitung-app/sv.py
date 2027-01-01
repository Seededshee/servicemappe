L = {
'lang': 'sv',
'doc_title': 'David’s APP – Handbok för appen',
'hdr': 'DAVID’S APP · HANDBOK',
'foot': 'David’s APP · Handbok för appen · Version {v} · Läge {d}',
'date': '26 december 2026',
'sec_ueb': 'ÖVERSIKT',
'sec_grund': 'GRUNDER',
'sec_arb': 'ARBETA',
'sec_adm': 'TEAM OCH DATA',
'sec_land': 'DITT LAND',
'MERKE': 'KOM IHÅG',
'TIPP': 'TIPS',
'ACHTUNG': 'OBS',
# Titelseite
'c_title': 'Allt ditt arbete<br>på ett ställe',
'c_sub': 'Handbok för David’s APP',
'c_intro': 'För säljare, handlare och tjänsteföretagare som vill ha koll på sitt arbete själva, utan sekreterare: kunder, tider, uppdrag, fakturor och e-post på ett ställe, på dator och mobil. Gratis, utan abonnemang, och dina data stannar hos dig.',
'c_ver': 'Version {v} · Läge {d}',
'c_note': 'Alla namn, adresser och belopp i den här handboken är påhittade. Skärmbilderna visar det tyska gränssnittet.',
'c_shots': '',
# Seite 2
'p2_t': 'Appen i korthet',
'p2_l': 'Ta emot en förfrågan, boka en tid, registrera arbetet, skriva fakturan, svara på mejl: allt på samma ställe och med några tryck, även utan internet.',
'p2_flow': [('Kund','Vem?'),
            ('Uppdrag','Vad gäller det?'),
            ('Servicebesök','Arbetet hos kunden eller i verkstaden'),
            ('Faktura','Fakturera och få betalt')],
'p2_rel': 'En kund kan ha många uppdrag. Ett uppdrag kan ha flera servicebesök, men bara en faktura.',
'p2_pc': 'På datorn',
'p2_pc_li': ['[[Neu erfassen]] uppe till vänster: allt nytt börjar här.',
             'Till vänster menyn: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{E-Mail}}, {{Rechnungen}} med mera.',
             'Överst sökningen: namn, telefon, adress, uppdrag, apparat eller datum. Den hittar också appens funktioner och ställen i den här guiden.',
             '[(Jetzt sperren)] nere till vänster när du går iväg.'],
'p2_hy': 'På mobilen',
'p2_hy_li': ['Nertill raden: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{Mehr}}.',
             'Uppe till höger [[+]] för «{{Neu erfassen}}», bredvid kuvertet för e-post.'],
'p2_merke': 'Inget abonnemang, inget konto hos en leverantör, ingen sparknapp: appen sparar varje inmatning direkt på din enhet.',
'p2_cap': 'Startsidan «{{Heute}}» på datorn',
'toc': [('GRUNDER',[(2,'Appen i korthet'),
         (3,'Första start: ställ in appen'),
         (4,'Ditt företags koder'),
         (5,'Företag, enheter och personal'),
         (6,'Logga in, låsa och startsidan')]),
        ('ARBETA',[(7,'Ny registrering och kunder'),
         (8,'Uppdraget'),
         (9,'Servicebesöket'),
         (10,'Arbetsinsats och faktura'),
         (11,'E-post hos kunden'),
         (12,'Bokföring')]),
        ('TEAM OCH DATA',[(13,'Team, säkerhetskopia och säkerhet'),
         (14,'Begrepp i korthet')]),
        ('DITT LAND',[(15,'Vad appen gör i ditt land')])],
# Seite 3
'p3_t': 'Första start: ställ in appen',
'p3_l': 'Vid första starten är appen tom. På några minuter är den klar för ditt företag: namn, lösenord, klart. Det finns inga fabrikskoder och inget konto hos en leverantör.',
'p3_cap': ['Tom enhet', 'Inställning'],
'p3_steps': ['Öppna appen. På en tom enhet visas «{{Gerät einrichten}}».',
             'Tryck på [[Neu anfangen]]. Det gäller även om du arbetar ensam.',
             'Ange för- och efternamn och två gånger ett lösenord: minst 8 tecken, en versal och ett specialtecken.',
             '[[Weiter]]. Appen visar din personliga **återställningskod**. Skriv ner eller skriv ut den, sedan [(Ist gesichert)].',
             'Klart: på «{{Heute}}» leder tre steg dig vidare: fyll i företaget, kunder, första fakturan eller första uppdraget. Den här enheten är **Enhet 1**, din huvudenhet. Vad som fortfarande saknas står sedan i listan «{{Noch einrichten}}».'],
'p3_achtung': 'Utan lösenord och återställningskod kommer ingen åt uppgifterna längre. Det finns ingen bakdörr, inte ens för appens utvecklare.',
'p3_tipp': 'Till ett **befintligt** företag ansluter du via «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» eller «{{Neuer Mitarbeiter}}».',
'p3_h1': 'Vad är återställningskoden till för?',
'p3_t1': 'Varje person har sin egen kod. Med den sätter du ett nytt lösenord om du glömt det och öppnar din säkerhetskopia på en ny enhet. En ny kod skapar du när som helst under {{Einstellungen › Mein Profil}}.',
'p3_h2': 'Appen sparar allt krypterat',
'p3_t2': 'Uppgifterna ligger krypterade på din enhet. Utan inloggning går de inte att läsa. Det behövs inget konto hos en leverantör och ingen server.',
# Seite 4
'p4_t': 'Ditt företags koder',
'p4_l': 'Arbetar du ensam räcker din återställningskod. För ett team skapar du en gång två koder: för nödfall, ny personal och säkerhetskopior.',
'p4_cap': ['Meddelande överst på sidan', 'Skriva ner koderna'],
'p4_th': ['KOD', 'TILL VAD'],
'p4_rows': [('**Huvudnyckel**<br>20 tecken','Nödfall: sätta ett nytt lösenord («{{Notfall mit Generalschlüssel}}») och specialfunktioner.'),
            ('**Återställningsnyckel**<br>16 siffror','Öppnar säkerhetskopior och räddningsfilen. Tar tillbaka allt på en ny enhet.')],
'p4_steps': ['Överst visas «{{Noch keine eigenen Codes}}». Tryck på [(Jetzt erzeugen)].',
             'Skriv ner båda koderna **för hand på papper**, med beteckning och datum.',
             '[[Notiert, weiter]], skriv sedan av båda koderna från papperet som kontroll och tryck på [[Codes ändern]].'],
'p4_merke': 'Koderna visas bara den här gången. Appen sparar dem inte i klartext. Nya koder finns senare under {{Admin › Codes}}; då behövs de nuvarande.',
'p4_achtung': 'Förvara papperet säkert, till exempel i ett kassaskåp. Fotografera det aldrig och skicka det aldrig med e-post eller chatt.',
# Seite 5
'p5_t': 'Företag, enheter och personal',
'p5_l': 'I början fyller du i ditt företag. Fler enheter och personal kommer till när du behöver dem.',
'p5_cap': ['{{Admin › Bilanz & Firma › Firma}}', 'Redigera uppgifterna'],
'p5_h': 'Ditt företag',
'p5_p': 'Under **{{Admin › Bilanz & Firma › Firma}}** [(Bearbeiten)]: företagsnamn, adress, telefon, momssats och momsnummer. Namn och adress står överst på alla formulär, fakturor och brev. Snabbare: [(Alte Rechnung einlesen)], appen tar över namn, adress och IBAN.',
'p5_li': ['**QR-faktura**: ange företagets IBAN eller QR-IBAN (konton i Schweiz och Liechtenstein). Då får varje faktura en betaldel med QR-kod.',
          '**Betala online**: betalningslänk (t.ex. Stripe eller PayPal) och kryptoadress direkt under IBAN. Fakturan visar en QR-kod för var och en.',
          '**Logotyp och färger**: under {{Admin › Grafische Elemente}}. Logotypen visas överst på dokumenten.',
          '**Priser**: timpriser, resa per ort och fasta priser under {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Nya priser och satser gäller bara nytt. Färdiga fakturor förblir som de är.',
'p5_h2': 'Ny personal',
'p5_steps': ['På huvudenheten: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. Appen skapar en inbjudan (fil Einladung_….txt eller QR-kod).',
             'På den nya enheten: inloggningssidan › [(Neuer Mitarbeiter)] › ladda eller fotografera inbjudan.',
             'Personen väljer själv sitt lösenord. Vad hen får se och redigera bestämmer du under {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Synkronisera flera enheter',
'p5_p3': 'Varje enhet har alla uppgifter. För att alla ska ha samma läge synkroniserar enheterna: med QR-kod från enhet till enhet, med fil eller automatiskt via en egen server ({{Admin › Abgleich & Geräte}}).',
'p5_tipp': 'Enhet 1 är huvudenheten. Där samlas säkerhetskopior och godkännanden. Låt den stå på kontoret. Ändrar två enheter samma uppdrag samtidigt behålls båda ändringarna.',
# Seite 6
'p6_t': 'Logga in, låsa och startsidan',
'p6_l': 'Tre saker behöver du varje dag: logga in, låsa och startsidan «{{Heute}}».',
'p6_cap': ['Logga in', 'Startsidan «{{Heute}}»'],
'p6_h1': 'Logga in',
'p6_steps': ['Välj inloggningsnamn (den som ställde in appen heter «Admin») och ange lösenordet.',
             '[[Anmelden]]: du hamnar på «{{Heute}}».',
             'Glömt lösenordet? Med din återställningskod sätter du själv ett nytt.'],
'p6_h2': 'Låsa',
'p6_p2': '[(Jetzt sperren)] stänger appen direkt (dator: nere till vänster, mobil: under «{{Mehr}}»). Utan användning låser den sig själv efter några minuter. Därefter räcker fingeravtrycket (Android) eller en kort PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Spara och hjälp',
'p6_p3': 'Det finns ingen sparknapp. Appen sparar varje inmatning direkt, även utan internet. Det lilla **?** bredvid texter förklarar kort vad som menas. ⋯ uppe till höger öppnar fler funktioner.',
'p6_h4': 'Startsidan «{{Heute}}»',
'p6_li': ['**Sökning**: kund, telefon, adress, uppdrag, apparat eller datum. Den hittar också appens funktioner och ställen i den här guiden.',
          '**Område**: {{Alle}}, {{Laden}}, {{Service}} eller {{Büro}}.',
          '**{{Läuft gerade}}**: påbörjade servicebesök. Tryck för att fortsätta.',
          '**{{Heute}}, {{Morgen}}**: dina tider. **{{Im Büro erledigen}}**: förfrågningar, beställningar, fakturor.'],
'p6_achtung': 'Ditt lösenord är bara ditt. Lämna aldrig ut det.',
# Seite 7
'p7_t': 'Ny registrering och kunder',
'p7_l': 'Allt nytt börjar med «{{Neu erfassen}}» (på mobilen [[+]]). Sedan frågar appen efter kunden.',
'p7_cap': ['{{Neu erfassen}}', 'Kundkortet'],
'p7_th': ['VAD GÄLLER DET?', 'VÄG'],
'p7_rows': [('Arbete hos kunden eller i verkstaden, nu eller med bokad tid','{{Servicegang}}'),
            ('Ta emot förfrågan, försäljning, beställning eller en apparat för reparation','{{Laden}}'),
            ('Bara skriva en faktura, utan uppdrag','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Anteckna något snabbt, senare ett uppdrag','{{Kalendereintrag}}'),
            ('Kunden vill veta ungefär vad det kostar','{{Erste Übersicht}}'),
            ('Det finns redan ett uppdragsblad (papper eller skanning)','{{Aus Foto}} eller {{Aus Datei}}')],
'p7_h': 'Söka och lägga upp kunder',
'p7_steps': ['Sök först: namn, telefon, adress eller kundnr.',
             'Hittad? Tryck på den. Kundkortet visar kontakt, mejl och uppdrag.',
             'Inte hittad? [(Kunde erfassen)]: namn, företag eller telefonnummer räcker till en början. [(Adresse einfügen)] fyller i fälten från ett kopierat meddelande, [(Visitenkarte)] från ett foto.'],
'p7_p': 'På kundkortet: [[Neuer Auftrag für diesen Kunden]]. Dokumentspråket gäller kundens formulär, fakturor och mejl. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Sök först, lägg sedan upp. Ändringar i kunduppgifter gäller direkt för alla kundens uppdrag.',
# Seite 8
'p8_t': 'Uppdraget',
'p8_l': 'Uppdraget håller ihop allt: kund, apparater, tider, dokument, mejl och faktura.',
'p8_cap': 'Ett uppdrag på datorn',
'p8_li': ['**Statusraden överst**: typ · avräkning · status, t.ex. «{{Serviceeinsatz}} · {{Abr. offen}} · {{Läuft}}».',
          '[[Start]] påbörjar servicebesöket och startar klockan.',
          '⋯ öppnar {{Abrechnung}}, status och {{Administrativ/Docs}} (anteckningar, dokument, arkiv).',
          '**Flikar**: {{Übersicht}}, {{Termine}}, {{Geräte}}, {{Verlauf}}. «{{Geräte}}» är den enda listan för kundens apparater, beställt och material.',
          '**{{Nächster Schritt}}**: appen säger vad som står på tur.'],
'p8_h1': 'Statusen',
'p8_p1': '{{Offen}} › {{Geplant}} › {{Läuft}} › {{Abgeschlossen}} › {{Rechnung verschickt}} › {{Bezahlt}}. Statusen följer servicebesöken och fakturan av sig själv.',
'p8_h2': 'Avräkningen',
'p8_p2': 'En gång per uppdrag, senast före avslut: vem betalar? Faktura, garanti, förlängd garanti eller goodwill. Vid faktura: kostnadsförslag ja eller nej.',
'p8_tipp': 'Avslutat för tidigt? Tryck på statusen i statusraden och välj «{{Wieder öffnen}}». Alla uppgifter finns kvar.',
# Seite 9
'p9_t': 'Servicebesöket',
'p9_l': 'Servicebesöket är formuläret för arbetet. Du går igenom det avsnitt för avsnitt; appen sparar hela tiden.',
'p9_cap': 'Avsnitt 1 av 11',
'p9_li': ['Överst avsnittet, t.ex. «1 / 11 {{Kunde und Termin}}». Tryck för att se alla avsnitt.',
          'Stapeln visar hur mycket som är klart. Pilen leder till nästa avsnitt.',
          'Gäller inte ett avsnitt? Tryck på «{{entfällt}}». På formuläret står då «{{entfällt}}».',
          'Hellre som på papper? [(Stattdessen mit dem Formular)]. Det registrerade finns kvar.'],
'p9_th': ['FORMULÄR', 'VAR', 'SÄRSKILT'],
'p9_rows': [('{{Service-Auftrag}}','hos kunden','på en sida: arbeten, tid, material, underskrift. «{{Ausführlich}}» visar alla avsnitt.'),
            ('Servicerapport','hos kunden','utförlig: fel, nätverk, resultat'),
            ('{{Werkstattrapport}}','i verkstaden','mottagning och återlämning; tid i efterhand i stället för klocka'),
            ('{{Installation und Übergabe}}','hos kunden','anläggning, apparater, anslutningar, nätverk, hemautomation, överlämning')],
'p9_h': 'Underskrift och avslut',
'p9_steps': ['Stoppa klockan (avsnittet «{{Zeit}}» eller uppe till höger).',
             'Avsnittet «{{Unterschrift}}»: visa formuläret i helskärm, kunden skriver under med fingret.',
             '[[Servicegang abschliessen]]. Formuläret sparas som PDF under {{Administrativ/Docs}}.'],
'p9_tipp': 'Kan kunden inte skriva under? «{{Ohne Unterschrift fortfahren}}». Det noteras på formuläret.',
'p9_merke': 'Du behöver inte fylla i allt på en gång. Avbrott är inget problem: uppgifterna är sparade.',
# Seite 10
'p10_t': 'Arbetsinsats och faktura',
'p10_l': 'Av det registrerade arbetet blir fakturan med några tryck, med din logotyp och på kundens språk.',
'p10_cap': '{{Mehr}} › {{Rechnungen}}',
'p10_h1': 'Arbetsinsats och kostnader',
'p10_li': ['I uppdraget [(Zum Aufwand)]: förarbete, efterarbete och totalt, i timmar och pengar.',
           'Välj timpris, resa med tid och ort, sedan material, priser och fler kostnadsposter.'],
'p10_h2': 'Fakturan',
'p10_steps': ['Uppdraget avslutat? {{Abrechnung}} › granska fakturan. Utkastet följer uppdraget tills PDF:en är skapad.',
              'Skicka med e-post som PDF eller notera hur den skickades. Med ett kopplat e-postkonto går den i väg direkt. I Schweiz och Liechtenstein får den med sparat IBAN en QR-betaldel.',
              'Betalning kommen: [[Als bezahlt markieren]]. Förfallen: välj 1:a eller 2:a påminnelse och skicka igen.'],
'p10_direkt': 'Utan uppdrag: [[+]] › {{Rechnung schreiben}} › kund › poster › PDF.',
'p10_h3': 'Sidan «{{Rechnungen}}»',
'p10_p3': 'Under {{Mehr}} › {{Rechnungen}} ser du vilka fakturor som ska skickas, var betalningen saknas och vad som betalats senast.',
'p10_h4': 'Betalningar och skatter',
'p10_p4': 'Under {{Admin › Rechnungswesen}} läser du in bankfilen (camt.053 eller camt.054). Appen kopplar betalningarna till fakturorna via referensen. Omsättning och moms finns under {{Admin › Bilanz & Firma}}.',
'p10_merke': 'På kunddokument står alltid ditt företags namn, aldrig en anställds namn.',
# Seite 11: E-Mail
'pm_t': 'E-post hos kunden',
'pm_l': 'Dina mejl kommer in i appen och hamnar hos rätt kund och uppdrag. Svara, bekräfta tider eller skicka fakturor tar bara några tryck.',
'pm_cap': ['Inkorgen', 'Ett mejl med kund'],
'pm_steps': ['Kuvertet överst öppnar «{{E-Mail}}». Första gången anger du adress, namn och lösenord, sedan [[Anmelden und prüfen]].',
             'Appen hämtar nya mejl vid start och sedan var 5:e minut. Siffran på kuvertet visar hur många som är nya.',
             'Nytt mejl med pennan nere till höger. Mallar fyller i hälsning, tid och signatur på kundens språk.'],
'pm_merke': 'Appen för Android, Windows och Mac loggar in direkt hos leverantören (IMAP eller POP3, plus SMTP). I webbläsaren och på iPhone sker det via en egen server. Gmail och Microsoft ingår medvetet inte; för dem finns [(Mit Mail-App senden)].',
'pm_h1': 'Kund och uppdrag',
'pm_p1': 'Appen kopplar själv: till kunden via adressen, till uppdraget när någon svarar på ditt mejl eller uppdragsnumret står i ämnet. Annars trycker du på [(Zuordnen)] i mejlet. [(Als Auftrag übernehmen)] gör en förfrågan direkt till ett uppdrag.',
'pm_h2': 'Sök',
'pm_p2': 'Sökningen uppe till höger hittar mejl efter namn, företag, kundnr eller uppdragsnummer. Under den visas matchande kunder och uppdrag: ett tryck visar alla deras mejl, [(Alle zuordnen)] kopplar resten direkt.',
'pm_tipp': 'Varje mejl syns också hos kunden och i uppdragets historik, tillsammans med de skickade. Så ser du med en blick vad som är överenskommet.',
'pm_h3': 'Fakturor och massutskick',
'pm_p3': 'Fakturor, påminnelser och kostnadsförslag går med PDF direkt från uppdraget; en kopia ligger under «{{Gesendet}}». Ett massutskick når många kunder på en gång som dold kopia, direkt via ditt konto eller med e-postappen. Reklam bara till kunder som har samtyckt. Om du vill skickar appen påminnelser om bokningar själv: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Bokföring',
'bu_l': 'Appen föreslår bokningarna, du bekräftar dem. Balans- och resultaträkning växer fram av sig själva.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Ställ in en gång under {{Admin › Bilanz & Firma › Bilanz}}. Ett eget nyckelord skyddar dina böcker.',
             'Under «{{Vorschläge}}» ligger fakturor, betalningar och utlägg klara. Kontrollera, sedan [[Ausgewählte buchen]].',
             'Faktura eller kvitto: [(Beleg fotografieren)] eller [(Datei wählen)]. Appen läser dem själv, utan internet, även kassakvitton på papper. Kontrollera kort och bokför. På väg: [(Beleg)] under **+**, fotografera och lägg undan, bokför senare.',
             'Välj bankens kontoutdrag (camt.053) som fil: appen känner igen betalningar från kunder och till leverantörer.'],
'bu_merke': 'Bara det du bekräftar bokförs. Ändras en faktura senare föreslår appen rättelsen.',
'bu_h1': 'Kvitton och leverantörer',
'bu_p1': 'Kvittot ligger krypterat vid bokningen. Obetalda leverantörsfakturor står i en lista med förfallodag; kassarabatt räknar appen med. Kommer en faktura med e-post: tryck där på [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'Kassakvitton och pappersfakturor läser appen utan AI. En AI hjälper dessutom till med handstil och svåra foton: på din egen dator (Ollama) eller hos en leverantör med din nyckel; då skickas bilden dit.',
'bu_h3': 'För redovisningsbyrån',
'bu_p3': 'Under «{{Abschluss und Archiv}}» ligger allt klart: bokningar för Banana, Abacus eller bexio, journal, balansräkning och kvittona som filer.',
'bu_tipp': 'Inte momspliktig: välj i förslagens inställningar att appen inte delar upp momsen.',
# Seite 13
'p11_t': 'Team, säkerhetskopia och säkerhet',
'p11_l': 'Arbetar du med andra ser var och en bara det som hör till hens arbete. Dina data säkerhetskopierar du med ett klick.',
'p11_cap': 'Företag och inställningar',
'p11_th': ['VAD', 'ADMIN', 'PERSONAL', 'LÄRLING'],
'p11_rows': [('Se och redigera {{Heute}}, {{Kalender}}, {{Kunden}} och {{Aufträge}}',1,1,1),
             ('Ny registrering, fylla i servicebesök, hämta underskrift',1,1,1),
             ('Egen tidrapportering och egna utlägg',1,1,1),
             ('Skriva mejl, skicka fakturor, påminna',1,1,0),
             ('Bestämma priser och moms, stämma av betalningar, balans',1,0,0),
             ('Användare, företag, säkerhetskopia, arkiv, radering, logg',1,0,0)],
'p11_h1': 'Säkerhetskopia',
'p11_p1': '{{Admin › Daten & Archiv}} › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). På en ny enhet tar den här filen och din återställningskod tillbaka allt, med företagets koder återställningsnyckeln. Om systemet raderar data för att minnet är nästan fullt återställer appen dem från sin andra kopia på enheten. Säkerhetskopian behövs ändå.',
'p11_h2': 'Ny version',
'p11_p2': '{{Einstellungen › App-Version}}. Bara versioner som är signerade med utgivarens nyckel går att installera. Sedan sprider synkroniseringen versionen till alla enheter. Där visar [(App für andere Geräte)] nedladdningarna för Android, Windows och Mac.',
'p11_h3': 'Säkerhetsblad',
'p11_p3': 'Under {{Admin › Daten & Archiv}} skapar appen ett konfidentiellt blad med alla specialfunktioner för inloggning, synkronisering och nödfall. Skriv ut det och förvara det med koderna.',
'p11_merke': 'När du går iväg, tryck på «{{Jetzt sperren}}». Lösenord och koder lämnar du aldrig ut.',
# Seite 14
'p12_t': 'Begrepp i korthet',
'p12_l': 'Appens viktigaste begrepp, efter ämne.',
'p12_rows': [('Uppdrag','Allt om ett ärende från en kund, med nummer, servicebesök, dokument, mejl och en faktura.'),
             ('Servicebesök','Ett besök med formulär, tid och underskrift.'),
             ('Att göra','Återuppringning, support eller reklamation med tidsgräns.'),
             ('Arbetsinsats','Tid, material och kostnader för ett uppdrag.'),
             ('Första översikt','Ej bindande kostnadsuppskattning utan uppdrag.'),
             ('Kostnadsförslag','Priset i förväg och skriftligt.'),
             ('Goodwill','Frivilligt gratis, utan garanti. Kräver en orsak och vem som godkände.'),
             ('Förlängd garanti','Extra garanti utöver den lagstadgade tiden.'),
             ('Massutskick','Ett mejl till många kunder på en gång, som dold kopia.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Besökare på din webbplats väljer en ledig tid; du bekräftar den i appen.'),
             ('Synkronisering','Enheterna utbyter sina ändringar: via QR-kod, fil eller server.'),
             ('Enhet 1','Huvudenheten, där appen ställdes in först.'),
             ('Återställningskod','Personlig: för ett glömt lösenord och för din säkerhetskopia.'),
             ('Huvudnyckel','Företagets kod för nödfall och specialfunktioner.'),
             ('Återställningsnyckel','Företagets kod för säkerhetskopior och räddningsfilen.')],
# Seite 15: Land
'pl_t': 'Vad appen gör i ditt land',
'pl_l': 'Välj ditt företags land under {{Admin › Sprache & Währung}}. Då passar påminnelser, juridiska upplysningar och momssatser. I alla länder: flera momssatser per faktura, momsredovisning, e-faktura (UBL, Peppol), inläsning av bankfiler.',
'pl_th': ['LAND', 'I APPEN'],
'pl_rows': [('Sverige','Moms 25 / 12 / 6 / 0 %. E-faktura till offentlig sektor via Peppol är krav sedan 2019 och appens UBL-fil (Peppol BIS) passar; mellan företag frivilligt med mottagarens samtycke. Kassa: kassaregister med kontrollenhet; appen är inget kassaregister.'),
            ('Finland','Moms 25,5 / 14 / 10 / 0 %. Dokument på svenska eller finska.'),
            ('Övriga länder','Dokument på svenska eller på kundens språk, fritt inställbara skattesatser, påminnelser med neutral juridisk upplysning.')],
'pl_box': 'Appen räknar och dokumenterar, men rapporterar inget till myndigheter och är inget certifierat kassaregister. Skattefrågor tar du med din redovisningskonsult.',
'pl_h': 'Klart i sex steg',
'pl_steps': ['Hämta appen på **github.com/Seededshee/servicemappe**: för Android, Windows och Mac eller som fil för webbläsaren.',
             'Inställning: välj namn och lösenord, skriv ner återställningskoden.',
             'Fyll i företaget: namn, adress, momsnummer, bankuppgifter och logotyp.',
             'Välj land, språk och valuta under {{Admin › Sprache & Währung}}.',
             'Koppla ditt e-postkonto: kuvertet överst.',
             'Lägg upp den första kunden och sätt igång.'],
'p12_b1h': 'FRI PROGRAMVARA',
'p12_b1': 'David’s APP är fri programvara och allmän egendom (Unlicense). Du får använda, anpassa och dela den gratis. Den tillhandahålls utan garanti.',
'p12_b2h': 'DINA DATA',
'p12_b2': 'Uppgifterna stannar på dina enheter. Appen behöver inget konto hos en leverantör. En egen server för synkronisering är möjlig men inte nödvändig.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Utan IBAN** (utomlands): skriv bank och kontonummer i samma fält; texten står så på fakturan. Raden under företagsnamnet skriver du också själv.']
L['pl_l']=L['pl_l']+' Saknas ditt land väljer du «{{Anderes Land}}» och anger skattesats och valuta själv. Appen skriver belopp som man gör i landet (1,234.50 eller 1.234,50); den avrundar till 5 rappen bara i schweiziska franc.'
L['p10_p4']=L['p10_p4']+' Betalar en kund efter en påminnelse även påminnelseavgift och dröjsmålsränta känner appen ändå igen betalningen.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Flytt**: om företaget flyttar eller byter land och valuta anger du ett startdatum under {{Admin › Bilanz & Firma › Umzug}}. Tidigare uppdrag räknas och skrivs ut som förut.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Arbete och material står på en faktura; separat fakturering ställer du in under «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' En betald faktura ändras inte längre: det som tillkommer senare visas som «{{Noch nicht verrechnet}}» och läggs med ett tryck på en andra faktura.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Två uppdrag, en faktura: i uppdraget [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Filen för servern skapar appen själv: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Därefter visar varje rad sin egen valuta; under {{Admin › Bilanz & Firma › Umsatz & Steuern}} väljer du mall.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Smådelar får ett fast pris under {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} visar överst det som inte stämmer: förfallna fakturor, avslutat arbete utan faktura, pengar från banken utan faktura. Under finns de löpande siffrorna och kvartalen, även som PDF. På fakturor avrundas bara totalen nedåt.'

# 2.41.1 Inhalt
L['p11_h4']='Regler i teamet'
L['p11_p4']='Det medarbetare för in för hand i tiden gäller först när admin har godkänt det; det som stämplas gäller direkt. Utlägg förs in under innevarande månad. Under {{Frühere Stände}} hämtar admin tillbaka produktlistan från en av de senaste 14 dagarna; om ett lagersaldo går under 5 meddelar appen att det bör beställas fler.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('förarbete, efterarbete','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} och {{Partner}} står var för sig; varje post kan ha flera e-postadresser.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: välj din bransch under {{Einstellungen}} › {{Das braucht die Firma}}. Servicebesöket frågar då efter det som passar, i en verkstad till exempel registreringsnummer och mätarställning, och har egna mallar för Diagnos och {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: under {{Einstellungen}} kan du ha upp till 5 företag. Vart och ett har eget minne och egna användare.']
L['bu_p3']=L['bu_p3']+' Under {{Admin › Rechnungswesen}} › {{Ausgaben}} lägger du in enstaka och återkommande utgifter. {{Auswertung}} visar vinsten, {{Kontrolle}} de närmaste veckorna.'
_r=('{{Lohn und Personalangaben}}','Lön, personuppgifter och avtal ligger krypterade hos medarbetaren; bara den som kan balansräkningens nyckelord ser dem.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Nya koder finns senare under {{Admin › Codes}}; den nuvarande huvudnyckeln och ditt lösenord räcker.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Den öppnas med ditt admin-konto; personalen ser inget av den.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Lön, personuppgifter och avtal ligger krypterade hos medarbetaren; bara admin ser dem.'),('{{Nummern}}','Under {{Admin › Firma › Nummern}} bestämmer du för varje sort vad som står före och efter numret.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='I ett nytt företag är en del låst tills bransch, företagsuppgifter och priser är ifyllda. Ett tryck leder till rätt ställe. Under {{Admin › Firma › Das braucht die Firma}} slår du av det du inte behöver; inget raderas.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Under {{Einstellungen}} väljer var och en {{Hell}}, {{Dunkel}}, {{Regenbogen}} eller {{Wie Gerät}}, och en färg. En egen bild bakom inloggningen går om admin tillåter det.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Den gäller i 2 timmar.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Logga in med startlösenordet.'
L['p5_steps'].insert(2,'Appen öppnas efter den första synkroniseringen: via servern eller med en annan enhet.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Spärra enhet**: Appen stängs där och bara admin kan öppna den. Andra företag på enheten förblir öppna.<br>**Dölj företaget där**: Där går det inte längre att välja på inloggningssidan. Den som kan namnet öppnar det med ”Mer › Öppna ett annat företag”.<br>Det gäller så snart enheten synkroniserar nästa gång.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'sv',['Klart. Med plustecknet uppe till höger lägger du in uppdrag, kunder och fakturor.', 'Som låst fil med eget lösenord', 'Förvara filen och dess lösenord åtskilda. Den som har båda kommer åt alla data.', 'Eller avsluta först och fyll i debiteringen senare.', 'Länkat uppdrag med allt i, egen debitering', 'Välj poster, egna texter, eget nummer', 'På formuläret står ett streck', 'Bara admin ändrar katalogen. Ditt förslag går dit.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'sv',['Räkna pengarna i kassan. Appen säger om det stämmer.', 'Alla saldon på en sida: bankkonton, kassa, kort.', 'Ange saldot en gång för varje konto. Sedan räknar appen vidare.', 'Kräver den egna servern, för dagskursen', 'Varje betalning med kurs, och innehavet den 31.12.', 'Varje dag sparas av sig själv. Därefter ändras bara det som admin bekräftar.', 'Till en reparation hör ett kostnadsförslag.', 'Underskriften gäller även för de dagar då kunden inte var på plats.', 'Visas markerad vid underskriften och på rapporten. Tomt betyder: ingen mening.', 'Kan visas vid underskriften. De bifogas också varje rapport.', 'Eller avsluta först och fyll i debiteringen senare.', 'Språk & valuta', 'Företag', 'Alla trycker på filen och väljer David’s APP.', 'Den som har ändrat något skickar också en gång.', 'Alla enheter synkroniseras av sig själva, utan egen server. Det behövs bara en e-postlåda, helst en som bara används till detta.', 'Extra timmar räknas först när admin har godkänt dem.', 'Det räcker att lägga in den en gång. De dagarna är alla lediga.'])

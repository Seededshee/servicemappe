L = {
'lang': 'nb',
'doc_title': 'David’s APP – Brukerveiledning for appen',
'hdr': 'DAVID’S APP · BRUKERVEILEDNING',
'foot': 'David’s APP · Brukerveiledning for appen · Versjon {v} · Per {d}',
'date': '26. desember 2026',
'sec_ueb': 'OVERSIKT',
'sec_grund': 'GRUNNLEGGENDE',
'sec_arb': 'ARBEIDE',
'sec_adm': 'TEAM OG DATA',
'sec_land': 'DITT LAND',
'MERKE': 'HUSK',
'TIPP': 'TIPS',
'ACHTUNG': 'OBS',
# Titelseite
'c_title': 'Alt arbeidet ditt<br>på ett sted',
'c_sub': 'Brukerveiledning for David’s APP',
'c_intro': 'For selgere, handelsfolk og tjenesteytere som vil ha kontroll på arbeidet selv, uten sekretær: kunder, avtaler, oppdrag, fakturaer og e-post på ett sted, på PC og mobil. Gratis, uten abonnement, og dataene dine blir hos deg.',
'c_ver': 'Versjon {v} · Per {d}',
'c_note': 'Alle navn, adresser og beløp i denne veiledningen er oppdiktet. Skjermbildene viser det tyske grensesnittet.',
'c_shots': '',
# Seite 2
'p2_t': 'Appen i korte trekk',
'p2_l': 'Ta imot en forespørsel, avtale tid, registrere arbeidet, skrive fakturaen, svare på e-post: alt på samme sted og med noen få trykk, også uten internett.',
'p2_flow': [('Kunde','Hvem?'),
            ('Oppdrag','Hva gjelder det?'),
            ('Servicebesøk','Arbeidet hos kunden eller på verkstedet'),
            ('Faktura','Fakturere og få betalt')],
'p2_rel': 'En kunde kan ha mange oppdrag. Et oppdrag kan ha flere servicebesøk, men bare én faktura.',
'p2_pc': 'På PC-en',
'p2_pc_li': ['[[Neu erfassen]] øverst til venstre: alt nytt begynner her.',
             'Til venstre menyen: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{E-Mail}}, {{Rechnungen}} og mer.',
             'Øverst søket: navn, telefon, adresse, oppdrag, apparat eller dato. Det finner også funksjoner i appen og steder i denne veiledningen.',
             '[(Jetzt sperren)] nederst til venstre når du går fra.'],
'p2_hy': 'På mobilen',
'p2_hy_li': ['Nederst linjen: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{Mehr}}.',
             'Øverst til høyre [[+]] for «{{Neu erfassen}}», ved siden av konvolutten for e-post.'],
'p2_merke': 'Ikke noe abonnement, ingen konto hos en leverandør, ingen lagreknapp: appen lagrer hver registrering straks på enheten din.',
'p2_cap': 'Startsiden «{{Heute}}» på PC-en',
'toc': [('GRUNNLEGGENDE',[(2,'Appen i korte trekk'),
         (3,'Første start: sett opp appen'),
         (4,'Firmaets koder'),
         (5,'Firma, enheter og ansatte'),
         (6,'Logge inn, låse og startsiden')]),
        ('ARBEIDE',[(7,'Ny registrering og kunder'),
         (8,'Oppdraget'),
         (9,'Servicebesøket'),
         (10,'Arbeidsinnsats og faktura'),
         (11,'E-post hos kunden'),
         (12,'Regnskap')]),
        ('TEAM OG DATA',[(13,'Team, sikkerhetskopi og sikkerhet'),
         (14,'Begreper i korte trekk')]),
        ('DITT LAND',[(15,'Hva appen gjør i ditt land')])],
# Seite 3
'p3_t': 'Første start: sett opp appen',
'p3_l': 'Ved første start er appen tom. På noen minutter er den klar for firmaet ditt: navn, passord, ferdig. Det finnes ingen fabrikkoder og ingen konto hos en leverandør.',
'p3_cap': ['Tom enhet', 'Oppsett'],
'p3_steps': ['Åpne appen. På en tom enhet vises «{{Gerät einrichten}}».',
             'Trykk på [[Neu anfangen]]. Det gjelder også om du jobber alene.',
             'Skriv inn for- og etternavn og to ganger et passord: minst 8 tegn, én stor bokstav og ett spesialtegn.',
             '[[Weiter]]. Appen viser din personlige **gjenopprettingskode**. Skriv den ned eller skriv den ut, deretter [(Ist gesichert)].',
             'Ferdig: på «{{Heute}}» leder tre trinn deg videre: legg inn firmaet, kunder, første faktura eller første oppdrag. Denne enheten er **Enhet 1**, hovedenheten din. Det som fortsatt mangler, står deretter i listen «{{Noch einrichten}}».'],
'p3_achtung': 'Uten passord og gjenopprettingskode kommer ingen lenger til dataene. Det finnes ingen bakdør, heller ikke for dem som lager appen.',
'p3_tipp': 'Til et **eksisterende** firma kommer du via «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» eller «{{Neuer Mitarbeiter}}».',
'p3_h1': 'Hva er gjenopprettingskoden til?',
'p3_t1': 'Hver person har sin egen kode. Med den setter du et nytt passord hvis du glemmer det, og åpner sikkerhetskopien din på en ny enhet. En ny kode lager du når som helst under {{Einstellungen › Mein Profil}}.',
'p3_h2': 'Appen lagrer alt kryptert',
'p3_t2': 'Dataene ligger kryptert på enheten din. Uten innlogging kan de ikke leses. Det trengs verken konto hos en leverandør eller server.',
# Seite 4
'p4_t': 'Firmaets koder',
'p4_l': 'Jobber du alene, holder gjenopprettingskoden din. For et team lager du én gang to koder: for nødsituasjoner, nye ansatte og sikkerhetskopier.',
'p4_cap': ['Melding øverst på siden', 'Skrive ned kodene'],
'p4_th': ['KODE', 'TIL HVA'],
'p4_rows': [('**Hovednøkkel**<br>20 tegn','Nødsituasjon: sette nytt passord («{{Notfall mit Generalschlüssel}}») og spesialfunksjoner.'),
            ('**Gjenopprettingsnøkkel**<br>16 sifre','Åpner sikkerhetskopier og redningsfilen. Henter alt tilbake på en ny enhet.')],
'p4_steps': ['Øverst vises «{{Noch keine eigenen Codes}}». Trykk på [(Jetzt erzeugen)].',
             'Skriv ned begge kodene **for hånd på papir**, sammen med kjennetegn og dato.',
             '[[Notiert, weiter]], skriv deretter begge kodene av fra papiret som kontroll og trykk på [[Codes ändern]].'],
'p4_merke': 'Kodene vises bare denne ene gangen. Appen lagrer dem ikke i klartekst. Nye koder finnes senere under {{Admin › Codes}}; da trengs de nåværende.',
'p4_achtung': 'Oppbevar papiret trygt, for eksempel i en safe. Ta aldri bilde av det, og send det aldri på e-post eller chat.',
# Seite 5
'p5_t': 'Firma, enheter og ansatte',
'p5_l': 'I begynnelsen legger du inn firmaet ditt. Flere enheter og ansatte kommer til når du trenger dem.',
'p5_cap': ['{{Admin › Bilanz & Firma › Firma}}', 'Redigere opplysningene'],
'p5_h': 'Firmaet ditt',
'p5_p': 'Under **{{Admin › Bilanz & Firma › Firma}}** [(Bearbeiten)]: firmanavn, adresse, telefon, mva-sats og mva-nummer. Navn og adresse står øverst på alle skjemaer, fakturaer og brev. Raskere: [(Alte Rechnung einlesen)], appen henter navn, adresse og IBAN.',
'p5_li': ['**QR-faktura**: skriv inn firmaets IBAN eller QR-IBAN (kontoer i Sveits og Liechtenstein). Da får hver faktura en betalingsdel med QR-kode.',
          '**Betale på nett**: betalingslenke (f.eks. Stripe eller PayPal) og kryptoadresse rett under IBAN. Fakturaen viser en QR-kode for hver.',
          '**Logo og farger**: under {{Admin › Grafische Elemente}}. Logoen vises øverst på dokumentene.',
          '**Priser**: timepriser, reise per sted og faste priser under {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Nye priser og satser gjelder bare for nytt. Ferdige fakturaer blir som de er.',
'p5_h2': 'Nye ansatte',
'p5_steps': ['På hovedenheten: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. Appen lager en invitasjon (fil Einladung_….txt eller QR-kode).',
             'På den nye enheten: innloggingssiden › [(Neuer Mitarbeiter)] › last inn eller ta bilde av invitasjonen.',
             'Personen velger passordet selv. Hva vedkommende får se og redigere, bestemmer du under {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Synkronisere flere enheter',
'p5_p3': 'Hver enhet har alle dataene. For at alle skal ha samme stand, synkroniserer enhetene: med QR-kode fra enhet til enhet, med fil eller automatisk via en egen server ({{Admin › Abgleich & Geräte}}).',
'p5_tipp': 'Enhet 1 er hovedenheten. Der samles sikkerhetskopier og godkjenninger. La den stå på kontoret. Endrer to enheter samme oppdrag samtidig, beholdes begge endringene.',
# Seite 6
'p6_t': 'Logge inn, låse og startsiden',
'p6_l': 'Tre ting trenger du hver dag: logge inn, låse og startsiden «{{Heute}}».',
'p6_cap': ['Logge inn', 'Startsiden «{{Heute}}»'],
'p6_h1': 'Logge inn',
'p6_steps': ['Velg innloggingsnavn (den som satte opp appen, heter «Admin») og skriv inn passordet.',
             '[[Anmelden]]: du havner på «{{Heute}}».',
             'Glemt passordet? Med gjenopprettingskoden setter du selv et nytt.'],
'p6_h2': 'Låse',
'p6_p2': '[(Jetzt sperren)] lukker appen straks (PC: nederst til venstre, mobil: under «{{Mehr}}»). Uten bruk låser den seg selv etter noen minutter. Etterpå holder det med fingeravtrykk (Android) eller en kort PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Lagring og hjelp',
'p6_p3': 'Det finnes ingen lagreknapp. Appen lagrer hver registrering straks, også uten internett. Det lille **?** ved tekster forklarer kort hva som menes. ⋯ øverst til høyre åpner flere funksjoner.',
'p6_h4': 'Startsiden «{{Heute}}»',
'p6_li': ['**Søk**: kunde, telefon, adresse, oppdrag, apparat eller dato. Det finner også funksjoner i appen og steder i denne veiledningen.',
          '**Område**: {{Alle}}, {{Laden}}, {{Service}} eller {{Büro}}.',
          '**{{Läuft gerade}}**: påbegynte servicebesøk. Trykk for å jobbe videre.',
          '**{{Heute}}, {{Morgen}}**: avtalene dine. **{{Im Büro erledigen}}**: forespørsler, bestillinger, fakturaer.'],
'p6_achtung': 'Passordet ditt er bare ditt. Gi det aldri videre.',
# Seite 7
'p7_t': 'Ny registrering og kunder',
'p7_l': 'Alt nytt begynner med «{{Neu erfassen}}» (på mobilen [[+]]). Deretter spør appen etter kunden.',
'p7_cap': ['{{Neu erfassen}}', 'Kundekortet'],
'p7_th': ['HVA GJELDER DET?', 'VEI'],
'p7_rows': [('Arbeid hos kunden eller på verkstedet, nå eller med avtalt tid','{{Servicegang}}'),
            ('Ta imot forespørsel, salg, bestilling eller et apparat til reparasjon','{{Laden}}'),
            ('Bare skrive en faktura, uten oppdrag','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Notere noe raskt, senere et oppdrag','{{Kalendereintrag}}'),
            ('Kunden vil vite omtrent hva det koster','{{Erste Übersicht}}'),
            ('Det finnes allerede et oppdragsark (papir eller skann)','{{Aus Foto}} eller {{Aus Datei}}')],
'p7_h': 'Søke etter og legge inn kunder',
'p7_steps': ['Søk først: navn, telefon, adresse eller kundenr.',
             'Funnet? Trykk på den. Kundekortet viser kontakt, e-post og oppdrag.',
             'Ikke funnet? [(Kunde erfassen)]: navn, firma eller telefonnummer holder til å begynne med. [(Adresse einfügen)] fyller ut feltene fra en kopiert melding, [(Visitenkarte)] fra et bilde.'],
'p7_p': 'På kundekortet: [[Neuer Auftrag für diesen Kunden]]. Dokumentspråket gjelder for skjemaer, fakturaer og e-post til denne kunden. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Søk først, legg inn etterpå. Endringer i kundedata gjelder straks for alle kundens oppdrag.',
# Seite 8
'p8_t': 'Oppdraget',
'p8_l': 'Oppdraget holder alt sammen: kunde, apparater, avtaler, dokumenter, e-post og faktura.',
'p8_cap': 'Et oppdrag på PC-en',
'p8_li': ['**Statuslinjen øverst**: type · avregning · status, f.eks. «{{Serviceeinsatz}} · {{Abr. offen}} · {{Läuft}}».',
          '[[Start]] begynner servicebesøket og starter klokken.',
          '⋯ åpner {{Abrechnung}}, status og {{Administrativ/Docs}} (notater, dokumenter, arkiv).',
          '**Faner**: {{Übersicht}}, {{Termine}}, {{Geräte}}, {{Verlauf}}. «{{Geräte}}» er den ene listen for kundens apparater, bestilte varer og materiell.',
          '**{{Nächster Schritt}}**: appen sier hva som står for tur.'],
'p8_h1': 'Statusen',
'p8_p1': '{{Offen}} › {{Geplant}} › {{Läuft}} › {{Abgeschlossen}} › {{Rechnung verschickt}} › {{Bezahlt}}. Statusen følger servicebesøkene og fakturaen av seg selv.',
'p8_h2': 'Avregningen',
'p8_p2': 'Én gang per oppdrag, senest før avslutning: hvem betaler? Faktura, garanti, forlenget garanti eller kulanse. Ved faktura: kostnadsoverslag ja eller nei.',
'p8_tipp': 'Avsluttet for tidlig? Trykk på statusen i statuslinjen og velg «{{Wieder öffnen}}». Alle data blir værende.',
# Seite 9
'p9_t': 'Servicebesøket',
'p9_l': 'Servicebesøket er skjemaet for arbeidet. Du går gjennom det del for del; appen lagrer fortløpende.',
'p9_cap': 'Del 1 av 11',
'p9_li': ['Øverst delen, f.eks. «1 / 11 {{Kunde und Termin}}». Trykk for å se alle delene.',
          'Stolpen viser hvor mye som er gjort. Pilen fører til neste del.',
          'Gjelder ikke en del? Trykk på «{{entfällt}}». På skjemaet står det da «{{entfällt}}».',
          'Heller som på papir? [(Stattdessen mit dem Formular)]. Det registrerte blir værende.'],
'p9_th': ['SKJEMA', 'HVOR', 'SPESIELT'],
'p9_rows': [('{{Service-Auftrag}}','hos kunden','på én side: arbeid, tid, materiell, signatur. «{{Ausführlich}}» viser alle deler.'),
            ('Servicerapport','hos kunden','utførlig: feil, nettverk, resultat'),
            ('{{Werkstattrapport}}','på verkstedet','mottak og tilbakelevering; tid føres i etterkant i stedet for klokke'),
            ('{{Installation und Übergabe}}','hos kunden','anlegg, apparater, tilkoblinger, nettverk, hjemmeautomasjon, overlevering')],
'p9_h': 'Signatur og avslutning',
'p9_steps': ['Stopp klokken (delen «{{Zeit}}» eller øverst til høyre).',
             'Delen «{{Unterschrift}}»: vis skjemaet i fullskjerm, kunden signerer med fingeren.',
             '[[Servicegang abschliessen]]. Skjemaet lagres som PDF under {{Administrativ/Docs}}.'],
'p9_tipp': 'Kan ikke kunden signere? «{{Ohne Unterschrift fortfahren}}». Det noteres på skjemaet.',
'p9_merke': 'Du trenger ikke fylle ut alt på én gang. Å avbryte er ikke noe problem: dataene er lagret.',
# Seite 10
'p10_t': 'Arbeidsinnsats og faktura',
'p10_l': 'Fra det registrerte arbeidet blir fakturaen til med noen få trykk, med logoen din og på kundens språk.',
'p10_cap': '{{Mehr}} › {{Rechnungen}}',
'p10_h1': 'Arbeidsinnsats og kostnader',
'p10_li': ['I oppdraget [(Zum Aufwand)]: forarbeid, etterarbeid og totalt, i timer og penger.',
           'Velg timepris, reise med tid og sted, deretter materiell, priser og flere kostnadsposter.'],
'p10_h2': 'Fakturaen',
'p10_steps': ['Oppdraget avsluttet? {{Abrechnung}} › kontroller fakturaen. Utkastet følger oppdraget til PDF-en er laget.',
              'Send den på e-post som PDF eller noter hvordan den ble sendt. Med en tilkoblet e-postkonto går den ut direkte. I Sveits og Liechtenstein får den med lagret IBAN en QR-betalingsdel.',
              'Betaling kommet: [[Als bezahlt markieren]]. Forfalt: velg 1. eller 2. purring og send på nytt.'],
'p10_direkt': 'Uten oppdrag: [[+]] › {{Rechnung schreiben}} › kunde › poster › PDF.',
'p10_h3': 'Siden «{{Rechnungen}}»',
'p10_p3': 'Under {{Mehr}} › {{Rechnungen}} ser du hvilke fakturaer som skal sendes, hvor betaling mangler og hva som sist ble betalt.',
'p10_h4': 'Betalinger og skatt',
'p10_p4': 'Under {{Admin › Rechnungswesen}} leser du inn bankfilen (camt.053 eller camt.054). Appen knytter betalingene til fakturaene via referansen. Omsetning og mva står under {{Admin › Bilanz & Firma}}.',
'p10_merke': 'På kundedokumenter står alltid firmaets navn, aldri navnet til en ansatt.',
# Seite 11: E-Mail
'pm_t': 'E-post hos kunden',
'pm_l': 'E-postene dine kommer inn i appen og havner hos riktig kunde og oppdrag. Svare, bekrefte avtaler eller sende fakturaer går med noen få trykk.',
'pm_cap': ['Innboksen', 'En e-post med kunde'],
'pm_steps': ['Konvolutten øverst åpner «{{E-Mail}}». Første gang skriver du inn adresse, navn og passord, deretter [[Anmelden und prüfen]].',
             'Appen henter nye e-poster ved oppstart og deretter hvert 5. minutt. Tallet på konvolutten viser hvor mange som er nye.',
             'Ny e-post med blyanten nederst til høyre. Maler fyller inn hilsen, avtale og signatur på kundens språk.'],
'pm_merke': 'Appen for Android, Windows og Mac logger inn direkte hos leverandøren (IMAP eller POP3, pluss SMTP). I nettleseren og på iPhone skjer det via en egen server. Gmail og Microsoft er bevisst ikke med; for dem finnes [(Mit Mail-App senden)].',
'pm_h1': 'Kunde og oppdrag',
'pm_p1': 'Appen knytter selv: til kunden via adressen, til oppdraget når noen svarer på e-posten din eller oppdragsnummeret står i emnet. Ellers trykker du på [(Zuordnen)] i e-posten. [(Als Auftrag übernehmen)] gjør en forespørsel straks om til et oppdrag.',
'pm_h2': 'Søk',
'pm_p2': 'Søket øverst til høyre finner e-post etter navn, firma, kundenr. eller oppdragsnummer. Under vises passende kunder og oppdrag: et trykk viser all e-posten deres, [(Alle zuordnen)] knytter resten straks.',
'pm_tipp': 'Hver e-post vises også hos kunden og i oppdragets historikk, sammen med de sendte. Slik ser du med ett blikk hva som er avtalt.',
'pm_h3': 'Fakturaer og masseutsendelser',
'pm_p3': 'Fakturaer, purringer og kostnadsoverslag går med PDF rett fra oppdraget; en kopi ligger under «{{Gesendet}}». En masseutsendelse når mange kunder samtidig som blindkopi, direkte via kontoen din eller med e-postappen. Reklame bare til kunder som har samtykket. Hvis du vil, sender appen påminnelser om avtaler selv: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Regnskap',
'bu_l': 'Appen foreslår posteringene, du bekrefter dem. Balanse og resultatregnskap blir til underveis.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Sett opp én gang under {{Admin › Bilanz & Firma › Bilanz}}. Et eget nøkkelord beskytter bøkene dine.',
             'Under «{{Vorschläge}}» ligger fakturaer, betalinger og utlegg klare. Kontroller, deretter [[Ausgewählte buchen]].',
             'Faktura eller kvittering: [(Beleg fotografieren)] eller [(Datei wählen)]. Appen leser dem selv, uten internett, også kassalapper på papir. Kontroller kort og bokfør. Underveis: [(Beleg)] under **+**, ta bilde og legg bort, bokfør senere.',
             'Velg bankens kontoutskrift (camt.053) som fil: Appen kjenner igjen betalinger fra kunder og til leverandører.'],
'bu_merke': 'Bare det du bekrefter, blir bokført. Endres en faktura senere, foreslår appen rettelsen.',
'bu_h1': 'Kvitteringer og leverandører',
'bu_p1': 'Kvitteringen ligger kryptert ved posteringen. Ubetalte leverandørfakturaer står i en liste med forfallsdato; kontantrabatt regner appen med. Kommer en faktura på e-post: trykk der på [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'Kassalapper og papirfakturaer leser appen uten KI. En KI hjelper i tillegg med håndskrift og vanskelige bilder: på din egen datamaskin (Ollama) eller hos en leverandør med din nøkkel; da går bildet dit.',
'bu_h3': 'For regnskapsføreren',
'bu_p3': 'Under «{{Abschluss und Archiv}}» ligger alt klart: posteringer for Banana, Abacus eller bexio, journal, balanse og kvitteringene som filer.',
'bu_tipp': 'Ikke mva-pliktig: Velg i innstillingene for forslagene at appen ikke skiller ut mva.',
# Seite 13
'p11_t': 'Team, sikkerhetskopi og sikkerhet',
'p11_l': 'Jobber du sammen med andre, ser hver person bare det som hører til arbeidet sitt. Dataene dine sikrer du med ett klikk.',
'p11_cap': 'Firma og innstillinger',
'p11_th': ['HVA', 'ADMIN', 'ANSATT', 'LÆRLING'],
'p11_rows': [('Se og redigere {{Heute}}, {{Kalender}}, {{Kunden}} og {{Aufträge}}',1,1,1),
             ('Ny registrering, fylle ut servicebesøk, hente signatur',1,1,1),
             ('Egen timeføring og egne utlegg',1,1,1),
             ('Skrive e-post, sende fakturaer, purre',1,1,0),
             ('Fastsette priser og mva, avstemme betalinger, balanse',1,0,0),
             ('Brukere, firma, sikkerhetskopi, arkiv, sletting, logg',1,0,0)],
'p11_h1': 'Sikkerhetskopi',
'p11_p1': '{{Admin › Daten & Archiv}} › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). På en ny enhet henter denne filen og gjenopprettingskoden din alt tilbake, med firmaets koder gjenopprettingsnøkkelen. Sletter systemet dataene fordi minnet er nesten fullt, henter appen dem tilbake fra den andre kopien sin på enheten. Sikkerhetskopien trengs likevel.',
'p11_h2': 'Ny versjon',
'p11_p2': '{{Einstellungen › App-Version}}. Bare versjoner som er signert med utgiverens nøkkel, kan installeres. Deretter fordeler synkroniseringen versjonen til alle enheter. Der viser [(App für andere Geräte)] nedlastingene for Android, Windows og Mac.',
'p11_h3': 'Sikkerhetsark',
'p11_p3': 'Under {{Admin › Daten & Archiv}} lager appen et fortrolig ark med alle spesialfunksjoner for innlogging, synkronisering og nødsituasjoner. Skriv det ut og legg det sammen med kodene.',
'p11_merke': 'Når du går fra, trykk på «{{Jetzt sperren}}». Passord og koder gir du aldri videre.',
# Seite 14
'p12_t': 'Begreper i korte trekk',
'p12_l': 'Appens viktigste begreper, etter tema.',
'p12_rows': [('Oppdrag','Alt om én henvendelse fra en kunde, med nummer, servicebesøk, dokumenter, e-post og én faktura.'),
             ('Servicebesøk','Ett oppdrag ute med skjema, tid og signatur.'),
             ('Gjøremål','Tilbakeringing, støtte eller reklamasjon med frist.'),
             ('Arbeidsinnsats','Tid, materiell og kostnader i et oppdrag.'),
             ('Første oversikt','Uforpliktende kostnadsanslag uten oppdrag.'),
             ('Kostnadsoverslag','Prisen på forhånd og skriftlig.'),
             ('Kulanse','Frivillig gratis, uten garanti. Krever en grunn og hvem som godkjente.'),
             ('Forlenget garanti','Ekstra garanti utover den lovfestede tiden.'),
             ('Masseutsendelse','Én e-post til mange kunder samtidig, som blindkopi.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Besøkende på nettstedet ditt velger en ledig time; du bekrefter den i appen.'),
             ('Synkronisering','Enhetene utveksler endringene sine: via QR-kode, fil eller server.'),
             ('Enhet 1','Hovedenheten, der appen først ble satt opp.'),
             ('Gjenopprettingskode','Personlig: for et glemt passord og for sikkerhetskopien din.'),
             ('Hovednøkkel','Firmaets kode for nødsituasjoner og spesialfunksjoner.'),
             ('Gjenopprettingsnøkkel','Firmaets kode for sikkerhetskopier og redningsfilen.')],
# Seite 15: Land
'pl_t': 'Hva appen gjør i ditt land',
'pl_l': 'Velg firmaets land under {{Admin › Sprache & Währung}}. Da passer purringer, juridiske merknader og mva-satser. I alle land: flere mva-satser per faktura, mva-oppgave, e-faktura (UBL, Peppol), innlesing av bankfiler.',
'pl_th': ['LAND', 'I APPEN'],
'pl_rows': [('Norge','Mva 25 / 15 / 12 / 0 %. E-faktura mellom bedrifter via Peppol (EHF) fra 1.1.2027 når mottakeren står i ELMA-registeret; mottak blir påbudt fra 2030. Send appens UBL-fil (Peppol BIS) via et Peppol-aksesspunkt. Kasse: sertifisert kassasystem; appen er ikke et kassasystem.'),
            ('Andre land','Dokumenter på norsk eller på kundens språk, fritt innstillbare skattesatser, purringer med nøytral juridisk merknad.')],
'pl_box': 'Appen regner og dokumenterer, men rapporterer ingenting til myndighetene og er ikke et sertifisert kassasystem. Skattespørsmål avklarer du med regnskapsføreren.',
'pl_h': 'Klar i seks steg',
'pl_steps': ['Hent appen på **github.com/Seededshee/servicemappe**: for Android, Windows og Mac eller som fil til nettleseren.',
             'Oppsett: velg navn og passord, skriv ned gjenopprettingskoden.',
             'Legg inn firmaet: navn, adresse, organisasjonsnummer, bankopplysninger og logo.',
             'Velg land, språk og valuta under {{Admin › Sprache & Währung}}.',
             'Koble til e-postkontoen: konvolutten øverst.',
             'Legg inn den første kunden og sett i gang.'],
'p12_b1h': 'FRI PROGRAMVARE',
'p12_b1': 'David’s APP er fri programvare og allemannseie (Unlicense). Du kan bruke, tilpasse og dele den gratis. Den leveres uten garanti.',
'p12_b2h': 'DINE DATA',
'p12_b2': 'Dataene blir på enhetene dine. Appen trenger ingen konto hos en leverandør. En egen server til synkronisering er mulig, men ikke nødvendig.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Uten IBAN** (i utlandet): skriv bank og kontonummer i samme felt; teksten står slik på fakturaen. Linjen under firmanavnet skriver du også selv.']
L['pl_l']=L['pl_l']+' Mangler landet ditt, velger du «{{Anderes Land}}» og legger inn avgiftssats og valuta selv. Appen skriver beløp slik det er vanlig i landet (1,234.50 eller 1.234,50); den runder av til 5 rappen bare i sveitsiske franc.'
L['p10_p4']=L['p10_p4']+' Betaler en kunde etter en purring også purregebyr og forsinkelsesrente, kjenner appen likevel igjen betalingen.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Flytting**: flytter firmaet eller bytter land og valuta, setter du en virkningsdato under {{Admin › Bilanz & Firma › Umzug}}. Tidligere oppdrag beregnes og skrives ut som før.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Arbeid og materiell står på én faktura; separat fakturering stiller du inn under «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' En betalt faktura endres ikke lenger: det som kommer til senere, står som «{{Noch nicht verrechnet}}» og legges med ett trykk på en andre faktura.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' To oppdrag, én faktura: i oppdraget [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Filen til serveren lager appen selv: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Deretter viser hver linje sin egen valuta; under {{Admin › Bilanz & Firma › Umsatz & Steuern}} velger du mal.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Smådeler får fast pris under {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} viser øverst det som ikke stemmer: forfalte fakturaer, avsluttet arbeid uten faktura, penger fra banken uten faktura. Under står de løpende tallene og kvartalene, også som PDF. På fakturaer rundes bare totalen ned.'

# 2.41.1 Inhalt
L['p11_h4']='Regler i teamet'
L['p11_p4']='Det medarbeidere fører inn for hånd i tiden, gjelder først når admin har godkjent det; det som stemples, gjelder med en gang. Utlegg føres inn i inneværende måned. Under {{Frühere Stände}} henter admin tilbake produktlisten fra en av de siste 14 dagene; faller en lagerbeholdning under 5, melder appen at det bør bestilles flere.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('forarbeid, etterarbeid','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} og {{Partner}} står hver for seg; hver oppføring kan ha flere e-postadresser.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: velg bransjen din under {{Einstellungen}} › {{Das braucht die Firma}}. Servicebesøket spør da om det som passer, i et bilverksted for eksempel registreringsnummer og kilometerstand, og har egne maler for Funn og {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: under {{Einstellungen}} kan du ha opptil 5 firmaer. Hvert har sitt eget minne og egne brukere.']
L['bu_p3']=L['bu_p3']+' Under {{Admin › Rechnungswesen}} › {{Ausgaben}} fører du enkeltutgifter og faste utgifter. {{Auswertung}} viser gevinsten, {{Kontrolle}} de neste ukene.'
_r=('{{Lohn und Personalangaben}}','Lønn, personopplysninger og avtaler ligger kryptert hos medarbeideren; bare den som kjenner nøkkelordet til balansen, ser dem.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Nye koder finnes senere under {{Admin › Codes}}; den nåværende hovednøkkelen og passordet ditt er nok.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Den åpnes med admin-kontoen din; ansatte ser ingenting av den.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Lønn, personopplysninger og kontrakter ligger kryptert hos den ansatte; bare admin ser dem.'),('{{Nummern}}','Under {{Admin › Firma › Nummern}} bestemmer du for hver type hva som står foran og bak nummeret.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='I et nytt firma er noe låst til bransje, firmaopplysninger og priser er fylt ut. Et trykk fører til riktig sted. Under {{Admin › Firma › Das braucht die Firma}} slår du av det du ikke trenger; ingenting slettes.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Under {{Einstellungen}} velger hver enkelt {{Hell}}, {{Dunkel}}, {{Regenbogen}} eller {{Wie Gerät}}, og en farge. Eget bilde bak innloggingen går hvis admin tillater det.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Den gjelder i 2 timer.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Logg inn med startpassordet.'
L['p5_steps'].insert(2,'Appen åpnes etter den første synkroniseringen: via serveren eller med en annen enhet.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Sperr enhet**: Appen lukkes der, og bare admin kan åpne den. Andre firmaer på enheten forblir åpne.<br>**Skjul firmaet der**: Der kan det ikke lenger velges på innloggingssiden. Den som kjenner navnet, åpner det med «Mer › Åpne et annet firma».<br>Det gjelder så snart enheten synkroniserer neste gang.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'nb',['Ferdig. Med plusstegnet øverst til høyre legger du inn oppdrag, kunder og fakturaer.', 'Som låst fil med eget passord', 'Oppbevar denne filen og passordet hver for seg. Den som har begge, kommer til alle data.', 'Eller avslutt først og fyll ut faktureringen senere.', 'Tilknyttet oppdrag med alt i, egen fakturering', 'Velg poster, egne tekster, eget nummer', 'På skjemaet står det en strek', 'Bare admin endrer katalogen. Forslaget ditt går dit.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'nb',['Tell pengene i kassen. Appen sier om det stemmer.', 'Alle saldoer på én side: bankkontoer, kasse, kort.', 'Legg inn saldoen én gang for hver konto. Etterpå regner appen videre.', 'Trenger egen server, på grunn av dagskursen', 'Hver betaling med kurs, og beholdningen 31.12.', 'Hver dag lagres av seg selv. Deretter endres bare det admin bekrefter.', 'Til en reparasjon hører et kostnadsoverslag.', 'Signaturen gjelder også for dagene da kunden ikke var til stede.', 'Vises uthevet ved signaturen og på rapporten. Tomt betyr: ingen setning.', 'Kan vises ved signaturen. De er også vedlagt hver rapport.', 'Eller avslutt først og fyll ut faktureringen senere.', 'Språk og valuta', 'Firma', 'Alle trykker på filen og velger David’s APP.', 'Den som har endret noe, sender også én gang.', 'Alle enheter synkroniserer av seg selv, uten egen server. Det trengs bare en e-postkasse, helst en som bare brukes til dette.', 'Ekstratimer teller først når admin har godkjent dem.', 'Det er nok å legge den inn én gang. Disse dagene har alle fri.'])

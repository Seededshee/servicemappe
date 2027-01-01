L = {
'lang': 'it',
'doc_title': 'David’s APP – Guida all’app',
'hdr': 'DAVID’S APP · GUIDA',
'foot': 'David’s APP · Guida all’app · Versione {v} · Stato {d}',
'date': '26 dicembre 2026',
'sec_ueb': 'PANORAMICA',
'sec_grund': 'BASI',
'sec_arb': 'LAVORO',
'sec_adm': 'TEAM E DATI',
'sec_land': 'IL TUO PAESE',
'MERKE': 'DA RICORDARE',
'TIPP': 'CONSIGLIO',
'ACHTUNG': 'ATTENZIONE',
# Titelseite
'c_title': 'Il tuo lavoro<br>in un posto',
'c_sub': 'Guida alla David’s APP',
'c_intro': 'Per venditori, commercianti e prestatori di servizi che vogliono gestire da sé il proprio lavoro, senza segreteria: clienti, appuntamenti, ordini, fatture ed e-mail in un unico posto, su PC e telefono. Gratis, senza abbonamento, e i tuoi dati restano a te.',
'c_ver': 'Versione {v} · Stato {d}',
'c_note': 'Tutti i nomi, indirizzi e importi di questa guida sono inventati. Le immagini mostrano l’interfaccia in tedesco.',
# Seite 2
'p2_t': 'L’app in sintesi',
'p2_l': 'Accogliere una richiesta, fissare un appuntamento, registrare il lavoro, scrivere la fattura, rispondere alle e-mail: tutto nello stesso posto e in pochi tocchi, anche senza internet.',
'p2_flow': [('Cliente','Chi?'),
            ('Ordine','Di cosa si tratta?'),
            ('Intervento','Il lavoro dal cliente o in laboratorio'),
            ('Fattura','Fatturare ed essere pagati')],
'p2_rel': 'Un cliente può avere molti ordini. Un ordine può avere più interventi, ma una sola fattura.',
'p2_pc': 'Sul PC',
'p2_pc_li': ['[[Neu erfassen]] in alto a sinistra: tutto ciò che è nuovo inizia qui.',
             'A sinistra il menu: Oggi, Calendario, Ordini, Clienti, E-mail, Fatture e altro.',
             'In alto la ricerca: nome, telefono, indirizzo, ordine, apparecchio o data. Trova anche le funzioni dell\'app e punti di questa guida.',
             '[(Jetzt sperren)] in basso a sinistra quando ti allontani.'],
'p2_hy': 'Sul telefono',
'p2_hy_li': ['In basso la barra: Oggi, Calendario, Ordini, Clienti, Altro.',
             'In alto a destra [[+]] per «{{Neu erfassen}}», accanto la busta per l’e-mail.'],
'p2_merke': 'Nessun abbonamento, nessun account presso un fornitore, nessun tasto Salva: l’app salva subito ogni inserimento sul tuo dispositivo.',
'p2_cap': 'La pagina iniziale «Oggi» sul PC',
'toc': [('BASI',[(2,'L’app in sintesi'),
         (3,'Primo avvio: configurare l’app'),
         (4,'I codici della tua ditta'),
         (5,'Ditta, dispositivi e collaboratori'),
         (6,'Accedere, bloccare e la pagina iniziale')]),
        ('LAVORARE',[(7,'Nuova registrazione e clienti'),
         (8,'L’ordine'),
         (9,'L’intervento'),
         (10,'Costi e fattura'),
         (11,'E-mail con il cliente'),
         (12,'Contabilità')]),
        ('TEAM E DATI',[(13,'Team, backup e sicurezza'),
         (14,'Termini in breve')]),
        ('IL TUO PAESE',[(15,'Cosa fa l’app nel tuo paese')])],
# Seite 3
'p3_t': 'Primo avvio: configurare l’app',
'p3_l': 'Al primo avvio l’app è vuota. In pochi minuti è pronta per la tua ditta: nome, password, fatto. Non ci sono codici di fabbrica né account presso un fornitore.',
'p3_cap': ['Dispositivo vuoto', 'Configurazione'],
'p3_steps': ['Apri l’app. Su un dispositivo vuoto appare «{{Gerät einrichten}}».',
             'Tocca [[Neu anfangen]]. Vale anche se lavori da solo.',
             'Inserisci nome e cognome e due volte una password: almeno 8 caratteri, una maiuscola e un carattere speciale.',
             '[[Weiter]]. L’app mostra il tuo **codice di ripristino** personale. Annotalo o stampalo, poi [(Ist gesichert)].',
             'Fatto: su «{{Heute}}» tre passi ti guidano: inserire la ditta, i clienti, la prima fattura o il primo ordine. Questo dispositivo è il **Dispositivo 1**, il tuo dispositivo principale. Ciò che manca appare poi nell\'elenco «{{Noch einrichten}}».'],
'p3_achtung': 'Senza password e senza codice di ripristino nessuno può più accedere ai dati. Non c’è una porta di servizio, nemmeno per gli sviluppatori dell’app.',
'p3_tipp': 'In una ditta **esistente** entri con «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» o «{{Neuer Mitarbeiter}}».',
'p3_h1': 'A cosa serve il codice di ripristino?',
'p3_t1': 'Ogni persona ha il proprio codice. Con esso reimposti una password dimenticata e apri il tuo backup su un nuovo dispositivo. Puoi creare un nuovo codice in qualsiasi momento in {{Einstellungen › Mein Profil}}.',
'p3_h2': 'L’app salva tutto in forma cifrata',
'p3_t2': 'I dati sono salvati cifrati sul tuo dispositivo. Senza accesso non si possono leggere. Non servono account presso un fornitore né server.',
# Seite 4
'p4_t': 'I codici della tua ditta',
'p4_l': 'Se lavori da solo basta il tuo codice di ripristino. Per un team generi una volta due codici: per emergenze, nuovi collaboratori e backup.',
'p4_cap': ['Avviso in alto nella pagina', 'Annotare i codici'],
'p4_th': ['CODICE', 'A COSA SERVE'],
'p4_rows': [('**Chiave generale**<br>20 caratteri','Emergenza: impostare una nuova password («{{Notfall mit Generalschlüssel}}») e funzioni speciali.'),
            ('**Chiave di ripristino**<br>16 cifre','Apre i backup e il file di salvataggio. Riporta tutto su un nuovo dispositivo.')],
'p4_steps': ['In alto appare «Ancora nessun codice proprio». Tocca [(Jetzt erzeugen)].',
             'Annota entrambi i codici **a mano su carta**, insieme all’identificativo e alla data.',
             '[[Notiert, weiter]], poi digita di nuovo i due codici dal foglio per controllo e tocca [[Codes ändern]].'],
'p4_merke': 'I codici appaiono solo questa volta. L’app non li salva in chiaro. Nuovi codici si ottengono più tardi in Admin › Codici; servono quelli attuali.',
'p4_achtung': 'Conserva il foglio al sicuro, p. es. in cassaforte. Non fotografarlo mai, non inviarlo mai per e-mail o chat.',
# Seite 5
'p5_t': 'Ditta, dispositivi e collaboratori',
'p5_l': 'All’inizio inserisci la tua ditta. Altri dispositivi e collaboratori si aggiungono quando ti servono.',
'p5_cap': ['Admin › Bilancio e ditta › Ditta', 'Modificare i dati'],
'p5_h': 'La tua ditta',
'p5_p': 'In **Admin › Bilancio e ditta › Ditta** [(Bearbeiten)]: nome della ditta, indirizzo, telefono, aliquota IVA e numero IVA. Nome e indirizzo compaiono in alto su tutti i moduli, le fatture e le lettere. Più veloce: [(Alte Rechnung einlesen)], l\'app riprende nome, indirizzo e IBAN.',
'p5_li': ['**QR-fattura**: inserisci l’IBAN o il QR-IBAN della ditta (conti in Svizzera e nel Liechtenstein). Ogni fattura avrà poi una sezione di pagamento con codice QR.',
          '**Pagare online**: link di pagamento (p. es. Stripe o PayPal) e indirizzo cripto subito sotto l’IBAN. La fattura mostra un codice QR per ciascuno.',
          '**Logo e colori**: in {{Admin › Grafische Elemente}}. Il logo appare in alto sui documenti.',
          '**Prezzi**: tariffe orarie, trasferta per località e forfait in {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Nuovi prezzi e aliquote valgono solo per le novità. Le fatture concluse restano come sono.',
'p5_h2': 'Nuovi collaboratori',
'p5_steps': ['Sul dispositivo principale: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. L’app crea un invito (file Einladung_….txt o codice QR).',
             'Sul nuovo dispositivo: pagina di accesso › [(Neuer Mitarbeiter)] › caricare o fotografare l’invito.',
             'La persona sceglie da sé la propria password. Cosa può vedere e modificare lo stabilisci in {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Sincronizzare più dispositivi',
'p5_p3': 'Ogni dispositivo contiene tutti i dati. Perché tutti abbiano lo stesso stato, i dispositivi si sincronizzano: con codice QR da dispositivo a dispositivo, con un file o automaticamente tramite un proprio server (Admin › Sincronizzazione e dispositivi).',
'p5_tipp': 'Il dispositivo 1 è quello principale. Su di esso confluiscono backup e approvazioni. Lascialo in ufficio. Se due dispositivi modificano lo stesso ordine contemporaneamente, restano entrambe le modifiche.',
# Seite 6
'p6_t': 'Accedere, bloccare e la pagina iniziale',
'p6_l': 'Ogni giorno ti servono tre cose: accedere, bloccare e la pagina iniziale «Oggi».',
'p6_cap': ['Accedi', 'La pagina iniziale «Oggi»'],
'p6_h1': 'Accedere',
'p6_steps': ['Scegli il nome di accesso (chi ha configurato l’app si chiama «Admin») e inserisci la password.',
             '[[Anmelden]]: arrivi su «{{Heute}}».',
             'Password dimenticata? Con il tuo codice di ripristino ne imposti una nuova da solo.'],
'p6_h2': 'Bloccare',
'p6_p2': '[(Jetzt sperren)] chiude subito l’app (PC: in basso a sinistra, telefono: sotto «Altro»). Senza utilizzo si blocca da sola dopo alcuni minuti. Poi basta l\'impronta digitale (Android) o un breve PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Salvataggio e aiuto',
'p6_p3': 'Non c’è un pulsante Salva. L’app salva ogni inserimento subito, anche senza internet. Il piccolo **?** accanto ai testi spiega brevemente cosa si intende. ⋯ in alto a destra apre altre funzioni.',
'p6_h4': 'La pagina iniziale «Oggi»',
'p6_li': ['**Ricerca**: cliente, telefono, indirizzo, ordine, apparecchio o data. Trova anche le funzioni dell\'app e punti di questa guida.',
          '**Settore**: Tutti, Negozio, Assistenza o Ufficio.',
          '**In corso ora**: interventi iniziati. Toccali per continuare a lavorare.',
          '**Oggi, Domani**: i tuoi appuntamenti. **Da sbrigare in ufficio**: richieste, ordinazioni, fatture.'],
'p6_achtung': 'La tua password appartiene solo a te. Non darla mai a nessuno.',
# Seite 7
'p7_t': 'Nuovo e clienti',
'p7_l': 'Tutto ciò che è nuovo inizia con «Nuovo» (sul telefono [[+]]). Poi l’app chiede il cliente.',
'p7_cap': ['Nuovo', 'La scheda cliente'],
'p7_th': ['COSA SUCCEDE?', 'PERCORSO'],
'p7_rows': [('Lavoro presso il cliente o in laboratorio, subito o con appuntamento','Intervento'),
            ('Accettare una richiesta, una vendita, un’ordinazione o un apparecchio da riparare','Negozio'),
            ('Scrivere solo una fattura, senza ordine','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Annotare qualcosa al volo, più tardi un ordine','Voce di calendario'),
            ('Il cliente vuole sapere più o meno quanto costa','Prima panoramica'),
            ('Esiste già un foglio d’ordine (carta o scansione)','Da foto o Da file')],
'p7_h': 'Cercare e creare clienti',
'p7_steps': ['Prima cerca: nome, telefono, indirizzo o n. cliente.',
             'Trovato? Toccalo. La scheda cliente mostra contatti, e-mail e ordini.',
             'Non trovato? [(Kunde erfassen)]: per iniziare bastano nome, ditta o numero di telefono. [(Adresse einfügen)] compila i campi da un messaggio copiato, [(Visitenkarte)] da una foto.'],
'p7_p': 'Sulla scheda cliente: [[Neuer Auftrag für diesen Kunden]]. La lingua dei documenti vale per moduli, fatture ed e-mail di questo cliente. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Prima cercare, poi creare. Le modifiche ai dati del cliente valgono subito per tutti i suoi ordini.',
# Seite 8
'p8_t': 'L’ordine',
'p8_l': 'L’ordine tiene insieme tutto: cliente, apparecchi, appuntamenti, documenti, e-mail e fattura.',
'p8_cap': 'Un ordine sul PC',
'p8_li': ['**Barra di stato in alto**: tipo · fatturazione · stato, p. es. «Intervento di assistenza · Fatt. aperta · In corso».',
          '[[Start]] inizia l’intervento e avvia il cronometro.',
          '⋯ apre fatturazione, stato e Amministrativo/Docs (note, documenti, archivio).',
          '**Schede**: Panoramica, Appuntamenti, Apparecchi, Cronologia. «Apparecchi» è l’unica lista per apparecchi del cliente, merce ordinata e materiale.',
          '**Prossimo passo**: l’app ti dice cosa viene dopo.'],
'p8_h1': 'Lo stato',
'p8_p1': 'Aperto › Pianificato › In corso › Concluso › Fattura inviata › Pagato. Lo stato segue da solo gli interventi e la fattura.',
'p8_h2': 'La fatturazione',
'p8_p2': 'Una volta per ordine, al più tardi prima della chiusura: chi paga? Fattura, garanzia, estensione di garanzia o cortesia. Con fattura: preventivo sì o no.',
'p8_tipp': 'Chiuso troppo presto? Nella barra di stato tocca lo stato e scegli «Riapri». Tutti i dati restano.',
# Seite 9
'p9_t': 'L’intervento',
'p9_l': 'L’intervento è il modulo per il lavoro. Lo percorri sezione per sezione; l’app salva continuamente.',
'p9_cap': 'Sezione 1 di 11',
'p9_li': ['In alto la sezione, p. es. «1 / 11 Cliente e appuntamento». Toccandola vedi tutte le sezioni.',
          'La barra mostra quanto è già fatto. La freccia porta alla sezione successiva.',
          'Una sezione non è pertinente? Tocca «non pertinente». Sul modulo comparirà così.',
          'Preferisci come su carta? [(Stattdessen mit dem Formular)]. Quanto inserito resta.'],
'p9_th': ['MODULO', 'DOVE', 'PARTICOLARITÀ'],
'p9_rows': [('Ordine di assistenza','presso il cliente','su una pagina: lavori, tempo, materiale, firma. «{{Ausführlich}}» mostra tutte le sezioni.'),
            ('Rapporto di assistenza','presso il cliente','dettagliato: guasto, rete, risultato'),
            ('Rapporto di laboratorio','in laboratorio','accettazione e riconsegna; tempo inserito dopo invece del cronometro'),
            ('Installazione e consegna','presso il cliente','impianto, apparecchi, collegamenti, rete, domotica, consegna')],
'p9_h': 'Firma e chiusura',
'p9_steps': ['Ferma il cronometro (sezione «Tempo» o in alto a destra).',
             'Sezione «Firma»: mostra il modulo a schermo intero, il cliente firma con il dito.',
             '[[Servicegang abschliessen]]. Il modulo viene archiviato come PDF in Amministrativo/Docs.'],
'p9_tipp': 'Il cliente non può firmare? «Continua senza firma». Viene annotato sul modulo.',
'p9_merke': 'Non devi compilare tutto in una volta. Interrompere non è un problema: i dati sono salvati.',
# Seite 10
'p10_t': 'Costi e fattura',
'p10_l': 'Dal lavoro registrato nasce in pochi tocchi la fattura, con il tuo logo e nella lingua del cliente.',
'p10_cap': 'Altro › Fatture',
'p10_h1': 'Costi e spese',
'p10_li': ['Nell’ordine [(Zum Aufwand)]: lavoro preliminare, lavoro successivo e totale, in ore e denaro.',
           'Scegli la tariffa oraria, la trasferta con tempo e luogo, poi materiale, prezzi e altre voci di costo.'],
'p10_h2': 'La fattura',
'p10_steps': ['Ordine concluso? Fatturazione › controllare la fattura. La bozza segue l’ordine finché non viene creato il PDF.',
              'Inviarla per e-mail con PDF o annotare l’invio. Con un account e-mail collegato parte direttamente. In Svizzera e nel Liechtenstein, con l’IBAN registrato, ha una sezione di pagamento QR.',
              'Pagamento arrivato: [[Als bezahlt markieren]]. Scaduta: scegli il 1° o 2° sollecito e invia di nuovo.'],
'p10_direkt': 'Senza ordine: [[+]] › {{Rechnung schreiben}} › cliente › posizioni › PDF.',
'p10_h3': 'La pagina «Fatture»',
'p10_p3': 'In Altro › Fatture vedi quali fatture vanno ancora inviate, dove manca il pagamento e cosa è stato pagato da ultimo.',
'p10_h4': 'Pagamenti e imposte',
'p10_p4': 'In {{Admin › Rechnungswesen}} importi il file della banca (camt.053 o camt.054). L’app abbina i pagamenti alle fatture tramite il riferimento. Fatturato e IVA sono in {{Admin › Bilanz & Firma}}.',
'p10_merke': 'Sui documenti per i clienti c’è sempre il nome della tua ditta, mai il nome di un collaboratore.',
# Seite 11: E-Mail
'pm_t': 'E-mail con il cliente',
'pm_l': 'Le tue e-mail arrivano nell’app e finiscono presso il cliente e l’ordine giusti. Rispondere, confermare appuntamenti o inviare fatture richiede pochi tocchi.',
'pm_cap': ['La posta in arrivo', 'Una e-mail con cliente'],
'pm_steps': ['La busta in alto apre «{{E-Mail}}». La prima volta inserisci indirizzo, nome e password, poi [[Anmelden und prüfen]].',
             'L’app scarica le nuove e-mail all’avvio e poi ogni 5 minuti. Il numero sulla busta mostra quante sono nuove.',
             'Nuova e-mail con la penna in basso a destra. I modelli inseriscono saluto, appuntamento e firma, nella lingua del cliente.'],
'pm_merke': 'L’app per Android, Windows e Mac accede direttamente al fornitore (IMAP o POP3, più SMTP). Nel browser e su iPhone ciò avviene tramite un proprio server. Gmail e Microsoft non sono integrati di proposito; per loro c’è [(Mit Mail-App senden)].',
'pm_h1': 'Cliente e ordine',
'pm_p1': 'L’app abbina da sé: al cliente tramite il suo indirizzo, all’ordine quando qualcuno risponde alla tua e-mail o il numero d’ordine è nell’oggetto. Altrimenti tocca [(Zuordnen)] nell’e-mail. [(Als Auftrag übernehmen)] trasforma subito una richiesta in un ordine.',
'pm_h2': 'Cercare',
'pm_p2': 'La ricerca in alto a destra trova le e-mail per nome, ditta, n. cliente o numero d’ordine. Sotto compaiono clienti e ordini corrispondenti: toccandoli vedi tutte le loro e-mail, [(Alle zuordnen)] abbina subito le altre.',
'pm_tipp': 'Ogni e-mail compare anche presso il cliente e nella cronologia dell’ordine, insieme a quelle inviate. Così vedi a colpo d’occhio cosa è stato concordato.',
'pm_h3': 'Fatture e circolari',
'pm_p3': 'Fatture, solleciti e preventivi partono con PDF direttamente dall’ordine; una copia resta in «{{Gesendet}}». Una circolare raggiunge molti clienti insieme in copia nascosta, direttamente dal tuo account o con l’app di posta. Pubblicità solo ai clienti che hanno dato il consenso. Se vuoi, l’app invia da sola i promemoria degli appuntamenti: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Contabilità',
'bu_l': 'L’app propone le registrazioni, tu le confermi. Così bilancio e conto economico nascono strada facendo.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Configura una volta in {{Admin › Bilanz & Firma › Bilanz}}. Una parola chiave tua protegge i tuoi libri.',
             'In «{{Vorschläge}}» fatture, pagamenti e spese sono pronti. Controlla, poi [[Ausgewählte buchen]].',
             'Fattura o ricevuta: [(Beleg fotografieren)] o [(Datei wählen)]. L’app le legge da sola, senza internet, anche gli scontrini di carta. Controlla brevemente, poi registra. In viaggio: [(Beleg)] sotto **+**, fotografare e archiviare, registrare più tardi.',
             'Scegli l’estratto conto della banca (camt.053) come file: l’app riconosce i pagamenti dei clienti e ai fornitori.'],
'bu_merke': 'Viene registrato solo ciò che confermi. Se una fattura cambia più tardi, l’app propone la correzione.',
'bu_h1': 'Ricevute e fornitori',
'bu_p1': 'La ricevuta resta cifrata insieme alla registrazione. Le fatture fornitori aperte sono in un elenco con la scadenza; l’app calcola anche lo sconto. Se una fattura arriva per e-mail, tocca lì [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'L’app legge scontrini e fatture di carta senza IA. Un’IA aiuta inoltre con la scrittura a mano e le foto difficili: sul tuo computer (Ollama) o presso un fornitore con la tua chiave; in tal caso l’immagine va a quel fornitore.',
'bu_h3': 'Per il fiduciario',
'bu_p3': 'In «{{Abschluss und Archiv}}» è tutto pronto: registrazioni per Banana, Abacus o bexio, giornale, bilancio e le ricevute come file.',
'bu_tipp': 'Senza obbligo IVA: nelle impostazioni delle proposte scegli che l’app non separi l’IVA.',
# Seite 13
'p11_t': 'Team, backup e sicurezza',
'p11_l': 'Se lavori con altri, ogni persona vede solo ciò che serve al suo lavoro. I tuoi dati li salvi con un clic.',
'p11_cap': 'Ditta e impostazioni',
'p11_th': ['COSA', 'ADMIN', 'COLLABORATORE', 'APPRENDISTA'],
'p11_rows': [('Vedere e modificare Oggi, Calendario, Clienti e Ordini',1,1,1),
             ('Nuovo, compilare interventi, raccogliere firme',1,1,1),
             ('Propria registrazione ore e proprie spese',1,1,1),
             ('Scrivere e-mail, inviare fatture, sollecitare',1,1,0),
             ('Fissare prezzi e IVA, abbinare pagamenti, bilancio',1,0,0),
             ('Utenti, ditta, backup, archivio, cancellazione, protocollo',1,0,0)],
'p11_h1': 'Backup',
'p11_p1': 'Admin › Dati e archivio › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). Su un nuovo dispositivo questo file e il tuo codice di ripristino riportano tutto; con i codici della ditta serve la chiave di ripristino. Se il sistema cancella i dati perché la memoria è quasi piena, l’app li recupera dalla sua seconda copia sul dispositivo. Il backup resta necessario.',
'p11_h2': 'Nuova versione',
'p11_p2': 'Impostazioni › Versione dell’app. Si possono installare solo versioni firmate con la chiave dell’editore. Poi la sincronizzazione distribuisce la versione a tutti i dispositivi. Lì [(App für andere Geräte)] mostra i download per Android, Windows e Mac.',
'p11_h3': 'Promemoria di sicurezza',
'p11_p3': 'In Admin › Dati e archivio l’app crea un promemoria confidenziale con tutte le funzioni speciali per accesso, sincronizzazione ed emergenza. Stampalo e conservalo con i codici.',
'p11_merke': 'Quando ti allontani, tocca «{{Jetzt sperren}}». Password e codici non si danno mai a nessuno.',
# Seite 14
'p12_t': 'Parole in breve',
'p12_l': 'I termini più importanti dell’app, per tema.',
'p12_rows': [('Ordine','Tutto su una richiesta di un cliente, con numero, interventi, documenti, e-mail e una fattura.'),
             ('Intervento','Un lavoro con modulo, tempo e firma.'),
             ('Pendenza','Richiamata, supporto o reclamo con scadenza.'),
             ('Costi','Tempo, materiale e costi di un ordine.'),
             ('Prima panoramica','Stima dei costi senza impegno, senza ordine.'),
             ('Preventivo','Il prezzo in anticipo e per iscritto.'),
             ('Cortesia','Gratis per scelta, senza garanzia. Servono un motivo e chi l’ha approvata.'),
             ('Estensione di garanzia','Garanzia aggiuntiva oltre la durata legale.'),
             ('Circolare','Una e-mail a molti clienti insieme, in copia nascosta.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','I visitatori del tuo sito scelgono un orario libero; tu lo confermi nell’app.'),
             ('Sincronizzazione','I dispositivi si scambiano le modifiche: con codice QR, file o server.'),
             ('Dispositivo 1','Il dispositivo principale, su cui l’app è stata configurata per prima.'),
             ('Codice di ripristino','Personale: per una password dimenticata e per il tuo backup.'),
             ('Chiave generale','Codice della ditta per emergenze e funzioni speciali.'),
             ('Chiave di ripristino','Codice della ditta per backup e file di salvataggio.')],
# Seite 15: Land
'pl_t': 'Cosa fa l’app nel tuo paese',
'pl_l': 'Imposta il paese della tua ditta in {{Admin › Sprache & Währung}}. Solleciti, avvisi legali e aliquote IVA si adattano. In tutti i paesi: più aliquote IVA per fattura, rendiconto IVA, fattura elettronica (UBL, Peppol), lettura dei file bancari.',
'pl_th': ['PAESE', 'NELL’APP'],
'pl_rows': [('Italia','IVA 22 / 10 / 5 / 4 %. FatturaPA (XML) con verifica, per aliquota IVA, Natura, bollo virtuale e regime forfettario; legge le ricevute dello SdI e i file .p7m. Caricamento manuale nel portale «Fatture e Corrispettivi». Cassa: serve un RT; l’app non lo è.'),
            ('Svizzera, Liechtenstein','QR-fattura con sezione di pagamento, IVA 8,1 / 2,6 / 3,8 %, in Svizzera il rendiconto IVA come file per il portale fiscale, solleciti secondo il diritto svizzero. Documenti anche in tedesco, francese e inglese.'),
            ('Altri paesi','Documenti in italiano o nella lingua del cliente, aliquote liberamente impostabili, solleciti con avviso legale neutro.')],
'pl_box': 'L’app calcola e documenta, ma non trasmette nulla alle autorità e non è una cassa certificata. Le questioni fiscali vanno chiarite con il fiduciario o il commercialista.',
'pl_h': 'Pronti in sei passi',
'pl_steps': ['Scarica l’app da **github.com/Seededshee/servicemappe**: per Android, Windows e Mac o come file per il browser.',
             'Configura: scegli nome e password, annota il codice di ripristino.',
             'Inserisci la ditta: nome, indirizzo, numero IVA, coordinate bancarie e logo.',
             'Scegli paese, lingua e valuta in {{Admin › Sprache & Währung}}.',
             'Collega il tuo account e-mail: la busta in alto.',
             'Registra il primo cliente e parti.'],
'p12_b1h': 'SOFTWARE LIBERO',
'p12_b1': 'La David’s APP è software libero e di pubblico dominio (Unlicense). Puoi usarla, adattarla e distribuirla gratuitamente. È fornita senza garanzia.',
'p12_b2h': 'I TUOI DATI',
'p12_b2': 'I dati restano sui tuoi dispositivi. L’app non richiede un account presso un fornitore. Un proprio server per la sincronizzazione è possibile, ma non necessario.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Senza IBAN** (all’estero): nello stesso campo scrivi banca e numero di conto; il testo compare così sulla fattura. Anche la riga sotto il nome dell’azienda la scrivi tu.']
L['pl_l']=L['pl_l']+' Se il tuo paese manca, scegli «{{Anderes Land}}» e inserisci tu aliquota e valuta. L’app scrive gli importi come si usa nel paese (1,234.50 oppure 1.234,50); arrotonda a 5 centesimi solo in franchi svizzeri.'
L['p10_p4']=L['p10_p4']+' Se dopo un sollecito il cliente paga anche le spese di sollecito e l’interesse di mora, l’app riconosce comunque il pagamento.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Trasloco**: se la ditta trasloca o cambia paese e valuta, imposta una data di decorrenza in {{Admin › Bilanz & Firma › Umzug}}. Gli ordini precedenti continuano a essere calcolati e stampati come prima.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Lavoro e materiale stanno su un’unica fattura; la fatturazione separata si imposta sotto «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' Una fattura pagata non cambia più: ciò che si aggiunge dopo compare come «{{Noch nicht verrechnet}}» e con un tocco passa su una seconda fattura.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Due ordini, una sola fattura: nell’ordine, [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Il file per il server lo crea l’app stessa: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Poi ogni riga mostra la propria valuta; sotto {{Admin › Bilanz & Firma › Umsatz & Steuern}} scegli il modello.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'La minuteria riceve un prezzo fisso sotto {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} mostra in cima ciò che non torna: fatture scadute, lavori conclusi senza fattura, denaro dalla banca senza fattura. Sotto trovi le cifre correnti e i trimestri, anche in PDF. Sulle fatture viene arrotondato per difetto solo il totale.'

# 2.41.1 Inhalt
L['p11_h4']='Regole nel team'
L['p11_p4']="Ciò che i collaboratori inseriscono a mano per l'orario vale solo dopo l'approvazione dell'admin; ciò che si timbra vale subito. Le spese vanno inserite nel mese in corso. Sotto {{Frühere Stände}} l'admin recupera l'elenco dei prodotti di uno degli ultimi 14 giorni; se una giacenza scende sotto i 5 pezzi, l'app avvisa di riordinare."

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('lavoro preliminare, lavoro successivo','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} e {{Partner}} sono separati; ogni voce può avere più indirizzi e-mail.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: scegli il tuo settore in {{Einstellungen}} › {{Das braucht die Firma}}. L’intervento chiede poi ciò che serve, in un’officina per esempio targa e chilometraggio, e offre modelli propri per Diagnosi e {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: in {{Einstellungen}} gestisci fino a 5 ditte. Ognuna ha la propria memoria e i propri utenti.']
L['bu_p3']=L['bu_p3']+' In {{Admin › Rechnungswesen}} › {{Ausgaben}} inserisci le spese uniche e ricorrenti. {{Auswertung}} mostra l’utile, {{Kontrolle}} le prossime settimane.'
_r=('{{Lohn und Personalangaben}}','Salario, dati personali e contratti sono cifrati presso il collaboratore; li vede solo chi conosce la parola chiave del bilancio.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Nuovi codici si ottengono più tardi in {{Admin › Codes}}; bastano la chiave generale attuale e la tua password.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Si apre con il tuo account admin; i collaboratori non ne vedono nulla.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Salario, dati personali e contratti sono cifrati presso il collaboratore; li vede solo l’admin.'),('{{Nummern}}','In {{Admin › Firma › Nummern}} stabilisci per ogni tipo che cosa sta prima e dopo il numero.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='In una ditta nuova alcune cose restano bloccate finché non sono inseriti settore, dati della ditta e prezzi. Un tocco porta al punto giusto. In {{Admin › Firma › Das braucht die Firma}} disattivi ciò che non ti serve; non viene cancellato nulla.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='In {{Einstellungen}} ognuno sceglie {{Hell}}, {{Dunkel}}, {{Regenbogen}} o {{Wie Gerät}}, più un colore. Un’immagine propria dietro l’accesso è possibile se l’admin lo consente.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Vale 2 ore.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Accedi con la password iniziale.'
L['p5_steps'].insert(2,'L’app si apre dopo la prima sincronizzazione: tramite il server o con un altro dispositivo.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']="{{Admin › Abgleich & Geräte › Geräte}}<br>**Blocca dispositivo**: L'app lì si chiude e può aprirla solo l'admin. Le altre ditte sul dispositivo restano aperte.<br>**Nascondi lì la ditta**: Lì non si può più scegliere nella pagina di accesso. Chi conosce il suo nome la apre con «Altro › Apri un'altra ditta».<br>Vale appena il dispositivo si sincronizza la prossima volta."

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'it',['Fatto. Con il più in alto a destra inserisci ordini, clienti e fatture.', 'Come file protetto con una password propria', 'Conserva questo file e la sua password in posti separati. Chi ha entrambi accede a tutti i dati.', 'Oppure concludi prima e compila la fatturazione più tardi.', 'Ordine collegato con tutto dentro, fatturazione propria', 'Scegliere le voci, testi propri, numero proprio', 'Sul modulo compare un trattino', "Solo l'admin modifica il catalogo. La tua proposta va a lui."])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'it',["Conta il denaro in cassa. L'app ti dice se corrisponde.", 'Tutti i saldi su una pagina: conti bancari, cassa, carta.', "Inserisci una volta il saldo di ogni conto. Poi l'app continua a calcolare.", 'Serve il proprio server, per il cambio del giorno', 'Ogni pagamento con il cambio, e la giacenza al 31.12.', "Ogni giorno viene archiviato da solo. Poi cambia solo ciò che l'admin conferma.", 'Per la riparazione serve un preventivo.', 'La firma vale anche per i giorni in cui il cliente non era sul posto.', 'È evidenziata accanto alla firma e sul rapporto. Vuoto significa: nessuna frase.', 'Visibili al momento della firma. Sono anche allegate a ogni rapporto.', 'Oppure concludi prima e compila la fatturazione più tardi.', 'Lingua e valuta', 'Ditta', 'Tutti toccano il file e scelgono David’s APP.', 'Chi ha modificato qualcosa invia anche una volta.', 'Tutti gli apparecchi si sincronizzano da soli, senza un server proprio. Basta una casella e-mail, meglio se usata solo per questo.', "Le ore extra contano solo quando l'admin le ha approvate.", 'Basta inserirlo una volta. In questi giorni tutti sono liberi.'])

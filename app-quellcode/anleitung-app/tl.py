L = {
'lang': 'tl',
'doc_title': 'David’s APP – Gabay sa app',
'hdr': 'DAVID’S APP · GABAY',
'foot': 'David’s APP · Gabay sa app · Bersyon {v} · Hanggang {d}',
'date': 'Disyembre 26, 2026',
'sec_ueb': 'BUOD',
'sec_grund': 'MGA BATAYAN',
'sec_arb': 'PAGTATRABAHO',
'sec_adm': 'TEAM AT DATOS',
'sec_land': 'IYONG BANSA',
'MERKE': 'TANDAAN',
'TIPP': 'TIP',
'ACHTUNG': 'PANSIN',
# Titelseite
'c_title': 'Ang trabaho mo<br>sa iisang lugar',
'c_sub': 'Gabay sa David’s APP',
'c_intro': 'Para sa mga nagbebenta, negosyante at nagbibigay ng serbisyo na gustong hawakan mismo ang kanilang trabaho, kahit walang sekretarya: kustomer, appointment, order, invoice at email sa iisang lugar, sa PC at phone. Libre, walang subscription, at nasa iyo ang iyong datos.',
'c_ver': 'Bersyon {v} · Hanggang {d}',
'c_note': 'Kathang-isip lamang ang lahat ng pangalan, address at halaga sa gabay na ito. Ipinapakita ng mga screenshot ang German na interface.',
# Seite 2
'p2_t': 'Ang app sa isang tingin',
'p2_l': 'Tumanggap ng kahilingan, magtakda ng appointment, itala ang trabaho, gumawa ng invoice, sumagot sa email: lahat sa iisang lugar at sa ilang tap lang, kahit walang internet.',
'p2_flow': [('Kustomer','Sino?'),
            ('Order','Tungkol saan?'),
            ('Pagbisita','Ang trabaho sa kustomer o sa workshop'),
            ('Invoice','Maningil at mabayaran')],
'p2_rel': 'Isang kustomer, maraming order. Isang order, maraming pagbisita pero isang invoice.',
'p2_pc': 'Sa PC',
'p2_pc_li': ['[[Neu erfassen]] sa itaas na kaliwa: dito nagsisimula ang lahat ng bago.',
             'Menu sa kaliwa: Ngayon, Kalendaryo, Mga order, Mga kustomer, E-mail, Mga invoice at iba pa.',
             'Paghahanap sa itaas: pangalan, telepono, address, order, device o petsa. Nahahanap din nito ang mga function ng app at mga bahagi ng gabay na ito.',
             '[(Jetzt sperren)] sa ibabang kaliwa kapag aalis ka.'],
'p2_hy': 'Sa phone',
'p2_hy_li': ['Bar sa ibaba: Ngayon, Kalendaryo, Mga order, Mga kustomer, Higit pa.',
             '[[+]] sa itaas na kanan para sa «{{Neu erfassen}}», katabi ang sobre para sa email.'],
'p2_merke': 'Walang subscription, walang account sa provider, walang save button: agad na sine-save ng app ang bawat entry sa iyong device.',
'p2_cap': 'Ang start page na «Ngayon» sa PC',
'toc': [('MGA BATAYAN',[(2,'Ang app sa isang tingin'),
         (3,'Unang pagbukas: i-set up ang app'),
         (4,'Mga code ng iyong kompanya'),
         (5,'Kompanya, device at empleyado'),
         (6,'Pag-log in, pag-lock at start page')]),
        ('PAGTATRABAHO',[(7,'Bagong entry at mga kustomer'),
         (8,'Ang order'),
         (9,'Ang pagbisita'),
         (10,'Gastos sa trabaho at invoice'),
         (11,'Email sa kustomer'),
         (12,'Bookkeeping')]),
        ('TEAM AT DATOS',[(13,'Team, backup at seguridad'),
         (14,'Mga termino sa madaling salita')]),
        ('IYONG BANSA',[(15,'Ano ang kaya ng app sa iyong bansa')])],
# Seite 3
'p3_t': 'Unang pagbukas: i-set up ang app',
'p3_l': 'Sa unang pagbukas, walang laman ang app. Sa ilang minuto handa na ito para sa iyong kompanya: pangalan, password, tapos. Walang factory code at walang account sa provider.',
'p3_cap': ['Bakanteng device', 'Pag-set up'],
'p3_steps': ['Buksan ang app. Sa bakanteng device, lalabas ang «{{Gerät einrichten}}».',
             'I-tap ang [[Neu anfangen]]. Ganito rin kahit mag-isa kang nagtatrabaho.',
             'Ilagay ang pangalan at apelyido at ang password nang dalawang beses: hindi bababa sa 8 character, isang malaking titik at isang special character.',
             '[[Weiter]]. Ipapakita ng app ang iyong personal na **recovery code**. Isulat o i-print ito, saka [(Ist gesichert)].',
             'Tapos: sa «{{Heute}}» gagabayan ka ng tatlong hakbang: ilagay ang kompanya, mga customer, unang invoice o unang order. Ang device na ito ay **Device 1**, ang iyong pangunahing device. Ang mga kulang pa ay makikita pagkatapos sa listahang «{{Noch einrichten}}».'],
'p3_achtung': 'Kung walang password at recovery code, wala nang makakaabot sa datos. Walang lihim na daanan, kahit para sa mga gumawa ng app.',
'p3_tipp': 'Sa isang **umiiral** na kompanya, sumali gamit ang «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» o «{{Neuer Mitarbeiter}}».',
'p3_h1': 'Para saan ang recovery code?',
'p3_t1': 'May sariling code ang bawat tao. Ito ang gamit para magtakda ng bagong password kung nakalimutan at para buksan ang backup mo sa bagong device. Maaari kang gumawa ng bagong code anumang oras sa {{Einstellungen › Mein Profil}}.',
'p3_h2': 'Ine-encrypt ng app ang lahat',
'p3_t2': 'Naka-encrypt ang datos sa iyong device. Hindi ito mababasa nang hindi naka-log in. Hindi kailangan ng account sa provider o server.',
# Seite 4
'p4_t': 'Mga code ng iyong kompanya',
'p4_l': 'Kung mag-isa ka lang, sapat na ang recovery code mo. Para sa team, gagawa ka ng dalawang code nang isang beses: para sa emergency, bagong empleyado at backup.',
'p4_cap': ['Paalala sa itaas ng pahina', 'Pagsusulat ng mga code'],
'p4_th': ['CODE', 'PARA SAAN'],
'p4_rows': [('**Master key**<br>20 character','Emergency: magtakda ng bagong password («{{Notfall mit Generalschlüssel}}») at mga espesyal na function.'),
            ('**Recovery key**<br>16 digit','Binubuksan ang mga backup at ang rescue file. Ibinabalik ang lahat sa bagong device.')],
'p4_steps': ['Lumalabas sa itaas ang «Wala pang sariling code». I-tap ang [(Jetzt erzeugen)].',
             'Isulat ang dalawang code **sa papel gamit ang kamay**, kasama ang ID at petsa.',
             '[[Notiert, weiter]], pagkatapos i-type muli ang dalawang code mula sa papel bilang pagsusuri at i-tap ang [[Codes ändern]].'],
'p4_merke': 'Ngayon lamang ipapakita ang mga code. Hindi ito sine-save ng app bilang plain text. Makakakuha ng bagong code mamaya sa Admin › Codes; kailangan mo ang kasalukuyang mga code para doon.',
'p4_achtung': 'Itago nang ligtas ang papel, hal. sa safe. Huwag itong kunan ng larawan, huwag ipadala sa email o chat.',
# Seite 5
'p5_t': 'Kumpanya, device at empleyado',
'p5_l': 'Sa simula, ilalagay mo ang iyong kompanya. Idinadagdag ang ibang device at empleyado kapag kailangan mo.',
'p5_cap': ['Admin › Balance sheet at kumpanya › Kumpanya', 'Pag-edit ng detalye'],
'p5_h': 'Ang iyong kompanya',
'p5_p': 'Sa **Admin › Balance sheet at kumpanya › Kumpanya** [(Bearbeiten)]: pangalan ng kumpanya, address, telepono, VAT rate at VAT number. Lumalabas ang pangalan at address sa itaas ng lahat ng form, invoice at liham. Mas mabilis: [(Alte Rechnung einlesen)], kukunin ng app ang pangalan, address at IBAN.',
'p5_li': ['**QR-bill**: ilagay ang IBAN o QR-IBAN ng kompanya (mga account sa Switzerland at Liechtenstein). Magkakaroon ang bawat invoice ng payment part na may QR code.',
          '**Magbayad online**: payment link (hal. Stripe o PayPal) at crypto address sa ilalim mismo ng IBAN. May QR code ang invoice para sa bawat isa.',
          '**Logo at kulay**: sa {{Admin › Grafische Elemente}}. Lumalabas ang logo sa itaas ng mga dokumento.',
          '**Presyo**: oras na singil, biyahe ayon sa lugar at flat rate sa {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Para lamang sa mga bagong item ang bagong presyo at rate. Mananatili ang mga tapos nang invoice.',
'p5_h2': 'Bagong empleyado',
'p5_steps': ['Sa pangunahing device: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. Gumagawa ang app ng imbitasyon (file na Einladung_….txt o QR code).',
             'Sa bagong device: login page › [(Neuer Mitarbeiter)] › i-load o kunan ng litrato ang imbitasyon.',
             'Ang tao mismo ang pipili ng password. Ikaw ang magtatakda sa {{Admin › Mitarbeiter}} kung ano ang puwede niyang makita at baguhin.'],
'p5_h3': 'Pag-sync ng maraming device',
'p5_p3': 'Nasa bawat device ang lahat ng datos. Para pareho ang estado ng lahat, nagsi-sync ang mga device: gamit ang QR code mula device sa device, gamit ang file o awtomatiko sa sarili mong server (Admin › Sync at mga device).',
'p5_tipp': 'Ang Device 1 ang pangunahing device. Doon nagtitipon ang mga backup at pag-apruba. Itago ito sa opisina. Kung sabay na binago ng dalawang device ang iisang order, mananatili ang parehong pagbabago.',
# Seite 6
'p6_t': 'Login, pag-lock at ang start page',
'p6_l': 'Tatlong bagay ang kailangan mo araw-araw: login, pag-lock at ang start page na «Ngayon».',
'p6_cap': ['Login', 'Ang start page na «Ngayon»'],
'p6_h1': 'Login',
'p6_steps': ['Piliin ang login name (ang nag-set up ng app ay «Admin») at ilagay ang password.',
             '[[Anmelden]]: dadalhin ka sa «{{Heute}}».',
             'Nakalimutan ang password? Gamit ang recovery code, ikaw mismo ang magtatakda ng bago.'],
'p6_h2': 'Pag-lock',
'p6_p2': 'Agad na isinasara ng [(Jetzt sperren)] ang app (PC: kaliwang ibaba, phone: sa «Iba pa»). Kapag hindi ginagamit, kusa itong nala-lock pagkalipas ng ilang minuto. Pagkatapos niyan, sapat na ang fingerprint (Android) o maikling PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Pag-save at tulong',
'p6_p3': 'Walang save button. Agad na sine-save ng app ang bawat entry, kahit walang internet. Maikling ipinapaliwanag ng maliit na **?** sa tabi ng teksto kung ano ang ibig sabihin. Binubuksan ng ⋯ sa kanang itaas ang iba pang function.',
'p6_h4': 'Ang start page na «Ngayon»',
'p6_li': ['**Paghahanap**: kustomer, telepono, address, order, device o petsa. Nahahanap din nito ang mga function ng app at mga bahagi ng gabay na ito.',
          '**Bahagi**: Lahat, Tindahan, Serbisyo o Opisina.',
          '**Ginagawa**: mga pagbisitang nasimulan na. I-tap para ituloy.',
          '**Ngayon, Bukas**: ang iyong mga appointment. **Gagawin sa opisina**: kahilingan, order, invoice.'],
'p6_achtung': 'Sa iyo lamang ang iyong password. Huwag itong ibigay kailanman.',
# Seite 7
'p7_t': 'Bagong entry at mga kustomer',
'p7_l': 'Nagsisimula ang lahat ng bago sa «Bagong entry» (sa phone [[+]]). Pagkatapos, itatanong ng app ang kustomer.',
'p7_cap': ['Bagong entry', 'Ang card ng kustomer'],
'p7_th': ['ANO ANG KAILANGAN?', 'PARAAN'],
'p7_rows': [('Trabaho sa kustomer o sa workshop, ngayon o may appointment','Pagbisita'),
            ('Tumanggap ng kahilingan, benta, order o device para ayusin','Tindahan'),
            ('Gumawa lang ng invoice, walang order','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Mabilis na magtala, order mamaya','Entry sa kalendaryo'),
            ('Gusto ng kustomer ng tantiya ng gastos','Unang Buod'),
            ('May order sheet na (papel o scan)','Mula sa larawan o Mula sa file')],
'p7_h': 'Paghahanap at pagdagdag ng kustomer',
'p7_steps': ['Maghanap muna: pangalan, telepono, address o numero ng kustomer.',
             'Nahanap? I-tap ito. Ipinapakita ng customer card ang contact, mga email at order.',
             'Hindi nahanap? [(Kunde erfassen)]: sapat na ang pangalan, kompanya o numero ng telepono para magsimula. Pinupunan ng [(Adresse einfügen)] ang mga field mula sa kinopyang mensahe, at ng [(Visitenkarte)] mula sa litrato.'],
'p7_p': 'Sa customer card: [[Neuer Auftrag für diesen Kunden]]. Ang wika ng dokumento ay para sa mga form, invoice at email ng kustomer na ito. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Maghanap muna, saka magdagdag. Agad na nalalapat ang mga pagbabago sa datos ng kustomer sa lahat ng order niya.',
# Seite 8
'p8_t': 'Ang order',
'p8_l': 'Pinagsasama ng order ang lahat: kustomer, device, appointment, dokumento, email at invoice.',
'p8_cap': 'Isang order sa PC',
'p8_li': ['**Status bar sa itaas**: uri · singil · status, hal. «Serbisyo on-site · Bukas na singil · Tumatakbo».',
          'Sinisimulan ng [[Start]] ang pagbisita at ang orasan.',
          'Binubuksan ng ⋯ ang singil, status at Administratibo/Docs (tala, dokumento, archive).',
          '**Mga tab**: Buod, Appointment, Mga device, Kasaysayan. Ang «Mga device» ang iisang listahan para sa device ng kustomer, na-order na item at material.',
          '**Susunod na hakbang**: sasabihin ng app kung ano ang susunod.'],
'p8_h1': 'Ang status',
'p8_p1': 'Bukas › Nakaplano › Tumatakbo › Tapos › Naipadala ang invoice › Bayad na. Kusang sumusunod ang status sa mga pagbisita at sa invoice.',
'p8_h2': 'Singil',
'p8_p2': 'Isang beses kada order, hindi lalampas bago matapos: sino ang magbabayad? Invoice, warranty, extended warranty o goodwill. Para sa invoice: quotation oo o hindi.',
'p8_tipp': 'Natapos nang masyadong maaga? I-tap ang status sa status bar at piliin ang «Buksan muli». Mananatili ang lahat ng datos.',
# Seite 9
'p9_t': 'Ang pagbisita',
'p9_l': 'Ang pagbisita ang form para sa trabaho. Dadaanan mo ito bahagi-bahagi; tuloy-tuloy na nagse-save ang app.',
'p9_cap': 'Bahagi 1 ng 11',
'p9_li': ['Sa itaas ang bahagi, hal. «1 / 11 Kustomer at appointment». I-tap para makita ang lahat ng bahagi.',
          'Ipinapakita ng bar kung gaano na karami ang tapos. Dadalhin ka ng arrow sa susunod na bahagi.',
          'Hindi angkop ang isang bahagi? I-tap ang «n/a». Ipapakita ng form ang «n/a».',
          'Mas gusto ang parang papel? [(Stattdessen mit dem Formular)]. Mananatili ang nailagay mo.'],
'p9_th': ['FORM', 'SAAN', 'ESPESYAL'],
'p9_rows': [('Service order','sa kustomer','sa isang pahina: trabaho, oras, materyales, pirma. Ipinapakita ng «{{Ausführlich}}» ang lahat ng bahagi.'),
            ('Service report','sa kustomer','detalyado: sira, network, resulta'),
            ('Workshop report','sa workshop','pagtanggap at pagbabalik; ilagay ang oras pagkatapos sa halip na orasan'),
            ('Installation at pagbibigay','sa kustomer','system, device, koneksyon, network, home automation, pagbibigay')],
'p9_h': 'Pirma at pagtatapos',
'p9_steps': ['Itigil ang orasan (bahaging «Oras» o sa kanang itaas).',
             'Bahaging «Pirma»: ipakita ang form nang full screen, pipirma ang kustomer gamit ang daliri.',
             '[[Servicegang abschliessen]]. Ifa-file ang form bilang PDF sa Administratibo/Docs.'],
'p9_tipp': 'Hindi makapirma ang kustomer? «Magpatuloy nang walang pirma». Itatala ito sa form.',
'p9_merke': 'Hindi mo kailangang punan ang lahat nang sabay-sabay. Walang problema ang paghinto: naka-save ang datos.',
# Seite 10
'p10_t': 'Gastos sa trabaho at invoice',
'p10_l': 'Mula sa naitalang trabaho, nagiging invoice ito sa ilang tap, may iyong logo at sa wika ng kustomer.',
'p10_cap': 'Iba pa › Mga invoice',
'p10_h1': 'Gawain at gastos',
'p10_li': ['Sa order [(Zum Aufwand)]: paunang trabaho, kasunod na trabaho at kabuuan, sa oras at pera.',
           'Piliin ang oras na singil, ang biyahe na may oras at lugar, saka materyales, presyo at iba pang gastos.'],
'p10_h2': 'Ang invoice',
'p10_steps': ['Tapos na ang order? Pagsingil › suriin ang invoice. Sinusundan ng draft ang order hanggang magawa ang PDF.',
              'Ipadala sa email na may PDF o itala ang pagpapadala. Kung may nakakonektang email account, direkta itong ipinapadala. Sa Switzerland at Liechtenstein, may QR payment part ito kapag naka-save ang IBAN.',
              'Dumating ang bayad: [[Als bezahlt markieren]]. Lampas na: piliin ang ika-1 o ika-2 paalala at ipadala ulit.'],
'p10_direkt': 'Walang order: [[+]] › {{Rechnung schreiben}} › customer › mga item › PDF.',
'p10_h3': 'Ang pahinang «Mga invoice»',
'p10_p3': 'Sa Iba pa › Mga invoice, makikita mo kung aling invoice ang kailangan pang ipadala, alin ang hinihintay pa ang bayad at ano ang pinakahuling nabayaran.',
'p10_h4': 'Bayad at buwis',
'p10_p4': 'Sa {{Admin › Rechnungswesen}} ilo-load mo ang bank file (camt.053 o camt.054). Itinutugma ng app ang mga bayad sa mga invoice gamit ang reference. Nasa {{Admin › Bilanz & Firma}} ang kita at VAT.',
'p10_merke': 'Laging pangalan ng iyong kompanya ang nasa dokumento para sa kustomer, hindi kailanman pangalan ng empleyado.',
# Seite 11: E-Mail
'pm_t': 'Email sa kustomer',
'pm_l': 'Pumapasok sa app ang iyong mga email at napupunta sa tamang kustomer at order. Ilang tap lang ang pagsagot, pagkumpirma ng appointment o pagpapadala ng invoice.',
'pm_cap': ['Ang inbox', 'Email na may kustomer'],
'pm_steps': ['Binubuksan ng sobre sa itaas ang «{{E-Mail}}». Sa unang beses, ilagay ang address, pangalan at password, saka [[Anmelden und prüfen]].',
             'Kinukuha ng app ang bagong email sa pagbukas at pagkatapos bawat 5 minuto. Ipinapakita ng numero sa sobre kung ilan ang bago.',
             'Bagong email gamit ang lapis sa ibabang kanan. Inilalagay ng mga template ang bati, appointment at pirma, sa wika ng kustomer.'],
'pm_merke': 'Ang app para sa Android, Windows at Mac ay direktang kumokonekta sa provider (IMAP o POP3, kasama ang SMTP). Sa browser at sa iPhone, dumadaan ito sa sarili mong server. Sinadyang hindi kasama ang Gmail at Microsoft; para sa kanila may [(Mit Mail-App senden)].',
'pm_h1': 'Kustomer at order',
'pm_p1': 'Kusang itinutugma ng app: sa kustomer ayon sa kanyang address, sa order kapag may sumagot sa iyong email o nasa subject ang numero ng order. Kung hindi, i-tap ang [(Zuordnen)] sa email. Ginagawang order agad ng [(Als Auftrag übernehmen)] ang isang kahilingan.',
'pm_h2': 'Paghahanap',
'pm_p2': 'Hinahanap ng search sa itaas na kanan ang email ayon sa pangalan, kompanya, numero ng kustomer o order. Sa ilalim, ang mga tugmang kustomer at order: sa pag-tap, lahat ng kanilang email, at itinutugma agad ng [(Alle zuordnen)] ang iba.',
'pm_tipp': 'Makikita rin ang bawat email sa kustomer at sa history ng order, kasama ang mga naipadala. Kaya sa isang tingin, alam mo kung ano ang napagkasunduan.',
'pm_h3': 'Invoice at mass email',
'pm_p3': 'Ipinapadala ang mga invoice, paalala at quotation na may PDF direkta mula sa order; may kopya sa «{{Gesendet}}». Ang mass email ay umaabot sa maraming kustomer nang sabay bilang blind copy, direkta sa iyong account o sa mail app. Advertising lang sa mga kustomer na pumayag. Kung gusto mo, kusang nagpapadala ang app ng mga paalala ng appointment: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Bookkeeping',
'bu_l': 'Ang app ang nagmumungkahi ng mga entry, ikaw ang nagkukumpirma. Kusang nabubuo ang balance sheet at income statement.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['I-set up nang isang beses sa {{Admin › Bilanz & Firma › Bilanz}}. Pinoprotektahan ng sarili mong keyword ang iyong mga libro.',
             'Sa «{{Vorschläge}}» nakahanda ang mga invoice, bayad at gastos. Suriin, saka [[Ausgewählte buchen]].',
             'Invoice o resibo: [(Beleg fotografieren)] o [(Datei wählen)]. Kusang binabasa ng app ang mga ito kahit walang internet, pati mga papel na resibo. Suriin sandali, saka i-book. Habang nasa biyahe: [(Beleg)] sa ilalim ng **+**, kunan ng litrato at itabi, i-book sa ibang pagkakataon.',
             'Piliin ang bank statement (camt.053) bilang file: kinikilala ng app ang bayad ng mga customer at ang bayad sa mga supplier.'],
'bu_merke': 'Ang kinumpirma mo lang ang naitatala. Kapag nagbago ang invoice, imumungkahi ng app ang pagtatama.',
'bu_h1': 'Mga resibo at supplier',
'bu_p1': 'Nananatiling naka-encrypt ang resibo kasama ng entry. Nasa listahan ang mga hindi pa bayad na invoice ng supplier kasama ang due date; isinasama ng app ang diskuwento. Kung dumating ang invoice sa email, pindutin doon ang [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'Nababasa ng app ang mga resibo at papel na invoice nang walang AI. Tumutulong din ang AI sa sulat-kamay at mahihirap na litrato: sa sarili mong computer (Ollama) o sa isang provider gamit ang iyong key; doon mapupunta ang larawan.',
'bu_h3': 'Para sa accountant',
'bu_p3': 'Sa «{{Abschluss und Archiv}}» handa na ang lahat: mga entry para sa Banana, Abacus o bexio, journal, balance sheet at ang mga resibo bilang file.',
'bu_tipp': 'Hindi rehistrado sa VAT: sa settings ng mga mungkahi, piliing huwag ihiwalay ng app ang VAT.',
# Seite 13
'p11_t': 'Team, backup at seguridad',
'p11_l': 'Kung may kasama ka sa trabaho, makikita lang ng bawat isa ang angkop sa kanyang trabaho. Isang click lang ang pag-backup ng datos.',
'p11_cap': 'Kompanya at settings',
'p11_th': ['ANO', 'ADMIN', 'EMPLEYADO', 'APPRENTICE'],
'p11_rows': [('Tingnan at i-edit ang Ngayon, Kalendaryo, Mga kustomer at Mga order',1,1,1),
             ('Bagong entry, punan ang pagbisita, kumuha ng pirma',1,1,1),
             ('Sariling time tracking at sariling gastos',1,1,1),
             ('Sumulat ng email, magpadala ng invoice at paalala',1,1,0),
             ('Magtakda ng presyo at VAT, itugma ang bayad, balance sheet',1,0,0),
             ('User, kumpanya, backup, archive, pagbura, log',1,0,0)],
'p11_h1': 'Backup',
'p11_p1': 'Admin › Datos at archive › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). Sa bagong device, ibinabalik ng file na ito at ng recovery code mo ang lahat; kung may code ang kompanya, ang recovery key. Kung buburahin ng system ang data dahil halos puno na ang storage, ibabalik ito ng app mula sa pangalawang kopya nito sa device. Kailangan pa rin ang backup.',
'p11_h2': 'Bagong bersyon',
'p11_p2': 'Mga setting › Bersyon ng app. Ang mga bersyong pinirmahan lamang gamit ang key ng publisher ang maii-install. Ipapamahagi ng sync ang bersyon sa lahat ng device. Doon ipinapakita ng [(App für andere Geräte)] ang mga download para sa Android, Windows at Mac.',
'p11_h3': 'Paalala sa seguridad',
'p11_p3': 'Sa Admin › Datos at archive, gagawa ang app ng kumpidensyal na paalala na may lahat ng espesyal na function para sa login, sync at emergency. I-print ito at itago kasama ng mga code.',
'p11_merke': 'Kapag aalis ka, i-tap ang «{{Jetzt sperren}}». Huwag ibigay kailanman ang password at ang mga code.',
# Seite 14
'p12_t': 'Mga termino sa madaling salita',
'p12_l': 'Ang pinakamahahalagang termino ng app, ayon sa paksa.',
'p12_rows': [('Order','Lahat tungkol sa isang kahilingan ng kustomer, may numero, pagbisita, dokumento, email at isang invoice.'),
             ('Pagbisita','Isang trabaho na may form, oras at pirma.'),
             ('Nakabinbin','Pagtawag muli, suporta o reklamo na may deadline.'),
             ('Gastos sa trabaho','Oras, materyales at gastos ng isang order.'),
             ('Unang pagtaya','Tantiya ng gastos na hindi nagbubuklod, walang order.'),
             ('Quotation','Ang presyo nang maaga at nakasulat.'),
             ('Goodwill','Libre nang kusang-loob, walang warranty. Kailangan ng dahilan at kung sino ang pumayag.'),
             ('Pinalawig na warranty','Dagdag na warranty lampas sa legal na panahon.'),
             ('Mass email','Isang email sa maraming kustomer nang sabay, bilang blind copy.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Pumipili ng bakanteng oras ang mga bisita ng website mo; ikaw ang nagkukumpirma sa app.'),
             ('Sync','Nagpapalitan ng pagbabago ang mga device: sa QR code, file o server.'),
             ('Device 1','Ang pangunahing device kung saan unang na-set up ang app.'),
             ('Recovery code','Personal: para sa nakalimutang password at para sa backup mo.'),
             ('Master key','Code ng kompanya para sa emergency at espesyal na function.'),
             ('Recovery key','Code ng kompanya para sa backup at rescue file.')],
# Seite 15: Land
'pl_t': 'Ano ang kaya ng app sa iyong bansa',
'pl_l': 'Itakda ang bansa ng iyong kompanya sa {{Admin › Sprache & Währung}}. Aakma ang mga paalala, legal na abiso at VAT rate. Sa lahat ng bansa: maraming VAT rate bawat invoice, VAT return, e-invoice (UBL, Peppol), pag-import ng bank file.',
'pl_th': ['BANSA', 'SA APP'],
'pl_rows': [('Pilipinas','VAT 12 / 0 %, pera PHP. E-invoicing sa EIS ng BIR: deadline 31.12.2026 (RMC 98-2026); hindi nagpapadala ang app. Mga dokumento sa Filipino at English.'),
            ('Ibang bansa','Mga dokumento sa Filipino o sa wika ng kustomer, malayang itakda ang tax rate, mga paalala na may neutral na legal na abiso.')],
'pl_box': 'Nagkukuwenta at nagdodokumento ang app, pero walang ipinapadala sa mga awtoridad at hindi ito certified na cash register. Linawin ang mga tanong sa buwis sa iyong accountant.',
'pl_h': 'Handa sa anim na hakbang',
'pl_steps': ['Kunin ang app sa **github.com/Seededshee/servicemappe**: para sa Android, Windows at Mac o bilang file para sa browser.',
             'Pag-set up: pumili ng pangalan at password, isulat ang recovery code.',
             'Ilagay ang kompanya: pangalan, address, TIN, bank details at logo.',
             'Piliin ang bansa, wika at pera sa {{Admin › Sprache & Währung}}.',
             'Ikonekta ang iyong email account: sobre sa itaas.',
             'Ilagay ang unang kustomer at magsimula.'],
'p12_b1h': 'LIBRENG SOFTWARE',
'p12_b1': 'Ang David’s APP ay libreng software at nasa public domain (Unlicense). Puwede mo itong gamitin, baguhin at ibahagi nang libre. Ibinibigay ito nang walang warranty.',
'p12_b2h': 'IYONG DATOS',
'p12_b2': 'Nananatili ang datos sa iyong mga device. Hindi kailangan ng app ng account sa provider. Posible ang sariling server para sa sync pero hindi kailangan.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Walang IBAN** (sa ibang bansa): sa parehong field, ilagay ang bangko at account number; ganoon mismo lalabas ang teksto sa invoice. Ikaw rin ang sumusulat ng linya sa ilalim ng pangalan ng kumpanya.']
L['pl_l']=L['pl_l']+' Kung wala ang bansa mo, piliin ang «{{Anderes Land}}» at ikaw ang maglagay ng tax rate at currency. Isinusulat ng app ang mga halaga ayon sa nakasanayan sa bansa (1,234.50 o 1.234,50); sa Swiss franc lang ito nagra-round sa 5 sentimo.'
L['p10_p4']=L['p10_p4']+' Kung binayaran din ng customer ang bayad sa paalala at default interest pagkatapos ng paalala, makikilala pa rin ng app ang bayad.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Paglipat**: kapag lumipat ang kompanya o nagpalit ng bansa at currency, magtakda ng petsa ng bisa sa {{Admin › Bilanz & Firma › Umzug}}. Ang mga naunang order ay patuloy na kinukuwenta at ini-print gaya ng dati.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Nasa iisang invoice ang trabaho at materyales; maitatakda ang hiwalay na pagsingil sa ilalim ng «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' Hindi na nagbabago ang invoice na bayad na: ang idinagdag pagkatapos ay lalabas bilang «{{Noch nicht verrechnet}}» at sa isang tap ay mapupunta sa pangalawang invoice.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Dalawang order, isang invoice: sa order, [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Ang file para sa server ay ginagawa mismo ng app: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Nagkakaroon ng pirmihang presyo ang maliliit na material sa {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' Ipinapakita ng {{Admin › Kontrolle}} sa itaas ang hindi tumutugma: mga invoice na lampas-taning, tapos na trabahong walang invoice, perang galing sa bangko na walang invoice. Sa ibaba ang mga kasalukuyang numero at mga quarter, bilang PDF din. Sa mga invoice, ang kabuuan lang ang nira-round pababa.'

# 2.41.1 Inhalt
L['p11_h4']='Mga patakaran sa team'
L['p11_p4']='Ang inilalagay nang mano-mano ng mga empleyado sa oras ay may bisa lang kapag inaprubahan na ng admin; ang na-time in gamit ang button ay may bisa agad. Ang mga gastos ay inilalagay sa kasalukuyang buwan. Sa {{Frühere Stände}}, ibinabalik ng admin ang listahan ng produkto mula sa isa sa huling 14 na araw; kapag bumaba sa 5 piraso ang stock, sinasabi ng app na dapat umorder muli.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('paunang trabaho, kasunod na trabaho','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' Hiwalay ang {{Endkunden}}, {{Lieferanten}} at {{Partner}}; puwedeng may ilang email address ang bawat tala.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: piliin ang iyong hanapbuhay sa {{Einstellungen}} › {{Das braucht die Firma}}. Itatanong ng service visit ang angkop, sa talyer halimbawa ang plaka at kilometrahe, at may sariling template para sa Natuklasan at {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: hanggang 5 kompanya sa {{Einstellungen}}, may sariling imbakan ang bawat isa.']
L['bu_p3']=L['bu_p3']+' {{Admin › Rechnungswesen}} › {{Ausgaben}}: ang mga gastos mo. {{Auswertung}}: tubo, {{Kontrolle}}: susunod na mga linggo.'
_r=('{{Lohn und Personalangaben}}','Naka-encrypt sa empleyado ang sahod, personal na detalye at mga kontrata; makikita lang ng may alam ng keyword ng balance sheet.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Makakakuha ng bagong code mamaya sa {{Admin › Codes}}; sapat na ang kasalukuyang master key at ang password mo.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Bumubukas ito gamit ang admin account mo; walang nakikita rito ang mga empleyado.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Naka-encrypt sa rekord ng empleyado ang sahod, personal na detalye at mga kontrata; ang admin lang ang nakakakita.'),('{{Nummern}}','Sa {{Admin › Firma › Nummern}} mo itinatakda para sa bawat uri kung ano ang nasa unahan at hulihan ng numero.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='Sa bagong kompanya, may mga naka-lock hanggang mailagay ang hanapbuhay, detalye ng kompanya at mga presyo. Dadalhin ka ng pagpindot sa tamang lugar. Sa {{Admin › Firma › Das braucht die Firma}} mo pinapatay ang hindi mo kailangan; walang binubura.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Sa {{Einstellungen}} pumipili ang bawat isa: {{Hell}}, {{Dunkel}}, {{Regenbogen}} o {{Wie Gerät}}, at isang kulay. Puwede ang sariling larawan sa likod ng pag-login kung papayagan ng admin.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' May bisa ito nang 2 oras.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Mag-sign in gamit ang panimulang password.'
L['p5_steps'].insert(2,'Bubukas ang app pagkatapos ng unang sync: sa pamamagitan ng server o kasama ang ibang device.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**I-lock ang device**: Magsasara ang app doon at ang admin lang ang makakapagbukas nito. Mananatiling bukas ang ibang kompanya sa device.<br>**Itago ang kompanya roon**: Hindi na ito mapipili sa login page doon. Ang nakakaalam ng pangalan nito ay magbubukas gamit ang “Higit pa › Buksan ang ibang kompanya”.<br>Magkakabisa ito sa sandaling mag-sync muli ang device.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'tl',['Tapos na. Gamit ang plus sa kanang itaas, maglalagay ka ng mga order, kustomer at invoice.', 'Bilang naka-lock na file na may sariling password', 'Itago nang magkahiwalay ang file na ito at ang password nito. Ang may hawak ng pareho ay makakapasok sa lahat ng data.', 'O tapusin muna at punan ang singil mamaya.', 'Nakaugnay na order na kumpleto ang laman, hiwalay na singil', 'Pumili ng item, sariling teksto, sariling numero', 'May gitling sa form', 'Ang admin lang ang nagbabago ng catalog. Mapupunta sa kanya ang mungkahi mo.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'tl',['Bilangin ang pera sa kaha. Sasabihin ng app kung tugma.', 'Lahat ng balanse sa isang page: mga bank account, kaha, card.', 'Ilagay nang isang beses ang balanse ng bawat account. Pagkatapos, ang app na ang magkukuwenta.', 'Kailangan ang sariling server dahil sa palitan sa araw', 'Bawat bayad na may palitan, at ang hawak sa 31.12.', 'Kusang isinasave ang bawat araw. Pagkatapos, ang magbabago lang ay ang kinumpirma ng admin.', 'Kailangan ng quotation para sa pagkukumpuni.', 'Ang pirma ay para rin sa mga araw na wala sa lugar ang kustomer.', 'Naka-highlight sa tabi ng pirma at sa ulat. Kung walang laman: walang pangungusap.', 'Makikita sa pagpirma. Kalakip din ang mga ito sa bawat ulat.', 'O tapusin muna at punan ang singil mamaya.', 'Wika at currency', 'Kompanya', 'I-tap ng lahat ang file at piliin ang David’s APP.', 'Magpapadala rin nang isang beses ang may binago.', 'Kusang nagsi-sync ang lahat ng device, walang sariling server. Mailbox lang ang kailangan, mas mabuti kung para rito lang.', 'Mabibilang lang ang dagdag na oras kapag inaprubahan ng admin.', 'Sapat nang ilagay nang isang beses. Day off ang lahat sa mga araw na ito.'])

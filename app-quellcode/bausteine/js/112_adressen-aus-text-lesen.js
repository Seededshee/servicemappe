/* ⟪Baustein adresse231⟫ */
/* ===== 2.31: Adressen aus Text lesen =====
   Aus einer Nachricht, einer E-Mail-Signatur, einer Visitenkarte (Texterkennung) oder einem geteilten Kontakt die Felder eines Kunden: Anrede, Name,
   Firma, Strasse, PLZ, Ort, Telefonnummern, E-Mail. Reihenfolge und Schreibweise sind je Land anders (PLZ vor oder nach dem Ort, Hausnummer vorne
   oder hinten, Familienname zuerst); Bezeichnungen wie «Tel.», «Adresse:», «Mobile» versteht die App in allen Sprachen der Oberfläche.
   Was sie nicht zuordnen kann, gibt sie als Rest zurück. Der Mensch prüft immer. */
var AL_WORT={
  name:'name|vollständiger name|ihr name|mein name|nom|nom complet|nome|nome e cognome|nombre|nombre completo|naam|namn|navn|nimi|ime|ime i prezime|ime in priimek|jméno|jméno a příjmení|meno|meno a priezvisko|imię i nazwisko|ad soyad|adı soyadı|isim|фио|имя|име|име и презиме|名前|氏名|お名前|姓名|名字|ชื่อ|ชื่อ-นามสกุล|الاسم|اسم|نام|نام و نام خانوادگی|नाम|pangalan|suna|orúkọ|aha|nafn|igama|lebitso|full name|contact|kontakt|contatto|contacto|ansprechpartner|kontaktperson|zuständig|z. hd|z.h|attn|c/o',
  vorname:'vorname|first name|given name|prénom|nome di battesimo|nombre de pila|voornaam|förnamn|fornavn|etunimi|křestní jméno|krstné meno|imię|ad|adı|имя|име|名|ชื่อจริง|الاسم الأول|نام کوچک|unang pangalan|eiginnafn',
  nachname:'nachname|familienname|last name|surname|family name|nom de famille|cognome|apellido|apellidos|achternaam|efternamn|etternavn|sukunimi|prezime|příjmení|priezvisko|priimek|nazwisko|soyad|soyadı|soyisim|фамилия|презиме|姓|นามสกุล|اسم العائلة|نام خانوادگی|उपनाम|apelyido|kenninafn|ifani|isibongo|fane',
  firma:'firma|firmenname|company|company name|business|organisation|organization|société|entreprise|raison sociale|azienda|ditta|società|empresa|bedrijf|företag|bedrift|yritys|tvrtka|podjetje|společnost|spoločnosť|şirket|unvan|компания|фирма|организация|претпријатие|会社|会社名|公司|บริษัท|الشركة|شركة|شرکت|कंपनी|kumpanya|kamfani|ilé-iṣẹ́|ụlọ ọrụ|fyrirtæki|inkampani|khampani|maatskappy',
  strasse:'strasse|straße|str|strasse und nr|strasse/nr|anschrift|adresse|wohnadresse|rechnungsadresse|lieferadresse|einsatzort|objekt|address|street|street address|billing address|rue|adresse postale|indirizzo|via|dirección|direccion|domicilio|calle|adres|straat|adress|gatuadress|gateadresse|osoite|katuosoite|adresa|ulica|naslov|ulice|adres zamieszkania|cadde|sokak|açık adres|адрес|улица|адреса|住所|地址|ที่อยู่|العنوان|عنوان|آدرس|نشانی|पता|tirahan|adireshi|àdírẹ́sì|adreesị|heimilisfang|heimili|ikheli|idilesi|aterese',
  plz:'plz|postleitzahl|zip|zip code|postal code|postcode|pin|pincode|pin code|code postal|npa|cap|c.a.p|c.p|cp|código postal|codigo postal|postnummer|postnr|postinumero|poštanski broj|poštna številka|psč|kod pocztowy|posta kodu|индекс|почтовый индекс|поштенски број|郵便番号|邮编|郵遞區號|รหัสไปรษณีย์|الرمز البريدي|کد پستی|पिन कोड|póstnúmer|poskode',
  ort:'ort|wohnort|stadt|gemeinde|city|town|ville|localité|commune|città|comune|località|ciudad|localidad|población|municipio|plaats|woonplaats|stad|postort|sted|poststed|by|kaupunki|postitoimipaikka|grad|mjesto|kraj|mesto|město|obec|miasto|miejscowość|şehir|il|ilçe|город|населённый пункт|град|место|市|市区町村|城市|เมือง|จังหวัด|المدينة|مدينة|شهر|शहर|lungsod|birni|ìlú|obodo|staður|idolobha|isixeko|toropo',
  plzort:'plz/ort|plz ort|plz, ort|plz und ort|plz / ort|npa/localité|cp ville|cp/ville|cap/città|cap città|postcode en plaats|postcode/plaats|postnr/ort|psč a město|kod i miasto',
  mobil:'mobile|mobil|mobiltelefon|mobilnummer|mobile phone|handy|handynummer|natel|cell|cell phone|cellphone|cellulare|portable|tél portable|móvil|movil|celular|gsm|mob|mobiel|mobilnr|mobiltlf|matkapuhelin|kännykkä|mobitel|telefón mobilný|tel. kom|tel kom|komórka|telefon komórkowy|cep|cep tel|cep telefonu|gsm no|мобильный|моб|моб. тел|мобилен|сот|сотовый|携帯|携帯電話|手机|手機|มือถือ|เบอร์มือถือ|جوال|موبايل|محمول|موبایل|همراه|मोबाइल|whatsapp|wa|waya|farsími|iselula|selula|selfoon|sel|m|h|n',
  festnetz:'telefon|tel|telefonnummer|festnetz|privat|geschäft|zentrale|phone|telephone|landline|office|home|téléphone|tél|telefono|teléfono|fijo|fisso|telefoon|tlf|puhelin|puh|telefón|telefonnr|тел|телефон|電話|電話番号|tel|โทร|โทรศัพท์|เบอร์โทร|هاتف|تلفون|تلفن|फ़ोन|फोन|दूरभाष|telepono|tarho|fóònù|ekwentị|sími|ucingo|umnxeba|mohala|t|p|☎|☏|📞|📱',
  fax:'fax|telefax|télécopie|факс|传真|傳真|ファックス|แฟกซ์|فاكس|फ़ैक्स|faks|f',
  email:'e-mail|email|mail|e-post|epost|courriel|mél|correo|correo electrónico|posta|sähköposti|e-pošta|e-posta|почта|эл. почта|е-пошта|メール|メールアドレス|邮箱|電子郵件|อีเมล|البريد الإلكتروني|البريد|ایمیل|رایانامه|ईमेल|netfang|i-imeyili|e',
  web:'web|webseite|website|homepage|internet|site|site web|sito|sito web|sitio web|www|hemsida|nettside|verkkosivu|strana|strona|сайт|网站|網站|ウェブサイト|เว็บไซต์|الموقع|وب‌سایت|वेबसाइट|vefsíða|w',
  uid:'uid|uid-nr|mwst|mwst-nr|mwst nr|ust-id|ust-idnr|ustid|steuernummer|vat|vat no|vat number|tva|n° tva|p.iva|p. iva|partita iva|c.f|codice fiscale|nif|cif|btw|btw-nr|kvk|org.nr|orgnr|alv|y-tunnus|oib|dič|ičo|ič|nip|regon|vergi no|vergi dairesi|инн|кпп|огрн|edb|едб|登録番号|統一編號|税号|gstin|gst|tin|trn|kennitala|vsk',
  iban:'iban|konto|konto-nr|bank|compte|conto|cuenta|rekening|bankgiro|plusgiro|tilinumero|račun|účet|konto bankowe|hesap no|счёт|р/с|сметка|bic|swift|blz'};
var AL_IX=null;
function alNorm(s){return String(s||'').toLowerCase().replace(/[\s.\-_:：()*]+/g,' ').trim()}
function alLabel(s){if(!AL_IX){AL_IX={};Object.keys(AL_WORT).forEach(function(f){AL_WORT[f].split('|').forEach(function(w){var k=alNorm(w);if(k&&!AL_IX[k])AL_IX[k]=f})})}var k=alNorm(s);return AL_IX[k]||null}
var AL_HERR='herr|herrn|hr|mr|mister|monsieur|m|signor|signore|sig|señor|sr|dhr|de heer|hra|gospodin|gosp|g|pan|bay|г-н|господин|السيد|سيد|آقای|श्री|ginoong|malam|ọ̀gbẹ́ni|mazi|mnr|mnu|mnumzana|monghadi|ntate',
  AL_FRAU='frau|fr|mrs|ms|miss|madame|mme|mademoiselle|mlle|signora|sig.ra|señora|sra|srta|mevrouw|mevr|mw|fru|rouva|rva|gospođa|gđa|gospa|ga|paní|pani|bayan|г-жа|госпожа|السيدة|سيدة|خانم|श्रीमती|सुश्री|ginang|gng|malama|ìyáàfin|oriakụ|mev|nksz|nkosikazi|mme|mofumahadi',
  AL_FAM='familie|fam|famille|famiglia|familia|familien|perhe|obitelj|družina|rodina|rodzina|aile|семья|семејство|family';
var AL_FORM='AG|GmbH|mbH|KG|OHG|GbR|UG|KlG|eGbR|e\\.\\s?K\\.|e\\.\\s?U\\.|Genossenschaft|Verein|Stiftung|S\\.?A\\.?R\\.?L\\.?|S\\.?à\\.?\\s?r\\.?\\s?l\\.?|Sàrl|SÀRL|SAS|SASU|EURL|SNC|S\\.?r\\.?l\\.?s?|S\\.p\\.A\\.?|SpA|S\\.n\\.c\\.|S\\.a\\.s\\.|S\\.L\\.U?\\.?|SLU|S\\.A\\.U?\\.?|SA|SL|Ltd\\.?|Limited|LLC|LLP|PLC|Inc\\.?|Corp\\.?|Corporation|Company|B\\.?V\\.?B?\\.?A?|N\\.V\\.|NV|V\\.?O\\.?F\\.?|AB|HB|A\\/S|ApS|AS|ASA|ENK|Oy|Oyj|OY|Tmi|ehf\\.?|hf\\.|d\\.\\s?o\\.\\s?o\\.?|j\\.d\\.o\\.o\\.?|d\\.d\\.|s\\.p\\.|s\\.\\s?r\\.\\s?o\\.?|a\\.s\\.|spol\\.|sp\\.?\\s?z\\s?o\\.?\\s?o\\.?|Sp\\.\\s?k\\.|Kft\\.?|Bt\\.|Zrt\\.?|A\\.?Ş\\.?|Şti\\.?|ООО|ОАО|ЗАО|ПАО|АО|ИП|ДОО|ДООЕЛ|Pvt\\.?|Pty\\.?|CC|NPC|Enterprises?|Ventures|Holdings?|Group|株式会社|有限会社|合同会社|有限公司|股份有限公司|บริษัท|จำกัด|شركة|مؤسسة|شرکت|कंपनी|लिमिटेड|प्रा\\.';
var AL_GEWERBE='garage|bäckerei|metzgerei|malerei|schreinerei|schlosserei|gärtnerei|gartenbau|haustechnik|sanitär|elektro|bau|bauunternehmung|architekten|architektur|treuhand|immobilien|verwaltung|restaurant|hotel|café|cafe|bar|praxis|apotheke|schule|gemeinde|kirche|spital|heim|coiffeur|salon|studio|atelier|service|services|solutions|consulting|beratung|technik|handel|shop|store|markt|boulangerie|menuiserie|plomberie|électricité|pharmacie|ristorante|panificio|officina|farmacia|studio legale|panadería|ferretería|taller|bakkerij|installatie|bygg|elektriker|rakennus|obrt|servis|sklep|zakład|usługi|inşaat|ticaret|ресторан|магазин|клиника|студия|工務店|商店|ร้าน|مكتب|دكان|فروشگاه';
var AL_STR='(?:\\p{L}+(?:strasse|straße|str\\.?|weg|platz|gasse|gässli|allee|ring|rain|matt|matte|halde|acker|hof|ufer|damm|steig|wies|wiese|feld|straat|laan|plein|gracht|kade|dijk|singel|vägen|väg|gatan|gata|gränd|torg|veien|vegen|vei|veg|gaten|gate|alléen|katu|tie|kuja|polku|götu?|stræti|braut|vegur|cesta|ulice))|strasse|straße|str\\.|gasse|weg|platz|quai|kai|rue|avenue|av\\.|bd\\.?|boulevard|chemin|route|rte|impasse|place|allée|passage|cours|via|viale|v\\.le|piazza|p\\.za|corso|vicolo|strada|largo|calle|c\\/|avenida|avda\\.?|plaza|pza\\.?|paseo|carrer|camino|carretera|ronda|ulica|ul\\.|cesta|trg|náměstí|nám\\.|námestie|třída|nábřeží|aleja|al\\.|osiedle|os\\.|plac|pl\\.|cadde|caddesi|cad\\.|cd\\.|sokak|sokağı|sok\\.|sk\\.|bulvarı?|blv\\.|mahallesi|mah\\.|улица|ул\\.|проспект|просп\\.|пр-т|пр\\.|переулок|пер\\.|бульвар|бул\\.|шоссе|площадь|пл\\.|наб\\.|street|road|rd\\.?|lane|ln\\.?|drive|ave\\.?|close|court|crescent|terrace|square|highway|hwy|straat|laan|rylaan|شارع|طريق|زقاق|خیابان|خ\\.|کوچه|بلوار|मार्ग|रोड|गली|नगर|सड़क|ถนน|ถ\\.|ซอย|ซ\\.|หมู่|路|街|巷|大道|丁目|番地|titi|òpópónà|barangay|brgy\\.?|purok|estate|crescent';
var AL_TITEL='geschäftsführer|geschäftsführerin|inhaber|inhaberin|leiter|leiterin|projektleiter|projektleiterin|abteilungsleiter|verkauf|verkaufsleiter|techniker|technikerin|sekretariat|buchhaltung|assistentin|assistent|meister|dipl|ing|eidg|director|manager|head of|chief|owner|founder|ceo|cto|cfo|sales|engineer|technician|assistant|directeur|directrice|gérant|gérante|responsable|chef|technicien|direttore|direttrice|titolare|responsabile|tecnico|director|gerente|propietario|técnico|directeur|eigenaar|verkoop|vd|försäljning|daglig leder|toimitusjohtaja|myynti|direktor|vlasnik|voditelj|prodaja|jednatel|ředitel|obchod|konateľ|riaditeľ|prezes|właściciel|kierownik|genel müdür|müdür|satış|директор|менеджер|руководитель|владелец|代表取締役|部長|課長|社長|营业|經理|经理|總經理|ผู้จัดการ|مدير|مدیر|प्रबंधक|निदेशक';
var AL_GRUSS='hallo|hoi|grüezi|guten tag|guten morgen|guten abend|sali|salü|servus|moin|hi|hello|hey|dear|good morning|good afternoon|bonjour|bonsoir|salut|ciao|buongiorno|buonasera|salve|hola|buenos días|buenas tardes|buenas|dag|goedemorgen|goedemiddag|beste|hej|hejsan|hei|god dag|moi|terve|hyvää päivää|bok|dobar dan|pozdravljeni|živjo|dobrý den|dobrý deň|ahoj|dzień dobry|cześć|merhaba|selam|iyi günler|здравствуйте|добрый день|привет|здраво|добар ден|こんにちは|お世話になっております|你好|您好|สวัสดี|مرحبا|السلام عليكم|سلام|नमस्ते|kumusta|magandang umaga|sannu|ẹ n lẹ|ndewo|góðan daginn|halló|sawubona|molo|dumela|hallo daar|goeie dag|sehr geehrte|sehr geehrter|geehrte|liebe|lieber|cher|chère|gentile|egregio|spettabile|estimado|estimada|querido|querida|geachte|bästa|kjære|hyvä|poštovani|poštovana|spoštovani|vážený|vážená|szanowny|szanowna|sayın|уважаемый|уважаемая|почитуван|почитувана|प्रिय|เรียน|尊敬的|親愛的',
  AL_DANK='danke|vielen dank|besten dank|herzlichen dank|merci|merci beaucoup|grazie|grazie mille|gracias|muchas gracias|thanks|many thanks|thank you|bedankt|dank u wel|dank je|tack|tusen takk|takk|kiitos|hvala|hvala lepa|děkuji|děkuju|ďakujem|dziękuję|teşekkürler|спасибо|благодарам|ありがとうございます|谢谢|謝謝|ขอบคุณ|شكرا|ممنون|متشکرم|धन्यवाद|salamat|takk fyrir|dankie|ngiyabonga|enkosi|ke a leboha|na gode|ẹ ṣé|daalụ',
  AL_ENDE='freundliche grüsse|freundliche grüße|mit freundlichen grüssen|mit freundlichen grüßen|liebe grüsse|liebe grüße|beste grüsse|beste grüße|gruss|gruß|grüsse|grüße|lg|mfg|vg|kind regards|best regards|regards|best|cheers|sincerely|yours|cordialement|meilleures salutations|salutations|bien à vous|cordiali saluti|distinti saluti|saluti|un saluto|saludos|un saludo|atentamente|met vriendelijke groet|vriendelijke groeten|groeten|groetjes|med vänlig hälsning|vänliga hälsningar|hälsningar|mvh|med vennlig hilsen|vennlig hilsen|hilsen|ystävällisin terveisin|terveisin|srdačan pozdrav|pozdrav|lep pozdrav|s pozdravem|s pozdravom|pozdrawiam|z poważaniem|saygılarımla|с уважением|со почит|よろしくお願いします|此致|敬具|ด้วยความนับถือ|مع التحية|تحياتي|با احترام|सादर|kveðja|groete|ozithobayo';
var AL_ICH='(?:hier(?: ist| spricht| schreibt)?|ich bin|ich heisse|ich heiße|mein name ist|das ist|this is|i am|i’m|i\'m|my name is|je suis|je m[’\']appelle|c[’\']est|ici|mi chiamo|sono|sono il signor|soy|me llamo|mi nombre es|ik ben|mijn naam is|jag heter|mitt namn är|jeg heter|jeg er|olen|nimeni on|zovem se|ja sam|jmenuji se|volám sa|nazywam się|jestem|adım|ben|меня зовут|это|се викам|je m appelle)';
function alRx(w,f){return new RegExp('(?:^|[\\s,(/])(?:'+w+')(?=$|[\\s,.)/:;!])',f||'iu')}
var AL_R=null;
function alR(){if(AL_R)return AL_R;var S=function(w){return w.split('|').sort(function(a,b){return b.length-a.length}).map(function(x){return x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|')};
  return AL_R={form:new RegExp('(?:^|[\\s,(])(?:'+AL_FORM+')(?=$|[\\s,.)&])','u'),gew:new RegExp('(?:^|[\\s\\-&])(?:\\p{L}*(?:'+S('garage|bäckerei|metzgerei|malerei|schreinerei|schlosserei|gärtnerei|gartenbau|haustechnik|bauunternehmung|architekten|treuhand|immobilien|verwaltung|apotheke')+')|'+S(AL_GEWERBE)+')(?=$|[\\s\\-&,.])','iu'),
    str:new RegExp('(?:^|[\\s\\d,])(?:'+AL_STR+')(?=$|[\\s\\d,.])','iu'),titel:alRx(S(AL_TITEL)),
    gruss:new RegExp('^(?:'+S(AL_GRUSS)+')(?=$|[\\s,.!])[\\s,.!]*','iu'),dank:new RegExp('^(?:'+S(AL_DANK)+')(?=$|[\\s,.!])[\\s,.!]*','iu'),ende:new RegExp('^(?:'+S(AL_ENDE)+')(?=$|[\\s,.!])[\\s,.!]*','iu'),ich:new RegExp('^(?:und\\s+)?'+AL_ICH+'\\s+','iu'),
    herr:new RegExp('^(?:'+S(AL_HERR)+')\\.?\\s+','iu'),frau:new RegExp('^(?:'+S(AL_FRAU)+')\\.?\\s+','iu'),fam:new RegExp('^(?:'+S(AL_FAM)+')\\.?\\s+','iu')}}

/* Ziffern anderer Schriften, Sonderzeichen, Vorspann aus WhatsApp */
function alSauber(t){return String(t||'').replace(/\r\n?/g,'\n').replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g,' ').replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g,'')
    .replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-0x6f0}).replace(/[०-९]/g,function(c){return c.charCodeAt(0)-0x966}).replace(/[๐-๙]/g,function(c){return c.charCodeAt(0)-0xe50}).replace(/[０-９]/g,function(c){return c.charCodeAt(0)-0xff10})
    .replace(/[‐‑‒–—―−]/g,'-').replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?: ?[AP]M)?\]?\s*(?:-\s*)?[^:\n]{1,40}:\s/gmu,'')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2700}-\u{27BF}\u{2600}-\u{260D}\u{2610}-\u{26FF}\uFE0F]/gu,'\n')}
var AL_MOB={'41':/^7[5-9]/,'49':/^1[567]/,'43':/^6/,'423':/^7/,'33':/^[67]/,'39':/^3/,'34':/^[67]/,'31':/^6/,'32':/^4/,'352':/^6/,'44':/^7/,'353':/^8/,'46':/^7/,'47':/^[49]/,'45':/^[2-9]/,'358':/^(4|50)/,'354':/^[678]/,'48':/^(5|6|7[2389]|8[8])/,'420':/^[67]/,'421':/^9/,'385':/^9/,'386':/^(3[01]|4[01]|51|6|7[01])/,'389':/^7/,'381':/^6/,'90':/^5/,'7':/^9/,'98':/^9/,'91':/^[6-9]/,'86':/^1/,'81':/^[789]0/,'886':/^9/,'66':/^[689]/,'63':/^9/,'27':/^[678]/,'234':/^[789]/,'218':/^9/,'20':/^1/,'212':/^[67]/,'966':/^5/,'971':/^5/};
function alMobil(v){var s=String(v||''),d=s.replace(/\D/g,''),cc=TELCC();if(/^\s*\+/.test(s)||/^00/.test(d)){d=d.replace(/^00/,'');cc=telCCOf(d)||cc;d=d.slice(cc.length)}d=d.replace(/^0/,'');return AL_MOB[cc]?AL_MOB[cc].test(d):null}

/* PLZ und Ort aus einem Stück. Rückgabe {plz, ort, vor} oder null */
function alPlzOrt(s,land){var m,O='(\\p{L}[\\p{L}\\p{M} .\'’\\-/()]*?)',E='(?:\\s+\\(?([A-Z]{2})\\)?)?\\s*$',V='^(.*?)(?:^|[\\s,;]+)(?:\\p{Lu}{1,3}[- ])?';
  function r(rx,p,o,v){m=new RegExp(rx,'u').exec(s);if(!m)return null;var ort=String(m[o]||'').replace(/[\s,.;]+$/,'').trim();if(!ort||/\d/.test(ort))return null;return {plz:m[p].trim(),ort:ort,vor:v?String(m[v]||'').replace(/[\s,;]+$/,'').trim():''}}
  if(land==='GB'||/\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}\b/.test(s)){m=/^(.*?)[\s,]*\b([A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})\b\s*(.*)$/.exec(s);if(m&&(land==='GB'||/^[^\d]*$/.test(m[1]))){var o1=(m[1]||m[3]||'').replace(/[\s,]+$/,'').trim();return {plz:m[2],ort:o1.split(',').pop().trim(),vor:o1.split(',').slice(0,-1).join(',').trim()}}}
  if(/〒|[\u3040-\u30ff]/.test(s)||land==='JP'){m=/〒?\s*(\d{3}-?\d{4})\s*(.*)$/.exec(s);if(m){var J=/^((?:.{2,3}[都道府県])?.*?[市区町村郡](?:.{1,6}?[区町村])?)(.*)$/.exec(m[2]);return {plz:m[1],ort:J?J[1]:'',vor:'',str:J?J[2]:m[2]}}}
  if(/[\u4e00-\u9fff]/.test(s)&&!/[\u3040-\u30ff]/.test(s)){m=/^(\d{3,6})?\s*((?:.{2,8}?[省])?.{2,8}?[市縣县](?:.{1,5}?[區区鄉乡鎮镇市])?)(.*)$/.exec(s);if(m&&(m[1]||m[3]))return {plz:m[1]||'',ort:m[2],vor:'',str:m[3]};if(/^\d{3,6}$/.test(s))return {plz:s,ort:'',vor:''}}
  return r('^(.*?)(?:^|[\\s,;]+)(\\d{2}-\\d{3})\\s+'+O+E,2,3,1)||r('^(.*?)(?:^|[\\s,;]+)(\\d{4}-\\d{3})\\s+'+O+E,2,3,1)||
    (/^(NL)$/.test(land)||/\b\d{4} ?[A-Z]{2}\s+\p{L}/u.test(s)&&land!=='CH'&&land!=='AT'?r('^(.*?)(?:^|[\\s,;]+)(\\d{4} ?[A-Z]{2})\\s+'+O+'$',2,3,1):null)||
    (/^(SE|CZ|SK|GR)$/.test(land)||/(?:^|[\s,])\d{3} \d{2}\s+\p{L}/u.test(s)?r('^(.*?)(?:^|[\\s,;]+)(?:[A-Z]{1,3}[- ])?(\\d{3} ?\\d{2})\\s+'+O+'(?:\\s+\\d{1,2})?$',2,3,1):null)||
    (land==='IS'?r('^(.*?)(?:^|[\\s,;]+)(\\d{3})\\s+'+O+'$',2,3,1):null)||
    r(V+'(\\d{4,6}),?\\s+(?:г\\.?\\s*)?'+O+E,2,3,1)||
    r('^(.*?[,;]\\s*|)'+O+',?\\s+([A-Z]{2}\\s+\\d{5}(?:-\\d{4})?)$',3,2,1)||
    r('^(.*?[,;]\\s*|)(?:г\\.?\\s*)?'+O+'[\\s,\\-]+(\\d{4,6})$',3,2,1)}
function alIstStr(s){var R=alR();if(!s||s.length>70)return false;if(R.str.test(' '+s))return true;return /^\p{L}[\p{L}\p{M} .'’\-]+\s+\d{1,4}\s?[a-zA-Z]?(?:\s?[-/]\s?\d{1,4}\s?[a-zA-Z]?)?$/u.test(s)||/^\d{1,5}\s?[a-zA-Z]?,?\s+\p{Lu}[\p{L}\p{M} .'’\-]{3,}$/u.test(s)}
function alHausnr(s){return /^(?:д\.?\s*|no\.?\s*|nr\.?\s*|n[°º]\s*|č\.?\s*p\.?\s*)?\d{1,4}\s?[a-zA-Zа-я]?(?:\s?[-/]\s?\d{1,4}[a-zA-Z]?)?(?:,?\s*(?:кв|оф|apt|app|stock|og|étage)\.?\s*\d+)?$/iu.test(s)}
function alGross(w){if(w===w.toUpperCase()&&w.length>2&&w!==w.toLowerCase())return w.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu,function(m,a,b){return a+b.toUpperCase()});return w}
var AL_PART=/^(von|vom|van|de|di|da|del|della|dello|der|den|des|du|dos|das|dela|delos|la|le|lo|zu|zur|zum|ter|ten|al|el|bin|ben|ibn|abu|af|av|st\.?)$/i;
/* Name in Vor- und Nachname teilen */
function alTeile(n,o){n=String(n||'').replace(/[\s,;.]+$/,'').replace(/\s+/g,' ').trim();if(!n)return;
  if(/[\u3040-\u30ff\u4e00-\u9fff]/.test(n)){var j=n.replace(/(様|さん|先生|女士|小姐)$/,'').trim().split(' ');if(j.length>1){o.nachname=j[0];o.vorname=j.slice(1).join(' ')}else if(/^[\u4e00-\u9fff]{2,3}$/.test(n)&&!/[\u3040-\u30ff]/.test(n)&&/^(zh|TW|CN|HK|MO)$/.test(LAND())){o.nachname=n[0];o.vorname=n.slice(1)}else o.nachname=n;return}
  var k=/^([^,]+),\s*([^,]+)$/.exec(n);if(k){o.nachname=alGross(k[1].trim());o.vorname=alGross(k[2].trim());return}
  var W=n.split(' ');if(W.length===1){o.nachname=alGross(n);return}
  var alle=W.every(function(w){return w===w.toUpperCase()}),gr=W.filter(function(w){return w.length>2&&w===w.toUpperCase()&&w!==w.toLowerCase()});
  if(!alle&&gr.length&&W[0]===gr[0]){o.nachname=gr.map(alGross).join(' ');o.vorname=W.filter(function(w){return gr.indexOf(w)<0}).join(' ');return}
  var i=W.length-1;while(i>1&&AL_PART.test(W[i-1]))i--;if(i===1&&AL_PART.test(W[1])&&W.length>2)i=1;
  o.vorname=W.slice(0,i).map(alGross).join(' ');o.nachname=W.slice(i).map(function(w){return AL_PART.test(w)?w:alGross(w)}).join(' ')}
function alAnrede(s,o){var R=alR(),t=s;if(R.fam.test(t)){o.anrede='Familie';t=t.replace(R.fam,'')}else if(R.frau.test(t)&&!/^(ms|fr|m|g|ga|sk)\s\p{Ll}/iu.test(t)){o.anrede='Frau';t=t.replace(R.frau,'')}else if(R.herr.test(t)){o.anrede='Herr';t=t.replace(R.herr,'')}return t.replace(/^(?:dr|prof|dipl|ing|mag|lic|med|iur|phil)\.?\s+(?=\p{Lu})/iu,'').trim()}
function alIstName(s){if(!s||s.length>45||/[\d@/:;!?"“”«»]/.test(s))return 0;var R=alR(),W=s.split(/\s+/);
  if(/[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f\u0600-\u06ff\u0900-\u097f]/.test(s))return s.length<=24&&W.length<=4&&!R.form.test(' '+s)&&!R.str.test(' '+s)&&!R.titel.test(' '+s)?1:0;
  if(W.length>5||R.form.test(' '+s)||R.str.test(' '+s)||R.titel.test(' '+s)||alLabel(s))return 0;
  if(!W.every(function(w){return AL_PART.test(w)||/^\p{Lu}[\p{L}\p{M}'’\-]*\.?$/u.test(w)}))return 0;
  return W.length>=2?2:1}

/* Hauptfunktion: Text → Felder. rest: was übrig bleibt (z. B. das Anliegen in der Nachricht) */
function adrLesen(text,opt){opt=opt||{};var t=alSauber(text),o={},rest=[],land=opt.land||LAND(),R=alR(),tel=[],m;
  if(/BEGIN:VCARD/i.test(t)){var v=vcardParse(t)[0];if(v){Object.keys(v).forEach(function(k){if(v[k])o[k]=String(v[k]).replace(/\\([,;n])/g,function(x,c){return c==='n'?' ':c}).trim()});o.rest='';return o}}
  /* E-Mail und Webseite überall */
  t=t.replace(/[\w.+\-]+\s?@\s?[\w\-]+(?:\s?\.\s?[\w\-]{2,})+/g,function(x){x=x.replace(/\s/g,'').toLowerCase();if(!o.email)o.email=x;return '\n'});
  t=t.replace(/(?:https?:\/\/|www\.)[^\s,;<>]+/gi,function(x){if(!o.web&&!/maps|goo\.gl|wa\.me|facebook|instagram/i.test(x))o.web=x.replace(/^https?:\/\//i,'').replace(/[/.]+$/,'');return '\n'});
  t=t.replace(/\bCHE[- ]?\d{3}[. ]?\d{3}[. ]?\d{3}(?:\s?(?:MWST|TVA|IVA|VAT|HR\/MWST))?/gi,function(x){if(!o.uid)o.uid=x.trim();return '\n'});
  t=t.replace(/(?:P\.? ?IVA|C\.? ?F\.|Cod\.? ?Fisc\.?|ИНН|КПП|ОГРН|ЕДБ|NIP|REGON|OIB|IČO|IČ|DIČ|USt-?Id-?(?:Nr)?\.?|Steuer-?Nr\.?|VAT(?: no\.?| reg\.?(?: no\.?)?)?|TVA|BTW|KVK|NIF|CIF|GSTIN|TIN|TRN|Vergi No|Org\.? ?nr\.?|Y-tunnus)\s*[:.]?\s*(?=[A-Z0-9])([A-Z]{0,3}[\d][\dA-Z.\-\/ ]{5,17}\d[A-Z]{0,2}\d?)/giu,function(x,n){if(!o.uid)o.uid=n.trim();return '\n'});
  t=t.replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,4})?\b/g,function(x){var ib=x.replace(/\s/g,'');try{if(QRB.ibanValid(ib)){if(!o.iban)o.iban=ib;return '\n'}}catch(e){}return x});
  /* Zeilen, bei wenig Umbrüchen auch Kommas und Satzenden */
  var Z=t.split(/\n|\s+[|•·\-]\s+/).map(function(x){return x.replace(/\s+/g,' ').replace(/^[\s,;.|·•*>\-]+|[\s,;|·•*]+$/g,'').trim()}).filter(Boolean),S=[];
  Z.forEach(function(z,zi){
    /* «Tel: … Mobile: …» in einer Zeile: vor bekannten Bezeichnungen trennen */
    var q=z.replace(/(^|[\s,;|/])((?:Tel|Tél|Telefon|Phone|Mobile|Mobil|Handy|Natel|Cell|Fax|E-?Mail|Mob|GSM|Тел|Моб)\.?(?:-?Nr\.?)?\s*[:.]?)\s*(?=[+(\d])/giu,function(x,a,b){return '\n'+b.replace(/[.\s]+$/,'').replace(/:?$/,':')+' '}).replace(/\s([TMPFNH])[.:]?\s+(?=(?:\+|0|\(0)\d)/g,'\n$1 ');
    q.split('\n').forEach(function(p){p=p.trim();if(!p)return;
      var l=/^([\p{L}\p{M}][\p{L}\p{M} .\-/’'°º]{0,30}?|[☎☏])\s*[:：]\s*(.+)$/u.exec(p),f=l&&alLabel(l[1]);
      if(!f){var l2=/^([MTPHFNEW])\s+(?=[+(\d])(.+)$/.exec(p);if(l2){l=l2;f={M:'mobil',H:'mobil',N:'mobil',T:'festnetz',P:'festnetz',F:'fax',E:'email',W:'web'}[l2[1]]}}
      if(f){S.push({s:l[2].trim(),f:f,z:zi});return}
      if(l&&/^[\p{L}\p{M} ]{2,30}$/u.test(l[1])&&!/\d/.test(l[1]))p=/adress|anschrift|direcc|indiriz|osoite|naslov|адрес/i.test(l[1])?l[2]:p;
      S.push({s:p,z:zi})})});
  var T=[];S.forEach(function(x){if(x.f&&x.f!=='strasse'&&x.f!=='plzort'){T.push(x);return}
    x.s.replace(/([\p{Ll}\d)]{2}[.!?])\s+(?=\p{Lu})/gu,'$1\u0001').split(/\s*[;|·•،、\u0001]\s*|\s*,\s*(?!\s*(?:Inc|Ltd|LLC)\b)/u).forEach(function(y,i,A){y=y.trim();if(!y)return;
      /* «Dr. Meier», «St. Gallen», «Bahnhofstr. 5» nicht am Punkt trennen */
      var v=T[T.length-1];if(v&&v.z===x.z&&v.satz&&/(?:^|\s)(?:\p{L}*str|st|dr|prof|nr|no|tel|ul|al|av|ch|bd|hr|hrn|fr|frl|fam|inh|verw|abt|z|b|sig|mr|mrs|ms|mme|sr|sra|ing|dipl|cad|sok|mah|os|pl|nám|ул|пр|просп|бул|пл|пер|наб|г|д|кв)\.$/iu.test(v.s)){v.s+=' '+y;return}
      T.push({s:y,f:x.f==='strasse'||x.f==='plzort'?x.f:undefined,z:x.z,satz:/[.!?]$/.test(y)||undefined,n:A.length})})});
  /* Bezeichnete Felder */
  var U=[];T.forEach(function(x){var s=x.s,f=x.f;
    if(f==='email'){if(!o.email&&/@/.test(s))o.email=s.toLowerCase();return}if(f==='web'){if(!o.web)o.web=s;return}if(f==='iban'||f==='fax')return;if(f==='uid'){if(!o.uid&&/\d{5}/.test(s))o.uid=s;return}
    if(f==='mobil'||f==='festnetz'){if((s.match(/\d/g)||[]).length>=6){var M=s.match(/(?:\+|00)?\(?\d[\d\s().\/\-]{5,}\d/);if(M){tel.push({n:M[0].trim(),t:f});return}}else if(alIstName(s)<2){return}}
    if(f==='vorname'||f==='nachname'||f==='firma'){if(!o[f])o[f]=s.replace(/[\s,;]+$/,'');return}
    if(f==='name'){var nt=s.split(/\s*,\s*/),rs=[];if(nt.length>1&&!(nt.length===2&&alIstName(nt[1])===1&&nt[0].indexOf(' ')<0)){rs=nt.slice(1);s=nt[0]}if(!o.vorname&&!o.nachname)o._name=alAnrede(s,o);rs.forEach(function(y){U.push({s:y,z:x.z})});return}
    if(f==='plz'){o.plz=s;return}if(f==='ort'){var po=alPlzOrt(s,land);if(po&&po.plz){o.plz=o.plz||po.plz;o.ort=po.ort}else o.ort=s;return}
    U.push(x)});
  U=U.filter(function(x){if(/^[a-z0-9\-]+(?:\.[a-z0-9\-]+)*\.(?:ch|li|de|at|fr|it|es|nl|be|lu|com|net|org|info|biz|eu|swiss|shop|io|app|se|no|dk|fi|is|hr|si|cz|sk|pl|tr|mk|ru|uk|in|jp|tw|hk|th|ph|ng|za|ir|ly|af)$/i.test(x.s)){if(!o.web)o.web=x.s.toLowerCase();return false}return true});
  /* Telefonnummern ohne Bezeichnung */
  var kurz={'47':8,'45':8,'354':7,'852':8,'853':8,'352':8,'372':7,'65':8}[TELCC()]||0,mind=Math.min(8,kurz||8);
  U=U.filter(function(x){var s=x.s;x.s=s.replace(/(?:\+|\b00|\b0|\(0|\b)[\d(][\d\s().\/\-]{6,}\d/g,function(n){var d=n.replace(/\D/g,'');if(d.length<mind||d.length>15||/^\d{1,2}[./]\d{1,2}[./]\d{4}/.test(n.trim())||/^(19|20)\d\d-\d\d-\d\d/.test(n.trim()))return n;if(!/^\s*[+0(]/.test(n)&&d.length<Math.min(9,kurz||9))return n;
      if(/^\d{3}-\d{4}$/.test(n.trim()))return n;tel.push({n:n.trim(),t:null});return ' '}).replace(/\s+/g,' ').replace(/^[\s,;:.\-]+|[\s,;:]+$/g,'');
    if(x.s!==s)x.s=x.s.replace(/(?:^|\s)(?:tel|tél|telefon|phone|mobile|handy|natel|erreichbar(?: unter)?|unter|nummer|numéro|numero|meine|my|number|is|ist|тел)\.?:?\s*$/iu,'').trim();return !!x.s});
  tel.forEach(function(x){var mo=x.t==='mobil'||(x.t!=='festnetz'&&alMobil(x.n)!==false)||(x.t==='festnetz'&&alMobil(x.n)===true),n=x.n.replace(/\(0\)/,'').replace(/^00/,'+').replace(/\s+/g,' ').trim();if(mo&&!o.mobil)o.mobil=n;else if(!mo&&!o.festnetz)o.festnetz=n;else if(!o.festnetz&&o.mobil!==n)o.festnetz=n;else if(!o.mobil&&o.festnetz!==n)o.mobil=n});
  /* Begrüssung und Schluss */
  var W1=[];U.forEach(function(x){var s=x.s.replace(R.gruss,'').trim(),k,n;if(R.ich.test(s)){k=s.replace(R.ich,'');n=/^((?:\p{Lu}[\p{L}\p{M}'’\-]+\s+){1,3}?\p{Lu}[\p{L}\p{M}'’\-]+)\s+((?:\p{Ll}|\d).*)$/u.exec(k);
      if(n&&alIstName(alAnrede(n[1],{}))===2){W1.push(Object.assign({},x,{s:'hier '+n[1]}));W1.push(Object.assign({},x,{s:n[2].replace(/^(?:from|aus|von|de|da|di|fra|från|och|und|et|e|y|and|en|i|iz|z|od|из|од)\s+/iu,'')}));return}}W1.push(x)});U=W1;
  U=U.filter(function(x,i){var s=x.s,e=R.ende.test(s);if(e||R.dank.test(s)){s=s.replace(e?R.ende:R.dank,'').trim();x.ende=1}
    else if(R.gruss.test(s)){var g=s.replace(R.gruss,'').trim();if(!R.ich.test(g)&&alIstName(alAnrede(g.replace(/[.!]+$/,'').trim(),{})))g='';s=g}   /* «Hallo Herr Epprecht»: Das ist der Empfänger */
    if(R.ich.test(s)&&alIstName(alAnrede(s.replace(R.ich,'').replace(/[.!]+$/,'').trim(),{}))){s=s.replace(R.ich,'').replace(/[.!]+$/,'').trim();x.ich=1}
    x.s=s;return !!s});
  /* PLZ und Ort */
  if(!o.ort)U.some(function(x){var c=/^(?:г|гор)\.\s*(\p{Lu}.*)$/u.exec(x.s);if(c&&!/\d/.test(c[1])){o.ort=c[1].trim();x.s='';return true}return false});
  if(o.ort&&!o.plz)U.some(function(x){if(/^\d{5,6}$/.test(x.s)){o.plz=x.s;x.s='';return true}return false});
  if(!o.ort)U.some(function(x,i){if(x.f==='strasse'&&/^\d+$/.test(x.s))return false;var p=alPlzOrt(x.s,land),n=U[i+1];
    if(p&&p.plz&&p.ort&&p.ort.split(' ').length<=6){o.plz=o.plz||p.plz;o.ort=p.ort;if(p.str&&!o.strasse)o.strasse=p.str.trim();x.s=p.vor;x.po=1;return true}
    if(p&&p.plz&&!p.ort&&i){o.plz=o.plz||p.plz;var vo=U[i-1];if(vo&&!/\d/.test(vo.s)&&vo.s.length<40){o.ort=vo.s;vo.s=''}x.s='';return true}
    if(/^\d{4,6}$/.test(x.s)){var a=n&&!/\d/.test(n.s)?n:(i&&!/\d/.test(U[i-1].s)?U[i-1]:null);if(a){o.plz=x.s;o.ort=a.s.replace(/^(?:г\.?|м\.?)\s*/u,'');a.s='';x.s='';return true}}
    return false});
  U=U.filter(function(x){return x.s});
  /* Strasse */
  if(!o.strasse)U.some(function(x,i){var s=x.s;if(!alIstStr(s))return false;if(R.form.test(' '+s)&&!/\d/.test(s))return false;
    var h=/^(.*?\p{L}.*?\s\d{1,4}\s?[a-zA-Z]?)\s+(\p{Lu}.*)$/u.exec(s);   /* «Dorfstrasse 5 Winterthur» */
    var n=U[i+1];if(!/\d/.test(s)&&n&&alHausnr(n.s)){s+=' '+n.s.replace(/^(?:д\.?)\s*/iu,'');n.s=''}else if(!/\d/.test(s)&&i&&alHausnr(U[i-1].s)&&!U[i-1].po){s=U[i-1].s+' '+s;U[i-1].s=''}
    s=s.replace(/^.{0,40}?(?:adress\p{L}*|anschrift|address|indirizzo|dirección|osoite|naslov|адрес\p{L}*|ulica je)\s+(?:ist|lautet|is|est|è|es|är|er|on|je|jest)\s+(?=[\p{Lu}\d])/iu,'');
    /* Satz davor: «Ich wohne an der Dorfstrasse 5» */
    var w=/^(?:.*\s)?((?:an der|am|an|in der|im|at|à|au|en|in|bij|på|na|в|на)\s+)(\p{Lu}.*\d.*)$/u.exec(s);if(w&&s.split(' ').length>4)s=w[2];
    if(h&&!o.ort&&!/\d/.test(h[2])){s=h[1];o.ort=h[2]}
    var kl=/^((?:\p{Ll}[\p{L}'’]*\s+){1,5})(\p{Lu}.*\d.*)$/u.exec(s);if(kl&&!R.str.test(' '+kl[1]))s=kl[2];
    var iO=/^(.*\d\s?[a-zA-Z]?)\s+(?:in|à|a|en|i|v|w|в)\s+(\p{Lu}[\p{L}\p{M} .'’\-]{2,})$/u.exec(s);if(iO&&!o.ort){s=iO[1];o.ort=iO[2].trim()}
    U.slice(i+1,i+4).forEach(function(y){if(/^(?:кв|оф|корп|стр|apt|app|appt|stock|stiege|top|etage|daire|kat|d|flat|unit|bus)\.?:?\s*\d+\p{L}?$/iu.test(y.s)){s+=', '+y.s;y.s=''}});
    o.strasse=s.replace(/[\s,.;]+$/,'');x.s='';if(!o.ort&&n&&n.s&&!/\d/.test(n.s)&&n.s.split(' ').length<=3&&!alIstStr(n.s)&&n.z<=x.z+1&&(n.n>1||n.z>x.z)&&alIstName(n.s)<2&&!R.form.test(' '+n.s)){o.ort=n.s;n.s=''}return true});
  U=U.filter(function(x){return x.s});
  if(!o.strasse)U.some(function(x){if(/^(?:postfach|p\.?\s?o\.?\s?box|case postale|casella postale|apartado(?: de correos)?|postbus|box|postboks|pl)\s*\d+/iu.test(x.s)){o.strasse=x.s;x.s='';return true}return false});
  /* Firma: Rechtsform oder Gewerbe im Namen, sonst über die Mailadresse */
  var lokal=String(o.email||'').split('@')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),dom=String(o.email||'').split('@')[1]||o.web||'';dom=dom.replace(/^www\./,'').split('/')[0].split('.').slice(0,-1).join('').toLowerCase().replace(/[^a-z0-9]/g,'');
  var frei=/^(gmail|gmx|bluewin|hotmail|outlook|yahoo|icloud|web|live|sunrise|hispeed|proton|protonmail|me|msn|aol|orange|free|libero|mailru|yandex|tonline|seznam|wp|onet|qq|163)$/.test(dom);
  function plat(s){return s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  if(!o.firma){var F=null,Fp=0;U.forEach(function(x){var s=x.s,p=0;if(s.length>70||/[!?]$/.test(s)||x.ich)return;if(R.form.test(' '+s)||/株式会社|有限会社|合同会社|有限公司|บริษัท|จำกัด/.test(s))p=5;else if(s.split(' ').length<=6&&/^[\p{Lu}\d«"]/u.test(s)&&R.gew.test(' '+s)&&!R.titel.test(' '+s))p=3;
      if(p<5&&dom&&!frei&&dom.length>3){var a=plat(s).replace(/[^a-z0-9]/g,'');if(a&&(a===dom||(a.length>4&&(dom.indexOf(a)>=0||a.indexOf(dom)>=0))))p=Math.max(p,4)}if(p>Fp){Fp=p;F=x}});if(F){o.firma=F.s.replace(/[\s,;]+$/,'').replace(/^(?:firma|fa\.?)\s+/i,'');F.s=''}}
  U=U.filter(function(x){return x.s});
  /* Name */
  if(o._name){if(!o.vorname&&!o.nachname)alTeile(o._name,o)}
  else if(!o.nachname&&!o.vorname){var B=null,Bp=0;U.forEach(function(x,i){var q={},s=alAnrede(x.s.replace(/[.!]+$/,'').replace(/^(?:代表取締役|取締役|代表|店長|社長|部長|課長|總經理|总经理|經理|经理|業務)\s*/,'').trim(),q),p=alIstName(s);if(!p)return;if(q.anrede)p+=3;if(x.ich)p+=4;if(x.ende)p+=s.indexOf(' ')>0?2:0;if(i===0)p+=1;
        if(s.indexOf(' ')<0&&!/[\u3040-\u30ff\u4e00-\u9fff]/.test(s)&&!q.anrede&&!x.ich&&!(i===0&&U.length>1&&alIstName(U[1].s)===1&&U[1].z===x.z))p-=1.5;
        if(lokal&&!frei||lokal){var tr=plat(s).split(/[\s\-]+/).filter(function(w){return w.length>2&&lokal.indexOf(w)>=0}).length;p+=tr*2.5}
        if(p>Bp){Bp=p;B={x:x,s:s,q:q,i:i}}});
    if(B&&Bp>=1){var s1=B.s,nx=U[B.i+1];if(B.s.indexOf(' ')<0&&nx&&nx.z===B.x.z&&!B.q.anrede&&alIstName(nx.s)===1&&nx.s.indexOf(' ')<0){o.nachname=alGross(B.s);o.vorname=alGross(nx.s);nx.s=''}else alTeile(s1,o);if(B.q.anrede)o.anrede=o.anrede||B.q.anrede;B.x.s=''}}
  if(!o.vorname&&!o.nachname&&!o._name)U.some(function(x){if(x.ende)return false;var n=/(?:^|\s)(Herrn?|Frau|Familie|Fam\.|Mr\.?|Mrs\.?|Ms\.?|Mme|Monsieur|Madame|Signora?|Sig\.(?:ra)?|Señora?|Sra?\.)\s+((?:\p{Lu}[\p{L}'’\-]+(?:\s+(?=\p{Lu})|(?=$|[\s,.;:!?]))){1,3})/u.exec(x.s);if(!n)return false;var q={},m=alAnrede(n[1]+' '+n[2],q);if(!m||alIstName(m)<1)return false;alTeile(m,o);if(q.anrede)o.anrede=q.anrede;return true});
  delete o._name;['vorname','nachname','firma','strasse','ort'].forEach(function(k){if(o[k])o[k]=String(o[k]).replace(/\s+/g,' ').trim()});
  if(o.firma&&!o.vorname&&!o.nachname&&!o.anrede)o.anrede='Firma';
  if(o.plz)o.plz=String(o.plz).replace(/^(?:CH|D|A|F|I|L|B|FL)[- ]/,'').trim();
  if(land==='CH'&&/^\d{4}$/.test(o.plz||'')&&o.ort){try{var P=plzOrte(o.plz),p0=P.filter(function(x){return x.toLowerCase()===o.ort.toLowerCase()})[0];if(p0)o.ort=p0}catch(e){}}
  U.forEach(function(x){if(x.s&&!x.ende&&x.s.length>1&&!/^(?:ch|schweiz|switzerland|suisse|svizzera|deutschland|germany|österreich|austria|france|italia|liechtenstein)$/i.test(x.s)&&!R.titel.test(' '+x.s))rest.push(x.s)});o.rest=rest.join('\n');return o}
/* Wie viel wurde erkannt? */
function adrPunkte(o){return (o.nachname||o.vorname?1:0)+(o.firma?1:0)+(o.strasse?1:0)+(o.ort?1:0)+(o.mobil||o.festnetz?1:0)+(o.email?1:0)}


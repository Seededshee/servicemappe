L = {
'lang': 'pl',
'doc_title': 'David’s APP – instrukcja aplikacji',
'hdr': 'DAVID’S APP · INSTRUKCJA',
'foot': 'David’s APP · Instrukcja aplikacji · wersja {v} · stan na {d}',
'date': '26 grudnia 2026',
'sec_ueb': 'PRZEGLĄD',
'sec_grund': 'PODSTAWY',
'sec_arb': 'PRACA',
'sec_adm': 'ZESPÓŁ I DANE',
'sec_land': 'TWÓJ KRAJ',
'MERKE': 'ZAPAMIĘTAJ',
'TIPP': 'WSKAZÓWKA',
'ACHTUNG': 'UWAGA',
# Titelseite
'c_title': 'Cała praca<br>w jednym miejscu',
'c_sub': 'Instrukcja do David’s APP',
'c_intro': 'Dla sprzedawców, handlowców i usługodawców, którzy chcą sami panować nad swoją pracą, bez sekretariatu: klienci, terminy, zlecenia, faktury i e-maile w jednym miejscu, na komputerze i telefonie. Za darmo, bez abonamentu, a twoje dane zostają u ciebie.',
'c_ver': 'Wersja {v} · stan na {d}',
'c_note': 'Wszystkie nazwiska, adresy i kwoty w tej instrukcji są fikcyjne. Zrzuty ekranu pokazują niemiecki interfejs.',
# Seite 2
'p2_t': 'Aplikacja w skrócie',
'p2_l': 'Przyjąć zapytanie, ustalić termin, zapisać pracę, wystawić fakturę, odpowiedzieć na e-maile: wszystko w jednym miejscu i kilkoma dotknięciami, także bez internetu.',
'p2_flow': [('Klient','Kto?'),
            ('Zlecenie','O co chodzi?'),
            ('Wizyta serwisowa','Praca u klienta lub w warsztacie'),
            ('Faktura','Rozliczyć i dostać zapłatę')],
'p2_rel': 'Klient może mieć wiele zleceń. Zlecenie może mieć kilka wizyt serwisowych, ale tylko jedną fakturę.',
'p2_pc': 'Na komputerze',
'p2_pc_li': ['[[Neu erfassen]] u góry po lewej: wszystko nowe zaczyna się tutaj.',
             'Po lewej menu: Dziś, Kalendarz, Zlecenia, Klienci, E-mail, Faktury i więcej.',
             'U góry wyszukiwanie: nazwisko, telefon, adres, zlecenie, urządzenie lub data. Znajduje też funkcje aplikacji i miejsca w tej instrukcji.',
             '[(Jetzt sperren)] na dole po lewej, gdy odchodzisz.'],
'p2_hy': 'Na telefonie',
'p2_hy_li': ['Na dole pasek: Dziś, Kalendarz, Zlecenia, Klienci, Więcej.',
             'U góry po prawej [[+]] dla «{{Neu erfassen}}», obok koperta do e-maili.'],
'p2_merke': 'Bez abonamentu, bez konta u dostawcy, bez przycisku Zapisz: aplikacja od razu zapisuje każdy wpis na twoim urządzeniu.',
'p2_cap': 'Strona startowa «Dziś» na komputerze',
'toc': [('PODSTAWY',[(2,'Aplikacja w skrócie'),
         (3,'Pierwsze uruchomienie: konfiguracja'),
         (4,'Kody twojej firmy'),
         (5,'Firma, urządzenia i pracownicy'),
         (6,'Logowanie, blokada i strona startowa')]),
        ('PRACA',[(7,'Nowy wpis i klienci'),
         (8,'Zlecenie'),
         (9,'Wizyta serwisowa'),
         (10,'Nakład pracy i faktura'),
         (11,'E-mail przy kliencie'),
         (12,'Księgowość')]),
        ('ZESPÓŁ I DANE',[(13,'Zespół, kopia zapasowa i bezpieczeństwo'),
         (14,'Pojęcia w skrócie')]),
        ('TWÓJ KRAJ',[(15,'Co aplikacja potrafi w twoim kraju')])],
# Seite 3
'p3_t': 'Pierwsze uruchomienie: konfiguracja',
'p3_l': 'Przy pierwszym uruchomieniu aplikacja jest pusta. W kilka minut jest gotowa dla twojej firmy: nazwa, hasło, gotowe. Nie ma kodów fabrycznych ani konta u dostawcy.',
'p3_cap': ['Puste urządzenie', 'Konfiguracja'],
'p3_steps': ['Otwórz aplikację. Na pustym urządzeniu pojawia się «{{Gerät einrichten}}».',
             'Dotknij [[Neu anfangen]]. Dotyczy to także pracy w pojedynkę.',
             'Wpisz imię i nazwisko oraz dwa razy hasło: co najmniej 8 znaków, jedna wielka litera i jeden znak specjalny.',
             '[[Weiter]]. Aplikacja pokaże twój osobisty **kod odzyskiwania**. Zapisz go lub wydrukuj, potem [(Ist gesichert)].',
             'Gotowe: na «{{Heute}}» prowadzą cię trzy kroki: wpisz firmę, klientów, pierwszą fakturę lub pierwsze zlecenie. To urządzenie to **Urządzenie 1**, twoje główne urządzenie. To, czego jeszcze brakuje, pojawi się potem na liście «{{Noch einrichten}}».'],
'p3_achtung': 'Bez hasła i kodu odzyskiwania nikt nie dostanie się już do danych. Nie ma tylnych drzwi, nawet dla twórców aplikacji.',
'p3_tipp': 'Do **istniejącej** firmy dołączasz przez «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» lub «{{Neuer Mitarbeiter}}».',
'p3_h1': 'Do czego służy kod odzyskiwania?',
'p3_t1': 'Każda osoba ma własny kod. Ustawisz nim nowe hasło, gdy je zapomnisz, i otworzysz kopię zapasową na nowym urządzeniu. Nowy kod utworzysz w każdej chwili w {{Einstellungen › Mein Profil}}.',
'p3_h2': 'Aplikacja szyfruje wszystko',
'p3_t2': 'Dane są zapisane na twoim urządzeniu w postaci zaszyfrowanej. Bez logowania nie da się ich odczytać. Nie trzeba konta u dostawcy ani serwera.',
# Seite 4
'p4_t': 'Kody twojej firmy',
'p4_l': 'Jeśli pracujesz sam, wystarczy twój kod odzyskiwania. Dla zespołu tworzysz jeden raz dwa kody: na wypadek awarii, dla nowych pracowników i do kopii zapasowych.',
'p4_cap': ['Wskazówka u góry strony', 'Zapisywanie kodów'],
'p4_th': ['KOD', 'DO CZEGO'],
'p4_rows': [('**Klucz główny**<br>20 znaków','Awaria: ustawić nowe hasło («{{Notfall mit Generalschlüssel}}») i funkcje specjalne.'),
            ('**Klucz odzyskiwania**<br>16 cyfr','Otwiera kopie zapasowe i plik ratunkowy. Przywraca wszystko na nowym urządzeniu.')],
'p4_steps': ['U góry pojawia się «Jeszcze brak własnych kodów». Dotknij [(Jetzt erzeugen)].',
             'Zapisz oba kody **ręcznie na papierze**, razem z identyfikatorem i datą.',
             '[[Notiert, weiter]], potem dla kontroli przepisz oba kody z papieru i dotknij [[Codes ändern]].'],
'p4_merke': 'Kody są pokazywane tylko ten jeden raz. Aplikacja nie zapisuje ich jawnie. Nowe kody są później dostępne w Admin › Kody; potrzebujesz do tego aktualnych.',
'p4_achtung': 'Przechowuj papier bezpiecznie, np. w sejfie. Nigdy go nie fotografuj, nie wysyłaj e-mailem ani przez czat.',
# Seite 5
'p5_t': 'Firma, urządzenia i pracownicy',
'p5_l': 'Na początku wpisujesz swoją firmę. Kolejne urządzenia i pracownicy dochodzą, gdy ich potrzebujesz.',
'p5_cap': ['Admin › Bilans i firma › Firma', 'Edycja danych'],
'p5_h': 'Twoja firma',
'p5_p': 'W **Admin › Bilans i firma › Firma** [(Bearbeiten)]: nazwa firmy, adres, telefon, stawka VAT i numer VAT. Nazwa i adres pojawiają się u góry wszystkich formularzy, faktur i listów. Szybciej: [(Alte Rechnung einlesen)], aplikacja przejmie nazwę, adres i IBAN.',
'p5_li': ['**QR-faktura**: wpisz IBAN lub QR-IBAN firmy (konta w Szwajcarii i Liechtensteinie). Wtedy każda faktura ma część płatniczą z kodem QR.',
          '**Płatność online**: link do płatności (np. Stripe lub PayPal) i adres krypto tuż pod IBAN-em. Faktura pokazuje dla każdego kod QR.',
          '**Logo i kolory**: w {{Admin › Grafische Elemente}}. Logo pojawia się u góry dokumentów.',
          '**Ceny**: stawki godzinowe, dojazd według miejsca i ryczałty w {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Nowe ceny i stawki dotyczą tylko nowych pozycji. Gotowe faktury pozostają bez zmian.',
'p5_h2': 'Nowi pracownicy',
'p5_steps': ['Na głównym urządzeniu: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. Aplikacja tworzy zaproszenie (plik Einladung_….txt lub kod QR).',
             'Na nowym urządzeniu: strona logowania › [(Neuer Mitarbeiter)] › wczytać lub sfotografować zaproszenie.',
             'Osoba sama wybiera hasło. Co może widzieć i edytować, ustalasz w {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Synchronizacja kilku urządzeń',
'p5_p3': 'Każde urządzenie przechowuje wszystkie dane. Aby wszystkie miały ten sam stan, urządzenia się synchronizują: kodem QR z urządzenia na urządzenie, przez plik lub automatycznie przez własny serwer (Admin › Synchronizacja i urządzenia).',
'p5_tipp': 'Urządzenie 1 jest urządzeniem głównym. Na nim zbiegają się kopie zapasowe i zatwierdzenia. Trzymaj je w biurze. Jeśli dwa urządzenia zmieniają jednocześnie to samo zlecenie, zostają obie zmiany.',
# Seite 6
'p6_t': 'Logowanie, blokada i strona startowa',
'p6_l': 'Na co dzień potrzebujesz trzech rzeczy: logowania, blokady i strony startowej «Dziś».',
'p6_cap': ['Logowanie', 'Strona startowa «Dziś»'],
'p6_h1': 'Logowanie',
'p6_steps': ['Wybierz nazwę logowania (kto skonfigurował aplikację, nazywa się «Admin») i wpisz hasło.',
             '[[Anmelden]]: trafiasz na «{{Heute}}».',
             'Nie pamiętasz hasła? Kodem odzyskiwania sam ustawisz nowe.'],
'p6_h2': 'Blokada',
'p6_p2': '[(Jetzt sperren)] od razu zamyka aplikację (komputer: u dołu po lewej, telefon: w «Więcej»). Nieużywana blokuje się sama po kilku minutach. Potem wystarczy odcisk palca (Android) lub krótki PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Zapisywanie i pomoc',
'p6_p3': 'Nie ma przycisku zapisu. Aplikacja zapisuje każdy wpis od razu, nawet bez internetu. Mały **?** obok tekstów krótko wyjaśnia, o co chodzi. ⋯ u góry po prawej otwiera kolejne funkcje.',
'p6_h4': 'Strona startowa «Dziś»',
'p6_li': ['**Wyszukiwanie**: klient, telefon, adres, zlecenie, urządzenie lub data. Znajduje też funkcje aplikacji i miejsca w tej instrukcji.',
          '**Obszar**: Wszystko, Sklep, Serwis lub Biuro.',
          '**W toku**: rozpoczęte już wizyty serwisowe. Dotknij, aby pracować dalej.',
          '**Dziś, Jutro**: twoje terminy. **Do zrobienia w biurze**: zapytania, zamówienia, faktury.'],
'p6_achtung': 'Twoje hasło należy tylko do ciebie. Nigdy go nie przekazuj.',
# Seite 7
'p7_t': 'Nowy wpis i klienci',
'p7_l': 'Wszystko, co nowe, zaczyna się od «Nowy wpis» (na telefonie [[+]]). Aplikacja pyta potem o klienta.',
'p7_cap': ['Nowy wpis', 'Karta klienta'],
'p7_th': ['CO SIĘ DZIEJE?', 'DROGA'],
'p7_rows': [('Praca u klienta lub w warsztacie, teraz lub z terminem','Wizyta serwisowa'),
            ('Przyjęcie zapytania, sprzedaż, zamówienie lub urządzenie do naprawy','Sklep'),
            ('Tylko wystawić fakturę, bez zlecenia','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Szybko coś zanotować, zlecenie później','Wpis w kalendarzu'),
            ('Klient chce mniej więcej znać koszty','Pierwszy przegląd'),
            ('Jest już karta zlecenia (papier lub skan)','Ze zdjęcia lub Z pliku')],
'p7_h': 'Wyszukiwanie i dodawanie klientów',
'p7_steps': ['Najpierw szukaj: nazwisko, telefon, adres lub nr klienta.',
             'Znaleziony? Dotknij go. Karta klienta pokazuje kontakt, e-maile i zlecenia.',
             'Nie znaleziony? [(Kunde erfassen)]: na początek wystarczy nazwisko, firma lub numer telefonu. [(Adresse einfügen)] wypełnia pola ze skopiowanej wiadomości, [(Visitenkarte)] ze zdjęcia.'],
'p7_p': 'Na karcie klienta: [[Neuer Auftrag für diesen Kunden]]. Język dokumentów dotyczy formularzy, faktur i e-maili tego klienta. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Najpierw szukaj, potem dodawaj. Zmiany w danych klienta obowiązują od razu dla wszystkich jego zleceń.',
# Seite 8
'p8_t': 'Zlecenie',
'p8_l': 'Zlecenie spina wszystko: klienta, urządzenia, terminy, dokumenty, e-maile i fakturę.',
'p8_cap': 'Zlecenie na komputerze',
'p8_li': ['**Pasek statusu u góry**: rodzaj · rozliczenie · status, np. «Serwis na miejscu · Rozliczenie otwarte · W toku».',
          '[[Start]] rozpoczyna wizytę serwisową i uruchamia zegar.',
          '⋯ otwiera rozliczenie, status i Administracja/Dokumenty (notatki, dokumenty, archiwum).',
          '**Zakładki**: Przegląd, Terminy, Urządzenia, Historia. «Urządzenia» to jedna lista na urządzenia klienta, zamówione rzeczy i materiał.',
          '**Następny krok**: aplikacja mówi, co dalej.'],
'p8_h1': 'Status',
'p8_p1': 'Otwarte › Zaplanowane › W toku › Zakończone › Faktura wysłana › Zapłacone. Status sam podąża za wizytami serwisowymi i fakturą.',
'p8_h2': 'Rozliczenie',
'p8_p2': 'Raz na zlecenie, najpóźniej przed zakończeniem: kto płaci? Faktura, gwarancja, przedłużona gwarancja lub gest dobrej woli. Przy fakturze: kosztorys tak czy nie.',
'p8_tipp': 'Zakończone za wcześnie? Dotknij statusu na pasku statusu i wybierz «Otwórz ponownie». Wszystkie dane zostają.',
# Seite 9
'p9_t': 'Wizyta serwisowa',
'p9_l': 'Wizyta serwisowa to formularz do pracy. Przechodzisz go sekcja po sekcji; aplikacja zapisuje na bieżąco.',
'p9_cap': 'Sekcja 1 z 11',
'p9_li': ['U góry sekcja, np. «1 / 11 Klient i termin». Dotknij, aby zobaczyć wszystkie sekcje.',
          'Pasek pokazuje, ile jest zrobione. Strzałka prowadzi do następnej sekcji.',
          'Sekcja nie dotyczy? Dotknij «nie dotyczy». Formularz pokaże wtedy «nie dotyczy».',
          'Wolisz jak na papierze? [(Stattdessen mit dem Formular)]. To, co wpisano, zostaje.'],
'p9_th': ['FORMULARZ', 'GDZIE', 'SZCZEGÓLNE'],
'p9_rows': [('Zlecenie serwisowe','u klienta','na jednej stronie: prace, czas, materiał, podpis. «{{Ausführlich}}» pokazuje wszystkie sekcje.'),
            ('Raport serwisowy','u klienta','szczegółowo: błąd, sieć, wynik'),
            ('Raport warsztatowy','w warsztacie','przyjęcie i zwrot; czas wpisz później zamiast zegara'),
            ('Instalacja i przekazanie','u klienta','instalacja, urządzenia, połączenia, sieć, automatyka domowa, przekazanie')],
'p9_h': 'Podpis i zakończenie',
'p9_steps': ['Zatrzymaj zegar (sekcja «Czas» lub u góry po prawej).',
             'Sekcja «Podpis»: pokaż formularz na pełnym ekranie, klient podpisuje palcem.',
             '[[Servicegang abschliessen]]. Formularz zostanie zapisany jako PDF w Administracja/Dokumenty.'],
'p9_tipp': 'Klient nie może podpisać? «Kontynuuj bez podpisu». Zostanie to odnotowane na formularzu.',
'p9_merke': 'Nie musisz wypełniać wszystkiego naraz. Przerwanie to żaden problem: dane są zapisane.',
# Seite 10
'p10_t': 'Nakład pracy i faktura',
'p10_l': 'Z zapisanej pracy kilkoma dotknięciami powstaje faktura, z twoim logo i w języku klienta.',
'p10_cap': 'Więcej › Faktury',
'p10_h1': 'Nakład pracy i koszty',
'p10_li': ['W zleceniu [(Zum Aufwand)]: prace przygotowawcze, prace końcowe i suma, w godzinach i pieniądzach.',
           'Wybierz stawkę godzinową, dojazd z czasem i miejscem, potem materiał, ceny i inne pozycje kosztów.'],
'p10_h2': 'Faktura',
'p10_steps': ['Zlecenie zakończone? Rozliczenie › sprawdzić fakturę. Szkic podąża za zleceniem, dopóki nie powstanie PDF.',
              'Wysłać e-mailem z PDF lub odnotować wysyłkę. Przy połączonym koncie e-mail wychodzi prosto z aplikacji. W Szwajcarii i Liechtensteinie, przy zapisanym IBAN, ma część płatniczą QR.',
              'Zapłata przyszła: [[Als bezahlt markieren]]. Po terminie: wybierz 1. lub 2. upomnienie i wyślij ponownie.'],
'p10_direkt': 'Bez zlecenia: [[+]] › {{Rechnung schreiben}} › klient › pozycje › PDF.',
'p10_h3': 'Strona «Faktury»',
'p10_p3': 'W Więcej › Faktury widzisz, które faktury trzeba jeszcze wysłać, gdzie płatność jest otwarta i co ostatnio zapłacono.',
'p10_h4': 'Płatności i podatki',
'p10_p4': 'W {{Admin › Rechnungswesen}} wczytujesz plik z banku (camt.053 lub camt.054). Aplikacja przypisuje płatności do faktur po tytule płatności. Obrót i VAT są w {{Admin › Bilanz & Firma}}.',
'p10_merke': 'Na dokumentach dla klientów zawsze widnieje nazwa twojej firmy, nigdy nazwisko pracownika.',
# Seite 11: E-Mail
'pm_t': 'E-mail przy kliencie',
'pm_l': 'Twoje e-maile trafiają do aplikacji i lądują przy właściwym kliencie i zleceniu. Odpowiedź, potwierdzenie terminu czy wysłanie faktury to kilka dotknięć.',
'pm_cap': ['Skrzynka odbiorcza', 'E-mail z klientem'],
'pm_steps': ['Koperta u góry otwiera «{{E-Mail}}». Za pierwszym razem wpisz adres, nazwę i hasło, potem [[Anmelden und prüfen]].',
             'Aplikacja pobiera nowe e-maile przy starcie, a potem co 5 minut. Liczba na kopercie pokazuje, ile jest nowych.',
             'Nowy e-mail ołówkiem na dole po prawej. Szablony wstawiają zwrot, termin i podpis, w języku klienta.'],
'pm_merke': 'Aplikacja na Androida, Windows i Maca łączy się bezpośrednio z dostawcą (IMAP lub POP3, plus SMTP). W przeglądarce i na iPhonie odbywa się to przez własny serwer. Gmail i Microsoft celowo nie są obsługiwane; dla nich jest [(Mit Mail-App senden)].',
'pm_h1': 'Klient i zlecenie',
'pm_p1': 'Aplikacja przypisuje sama: do klienta po jego adresie, do zlecenia, gdy ktoś odpowie na twój e-mail lub numer zlecenia jest w temacie. W innym razie dotknij w e-mailu [(Zuordnen)]. [(Als Auftrag übernehmen)] od razu zamienia zapytanie w zlecenie.',
'pm_h2': 'Szukanie',
'pm_p2': 'Wyszukiwanie u góry po prawej znajduje e-maile po nazwisku, firmie, nr klienta lub numerze zlecenia. Pod spodem są pasujący klienci i zlecenia: dotknięcie pokazuje wszystkie ich e-maile, [(Alle zuordnen)] od razu przypisuje pozostałe.',
'pm_tipp': 'Każdy e-mail widać też przy kliencie i w historii zlecenia, razem z wysłanymi. Tak od razu widzisz, co ustalono.',
'pm_h3': 'Faktury i okólniki',
'pm_p3': 'Faktury, upomnienia i kosztorysy wychodzą z PDF prosto ze zlecenia; kopia zostaje w «{{Gesendet}}». Okólnik dociera do wielu klientów naraz jako ukryta kopia, bezpośrednio z twojego konta lub aplikacją pocztową. Reklama tylko do klientów, którzy wyrazili zgodę. Jeśli chcesz, aplikacja sama wysyła przypomnienia o terminach: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Księgowość',
'bu_l': 'Aplikacja proponuje księgowania, ty je potwierdzasz. Bilans i rachunek wyników powstają przy okazji.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Skonfiguruj raz w {{Admin › Bilanz & Firma › Bilanz}}. Własne słowo-klucz chroni twoje księgi.',
             'W «{{Vorschläge}}» czekają faktury, płatności i wydatki. Sprawdź, potem [[Ausgewählte buchen]].',
             'Faktura lub paragon: [(Beleg fotografieren)] albo [(Datei wählen)]. Aplikacja odczyta je sama, bez internetu, także papierowe paragony. Krótko sprawdź, potem zaksięguj. W drodze: [(Beleg)] pod **+**, sfotografować i odłożyć, zaksięgować później.',
             'Wybierz wyciąg bankowy (camt.053) jako plik: aplikacja rozpozna wpłaty klientów i płatności dla dostawców.'],
'bu_merke': 'Księgowane jest tylko to, co potwierdzisz. Jeśli faktura później się zmieni, aplikacja zaproponuje korektę.',
'bu_h1': 'Dowody i dostawcy',
'bu_p1': 'Dowód pozostaje zaszyfrowany przy księgowaniu. Nieopłacone faktury dostawców są na liście z terminem; aplikacja uwzględnia skonto. Gdy faktura przyjdzie e-mailem, dotknij tam [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'Paragony i faktury na papierze aplikacja czyta bez AI. AI pomaga dodatkowo przy piśmie ręcznym i trudnych zdjęciach: na twoim komputerze (Ollama) lub u dostawcy z twoim kluczem; wtedy zdjęcie trafia do tego dostawcy.',
'bu_h3': 'Dla biura rachunkowego',
'bu_p3': 'W «{{Abschluss und Archiv}}» wszystko jest gotowe: księgowania dla Banana, Abacus lub bexio, dziennik, bilans i dowody jako pliki.',
'bu_tipp': 'Bez obowiązku VAT: w ustawieniach propozycji wybierz, że aplikacja nie wydziela VAT.',
# Seite 13
'p11_t': 'Zespół, kopia zapasowa i bezpieczeństwo',
'p11_l': 'Gdy pracujesz z innymi, każdy widzi tylko to, co pasuje do jego pracy. Dane zabezpieczasz jednym kliknięciem.',
'p11_cap': 'Firma i ustawienia',
'p11_th': ['CO', 'ADMIN', 'PRACOWNIK', 'PRAKTYKANT'],
'p11_rows': [('Przeglądanie i edycja: Dziś, Kalendarz, Klienci i Zlecenia',1,1,1),
             ('Nowy wpis, wypełnianie wizyt serwisowych, zbieranie podpisów',1,1,1),
             ('Własna rejestracja czasu i własne wydatki',1,1,1),
             ('Pisanie e-maili, wysyłanie faktur i upomnień',1,1,0),
             ('Ustalanie cen i VAT, uzgadnianie płatności, bilans',1,0,0),
             ('Użytkownicy, firma, kopia zapasowa, archiwum, usuwanie, protokół',1,0,0)],
'p11_h1': 'Kopia zapasowa',
'p11_p1': 'Admin › Dane i archiwum › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). Na nowym urządzeniu ten plik i twój kod odzyskiwania przywracają wszystko, a przy kodach firmy klucz odzyskiwania. Jeśli system usunie dane, bo pamięć jest prawie pełna, aplikacja przywróci je z drugiej kopii na urządzeniu. Kopia zapasowa jest nadal potrzebna.',
'p11_h2': 'Nowa wersja',
'p11_p2': 'Ustawienia › Wersja aplikacji. Instalować można tylko wersje podpisane kluczem wydawcy. Synchronizacja rozsyła potem wersję na wszystkie urządzenia. Tam [(App für andere Geräte)] pokazuje pliki do pobrania dla Androida, Windows i Maca.',
'p11_h3': 'Ulotka bezpieczeństwa',
'p11_p3': 'W Admin › Dane i archiwum aplikacja tworzy poufną ulotkę ze wszystkimi funkcjami specjalnymi do logowania, synchronizacji i nagłych wypadków. Wydrukuj ją i przechowuj razem z kodami.',
'p11_merke': 'Gdy odchodzisz, dotknij «{{Jetzt sperren}}». Hasła ani kodów nigdy nie przekazuj.',
# Seite 14
'p12_t': 'Pojęcia w skrócie',
'p12_l': 'Najważniejsze pojęcia aplikacji, według tematu.',
'p12_rows': [('Zlecenie','Wszystko o jednej sprawie klienta: numer, wizyty serwisowe, dokumenty, e-maile i jedna faktura.'),
             ('Wizyta serwisowa','Jedno zadanie z formularzem, czasem i podpisem.'),
             ('Sprawa do załatwienia','Oddzwonienie, wsparcie lub reklamacja z terminem.'),
             ('Nakład pracy','Czas, materiał i koszty zlecenia.'),
             ('Pierwszy przegląd','Niewiążący szacunek kosztów bez zlecenia.'),
             ('Kosztorys','Cena z góry i na piśmie.'),
             ('Gest dobrej woli','Dobrowolnie za darmo, bez gwarancji. Potrzebny powód i kto to zatwierdził.'),
             ('Przedłużona gwarancja','Dodatkowa gwarancja ponad okres ustawowy.'),
             ('Okólnik','Jeden e-mail do wielu klientów naraz, jako ukryta kopia.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Odwiedzający twoją stronę wybierają wolny termin; ty potwierdzasz go w aplikacji.'),
             ('Synchronizacja','Urządzenia wymieniają zmiany: kodem QR, plikiem lub przez serwer.'),
             ('Urządzenie 1','Główne urządzenie, na którym aplikację skonfigurowano jako pierwszą.'),
             ('Kod odzyskiwania','Osobisty: na wypadek zapomnianego hasła i do kopii zapasowej.'),
             ('Klucz główny','Kod firmy na wypadek awarii i do funkcji specjalnych.'),
             ('Klucz odzyskiwania','Kod firmy do kopii zapasowych i pliku ratunkowego.')],
# Seite 15: Land
'pl_t': 'Co aplikacja potrafi w twoim kraju',
'pl_l': 'Ustaw kraj firmy w {{Admin › Sprache & Währung}}. Wtedy upomnienia, informacje prawne i stawki VAT będą pasować. We wszystkich krajach: kilka stawek VAT na fakturze, rozliczenie VAT, e-faktura (UBL, Peppol), wczytywanie plików bankowych.',
'pl_th': ['KRAJ', 'W APLIKACJI'],
'pl_rows': [('Polska','VAT 23 / 8 / 5 / 0 %, waluta PLN. KSeF jest obowiązkowy (duże firmy od 1.2.2026, pozostałe od 1.4.2026). Aplikacja nie tworzy FA(3) i niczego nie wysyła: fakturę wystaw w bezpłatnej Aplikacji Podatnika KSeF. Dokumenty po polsku i angielsku.'),
            ('Inne kraje','Dokumenty po polsku lub w języku klienta, dowolnie ustawiane stawki podatku, upomnienia z neutralną informacją prawną.')],
'pl_box': 'Aplikacja liczy i dokumentuje, ale niczego nie zgłasza urzędom i nie jest kasą fiskalną. Sprawy podatkowe wyjaśnij z księgowym.',
'pl_h': 'Gotowe w sześciu krokach',
'pl_steps': ['Pobierz aplikację z **github.com/Seededshee/servicemappe**: na Androida, Windows i Maca lub jako plik do przeglądarki.',
             'Konfiguracja: wybierz nazwę i hasło, zapisz kod odzyskiwania.',
             'Wpisz firmę: nazwę, adres, NIP, dane bankowe i logo.',
             'Wybierz kraj, język i walutę w {{Admin › Sprache & Währung}}.',
             'Połącz konto e-mail: koperta u góry.',
             'Wpisz pierwszego klienta i zaczynaj.'],
'p12_b1h': 'WOLNE OPROGRAMOWANIE',
'p12_b1': 'David’s APP to wolne oprogramowanie w domenie publicznej (Unlicense). Możesz je bezpłatnie używać, zmieniać i rozpowszechniać. Jest dostarczane bez gwarancji.',
'p12_b2h': 'TWOJE DANE',
'p12_b2': 'Dane zostają na twoich urządzeniach. Aplikacja nie wymaga konta u dostawcy. Własny serwer do synchronizacji jest możliwy, ale niekonieczny.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Bez IBAN** (za granicą): w tym samym polu wpisz bank i numer konta; tekst pojawi się tak na fakturze. Wiersz pod nazwą firmy też piszesz sam.']
L['pl_l']=L['pl_l']+' Jeśli brakuje twojego kraju, wybierz «{{Anderes Land}}» i sam wpisz stawkę podatku i walutę. Aplikacja zapisuje kwoty tak, jak jest przyjęte w kraju (1,234.50 lub 1.234,50); do 5 rappenów zaokrągla tylko we frankach szwajcarskich.'
L['p10_p4']=L['p10_p4']+' Jeśli klient po upomnieniu zapłaci też opłatę za upomnienie i odsetki za zwłokę, aplikacja i tak rozpozna płatność.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Przeprowadzka**: gdy firma się przenosi albo zmienia kraj i walutę, ustaw datę obowiązywania w {{Admin › Bilanz & Firma › Umzug}}. Wcześniejsze zlecenia są dalej liczone i drukowane jak dotąd.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Praca i materiał są na jednej fakturze; osobne fakturowanie ustawia się w sekcji «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' Zapłacona faktura już się nie zmienia: to, co dojdzie później, widnieje jako «{{Noch nicht verrechnet}}» i jednym dotknięciem trafia na drugą fakturę.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Dwa zlecenia, jedna faktura: w zleceniu [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Plik dla serwera aplikacja tworzy sama: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Potem każdy wiersz pokazuje własną walutę; w {{Admin › Bilanz & Firma › Umsatz & Steuern}} wybierasz wzór.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Drobny materiał dostaje stałą cenę w {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} pokazuje na górze, co się nie zgadza: zaległe faktury, wykonane prace bez faktury, pieniądze z banku bez faktury. Niżej są bieżące liczby i kwartały, także jako PDF. Na fakturach w dół zaokrąglana jest tylko suma.'

# 2.41.1 Inhalt
L['p11_h4']='Zasady w zespole'
L['p11_p4']='To, co pracownicy wpisują w czasie ręcznie, obowiązuje dopiero po zatwierdzeniu przez admina; to, co odbito, obowiązuje od razu. Wydatki wpisuje się w bieżącym miesiącu. W {{Frühere Stände}} admin przywraca listę produktów z jednego z ostatnich 14 dni; gdy stan magazynowy spadnie poniżej 5 sztuk, aplikacja przypomina o zamówieniu.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('prace przygotowawcze, prace końcowe','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} i {{Partner}} są osobno; każdy wpis może mieć kilka adresów e-mail.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: swoją branżę wybierasz w {{Einstellungen}} › {{Das braucht die Firma}}. Wizyta serwisowa pyta wtedy o to, co potrzebne, w warsztacie np. o numer rejestracyjny i przebieg, i podaje własne szablony dla Diagnoza i {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: w {{Einstellungen}} prowadzisz do 5 firm. Każda ma własną pamięć i własnych użytkowników.']
L['bu_p3']=L['bu_p3']+' W {{Admin › Rechnungswesen}} › {{Ausgaben}} wpisujesz wydatki jednorazowe i powtarzające się. {{Auswertung}} pokazuje zysk, {{Kontrolle}} najbliższe tygodnie.'
_r=('{{Lohn und Personalangaben}}','Płaca, dane osobowe i umowy są zaszyfrowane przy pracowniku; widzi je tylko ten, kto zna hasło kluczowe bilansu.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Nowe kody są później dostępne w {{Admin › Codes}}; wystarczą do tego dotychczasowy klucz główny i twoje hasło.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Otwiera się twoim kontem admina; pracownicy nic z tego nie widzą.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Płaca, dane osobowe i umowy są zaszyfrowane przy pracowniku; widzi je tylko admin.'),('{{Nummern}}','W {{Admin › Firma › Nummern}} ustalasz dla każdego rodzaju, co stoi przed numerem i za nim.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='W nowej firmie część funkcji jest zablokowana, dopóki nie wpiszesz branży, danych firmy i cen. Dotknięcie prowadzi we właściwe miejsce. W {{Admin › Firma › Das braucht die Firma}} wyłączasz to, czego nie potrzebujesz; nic nie jest usuwane.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='W {{Einstellungen}} każdy wybiera: {{Hell}}, {{Dunkel}}, {{Regenbogen}} lub {{Wie Gerät}}, a do tego kolor. Własny obraz za logowaniem jest możliwy, jeśli admin na to pozwoli.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Jest ważne 2 godziny.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Logowanie hasłem startowym.'
L['p5_steps'].insert(2,'Aplikacja otwiera się po pierwszej synchronizacji: przez serwer lub z innym urządzeniem.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Zablokuj urządzenie**: Aplikacja zamyka się tam i może ją otworzyć tylko admin. Inne firmy na urządzeniu pozostają otwarte.<br>**Ukryj tam firmę**: Nie można jej tam już wybrać na stronie logowania. Kto zna jej nazwę, otworzy ją przez „Więcej › Otwórz inną firmę”.<br>Obowiązuje, gdy tylko urządzenie następnym razem się zsynchronizuje.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'pl',['Gotowe. Plusem u góry po prawej dodasz zlecenia, klientów i faktury.', 'Jako zamknięty plik z własnym hasłem', 'Przechowuj ten plik i jego hasło osobno. Kto ma oba, ma dostęp do wszystkich danych.', 'Albo najpierw zakończ i wypełnij rozliczenie później.', 'Powiązane zlecenie ze wszystkim, osobne rozliczenie', 'Wybór pozycji, własne teksty, własny numer', 'W formularzu jest kreska', 'Katalog zmienia tylko admin. Twoja propozycja trafi do niego.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'pl',['Przelicz pieniądze w kasie. Aplikacja powie, czy się zgadza.', 'Wszystkie stany na jednej stronie: konta bankowe, kasa, karta.', 'Wpisz raz stan każdego konta. Potem aplikacja liczy dalej.', 'Wymaga własnego serwera, ze względu na kurs dnia', 'Każda płatność z kursem oraz stan na 31.12.', 'Każdy dzień zapisuje się sam. Potem zmienia się już tylko to, co potwierdzi admin.', 'Do naprawy potrzebny jest kosztorys.', 'Podpis obowiązuje także za dni, w których klienta nie było na miejscu.', 'Jest wyróżnione przy podpisie i na raporcie. Puste oznacza: bez zdania.', 'Widoczne przy podpisie. Są też dołączone do każdego raportu.', 'Albo najpierw zakończ i wypełnij rozliczenie później.', 'Język i waluta', 'Firma', 'Wszyscy dotykają pliku i wybierają David’s APP.', 'Kto sam coś zmienił, też raz wysyła.', 'Wszystkie urządzenia synchronizują się same, bez własnego serwera. Wystarczy skrzynka e-mail, najlepiej tylko do tego.', 'Dodatkowe godziny liczą się dopiero, gdy admin je zatwierdzi.', 'Wystarczy wpisać raz. W te dni wszyscy mają wolne.'])

L = {
'lang': 'en',
'doc_title': 'David’s APP – App guide',
'hdr': 'DAVID’S APP · GUIDE',
'foot': 'David’s APP · App guide · Version {v} · As of {d}',
'date': '26 December 2026',
'sec_ueb': 'OVERVIEW',
'sec_grund': 'BASICS',
'sec_arb': 'WORKING',
'sec_adm': 'TEAM AND DATA',
'sec_land': 'YOUR COUNTRY',
'MERKE': 'REMEMBER',
'TIPP': 'TIP',
'ACHTUNG': 'CAUTION',
# Titelseite
'c_title': 'Your work<br>in one place',
'c_sub': 'Guide to David’s APP',
'c_intro': 'For salespeople, traders and service providers who want to keep their work under control themselves, without a secretary: customers, appointments, orders, invoices and email in one place, on PC and phone. Free, no subscription, and your data stays with you.',
'c_ver': 'Version {v} · As of {d}',
'c_note': 'All names, addresses and amounts in this guide are fictitious. Screenshots show the German interface.',
# Seite 2
'p2_t': 'The app at a glance',
'p2_l': 'Take a request, plan an appointment, record the work, write the invoice, answer emails: all in the same place and in a few taps, even without internet.',
'p2_flow': [('Customer','Who?'),
            ('Order','What is it about?'),
            ('Service visit','The work at the customer’s or in the workshop'),
            ('Invoice','Bill and get paid')],
'p2_rel': 'A customer can have many orders. An order can have several service visits, but only one invoice.',
'p2_pc': 'On the PC',
'p2_pc_li': ['[[Neu erfassen]] at the top left: everything new starts here.',
             'Menu on the left: Today, Calendar, Orders, Customers, Email, Invoices and more.',
             'Search at the top: name, phone, address, order, device or date. It also finds functions of the app and passages in this guide.',
             '[(Jetzt sperren)] at the bottom left when you step away.'],
'p2_hy': 'On the phone',
'p2_hy_li': ['Bar at the bottom: Today, Calendar, Orders, Customers, More.',
             '[[+]] at the top right for «{{Neu erfassen}}», next to it the envelope for email.'],
'p2_merke': 'No subscription, no account with a provider, no save button: the app saves every entry immediately on your device.',
'p2_cap': 'The «Today» start page on the PC',
'toc': [('BASICS',[(2,'The app at a glance'),
         (3,'First start: set up the app'),
         (4,'Your company’s codes'),
         (5,'Company, devices and staff'),
         (6,'Log in, lock and the start page')]),
        ('WORKING',[(7,'New entry and customers'),
         (8,'The order'),
         (9,'The service visit'),
         (10,'Effort and invoice'),
         (11,'Email with the customer'),
         (12,'Bookkeeping')]),
        ('TEAM AND DATA',[(13,'Team, backup and security'),
         (14,'Terms in brief')]),
        ('YOUR COUNTRY',[(15,'What the app does in your country')])],
# Seite 3
'p3_t': 'First start: set up the app',
'p3_l': 'On the first start the app is empty. In a few minutes it is ready for your company: name, password, done. There are no factory codes and no account with a provider.',
'p3_cap': ['Empty device', 'Setting up'],
'p3_steps': ['Open the app. On an empty device you see «{{Gerät einrichten}}».',
             'Tap [[Neu anfangen]]. This also applies if you work alone.',
             'Enter first and last name and a password twice: at least 8 characters, one capital letter and one special character.',
             '[[Weiter]]. The app shows your personal **recovery code**. Write it down or print it, then [(Ist gesichert)].',
             'Done: On «{{Heute}}» three steps take you further: enter your company, customers, first invoice or first order. This device is **Device 1**, your main device. Anything still missing then appears in the list «{{Noch einrichten}}».'],
'p3_achtung': 'Without the password and the recovery code nobody can reach the data any more. There is no back door, not even for the app’s developers.',
'p3_tipp': 'You join an **existing** company via «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» or «{{Neuer Mitarbeiter}}».',
'p3_h1': 'What is the recovery code for?',
'p3_t1': 'Each person has their own code. With it you reset a forgotten password and open your backup on a new device. You can create a new code at any time under {{Einstellungen › Mein Profil}}.',
'p3_h2': 'The app encrypts everything',
'p3_t2': 'The data is stored encrypted on your device. Without logging in it cannot be read. No account with a provider and no server is needed.',
# Seite 4
'p4_t': 'Your company’s codes',
'p4_l': 'If you work alone, your recovery code is enough. For a team you generate two codes once: for emergencies, new staff and backups.',
'p4_cap': ['Notice at the top of the page', 'Writing down the codes'],
'p4_th': ['CODE', 'WHAT FOR'],
'p4_rows': [('**Master key**<br>20 characters','Emergency: set a new password («{{Notfall mit Generalschlüssel}}») and special functions.'),
            ('**Recovery key**<br>16 digits','Opens backups and the rescue file. Brings everything back on a new device.')],
'p4_steps': ['«No own codes yet» appears at the top. Tap [(Jetzt erzeugen)].',
             'Write both codes down **by hand on paper**, together with the identifier and the date.',
             '[[Notiert, weiter]], then type both codes back from the paper as a check and tap [[Codes ändern]].'],
'p4_merke': 'The codes are shown only this once. The app does not store them in plain text. New codes are available later under Admin › Codes; you need the current ones for that.',
'p4_achtung': 'Keep the paper safe, e.g. in a safe. Never photograph it, never send it by e-mail or chat.',
# Seite 5
'p5_t': 'Company, devices and staff',
'p5_l': 'At the start you enter your company. Further devices and staff are added when you need them.',
'p5_cap': ['Admin › Balance sheet & company › Company', 'Editing the details'],
'p5_h': 'Your company',
'p5_p': 'Under **Admin › Balance sheet & company › Company** [(Bearbeiten)]: company name, address, phone, VAT rate and VAT number. Name and address appear at the top of all forms, invoices and letters. Faster: [(Alte Rechnung einlesen)], the app takes over name, address and IBAN.',
'p5_li': ['**QR-bill**: enter the company’s IBAN or QR-IBAN (accounts in Switzerland and Liechtenstein). Every invoice then has a payment part with QR code.',
          '**Pay online**: payment link (e.g. Stripe or PayPal) and crypto address right below the IBAN. The invoice shows a QR code for each.',
          '**Logo and colours**: under {{Admin › Grafische Elemente}}. The logo appears at the top of the documents.',
          '**Prices**: hourly rates, travel per location and flat rates under {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'New prices and rates only apply to new items. Finished invoices stay as they are.',
'p5_h2': 'New staff',
'p5_steps': ['On the main device: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. The app creates an invitation (file Einladung_….txt or QR code).',
             'On the new device: login page › [(Neuer Mitarbeiter)] › load or photograph the invitation.',
             'The person chooses their own password. What they may see and edit, you set under {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Syncing several devices',
'p5_p3': 'Every device holds all the data. So that all have the same state, the devices sync: by QR code from device to device, by file or automatically via your own server (Admin › Sync & devices).',
'p5_tipp': 'Device 1 is the main device. Backups and approvals come together on it. Keep it in the office. If two devices change the same order at the same time, both changes are kept.',
# Seite 6
'p6_t': 'Log in, lock and the start page',
'p6_l': 'You need three things every day: log in, lock and the «Today» start page.',
'p6_cap': ['Log in', 'The «Today» start page'],
'p6_h1': 'Log in',
'p6_steps': ['Choose the login name (whoever set up the app is called «Admin») and enter the password.',
             '[[Anmelden]]: you land on «{{Heute}}».',
             'Forgot your password? With your recovery code you set a new one yourself.'],
'p6_h2': 'Lock',
'p6_p2': '[(Jetzt sperren)] closes the app immediately (PC: bottom left, phone: under «More»). When not in use it locks itself after a few minutes. After that, the fingerprint (Android) or a short PIN is enough: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Saving and help',
'p6_p3': 'There is no save button. The app saves every entry immediately, even without internet. The small **?** next to texts briefly explains what is meant. ⋯ at the top right opens more functions.',
'p6_h4': 'The «Today» start page',
'p6_li': ['**Search**: customer, phone, address, order, device or date. It also finds functions of the app and passages in this guide.',
          '**Area**: All, Shop, Service or Office.',
          '**In progress**: service visits already started. Tap to continue working.',
          '**Today, Tomorrow**: your appointments. **To do in the office**: requests, orders, invoices.'],
'p6_achtung': 'Your password belongs to you alone. Never pass it on.',
# Seite 7
'p7_t': 'New entry and customers',
'p7_l': 'Everything new starts with «New entry» (on the phone [[+]]). The app then asks for the customer.',
'p7_cap': ['New entry', 'The customer card'],
'p7_th': ['WHAT’S UP?', 'WAY'],
'p7_rows': [('Work at the customer’s or in the workshop, now or by appointment','Service visit'),
            ('Take a request, sale, order or a device for repair','Shop'),
            ('Just write an invoice, without an order','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Note something quickly, an order later','Calendar entry'),
            ('The customer wants a rough idea of the cost','Initial overview'),
            ('There is already an order sheet (paper or scan)','From photo or From file')],
'p7_h': 'Finding and adding customers',
'p7_steps': ['Search first: name, phone, address or customer no.',
             'Found? Tap it. The customer card shows contact details, emails and orders.',
             'Not found? [(Kunde erfassen)]: a name, company or phone number is enough to start. [(Adresse einfügen)] fills in the fields from a copied message, [(Visitenkarte)] from a photo.'],
'p7_p': 'On the customer card: [[Neuer Auftrag für diesen Kunden]]. The document language applies to this customer’s forms, invoices and emails. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Search first, then add. Changes to customer data apply immediately to all of the customer’s orders.',
# Seite 8
'p8_t': 'The order',
'p8_l': 'The order holds everything together: customer, devices, appointments, documents, emails and invoice.',
'p8_cap': 'An order on the PC',
'p8_li': ['**Status bar at the top**: type · billing · status, e.g. «On-site service · Billing open · Running».',
          '[[Start]] begins the service visit and starts the clock.',
          '⋯ opens billing, status and Administrative/Docs (notes, documents, archive).',
          '**Tabs**: Overview, Appointments, Devices, History. «Devices» is the single list for customer devices, ordered items and material.',
          '**Next step**: the app tells you what comes next.'],
'p8_h1': 'The status',
'p8_p1': 'Open › Planned › Running › Completed › Invoice sent › Paid. The status follows the service visits and the invoice by itself.',
'p8_h2': 'Billing',
'p8_p2': 'Once per order, at the latest before completion: who pays? Invoice, warranty, extended warranty or goodwill. For an invoice: quotation yes or no.',
'p8_tipp': 'Completed too early? Tap the status in the status bar and choose «Reopen». All data stays.',
# Seite 9
'p9_t': 'The service visit',
'p9_l': 'The service visit is the form for the work. You go through it section by section; the app saves continuously.',
'p9_cap': 'Section 1 of 11',
'p9_li': ['At the top the section, e.g. «1 / 11 Customer and appointment». Tap to see all sections.',
          'The bar shows how much is done. The arrow leads to the next section.',
          'A section does not apply? Tap «n/a». The form then shows «n/a».',
          'Prefer it like on paper? [(Stattdessen mit dem Formular)]. What you entered stays.'],
'p9_th': ['FORM', 'WHERE', 'SPECIAL'],
'p9_rows': [('Service order','at the customer’s','on one page: work, time, material, signature. «{{Ausführlich}}» shows all sections.'),
            ('Service report','at the customer’s','detailed: fault, network, result'),
            ('Workshop report','in the workshop','intake and return; enter time afterwards instead of the clock'),
            ('Installation and handover','at the customer’s','system, devices, connections, network, home automation, handover')],
'p9_h': 'Signature and completion',
'p9_steps': ['Stop the clock (section «Time» or at the top right).',
             'Section «Signature»: show the form full screen, the customer signs with a finger.',
             '[[Servicegang abschliessen]]. The form is filed as a PDF under Administrative/Docs.'],
'p9_tipp': 'The customer cannot sign? «Continue without signature». This is noted on the form.',
'p9_merke': 'You don’t have to fill in everything at once. Interrupting is no problem: the data is saved.',
# Seite 10
'p10_t': 'Effort and invoice',
'p10_l': 'In a few taps the recorded work becomes the invoice, with your logo and in the customer’s language.',
'p10_cap': 'More › Invoices',
'p10_h1': 'Effort and costs',
'p10_li': ['In the order [(Zum Aufwand)]: preparation, follow-up work and total, in hours and money.',
           'Choose the hourly rate, travel with time and place, then material, prices and further cost items.'],
'p10_h2': 'The invoice',
'p10_steps': ['Order completed? Billing › check the invoice. The draft follows the order until the PDF is created.',
              'Send it by email with PDF or record the dispatch. With a connected email account it goes out directly. In Switzerland and Liechtenstein it has a QR payment part once the IBAN is stored.',
              'Payment received: [[Als bezahlt markieren]]. Overdue: choose 1st or 2nd reminder and send again.'],
'p10_direkt': 'Without an order: [[+]] › {{Rechnung schreiben}} › customer › items › PDF.',
'p10_h3': 'The «Invoices» page',
'p10_p3': 'Under More › Invoices you see which invoices still need to be sent, where payment is outstanding and what was paid most recently.',
'p10_h4': 'Payments and taxes',
'p10_p4': 'Under {{Admin › Rechnungswesen}} you import the bank file (camt.053 or camt.054). The app matches the payments to the invoices via the reference. Turnover and VAT are under {{Admin › Bilanz & Firma}}.',
'p10_merke': 'Customer documents always show your company’s name, never the name of a staff member.',
# Seite 11: E-Mail
'pm_t': 'Email with the customer',
'pm_l': 'Your emails come into the app and land with the right customer and order. Replying, confirming appointments or sending invoices takes just a few taps.',
'pm_cap': ['The inbox', 'An email with customer'],
'pm_steps': ['The envelope at the top opens «{{E-Mail}}». The first time, enter address, name and password, then [[Anmelden und prüfen]].',
             'The app fetches new emails at start and then every 5 minutes. The number on the envelope shows how many are new.',
             'New email with the pen at the bottom right. Templates fill in salutation, appointment and signature, in the customer’s language.'],
'pm_merke': 'The app for Android, Windows and Mac signs in directly with the provider (IMAP or POP3, plus SMTP). In the browser and on the iPhone this works via your own server. Gmail and Microsoft are deliberately not included; for them there is [(Mit Mail-App senden)].',
'pm_h1': 'Customer and order',
'pm_p1': 'The app assigns by itself: to the customer by their address, to the order when someone replies to your email or the order number is in the subject. Otherwise tap [(Zuordnen)] in the email. [(Als Auftrag übernehmen)] turns a request straight into an order.',
'pm_h2': 'Search',
'pm_p2': 'The search at the top right finds emails by name, company, customer no. or order number. Below it are matching customers and orders: tapping shows all their emails, [(Alle zuordnen)] assigns the rest right away.',
'pm_tipp': 'Every email also appears with the customer and in the order’s history, together with the sent ones. So you see at a glance what was agreed.',
'pm_h3': 'Invoices and circulars',
'pm_p3': 'Invoices, reminders and quotations go out with PDF directly from the order; a copy is kept under «{{Gesendet}}». A circular reaches many customers at once as blind copy, directly via your account or with the mail app. Advertising only to customers who have agreed. If you like, the app sends appointment reminders by itself: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Bookkeeping',
'bu_l': 'The app suggests the entries, you confirm them. Balance sheet and income statement come together along the way.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Set it up once under {{Admin › Bilanz & Firma › Bilanz}}. A keyword of your own protects your books.',
             'Under «{{Vorschläge}}» invoices, payments and expenses are ready. Check them, then [[Ausgewählte buchen]].',
             'Invoice or receipt: [(Beleg fotografieren)] or [(Datei wählen)]. The app reads them by itself, without internet, including till receipts on paper. Check briefly, then book. On the road: [(Beleg)] under **+**, photograph and file, book later.',
             'Choose the bank statement (camt.053) as a file: the app recognises payments from customers and to suppliers.'],
'bu_merke': 'Only what you confirm is booked. If an invoice changes later, the app suggests the correction.',
'bu_h1': 'Receipts and suppliers',
'bu_p1': 'The receipt stays encrypted with the entry. Unpaid supplier invoices are listed with their due date; the app includes early-payment discounts. If an invoice arrives by email, tap [(In die Buchhaltung)] there.',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'The app reads till receipts and paper invoices without AI. An AI also helps with handwriting and difficult photos: on your own computer (Ollama) or at a provider with your key; the picture then goes to that provider.',
'bu_h3': 'For your accountant',
'bu_p3': 'Everything is ready under «{{Abschluss und Archiv}}»: entries for Banana, Abacus or bexio, journal, balance sheet and the receipts as files.',
'bu_tipp': 'Not registered for VAT: in the settings of the suggestions, choose that the app does not separate VAT.',
# Seite 13
'p11_t': 'Team, backup and security',
'p11_l': 'If you work with others, each person sees only what fits their work. You back up your data with one click.',
'p11_cap': 'Company and settings',
'p11_th': ['WHAT', 'ADMIN', 'STAFF', 'APPRENTICE'],
'p11_rows': [('View and edit Today, Calendar, Customers and Orders',1,1,1),
             ('New entry, fill in service visits, get signatures',1,1,1),
             ('Own time tracking and own expenses',1,1,1),
             ('Write emails, send invoices, send reminders',1,1,0),
             ('Set prices and VAT, match payments, balance sheet',1,0,0),
             ('Users, company, backup, archive, deletion, log',1,0,0)],
'p11_h1': 'Backup',
'p11_p1': 'Admin › Data & archive › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). On a new device this file and your recovery code bring everything back; with company codes it is the recovery key. If the system deletes the data because the storage is almost full, the app restores it from its second copy on the device. You still need the backup.',
'p11_h2': 'New version',
'p11_p2': 'Settings › App version. Only versions signed with the publisher’s key can be installed. Sync then distributes the version to all devices. There, [(App für andere Geräte)] shows the downloads for Android, Windows and Mac.',
'p11_h3': 'Security sheet',
'p11_p3': 'Under Admin › Data & archive the app creates a confidential sheet with all special functions for login, sync and emergencies. Print it and keep it with the codes.',
'p11_merke': 'When you step away, tap «{{Jetzt sperren}}». Never pass on your password or the codes.',
# Seite 14
'p12_t': 'Terms in brief',
'p12_l': 'The most important terms of the app, by topic.',
'p12_rows': [('Order','Everything about one customer request, with number, service visits, documents, emails and one invoice.'),
             ('Service visit','A job with form, time and signature.'),
             ('To-do','Call-back, support or complaint with a deadline.'),
             ('Effort','Time, material and costs of an order.'),
             ('Initial overview','Non-binding cost estimate without an order.'),
             ('Quotation','The price in advance and in writing.'),
             ('Goodwill','Voluntarily free of charge, without warranty. Needs a reason and who approved it.'),
             ('Extended warranty','Additional warranty beyond the legal period.'),
             ('Circular','One email to many customers at once, as blind copy.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Visitors to your website choose a free slot; you confirm it in the app.'),
             ('Sync','The devices exchange their changes: by QR code, file or server.'),
             ('Device 1','The main device, on which the app was first set up.'),
             ('Recovery code','Personal: for a forgotten password and for your backup.'),
             ('Master key','Company code for emergencies and special functions.'),
             ('Recovery key','Company code for backups and the rescue file.')],
# Seite 15: Land
'pl_t': 'What the app does in your country',
'pl_l': 'Set your company’s country under {{Admin › Sprache & Währung}}. Reminders, legal notices and VAT rates then fit. In all countries: several VAT rates per invoice, VAT return, e-invoice (UBL, Peppol), bank file import.',
'pl_th': ['COUNTRY', 'IN THE APP'],
'pl_rows': [('United Kingdom, Ireland, USA, Australia, South Africa, Ghana, Kenya','Documents in English (USA also in Spanish). Tax rates freely adjustable, several rates per invoice, reminders with a neutral legal notice.'),
            ('Nigeria','VAT 7.5 % (0 % for basic food, medicine, education). E-invoicing via the NRS MBS: large companies since 2025/2026, medium from 1.7.2026, small (turnover under ₦1 bn) from 1.7.2027. The app does not transmit; submit its UBL file through an approved service. Documents also in Hausa, Yorùbá and Igbo.'),
            ('India','GST 18 / 5 / 40 / 0 %. E-invoice (IRN) from ₹5 crore turnover via the IRP; the app does not transmit. Documents also in Hindi.'),
            ('Philippines','VAT 12 %. E-invoicing via the BIR EIS (deadline 31.12.2026, RMC 98-2026); the app does not transmit. Documents also in Filipino.'),
            ('Switzerland, Liechtenstein','QR-bill with payment part, VAT 8.1 / 2.6 / 3.8 %, in Switzerland the VAT return as a file for the tax portal, reminders under Swiss law. Documents also in German, French and Italian.')],
'pl_box': 'The app calculates and documents, but reports nothing to the authorities and is not a certified cash register. Clarify tax questions with your accountant.',
'pl_h': 'Ready in six steps',
'pl_steps': ['Get the app at **github.com/Seededshee/servicemappe**: for Android, Windows and Mac or as a file for the browser.',
             'Set up: choose name and password, write down the recovery code.',
             'Enter your company: name, address, VAT number, bank details and logo.',
             'Choose country, language and currency under {{Admin › Sprache & Währung}}.',
             'Connect your email account: envelope at the top.',
             'Add your first customer and get going.'],
'p12_b1h': 'FREE SOFTWARE',
'p12_b1': 'David’s APP is free software in the public domain (Unlicense). You may use, adapt and share it at no cost. It is provided without warranty.',
'p12_b2h': 'YOUR DATA',
'p12_b2': 'The data stays on your devices. The app needs no account with a provider. Your own server for syncing is possible but not necessary.',
}
# 2.37
L['p5_li']=L['p5_li']+['**No IBAN** (abroad): enter bank and account number in the same field; the text appears on the invoice as written. You also write the line below the company name yourself.']
L['pl_l']=L['pl_l']+' If your country is missing, choose “{{Anderes Land}}” and enter tax rate and currency yourself. The app writes amounts the way your country does (1,234.50 or 1.234,50); it rounds to 5 centimes only in Swiss francs.'
L['p10_p4']=L['p10_p4']+' If a customer also pays the reminder fee and default interest after a reminder, the app still recognises the payment.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Move**: if the company moves or changes country and currency, set an effective date under {{Admin › Bilanz & Firma › Umzug}}. Orders from before keep being calculated and printed as before.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Work and material are on one invoice; billing them separately can be set under «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' A paid invoice no longer changes: anything added afterwards appears as «{{Noch nicht verrechnet}}» and goes onto a second invoice with one tap.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Two orders, one invoice: in the order, [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' The app creates the file for the server itself: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'After that every line shows its own currency; under {{Admin › Bilanz & Firma › Umsatz & Steuern}} you choose the profile.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Small parts get a fixed price under {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} shows at the top what is not right: overdue invoices, finished work without an invoice, money from the bank without an invoice. Below are the current figures and the quarters, also as a PDF. On invoices only the total is rounded down.'

# 2.41.1 Inhalt
L['p11_h4']='Rules in the team'
L['p11_p4']='Times that employees enter by hand only apply once the admin has approved them; clocked times apply at once. Expenses belong in the current month. Under {{Frühere Stände}} the admin brings back the product list from one of the last 14 days; when stock falls below 5, the app says it should be reordered.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('preparation, follow-up work','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} and {{Partner}} are listed separately; every entry can have several e-mail addresses.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: choose your trade under {{Einstellungen}} › {{Das braucht die Firma}}. The service visit then asks what fits, in a garage for example number plate and mileage, and offers its own templates for {{Befund}} and {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: under {{Einstellungen}} you can keep up to 5 companies. Each has its own storage and its own users.']
L['bu_p3']=L['bu_p3']+' Under {{Admin › Rechnungswesen}} › {{Ausgaben}} you enter one-off and recurring expenses. {{Auswertung}} shows the profit, {{Kontrolle}} the coming weeks.'
_r=('{{Lohn und Personalangaben}}','Wages, personal details and contracts are kept encrypted with the employee; only those who know the balance sheet keyword can see them.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' New codes are available later under {{Admin › Codes}}; the current master key and your password are enough for that.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' It opens with your admin account; employees see nothing of it.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Wages, personal details and contracts are kept encrypted with the employee; only the admin sees them.'),('{{Nummern}}','Under {{Admin › Firma › Nummern}} you set for each kind what stands before and after the number.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='In a new company some things stay locked until trade, company details and prices are entered. Tapping takes you to the right place. Under {{Admin › Firma › Das braucht die Firma}} you switch off what you do not need; nothing is deleted.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Under {{Einstellungen}} everyone chooses {{Hell}}, {{Dunkel}}, {{Regenbogen}} or {{Wie Gerät}}, plus a colour. A picture of your own behind the sign-in is possible if the admin allows it.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' It is valid for 2 hours.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Sign in with the start password.'
L['p5_steps'].insert(2,'The app opens after the first sync: via the server or with another device.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Lock device**: The app closes there and only the admin can open it. Other companies on the device stay open.<br>**Hide company there**: It is no longer offered on the sign-in page there. Anyone who knows its name opens it with “More › Open another company”.<br>It applies as soon as the device syncs the next time.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'en',['Done. With the plus at the top right you enter orders, customers and invoices.', 'As a locked file with its own password', 'Keep this file and its password in separate places. Whoever has both can get at all the data.', 'Or complete it first and fill in the billing later.', 'Linked order with everything in it, separate billing', 'Choose items, your own texts, its own number', 'The form shows a dash', 'Only the admin changes the catalogue. Your suggestion goes to the admin.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'en',['Count the money in the till. The app tells you whether it is correct.', 'All balances on one page: bank accounts, till, card.', 'Enter the balance once for each account. After that the app keeps counting.', 'Needs your own server, because of the daily rate', 'Every payment with its rate, and the holdings on 31.12.', 'Each day is filed automatically. After that, only what the admin confirms changes.', 'A repair needs a quotation.', 'The signature also applies to the days when the customer was not on site.', 'Shown highlighted at the signature and on the report. Empty means: no sentence.', 'Can be viewed at the signature. They are also attached to every report.', 'Or complete it first and fill in the billing later.', 'Language & currency', 'Company', 'Everyone taps the file and chooses David’s APP.', 'Anyone who has changed something also sends once.', 'All devices sync by themselves, without your own server. All you need is an e-mail mailbox, ideally one just for this.', 'Extra hours only count once the admin has approved them.', 'Entering it once is enough. Everyone is off on these days.'])

L = {
'lang': 'fr',
'doc_title': 'David’s APP – Guide de l’app',
'hdr': 'DAVID’S APP · GUIDE',
'foot': 'David’s APP · Guide de l’app · Version {v} · État au {d}',
'date': '26 décembre 2026',
'sec_ueb': 'APERÇU',
'sec_grund': 'BASES',
'sec_arb': 'TRAVAIL',
'sec_adm': 'ÉQUIPE ET DONNÉES',
'sec_land': 'TON PAYS',
'MERKE': 'À RETENIR',
'TIPP': 'CONSEIL',
'ACHTUNG': 'ATTENTION',
# Titelseite
'c_title': 'Ton travail<br>au même endroit',
'c_sub': 'Guide de la David’s APP',
'c_intro': 'Pour les vendeurs, commerçants et prestataires qui veulent gérer leur travail eux-mêmes, sans secrétariat : clients, rendez-vous, mandats, factures et e-mails au même endroit, sur PC et téléphone. Gratuit, sans abonnement, et tes données restent chez toi.',
'c_ver': 'Version {v} · État au {d}',
'c_note': 'Tous les noms, adresses et montants de ce guide sont fictifs. Les images montrent l’interface en allemand.',
# Seite 2
'p2_t': 'L’app en un coup d’œil',
'p2_l': 'Prendre une demande, fixer un rendez-vous, noter le travail, écrire la facture, répondre aux e-mails : tout au même endroit et en quelques gestes, même sans internet.',
'p2_flow': [('Client','Qui ?'),
            ('Mandat','De quoi s’agit-il ?'),
            ('Intervention','Le travail chez le client ou à l’atelier'),
            ('Facture','Facturer et être payé')],
'p2_rel': 'Un client peut avoir plusieurs mandats. Un mandat peut avoir plusieurs interventions, mais une seule facture.',
'p2_pc': 'Sur le PC',
'p2_pc_li': ['[[Neu erfassen]] en haut à gauche : tout ce qui est nouveau commence ici.',
             'À gauche le menu : Aujourd’hui, Calendrier, Mandats, Clients, E-mail, Factures et plus.',
             'En haut la recherche : nom, téléphone, adresse, mandat, appareil ou date. Elle trouve aussi les fonctions de l\'app et des passages de ce guide.',
             '[(Jetzt sperren)] en bas à gauche quand tu t’absentes.'],
'p2_hy': 'Sur le téléphone',
'p2_hy_li': ['En bas la barre : Aujourd’hui, Calendrier, Mandats, Clients, Plus.',
             'En haut à droite [[+]] pour «{{Neu erfassen}}», à côté l’enveloppe pour l’e-mail.'],
'p2_merke': 'Pas d’abonnement, pas de compte chez un fournisseur, pas de bouton Enregistrer : l’app enregistre aussitôt chaque saisie sur ton appareil.',
'p2_cap': 'La page d’accueil «Aujourd’hui» sur le PC',
'toc': [('BASES',[(2,'L’app en un coup d’œil'),
         (3,'Premier démarrage : configurer l’app'),
         (4,'Les codes de ton entreprise'),
         (5,'Entreprise, appareils et collaborateurs'),
         (6,'Connexion, verrouillage et page d’accueil')]),
        ('TRAVAILLER',[(7,'Nouvelle saisie et clients'),
         (8,'Le mandat'),
         (9,'L’intervention'),
         (10,'Charges et facture'),
         (11,'E-mail avec le client'),
         (12,'Comptabilité')]),
        ('ÉQUIPE ET DONNÉES',[(13,'Équipe, sauvegarde et sécurité'),
         (14,'Les termes en bref')]),
        ('TON PAYS',[(15,'Ce que l’app fait dans ton pays')])],
# Seite 3
'p3_t': 'Premier démarrage : configurer l’app',
'p3_l': 'Au premier démarrage, l’app est vide. En quelques minutes, elle est prête pour ton entreprise : nom, mot de passe, terminé. Il n’y a ni codes d’usine ni compte chez un fournisseur.',
'p3_cap': ['Appareil vide', 'Configuration'],
'p3_steps': ['Ouvre l’app. Sur un appareil vide apparaît «{{Gerät einrichten}}».',
             'Touche [[Neu anfangen]]. Cela vaut aussi si tu travailles seul.',
             'Saisis prénom et nom et deux fois un mot de passe : au moins 8 caractères, une majuscule et un caractère spécial.',
             '[[Weiter]]. L’app affiche ton **code de récupération** personnel. Note-le ou imprime-le, puis [(Ist gesichert)].',
             'Terminé : sur «{{Heute}}», trois étapes te guident : saisir l’entreprise, les clients, la première facture ou le premier mandat. Cet appareil est l’**Appareil 1**, ton appareil principal. Ce qui manque encore figure ensuite dans la liste «{{Noch einrichten}}».'],
'p3_achtung': 'Sans mot de passe et sans code de récupération, plus personne n’accède aux données. Il n’y a pas de porte dérobée, pas même pour les développeurs de l’app.',
'p3_tipp': 'Tu rejoins une entreprise **existante** avec «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» ou «{{Neuer Mitarbeiter}}».',
'p3_h1': 'À quoi sert le code de récupération ?',
'p3_t1': 'Chaque personne a son propre code. Il permet de redéfinir un mot de passe oublié et d’ouvrir ta sauvegarde sur un nouvel appareil. Tu peux créer un nouveau code à tout moment sous {{Einstellungen › Mein Profil}}.',
'p3_h2': 'L’app chiffre tout',
'p3_t2': 'Les données sont enregistrées chiffrées sur ton appareil. Sans connexion, elles sont illisibles. Il ne faut ni compte chez un fournisseur ni serveur.',
# Seite 4
'p4_t': 'Les codes de ton entreprise',
'p4_l': 'Si tu travailles seul, ton code de récupération suffit. Pour une équipe, tu génères une fois deux codes : pour les urgences, les nouveaux collaborateurs et les sauvegardes.',
'p4_cap': ['Avis en haut de la page', 'Noter les codes'],
'p4_th': ['CODE', 'À QUOI IL SERT'],
'p4_rows': [('**Clé générale**<br>20 caractères','Urgence : définir un nouveau mot de passe («{{Notfall mit Generalschlüssel}}») et fonctions spéciales.'),
            ('**Clé de récupération**<br>16 chiffres','Ouvre les sauvegardes et le fichier de secours. Ramène tout sur un nouvel appareil.')],
'p4_steps': ['En haut apparaît «Pas encore de codes propres». Toucher [(Jetzt erzeugen)].',
             'Noter les deux codes **à la main sur papier**, avec l’identifiant et la date.',
             '[[Notiert, weiter]], puis retaper les deux codes depuis le papier pour contrôle et toucher [[Codes ändern]].'],
'p4_merke': 'Les codes n’apparaissent que cette fois. L’app ne les enregistre pas en clair. De nouveaux codes sont disponibles plus tard sous Admin › Codes ; il faut les codes actuels pour cela.',
'p4_achtung': 'Conserver le papier en lieu sûr, p. ex. dans un coffre. Ne jamais le photographier, ne jamais l’envoyer par e-mail ou chat.',
# Seite 5
'p5_t': 'Entreprise, appareils et collaborateurs',
'p5_l': 'Au début, tu saisis ton entreprise. D’autres appareils et collaborateurs s’ajoutent quand tu en as besoin.',
'p5_cap': ['Admin › Bilan et entreprise › Entreprise', 'Modifier les données'],
'p5_h': 'Ton entreprise',
'p5_p': 'Sous **Admin › Bilan et entreprise › Entreprise** [(Bearbeiten)] : nom de l’entreprise, adresse, téléphone, taux de TVA et numéro de TVA. Le nom et l’adresse figurent en haut de tous les formulaires, factures et lettres. Plus rapide : [(Alte Rechnung einlesen)], l\'app reprend le nom, l\'adresse et l\'IBAN.',
'p5_li': ['**QR-facture** : saisis l’IBAN ou le QR-IBAN de l’entreprise (comptes en Suisse et au Liechtenstein). Chaque facture porte alors une section paiement avec code QR.',
          '**Payer en ligne** : lien de paiement (p. ex. Stripe ou PayPal) et adresse crypto juste sous l’IBAN. La facture affiche un code QR pour chacun.',
          '**Logo et couleurs** : sous {{Admin › Grafische Elemente}}. Le logo apparaît en haut des documents.',
          '**Prix** : tarifs horaires, déplacement par lieu et forfaits sous {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Les nouveaux prix et taux ne valent que pour ce qui est nouveau. Les factures terminées restent telles quelles.',
'p5_h2': 'Nouveaux collaborateurs',
'p5_steps': ['Sur l’appareil principal : {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. L’app crée une invitation (fichier Einladung_….txt ou code QR).',
             'Sur le nouvel appareil : page de connexion › [(Neuer Mitarbeiter)] › charger ou photographier l’invitation.',
             'La personne choisit elle-même son mot de passe. Ce qu’elle peut voir et modifier, tu le fixes sous {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Synchroniser plusieurs appareils',
'p5_p3': 'Chaque appareil contient toutes les données. Pour que tous aient le même état, les appareils se synchronisent : par code QR d’appareil à appareil, par fichier ou automatiquement via votre propre serveur (Admin › Synchronisation et appareils).',
'p5_tipp': 'L’appareil 1 est l’appareil principal. Les sauvegardes et validations y convergent. Laisse-le au bureau. Si deux appareils modifient le même mandat en même temps, les deux modifications restent.',
# Seite 6
'p6_t': 'Se connecter, verrouiller et la page d’accueil',
'p6_l': 'Chaque jour, tu as besoin de trois choses : te connecter, verrouiller et la page d’accueil «Aujourd’hui».',
'p6_cap': ['Se connecter', 'La page d’accueil «Aujourd’hui»'],
'p6_h1': 'Se connecter',
'p6_steps': ['Choisis le nom de connexion (celui qui a configuré l’app s’appelle «Admin») et saisis le mot de passe.',
             '[[Anmelden]] : tu arrives sur «{{Heute}}».',
             'Mot de passe oublié ? Avec ton code de récupération, tu en définis un nouveau toi-même.'],
'p6_h2': 'Verrouiller',
'p6_p2': '[(Jetzt sperren)] ferme l’app immédiatement (PC : en bas à gauche, téléphone : sous «Plus»). Sans utilisation, elle se verrouille seule après quelques minutes. Ensuite, l\'empreinte digitale (Android) ou un court PIN suffit : «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Enregistrer et aide',
'p6_p3': 'Il n’y a pas de bouton Enregistrer. L’app enregistre chaque saisie immédiatement, même sans internet. Le petit **?** à côté des textes explique brièvement ce qui est voulu. ⋯ en haut à droite ouvre d’autres fonctions.',
'p6_h4': 'La page d’accueil «Aujourd’hui»',
'p6_li': ['**Recherche** : client, téléphone, adresse, mandat, appareil ou date. Elle trouve aussi les fonctions de l\'app et des passages de ce guide.',
          '**Secteur** : Tous, Magasin, Service ou Bureau.',
          '**En cours maintenant** : interventions commencées. Toucher pour continuer.',
          '**Aujourd’hui, Demain** : tes rendez-vous. **À traiter au bureau** : demandes, commandes, factures.'],
'p6_achtung': 'Ton mot de passe n’appartient qu’à toi. Ne le transmets jamais.',
# Seite 7
'p7_t': 'Nouveau et clients',
'p7_l': 'Tout ce qui est nouveau commence par «Nouveau» (sur le téléphone [[+]]). Ensuite, l’app demande le client.',
'p7_cap': ['Nouveau', 'La fiche client'],
'p7_th': ['DE QUOI S’AGIT-IL ?', 'CHEMIN'],
'p7_rows': [('Travail chez le client ou à l’atelier, tout de suite ou sur rendez-vous','Intervention'),
            ('Prendre une demande, une vente, une commande ou un appareil à réparer','Magasin'),
            ('Écrire seulement une facture, sans mandat','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Noter vite quelque chose, plus tard un mandat','Entrée de calendrier'),
            ('Le client veut savoir à peu près combien cela coûte','Premier aperçu'),
            ('Il existe déjà une feuille de mandat (papier ou scan)','Depuis une photo ou Depuis un fichier')],
'p7_h': 'Chercher et créer des clients',
'p7_steps': ['D’abord chercher : nom, téléphone, adresse ou n° client.',
             'Trouvé ? Touche-le. La fiche client montre contact, e-mails et mandats.',
             'Pas trouvé ? [(Kunde erfassen)] : un nom, une entreprise ou un numéro de téléphone suffit pour commencer. [(Adresse einfügen)] remplit les champs à partir d\'un message copié, [(Visitenkarte)] à partir d\'une photo.'],
'p7_p': 'Sur la fiche client : [[Neuer Auftrag für diesen Kunden]]. La langue des documents vaut pour les formulaires, factures et e-mails de ce client. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'D’abord chercher, puis créer. Les modifications des données client valent immédiatement pour tous ses mandats.',
# Seite 8
'p8_t': 'Le mandat',
'p8_l': 'Le mandat réunit tout : client, appareils, rendez-vous, documents, e-mails et facture.',
'p8_cap': 'Un mandat sur le PC',
'p8_li': ['**Barre d’état en haut** : type · facturation · état, p. ex. «Intervention de service · Fact. ouverte · En cours».',
          '[[Start]] commence l’intervention et lance le chronomètre.',
          '⋯ ouvre facturation, état et Administratif/Docs (notes, documents, archives).',
          '**Onglets** : Aperçu, Rendez-vous, Appareils, Historique. «Appareils» est la liste unique pour les appareils du client, les commandes et le matériel.',
          '**Étape suivante** : l’app te dit ce qui vient ensuite.'],
'p8_h1': 'L’état',
'p8_p1': 'Ouvert › Planifié › En cours › Terminé › Facture envoyée › Payé. L’état suit de lui-même les interventions et la facture.',
'p8_h2': 'La facturation',
'p8_p2': 'Une fois par mandat, au plus tard avant la clôture : qui paie ? Facture, garantie, extension de garantie ou geste commercial. Avec facture : devis oui ou non.',
'p8_tipp': 'Clôturé trop tôt ? Dans la barre d’état, toucher l’état et choisir «Rouvrir». Toutes les données restent.',
# Seite 9
'p9_t': 'L’intervention',
'p9_l': 'L’intervention est le formulaire du travail. Tu le parcours section par section ; l’app enregistre en continu.',
'p9_cap': 'Section 1 sur 11',
'p9_li': ['En haut la section, p. ex. «1 / 11 Client et rendez-vous». Toucher affiche toutes les sections.',
          'La barre montre ce qui est fait. La flèche mène à la section suivante.',
          'Une section ne s’applique pas ? Toucher «sans objet». Le formulaire l’indiquera.',
          'Tu préfères comme sur papier ? [(Stattdessen mit dem Formular)]. Ce qui est saisi reste.'],
'p9_th': ['FORMULAIRE', 'OÙ', 'PARTICULARITÉ'],
'p9_rows': [('Ordre de service','chez le client','sur une page : travaux, temps, matériel, signature. «{{Ausführlich}}» affiche toutes les sections.'),
            ('Rapport de service','chez le client','détaillé : défaut, réseau, résultat'),
            ('Rapport d’atelier','à l’atelier','réception et restitution ; saisir le temps après coup au lieu du chronomètre'),
            ('Installation et remise','chez le client','installation, appareils, connexions, réseau, domotique, remise')],
'p9_h': 'Signature et clôture',
'p9_steps': ['Arrêter le chronomètre (section «Temps» ou en haut à droite).',
             'Section «Signature» : montrer le formulaire en plein écran, le client signe avec le doigt.',
             '[[Servicegang abschliessen]]. Le formulaire est classé en PDF sous Administratif/Docs.'],
'p9_tipp': 'Le client ne peut pas signer ? «Continuer sans signature». C’est mentionné sur le formulaire.',
'p9_merke': 'Tu n’as pas besoin de tout remplir d’un coup. Interrompre n’est pas un problème : les données sont enregistrées.',
# Seite 10
'p10_t': 'Charges et facture',
'p10_l': 'Le travail saisi devient la facture en quelques gestes, avec ton logo et dans la langue du client.',
'p10_cap': 'Plus › Factures',
'p10_h1': 'Charges et coûts',
'p10_li': ['Dans le mandat [(Zum Aufwand)] : travail préparatoire, travail ultérieur et total, en heures et en argent.',
           'Choisir le tarif horaire, le déplacement avec durée et lieu, puis matériel, prix et autres postes.'],
'p10_h2': 'La facture',
'p10_steps': ['Mandat terminé ? Facturation › vérifier la facture. Le brouillon suit le mandat jusqu’à la création du PDF.',
              'L’envoyer par e-mail avec PDF ou noter l’envoi. Avec un compte e-mail connecté, elle part directement. En Suisse et au Liechtenstein, avec l’IBAN enregistré, elle porte une section paiement QR.',
              'Paiement reçu : [[Als bezahlt markieren]]. En retard : choisir le 1er ou 2e rappel et renvoyer.'],
'p10_direkt': 'Sans mandat : [[+]] › {{Rechnung schreiben}} › client › positions › PDF.',
'p10_h3': 'La page «Factures»',
'p10_p3': 'Sous Plus › Factures, tu vois quelles factures doivent encore être envoyées, où le paiement est en attente et ce qui a été payé en dernier.',
'p10_h4': 'Paiements et impôts',
'p10_p4': 'Sous {{Admin › Rechnungswesen}}, tu importes le fichier de la banque (camt.053 ou camt.054). L’app attribue les paiements aux factures par la référence. Chiffre d’affaires et TVA se trouvent sous {{Admin › Bilanz & Firma}}.',
'p10_merke': 'Les documents pour les clients portent toujours le nom de ton entreprise, jamais celui d’un collaborateur.',
# Seite 11: E-Mail
'pm_t': 'E-mail avec le client',
'pm_l': 'Tes e-mails arrivent dans l’app et se rangent chez le bon client et dans le bon mandat. Répondre, confirmer un rendez-vous ou envoyer une facture se fait en quelques gestes.',
'pm_cap': ['La boîte de réception', 'Un e-mail avec client'],
'pm_steps': ['L’enveloppe en haut ouvre «{{E-Mail}}». La première fois, saisis adresse, nom et mot de passe, puis [[Anmelden und prüfen]].',
             'L’app relève les nouveaux e-mails au démarrage, puis toutes les 5 minutes. Le chiffre sur l’enveloppe indique combien sont nouveaux.',
             'Nouvel e-mail avec le crayon en bas à droite. Les modèles insèrent salutation, rendez-vous et signature, dans la langue du client.'],
'pm_merke': 'L’app pour Android, Windows et Mac se connecte directement au fournisseur (IMAP ou POP3, plus SMTP). Dans le navigateur et sur iPhone, cela passe par ton propre serveur. Gmail et Microsoft ne sont volontairement pas intégrés ; pour eux, il y a [(Mit Mail-App senden)].',
'pm_h1': 'Client et mandat',
'pm_p1': 'L’app attribue toute seule : au client par son adresse, au mandat quand quelqu’un répond à ton e-mail ou que le numéro de mandat figure dans l’objet. Sinon, touche [(Zuordnen)] dans l’e-mail. [(Als Auftrag übernehmen)] transforme une demande directement en mandat.',
'pm_h2': 'Rechercher',
'pm_p2': 'La recherche en haut à droite trouve les e-mails par nom, entreprise, n° client ou numéro de mandat. Dessous apparaissent les clients et mandats correspondants : un geste affiche tous leurs e-mails, [(Alle zuordnen)] attribue aussitôt les autres.',
'pm_tipp': 'Chaque e-mail figure aussi chez le client et dans l’historique du mandat, avec les e-mails envoyés. Tu vois ainsi d’un coup d’œil ce qui a été convenu.',
'pm_h3': 'Factures et circulaires',
'pm_p3': 'Factures, rappels et devis partent avec PDF directement depuis le mandat ; une copie reste sous «{{Gesendet}}». Une circulaire atteint de nombreux clients à la fois en copie cachée, directement par ton compte ou avec l’app de messagerie. Publicité seulement aux clients qui ont donné leur accord. Si tu le souhaites, l’app envoie elle-même les rappels de rendez-vous : {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Comptabilité',
'bu_l': 'L’app propose les écritures, tu les confirmes. Le bilan et le compte de résultat se font ainsi au fil du travail.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['À configurer une fois sous {{Admin › Bilanz & Firma › Bilanz}}. Un mot-clé à toi protège tes livres.',
             'Sous «{{Vorschläge}}», les factures, paiements et frais sont prêts. Vérifier, puis [[Ausgewählte buchen]].',
             'Facture ou quittance : [(Beleg fotografieren)] ou [(Datei wählen)]. L’app les lit elle-même, sans internet, y compris les tickets de caisse sur papier. Vérifier brièvement, puis comptabiliser. En route : [(Beleg)] sous **+**, photographier et classer, comptabiliser plus tard.',
             'Choisir le relevé bancaire (camt.053) comme fichier : l’app reconnaît les paiements des clients et aux fournisseurs.'],
'bu_merke': 'Seul ce que tu confirmes est comptabilisé. Si une facture change plus tard, l’app propose la correction.',
'bu_h1': 'Justificatifs et fournisseurs',
'bu_p1': 'Le justificatif reste chiffré avec l’écriture. Les factures fournisseurs ouvertes figurent dans une liste avec leur échéance ; l’app tient compte de l’escompte. Si une facture arrive par e-mail, touche [(In die Buchhaltung)] dans l’e-mail.',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'L’app lit les tickets de caisse et les factures sur papier sans IA. Une IA aide en plus pour l’écriture manuscrite et les photos difficiles : sur ton propre ordinateur (Ollama) ou chez un fournisseur avec ta clé ; l’image est alors envoyée à ce fournisseur.',
'bu_h3': 'Pour la fiduciaire',
'bu_p3': 'Tout est prêt sous «{{Abschluss und Archiv}}» : écritures pour Banana, Abacus ou bexio, journal, bilan et justificatifs sous forme de fichiers.',
'bu_tipp': 'Pas assujetti à la TVA : dans les réglages des propositions, choisir que l’app ne sépare pas la TVA.',
# Seite 13
'p11_t': 'Équipe, sauvegarde et sécurité',
'p11_l': 'Si tu travailles avec d’autres, chacun ne voit que ce qui correspond à son travail. Tu sauvegardes tes données d’un clic.',
'p11_cap': 'Entreprise et réglages',
'p11_th': ['QUOI', 'ADMIN', 'COLLABORATEUR', 'APPRENTI'],
'p11_rows': [('Voir et modifier Aujourd’hui, Calendrier, Clients et Mandats',1,1,1),
             ('Nouveau, remplir les interventions, obtenir les signatures',1,1,1),
             ('Propre saisie du temps et propres frais',1,1,1),
             ('Écrire des e-mails, envoyer des factures, relancer',1,1,0),
             ('Fixer prix et TVA, rapprocher les paiements, bilan',1,0,0),
             ('Utilisateurs, entreprise, sauvegarde, archives, suppression, journal',1,0,0)],
'p11_h1': 'Sauvegarde',
'p11_p1': 'Admin › Données et archives › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). Sur un nouvel appareil, ce fichier et ton code de récupération restaurent tout ; avec les codes d’entreprise, c’est la clé de récupération. Si le système supprime les données parce que la mémoire est presque pleine, l’app les récupère depuis sa deuxième copie sur l’appareil. La sauvegarde reste nécessaire.',
'p11_h2': 'Nouvelle version',
'p11_p2': 'Réglages › Version de l’app. Seules les versions signées avec la clé de l’éditeur peuvent être installées. La synchronisation distribue ensuite la version à tous les appareils. [(App für andere Geräte)] y montre les téléchargements pour Android, Windows et Mac.',
'p11_h3': 'Aide-mémoire de sécurité',
'p11_p3': 'Sous Admin › Données et archives, l’app crée un aide-mémoire confidentiel avec toutes les fonctions spéciales pour la connexion, la synchronisation et les urgences. L’imprimer et le ranger avec les codes.',
'p11_merke': 'Quand tu t’absentes, touche «{{Jetzt sperren}}». Ne transmets jamais ton mot de passe ni les codes.',
# Seite 14
'p12_t': 'Les mots en bref',
'p12_l': 'Les termes les plus importants de l’app, par thème.',
'p12_rows': [('Mandat','Tout ce qui concerne une demande d’un client, avec numéro, interventions, documents, e-mails et une facture.'),
             ('Intervention','Une mission avec formulaire, temps et signature.'),
             ('Affaire en suspens','Rappel, support ou réclamation avec échéance.'),
             ('Charges','Temps, matériel et coûts d’un mandat.'),
             ('Premier aperçu','Estimation des coûts sans engagement, sans mandat.'),
             ('Devis','Le prix à l’avance et par écrit.'),
             ('Geste commercial','Gratuit par choix, sans garantie. Il faut un motif et qui l’a accordé.'),
             ('Extension de garantie','Garantie supplémentaire au-delà de la durée légale.'),
             ('Circulaire','Un e-mail à de nombreux clients à la fois, en copie cachée.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Les visiteurs de ton site choisissent un créneau libre ; tu le confirmes dans l’app.'),
             ('Synchronisation','Les appareils échangent leurs modifications : par code QR, fichier ou serveur.'),
             ('Appareil 1','L’appareil principal, sur lequel l’app a été configurée en premier.'),
             ('Code de récupération','Personnel : pour un mot de passe oublié et pour ta sauvegarde.'),
             ('Clé générale','Code de l’entreprise pour les urgences et les fonctions spéciales.'),
             ('Clé de récupération','Code de l’entreprise pour les sauvegardes et le fichier de secours.')],
# Seite 15: Land
'pl_t': 'Ce que l’app fait dans ton pays',
'pl_l': 'Règle le pays de ton entreprise sous {{Admin › Sprache & Währung}}. Rappels, mentions légales et taux de TVA s’adaptent. Dans tous les pays : plusieurs taux de TVA par facture, décompte de TVA, facture électronique (UBL, Peppol), import des fichiers bancaires.',
'pl_th': ['PAYS', 'DANS L’APP'],
'pl_rows': [('France','TVA 20 / 10 / 5,5 / 2,1 %. Facture électronique via une plateforme agréée (PA) : obligatoire dès le 1.9.2026 (grandes entreprises) ou le 1.9.2027 (PME) ; le fichier UBL de l’app peut y être déposé. Caisse : NF525 ; l’app n’en est pas une.'),
            ('Belgique','TVA 21 / 12 / 6 %. Facture électronique B2B via Peppol depuis 2026 : envoyer le fichier UBL de l’app par un point d’accès Peppol. Clients privés : premier rappel gratuit, puis 14 jours de délai (livre XIX CDE). Caisse : SCE seulement dans l’horeca.'),
            ('Suisse, Liechtenstein','QR-facture avec section paiement, TVA 8,1 / 2,6 / 3,8 %, en Suisse le décompte TVA en fichier pour le portail fiscal, rappels selon le droit suisse. Documents aussi en allemand, italien et anglais.'),
            ('Luxembourg','TVA 17 / 14 / 8 / 3 %. Documents en français ou en allemand.'),
            ('Maroc, Algérie, Tunisie','Maroc : TVA 20 / 10 %, facture électronique de la DGI progressivement obligatoire dès 2026. Algérie : TVA 19 / 9 %. Tunisie : TVA 19 / 13 / 7 %, facture électronique via TTN (El Fatoora) pour certaines entreprises. L’app ne transmet nulle part. Documents aussi en arabe.')],
'pl_box': 'L’app calcule et documente, mais ne transmet rien aux autorités et n’est pas une caisse certifiée. Les questions fiscales se règlent avec la fiduciaire ou l’expert-comptable.',
'pl_h': 'Prêt en six étapes',
'pl_steps': ['Télécharge l’app sur **github.com/Seededshee/servicemappe** : pour Android, Windows et Mac ou comme fichier pour le navigateur.',
             'Configurer : choisir nom et mot de passe, noter le code de récupération.',
             'Saisir l’entreprise : nom, adresse, numéro de TVA, coordonnées bancaires et logo.',
             'Choisir pays, langue et devise sous {{Admin › Sprache & Währung}}.',
             'Connecter ton compte e-mail : l’enveloppe en haut.',
             'Saisir le premier client et c’est parti.'],
'p12_b1h': 'LOGICIEL LIBRE',
'p12_b1': 'La David’s APP est un logiciel libre, dans le domaine public (Unlicense). Tu peux l’utiliser, l’adapter et la diffuser gratuitement. Elle est fournie sans garantie.',
'p12_b2h': 'TES DONNÉES',
'p12_b2': 'Les données restent sur tes appareils. L’app n’a besoin d’aucun compte chez un fournisseur. Un serveur à toi pour la synchronisation est possible, mais pas nécessaire.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Sans IBAN** (à l’étranger) : dans le même champ, inscris la banque et le numéro de compte ; le texte figure tel quel sur la facture. La ligne sous le nom de l’entreprise, tu l’écris aussi toi-même.']
L['pl_l']=L['pl_l']+' Si ton pays manque, choisis « {{Anderes Land}} » et saisis toi-même le taux et la monnaie. L’app écrit les montants selon l’usage du pays (1,234.50 ou 1.234,50) ; elle n’arrondit à 5 centimes qu’en francs suisses.'
L['p10_p4']=L['p10_p4']+' Si un client paie aussi les frais de rappel et l’intérêt moratoire après un rappel, l’app reconnaît quand même le paiement.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Déménagement** : si l’entreprise déménage ou change de pays et de monnaie, fixe une date d’effet sous {{Admin › Bilanz & Firma › Umzug}}. Les mandats antérieurs continuent d’être calculés et imprimés comme avant.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Le travail et le matériel figurent sur une seule facture ; la facturation séparée se règle sous «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' Une facture payée ne change plus : ce qui s’ajoute ensuite apparaît sous «{{Noch nicht verrechnet}}» et passe d’un seul geste sur une deuxième facture.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Deux mandats, une seule facture : dans le mandat, [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Le fichier pour le serveur, l’app le crée elle-même : [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Le petit matériel reçoit un prix fixe sous {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} montre tout en haut ce qui ne va pas : factures en retard, travaux terminés sans facture, argent de la banque sans facture. En dessous figurent les chiffres courants et les trimestres, aussi en PDF. Sur les factures, seul le total est arrondi vers le bas.'

# 2.41.1 Inhalt
L['p11_h4']="Règles dans l'équipe"
L['p11_p4']="Ce que les collaborateurs saisissent à la main pour les heures ne vaut qu'après l'approbation de l'admin ; ce qui est timbré vaut tout de suite. Les frais se saisissent dans le mois en cours. Sous {{Frühere Stände}}, l'admin récupère la liste des produits d'un des 14 derniers jours ; si un stock passe sous 5 pièces, l'app signale qu'il faut recommander."

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('travail préparatoire, travail ultérieur','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} et {{Partner}} sont séparés ; chaque fiche peut avoir plusieurs adresses e-mail.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}** : choisis ton métier sous {{Einstellungen}} › {{Das braucht die Firma}}. L’intervention demande ensuite ce qui convient, au garage par exemple la plaque et le kilométrage, et propose ses propres modèles pour Constat et {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}** : jusqu’à 5 entreprises sous {{Einstellungen}}, chacune avec sa mémoire et ses utilisateurs.']
L['bu_p3']=L['bu_p3']+' Sous {{Admin › Rechnungswesen}} › {{Ausgaben}}, tu saisis les dépenses uniques et récurrentes. {{Auswertung}} montre le bénéfice, {{Kontrolle}} les prochaines semaines.'
_r=('{{Lohn und Personalangaben}}','Le salaire, les données personnelles et les contrats sont chiffrés chez le collaborateur ; seule la personne qui connaît le mot-clé du bilan les voit.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' De nouveaux codes sont disponibles plus tard sous {{Admin › Codes}} ; la clé générale actuelle et ton mot de passe suffisent.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Il s’ouvre avec ton compte admin ; les collaborateurs n’en voient rien.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Le salaire, les données personnelles et les contrats sont chiffrés chez le collaborateur ; seul l’admin les voit.'),('{{Nummern}}','Sous {{Admin › Firma › Nummern}}, tu fixes pour chaque type ce qui figure avant et après le numéro.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='Dans une nouvelle entreprise, certaines choses restent bloquées tant que le métier, les coordonnées et les prix ne sont pas saisis. Un toucher mène au bon endroit. Sous {{Admin › Firma › Das braucht die Firma}}, tu désactives ce dont tu n’as pas besoin ; rien n’est supprimé.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Sous {{Einstellungen}}, chacun choisit {{Hell}}, {{Dunkel}}, {{Regenbogen}} ou {{Wie Gerät}}, et une couleur. Une image à soi derrière la connexion est possible si l’admin l’autorise.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Elle est valable 2 heures.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Se connecter avec le mot de passe initial.'
L['p5_steps'].insert(2,'L’app s’ouvre après la première synchronisation : via le serveur ou avec un autre appareil.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Bloquer l’appareil**: L’app s’y ferme et seul l’admin peut l’ouvrir. Les autres entreprises sur l’appareil restent ouvertes.<br>**Y masquer l’entreprise**: Elle n’y est plus proposée sur la page de connexion. Qui connaît son nom l’ouvre avec « Plus › Ouvrir une autre entreprise ».<br>Cela s’applique dès la prochaine synchronisation de l’appareil.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'fr',['Terminé. Avec le plus en haut à droite, tu saisis mandats, clients et factures.', 'Dans un fichier verrouillé avec son propre mot de passe', 'Garde ce fichier et son mot de passe séparément. Qui a les deux accède à toutes les données.', "Ou termine d'abord et remplis la facturation plus tard.", 'Mandat lié avec tout dedans, facturation séparée', 'Choisir les positions, textes et numéro propres', 'Le formulaire porte un tiret', "Seul l'admin modifie le catalogue. Ta proposition lui est envoyée."])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'fr',["Compte l'argent dans la caisse. L'app te dit si c'est juste.", 'Tous les soldes sur une page : comptes bancaires, caisse, carte.', "Saisis une fois le solde de chaque compte. Ensuite, l'app continue le calcul.", 'Demande ton propre serveur, à cause du cours du jour', 'Chaque paiement avec son cours, et le solde au 31.12.', "Chaque jour est archivé tout seul. Ensuite, seul ce que l'admin confirme change encore.", 'Une réparation demande un devis.', "La signature vaut aussi pour les jours où le client n'était pas sur place.", 'Mise en évidence près de la signature et sur le rapport. Vide signifie : pas de phrase.', 'Visibles lors de la signature. Elles sont aussi jointes à chaque rapport.', "Ou termine d'abord et remplis la facturation plus tard.", 'Langue et devise', 'Entreprise', 'Tous touchent le fichier et choisissent David’s APP.', 'Celui qui a modifié quelque chose envoie aussi une fois.', "Tous les appareils se synchronisent tout seuls, sans serveur à toi. Il suffit d'une boîte e-mail, de préférence réservée à cela.", "Les heures supplémentaires ne comptent que lorsque l'admin les a approuvées.", 'Le saisir une fois suffit. Ces jours-là, tout le monde a congé.'])

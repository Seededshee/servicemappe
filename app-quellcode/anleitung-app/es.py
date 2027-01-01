L = {
'lang': 'es',
'doc_title': 'David’s APP – Guía de la app',
'hdr': 'DAVID’S APP · GUÍA',
'foot': 'David’s APP · Guía de la app · Versión {v} · Estado {d}',
'date': '26 de diciembre de 2026',
'sec_ueb': 'VISTA GENERAL',
'sec_grund': 'PRIMEROS PASOS',
'sec_arb': 'TRABAJAR',
'sec_adm': 'EQUIPO Y DATOS',
'sec_land': 'TU PAÍS',
'MERKE': 'RECUERDA',
'TIPP': 'CONSEJO',
'ACHTUNG': 'ATENCIÓN',
# Titelseite
'c_title': 'Tu trabajo<br>en un solo lugar',
'c_sub': 'Guía de David’s APP',
'c_intro': 'Para vendedores, comerciantes y proveedores de servicios que quieren llevar su trabajo ellos mismos, sin secretaría: clientes, citas, encargos, facturas y correo en un solo lugar, en el PC y el móvil. Gratis, sin suscripción, y tus datos se quedan contigo.',
'c_ver': 'Versión {v} · Estado {d}',
'c_note': 'Todos los nombres, direcciones e importes de esta guía son inventados. Las capturas muestran la interfaz en alemán.',
'c_shots': '',
# Seite 2
'p2_t': 'La app de un vistazo',
'p2_l': 'Recibir una consulta, planificar una cita, anotar el trabajo, hacer la factura, contestar correos: todo en el mismo lugar y con pocos toques, incluso sin internet.',
'p2_flow': [('Cliente','¿Quién?'),
            ('Encargo','¿De qué se trata?'),
            ('Visita','El trabajo en casa del cliente o en el taller'),
            ('Factura','Facturar y cobrar')],
'p2_rel': 'Un cliente puede tener muchos encargos. Un encargo puede tener varias visitas, pero una sola factura.',
'p2_pc': 'En el PC',
'p2_pc_li': ['[[Neu erfassen]] arriba a la izquierda: todo lo nuevo empieza aquí.',
             'A la izquierda el menú: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{E-Mail}}, {{Rechnungen}} y más.',
             'Arriba la búsqueda: nombre, teléfono, dirección, encargo, aparato o fecha. También encuentra funciones de la app y pasajes de esta guía.',
             '[(Jetzt sperren)] abajo a la izquierda cuando te alejas.'],
'p2_hy': 'En el móvil',
'p2_hy_li': ['Abajo la barra: {{Heute}}, {{Kalender}}, {{Aufträge}}, {{Kunden}}, {{Mehr}}.',
             'Arriba a la derecha [[+]] para «{{Neu erfassen}}», al lado el sobre para el correo.'],
'p2_merke': 'Sin suscripción, sin cuenta en ningún proveedor, sin botón de guardar: la app guarda al instante cada dato en tu dispositivo.',
'p2_cap': 'La página de inicio «{{Heute}}» en el PC',
'toc': [('PRIMEROS PASOS',[(2,'La app de un vistazo'),
         (3,'Primer inicio: configurar la app'),
         (4,'Los códigos de tu empresa'),
         (5,'Empresa, dispositivos y empleados'),
         (6,'Entrar, bloquear y la página de inicio')]),
        ('TRABAJAR',[(7,'Nuevo registro y clientes'),
         (8,'El encargo'),
         (9,'La visita'),
         (10,'Trabajo y factura'),
         (11,'Correo con el cliente'),
         (12,'Contabilidad')]),
        ('EQUIPO Y DATOS',[(13,'Equipo, copia de seguridad y seguridad'),
         (14,'Términos en breve')]),
        ('TU PAÍS',[(15,'Qué hace la app en tu país')])],
# Seite 3
'p3_t': 'Primer inicio: configurar la app',
'p3_l': 'En el primer inicio la app está vacía. En pocos minutos está lista para tu empresa: nombre, contraseña, listo. No hay códigos de fábrica ni cuenta en ningún proveedor.',
'p3_cap': ['Dispositivo vacío', 'Configuración'],
'p3_steps': ['Abre la app. En un dispositivo vacío aparece «{{Gerät einrichten}}».',
             'Toca [[Neu anfangen]]. También si trabajas solo.',
             'Escribe nombre y apellido y dos veces una contraseña: al menos 8 caracteres, una mayúscula y un carácter especial.',
             '[[Weiter]]. La app muestra tu **código de recuperación** personal. Anótalo o imprímelo y luego [(Ist gesichert)].',
             'Listo: en «{{Heute}}» tres pasos te guían: introducir la empresa, los clientes, la primera factura o el primer encargo. Este dispositivo es el **Dispositivo 1**, tu dispositivo principal. Lo que falte aparece después en la lista «{{Noch einrichten}}».'],
'p3_achtung': 'Sin la contraseña y sin el código de recuperación nadie puede volver a acceder a los datos. No hay puerta trasera, ni siquiera para quienes desarrollan la app.',
'p3_tipp': 'A una empresa **existente** te unes con «{{Aus Backup wiederherstellen}}», «{{QR-Code vom Admin-Gerät}}» o «{{Neuer Mitarbeiter}}».',
'p3_h1': '¿Para qué sirve el código de recuperación?',
'p3_t1': 'Cada persona tiene su propio código. Con él pones una contraseña nueva si la olvidas y abres tu copia de seguridad en un dispositivo nuevo. Un código nuevo lo creas cuando quieras en {{Einstellungen › Mein Profil}}.',
'p3_h2': 'La app lo guarda todo cifrado',
'p3_t2': 'Los datos se guardan cifrados en tu dispositivo. Sin iniciar sesión no se pueden leer. No hace falta cuenta en ningún proveedor ni servidor.',
# Seite 4
'p4_t': 'Los códigos de tu empresa',
'p4_l': 'Si trabajas solo, basta tu código de recuperación. Para un equipo generas una vez dos códigos: para emergencias, empleados nuevos y copias de seguridad.',
'p4_cap': ['Aviso en la parte superior', 'Anotar los códigos'],
'p4_th': ['CÓDIGO', 'PARA QUÉ'],
'p4_rows': [('**Llave maestra**<br>20 caracteres','Emergencia: poner una contraseña nueva («{{Notfall mit Generalschlüssel}}») y funciones especiales.'),
            ('**Llave de recuperación**<br>16 cifras','Abre las copias de seguridad y el archivo de rescate. Recupera todo en un dispositivo nuevo.')],
'p4_steps': ['Arriba aparece «{{Noch keine eigenen Codes}}». Toca [(Jetzt erzeugen)].',
             'Anota los dos códigos **a mano en papel**, con el identificador y la fecha.',
             '[[Notiert, weiter]], luego vuelve a teclear los dos códigos del papel para comprobarlos y toca [[Codes ändern]].'],
'p4_merke': 'Los códigos solo se muestran esta vez. La app no los guarda en texto legible. Códigos nuevos hay más tarde en {{Admin › Codes}}; para ello hacen falta los actuales.',
'p4_achtung': 'Guarda el papel en un lugar seguro, por ejemplo en una caja fuerte. Nunca lo fotografíes ni lo envíes por correo o chat.',
# Seite 5
'p5_t': 'Empresa, dispositivos y empleados',
'p5_l': 'Al principio introduces tu empresa. Más dispositivos y empleados se añaden cuando los necesitas.',
'p5_cap': ['{{Admin › Bilanz & Firma › Firma}}', 'Editar los datos'],
'p5_h': 'Tu empresa',
'p5_p': 'En **{{Admin › Bilanz & Firma › Firma}}** [(Bearbeiten)]: nombre de la empresa, dirección, teléfono, tipo de IVA y NIF. Nombre y dirección aparecen arriba en todos los formularios, facturas y cartas. Más rápido: [(Alte Rechnung einlesen)], la app toma nombre, dirección e IBAN.',
'p5_li': ['**Factura QR**: introduce el IBAN o QR-IBAN de la empresa (cuentas en Suiza y Liechtenstein). Así cada factura lleva una parte de pago con código QR.',
          '**Pagar en línea**: enlace de pago (p. ej. Stripe o PayPal) y dirección cripto justo debajo del IBAN. La factura muestra un código QR para cada uno.',
          '**Logo y colores**: en {{Admin › Grafische Elemente}}. El logo aparece arriba en los documentos.',
          '**Precios**: tarifas por hora, desplazamiento por lugar y tarifas planas en {{Admin › Rechnungswesen › Preise}}.'],
'p5_merke': 'Los precios y tipos nuevos solo valen para lo nuevo. Las facturas terminadas se quedan como están.',
'p5_h2': 'Empleados nuevos',
'p5_steps': ['En el dispositivo principal: {{Admin › Abgleich & Geräte}} › [(Neuer Mitarbeiter einrichten)]. La app crea una invitación (archivo Einladung_….txt o código QR).',
             'En el dispositivo nuevo: página de acceso › [(Neuer Mitarbeiter)] › cargar o fotografiar la invitación.',
             'La persona elige su contraseña. Lo que puede ver y editar lo decides tú en {{Admin › Mitarbeiter}}.'],
'p5_h3': 'Sincronizar varios dispositivos',
'p5_p3': 'Cada dispositivo tiene todos los datos. Para que todos estén al día, los dispositivos se sincronizan: por código QR de uno a otro, por archivo o automáticamente con un servidor propio ({{Admin › Abgleich & Geräte}}).',
'p5_tipp': 'El Dispositivo 1 es el principal. En él se reúnen las copias de seguridad y las autorizaciones. Déjalo en la oficina. Si dos dispositivos cambian el mismo encargo a la vez, se conservan ambos cambios.',
# Seite 6
'p6_t': 'Entrar, bloquear y la página de inicio',
'p6_l': 'Tres cosas necesitas cada día: entrar, bloquear y la página de inicio «{{Heute}}».',
'p6_cap': ['Entrar', 'La página de inicio «{{Heute}}»'],
'p6_h1': 'Entrar',
'p6_steps': ['Elige el nombre de acceso (quien configuró la app se llama «Admin») y escribe la contraseña.',
             '[[Anmelden]]: llegas a «{{Heute}}».',
             '¿Olvidaste la contraseña? Con tu código de recuperación pones tú mismo una nueva.'],
'p6_h2': 'Bloquear',
'p6_p2': '[(Jetzt sperren)] cierra la app al instante (PC: abajo a la izquierda; móvil: en «{{Mehr}}»). Si no se usa, se bloquea sola a los pocos minutos. Después basta la huella (Android) o un PIN corto: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Guardar y ayuda',
'p6_p3': 'No hay botón de guardar. La app guarda cada dato al instante, también sin internet. El pequeño **?** junto a los textos explica brevemente qué significan. ⋯ arriba a la derecha abre más funciones.',
'p6_h4': 'La página de inicio «{{Heute}}»',
'p6_li': ['**Búsqueda**: cliente, teléfono, dirección, encargo, aparato o fecha. También encuentra funciones de la app y pasajes de esta guía.',
          '**Área**: {{Alle}}, {{Laden}}, {{Service}} o {{Büro}}.',
          '**{{Läuft gerade}}**: visitas empezadas. Tócalas para seguir trabajando.',
          '**{{Heute}}, {{Morgen}}**: tus citas. **{{Im Büro erledigen}}**: consultas, pedidos, facturas.'],
'p6_achtung': 'Tu contraseña es solo tuya. No se la des nunca a nadie.',
# Seite 7
'p7_t': 'Nuevo registro y clientes',
'p7_l': 'Todo lo nuevo empieza con «{{Neu erfassen}}» (en el móvil [[+]]). Luego la app pregunta por el cliente.',
'p7_cap': ['{{Neu erfassen}}', 'La ficha del cliente'],
'p7_th': ['¿QUÉ PASA?', 'CAMINO'],
'p7_rows': [('Trabajo en casa del cliente o en el taller, ahora o con cita','{{Servicegang}}'),
            ('Recibir una consulta, una venta, un pedido o un aparato para reparar','{{Laden}}'),
            ('Escribir solo una factura, sin encargo','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Anotar algo rápido, más tarde un encargo','{{Kalendereintrag}}'),
            ('El cliente quiere saber más o menos cuánto cuesta','{{Erste Übersicht}}'),
            ('Ya hay una hoja de encargo (papel o escaneo)','{{Aus Foto}} o {{Aus Datei}}')],
'p7_h': 'Buscar y crear clientes',
'p7_steps': ['Primero busca: nombre, teléfono, dirección o n.º de cliente.',
             '¿Encontrado? Tócalo. La ficha muestra contacto, correos y encargos.',
             '¿No está? [(Kunde erfassen)]: para empezar basta un nombre, una empresa o un teléfono. [(Adresse einfügen)] rellena los campos a partir de un mensaje copiado, [(Visitenkarte)] a partir de una foto.'],
'p7_p': 'En la ficha del cliente: [[Neuer Auftrag für diesen Kunden]]. El idioma de los documentos vale para formularios, facturas y correos de ese cliente. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Primero buscar, luego crear. Los cambios en los datos del cliente valen al instante para todos sus encargos.',
# Seite 8
'p8_t': 'El encargo',
'p8_l': 'El encargo lo reúne todo: cliente, aparatos, citas, documentos, correos y factura.',
'p8_cap': 'Un encargo en el PC',
'p8_li': ['**Barra de estado arriba**: tipo · liquidación · estado, p. ej. «{{Serviceeinsatz}} · {{Abr. offen}} · {{Läuft}}».',
          '[[Start]] empieza la visita y pone en marcha el reloj.',
          '⋯ abre {{Abrechnung}}, estado y {{Administrativ/Docs}} (notas, documentos, archivo).',
          '**Pestañas**: {{Übersicht}}, {{Termine}}, {{Geräte}}, {{Verlauf}}. «{{Geräte}}» es la única lista para aparatos del cliente, pedidos y material.',
          '**{{Nächster Schritt}}**: la app te dice qué toca ahora.'],
'p8_h1': 'El estado',
'p8_p1': '{{Offen}} › {{Geplant}} › {{Läuft}} › {{Abgeschlossen}} › {{Rechnung verschickt}} › {{Bezahlt}}. El estado sigue solo a las visitas y a la factura.',
'p8_h2': 'La liquidación',
'p8_p2': 'Una vez por encargo, como muy tarde antes de cerrarlo: ¿quién paga? Factura, garantía, ampliación de garantía o gesto comercial. Con factura: presupuesto sí o no.',
'p8_tipp': '¿Cerrado demasiado pronto? Toca el estado en la barra de estado y elige «{{Wieder öffnen}}». Todos los datos se conservan.',
# Seite 9
'p9_t': 'La visita',
'p9_l': 'La visita es el formulario del trabajo. Lo recorres sección por sección; la app guarda sobre la marcha.',
'p9_cap': 'Sección 1 de 11',
'p9_li': ['Arriba la sección, p. ej. «1 / 11 {{Kunde und Termin}}». Al tocarla ves todas las secciones.',
          'La barra muestra cuánto está hecho. La flecha lleva a la siguiente sección.',
          '¿Una sección no aplica? Toca «{{entfällt}}». En el formulario pondrá «{{entfällt}}».',
          '¿Prefieres como en papel? [(Stattdessen mit dem Formular)]. Lo anotado se conserva.'],
'p9_th': ['FORMULARIO', 'DÓNDE', 'PARTICULAR'],
'p9_rows': [('{{Service-Auftrag}}','en casa del cliente','en una página: trabajos, tiempo, material, firma. «{{Ausführlich}}» muestra todas las secciones.'),
            ('Informe de servicio','en casa del cliente','detallado: avería, red, resultado'),
            ('{{Werkstattrapport}}','en el taller','recepción y devolución; tiempo apuntado después en vez del reloj'),
            ('{{Installation und Übergabe}}','en casa del cliente','instalación, aparatos, conexiones, red, domótica, entrega')],
'p9_h': 'Firma y cierre',
'p9_steps': ['Para el reloj (sección «{{Zeit}}» o arriba a la derecha).',
             'Sección «{{Unterschrift}}»: muestra el formulario a pantalla completa y el cliente firma con el dedo.',
             '[[Servicegang abschliessen]]. El formulario se guarda como PDF en {{Administrativ/Docs}}.'],
'p9_tipp': '¿El cliente no puede firmar? «{{Ohne Unterschrift fortfahren}}». Queda anotado en el formulario.',
'p9_merke': 'No hace falta rellenarlo todo de una vez. Interrumpir no es problema: los datos están guardados.',
# Seite 10
'p10_t': 'Trabajo y factura',
'p10_l': 'Del trabajo anotado sale la factura con pocos toques, con tu logo y en el idioma del cliente.',
'p10_cap': '{{Mehr}} › {{Rechnungen}}',
'p10_h1': 'Trabajo y costes',
'p10_li': ['En el encargo [(Zum Aufwand)]: trabajo previo, trabajo posterior y total, en horas y dinero.',
           'Elige la tarifa por hora, el desplazamiento con tiempo y lugar, luego material, precios y otros costes.'],
'p10_h2': 'La factura',
'p10_steps': ['¿Encargo cerrado? {{Abrechnung}} › revisar la factura. El borrador sigue al encargo hasta que se crea el PDF.',
              'Enviarla por correo con PDF o anotar el envío. Con una cuenta de correo conectada sale directamente. En Suiza y Liechtenstein, con el IBAN guardado, lleva una parte de pago QR.',
              'Pago recibido: [[Als bezahlt markieren]]. Vencida: elige el 1.º o 2.º recordatorio y envía de nuevo.'],
'p10_direkt': 'Sin encargo: [[+]] › {{Rechnung schreiben}} › cliente › posiciones › PDF.',
'p10_h3': 'La página «{{Rechnungen}}»',
'p10_p3': 'En {{Mehr}} › {{Rechnungen}} ves qué facturas faltan por enviar, dónde falta el pago y qué se pagó hace poco.',
'p10_h4': 'Pagos e impuestos',
'p10_p4': 'En {{Admin › Rechnungswesen}} cargas el archivo del banco (camt.053 o camt.054). La app asigna los pagos a las facturas por la referencia. Ventas e IVA están en {{Admin › Bilanz & Firma}}.',
'p10_merke': 'En los documentos para clientes figura siempre el nombre de tu empresa, nunca el de un empleado.',
# Seite 11: E-Mail
'pm_t': 'Correo con el cliente',
'pm_l': 'Tus correos llegan a la app y quedan con el cliente y el encargo correctos. Contestar, confirmar citas o enviar facturas es cuestión de pocos toques.',
'pm_cap': ['La bandeja de entrada', 'Un correo con cliente'],
'pm_steps': ['El sobre de arriba abre «{{E-Mail}}». La primera vez escribe dirección, nombre y contraseña y luego [[Anmelden und prüfen]].',
             'La app recoge los correos nuevos al arrancar y luego cada 5 minutos. El número del sobre indica cuántos son nuevos.',
             'Correo nuevo con el lápiz de abajo a la derecha. Las plantillas ponen saludo, cita y firma en el idioma del cliente.'],
'pm_merke': 'La app para Android, Windows y Mac se conecta directamente con el proveedor (IMAP o POP3, más SMTP). En el navegador y en el iPhone se hace a través de un servidor propio. Gmail y Microsoft no están integrados a propósito; para ellos está [(Mit Mail-App senden)].',
'pm_h1': 'Cliente y encargo',
'pm_p1': 'La app asigna sola: al cliente por su dirección, al encargo cuando alguien responde a tu correo o el número de encargo está en el asunto. Si no, toca [(Zuordnen)] en el correo. [(Als Auftrag übernehmen)] convierte una consulta directamente en encargo.',
'pm_h2': 'Buscar',
'pm_p2': 'La búsqueda de arriba a la derecha encuentra correos por nombre, empresa, n.º de cliente o de encargo. Debajo salen los clientes y encargos que coinciden: al tocarlos ves todos sus correos, y [(Alle zuordnen)] asigna los demás al instante.',
'pm_tipp': 'Cada correo aparece también en el cliente y en el historial del encargo, junto con los enviados. Así ves de un vistazo qué se ha acordado.',
'pm_h3': 'Facturas y circulares',
'pm_p3': 'Facturas, recordatorios y presupuestos salen con PDF directamente desde el encargo; una copia queda en «{{Gesendet}}». Una circular llega a muchos clientes a la vez en copia oculta, directamente desde tu cuenta o con la app de correo. Publicidad solo a clientes que lo han aceptado. Si quieres, la app envía sola los recordatorios de citas: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Contabilidad',
'bu_l': 'La app propone los asientos y tú los confirmas. Así el balance y la cuenta de resultados salen sobre la marcha.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Configúralo una vez en {{Admin › Bilanz & Firma › Bilanz}}. Una palabra clave propia protege tus libros.',
             'En «{{Vorschläge}}» están listas las facturas, los pagos y los gastos. Revisa y luego [[Ausgewählte buchen]].',
             'Factura o recibo: [(Beleg fotografieren)] o [(Datei wählen)]. La app los lee sola, sin internet, también los tickets de caja en papel. Comprueba brevemente y contabiliza. De camino: [(Beleg)] en **+**, fotografiar y archivar, contabilizar más tarde.',
             'Elige el extracto bancario (camt.053) como archivo: la app reconoce los pagos de clientes y a proveedores.'],
'bu_merke': 'Solo se contabiliza lo que confirmas. Si una factura cambia después, la app propone la corrección.',
'bu_h1': 'Recibos y proveedores',
'bu_p1': 'El recibo queda cifrado junto al asiento. Las facturas de proveedores pendientes aparecen en una lista con su vencimiento; la app tiene en cuenta el descuento por pronto pago. Si una factura llega por correo, toca allí [(In die Buchhaltung)].',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'La app lee tickets de caja y facturas en papel sin IA. Una IA ayuda además con la letra manuscrita y las fotos difíciles: en tu propio ordenador (Ollama) o en un proveedor con tu clave; entonces la imagen va a ese proveedor.',
'bu_h3': 'Para tu gestoría',
'bu_p3': 'En «{{Abschluss und Archiv}}» está todo listo: asientos para Banana, Abacus o bexio, diario, balance y los recibos como archivos.',
'bu_tipp': 'Sin obligación de IVA: en los ajustes de las propuestas, elige que la app no separe el IVA.',
# Seite 13
'p11_t': 'Equipo, copia de seguridad y seguridad',
'p11_l': 'Si trabajas con otros, cada persona ve solo lo que corresponde a su trabajo. Tus datos los guardas con un clic.',
'p11_cap': 'Empresa y ajustes',
'p11_th': ['QUÉ', 'ADMIN', 'EMPLEADO', 'APRENDIZ'],
'p11_rows': [('Ver y editar {{Heute}}, {{Kalender}}, {{Kunden}} y {{Aufträge}}',1,1,1),
             ('Nuevo registro, rellenar visitas, recoger firmas',1,1,1),
             ('Registro de tiempo y gastos propios',1,1,1),
             ('Escribir correos, enviar facturas, reclamar pagos',1,1,0),
             ('Fijar precios e IVA, conciliar pagos, balance',1,0,0),
             ('Usuarios, empresa, copia de seguridad, archivo, borrado, registro',1,0,0)],
'p11_h1': 'Copia de seguridad',
'p11_p1': '{{Admin › Daten & Archiv}} › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). En un dispositivo nuevo, este archivo y tu código de recuperación lo devuelven todo; con los códigos de la empresa, la llave de recuperación. Si el sistema borra los datos porque la memoria está casi llena, la app los recupera de su segunda copia en el dispositivo. La copia de seguridad sigue siendo necesaria.',
'p11_h2': 'Nueva versión',
'p11_p2': '{{Einstellungen › App-Version}}. Solo se pueden instalar versiones firmadas con la clave del editor. Después la sincronización reparte la versión a todos los dispositivos. Allí, [(App für andere Geräte)] muestra las descargas para Android, Windows y Mac.',
'p11_h3': 'Hoja de seguridad',
'p11_p3': 'En {{Admin › Daten & Archiv}} la app crea una hoja confidencial con todas las funciones especiales de acceso, sincronización y emergencia. Imprímela y guárdala con los códigos.',
'p11_merke': 'Cuando te alejes, toca «{{Jetzt sperren}}». La contraseña y los códigos no se dan nunca a nadie.',
# Seite 14
'p12_t': 'Términos en breve',
'p12_l': 'Los términos más importantes de la app, por tema.',
'p12_rows': [('Encargo','Todo sobre una petición de un cliente: número, visitas, documentos, correos y una factura.'),
             ('Visita','Un trabajo con formulario, tiempo y firma.'),
             ('Pendiente','Devolver una llamada, soporte o reclamación con plazo.'),
             ('Trabajo','Tiempo, material y costes de un encargo.'),
             ('Primer resumen','Estimación de costes sin compromiso y sin encargo.'),
             ('Presupuesto','El precio por adelantado y por escrito.'),
             ('Gesto comercial','Gratis por voluntad propia, sin garantía. Necesita un motivo y quién lo aprobó.'),
             ('Ampliación de garantía','Garantía adicional más allá del plazo legal.'),
             ('Circular','Un correo a muchos clientes a la vez, en copia oculta.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Los visitantes de tu web eligen una cita libre; tú la confirmas en la app.'),
             ('Sincronización','Los dispositivos intercambian sus cambios: por código QR, archivo o servidor.'),
             ('Dispositivo 1','El dispositivo principal, donde se configuró la app primero.'),
             ('Código de recuperación','Personal: para una contraseña olvidada y para tu copia de seguridad.'),
             ('Llave maestra','Código de la empresa para emergencias y funciones especiales.'),
             ('Llave de recuperación','Código de la empresa para copias de seguridad y el archivo de rescate.')],
# Seite 15: Land
'pl_t': 'Qué hace la app en tu país',
'pl_l': 'Elige el país de tu empresa en {{Admin › Sprache & Währung}}. Así encajan recordatorios, avisos legales y tipos de IVA. En todos los países: varios tipos de IVA por factura, liquidación de IVA, factura electrónica (UBL, Peppol), importación de ficheros bancarios.',
'pl_th': ['PAÍS', 'EN LA APP'],
'pl_rows': [('España','IVA 21 / 10 / 4 / 0 %. Verifactu (obligatorio desde el 1.1.2027 para sociedades y el 1.7.2027 para los demás): la app genera los registros de alta y anulación con cadena de huellas (SHA-256), con QR opcional en la factura (Interfaces › Verifactu). No envía nada a la AEAT ni está certificada como software Verifactu: el envío, con software autorizado o tu gestor.'),
            ('México, Argentina, Estados Unidos','Documentos en español (EE. UU. también en inglés), tipos de impuesto libres, varios tipos por factura, recordatorios con aviso legal neutro. La factura electrónica oficial (CFDI en México, ARCA en Argentina) se emite con el sistema oficial o un proveedor autorizado.')],
'pl_box': 'La app calcula y documenta, pero no comunica nada a las autoridades y no es una caja registradora certificada. Las dudas fiscales, con tu asesor o gestor.',
'pl_h': 'Listo en seis pasos',
'pl_steps': ['Descarga la app en **github.com/Seededshee/servicemappe**: para Android, Windows y Mac o como archivo para el navegador.',
             'Configurar: elige nombre y contraseña y anota el código de recuperación.',
             'Introduce la empresa: nombre, dirección, NIF, datos bancarios y logo.',
             'Elige país, idioma y moneda en {{Admin › Sprache & Währung}}.',
             'Conecta tu cuenta de correo: el sobre de arriba.',
             'Crea el primer cliente y a trabajar.'],
'p12_b1h': 'SOFTWARE LIBRE',
'p12_b1': 'David’s APP es software libre y de dominio público (Unlicense). Puedes usarla, adaptarla y compartirla gratis. Se ofrece sin garantía.',
'p12_b2h': 'TUS DATOS',
'p12_b2': 'Los datos se quedan en tus dispositivos. La app no necesita cuenta en ningún proveedor. Un servidor propio para sincronizar es posible, pero no necesario.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Sin IBAN** (en el extranjero): en el mismo campo escribe el banco y el número de cuenta; el texto aparece tal cual en la factura. La línea bajo el nombre de la empresa también la escribes tú.']
L['pl_l']=L['pl_l']+' Si falta tu país, elige «{{Anderes Land}}» e introduce tú el tipo de impuesto y la moneda. La app escribe los importes como se acostumbra en el país (1,234.50 o 1.234,50); solo redondea a 5 céntimos en francos suizos.'
L['p10_p4']=L['p10_p4']+' Si tras un recordatorio el cliente paga también los gastos de reclamación y el interés de demora, la app reconoce el pago igualmente.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Traslado**: si la empresa se traslada o cambia de país y moneda, fija una fecha de efecto en {{Admin › Bilanz & Firma › Umzug}}. Los encargos anteriores se siguen calculando e imprimiendo como antes.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Trabajo y material van en una sola factura; la facturación por separado se ajusta en «{{Weitere Angaben}}».'
L['p10_steps'][2]=L['p10_steps'][2]+' Una factura pagada ya no cambia: lo que se añade después aparece como «{{Noch nicht verrechnet}}» y con un toque pasa a una segunda factura.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Dos encargos, una sola factura: en el encargo, [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' El archivo para el servidor lo crea la propia app: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Después cada línea muestra su propia moneda; en {{Admin › Bilanz & Firma › Umsatz & Steuern}} eliges el modelo.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'El material pequeño recibe un precio fijo en {{Einstellungen › Preise}}.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} muestra arriba lo que no cuadra: facturas vencidas, trabajos terminados sin factura, dinero del banco sin factura. Debajo están las cifras actuales y los trimestres, también en PDF. En las facturas solo se redondea hacia abajo el total.'

# 2.41.1 Inhalt
L['p11_h4']='Reglas en el equipo'
L['p11_p4']='Lo que los empleados introducen a mano en el horario solo vale cuando el admin lo aprueba; lo fichado vale al instante. Los gastos se introducen en el mes en curso. En {{Frühere Stände}} el admin recupera la lista de productos de uno de los últimos 14 días; si unas existencias bajan de 5 unidades, la app avisa de que conviene volver a pedir.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('trabajo previo, trabajo posterior','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} y {{Partner}} aparecen por separado; cada ficha puede tener varias direcciones de correo.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: elige tu sector en {{Einstellungen}} › {{Das braucht die Firma}}. La visita de servicio pregunta entonces lo adecuado, en un taller por ejemplo matrícula y kilometraje, y ofrece plantillas propias para Diagnóstico y {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: en {{Einstellungen}} puedes llevar hasta 5 empresas. Cada una tiene su propia memoria y sus propios usuarios.']
L['bu_p3']=L['bu_p3']+' En {{Admin › Rechnungswesen}} › {{Ausgaben}} anotas los gastos únicos y los recurrentes. {{Auswertung}} muestra el beneficio, {{Kontrolle}} las próximas semanas.'
_r=('{{Lohn und Personalangaben}}','El sueldo, los datos personales y los contratos están cifrados en la ficha del empleado; solo los ve quien conoce la palabra clave del balance.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Códigos nuevos hay más tarde en {{Admin › Codes}}; bastan la llave maestra actual y tu contraseña.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Se abre con tu cuenta de admin; los empleados no ven nada de ello.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','El salario, los datos personales y los contratos están cifrados en la ficha del empleado; solo los ve el admin.'),('{{Nummern}}','En {{Admin › Firma › Nummern}} fijas para cada tipo qué va delante y detrás del número.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='En una empresa nueva algunas cosas están bloqueadas hasta que se introducen el oficio, los datos de la empresa y los precios. Al tocar se llega al lugar correcto. En {{Admin › Firma › Das braucht die Firma}} apagas lo que no necesitas; no se borra nada.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='En {{Einstellungen}} cada persona elige {{Hell}}, {{Dunkel}}, {{Regenbogen}} o {{Wie Gerät}}, y un color. Una imagen propia detrás del acceso es posible si el admin lo permite.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Vale 2 horas.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Iniciar sesión con la contraseña inicial.'
L['p5_steps'].insert(2,'La app se abre tras la primera sincronización: por el servidor o con otro dispositivo.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Bloquear dispositivo**: La app se cierra allí y solo el admin puede abrirla. Las demás empresas del dispositivo siguen abiertas.<br>**Ocultar allí la empresa**: Allí ya no se puede elegir en la página de inicio de sesión. Quien conozca su nombre la abre con «Más › Abrir otra empresa».<br>Se aplica en cuanto el dispositivo se sincronice la próxima vez.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'es',['Listo. Con el más de arriba a la derecha registras encargos, clientes y facturas.', 'Como archivo cerrado con contraseña propia', 'Guarda este archivo y su contraseña por separado. Quien tenga ambos accede a todos los datos.', 'O cierra primero y rellena la liquidación más tarde.', 'Encargo vinculado con todo dentro, liquidación propia', 'Elegir posiciones, textos propios, número propio', 'En el formulario aparece una raya', 'Solo el admin cambia el catálogo. Tu propuesta le llega a él.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'es',['Cuenta el dinero de la caja. La app te dice si coincide.', 'Todos los saldos en una página: cuentas bancarias, caja, tarjeta.', 'Introduce una vez el saldo de cada cuenta. Después la app sigue calculando.', 'Necesita tu propio servidor, por el tipo de cambio del día', 'Cada pago con su tipo de cambio, y las existencias al 31.12.', 'Cada día se archiva solo. Después solo cambia lo que el admin confirma.', 'Para la reparación hace falta un presupuesto.', 'La firma también vale para los días en que el cliente no estaba en el lugar.', 'Aparece destacada junto a la firma y en el parte. Vacío significa: sin frase.', 'Se pueden ver al firmar. También van adjuntas a cada parte.', 'O cierra primero y rellena la liquidación más tarde.', 'Idioma y moneda', 'Empresa', 'Todos tocan el archivo y eligen David’s APP.', 'Quien haya cambiado algo también envía una vez.', 'Todos los aparatos se sincronizan solos, sin servidor propio. Solo hace falta un buzón de correo, mejor uno solo para esto.', 'Las horas extra solo cuentan cuando el admin las ha aprobado.', 'Basta con introducirlo una vez. Esos días todos libran.'])

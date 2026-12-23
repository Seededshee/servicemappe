<?php
/* David’s APP: sync.php, Version 6 – Abgleich der App, Messenger (Funkbox), Eingang von Webseite und Shop,
   Online-Termine sowie E-Mail-Versand in einer Datei.
   Gemeinfrei (The Unlicense). Diese Datei erzeugt die App (Admin › Abgleich & Geräte › «sync.php»).

   Was der Server macht:
   - Abgleich: Er speichert nur verschlüsselte Pakete der Geräte und verteilt sie an die anderen Geräte.
     Lesen kann er sie nicht: Verschlüsselt wird auf dem Gerät mit dem Schlüssel des Teams.
   - Messenger: Er hält Postfächer mit verschlüsselten Nachrichten. Verschlüsselt wird auf den Handys,
     abgeholte Pakete löscht er sofort, alle anderen nach $FRIST_TAGE.
   - Im Browser geöffnet (ohne «?a=…») zeigt diese Datei die Messenger-App zum Installieren, z. B. fürs iPhone.
   - Eingang (ab Version 4): Kontaktformular der eigenen Webseite («?a=formular-js», «?a=formular-seite») und
     Bestellungen aus WooCommerce und Shopify («?a=shop&s=woo», «?a=shop&s=shopify»). Gespeichert wird nur
     Verschlüsseltes; lesen kann es nur die App. Dazu Lagerbestand an den Shop und E-Mails über den Mailserver
     der Firma: deren Zugangsdaten liegen hier nur verschlüsselt (den Schlüssel hat die App).
   - E-Mail-Konten (ab Version 5): Anmeldung beim Anbieter (IMAP oder POP3 und SMTP), Posteingang lesen und senden.
     Passwörter liegen nur verschlüsselt hier; Nachrichten werden nur durchgereicht, nie gespeichert.
     Gmail und Microsoft sind bewusst nicht eingebunden (eigene Anmeldeverfahren).
   - Online-Termine (ab Version 6): Die App schickt nur die freien Zeitfenster (ohne Namen). Das Formular der
     Webseite zeigt sie; eine Anfrage hält ihr Fenster, bis die App sie erledigt hat. Der Termin gilt erst mit Bestätigung.

   Zugangscode der App: In dieser Datei steht nie der Code selbst, höchstens sein Fingerabdruck (SHA-256).
   Ist unten keiner eingetragen, übernimmt der Server beim ersten Verbinden den Code des Admin-Geräts,
   und zwar nur innert 3 Tagen nach dem Hochladen dieser Datei. Danach gilt nur noch dieser Code.
   Den Messenger schaltet der Admin in der App ein (mit dem Zugangscode); wer mitmacht, braucht eine Einladung. */

$ZUGANG = '__ZUGANG__';                   /* Fingerabdruck des Zugangscodes; leer = Einrichtung durch das Admin-Gerät */
$ORDNER_APP = __DIR__ . '/servicemappe-daten';   /* Abgleich der App */
$ORDNER_FB = __DIR__ . '/funkbox-daten';         /* Messenger */
/* Abgleich */
$MAX_TAGE = 400;                          /* ältere Pakete werden gelöscht */
$MAX_TEIL_APP = 8 * 1048576;              /* höchstens 8 MB pro Teil */
$EINRICHTEN_TAGE = 3;                     /* so lange nach dem Hochladen ist die Einrichtung offen */
/* Messenger */
$FRIST_TAGE = 140;                        /* ältere Nachrichten und Dateien werden gelöscht */
$MAX_PAKET = 512 * 1024;                  /* eine Nachricht (verschlüsselt) */
$MAX_TEIL = 2 * 1048576;                  /* ein Teil einer Datei */
$MAX_TEILE = 400;                         /* Teile pro Datei (also gut 400 MB) */
$MAX_POSTFACH_MB = 300;                   /* höchstens so viel wartet in einem Postfach */
$MAX_POSTFAECHER = 5000;
$NEU_PRO_TAG_UND_IP = 10;                 /* so viele neue Postfächer pro Tag und Internet-Anschluss */

/* Messenger: «?fb» oder im Browser ohne «?a=…»; alles andere ist der Abgleich der App */
$istMessenger = isset($_GET['fb']) || ($_SERVER['REQUEST_METHOD'] === 'GET' && !isset($_GET['a']));
if ($istMessenger && !isset($_GET['a']) && $_SERVER['REQUEST_METHOD'] === 'GET') { funkbox_app(); exit; }

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: X-Token, X-Dev, X-Einrichten, X-Admin, X-Join, X-Box, X-Key, X-Write, X-Schluessel, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

/* ---------- gemeinsame Hilfen ---------- */
function antwort($daten, $code = 200) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function jsonLesen($datei) { if (!file_exists($datei)) return []; $j = json_decode((string)@file_get_contents($datei), true); return is_array($j) ? $j : []; }
function jsonSchreiben($datei, $daten, $flags = 0) { file_put_contents($datei . '.neu', json_encode($daten, $flags)); rename($datei . '.neu', $datei); }
function sperren($ordner) { $s = @fopen($ordner . '/sperre', 'c'); if ($s) flock($s, LOCK_EX); return $s; }
function entsperren($s) { if ($s) { flock($s, LOCK_UN); fclose($s); } }
function zugangLesen($datei) {
  if (!file_exists($datei)) return '';
  $t = (string)file_get_contents($datei); $p = strpos($t, "\n");
  $j = json_decode($p === false ? '' : substr($t, $p + 1), true);
  return (is_array($j) && isset($j['hash']) && preg_match('/^[0-9a-f]{64}$/', $j['hash'])) ? $j['hash'] : '';
}
function appZugangSoll() { global $ZUGANG, $ORDNER_APP; return preg_match('/^[0-9a-f]{64}$/', $ZUGANG) ? $ZUGANG : zugangLesen($ORDNER_APP . '/zugang.php'); }

if ($istMessenger) {
/* ====================== Messenger (Funkbox) ====================== */
$ORDNER = $ORDNER_FB;
function fehler($code, $status, $text = '') { antwort(['fehler' => $text !== '' ? $text : $code, 'code' => $code], $status); }
function kopf($name) { $k = 'HTTP_' . strtoupper(str_replace('-', '_', $name)); return isset($_SERVER[$k]) ? (string)$_SERVER[$k] : ''; }
function fp($code) { return hash('sha256', $code); }
function istId($s) { return is_string($s) && preg_match('/^[A-Za-z0-9_-]{16,64}$/', $s); }
function istCode($s) { return is_string($s) && strlen($s) >= 20 && strlen($s) <= 200; }
function istHash($s) { return is_string($s) && preg_match('/^[0-9a-f]{64}$/', $s); }
function nein() { usleep(300000); fehler('zugang', 403, 'Kein Zugang.'); }
function geheimLesen($datei) {   /* Datei beginnt mit einer PHP-Sperre, danach JSON */
  if (!file_exists($datei)) return [];
  $t = (string)file_get_contents($datei); $p = strpos($t, "\n");
  $j = json_decode($p === false ? '' : substr($t, $p + 1), true); return is_array($j) ? $j : [];
}
function geheimSchreiben($datei, $daten) {
  file_put_contents($datei . '.neu', "<?php http_response_code(404); exit; ?>\n" . json_encode($daten));
  rename($datei . '.neu', $datei);
}
function ordnerGroesse($d) { $g = 0; foreach (glob($d . '/*.bin') ?: [] as $f) $g += filesize($f); return $g; }
function loeschen($d) { if (!is_dir($d)) return; foreach (glob($d . '/{,.}[!.]*', GLOB_BRACE) ?: [] as $f) { is_dir($f) ? loeschen($f) : @unlink($f); } @rmdir($d); }

/* Datenordner anlegen und vor dem Web sperren */
foreach (['', '/boxen', '/dateien', '/teile'] as $u) if (!is_dir($ORDNER . $u)) @mkdir($ORDNER . $u, 0700, true);
if (!file_exists($ORDNER . '/.htaccess')) @file_put_contents($ORDNER . '/.htaccess', "Require all denied\nDeny from all\n");
if (!file_exists($ORDNER . '/index.html')) @file_put_contents($ORDNER . '/index.html', '');
if (!is_writable($ORDNER . '/boxen')) fehler('ordner', 500, 'Auf dem Server fehlt das Schreibrecht.');

$zugangDatei = $ORDNER . '/zugang.php';
$zugang = geheimLesen($zugangDatei);
$adminSoll = (isset($zugang['admin']) && istHash($zugang['admin']) ? $zugang['admin'] : '');
$joinSoll = isset($zugang['join']) && istHash($zugang['join']) ? $zugang['join'] : '';
$a = isset($_GET['a']) ? (string)$_GET['a'] : '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';

/* Aufräumen höchstens einmal pro Stunde */
function aufraeumen($ORDNER, $FRIST_TAGE) {
  $marke = $ORDNER . '/aufgeraeumt'; if (file_exists($marke) && filemtime($marke) > time() - 3600) return; @touch($marke);
  $grenze = time() - $FRIST_TAGE * 86400;
  foreach (glob($ORDNER . '/boxen/*', GLOB_ONLYDIR) ?: [] as $b) foreach (glob($b . '/*.bin') ?: [] as $f) if (filemtime($f) < $grenze) @unlink($f);
  foreach (glob($ORDNER . '/dateien/*.bin') ?: [] as $f) if (filemtime($f) < $grenze) { @unlink($f); @unlink(substr($f, 0, -4) . '.json'); }
  foreach (glob($ORDNER . '/teile/*', GLOB_ONLYDIR) ?: [] as $d) if (filemtime($d) < time() - 86400) loeschen($d);
}
aufraeumen($ORDNER, $FRIST_TAGE);

/* ---------- öffentlich ---------- */
if ($a === 'ping') antwort(['ok' => true, 'version' => 1, 'app' => true, 'eingerichtet' => $adminSoll !== '' && $joinSoll !== '', 'beitritt' => $joinSoll !== '', 'frist' => $FRIST_TAGE, 'zeit' => time()]);

/* ---------- Admin ---------- */
if ($a === 'setup' && $post) {   /* In David's APP: einrichten nur mit dem Zugangscode der App (keine 3-Tage-Frist) */
  $code = kopf('X-Admin');
  if (!istCode($code)) fehler('anfrage', 400, 'Der Admin-Code ist zu kurz (mindestens 20 Zeichen).');
  $tok = kopf('X-Token'); $appSoll = appZugangSoll();
  if ($tok === '' || $appSoll === '' || !hash_equals($appSoll, fp($tok))) { usleep(300000); fehler('app', 403, 'Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).'); }
  $s = sperren($ORDNER); $zugang = geheimLesen($zugangDatei);
  $zugang['admin'] = fp($code); $zugang['am'] = time(); geheimSchreiben($zugangDatei, $zugang); entsperren($s);
  antwort(['ok' => true]);
}
function istAdmin($adminSoll) { $c = kopf('X-Admin'); return $adminSoll !== '' && $c !== '' && hash_equals($adminSoll, fp($c)); }
if ($a === 'join' && $post) {   /* neuen Beitritts-Code setzen: ältere Einladungen gelten danach nicht mehr für neue Handys */
  if (!istAdmin($adminSoll)) nein();
  $code = (string)file_get_contents('php://input');
  if (!istCode($code)) fehler('anfrage', 400);
  $s = sperren($ORDNER); $zugang = geheimLesen($zugangDatei); $zugang['join'] = fp($code); $zugang['joinAm'] = time(); geheimSchreiben($zugangDatei, $zugang); entsperren($s);
  antwort(['ok' => true]);
}
if ($a === 'stats') {
  if (!istAdmin($adminSoll)) nein();
  $boxen = glob($ORDNER . '/boxen/*', GLOB_ONLYDIR) ?: []; $pakete = 0; $bytes = 0; $aktiv = 0;
  foreach ($boxen as $b) { $f = glob($b . '/*.bin') ?: []; $pakete += count($f); foreach ($f as $x) $bytes += filesize($x); $m = jsonLesen($b . '/meta.json'); if (isset($m['zuletzt']) && $m['zuletzt'] > time() - 30 * 86400) $aktiv++; }
  $dateien = glob($ORDNER . '/dateien/*.bin') ?: []; $dbytes = 0; foreach ($dateien as $x) $dbytes += filesize($x);
  antwort(['postfaecher' => count($boxen), 'aktiv30' => $aktiv, 'pakete' => $pakete, 'paketBytes' => $bytes, 'dateien' => count($dateien), 'dateiBytes' => $dbytes, 'frist' => $FRIST_TAGE, 'frei' => @disk_free_space($ORDNER)]);
}

/* ---------- Postfach anlegen (mit Beitritts-Code) ---------- */
if ($a === 'reg' && $post) {
  $code = kopf('X-Join');
  if ($joinSoll === '' || !istCode($code) || !hash_equals($joinSoll, fp($code))) nein();
  $j = json_decode((string)file_get_contents('php://input'), true);
  if (!is_array($j) || !isset($j['id'], $j['rh'], $j['wh']) || !istId($j['id']) || !istHash($j['rh']) || !istHash($j['wh'])) fehler('anfrage', 400);
  $s = sperren($ORDNER);
  if (count(glob($ORDNER . '/boxen/*', GLOB_ONLYDIR) ?: []) >= $MAX_POSTFAECHER) { entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
  $ipDatei = $ORDNER . '/neu.json'; $ips = jsonLesen($ipDatei); $tag = date('Ymd');
  $ip = substr(fp((isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '') . $adminSoll), 0, 16);
  foreach ($ips as $k => $v) if (!isset($v['t']) || $v['t'] !== $tag) unset($ips[$k]);
  $n = isset($ips[$ip]) ? $ips[$ip]['n'] : 0;
  if ($n >= $NEU_PRO_TAG_UND_IP) { entsperren($s); fehler('viele', 429, 'Zu viele neue Postfächer heute.'); }
  $d = $ORDNER . '/boxen/' . $j['id'];
  if (is_dir($d)) { entsperren($s); fehler('gibts', 409, 'Dieses Postfach gibt es schon.'); }
  @mkdir($d, 0700, true);
  jsonSchreiben($d . '/meta.json', ['rh' => $j['rh'], 'wh' => $j['wh'], 'n' => 0, 'am' => time(), 'zuletzt' => time()]);
  $ips[$ip] = ['t' => $tag, 'n' => $n + 1]; jsonSchreiben($ipDatei, $ips);
  entsperren($s);
  antwort(['ok' => true]);
}

/* ---------- Dateien herunterladen ----------
   Die Datei-Nummer ist zufällig und lang (wie ein Schlüssel). Wer sie kennt, bekommt die verschlüsselte Datei,
   lesen kann er sie nur mit dem Schlüssel aus der Nachricht. So klappt es auch mit Kontakten auf einem anderen Server. */
if ($a === 'bget') {
  $id = isset($_GET['id']) ? (string)$_GET['id'] : ''; $f = $ORDNER . '/dateien/' . $id . '.bin';
  if (!istId($id) || strlen($id) < 24 || !file_exists($f)) fehler('fehlt', 404, 'Die Datei ist nicht mehr auf dem Server.');
  header('Content-Type: application/octet-stream'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
}
if ($a === 'bdone' && $post) {   /* «habe ich»: nach dem letzten Empfänger wird die Datei gelöscht */
  $id = isset($_GET['id']) ? (string)$_GET['id'] : ''; if (!istId($id) || strlen($id) < 24) fehler('anfrage', 400);
  $s = sperren($ORDNER); $mf = $ORDNER . '/dateien/' . $id . '.json'; $m = jsonLesen($mf);
  if ($m) { $m['dl'] = (int)$m['dl'] - 1; if ($m['dl'] <= 0) { @unlink($ORDNER . '/dateien/' . $id . '.bin'); @unlink($mf); } else jsonSchreiben($mf, $m); }
  entsperren($s); antwort(['ok' => true]);
}

/* ---------- Postfach benutzen ---------- */
$box = kopf('X-Box');
if (!istId($box) || !is_dir($ORDNER . '/boxen/' . $box)) nein();
$bd = $ORDNER . '/boxen/' . $box;
$meta = jsonLesen($bd . '/meta.json');
function istBesitzer($meta) { $k = kopf('X-Key'); return $k !== '' && isset($meta['rh']) && hash_equals($meta['rh'], fp($k)); }

if ($a === 'put' && $post) {   /* Paket einwerfen: braucht den Einwurf-Schlüssel des Postfachs */
  $w = kopf('X-Write');
  if ($w === '' || !isset($meta['wh']) || !hash_equals($meta['wh'], fp($w))) nein();
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) < 16 || strlen($daten) > $MAX_PAKET) fehler('groesse', 413, 'Das Paket ist zu gross.');
  if (ordnerGroesse($bd) + strlen($daten) > $MAX_POSTFACH_MB * 1048576) fehler('voll', 507, 'Das Postfach ist voll.');
  $s = sperren($ORDNER); $meta = jsonLesen($bd . '/meta.json');
  $seq = (int)$meta['n'] + 1; $meta['n'] = $seq;
  file_put_contents($bd . '/' . sprintf('%010d', $seq) . '.bin', $daten);
  jsonSchreiben($bd . '/meta.json', $meta); entsperren($s);
  antwort(['ok' => true, 'seq' => $seq]);
}

if ($a === 'poll') {   /* neue Pakete abholen (nur Besitzer) */
  if (!istBesitzer($meta)) nein();
  $nach = isset($_GET['nach']) ? max(0, (int)$_GET['nach']) : 0;
  $n = (int)$meta['n'];
  if (!isset($meta['zuletzt']) || $meta['zuletzt'] < time() - 600) { $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); $m2['zuletzt'] = time(); jsonSchreiben($bd . '/meta.json', $m2); entsperren($s); }
  $out = []; $summe = 0;
  if ($n > $nach || $nach === 0) {
    foreach (glob($bd . '/*.bin') ?: [] as $f) {
      $seq = (int)basename($f, '.bin'); if ($seq <= $nach) continue;
      $d = (string)@file_get_contents($f); $summe += strlen($d);
      $out[] = ['s' => $seq, 'a' => filemtime($f), 'd' => base64_encode($d)];
      if (count($out) >= 100 || $summe > 4 * 1048576) break;
    }
  }
  antwort(['n' => $n, 'm' => $out]);
}

if ($a === 'del' && $post) {   /* abgeholte Pakete löschen (nur Besitzer) */
  if (!istBesitzer($meta)) nein();
  $j = json_decode((string)file_get_contents('php://input'), true); $weg = 0;
  if (is_array($j)) foreach (array_slice($j, 0, 1000) as $seq) { $f = $bd . '/' . sprintf('%010d', (int)$seq) . '.bin'; if (file_exists($f)) { @unlink($f); $weg++; } }
  antwort(['ok' => true, 'weg' => $weg]);
}

/* ---------- Dateien (Fotos, Sprachnotizen) ---------- */
if ($a === 'bput' && $post) {   /* hochladen in Teilen; nur wer ein Postfach besitzt */
  if (!istBesitzer($meta)) nein();
  $id = isset($_GET['id']) ? (string)$_GET['id'] : ''; $i = isset($_GET['i']) ? (int)$_GET['i'] : -1; $n = isset($_GET['n']) ? (int)$_GET['n'] : 0;
  $dl = isset($_GET['dl']) ? (int)$_GET['dl'] : 1;
  if (!istId($id) || $n < 1 || $n > $MAX_TEILE || $i < 0 || $i >= $n || $dl < 1 || $dl > 500) fehler('anfrage', 400);
  if (file_exists($ORDNER . '/dateien/' . $id . '.bin')) fehler('gibts', 409);
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) === 0 || strlen($daten) > $MAX_TEIL) fehler('groesse', 413, 'Ein Teil ist zu gross für den Server.');
  if (@disk_free_space($ORDNER) !== false && disk_free_space($ORDNER) < 200 * 1048576) fehler('voll', 507, 'Auf dem Server ist kaum noch Platz.');
  $t = $ORDNER . '/teile/' . $id; if (!is_dir($t)) @mkdir($t, 0700, true);
  file_put_contents($t . '/' . $i . '.part', $daten);
  for ($k = 0; $k < $n; $k++) if (!file_exists($t . '/' . $k . '.part')) antwort(['ok' => true, 'teil' => $i]);
  $s = sperren($ORDNER);
  $ziel = fopen($ORDNER . '/dateien/' . $id . '.bin', 'wb');
  for ($k = 0; $k < $n; $k++) { fwrite($ziel, (string)file_get_contents($t . '/' . $k . '.part')); }
  fclose($ziel); loeschen($t);
  jsonSchreiben($ORDNER . '/dateien/' . $id . '.json', ['dl' => $dl, 'am' => time()]);
  entsperren($s);
  antwort(['ok' => true, 'fertig' => true]);
}
fehler('anfrage', 400, 'Unbekannte Anfrage.');
}

/*__EINGANG__*/

/* ====================== Abgleich der App ====================== */
$ORDNER = $ORDNER_APP; $MAX_TEIL = $MAX_TEIL_APP;
function fehlerAntwort($code, $status, $text = '') { antwort(['fehler' => $text !== '' ? $text : $code, 'code' => $code], $status); }
function letzteSeq($idx) { return count($idx) ? (int)$idx[count($idx) - 1]['seq'] : 0; }
/* Pro Gerät: zuletzt verbunden, abgeholt bis (seq), zuletzt gesendet, verschlüsselte Geräte-Info */
function geraetMerken($ordner, $gerat, $felder) {
  if ($gerat === '' || strpos($gerat, 'app-') === 0) return;
  $datei = $ordner . '/geraete.json'; $s = sperren($ordner);
  $g = jsonLesen($datei); $e = (isset($g[$gerat]) && is_array($g[$gerat])) ? $g[$gerat] : [];
  $e['zuletzt'] = time();
  foreach ($felder as $k => $v) $e[$k] = $v;
  $g[$gerat] = $e;
  if (count($g) > 100) { uasort($g, function ($a, $b) { return (isset($b['zuletzt']) ? $b['zuletzt'] : 0) - (isset($a['zuletzt']) ? $a['zuletzt'] : 0); }); $g = array_slice($g, 0, 100, true); }
  jsonSchreiben($datei, $g, JSON_FORCE_OBJECT);
  entsperren($s);
}

$token = isset($_SERVER['HTTP_X_TOKEN']) ? (string)$_SERVER['HTTP_X_TOKEN'] : '';
$gerat = isset($_SERVER['HTTP_X_DEV']) ? substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_SERVER['HTTP_X_DEV']), 0, 64) : '';
$a = isset($_GET['a']) ? (string)$_GET['a'] : '';

/* Datenordner anlegen und vor dem Web sperren */
if (!is_dir($ORDNER)) @mkdir($ORDNER, 0700, true);
foreach (['pakete', 'teile'] as $u) if (!is_dir($ORDNER . '/' . $u)) @mkdir($ORDNER . '/' . $u, 0700, true);
if (!file_exists($ORDNER . '/.htaccess')) @file_put_contents($ORDNER . '/.htaccess', "Require all denied\nDeny from all\n");
if (!is_dir($ORDNER . '/pakete') || !is_writable($ORDNER . '/pakete')) fehlerAntwort('ordner', 500);

/* Öffentlich (ohne Zugangscode): Formular der Webseite und Webhooks der Shops */
if (in_array($a, ['formular', 'formular-js', 'formular-seite', 'shop'], true)) { eingangOeffentlich($a); fehlerAntwort('anfrage', 400); }

/* Zugang: Fingerabdruck aus dieser Datei, sonst der beim Einrichten gespeicherte */
$zugangDatei = $ORDNER . '/zugang.php';
$soll = appZugangSoll();
$ist = hash('sha256', $token);
if ($soll === '') {
  $einrichten = isset($_SERVER['HTTP_X_EINRICHTEN']) && $_SERVER['HTTP_X_EINRICHTEN'] === '1';
  if (!$einrichten || strlen($token) < 20 || strlen($token) > 200 || $gerat === '')
    fehlerAntwort('einrichten', 403, 'Der Server ist noch nicht eingerichtet: am Admin-Gerät (App ab 1.84) Adresse und Zugangscode speichern, dann «Verbindung testen».');
  if (time() - filemtime(__FILE__) > $EINRICHTEN_TAGE * 86400)
    fehlerAntwort('frist', 403, 'Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: sync.php nochmals hochladen.');
  $s = sperren($ORDNER);
  $soll = zugangLesen($zugangDatei);
  if ($soll === '') {
    $soll = $ist;
    file_put_contents($zugangDatei . '.neu', "<?php http_response_code(404); exit; ?>\n" . json_encode(['hash' => $ist, 'am' => time(), 'dev' => $gerat]));
    rename($zugangDatei . '.neu', $zugangDatei);
  }
  entsperren($s);
}
if (!hash_equals($soll, $ist)) { usleep(300000); fehlerAntwort('zugang', 403); }

$indexDatei = $ORDNER . '/index.json';
$geraeteDatei = $ORDNER . '/geraete.json';

if ($a === 'ping') {
  geraetMerken($ORDNER, $gerat, []);
  antwort(['ok' => true, 'version' => 2, 'sync' => 6, 'seq' => letzteSeq(jsonLesen($indexDatei)), 'zeit' => time()]);
}

/* Webseite, Shop und E-Mail (ab Version 4) */
if (in_array($a, ['verbindungen', 'eingang-setup', 'termine-setup', 'eingang-nimm', 'eingang-weg', 'shop-setup', 'shop-test', 'shop-lesen', 'shop-schreiben', 'mail-setup', 'mail-senden'], true)) verbindungenAnfrage($a, $gerat);
/* E-Mail-Konten und Posteingang (ab Version 5) */
if (in_array($a, ['konto-erkennen', 'konto-pruefen', 'konto-loeschen', 'konten', 'post-liste', 'post-holen', 'post-markieren', 'ms-start', 'ms-abholen'], true)) kontenAnfrage($a);

if ($a === 'list') {
  $nach = isset($_GET['nach']) ? max(0, (int)$_GET['nach']) : 0; $out = []; $idx = jsonLesen($indexDatei);
  foreach ($idx as $e) { if ($e['seq'] > $nach) { $out[] = $e; if (count($out) >= 200) break; } }
  geraetMerken($ORDNER, $gerat, ['seq' => min($nach, letzteSeq($idx))]);   /* bis hier hat das Gerät alles abgeholt */
  antwort($out);
}

if ($a === 'get') {
  $seq = isset($_GET['seq']) ? (int)$_GET['seq'] : 0; $f = $ORDNER . '/pakete/' . $seq . '.bin';
  if ($seq < 1 || !file_exists($f)) fehlerAntwort('fehlt', 404);
  geraetMerken($ORDNER, $gerat, ['geholt' => $seq]);   /* die Geräte holen der Reihe nach: alles davor ist durch */
  header('Content-Type: application/octet-stream'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
}

if ($a === 'put' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $id = isset($_GET['id']) ? preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_GET['id']) : '';
  $i = isset($_GET['i']) ? (int)$_GET['i'] : -1; $n = isset($_GET['n']) ? (int)$_GET['n'] : 0;
  $anz = isset($_GET['anz']) ? (int)$_GET['anz'] : -1;
  if ($id === '' || strlen($id) > 64 || $n < 1 || $n > 500 || $i < 0 || $i >= $n || $gerat === '') fehlerAntwort('anfrage', 400);
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) === 0 || strlen($daten) > $MAX_TEIL) fehlerAntwort('groesse', 413);
  $tDir = $ORDNER . '/teile/' . $id; if (!is_dir($tDir)) @mkdir($tDir, 0700, true);
  file_put_contents($tDir . '/' . $i . '.part', $daten);
  for ($k = 0; $k < $n; $k++) if (!file_exists($tDir . '/' . $k . '.part')) { geraetMerken($ORDNER, $gerat, []); antwort(['ok' => true, 'teil' => $i]); }
  /* alle Teile da: zusammensetzen und eine fortlaufende Nummer vergeben */
  $s = sperren($ORDNER);
  $idx = jsonLesen($indexDatei); $seq = letzteSeq($idx) + 1;
  $ziel = fopen($ORDNER . '/pakete/' . $seq . '.bin', 'wb'); $gesamt = 0;
  for ($k = 0; $k < $n; $k++) { $teil = file_get_contents($tDir . '/' . $k . '.part'); $gesamt += strlen($teil); fwrite($ziel, $teil); @unlink($tDir . '/' . $k . '.part'); }
  fclose($ziel); @rmdir($tDir);
  $eintrag = ['seq' => $seq, 'dev' => $gerat, 'size' => $gesamt, 'at' => time()];
  if ($anz >= 0 && $anz <= 1000000) $eintrag['anz'] = $anz;   /* nur die Anzahl Datensätze, nie der Inhalt */
  $idx[] = $eintrag;
  /* Aufräumen: alte Pakete und liegengebliebene Teile */
  $grenze = time() - $MAX_TAGE * 86400; $behalten = [];
  foreach ($idx as $e) { if ($e['at'] < $grenze && $e['seq'] !== $seq) @unlink($ORDNER . '/pakete/' . $e['seq'] . '.bin'); else $behalten[] = $e; }
  jsonSchreiben($indexDatei, $behalten);
  foreach (glob($ORDNER . '/teile/*', GLOB_ONLYDIR) ?: [] as $d) { if (filemtime($d) < time() - 86400) { foreach (glob($d . '/*') ?: [] as $f) @unlink($f); @rmdir($d); } }
  entsperren($s);
  geraetMerken($ORDNER, $gerat, ['gesendet' => $seq, 'gesendetAm' => time()]);
  antwort(['ok' => true, 'seq' => $seq]);
}

/* Geräte-Info: vom Gerät verschlüsselt (Name, Version), der Server kann sie nicht lesen */
if ($a === 'hallo' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) < 10 || strlen($daten) > 16384 || $gerat === '' || strpos($gerat, 'app-') === 0) fehlerAntwort('anfrage', 400);
  geraetMerken($ORDNER, $gerat, ['info' => base64_encode($daten), 'infoAm' => time()]);
  antwort(['ok' => true]);
}

/* Übersicht für das Protokoll: welches Gerät hat was abgeholt */
if ($a === 'status') {
  geraetMerken($ORDNER, $gerat, []);
  $idx = jsonLesen($indexDatei);
  antwort(['ok' => true, 'version' => 2, 'seq' => letzteSeq($idx), 'zeit' => time(), 'geraete' => (object)jsonLesen($geraeteDatei), 'pakete' => array_slice($idx, -300)]);
}

/* Gerät aus der Übersicht nehmen (meldet es sich wieder, erscheint es von selbst) */
if ($a === 'vergessen') {
  $weg = isset($_GET['dev']) ? substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_GET['dev']), 0, 64) : '';
  if ($weg === '') fehlerAntwort('anfrage', 400);
  $s = sperren($ORDNER); $g = jsonLesen($geraeteDatei); unset($g[$weg]); jsonSchreiben($geraeteDatei, $g, JSON_FORCE_OBJECT); entsperren($s);
  antwort(['ok' => true]);
}

fehlerAntwort('anfrage', 400);
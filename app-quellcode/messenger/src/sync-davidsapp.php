<?php
/* David’s APP: sync.php, Version 12 – Abgleich der App, Messenger (Briefanger), Eingang von Webseite und Shop,
   Online-Termine, E-Mail-Versand und Backup-Ablage in einer Datei.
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
   - Backup-Ablage (ab Version 7): das automatische Backup der App, verschlüsselt mit dem Schlüssel des Teams. Zurückholen
     kann es nur, wer den Wiederherstellungscode hat; auch ohne eines der bisherigen Geräte.

   Zugangscode der App: In dieser Datei steht nie der Code selbst, höchstens sein Fingerabdruck (SHA-256).
   Ist unten keiner eingetragen, übernimmt der Server beim ersten Verbinden den Code des Admin-Geräts,
   und zwar nur innert 3 Tagen nach dem Hochladen dieser Datei. Danach gilt nur noch dieser Code.
   Den Messenger schaltet der Admin in der App ein (mit dem Zugangscode); wer mitmacht, braucht eine Einladung.
   Einladungen (ab Version 11): Der Server stellt sie aus, und nach 2 Stunden nimmt er sie nicht mehr an. */

$ZUGANG = '__ZUGANG__';                   /* Fingerabdruck des Zugangscodes; leer = Einrichtung durch das Admin-Gerät */
/* Datenordner nach dem Namen dieser Datei. So laufen mehrere Teams auf einem Webhost getrennt:
   team1.php legt die Daten in team1-daten / team1-funkbox, team2.php in team2-daten / team2-funkbox.
   Die gewohnte sync.php bleibt bei servicemappe-daten / funkbox-daten, damit alte Installationen weiterlaufen. */
$BASIS = preg_replace('/[^A-Za-z0-9_-]/', '', preg_replace('/\\.php$/i', '', basename(__FILE__)));
if ($BASIS === 'sync' || $BASIS === 'sync-davidsapp' || $BASIS === '') {
  $ORDNER_APP = __DIR__ . '/servicemappe-daten';   /* Abgleich der App (gewohnt) */
  $ORDNER_FB  = __DIR__ . '/funkbox-daten';        /* Messenger (gewohnt) */
} else {
  $ORDNER_APP = __DIR__ . '/' . $BASIS . '-daten';    /* eigener Ordner je Datei */
  $ORDNER_FB  = __DIR__ . '/' . $BASIS . '-funkbox';
}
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
$EINLADUNG_GILT = 7200;                   /* so viele Sekunden gilt eine Einladung (2 Stunden) */
$GERAET_TAGE = 30;                        /* ein eigenes Gerät, das so lange nicht mehr da war, hält keine Nachrichten mehr zurück */
$NEU_PRO_TAG_UND_IP = 10;                 /* so viele neue Postfächer pro Tag und Internet-Anschluss */

/* Messenger: «?fb» oder im Browser ohne «?a=…»; alles andere ist der Abgleich der App */
$istMessenger = isset($_GET['fb']) || ($_SERVER['REQUEST_METHOD'] === 'GET' && !isset($_GET['a']));
if ($istMessenger && !isset($_GET['a']) && $_SERVER['REQUEST_METHOD'] === 'GET') { funkbox_app(); exit; }

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: X-Token, X-Dev, X-Einrichten, X-Admin, X-Join, X-Box, X-Key, X-Write, X-Schluessel, X-Sicherung, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

/* ---------- gemeinsame Hilfen ---------- */
function antwort($daten, $code = 200) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function jsonLesen($datei) { if (!file_exists($datei)) return []; $j = json_decode((string)@file_get_contents($datei), true); return is_array($j) ? $j : []; }
/* Manche Hoster schalten einzelne Funktionen ab. Ab PHP 8 bräche die Datei dort ab, darum vorher nachsehen */
function platzFrei($d) { return function_exists('disk_free_space') ? @disk_free_space($d) : false; }
function mehrZeit($sek) { if (function_exists('set_time_limit')) @set_time_limit($sek); }
/* Schreibt die ganze Datei oder gar nichts: Ist der Webspace voll, bleibt die bisherige Fassung stehen */
function sicherSchreiben($datei, $t) {
  if (!is_string($t) || @file_put_contents($datei . '.neu', $t) !== strlen($t)) { @unlink($datei . '.neu'); return false; }
  return @rename($datei . '.neu', $datei);
}
function jsonSchreiben($datei, $daten, $flags = 0) { return sicherSchreiben($datei, json_encode($daten, $flags)); }
$WAECHTER = "<?php http_response_code(404); exit; ?>\n";   /* erste Zeile vertraulicher Dateien: über das Web nie lesbar, auch ohne .htaccess */
/* Ordner anlegen und vor dem Web sperren: .htaccess (Apache), web.config (IIS), leere index.html gegen Verzeichnislisten */
function ordnerAnlegen($basis, $unter) {
  foreach (array_merge([''], $unter) as $u) {
    $d = $basis . ($u === '' ? '' : '/' . $u); if (!is_dir($d)) @mkdir($d, 0700, true);
    if (!file_exists($d . '/index.html')) @file_put_contents($d . '/index.html', '');
  }
  if (!file_exists($basis . '/.htaccess')) @file_put_contents($basis . '/.htaccess', "Require all denied\nDeny from all\n");
  if (!file_exists($basis . '/web.config')) @file_put_contents($basis . '/web.config', '<?xml version="1.0"?><configuration><system.webServer><security><authorization><remove users="*" roles="" verbs=""/><add accessType="Deny" users="*"/></authorization></security></system.webServer></configuration>');
}
/* Höchste je vergebene Paketnummer: auch dann richtig, wenn das Verzeichnis einmal fehlt */
function hoechstesPaket($ordner) { $m = 0; foreach (glob($ordner . '/pakete/*.bin') ?: [] as $f) $m = max($m, (int)basename($f, '.bin')); return $m; }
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
/* ====================== Messenger (Briefanger) ====================== */
$ORDNER = $ORDNER_FB;
function fehler($code, $status, $text = '') { antwort(['fehler' => $text !== '' ? $text : $code, 'code' => $code], $status); }
function kopf($name) { $k = 'HTTP_' . strtoupper(str_replace('-', '_', $name)); return isset($_SERVER[$k]) ? (string)$_SERVER[$k] : ''; }
function fp($code) { return hash('sha256', $code); }
function istId($s) { return is_string($s) && preg_match('/^[A-Za-z0-9_-]{16,64}$/', $s); }
function istCode($s) { return is_string($s) && strlen($s) >= 20 && strlen($s) <= 200; }
function istGeraetId($g) { return is_string($g) && preg_match('/^[a-z][A-Za-z0-9_-]{6,40}$/', $g); }
function istHash($s) { return is_string($s) && preg_match('/^[0-9a-f]{64}$/', $s); }
function nein() { usleep(300000); fehler('zugang', 403, 'Kein Zugang.'); }
function geheimLesen($datei) {   /* Datei beginnt mit einer PHP-Sperre, danach JSON */
  if (!file_exists($datei)) return [];
  $t = (string)file_get_contents($datei); $p = strpos($t, "\n");
  $j = json_decode($p === false ? '' : substr($t, $p + 1), true); return is_array($j) ? $j : [];
}
function geheimSchreiben($datei, $daten) { global $WAECHTER; if (!sicherSchreiben($datei, $WAECHTER . json_encode($daten))) fehler('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
function ordnerGroesse($d) { $g = 0; foreach (glob($d . '/*.bin') ?: [] as $f) $g += filesize($f); return $g; }
function loeschen($d) { if (!is_dir($d)) return; foreach (glob($d . '/{,.}[!.]*', GLOB_BRACE) ?: [] as $f) { is_dir($f) ? loeschen($f) : @unlink($f); } @rmdir($d); }

/* Datenordner anlegen und vor dem Web sperren */
ordnerAnlegen($ORDNER, ['boxen', 'dateien', 'teile']);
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
if ($a === 'ping') antwort(['ok' => true, 'version' => 1, 'app' => true, 'geraete' => 1, 'einl' => 1, 'eingerichtet' => $adminSoll !== '' && $joinSoll !== '', 'beitritt' => $joinSoll !== '', 'frist' => $FRIST_TAGE, 'zeit' => time()]);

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
  $s = sperren($ORDNER); $zugang = geheimLesen($zugangDatei); $neu = fp($code); $bisher = isset($zugang['join']) ? $zugang['join'] : '';
  /* «um»: Die App wechselt einmal auf Einladungen, die ablaufen. Wer bisher einladen durfte, darf es weiterhin (mit dem alten Code als Ausweis).
     Setzt der Admin selber einen neuen Code («Neue Leute nur noch über mich»), dürfen es nur noch die, die ihn haben */
  if ($bisher !== $neu) { if (isset($_GET['um'])) $zugang['alt'] = $bisher; else unset($zugang['alt']); $zugang['join'] = $neu; $zugang['joinAm'] = time(); geheimSchreiben($zugangDatei, $zugang); }
  entsperren($s);
  antwort(['ok' => true]);
}
if ($a === 'stats') {
  if (!istAdmin($adminSoll)) nein();
  $boxen = glob($ORDNER . '/boxen/*', GLOB_ONLYDIR) ?: []; $pakete = 0; $bytes = 0; $aktiv = 0;
  foreach ($boxen as $b) { $f = glob($b . '/*.bin') ?: []; $pakete += count($f); foreach ($f as $x) $bytes += filesize($x); $m = jsonLesen($b . '/meta.json'); if (isset($m['zuletzt']) && $m['zuletzt'] > time() - 30 * 86400) $aktiv++; }
  $dateien = glob($ORDNER . '/dateien/*.bin') ?: []; $dbytes = 0; foreach ($dateien as $x) $dbytes += filesize($x);
  antwort(['postfaecher' => count($boxen), 'aktiv30' => $aktiv, 'pakete' => $pakete, 'paketBytes' => $bytes, 'dateien' => count($dateien), 'dateiBytes' => $dbytes, 'frist' => $FRIST_TAGE, 'frei' => platzFrei($ORDNER)]);
}

/* ---------- Einladungen ----------
   Den Beitritts-Code kennen nur die Geräte des Teams. In QR-Code und Link steht statt ihm ein Schein «2.<Ablauf>.<Prüfwert>»:
   Nur dieser Server kann ihn ausstellen, und nur bis zum Ablauf nimmt er ihn an. Massgebend ist seine Uhr, nicht die der Handys */
function einlSchein($bis, $joinSoll) { return '2.' . $bis . '.' . hash_hmac('sha256', 'einladung|' . $bis, $joinSoll); }
function einlGilt($code, $joinSoll) {
  global $EINLADUNG_GILT;
  if (!preg_match('/^2\.(\d{10})\.[0-9a-f]{64}$/', $code, $t) || !hash_equals(einlSchein($t[1], $joinSoll), $code)) return false;
  return (int)$t[1] > time() && (int)$t[1] <= time() + $EINLADUNG_GILT;
}

/* ---------- Postfach anlegen (Gerät des Teams mit dem Beitritts-Code, alle anderen mit einer Einladung) ---------- */
if ($a === 'reg' && $post) {
  $code = kopf('X-Join');
  if ($joinSoll === '' || !istCode($code) || !(hash_equals($joinSoll, fp($code)) || einlGilt($code, $joinSoll))) nein();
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
  if (!jsonSchreiben($d . '/meta.json', ['rh' => $j['rh'], 'wh' => $j['wh'], 'n' => 0, 'am' => time(), 'zuletzt' => time(), 'jg' => substr($joinSoll, 0, 16)])) { @rmdir($d); entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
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
  $s = sperren($ORDNER); $bf = $ORDNER . '/dateien/' . $id . '.bin'; $mf = $ORDNER . '/dateien/' . $id . '.json'; $m = jsonLesen($mf);
  /* Hat die Person mehrere Geräte (p = Kennzeichen der Person, n = wie viele), zählt sie erst als bedient, wenn alle die Datei haben, und nur ein einziges Mal (f):
     Sonst wäre die Datei weg, bevor alle anderen sie geholt haben */
  $p = isset($_GET['p']) ? (string)$_GET['p'] : ''; $anz = isset($_GET['n']) ? (int)$_GET['n'] : 1; $wartet = false; $halb = isset($m['p']) && is_array($m['p']) ? $m['p'] : [];
  if ($m && $anz >= 1 && $anz <= 12 && preg_match('/^[0-9a-f]{16}$/', $p) && isset($_GET['g']) && istGeraetId($_GET['g'])) {
    if (isset($m['f'][$p]) || (!isset($halb[$p]) && count($halb) >= 500)) { entsperren($s); antwort(['ok' => true]); }
    $halb[$p][(string)$_GET['g']] = 1; if (count($halb[$p]) < $anz) $wartet = true; else { unset($halb[$p]); $m['f'][$p] = 1; } $m['p'] = $halb;
  }
  if ($m) {
    if (!$wartet) $m['dl'] = (int)$m['dl'] - 1;
    if ($m['dl'] <= 0) { @unlink($bf); @unlink($mf); }
    else {
      jsonSchreiben($mf, $m); $e = isset($m['e']) ? (string)$m['e'] : '';
      /* Jede Person hat sie auf mindestens einem Gerät: Die übrigen Geräte haben noch zwei Wochen Zeit, danach fragen sie das andere eigene Gerät. So füllt sich der Webspace nicht */
      if ((int)$m['dl'] - count($halb) - ($e !== '' && !isset($halb[$e]) && !isset($m['f'][$e]) ? 1 : 0) <= 0) { $z = time() - ($FRIST_TAGE - 14) * 86400; if ((int)@filemtime($bf) > $z) @touch($bf, $z); }
    }
  }
  entsperren($s); antwort(['ok' => true]);
}

/* ---------- Postfach benutzen ---------- */
$box = kopf('X-Box');
if (!istId($box) || !is_dir($ORDNER . '/boxen/' . $box)) nein();
$bd = $ORDNER . '/boxen/' . $box;
$meta = jsonLesen($bd . '/meta.json');
function istBesitzer($meta) { $k = kopf('X-Key'); return $k !== '' && isset($meta['rh']) && hash_equals($meta['rh'], fp($k)); }

/* Mehrere Geräte einer Person teilen sich ein Postfach (ab Version 10). Der Server merkt sich pro Gerät, bis wohin es abgeholt hat («b»), und wann es
   zuletzt da war («z»). Ein Paket verschwindet erst, wenn jedes Gerät es hat. Ohne angemeldete Geräte gilt wie bisher: abgeholt heisst gelöscht. */
function gAlle($meta) { return isset($meta['g']) && is_array($meta['g']) ? $meta['g'] : []; }
function gAktiv($meta) { global $GERAET_TAGE; return array_filter(gAlle($meta), function ($x) use ($GERAET_TAGE) { return isset($x['z']) && $x['z'] > time() - $GERAET_TAGE * 86400; }); }
function gWeg($bd, $meta) {   /* löschen, was alle aktiven Geräte haben */
  $g = gAktiv($meta); if (!$g) return 0; $bis = min(array_map(function ($x) { return (int)$x['b']; }, $g)); $n = 0;
  foreach (glob($bd . '/*.bin') ?: [] as $f) if ((int)basename($f, '.bin') <= $bis) { @unlink($f); $n++; }
  return $n;
}
$dieses = isset($_GET['g']) && istGeraetId($_GET['g']) ? (string)$_GET['g'] : '';

if ($a === 'einl' && $post) {   /* Einladung ausstellen (nur Besitzer eines Postfachs): Einladen darf, wer mit dem heutigen Beitritts-Code dazukam oder ihn kennt */
  if (!istBesitzer($meta) || $joinSoll === '') nein();
  $code = kopf('X-Join'); $h = $code === '' ? '' : fp($code); $altSoll = isset($zugang['alt']) && istHash($zugang['alt']) ? $zugang['alt'] : ''; $jg = substr($joinSoll, 0, 16);
  if (!(isset($meta['jg']) && $meta['jg'] === $jg)) {
    $war = $altSoll !== '' && isset($meta['jg']) && $meta['jg'] === substr($altSoll, 0, 16);
    if (!$war && ($h === '' || !(hash_equals($joinSoll, $h) || ($altSoll !== '' && hash_equals($altSoll, $h))))) nein();
    $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) { $m2['jg'] = $jg; jsonSchreiben($bd . '/meta.json', $m2); } entsperren($s);
  }
  $bis = time() + $EINLADUNG_GILT; antwort(['ok' => true, 'j' => einlSchein((string)$bis, $joinSoll), 'bis' => $bis, 'zeit' => time()]);
}

if ($a === 'geraet') {   /* eigene Geräte anmelden, abmelden, auflisten (nur Besitzer) */
  if (!istBesitzer($meta)) nein();
  if ($post) {
    $j = json_decode((string)file_get_contents('php://input'), true); $g = is_array($j) && isset($j['g']) ? $j['g'] : '';
    if (!istGeraetId($g)) fehler('anfrage', 400);
    $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) $meta = $m2; $alle = gAlle($meta);
    $fort = isset($meta['gw']) && is_array($meta['gw']) ? $meta['gw'] : [];   /* entfernte Geräte: Sie erfahren es beim nächsten Abholen, auch Wochen später */
    if (!empty($j['weg'])) { unset($alle[$g]); $fort[$g] = time(); arsort($fort); $meta['gw'] = array_slice($fort, 0, 30, true); }
    elseif (isset($fort[$g])) { entsperren($s); fehler('entfernt', 409, 'Dieses Gerät wurde entfernt.'); }
    else {
      if (!isset($alle[$g])) { if (count($alle) >= 12) { uasort($alle, function ($x, $y) { return (int)$x['z'] - (int)$y['z']; }); $alle = array_slice($alle, 1, null, true); } $alle[$g] = ['b' => isset($j['bis']) ? max(0, min((int)$j['bis'], (int)$meta['n'])) : (int)$meta['n'], 'z' => time()]; }
      else $alle[$g]['z'] = time();
    }
    $meta['g'] = $alle; if (!jsonSchreiben($bd . '/meta.json', $meta)) { entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
    gWeg($bd, $meta); entsperren($s);
  }
  $o = []; foreach (gAlle($meta) as $k => $x) $o[] = ['g' => $k, 'z' => (int)$x['z'], 'b' => (int)$x['b']];
  antwort(['ok' => true, 'g' => $o]);
}

if ($a === 'ende' && $post) {   /* Postfach auflösen (nur Besitzer): Ein neues Gerät brauchte es nur, bis es das gemeinsame kannte */
  if (!istBesitzer($meta)) nein();
  $s = sperren($ORDNER); loeschen($bd); entsperren($s); antwort(['ok' => true]);
}
if ($a === 'put' && $post) {   /* Paket einwerfen: braucht den Einwurf-Schlüssel des Postfachs */
  $w = kopf('X-Write');
  if ($w === '' || !isset($meta['wh']) || !hash_equals($meta['wh'], fp($w))) nein();
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) < 16 || strlen($daten) > $MAX_PAKET) fehler('groesse', 413, 'Das Paket ist zu gross.');
  if (ordnerGroesse($bd) + strlen($daten) > $MAX_POSTFACH_MB * 1048576) {
    /* Ein eigenes Gerät war lange weg und hält alles zurück: nicht länger auf es warten. Es erfährt beim nächsten Abholen, dass etwas fehlt, und holt es beim anderen Gerät */
    $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) $meta = $m2; $alle = gAlle($meta);
    if (count($alle) > 1) { $max = max(array_map(function ($x) { return (int)$x['b']; }, $alle)); foreach ($alle as $k => $x) if ((int)$x['b'] < $max) { $alle[$k]['b'] = $max; $alle[$k]['v'] = 1; } $meta['g'] = $alle; if (jsonSchreiben($bd . '/meta.json', $meta)) gWeg($bd, $meta); }
    entsperren($s);
    if (ordnerGroesse($bd) + strlen($daten) > $MAX_POSTFACH_MB * 1048576) fehler('voll', 507, 'Das Postfach ist voll.');
  }
  $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) $meta = $m2;
  /* Kam die Antwort beim Handy nicht an, schickt es dasselbe Paket nochmals. Dann liegt es schon hier */
  $h = substr(hash('sha256', $daten), 0, 20); $letzte = isset($meta['h']) && is_array($meta['h']) ? $meta['h'] : [];
  if (in_array($h, $letzte, true)) { entsperren($s); antwort(['ok' => true, 'seq' => isset($meta['n']) ? (int)$meta['n'] : 0]); }
  $letzte[] = $h; $meta['h'] = array_slice($letzte, -40);
  $seq = isset($meta['n']) ? (int)$meta['n'] : 0; foreach (glob($bd . '/*.bin') ?: [] as $f) $seq = max($seq, (int)basename($f, '.bin'));   /* nie eine wartende Nachricht überschreiben */
  $meta['n'] = ++$seq; $f = $bd . '/' . sprintf('%010d', $seq) . '.bin';
  /* nur melden, was wirklich gespeichert ist: Ist der Webspace voll, versucht es das Handy später nochmals */
  if (@file_put_contents($f, $daten) !== strlen($daten) || !jsonSchreiben($bd . '/meta.json', $meta)) { @unlink($f); entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
  entsperren($s);
  antwort(['ok' => true, 'seq' => $seq]);
}

if ($a === 'poll') {   /* neue Pakete abholen (nur Besitzer) */
  if (!istBesitzer($meta)) nein();
  $nach = isset($_GET['nach']) ? max(0, (int)$_GET['nach']) : 0;
  $n = (int)$meta['n']; $ger = $dieses !== '' && isset($meta['gw'][$dieses]) ? 3 : 0;   /* 0: Dieses Gerät ist nicht angemeldet · 1: angemeldet · 2: angemeldet, aber es fehlt vielleicht etwas · 3: entfernt */
  if ($ger === 3) antwort(['n' => $n, 'm' => [], 'g' => 3, 'ga' => count(gAktiv($meta))]);
  if ($dieses !== '' && isset(gAlle($meta)[$dieses])) {
    $x = gAlle($meta)[$dieses]; $ger = !empty($x['v']) || (int)$x['z'] < time() - $GERAET_TAGE * 86400 ? 2 : 1;
    if ($ger === 2 || $nach > (int)$x['b'] || (int)$x['z'] < time() - 600) {
      $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json');
      if (isset($m2['g'][$dieses])) { $m2['g'][$dieses] = ['b' => max((int)$m2['g'][$dieses]['b'], min($nach, (int)$m2['n'])), 'z' => time()]; $m2['zuletzt'] = time(); if (jsonSchreiben($bd . '/meta.json', $m2)) { $meta = $m2; gWeg($bd, $m2); } }
      entsperren($s);
    }
  }
  if (!isset($meta['zuletzt']) || $meta['zuletzt'] < time() - 600) { $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if (isset($m2['rh'])) { $m2['zuletzt'] = time(); jsonSchreiben($bd . '/meta.json', $m2); } entsperren($s); }
  $out = []; $summe = 0;
  if ($n > $nach || $nach === 0) {
    foreach (glob($bd . '/*.bin') ?: [] as $f) {
      $seq = (int)basename($f, '.bin'); if ($seq <= $nach) { if ($nach <= $n && !gAlle($meta)) @unlink($f); continue; }   /* hat das Handy schon; die Löschmeldung ging unterwegs verloren */
      $d = (string)@file_get_contents($f); $summe += strlen($d);
      $out[] = ['s' => $seq, 'a' => filemtime($f), 'd' => base64_encode($d)];
      if (count($out) >= 100 || $summe > 4 * 1048576) break;
    }
  }
  antwort(['n' => $n, 'm' => $out, 'g' => $ger, 'ga' => count(gAktiv($meta))]);
}

if ($a === 'del' && $post) {   /* abgeholte Pakete löschen (nur Besitzer) */
  if (!istBesitzer($meta)) nein();
  $j = json_decode((string)file_get_contents('php://input'), true); $weg = 0;
  if (gAlle($meta)) {   /* mehrere Geräte: nur merken, wie weit dieses ist; gelöscht wird, was alle haben */
    $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) $meta = $m2; $bis = is_array($j) && $j ? max(array_map('intval', array_slice($j, 0, 1000))) : 0;
    if ($dieses !== '' && isset($meta['g'][$dieses]) && $bis > (int)$meta['g'][$dieses]['b']) { $meta['g'][$dieses]['b'] = min($bis, (int)$meta['n']); $meta['g'][$dieses]['z'] = time(); jsonSchreiben($bd . '/meta.json', $meta); }
    $weg = gWeg($bd, $meta); entsperren($s); antwort(['ok' => true, 'weg' => $weg]);
  }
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
  $frei = platzFrei($ORDNER); if ($frei !== false && $frei < 200 * 1048576) fehler('voll', 507, 'Auf dem Server ist kaum noch Platz.');
  $t = $ORDNER . '/teile/' . $id; if (!is_dir($t)) @mkdir($t, 0700, true);
  if (@file_put_contents($t . '/' . $i . '.part', $daten) !== strlen($daten)) { @unlink($t . '/' . $i . '.part'); fehler('voll', 507, 'Der Server ist voll.'); }
  for ($k = 0; $k < $n; $k++) if (!file_exists($t . '/' . $k . '.part')) antwort(['ok' => true, 'teil' => $i]);
  $s = sperren($ORDNER); $zf = $ORDNER . '/dateien/' . $id . '.bin';
  $ziel = @fopen($zf, 'wb'); $gut = (bool)$ziel;
  for ($k = 0; $k < $n && $gut; $k++) { $teil = (string)file_get_contents($t . '/' . $k . '.part'); if (@fwrite($ziel, $teil) !== strlen($teil)) $gut = false; }
  if ($ziel && !fclose($ziel)) $gut = false;
  $eintrag = ['dl' => $dl, 'am' => time()]; if (isset($_GET['e']) && preg_match('/^[0-9a-f]{16}$/', (string)$_GET['e'])) $eintrag['e'] = (string)$_GET['e'];   /* e: Die absendende Person hat weitere Geräte und ist in dl einmal mitgezählt */
  if (!$gut || !jsonSchreiben($ORDNER . '/dateien/' . $id . '.json', $eintrag)) { @unlink($zf); entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
  loeschen($t); entsperren($s);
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
ordnerAnlegen($ORDNER, ['pakete', 'teile']);
if (!is_dir($ORDNER . '/pakete') || !is_writable($ORDNER . '/pakete')) fehlerAntwort('ordner', 500);

/* Öffentlich (ohne Zugangscode): Formular der Webseite und Webhooks der Shops */
if (in_array($a, ['formular', 'formular-js', 'formular-seite', 'shop'], true)) { eingangOeffentlich($a); fehlerAntwort('anfrage', 400); }

/* Backup zurückholen, wenn kein Gerät mehr da ist: mit dem Wiederherstellungscode statt mit dem Zugangscode */
if ($a === 'sich-schloss' || (isset($_SERVER['HTTP_X_SICHERUNG']) && in_array($a, ['sich-stand', 'sich-get', 'sich-holen'], true))) sicherungOhneGeraet($a);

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
    if (!sicherSchreiben($zugangDatei, $WAECHTER . json_encode(['hash' => $ist, 'am' => time(), 'dev' => $gerat]))) { entsperren($s); fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
  }
  entsperren($s);
}
if (!hash_equals($soll, $ist)) { usleep(300000); fehlerAntwort('zugang', 403); }

$indexDatei = $ORDNER . '/index.json';
$geraeteDatei = $ORDNER . '/geraete.json';

if ($a === 'ping') {
  geraetMerken($ORDNER, $gerat, []);
  antwort(['ok' => true, 'version' => 2, 'sync' => 12, 'seq' => letzteSeq(jsonLesen($indexDatei)), 'zeit' => time()]);
}

/* Webseite, Shop und E-Mail (ab Version 4) */
if (in_array($a, ['verbindungen', 'eingang-setup', 'termine-setup', 'eingang-nimm', 'eingang-weg', 'shop-setup', 'shop-test', 'shop-lesen', 'shop-schreiben', 'mail-setup', 'mail-senden'], true)) verbindungenAnfrage($a, $gerat);
/* E-Mail-Konten und Posteingang (ab Version 5) */
if (in_array($a, ['konto-erkennen', 'konto-pruefen', 'konto-loeschen', 'konten', 'post-liste', 'post-holen', 'post-markieren', 'ms-start', 'ms-abholen'], true)) kontenAnfrage($a);

/* Backup-Ablage (ab Version 7) */
if (strpos($a, 'sich-') === 0) sicherungAnfrage($a, $gerat);

/* Tageskurse (ab Version 12) */
if ($a === 'kurs') kurseAnfrage();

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
  $anz = isset($_GET['anz']) ? (int)$_GET['anz'] : -1; $pruef = isset($_GET['h']) ? strtolower((string)$_GET['h']) : '';
  if ($id === '' || strlen($id) > 64 || $n < 1 || $n > 500 || $i < 0 || $i >= $n || $gerat === '') fehlerAntwort('anfrage', 400);
  $daten = file_get_contents('php://input');
  if ($daten === false || strlen($daten) === 0 || strlen($daten) > $MAX_TEIL) fehlerAntwort('groesse', 413);
  $tDir = $ORDNER . '/teile/' . $id; if (!is_dir($tDir)) @mkdir($tDir, 0700, true);
  /* nur melden, was wirklich gespeichert ist: Ist der Webspace voll, versucht es das Gerät später nochmals */
  if (@file_put_contents($tDir . '/' . $i . '.part', $daten) !== strlen($daten)) { @unlink($tDir . '/' . $i . '.part'); fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
  for ($k = 0; $k < $n; $k++) if (!file_exists($tDir . '/' . $k . '.part')) { geraetMerken($ORDNER, $gerat, []); antwort(['ok' => true, 'teil' => $i]); }
  /* alle Teile da: zusammensetzen und eine fortlaufende Nummer vergeben */
  $s = sperren($ORDNER);
  $idx = jsonLesen($indexDatei); $seq = max(letzteSeq($idx), hoechstesPaket($ORDNER)) + 1; $datei = $ORDNER . '/pakete/' . $seq . '.bin';
  $ziel = @fopen($datei, 'wb'); $gesamt = 0; $gut = (bool)$ziel;
  for ($k = 0; $k < $n && $gut; $k++) { $teil = (string)file_get_contents($tDir . '/' . $k . '.part'); $gesamt += strlen($teil); if (@fwrite($ziel, $teil) !== strlen($teil)) $gut = false; }
  if ($ziel && !fclose($ziel)) $gut = false;
  clearstatcache();
  if (!$gut || @filesize($datei) !== $gesamt) { @unlink($datei); entsperren($s); fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
  if ($pruef !== '' && hash_file('sha256', $datei) !== $pruef) { @unlink($datei); foreach (glob($tDir . '/*') ?: [] as $f) @unlink($f); @rmdir($tDir); entsperren($s); fehlerAntwort('beschaedigt', 409, 'Das Paket kam nicht vollständig an.'); }
  $eintrag = ['seq' => $seq, 'dev' => $gerat, 'size' => $gesamt, 'at' => time()];
  if ($anz >= 0 && $anz <= 1000000) $eintrag['anz'] = $anz;   /* nur die Anzahl Datensätze, nie der Inhalt */
  $idx[] = $eintrag;
  /* Aufräumen: alte Pakete und liegengebliebene Teile */
  $grenze = time() - $MAX_TAGE * 86400; $behalten = []; $alt = [];
  foreach ($idx as $e) { if ($e['at'] < $grenze && $e['seq'] !== $seq) $alt[] = $e['seq']; else $behalten[] = $e; }
  if (!jsonSchreiben($indexDatei, $behalten)) { @unlink($datei); entsperren($s); fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
  foreach (glob($tDir . '/*') ?: [] as $f) @unlink($f); @rmdir($tDir);
  foreach ($alt as $e) @unlink($ORDNER . '/pakete/' . $e . '.bin');
  foreach (glob($ORDNER . '/teile/*', GLOB_ONLYDIR) ?: [] as $d) { if (filemtime($d) < time() - 86400) { foreach (glob($d . '/*') ?: [] as $f) @unlink($f); @rmdir($d); } }
  entsperren($s);
  geraetMerken($ORDNER, $gerat, ['gesendet' => $seq, 'gesendetAm' => time()]);
  antwort(['ok' => true, 'seq' => $seq, 'size' => $gesamt]);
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
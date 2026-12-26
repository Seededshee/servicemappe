<?php
/* Funkbox: sicherer Messenger in EINER Datei (funkbox.php, Version 2). Gemeinfrei (The Unlicense).
   Hochladen, im Browser öffnen, fertig: Diese Datei ist App und Server zugleich.
   Diese Datei wird aus dem Ordner src/ gebaut (build.py). Ändern bitte dort.

   Was der Server macht:
   - Er hält Postfächer. In ein Postfach legt man verschlüsselte Pakete, der Besitzer holt sie ab und löscht sie.
   - Lesen kann er nichts: verschlüsselt wird auf den Handys.
   - Pakete und Dateien werden nach $FRIST_TAGE gelöscht, auch wenn sie nie abgeholt wurden.

   Drei Arten von Zugang (der Server speichert von allen nur den Fingerabdruck, SHA-256):
   - Admin-Code:     nur für dich. Einrichten, Beitritts-Code setzen, Statistik. Verlässt dein Handy nie.
   - Beitritts-Code: steckt in jedem Einladungs-QR. Damit kann ein neues Handy genau EIN eigenes Postfach anlegen.
                     Sonst nichts: kein Lesen, keine Verwaltung.
   - Postfach-Schlüssel: Lese-Schlüssel (nur der Besitzer) und Einwurf-Schlüssel (alle Kontakte des Besitzers).

   Einrichtung: Ist unten kein Admin-Fingerabdruck eingetragen, übernimmt der Server beim ersten
   «Server einrichten» den Code des Admin-Handys, und zwar nur innert 3 Tagen nach dem Hochladen dieser Datei. */

$ADMIN = '';                               /* Fingerabdruck des Admin-Codes; leer = Einrichtung durch das Admin-Handy */
$ORDNER = __DIR__ . '/funkbox-daten';       /* hier liegt alles; der Ordner wird vor dem Web gesperrt */
$FRIST_TAGE = 140;                         /* ältere Pakete und Dateien werden gelöscht */
$EINRICHTEN_TAGE = 3;                      /* so lange nach dem Hochladen ist die Einrichtung offen */
$MAX_PAKET = 512 * 1024;                   /* eine Nachricht (verschlüsselt) */
$MAX_TEIL = 2 * 1048576;                   /* ein Teil einer Datei */
$MAX_TEILE = 400;                          /* Teile pro Datei (also gut 400 MB) */
$MAX_POSTFACH_MB = 300;                    /* höchstens so viel wartet in einem Postfach */
$MAX_POSTFAECHER = 5000;
$NEU_PRO_TAG_UND_IP = 10;                  /* so viele neue Postfächer pro Tag und Internet-Anschluss */

/* Ohne «?a=…» liefert diese Datei die App selbst aus (Seite, Programm, Symbole). */
if (!isset($_GET['a']) && $_SERVER['REQUEST_METHOD'] === 'GET') { funkbox_app(); exit; }

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: X-Admin, X-Join, X-Box, X-Key, X-Write, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function antwort($daten, $code = 200) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fehler($code, $status, $text = '') { antwort(['fehler' => $text !== '' ? $text : $code, 'code' => $code], $status); }
function jsonLesen($datei) { if (!file_exists($datei)) return []; $j = json_decode((string)@file_get_contents($datei), true); return is_array($j) ? $j : []; }
/* Manche Hoster schalten einzelne Funktionen ab. Ab PHP 8 bräche die Datei dort ab, darum vorher nachsehen */
function platzFrei($d) { return function_exists('disk_free_space') ? @disk_free_space($d) : false; }
/* Schreibt die ganze Datei oder gar nichts: Ist der Webspace voll, bleibt die bisherige Fassung stehen */
function sicherSchreiben($datei, $t) {
  if (!is_string($t) || @file_put_contents($datei . '.neu', $t) !== strlen($t)) { @unlink($datei . '.neu'); return false; }
  return @rename($datei . '.neu', $datei);
}
function jsonSchreiben($datei, $daten) { return sicherSchreiben($datei, json_encode($daten)); }
function sperren($ordner) { $s = @fopen($ordner . '/sperre', 'c'); if ($s) flock($s, LOCK_EX); return $s; }
function entsperren($s) { if ($s) { flock($s, LOCK_UN); fclose($s); } }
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
function geheimSchreiben($datei, $daten) { if (!sicherSchreiben($datei, "<?php http_response_code(404); exit; ?>\n" . json_encode($daten))) fehler('voll', 507, 'Der Server ist voll.'); }
function ordnerGroesse($d) { $g = 0; foreach (glob($d . '/*.bin') ?: [] as $f) $g += filesize($f); return $g; }
function loeschen($d) { if (!is_dir($d)) return; foreach (glob($d . '/{,.}[!.]*', GLOB_BRACE) ?: [] as $f) { is_dir($f) ? loeschen($f) : @unlink($f); } @rmdir($d); }

/* Datenordner anlegen und vor dem Web sperren */
foreach (['', '/boxen', '/dateien', '/teile'] as $u) { if (!is_dir($ORDNER . $u)) @mkdir($ORDNER . $u, 0700, true); if (!file_exists($ORDNER . $u . '/index.html')) @file_put_contents($ORDNER . $u . '/index.html', ''); }
if (!file_exists($ORDNER . '/.htaccess')) @file_put_contents($ORDNER . '/.htaccess', "Require all denied\nDeny from all\n");
if (!file_exists($ORDNER . '/web.config')) @file_put_contents($ORDNER . '/web.config', '<?xml version="1.0"?><configuration><system.webServer><security><authorization><remove users="*" roles="" verbs=""/><add accessType="Deny" users="*"/></authorization></security></system.webServer></configuration>');
if (!is_writable($ORDNER . '/boxen')) fehler('ordner', 500, 'Auf dem Server fehlt das Schreibrecht.');

$zugangDatei = $ORDNER . '/zugang.php';
$zugang = geheimLesen($zugangDatei);
$adminSoll = istHash($ADMIN) ? $ADMIN : (isset($zugang['admin']) && istHash($zugang['admin']) ? $zugang['admin'] : '');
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
if ($a === 'ping') antwort(['ok' => true, 'version' => 1, 'eingerichtet' => $adminSoll !== '', 'beitritt' => $joinSoll !== '', 'frist' => $FRIST_TAGE, 'zeit' => time()]);

/* ---------- Admin ---------- */
if ($a === 'setup' && $post) {
  $code = kopf('X-Admin');
  if (!istCode($code)) fehler('anfrage', 400, 'Der Admin-Code ist zu kurz (mindestens 20 Zeichen).');
  $s = sperren($ORDNER); $zugang = geheimLesen($zugangDatei);
  $schon = istHash($ADMIN) ? $ADMIN : (isset($zugang['admin']) ? $zugang['admin'] : '');
  if ($schon !== '') { entsperren($s); if (hash_equals($schon, fp($code))) antwort(['ok' => true, 'schon' => true]); nein(); }
  if (time() - filemtime(__FILE__) > $EINRICHTEN_TAGE * 86400) { entsperren($s); fehler('frist', 403, 'Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: breo.php nochmals hochladen.'); }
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
  antwort(['postfaecher' => count($boxen), 'aktiv30' => $aktiv, 'pakete' => $pakete, 'paketBytes' => $bytes, 'dateien' => count($dateien), 'dateiBytes' => $dbytes, 'frist' => $FRIST_TAGE, 'frei' => platzFrei($ORDNER)]);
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
  if (!jsonSchreiben($d . '/meta.json', ['rh' => $j['rh'], 'wh' => $j['wh'], 'n' => 0, 'am' => time(), 'zuletzt' => time()])) { @rmdir($d); entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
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
  $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if ($m2) $meta = $m2;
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
  $n = (int)$meta['n'];
  if (!isset($meta['zuletzt']) || $meta['zuletzt'] < time() - 600) { $s = sperren($ORDNER); $m2 = jsonLesen($bd . '/meta.json'); if (isset($m2['rh'])) { $m2['zuletzt'] = time(); jsonSchreiben($bd . '/meta.json', $m2); } entsperren($s); }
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
  $frei = platzFrei($ORDNER); if ($frei !== false && $frei < 200 * 1048576) fehler('voll', 507, 'Auf dem Server ist kaum noch Platz.');
  $t = $ORDNER . '/teile/' . $id; if (!is_dir($t)) @mkdir($t, 0700, true);
  if (@file_put_contents($t . '/' . $i . '.part', $daten) !== strlen($daten)) { @unlink($t . '/' . $i . '.part'); fehler('voll', 507, 'Der Server ist voll.'); }
  for ($k = 0; $k < $n; $k++) if (!file_exists($t . '/' . $k . '.part')) antwort(['ok' => true, 'teil' => $i]);
  $s = sperren($ORDNER); $zf = $ORDNER . '/dateien/' . $id . '.bin';
  $ziel = @fopen($zf, 'wb'); $gut = (bool)$ziel;
  for ($k = 0; $k < $n && $gut; $k++) { $teil = (string)file_get_contents($t . '/' . $k . '.part'); if (@fwrite($ziel, $teil) !== strlen($teil)) $gut = false; }
  if ($ziel && !fclose($ziel)) $gut = false;
  if (!$gut || !jsonSchreiben($ORDNER . '/dateien/' . $id . '.json', ['dl' => $dl, 'am' => time()])) { @unlink($zf); entsperren($s); fehler('voll', 507, 'Der Server ist voll.'); }
  loeschen($t); entsperren($s);
  antwort(['ok' => true, 'fertig' => true]);
}
fehler('anfrage', 400, 'Unbekannte Anfrage.');

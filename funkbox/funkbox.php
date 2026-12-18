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
function jsonSchreiben($datei, $daten) { file_put_contents($datei . '.neu', json_encode($daten)); rename($datei . '.neu', $datei); }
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
  if (time() - filemtime(__FILE__) > $EINRICHTEN_TAGE * 86400) { entsperren($s); fehler('frist', 403, 'Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.'); }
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

/* ====================== Die App (aus src/ gebaut) ====================== */
function funkbox_app() {
  $g = $_GET; $self = basename(__FILE__);
  header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-cache');
  if (isset($g['sw'])) { header('Content-Type: text/javascript; charset=utf-8'); echo funkbox_sw(); return; }
  if (isset($g['js'])) {
    header('Content-Type: text/javascript; charset=utf-8');
    if ($g['js'] === 'qr') echo funkbox_js_qr(); elseif ($g['js'] === 'jsqr') echo funkbox_js_jsqr(); elseif ($g['js'] === 'l10n') echo funkbox_js_l10n(); else echo funkbox_js_app();
    return;
  }
  if (isset($g['manifest'])) {
    header('Content-Type: application/manifest+json; charset=utf-8');
    $m = json_decode(funkbox_manifest(), true); $m['start_url'] = $self; $m['id'] = $self; $m['scope'] = './';
    echo json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); return;
  }
  if (isset($g['font'])) { header('Content-Type: font/woff2'); header('Cache-Control: max-age=604800'); echo base64_decode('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'); return; }
  if (isset($g['icon'])) {
    $i = [
    '192' => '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',
    '512' => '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',
    'mask' => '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',
    'apple' => 'iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAAaOUlEQVR4Xu2dC3BV1bnH11r7cR77nJPk5IUxkAhE8YEvRAtWUbFafCGMWgtI7/QWcbS91to63s7UO6Mz1WotlWovll7HpqjTaktBq/IWEVAUETAk5gEkhECeJ8l579e6s9ZKYog8ckj2I2H9REbDIedk7//+r29961vfgqFfPgA4nOOB+GXhnAguDg4XBydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B4c7BydzuHNwuHNwMoc7B+eEiPzaQAAAJL8dA8b4jL80Z5A4IICQ/tsnBIMKwMTYMIwBShAQQvSFQu/LMSCCwRiQf84MRrk4ENECub0mxpppaJqhGjowTWYVsiRBAL2SlOVXBtzuaDqV0jQMsKpp5I8wBgjJgiiJgoQEBCHTijmq/WUUigNCSDQBgG6aSU1L6xrApizKYb9SlJ89PrdgQjh/XE5ujl8pzcmTRTHg8eYrwQHiaI1HY+mUqusHI22RRLwh0l7X0bq/vaWpq7MjEVd1FUDkESWPKIoIYSq+0TcQjR5xQAAQIvG1qutxNQ0wVjzesvzCKcWlV44bf0nR2Am5BQWBEBssTkm410umlU7se7GJcUusu669ZXfToR0N+3c2HjzQ3tqdTAAIFdkji+RimqY5akYdOAp6nyNqFaphxNIpgPHZ2eFppRNmTrxwWunESQVneeg968PoNxSQEIT8wXH0Qm8wGTP6xg0IgQCPmdyldb2q5cj2g7Ubaiu2H6w73NkBIAx4vLIgmKNixBnZ4hCoVcTTaVXXcgPBG8suvOPCS2eWXVAYzPpaDfRRhhCgnpD09CGKwdikMxkIet6d0Rzt2lCzb3XFF+trKtpjUVmUFI8HAGCY5um/n9OMVHEICJkYR1NJAMBlZ5csmDJ99kWXnRPOZ9fTxEQRfdGoRfTFpAgC1GsqBzpaV325a8XObbsO1wMAgl4fgnCESmTkiUNACGPcmUz4JHnGhEkPTr/+5kkXy4JAHlPyVPdowiJBnIiemUvv0KMaxpqqPX/ctmlzXVVSU7N9fjgCJTKSxMFii85kQhSE2Rde9siMm6eV9ESLummyP7VZE9+ERRsiHe8AANvra5dsXrOqYpduGNk+/8iKRUaMOEQkJDU1qak3TDz/v2feduO5F7L8FcaY5KscF8WxkMmtabJJNQBgfXXF0xve2Vhb6ZNknyTr5sCcmzsZAeJgGaeuRHx8XsGvvjP7P6Z+m44gmMxdXWAVJ4fItzfN+uqnHz21btX+tpYsv8Lycu7URB9uF4eIhLiaAgD88Mprn/zunDwlyEZ3Nk8ZKRh01IMQtsWjT7y/8pUdHwIAFNnrcgtxrzgggAjBSDxWlj/mj3ctvLGMjCOGaY4sWfSn78Ovr6l48K3ymtajOUrAJAbiUgtxqTgQhCbG3ank/MunLZ2zIOxXdNMUetZJRjAYY4OGqx2J+H+tXPHa59tDdK7rziHGjeYsIpTWdVXXX5x734r5i8N+xTBNkaySui3uzBgIoYiQYZphv7Ji/uIX596n6npa1/tmN67CdeIQkdCVSub4/O8tevShq2eS/OZIizBOCUvVGKb50NUz31v0aI7P35VKioikalyFu8QhCUJnMj55TPH6Bx67buIk3TSEUWEY3wRCKCCkm8Z1Eyetf+CxyWOKO5Nxiaby3IOLxCEJQkc8dunZ49Ys/sX5hUU6GUrcdbGGHREJummeX1i0ZvEvLj17XEc85ip9uEUcTBmXFZe8t+jRgkCQBRnDfjNcCAtBCgLB9xY9ellxiav04YobICIhkoj3KiM0ouerp4HQo48Q00ckEXeJZTovDhGh7lTi4qKx7y36ecGZpwxGP338/OKisd2phBuM02FxIAiTmlYQCP194UNsNBm5Oa4h0quPIL0UoaSmOb444KQ4etcX8N8XPlSWV0jSXGdGnHEi6PzFLMsr/PvChwAgqwTOJnacFIeAUHcivmT2vKvPKdNMww1G6jgiQpppXH1O2ZLZ87oTcWefFsfEISIyPVl45TWLp12vE2WM8lnr4KHzW2PxtOsXXnlNRzzm4JVxRhwIwrianlRY9Ic5C8gSK3RdQYaDkOpUSIog/zBnwaTCoriadir4cEYcgGwqMV6ce1/I68MYj4JFk+EFQogxDnl9L869z8FlfQfEISLUmYj/YOq3Z5ZdwIPQkwenM8su+MHUb3eSzIcDd8rut4QQpnT9rKzsZ26528TYKcMcEbCl/GduufusrOyUrtvvr3aLQ4AwkU4+fsNt+QFS0+UGcZgY66bJln/ZYqlOtq05X4BD6iMxzg8EH7/htkQ62bel2zZsFQeCMKGq548pXvSt69xgG0wKiNZYsOVftlgq0i32TC623Ynjwsxj0beuO39McUJVbX6WbN0riyBKaemHr7nJJ0nkrjgxjvZhYFOASICwpvXou5V7djYebOjsAACMyw5PKS695fyLy/LHsL0wA3ZB2gmE0DRNnyQ9fM1ND7z5il/2mNi+ynX7ygQRiTa0cdm5n//sSb8kkRpRtlPVCVievqm786l1q/6265NIPAaoefRsYDTNHCXwvcuu+tV3ZheFsp1N6rOGIAlNu/x3TzR0tntFybYhz75hhYgjnV4wZboiy3RjgcPK2FhTOX3pU8s+2mBgHA6EcvxKyOsLeX05fiUcCBkYL/tow/SlT22sqWSrHk5omAABNDBWZHnBlOmptK05D5vEAQHQDDMcCC684mrg6H4TMkwgtLa64rY//6452p0bDLG9tcwzmAjY/+YGQ83R7tv+/Lu11RVEH/SLjsBCjYVXXB0OBDXDtO2pskkcCKG4mpoxYVJJTq6DoSh76+rWo/e9tgxA6JdlzSCViHE1HUnE2Y2PJOJxNS0gpBmGX5YBhPe9tqy69aiDNeLsrUtycmdMmBRXU7bFajaJg/YuwPMun8aa4Djy/PWAwYP/KG+NRem2RDJViSTiU4pLy+fd/8nDT3zy8BPl8+6fUlwaScQRhDoJBuXWWPTBf5Q7u7mETZzIBbTx6tkxW4EAqrpeEMyaMf48unBgmy8eA4srV365c2NNRY4/yNaBO5Pxn15707O3f0/qXfmbVHDWvZdd9djbf3thy9psn6KZRo4/sLGm4l8Vn8+5aIpTwSnZswPAjPHnFQSzYumUiAQbtkLZ4RwIwaSmTiuZkB8IkhoFh8TBzHnph+sERDrviAh1JRJzJ09dMnueCEkhONsCT5aIIVoye97cyVO7EqQii+6+FJZ+uM7BAZHMaWlCbFrJhKSm2rN13A5xQABNw+jdF+9MWGdisud9z5FDH9fXKR4vBiQrqng8T99yF6ZlNSLtEUgTYkQ6GOCnb7lL8Xh00gaGtBf7uL5uz5FD9CY59iMAAG4890LTMOyZ69khDgObsiRPHXsOnafY8Y7fhAU6m2orU2qa5b6iycRdl0wtyy80zYHbsknbIBOX5RfedcnUaDIhQChAlFLTm2orWd8HR2Imdummjj1HlmR7pk6W3yoIScBRlJV9Lk04OhNukJ5g5J13NtYD0tCB3F0I4O0XXIq/7gh3DKSlE8C3X3Ape0bJX4GQ/PXeb2U/7NKdmz+mKCtbtWUdznpxAKga+sS8wmyf36nSDUwzKybGDZF2QRAAJp2AFK/3vIKzyF7+4wkW0QTueQVnKV6vbpJuUoIgNETaWdjhiHWwIo9sn39iXqFq6DaMLJaLA0FgGEZZXiHruGL/A8eAgFzZSCLGCiMM0wx5faw37XGvMvtivhIMeX0sMyYiFEnEiL4ds7+eC1iWV2gYhg3Fc5aLg1x8jCfkFdB75Iw4aJk7WecrCeephgEgEAWyjaqxi6y0HXdOyL7Y2NVBthgJAoCkB1xJOA+RyYt9OcpvQD4VuZjkMbN8iLY8z0EeNYRKsnNP9IxaDetDamBThMArSn1JJNIN3TBo6Yb5zaeQfVEzyPyWfUKMMVn0Mk2drNP2NEy2/P4cCzOtkuxcSPfpW33pLBcH9XSY7fNb/ZMcl772DSL1SIFkur6+ptk+Px1ljmuf5IvHfmyS7RAQEvq9HgMHRhnyqWzJFVkrDkgfWUWWCwJkfcvm9BdtXAw/qKt6t3J3B90DsrupwSd5WMmXKAi/fPetXH/guDeYfbE9ERMFgXQhA8AneXY3NSx+61XDNBXZc8PE82dfdDkJZWzw917YBSwIhOjKNhndLHUPa8XB3FgWpSzfwDMrrIamquBPV72+dMvavkvoo+3rmSELEP5z70580rV4iFDQ4+39KcSGSPuftm1in3zp5jV3TJ6yYv5iRSZtrO3UfZZPkUVJs342a7k42JW1J2nTB1sB+fX6t5du/Hc4K8yiTmpjxxx8QRoLn1SkJFjpVQ9VueiTJGYVCMLVu3c86PX9dd79Nu9bpL39LbWMHmyYrdgNizMiycT/bt+kKEETm7ppsLLhAdeUffEkvwbU+ODeUmTdNFXDyA5lv7l7x94jh2gSxZmcuqXYIQ5StWtj1pxkrACobj3SEuuW6OkWFl1BBEBaU3fSBvh2HrJCNgjaEpBaLg6aPte6kj2lNLZh29FJ9jh8f7qScVXXbNCHteKgnZ1RXFVbYt0s+LBNHBkBaQKULsiRfQk2Zy8GD7uALbHuuKoKkBwfZil2BKSAnoBh6Y8xFFjFV1c8xsrvTNMMeH2sjGMo39Y6yMW05bNZLg6yXGSa9Z3tJ0pUOwuCMK1rXkn+6YybbzpvMgBg7Vd7//LZ1pSmemzcBDBIWFK/vrMd0yMZrM1yAOvFQWaRENa1tdCf312GDSHUDCPsD/zrhw9fUVzK7tCsSZPnT5l+5ysvsINdXDYUkgtILiYJSC03NmtjDhbGC4JQ09bc/wBfl0DahKRTv771riuKS1VdZ1sTVF2/orj017feFU+nbN5+eEpY+W1NW7NAZmGnfPlQsVwcGGBZEGvbmjuTCVaRMNSPPEywKqSzs8O3TrqElAmKdN0EIVEks99bJ11ydnbYnpqaQcKqYTqTidq2ZlkQR0OBMUssNnV1VrcedWzN/gQY2Ax4PH7Z0z9vwLKfftkT8HhsTuyeHPZUVbceberq7FsEsBTLnYOOJkjV1E8PHejbTOYGMMYeUaqPtFe3HqFp8h5LY4v01a1H6iPtnn5L/I7DkrCfHjqgamQea8PnseM9MMBIENZXVzhYYHxcyFHFuv7UurdZnoPWjZL/gAA8te5tVdddFXOwAuP11RVIsGPTCrlZNgjQNLFPkrfX17XGoqwhiQ1vOhhosaB/5d7P5r22rDUeZc1bWuPRea8tW7n3s5DX7+D+6QGwRjetsej2+jqfJNtzJrod4iAxqSi2RLs27/+KFmW5RRxsmMv2+d/YsaXi6GG2b6Xi6OE3dmyhx3y6aC2NrCcDsHn/Vy3RLhJwWD+Ptck5GBDC1z/f7sIjHU2MPT5/33ZICQkeegDsYLzHNljITC6gLUtuDDucg+WkFdm7ua6qPtLu4Hb1E0HX7kk9Kf1F1vdtu+uDge2HqI+0b66rUmSvadfHs0kcGABJQB2xaPlnWx3cNHYiMC0XFWk3MLK/ZjB3zEaYjZV/trUjFpUEy9fb+rB8baUPE2Ovx7Ni57afzfiun9RTOVCae1yIcJHwxq6PP2nYDwDY394ikT3sbgEDLJCGz+qKndu8HlIAa9sns1UcfslT3dK0Yue2xdOuo5V8Fi61DP5bk4SHIDy76T1skF5sUBBCHu/gp1SDf6PTg23lXbFzW3VLU1gJ2dnQ2KZhhWFi0yt5XtiyNqmRWpXB34DTIKM5ERtWwoFgOBDMaFhhdamn8fEGCUuZJzXthS1rvaRu3tZgyGZxYL8sVx5tXP7xB9aFpexRzvL6JJIsGix99aQZRaPY4i05LBRd/vEHlUcb/bJs55hi32ylDwNjv8f3zMZ3WmNR1pBksHdv0CBIdoNNKjjrojHFsXTKovMWBYRIn+5QzrXjz7NowZk1ummNRZ/Z+I7f47PUoo6Lrc7Ru6lQPNLV+fi7b1pnHiYgzVh+c+s9MjmoNkGzW6Qp8TD+SmpqIpX4zW335Cvk9DEr0g/MNh5/980jXZ3e3u02dmJfk9r+IAij6dSa+38+s+wCi7pssSu7oWbfL97+W2VLk0aDzeFCgKgkJ/fJWXPvvfQqi3pBscuyoWbfzX/6bdDjtcJiT4lj4khq2jnhvE8efiLg8UJrdoyx22Zi/MXhhq4U8Y+hj2HsXDqfJF9cNNYvkSDAisU5tvUqlk5d9cKTBzrafJJ9XYv7Y99Utj8macnrqWpu+snKFX/5/iJyLDkUhn1OyJSBILy8uOSUT8lpYJHn9fQEQMJPVq6oam4KK0E7p6/Oi4Od1BRWAuU7tkwvnbh42vWaafStbgwjzC1ol8Bh/K6kFhbR8xWG9Zv2oNNL8fL2TeU7toQDjinDngLjE0JWzP3KI6tev2hM8dXnlNHD64f/ctMxC1meqxomdNOUkLD1QM0jq14P+ZWM5tXDzvDfjMHDWnUBAO8pf6mmrZmd6j74vz76MOjjUdPWfE/5S4A0KxuGIGkoOCkOtgLnk6SWWPc95S+1xKLOnk/gLCyCaYlF6aXodioI7Y/D4qDBBynH2tN0aNby37bEus9MffQqo3vW8t/uaToU8vpJC0OncV4cLDjN8Su7GutnLX/+DNRHP2U8v6uxPsevODU9GYArxAHIaSxk8tKrDzK+uOHRsQF2eGpLLDqLKiOsBIY3XzcU3CKOPn18cbjh5pefq2xuEok+hjOt6ULoOe2osrnp5pef++Jwg6uU4cDC28nRDCPbp+w92njjsmc/qK0SkeCGIxqtgB1MKSLhg9qqG5c9u/doIzm+Y1hz/EPHRc7B0E0jy+uLJBOzlj//0tYN7ETP4c1gOQ5bqBMQemnrhlnLn48kE1lenwtt0nXiYPMXjyjKovjjf5QvfONPh7sitGvJaFAI6yomINSRiC947eUf//Ovsih6RNGdAZYzayunhPXnyw+G/rplfbZPWXrnfKvLCm2AzUpECNfXVDz4VnlN69EcJUAaKA9zbn/YcKk42D6XuKqWFI197PpbenOpIxV27rWAUFs8+sT7K1/Z8SEAwMEVtUHianEk0qnn7v1RcVaOReufNsC6W7Ilulc//eipdav2t7Vk+RVIoysbPsBQcKk4RIQ64rH5V0y/+5KpFi3IWQo5BJNGnazaY311xdMb3tlYW+mTZGYYIyKAcqM42MHmxdnh52+/l20gtvRGDi/sFEHSm5C6xfb62iWb16yq2KWT/lIKO2BweN/ROtwoDghhQlVfvXdRYTBrpAwopHk+xgCSCkLS2cEw1lTt+eO2TZvrqpKaSvpoy6RnoXU30gpcJw4RCZFE7M7Jl999ydQhKoNZt3W2Q8uIiCYQqf0hhwoCAA50tK76cteKndt20c7GQa/PK0mkFMGtU5KT4C5xsD5deUpwyR3zTvtAOHIUKG3Tw4ydHcYDISAFP0MrEifflByvQYJMcnoyTdCxUa852rWhZt/qii/W11S0x6L0oAhyxAxpQjcCZcFwlzgECLtSid/P+VFpOC9T2+gxdnrP2EZLEvdhMGDfCj1yoOeHhz3HtR0nqKEvIS/s/2LSbAlCcqYXtaO0rle1HNl+sHZDbcX2g3WHOzsAhAGPN6wETJodt8Lq7cRF4qAn7MXvmDzlP6+8dvDKYJpgTzAz9ria/ri+bnXFLnYM7OXFpVeNG39x0dgJuQUFgRC9wae+wvQlX//GMDFuiXXXtbfsbjq0o2H/zsaDB9pb4+kUgFCRPTlKgDWbGHGxxYlwZmvCN4EQGobhleRPH/mfkpxcjFkF4QlhkwK2SYm9qCMR/3D/V6srdm07UFPX3qobukeS6fOtAWzKohz2K0VZ2eNzCyaE88fl5Ob4ldKcPFkUAx4vOyayP63xaCydUnX9YKQtkog3RNrrOlr3t7c0dXV2JOKqrgKIPKLkEUXWTMy2Pvx24hbnECDqSsVeuHN+aU7eSRIbTBMC6tm+BgBo6u7cUL1v9b5dnx06UB9px2SvthzweBDs2Qjkl2W22SSqpr48cvjzxnpgmmwkkSUJAuiVJHYcU3+i6VRK0zDAqqb1jDAIyYIoiYJfJt+/LxodNT7xTVwhDnZk6x2Tp/zwKjKgDKhBp88lCRTEfpqobWt+v+rL97/a83lj/ZGuCCCdQ2V2Xh8T0NeRRW/UIEJBkgUFevociYWKJsYdiYEnfggIeSUJABCgp3SxDqrsnKdjvvmoxnlxkBmKoecqgaVzFpCOLr3DRP9JBwsUMAZ7jjS8W7nn/aq9Xx5t7IjHIEJ+Se4Z7E8VA5KTyftHmL2Q4yEFYeBd7j3wSx+xc42h47w4yICSjP3++/NLcnLJAhWCLM7vm3RohvHZoQNvV3yxoXbfvuamWDIhkrPW5LASoFnqoc4L2AR16Jdy9OGwOL4eUK68Nq3rtEEsZBPRmJreur969b5dWw/UVrUcSatpSZKIJgJBFv2N4sHeJTgpDkjWUPRsn3/J7HkQAI9IPkxbPPpBbdW/K3d/XF9X3dpsmoZMNaHQ1iV0bWLE5w9GCo6Kg8wz1fLvPzQ+N78+0r6xZt/7X+39pL6uPtIOAPZKcsjrQ7AnADyTx36ncEwciLS6Uq8YO74tHrv9/37/acP+5mgXm3Tk+MkJxdQn7GnjzDk+DifByAGw8RjLOsu0hdeozCaNUBxzDoZumqMv6zxqcFgcpFUjDzDdihu3JnBcAhcH54RwcXC4ODiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTjcOTiZw52Dw52DkzncOTgn5P8B6u4Q7hFRHbMAAAAASUVORK5CYII=',
    'fav' => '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'
    ];
    $k = isset($i[$g['icon']]) ? $g['icon'] : '192';
    header('Content-Type: image/png'); header('Cache-Control: max-age=86400'); echo base64_decode($i[$k]); return;
  }
  header('Content-Type: text/html; charset=utf-8'); echo funkbox_html();
}
function funkbox_html() { return <<<'FBX_HTML_END'
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>Funkbox</title>
<meta name="theme-color" content="#0c2b30">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Funkbox">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'">
<link rel="manifest" href="?manifest">
<link rel="icon" href="?icon=fav">
<link rel="apple-touch-icon" href="?icon=apple">
<style>
@font-face{font-family:"Unbounded";src:url("?font=u") format("woff2");font-weight:200 900;font-display:swap}
/* Farben: Petrol-Nacht (Kopfzeilen), Funkgrün (Aktionen), Skalenlicht (Signale), Nebel (Fläche) */
:root{--night:#0c2b30;--night2:#123a40;--brand:#13866f;--brand2:#0f6f5c;--amber:#ffb238;--amberInk:#3d2600;
 --bg:#eef2f1;--panel:#fff;--bar:#0c2b30;--barT:#fff;--t:#12262a;--t2:#5b6e72;--line:#dfe6e4;
 --me:#d3f2e6;--them:#fff;--chatbg:#e6eeec;--danger:#d64545;--blue:#2d8ceb;--sys:#fff4dc;--sysT:#6b4a00;
 --acc:var(--brand);--acc2:var(--brand);--sh:0 1px 1.5px rgba(12,43,48,.13);--r:16px;
 --wm:"Unbounded",ui-rounded,system-ui,sans-serif;
 --safeT:env(safe-area-inset-top,0px);--safeB:env(safe-area-inset-bottom,0px);
 --doodle:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' fill='none' stroke='%230c2b30' stroke-opacity='.07' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='18' y='26' width='16' height='13' rx='3'/%3E%3Cpath d='M21 26v-4a5 5 0 0 1 10 0v4'/%3E%3Cpath d='M118 30a14 14 0 0 1 0 20M124 24a22 22 0 0 1 0 32M112 36a5 5 0 0 1 0 8'/%3E%3Cpath d='M58 92h30a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H70l-8 6v-6h-4a6 6 0 0 1-6-6V98a6 6 0 0 1 6-6z'/%3E%3Cpath d='m140 104 22-10-8 24-5-9z'/%3E%3Cpath d='M30 140v14M23 147h14'/%3E%3Ccircle cx='150' cy='160' r='3'/%3E%3Cpath d='M88 160c4-6 12-6 16 0'/%3E%3C/svg%3E")}
@media (prefers-color-scheme:dark){:root{--bg:#0a1e22;--panel:#10282d;--bar:#0e2429;--t:#e6eeec;--t2:#8fa3a6;--line:#1d3a40;
 --me:#0f5649;--them:#173238;--chatbg:#0a1e22;--brand:#1fa586;--brand2:#17846b;--sys:#2b2614;--sysT:#ebc979;--sh:none;
 --doodle:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' fill='none' stroke='%23ffffff' stroke-opacity='.04' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='18' y='26' width='16' height='13' rx='3'/%3E%3Cpath d='M21 26v-4a5 5 0 0 1 10 0v4'/%3E%3Cpath d='M118 30a14 14 0 0 1 0 20M124 24a22 22 0 0 1 0 32M112 36a5 5 0 0 1 0 8'/%3E%3Cpath d='M58 92h30a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H70l-8 6v-6h-4a6 6 0 0 1-6-6V98a6 6 0 0 1 6-6z'/%3E%3Cpath d='m140 104 22-10-8 24-5-9z'/%3E%3Cpath d='M30 140v14M23 147h14'/%3E%3Ccircle cx='150' cy='160' r='3'/%3E%3Cpath d='M88 160c4-6 12-6 16 0'/%3E%3C/svg%3E")}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{height:100%;margin:0}
body{font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--t);overflow:hidden;overscroll-behavior:none;-webkit-font-smoothing:antialiased}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
input,textarea,select{font:inherit;color:var(--t)}
:focus-visible{outline:2.5px solid var(--amber);outline-offset:2px}
svg.i{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.hide{display:none!important}
#app{position:fixed;inset:0;display:flex}
.pane{display:flex;flex-direction:column;min-width:0;background:var(--panel);height:100%}
#paneList{width:100%;max-width:100%;position:relative}
#paneChat{flex:1;display:none;background:var(--chatbg) var(--doodle);position:relative}
body.inchat #paneList{display:none}
body.inchat #paneChat{display:flex}
@media (min-width:900px){#paneList{width:390px;flex:none;border-right:1px solid var(--line);display:flex!important}#paneChat{display:flex}.backBtn{display:none!important}}

/* Kopfzeilen */
.bar{background:var(--bar);color:var(--barT);padding:calc(var(--safeT) + 8px) 6px 8px 14px;display:flex;align-items:center;gap:8px;min-height:58px;flex:none}
.bar h1{font-size:19px;font-weight:650;margin:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar h1.wm{font:700 21px/1 var(--wm);letter-spacing:.2px;display:flex;align-items:center;gap:9px}
.bar h1.wm i{width:9px;height:9px;border-radius:50%;background:var(--amber);box-shadow:0 0 0 4px rgba(255,178,56,.18)}
.ib{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.ib:active{background:rgba(127,127,127,.2)}
.search{margin:10px 12px 6px;display:flex;align-items:center;gap:8px;background:var(--bg);border-radius:14px;padding:9px 14px;color:var(--t2)}
.search input{border:0;background:none;outline:0;flex:1;min-width:0}
.status{font-size:13px;text-align:center;padding:7px 10px;background:var(--sys);color:var(--sysT)}
.scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}

/* Chatliste */
.row{display:flex;align-items:center;gap:13px;padding:9px 14px;cursor:pointer;position:relative}
.row:active,.row.sel{background:rgba(19,134,111,.08)}
.row .mid{flex:1;min-width:0;border-bottom:1px solid var(--line);padding:3px 0 12px;margin-bottom:-9px}
.row .top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.row .nm{font-weight:620;font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .tm{font-size:12.5px;color:var(--t2);flex:none}
.row .tm.un{color:var(--brand);font-weight:650}
.row .sub{display:flex;justify-content:space-between;gap:8px;color:var(--t2);font-size:14.5px;margin-top:2px}
.row .sub span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.badge{background:var(--amber);color:var(--amberInk);border-radius:11px;min-width:22px;height:22px;font-size:12.5px;display:grid;place-items:center;padding:0 7px;font-weight:750;flex:none}
.av{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:650;font-size:18px;flex:none;letter-spacing:.3px}
.av.s{width:40px;height:40px;font-size:15px}
.bar .av{box-shadow:0 0 0 2px rgba(255,255,255,.28)}
.fab{position:absolute;right:18px;bottom:calc(20px + var(--safeB));width:60px;height:60px;border-radius:20px;background:var(--brand);color:#fff;display:grid;place-items:center;box-shadow:0 6px 18px rgba(12,43,48,.28)}
.fab:active{transform:scale(.96)}
.empty{padding:34px 28px;text-align:center;color:var(--t2)}
.empty svg.art{width:190px;height:130px;display:block;margin:6px auto 14px;color:var(--t)}
.empty h3{font:650 20px/1.25 system-ui,sans-serif;color:var(--t);margin:0 0 6px}
.empty p{margin:0 auto 18px;max-width:290px;font-size:15px}
.empty .btn{max-width:300px;margin:10px auto 0}

/* Chat */
.chead{cursor:pointer;flex:1;min-width:0;padding-left:2px}
.chead .nm{font-weight:650;font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chead .st{font-size:12.5px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#msgs{flex:1;overflow-y:auto;padding:8px 5% 10px;display:flex;flex-direction:column;gap:2px}
.day{align-self:center;background:var(--panel);color:var(--t2);font-size:12.5px;font-weight:550;padding:4px 11px;border-radius:9px;margin:12px 0 6px;box-shadow:var(--sh)}
.sys{align-self:center;background:var(--sys);color:var(--sysT);font-size:13px;line-height:1.4;padding:7px 12px;border-radius:10px;margin:6px 0;text-align:center;max-width:86%}
.m{max-width:min(80%,560px);padding:6px 9px 5px;border-radius:12px;box-shadow:var(--sh);position:relative;align-self:flex-start;background:var(--them);word-wrap:break-word;overflow-wrap:anywhere;margin-top:2px;user-select:none;-webkit-user-select:none;transition:transform .15s}
.m.me{align-self:flex-end;background:var(--me)}
.m.first{margin-top:9px}
.m.first:not(.me){border-top-left-radius:4px}
.m.first.me{border-top-right-radius:4px}
.m.first::before{content:"";position:absolute;top:0;width:10px;height:12px;background:inherit}
.m.first:not(.me)::before{left:-7px;clip-path:polygon(100% 0,0 0,100% 100%);border-top-left-radius:3px}
.m.first.me::before{right:-7px;clip-path:polygon(0 0,100% 0,0 100%);border-top-right-radius:3px}
.m.pop{animation:pop .24s cubic-bezier(.2,.8,.3,1.2)}
@keyframes pop{from{transform:translateY(6px) scale(.97);opacity:0}}
.m .who{font-size:13px;font-weight:650;margin-bottom:2px}
.m .tx{white-space:pre-wrap;font-size:16px}
.m .tx a{color:var(--blue)}
.m .meta{float:right;font-size:11.5px;color:var(--t2);margin:7px 0 -3px 12px;display:flex;align-items:center;gap:3px;white-space:nowrap}
.m .meta svg{width:16px;height:16px;stroke-width:2.2}
.tick.rd{color:var(--blue)}
.m.del .tx{font-style:italic;color:var(--t2)}
.quote{border-left:4px solid var(--brand);background:rgba(127,127,127,.11);border-radius:7px;padding:5px 9px;margin-bottom:4px;font-size:13.5px;cursor:pointer}
.quote b{display:block;color:var(--brand);font-size:13px}
.quote span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--t2)}
.reacts{position:absolute;bottom:-15px;right:10px;background:var(--panel);border-radius:12px;padding:1px 7px;font-size:13px;box-shadow:0 1px 4px rgba(0,0,0,.22);cursor:pointer}
.m.hasr{margin-bottom:15px}
.ph{display:grid;gap:3px;margin:-3px -6px 4px;border-radius:9px;overflow:hidden;max-width:300px}
.ph.n2,.ph.n3,.ph.n4{grid-template-columns:1fr 1fr}
.ph div{position:relative;background:#0002;min-height:80px;cursor:pointer}
.ph img{display:block;width:100%;height:100%;object-fit:cover;max-height:340px}
.ph .prog{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:13px;font-weight:600;background:#0005}
.ph .playo{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(12,43,48,.62);display:grid;place-items:center;color:#fff;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.ph .playo svg{width:22px;height:22px;fill:#fff;stroke:none;margin-left:3px}
.ph .vdur{position:absolute;left:7px;bottom:6px;color:#fff;font-size:12px;font-weight:650;background:rgba(0,0,0,.45);padding:1px 7px;border-radius:8px}
.fileb{display:flex;align-items:center;gap:10px;background:rgba(127,127,127,.11);border-radius:9px;padding:8px;margin-bottom:4px;cursor:pointer;min-width:210px}
.fileb .fi{width:38px;height:44px;border-radius:7px;background:var(--brand);color:#fff;display:grid;place-items:center;font-size:10.5px;font-weight:800}
.voice{display:flex;align-items:center;gap:9px;min-width:230px;padding:3px 0}
.voice .pb{width:38px;height:38px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center}
.voice .pb svg{width:18px;height:18px;fill:currentColor;stroke:none}
.wave{flex:1;display:flex;align-items:center;gap:2px;height:32px;cursor:pointer}
.wave i{flex:1;background:var(--t2);opacity:.42;border-radius:2px;min-height:3px}
.wave i.on{background:var(--brand);opacity:1}
.voice .sp{font-size:12px;font-weight:750;color:var(--t2);width:34px}
.voice+.du{font-size:11.5px;color:var(--t2)}

/* Eingabe */
#replyBar{background:var(--panel);margin:0 6px;padding:8px 8px 0;border-radius:16px 16px 0 0;display:flex;gap:8px;align-items:center}
#replyBar .quote{flex:1;margin:0}
#inputBar{display:flex;align-items:flex-end;gap:6px;padding:6px 6px calc(7px + var(--safeB));background:transparent}
.ibox{flex:1;display:flex;align-items:flex-end;background:var(--panel);border-radius:25px;min-height:50px;padding:0 4px;box-shadow:0 1px 3px rgba(12,43,48,.16)}
.ibox textarea{flex:1;border:0;outline:0;background:none;resize:none;padding:14px 6px;max-height:140px;line-height:1.35}
.ibox .ib{width:42px;height:50px;color:var(--t2)}
.send{width:50px;height:50px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;flex:none;touch-action:none;box-shadow:0 2px 6px rgba(12,43,48,.25)}
.send:active{transform:scale(.94)}
#recBar{flex:1;display:flex;align-items:center;gap:10px;background:var(--panel);border-radius:25px;height:50px;padding:0 14px;box-shadow:0 1px 3px rgba(12,43,48,.16)}
#recBar .dot{width:10px;height:10px;border-radius:50%;background:var(--danger);animation:bl 1s infinite}
@keyframes bl{50%{opacity:.2}}
#recBar .hint{flex:1;color:var(--t2);font-size:14px;text-align:center;white-space:nowrap;overflow:hidden}
#lockHint{position:absolute;right:9px;bottom:calc(74px + var(--safeB));width:46px;padding:10px 0;border-radius:23px;background:var(--panel);box-shadow:0 2px 10px rgba(0,0,0,.22);display:grid;place-items:center;gap:4px;color:var(--t2)}
.nochat{flex:1;display:grid;place-items:center;color:var(--t2);text-align:center;padding:30px}
.nochat p{font-size:15px}

/* Blätter, Dialoge, Seiten */
.ov{position:fixed;inset:0;background:rgba(8,24,28,.5);z-index:50;display:flex;align-items:flex-end;justify-content:center;animation:fi .15s}
@keyframes fi{from{opacity:0}}
.sheet{background:var(--panel);width:100%;max-width:560px;border-radius:24px 24px 0 0;padding:10px 18px calc(18px + var(--safeB));max-height:92%;overflow-y:auto;animation:su .22s cubic-bezier(.2,.8,.3,1)}
.sheet .grab{width:38px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 12px}
@keyframes su{from{transform:translateY(40px)}}
@media (min-width:700px){.ov{align-items:center}.sheet{border-radius:24px}}
.sheet h2{margin:0 0 12px;font-size:20px;font-weight:700}
.sheet p{margin:8px 0;color:var(--t2);font-size:15px}
.full{position:fixed;inset:0;z-index:40;background:var(--bg);display:flex;flex-direction:column;animation:fi .15s}
.full .scroll{padding-bottom:calc(20px + var(--safeB))}
.btn{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:52px;padding:13px;border-radius:15px;background:var(--brand);color:#fff;font-weight:650;font-size:16.5px;margin-top:10px}
.btn:active{background:var(--brand2)}
.btn.sec{background:rgba(127,127,127,.13);color:var(--t)}
.btn.dan{background:transparent;color:var(--danger);border:1.5px solid var(--danger)}
.btn:disabled{opacity:.55}
.fld{display:block;margin:10px 0}
.fld span{display:block;font-size:13.5px;color:var(--t2);margin-bottom:5px}
.fld input,.fld select,.fld textarea{width:100%;padding:12px 14px;border:1.5px solid var(--line);border-radius:13px;background:var(--bg);outline:0}
.fld input:focus{border-color:var(--brand)}
.mi{display:flex;align-items:center;gap:15px;padding:13px 4px;border-bottom:1px solid var(--line);cursor:pointer;width:100%;text-align:left}
.mi:last-child{border-bottom:0}
.mi svg{color:var(--brand)}
.mi.dan,.mi.dan svg{color:var(--danger)}
.card{background:var(--panel);border-radius:18px;margin:12px;padding:6px 16px}
.card h3{font-size:14px;font-weight:700;color:var(--brand);margin:12px 0 4px}
.qrbox{background:#fff;border-radius:20px;padding:14px;width:min(76vw,290px);margin:10px auto;display:block;box-shadow:0 0 0 6px rgba(255,178,56,.25)}
.qrbox img,.qrbox canvas{width:100%;display:block;image-rendering:pixelated}
.safety{font:600 17px/1.75 ui-monospace,Menlo,Consolas,monospace;display:grid;grid-template-columns:repeat(4,1fr);gap:2px 10px;text-align:center;margin:10px 0}
.pill{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;padding:3px 10px;border-radius:10px;background:rgba(127,127,127,.15)}
.pill.ok{background:#d8f3e4;color:#0b5b45}.pill.warn{background:#ffefcf;color:#6b4a00}
@media (prefers-color-scheme:dark){.pill.ok{background:#0b3d30;color:#9fe1cb}.pill.warn{background:#3d2d0c;color:#fac775}}
#scanVid{width:100%;border-radius:18px;background:#000;aspect-ratio:1;object-fit:cover}
.scanWrap{position:relative;overflow:hidden;border-radius:18px}
.scanWrap:after{content:"";position:absolute;inset:17%;border:3px solid var(--amber);border-radius:20px;box-shadow:0 0 0 999px rgba(0,0,0,.18)}
.ctx{position:fixed;z-index:70;background:var(--panel);border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.3);min-width:220px;overflow:hidden;animation:fi .1s}
.ctx .em{display:flex;justify-content:space-around;padding:8px 6px;border-bottom:1px solid var(--line);font-size:24px}
.ctx .em button{width:40px;height:40px;border-radius:50%}
.ctx .em button.on{background:rgba(127,127,127,.25)}
.ctx .mi{padding:12px 15px;border:0}
.toast{position:fixed;left:50%;bottom:calc(92px + var(--safeB));transform:translateX(-50%);background:var(--night);color:#fff;padding:11px 17px;border-radius:13px;z-index:95;font-size:14.5px;max-width:90%;text-align:center;animation:fi .2s;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.chk{display:flex;align-items:center;gap:12px;padding:9px 2px;cursor:pointer}
.chk input{width:22px;height:22px;accent-color:var(--brand)}
.small{font-size:13px;color:var(--t2)}
code,.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all}
.attach{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:6px 0 4px}
.attach button{display:grid;justify-items:center;gap:8px;padding:8px 0;font-size:14px;color:var(--t)}
.attach button span{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;color:#fff}
.attach svg.i{width:27px;height:27px}

/* Startbildschirm */
.onb{position:fixed;inset:0;z-index:45;background:var(--night);color:#fff;display:flex;flex-direction:column;overflow-y:auto}
.onb .hero{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;text-align:center;padding:calc(var(--safeT) + 30px) 26px 50px;position:relative}
.onb .hero .signal{margin-top:auto}.onb .hero::after{content:"";margin-top:auto}
.signal{position:relative;width:178px;height:178px;display:grid;place-items:center}
.signal img{width:98px;height:98px;border-radius:26px;position:relative;z-index:2;box-shadow:0 14px 34px rgba(0,0,0,.42)}
.signal i{position:absolute;inset:0;border-radius:50%;border:2px solid var(--amber);opacity:0;animation:ring 3.6s cubic-bezier(.15,.55,.3,1) infinite}
.signal i:nth-child(2){animation-delay:1.2s}.signal i:nth-child(3){animation-delay:2.4s}
@keyframes ring{0%{transform:scale(.5);opacity:0}12%{opacity:.75}100%{transform:scale(1.65);opacity:0}}
@media (prefers-reduced-motion:reduce){.signal i{animation:none;opacity:.22}.signal i:nth-child(2){transform:scale(1.3)}.signal i:nth-child(3){transform:scale(1.6)}}
.onb h1.wm{font:700 36px/1.05 var(--wm);letter-spacing:.3px;margin:20px 0 10px}
.onb .promise{font-size:17.5px;line-height:1.4;color:rgba(255,255,255,.84);max-width:310px;margin:0}
.facts{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:9px;text-align:left}
.facts li{display:flex;align-items:center;gap:11px;font-size:15px;color:rgba(255,255,255,.78)}
.facts svg.i{width:20px;height:20px;color:var(--amber)}
.dial{position:absolute;left:0;right:0;bottom:12px;height:24px;pointer-events:none;
 background:repeating-linear-gradient(90deg,rgba(255,255,255,.14) 0 1px,transparent 1px 10px) left bottom/100% 9px no-repeat,
 repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 1.5px,transparent 1.5px 50px) left bottom/100% 17px no-repeat}
.dial::after{content:"";position:absolute;left:50%;bottom:0;width:2px;height:24px;margin-left:-1px;background:var(--amber);box-shadow:0 0 10px var(--amber);border-radius:1px}
.chip{display:inline-flex;align-items:center;gap:8px;background:rgba(255,178,56,.16);color:var(--amber);border:1px solid rgba(255,178,56,.4);padding:6px 13px;border-radius:20px;font-size:14px;font-weight:600;margin-top:18px}
.onb .deck{background:var(--panel);color:var(--t);border-radius:28px 28px 0 0;padding:24px 22px calc(22px + var(--safeB));box-shadow:0 -12px 34px rgba(0,0,0,.28)}
.deck h2{font-size:20px;font-weight:700;margin:0 0 4px}
.deck p{color:var(--t2);font-size:15px;margin:0 0 6px}
.deck .fld input{font-size:18px;padding:14px 16px;border-radius:15px}
.deck .links{text-align:center;margin-top:16px;font-size:14px;color:var(--t2)}
.deck .links a{color:var(--brand);font-weight:600;text-decoration:none;padding:6px}
.deck .key{width:46px;height:46px;border-radius:14px;background:var(--amber);color:var(--amberInk);display:grid;place-items:center;margin-bottom:12px}
.deck ol{margin:6px 0 0;padding:0;list-style:none;counter-reset:s;display:grid;gap:12px}
.deck ol li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;font-size:15.5px;line-height:1.4}
.deck ol li::before{content:counter(s);flex:none;width:28px;height:28px;border-radius:50%;background:var(--brand);color:#fff;font-weight:700;font-size:14px;display:grid;place-items:center}
.deck ol .alt{display:block;font-size:13.5px;color:var(--t2);margin-top:2px}
.howto{display:block;width:100%;max-width:360px;margin:4px auto 14px;color:var(--t)}
@media (min-width:700px){.onb .deck{width:440px;margin:0 auto 40px;border-radius:28px}}
@media (max-height:740px){.signal{width:140px;height:140px}.signal img{width:80px;height:80px;border-radius:21px}.onb h1.wm{font-size:30px;margin:14px 0 8px}.onb .hero{padding-bottom:40px}.facts{margin-top:16px}}

/* Kamera */
#cam{position:fixed;inset:0;z-index:80;background:#000;color:#fff;display:flex;flex-direction:column}
#cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#cam.mirror video{transform:scaleX(-1)}
#cam .ctop,#cam .cbot{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:calc(var(--safeT) + 10px) 14px 10px}
#cam .ctop{background:linear-gradient(rgba(0,0,0,.45),transparent)}
#cam .cmid{flex:1;position:relative;z-index:2;display:grid;place-items:center;padding:20px;text-align:center}
#cam .cbot{flex-direction:column;gap:12px;padding:16px 18px calc(18px + var(--safeB));background:linear-gradient(transparent,rgba(0,0,0,.55))}
.cbtn{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.35);color:#fff}
.cbtn.sq{border-radius:14px;border:2px solid rgba(255,255,255,.8);background:rgba(0,0,0,.25)}
.cbtn.on{background:var(--amber);color:var(--amberInk)}
.crow{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:420px}
.shutter{width:80px;height:80px;border-radius:50%;border:5px solid #fff;display:grid;place-items:center;touch-action:none}
.shutter span{width:62px;height:62px;border-radius:50%;background:#fff;transition:all .18s}
#cam.video .shutter span{background:var(--danger)}
#cam.rec .shutter span{width:30px;height:30px;border-radius:8px;background:var(--danger)}
#cam.rec .modes,#cam.rec .chint,#cam.rec [data-c=gal],#cam.rec [data-c=flip]{visibility:hidden}
.modes{display:flex;gap:6px}
.modes button{color:rgba(255,255,255,.75);font-weight:650;font-size:14.5px;padding:6px 14px;border-radius:16px}
.modes button.on{background:rgba(255,255,255,.22);color:#fff}
.chint{font-size:13.5px;color:rgba(255,255,255,.8)}
.ctime{background:var(--danger);color:#fff;font-weight:700;font-size:15px;padding:5px 12px;border-radius:14px;display:flex;gap:7px;align-items:center}
.ctime::before{content:"";width:8px;height:8px;border-radius:50%;background:#fff;animation:bl 1s infinite}
.flash{position:fixed;inset:0;background:#fff;z-index:90;animation:fl .3s forwards;pointer-events:none}
@keyframes fl{to{opacity:0}}

/* Senden-Vorschau und Bildbetrachter */
#sendv,#viewer{position:fixed;inset:0;z-index:85;background:#060d0f;color:#fff;display:flex;flex-direction:column}
.vbar{display:flex;align-items:center;gap:8px;padding:calc(var(--safeT) + 8px) 8px 8px}
.vbar .small{color:rgba(255,255,255,.65)}
.stage{flex:1;display:grid;place-items:center;overflow:hidden;padding:0 8px;min-height:0}
.stage img,.stage video{max-width:100%;max-height:100%;object-fit:contain;border-radius:6px}
.stage .doc{background:#16262a;border-radius:18px;padding:26px;text-align:center;max-width:300px}
.thumbs{display:flex;gap:7px;overflow-x:auto;padding:10px 12px 0}
.thumbs button{flex:none;width:54px;height:54px;border-radius:10px;overflow:hidden;border:2px solid transparent;background:#16262a}
.thumbs button{display:grid;place-items:center}
.thumbs button.on{border-color:var(--amber)}
.thumbs img{width:100%;height:100%;object-fit:cover}
.sendrow{display:flex;gap:8px;align-items:flex-end;padding:10px 10px calc(10px + var(--safeB))}
.sendrow input{flex:1;background:#16262a;border:0;outline:0;color:#fff;border-radius:24px;padding:14px 18px;font-size:16px}
.cap{padding:10px 16px calc(14px + var(--safeB));text-align:center;color:rgba(255,255,255,.9)}
</style>
</head>
<body>
<div id="app">
  <section class="pane" id="paneList">
    <header class="bar">
      <h1 class="wm"><i></i>Funkbox</h1>
      <button class="ib" id="btnScan" aria-label="QR-Code scannen"><svg class="i" viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/></svg></button>
      <button class="ib" id="btnMenu" aria-label="Einstellungen"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg></button>
    </header>
    <div id="netStatus" class="status hide"></div>
    <label class="search"><svg class="i" viewBox="0 0 24 24" style="width:20px;height:20px"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="Suchen" autocomplete="off"></label>
    <div class="scroll" id="chatList"></div>
    <button class="fab" id="btnNew" aria-label="Neu: Kontakt, QR-Code oder Gruppe"><svg class="i" viewBox="0 0 24 24" style="width:28px;height:28px"><path d="M12 5v14M5 12h14"/></svg></button>
  </section>
  <section class="pane" id="paneChat">
    <div class="nochat" id="noChat"><div><img src="?icon=192" alt="" style="width:84px;border-radius:22px;opacity:.85"><p>Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.</p></div></div>
    <header class="bar hide" id="chatBar">
      <button class="ib backBtn" id="btnBack" aria-label="Zurück"><svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="av s" id="chatAv"></div>
      <div class="chead" id="chatHead"><div class="nm" id="chatName"></div><div class="st" id="chatSub"></div></div>
      <button class="ib" id="btnChatMenu" aria-label="Chat-Menü"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg></button>
    </header>
    <div id="msgs" class="hide"></div>
    <div id="replyBar" class="hide"></div>
    <div id="inputBar" class="hide">
      <div class="ibox" id="ibox">
        <button class="ib" id="btnAttach" aria-label="Anhängen"><svg class="i" viewBox="0 0 24 24"><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l8-8"/></svg></button>
        <textarea id="txt" rows="1" placeholder="Nachricht"></textarea>
        <button class="ib" id="btnCam" aria-label="Kamera: Foto oder Video"><svg class="i" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button>
      </div>
      <div id="recBar" class="hide"><span class="dot"></span><span id="recTime">0:00</span><span class="hint" id="recHint">‹ Wischen zum Abbrechen</span><button class="ib hide" id="recCancel" aria-label="Verwerfen" style="color:var(--danger)"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>
      <button class="send" id="btnSend" aria-label="Senden oder Sprachnotiz"></button>
    </div>
    <div id="lockHint" class="hide"><svg class="i" viewBox="0 0 24 24" style="width:20px"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><svg class="i" viewBox="0 0 24 24" style="width:16px"><path d="m6 15 6-6 6 6"/></svg></div>
  </section>
</div>
<input type="file" id="filePick" multiple class="hide">
<input type="file" id="photoPick" accept="image/*,video/*" multiple class="hide">
<input type="file" id="importPick" accept=".funkbox,application/octet-stream" class="hide">
<script src="?js=l10n"></script>
<script src="?js=qr"></script>
<script src="?js=jsqr"></script>
<script src="?js=app"></script>
</body>
</html>

FBX_HTML_END; }
function funkbox_sw() { return <<<'FBX_SW_END'
/* Funkbox Service Worker: hält die App offline bereit. Server-Anfragen (?a=…) werden nie zwischengespeichert. */
const CACHE = 'funkbox-v3';
const BASE = new URL(self.location.href); BASE.search = '';
const P = BASE.pathname;
const SHELL = [P, P + '?js=app', P + '?js=qr', P + '?js=jsqr', P + '?manifest', P + '?icon=192', P + '?icon=512', P + '?icon=mask', P + '?icon=apple', P + '?icon=fav', P + '?font=u'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('a') || u.searchParams.has('sw')) return;
  const key = u.pathname + u.search;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; })
    .catch(() => caches.match(key).then(r => r || caches.match(P))));
});

self.addEventListener('notificationclick', e => {
  e.notification.close(); const chat = e.notification.data && e.notification.data.chat;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { c.focus(); if (chat) c.postMessage({ chat }); return; }
    return self.clients.openWindow(chat ? P + '?chat=' + encodeURIComponent(chat) : P);
  }));
});

/* Vorbereitet für Web-Push: Der Server schickt nur «es gibt Neues», ohne Inhalt. */
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Funkbox', { body: 'Neue Nachricht', icon: P + '?icon=192', badge: P + '?icon=192', tag: 'funkbox' }));
});

FBX_SW_END; }
function funkbox_manifest() { return <<<'FBX_MANIFEST_END'
{
  "name": "Funkbox – sicherer Messenger",
  "short_name": "Funkbox",
  "description": "Ende-zu-Ende-verschlüsselter Messenger auf deinem eigenen Server.",
  "lang": "de",
  "id": "./",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#0e7a68",
  "theme_color": "#0e7a68",
  "icons": [
    { "src": "?icon=192", "sizes": "192x192", "type": "image/png" },
    { "src": "?icon=512", "sizes": "512x512", "type": "image/png" },
    { "src": "?icon=mask", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}

FBX_MANIFEST_END; }
function funkbox_js_app() { return <<<'FBX_APP_END'
/* Funkbox – sicherer Messenger als Web-App (PWA). Gemeinfrei (The Unlicense).
   Alles wird auf dem Gerät verschlüsselt (ECDH P-256 + AES-GCM-256). Der Server (relais.php) sieht nur Datensalat. */
'use strict';
const APP_NAME = 'Funkbox', APP_VERSION = 4;
/* Eingebettet in David's APP: dort kommt die Einrichtung (Server, Name, Beitritt, Team) von der App */
const EMB = window.FUNKBOX_EMBED || null;
const DBNAME = EMB && EMB.db ? 'funkbox-' + EMB.db : 'funkbox';   /* in der App: eigener Speicher pro Person */
/* Sprache: in der App die Sprache der App, sonst die gespeicherte Wahl oder die Sprache des Handys */
const LANGS = ['de', 'en', 'fr', 'it', 'es', 'nl', 'fi', 'hr', 'tr', 'ru', 'ar', 'hi', 'ha', 'yo', 'ig', 'pl', 'tl', 'fa', 'zh'];
const LANG_NAMES = { de: 'Deutsch', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español', nl: 'Nederlands', fi: 'Suomi', hr: 'Hrvatski', tr: 'Türkçe', ru: 'Русский', ar: 'العربية', hi: 'हिन्दी', ha: 'Hausa', yo: 'Yorùbá', ig: 'Igbo', pl: 'Polski', tl: 'Filipino', fa: 'فارسی', zh: '中文（繁體）' };
const LANG = (() => {
  const ok = l => { l = String(l || '').toLowerCase(); l = /^fil/.test(l) ? 'tl' : l.slice(0, 2); return LANGS.includes(l) ? l : ''; };
  if (EMB && ok(EMB.lang)) return ok(EMB.lang);
  try { const s = ok(localStorage.getItem('funkbox-lang')); if (s) return s; } catch (e) { }
  for (const l of (navigator.languages || [navigator.language])) if (ok(l)) return ok(l);
  return 'en';
})();
const LOC = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH', es: 'es-ES', nl: 'nl-NL', fi: 'fi-FI', hr: 'hr-HR', tr: 'tr-TR', ru: 'ru-RU', ar: 'ar', hi: 'hi-IN', ha: 'ha-NG', yo: 'yo-NG', ig: 'ig-NG', pl: 'pl-PL', tl: 'fil-PH', fa: 'fa-IR-u-nu-latn', zh: 'zh-TW' }[LANG];
const L10N = (window.FUNKBOX_L10N || {})[LANG] || {};
/* T('Text {0}', wert): Text in der gewählten Sprache; Deutsch ist die Vorlage */
function T(s, ...a) { const t = (LANG !== 'de' && L10N[s]) || s; return a.length ? t.replace(/\{(\d)\}/g, (m, i) => a[i] != null ? a[i] : m) : t; }
document.documentElement.lang = LANG; if (LANG === 'ar' || LANG === 'fa') document.documentElement.dir = 'rtl';
const $ = s => document.querySelector(s);
const te = new TextEncoder(), td = new TextDecoder();
const S = { me: null, contacts: new Map(), byHint: new Map(), chats: new Map(), cur: null, reply: null, urls: new Map(), dl: new Set(), acks: new Map(), reads: new Map(), net: true, uploading: new Set() };

/* ---------- Hilfen ---------- */
const b64u = {
  enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
};
const b64 = { enc: u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }, dec: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const rid = (n = 18) => b64u.enc(rnd(n));
const hex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
const fpHex = async str => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(str))));
function cat(...a) { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }
function cmp(a, b) { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmtSize = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const fmtDur = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtTime = ts => new Date(ts).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
function fmtDay(ts) {
  const d = new Date(ts), n = new Date(); const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  if (ts >= t0) return T('Heute'); if (ts >= t0 - 864e5) return T('Gestern');
  if (ts >= t0 - 6 * 864e5) return d.toLocaleDateString(LOC, { weekday: 'long' });
  return d.toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtListTime(ts) { const d = fmtDay(ts); return d === T('Heute') ? fmtTime(ts) : d === T('Gestern') ? d : new Date(ts).toLocaleDateString(LOC, { day: '2-digit', month: '2-digit', year: '2-digit' }); }
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const COLORS = ['#0e7a68', '#7f77dd', '#d85a30', '#d4537e', '#378add', '#639922', '#ba7517', '#5e5e5e', '#993556', '#185fa5'];
function avatar(id, name, cls = '') { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const ini = String(name || '?').trim().split(/\s+/).map(w => (w.match(/[\p{L}\p{N}]/u) || [''])[0]).filter(Boolean).slice(0, 2).join('').toUpperCase(); return `<div class="av ${cls}" style="background:${COLORS[h % COLORS.length]}">${esc(ini || '?')}</div>`; }
function linkify(s) { return esc(s).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)"']/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`); }
function toast(t, ms = 2600) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms); }

const IC = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', dcheck: '<path d="M1.5 12.5 6 17l9.5-9.5M10.5 16l1 1L21 7.5"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>',
  send: '<path d="M4 12 20 4l-5 16-3.5-7z"/><path d="M11.5 13 20 4"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2M20 14v6h-4M14 18v2"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  group: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', reply: '<path d="M10 9 5 14l5 5"/><path d="M5 14h9a6 6 0 0 0 6-6V5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v8"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  play: '<path d="M7 4.5v15l13-7.5z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 18l-6-6 6-6"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>', server: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', plus: '<path d="M12 5v14M5 12h14"/>', out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>', file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
  flip: '<path d="M4 10a8 8 0 0 1 14.5-3.5L20 8M20 14a8 8 0 0 1-14.5 3.5L4 16"/><path d="M20 4v4h-4M4 20v-4h4"/>', bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M6 20h12"/>', nophone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M3 3l18 18"/>', invite: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/>'
};
const ico = (n, extra = '') => `<svg class="i" viewBox="0 0 24 24" ${extra}>${IC[n]}</svg>`;

/* ---------- Speicher (IndexedDB) ---------- */
const DB = {
  db: null,
  open() { return new Promise((res, rej) => { const r = indexedDB.open(DBNAME, 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('contacts', { keyPath: 'id' }); d.createObjectStore('chats', { keyPath: 'id' }); const m = d.createObjectStore('msgs', { keyPath: 'id' }); m.createIndex('chat', ['chat', 'ts']); d.createObjectStore('files'); d.createObjectStore('out', { keyPath: 'id' }); }; r.onsuccess = () => { this.db = r.result; res(); }; r.onerror = () => rej(r.error); }); },
  tx(st, mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction(st, mode); const s = t.objectStore(st); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
  get(st, k) { return this.tx(st, 'readonly', s => s.get(k)); },
  put(st, v, k) { return this.tx(st, 'readwrite', s => k === undefined ? s.put(v) : s.put(v, k)); },
  del(st, k) { return this.tx(st, 'readwrite', s => s.delete(k)); },
  all(st) { return this.tx(st, 'readonly', s => s.getAll()); },
  keys(st) { return this.tx(st, 'readonly', s => s.getAllKeys()); },
  clear(st) { return this.tx(st, 'readwrite', s => s.clear()); },
  byChat(chat) { return this.tx('msgs', 'readonly', s => s.index('chat').getAll(IDBKeyRange.bound([chat, 0], [chat, Infinity]))); }
};
const saveMe = () => DB.put('kv', S.me, 'me');

/* ---------- Kryptografie ---------- */
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const AD = te.encode('funkbox1');
async function importPub(b) { return crypto.subtle.importKey('raw', typeof b === 'string' ? b64u.dec(b) : b, EC, true, []); }
async function hkdf(bits, salt, info, len) { const k = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, k, len * 8)); }
async function pairKeys(theirPub) {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPub(theirPub) }, S.me.priv, 256);
  const a = b64u.dec(S.me.pub), b = b64u.dec(theirPub); const [x, y] = cmp(a, b) < 0 ? [a, b] : [b, a];
  const out = await hkdf(bits, cat(x, y), 'funkbox-paar-v1', 40);
  return { key: await crypto.subtle.importKey('raw', out.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), hint: b64u.enc(out.slice(32, 40)) };
}
async function safetyNumber(theirPub) {
  const a = b64u.dec(S.me.pub), b = b64u.dec(theirPub); const [x, y] = cmp(a, b) < 0 ? [a, b] : [b, a];
  const h = new Uint8Array(await crypto.subtle.digest('SHA-512', cat(te.encode('funkbox-sicherheitsnummer'), x, y)));
  const g = []; for (let i = 0; i < 12; i++) g.push(String(((h[i * 3] << 16) | (h[i * 3 + 1] << 8) | h[i * 3 + 2]) % 100000).padStart(5, '0')); return g;
}
function pad(u8) { const L = u8.length + 1; let B = 256; while (B < L) B = B < 65536 ? B * 4 : B + 65536; const o = new Uint8Array(B); o.set(u8); o[u8.length] = 0x80; return o; }
function unpad(u8) { let i = u8.length - 1; while (i >= 0 && u8[i] === 0) i--; if (i < 0 || u8[i] !== 0x80) throw new Error('pad'); return u8.subarray(0, i); }
async function seal(c, obj) {
  const iv = rnd(12); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AD }, c.key, pad(te.encode(JSON.stringify(obj)))));
  return cat([1], b64u.dec(c.hint), iv, ct);
}
async function sealHello(card, obj) {   /* an jemanden, der mich noch nicht kennt: Einweg-Schlüssel + sein öffentlicher Schlüssel */
  const eph = await crypto.subtle.generateKey(EC, false, ['deriveBits']); const ep = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const theirs = b64u.dec(card.p); const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPub(theirs) }, eph.privateKey, 256);
  const k = await crypto.subtle.importKey('raw', await hkdf(bits, cat(ep, theirs), 'funkbox-hallo-v1', 32), 'AES-GCM', false, ['encrypt']);
  const iv = rnd(12); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AD }, k, pad(te.encode(JSON.stringify(obj)))));
  return cat([2], ep, iv, ct);
}
async function openPkt(p) {
  if (p[0] === 1) {
    const c = S.byHint.get(b64u.enc(p.subarray(1, 9))); if (!c) throw new Error('unknown sender');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(9, 21), additionalData: AD }, c.key, p.subarray(21));
    return { c, o: JSON.parse(td.decode(unpad(new Uint8Array(pt)))) };
  }
  if (p[0] === 2) {
    const ep = p.subarray(1, 66), mine = b64u.dec(S.me.pub);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPub(ep) }, S.me.priv, 256);
    const k = await crypto.subtle.importKey('raw', await hkdf(bits, cat(ep, mine), 'funkbox-hallo-v1', 32), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(66, 78), additionalData: AD }, k, p.subarray(78));
    return { hello: true, o: JSON.parse(td.decode(unpad(new Uint8Array(pt)))) };
  }
  throw new Error('packet type');
}

/* ---------- Server ---------- */
async function api(a, { q = '', method = 'GET', h = {}, body, server, raw = false } = {}) {
  const url = (server || S.me.server) + (String(server || S.me.server).includes('?') ? '&' : '?') + 'a=' + a + q;
  const r = await fetch(url, { method, headers: h, body, cache: 'no-store', credentials: 'omit' });
  if (raw && r.ok) return new Uint8Array(await r.arrayBuffer());
  let j = {}; try { j = await r.json(); } catch (e) { if (r.ok) throw new Error(T('Antwort des Servers unlesbar (läuft PHP?)')); }
  if (!r.ok) { const e = new Error(j.fehler ? T(j.fehler) : T('Fehler {0}', r.status)); e.code = j.code; e.status = r.status; throw e; }
  return j;
}
const own = () => ({ 'X-Box': S.me.box, 'X-Key': S.me.rk });
async function register(server, join) {
  const box = rid(18), rk = rid(32), wk = rid(32);
  await api('reg', { method: 'POST', server, h: { 'X-Join': join, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: box, rh: await fpHex(rk), wh: await fpHex(wk) }) });
  return { box, rk, wk };
}
/* In David's APP: Kennt der Server das Postfach nicht mehr (Server neu aufgesetzt), dasselbe Postfach mit denselben Schlüsseln neu anmelden */
async function reRegister() {
  if (S.rereg || !EMB || !EMB.join || !S.me) return; S.rereg = true;
  try { await api('reg', { method: 'POST', server: S.me.server, h: { 'X-Join': EMB.join, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: S.me.box, rh: await fpHex(S.me.rk), wh: await fpHex(S.me.wk) }) }); S.me.lastSeq = 0; await saveMe(); } catch (e) { setTimeout(() => { S.rereg = false; }, 30000); }
}
function setNet(ok, err) {
  if (!ok && err && err.status === 403 && EMB) reRegister();
  S.net = ok; const el = $('#netStatus'); if (!el) return;
  if (ok) { el.classList.add('hide'); return; }
  el.textContent = err && err.status === 403 ? T('Der Server kennt dieses Postfach nicht (mehr).') : T('Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.');
  el.classList.remove('hide');
}

/* ---------- Kontakte und Karten ---------- */
const myCard = (withJoin) => { const c = { n: S.me.name, b: S.me.box, w: S.me.wk, p: S.me.pub, s: S.me.server }; if (withJoin && S.me.join) c.j = S.me.join; return c; };
const cardOf = c => ({ n: c.name, b: c.id, w: c.w, p: c.p, s: c.s });
const cName = id => id === 'me' || id === S.me.box ? T('Du') : (S.contacts.get(id) ? (S.contacts.get(id).alias || S.contacts.get(id).name) : T('Unbekannt'));
function inviteUrl() { const u = new URL(EMB ? pageUrl(S.me.server) : location.href); u.hash = 'i=' + b64u.enc(te.encode(JSON.stringify(myCard(true)))); u.search = ''; return u.toString(); }
function parseInvite(text) {
  const t = String(text || '').trim(); const i = t.indexOf('#i='); const raw = i >= 0 ? t.slice(i + 3) : t;
  try { const c = JSON.parse(td.decode(b64u.dec(raw))); if (c && typeof c.b === 'string' && typeof c.w === 'string' && typeof c.p === 'string' && /^https:\/\/|^http:\/\/(localhost|127\.)/.test(c.s || '')) return c; } catch (e) { }
  return null;
}
async function addContact(card, opt = {}) {
  let c = S.contacts.get(card.b);
  if (c && c.p !== card.p) { c.keyChanged = true; c.verified = false; }
  const pk = await pairKeys(card.p);
  if (c) S.byHint.delete(c.hint);
  c = Object.assign(c || { added: Date.now(), verified: false }, { id: card.b, name: String(card.n || T('Unbekannt')).slice(0, 40), w: card.w, p: card.p, s: card.s, key: pk.key, hint: pk.hint });
  if (opt.verified) { c.verified = true; c.keyChanged = false; }
  if (opt.via && !c.via) c.via = opt.via;
  if (opt.direct) c.via = null;
  S.contacts.set(c.id, c); S.byHint.set(c.hint, c); await DB.put('contacts', c);
  if (!opt.noChat) await ensureChat('c:' + c.id);
  return c;
}
async function ensureChat(id, init = {}) {
  let ch = S.chats.get(id);
  if (!ch) { ch = Object.assign({ id, type: id[0], last: null, unread: 0, exp: 0, pinned: false, created: Date.now() }, init); S.chats.set(id, ch); await DB.put('chats', ch); }
  return ch;
}
const saveChat = ch => DB.put('chats', ch);
function chatTitle(ch) { if (ch.type === 'g') return ch.name || T('Gruppe'); const c = S.contacts.get(ch.id.slice(2)); return c ? (c.alias || c.name) : T('Unbekannt'); }
function recipients(ch) {
  if (ch.type === 'c') { const c = S.contacts.get(ch.id.slice(2)); return c ? [c] : []; }
  return (ch.members || []).filter(b => b !== S.me.box).map(b => S.contacts.get(b)).filter(Boolean);
}

/* ---------- Senden ---------- */
let outBusy = false;
async function queue(c, obj, msgId) { const pkt = c.known === false ? await sealHello(cardOf(c), obj) : await seal(c, obj); await DB.put('out', { id: rid(9), to: c.id, pkt, msg: msgId || null, at: Date.now() + Math.random() }); }
async function sendObj(cs, obj, msgId) { for (const c of cs) await queue(c, obj, msgId); kickOut(); }
async function kickOut() {
  if (outBusy || !S.me) return; outBusy = true;
  try {
    const items = (await DB.all('out')).sort((a, b) => a.at - b.at);
    for (const it of items) {
      const c = S.contacts.get(it.to); if (!c) { await DB.del('out', it.id); continue; }
      try { await api('put', { method: 'POST', server: c.s, h: { 'X-Box': c.id, 'X-Write': c.w }, body: it.pkt }); setNet(true); }
      catch (e) {
        if (e.status === 403 || e.status === 413 || e.status === 400) { await DB.del('out', it.id); if (it.msg) await msgFailed(it.msg, e); continue; }
        setNet(false, e); break;
      }
      await DB.del('out', it.id); if (it.msg) await msgSent(it.msg);
    }
  } finally { outBusy = false; }
}
async function msgSent(id) { const m = await DB.get('msgs', id); if (!m) return; m.pend = Math.max(0, (m.pend || 1) - 1); if (m.pend === 0 && m.st < 1) m.st = 1; await DB.put('msgs', m); updMsg(m); }
async function msgFailed(id, e) { const m = await DB.get('msgs', id); if (!m) return; m.fail = e.message; await DB.put('msgs', m); updMsg(m); toast(T('Nicht zustellbar: {0}', e.message)); }

async function newMsg(ch, payload, local = {}) {
  const id = rid(12), ts = Date.now(); const rc = recipients(ch);
  const m = Object.assign({ id, chat: ch.id, ts, from: 'me', x: payload.x || '', r: payload.r || null, f: payload.f || null, v: payload.v || null, st: rc.length ? 0 : 1, pend: rc.length, n: rc.length, dl: [], rd: [], re: {}, exp: ch.exp ? ts + ch.exp * 1000 : 0 }, local);
  await DB.put('msgs', m); await touchChat(ch, m); return m;
}
function wire(m, ch) { const o = { t: 'm', id: m.id, ts: m.ts }; if (m.x) o.x = m.x; if (m.r) o.r = m.r; if (m.f) o.f = m.f.map((f, i) => ({ b: f.b, k: f.k, s: f.s, mt: f.mt, n: f.n, w: f.w, h: f.h, d: f.d, th: i < 4 ? f.th : undefined, sv: f.sv })); if (m.v) { const v = m.v; o.v = { b: v.b, k: v.k, s: v.s, mt: v.mt, d: v.d, w: v.w, sv: v.sv }; } if (ch.type === 'g') o.g = ch.id.slice(2); if (ch.exp) o.e = ch.exp; return o; }
async function sendText(ch, x) {
  const r = S.reply ? { id: S.reply.id, x: S.reply.x, a: S.reply.from === 'me' ? S.me.box : S.reply.from } : null; setReply(null);
  const m = await newMsg(ch, { x, r }); renderMsgs(true); renderList();
  await sendObj(recipients(ch), wire(m, ch), m.id);
}
async function touchChat(ch, m) { ch.last = { x: preview(m), ts: m.ts, from: m.from }; ch.lastTs = m.ts; if (ch.hidden) ch.hidden = false; await saveChat(ch); }
function preview(m) {
  if (m.del) return T('Nachricht gelöscht'); if (m.sys) return m.x;
  if (m.v) return '🎤 ' + T('Sprachnotiz') + ' ' + fmtDur(m.v.d || 0);
  if (m.f && m.f.length) {
    const n = m.f.length, vids = m.f.filter(f => /^video\//.test(f.mt)).length, imgs = m.f.filter(f => /^image\//.test(f.mt)).length;
    const label = vids === n ? '🎬 ' + (n > 1 ? T('{0} Videos', n) : T('Video') + (m.f[0].d ? ' ' + fmtDur(m.f[0].d) : '')) : imgs === n ? '📷 ' + (n > 1 ? T('{0} Fotos', n) : T('Foto')) : vids + imgs === n ? '📷 ' + T('{0} Fotos und Videos', n) : '📄 ' + m.f[0].n;
    return label + (m.x ? ': ' + m.x : '');
  }
  return m.x;
}

/* ---------- Dateien: verschlüsselt hoch- und herunterladen ---------- */
const CH = 1 << 20;
async function upload(blob, f, dl, onp) {
  const k = await crypto.subtle.importKey('raw', b64u.dec(f.k), 'AES-GCM', false, ['encrypt']); const n = Math.max(1, Math.ceil(blob.size / CH));
  for (let i = 0; i < n; i++) {
    const pt = new Uint8Array(await blob.slice(i * CH, (i + 1) * CH).arrayBuffer()); const iv = rnd(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(f.b + ':' + i + ':' + n) }, k, pt));
    try { await api('bput', { method: 'POST', q: `&id=${f.b}&i=${i}&n=${n}&dl=${Math.max(1, dl)}`, h: own(), body: cat(iv, ct) }); }
    catch (e) { if (e.status === 409) return; throw e; }
    if (onp) onp((i + 1) / n);
  }
}
async function download(f) {
  const data = await api('bget', { q: '&id=' + f.b, server: f.sv, raw: true });
  const k = await crypto.subtle.importKey('raw', b64u.dec(f.k), 'AES-GCM', false, ['decrypt']); const n = Math.max(1, Math.ceil(f.s / CH)); const parts = []; let p = 0;
  for (let i = 0; i < n; i++) { const len = Math.min(CH, f.s - i * CH) + 28; const iv = data.subarray(p, p + 12); parts.push(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: te.encode(f.b + ':' + i + ':' + n) }, k, data.subarray(p + 12, p + len)))); p += len; }
  return new Blob(parts, { type: f.mt || 'application/octet-stream' });
}
async function fileUrl(id) { if (S.urls.has(id)) return S.urls.get(id); const b = await DB.get('files', id); if (!b) return null; const u = URL.createObjectURL(b); S.urls.set(id, u); return u; }
const dlRunning = {};
function fetchFile(m, f) {   /* läuft der Download schon, warten alle auf denselben */
  if (!dlRunning[f.b]) dlRunning[f.b] = fetchFile2(m, f).finally(() => { delete dlRunning[f.b]; });
  return dlRunning[f.b];
}
async function fetchFile2(m, f) {
  if (await DB.get('files', f.b)) return; S.dl.add(f.b); updMsg(m);
  try { const blob = await download(f); await DB.put('files', blob, f.b); api('bdone', { method: 'POST', q: '&id=' + f.b, server: f.sv }).catch(() => { }); }
  catch (e) { f.err = e.status === 404 ? T('nicht mehr auf dem Server') : T('Laden fehlgeschlagen'); const mm = await DB.get('msgs', m.id); if (mm) { (mm.f || []).concat(mm.v ? [mm.v] : []).forEach(x => { if (x.b === f.b) x.err = f.err; }); await DB.put('msgs', mm); } }
  finally { S.dl.delete(f.b); const mm = await DB.get('msgs', m.id); if (mm) updMsg(mm); }
}
async function thumb(blob) {
  try {
    const bm = await createImageBitmap(blob, { imageOrientation: 'from-image' }); const sc = Math.min(1, 320 / Math.max(bm.width, bm.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * sc); cv.height = Math.round(bm.height * sc); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
    return { th: cv.toDataURL('image/jpeg', 0.6), w: bm.width, h: bm.height };
  } catch (e) { return {}; }
}
/* Vorschaubild und Länge eines Videos (erstes Bild) */
function thumbVideo(blob) {
  return new Promise(res => {
    const v = document.createElement('video'), u = URL.createObjectURL(blob); let done = false;
    const fin = o => { if (done) return; done = true; try { v.pause(); } catch (e) { } v.removeAttribute('src'); try { v.load(); } catch (e) { } URL.revokeObjectURL(u); res(o); };
    const draw = () => {
      try {
        if (!v.videoWidth) return;
        const sc = Math.min(1, 320 / Math.max(v.videoWidth, v.videoHeight)); const cv = document.createElement('canvas');
        cv.width = Math.round(v.videoWidth * sc); cv.height = Math.round(v.videoHeight * sc); cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
        fin({ th: cv.toDataURL('image/jpeg', 0.62), w: v.videoWidth, h: v.videoHeight, d: isFinite(v.duration) ? Math.round(v.duration * 1000) : 0 });
      } catch (e) { fin({}); }
    };
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    v.onloadeddata = () => { if (isFinite(v.duration) && v.duration > 0.6) v.currentTime = 0.3; else draw(); };
    v.onseeked = draw; v.onerror = () => fin({}); setTimeout(() => fin({}), 6000);
    v.src = u; const p = v.play(); if (p && p.then) p.then(() => v.pause()).catch(() => { });
  });
}
/* Standort (GPS) aus JPEG-Fotos entfernen, ohne das Bild neu zu rechnen: volle Qualität bleibt */
function stripGps(u8) {
  try {
    if (u8[0] !== 0xFF || u8[1] !== 0xD8) return u8; const o = u8.slice(); let p = 2;
    while (p + 4 < o.length && o[p] === 0xFF) {
      const mk = o[p + 1], len = (o[p + 2] << 8) | o[p + 3]; if (mk === 0xDA) break;
      if (mk === 0xE1 && o[p + 4] === 0x45 && o[p + 5] === 0x78 && o[p + 6] === 0x69 && o[p + 7] === 0x66) {
        const t = p + 10, le = o[t] === 0x49; const r16 = i => le ? o[i] | (o[i + 1] << 8) : (o[i] << 8) | o[i + 1]; const r32 = i => (le ? (o[i] | (o[i + 1] << 8) | (o[i + 2] << 16) | (o[i + 3] << 24)) : ((o[i] << 24) | (o[i + 1] << 16) | (o[i + 2] << 8) | o[i + 3])) >>> 0;
        const ifd0 = t + r32(t + 4), cnt = r16(ifd0); const sz = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
        for (let e = 0; e < cnt; e++) {
          const en = ifd0 + 2 + e * 12; if (r16(en) !== 0x8825) continue;
          const g = t + r32(en + 8), gc = r16(g);
          for (let k = 0; k < gc; k++) { const ge = g + 2 + k * 12, ty = r16(ge + 2), n = r32(ge + 4), size = (sz[ty] || 1) * n; if (size > 4) { const off = t + r32(ge + 8); if (off + size <= p + 2 + len) o.fill(0, off, off + size); } o.fill(0, ge, ge + 12); }
          o[g] = 0; o[g + 1] = 0;
        }
      }
      p += 2 + len;
    }
    return o;
  } catch (e) { return u8; }
}
async function sendFiles(ch, files, caption) {
  const fs = [];
  for (const file of files) {
    let blob = file;
    if (S.me.noGps !== false && /jpe?g/i.test(file.type)) blob = new Blob([stripGps(new Uint8Array(await file.arrayBuffer()))], { type: file.type });
    const f = { b: rid(18), k: b64u.enc(rnd(32)), s: blob.size, mt: file.type || 'application/octet-stream', n: file.name || T('Datei'), sv: S.me.server };
    if (/^image\//.test(f.mt)) Object.assign(f, await thumb(blob));
    else if (/^video\//.test(f.mt)) { Object.assign(f, await thumbVideo(blob)); if (file._dur && !f.d) f.d = file._dur; }
    await DB.put('files', blob, f.b); fs.push(f);
  }
  const m = await newMsg(ch, { x: caption || '', f: fs }, { up: true }); renderMsgs(true); renderList(); doUpload(m.id);
}
async function sendVoice(ch, blob, d, w) {
  const v = { b: rid(18), k: b64u.enc(rnd(32)), s: blob.size, mt: blob.type || 'audio/mp4', d, w, sv: S.me.server };
  await DB.put('files', blob, v.b); const m = await newMsg(ch, { v }, { up: true }); renderMsgs(true); renderList(); doUpload(m.id);
}
async function doUpload(id) {
  if (S.uploading.has(id)) return; S.uploading.add(id);
  try {
    const m = await DB.get('msgs', id); if (!m || !m.up) return; const ch = S.chats.get(m.chat); const dl = recipients(ch).length;
    for (const f of (m.f || []).concat(m.v ? [m.v] : [])) { if (f.ok) continue; const blob = await DB.get('files', f.b); if (!blob) continue; await upload(blob, f, dl, p => { S.prog = S.prog || {}; S.prog[f.b] = p; updMsg(m); }); f.ok = 1; await DB.put('msgs', m); }
    m.up = false; await DB.put('msgs', m); await sendObj(recipients(ch), wire(m, ch), m.id);
    S.pendingUp.delete(id);
  } catch (e) { S.pendingUp.add(id); setNet(false, e); } finally { S.uploading.delete(id); }
}

/* ---------- Empfangen ---------- */
let polling = false;
async function poll() {
  if (!S.me || polling) return; polling = true;
  try {
    const j = await api('poll', { q: '&nach=' + (S.me.lastSeq || 0), h: own() }); setNet(true);
    if (j.n < (S.me.lastSeq || 0)) { S.me.lastSeq = 0; await saveMe(); }
    const done = [];
    for (const it of j.m) { try { await handle(b64u.dec(it.d)); } catch (e) { console.warn('Paket nicht lesbar', e); } done.push(it.s); if (it.s > (S.me.lastSeq || 0)) S.me.lastSeq = it.s; }
    if (done.length) { await saveMe(); await api('del', { method: 'POST', h: Object.assign(own(), { 'Content-Type': 'application/json' }), body: JSON.stringify(done) }); renderList(); if (S.cur) renderMsgs(); }
    await flushReceipts();
    if (j.m.length >= 100) setTimeout(poll, 50);
  } catch (e) { setNet(false, e); } finally { polling = false; }
  kickOut(); for (const id of [...(S.pendingUp || [])]) doUpload(id);
}
async function handle(p) {
  const r = await openPkt(p);
  if (r.hello) return onHello(r.o);
  const c = r.c, o = r.o; if (c.known === false) { c.known = true; await DB.put('contacts', c); }
  switch (o.t) {
    case 'm': return onMsg(c, o);
    case 'ack': return onAck(c, o.ids, 2);
    case 'rd': return onAck(c, o.ids, 3);
    case 're': return onReact(c, o);
    case 'del': return onDelete(c, o);
    case 'gi': return onGroup(c, o.g);
    case 'gl': return onLeave(c, o.g);
    case 'set': return onSetExp(c, o);
    case 'card': c.name = String(o.n || c.name).slice(0, 40); await DB.put('contacts', c); return;
  }
}
async function onHello(o) {
  const card = o.c; if (!card || !card.b || !card.p || card.b === S.me.box) return;
  const had = S.contacts.get(card.b);
  const team = o.team && teamCard(card.b); const tv = team && team.p === card.p;   /* Teamkollege aus der App: Karte kommt verschlüsselt über den Abgleich */
  const c = await addContact(card, { direct: true, verified: tv, noChat: false });
  if (tv) { c.team = true; await DB.put('contacts', c); const ch = S.chats.get('c:' + c.id); if (ch && !ch.team) { ch.team = true; await saveChat(ch); } renderList(); return; }
  if (!had) await sysMsg(S.chats.get('c:' + c.id), T('{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.', c.name));
  else if (c.keyChanged) await sysMsg(S.chats.get('c:' + c.id), T('Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!', c.name));
  renderList();
}
async function sysMsg(ch, x) { if (!ch) return; const m = { id: rid(12), chat: ch.id, ts: Date.now(), from: 'sys', sys: true, x }; await DB.put('msgs', m); await touchChat(ch, m); if (S.cur === ch.id) renderMsgs(true); }
async function onMsg(c, o) {
  if (!o.id || typeof o.id !== 'string') return;
  const chatId = o.g ? 'g:' + o.g : 'c:' + c.id;
  let ch = S.chats.get(chatId);
  if (o.g && (!ch || !(ch.members || []).includes(c.id))) return;
  if (!ch) ch = await ensureChat(chatId);
  addReceipt(S.acks, c.id, o.id);
  if (await DB.get('msgs', o.id)) return;
  const m = { id: o.id, chat: chatId, ts: Math.min(Number(o.ts) || Date.now(), Date.now() + 60000), rcv: Date.now(), from: c.id, x: String(o.x || '').slice(0, 65000), r: o.r || null, f: Array.isArray(o.f) ? o.f.slice(0, 30) : null, v: o.v || null, re: {}, exp: o.e ? Date.now() + o.e * 1000 : 0 };
  if (o.e && ch.exp !== o.e) { ch.exp = o.e; }
  await DB.put('msgs', m); await touchChat(ch, m);
  const vis = S.cur === chatId && !document.hidden && !(EMB && EMB.hidden && EMB.hidden());
  if (vis) { if (S.me.receipts !== false) addReceipt(S.reads, c.id, m.id); m.seen = 1; await DB.put('msgs', m); } else { ch.unread = (ch.unread || 0) + 1; await saveChat(ch); notify(ch, c, m); }
  for (const f of (m.f || []).concat(m.v ? [m.v] : [])) if ((f.s <= 40 * 1048576 && (/^(image|audio)\//.test(f.mt) || m.v)) || (/^video\//.test(f.mt) && f.s <= 25 * 1048576)) fetchFile(m, f);
  badge();
}
function addReceipt(map, to, id) { if (!map.has(to)) map.set(to, []); map.get(to).push(id); }
async function flushReceipts() {
  for (const [map, t] of [[S.acks, 'ack'], [S.reads, 'rd']]) {
    for (const [to, ids] of map) { const c = S.contacts.get(to); map.delete(to); if (c && ids.length) await sendObj([c], { t, ids: ids.slice(0, 500) }); }
  }
}
async function onAck(c, ids, lvl) {
  for (const id of (ids || []).slice(0, 500)) {
    const m = await DB.get('msgs', id); if (!m || m.from !== 'me') continue;
    if (!m.dl.includes(c.id)) m.dl.push(c.id); if (lvl === 3 && !m.rd.includes(c.id)) m.rd.push(c.id);
    const n = m.n || 1; m.st = Math.max(m.st, m.rd.length >= n ? 3 : m.dl.length >= n ? 2 : 1); await DB.put('msgs', m); updMsg(m);
  }
}
async function onReact(c, o) { const m = await DB.get('msgs', o.id); if (!m) return; if (o.e) m.re[c.id] = String(o.e).slice(0, 8); else delete m.re[c.id]; await DB.put('msgs', m); updMsg(m); }
async function onDelete(c, o) { const m = await DB.get('msgs', o.id); if (!m || m.from !== c.id) return; await wipeMsg(m, true); }
async function wipeMsg(m, forAll) {
  for (const f of (m.f || []).concat(m.v ? [m.v] : [])) { await DB.del('files', f.b); const u = S.urls.get(f.b); if (u) { URL.revokeObjectURL(u); S.urls.delete(f.b); } }
  if (forAll) { Object.assign(m, { del: true, x: '', f: null, v: null, r: null, re: {} }); await DB.put('msgs', m); updMsg(m); } else { await DB.del('msgs', m.id); if (S.cur === m.chat) renderMsgs(); }
}
async function onSetExp(c, o) {
  const ch = S.chats.get(o.g ? 'g:' + o.g : 'c:' + c.id); if (!ch) return; ch.exp = Math.max(0, Number(o.e) || 0); await saveChat(ch);
  await sysMsg(ch, ch.exp ? T('{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).', c.alias || c.name, expName(ch.exp)) : T('{0} hat selbstlöschende Nachrichten ausgeschaltet.', c.alias || c.name)); renderList();
}
const EXP = [[0, 'Aus'], [3600, '1 Stunde'], [86400, '24 Stunden'], [604800, '7 Tage'], [7776000, '90 Tage']];
const expName = e => { const x = EXP.find(x => x[0] === e); return x ? T(x[1]) : T('{0} Std.', Math.round(e / 3600)); };

/* ---------- Gruppen ---------- */
async function onGroup(c, g) {
  if (!g || !g.id || !Array.isArray(g.m)) return;
  const id = 'g:' + g.id; let ch = S.chats.get(id);
  if (ch && ch.admin && ch.admin !== c.id) return;          /* nur der Gruppen-Admin darf ändern */
  if (!ch && g.a !== c.id) return;
  for (const card of g.m.slice(0, 256)) if (card.b !== S.me.box && card.p && !S.contacts.has(card.b)) await addContact(card, { via: g.id, noChat: true });
  const members = g.m.map(x => x.b); const isNew = !ch;
  ch = await ensureChat(id, { type: 'g' }); const before = ch.members || [];
  Object.assign(ch, { name: String(g.n || T('Gruppe')).slice(0, 60), admin: g.a, members, left: !members.includes(S.me.box) }); await saveChat(ch);
  if (isNew) await sysMsg(ch, T('{0} hat die Gruppe «{1}» erstellt.', c.alias || c.name, ch.name));
  else {
    const add = members.filter(b => !before.includes(b)), rem = before.filter(b => !members.includes(b));
    if (add.length) await sysMsg(ch, T('{0} hat {1} hinzugefügt.', c.alias || c.name, add.map(cName).join(', ')));
    if (rem.length) await sysMsg(ch, rem.includes(S.me.box) ? T('Du wurdest aus der Gruppe entfernt.') : T('{0} hat {1} entfernt.', c.alias || c.name, rem.map(cName).join(', ')));
  }
  renderList(); if (S.cur === id) openChat(id);
}
async function onLeave(c, gid) {
  const ch = S.chats.get('g:' + gid); if (!ch || !(ch.members || []).includes(c.id)) return;
  ch.members = ch.members.filter(b => b !== c.id); if (ch.admin === c.id) ch.admin = ch.members.slice().sort()[0] || null;
  await saveChat(ch); await sysMsg(ch, T('{0} hat die Gruppe verlassen.', c.alias || c.name)); renderList();
}
function groupWire(ch) { return { t: 'gi', g: { id: ch.id.slice(2), n: ch.name, a: ch.admin, m: ch.members.map(b => b === S.me.box ? myCard() : cardOf(S.contacts.get(b))).filter(x => x && x.p) } }; }
async function createGroup(name, ids) {
  const ch = await ensureChat('g:' + rid(12), { type: 'g', name, admin: S.me.box, members: [S.me.box, ...ids] });
  await sysMsg(ch, T('Du hast die Gruppe «{0}» erstellt.', name)); await sendObj(recipients(ch), groupWire(ch)); renderList(); openChat(ch.id);
}

/* ---------- Benachrichtigungen ---------- */
function notify(ch, c, m) {
  if (EMB) { badge(); if (EMB.onNotify) try { EMB.onNotify(chatTitle(ch), preview(m).slice(0, 80), ch.id); } catch (e) { } return; }
  document.title = `(${[...S.chats.values()].reduce((a, x) => a + (x.unread || 0), 0)}) ${APP_NAME}`;
  if (!document.hidden) { if (S.cur !== ch.id) toast(`${chatTitle(ch)}: ${preview(m).slice(0, 60)}`); return; }
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.controller)
    navigator.serviceWorker.ready.then(r => r.showNotification(chatTitle(ch), { body: S.me.notifyText === false ? T('Neue Nachricht') : preview(m).slice(0, 100), tag: ch.id, icon: '?icon=192', badge: '?icon=192', data: { chat: ch.id } })).catch(() => { });
}
function badge() { const n = [...S.chats.values()].reduce((a, x) => a + (x.unread || 0), 0); document.title = n ? `(${n}) ${APP_NAME}` : APP_NAME; try { if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) { } if (EMB && EMB.onUnread) try { EMB.onUnread(n); } catch (e) { } }

/* ---------- Oberfläche: Chatliste ---------- */
const EMPTY_ART = `<svg class="art" viewBox="0 0 190 130" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="18" width="48" height="94" rx="10"/><path d="M32 26h12"/><rect x="128" y="18" width="48" height="94" rx="10"/><path d="M146 26h12"/><g stroke="#ffb238" stroke-width="2.4"><path d="M78 52a26 26 0 0 1 0 26M70 58a14 14 0 0 1 0 14"/><path d="M112 52a26 26 0 0 0 0 26M120 58a14 14 0 0 0 0 14"/></g><rect x="86" y="62" width="18" height="15" rx="3" stroke="#13866f"/><path d="M89.5 62v-4a5.5 5.5 0 0 1 11 0v4" stroke="#13866f"/><rect x="22" y="44" width="30" height="12" rx="6" opacity=".45"/><rect x="138" y="64" width="30" height="12" rx="6" opacity=".45"/></svg>`;
function renderList() {
  if (!S.me) return; const q = ($('#q').value || '').trim().toLowerCase();
  const list = [...S.chats.values()].filter(ch => !ch.hidden && (ch.last || ch.type === 'g' || ch.team || q)).filter(ch => !q || chatTitle(ch).toLowerCase().includes(q) || (ch.last && String(ch.last.x).toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || ((b.lastTs || b.created) - (a.lastTs || a.created)));
  const el = $('#chatList');
  if (!list.length) { el.innerHTML = q ? `<div class="empty"><p>${T('Nichts gefunden für «{0}».', esc(q))}</p></div>` : `<div class="empty">${EMPTY_ART}<h3>${T('Noch niemand auf Empfang')}</h3><p>${T('Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.')}</p><button class="btn" data-empty="qr">${ico('qr')} ${T('Meinen QR-Code zeigen')}</button><button class="btn sec" data-empty="scan">${ico('scan')} ${T('QR-Code scannen')}</button></div>`; return; }
  el.innerHTML = list.map(ch => {
    const l = ch.last; const who = l && ch.type === 'g' && l.from !== 'sys' ? (l.from === 'me' ? T('Du') + ': ' : cName(l.from) + ': ') : '';
    return `<div class="row${S.cur === ch.id ? ' sel' : ''}" data-chat="${esc(ch.id)}">${ch.type === 'g' ? `<div class="av" style="background:#2a5b62">${ico('group', 'style="width:26px;height:26px"')}</div>` : avatar(ch.id, chatTitle(ch))}
    <div class="mid"><div class="top"><span class="nm">${ch.pinned ? '📌 ' : ''}${esc(chatTitle(ch))}</span><span class="tm${ch.unread ? ' un' : ''}">${l ? fmtListTime(l.ts) : ''}</span></div>
    <div class="sub"><span>${ch.exp ? '⏱ ' : ''}${esc(who + (l ? l.x : (ch.team ? T('Team') : '')))}</span>${ch.unread ? `<span class="badge">${ch.unread}</span>` : ''}</div></div></div>`;
  }).join('');
}

/* ---------- Oberfläche: Chat ---------- */
async function openChat(id) {
  const ch = S.chats.get(id); if (!ch) return; S.cur = id; document.body.classList.add('inchat');
  if (!EMB && location.hash !== '#chat') history.pushState({ chat: id }, '', '#chat');
  ['#chatBar', '#msgs', '#inputBar'].forEach(s => $(s).classList.remove('hide')); $('#noChat').classList.add('hide');
  $('#chatName').textContent = chatTitle(ch);
  $('#chatAv').outerHTML = ch.type === 'g' ? `<div class="av s" id="chatAv" style="background:#2a5b62">${ico('group', 'style="width:20px;height:20px"')}</div>` : avatar(ch.id, chatTitle(ch), 's" id="chatAv');
  let sub;
  if (ch.type === 'g') sub = ch.left ? T('Du bist nicht mehr Mitglied') : (ch.members || []).map(cName).join(', ');
  else { const c = S.contacts.get(id.slice(2)); sub = '🔒 ' + (c && c.verified ? T('Verschlüsselt und bestätigt') : T('Verschlüsselt, noch nicht bestätigt')); }
  $('#chatSub').textContent = (ch.exp ? '⏱ ' + expName(ch.exp) + ', ' : '') + sub;
  $('#inputBar').classList.toggle('hide', !!ch.left);
  setReply(null);
  if (ch.unread) { ch.unread = 0; await saveChat(ch); badge(); }
  await renderMsgs(true); markRead(ch); renderList(); updSendBtn();
  if (matchMedia('(pointer:fine)').matches) $('#txt').focus();
}
function closeChat() { S.cur = null; document.body.classList.remove('inchat'); renderList(); }
async function markRead(ch) {
  if (document.hidden || (EMB && EMB.hidden && EMB.hidden())) return; const ms = await DB.byChat(ch.id); let any = false;
  for (const m of ms) if (m.from !== 'me' && m.from !== 'sys' && !m.seen) { m.seen = 1; await DB.put('msgs', m); if (S.me.receipts !== false) { addReceipt(S.reads, m.from, m.id); any = true; } }
  if (any) flushReceipts().then(kickOut);
}
function tick(m) { if (m.fail) return `<span title="${esc(m.fail)}" style="color:var(--danger)">!</span>`; if (m.st === 0) return ico('clock'); if (m.st === 1) return ico('check'); return `<span class="tick${m.st === 3 ? ' rd' : ''}">${ico('dcheck')}</span>`; }
function msgHtml(m, prev) {
  if (m.sys) return `<div class="sys" data-id="${m.id}">${esc(m.x)}</div>`;
  const me = m.from === 'me', ch = S.chats.get(m.chat); const first = !prev || prev.from !== m.from || prev.sys || m.ts - prev.ts > 300000;
  let h = '';
  if (!me && ch && ch.type === 'g' && first) { let x = 0; for (const c of m.from) x = (x * 31 + c.charCodeAt(0)) >>> 0; h += `<div class="who" style="color:${COLORS[x % COLORS.length]}">${esc(cName(m.from))}</div>`; }
  if (m.del) h += `<div class="tx">🚫 ${me ? T('Du hast diese Nachricht gelöscht') : T('Diese Nachricht wurde gelöscht')}</div>`;
  else {
    if (m.r) h += `<div class="quote" data-jump="${esc(m.r.id)}"><b>${esc(cName(m.r.a))}</b><span>${esc(m.r.x)}</span></div>`;
    if (m.f && m.f.length) {
      const imgs = m.f.filter(isMedia), other = m.f.filter(f => !isMedia(f));
      if (imgs.length) h += `<div class="ph n${Math.min(imgs.length, 4)}">` + imgs.slice(0, 4).map((f, i) => { const vid = isVid(f); return `<div data-img="${esc(f.b)}"${vid ? ` data-vid="${esc(f.b)}" data-size="${f.s}"` : ''} style="aspect-ratio:${imgs.length > 1 ? '1' : (f.w && f.h ? f.w + '/' + f.h : '4/3')}"><img ${vid ? '' : `data-fid="${esc(f.b)}" `}src="${esc(f.th || '')}" alt="">${vid ? `<span class="playo">${ico('play')}</span>${f.d ? `<span class="vdur">${fmtDur(f.d)}</span>` : ''}` : ''}${fileState(m, f)}${i === 3 && imgs.length > 4 ? `<div class="prog" style="font-size:22px">+${imgs.length - 4}</div>` : ''}</div>`; }).join('') + '</div>';
      h += other.map(f => `<div class="fileb" data-file="${esc(f.b)}"><div class="fi">${esc((f.n.split('.').pop() || T('DATEI')).slice(0, 4).toUpperCase())}</div><div style="min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.n)}</div><div class="small">${fmtSize(f.s)} ${fileStateText(m, f)}</div></div></div>`).join('');
    }
    if (m.v) { const w = m.v.w || []; h += `<div class="voice" data-voice="${esc(m.v.b)}"><button class="pb">${ico('play')}</button><div class="wave">${Array.from({ length: 40 }, (_, i) => `<i style="height:${Math.max(3, Math.round(((w[i] || 0) / 31) * 30))}px"></i>`).join('')}</div><button class="sp">1×</button></div><div class="du">${fmtDur(m.v.d || 0)} ${fileStateText(m, m.v)}</div>`; }
    if (m.x) h += `<span class="tx">${linkify(m.x)}</span>`;
  }
  h += `<span class="meta">${m.exp ? '⏱ ' : ''}${fmtTime(m.ts)}${me ? ' ' + tick(m) : ''}</span>`;
  const rs = Object.values(m.re || {}); if (rs.length) { const cnt = {}; rs.forEach(e => cnt[e] = (cnt[e] || 0) + 1); h += `<div class="reacts">${Object.entries(cnt).map(([e, n]) => e + (n > 1 ? n : '')).join(' ')}</div>`; }
  return `<div class="m${me ? ' me' : ''}${first ? ' first' : ''}${m.del ? ' del' : ''}${rs.length ? ' hasr' : ''}" data-id="${m.id}">${h}</div>`;
}
function fileState(m, f) { if (S.prog && S.prog[f.b] < 1 && m.up) return `<div class="prog">${Math.round(S.prog[f.b] * 100)} %</div>`; if (m.up) return `<div class="prog">⏳</div>`; if (S.dl.has(f.b)) return `<div class="prog">${T('lädt …')}</div>`; if (f.err) return `<div class="prog">${esc(f.err)}</div>`; return ''; }
function fileStateText(m, f) { if (m.up) return '· ' + T('wird gesendet'); if (S.dl.has(f.b)) return '· ' + T('lädt …'); if (f.err) return '· ' + esc(f.err); return ''; }
const isVid = f => /^video\//.test(f.mt || ''), isMedia = f => /^(image|video)\//.test(f.mt || '');
async function renderMsgs(bottom) {
  if (!S.cur) return; const box = $('#msgs'); const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  let ms = (await DB.byChat(S.cur)).filter(m => !m.exp || m.exp > Date.now()); if (ms.length > 500) ms = ms.slice(-500);
  let html = '', day = '', prev = null;
  const ch = S.chats.get(S.cur); html += `<div class="sys">🔒 ${T('Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.')}${ch && ch.exp ? '<br>⏱ ' + T('Selbstlöschend: {0}', expName(ch.exp)) : ''}</div>`;
  for (const m of ms) { const d = fmtDay(m.ts); if (d !== day) { html += `<div class="day">${d}</div>`; day = d; prev = null; } html += msgHtml(m, prev); prev = m; }
  box.innerHTML = html;
  /* Neue Nachrichten sanft einblenden (nur was seit dem letzten Zeichnen dazukam) */
  const ids = new Set(ms.map(m => m.id));
  if (S.drawn && S.drawn.chat === S.cur) box.querySelectorAll('.m[data-id]').forEach(e => { if (!S.drawn.ids.has(e.dataset.id)) e.classList.add('pop'); });
  S.drawn = { chat: S.cur, ids };
  await loadImgs(box);
  if (bottom || nearBottom) box.scrollTop = box.scrollHeight;
}
async function loadImgs(root) {
  for (const img of root.querySelectorAll('img[data-fid]')) { const u = await fileUrl(img.dataset.fid); if (u) img.src = u; }
  for (const v of root.querySelectorAll('[data-vid]')) if (!v.querySelector('.prog') && !(await fileUrl(v.dataset.vid))) v.insertAdjacentHTML('beforeend', `<div class="prog" style="align-content:end;padding-bottom:10px">${ico('down', 'style="width:18px;height:18px;vertical-align:-4px"')} ${fmtSize(+v.dataset.size || 0)}</div>`);
}
async function updMsg(m) {
  if (S.cur !== m.chat) return; const el = document.querySelector(`.m[data-id="${CSS.escape(m.id)}"]`); if (!el) { if (S.cur === m.chat) renderMsgs(); return; }
  const prev = el.previousElementSibling && el.previousElementSibling.classList.contains('m') ? await DB.get('msgs', el.previousElementSibling.dataset.id) : null;
  const t = document.createElement('div'); t.innerHTML = msgHtml(m, prev); const n = t.firstElementChild; el.replaceWith(n); await loadImgs(n);
}
function setReply(m) {
  S.reply = m; const rb = $('#replyBar');
  if (!m) { rb.classList.add('hide'); rb.innerHTML = ''; return; }
  rb.innerHTML = `<div class="quote"><b>${esc(cName(m.from))}</b><span>${esc(preview(m).slice(0, 120))}</span></div><button class="ib" id="rbX">${ico('x')}</button>`;
  rb.classList.remove('hide'); $('#rbX').onclick = () => setReply(null); $('#txt').focus();
  S.reply = { id: m.id, x: preview(m).slice(0, 120), from: m.from };
}

/* Sprachnotizen abspielen */
const player = { a: null, id: null, rate: 1 };
async function playVoice(el) {
  const id = el.dataset.voice; const m = await DB.get('msgs', el.closest('.m').dataset.id);
  if (player.id === id && player.a) { if (player.a.paused) player.a.play(); else player.a.pause(); return; }
  if (player.a) player.a.pause();
  const u = await fileUrl(id); if (!u) { if (m && m.v) fetchFile(m, m.v); toast(T('Sprachnotiz wird geladen …')); return; }
  const a = new Audio(u); a.playbackRate = player.rate; player.a = a; player.id = id;
  const upd = () => { const e = document.querySelector(`[data-voice="${CSS.escape(id)}"]`); if (!e) return; const bars = e.querySelectorAll('.wave i'); const k = a.duration && isFinite(a.duration) ? a.currentTime / a.duration : (a.currentTime * 1000) / ((m && m.v.d) || 1); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < k)); e.querySelector('.pb').innerHTML = ico(a.paused ? 'play' : 'pause'); };
  a.ontimeupdate = upd; a.onplay = upd; a.onpause = upd; a.onended = () => { player.id = null; upd(); };
  a.play().catch(e => toast(T('Abspielen nicht möglich: {0} (Format {1})', e.message || e, (m && m.v.mt) || '?')));
}

/* ---------- Aufnahme (Sprachnotiz) ---------- */
const rec = { on: false };
function pickMime() { for (const t of ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t; return ''; }
async function recStart() {
  if (!window.MediaRecorder) { toast(T('Dieses Gerät kann keine Sprachnotizen aufnehmen.')); return false; }
  let stream; const t0 = Date.now();
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { toast(T('Kein Zugriff aufs Mikrofon.')); return false; }
  if (Date.now() - t0 > 700 && !S.micOk) { S.micOk = true; stream.getTracks().forEach(t => t.stop()); toast(T('Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.')); return false; }
  S.micOk = true; const mime = pickMime();
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : {});
  Object.assign(rec, { on: true, stream, mr, chunks: [], levels: [], t0: Date.now(), locked: false, cancel: false });
  mr.ondataavailable = e => e.data && e.data.size && rec.chunks.push(e.data); mr.start(250);
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an); rec.ac = ac; rec.an = an; } catch (e) { }
  const buf = new Uint8Array(512);
  rec.timer = setInterval(() => { $('#recTime').textContent = fmtDur(Date.now() - rec.t0); if (rec.an) { rec.an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) * (v - 128); rec.levels.push(Math.sqrt(s / buf.length)); } if (Date.now() - rec.t0 > 15 * 60000) recStop(true); }, 100);
  $('#ibox').classList.add('hide'); $('#recBar').classList.remove('hide'); $('#lockHint').classList.remove('hide'); $('#recHint').textContent = T('‹ Wischen zum Abbrechen'); $('#recCancel').classList.add('hide');
  if (navigator.vibrate) navigator.vibrate(30); return true;
}
async function recStop(send) {
  if (!rec.on) return; rec.on = false; clearInterval(rec.timer);
  await new Promise(r => { rec.mr.onstop = r; try { rec.mr.stop(); } catch (e) { r(); } });
  rec.stream.getTracks().forEach(t => t.stop()); if (rec.ac) rec.ac.close().catch(() => { });
  $('#ibox').classList.remove('hide'); $('#recBar').classList.add('hide'); $('#lockHint').classList.add('hide'); updSendBtn();
  const d = Date.now() - rec.t0; if (!send || rec.cancel || d < 700) return;
  const L = rec.levels, mx = Math.max(1, ...L); const w = Array.from({ length: 40 }, (_, i) => { const a = L.slice(Math.floor(i * L.length / 40), Math.floor((i + 1) * L.length / 40)); return Math.round(31 * (a.length ? Math.max(...a) : 0) / mx); });
  const blob = new Blob(rec.chunks, { type: (rec.mr.mimeType || 'audio/mp4').split(';')[0] });
  sendVoice(S.chats.get(S.cur), blob, d, w);
}
function updSendBtn() { const b = $('#btnSend'); const has = $('#txt').value.trim().length > 0; b.innerHTML = ico(has || rec.locked && rec.on ? 'send' : 'mic'); b.dataset.mode = has ? 'send' : 'mic'; }

/* ---------- Blätter, Dialoge, Ganzseiten ---------- */
function sheet(html, onclose) { const ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`; ov.addEventListener('click', e => { if (e.target === ov) close(); }); document.body.appendChild(ov); function close() { ov.remove(); if (onclose) onclose(); } ov.close = close; return ov; }
function page(title, html) { const p = document.createElement('div'); p.className = 'full'; p.innerHTML = `<header class="bar"><button class="ib" data-close>${ico('back')}</button><h1>${esc(title)}</h1></header><div class="scroll">${html}</div>`; p.querySelector('[data-close]').onclick = () => p.remove(); document.body.appendChild(p); return p; }
function ask(title, text, ok = 'OK', danger) { return new Promise(res => { const s = sheet(`<h2>${esc(title)}</h2><p>${text}</p><button class="btn${danger ? ' dan' : ''}" data-ok>${esc(ok)}</button><button class="btn sec" data-no>${T('Abbrechen')}</button>`, () => res(false)); s.querySelector('[data-ok]').onclick = () => { res(true); s.remove(); }; s.querySelector('[data-no]').onclick = () => { res(false); s.remove(); }; }); }
function prompt2(title, label, val = '', type = 'text') { return new Promise(res => { const s = sheet(`<h2>${esc(title)}</h2><label class="fld"><span>${esc(label)}</span><input data-v type="${type}" value="${esc(val)}" autocomplete="off"></label><button class="btn" data-ok>OK</button><button class="btn sec" data-no>${T('Abbrechen')}</button>`, () => res(null)); const i = s.querySelector('[data-v]'); setTimeout(() => i.focus(), 50); const go = () => { res(i.value); s.remove(); }; s.querySelector('[data-ok]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; s.querySelector('[data-no]').onclick = () => { res(null); s.remove(); }; }); }
function qrCanvas(text) {
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(), sc = 8, m = 3; const cv = document.createElement('canvas'); cv.width = cv.height = (n + m * 2) * sc;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#0b2a24';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + m) * sc, (r + m) * sc, sc, sc); return cv;
}
function showMyQr(first) {
  const url = inviteUrl();
  const s = sheet(`<h2>${first ? T('✔ Fertig – du bist der Admin') : T('Mein QR-Code')}</h2><p>${first ? T('Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.') : T('Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.')}</p><div class="qrbox" id="qrHere"></div>
  <p class="small">${T('Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.')}</p>
  <button class="btn sec" data-share>${ico('link')} ${T('Als Link schicken')}</button><button class="btn sec" data-x>${T('Schliessen')}</button>`);
  s.querySelector('#qrHere').appendChild(qrCanvas(url));
  s.querySelector('[data-x]').onclick = () => s.close();
  s.querySelector('[data-share]').onclick = async () => {
    if (!await ask(T('Link statt QR-Code?'), T('Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.'), T('Trotzdem teilen'))) return;
    try { if (navigator.share) await navigator.share({ title: APP_NAME, text: T('Schreib mir sicher über {0}:', APP_NAME), url }); else { await navigator.clipboard.writeText(url); toast(T('Link kopiert')); } } catch (e) { }
  };
}

/* QR-Scanner */
function scanner(onText) {
  const s = sheet(`<h2>${T('QR-Code scannen')}</h2><div class="scanWrap"><video id="scanVid" playsinline muted autoplay></video></div><p class="small" id="scanMsg">${T('Kamera wird gestartet …')}</p>
  <button class="btn sec" data-photo>${ico('image')} ${T('Aus einem Bild lesen')}</button><button class="btn sec" data-paste>${ico('link')} ${T('Einladungslink einfügen')}</button><button class="btn sec" data-x>${T('Abbrechen')}</button>`, stop);
  let stream, alive = true, det = null; const v = s.querySelector('#scanVid'); const cv = document.createElement('canvas'); const g = cv.getContext('2d', { willReadFrequently: true });
  function stop() { alive = false; if (stream) stream.getTracks().forEach(t => t.stop()); }
  function done(t) { if (!alive) return; stop(); s.remove(); onText(t); }
  s.querySelector('[data-x]').onclick = () => s.close();
  s.querySelector('[data-paste]').onclick = async () => { const t = await prompt2(T('Einladungslink'), T('Link einfügen')); if (t) done(t); };
  s.querySelector('[data-photo]').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { try { const bm = await createImageBitmap(i.files[0]); cv.width = bm.width; cv.height = bm.height; g.drawImage(bm, 0, 0); const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); if (r) done(r.data); else toast(T('Kein QR-Code im Bild gefunden.')); } catch (e) { toast(T('Bild nicht lesbar.')); } }; i.click(); };
  (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch (e) { s.querySelector('#scanMsg').textContent = T('Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.'); return; }
    if (!alive) return stop(); v.srcObject = stream; await v.play().catch(() => { }); s.querySelector('#scanMsg').textContent = T('Halte den QR-Code in den Rahmen.');
    try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { }
    while (alive) {
      await sleep(180); if (!v.videoWidth) continue;
      try {
        if (det) { const r = await det.detect(v); if (r.length) return done(r[0].rawValue); }
        else { const w = Math.min(720, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth); cv.width = w; cv.height = h; g.drawImage(v, 0, 0, w, h); const r = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (r) return done(r.data); }
      } catch (e) { det = null; }
    }
  })();
}
async function scanContact(verifyId) {
  scanner(async t => {
    const card = parseInvite(t); if (!card) return toast(T('Das ist kein Funkbox-Code.'));
    if (verifyId) { const c = S.contacts.get(verifyId); if (card.b !== verifyId) return toast(T('Das ist der Code einer anderen Person.')); if (card.p !== c.p) { await ask(T('Achtung'), T('Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.'), 'OK', true); return; } c.verified = true; c.keyChanged = false; await DB.put('contacts', c); toast(T('✔ Bestätigt: Schlüssel stimmt.')); if (S.cur === 'c:' + c.id) openChat(S.cur); return; }
    await acceptInvite(card, true);
  });
}
async function acceptInvite(card, scanned) {
  if (card.b === S.me.box) return toast(T('Das ist dein eigener Code.'));
  const had = S.contacts.get(card.b);
  const c = await addContact(card, { verified: scanned, direct: true });
  c.known = false; await sendObj([c], { t: 'hello', c: myCard() }); c.known = true; await DB.put('contacts', c);
  if (!had || had.via) await sysMsg(S.chats.get('c:' + c.id), scanned ? T('Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.', c.name) : T('Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.', c.name));
  toast(had && !had.via ? T('{0} aktualisiert', c.name) : T('{0} hinzugefügt', c.name)); renderList(); openChat('c:' + c.id);
}

/* ---------- Seiten ---------- */
function newSheet() {
  const s = sheet(`<h2>${T('Neu')}</h2>
    <button class="mi" data-a="qr">${ico('qr')} <div><div>${T('Mein QR-Code zeigen')}</div><div class="small">${T('Jemand scannt dich – fertig')}</div></div></button>
    <button class="mi" data-a="scan">${ico('scan')} <div><div>${T('QR-Code scannen')}</div><div class="small">${T('Kontakt hinzufügen')}</div></div></button>
    <button class="mi" data-a="group">${ico('group')} <div><div>${T('Neue Gruppe')}</div><div class="small">${T('aus deinen Kontakten')}</div></div></button>
    <h3 class="small" style="margin:14px 0 4px">${T('Kontakte')}</h3><div id="cl"></div>`);
  const cs = [...S.contacts.values()].filter(c => !c.via).sort((a, b) => (a.alias || a.name).localeCompare(b.alias || b.name));
  s.querySelector('#cl').innerHTML = cs.length ? cs.map(c => `<div class="row" data-c="${esc(c.id)}" style="padding:8px 2px">${avatar('c:' + c.id, c.alias || c.name, 's')}<div class="mid" style="border:0"><div class="nm">${esc(c.alias || c.name)}</div><div class="small">${c.team ? T('Team') + ' · ' : ''}${c.verified ? '✔ ' + T('bestätigt') : T('nicht bestätigt')}</div></div></div>`).join('') : `<p>${T('Noch keine Kontakte.')}</p>`;
  s.onclick = async e => {
    const a = e.target.closest('[data-a]'), r = e.target.closest('[data-c]');
    if (a) { s.remove(); if (a.dataset.a === 'qr') showMyQr(); if (a.dataset.a === 'scan') scanContact(); if (a.dataset.a === 'group') groupPicker(); }
    if (r) { s.remove(); const ch = await ensureChat('c:' + r.dataset.c); ch.hidden = false; await saveChat(ch); openChat(ch.id); }
  };
}
function groupPicker(ch) {
  const cs = [...S.contacts.values()].filter(c => !c.via && (!ch || !ch.members.includes(c.id))).sort((a, b) => (a.alias || a.name).localeCompare(b.alias || b.name));
  if (!cs.length) return toast(ch ? T('Alle Kontakte sind schon drin.') : T('Füge zuerst Kontakte hinzu (QR-Code).'));
  const s = sheet(`<h2>${ch ? T('Mitglieder hinzufügen') : T('Neue Gruppe')}</h2>${ch ? '' : `<label class="fld"><span>${T('Name der Gruppe')}</span><input id="gn" maxlength="60"></label>`}
    ${cs.map(c => `<label class="chk"><input type="checkbox" value="${esc(c.id)}"> ${esc(c.alias || c.name)} ${c.verified ? '' : `<span class="pill warn">${T('nicht bestätigt')}</span>`}</label>`).join('')}
    <button class="btn" data-ok>${ch ? T('Hinzufügen') : T('Gruppe erstellen')}</button>`);
  s.querySelector('[data-ok]').onclick = async () => {
    const ids = [...s.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value); if (!ids.length) return toast(T('Wähle mindestens eine Person.'));
    if (ch) { ch.members = [...ch.members, ...ids]; await saveChat(ch); await sendObj(recipients(ch), groupWire(ch)); await sysMsg(ch, T('Du hast {0} hinzugefügt.', ids.map(cName).join(', '))); s.remove(); openChat(ch.id); return; }
    const n = s.querySelector('#gn').value.trim(); if (!n) return toast(T('Gib der Gruppe einen Namen.')); s.remove(); createGroup(n, ids);
  };
}
async function contactPage(id) {
  const c = S.contacts.get(id); if (!c) return; const sn = await safetyNumber(c.p);
  const p = page(c.alias || c.name, `<div style="text-align:center;padding:20px">${avatar('c:' + c.id, c.alias || c.name).replace('class="av ', 'class="av " style="width:96px;height:96px;font-size:36px;margin:0 auto;').replace('" style="background', ';background')}<h2 style="margin:10px 0 2px">${esc(c.alias || c.name)}</h2><div class="small">${T('nennt sich «{0}»', esc(c.name))}${c.team ? ' · ' + T('Team') : ''}</div></div>
  <div class="card"><h3>${T('Sicherheitsnummer')}</h3><p class="small">${T('Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.')}</p><div class="safety">${sn.map(x => `<span>${x}</span>`).join('')}</div>
  <p>${c.verified ? `<span class="pill ok">✔ ${T('bestätigt')}</span>` : c.keyChanged ? `<span class="pill warn">${T('Schlüssel hat sich geändert')}</span>` : `<span class="pill warn">${T('noch nicht bestätigt')}</span>`}</p>
  <button class="btn" data-a="scan">${ico('scan')} ${T('Code scannen und bestätigen')}</button>${c.verified ? '' : `<button class="btn sec" data-a="ok">${T('Zahlen stimmen überein')}</button>`}</div>
  <div class="card"><button class="mi" data-a="name">${ico('edit')} ${T('Umbenennen (nur bei dir)')}</button><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button>
  <button class="mi dan" data-a="del">${ico('trash')} ${T('Kontakt und Chat löschen')}</button></div>
  <p class="small" style="padding:0 16px">${T('Server')}: ${esc(new URL(c.s).host)}${c.via ? ' · ' + T('bekannt über eine Gruppe') : ''}</p>`);
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'scan') { p.remove(); scanContact(c.id); }
    if (a.dataset.a === 'ok') { c.verified = true; c.keyChanged = false; await DB.put('contacts', c); p.remove(); contactPage(id); toast('✔ ' + T('Bestätigt')); }
    if (a.dataset.a === 'name') { const n = await prompt2(T('Umbenennen'), T('Name, den nur du siehst'), c.alias || c.name); if (n !== null) { c.alias = n.trim() || null; await DB.put('contacts', c); p.remove(); renderList(); if (S.cur) openChat(S.cur); } }
    if (a.dataset.a === 'exp') { p.remove(); expPicker(S.chats.get('c:' + id)); }
    if (a.dataset.a === 'del') { if (!await ask(T('Kontakt löschen?'), T('Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.'), T('Löschen'), true)) return; await deleteChat('c:' + id); if (![...S.chats.values()].some(ch => ch.type === 'g' && (ch.members || []).includes(id))) { S.byHint.delete(c.hint); S.contacts.delete(id); await DB.del('contacts', id); } else { c.via = 'gruppe'; await DB.put('contacts', c); } p.remove(); closeChat(); }
  };
}
async function groupPage(id) {
  const ch = S.chats.get(id); const amAdmin = ch.admin === S.me.box && !ch.left;
  const p = page(ch.name, `<div style="text-align:center;padding:20px"><div class="av" style="width:96px;height:96px;margin:0 auto;background:#5e5e5e">${ico('group', 'style="width:48px;height:48px"')}</div><h2 style="margin:10px 0 2px">${esc(ch.name)}</h2><div class="small">${T('{0} Mitglieder', (ch.members || []).length)}</div></div>
  <div class="card"><h3>${T('Mitglieder')}</h3>${(ch.members || []).map(b => { const c = S.contacts.get(b); return `<div class="row" data-m="${esc(b)}" style="padding:8px 0">${avatar('c:' + b, cName(b), 's')}<div class="mid" style="border:0"><div class="nm">${esc(cName(b))}${b === ch.admin ? ' <span class="pill">Admin</span>' : ''}</div><div class="small">${b === S.me.box ? '' : c && c.verified ? '✔ ' + T('bestätigt') : T('nicht selbst bestätigt')}</div></div>${amAdmin && b !== S.me.box ? `<button class="ib" data-rm="${esc(b)}" style="color:var(--danger)">${ico('x')}</button>` : ''}</div>`; }).join('')}
  ${amAdmin ? `<button class="mi" data-a="add">${ico('plus')} ${T('Mitglieder hinzufügen')}</button><button class="mi" data-a="name">${ico('edit')} ${T('Gruppe umbenennen')}</button>` : ''}</div>
  <div class="card"><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button>${ch.left ? `<button class="mi dan" data-a="del">${ico('trash')} ${T('Gruppe löschen')}</button>` : `<button class="mi dan" data-a="leave">${ico('out')} ${T('Gruppe verlassen')}</button>`}</div>
  <p class="small" style="padding:0 16px">${T('Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).')}</p>`);
  p.onclick = async e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { e.stopPropagation(); if (!await ask(T('Entfernen?'), T('{0} aus der Gruppe entfernen?', esc(cName(rm.dataset.rm))), T('Entfernen'), true)) return; const old = recipients(ch); ch.members = ch.members.filter(b => b !== rm.dataset.rm); await saveChat(ch); await sendObj(old, groupWire(ch)); await sysMsg(ch, T('Du hast {0} entfernt.', cName(rm.dataset.rm))); p.remove(); groupPage(id); return; }
    const mm = e.target.closest('[data-m]'); if (mm && mm.dataset.m !== S.me.box) { contactPage(mm.dataset.m); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'add') { p.remove(); groupPicker(ch); }
    if (a.dataset.a === 'name') { const n = await prompt2(T('Gruppe umbenennen'), T('Name'), ch.name); if (n && n.trim()) { ch.name = n.trim().slice(0, 60); await saveChat(ch); await sendObj(recipients(ch), groupWire(ch)); p.remove(); openChat(id); } }
    if (a.dataset.a === 'exp') { p.remove(); expPicker(ch); }
    if (a.dataset.a === 'leave') { if (!await ask(T('Gruppe verlassen?'), T('Du bekommst danach keine Nachrichten dieser Gruppe mehr.'), T('Verlassen'), true)) return; await sendObj(recipients(ch), { t: 'gl', g: id.slice(2) }); ch.left = true; ch.members = ch.members.filter(b => b !== S.me.box); await saveChat(ch); await sysMsg(ch, T('Du hast die Gruppe verlassen.')); p.remove(); openChat(id); }
    if (a.dataset.a === 'del') { await deleteChat(id); p.remove(); closeChat(); }
  };
}
function expPicker(ch) {
  const s = sheet(`<h2>${T('Selbstlöschende Nachrichten')}</h2><p>${T('Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.')}</p>${EXP.map(([v, n]) => `<label class="chk"><input type="radio" name="ex" value="${v}" ${ch.exp === v ? 'checked' : ''}> ${T(n)}</label>`).join('')}<button class="btn" data-ok>${T('Speichern')}</button>`);
  s.querySelector('[data-ok]').onclick = async () => { const v = +s.querySelector('input:checked').value; s.remove(); if (v === ch.exp) return; ch.exp = v; await saveChat(ch); const o = { t: 'set', e: v }; if (ch.type === 'g') o.g = ch.id.slice(2); await sendObj(recipients(ch), o); await sysMsg(ch, v ? T('Du hast selbstlöschende Nachrichten eingeschaltet ({0}).', expName(v)) : T('Du hast selbstlöschende Nachrichten ausgeschaltet.')); openChat(ch.id); };
}
async function deleteChat(id) { for (const m of await DB.byChat(id)) await wipeMsg(m, false); const ch = S.chats.get(id); if (ch && ch.type === 'c') { ch.last = null; ch.lastTs = 0; ch.unread = 0; ch.hidden = true; await saveChat(ch); } else { S.chats.delete(id); await DB.del('chats', id); } renderList(); }
function chatMenu() {
  const ch = S.chats.get(S.cur); if (!ch) return;
  const s = sheet(`<button class="mi" data-a="info">${ico('info')} ${ch.type === 'g' ? T('Gruppen-Info') : T('Kontakt-Info und Sicherheitsnummer')}</button><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button><button class="mi" data-a="pin">${ico('pin')} ${ch.pinned ? T('Nicht mehr anheften') : T('Chat anheften')}</button><button class="mi dan" data-a="clear">${ico('trash')} ${T('Chat leeren')}</button>`);
  s.onclick = async e => { const a = e.target.closest('[data-a]'); if (!a) return; s.remove(); const k = a.dataset.a;
    if (k === 'info') ch.type === 'g' ? groupPage(ch.id) : contactPage(ch.id.slice(2));
    if (k === 'exp') expPicker(ch);
    if (k === 'pin') { ch.pinned = !ch.pinned; await saveChat(ch); renderList(); }
    if (k === 'clear') { if (!await ask(T('Chat leeren?'), T('Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.'), T('Leeren'), true)) return; for (const m of await DB.byChat(ch.id)) await wipeMsg(m, false); ch.last = null; await saveChat(ch); renderMsgs(); renderList(); }
  };
}
function msgMenu(el, x, y) {
  DB.get('msgs', el.dataset.id).then(m => {
    if (!m || m.sys) return; document.querySelectorAll('.ctx').forEach(e => e.remove()); const mine = m.from === 'me'; const myR = (m.re || {}).me;
    const d = document.createElement('div'); d.className = 'ctx';
    d.innerHTML = (m.del ? '' : `<div class="em">${['👍', '❤️', '😂', '😮', '😢', '🙏'].map(e => `<button data-e="${e}" class="${myR === e ? 'on' : ''}">${e}</button>`).join('')}</div>`) +
      (m.del ? '' : `<button class="mi" data-a="reply">${ico('reply')} ${T('Antworten')}</button>`) + (m.x && !m.del ? `<button class="mi" data-a="copy">${ico('copy')} ${T('Kopieren')}</button>` : '') +
      ((m.f || m.v) && !m.del ? `<button class="mi" data-a="save">${ico('save')} ${T('Speichern / Teilen')}</button>` : '') +
      (mine && m.n > 0 ? `<button class="mi" data-a="info">${ico('info')} ${T('Info')}</button>` : '') +
      `<button class="mi dan" data-a="delme">${ico('trash')} ${T('Für mich löschen')}</button>` + (mine && !m.del ? `<button class="mi dan" data-a="delall">${ico('trash')} ${T('Für alle löschen')}</button>` : '');
    document.body.appendChild(d); const r = d.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; d.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    const off = e => { if (!d.contains(e.target)) { d.remove(); document.removeEventListener('pointerdown', off, true); } }; setTimeout(() => document.addEventListener('pointerdown', off, true), 10);
    d.onclick = async e => {
      const em = e.target.closest('[data-e]'), a = e.target.closest('[data-a]'); d.remove(); const ch = S.chats.get(m.chat);
      if (em) { const v = myR === em.dataset.e ? '' : em.dataset.e; if (v) m.re.me = v; else delete m.re.me; await DB.put('msgs', m); updMsg(m); const o = { t: 're', id: m.id, e: v }; if (ch.type === 'g') o.g = ch.id.slice(2); sendObj(recipients(ch), o); return; }
      if (!a) return; const k = a.dataset.a;
      if (k === 'reply') setReply(m);
      if (k === 'copy') { try { await navigator.clipboard.writeText(m.x); toast(T('Kopiert')); } catch (e) { } }
      if (k === 'save') saveFiles(m);
      if (k === 'info') { const n = m.n || 1; sheet(`<h2>${T('Nachricht')}</h2><p>${T('Gesendet: {0}', new Date(m.ts).toLocaleString(LOC))}</p><p>${T('Zugestellt: {0} von {1}', m.dl.length, n)}${m.dl.length ? ' (' + m.dl.map(cName).map(esc).join(', ') + ')' : ''}</p><p>${T('Gelesen: {0} von {1}', m.rd.length, n)}${m.rd.length ? ' (' + m.rd.map(cName).map(esc).join(', ') + ')' : ''}</p><p class="small">${T('«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.')}</p>`); }
      if (k === 'delme') { await wipeMsg(m, false); renderList(); }
      if (k === 'delall') { if (!await ask(T('Für alle löschen?'), T('Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.'), T('Löschen'), true)) return; const o = { t: 'del', id: m.id }; await wipeMsg(m, true); sendObj(recipients(ch), o); }
    };
  });
}
async function saveFiles(m) {
  const fs = (m.f || []).concat(m.v ? [m.v] : []); const files = [];
  for (const f of fs) { const b = await DB.get('files', f.b); if (b) files.push(new File([b], f.n || (T('sprachnotiz') + '.' + ((f.mt || '').includes('webm') ? 'webm' : 'm4a')), { type: f.mt })); else fetchFile(m, f); }
  if (!files.length) return toast(T('Noch nicht geladen.'));
  if (EMB && EMB.saveFile) { for (const f of files) { try { await EMB.saveFile(f); } catch (e) { toast(e.message || String(e)); } } return; }
  try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
}
/* ---------- Vollbild-Ebenen: Die Zurück-Taste des Handys schliesst sie ---------- */
const OV = [];
function ovOpen(el, onClose, reuse) {
  const o = { el, onClose }; OV.push(o); if (!reuse && !EMB) history.pushState({ ov: 1 }, '', location.href);
  document.body.appendChild(el); return () => ovClose(o, true);
}
let ovSkip = 0;
function ovClose(o, back) { const i = OV.indexOf(o); if (i < 0) return; OV.splice(i, 1); o.el.remove(); if (o.onClose) o.onClose(); if (back && !EMB) { ovSkip++; history.back(); } }
window.addEventListener('popstate', () => { if (ovSkip) { ovSkip--; return; } const o = OV.pop(); if (o) { o.el.remove(); if (o.onClose) o.onClose(); } });

/* Bildbetrachter für Fotos und Videos */
async function viewer(m, fid) {
  const list = (m.f || []).filter(isMedia); let i = Math.max(0, list.findIndex(f => f.b === fid));
  const v = document.createElement('div'); v.id = 'viewer';
  const close = ovOpen(v, () => { const vd = v.querySelector('video'); if (vd) vd.pause(); });
  async function show() {
    const f = list[i]; const u = await fileUrl(f.b);
    v.innerHTML = `<div class="vbar"><button class="ib" data-x aria-label="${T('Schliessen')}">${ico('x')}</button><div style="flex:1;min-width:0"><div style="font-weight:650">${esc(cName(m.from))}</div><div class="small">${new Date(m.ts).toLocaleString(LOC, { dateStyle: 'medium', timeStyle: 'short' })}, ${fmtSize(f.s)}${list.length > 1 ? ', ' + T('{0} von {1}', i + 1, list.length) : ''}</div></div><button class="ib" data-s aria-label="${T('Speichern oder teilen')}">${ico('save')}</button></div>
      <div class="stage">${u ? (isVid(f) ? `<video src="${esc(u)}" controls playsinline autoplay></video>` : `<img src="${esc(u)}" alt="">`) : `<div style="text-align:center">${f.th ? `<img src="${esc(f.th)}" alt="" style="max-height:46vh;opacity:.45">` : ''}<p>${f.err ? esc(f.err) : T('Wird geladen …')}</p></div>`}</div>${m.x ? `<div class="cap">${esc(m.x)}</div>` : '<div style="height:calc(14px + var(--safeB))"></div>'}`;
    if (!u && !f.err) { await fetchFile(m, f); const mm = await DB.get('msgs', m.id); if (mm && mm.f) { const nf = mm.f.find(x => x.b === f.b); if (nf) f.err = nf.err; } if (document.body.contains(v) && list[i] === f) show(); }
  }
  show(); let sx = 0;
  v.onclick = e => { if (e.target.closest('[data-x]')) close(); if (e.target.closest('[data-s]')) saveFiles({ f: [list[i]] }); };
  v.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  v.addEventListener('touchend', e => { if (e.target.closest('video')) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && list.length > 1) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } });
}
function attachSheet() {
  const s = sheet(`<h2>${T('Anhängen')}</h2><div class="attach">
    <button data-a="photo"><span style="background:#13866f">${ico('image')}</span>${T('Galerie')}</button>
    <button data-a="cam"><span style="background:#ffb238;color:#3d2600">${ico('cam')}</span>${T('Kamera')}</button>
    <button data-a="file"><span style="background:#2a5b62">${ico('file')}</span>${T('Dokument')}</button></div>
    <p class="small" style="text-align:center">${T('Fotos und Videos gehen in Originalgrösse raus.')}</p>`);
  s.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; s.remove(); const k = a.dataset.a; if (k === 'cam') openCamera(); else (k === 'photo' ? $('#photoPick') : $('#filePick')).click(); };
}
function previewSend(files) { openSendView(files); }

/* Senden-Vorschau: gross anzeigen, Bildtext dazu, abschicken */
function openSendView(files, reuse) {
  const ch = S.chats.get(S.cur); if (!ch || !files.length) return;
  const items = files.map(f => { const kind = /^image\//.test(f.type) ? 'img' : /^video\//.test(f.type) ? 'vid' : 'doc'; return { f, kind, url: kind === 'doc' ? null : URL.createObjectURL(f) }; });
  let i = 0; const el = document.createElement('div'); el.id = 'sendv';
  el.innerHTML = `<div class="vbar"><button class="ib" data-x aria-label="${T('Verwerfen')}">${ico('x')}</button><div style="flex:1;min-width:0"><div style="font-weight:650">${T('An {0}', esc(chatTitle(ch)))}</div><div class="small" id="svInfo"></div></div></div>
    <div class="stage" id="svStage"></div>${items.length > 1 ? '<div class="thumbs" id="svThumbs"></div>' : ''}
    <div class="sendrow"><input id="svCap" placeholder="${T('Bildtext hinzufügen')}" maxlength="2000" enterkeyhint="send" autocomplete="off"><button class="send" data-send aria-label="${T('Senden')}">${ico('send')}</button></div>`;
  const close = ovOpen(el, () => items.forEach(x => x.url && URL.revokeObjectURL(x.url)), reuse);
  function show() {
    const it = items[i];
    el.querySelector('#svStage').innerHTML = it.kind === 'img' ? `<img src="${it.url}" alt="">` : it.kind === 'vid' ? `<video src="${it.url}" controls playsinline autoplay></video>` : `<div class="doc">${ico('file', 'style="width:46px;height:46px"')}<p style="margin:12px 0 0;font-weight:600;word-break:break-word">${esc(it.f.name)}</p></div>`;
    const what = it.kind === 'img' ? T('Foto in Originalgrösse') : it.kind === 'vid' ? T('Video') + (it.f._dur ? ' ' + fmtDur(it.f._dur) : '') : T('Dokument');
    el.querySelector('#svInfo').textContent = what + ', ' + fmtSize(it.f.size) + (items.length > 1 ? ' (' + T('{0} von {1}', i + 1, items.length) + ')' : '');
    if (items.length > 1) el.querySelector('#svThumbs').innerHTML = items.map((x, k) => `<button data-k="${k}" class="${k === i ? 'on' : ''}" aria-label="${T('Datei')} ${k + 1}">${x.kind === 'img' ? `<img src="${x.url}" alt="">` : ico(x.kind === 'vid' ? 'video' : 'file', 'style="color:#fff"')}</button>`).join('');
  }
  show();
  const go = () => { const c = el.querySelector('#svCap').value.trim(); close(); sendFiles(ch, files, c); };
  el.onclick = e => { if (e.target.closest('[data-x]')) close(); const k = e.target.closest('[data-k]'); if (k) { i = +k.dataset.k; show(); } if (e.target.closest('[data-send]')) go(); };
  el.querySelector('#svCap').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
}

/* ---------- Kamera: Tippen = Foto, Halten = Video ---------- */
const cam = {};
function vMime() { for (const t of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t; return ''; }
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`; };
function openCamera() {
  if (!S.chats.get(S.cur)) return;
  const el = document.createElement('div'); el.id = 'cam';
  el.innerHTML = `<video playsinline muted autoplay></video>
    <div class="ctop"><button class="cbtn" data-c="x" aria-label="${T('Schliessen')}">${ico('x')}</button><div class="ctime hide" id="camT">0:00</div><button class="cbtn hide" data-c="torch" aria-label="${T('Licht')}">${ico('bolt')}</button></div>
    <div class="cmid" id="camMsg"></div>
    <div class="cbot"><div class="modes" role="tablist"><button data-m="photo" class="on">${T('Foto')}</button><button data-m="video">${T('Video')}</button></div>
      <div class="crow"><button class="cbtn sq" data-c="gal" aria-label="${T('Aus der Galerie')}">${ico('image')}</button><button class="shutter" id="shutter" aria-label="${T('Auslöser')}"><span></span></button><button class="cbtn" data-c="flip" aria-label="${T('Kamera wechseln')}">${ico('flip')}</button></div>
      <div class="chint" id="camHint">${T('Tippen für ein Foto, halten für ein Video')}</div></div>`;
  Object.assign(cam, { el, facing: 'environment', mode: 'photo', rec: null, torch: false });
  cam.close = ovOpen(el, camStop);
  const sh = el.querySelector('#shutter'); let holdT = null, held = false;
  sh.addEventListener('pointerdown', e => { if (cam.mode !== 'photo' || !cam.stream) return; held = false; try { sh.setPointerCapture(e.pointerId); } catch (x) { } holdT = setTimeout(() => { held = true; camRecStart(); }, 380); });
  sh.addEventListener('pointerup', () => { if (cam.mode !== 'photo' || !cam.stream) return; clearTimeout(holdT); if (held) camRecStop(); else camPhoto(); });
  sh.addEventListener('pointercancel', () => { clearTimeout(holdT); if (held) camRecStop(); });
  sh.addEventListener('click', () => { if (cam.mode !== 'video' || !cam.stream) return; if (cam.rec && cam.rec.state === 'recording') camRecStop(); else camRecStart(); });
  el.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'); if (m && !(cam.rec && cam.rec.state === 'recording')) { cam.mode = m.dataset.m; el.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b === m)); el.classList.toggle('video', cam.mode === 'video'); el.querySelector('#camHint').textContent = cam.mode === 'video' ? T('Tippen zum Starten, nochmals tippen zum Stoppen') : T('Tippen für ein Foto, halten für ein Video'); }
    const c = e.target.closest('[data-c]'); if (!c) return; const k = c.dataset.c;
    if (k === 'x') { cam.discard = true; cam.close(); }
    if (k === 'gal') { cam.close(); $('#photoPick').click(); }
    if (k === 'flip') { cam.facing = cam.facing === 'user' ? 'environment' : 'user'; camStart().catch(camFail); }
    if (k === 'torch') { const tr = cam.stream && cam.stream.getVideoTracks()[0]; if (tr) tr.applyConstraints({ advanced: [{ torch: !cam.torch }] }).then(() => { cam.torch = !cam.torch; c.classList.toggle('on', cam.torch); }).catch(() => { }); }
    if (k === 'native') nativeCapture();
  });
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return camFail();
  camStart().catch(camFail);
}
async function camStart() {
  const v = { facingMode: { ideal: cam.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } };
  if (cam.stream) cam.stream.getTracks().forEach(t => t.stop());
  try { cam.stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: true }); }
  catch (e) { cam.stream = await navigator.mediaDevices.getUserMedia({ video: v }); toast(T('Ohne Mikrofon: Videos haben keinen Ton.')); }
  if (!document.body.contains(cam.el)) { camStop(); return; }
  const vid = cam.el.querySelector('video'); vid.srcObject = cam.stream; await vid.play().catch(() => { });
  cam.el.classList.toggle('mirror', cam.facing === 'user'); cam.el.querySelector('#camMsg').innerHTML = '';
  const tr = cam.stream.getVideoTracks()[0]; const caps = tr.getCapabilities ? tr.getCapabilities() : {};
  const tb = cam.el.querySelector('[data-c=torch]'); tb.classList.toggle('hide', !caps.torch); tb.classList.remove('on'); cam.torch = false;
  try { const n = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length; cam.el.querySelector('[data-c=flip]').style.visibility = n > 1 ? '' : 'hidden'; } catch (e) { }
}
function camFail() {
  if (!cam.el) return;
  cam.el.querySelector('#camMsg').innerHTML = `<div style="max-width:320px"><p style="font-size:18px;font-weight:650;margin:0 0 6px">${T('Kamera nicht erreichbar')}</p><p style="color:rgba(255,255,255,.75);margin:0 0 14px">${T('Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:')}</p><button class="btn" data-c="native">${ico('cam')} ${T('Kamera-App öffnen')}</button></div>`;
}
function camStop() {
  clearInterval(cam.timer);
  if (cam.rec && cam.rec.state !== 'inactive') { cam.discard = true; try { cam.rec.stop(); } catch (e) { } }
  if (cam.stream) cam.stream.getTracks().forEach(t => t.stop()); cam.stream = null;
}
async function camPhoto() {
  const vid = cam.el.querySelector('video'); if (!vid.videoWidth) return;
  const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 400);
  let blob = null;
  if ('ImageCapture' in window && cam.facing !== 'user') { try { blob = await new ImageCapture(cam.stream.getVideoTracks()[0]).takePhoto(); } catch (e) { blob = null; } }   /* volle Auflösung, wo möglich */
  if (!blob) { const cv = document.createElement('canvas'); cv.width = vid.videoWidth; cv.height = vid.videoHeight; const g = cv.getContext('2d'); if (cam.facing === 'user') { g.translate(cv.width, 0); g.scale(-1, 1); } g.drawImage(vid, 0, 0); blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.93)); }
  if (blob) camDone(new File([blob], `${T('Foto')}_${stamp()}.jpg`, { type: 'image/jpeg' }));
}
function camRecStart() {
  if (!window.MediaRecorder) return toast(T('Videos aufnehmen geht auf diesem Gerät nicht.'));
  const mime = vMime(); let mr;
  try { mr = new MediaRecorder(cam.stream, mime ? { mimeType: mime, videoBitsPerSecond: 2500000, audioBitsPerSecond: 96000 } : {}); } catch (e) { mr = new MediaRecorder(cam.stream); }
  cam.chunks = []; cam.discard = false; cam.t0 = Date.now();
  mr.ondataavailable = e => { if (e.data && e.data.size) cam.chunks.push(e.data); };
  mr.onstop = () => {
    clearInterval(cam.timer); if (cam.discard) return;
    const type = (mr.mimeType || mime || 'video/webm').split(';')[0];
    const f = new File(cam.chunks, `${T('Video')}_${stamp()}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }); f._dur = Date.now() - cam.t0;
    if (f._dur < 600) return toast(T('Zu kurz – länger gedrückt halten.')); camDone(f);
  };
  mr.start(1000); cam.rec = mr; cam.el.classList.add('rec');
  const t = cam.el.querySelector('#camT'); t.classList.remove('hide'); t.textContent = '0:00';
  cam.timer = setInterval(() => { const d = Date.now() - cam.t0; t.textContent = fmtDur(d); if (d > 10 * 60000) camRecStop(); }, 250);
  if (navigator.vibrate) navigator.vibrate(25);
}
function camRecStop() { if (cam.rec && cam.rec.state !== 'inactive') cam.rec.stop(); if (cam.el) { cam.el.classList.remove('rec'); cam.el.querySelector('#camT').classList.add('hide'); } }
function camDone(file) { const o = OV.find(x => x.el === cam.el); if (o) ovClose(o, false); camStop(); openSendView([file], true); }
function nativeCapture() {   /* Notlösung: die Kamera-App des Handys */
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*'; i.setAttribute('capture', 'environment');
  i.onchange = () => { const fs = [...i.files]; if (!fs.length) return; const o = OV.find(x => x.el === cam.el); if (o) ovClose(o, false); camStop(); openSendView(fs, !!o); };
  i.click();
}

/* Einstellungen */
function settings() {
  const me = S.me;
  if (EMB && EMB.admin) me.admin = EMB.admin;
  const p = page(T('Einstellungen'), `
  <div class="card"><div class="row" data-a="name" style="padding:12px 0">${avatar(me.box, me.name)}<div class="mid" style="border:0"><div class="nm">${esc(me.name)}</div><div class="small">${T('Name ändern')}</div></div></div><button class="mi" data-a="qr">${ico('qr')} ${T('Mein QR-Code')}</button></div>
  ${EMB ? '' : `<div class="card"><h3>${T('Sprache')}</h3><label class="fld"><select id="lang">${LANGS.map(l => `<option value="${l}"${l === LANG ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label></div>`}
  <div class="card"><h3>${T('Datenschutz')}</h3>
   <label class="chk"><input type="checkbox" data-k="receipts" ${me.receipts !== false ? 'checked' : ''}> ${T('Lesebestätigungen senden')}</label>
   <label class="chk"><input type="checkbox" data-k="noGps" ${me.noGps !== false ? 'checked' : ''}> ${T('Standort (GPS) aus Fotos entfernen')}</label>
   <label class="chk"><input type="checkbox" data-k="notifyText" ${me.notifyText !== false ? 'checked' : ''}> ${T('Text in Benachrichtigungen zeigen')}</label>
   ${EMB ? '' : `<button class="mi" data-a="notif">${ico('bell')} ${T('Benachrichtigungen erlauben')}</button>`}</div>
  <div class="card"><h3>${T('Sicherung')}</h3><p class="small">${T('Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.')}</p>
   <button class="mi" data-a="export">${ico('save')} ${T('Sicherung erstellen')}</button><button class="mi" data-a="import">${ico('refresh')} ${T('Sicherung wiederherstellen')}</button></div>
  <div class="card"><h3>${T('Server')}${me.admin ? ' · ' + T('du bist Admin') : ''}</h3><p class="small mono">${esc(me.server)}</p><p class="small" id="srvState">${T('wird geprüft …')}</p>${me.admin ? `<button class="mi" data-a="stats">${ico('server')} ${T('Statistik (Admin)')}</button><button class="mi dan" data-a="rejoin">${ico('lock')} ${T('Neue Leute nur noch über mich')}</button>` : ''}</div>
  <div class="card"><h3>${T('Über')}</h3><p class="small">${APP_NAME} ${T('Version')} ${APP_VERSION} · ${T('gemeinfrei (The Unlicense)')}<br>${T('Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.')}</p>${EMB ? '' : `<button class="mi" data-a="update">${ico('refresh')} ${T('Nach Update suchen')}</button>`}<button class="mi dan" data-a="wipe">${ico('trash')} ${T('Alles auf diesem Gerät löschen')}</button></div>`);
  const ls = p.querySelector('#lang'); if (ls) ls.onchange = () => { try { localStorage.setItem('funkbox-lang', ls.value); } catch (e) { } location.reload(); };
  api('ping').then(j => { p.querySelector('#srvState').textContent = '✔ ' + T('erreichbar · Pakete werden nach {0} Tagen gelöscht', j.frist); }).catch(e => { p.querySelector('#srvState').textContent = '✖ ' + e.message; });
  p.onchange = async e => { const k = e.target.dataset.k; if (k) { me[k] = e.target.checked; await saveMe(); } };
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'name') { const n = await prompt2(T('Dein Name'), T('So sehen dich neue Kontakte'), me.name); if (n && n.trim()) { me.name = n.trim().slice(0, 40); await saveMe(); await sendObj([...S.contacts.values()], { t: 'card', n: me.name }); publishCard(); p.remove(); settings(); } }
    if (k === 'qr') showMyQr();
    if (k === 'notif') { if (!('Notification' in window)) return toast(isIOS && !standalone() ? T('Zuerst zum Home-Bildschirm hinzufügen.') : T('Nicht möglich auf diesem Gerät.')); const r = await Notification.requestPermission(); toast(r === 'granted' ? T('Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.') : T('Nicht erlaubt.')); }
    if (k === 'export') exportBackup();
    if (k === 'import') $('#importPick').click();
    if (k === 'stats') { try { const j = await api('stats', { h: { 'X-Admin': me.admin } }); sheet(`<h2>${T('Server-Statistik')}</h2><p>${T('Postfächer: {0} (aktiv in 30 Tagen: {1})', j.postfaecher, j.aktiv30)}</p><p>${T('Wartende Pakete: {0} ({1})', j.pakete, fmtSize(j.paketBytes))}</p><p>${T('Dateien: {0} ({1})', j.dateien, fmtSize(j.dateiBytes))}</p><p>${T('Frist: {0} Tage · frei: {1}', j.frist, j.frei ? fmtSize(j.frei) : '?')}</p><p class="small">${T('Inhalte sieht auch der Admin nicht.')}</p>`); } catch (e) { toast(e.message); } }
    if (k === 'admincode') { sheet(`<h2>${T('Admin-Code')}</h2><p>${T('Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.')}</p><p class="mono" style="font-size:16px">${esc(me.admin)}</p>`); }
    if (k === 'rejoin') { if (!await ask(T('Neue Leute nur noch über dich?'), T('Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.'), T('Ja, so machen'), true)) return; const j = rid(24); try { await api('join', { method: 'POST', h: { 'X-Admin': me.admin }, body: j }); me.join = j; await saveMe(); if (EMB && EMB.onJoin) EMB.onJoin(j); toast(T('Erledigt: Neue Leute nur noch über dich.')); } catch (e) { toast(e.message); } }
    if (k === 'update') { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); toast(T('Geprüft. Neue Version wird beim nächsten Start aktiv.')); }
    if (k === 'wipe') { if (!await ask(T('Alles löschen?'), T('Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.'), T('Alles löschen'), true)) return; S.me = null; DB.db.close(); indexedDB.deleteDatabase(DBNAME); setTimeout(() => location.reload(), 300); }
  };
}

/* Sicherung: verschlüsselt mit Passwort (PBKDF2 600 000 Runden + AES-GCM) */
async function pwKey(pw, salt) { const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function exportBackup() {
  const pw = await prompt2(T('Passwort für die Sicherung'), T('Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos'), '', 'password'); if (!pw) return; if (pw.length < 8) return toast(T('Zu kurz.'));
  const withFiles = await ask(T('Fotos mitsichern?'), T('Mit Fotos und Sprachnotizen wird die Datei grösser.'), T('Mit Fotos'));
  toast(T('Sicherung wird erstellt …'));
  const me = Object.assign({}, S.me, { priv: await crypto.subtle.exportKey('jwk', S.me.priv) });
  const data = { v: 1, app: APP_NAME, at: Date.now(), me, contacts: [...S.contacts.values()].map(c => Object.assign({}, c, { key: undefined })), chats: [...S.chats.values()], msgs: await DB.all('msgs'), files: {} };
  if (withFiles) for (const k of await DB.keys('files')) { const b = await DB.get('files', k); data.files[k] = { t: b.type, d: b64.enc(new Uint8Array(await b.arrayBuffer())) }; }
  let raw = te.encode(JSON.stringify(data)); const salt = rnd(16), iv = rnd(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt), raw));
  const file = new File([te.encode('FBK1'), salt, iv, ct], `funkbox-sicherung-${new Date().toISOString().slice(0, 10)}.funkbox`, { type: 'application/octet-stream' });
  if (EMB && EMB.saveFile) { try { await EMB.saveFile(file); } catch (e) { toast(e.message || String(e)); } return; }
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function importBackup(file) {
  const u = new Uint8Array(await file.arrayBuffer()); if (td.decode(u.subarray(0, 4)) !== 'FBK1') return toast(T('Keine Funkbox-Sicherung.'));
  const pw = await prompt2(T('Passwort der Sicherung'), T('Passwort'), '', 'password'); if (!pw) return;
  let data; try { data = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(20, 32) }, await pwKey(pw, u.subarray(4, 20)), u.subarray(32)))); } catch (e) { return toast(T('Passwort falsch oder Datei beschädigt.')); }
  if (S.me && !await ask(T('Wiederherstellen?'), T('Alles auf diesem Gerät wird durch die Sicherung ersetzt.'), T('Ersetzen'), true)) return;
  for (const st of ['kv', 'contacts', 'chats', 'msgs', 'files', 'out']) await DB.clear(st);
  data.me.priv = await crypto.subtle.importKey('jwk', data.me.priv, EC, true, ['deriveBits']); await DB.put('kv', data.me, 'me'); S.me = data.me;
  for (const c of data.contacts) { const pk = await pairKeys(c.p); c.key = pk.key; c.hint = pk.hint; await DB.put('contacts', c); }
  for (const ch of data.chats) await DB.put('chats', ch);
  for (const m of data.msgs) await DB.put('msgs', m);
  for (const [k, f] of Object.entries(data.files || {})) await DB.put('files', new Blob([b64.dec(f.d)], { type: f.t }), k);
  toast(T('Wiederhergestellt.')); setTimeout(() => location.reload(), 600);
}

/* ---------- Start (Onboarding) ---------- */
/* App und Server sind dieselbe Datei. «?fb» trennt die Messenger-Anfragen von anderen Aufgaben derselben Datei (z. B. sync.php von David's APP); funkbox.php überliest es. */
const SERVER = () => window.FUNKBOX_TEST ? 'https://test.funkbox.local/funkbox.php' : location.origin + location.pathname + '?fb';
const pageUrl = s => String(s || '').replace(/([?&])fb(=[^&#]*)?(?=&|#|$)/, '$1').replace(/[?&]+$/, '');   /* Adresse der Seite zum Installieren */
const teamCard = b => (EMB && Array.isArray(EMB.team) ? EMB.team.find(x => x && x.b === b) : null) || null;
/* Teamkollegen aus David's APP als Kontakte übernehmen: Ihre Karten kommen verschlüsselt über den Abgleich der App */
async function importTeam(cards) {
  if (!S.me || !Array.isArray(cards)) return; if (EMB) EMB.team = cards; let any = false;
  for (const card of cards) {
    if (!card || typeof card.b !== 'string' || typeof card.p !== 'string' || typeof card.w !== 'string' || !/^https?:\/\//.test(card.s || '') || card.b === S.me.box) continue;
    const had = S.contacts.get(card.b);
    if (had && had.team && had.p === card.p && had.w === card.w && had.s === card.s && had.name === String(card.n || had.name).slice(0, 40)) continue;
    const c = await addContact(card, { verified: true, direct: true, noChat: true }); c.team = true; await DB.put('contacts', c);
    const ch = await ensureChat('c:' + c.id, { team: true }); if (!ch.team) { ch.team = true; await saveChat(ch); }
    if (!had || had.p !== card.p) { c.known = false; await sendObj([c], { t: 'hello', c: myCard(), team: true }); c.known = true; await DB.put('contacts', c); }
    any = true;
  }
  if (any) renderList();
}
window.funkboxTeam = cards => importTeam(cards);
/* Zurück-Taste der App: oberstes Fenster bzw. den Chat schliessen; false = nichts mehr zu schliessen */
window.funkboxBack = () => { const o = OV[OV.length - 1]; if (o) { ovClose(o, false); return true; } if (S.cur) { closeChat(); return true; } return false; };
window.funkboxOpen = id => { if (S.chats.has(id)) openChat(id); };
/* Die App zeigt den Messenger wieder: offenen Chat als gelesen markieren */
window.funkboxShown = async () => { const ch = S.cur && S.chats.get(S.cur); if (ch && ch.unread) { const id = S.cur; S.cur = null; await openChat(id); } };
function publishCard() { if (EMB && EMB.onCard && S.me) try { EMB.onCard(myCard()); } catch (e) { } }
/* In David's APP: kein Onboarding mit QR-Code, die App liefert Server, Name und Beitritts-Code */
function embedStart() {
  const d = document.createElement('div'); d.className = 'onb'; d.id = 'onb'; S.onb = d;
  const hero = `<div class="hero"><div class="signal" aria-hidden="true"><i></i><i></i><i></i><img src="?icon=192" alt=""></div><h1 class="wm">${T('Messenger')}</h1><p class="promise">${T('Sicher schreiben, nur unter euch.')}</p><div class="dial"></div></div>`;
  const msg = (h, p, btn) => { d.innerHTML = hero + `<div class="deck"><h2>${h}</h2><p>${p}</p>${btn ? `<button class="btn" data-a="go">${btn}</button>` : ''}</div>`; };
  document.body.appendChild(d);
  if (!EMB.server) return msg(T('Noch kein Server'), T('Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.'));
  if (!EMB.join) return msg(T('Noch nicht eingerichtet'), T('Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.'));
  const go = async () => {
    msg(T('Einen Moment …'), T('Dein Postfach wird eingerichtet.'));
    try { const reg = await register(EMB.server, EMB.join); await makeMe(EMB.name || T('Ich'), EMB.server, EMB.join, reg); await boot(); publishCard(); importTeam(EMB.team || []); }
    catch (e) { msg(T('Das hat nicht geklappt'), esc(e.status === 403 ? T('Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.') : e.message), T('Nochmals versuchen')); }
  };
  d.onclick = e => { if (e.target.closest('[data-a=go]')) go(); };
  go();
}
let installEvt = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; const b = document.getElementById('instBtn'); if (b) b.classList.remove('hide'); });
/* Einfaches Linienbild: so installiert man auf dem iPhone */
/* Linienbild: so kommt Funkbox auf dem iPhone auf den Home-Bildschirm (iOS 26: Teilen steckt hinter ⋯) */
const HOWTO_IOS = `<svg class="howto" viewBox="0 0 340 112" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui,sans-serif">
<rect x="4" y="8" width="96" height="96" rx="16"/><rect x="14" y="74" width="54" height="20" rx="10"/><circle cx="84" cy="84" r="10"/><g fill="currentColor" stroke="none"><circle cx="80" cy="84" r="1.6"/><circle cx="84" cy="84" r="1.6"/><circle cx="88" cy="84" r="1.6"/></g><circle cx="84" cy="84" r="15" stroke="#ffb238" stroke-width="2.6"/>
<path d="M106 56h12M114 52l4 4-4 4"/>
<rect x="124" y="8" width="96" height="96" rx="12"/><path d="M124 38h96M124 70h96"/><rect x="128" y="42" width="88" height="24" rx="6" stroke="#ffb238" stroke-width="2.6"/><path d="M140 59v-9M136 53l4-4 4 4M135 55v6h10v-6"/><text x="152" y="58" font-size="11.5" fill="currentColor" stroke="none">Teilen</text>
<path d="M226 56h12M234 52l4 4-4 4"/>
<rect x="244" y="8" width="92" height="96" rx="12"/><path d="M244 38h92M244 70h92"/><rect x="248" y="42" width="84" height="24" rx="6" stroke="#ffb238" stroke-width="2.6"/><rect x="254" y="48" width="12" height="12" rx="3"/><path d="M260 51v6M257 54h6"/><text x="270" y="52" font-size="9" fill="currentColor" stroke="none">Zum Home-</text><text x="270" y="62" font-size="9" fill="currentColor" stroke="none">Bildschirm</text></svg>`;
function onboarding(invite) {
  const d = document.createElement('div'); d.className = 'onb'; d.id = 'onb'; S.onb = d;
  const iosBrowser = isIOS && !standalone() && !window.FUNKBOX_TEST;
  const hero = `<div class="hero"><div class="signal" aria-hidden="true"><i></i><i></i><i></i><img src="?icon=192" alt=""></div>
    <h1 class="wm">Funkbox</h1><p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>
    ${invite ? `<div class="chip">${ico('invite')} ${T('Einladung von {0}', esc(invite.n))}</div>` : `<ul class="facts"><li>${ico('lock')} ${T('Niemand liest mit, auch der Server nicht')}</li><li>${ico('invite')} ${T('Nur wer eingeladen ist, kommt rein')}</li><li>${ico('nophone')} ${T('Ohne Telefonnummer')}</li></ul>`}
    <div class="dial"></div></div>`;
  if (iosBrowser) {   /* iPhone im Browser: zuerst installieren, sonst nichts */
    d.innerHTML = hero + `<div class="deck"><h2>${T('Zuerst auf den Home-Bildschirm')}</h2><p>${T('So bleiben deine Chats sicher auf dem iPhone.')}</p>${HOWTO_IOS.replace('>Teilen<', '>' + T('Teilen') + '<').replace('>Zum Home-<', '>' + T('Zum Home-') + '<').replace('>Bildschirm<', '>' + T('Bildschirm') + '<')}
      <ol><li><span>${T('Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.')}<span class="alt">${T('Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).')}</span></span></li>
      <li><span>${T('<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.')}</span></li>
      <li><span>${T('Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.')}</span></li></ol></div>`;
    document.body.appendChild(d); return;
  }
  const userDeck = (nm = '') => `<h2>${T('Wie heisst du?')}</h2><p>${T('Diesen Namen sehen deine Kontakte.')}</p>
    <label class="fld"><input id="nm" maxlength="40" autocomplete="nickname" placeholder="${T('Vorname')}" value="${esc(nm)}" aria-label="${T('Dein Name')}"></label>
    ${invite ? `<button class="btn" data-a="join">${ico('invite')} ${T('Beitreten')}</button>` : `<button class="btn" data-a="scan">${ico('scan')} ${T('Einladung scannen')}</button>
    <div class="links"><a href="#" data-a="paste">${T('Link statt QR-Code')}</a>&emsp;<a href="#" data-a="restore">${T('Sicherung laden')}</a></div>`}
    ${!standalone() ? `<button class="btn sec${installEvt ? '' : ' hide'}" id="instBtn">${ico('save')} ${T('Als App installieren')}</button>` : ''}
    <label class="fld" style="margin-top:14px"><select id="onbLang" aria-label="${T('Sprache')}">${LANGS.map(l => `<option value="${l}"${l === LANG ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label>`;
  const adminDeck = (nm = '') => `<div class="key">${ico('key')}</div><h2>${T('Dieser Server ist noch frei')}</h2><p>${T('Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.')}</p>
    <label class="fld"><input id="nm" maxlength="40" autocomplete="nickname" placeholder="${T('Dein Vorname')}" value="${esc(nm)}" aria-label="${T('Dein Name')}"></label>
    <button class="btn" data-a="admin">${ico('server')} ${T('Server einrichten')}</button>
    <div class="links"><a href="#" data-a="restore">${T('Sicherung laden')}</a></div>`;
  const appDeck = () => `<div class="key">${ico('key')}</div><h2>${T('Noch nicht eingerichtet')}</h2><p>${T('Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).')}</p>`;
  d.innerHTML = hero + `<div class="deck" id="deck">${userDeck()}</div>`;
  document.body.appendChild(d);
  d.addEventListener('change', e => { if (e.target.id === 'onbLang') { try { localStorage.setItem('funkbox-lang', e.target.value); } catch (x) { } location.reload(); } });
  api('ping', { server: SERVER() }).then(p => { if (!p.eingerichtet && !invite) { const nm = d.querySelector('#nm') ? d.querySelector('#nm').value : ''; d.querySelector('#deck').innerHTML = p.app ? appDeck() : adminDeck(nm); } }).catch(() => { });
  const name = () => { const n = d.querySelector('#nm').value.trim(); if (!n) { toast(T('Gib zuerst deinen Namen ein.')); d.querySelector('#nm').focus(); } return n; };
  d.onclick = async e => {
    const a = e.target.closest('[data-a],#instBtn'); if (!a) return; e.preventDefault();
    if (a.id === 'instBtn') { if (installEvt) { installEvt.prompt(); installEvt = null; a.classList.add('hide'); } return; }
    const k = a.dataset.a;
    if (k === 'restore') { $('#importPick').click(); return; }
    const n = name(); if (!n) return;
    if (k === 'join') join(n, invite, a);
    if (k === 'scan') scanner(t => { const c = parseInvite(t); if (!c || !c.j) return toast(T('Das ist keine Funkbox-Einladung.')); join(n, c, a, true); });
    if (k === 'paste') { const t = await prompt2(T('Einladungslink'), T('Link hier einfügen')); const c = parseInvite(t); if (!c || !c.j) return toast(T('Das ist keine Funkbox-Einladung.')); join(n, c, a, false); }
    if (k === 'admin') adminSetup(n, a);
  };
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nm') { const b = d.querySelector('[data-a=join],[data-a=admin],[data-a=scan]'); if (b) b.click(); } });
}
async function makeMe(name, server, join, reg) {
  const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  S.me = { name, server, join, box: reg.box, rk: reg.rk, wk: reg.wk, priv: kp.privateKey, pub: b64u.enc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), lastSeq: 0, created: Date.now(), receipts: true, noGps: true };
  await saveMe(); try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { }
}
async function join(n, card, btn, scanned = true) {
  btn.disabled = true; btn.textContent = T('Verbinde …');
  try { const reg = await register(card.s, card.j); await makeMe(n, card.s, card.j, reg); await boot(); await acceptInvite(card, scanned); }
  catch (e) { btn.disabled = false; btn.textContent = T('Nochmals versuchen'); toast(e.status === 403 ? T('Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.') : T('Fehler: {0}', e.message), 5000); }
}
async function adminSetup(n, btn) {
  const su = SERVER(), ac = rid(24); btn.disabled = true; btn.textContent = T('Richte ein …');
  try {
    const p = await api('ping', { server: su });
    await api('setup', { method: 'POST', server: su, h: { 'X-Admin': ac } });
    const j = rid(24); await api('join', { method: 'POST', server: su, h: { 'X-Admin': ac }, body: j });
    const reg = await register(su, j); await makeMe(n, su, j, reg); S.me.admin = ac; await saveMe();
    await boot(); showMyQr(true);
  } catch (e) {
    btn.disabled = false; btn.textContent = T('Nochmals versuchen');
    toast(e.code === 'frist' ? T('Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.') : e.code === 'zugang' ? T('Dieser Server hat schon einen Admin.') : T('Fehler: {0}', e.message), 6000);
  }
}

/* ---------- Ereignisse ---------- */
function wireUi() {
  $('#chatList').onclick = e => { const r = e.target.closest('[data-chat]'); if (r) openChat(r.dataset.chat); const em = e.target.closest('[data-empty]'); if (em) em.dataset.empty === 'qr' ? showMyQr() : scanContact(); };
  $('#q').oninput = renderList;
  $('#btnNew').onclick = newSheet; $('#btnScan').onclick = () => scanContact(); $('#btnMenu').onclick = settings;
  $('#btnBack').onclick = () => EMB ? window.funkboxBack() : history.back(); $('#btnChatMenu').onclick = chatMenu;
  $('#chatHead').onclick = () => { const ch = S.chats.get(S.cur); if (ch) ch.type === 'g' ? groupPage(ch.id) : contactPage(ch.id.slice(2)); };
  $('#btnAttach').onclick = attachSheet; $('#btnCam').onclick = openCamera;
  $('#photoPick').onchange = e => { previewSend([...e.target.files]); e.target.value = ''; };
  $('#filePick').onchange = e => { previewSend([...e.target.files]); e.target.value = ''; };
  const txt = $('#txt');
  txt.oninput = () => { txt.style.height = 'auto'; txt.style.height = Math.min(140, txt.scrollHeight) + 'px'; updSendBtn(); $('#btnCam').classList.toggle('hide', txt.value.trim().length > 0); };
  txt.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); doSend(); } };
  function doSend() { const x = txt.value.trim(); if (!x || !S.cur) return; txt.value = ''; txt.oninput(); sendText(S.chats.get(S.cur), x); }
  const sb = $('#btnSend'); let start = null;
  sb.addEventListener('pointerdown', async e => {
    if (sb.dataset.mode === 'send') return; if (rec.on && rec.locked) return;
    e.preventDefault(); start = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { sb.setPointerCapture(e.pointerId); } catch (er) { }
    const ok = await recStart(); if (!ok) start = null; else if (!start) { rec.locked = false; recStop(true); }
  });
  sb.addEventListener('pointermove', e => {
    if (!rec.on || rec.locked || !start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (dx < -90) { rec.cancel = true; start = null; recStop(false); toast('Verworfen'); }
    else if (dy < -80) { rec.locked = true; start = null; $('#lockHint').classList.add('hide'); $('#recHint').textContent = T('Aufnahme läuft'); $('#recCancel').classList.remove('hide'); updSendBtn(); }
    else $('#recHint').style.opacity = String(1 + dx / 120);
  });
  const up = () => { if (!start) return; start = null; if (rec.on && !rec.locked) recStop(true); };
  sb.addEventListener('pointerup', up); sb.addEventListener('pointercancel', () => { if (rec.on && !rec.locked) { rec.cancel = true; recStop(false); } start = null; });
  sb.addEventListener('click', () => { if (sb.dataset.mode === 'send') doSend(); else if (rec.on && rec.locked) { rec.locked = false; recStop(true); } });
  $('#recCancel').onclick = () => { rec.cancel = true; rec.locked = false; recStop(false); };
  /* Nachrichten: lange drücken = Menü, nach rechts wischen = antworten */
  const box = $('#msgs'); let lp = null, sw = null;
  box.addEventListener('contextmenu', e => { const m = e.target.closest('.m'); if (m) { e.preventDefault(); msgMenu(m, e.clientX, e.clientY); } });
  box.addEventListener('touchstart', e => { const m = e.target.closest('.m'); if (!m) return; const t = e.touches[0]; sw = { el: m, x: t.clientX, y: t.clientY, dx: 0 }; lp = setTimeout(() => { if (sw && Math.abs(sw.dx) < 8) { if (navigator.vibrate) navigator.vibrate(15); msgMenu(m, t.clientX, t.clientY); sw = null; } }, 480); }, { passive: true });
  box.addEventListener('touchmove', e => { if (!sw) return; const t = e.touches[0]; sw.dx = t.clientX - sw.x; if (Math.abs(t.clientY - sw.y) > 12) { clearTimeout(lp); sw.el.style.transform = ''; sw = null; return; } if (sw.dx > 6) { clearTimeout(lp); sw.el.style.transform = `translateX(${Math.min(80, sw.dx)}px)`; } }, { passive: true });
  box.addEventListener('touchend', async () => { clearTimeout(lp); if (!sw) return; const s = sw; sw = null; s.el.style.transform = ''; if (s.dx > 60) { const m = await DB.get('msgs', s.el.dataset.id); if (m && !m.sys && !m.del) setReply(m); } });
  box.addEventListener('click', async e => {
    if (e.target.closest('a')) return;
    const vb = e.target.closest('.voice'); if (vb) { if (e.target.closest('.sp')) { player.rate = player.rate === 1 ? 1.5 : player.rate === 1.5 ? 2 : 1; if (player.a) player.a.playbackRate = player.rate; document.querySelectorAll('.voice .sp').forEach(x => x.textContent = player.rate + '×'); return; } playVoice(vb); return; }
    const im = e.target.closest('[data-img]'); if (im) { const m = await DB.get('msgs', im.closest('.m').dataset.id); if (m) { const f = m.f.find(x => x.b === im.dataset.img); if (f && f.err) { f.err = null; fetchFile(m, f); return; } viewer(m, im.dataset.img); } return; }
    const fb = e.target.closest('[data-file]'); if (fb) { const m = await DB.get('msgs', fb.closest('.m').dataset.id); const f = m.f.find(x => x.b === fb.dataset.file); if (await DB.get('files', f.b)) saveFiles({ f: [f] }); else fetchFile(m, f); return; }
    const q = e.target.closest('[data-jump]'); if (q) { const t = document.querySelector(`.m[data-id="${CSS.escape(q.dataset.jump)}"]`); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.style.outline = '2px solid var(--acc2)'; setTimeout(() => t.style.outline = '', 1200); } }
  });
  window.addEventListener('popstate', () => { if (S.cur && location.hash !== '#chat') closeChat(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); if (S.cur) markRead(S.chats.get(S.cur)); } });
  window.addEventListener('online', () => { poll(); kickOut(); });
}

/* ---------- Hauptschleife ---------- */
let lastPoll = 0;
function loop() {
  const now = Date.now(); const iv = document.hidden ? 30000 : S.cur ? 3000 : 5000;
  if (now - lastPoll >= iv && S.me) { lastPoll = now; poll(); }
}
async function cleanup() {
  const now = Date.now();
  for (const ch of S.chats.values()) { if (!ch.exp && !ch.hadExp) continue; ch.hadExp = true; for (const m of await DB.byChat(ch.id)) if (m.exp && m.exp < now) { await wipeMsg(m, false); } }
}
async function boot() {
  if (S.onb) { S.onb.remove(); S.onb = null; }
  for (const c of await DB.all('contacts')) { S.contacts.set(c.id, c); S.byHint.set(c.hint, c); }
  for (const ch of await DB.all('chats')) S.chats.set(ch.id, ch);
  S.pendingUp = new Set((await DB.all('msgs')).filter(m => m.up).map(m => m.id));
  wireUi(); renderList(); updSendBtn(); badge(); if (EMB) { publishCard(); importTeam(EMB.team || []); }
  setInterval(loop, 1000); setInterval(cleanup, 30000); poll(); cleanup();
}
/* Feste Texte aus index.html übersetzen */
function l10nStatic() {
  if (LANG === 'de') return;
  document.querySelectorAll('[aria-label],[placeholder]').forEach(e => { for (const k of ['aria-label', 'placeholder']) if (e.hasAttribute(k)) e.setAttribute(k, T(e.getAttribute(k))); });
  const nc = $('#noChat p'); if (nc) nc.innerHTML = T(nc.innerHTML); const rh = $('#recHint'); if (rh) rh.textContent = T(rh.textContent);
}
async function main() {
  l10nStatic();
  try { await DB.open(); } catch (e) { document.body.innerHTML = `<p style="padding:30px">${T('Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.')}</p>`; return; }
  if (!EMB && 'serviceWorker' in navigator && !window.FUNKBOX_TEST) {
    navigator.serviceWorker.register('?sw').then(r => { r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(T('Neue Version bereit – App neu öffnen.'), 5000); }); }); }).catch(() => { });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.chat && S.chats.has(e.data.chat)) openChat(e.data.chat); });
  }
  $('#importPick').onchange = e => { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
  let invite = null; if (location.hash.startsWith('#i=')) { invite = parseInvite(location.hash); history.replaceState(null, '', location.pathname); }
  S.me = await DB.get('kv', 'me');
  if (!S.me) return EMB ? embedStart() : onboarding(invite);
  await boot();
  if (invite && invite.b !== S.me.box) { if (await ask(T('Kontakt hinzufügen?'), T('<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.', esc(invite.n)), T('Hinzufügen'))) acceptInvite(invite, false); }
  const q = new URLSearchParams(location.search).get('chat'); if (q && S.chats.has(q)) openChat(q);
}
main();

FBX_APP_END; }
function funkbox_js_l10n() { return <<<'FBX_L10N_END'
window.FUNKBOX_L10N={"en":{"Text {0}":"Text {0}","Heute":"Today","Gestern":"Yesterday","Antwort des Servers unlesbar (läuft PHP?)":"Server reply unreadable (is PHP running?)","Fehler {0}":"Error {0}","Der Server kennt dieses Postfach nicht (mehr).":"The server does not know this mailbox (any more).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"No connection to the server – messages wait and go out as soon as it works again.","Du":"You","Unbekannt":"Unknown","Gruppe":"Group","Nicht zustellbar: {0}":"Not deliverable: {0}","Nachricht gelöscht":"Message deleted","Sprachnotiz":"Voice note","{0} Videos":"{0} videos","Video":"Video","{0} Fotos":"{0} photos","Foto":"Photo","{0} Fotos und Videos":"{0} photos and videos","nicht mehr auf dem Server":"no longer on the server","Laden fehlgeschlagen":"Loading failed","Datei":"File","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} scanned your QR code. Compare the safety number to be sure.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Warning: the key of {0} has changed. Confirm again!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} turned on disappearing messages ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} turned off disappearing messages.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"{0} created the group «{1}».","{0} hat {1} hinzugefügt.":"{0} added {1}.","Du wurdest aus der Gruppe entfernt.":"You were removed from the group.","{0} hat {1} entfernt.":"{0} removed {1}.","{0} hat die Gruppe verlassen.":"{0} left the group.","Du hast die Gruppe «{0}» erstellt.":"You created the group «{0}».","Neue Nachricht":"New message","Nichts gefunden für «{0}».":"Nothing found for «{0}».","Noch niemand auf Empfang":"Nobody on air yet","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Meet briefly: one person shows their QR code, the other scans it. Done.","Meinen QR-Code zeigen":"Show my QR code","QR-Code scannen":"Scan QR code","Team":"Team","Du bist nicht mehr Mitglied":"You are no longer a member","Verschlüsselt und bestätigt":"Encrypted and confirmed","Verschlüsselt, noch nicht bestätigt":"Encrypted, not yet confirmed","Du hast diese Nachricht gelöscht":"You deleted this message","Diese Nachricht wurde gelöscht":"This message was deleted","DATEI":"FILE","lädt …":"loading …","wird gesendet":"sending","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Messages, photos and voice notes are end-to-end encrypted. The server only sees scrambled data and deletes it after 140 days at the latest.","Selbstlöschend: {0}":"Disappearing: {0}","Sprachnotiz wird geladen …":"Loading voice note …","Abspielen nicht möglich: {0} (Format {1})":"Cannot play: {0} (format {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"This device cannot record voice notes.","Kein Zugriff aufs Mikrofon.":"No access to the microphone.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Microphone ready – now press and hold to record.","‹ Wischen zum Abbrechen":"‹ Swipe to cancel","Abbrechen":"Cancel","✔ Fertig – du bist der Admin":"✔ Done – you are the admin","Mein QR-Code":"My QR code","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Now you can invite people. Meet up, the other person installs Funkbox and scans this code.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"The other person taps <b>Scan invitation</b> (new) in their Funkbox or the scan icon at the top and scans this code.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"You can always find the code under <b>+</b> → <b>My QR code</b>.","Als Link schicken":"Send as link","Schliessen":"Close","Link statt QR-Code?":"Link instead of QR code?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Someone could intercept and replace a link on the way. You only notice if you later compare the <b>safety number</b>. Scanning in person is safer.","Trotzdem teilen":"Share anyway","Schreib mir sicher über {0}:":"Write to me securely via {0}:","Link kopiert":"Link copied","Kamera wird gestartet …":"Starting camera …","Aus einem Bild lesen":"Read from an image","Einladungslink einfügen":"Paste invitation link","Einladungslink":"Invitation link","Link einfügen":"Paste link","Kein QR-Code im Bild gefunden.":"No QR code found in the image.","Bild nicht lesbar.":"Image not readable.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"No camera access. You can also read the code from an image or paste the link.","Halte den QR-Code in den Rahmen.":"Hold the QR code inside the frame.","Das ist kein Funkbox-Code.":"This is not a Funkbox code.","Das ist der Code einer anderen Person.":"This is another person's code.","Achtung":"Warning","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"The scanned key does <b>not</b> match the saved one. Someone may have got in between. Not confirmed.","✔ Bestätigt: Schlüssel stimmt.":"✔ Confirmed: key matches.","Das ist dein eigener Code.":"This is your own code.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"You added {0} by QR code. The key is confirmed.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"You added {0} via a link. Compare the safety number.","{0} aktualisiert":"{0} updated","{0} hinzugefügt":"{0} added","Neu":"New","Mein QR-Code zeigen":"Show my QR code","Jemand scannt dich – fertig":"Someone scans you – done","Kontakt hinzufügen":"Add contact","Neue Gruppe":"New group","aus deinen Kontakten":"from your contacts","Kontakte":"Contacts","bestätigt":"confirmed","nicht bestätigt":"not confirmed","Noch keine Kontakte.":"No contacts yet.","Alle Kontakte sind schon drin.":"All contacts are already in.","Füge zuerst Kontakte hinzu (QR-Code).":"Add contacts first (QR code).","Mitglieder hinzufügen":"Add members","Name der Gruppe":"Group name","Hinzufügen":"Add","Gruppe erstellen":"Create group","Wähle mindestens eine Person.":"Choose at least one person.","Du hast {0} hinzugefügt.":"You added {0}.","Gib der Gruppe einen Namen.":"Give the group a name.","nennt sich «{0}»":"calls themselves «{0}»","Sicherheitsnummer":"Safety number","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Compare these numbers on both phones – or scan each other. If they match, nobody is listening in.","Schlüssel hat sich geändert":"Key has changed","noch nicht bestätigt":"not yet confirmed","Code scannen und bestätigen":"Scan code and confirm","Zahlen stimmen überein":"Numbers match","Umbenennen (nur bei dir)":"Rename (only for you)","Selbstlöschende Nachrichten":"Disappearing messages","Kontakt und Chat löschen":"Delete contact and chat","Server":"Server","bekannt über eine Gruppe":"known through a group","Bestätigt":"Confirmed","Umbenennen":"Rename","Name, den nur du siehst":"Name only you see","Kontakt löschen?":"Delete contact?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Chat, photos and key of this contact are deleted on this device.","Löschen":"Delete","{0} Mitglieder":"{0} members","Mitglieder":"Members","nicht selbst bestätigt":"not confirmed yourself","Gruppe umbenennen":"Rename group","Gruppe löschen":"Delete group","Gruppe verlassen":"Leave group","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"You know members you have not scanned yourself through the group admin. For full security: compare the safety number (tap the member).","Entfernen?":"Remove?","{0} aus der Gruppe entfernen?":"Remove {0} from the group?","Entfernen":"Remove","Du hast {0} entfernt.":"You removed {0}.","Name":"Name","Gruppe verlassen?":"Leave group?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"You will no longer receive messages from this group.","Verlassen":"Leave","Du hast die Gruppe verlassen.":"You left the group.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"New messages in this chat disappear after the chosen time – for everyone.","Speichern":"Save","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"You turned on disappearing messages ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"You turned off disappearing messages.","Gruppen-Info":"Group info","Kontakt-Info und Sicherheitsnummer":"Contact info and safety number","Nicht mehr anheften":"Unpin","Chat anheften":"Pin chat","Chat leeren":"Clear chat","Chat leeren?":"Clear chat?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"All messages and photos of this chat are deleted on this device.","Leeren":"Clear","Antworten":"Reply","Kopieren":"Copy","Speichern / Teilen":"Save / share","Info":"Info","Für mich löschen":"Delete for me","Für alle löschen":"Delete for everyone","Kopiert":"Copied","Nachricht":"Message","Gesendet: {0}":"Sent: {0}","Zugestellt: {0} von {1}":"Delivered: {0} of {1}","Gelesen: {0} von {1}":"Read: {0} of {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Read» only appears if the other side has turned on read receipts.","Für alle löschen?":"Delete for everyone?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"The message is replaced by «deleted» for everyone. Whoever has already seen it has seen it.","sprachnotiz":"voice-note","Noch nicht geladen.":"Not loaded yet.","{0} von {1}":"{0} of {1}","Speichern oder teilen":"Save or share","Wird geladen …":"Loading …","Anhängen":"Attach","Galerie":"Gallery","Kamera":"Camera","Dokument":"Document","Fotos und Videos gehen in Originalgrösse raus.":"Photos and videos are sent in original size.","Verwerfen":"Discard","An {0}":"To {0}","Bildtext hinzufügen":"Add a caption","Senden":"Send","Foto in Originalgrösse":"Photo in original size","Licht":"Light","Aus der Galerie":"From the gallery","Auslöser":"Shutter","Kamera wechseln":"Switch camera","Tippen für ein Foto, halten für ein Video":"Tap for a photo, hold for a video","Tippen zum Starten, nochmals tippen zum Stoppen":"Tap to start, tap again to stop","Ohne Mikrofon: Videos haben keinen Ton.":"Without microphone: videos have no sound.","Kamera nicht erreichbar":"Camera not available","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Allow Funkbox to access the camera in the phone settings. Or take the photo with the camera app:","Kamera-App öffnen":"Open camera app","Videos aufnehmen geht auf diesem Gerät nicht.":"Recording videos is not possible on this device.","Zu kurz – länger gedrückt halten.":"Too short – hold longer.","Einstellungen":"Settings","Name ändern":"Change name","Sprache":"Language","Datenschutz":"Privacy","Lesebestätigungen senden":"Send read receipts","Standort (GPS) aus Fotos entfernen":"Remove location (GPS) from photos","Text in Benachrichtigungen zeigen":"Show text in notifications","Benachrichtigungen erlauben":"Allow notifications","Sicherung":"Backup","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Important on iPhone: Safari may delete data. Back up regularly – the file is encrypted with your password.","Sicherung erstellen":"Create backup","Sicherung wiederherstellen":"Restore backup","du bist Admin":"you are admin","wird geprüft …":"checking …","Statistik (Admin)":"Statistics (admin)","Neue Leute nur noch über mich":"New people only through me","Über":"About","Version":"Version","gemeinfrei (The Unlicense)":"public domain (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Encryption: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Packets padded to fixed sizes.","Nach Update suchen":"Check for update","Alles auf diesem Gerät löschen":"Delete everything on this device","erreichbar · Pakete werden nach {0} Tagen gelöscht":"reachable · packets are deleted after {0} days","Dein Name":"Your name","So sehen dich neue Kontakte":"This is how new contacts see you","Zuerst zum Home-Bildschirm hinzufügen.":"First add to the home screen.","Nicht möglich auf diesem Gerät.":"Not possible on this device.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Allowed. Note: without push only while the app is open.","Nicht erlaubt.":"Not allowed.","Server-Statistik":"Server statistics","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Mailboxes: {0} (active in 30 days: {1})","Wartende Pakete: {0} ({1})":"Waiting packets: {0} ({1})","Dateien: {0} ({1})":"Files: {0} ({1})","Frist: {0} Tage · frei: {1}":"Retention: {0} days · free: {1}","Inhalte sieht auch der Admin nicht.":"Not even the admin sees the contents.","Admin-Code":"Admin code","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Only for you. Never pass it on. With it you set up the server and manage joining.","Neue Leute nur noch über dich?":"New people only through you?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"From now on only people who scan <b>your</b> QR code can join. All existing chats continue normally.","Ja, so machen":"Yes, do it","Erledigt: Neue Leute nur noch über dich.":"Done: new people only through you.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Checked. The new version becomes active at the next start.","Alles löschen?":"Delete everything?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Keys, contacts, chats and photos on this device are deleted. Without a backup this is final.","Alles löschen":"Delete everything","Passwort für die Sicherung":"Password for the backup","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"At least 8 characters – without a password the backup is worthless","Zu kurz.":"Too short.","Fotos mitsichern?":"Include photos?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"With photos and voice notes the file gets bigger.","Mit Fotos":"With photos","Sicherung wird erstellt …":"Creating backup …","Keine Funkbox-Sicherung.":"Not a Funkbox backup.","Passwort der Sicherung":"Backup password","Passwort":"Password","Passwort falsch oder Datei beschädigt.":"Wrong password or damaged file.","Wiederherstellen?":"Restore?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Everything on this device is replaced by the backup.","Ersetzen":"Replace","Wiederhergestellt.":"Restored.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Write securely, just among yourselves.","Noch kein Server":"No server yet","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"The messenger runs over the app's sync.php. The admin sets it up under Admin › Sync & devices.","Noch nicht eingerichtet":"Not set up yet","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"The admin turns on the messenger under Admin › Sync & devices › Messenger. Then sync once.","Einen Moment …":"One moment …","Dein Postfach wird eingerichtet.":"Your mailbox is being set up.","Ich":"Me","Das hat nicht geklappt":"That did not work","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"The join code is no longer valid. Please sync first.","Nochmals versuchen":"Try again","Einladung von {0}":"Invitation from {0}","Niemand liest mit, auch der Server nicht":"Nobody reads along, not even the server","Nur wer eingeladen ist, kommt rein":"Only those invited get in","Ohne Telefonnummer":"No phone number","Zuerst auf den Home-Bildschirm":"First to the home screen","So bleiben deine Chats sicher auf dem iPhone.":"This keeps your chats safe on the iPhone.","Teilen":"Share","Zum Home-":"Add to Home","Bildschirm":"Screen","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Tap <b>⋯</b> at the bottom right, then <b>Share</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Older iPhones: tap Share directly (square with arrow).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Choose <b>Add to Home Screen</b> and tap <b>Add</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Close Safari and open <b>Funkbox</b> with the new icon.","Wie heisst du?":"What is your name?","Diesen Namen sehen deine Kontakte.":"Your contacts see this name.","Vorname":"First name","Beitreten":"Join","Einladung scannen":"Scan invitation","Link statt QR-Code":"Link instead of QR code","Sicherung laden":"Load backup","Als App installieren":"Install as app","Dieser Server ist noch frei":"This server is still free","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"You set it up first and become admin. This works only once.","Dein Vorname":"Your first name","Server einrichten":"Set up server","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"This messenger belongs to David’s APP. The admin turns it on there: Admin › Sync & devices › Messenger. After that you need an invitation (QR code).","Gib zuerst deinen Namen ein.":"Enter your name first.","Das ist keine Funkbox-Einladung.":"This is not a Funkbox invitation.","Link hier einfügen":"Paste link here","Verbinde …":"Connecting …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"The invitation is no longer valid. Ask for a new QR code.","Fehler: {0}":"Error: {0}","Richte ein …":"Setting up …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Too late: upload funkbox.php again, then set it up right away.","Dieser Server hat schon einen Admin.":"This server already has an admin.","Aufnahme läuft":"Recording","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Storage not available (private browsing?). Funkbox needs IndexedDB.","Neue Version bereit – App neu öffnen.":"New version ready – reopen the app.","Kontakt hinzufügen?":"Add contact?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Add <b>{0}</b> via a link? Compare the safety number afterwards.","Kein Zugang.":"No access.","Auf dem Server fehlt das Schreibrecht.":"The server lacks write permission.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"The admin code is too short (at least 20 characters).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"The admin sets up the messenger in David’s APP (Admin › Sync & devices).","Der Server ist voll.":"The server is full.","Zu viele neue Postfächer heute.":"Too many new mailboxes today.","Dieses Postfach gibt es schon.":"This mailbox already exists.","Die Datei ist nicht mehr auf dem Server.":"The file is no longer on the server.","Das Paket ist zu gross.":"The packet is too large.","Das Postfach ist voll.":"The mailbox is full.","Ein Teil ist zu gross für den Server.":"A part is too large for the server.","Auf dem Server ist kaum noch Platz.":"There is hardly any space left on the server.","Unbekannte Anfrage.":"Unknown request.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Setup is only open for 3 days after uploading: upload funkbox.php again.","Neu: Kontakt, QR-Code oder Gruppe":"New: contact, QR code or group","Senden oder Sprachnotiz":"Send or voice note","Suchen":"Search","Zurück":"Back","Kamera: Foto oder Video":"Camera: photo or video","Chat-Menü":"Chat menu","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Choose a chat on the left.<br>Everything is end-to-end encrypted."},"fr":{"Text {0}":"Texte {0}","Heute":"Aujourd’hui","Gestern":"Hier","Antwort des Servers unlesbar (läuft PHP?)":"Réponse du serveur illisible (PHP fonctionne-t-il ?)","Fehler {0}":"Erreur {0}","Der Server kennt dieses Postfach nicht (mehr).":"Le serveur ne connaît pas (plus) cette boîte.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Pas de connexion au serveur – les messages attendent et partent dès que ça remarche.","Du":"Toi","Unbekannt":"Inconnu","Gruppe":"Groupe","Nicht zustellbar: {0}":"Non distribuable : {0}","Nachricht gelöscht":"Message supprimé","Sprachnotiz":"Message vocal","{0} Videos":"{0} vidéos","Video":"Vidéo","{0} Fotos":"{0} photos","Foto":"Photo","{0} Fotos und Videos":"{0} photos et vidéos","nicht mehr auf dem Server":"n’est plus sur le serveur","Laden fehlgeschlagen":"Échec du chargement","Datei":"Fichier","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} a scanné ton code QR. Comparez le numéro de sécurité pour être sûrs.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Attention : la clé de {0} a changé. Confirme à nouveau !","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} a activé les messages éphémères ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} a désactivé les messages éphémères.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"{0} a créé le groupe «{1}».","{0} hat {1} hinzugefügt.":"{0} a ajouté {1}.","Du wurdest aus der Gruppe entfernt.":"Tu as été retiré du groupe.","{0} hat {1} entfernt.":"{0} a retiré {1}.","{0} hat die Gruppe verlassen.":"{0} a quitté le groupe.","Du hast die Gruppe «{0}» erstellt.":"Tu as créé le groupe «{0}».","Neue Nachricht":"Nouveau message","Nichts gefunden für «{0}».":"Rien trouvé pour «{0}».","Noch niemand auf Empfang":"Personne en ligne pour l’instant","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Retrouvez-vous un instant : une personne montre son code QR, l’autre le scanne. C’est tout.","Meinen QR-Code zeigen":"Afficher mon code QR","QR-Code scannen":"Scanner un code QR","Team":"Équipe","Du bist nicht mehr Mitglied":"Tu n’es plus membre","Verschlüsselt und bestätigt":"Chiffré et confirmé","Verschlüsselt, noch nicht bestätigt":"Chiffré, pas encore confirmé","Du hast diese Nachricht gelöscht":"Tu as supprimé ce message","Diese Nachricht wurde gelöscht":"Ce message a été supprimé","DATEI":"FICHIER","lädt …":"chargement …","wird gesendet":"envoi en cours","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Les messages, photos et messages vocaux sont chiffrés de bout en bout. Le serveur ne voit que des données brouillées et les supprime au plus tard après 140 jours.","Selbstlöschend: {0}":"Éphémère : {0}","Sprachnotiz wird geladen …":"Chargement du message vocal …","Abspielen nicht möglich: {0} (Format {1})":"Lecture impossible : {0} (format {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Cet appareil ne peut pas enregistrer de messages vocaux.","Kein Zugriff aufs Mikrofon.":"Pas d’accès au micro.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Micro prêt – maintenant maintiens appuyé pour enregistrer.","‹ Wischen zum Abbrechen":"‹ Glisser pour annuler","Abbrechen":"Annuler","✔ Fertig – du bist der Admin":"✔ Terminé – tu es l’admin","Mein QR-Code":"Mon code QR","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Tu peux maintenant inviter des gens. Retrouvez-vous, l’autre personne installe Funkbox et scanne ce code.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"L’autre personne touche <b>Scanner l’invitation</b> (nouveau) dans sa Funkbox ou l’icône de scan en haut, et scanne ce code.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Tu retrouves toujours le code sous <b>+</b> → <b>Mon code QR</b>.","Als Link schicken":"Envoyer comme lien","Schliessen":"Fermer","Link statt QR-Code?":"Un lien au lieu du code QR ?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Quelqu’un pourrait intercepter et remplacer un lien en route. On ne le remarque qu’en comparant plus tard le <b>numéro de sécurité</b>. Scanner en personne est plus sûr.","Trotzdem teilen":"Partager quand même","Schreib mir sicher über {0}:":"Écris-moi en sécurité via {0} :","Link kopiert":"Lien copié","Kamera wird gestartet …":"Démarrage de la caméra …","Aus einem Bild lesen":"Lire depuis une image","Einladungslink einfügen":"Coller le lien d’invitation","Einladungslink":"Lien d’invitation","Link einfügen":"Coller le lien","Kein QR-Code im Bild gefunden.":"Aucun code QR trouvé dans l’image.","Bild nicht lesbar.":"Image illisible.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Pas d’accès à la caméra. Tu peux aussi lire le code depuis une image ou coller le lien.","Halte den QR-Code in den Rahmen.":"Tiens le code QR dans le cadre.","Das ist kein Funkbox-Code.":"Ce n’est pas un code Funkbox.","Das ist der Code einer anderen Person.":"C’est le code d’une autre personne.","Achtung":"Attention","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"La clé scannée ne correspond <b>pas</b> à celle enregistrée. Quelqu’un s’est peut-être intercalé. Non confirmé.","✔ Bestätigt: Schlüssel stimmt.":"✔ Confirmé : la clé correspond.","Das ist dein eigener Code.":"C’est ton propre code.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Tu as ajouté {0} par code QR. La clé est confirmée.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Tu as ajouté {0} par un lien. Comparez le numéro de sécurité.","{0} aktualisiert":"{0} mis à jour","{0} hinzugefügt":"{0} ajouté","Neu":"Nouveau","Mein QR-Code zeigen":"Afficher mon code QR","Jemand scannt dich – fertig":"Quelqu’un te scanne – c’est tout","Kontakt hinzufügen":"Ajouter un contact","Neue Gruppe":"Nouveau groupe","aus deinen Kontakten":"parmi tes contacts","Kontakte":"Contacts","bestätigt":"confirmé","nicht bestätigt":"non confirmé","Noch keine Kontakte.":"Pas encore de contacts.","Alle Kontakte sind schon drin.":"Tous les contacts y sont déjà.","Füge zuerst Kontakte hinzu (QR-Code).":"Ajoute d’abord des contacts (code QR).","Mitglieder hinzufügen":"Ajouter des membres","Name der Gruppe":"Nom du groupe","Hinzufügen":"Ajouter","Gruppe erstellen":"Créer le groupe","Wähle mindestens eine Person.":"Choisis au moins une personne.","Du hast {0} hinzugefügt.":"Tu as ajouté {0}.","Gib der Gruppe einen Namen.":"Donne un nom au groupe.","nennt sich «{0}»":"s’appelle «{0}»","Sicherheitsnummer":"Numéro de sécurité","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Comparez ces chiffres sur les deux téléphones – ou scannez-vous mutuellement. S’ils correspondent, personne n’écoute.","Schlüssel hat sich geändert":"La clé a changé","noch nicht bestätigt":"pas encore confirmé","Code scannen und bestätigen":"Scanner le code et confirmer","Zahlen stimmen überein":"Les chiffres correspondent","Umbenennen (nur bei dir)":"Renommer (seulement chez toi)","Selbstlöschende Nachrichten":"Messages éphémères","Kontakt und Chat löschen":"Supprimer le contact et le chat","Server":"Serveur","bekannt über eine Gruppe":"connu via un groupe","Bestätigt":"Confirmé","Umbenennen":"Renommer","Name, den nur du siehst":"Nom que toi seul vois","Kontakt löschen?":"Supprimer le contact ?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Le chat, les photos et la clé de ce contact sont supprimés sur cet appareil.","Löschen":"Supprimer","{0} Mitglieder":"{0} membres","Mitglieder":"Membres","nicht selbst bestätigt":"pas confirmé par toi","Gruppe umbenennen":"Renommer le groupe","Gruppe löschen":"Supprimer le groupe","Gruppe verlassen":"Quitter le groupe","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Les membres que tu n’as pas scannés toi-même, tu les connais via l’admin du groupe. Pour une sécurité totale : comparer le numéro de sécurité (toucher le membre).","Entfernen?":"Retirer ?","{0} aus der Gruppe entfernen?":"Retirer {0} du groupe ?","Entfernen":"Retirer","Du hast {0} entfernt.":"Tu as retiré {0}.","Name":"Nom","Gruppe verlassen?":"Quitter le groupe ?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Tu ne recevras plus de messages de ce groupe.","Verlassen":"Quitter","Du hast die Gruppe verlassen.":"Tu as quitté le groupe.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Les nouveaux messages de ce chat disparaissent après le délai choisi – chez tout le monde.","Speichern":"Enregistrer","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Tu as activé les messages éphémères ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Tu as désactivé les messages éphémères.","Gruppen-Info":"Infos du groupe","Kontakt-Info und Sicherheitsnummer":"Infos du contact et numéro de sécurité","Nicht mehr anheften":"Désépingler","Chat anheften":"Épingler le chat","Chat leeren":"Vider le chat","Chat leeren?":"Vider le chat ?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Tous les messages et photos de ce chat sont supprimés sur cet appareil.","Leeren":"Vider","Antworten":"Répondre","Kopieren":"Copier","Speichern / Teilen":"Enregistrer / partager","Info":"Infos","Für mich löschen":"Supprimer pour moi","Für alle löschen":"Supprimer pour tous","Kopiert":"Copié","Nachricht":"Message","Gesendet: {0}":"Envoyé : {0}","Zugestellt: {0} von {1}":"Distribué : {0} sur {1}","Gelesen: {0} von {1}":"Lu : {0} sur {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Lu» n’apparaît que si l’autre côté a activé les confirmations de lecture.","Für alle löschen?":"Supprimer pour tous ?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Le message est remplacé par «supprimé» chez tout le monde. Qui l’a déjà vu l’a vu.","sprachnotiz":"message-vocal","Noch nicht geladen.":"Pas encore chargé.","{0} von {1}":"{0} sur {1}","Speichern oder teilen":"Enregistrer ou partager","Wird geladen …":"Chargement …","Anhängen":"Joindre","Galerie":"Galerie","Kamera":"Caméra","Dokument":"Document","Fotos und Videos gehen in Originalgrösse raus.":"Les photos et vidéos partent en taille originale.","Verwerfen":"Abandonner","An {0}":"À {0}","Bildtext hinzufügen":"Ajouter une légende","Senden":"Envoyer","Foto in Originalgrösse":"Photo en taille originale","Licht":"Lumière","Aus der Galerie":"Depuis la galerie","Auslöser":"Déclencheur","Kamera wechseln":"Changer de caméra","Tippen für ein Foto, halten für ein Video":"Toucher pour une photo, maintenir pour une vidéo","Tippen zum Starten, nochmals tippen zum Stoppen":"Toucher pour démarrer, toucher à nouveau pour arrêter","Ohne Mikrofon: Videos haben keinen Ton.":"Sans micro : les vidéos n’ont pas de son.","Kamera nicht erreichbar":"Caméra non disponible","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Autorise l’accès de Funkbox à la caméra dans les réglages du téléphone. Ou prends la photo avec l’app Appareil photo :","Kamera-App öffnen":"Ouvrir l’app Appareil photo","Videos aufnehmen geht auf diesem Gerät nicht.":"Enregistrer des vidéos n’est pas possible sur cet appareil.","Zu kurz – länger gedrückt halten.":"Trop court – maintiens plus longtemps.","Einstellungen":"Paramètres","Name ändern":"Changer de nom","Sprache":"Langue","Datenschutz":"Confidentialité","Lesebestätigungen senden":"Envoyer les confirmations de lecture","Standort (GPS) aus Fotos entfernen":"Retirer la position (GPS) des photos","Text in Benachrichtigungen zeigen":"Afficher le texte dans les notifications","Benachrichtigungen erlauben":"Autoriser les notifications","Sicherung":"Sauvegarde","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Important sur iPhone : Safari peut supprimer des données. Sauvegarde régulièrement – le fichier est chiffré avec ton mot de passe.","Sicherung erstellen":"Créer une sauvegarde","Sicherung wiederherstellen":"Restaurer une sauvegarde","du bist Admin":"tu es admin","wird geprüft …":"vérification …","Statistik (Admin)":"Statistiques (admin)","Neue Leute nur noch über mich":"Nouvelles personnes seulement via moi","Über":"À propos","Version":"Version","gemeinfrei (The Unlicense)":"domaine public (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Chiffrement : ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paquets complétés à des tailles fixes.","Nach Update suchen":"Rechercher une mise à jour","Alles auf diesem Gerät löschen":"Tout supprimer sur cet appareil","erreichbar · Pakete werden nach {0} Tagen gelöscht":"joignable · les paquets sont supprimés après {0} jours","Dein Name":"Ton nom","So sehen dich neue Kontakte":"C’est ainsi que les nouveaux contacts te voient","Zuerst zum Home-Bildschirm hinzufügen.":"D’abord ajouter à l’écran d’accueil.","Nicht möglich auf diesem Gerät.":"Impossible sur cet appareil.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Autorisé. Remarque : sans push, seulement tant que l’app est ouverte.","Nicht erlaubt.":"Non autorisé.","Server-Statistik":"Statistiques du serveur","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Boîtes : {0} (actives sur 30 jours : {1})","Wartende Pakete: {0} ({1})":"Paquets en attente : {0} ({1})","Dateien: {0} ({1})":"Fichiers : {0} ({1})","Frist: {0} Tage · frei: {1}":"Délai : {0} jours · libre : {1}","Inhalte sieht auch der Admin nicht.":"Même l’admin ne voit pas les contenus.","Admin-Code":"Code admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Seulement pour toi. Ne jamais le transmettre. Il sert à configurer le serveur et à gérer les adhésions.","Neue Leute nur noch über dich?":"Nouvelles personnes seulement via toi ?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Désormais, seules les personnes qui scannent <b>ton</b> code QR peuvent rejoindre. Tous les chats existants continuent normalement.","Ja, so machen":"Oui, faire ainsi","Erledigt: Neue Leute nur noch über dich.":"Fait : nouvelles personnes seulement via toi.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Vérifié. La nouvelle version sera active au prochain démarrage.","Alles löschen?":"Tout supprimer ?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Les clés, contacts, chats et photos de cet appareil sont supprimés. Sans sauvegarde, c’est définitif.","Alles löschen":"Tout supprimer","Passwort für die Sicherung":"Mot de passe de la sauvegarde","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Au moins 8 caractères – sans mot de passe la sauvegarde ne vaut rien","Zu kurz.":"Trop court.","Fotos mitsichern?":"Sauvegarder aussi les photos ?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Avec photos et messages vocaux, le fichier est plus gros.","Mit Fotos":"Avec photos","Sicherung wird erstellt …":"Création de la sauvegarde …","Keine Funkbox-Sicherung.":"Pas une sauvegarde Funkbox.","Passwort der Sicherung":"Mot de passe de la sauvegarde","Passwort":"Mot de passe","Passwort falsch oder Datei beschädigt.":"Mot de passe faux ou fichier endommagé.","Wiederherstellen?":"Restaurer ?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Tout ce qui est sur cet appareil est remplacé par la sauvegarde.","Ersetzen":"Remplacer","Wiederhergestellt.":"Restauré.","Messenger":"Messagerie","Sicher schreiben, nur unter euch.":"Écrire en sécurité, juste entre vous.","Noch kein Server":"Pas encore de serveur","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"La messagerie passe par le sync.php de l’app. L’admin la configure sous Admin › Synchronisation et appareils.","Noch nicht eingerichtet":"Pas encore configurée","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"L’admin active la messagerie sous Admin › Synchronisation et appareils › Messagerie. Ensuite synchroniser une fois.","Einen Moment …":"Un instant …","Dein Postfach wird eingerichtet.":"Ta boîte est en cours de création.","Ich":"Moi","Das hat nicht geklappt":"Ça n’a pas marché","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Le code d’adhésion n’est plus valable. Synchronise d’abord.","Nochmals versuchen":"Réessayer","Einladung von {0}":"Invitation de {0}","Niemand liest mit, auch der Server nicht":"Personne ne lit, pas même le serveur","Nur wer eingeladen ist, kommt rein":"Seules les personnes invitées entrent","Ohne Telefonnummer":"Sans numéro de téléphone","Zuerst auf den Home-Bildschirm":"D’abord sur l’écran d’accueil","So bleiben deine Chats sicher auf dem iPhone.":"Ainsi tes chats restent en sécurité sur l’iPhone.","Teilen":"Partager","Zum Home-":"Sur l’écran","Bildschirm":"d’accueil","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Toucher <b>⋯</b> en bas à droite, puis <b>Partager</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhone plus anciens : toucher directement Partager (carré avec flèche).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Choisir <b>Sur l’écran d’accueil</b> et toucher <b>Ajouter</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Fermer Safari et ouvrir <b>Funkbox</b> par la nouvelle icône.","Wie heisst du?":"Comment t’appelles-tu ?","Diesen Namen sehen deine Kontakte.":"Tes contacts voient ce nom.","Vorname":"Prénom","Beitreten":"Rejoindre","Einladung scannen":"Scanner l’invitation","Link statt QR-Code":"Lien au lieu du code QR","Sicherung laden":"Charger une sauvegarde","Als App installieren":"Installer comme app","Dieser Server ist noch frei":"Ce serveur est encore libre","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Tu le configures en premier et deviens admin. Cela ne marche qu’une seule fois.","Dein Vorname":"Ton prénom","Server einrichten":"Configurer le serveur","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Cette messagerie fait partie de David’s APP. L’admin l’y active : Admin › Synchronisation et appareils › Messagerie. Ensuite il faut une invitation (code QR).","Gib zuerst deinen Namen ein.":"Saisis d’abord ton nom.","Das ist keine Funkbox-Einladung.":"Ce n’est pas une invitation Funkbox.","Link hier einfügen":"Colle le lien ici","Verbinde …":"Connexion …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"L’invitation n’est plus valable. Demande un nouveau code QR.","Fehler: {0}":"Erreur : {0}","Richte ein …":"Configuration …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Trop tard : téléverse à nouveau funkbox.php, puis configure-le tout de suite.","Dieser Server hat schon einen Admin.":"Ce serveur a déjà un admin.","Aufnahme läuft":"Enregistrement","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Stockage indisponible (navigation privée ?). Funkbox a besoin d’IndexedDB.","Neue Version bereit – App neu öffnen.":"Nouvelle version prête – rouvre l’app.","Kontakt hinzufügen?":"Ajouter le contact ?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Ajouter <b>{0}</b> par un lien ? Comparez ensuite le numéro de sécurité.","Kein Zugang.":"Pas d’accès.","Auf dem Server fehlt das Schreibrecht.":"Le serveur n’a pas le droit d’écriture.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Le code admin est trop court (au moins 20 caractères).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"L’admin configure la messagerie dans David’s APP (Admin › Synchronisation et appareils).","Der Server ist voll.":"Le serveur est plein.","Zu viele neue Postfächer heute.":"Trop de nouvelles boîtes aujourd’hui.","Dieses Postfach gibt es schon.":"Cette boîte existe déjà.","Die Datei ist nicht mehr auf dem Server.":"Le fichier n’est plus sur le serveur.","Das Paket ist zu gross.":"Le paquet est trop gros.","Das Postfach ist voll.":"La boîte est pleine.","Ein Teil ist zu gross für den Server.":"Une partie est trop grosse pour le serveur.","Auf dem Server ist kaum noch Platz.":"Il n’y a presque plus de place sur le serveur.","Unbekannte Anfrage.":"Requête inconnue.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"La configuration n’est ouverte que 3 jours après le téléversement : téléverse à nouveau funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Nouveau : contact, code QR ou groupe","Senden oder Sprachnotiz":"Envoyer ou message vocal","Suchen":"Rechercher","Zurück":"Retour","Kamera: Foto oder Video":"Caméra : photo ou vidéo","Chat-Menü":"Menu du chat","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Choisis un chat à gauche.<br>Tout est chiffré de bout en bout."},"it":{"Text {0}":"Testo {0}","Heute":"Oggi","Gestern":"Ieri","Antwort des Servers unlesbar (läuft PHP?)":"Risposta del server illeggibile (PHP è attivo?)","Fehler {0}":"Errore {0}","Der Server kennt dieses Postfach nicht (mehr).":"Il server non conosce (più) questa casella.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Nessuna connessione al server – i messaggi aspettano e partono appena funziona di nuovo.","Du":"Tu","Unbekannt":"Sconosciuto","Gruppe":"Gruppo","Nicht zustellbar: {0}":"Non recapitabile: {0}","Nachricht gelöscht":"Messaggio eliminato","Sprachnotiz":"Messaggio vocale","{0} Videos":"{0} video","Video":"Video","{0} Fotos":"{0} foto","Foto":"Foto","{0} Fotos und Videos":"{0} foto e video","nicht mehr auf dem Server":"non più sul server","Laden fehlgeschlagen":"Caricamento non riuscito","Datei":"File","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} ha scansionato il tuo codice QR. Confrontate il numero di sicurezza per essere sicuri.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Attenzione: la chiave di {0} è cambiata. Conferma di nuovo!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} ha attivato i messaggi effimeri ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} ha disattivato i messaggi effimeri.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"{0} ha creato il gruppo «{1}».","{0} hat {1} hinzugefügt.":"{0} ha aggiunto {1}.","Du wurdest aus der Gruppe entfernt.":"Sei stato rimosso dal gruppo.","{0} hat {1} entfernt.":"{0} ha rimosso {1}.","{0} hat die Gruppe verlassen.":"{0} ha lasciato il gruppo.","Du hast die Gruppe «{0}» erstellt.":"Hai creato il gruppo «{0}».","Neue Nachricht":"Nuovo messaggio","Nichts gefunden für «{0}».":"Nessun risultato per «{0}».","Noch niemand auf Empfang":"Ancora nessuno in linea","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Incontratevi un attimo: una persona mostra il suo codice QR, l’altra lo scansiona. Fatto.","Meinen QR-Code zeigen":"Mostra il mio codice QR","QR-Code scannen":"Scansiona codice QR","Team":"Team","Du bist nicht mehr Mitglied":"Non sei più membro","Verschlüsselt und bestätigt":"Crittografato e confermato","Verschlüsselt, noch nicht bestätigt":"Crittografato, non ancora confermato","Du hast diese Nachricht gelöscht":"Hai eliminato questo messaggio","Diese Nachricht wurde gelöscht":"Questo messaggio è stato eliminato","DATEI":"FILE","lädt …":"caricamento …","wird gesendet":"invio in corso","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Messaggi, foto e messaggi vocali sono crittografati end-to-end. Il server vede solo dati confusi e li elimina al più tardi dopo 140 giorni.","Selbstlöschend: {0}":"Effimeri: {0}","Sprachnotiz wird geladen …":"Caricamento messaggio vocale …","Abspielen nicht möglich: {0} (Format {1})":"Riproduzione impossibile: {0} (formato {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Questo dispositivo non può registrare messaggi vocali.","Kein Zugriff aufs Mikrofon.":"Nessun accesso al microfono.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Microfono pronto – ora tieni premuto per registrare.","‹ Wischen zum Abbrechen":"‹ Scorri per annullare","Abbrechen":"Annulla","✔ Fertig – du bist der Admin":"✔ Fatto – sei l’admin","Mein QR-Code":"Il mio codice QR","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Ora puoi invitare persone. Incontratevi, l’altra persona installa Funkbox e scansiona questo codice.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"L’altra persona tocca <b>Scansiona invito</b> (nuovo) nella sua Funkbox o l’icona di scansione in alto, e scansiona questo codice.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Il codice lo trovi sempre sotto <b>+</b> → <b>Il mio codice QR</b>.","Als Link schicken":"Invia come link","Schliessen":"Chiudi","Link statt QR-Code?":"Link invece del codice QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Qualcuno potrebbe intercettare e sostituire un link lungo la strada. Lo si nota solo confrontando più tardi il <b>numero di sicurezza</b>. Scansionare di persona è più sicuro.","Trotzdem teilen":"Condividi comunque","Schreib mir sicher über {0}:":"Scrivimi in sicurezza tramite {0}:","Link kopiert":"Link copiato","Kamera wird gestartet …":"Avvio fotocamera …","Aus einem Bild lesen":"Leggi da un’immagine","Einladungslink einfügen":"Incolla link d’invito","Einladungslink":"Link d’invito","Link einfügen":"Incolla link","Kein QR-Code im Bild gefunden.":"Nessun codice QR trovato nell’immagine.","Bild nicht lesbar.":"Immagine illeggibile.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Nessun accesso alla fotocamera. Puoi anche leggere il codice da un’immagine o incollare il link.","Halte den QR-Code in den Rahmen.":"Tieni il codice QR nella cornice.","Das ist kein Funkbox-Code.":"Questo non è un codice Funkbox.","Das ist der Code einer anderen Person.":"Questo è il codice di un’altra persona.","Achtung":"Attenzione","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"La chiave scansionata <b>non</b> corrisponde a quella salvata. Qualcuno potrebbe essersi inserito. Non confermato.","✔ Bestätigt: Schlüssel stimmt.":"✔ Confermato: la chiave corrisponde.","Das ist dein eigener Code.":"Questo è il tuo codice.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Hai aggiunto {0} con il codice QR. La chiave è confermata.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Hai aggiunto {0} tramite link. Confrontate il numero di sicurezza.","{0} aktualisiert":"{0} aggiornato","{0} hinzugefügt":"{0} aggiunto","Neu":"Nuovo","Mein QR-Code zeigen":"Mostra il mio codice QR","Jemand scannt dich – fertig":"Qualcuno ti scansiona – fatto","Kontakt hinzufügen":"Aggiungi contatto","Neue Gruppe":"Nuovo gruppo","aus deinen Kontakten":"dai tuoi contatti","Kontakte":"Contatti","bestätigt":"confermato","nicht bestätigt":"non confermato","Noch keine Kontakte.":"Ancora nessun contatto.","Alle Kontakte sind schon drin.":"Tutti i contatti sono già dentro.","Füge zuerst Kontakte hinzu (QR-Code).":"Aggiungi prima dei contatti (codice QR).","Mitglieder hinzufügen":"Aggiungi membri","Name der Gruppe":"Nome del gruppo","Hinzufügen":"Aggiungi","Gruppe erstellen":"Crea gruppo","Wähle mindestens eine Person.":"Scegli almeno una persona.","Du hast {0} hinzugefügt.":"Hai aggiunto {0}.","Gib der Gruppe einen Namen.":"Dai un nome al gruppo.","nennt sich «{0}»":"si chiama «{0}»","Sicherheitsnummer":"Numero di sicurezza","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Confrontate questi numeri su entrambi i telefoni – oppure scansionatevi a vicenda. Se coincidono, nessuno legge.","Schlüssel hat sich geändert":"La chiave è cambiata","noch nicht bestätigt":"non ancora confermato","Code scannen und bestätigen":"Scansiona codice e conferma","Zahlen stimmen überein":"I numeri coincidono","Umbenennen (nur bei dir)":"Rinomina (solo per te)","Selbstlöschende Nachrichten":"Messaggi effimeri","Kontakt und Chat löschen":"Elimina contatto e chat","Server":"Server","bekannt über eine Gruppe":"conosciuto tramite un gruppo","Bestätigt":"Confermato","Umbenennen":"Rinomina","Name, den nur du siehst":"Nome che vedi solo tu","Kontakt löschen?":"Eliminare il contatto?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Chat, foto e chiave di questo contatto vengono eliminate su questo dispositivo.","Löschen":"Elimina","{0} Mitglieder":"{0} membri","Mitglieder":"Membri","nicht selbst bestätigt":"non confermato da te","Gruppe umbenennen":"Rinomina gruppo","Gruppe löschen":"Elimina gruppo","Gruppe verlassen":"Lascia gruppo","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"I membri che non hai scansionato tu li conosci tramite l’admin del gruppo. Per la massima sicurezza: confronta il numero di sicurezza (tocca il membro).","Entfernen?":"Rimuovere?","{0} aus der Gruppe entfernen?":"Rimuovere {0} dal gruppo?","Entfernen":"Rimuovi","Du hast {0} entfernt.":"Hai rimosso {0}.","Name":"Nome","Gruppe verlassen?":"Lasciare il gruppo?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Dopo non riceverai più messaggi da questo gruppo.","Verlassen":"Lascia","Du hast die Gruppe verlassen.":"Hai lasciato il gruppo.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"I nuovi messaggi di questa chat spariscono dopo il tempo scelto – per tutti.","Speichern":"Salva","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Hai attivato i messaggi effimeri ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Hai disattivato i messaggi effimeri.","Gruppen-Info":"Info gruppo","Kontakt-Info und Sicherheitsnummer":"Info contatto e numero di sicurezza","Nicht mehr anheften":"Non fissare più","Chat anheften":"Fissa chat","Chat leeren":"Svuota chat","Chat leeren?":"Svuotare la chat?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Tutti i messaggi e le foto di questa chat vengono eliminati su questo dispositivo.","Leeren":"Svuota","Antworten":"Rispondi","Kopieren":"Copia","Speichern / Teilen":"Salva / condividi","Info":"Info","Für mich löschen":"Elimina per me","Für alle löschen":"Elimina per tutti","Kopiert":"Copiato","Nachricht":"Messaggio","Gesendet: {0}":"Inviato: {0}","Zugestellt: {0} von {1}":"Recapitato: {0} di {1}","Gelesen: {0} von {1}":"Letto: {0} di {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Letto» appare solo se l’altra parte ha attivato le conferme di lettura.","Für alle löschen?":"Eliminare per tutti?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Il messaggio viene sostituito da «eliminato» per tutti. Chi l’ha già visto l’ha visto.","sprachnotiz":"messaggio-vocale","Noch nicht geladen.":"Non ancora caricato.","{0} von {1}":"{0} di {1}","Speichern oder teilen":"Salva o condividi","Wird geladen …":"Caricamento …","Anhängen":"Allega","Galerie":"Galleria","Kamera":"Fotocamera","Dokument":"Documento","Fotos und Videos gehen in Originalgrösse raus.":"Foto e video partono in dimensione originale.","Verwerfen":"Scarta","An {0}":"A {0}","Bildtext hinzufügen":"Aggiungi didascalia","Senden":"Invia","Foto in Originalgrösse":"Foto in dimensione originale","Licht":"Luce","Aus der Galerie":"Dalla galleria","Auslöser":"Scatto","Kamera wechseln":"Cambia fotocamera","Tippen für ein Foto, halten für ein Video":"Tocca per una foto, tieni premuto per un video","Tippen zum Starten, nochmals tippen zum Stoppen":"Tocca per avviare, tocca di nuovo per fermare","Ohne Mikrofon: Videos haben keinen Ton.":"Senza microfono: i video non hanno audio.","Kamera nicht erreichbar":"Fotocamera non disponibile","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Consenti a Funkbox l’accesso alla fotocamera nelle impostazioni del telefono. Oppure scatta la foto con l’app Fotocamera:","Kamera-App öffnen":"Apri app Fotocamera","Videos aufnehmen geht auf diesem Gerät nicht.":"Registrare video non è possibile su questo dispositivo.","Zu kurz – länger gedrückt halten.":"Troppo breve – tieni premuto più a lungo.","Einstellungen":"Impostazioni","Name ändern":"Cambia nome","Sprache":"Lingua","Datenschutz":"Privacy","Lesebestätigungen senden":"Invia conferme di lettura","Standort (GPS) aus Fotos entfernen":"Rimuovi posizione (GPS) dalle foto","Text in Benachrichtigungen zeigen":"Mostra testo nelle notifiche","Benachrichtigungen erlauben":"Consenti notifiche","Sicherung":"Backup","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Importante su iPhone: Safari può cancellare dati. Fai backup regolarmente – il file è crittografato con la tua password.","Sicherung erstellen":"Crea backup","Sicherung wiederherstellen":"Ripristina backup","du bist Admin":"sei admin","wird geprüft …":"verifica in corso …","Statistik (Admin)":"Statistiche (admin)","Neue Leute nur noch über mich":"Nuove persone solo tramite me","Über":"Informazioni","Version":"Versione","gemeinfrei (The Unlicense)":"pubblico dominio (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Crittografia: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pacchetti riempiti a dimensioni fisse.","Nach Update suchen":"Cerca aggiornamenti","Alles auf diesem Gerät löschen":"Elimina tutto su questo dispositivo","erreichbar · Pakete werden nach {0} Tagen gelöscht":"raggiungibile · i pacchetti vengono eliminati dopo {0} giorni","Dein Name":"Il tuo nome","So sehen dich neue Kontakte":"Così ti vedono i nuovi contatti","Zuerst zum Home-Bildschirm hinzufügen.":"Prima aggiungi alla schermata Home.","Nicht möglich auf diesem Gerät.":"Non possibile su questo dispositivo.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Consentito. Nota: senza push solo finché l’app è aperta.","Nicht erlaubt.":"Non consentito.","Server-Statistik":"Statistiche del server","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Caselle: {0} (attive in 30 giorni: {1})","Wartende Pakete: {0} ({1})":"Pacchetti in attesa: {0} ({1})","Dateien: {0} ({1})":"File: {0} ({1})","Frist: {0} Tage · frei: {1}":"Scadenza: {0} giorni · libero: {1}","Inhalte sieht auch der Admin nicht.":"Neanche l’admin vede i contenuti.","Admin-Code":"Codice admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Solo per te. Non darlo mai a nessuno. Serve a configurare il server e gestire le adesioni.","Neue Leute nur noch über dich?":"Nuove persone solo tramite te?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"D’ora in poi possono entrare solo le persone che scansionano il <b>tuo</b> codice QR. Tutte le chat esistenti continuano normalmente.","Ja, so machen":"Sì, fallo","Erledigt: Neue Leute nur noch über dich.":"Fatto: nuove persone solo tramite te.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Verificato. La nuova versione sarà attiva al prossimo avvio.","Alles löschen?":"Eliminare tutto?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Chiavi, contatti, chat e foto su questo dispositivo vengono eliminati. Senza backup è definitivo.","Alles löschen":"Elimina tutto","Passwort für die Sicherung":"Password per il backup","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Almeno 8 caratteri – senza password il backup non vale nulla","Zu kurz.":"Troppo breve.","Fotos mitsichern?":"Includere le foto?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Con foto e messaggi vocali il file diventa più grande.","Mit Fotos":"Con foto","Sicherung wird erstellt …":"Creazione backup …","Keine Funkbox-Sicherung.":"Non è un backup Funkbox.","Passwort der Sicherung":"Password del backup","Passwort":"Password","Passwort falsch oder Datei beschädigt.":"Password errata o file danneggiato.","Wiederherstellen?":"Ripristinare?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Tutto su questo dispositivo viene sostituito dal backup.","Ersetzen":"Sostituisci","Wiederhergestellt.":"Ripristinato.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Scrivere in sicurezza, solo tra voi.","Noch kein Server":"Ancora nessun server","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Il messenger passa dal sync.php dell’app. L’admin lo configura in Admin › Sincronizzazione e dispositivi.","Noch nicht eingerichtet":"Non ancora configurato","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"L’admin attiva il messenger in Admin › Sincronizzazione e dispositivi › Messenger. Poi sincronizzare una volta.","Einen Moment …":"Un momento …","Dein Postfach wird eingerichtet.":"La tua casella viene creata.","Ich":"Io","Das hat nicht geklappt":"Non ha funzionato","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Il codice di adesione non vale più. Sincronizza prima.","Nochmals versuchen":"Riprova","Einladung von {0}":"Invito da {0}","Niemand liest mit, auch der Server nicht":"Nessuno legge, nemmeno il server","Nur wer eingeladen ist, kommt rein":"Entra solo chi è invitato","Ohne Telefonnummer":"Senza numero di telefono","Zuerst auf den Home-Bildschirm":"Prima sulla schermata Home","So bleiben deine Chats sicher auf dem iPhone.":"Così le tue chat restano al sicuro sull’iPhone.","Teilen":"Condividi","Zum Home-":"Aggiungi alla","Bildschirm":"schermata Home","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Tocca <b>⋯</b> in basso a destra, poi <b>Condividi</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhone più vecchi: tocca direttamente Condividi (quadrato con freccia).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Scegli <b>Aggiungi alla schermata Home</b> e tocca <b>Aggiungi</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Chiudi Safari e apri <b>Funkbox</b> dalla nuova icona.","Wie heisst du?":"Come ti chiami?","Diesen Namen sehen deine Kontakte.":"I tuoi contatti vedono questo nome.","Vorname":"Nome","Beitreten":"Entra","Einladung scannen":"Scansiona invito","Link statt QR-Code":"Link invece del codice QR","Sicherung laden":"Carica backup","Als App installieren":"Installa come app","Dieser Server ist noch frei":"Questo server è ancora libero","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Lo configuri per primo o prima e diventi admin. Si può fare una sola volta.","Dein Vorname":"Il tuo nome","Server einrichten":"Configura server","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Questo messenger fa parte di David’s APP. L’admin lo attiva lì: Admin › Sincronizzazione e dispositivi › Messenger. Poi serve un invito (codice QR).","Gib zuerst deinen Namen ein.":"Inserisci prima il tuo nome.","Das ist keine Funkbox-Einladung.":"Questo non è un invito Funkbox.","Link hier einfügen":"Incolla qui il link","Verbinde …":"Connessione …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"L’invito non vale più. Chiedi un nuovo codice QR.","Fehler: {0}":"Errore: {0}","Richte ein …":"Configurazione …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Troppo tardi: carica di nuovo funkbox.php, poi configuralo subito.","Dieser Server hat schon einen Admin.":"Questo server ha già un admin.","Aufnahme läuft":"Registrazione in corso","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Memoria non disponibile (navigazione privata?). Funkbox ha bisogno di IndexedDB.","Neue Version bereit – App neu öffnen.":"Nuova versione pronta – riapri l’app.","Kontakt hinzufügen?":"Aggiungere il contatto?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Aggiungere <b>{0}</b> tramite link? Poi confrontate il numero di sicurezza.","Kein Zugang.":"Nessun accesso.","Auf dem Server fehlt das Schreibrecht.":"Sul server manca il permesso di scrittura.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Il codice admin è troppo corto (almeno 20 caratteri).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Il messenger lo configura l’admin in David’s APP (Admin › Sincronizzazione e dispositivi).","Der Server ist voll.":"Il server è pieno.","Zu viele neue Postfächer heute.":"Troppe nuove caselle oggi.","Dieses Postfach gibt es schon.":"Questa casella esiste già.","Die Datei ist nicht mehr auf dem Server.":"Il file non è più sul server.","Das Paket ist zu gross.":"Il pacchetto è troppo grande.","Das Postfach ist voll.":"La casella è piena.","Ein Teil ist zu gross für den Server.":"Una parte è troppo grande per il server.","Auf dem Server ist kaum noch Platz.":"Sul server non c’è quasi più spazio.","Unbekannte Anfrage.":"Richiesta sconosciuta.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"La configurazione è aperta solo 3 giorni dopo il caricamento: carica di nuovo funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Nuovo: contatto, codice QR o gruppo","Senden oder Sprachnotiz":"Invia o messaggio vocale","Suchen":"Cerca","Zurück":"Indietro","Kamera: Foto oder Video":"Fotocamera: foto o video","Chat-Menü":"Menu chat","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Scegli una chat a sinistra.<br>Tutto è crittografato end-to-end."},"es":{"Text {0}":"Texto {0}","Heute":"Hoy","Gestern":"Ayer","Antwort des Servers unlesbar (läuft PHP?)":"Respuesta del servidor ilegible (¿funciona PHP?)","Fehler {0}":"Error {0}","Der Server kennt dieses Postfach nicht (mehr).":"El servidor no conoce (ya) este buzón.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Sin conexión con el servidor – los mensajes esperan y salen en cuanto vuelva a funcionar.","Du":"Tú","Unbekannt":"Desconocido","Gruppe":"Grupo","Nicht zustellbar: {0}":"No entregable: {0}","Nachricht gelöscht":"Mensaje eliminado","Sprachnotiz":"Nota de voz","{0} Videos":"{0} vídeos","Video":"Vídeo","{0} Fotos":"{0} fotos","Foto":"Foto","{0} Fotos und Videos":"{0} fotos y vídeos","nicht mehr auf dem Server":"ya no está en el servidor","Laden fehlgeschlagen":"Error al cargar","Datei":"Archivo","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} escaneó tu código QR. Comparad el número de seguridad para estar seguros.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Atención: la clave de {0} ha cambiado. ¡Confirma de nuevo!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} activó los mensajes temporales ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} desactivó los mensajes temporales.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"{0} creó el grupo «{1}».","{0} hat {1} hinzugefügt.":"{0} añadió a {1}.","Du wurdest aus der Gruppe entfernt.":"Te han quitado del grupo.","{0} hat {1} entfernt.":"{0} quitó a {1}.","{0} hat die Gruppe verlassen.":"{0} salió del grupo.","Du hast die Gruppe «{0}» erstellt.":"Creaste el grupo «{0}».","Neue Nachricht":"Mensaje nuevo","Nichts gefunden für «{0}».":"Nada encontrado para «{0}».","Noch niemand auf Empfang":"Todavía nadie en línea","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Quedad un momento: una persona muestra su código QR, la otra lo escanea. Listo.","Meinen QR-Code zeigen":"Mostrar mi código QR","QR-Code scannen":"Escanear código QR","Team":"Equipo","Du bist nicht mehr Mitglied":"Ya no eres miembro","Verschlüsselt und bestätigt":"Cifrado y confirmado","Verschlüsselt, noch nicht bestätigt":"Cifrado, aún no confirmado","Du hast diese Nachricht gelöscht":"Eliminaste este mensaje","Diese Nachricht wurde gelöscht":"Este mensaje fue eliminado","DATEI":"ARCHIVO","lädt …":"cargando …","wird gesendet":"enviando","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Los mensajes, fotos y notas de voz están cifrados de extremo a extremo. El servidor solo ve datos revueltos y los borra como muy tarde a los 140 días.","Selbstlöschend: {0}":"Temporales: {0}","Sprachnotiz wird geladen …":"Cargando nota de voz …","Abspielen nicht möglich: {0} (Format {1})":"No se puede reproducir: {0} (formato {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Este dispositivo no puede grabar notas de voz.","Kein Zugriff aufs Mikrofon.":"Sin acceso al micrófono.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Micrófono listo – ahora mantén pulsado para grabar.","‹ Wischen zum Abbrechen":"‹ Desliza para cancelar","Abbrechen":"Cancelar","✔ Fertig – du bist der Admin":"✔ Listo – eres el admin","Mein QR-Code":"Mi código QR","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Ahora puedes invitar a gente. Quedad, la otra persona instala Funkbox y escanea este código.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"La otra persona toca <b>Escanear invitación</b> (nuevo) en su Funkbox o el icono de escaneo arriba, y escanea este código.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"El código lo encuentras siempre en <b>+</b> → <b>Mi código QR</b>.","Als Link schicken":"Enviar como enlace","Schliessen":"Cerrar","Link statt QR-Code?":"¿Enlace en vez de código QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Alguien podría interceptar y cambiar un enlace por el camino. Solo se nota si después comparáis el <b>número de seguridad</b>. Escanear en persona es más seguro.","Trotzdem teilen":"Compartir igualmente","Schreib mir sicher über {0}:":"Escríbeme de forma segura por {0}:","Link kopiert":"Enlace copiado","Kamera wird gestartet …":"Iniciando cámara …","Aus einem Bild lesen":"Leer desde una imagen","Einladungslink einfügen":"Pegar enlace de invitación","Einladungslink":"Enlace de invitación","Link einfügen":"Pegar enlace","Kein QR-Code im Bild gefunden.":"No se encontró ningún código QR en la imagen.","Bild nicht lesbar.":"Imagen ilegible.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Sin acceso a la cámara. También puedes leer el código desde una imagen o pegar el enlace.","Halte den QR-Code in den Rahmen.":"Mantén el código QR dentro del marco.","Das ist kein Funkbox-Code.":"Esto no es un código de Funkbox.","Das ist der Code einer anderen Person.":"Este es el código de otra persona.","Achtung":"Atención","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"La clave escaneada <b>no</b> coincide con la guardada. Alguien podría haberse interpuesto. No confirmado.","✔ Bestätigt: Schlüssel stimmt.":"✔ Confirmado: la clave coincide.","Das ist dein eigener Code.":"Este es tu propio código.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Añadiste a {0} con código QR. La clave está confirmada.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Añadiste a {0} por un enlace. Comparad el número de seguridad.","{0} aktualisiert":"{0} actualizado","{0} hinzugefügt":"{0} añadido","Neu":"Nuevo","Mein QR-Code zeigen":"Mostrar mi código QR","Jemand scannt dich – fertig":"Alguien te escanea – listo","Kontakt hinzufügen":"Añadir contacto","Neue Gruppe":"Nuevo grupo","aus deinen Kontakten":"de tus contactos","Kontakte":"Contactos","bestätigt":"confirmado","nicht bestätigt":"no confirmado","Noch keine Kontakte.":"Aún no hay contactos.","Alle Kontakte sind schon drin.":"Todos los contactos ya están.","Füge zuerst Kontakte hinzu (QR-Code).":"Primero añade contactos (código QR).","Mitglieder hinzufügen":"Añadir miembros","Name der Gruppe":"Nombre del grupo","Hinzufügen":"Añadir","Gruppe erstellen":"Crear grupo","Wähle mindestens eine Person.":"Elige al menos una persona.","Du hast {0} hinzugefügt.":"Añadiste a {0}.","Gib der Gruppe einen Namen.":"Ponle un nombre al grupo.","nennt sich «{0}»":"se llama «{0}»","Sicherheitsnummer":"Número de seguridad","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Comparad estos números en los dos móviles – o escaneaos mutuamente. Si coinciden, nadie lee.","Schlüssel hat sich geändert":"La clave ha cambiado","noch nicht bestätigt":"aún no confirmado","Code scannen und bestätigen":"Escanear código y confirmar","Zahlen stimmen überein":"Los números coinciden","Umbenennen (nur bei dir)":"Renombrar (solo para ti)","Selbstlöschende Nachrichten":"Mensajes temporales","Kontakt und Chat löschen":"Eliminar contacto y chat","Server":"Servidor","bekannt über eine Gruppe":"conocido por un grupo","Bestätigt":"Confirmado","Umbenennen":"Renombrar","Name, den nur du siehst":"Nombre que solo ves tú","Kontakt löschen?":"¿Eliminar contacto?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"El chat, las fotos y la clave de este contacto se eliminan en este dispositivo.","Löschen":"Eliminar","{0} Mitglieder":"{0} miembros","Mitglieder":"Miembros","nicht selbst bestätigt":"no confirmado por ti","Gruppe umbenennen":"Renombrar grupo","Gruppe löschen":"Eliminar grupo","Gruppe verlassen":"Salir del grupo","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"A los miembros que no has escaneado tú los conoces a través del admin del grupo. Para seguridad total: comparar el número de seguridad (toca al miembro).","Entfernen?":"¿Quitar?","{0} aus der Gruppe entfernen?":"¿Quitar a {0} del grupo?","Entfernen":"Quitar","Du hast {0} entfernt.":"Quitaste a {0}.","Name":"Nombre","Gruppe verlassen?":"¿Salir del grupo?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Después ya no recibirás mensajes de este grupo.","Verlassen":"Salir","Du hast die Gruppe verlassen.":"Saliste del grupo.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Los mensajes nuevos de este chat desaparecen tras el tiempo elegido – para todos.","Speichern":"Guardar","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Activaste los mensajes temporales ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Desactivaste los mensajes temporales.","Gruppen-Info":"Info del grupo","Kontakt-Info und Sicherheitsnummer":"Info del contacto y número de seguridad","Nicht mehr anheften":"Desfijar","Chat anheften":"Fijar chat","Chat leeren":"Vaciar chat","Chat leeren?":"¿Vaciar chat?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Todos los mensajes y fotos de este chat se eliminan en este dispositivo.","Leeren":"Vaciar","Antworten":"Responder","Kopieren":"Copiar","Speichern / Teilen":"Guardar / compartir","Info":"Info","Für mich löschen":"Eliminar para mí","Für alle löschen":"Eliminar para todos","Kopiert":"Copiado","Nachricht":"Mensaje","Gesendet: {0}":"Enviado: {0}","Zugestellt: {0} von {1}":"Entregado: {0} de {1}","Gelesen: {0} von {1}":"Leído: {0} de {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Leído» solo aparece si el otro lado ha activado las confirmaciones de lectura.","Für alle löschen?":"¿Eliminar para todos?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"El mensaje se sustituye por «eliminado» para todos. Quien ya lo vio, lo vio.","sprachnotiz":"nota-de-voz","Noch nicht geladen.":"Aún no cargado.","{0} von {1}":"{0} de {1}","Speichern oder teilen":"Guardar o compartir","Wird geladen …":"Cargando …","Anhängen":"Adjuntar","Galerie":"Galería","Kamera":"Cámara","Dokument":"Documento","Fotos und Videos gehen in Originalgrösse raus.":"Las fotos y vídeos se envían en tamaño original.","Verwerfen":"Descartar","An {0}":"A {0}","Bildtext hinzufügen":"Añadir pie de foto","Senden":"Enviar","Foto in Originalgrösse":"Foto en tamaño original","Licht":"Luz","Aus der Galerie":"Desde la galería","Auslöser":"Disparador","Kamera wechseln":"Cambiar cámara","Tippen für ein Foto, halten für ein Video":"Toca para una foto, mantén para un vídeo","Tippen zum Starten, nochmals tippen zum Stoppen":"Toca para empezar, toca de nuevo para parar","Ohne Mikrofon: Videos haben keinen Ton.":"Sin micrófono: los vídeos no tienen sonido.","Kamera nicht erreichbar":"Cámara no disponible","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Permite a Funkbox acceder a la cámara en los ajustes del móvil. O haz la foto con la app de cámara:","Kamera-App öffnen":"Abrir app de cámara","Videos aufnehmen geht auf diesem Gerät nicht.":"Grabar vídeos no es posible en este dispositivo.","Zu kurz – länger gedrückt halten.":"Demasiado corto – mantén pulsado más tiempo.","Einstellungen":"Ajustes","Name ändern":"Cambiar nombre","Sprache":"Idioma","Datenschutz":"Privacidad","Lesebestätigungen senden":"Enviar confirmaciones de lectura","Standort (GPS) aus Fotos entfernen":"Quitar la ubicación (GPS) de las fotos","Text in Benachrichtigungen zeigen":"Mostrar texto en las notificaciones","Benachrichtigungen erlauben":"Permitir notificaciones","Sicherung":"Copia de seguridad","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Importante en iPhone: Safari puede borrar datos. Haz copias con regularidad – el archivo está cifrado con tu contraseña.","Sicherung erstellen":"Crear copia de seguridad","Sicherung wiederherstellen":"Restaurar copia de seguridad","du bist Admin":"eres admin","wird geprüft …":"comprobando …","Statistik (Admin)":"Estadísticas (admin)","Neue Leute nur noch über mich":"Gente nueva solo a través de mí","Über":"Acerca de","Version":"Versión","gemeinfrei (The Unlicense)":"dominio público (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Cifrado: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paquetes rellenados a tamaños fijos.","Nach Update suchen":"Buscar actualización","Alles auf diesem Gerät löschen":"Borrar todo en este dispositivo","erreichbar · Pakete werden nach {0} Tagen gelöscht":"accesible · los paquetes se borran a los {0} días","Dein Name":"Tu nombre","So sehen dich neue Kontakte":"Así te ven los contactos nuevos","Zuerst zum Home-Bildschirm hinzufügen.":"Primero añadir a la pantalla de inicio.","Nicht möglich auf diesem Gerät.":"No es posible en este dispositivo.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Permitido. Nota: sin push solo mientras la app esté abierta.","Nicht erlaubt.":"No permitido.","Server-Statistik":"Estadísticas del servidor","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Buzones: {0} (activos en 30 días: {1})","Wartende Pakete: {0} ({1})":"Paquetes en espera: {0} ({1})","Dateien: {0} ({1})":"Archivos: {0} ({1})","Frist: {0} Tage · frei: {1}":"Plazo: {0} días · libre: {1}","Inhalte sieht auch der Admin nicht.":"Ni siquiera el admin ve los contenidos.","Admin-Code":"Código de admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Solo para ti. No lo des nunca. Con él configuras el servidor y gestionas las altas.","Neue Leute nur noch über dich?":"¿Gente nueva solo a través de ti?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"A partir de ahora solo pueden unirse las personas que escaneen <b>tu</b> código QR. Todos los chats existentes siguen normalmente.","Ja, so machen":"Sí, hacerlo","Erledigt: Neue Leute nur noch über dich.":"Hecho: gente nueva solo a través de ti.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Comprobado. La nueva versión se activa en el próximo inicio.","Alles löschen?":"¿Borrar todo?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Se borran las claves, contactos, chats y fotos de este dispositivo. Sin copia de seguridad es definitivo.","Alles löschen":"Borrar todo","Passwort für die Sicherung":"Contraseña de la copia","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Al menos 8 caracteres – sin contraseña la copia no sirve de nada","Zu kurz.":"Demasiado corta.","Fotos mitsichern?":"¿Incluir las fotos?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Con fotos y notas de voz el archivo es más grande.","Mit Fotos":"Con fotos","Sicherung wird erstellt …":"Creando copia de seguridad …","Keine Funkbox-Sicherung.":"No es una copia de Funkbox.","Passwort der Sicherung":"Contraseña de la copia","Passwort":"Contraseña","Passwort falsch oder Datei beschädigt.":"Contraseña incorrecta o archivo dañado.","Wiederherstellen?":"¿Restaurar?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Todo lo de este dispositivo se sustituye por la copia.","Ersetzen":"Sustituir","Wiederhergestellt.":"Restaurado.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Escribir de forma segura, solo entre vosotros.","Noch kein Server":"Aún no hay servidor","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"El messenger funciona con el sync.php de la app. El admin lo configura en Admin › Sincronización y dispositivos.","Noch nicht eingerichtet":"Aún no configurado","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"El admin activa el messenger en Admin › Sincronización y dispositivos › Messenger. Después sincronizar una vez.","Einen Moment …":"Un momento …","Dein Postfach wird eingerichtet.":"Se está creando tu buzón.","Ich":"Yo","Das hat nicht geklappt":"No ha funcionado","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"El código de alta ya no es válido. Sincroniza primero.","Nochmals versuchen":"Intentar de nuevo","Einladung von {0}":"Invitación de {0}","Niemand liest mit, auch der Server nicht":"Nadie lee, ni siquiera el servidor","Nur wer eingeladen ist, kommt rein":"Solo entra quien está invitado","Ohne Telefonnummer":"Sin número de teléfono","Zuerst auf den Home-Bildschirm":"Primero a la pantalla de inicio","So bleiben deine Chats sicher auf dem iPhone.":"Así tus chats quedan seguros en el iPhone.","Teilen":"Compartir","Zum Home-":"Añadir a pantalla","Bildschirm":"de inicio","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Toca <b>⋯</b> abajo a la derecha y luego <b>Compartir</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhone más antiguos: toca directamente Compartir (cuadrado con flecha).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Elige <b>Añadir a pantalla de inicio</b> y toca <b>Añadir</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Cierra Safari y abre <b>Funkbox</b> desde el nuevo icono.","Wie heisst du?":"¿Cómo te llamas?","Diesen Namen sehen deine Kontakte.":"Tus contactos ven este nombre.","Vorname":"Nombre","Beitreten":"Unirse","Einladung scannen":"Escanear invitación","Link statt QR-Code":"Enlace en vez de código QR","Sicherung laden":"Cargar copia de seguridad","Als App installieren":"Instalar como app","Dieser Server ist noch frei":"Este servidor aún está libre","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Lo configuras tú primero y te conviertes en admin. Solo funciona una vez.","Dein Vorname":"Tu nombre","Server einrichten":"Configurar servidor","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Este messenger forma parte de David’s APP. El admin lo activa allí: Admin › Sincronización y dispositivos › Messenger. Después hace falta una invitación (código QR).","Gib zuerst deinen Namen ein.":"Primero escribe tu nombre.","Das ist keine Funkbox-Einladung.":"Esto no es una invitación de Funkbox.","Link hier einfügen":"Pega aquí el enlace","Verbinde …":"Conectando …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"La invitación ya no es válida. Pide un código QR nuevo.","Fehler: {0}":"Error: {0}","Richte ein …":"Configurando …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Demasiado tarde: sube de nuevo funkbox.php y configúralo enseguida.","Dieser Server hat schon einen Admin.":"Este servidor ya tiene admin.","Aufnahme läuft":"Grabando","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Almacenamiento no disponible (¿navegación privada?). Funkbox necesita IndexedDB.","Neue Version bereit – App neu öffnen.":"Nueva versión lista – vuelve a abrir la app.","Kontakt hinzufügen?":"¿Añadir contacto?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"¿Añadir a <b>{0}</b> por un enlace? Después comparad el número de seguridad.","Kein Zugang.":"Sin acceso.","Auf dem Server fehlt das Schreibrecht.":"Al servidor le falta permiso de escritura.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"El código de admin es demasiado corto (al menos 20 caracteres).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"El messenger lo configura el admin en David’s APP (Admin › Sincronización y dispositivos).","Der Server ist voll.":"El servidor está lleno.","Zu viele neue Postfächer heute.":"Demasiados buzones nuevos hoy.","Dieses Postfach gibt es schon.":"Este buzón ya existe.","Die Datei ist nicht mehr auf dem Server.":"El archivo ya no está en el servidor.","Das Paket ist zu gross.":"El paquete es demasiado grande.","Das Postfach ist voll.":"El buzón está lleno.","Ein Teil ist zu gross für den Server.":"Una parte es demasiado grande para el servidor.","Auf dem Server ist kaum noch Platz.":"Apenas queda espacio en el servidor.","Unbekannte Anfrage.":"Solicitud desconocida.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"La configuración solo está abierta 3 días después de subirlo: sube de nuevo funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Nuevo: contacto, código QR o grupo","Senden oder Sprachnotiz":"Enviar o nota de voz","Suchen":"Buscar","Zurück":"Atrás","Kamera: Foto oder Video":"Cámara: foto o vídeo","Chat-Menü":"Menú del chat","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Elige un chat a la izquierda.<br>Todo está cifrado de extremo a extremo."},"nl":{"Text {0}":"Tekst {0}","Heute":"Vandaag","Gestern":"Gisteren","Antwort des Servers unlesbar (läuft PHP?)":"Antwoord van de server onleesbaar (draait PHP?)","Fehler {0}":"Fout {0}","Der Server kennt dieses Postfach nicht (mehr).":"De server kent deze postbus niet (meer).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Geen verbinding met de server – berichten wachten en gaan weg zodra het weer lukt.","Du":"Jij","Unbekannt":"Onbekend","Gruppe":"Groep","Nicht zustellbar: {0}":"Niet bezorgbaar: {0}","Nachricht gelöscht":"Bericht verwijderd","Sprachnotiz":"Spraakbericht","{0} Videos":"{0} video’s","Video":"Video","{0} Fotos":"{0} foto’s","Foto":"Foto","{0} Fotos und Videos":"{0} foto’s en video’s","nicht mehr auf dem Server":"niet meer op de server","Laden fehlgeschlagen":"Laden mislukt","Datei":"Bestand","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} heeft je QR-code gescand. Vergelijk het veiligheidsnummer om zeker te zijn.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Let op: de sleutel van {0} is veranderd. Opnieuw bevestigen!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} heeft verdwijnende berichten aangezet ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} heeft verdwijnende berichten uitgezet.","{0} Std.":"{0} u","{0} hat die Gruppe «{1}» erstellt.":"{0} heeft de groep «{1}» gemaakt.","{0} hat {1} hinzugefügt.":"{0} heeft {1} toegevoegd.","Du wurdest aus der Gruppe entfernt.":"Je bent uit de groep verwijderd.","{0} hat {1} entfernt.":"{0} heeft {1} verwijderd.","{0} hat die Gruppe verlassen.":"{0} heeft de groep verlaten.","Du hast die Gruppe «{0}» erstellt.":"Je hebt de groep «{0}» gemaakt.","Neue Nachricht":"Nieuw bericht","Nichts gefunden für «{0}».":"Niets gevonden voor «{0}».","Noch niemand auf Empfang":"Nog niemand in de lucht","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Spreek even af: één persoon laat zijn QR-code zien, de ander scant hem. Klaar.","Meinen QR-Code zeigen":"Mijn QR-code tonen","QR-Code scannen":"QR-code scannen","Team":"Team","Du bist nicht mehr Mitglied":"Je bent geen lid meer","Verschlüsselt und bestätigt":"Versleuteld en bevestigd","Verschlüsselt, noch nicht bestätigt":"Versleuteld, nog niet bevestigd","Du hast diese Nachricht gelöscht":"Je hebt dit bericht verwijderd","Diese Nachricht wurde gelöscht":"Dit bericht is verwijderd","DATEI":"BESTAND","lädt …":"laden …","wird gesendet":"wordt verzonden","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Berichten, foto’s en spraakberichten zijn end-to-end versleuteld. De server ziet alleen wartaal en verwijdert die uiterlijk na 140 dagen.","Selbstlöschend: {0}":"Verdwijnend: {0}","Sprachnotiz wird geladen …":"Spraakbericht laden …","Abspielen nicht möglich: {0} (Format {1})":"Afspelen niet mogelijk: {0} (formaat {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Dit apparaat kan geen spraakberichten opnemen.","Kein Zugriff aufs Mikrofon.":"Geen toegang tot de microfoon.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Microfoon klaar – houd nu ingedrukt om op te nemen.","‹ Wischen zum Abbrechen":"‹ Veeg om te annuleren","Abbrechen":"Annuleren","✔ Fertig – du bist der Admin":"✔ Klaar – jij bent de admin","Mein QR-Code":"Mijn QR-code","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Nu kun je mensen uitnodigen. Spreek af, de ander installeert Funkbox en scant deze code.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"De ander tikt in zijn Funkbox op <b>Uitnodiging scannen</b> (nieuw) of bovenaan op het scansymbool en scant deze code.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"De code vind je altijd onder <b>+</b> → <b>Mijn QR-code</b>.","Als Link schicken":"Als link sturen","Schliessen":"Sluiten","Link statt QR-Code?":"Link in plaats van QR-code?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Iemand kan een link onderweg onderscheppen en vervangen. Dat merk je pas als je later het <b>veiligheidsnummer</b> vergelijkt. Persoonlijk scannen is veiliger.","Trotzdem teilen":"Toch delen","Schreib mir sicher über {0}:":"Schrijf me veilig via {0}:","Link kopiert":"Link gekopieerd","Kamera wird gestartet …":"Camera wordt gestart …","Aus einem Bild lesen":"Uit een afbeelding lezen","Einladungslink einfügen":"Uitnodigingslink plakken","Einladungslink":"Uitnodigingslink","Link einfügen":"Link plakken","Kein QR-Code im Bild gefunden.":"Geen QR-code gevonden in de afbeelding.","Bild nicht lesbar.":"Afbeelding onleesbaar.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Geen toegang tot de camera. Je kunt de code ook uit een afbeelding lezen of de link plakken.","Halte den QR-Code in den Rahmen.":"Houd de QR-code in het kader.","Das ist kein Funkbox-Code.":"Dit is geen Funkbox-code.","Das ist der Code einer anderen Person.":"Dit is de code van iemand anders.","Achtung":"Let op","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"De gescande sleutel past <b>niet</b> bij de opgeslagen sleutel. Iemand kan zich ertussen hebben gezet. Niet bevestigd.","✔ Bestätigt: Schlüssel stimmt.":"✔ Bevestigd: sleutel klopt.","Das ist dein eigener Code.":"Dit is je eigen code.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Je hebt {0} via QR-code toegevoegd. De sleutel is bevestigd.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Je hebt {0} via een link toegevoegd. Vergelijk het veiligheidsnummer.","{0} aktualisiert":"{0} bijgewerkt","{0} hinzugefügt":"{0} toegevoegd","Neu":"Nieuw","Mein QR-Code zeigen":"Mijn QR-code tonen","Jemand scannt dich – fertig":"Iemand scant jou – klaar","Kontakt hinzufügen":"Contact toevoegen","Neue Gruppe":"Nieuwe groep","aus deinen Kontakten":"uit je contacten","Kontakte":"Contacten","bestätigt":"bevestigd","nicht bestätigt":"niet bevestigd","Noch keine Kontakte.":"Nog geen contacten.","Alle Kontakte sind schon drin.":"Alle contacten zitten er al in.","Füge zuerst Kontakte hinzu (QR-Code).":"Voeg eerst contacten toe (QR-code).","Mitglieder hinzufügen":"Leden toevoegen","Name der Gruppe":"Naam van de groep","Hinzufügen":"Toevoegen","Gruppe erstellen":"Groep maken","Wähle mindestens eine Person.":"Kies minstens één persoon.","Du hast {0} hinzugefügt.":"Je hebt {0} toegevoegd.","Gib der Gruppe einen Namen.":"Geef de groep een naam.","nennt sich «{0}»":"noemt zich «{0}»","Sicherheitsnummer":"Veiligheidsnummer","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Vergelijk deze cijfers op beide telefoons – of scan elkaar. Kloppen ze, dan leest niemand mee.","Schlüssel hat sich geändert":"Sleutel is veranderd","noch nicht bestätigt":"nog niet bevestigd","Code scannen und bestätigen":"Code scannen en bevestigen","Zahlen stimmen überein":"Cijfers kloppen","Umbenennen (nur bei dir)":"Hernoemen (alleen bij jou)","Selbstlöschende Nachrichten":"Verdwijnende berichten","Kontakt und Chat löschen":"Contact en chat verwijderen","Server":"Server","bekannt über eine Gruppe":"bekend via een groep","Bestätigt":"Bevestigd","Umbenennen":"Hernoemen","Name, den nur du siehst":"Naam die alleen jij ziet","Kontakt löschen?":"Contact verwijderen?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Chat, foto’s en sleutel van dit contact worden op dit apparaat verwijderd.","Löschen":"Verwijderen","{0} Mitglieder":"{0} leden","Mitglieder":"Leden","nicht selbst bestätigt":"niet zelf bevestigd","Gruppe umbenennen":"Groep hernoemen","Gruppe löschen":"Groep verwijderen","Gruppe verlassen":"Groep verlaten","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Leden die je niet zelf hebt gescand, ken je via de admin van de groep. Voor volledige veiligheid: veiligheidsnummer vergelijken (tik op het lid).","Entfernen?":"Verwijderen?","{0} aus der Gruppe entfernen?":"{0} uit de groep verwijderen?","Entfernen":"Verwijderen","Du hast {0} entfernt.":"Je hebt {0} verwijderd.","Name":"Naam","Gruppe verlassen?":"Groep verlaten?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Je krijgt daarna geen berichten van deze groep meer.","Verlassen":"Verlaten","Du hast die Gruppe verlassen.":"Je hebt de groep verlaten.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Nieuwe berichten in deze chat verdwijnen na de gekozen tijd – bij iedereen.","Speichern":"Opslaan","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Je hebt verdwijnende berichten aangezet ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Je hebt verdwijnende berichten uitgezet.","Gruppen-Info":"Groepsinfo","Kontakt-Info und Sicherheitsnummer":"Contactinfo en veiligheidsnummer","Nicht mehr anheften":"Niet meer vastzetten","Chat anheften":"Chat vastzetten","Chat leeren":"Chat leegmaken","Chat leeren?":"Chat leegmaken?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Alle berichten en foto’s van deze chat worden op dit apparaat verwijderd.","Leeren":"Leegmaken","Antworten":"Beantwoorden","Kopieren":"Kopiëren","Speichern / Teilen":"Opslaan / delen","Info":"Info","Für mich löschen":"Verwijderen voor mij","Für alle löschen":"Verwijderen voor iedereen","Kopiert":"Gekopieerd","Nachricht":"Bericht","Gesendet: {0}":"Verzonden: {0}","Zugestellt: {0} von {1}":"Bezorgd: {0} van {1}","Gelesen: {0} von {1}":"Gelezen: {0} van {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Gelezen» verschijnt alleen als de andere kant leesbevestigingen heeft aangezet.","Für alle löschen?":"Verwijderen voor iedereen?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Het bericht wordt bij iedereen vervangen door «verwijderd». Wie het al gezien heeft, heeft het gezien.","sprachnotiz":"spraakbericht","Noch nicht geladen.":"Nog niet geladen.","{0} von {1}":"{0} van {1}","Speichern oder teilen":"Opslaan of delen","Wird geladen …":"Wordt geladen …","Anhängen":"Bijvoegen","Galerie":"Galerij","Kamera":"Camera","Dokument":"Document","Fotos und Videos gehen in Originalgrösse raus.":"Foto’s en video’s gaan in originele grootte weg.","Verwerfen":"Weggooien","An {0}":"Aan {0}","Bildtext hinzufügen":"Bijschrift toevoegen","Senden":"Verzenden","Foto in Originalgrösse":"Foto in originele grootte","Licht":"Licht","Aus der Galerie":"Uit de galerij","Auslöser":"Ontspanner","Kamera wechseln":"Camera wisselen","Tippen für ein Foto, halten für ein Video":"Tik voor een foto, houd vast voor een video","Tippen zum Starten, nochmals tippen zum Stoppen":"Tik om te starten, tik nogmaals om te stoppen","Ohne Mikrofon: Videos haben keinen Ton.":"Zonder microfoon: video’s hebben geen geluid.","Kamera nicht erreichbar":"Camera niet bereikbaar","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Geef Funkbox toegang tot de camera in de instellingen van de telefoon. Of maak de foto met de camera-app:","Kamera-App öffnen":"Camera-app openen","Videos aufnehmen geht auf diesem Gerät nicht.":"Video’s opnemen kan niet op dit apparaat.","Zu kurz – länger gedrückt halten.":"Te kort – langer ingedrukt houden.","Einstellungen":"Instellingen","Name ändern":"Naam wijzigen","Sprache":"Taal","Datenschutz":"Privacy","Lesebestätigungen senden":"Leesbevestigingen sturen","Standort (GPS) aus Fotos entfernen":"Locatie (GPS) uit foto’s verwijderen","Text in Benachrichtigungen zeigen":"Tekst in meldingen tonen","Benachrichtigungen erlauben":"Meldingen toestaan","Sicherung":"Back-up","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Belangrijk op de iPhone: Safari kan gegevens wissen. Maak regelmatig een back-up – het bestand is versleuteld met je wachtwoord.","Sicherung erstellen":"Back-up maken","Sicherung wiederherstellen":"Back-up terugzetten","du bist Admin":"jij bent admin","wird geprüft …":"wordt gecontroleerd …","Statistik (Admin)":"Statistiek (admin)","Neue Leute nur noch über mich":"Nieuwe mensen alleen via mij","Über":"Over","Version":"Versie","gemeinfrei (The Unlicense)":"publiek domein (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Versleuteling: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakketten aangevuld tot vaste groottes.","Nach Update suchen":"Naar update zoeken","Alles auf diesem Gerät löschen":"Alles op dit apparaat verwijderen","erreichbar · Pakete werden nach {0} Tagen gelöscht":"bereikbaar · pakketten worden na {0} dagen verwijderd","Dein Name":"Je naam","So sehen dich neue Kontakte":"Zo zien nieuwe contacten jou","Zuerst zum Home-Bildschirm hinzufügen.":"Eerst aan het beginscherm toevoegen.","Nicht möglich auf diesem Gerät.":"Niet mogelijk op dit apparaat.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Toegestaan. Let op: zonder push alleen zolang de app open is.","Nicht erlaubt.":"Niet toegestaan.","Server-Statistik":"Serverstatistiek","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Postbussen: {0} (actief in 30 dagen: {1})","Wartende Pakete: {0} ({1})":"Wachtende pakketten: {0} ({1})","Dateien: {0} ({1})":"Bestanden: {0} ({1})","Frist: {0} Tage · frei: {1}":"Termijn: {0} dagen · vrij: {1}","Inhalte sieht auch der Admin nicht.":"Ook de admin ziet de inhoud niet.","Admin-Code":"Admin-code","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Alleen voor jou. Nooit doorgeven. Hiermee richt je de server in en beheer je het lidmaatschap.","Neue Leute nur noch über dich?":"Nieuwe mensen alleen via jou?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Vanaf nu kunnen alleen mensen lid worden die <b>jouw</b> QR-code scannen. Alle bestaande chats lopen normaal door.","Ja, so machen":"Ja, zo doen","Erledigt: Neue Leute nur noch über dich.":"Klaar: nieuwe mensen alleen via jou.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Gecontroleerd. De nieuwe versie wordt bij de volgende start actief.","Alles löschen?":"Alles verwijderen?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Sleutels, contacten, chats en foto’s op dit apparaat worden verwijderd. Zonder back-up is dat definitief.","Alles löschen":"Alles verwijderen","Passwort für die Sicherung":"Wachtwoord voor de back-up","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Minstens 8 tekens – zonder wachtwoord is de back-up waardeloos","Zu kurz.":"Te kort.","Fotos mitsichern?":"Foto’s meenemen?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Met foto’s en spraakberichten wordt het bestand groter.","Mit Fotos":"Met foto’s","Sicherung wird erstellt …":"Back-up wordt gemaakt …","Keine Funkbox-Sicherung.":"Geen Funkbox-back-up.","Passwort der Sicherung":"Wachtwoord van de back-up","Passwort":"Wachtwoord","Passwort falsch oder Datei beschädigt.":"Wachtwoord fout of bestand beschadigd.","Wiederherstellen?":"Terugzetten?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Alles op dit apparaat wordt vervangen door de back-up.","Ersetzen":"Vervangen","Wiederhergestellt.":"Teruggezet.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Veilig schrijven, alleen onder elkaar.","Noch kein Server":"Nog geen server","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"De messenger loopt via de sync.php van de app. De admin stelt hem in onder Admin › Synchronisatie & apparaten.","Noch nicht eingerichtet":"Nog niet ingesteld","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"De admin zet de messenger aan onder Admin › Synchronisatie & apparaten › Messenger. Daarna één keer synchroniseren.","Einen Moment …":"Een moment …","Dein Postfach wird eingerichtet.":"Je postbus wordt ingericht.","Ich":"Ik","Das hat nicht geklappt":"Dat is niet gelukt","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"De lidmaatschapscode geldt niet meer. Eerst synchroniseren.","Nochmals versuchen":"Opnieuw proberen","Einladung von {0}":"Uitnodiging van {0}","Niemand liest mit, auch der Server nicht":"Niemand leest mee, ook de server niet","Nur wer eingeladen ist, kommt rein":"Alleen wie uitgenodigd is, komt erin","Ohne Telefonnummer":"Zonder telefoonnummer","Zuerst auf den Home-Bildschirm":"Eerst op het beginscherm","So bleiben deine Chats sicher auf dem iPhone.":"Zo blijven je chats veilig op de iPhone.","Teilen":"Delen","Zum Home-":"Zet op","Bildschirm":"beginscherm","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Tik rechtsonder op <b>⋯</b>, dan op <b>Delen</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Oudere iPhones: direct op Delen tikken (vierkant met pijl).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Kies <b>Zet op beginscherm</b> en tik op <b>Voeg toe</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Sluit Safari en open <b>Funkbox</b> via het nieuwe symbool.","Wie heisst du?":"Hoe heet je?","Diesen Namen sehen deine Kontakte.":"Deze naam zien je contacten.","Vorname":"Voornaam","Beitreten":"Lid worden","Einladung scannen":"Uitnodiging scannen","Link statt QR-Code":"Link in plaats van QR-code","Sicherung laden":"Back-up laden","Als App installieren":"Als app installeren","Dieser Server ist noch frei":"Deze server is nog vrij","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Jij richt hem als eerste in en wordt admin. Dat kan maar één keer.","Dein Vorname":"Je voornaam","Server einrichten":"Server inrichten","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Deze messenger hoort bij David’s APP. De admin zet hem daar aan: Admin › Synchronisatie & apparaten › Messenger. Daarna is een uitnodiging (QR-code) nodig.","Gib zuerst deinen Namen ein.":"Vul eerst je naam in.","Das ist keine Funkbox-Einladung.":"Dit is geen Funkbox-uitnodiging.","Link hier einfügen":"Plak de link hier","Verbinde …":"Verbinden …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"De uitnodiging geldt niet meer. Vraag om een nieuwe QR-code.","Fehler: {0}":"Fout: {0}","Richte ein …":"Inrichten …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Te laat: funkbox.php opnieuw uploaden en dan meteen inrichten.","Dieser Server hat schon einen Admin.":"Deze server heeft al een admin.","Aufnahme läuft":"Opname loopt","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Opslag niet beschikbaar (privé surfen?). Funkbox heeft IndexedDB nodig.","Neue Version bereit – App neu öffnen.":"Nieuwe versie klaar – app opnieuw openen.","Kontakt hinzufügen?":"Contact toevoegen?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"<b>{0}</b> via een link toevoegen? Vergelijk daarna het veiligheidsnummer.","Kein Zugang.":"Geen toegang.","Auf dem Server fehlt das Schreibrecht.":"De server mist schrijfrechten.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"De admin-code is te kort (minstens 20 tekens).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"De admin stelt de messenger in in David’s APP (Admin › Synchronisatie & apparaten).","Der Server ist voll.":"De server is vol.","Zu viele neue Postfächer heute.":"Te veel nieuwe postbussen vandaag.","Dieses Postfach gibt es schon.":"Deze postbus bestaat al.","Die Datei ist nicht mehr auf dem Server.":"Het bestand staat niet meer op de server.","Das Paket ist zu gross.":"Het pakket is te groot.","Das Postfach ist voll.":"De postbus is vol.","Ein Teil ist zu gross für den Server.":"Een deel is te groot voor de server.","Auf dem Server ist kaum noch Platz.":"Er is nauwelijks nog ruimte op de server.","Unbekannte Anfrage.":"Onbekend verzoek.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Inrichten kan alleen 3 dagen na het uploaden: funkbox.php opnieuw uploaden.","Neu: Kontakt, QR-Code oder Gruppe":"Nieuw: contact, QR-code of groep","Senden oder Sprachnotiz":"Verzenden of spraakbericht","Suchen":"Zoeken","Zurück":"Terug","Kamera: Foto oder Video":"Camera: foto of video","Chat-Menü":"Chatmenu","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Kies links een chat.<br>Alles is end-to-end versleuteld."},"fi":{"Text {0}":"Teksti {0}","Heute":"Tänään","Gestern":"Eilen","Antwort des Servers unlesbar (läuft PHP?)":"Palvelimen vastaus lukukelvoton (toimiiko PHP?)","Fehler {0}":"Virhe {0}","Der Server kennt dieses Postfach nicht (mehr).":"Palvelin ei tunne (enää) tätä postilaatikkoa.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Ei yhteyttä palvelimeen – viestit odottavat ja lähtevät heti, kun yhteys toimii taas.","Du":"Sinä","Unbekannt":"Tuntematon","Gruppe":"Ryhmä","Nicht zustellbar: {0}":"Ei toimitettavissa: {0}","Nachricht gelöscht":"Viesti poistettu","Sprachnotiz":"Ääniviesti","{0} Videos":"{0} videota","Video":"Video","{0} Fotos":"{0} kuvaa","Foto":"Kuva","{0} Fotos und Videos":"{0} kuvaa ja videota","nicht mehr auf dem Server":"ei enää palvelimella","Laden fehlgeschlagen":"Lataus epäonnistui","Datei":"Tiedosto","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} skannasi QR-koodisi. Vertailkaa turvanumeroa varmistuaksenne.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Huomio: henkilön {0} avain on muuttunut. Vahvista uudelleen!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} otti katoavat viestit käyttöön ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} poisti katoavat viestit käytöstä.","{0} Std.":"{0} t","{0} hat die Gruppe «{1}» erstellt.":"{0} loi ryhmän «{1}».","{0} hat {1} hinzugefügt.":"{0} lisäsi henkilön {1}.","Du wurdest aus der Gruppe entfernt.":"Sinut poistettiin ryhmästä.","{0} hat {1} entfernt.":"{0} poisti henkilön {1}.","{0} hat die Gruppe verlassen.":"{0} poistui ryhmästä.","Du hast die Gruppe «{0}» erstellt.":"Loit ryhmän «{0}».","Neue Nachricht":"Uusi viesti","Nichts gefunden für «{0}».":"Ei tuloksia haulle «{0}».","Noch niemand auf Empfang":"Ei vielä ketään linjoilla","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Tavatkaa hetki: toinen näyttää QR-koodinsa, toinen skannaa sen. Valmista.","Meinen QR-Code zeigen":"Näytä QR-koodini","QR-Code scannen":"Skannaa QR-koodi","Team":"Tiimi","Du bist nicht mehr Mitglied":"Et ole enää jäsen","Verschlüsselt und bestätigt":"Salattu ja vahvistettu","Verschlüsselt, noch nicht bestätigt":"Salattu, ei vielä vahvistettu","Du hast diese Nachricht gelöscht":"Poistit tämän viestin","Diese Nachricht wurde gelöscht":"Tämä viesti poistettiin","DATEI":"TIEDOSTO","lädt …":"ladataan …","wird gesendet":"lähetetään","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Viestit, kuvat ja ääniviestit ovat päästä päähän salattuja. Palvelin näkee vain sotkua ja poistaa sen viimeistään 140 päivän kuluttua.","Selbstlöschend: {0}":"Katoava: {0}","Sprachnotiz wird geladen …":"Ladataan ääniviestiä …","Abspielen nicht möglich: {0} (Format {1})":"Toisto ei onnistu: {0} (muoto {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Tämä laite ei voi tallentaa ääniviestejä.","Kein Zugriff aufs Mikrofon.":"Ei pääsyä mikrofoniin.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Mikrofoni valmis – pidä nyt painettuna tallentaaksesi.","‹ Wischen zum Abbrechen":"‹ Pyyhkäise peruuttaaksesi","Abbrechen":"Peruuta","✔ Fertig – du bist der Admin":"✔ Valmis – olet admin","Mein QR-Code":"Oma QR-koodi","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Nyt voit kutsua ihmisiä. Tavatkaa, toinen asentaa Funkboxin ja skannaa tämän koodin.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Toinen napauttaa omassa Funkboxissaan <b>Skannaa kutsu</b> (uusi) tai ylhäällä skannauskuvaketta ja skannaa tämän koodin.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Koodin löydät aina kohdasta <b>+</b> → <b>Oma QR-koodi</b>.","Als Link schicken":"Lähetä linkkinä","Schliessen":"Sulje","Link statt QR-Code?":"Linkki QR-koodin sijaan?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Joku voi siepata ja vaihtaa linkin matkalla. Sen huomaa vain, jos vertailette myöhemmin <b>turvanumeroa</b>. Skannaaminen kasvokkain on turvallisempaa.","Trotzdem teilen":"Jaa silti","Schreib mir sicher über {0}:":"Kirjoita minulle turvallisesti {0} kautta:","Link kopiert":"Linkki kopioitu","Kamera wird gestartet …":"Kamera käynnistyy …","Aus einem Bild lesen":"Lue kuvasta","Einladungslink einfügen":"Liitä kutsulinkki","Einladungslink":"Kutsulinkki","Link einfügen":"Liitä linkki","Kein QR-Code im Bild gefunden.":"Kuvasta ei löytynyt QR-koodia.","Bild nicht lesbar.":"Kuva ei ole luettavissa.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Ei pääsyä kameraan. Voit myös lukea koodin kuvasta tai liittää linkin.","Halte den QR-Code in den Rahmen.":"Pidä QR-koodi kehyksen sisällä.","Das ist kein Funkbox-Code.":"Tämä ei ole Funkbox-koodi.","Das ist der Code einer anderen Person.":"Tämä on toisen henkilön koodi.","Achtung":"Huomio","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Skannattu avain <b>ei</b> vastaa tallennettua. Joku on ehkä asettunut väliin. Ei vahvistettu.","✔ Bestätigt: Schlüssel stimmt.":"✔ Vahvistettu: avain täsmää.","Das ist dein eigener Code.":"Tämä on oma koodisi.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Lisäsit henkilön {0} QR-koodilla. Avain on vahvistettu.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Lisäsit henkilön {0} linkillä. Vertailkaa turvanumeroa.","{0} aktualisiert":"{0} päivitetty","{0} hinzugefügt":"{0} lisätty","Neu":"Uusi","Mein QR-Code zeigen":"Näytä QR-koodini","Jemand scannt dich – fertig":"Joku skannaa sinut – valmista","Kontakt hinzufügen":"Lisää yhteystieto","Neue Gruppe":"Uusi ryhmä","aus deinen Kontakten":"yhteystiedoistasi","Kontakte":"Yhteystiedot","bestätigt":"vahvistettu","nicht bestätigt":"ei vahvistettu","Noch keine Kontakte.":"Ei vielä yhteystietoja.","Alle Kontakte sind schon drin.":"Kaikki yhteystiedot ovat jo mukana.","Füge zuerst Kontakte hinzu (QR-Code).":"Lisää ensin yhteystietoja (QR-koodi).","Mitglieder hinzufügen":"Lisää jäseniä","Name der Gruppe":"Ryhmän nimi","Hinzufügen":"Lisää","Gruppe erstellen":"Luo ryhmä","Wähle mindestens eine Person.":"Valitse vähintään yksi henkilö.","Du hast {0} hinzugefügt.":"Lisäsit henkilön {0}.","Gib der Gruppe einen Namen.":"Anna ryhmälle nimi.","nennt sich «{0}»":"käyttää nimeä «{0}»","Sicherheitsnummer":"Turvanumero","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Vertailkaa näitä numeroita molemmissa puhelimissa – tai skannatkaa toisenne. Jos ne täsmäävät, kukaan ei lue mukana.","Schlüssel hat sich geändert":"Avain on muuttunut","noch nicht bestätigt":"ei vielä vahvistettu","Code scannen und bestätigen":"Skannaa koodi ja vahvista","Zahlen stimmen überein":"Numerot täsmäävät","Umbenennen (nur bei dir)":"Nimeä uudelleen (vain sinulle)","Selbstlöschende Nachrichten":"Katoavat viestit","Kontakt und Chat löschen":"Poista yhteystieto ja keskustelu","Server":"Palvelin","bekannt über eine Gruppe":"tunnettu ryhmän kautta","Bestätigt":"Vahvistettu","Umbenennen":"Nimeä uudelleen","Name, den nur du siehst":"Nimi, jonka vain sinä näet","Kontakt löschen?":"Poistetaanko yhteystieto?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Tämän yhteystiedon keskustelu, kuvat ja avain poistetaan tältä laitteelta.","Löschen":"Poista","{0} Mitglieder":"{0} jäsentä","Mitglieder":"Jäsenet","nicht selbst bestätigt":"et ole itse vahvistanut","Gruppe umbenennen":"Nimeä ryhmä uudelleen","Gruppe löschen":"Poista ryhmä","Gruppe verlassen":"Poistu ryhmästä","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Jäsenet, joita et ole itse skannannut, tunnet ryhmän adminin kautta. Täyttä turvaa varten: vertaa turvanumeroa (napauta jäsentä).","Entfernen?":"Poistetaanko?","{0} aus der Gruppe entfernen?":"Poistetaanko {0} ryhmästä?","Entfernen":"Poista","Du hast {0} entfernt.":"Poistit henkilön {0}.","Name":"Nimi","Gruppe verlassen?":"Poistutaanko ryhmästä?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Et saa sen jälkeen enää tämän ryhmän viestejä.","Verlassen":"Poistu","Du hast die Gruppe verlassen.":"Poistuit ryhmästä.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Tämän keskustelun uudet viestit katoavat valitun ajan jälkeen – kaikilta.","Speichern":"Tallenna","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Otit katoavat viestit käyttöön ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Poistit katoavat viestit käytöstä.","Gruppen-Info":"Ryhmän tiedot","Kontakt-Info und Sicherheitsnummer":"Yhteystiedon tiedot ja turvanumero","Nicht mehr anheften":"Irrota kiinnitys","Chat anheften":"Kiinnitä keskustelu","Chat leeren":"Tyhjennä keskustelu","Chat leeren?":"Tyhjennetäänkö keskustelu?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Kaikki tämän keskustelun viestit ja kuvat poistetaan tältä laitteelta.","Leeren":"Tyhjennä","Antworten":"Vastaa","Kopieren":"Kopioi","Speichern / Teilen":"Tallenna / jaa","Info":"Tiedot","Für mich löschen":"Poista minulta","Für alle löschen":"Poista kaikilta","Kopiert":"Kopioitu","Nachricht":"Viesti","Gesendet: {0}":"Lähetetty: {0}","Zugestellt: {0} von {1}":"Toimitettu: {0}/{1}","Gelesen: {0} von {1}":"Luettu: {0}/{1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Luettu» näkyy vain, jos toinen osapuoli on ottanut lukukuittaukset käyttöön.","Für alle löschen?":"Poistetaanko kaikilta?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Viesti korvataan kaikilla tekstillä «poistettu». Joka sen jo näki, näki sen.","sprachnotiz":"aaniviesti","Noch nicht geladen.":"Ei vielä ladattu.","{0} von {1}":"{0}/{1}","Speichern oder teilen":"Tallenna tai jaa","Wird geladen …":"Ladataan …","Anhängen":"Liitä","Galerie":"Galleria","Kamera":"Kamera","Dokument":"Asiakirja","Fotos und Videos gehen in Originalgrösse raus.":"Kuvat ja videot lähtevät alkuperäisessä koossa.","Verwerfen":"Hylkää","An {0}":"Vastaanottaja {0}","Bildtext hinzufügen":"Lisää kuvateksti","Senden":"Lähetä","Foto in Originalgrösse":"Kuva alkuperäisessä koossa","Licht":"Valo","Aus der Galerie":"Galleriasta","Auslöser":"Laukaisin","Kamera wechseln":"Vaihda kameraa","Tippen für ein Foto, halten für ein Video":"Napauta kuvaa varten, pidä pohjassa videota varten","Tippen zum Starten, nochmals tippen zum Stoppen":"Napauta aloittaaksesi, napauta uudelleen lopettaaksesi","Ohne Mikrofon: Videos haben keinen Ton.":"Ilman mikrofonia: videoissa ei ole ääntä.","Kamera nicht erreichbar":"Kamera ei käytettävissä","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Salli Funkboxille pääsy kameraan puhelimen asetuksissa. Tai ota kuva kamerasovelluksella:","Kamera-App öffnen":"Avaa kamerasovellus","Videos aufnehmen geht auf diesem Gerät nicht.":"Videoiden tallennus ei onnistu tällä laitteella.","Zu kurz – länger gedrückt halten.":"Liian lyhyt – pidä pidempään.","Einstellungen":"Asetukset","Name ändern":"Vaihda nimi","Sprache":"Kieli","Datenschutz":"Tietosuoja","Lesebestätigungen senden":"Lähetä lukukuittaukset","Standort (GPS) aus Fotos entfernen":"Poista sijainti (GPS) kuvista","Text in Benachrichtigungen zeigen":"Näytä teksti ilmoituksissa","Benachrichtigungen erlauben":"Salli ilmoitukset","Sicherung":"Varmuuskopio","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Tärkeää iPhonessa: Safari voi poistaa tietoja. Varmuuskopioi säännöllisesti – tiedosto on salattu salasanallasi.","Sicherung erstellen":"Luo varmuuskopio","Sicherung wiederherstellen":"Palauta varmuuskopio","du bist Admin":"olet admin","wird geprüft …":"tarkistetaan …","Statistik (Admin)":"Tilastot (admin)","Neue Leute nur noch über mich":"Uudet ihmiset vain minun kauttani","Über":"Tietoja","Version":"Versio","gemeinfrei (The Unlicense)":"vapaasti käytettävissä (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Salaus: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paketit täytetty kiinteisiin kokoihin.","Nach Update suchen":"Etsi päivitystä","Alles auf diesem Gerät löschen":"Poista kaikki tältä laitteelta","erreichbar · Pakete werden nach {0} Tagen gelöscht":"tavoitettavissa · paketit poistetaan {0} päivän jälkeen","Dein Name":"Nimesi","So sehen dich neue Kontakte":"Näin uudet yhteystiedot näkevät sinut","Zuerst zum Home-Bildschirm hinzufügen.":"Lisää ensin kotivalikkoon.","Nicht möglich auf diesem Gerät.":"Ei mahdollista tällä laitteella.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Sallittu. Huom: ilman pushia vain, kun sovellus on auki.","Nicht erlaubt.":"Ei sallittu.","Server-Statistik":"Palvelintilastot","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Postilaatikot: {0} (aktiivisia 30 päivässä: {1})","Wartende Pakete: {0} ({1})":"Odottavat paketit: {0} ({1})","Dateien: {0} ({1})":"Tiedostot: {0} ({1})","Frist: {0} Tage · frei: {1}":"Säilytys: {0} päivää · vapaana: {1}","Inhalte sieht auch der Admin nicht.":"Edes admin ei näe sisältöjä.","Admin-Code":"Admin-koodi","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Vain sinulle. Älä koskaan anna eteenpäin. Sillä otat palvelimen käyttöön ja hallitset liittymistä.","Neue Leute nur noch über dich?":"Uudet ihmiset vain sinun kauttasi?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Tästä lähtien voivat liittyä vain ne, jotka skannaavat <b>sinun</b> QR-koodisi. Kaikki nykyiset keskustelut jatkuvat normaalisti.","Ja, so machen":"Kyllä, tehdään niin","Erledigt: Neue Leute nur noch über dich.":"Valmis: uudet ihmiset vain sinun kauttasi.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Tarkistettu. Uusi versio tulee voimaan seuraavalla käynnistyksellä.","Alles löschen?":"Poistetaanko kaikki?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Tämän laitteen avaimet, yhteystiedot, keskustelut ja kuvat poistetaan. Ilman varmuuskopiota se on lopullista.","Alles löschen":"Poista kaikki","Passwort für die Sicherung":"Varmuuskopion salasana","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Vähintään 8 merkkiä – ilman salasanaa varmuuskopio on arvoton","Zu kurz.":"Liian lyhyt.","Fotos mitsichern?":"Otetaanko kuvat mukaan?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Kuvien ja ääniviestien kanssa tiedosto on suurempi.","Mit Fotos":"Kuvien kanssa","Sicherung wird erstellt …":"Luodaan varmuuskopiota …","Keine Funkbox-Sicherung.":"Ei Funkbox-varmuuskopio.","Passwort der Sicherung":"Varmuuskopion salasana","Passwort":"Salasana","Passwort falsch oder Datei beschädigt.":"Väärä salasana tai vioittunut tiedosto.","Wiederherstellen?":"Palautetaanko?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Kaikki tällä laitteella korvataan varmuuskopiolla.","Ersetzen":"Korvaa","Wiederhergestellt.":"Palautettu.","Messenger":"Viestit","Sicher schreiben, nur unter euch.":"Kirjoita turvallisesti, vain keskenänne.","Noch kein Server":"Ei vielä palvelinta","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Viestisovellus toimii sovelluksen sync.php:n kautta. Admin ottaa sen käyttöön kohdassa Admin › Synkronointi ja laitteet.","Noch nicht eingerichtet":"Ei vielä käytössä","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin ottaa viestit käyttöön kohdassa Admin › Synkronointi ja laitteet › Viestit. Sen jälkeen synkronoi kerran.","Einen Moment …":"Hetkinen …","Dein Postfach wird eingerichtet.":"Postilaatikkoasi luodaan.","Ich":"Minä","Das hat nicht geklappt":"Se ei onnistunut","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Liittymiskoodi ei ole enää voimassa. Synkronoi ensin.","Nochmals versuchen":"Yritä uudelleen","Einladung von {0}":"Kutsu henkilöltä {0}","Niemand liest mit, auch der Server nicht":"Kukaan ei lue mukana, ei edes palvelin","Nur wer eingeladen ist, kommt rein":"Vain kutsutut pääsevät sisään","Ohne Telefonnummer":"Ilman puhelinnumeroa","Zuerst auf den Home-Bildschirm":"Ensin kotivalikkoon","So bleiben deine Chats sicher auf dem iPhone.":"Näin keskustelusi pysyvät turvassa iPhonessa.","Teilen":"Jaa","Zum Home-":"Lisää Koti-","Bildschirm":"valikkoon","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Napauta oikealla alhaalla <b>⋯</b> ja sitten <b>Jaa</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Vanhemmat iPhonet: napauta suoraan Jaa (neliö ja nuoli).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Valitse <b>Lisää Koti-valikkoon</b> ja napauta <b>Lisää</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Sulje Safari ja avaa <b>Funkbox</b> uudesta kuvakkeesta.","Wie heisst du?":"Mikä on nimesi?","Diesen Namen sehen deine Kontakte.":"Yhteystietosi näkevät tämän nimen.","Vorname":"Etunimi","Beitreten":"Liity","Einladung scannen":"Skannaa kutsu","Link statt QR-Code":"Linkki QR-koodin sijaan","Sicherung laden":"Lataa varmuuskopio","Als App installieren":"Asenna sovelluksena","Dieser Server ist noch frei":"Tämä palvelin on vielä vapaa","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Otat sen käyttöön ensimmäisenä ja sinusta tulee admin. Tämä onnistuu vain kerran.","Dein Vorname":"Etunimesi","Server einrichten":"Ota palvelin käyttöön","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Tämä viestisovellus kuuluu David’s APPiin. Admin ottaa sen käyttöön siellä: Admin › Synkronointi ja laitteet › Viestit. Sen jälkeen tarvitaan kutsu (QR-koodi).","Gib zuerst deinen Namen ein.":"Kirjoita ensin nimesi.","Das ist keine Funkbox-Einladung.":"Tämä ei ole Funkbox-kutsu.","Link hier einfügen":"Liitä linkki tähän","Verbinde …":"Yhdistetään …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Kutsu ei ole enää voimassa. Pyydä uusi QR-koodi.","Fehler: {0}":"Virhe: {0}","Richte ein …":"Otetaan käyttöön …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Liian myöhään: lataa funkbox.php uudelleen ja ota se heti käyttöön.","Dieser Server hat schon einen Admin.":"Tällä palvelimella on jo admin.","Aufnahme läuft":"Tallennus käynnissä","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Tallennustila ei käytettävissä (yksityinen selaus?). Funkbox tarvitsee IndexedDB:n.","Neue Version bereit – App neu öffnen.":"Uusi versio valmis – avaa sovellus uudelleen.","Kontakt hinzufügen?":"Lisätäänkö yhteystieto?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Lisätäänkö <b>{0}</b> linkin kautta? Vertailkaa sen jälkeen turvanumeroa.","Kein Zugang.":"Ei pääsyä.","Auf dem Server fehlt das Schreibrecht.":"Palvelimelta puuttuu kirjoitusoikeus.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Admin-koodi on liian lyhyt (vähintään 20 merkkiä).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Admin ottaa viestit käyttöön David’s APPissa (Admin › Synkronointi ja laitteet).","Der Server ist voll.":"Palvelin on täynnä.","Zu viele neue Postfächer heute.":"Liian monta uutta postilaatikkoa tänään.","Dieses Postfach gibt es schon.":"Tämä postilaatikko on jo olemassa.","Die Datei ist nicht mehr auf dem Server.":"Tiedosto ei ole enää palvelimella.","Das Paket ist zu gross.":"Paketti on liian suuri.","Das Postfach ist voll.":"Postilaatikko on täynnä.","Ein Teil ist zu gross für den Server.":"Osa on liian suuri palvelimelle.","Auf dem Server ist kaum noch Platz.":"Palvelimella ei ole juuri tilaa jäljellä.","Unbekannte Anfrage.":"Tuntematon pyyntö.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Käyttöönotto on auki vain 3 päivää lataamisen jälkeen: lataa funkbox.php uudelleen.","Neu: Kontakt, QR-Code oder Gruppe":"Uusi: yhteystieto, QR-koodi tai ryhmä","Senden oder Sprachnotiz":"Lähetä tai ääniviesti","Suchen":"Hae","Zurück":"Takaisin","Kamera: Foto oder Video":"Kamera: kuva tai video","Chat-Menü":"Keskusteluvalikko","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Valitse keskustelu vasemmalta.<br>Kaikki on päästä päähän salattua."},"hr":{"Text {0}":"Tekst {0}","Heute":"Danas","Gestern":"Jučer","Antwort des Servers unlesbar (läuft PHP?)":"Odgovor poslužitelja nečitljiv (radi li PHP?)","Fehler {0}":"Pogreška {0}","Der Server kennt dieses Postfach nicht (mehr).":"Poslužitelj (više) ne poznaje ovaj sandučić.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Nema veze s poslužiteljem – poruke čekaju i odlaze čim opet proradi.","Du":"Ti","Unbekannt":"Nepoznato","Gruppe":"Grupa","Nicht zustellbar: {0}":"Nije moguće dostaviti: {0}","Nachricht gelöscht":"Poruka izbrisana","Sprachnotiz":"Glasovna poruka","{0} Videos":"{0} videozapisa","Video":"Video","{0} Fotos":"{0} fotografija","Foto":"Fotografija","{0} Fotos und Videos":"{0} fotografija i videozapisa","nicht mehr auf dem Server":"više nije na poslužitelju","Laden fehlgeschlagen":"Učitavanje nije uspjelo","Datei":"Datoteka","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} je skenirao tvoj QR kod. Usporedite sigurnosni broj da budete sigurni.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Pažnja: ključ osobe {0} se promijenio. Ponovno potvrdi!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} je uključio nestajuće poruke ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} je isključio nestajuće poruke.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"{0} je stvorio grupu «{1}».","{0} hat {1} hinzugefügt.":"{0} je dodao {1}.","Du wurdest aus der Gruppe entfernt.":"Uklonjen si iz grupe.","{0} hat {1} entfernt.":"{0} je uklonio {1}.","{0} hat die Gruppe verlassen.":"{0} je napustio grupu.","Du hast die Gruppe «{0}» erstellt.":"Stvorio si grupu «{0}».","Neue Nachricht":"Nova poruka","Nichts gefunden für «{0}».":"Ništa nije pronađeno za «{0}».","Noch niemand auf Empfang":"Još nitko nije na vezi","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Nađite se nakratko: jedna osoba pokaže svoj QR kod, druga ga skenira. Gotovo.","Meinen QR-Code zeigen":"Pokaži moj QR kod","QR-Code scannen":"Skeniraj QR kod","Team":"Tim","Du bist nicht mehr Mitglied":"Više nisi član","Verschlüsselt und bestätigt":"Šifrirano i potvrđeno","Verschlüsselt, noch nicht bestätigt":"Šifrirano, još nije potvrđeno","Du hast diese Nachricht gelöscht":"Izbrisao si ovu poruku","Diese Nachricht wurde gelöscht":"Ova poruka je izbrisana","DATEI":"DATOTEKA","lädt …":"učitava se …","wird gesendet":"šalje se","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Poruke, fotografije i glasovne poruke šifrirane su s kraja na kraj. Poslužitelj vidi samo zbrku podataka i briše je najkasnije nakon 140 dana.","Selbstlöschend: {0}":"Nestajuće: {0}","Sprachnotiz wird geladen …":"Učitava se glasovna poruka …","Abspielen nicht möglich: {0} (Format {1})":"Reprodukcija nije moguća: {0} (format {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Ovaj uređaj ne može snimati glasovne poruke.","Kein Zugriff aufs Mikrofon.":"Nema pristupa mikrofonu.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Mikrofon spreman – sada drži pritisnuto za snimanje.","‹ Wischen zum Abbrechen":"‹ Povuci za odustajanje","Abbrechen":"Odustani","✔ Fertig – du bist der Admin":"✔ Gotovo – ti si admin","Mein QR-Code":"Moj QR kod","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Sada možeš pozivati ljude. Nađite se, druga osoba instalira Funkbox i skenira ovaj kod.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Druga osoba u svojem Funkboxu dodirne <b>Skeniraj pozivnicu</b> (novo) ili gore ikonu za skeniranje i skenira ovaj kod.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Kod uvijek nalaziš pod <b>+</b> → <b>Moj QR kod</b>.","Als Link schicken":"Pošalji kao poveznicu","Schliessen":"Zatvori","Link statt QR-Code?":"Poveznica umjesto QR koda?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Netko bi mogao usput presresti i zamijeniti poveznicu. To se primijeti tek kad kasnije usporedite <b>sigurnosni broj</b>. Skeniranje uživo je sigurnije.","Trotzdem teilen":"Ipak podijeli","Schreib mir sicher über {0}:":"Piši mi sigurno preko {0}:","Link kopiert":"Poveznica kopirana","Kamera wird gestartet …":"Pokreće se kamera …","Aus einem Bild lesen":"Pročitaj sa slike","Einladungslink einfügen":"Zalijepi poveznicu pozivnice","Einladungslink":"Poveznica pozivnice","Link einfügen":"Zalijepi poveznicu","Kein QR-Code im Bild gefunden.":"Na slici nije pronađen QR kod.","Bild nicht lesbar.":"Slika nije čitljiva.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Nema pristupa kameri. Kod možeš pročitati i sa slike ili zalijepiti poveznicu.","Halte den QR-Code in den Rahmen.":"Drži QR kod unutar okvira.","Das ist kein Funkbox-Code.":"Ovo nije Funkbox kod.","Das ist der Code einer anderen Person.":"Ovo je kod druge osobe.","Achtung":"Pažnja","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Skenirani ključ se <b>ne</b> podudara sa spremljenim. Netko se možda ubacio između. Nije potvrđeno.","✔ Bestätigt: Schlüssel stimmt.":"✔ Potvrđeno: ključ se podudara.","Das ist dein eigener Code.":"Ovo je tvoj vlastiti kod.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Dodao si {0} putem QR koda. Ključ je potvrđen.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Dodao si {0} putem poveznice. Usporedite sigurnosni broj.","{0} aktualisiert":"{0} ažurirano","{0} hinzugefügt":"{0} dodano","Neu":"Novo","Mein QR-Code zeigen":"Pokaži moj QR kod","Jemand scannt dich – fertig":"Netko te skenira – gotovo","Kontakt hinzufügen":"Dodaj kontakt","Neue Gruppe":"Nova grupa","aus deinen Kontakten":"iz tvojih kontakata","Kontakte":"Kontakti","bestätigt":"potvrđeno","nicht bestätigt":"nije potvrđeno","Noch keine Kontakte.":"Još nema kontakata.","Alle Kontakte sind schon drin.":"Svi kontakti su već unutra.","Füge zuerst Kontakte hinzu (QR-Code).":"Najprije dodaj kontakte (QR kod).","Mitglieder hinzufügen":"Dodaj članove","Name der Gruppe":"Naziv grupe","Hinzufügen":"Dodaj","Gruppe erstellen":"Stvori grupu","Wähle mindestens eine Person.":"Odaberi barem jednu osobu.","Du hast {0} hinzugefügt.":"Dodao si {0}.","Gib der Gruppe einen Namen.":"Daj grupi naziv.","nennt sich «{0}»":"zove se «{0}»","Sicherheitsnummer":"Sigurnosni broj","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Usporedite ove brojeve na oba mobitela – ili se skenirajte međusobno. Ako se podudaraju, nitko ne čita.","Schlüssel hat sich geändert":"Ključ se promijenio","noch nicht bestätigt":"još nije potvrđeno","Code scannen und bestätigen":"Skeniraj kod i potvrdi","Zahlen stimmen überein":"Brojevi se podudaraju","Umbenennen (nur bei dir)":"Preimenuj (samo kod tebe)","Selbstlöschende Nachrichten":"Nestajuće poruke","Kontakt und Chat löschen":"Izbriši kontakt i razgovor","Server":"Poslužitelj","bekannt über eine Gruppe":"poznat preko grupe","Bestätigt":"Potvrđeno","Umbenennen":"Preimenuj","Name, den nur du siehst":"Ime koje vidiš samo ti","Kontakt löschen?":"Izbrisati kontakt?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Razgovor, fotografije i ključ ovog kontakta brišu se na ovom uređaju.","Löschen":"Izbriši","{0} Mitglieder":"{0} članova","Mitglieder":"Članovi","nicht selbst bestätigt":"nisi sam potvrdio","Gruppe umbenennen":"Preimenuj grupu","Gruppe löschen":"Izbriši grupu","Gruppe verlassen":"Napusti grupu","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Članove koje nisi sam skenirao poznaješ preko admina grupe. Za potpunu sigurnost: usporedi sigurnosni broj (dodirni člana).","Entfernen?":"Ukloniti?","{0} aus der Gruppe entfernen?":"Ukloniti {0} iz grupe?","Entfernen":"Ukloni","Du hast {0} entfernt.":"Uklonio si {0}.","Name":"Ime","Gruppe verlassen?":"Napustiti grupu?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Nakon toga više nećeš primati poruke ove grupe.","Verlassen":"Napusti","Du hast die Gruppe verlassen.":"Napustio si grupu.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Nove poruke u ovom razgovoru nestaju nakon odabranog vremena – kod svih.","Speichern":"Spremi","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Uključio si nestajuće poruke ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Isključio si nestajuće poruke.","Gruppen-Info":"Podaci o grupi","Kontakt-Info und Sicherheitsnummer":"Podaci o kontaktu i sigurnosni broj","Nicht mehr anheften":"Otkvači","Chat anheften":"Prikvači razgovor","Chat leeren":"Isprazni razgovor","Chat leeren?":"Isprazniti razgovor?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Sve poruke i fotografije ovog razgovora brišu se na ovom uređaju.","Leeren":"Isprazni","Antworten":"Odgovori","Kopieren":"Kopiraj","Speichern / Teilen":"Spremi / podijeli","Info":"Info","Für mich löschen":"Izbriši za mene","Für alle löschen":"Izbriši za sve","Kopiert":"Kopirano","Nachricht":"Poruka","Gesendet: {0}":"Poslano: {0}","Zugestellt: {0} von {1}":"Dostavljeno: {0} od {1}","Gelesen: {0} von {1}":"Pročitano: {0} od {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Pročitano» se pojavljuje samo ako je druga strana uključila potvrde čitanja.","Für alle löschen?":"Izbrisati za sve?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Poruka se kod svih zamjenjuje s «izbrisano». Tko ju je već vidio, vidio ju je.","sprachnotiz":"glasovna-poruka","Noch nicht geladen.":"Još nije učitano.","{0} von {1}":"{0} od {1}","Speichern oder teilen":"Spremi ili podijeli","Wird geladen …":"Učitava se …","Anhängen":"Priloži","Galerie":"Galerija","Kamera":"Kamera","Dokument":"Dokument","Fotos und Videos gehen in Originalgrösse raus.":"Fotografije i videozapisi šalju se u izvornoj veličini.","Verwerfen":"Odbaci","An {0}":"Za {0}","Bildtext hinzufügen":"Dodaj opis","Senden":"Pošalji","Foto in Originalgrösse":"Fotografija u izvornoj veličini","Licht":"Svjetlo","Aus der Galerie":"Iz galerije","Auslöser":"Okidač","Kamera wechseln":"Promijeni kameru","Tippen für ein Foto, halten für ein Video":"Dodirni za fotografiju, drži za video","Tippen zum Starten, nochmals tippen zum Stoppen":"Dodirni za početak, ponovno dodirni za kraj","Ohne Mikrofon: Videos haben keinen Ton.":"Bez mikrofona: videozapisi nemaju zvuk.","Kamera nicht erreichbar":"Kamera nije dostupna","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Dopusti Funkboxu pristup kameri u postavkama mobitela. Ili snimi fotografiju aplikacijom kamere:","Kamera-App öffnen":"Otvori aplikaciju kamere","Videos aufnehmen geht auf diesem Gerät nicht.":"Snimanje videozapisa nije moguće na ovom uređaju.","Zu kurz – länger gedrückt halten.":"Prekratko – drži dulje.","Einstellungen":"Postavke","Name ändern":"Promijeni ime","Sprache":"Jezik","Datenschutz":"Privatnost","Lesebestätigungen senden":"Šalji potvrde čitanja","Standort (GPS) aus Fotos entfernen":"Ukloni lokaciju (GPS) s fotografija","Text in Benachrichtigungen zeigen":"Prikaži tekst u obavijestima","Benachrichtigungen erlauben":"Dopusti obavijesti","Sicherung":"Sigurnosna kopija","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Važno na iPhoneu: Safari može izbrisati podatke. Redovito radi sigurnosne kopije – datoteka je šifrirana tvojom lozinkom.","Sicherung erstellen":"Izradi sigurnosnu kopiju","Sicherung wiederherstellen":"Vrati sigurnosnu kopiju","du bist Admin":"ti si admin","wird geprüft …":"provjerava se …","Statistik (Admin)":"Statistika (admin)","Neue Leute nur noch über mich":"Novi ljudi samo preko mene","Über":"O aplikaciji","Version":"Verzija","gemeinfrei (The Unlicense)":"javno dobro (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Šifriranje: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paketi dopunjeni na fiksne veličine.","Nach Update suchen":"Potraži ažuriranje","Alles auf diesem Gerät löschen":"Izbriši sve na ovom uređaju","erreichbar · Pakete werden nach {0} Tagen gelöscht":"dostupno · paketi se brišu nakon {0} dana","Dein Name":"Tvoje ime","So sehen dich neue Kontakte":"Ovako te vide novi kontakti","Zuerst zum Home-Bildschirm hinzufügen.":"Najprije dodaj na početni zaslon.","Nicht möglich auf diesem Gerät.":"Nije moguće na ovom uređaju.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Dopušteno. Napomena: bez pusha samo dok je aplikacija otvorena.","Nicht erlaubt.":"Nije dopušteno.","Server-Statistik":"Statistika poslužitelja","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Sandučići: {0} (aktivni u 30 dana: {1})","Wartende Pakete: {0} ({1})":"Paketi na čekanju: {0} ({1})","Dateien: {0} ({1})":"Datoteke: {0} ({1})","Frist: {0} Tage · frei: {1}":"Rok: {0} dana · slobodno: {1}","Inhalte sieht auch der Admin nicht.":"Ni admin ne vidi sadržaj.","Admin-Code":"Admin kod","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Samo za tebe. Nikad ga ne daji dalje. Njime postavljaš poslužitelj i upravljaš pristupanjem.","Neue Leute nur noch über dich?":"Novi ljudi samo preko tebe?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Od sada se mogu pridružiti samo osobe koje skeniraju <b>tvoj</b> QR kod. Svi postojeći razgovori nastavljaju se normalno.","Ja, so machen":"Da, tako","Erledigt: Neue Leute nur noch über dich.":"Gotovo: novi ljudi samo preko tebe.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Provjereno. Nova verzija postaje aktivna pri sljedećem pokretanju.","Alles löschen?":"Izbrisati sve?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Ključevi, kontakti, razgovori i fotografije na ovom uređaju brišu se. Bez sigurnosne kopije to je konačno.","Alles löschen":"Izbriši sve","Passwort für die Sicherung":"Lozinka za sigurnosnu kopiju","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Najmanje 8 znakova – bez lozinke sigurnosna kopija ne vrijedi ništa","Zu kurz.":"Prekratko.","Fotos mitsichern?":"Uključiti i fotografije?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"S fotografijama i glasovnim porukama datoteka je veća.","Mit Fotos":"S fotografijama","Sicherung wird erstellt …":"Izrađuje se sigurnosna kopija …","Keine Funkbox-Sicherung.":"Nije Funkbox sigurnosna kopija.","Passwort der Sicherung":"Lozinka sigurnosne kopije","Passwort":"Lozinka","Passwort falsch oder Datei beschädigt.":"Pogrešna lozinka ili oštećena datoteka.","Wiederherstellen?":"Vratiti?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Sve na ovom uređaju zamjenjuje se sigurnosnom kopijom.","Ersetzen":"Zamijeni","Wiederhergestellt.":"Vraćeno.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Piši sigurno, samo među vama.","Noch kein Server":"Još nema poslužitelja","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Messenger radi preko sync.php aplikacije. Admin ga postavlja pod Admin › Sinkronizacija i uređaji.","Noch nicht eingerichtet":"Još nije postavljeno","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin uključuje messenger pod Admin › Sinkronizacija i uređaji › Messenger. Nakon toga jednom sinkroniziraj.","Einen Moment …":"Trenutak …","Dein Postfach wird eingerichtet.":"Tvoj sandučić se postavlja.","Ich":"Ja","Das hat nicht geklappt":"To nije uspjelo","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Kod za pristupanje više ne vrijedi. Najprije sinkroniziraj.","Nochmals versuchen":"Pokušaj ponovno","Einladung von {0}":"Pozivnica od {0}","Niemand liest mit, auch der Server nicht":"Nitko ne čita, ni poslužitelj","Nur wer eingeladen ist, kommt rein":"Ulazi samo tko je pozvan","Ohne Telefonnummer":"Bez broja telefona","Zuerst auf den Home-Bildschirm":"Najprije na početni zaslon","So bleiben deine Chats sicher auf dem iPhone.":"Tako tvoji razgovori ostaju sigurni na iPhoneu.","Teilen":"Podijeli","Zum Home-":"Dodaj na","Bildschirm":"početni zaslon","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Dodirni <b>⋯</b> dolje desno, zatim <b>Podijeli</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Stariji iPhonei: izravno dodirni Podijeli (kvadrat sa strelicom).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Odaberi <b>Dodaj na početni zaslon</b> i dodirni <b>Dodaj</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Zatvori Safari i otvori <b>Funkbox</b> preko nove ikone.","Wie heisst du?":"Kako se zoveš?","Diesen Namen sehen deine Kontakte.":"Tvoji kontakti vide ovo ime.","Vorname":"Ime","Beitreten":"Pridruži se","Einladung scannen":"Skeniraj pozivnicu","Link statt QR-Code":"Poveznica umjesto QR koda","Sicherung laden":"Učitaj sigurnosnu kopiju","Als App installieren":"Instaliraj kao aplikaciju","Dieser Server ist noch frei":"Ovaj poslužitelj je još slobodan","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Postavljaš ga prvi i postaješ admin. To ide samo jednom.","Dein Vorname":"Tvoje ime","Server einrichten":"Postavi poslužitelj","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Ovaj messenger pripada David’s APP. Admin ga ondje uključuje: Admin › Sinkronizacija i uređaji › Messenger. Nakon toga treba pozivnica (QR kod).","Gib zuerst deinen Namen ein.":"Najprije upiši svoje ime.","Das ist keine Funkbox-Einladung.":"Ovo nije Funkbox pozivnica.","Link hier einfügen":"Ovdje zalijepi poveznicu","Verbinde …":"Povezivanje …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Pozivnica više ne vrijedi. Zatraži novi QR kod.","Fehler: {0}":"Pogreška: {0}","Richte ein …":"Postavljanje …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Prekasno: ponovno učitaj funkbox.php, zatim ga odmah postavi.","Dieser Server hat schon einen Admin.":"Ovaj poslužitelj već ima admina.","Aufnahme läuft":"Snimanje u tijeku","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Pohrana nije dostupna (privatno pregledavanje?). Funkbox treba IndexedDB.","Neue Version bereit – App neu öffnen.":"Nova verzija spremna – ponovno otvori aplikaciju.","Kontakt hinzufügen?":"Dodati kontakt?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Dodati <b>{0}</b> putem poveznice? Zatim usporedite sigurnosni broj.","Kein Zugang.":"Nema pristupa.","Auf dem Server fehlt das Schreibrecht.":"Poslužitelju nedostaje pravo pisanja.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Admin kod je prekratak (najmanje 20 znakova).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Messenger postavlja admin u David’s APP (Admin › Sinkronizacija i uređaji).","Der Server ist voll.":"Poslužitelj je pun.","Zu viele neue Postfächer heute.":"Previše novih sandučića danas.","Dieses Postfach gibt es schon.":"Ovaj sandučić već postoji.","Die Datei ist nicht mehr auf dem Server.":"Datoteka više nije na poslužitelju.","Das Paket ist zu gross.":"Paket je prevelik.","Das Postfach ist voll.":"Sandučić je pun.","Ein Teil ist zu gross für den Server.":"Jedan dio je prevelik za poslužitelj.","Auf dem Server ist kaum noch Platz.":"Na poslužitelju gotovo nema mjesta.","Unbekannte Anfrage.":"Nepoznat zahtjev.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Postavljanje je otvoreno samo 3 dana nakon učitavanja: ponovno učitaj funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Novo: kontakt, QR kod ili grupa","Senden oder Sprachnotiz":"Pošalji ili glasovna poruka","Suchen":"Traži","Zurück":"Natrag","Kamera: Foto oder Video":"Kamera: fotografija ili video","Chat-Menü":"Izbornik razgovora","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Odaberi razgovor lijevo.<br>Sve je šifrirano s kraja na kraj."},"tr":{"Text {0}":"Metin {0}","Heute":"Bugün","Gestern":"Dün","Antwort des Servers unlesbar (läuft PHP?)":"Sunucu yanıtı okunamıyor (PHP çalışıyor mu?)","Fehler {0}":"Hata {0}","Der Server kennt dieses Postfach nicht (mehr).":"Sunucu bu posta kutusunu tanımıyor (artık).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Sunucuya bağlantı yok – mesajlar bekler ve bağlantı gelir gelmez gönderilir.","Du":"Sen","Unbekannt":"Bilinmiyor","Gruppe":"Grup","Nicht zustellbar: {0}":"Teslim edilemedi: {0}","Nachricht gelöscht":"Mesaj silindi","Sprachnotiz":"Sesli mesaj","{0} Videos":"{0} video","Video":"Video","{0} Fotos":"{0} fotoğraf","Foto":"Fotoğraf","{0} Fotos und Videos":"{0} fotoğraf ve video","nicht mehr auf dem Server":"artık sunucuda değil","Laden fehlgeschlagen":"Yükleme başarısız","Datei":"Dosya","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} QR kodunu taradı. Emin olmak için güvenlik numarasını karşılaştırın.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Dikkat: {0} kişisinin anahtarı değişti. Yeniden onayla!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} kaybolan mesajları açtı ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} kaybolan mesajları kapattı.","{0} Std.":"{0} sa","{0} hat die Gruppe «{1}» erstellt.":"{0} «{1}» grubunu oluşturdu.","{0} hat {1} hinzugefügt.":"{0}, {1} kişisini ekledi.","Du wurdest aus der Gruppe entfernt.":"Gruptan çıkarıldın.","{0} hat {1} entfernt.":"{0}, {1} kişisini çıkardı.","{0} hat die Gruppe verlassen.":"{0} gruptan ayrıldı.","Du hast die Gruppe «{0}» erstellt.":"«{0}» grubunu oluşturdun.","Neue Nachricht":"Yeni mesaj","Nichts gefunden für «{0}».":"«{0}» için bir şey bulunamadı.","Noch niemand auf Empfang":"Henüz kimse yayında değil","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Kısaca buluşun: biri QR kodunu gösterir, diğeri tarar. Bu kadar.","Meinen QR-Code zeigen":"QR kodumu göster","QR-Code scannen":"QR kodu tara","Team":"Ekip","Du bist nicht mehr Mitglied":"Artık üye değilsin","Verschlüsselt und bestätigt":"Şifreli ve onaylı","Verschlüsselt, noch nicht bestätigt":"Şifreli, henüz onaylanmadı","Du hast diese Nachricht gelöscht":"Bu mesajı sildin","Diese Nachricht wurde gelöscht":"Bu mesaj silindi","DATEI":"DOSYA","lädt …":"yükleniyor …","wird gesendet":"gönderiliyor","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Mesajlar, fotoğraflar ve sesli mesajlar uçtan uca şifrelidir. Sunucu yalnızca karışık veri görür ve en geç 140 gün sonra siler.","Selbstlöschend: {0}":"Kaybolan: {0}","Sprachnotiz wird geladen …":"Sesli mesaj yükleniyor …","Abspielen nicht möglich: {0} (Format {1})":"Oynatılamıyor: {0} (biçim {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Bu cihaz sesli mesaj kaydedemez.","Kein Zugriff aufs Mikrofon.":"Mikrofona erişim yok.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Mikrofon hazır – şimdi kaydetmek için basılı tut.","‹ Wischen zum Abbrechen":"‹ İptal için kaydır","Abbrechen":"İptal","✔ Fertig – du bist der Admin":"✔ Tamam – admin sensin","Mein QR-Code":"QR kodum","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Artık insanları davet edebilirsin. Buluşun, diğer kişi Funkbox’ı kurar ve bu kodu tarar.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Diğer kişi kendi Funkbox’ında <b>Daveti tara</b> (yeni) veya üstteki tarama simgesine dokunur ve bu kodu tarar.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Kodu her zaman <b>+</b> → <b>QR kodum</b> altında bulursun.","Als Link schicken":"Bağlantı olarak gönder","Schliessen":"Kapat","Link statt QR-Code?":"QR kod yerine bağlantı mı?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Biri bağlantıyı yolda yakalayıp değiştirebilir. Bunu ancak sonra <b>güvenlik numarasını</b> karşılaştırırsanız fark edersiniz. Yüz yüze taramak daha güvenlidir.","Trotzdem teilen":"Yine de paylaş","Schreib mir sicher über {0}:":"Bana {0} üzerinden güvenle yaz:","Link kopiert":"Bağlantı kopyalandı","Kamera wird gestartet …":"Kamera başlatılıyor …","Aus einem Bild lesen":"Bir resimden oku","Einladungslink einfügen":"Davet bağlantısını yapıştır","Einladungslink":"Davet bağlantısı","Link einfügen":"Bağlantıyı yapıştır","Kein QR-Code im Bild gefunden.":"Resimde QR kod bulunamadı.","Bild nicht lesbar.":"Resim okunamıyor.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Kamera erişimi yok. Kodu bir resimden de okuyabilir veya bağlantıyı yapıştırabilirsin.","Halte den QR-Code in den Rahmen.":"QR kodu çerçevenin içinde tut.","Das ist kein Funkbox-Code.":"Bu bir Funkbox kodu değil.","Das ist der Code einer anderen Person.":"Bu başka birinin kodu.","Achtung":"Dikkat","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Taranan anahtar kayıtlı olanla <b>eşleşmiyor</b>. Araya biri girmiş olabilir. Onaylanmadı.","✔ Bestätigt: Schlüssel stimmt.":"✔ Onaylandı: anahtar eşleşiyor.","Das ist dein eigener Code.":"Bu senin kendi kodun.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"{0} kişisini QR kodla ekledin. Anahtar onaylandı.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"{0} kişisini bir bağlantıyla ekledin. Güvenlik numarasını karşılaştırın.","{0} aktualisiert":"{0} güncellendi","{0} hinzugefügt":"{0} eklendi","Neu":"Yeni","Mein QR-Code zeigen":"QR kodumu göster","Jemand scannt dich – fertig":"Biri seni tarar – bu kadar","Kontakt hinzufügen":"Kişi ekle","Neue Gruppe":"Yeni grup","aus deinen Kontakten":"kişilerinden","Kontakte":"Kişiler","bestätigt":"onaylı","nicht bestätigt":"onaylanmadı","Noch keine Kontakte.":"Henüz kişi yok.","Alle Kontakte sind schon drin.":"Tüm kişiler zaten içeride.","Füge zuerst Kontakte hinzu (QR-Code).":"Önce kişi ekle (QR kod).","Mitglieder hinzufügen":"Üye ekle","Name der Gruppe":"Grup adı","Hinzufügen":"Ekle","Gruppe erstellen":"Grup oluştur","Wähle mindestens eine Person.":"En az bir kişi seç.","Du hast {0} hinzugefügt.":"{0} kişisini ekledin.","Gib der Gruppe einen Namen.":"Gruba bir ad ver.","nennt sich «{0}»":"adı «{0}»","Sicherheitsnummer":"Güvenlik numarası","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Bu sayıları iki telefonda karşılaştırın – veya birbirinizi tarayın. Eşleşirlerse kimse okumuyor.","Schlüssel hat sich geändert":"Anahtar değişti","noch nicht bestätigt":"henüz onaylanmadı","Code scannen und bestätigen":"Kodu tara ve onayla","Zahlen stimmen überein":"Sayılar eşleşiyor","Umbenennen (nur bei dir)":"Yeniden adlandır (sadece sende)","Selbstlöschende Nachrichten":"Kaybolan mesajlar","Kontakt und Chat löschen":"Kişiyi ve sohbeti sil","Server":"Sunucu","bekannt über eine Gruppe":"bir grup üzerinden tanınıyor","Bestätigt":"Onaylandı","Umbenennen":"Yeniden adlandır","Name, den nur du siehst":"Sadece senin gördüğün ad","Kontakt löschen?":"Kişi silinsin mi?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Bu kişinin sohbeti, fotoğrafları ve anahtarı bu cihazdan silinir.","Löschen":"Sil","{0} Mitglieder":"{0} üye","Mitglieder":"Üyeler","nicht selbst bestätigt":"kendin onaylamadın","Gruppe umbenennen":"Grubu yeniden adlandır","Gruppe löschen":"Grubu sil","Gruppe verlassen":"Gruptan ayrıl","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Kendin taramadığın üyeleri grubun admini üzerinden tanıyorsun. Tam güvenlik için: güvenlik numarasını karşılaştır (üyeye dokun).","Entfernen?":"Çıkarılsın mı?","{0} aus der Gruppe entfernen?":"{0} gruptan çıkarılsın mı?","Entfernen":"Çıkar","Du hast {0} entfernt.":"{0} kişisini çıkardın.","Name":"Ad","Gruppe verlassen?":"Gruptan ayrılınsın mı?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Sonrasında bu gruptan mesaj almayacaksın.","Verlassen":"Ayrıl","Du hast die Gruppe verlassen.":"Gruptan ayrıldın.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Bu sohbetteki yeni mesajlar seçilen süreden sonra kaybolur – herkeste.","Speichern":"Kaydet","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Kaybolan mesajları açtın ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Kaybolan mesajları kapattın.","Gruppen-Info":"Grup bilgisi","Kontakt-Info und Sicherheitsnummer":"Kişi bilgisi ve güvenlik numarası","Nicht mehr anheften":"Sabitlemeyi kaldır","Chat anheften":"Sohbeti sabitle","Chat leeren":"Sohbeti temizle","Chat leeren?":"Sohbet temizlensin mi?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Bu sohbetin tüm mesajları ve fotoğrafları bu cihazdan silinir.","Leeren":"Temizle","Antworten":"Yanıtla","Kopieren":"Kopyala","Speichern / Teilen":"Kaydet / paylaş","Info":"Bilgi","Für mich löschen":"Benden sil","Für alle löschen":"Herkesten sil","Kopiert":"Kopyalandı","Nachricht":"Mesaj","Gesendet: {0}":"Gönderildi: {0}","Zugestellt: {0} von {1}":"Teslim edildi: {0} / {1}","Gelesen: {0} von {1}":"Okundu: {0} / {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Okundu» yalnızca karşı taraf okundu bilgisini açtıysa görünür.","Für alle löschen?":"Herkesten silinsin mi?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Mesaj herkeste «silindi» ile değiştirilir. Daha önce gören, görmüştür.","sprachnotiz":"sesli-mesaj","Noch nicht geladen.":"Henüz yüklenmedi.","{0} von {1}":"{0} / {1}","Speichern oder teilen":"Kaydet veya paylaş","Wird geladen …":"Yükleniyor …","Anhängen":"Ekle","Galerie":"Galeri","Kamera":"Kamera","Dokument":"Belge","Fotos und Videos gehen in Originalgrösse raus.":"Fotoğraf ve videolar orijinal boyutta gider.","Verwerfen":"Vazgeç","An {0}":"Alıcı: {0}","Bildtext hinzufügen":"Açıklama ekle","Senden":"Gönder","Foto in Originalgrösse":"Orijinal boyutta fotoğraf","Licht":"Işık","Aus der Galerie":"Galeriden","Auslöser":"Deklanşör","Kamera wechseln":"Kamerayı değiştir","Tippen für ein Foto, halten für ein Video":"Fotoğraf için dokun, video için basılı tut","Tippen zum Starten, nochmals tippen zum Stoppen":"Başlatmak için dokun, durdurmak için tekrar dokun","Ohne Mikrofon: Videos haben keinen Ton.":"Mikrofon olmadan: videolarda ses yok.","Kamera nicht erreichbar":"Kameraya ulaşılamıyor","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Telefon ayarlarında Funkbox’a kamera erişimi ver. Ya da fotoğrafı kamera uygulamasıyla çek:","Kamera-App öffnen":"Kamera uygulamasını aç","Videos aufnehmen geht auf diesem Gerät nicht.":"Bu cihazda video kaydı mümkün değil.","Zu kurz – länger gedrückt halten.":"Çok kısa – daha uzun basılı tut.","Einstellungen":"Ayarlar","Name ändern":"Adı değiştir","Sprache":"Dil","Datenschutz":"Gizlilik","Lesebestätigungen senden":"Okundu bilgisi gönder","Standort (GPS) aus Fotos entfernen":"Fotoğraflardan konumu (GPS) kaldır","Text in Benachrichtigungen zeigen":"Bildirimlerde metni göster","Benachrichtigungen erlauben":"Bildirimlere izin ver","Sicherung":"Yedek","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"iPhone’da önemli: Safari verileri silebilir. Düzenli yedekle – dosya şifrenle şifrelenir.","Sicherung erstellen":"Yedek oluştur","Sicherung wiederherstellen":"Yedeği geri yükle","du bist Admin":"admin sensin","wird geprüft …":"kontrol ediliyor …","Statistik (Admin)":"İstatistik (admin)","Neue Leute nur noch über mich":"Yeni kişiler sadece benim üzerimden","Über":"Hakkında","Version":"Sürüm","gemeinfrei (The Unlicense)":"kamu malı (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Şifreleme: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paketler sabit boyutlara doldurulur.","Nach Update suchen":"Güncelleme ara","Alles auf diesem Gerät löschen":"Bu cihazdaki her şeyi sil","erreichbar · Pakete werden nach {0} Tagen gelöscht":"erişilebilir · paketler {0} gün sonra silinir","Dein Name":"Adın","So sehen dich neue Kontakte":"Yeni kişiler seni böyle görür","Zuerst zum Home-Bildschirm hinzufügen.":"Önce ana ekrana ekle.","Nicht möglich auf diesem Gerät.":"Bu cihazda mümkün değil.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"İzin verildi. Not: push olmadan yalnızca uygulama açıkken.","Nicht erlaubt.":"İzin verilmedi.","Server-Statistik":"Sunucu istatistiği","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Posta kutuları: {0} (30 günde aktif: {1})","Wartende Pakete: {0} ({1})":"Bekleyen paketler: {0} ({1})","Dateien: {0} ({1})":"Dosyalar: {0} ({1})","Frist: {0} Tage · frei: {1}":"Süre: {0} gün · boş: {1}","Inhalte sieht auch der Admin nicht.":"İçerikleri admin de göremez.","Admin-Code":"Admin kodu","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Sadece senin için. Asla başkasına verme. Bununla sunucuyu kurar ve katılımı yönetirsin.","Neue Leute nur noch über dich?":"Yeni kişiler sadece senin üzerinden mi?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Bundan sonra yalnızca <b>senin</b> QR kodunu tarayan kişiler katılabilir. Mevcut tüm sohbetler normal devam eder.","Ja, so machen":"Evet, böyle yap","Erledigt: Neue Leute nur noch über dich.":"Tamam: yeni kişiler sadece senin üzerinden.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Kontrol edildi. Yeni sürüm bir sonraki başlatmada etkin olur.","Alles löschen?":"Her şey silinsin mi?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Bu cihazdaki anahtarlar, kişiler, sohbetler ve fotoğraflar silinir. Yedek olmadan bu kalıcıdır.","Alles löschen":"Her şeyi sil","Passwort für die Sicherung":"Yedek şifresi","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"En az 8 karakter – şifresiz yedek değersizdir","Zu kurz.":"Çok kısa.","Fotos mitsichern?":"Fotoğraflar da yedeklensin mi?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Fotoğraf ve sesli mesajlarla dosya büyür.","Mit Fotos":"Fotoğraflarla","Sicherung wird erstellt …":"Yedek oluşturuluyor …","Keine Funkbox-Sicherung.":"Funkbox yedeği değil.","Passwort der Sicherung":"Yedeğin şifresi","Passwort":"Şifre","Passwort falsch oder Datei beschädigt.":"Şifre yanlış veya dosya bozuk.","Wiederherstellen?":"Geri yüklensin mi?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Bu cihazdaki her şey yedekle değiştirilir.","Ersetzen":"Değiştir","Wiederhergestellt.":"Geri yüklendi.","Messenger":"Mesajlaşma","Sicher schreiben, nur unter euch.":"Güvenle yaz, sadece aranızda.","Noch kein Server":"Henüz sunucu yok","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Mesajlaşma uygulamanın sync.php dosyası üzerinden çalışır. Admin bunu Admin › Senkronizasyon ve cihazlar altında kurar.","Noch nicht eingerichtet":"Henüz kurulmadı","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin mesajlaşmayı Admin › Senkronizasyon ve cihazlar › Mesajlaşma altında açar. Sonra bir kez senkronize et.","Einen Moment …":"Bir dakika …","Dein Postfach wird eingerichtet.":"Posta kutun kuruluyor.","Ich":"Ben","Das hat nicht geklappt":"Bu olmadı","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Katılım kodu artık geçerli değil. Önce senkronize et.","Nochmals versuchen":"Tekrar dene","Einladung von {0}":"{0} kişisinden davet","Niemand liest mit, auch der Server nicht":"Kimse okumaz, sunucu bile","Nur wer eingeladen ist, kommt rein":"Sadece davet edilenler girer","Ohne Telefonnummer":"Telefon numarası olmadan","Zuerst auf den Home-Bildschirm":"Önce ana ekrana","So bleiben deine Chats sicher auf dem iPhone.":"Böylece sohbetlerin iPhone’da güvende kalır.","Teilen":"Paylaş","Zum Home-":"Ana Ekrana","Bildschirm":"Ekle","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Sağ altta <b>⋯</b> simgesine, sonra <b>Paylaş</b>’a dokun.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Eski iPhone’lar: doğrudan Paylaş’a dokun (oklu kare).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"<b>Ana Ekrana Ekle</b>’yi seç ve <b>Ekle</b>’ye dokun.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Safari’yi kapat ve <b>Funkbox</b>’ı yeni simgeden aç.","Wie heisst du?":"Adın ne?","Diesen Namen sehen deine Kontakte.":"Kişilerin bu adı görür.","Vorname":"Ad","Beitreten":"Katıl","Einladung scannen":"Daveti tara","Link statt QR-Code":"QR kod yerine bağlantı","Sicherung laden":"Yedeği yükle","Als App installieren":"Uygulama olarak kur","Dieser Server ist noch frei":"Bu sunucu henüz boş","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"İlk sen kurarsın ve admin olursun. Bu yalnızca bir kez olur.","Dein Vorname":"Adın","Server einrichten":"Sunucuyu kur","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Bu mesajlaşma David’s APP’e aittir. Admin onu orada açar: Admin › Senkronizasyon ve cihazlar › Mesajlaşma. Sonra bir davet (QR kod) gerekir.","Gib zuerst deinen Namen ein.":"Önce adını gir.","Das ist keine Funkbox-Einladung.":"Bu bir Funkbox daveti değil.","Link hier einfügen":"Bağlantıyı buraya yapıştır","Verbinde …":"Bağlanıyor …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Davet artık geçerli değil. Yeni bir QR kod iste.","Fehler: {0}":"Hata: {0}","Richte ein …":"Kuruluyor …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Çok geç: funkbox.php’yi yeniden yükle, sonra hemen kur.","Dieser Server hat schon einen Admin.":"Bu sunucunun zaten bir admini var.","Aufnahme läuft":"Kayıt yapılıyor","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Depolama kullanılamıyor (gizli gezinme?). Funkbox IndexedDB gerektirir.","Neue Version bereit – App neu öffnen.":"Yeni sürüm hazır – uygulamayı yeniden aç.","Kontakt hinzufügen?":"Kişi eklensin mi?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"<b>{0}</b> bir bağlantıyla eklensin mi? Sonra güvenlik numarasını karşılaştırın.","Kein Zugang.":"Erişim yok.","Auf dem Server fehlt das Schreibrecht.":"Sunucuda yazma izni eksik.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Admin kodu çok kısa (en az 20 karakter).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Mesajlaşmayı admin David’s APP’te kurar (Admin › Senkronizasyon ve cihazlar).","Der Server ist voll.":"Sunucu dolu.","Zu viele neue Postfächer heute.":"Bugün çok fazla yeni posta kutusu.","Dieses Postfach gibt es schon.":"Bu posta kutusu zaten var.","Die Datei ist nicht mehr auf dem Server.":"Dosya artık sunucuda değil.","Das Paket ist zu gross.":"Paket çok büyük.","Das Postfach ist voll.":"Posta kutusu dolu.","Ein Teil ist zu gross für den Server.":"Bir parça sunucu için çok büyük.","Auf dem Server ist kaum noch Platz.":"Sunucuda neredeyse yer kalmadı.","Unbekannte Anfrage.":"Bilinmeyen istek.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Kurulum yalnızca yüklemeden sonraki 3 gün açıktır: funkbox.php’yi yeniden yükle.","Neu: Kontakt, QR-Code oder Gruppe":"Yeni: kişi, QR kod veya grup","Senden oder Sprachnotiz":"Gönder veya sesli mesaj","Suchen":"Ara","Zurück":"Geri","Kamera: Foto oder Video":"Kamera: fotoğraf veya video","Chat-Menü":"Sohbet menüsü","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Soldan bir sohbet seç.<br>Her şey uçtan uca şifrelidir."},"ru":{"Text {0}":"Текст {0}","Heute":"Сегодня","Gestern":"Вчера","Antwort des Servers unlesbar (läuft PHP?)":"Ответ сервера нечитаем (работает ли PHP?)","Fehler {0}":"Ошибка {0}","Der Server kennt dieses Postfach nicht (mehr).":"Сервер не знает (больше) этот ящик.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Нет связи с сервером – сообщения ждут и уйдут, как только связь появится.","Du":"Ты","Unbekannt":"Неизвестно","Gruppe":"Группа","Nicht zustellbar: {0}":"Не доставлено: {0}","Nachricht gelöscht":"Сообщение удалено","Sprachnotiz":"Голосовое","{0} Videos":"Видео: {0}","Video":"Видео","{0} Fotos":"Фото: {0}","Foto":"Фото","{0} Fotos und Videos":"Фото и видео: {0}","nicht mehr auf dem Server":"больше нет на сервере","Laden fehlgeschlagen":"Ошибка загрузки","Datei":"Файл","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} отсканировал твой QR-код. Сравните код безопасности, чтобы быть уверенными.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Внимание: ключ {0} изменился. Подтверди заново!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} включил исчезающие сообщения ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} выключил исчезающие сообщения.","{0} Std.":"{0} ч","{0} hat die Gruppe «{1}» erstellt.":"{0} создал группу «{1}».","{0} hat {1} hinzugefügt.":"{0} добавил {1}.","Du wurdest aus der Gruppe entfernt.":"Тебя удалили из группы.","{0} hat {1} entfernt.":"{0} удалил {1}.","{0} hat die Gruppe verlassen.":"{0} покинул группу.","Du hast die Gruppe «{0}» erstellt.":"Ты создал группу «{0}».","Neue Nachricht":"Новое сообщение","Nichts gefunden für «{0}».":"Ничего не найдено по «{0}».","Noch niemand auf Empfang":"Пока никого в эфире","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Встретьтесь ненадолго: один показывает свой QR-код, другой сканирует его. Готово.","Meinen QR-Code zeigen":"Показать мой QR-код","QR-Code scannen":"Сканировать QR-код","Team":"Команда","Du bist nicht mehr Mitglied":"Ты больше не участник","Verschlüsselt und bestätigt":"Зашифровано и подтверждено","Verschlüsselt, noch nicht bestätigt":"Зашифровано, ещё не подтверждено","Du hast diese Nachricht gelöscht":"Ты удалил это сообщение","Diese Nachricht wurde gelöscht":"Это сообщение удалено","DATEI":"ФАЙЛ","lädt …":"загрузка …","wird gesendet":"отправляется","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Сообщения, фото и голосовые зашифрованы сквозным шифрованием. Сервер видит только мешанину данных и удаляет её не позже чем через 140 дней.","Selbstlöschend: {0}":"Исчезающие: {0}","Sprachnotiz wird geladen …":"Загрузка голосового …","Abspielen nicht möglich: {0} (Format {1})":"Не удаётся воспроизвести: {0} (формат {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Это устройство не может записывать голосовые.","Kein Zugriff aufs Mikrofon.":"Нет доступа к микрофону.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Микрофон готов – теперь удерживай для записи.","‹ Wischen zum Abbrechen":"‹ Смахни для отмены","Abbrechen":"Отмена","✔ Fertig – du bist der Admin":"✔ Готово – ты админ","Mein QR-Code":"Мой QR-код","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Теперь можно приглашать людей. Встретьтесь, другой человек устанавливает Funkbox и сканирует этот код.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Другой человек нажимает в своём Funkbox <b>Сканировать приглашение</b> (новый) или значок сканирования вверху и сканирует этот код.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Код всегда есть в <b>+</b> → <b>Мой QR-код</b>.","Als Link schicken":"Отправить ссылкой","Schliessen":"Закрыть","Link statt QR-Code?":"Ссылка вместо QR-кода?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Ссылку могут перехватить и подменить по пути. Это заметно, только если потом сравнить <b>код безопасности</b>. Сканировать лично надёжнее.","Trotzdem teilen":"Всё равно поделиться","Schreib mir sicher über {0}:":"Пиши мне безопасно через {0}:","Link kopiert":"Ссылка скопирована","Kamera wird gestartet …":"Запуск камеры …","Aus einem Bild lesen":"Прочитать с картинки","Einladungslink einfügen":"Вставить ссылку-приглашение","Einladungslink":"Ссылка-приглашение","Link einfügen":"Вставить ссылку","Kein QR-Code im Bild gefunden.":"На картинке не найден QR-код.","Bild nicht lesbar.":"Картинка нечитаема.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Нет доступа к камере. Можно прочитать код с картинки или вставить ссылку.","Halte den QR-Code in den Rahmen.":"Держи QR-код в рамке.","Das ist kein Funkbox-Code.":"Это не код Funkbox.","Das ist der Code einer anderen Person.":"Это код другого человека.","Achtung":"Внимание","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Отсканированный ключ <b>не</b> совпадает с сохранённым. Возможно, кто-то вклинился. Не подтверждено.","✔ Bestätigt: Schlüssel stimmt.":"✔ Подтверждено: ключ совпадает.","Das ist dein eigener Code.":"Это твой собственный код.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Ты добавил {0} по QR-коду. Ключ подтверждён.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Ты добавил {0} по ссылке. Сравните код безопасности.","{0} aktualisiert":"{0} обновлён","{0} hinzugefügt":"{0} добавлен","Neu":"Новый","Mein QR-Code zeigen":"Показать мой QR-код","Jemand scannt dich – fertig":"Тебя сканируют – готово","Kontakt hinzufügen":"Добавить контакт","Neue Gruppe":"Новая группа","aus deinen Kontakten":"из твоих контактов","Kontakte":"Контакты","bestätigt":"подтверждён","nicht bestätigt":"не подтверждён","Noch keine Kontakte.":"Контактов пока нет.","Alle Kontakte sind schon drin.":"Все контакты уже добавлены.","Füge zuerst Kontakte hinzu (QR-Code).":"Сначала добавь контакты (QR-код).","Mitglieder hinzufügen":"Добавить участников","Name der Gruppe":"Название группы","Hinzufügen":"Добавить","Gruppe erstellen":"Создать группу","Wähle mindestens eine Person.":"Выбери хотя бы одного человека.","Du hast {0} hinzugefügt.":"Ты добавил {0}.","Gib der Gruppe einen Namen.":"Дай группе название.","nennt sich «{0}»":"называет себя «{0}»","Sicherheitsnummer":"Код безопасности","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Сравните эти числа на обоих телефонах – или отсканируйте друг друга. Если совпадают, никто не читает.","Schlüssel hat sich geändert":"Ключ изменился","noch nicht bestätigt":"ещё не подтверждён","Code scannen und bestätigen":"Сканировать код и подтвердить","Zahlen stimmen überein":"Числа совпадают","Umbenennen (nur bei dir)":"Переименовать (только у тебя)","Selbstlöschende Nachrichten":"Исчезающие сообщения","Kontakt und Chat löschen":"Удалить контакт и чат","Server":"Сервер","bekannt über eine Gruppe":"известен через группу","Bestätigt":"Подтверждён","Umbenennen":"Переименовать","Name, den nur du siehst":"Имя, которое видишь только ты","Kontakt löschen?":"Удалить контакт?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Чат, фото и ключ этого контакта удаляются с этого устройства.","Löschen":"Удалить","{0} Mitglieder":"Участников: {0}","Mitglieder":"Участники","nicht selbst bestätigt":"не подтверждён тобой","Gruppe umbenennen":"Переименовать группу","Gruppe löschen":"Удалить группу","Gruppe verlassen":"Покинуть группу","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Участников, которых ты не сканировал сам, ты знаешь через админа группы. Для полной безопасности: сравни код безопасности (нажми на участника).","Entfernen?":"Удалить?","{0} aus der Gruppe entfernen?":"Удалить {0} из группы?","Entfernen":"Удалить","Du hast {0} entfernt.":"Ты удалил {0}.","Name":"Имя","Gruppe verlassen?":"Покинуть группу?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"После этого ты не будешь получать сообщения этой группы.","Verlassen":"Покинуть","Du hast die Gruppe verlassen.":"Ты покинул группу.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Новые сообщения в этом чате исчезают через выбранное время – у всех.","Speichern":"Сохранить","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Ты включил исчезающие сообщения ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Ты выключил исчезающие сообщения.","Gruppen-Info":"Сведения о группе","Kontakt-Info und Sicherheitsnummer":"Сведения о контакте и код безопасности","Nicht mehr anheften":"Открепить","Chat anheften":"Закрепить чат","Chat leeren":"Очистить чат","Chat leeren?":"Очистить чат?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Все сообщения и фото этого чата удаляются с этого устройства.","Leeren":"Очистить","Antworten":"Ответить","Kopieren":"Копировать","Speichern / Teilen":"Сохранить / поделиться","Info":"Сведения","Für mich löschen":"Удалить у меня","Für alle löschen":"Удалить у всех","Kopiert":"Скопировано","Nachricht":"Сообщение","Gesendet: {0}":"Отправлено: {0}","Zugestellt: {0} von {1}":"Доставлено: {0} из {1}","Gelesen: {0} von {1}":"Прочитано: {0} из {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Прочитано» видно, только если другая сторона включила отчёты о прочтении.","Für alle löschen?":"Удалить у всех?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Сообщение у всех заменяется на «удалено». Кто уже видел, тот видел.","sprachnotiz":"golosovoe","Noch nicht geladen.":"Ещё не загружено.","{0} von {1}":"{0} из {1}","Speichern oder teilen":"Сохранить или поделиться","Wird geladen …":"Загрузка …","Anhängen":"Прикрепить","Galerie":"Галерея","Kamera":"Камера","Dokument":"Документ","Fotos und Videos gehen in Originalgrösse raus.":"Фото и видео отправляются в исходном размере.","Verwerfen":"Отменить","An {0}":"Кому: {0}","Bildtext hinzufügen":"Добавить подпись","Senden":"Отправить","Foto in Originalgrösse":"Фото в исходном размере","Licht":"Свет","Aus der Galerie":"Из галереи","Auslöser":"Затвор","Kamera wechseln":"Сменить камеру","Tippen für ein Foto, halten für ein Video":"Нажми для фото, удерживай для видео","Tippen zum Starten, nochmals tippen zum Stoppen":"Нажми для старта, нажми ещё раз для остановки","Ohne Mikrofon: Videos haben keinen Ton.":"Без микрофона: у видео нет звука.","Kamera nicht erreichbar":"Камера недоступна","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Разреши Funkbox доступ к камере в настройках телефона. Или сделай фото приложением камеры:","Kamera-App öffnen":"Открыть приложение камеры","Videos aufnehmen geht auf diesem Gerät nicht.":"Запись видео на этом устройстве невозможна.","Zu kurz – länger gedrückt halten.":"Слишком коротко – удерживай дольше.","Einstellungen":"Настройки","Name ändern":"Изменить имя","Sprache":"Язык","Datenschutz":"Конфиденциальность","Lesebestätigungen senden":"Отправлять отчёты о прочтении","Standort (GPS) aus Fotos entfernen":"Удалять геоданные (GPS) из фото","Text in Benachrichtigungen zeigen":"Показывать текст в уведомлениях","Benachrichtigungen erlauben":"Разрешить уведомления","Sicherung":"Резервная копия","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Важно на iPhone: Safari может удалять данные. Регулярно делай копию – файл зашифрован твоим паролем.","Sicherung erstellen":"Создать резервную копию","Sicherung wiederherstellen":"Восстановить резервную копию","du bist Admin":"ты админ","wird geprüft …":"проверка …","Statistik (Admin)":"Статистика (админ)","Neue Leute nur noch über mich":"Новые люди только через меня","Über":"О приложении","Version":"Версия","gemeinfrei (The Unlicense)":"общественное достояние (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Шифрование: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Пакеты дополнены до фиксированных размеров.","Nach Update suchen":"Проверить обновление","Alles auf diesem Gerät löschen":"Удалить всё на этом устройстве","erreichbar · Pakete werden nach {0} Tagen gelöscht":"доступен · пакеты удаляются через {0} дней","Dein Name":"Твоё имя","So sehen dich neue Kontakte":"Так тебя видят новые контакты","Zuerst zum Home-Bildschirm hinzufügen.":"Сначала добавь на экран «Домой».","Nicht möglich auf diesem Gerät.":"Невозможно на этом устройстве.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Разрешено. Примечание: без push только пока приложение открыто.","Nicht erlaubt.":"Не разрешено.","Server-Statistik":"Статистика сервера","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Ящики: {0} (активны за 30 дней: {1})","Wartende Pakete: {0} ({1})":"Ожидающие пакеты: {0} ({1})","Dateien: {0} ({1})":"Файлы: {0} ({1})","Frist: {0} Tage · frei: {1}":"Срок: {0} дней · свободно: {1}","Inhalte sieht auch der Admin nicht.":"Содержимое не видит даже админ.","Admin-Code":"Код админа","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Только для тебя. Никому не передавай. С ним ты настраиваешь сервер и управляешь вступлением.","Neue Leute nur noch über dich?":"Новые люди только через тебя?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Отныне вступить могут только те, кто сканирует <b>твой</b> QR-код. Все существующие чаты работают как обычно.","Ja, so machen":"Да, так и сделать","Erledigt: Neue Leute nur noch über dich.":"Готово: новые люди только через тебя.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Проверено. Новая версия заработает при следующем запуске.","Alles löschen?":"Удалить всё?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Ключи, контакты, чаты и фото на этом устройстве удаляются. Без резервной копии это окончательно.","Alles löschen":"Удалить всё","Passwort für die Sicherung":"Пароль для копии","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Не менее 8 символов – без пароля копия бесполезна","Zu kurz.":"Слишком коротко.","Fotos mitsichern?":"Сохранять и фото?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"С фото и голосовыми файл будет больше.","Mit Fotos":"С фото","Sicherung wird erstellt …":"Создаётся копия …","Keine Funkbox-Sicherung.":"Это не копия Funkbox.","Passwort der Sicherung":"Пароль копии","Passwort":"Пароль","Passwort falsch oder Datei beschädigt.":"Неверный пароль или файл повреждён.","Wiederherstellen?":"Восстановить?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Всё на этом устройстве заменяется копией.","Ersetzen":"Заменить","Wiederhergestellt.":"Восстановлено.","Messenger":"Мессенджер","Sicher schreiben, nur unter euch.":"Пиши безопасно, только между собой.","Noch kein Server":"Сервера пока нет","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Мессенджер работает через sync.php приложения. Админ настраивает его в Админ › Синхронизация и устройства.","Noch nicht eingerichtet":"Ещё не настроен","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Админ включает мессенджер в Админ › Синхронизация и устройства › Мессенджер. Затем один раз синхронизировать.","Einen Moment …":"Минуточку …","Dein Postfach wird eingerichtet.":"Создаётся твой ящик.","Ich":"Я","Das hat nicht geklappt":"Не получилось","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Код вступления больше не действует. Сначала синхронизируй.","Nochmals versuchen":"Попробовать снова","Einladung von {0}":"Приглашение от {0}","Niemand liest mit, auch der Server nicht":"Никто не читает, даже сервер","Nur wer eingeladen ist, kommt rein":"Входят только приглашённые","Ohne Telefonnummer":"Без номера телефона","Zuerst auf den Home-Bildschirm":"Сначала на экран «Домой»","So bleiben deine Chats sicher auf dem iPhone.":"Так твои чаты останутся в безопасности на iPhone.","Teilen":"Поделиться","Zum Home-":"На экран","Bildschirm":"«Домой»","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Нажми <b>⋯</b> внизу справа, затем <b>Поделиться</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Старые iPhone: сразу нажми «Поделиться» (квадрат со стрелкой).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Выбери <b>На экран «Домой»</b> и нажми <b>Добавить</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Закрой Safari и открой <b>Funkbox</b> через новый значок.","Wie heisst du?":"Как тебя зовут?","Diesen Namen sehen deine Kontakte.":"Это имя видят твои контакты.","Vorname":"Имя","Beitreten":"Вступить","Einladung scannen":"Сканировать приглашение","Link statt QR-Code":"Ссылка вместо QR-кода","Sicherung laden":"Загрузить копию","Als App installieren":"Установить как приложение","Dieser Server ist noch frei":"Этот сервер ещё свободен","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Ты настраиваешь его первым и становишься админом. Это можно сделать только один раз.","Dein Vorname":"Твоё имя","Server einrichten":"Настроить сервер","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Этот мессенджер входит в David’s APP. Админ включает его там: Админ › Синхронизация и устройства › Мессенджер. Затем нужно приглашение (QR-код).","Gib zuerst deinen Namen ein.":"Сначала введи имя.","Das ist keine Funkbox-Einladung.":"Это не приглашение Funkbox.","Link hier einfügen":"Вставь ссылку сюда","Verbinde …":"Соединение …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Приглашение больше не действует. Попроси новый QR-код.","Fehler: {0}":"Ошибка: {0}","Richte ein …":"Настройка …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Слишком поздно: загрузи funkbox.php заново и сразу настрой.","Dieser Server hat schon einen Admin.":"У этого сервера уже есть админ.","Aufnahme läuft":"Идёт запись","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Хранилище недоступно (приватный режим?). Funkbox нужен IndexedDB.","Neue Version bereit – App neu öffnen.":"Новая версия готова – открой приложение заново.","Kontakt hinzufügen?":"Добавить контакт?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Добавить <b>{0}</b> по ссылке? Потом сравните код безопасности.","Kein Zugang.":"Нет доступа.","Auf dem Server fehlt das Schreibrecht.":"У сервера нет права записи.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Код админа слишком короткий (минимум 20 символов).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Мессенджер настраивает админ в David’s APP (Админ › Синхронизация и устройства).","Der Server ist voll.":"Сервер заполнен.","Zu viele neue Postfächer heute.":"Слишком много новых ящиков сегодня.","Dieses Postfach gibt es schon.":"Этот ящик уже существует.","Die Datei ist nicht mehr auf dem Server.":"Файла больше нет на сервере.","Das Paket ist zu gross.":"Пакет слишком большой.","Das Postfach ist voll.":"Ящик заполнен.","Ein Teil ist zu gross für den Server.":"Часть слишком велика для сервера.","Auf dem Server ist kaum noch Platz.":"На сервере почти не осталось места.","Unbekannte Anfrage.":"Неизвестный запрос.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Настройка открыта только 3 дня после загрузки: загрузи funkbox.php заново.","Neu: Kontakt, QR-Code oder Gruppe":"Новое: контакт, QR-код или группа","Senden oder Sprachnotiz":"Отправить или голосовое","Suchen":"Поиск","Zurück":"Назад","Kamera: Foto oder Video":"Камера: фото или видео","Chat-Menü":"Меню чата","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Выбери чат слева.<br>Всё зашифровано сквозным шифрованием."},"ar":{"Text {0}":"نص {0}","Heute":"اليوم","Gestern":"أمس","Antwort des Servers unlesbar (läuft PHP?)":"رد الخادم غير مقروء (هل يعمل PHP؟)","Fehler {0}":"خطأ {0}","Der Server kennt dieses Postfach nicht (mehr).":"الخادم لا يعرف صندوق البريد هذا (بعد الآن).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"لا اتصال بالخادم – الرسائل تنتظر وتُرسل فور عودة الاتصال.","Du":"أنت","Unbekannt":"غير معروف","Gruppe":"مجموعة","Nicht zustellbar: {0}":"تعذّر التسليم: {0}","Nachricht gelöscht":"تم حذف الرسالة","Sprachnotiz":"رسالة صوتية","{0} Videos":"{0} فيديو","Video":"فيديو","{0} Fotos":"{0} صورة","Foto":"صورة","{0} Fotos und Videos":"{0} صور وفيديوهات","nicht mehr auf dem Server":"لم يعد على الخادم","Laden fehlgeschlagen":"فشل التحميل","Datei":"ملف","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} مسح رمز QR الخاص بك. قارنا رقم الأمان للتأكد.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"تنبيه: تغيّر مفتاح {0}. أكِّد من جديد!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} فعّل الرسائل المؤقتة ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} أوقف الرسائل المؤقتة.","{0} Std.":"{0} س","{0} hat die Gruppe «{1}» erstellt.":"{0} أنشأ المجموعة «{1}».","{0} hat {1} hinzugefügt.":"{0} أضاف {1}.","Du wurdest aus der Gruppe entfernt.":"تمت إزالتك من المجموعة.","{0} hat {1} entfernt.":"{0} أزال {1}.","{0} hat die Gruppe verlassen.":"{0} غادر المجموعة.","Du hast die Gruppe «{0}» erstellt.":"أنشأت المجموعة «{0}».","Neue Nachricht":"رسالة جديدة","Nichts gefunden für «{0}».":"لا نتائج لـ «{0}».","Noch niemand auf Empfang":"لا أحد متصل بعد","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"التقيا قليلاً: يعرض أحدكما رمز QR والآخر يمسحه. انتهى.","Meinen QR-Code zeigen":"عرض رمز QR الخاص بي","QR-Code scannen":"مسح رمز QR","Team":"الفريق","Du bist nicht mehr Mitglied":"لم تعد عضوًا","Verschlüsselt und bestätigt":"مشفّر ومؤكَّد","Verschlüsselt, noch nicht bestätigt":"مشفّر، غير مؤكَّد بعد","Du hast diese Nachricht gelöscht":"حذفت هذه الرسالة","Diese Nachricht wurde gelöscht":"تم حذف هذه الرسالة","DATEI":"ملف","lädt …":"جارٍ التحميل …","wird gesendet":"جارٍ الإرسال","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"الرسائل والصور والرسائل الصوتية مشفّرة من طرف إلى طرف. الخادم لا يرى سوى بيانات مبعثرة ويحذفها بعد 140 يومًا على الأكثر.","Selbstlöschend: {0}":"مؤقتة: {0}","Sprachnotiz wird geladen …":"جارٍ تحميل الرسالة الصوتية …","Abspielen nicht möglich: {0} (Format {1})":"تعذّر التشغيل: {0} (الصيغة {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"هذا الجهاز لا يستطيع تسجيل رسائل صوتية.","Kein Zugriff aufs Mikrofon.":"لا وصول إلى الميكروفون.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"الميكروفون جاهز – اضغط الآن مطولاً للتسجيل.","‹ Wischen zum Abbrechen":"‹ اسحب للإلغاء","Abbrechen":"إلغاء","✔ Fertig – du bist der Admin":"✔ تم – أنت المسؤول","Mein QR-Code":"رمز QR الخاص بي","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"يمكنك الآن دعوة الناس. التقيا، يثبّت الشخص الآخر Funkbox ويمسح هذا الرمز.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"يلمس الشخص الآخر في Funkbox الخاص به <b>مسح الدعوة</b> (جديد) أو رمز المسح في الأعلى ويمسح هذا الرمز.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"تجد الرمز دائمًا تحت <b>+</b> ← <b>رمز QR الخاص بي</b>.","Als Link schicken":"إرسال كرابط","Schliessen":"إغلاق","Link statt QR-Code?":"رابط بدل رمز QR؟","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"قد يعترض أحدهم الرابط في الطريق ويستبدله. لا يُلاحظ ذلك إلا إذا قارنتما لاحقًا <b>رقم الأمان</b>. المسح وجهًا لوجه أكثر أمانًا.","Trotzdem teilen":"المشاركة رغم ذلك","Schreib mir sicher über {0}:":"راسلني بأمان عبر {0}:","Link kopiert":"تم نسخ الرابط","Kamera wird gestartet …":"جارٍ تشغيل الكاميرا …","Aus einem Bild lesen":"القراءة من صورة","Einladungslink einfügen":"لصق رابط الدعوة","Einladungslink":"رابط الدعوة","Link einfügen":"لصق الرابط","Kein QR-Code im Bild gefunden.":"لم يُعثر على رمز QR في الصورة.","Bild nicht lesbar.":"الصورة غير مقروءة.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"لا وصول إلى الكاميرا. يمكنك أيضًا قراءة الرمز من صورة أو لصق الرابط.","Halte den QR-Code in den Rahmen.":"أبقِ رمز QR داخل الإطار.","Das ist kein Funkbox-Code.":"هذا ليس رمز Funkbox.","Das ist der Code einer anderen Person.":"هذا رمز شخص آخر.","Achtung":"تنبيه","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"المفتاح الممسوح <b>لا</b> يطابق المحفوظ. ربما تدخّل أحدهم بينكما. غير مؤكَّد.","✔ Bestätigt: Schlüssel stimmt.":"✔ مؤكَّد: المفتاح مطابق.","Das ist dein eigener Code.":"هذا رمزك أنت.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"أضفت {0} عبر رمز QR. المفتاح مؤكَّد.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"أضفت {0} عبر رابط. قارنا رقم الأمان.","{0} aktualisiert":"تم تحديث {0}","{0} hinzugefügt":"تمت إضافة {0}","Neu":"جديد","Mein QR-Code zeigen":"عرض رمز QR الخاص بي","Jemand scannt dich – fertig":"يمسحك أحدهم – انتهى","Kontakt hinzufügen":"إضافة جهة اتصال","Neue Gruppe":"مجموعة جديدة","aus deinen Kontakten":"من جهات اتصالك","Kontakte":"جهات الاتصال","bestätigt":"مؤكَّد","nicht bestätigt":"غير مؤكَّد","Noch keine Kontakte.":"لا جهات اتصال بعد.","Alle Kontakte sind schon drin.":"كل جهات الاتصال موجودة بالفعل.","Füge zuerst Kontakte hinzu (QR-Code).":"أضف جهات اتصال أولاً (رمز QR).","Mitglieder hinzufügen":"إضافة أعضاء","Name der Gruppe":"اسم المجموعة","Hinzufügen":"إضافة","Gruppe erstellen":"إنشاء مجموعة","Wähle mindestens eine Person.":"اختر شخصًا واحدًا على الأقل.","Du hast {0} hinzugefügt.":"أضفت {0}.","Gib der Gruppe einen Namen.":"أعطِ المجموعة اسمًا.","nennt sich «{0}»":"يسمّي نفسه «{0}»","Sicherheitsnummer":"رقم الأمان","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"قارنا هذه الأرقام على الهاتفين – أو امسحا بعضكما. إذا تطابقت فلا أحد يقرأ.","Schlüssel hat sich geändert":"تغيّر المفتاح","noch nicht bestätigt":"غير مؤكَّد بعد","Code scannen und bestätigen":"مسح الرمز والتأكيد","Zahlen stimmen überein":"الأرقام متطابقة","Umbenennen (nur bei dir)":"إعادة التسمية (عندك فقط)","Selbstlöschende Nachrichten":"الرسائل المؤقتة","Kontakt und Chat löschen":"حذف جهة الاتصال والمحادثة","Server":"الخادم","bekannt über eine Gruppe":"معروف عبر مجموعة","Bestätigt":"مؤكَّد","Umbenennen":"إعادة التسمية","Name, den nur du siehst":"اسم تراه أنت فقط","Kontakt löschen?":"حذف جهة الاتصال؟","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"تُحذف المحادثة والصور ومفتاح جهة الاتصال هذه من هذا الجهاز.","Löschen":"حذف","{0} Mitglieder":"{0} أعضاء","Mitglieder":"الأعضاء","nicht selbst bestätigt":"لم تؤكّده بنفسك","Gruppe umbenennen":"إعادة تسمية المجموعة","Gruppe löschen":"حذف المجموعة","Gruppe verlassen":"مغادرة المجموعة","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"الأعضاء الذين لم تمسحهم بنفسك تعرفهم عبر مسؤول المجموعة. لأمان كامل: قارن رقم الأمان (المس العضو).","Entfernen?":"إزالة؟","{0} aus der Gruppe entfernen?":"إزالة {0} من المجموعة؟","Entfernen":"إزالة","Du hast {0} entfernt.":"أزلت {0}.","Name":"الاسم","Gruppe verlassen?":"مغادرة المجموعة؟","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"لن تتلقى بعدها رسائل من هذه المجموعة.","Verlassen":"مغادرة","Du hast die Gruppe verlassen.":"غادرت المجموعة.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"الرسائل الجديدة في هذه المحادثة تختفي بعد المدة المختارة – عند الجميع.","Speichern":"حفظ","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"فعّلت الرسائل المؤقتة ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"أوقفت الرسائل المؤقتة.","Gruppen-Info":"معلومات المجموعة","Kontakt-Info und Sicherheitsnummer":"معلومات جهة الاتصال ورقم الأمان","Nicht mehr anheften":"إلغاء التثبيت","Chat anheften":"تثبيت المحادثة","Chat leeren":"مسح المحادثة","Chat leeren?":"مسح المحادثة؟","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"تُحذف كل رسائل وصور هذه المحادثة من هذا الجهاز.","Leeren":"مسح","Antworten":"رد","Kopieren":"نسخ","Speichern / Teilen":"حفظ / مشاركة","Info":"معلومات","Für mich löschen":"حذف لدي","Für alle löschen":"حذف لدى الجميع","Kopiert":"تم النسخ","Nachricht":"رسالة","Gesendet: {0}":"أُرسلت: {0}","Zugestellt: {0} von {1}":"سُلِّمت: {0} من {1}","Gelesen: {0} von {1}":"قُرئت: {0} من {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«قُرئت» تظهر فقط إذا فعّل الطرف الآخر إشعارات القراءة.","Für alle löschen?":"حذف لدى الجميع؟","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"تُستبدل الرسالة عند الجميع بـ «محذوفة». من رآها فقد رآها.","sprachnotiz":"risala-sawtiya","Noch nicht geladen.":"لم تُحمَّل بعد.","{0} von {1}":"{0} من {1}","Speichern oder teilen":"حفظ أو مشاركة","Wird geladen …":"جارٍ التحميل …","Anhängen":"إرفاق","Galerie":"المعرض","Kamera":"الكاميرا","Dokument":"مستند","Fotos und Videos gehen in Originalgrösse raus.":"تُرسل الصور والفيديوهات بحجمها الأصلي.","Verwerfen":"تجاهل","An {0}":"إلى {0}","Bildtext hinzufügen":"إضافة تعليق","Senden":"إرسال","Foto in Originalgrösse":"صورة بالحجم الأصلي","Licht":"الإضاءة","Aus der Galerie":"من المعرض","Auslöser":"زر الالتقاط","Kamera wechseln":"تبديل الكاميرا","Tippen für ein Foto, halten für ein Video":"المس لصورة، اضغط مطولاً لفيديو","Tippen zum Starten, nochmals tippen zum Stoppen":"المس للبدء، المس مجددًا للإيقاف","Ohne Mikrofon: Videos haben keinen Ton.":"بدون ميكروفون: لا صوت في الفيديوهات.","Kamera nicht erreichbar":"الكاميرا غير متاحة","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"اسمح لـ Funkbox بالوصول إلى الكاميرا في إعدادات الهاتف. أو التقط الصورة بتطبيق الكاميرا:","Kamera-App öffnen":"فتح تطبيق الكاميرا","Videos aufnehmen geht auf diesem Gerät nicht.":"تسجيل الفيديو غير ممكن على هذا الجهاز.","Zu kurz – länger gedrückt halten.":"قصير جدًا – اضغط لمدة أطول.","Einstellungen":"الإعدادات","Name ändern":"تغيير الاسم","Sprache":"اللغة","Datenschutz":"الخصوصية","Lesebestätigungen senden":"إرسال إشعارات القراءة","Standort (GPS) aus Fotos entfernen":"إزالة الموقع (GPS) من الصور","Text in Benachrichtigungen zeigen":"إظهار النص في الإشعارات","Benachrichtigungen erlauben":"السماح بالإشعارات","Sicherung":"نسخة احتياطية","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"مهم على iPhone: قد يحذف Safari البيانات. اعمل نسخة احتياطية بانتظام – الملف مشفّر بكلمة مرورك.","Sicherung erstellen":"إنشاء نسخة احتياطية","Sicherung wiederherstellen":"استعادة نسخة احتياطية","du bist Admin":"أنت المسؤول","wird geprüft …":"جارٍ الفحص …","Statistik (Admin)":"إحصاءات (المسؤول)","Neue Leute nur noch über mich":"أشخاص جدد عبري فقط","Über":"حول","Version":"الإصدار","gemeinfrei (The Unlicense)":"ملكية عامة (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"التشفير: ECDH P-256 وHKDF-SHA-256 وAES-GCM-256. الحزم مملوءة إلى أحجام ثابتة.","Nach Update suchen":"البحث عن تحديث","Alles auf diesem Gerät löschen":"حذف كل شيء على هذا الجهاز","erreichbar · Pakete werden nach {0} Tagen gelöscht":"متاح · تُحذف الحزم بعد {0} يومًا","Dein Name":"اسمك","So sehen dich neue Kontakte":"هكذا تراك جهات الاتصال الجديدة","Zuerst zum Home-Bildschirm hinzufügen.":"أضفه أولاً إلى الشاشة الرئيسية.","Nicht möglich auf diesem Gerät.":"غير ممكن على هذا الجهاز.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"مسموح. ملاحظة: بدون push فقط ما دام التطبيق مفتوحًا.","Nicht erlaubt.":"غير مسموح.","Server-Statistik":"إحصاءات الخادم","Postfächer: {0} (aktiv in 30 Tagen: {1})":"صناديق البريد: {0} (نشطة خلال 30 يومًا: {1})","Wartende Pakete: {0} ({1})":"حزم بانتظار الاستلام: {0} ({1})","Dateien: {0} ({1})":"الملفات: {0} ({1})","Frist: {0} Tage · frei: {1}":"المهلة: {0} يومًا · متاح: {1}","Inhalte sieht auch der Admin nicht.":"حتى المسؤول لا يرى المحتوى.","Admin-Code":"رمز المسؤول","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"لك وحدك. لا تعطه لأحد أبدًا. به تُعِدّ الخادم وتدير الانضمام.","Neue Leute nur noch über dich?":"أشخاص جدد عبرك فقط؟","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"من الآن لا ينضم إلا من يمسح رمز QR <b>الخاص بك</b>. كل المحادثات الحالية تستمر كالمعتاد.","Ja, so machen":"نعم، افعل ذلك","Erledigt: Neue Leute nur noch über dich.":"تم: أشخاص جدد عبرك فقط.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"تم الفحص. يصبح الإصدار الجديد فعالاً عند التشغيل التالي.","Alles löschen?":"حذف كل شيء؟","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"تُحذف المفاتيح وجهات الاتصال والمحادثات والصور على هذا الجهاز. بدون نسخة احتياطية هذا نهائي.","Alles löschen":"حذف كل شيء","Passwort für die Sicherung":"كلمة مرور النسخة الاحتياطية","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"8 أحرف على الأقل – بدون كلمة مرور لا قيمة للنسخة","Zu kurz.":"قصيرة جدًا.","Fotos mitsichern?":"تضمين الصور؟","Mit Fotos und Sprachnotizen wird die Datei grösser.":"مع الصور والرسائل الصوتية يكبر الملف.","Mit Fotos":"مع الصور","Sicherung wird erstellt …":"جارٍ إنشاء النسخة الاحتياطية …","Keine Funkbox-Sicherung.":"ليست نسخة Funkbox احتياطية.","Passwort der Sicherung":"كلمة مرور النسخة","Passwort":"كلمة المرور","Passwort falsch oder Datei beschädigt.":"كلمة مرور خاطئة أو ملف تالف.","Wiederherstellen?":"استعادة؟","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"يُستبدل كل ما على هذا الجهاز بالنسخة الاحتياطية.","Ersetzen":"استبدال","Wiederhergestellt.":"تمت الاستعادة.","Messenger":"المراسلة","Sicher schreiben, nur unter euch.":"راسلوا بأمان، فيما بينكم فقط.","Noch kein Server":"لا خادم بعد","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"تعمل المراسلة عبر ملف sync.php للتطبيق. يُعدّها المسؤول في المسؤول › المزامنة والأجهزة.","Noch nicht eingerichtet":"لم تُعَدّ بعد","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"يفعّل المسؤول المراسلة في المسؤول › المزامنة والأجهزة › المراسلة. ثم زامن مرة واحدة.","Einen Moment …":"لحظة …","Dein Postfach wird eingerichtet.":"يجري إعداد صندوق بريدك.","Ich":"أنا","Das hat nicht geklappt":"لم ينجح ذلك","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"رمز الانضمام لم يعد صالحًا. زامن أولاً من فضلك.","Nochmals versuchen":"حاول مجددًا","Einladung von {0}":"دعوة من {0}","Niemand liest mit, auch der Server nicht":"لا أحد يقرأ، ولا حتى الخادم","Nur wer eingeladen ist, kommt rein":"لا يدخل إلا المدعوون","Ohne Telefonnummer":"بدون رقم هاتف","Zuerst auf den Home-Bildschirm":"أولاً إلى الشاشة الرئيسية","So bleiben deine Chats sicher auf dem iPhone.":"هكذا تبقى محادثاتك آمنة على iPhone.","Teilen":"مشاركة","Zum Home-":"إضافة إلى","Bildschirm":"الشاشة الرئيسية","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"المس <b>⋯</b> أسفل اليمين، ثم <b>مشاركة</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"أجهزة iPhone الأقدم: المس مشاركة مباشرة (مربع بسهم).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"اختر <b>إضافة إلى الشاشة الرئيسية</b> والمس <b>إضافة</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"أغلق Safari وافتح <b>Funkbox</b> من الأيقونة الجديدة.","Wie heisst du?":"ما اسمك؟","Diesen Namen sehen deine Kontakte.":"جهات اتصالك ترى هذا الاسم.","Vorname":"الاسم الأول","Beitreten":"انضمام","Einladung scannen":"مسح الدعوة","Link statt QR-Code":"رابط بدل رمز QR","Sicherung laden":"تحميل نسخة احتياطية","Als App installieren":"التثبيت كتطبيق","Dieser Server ist noch frei":"هذا الخادم ما زال فارغًا","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"تُعدّه أنت أولاً وتصبح المسؤول. يمكن ذلك مرة واحدة فقط.","Dein Vorname":"اسمك الأول","Server einrichten":"إعداد الخادم","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"هذه المراسلة جزء من David’s APP. يفعّلها المسؤول هناك: المسؤول › المزامنة والأجهزة › المراسلة. بعدها تلزم دعوة (رمز QR).","Gib zuerst deinen Namen ein.":"أدخل اسمك أولاً.","Das ist keine Funkbox-Einladung.":"هذه ليست دعوة Funkbox.","Link hier einfügen":"الصق الرابط هنا","Verbinde …":"جارٍ الاتصال …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"الدعوة لم تعد صالحة. اطلب رمز QR جديدًا.","Fehler: {0}":"خطأ: {0}","Richte ein …":"جارٍ الإعداد …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"متأخر جدًا: ارفع funkbox.php مجددًا ثم أعِدّه فورًا.","Dieser Server hat schon einen Admin.":"لهذا الخادم مسؤول بالفعل.","Aufnahme läuft":"جارٍ التسجيل","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"التخزين غير متاح (تصفح خاص؟). يحتاج Funkbox إلى IndexedDB.","Neue Version bereit – App neu öffnen.":"إصدار جديد جاهز – أعد فتح التطبيق.","Kontakt hinzufügen?":"إضافة جهة الاتصال؟","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"إضافة <b>{0}</b> عبر رابط؟ قارنا بعدها رقم الأمان.","Kein Zugang.":"لا وصول.","Auf dem Server fehlt das Schreibrecht.":"ينقص الخادمَ إذن الكتابة.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"رمز المسؤول قصير جدًا (20 حرفًا على الأقل).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"يُعدّ المسؤول المراسلة في David’s APP (المسؤول › المزامنة والأجهزة).","Der Server ist voll.":"الخادم ممتلئ.","Zu viele neue Postfächer heute.":"صناديق بريد جديدة كثيرة جدًا اليوم.","Dieses Postfach gibt es schon.":"صندوق البريد هذا موجود بالفعل.","Die Datei ist nicht mehr auf dem Server.":"الملف لم يعد على الخادم.","Das Paket ist zu gross.":"الحزمة كبيرة جدًا.","Das Postfach ist voll.":"صندوق البريد ممتلئ.","Ein Teil ist zu gross für den Server.":"جزء كبير جدًا على الخادم.","Auf dem Server ist kaum noch Platz.":"لم يتبقَّ مكان تقريبًا على الخادم.","Unbekannte Anfrage.":"طلب غير معروف.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"الإعداد مفتوح فقط 3 أيام بعد الرفع: ارفع funkbox.php مجددًا.","Neu: Kontakt, QR-Code oder Gruppe":"جديد: جهة اتصال أو رمز QR أو مجموعة","Senden oder Sprachnotiz":"إرسال أو رسالة صوتية","Suchen":"بحث","Zurück":"رجوع","Kamera: Foto oder Video":"الكاميرا: صورة أو فيديو","Chat-Menü":"قائمة المحادثة","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"اختر محادثة من الجانب.<br>كل شيء مشفّر من طرف إلى طرف."},"hi":{"Text {0}":"टेक्स्ट {0}","Heute":"आज","Gestern":"कल","Antwort des Servers unlesbar (läuft PHP?)":"सर्वर का जवाब पढ़ा नहीं जा सका (क्या PHP चल रहा है?)","Fehler {0}":"त्रुटि {0}","Der Server kennt dieses Postfach nicht (mehr).":"सर्वर इस मेलबॉक्स को (अब) नहीं पहचानता।","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"सर्वर से कनेक्शन नहीं – संदेश इंतज़ार करते हैं और कनेक्शन मिलते ही भेजे जाते हैं।","Du":"आप","Unbekannt":"अज्ञात","Gruppe":"समूह","Nicht zustellbar: {0}":"पहुँचाया नहीं जा सका: {0}","Nachricht gelöscht":"संदेश हटाया गया","Sprachnotiz":"वॉइस नोट","{0} Videos":"{0} वीडियो","Video":"वीडियो","{0} Fotos":"{0} फ़ोटो","Foto":"फ़ोटो","{0} Fotos und Videos":"{0} फ़ोटो और वीडियो","nicht mehr auf dem Server":"अब सर्वर पर नहीं","Laden fehlgeschlagen":"लोड नहीं हो सका","Datei":"फ़ाइल","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} ने आपका QR कोड स्कैन किया। पक्का करने के लिए सुरक्षा नंबर मिलाएँ।","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"ध्यान दें: {0} की कुंजी बदल गई है। फिर से पुष्टि करें!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} ने गायब होने वाले संदेश चालू किए ({1})।","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} ने गायब होने वाले संदेश बंद किए।","{0} Std.":"{0} घं.","{0} hat die Gruppe «{1}» erstellt.":"{0} ने समूह «{1}» बनाया।","{0} hat {1} hinzugefügt.":"{0} ने {1} को जोड़ा।","Du wurdest aus der Gruppe entfernt.":"आपको समूह से हटा दिया गया।","{0} hat {1} entfernt.":"{0} ने {1} को हटाया।","{0} hat die Gruppe verlassen.":"{0} ने समूह छोड़ दिया।","Du hast die Gruppe «{0}» erstellt.":"आपने समूह «{0}» बनाया।","Neue Nachricht":"नया संदेश","Nichts gefunden für «{0}».":"«{0}» के लिए कुछ नहीं मिला।","Noch niemand auf Empfang":"अभी कोई ऑनलाइन नहीं","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"थोड़ी देर मिलें: एक व्यक्ति अपना QR कोड दिखाए, दूसरा उसे स्कैन करे। बस।","Meinen QR-Code zeigen":"मेरा QR कोड दिखाएँ","QR-Code scannen":"QR कोड स्कैन करें","Team":"टीम","Du bist nicht mehr Mitglied":"आप अब सदस्य नहीं हैं","Verschlüsselt und bestätigt":"एन्क्रिप्टेड और पुष्ट","Verschlüsselt, noch nicht bestätigt":"एन्क्रिप्टेड, अभी पुष्ट नहीं","Du hast diese Nachricht gelöscht":"आपने यह संदेश हटाया","Diese Nachricht wurde gelöscht":"यह संदेश हटा दिया गया","DATEI":"फ़ाइल","lädt …":"लोड हो रहा है …","wird gesendet":"भेजा जा रहा है","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"संदेश, फ़ोटो और वॉइस नोट एंड-टू-एंड एन्क्रिप्टेड हैं। सर्वर केवल बिखरा डेटा देखता है और उसे अधिकतम 140 दिनों बाद हटा देता है।","Selbstlöschend: {0}":"गायब होने वाले: {0}","Sprachnotiz wird geladen …":"वॉइस नोट लोड हो रहा है …","Abspielen nicht möglich: {0} (Format {1})":"चलाया नहीं जा सकता: {0} (फ़ॉर्मेट {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"यह डिवाइस वॉइस नोट रिकॉर्ड नहीं कर सकता।","Kein Zugriff aufs Mikrofon.":"माइक्रोफ़ोन तक पहुँच नहीं।","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"माइक्रोफ़ोन तैयार – अब रिकॉर्ड करने के लिए दबाकर रखें।","‹ Wischen zum Abbrechen":"‹ रद्द करने के लिए स्वाइप करें","Abbrechen":"रद्द करें","✔ Fertig – du bist der Admin":"✔ हो गया – आप एडमिन हैं","Mein QR-Code":"मेरा QR कोड","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"अब आप लोगों को आमंत्रित कर सकते हैं। मिलें, दूसरा व्यक्ति Funkbox इंस्टॉल करे और यह कोड स्कैन करे।","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"दूसरा व्यक्ति अपने Funkbox में <b>आमंत्रण स्कैन करें</b> (नया) या ऊपर स्कैन आइकन पर टैप करके यह कोड स्कैन करता है।","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"कोड आपको हमेशा <b>+</b> → <b>मेरा QR कोड</b> में मिलेगा।","Als Link schicken":"लिंक के रूप में भेजें","Schliessen":"बंद करें","Link statt QR-Code?":"QR कोड की जगह लिंक?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"रास्ते में कोई लिंक को पकड़कर बदल सकता है। यह तभी पता चलता है जब आप बाद में <b>सुरक्षा नंबर</b> मिलाएँ। आमने-सामने स्कैन करना ज़्यादा सुरक्षित है।","Trotzdem teilen":"फिर भी साझा करें","Schreib mir sicher über {0}:":"मुझे {0} से सुरक्षित लिखें:","Link kopiert":"लिंक कॉपी हुआ","Kamera wird gestartet …":"कैमरा शुरू हो रहा है …","Aus einem Bild lesen":"किसी चित्र से पढ़ें","Einladungslink einfügen":"आमंत्रण लिंक चिपकाएँ","Einladungslink":"आमंत्रण लिंक","Link einfügen":"लिंक चिपकाएँ","Kein QR-Code im Bild gefunden.":"चित्र में कोई QR कोड नहीं मिला।","Bild nicht lesbar.":"चित्र पढ़ा नहीं जा सका।","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"कैमरा तक पहुँच नहीं। आप कोड किसी चित्र से भी पढ़ सकते हैं या लिंक चिपका सकते हैं।","Halte den QR-Code in den Rahmen.":"QR कोड को फ़्रेम के अंदर रखें।","Das ist kein Funkbox-Code.":"यह Funkbox कोड नहीं है।","Das ist der Code einer anderen Person.":"यह किसी और का कोड है।","Achtung":"ध्यान दें","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"स्कैन की गई कुंजी सहेजी गई कुंजी से <b>मेल नहीं</b> खाती। हो सकता है कोई बीच में आ गया हो। पुष्ट नहीं।","✔ Bestätigt: Schlüssel stimmt.":"✔ पुष्ट: कुंजी मेल खाती है।","Das ist dein eigener Code.":"यह आपका अपना कोड है।","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"आपने {0} को QR कोड से जोड़ा। कुंजी पुष्ट है।","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"आपने {0} को लिंक से जोड़ा। सुरक्षा नंबर मिलाएँ।","{0} aktualisiert":"{0} अपडेट हुआ","{0} hinzugefügt":"{0} जोड़ा गया","Neu":"नया","Mein QR-Code zeigen":"मेरा QR कोड दिखाएँ","Jemand scannt dich – fertig":"कोई आपको स्कैन करे – बस","Kontakt hinzufügen":"संपर्क जोड़ें","Neue Gruppe":"नया समूह","aus deinen Kontakten":"आपके संपर्कों से","Kontakte":"संपर्क","bestätigt":"पुष्ट","nicht bestätigt":"पुष्ट नहीं","Noch keine Kontakte.":"अभी कोई संपर्क नहीं।","Alle Kontakte sind schon drin.":"सभी संपर्क पहले से शामिल हैं।","Füge zuerst Kontakte hinzu (QR-Code).":"पहले संपर्क जोड़ें (QR कोड)।","Mitglieder hinzufügen":"सदस्य जोड़ें","Name der Gruppe":"समूह का नाम","Hinzufügen":"जोड़ें","Gruppe erstellen":"समूह बनाएँ","Wähle mindestens eine Person.":"कम से कम एक व्यक्ति चुनें।","Du hast {0} hinzugefügt.":"आपने {0} को जोड़ा।","Gib der Gruppe einen Namen.":"समूह को एक नाम दें।","nennt sich «{0}»":"खुद को «{0}» कहते हैं","Sicherheitsnummer":"सुरक्षा नंबर","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"ये नंबर दोनों फ़ोनों पर मिलाएँ – या एक-दूसरे को स्कैन करें। मेल खाएँ तो कोई नहीं पढ़ रहा।","Schlüssel hat sich geändert":"कुंजी बदल गई है","noch nicht bestätigt":"अभी पुष्ट नहीं","Code scannen und bestätigen":"कोड स्कैन करें और पुष्टि करें","Zahlen stimmen überein":"नंबर मेल खाते हैं","Umbenennen (nur bei dir)":"नाम बदलें (केवल आपके लिए)","Selbstlöschende Nachrichten":"गायब होने वाले संदेश","Kontakt und Chat löschen":"संपर्क और चैट हटाएँ","Server":"सर्वर","bekannt über eine Gruppe":"किसी समूह से परिचित","Bestätigt":"पुष्ट","Umbenennen":"नाम बदलें","Name, den nur du siehst":"नाम जो केवल आप देखते हैं","Kontakt löschen?":"संपर्क हटाएँ?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"इस संपर्क की चैट, फ़ोटो और कुंजी इस डिवाइस से हटा दी जाएँगी।","Löschen":"हटाएँ","{0} Mitglieder":"{0} सदस्य","Mitglieder":"सदस्य","nicht selbst bestätigt":"आपने स्वयं पुष्टि नहीं की","Gruppe umbenennen":"समूह का नाम बदलें","Gruppe löschen":"समूह हटाएँ","Gruppe verlassen":"समूह छोड़ें","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"जिन सदस्यों को आपने खुद स्कैन नहीं किया, उन्हें आप समूह के एडमिन के ज़रिए जानते हैं। पूरी सुरक्षा के लिए: सुरक्षा नंबर मिलाएँ (सदस्य पर टैप करें)।","Entfernen?":"हटाएँ?","{0} aus der Gruppe entfernen?":"{0} को समूह से हटाएँ?","Entfernen":"हटाएँ","Du hast {0} entfernt.":"आपने {0} को हटाया।","Name":"नाम","Gruppe verlassen?":"समूह छोड़ें?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"इसके बाद आपको इस समूह के संदेश नहीं मिलेंगे।","Verlassen":"छोड़ें","Du hast die Gruppe verlassen.":"आपने समूह छोड़ दिया।","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"इस चैट के नए संदेश चुने गए समय के बाद गायब हो जाते हैं – सबके यहाँ।","Speichern":"सहेजें","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"आपने गायब होने वाले संदेश चालू किए ({0})।","Du hast selbstlöschende Nachrichten ausgeschaltet.":"आपने गायब होने वाले संदेश बंद किए।","Gruppen-Info":"समूह जानकारी","Kontakt-Info und Sicherheitsnummer":"संपर्क जानकारी और सुरक्षा नंबर","Nicht mehr anheften":"पिन हटाएँ","Chat anheften":"चैट पिन करें","Chat leeren":"चैट खाली करें","Chat leeren?":"चैट खाली करें?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"इस चैट के सभी संदेश और फ़ोटो इस डिवाइस से हटा दिए जाएँगे।","Leeren":"खाली करें","Antworten":"जवाब दें","Kopieren":"कॉपी करें","Speichern / Teilen":"सहेजें / साझा करें","Info":"जानकारी","Für mich löschen":"मेरे लिए हटाएँ","Für alle löschen":"सबके लिए हटाएँ","Kopiert":"कॉपी हुआ","Nachricht":"संदेश","Gesendet: {0}":"भेजा गया: {0}","Zugestellt: {0} von {1}":"पहुँचा: {1} में से {0}","Gelesen: {0} von {1}":"पढ़ा गया: {1} में से {0}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«पढ़ा गया» तभी दिखता है जब दूसरी ओर पठन रसीदें चालू हों।","Für alle löschen?":"सबके लिए हटाएँ?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"संदेश सबके यहाँ «हटाया गया» से बदल जाता है। जिसने पहले देख लिया, उसने देख लिया।","sprachnotiz":"voice-note","Noch nicht geladen.":"अभी लोड नहीं हुआ।","{0} von {1}":"{1} में से {0}","Speichern oder teilen":"सहेजें या साझा करें","Wird geladen …":"लोड हो रहा है …","Anhängen":"संलग्न करें","Galerie":"गैलरी","Kamera":"कैमरा","Dokument":"दस्तावेज़","Fotos und Videos gehen in Originalgrösse raus.":"फ़ोटो और वीडियो मूल आकार में भेजे जाते हैं।","Verwerfen":"छोड़ें","An {0}":"{0} को","Bildtext hinzufügen":"कैप्शन जोड़ें","Senden":"भेजें","Foto in Originalgrösse":"मूल आकार में फ़ोटो","Licht":"रोशनी","Aus der Galerie":"गैलरी से","Auslöser":"शटर","Kamera wechseln":"कैमरा बदलें","Tippen für ein Foto, halten für ein Video":"फ़ोटो के लिए टैप करें, वीडियो के लिए दबाकर रखें","Tippen zum Starten, nochmals tippen zum Stoppen":"शुरू करने के लिए टैप करें, रोकने के लिए फिर टैप करें","Ohne Mikrofon: Videos haben keinen Ton.":"माइक्रोफ़ोन के बिना: वीडियो में आवाज़ नहीं होगी।","Kamera nicht erreichbar":"कैमरा उपलब्ध नहीं","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"फ़ोन की सेटिंग्स में Funkbox को कैमरा की अनुमति दें। या कैमरा ऐप से फ़ोटो लें:","Kamera-App öffnen":"कैमरा ऐप खोलें","Videos aufnehmen geht auf diesem Gerät nicht.":"इस डिवाइस पर वीडियो रिकॉर्ड करना संभव नहीं।","Zu kurz – länger gedrückt halten.":"बहुत छोटा – देर तक दबाकर रखें।","Einstellungen":"सेटिंग्स","Name ändern":"नाम बदलें","Sprache":"भाषा","Datenschutz":"गोपनीयता","Lesebestätigungen senden":"पठन रसीदें भेजें","Standort (GPS) aus Fotos entfernen":"फ़ोटो से स्थान (GPS) हटाएँ","Text in Benachrichtigungen zeigen":"सूचनाओं में टेक्स्ट दिखाएँ","Benachrichtigungen erlauben":"सूचनाओं की अनुमति दें","Sicherung":"बैकअप","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"iPhone पर ज़रूरी: Safari डेटा हटा सकता है। नियमित बैकअप लें – फ़ाइल आपके पासवर्ड से एन्क्रिप्टेड है।","Sicherung erstellen":"बैकअप बनाएँ","Sicherung wiederherstellen":"बैकअप बहाल करें","du bist Admin":"आप एडमिन हैं","wird geprüft …":"जाँच हो रही है …","Statistik (Admin)":"आँकड़े (एडमिन)","Neue Leute nur noch über mich":"नए लोग केवल मेरे ज़रिए","Über":"परिचय","Version":"संस्करण","gemeinfrei (The Unlicense)":"सार्वजनिक डोमेन (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"एन्क्रिप्शन: ECDH P-256, HKDF-SHA-256, AES-GCM-256। पैकेट तय आकारों तक भरे जाते हैं।","Nach Update suchen":"अपडेट खोजें","Alles auf diesem Gerät löschen":"इस डिवाइस पर सब कुछ हटाएँ","erreichbar · Pakete werden nach {0} Tagen gelöscht":"उपलब्ध · पैकेट {0} दिनों बाद हटाए जाते हैं","Dein Name":"आपका नाम","So sehen dich neue Kontakte":"नए संपर्क आपको ऐसे देखते हैं","Zuerst zum Home-Bildschirm hinzufügen.":"पहले होम स्क्रीन पर जोड़ें।","Nicht möglich auf diesem Gerät.":"इस डिवाइस पर संभव नहीं।","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"अनुमति है। ध्यान दें: push के बिना केवल जब ऐप खुला हो।","Nicht erlaubt.":"अनुमति नहीं।","Server-Statistik":"सर्वर आँकड़े","Postfächer: {0} (aktiv in 30 Tagen: {1})":"मेलबॉक्स: {0} (30 दिनों में सक्रिय: {1})","Wartende Pakete: {0} ({1})":"प्रतीक्षारत पैकेट: {0} ({1})","Dateien: {0} ({1})":"फ़ाइलें: {0} ({1})","Frist: {0} Tage · frei: {1}":"अवधि: {0} दिन · खाली: {1}","Inhalte sieht auch der Admin nicht.":"सामग्री एडमिन भी नहीं देखता।","Admin-Code":"एडमिन कोड","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"केवल आपके लिए। कभी किसी को न दें। इससे आप सर्वर सेट करते हैं और जुड़ने का प्रबंधन करते हैं।","Neue Leute nur noch über dich?":"नए लोग केवल आपके ज़रिए?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"अब से केवल वे लोग जुड़ सकते हैं जो <b>आपका</b> QR कोड स्कैन करें। सभी मौजूदा चैट सामान्य रूप से चलती रहेंगी।","Ja, so machen":"हाँ, ऐसा करें","Erledigt: Neue Leute nur noch über dich.":"हो गया: नए लोग केवल आपके ज़रिए।","Geprüft. Neue Version wird beim nächsten Start aktiv.":"जाँचा गया। नया संस्करण अगली बार शुरू करने पर सक्रिय होगा।","Alles löschen?":"सब कुछ हटाएँ?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"इस डिवाइस की कुंजियाँ, संपर्क, चैट और फ़ोटो हटा दिए जाएँगे। बैकअप के बिना यह स्थायी है।","Alles löschen":"सब कुछ हटाएँ","Passwort für die Sicherung":"बैकअप के लिए पासवर्ड","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"कम से कम 8 अक्षर – पासवर्ड के बिना बैकअप बेकार है","Zu kurz.":"बहुत छोटा।","Fotos mitsichern?":"फ़ोटो भी शामिल करें?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"फ़ोटो और वॉइस नोट के साथ फ़ाइल बड़ी हो जाती है।","Mit Fotos":"फ़ोटो के साथ","Sicherung wird erstellt …":"बैकअप बन रहा है …","Keine Funkbox-Sicherung.":"यह Funkbox बैकअप नहीं है।","Passwort der Sicherung":"बैकअप का पासवर्ड","Passwort":"पासवर्ड","Passwort falsch oder Datei beschädigt.":"गलत पासवर्ड या फ़ाइल खराब।","Wiederherstellen?":"बहाल करें?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"इस डिवाइस का सब कुछ बैकअप से बदल दिया जाएगा।","Ersetzen":"बदलें","Wiederhergestellt.":"बहाल हो गया।","Messenger":"मैसेंजर","Sicher schreiben, nur unter euch.":"सुरक्षित लिखें, सिर्फ़ आपस में।","Noch kein Server":"अभी कोई सर्वर नहीं","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"मैसेंजर ऐप की sync.php से चलता है। एडमिन इसे एडमिन › सिंक और उपकरण में सेट करता है।","Noch nicht eingerichtet":"अभी सेट नहीं","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"एडमिन मैसेंजर को एडमिन › सिंक और उपकरण › मैसेंजर में चालू करता है। उसके बाद एक बार सिंक करें।","Einen Moment …":"एक पल …","Dein Postfach wird eingerichtet.":"आपका मेलबॉक्स सेट हो रहा है।","Ich":"मैं","Das hat nicht geklappt":"यह नहीं हो सका","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"जुड़ने का कोड अब मान्य नहीं। कृपया पहले सिंक करें।","Nochmals versuchen":"फिर कोशिश करें","Einladung von {0}":"{0} से आमंत्रण","Niemand liest mit, auch der Server nicht":"कोई नहीं पढ़ता, सर्वर भी नहीं","Nur wer eingeladen ist, kommt rein":"केवल आमंत्रित लोग ही आते हैं","Ohne Telefonnummer":"बिना फ़ोन नंबर के","Zuerst auf den Home-Bildschirm":"पहले होम स्क्रीन पर","So bleiben deine Chats sicher auf dem iPhone.":"इससे iPhone पर आपकी चैट सुरक्षित रहती हैं।","Teilen":"साझा करें","Zum Home-":"होम स्क्रीन","Bildschirm":"पर जोड़ें","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"नीचे दाएँ <b>⋯</b> पर टैप करें, फिर <b>साझा करें</b> पर।","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"पुराने iPhone: सीधे साझा करें पर टैप करें (तीर वाला चौकोर)।","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"<b>होम स्क्रीन पर जोड़ें</b> चुनें और <b>जोड़ें</b> पर टैप करें।","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Safari बंद करें और नए आइकन से <b>Funkbox</b> खोलें।","Wie heisst du?":"आपका नाम क्या है?","Diesen Namen sehen deine Kontakte.":"आपके संपर्क यह नाम देखते हैं।","Vorname":"पहला नाम","Beitreten":"जुड़ें","Einladung scannen":"आमंत्रण स्कैन करें","Link statt QR-Code":"QR कोड की जगह लिंक","Sicherung laden":"बैकअप लोड करें","Als App installieren":"ऐप के रूप में इंस्टॉल करें","Dieser Server ist noch frei":"यह सर्वर अभी खाली है","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"आप इसे सबसे पहले सेट करते हैं और एडमिन बनते हैं। यह सिर्फ़ एक बार होता है।","Dein Vorname":"आपका पहला नाम","Server einrichten":"सर्वर सेट करें","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"यह मैसेंजर David’s APP का हिस्सा है। एडमिन इसे वहाँ चालू करता है: एडमिन › सिंक और उपकरण › मैसेंजर। उसके बाद आमंत्रण (QR कोड) चाहिए।","Gib zuerst deinen Namen ein.":"पहले अपना नाम लिखें।","Das ist keine Funkbox-Einladung.":"यह Funkbox आमंत्रण नहीं है।","Link hier einfügen":"लिंक यहाँ चिपकाएँ","Verbinde …":"जुड़ रहा है …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"आमंत्रण अब मान्य नहीं। नया QR कोड माँगें।","Fehler: {0}":"त्रुटि: {0}","Richte ein …":"सेट हो रहा है …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"बहुत देर: funkbox.php फिर से अपलोड करें, फिर तुरंत सेट करें।","Dieser Server hat schon einen Admin.":"इस सर्वर का पहले से एक एडमिन है।","Aufnahme läuft":"रिकॉर्डिंग जारी","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"स्टोरेज उपलब्ध नहीं (निजी ब्राउज़िंग?)। Funkbox को IndexedDB चाहिए।","Neue Version bereit – App neu öffnen.":"नया संस्करण तैयार – ऐप फिर से खोलें।","Kontakt hinzufügen?":"संपर्क जोड़ें?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"<b>{0}</b> को लिंक से जोड़ें? उसके बाद सुरक्षा नंबर मिलाएँ।","Kein Zugang.":"पहुँच नहीं।","Auf dem Server fehlt das Schreibrecht.":"सर्वर पर लिखने की अनुमति नहीं है।","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"एडमिन कोड बहुत छोटा है (कम से कम 20 अक्षर)।","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"मैसेंजर को एडमिन David’s APP में सेट करता है (एडमिन › सिंक और उपकरण)।","Der Server ist voll.":"सर्वर भर गया है।","Zu viele neue Postfächer heute.":"आज बहुत ज़्यादा नए मेलबॉक्स।","Dieses Postfach gibt es schon.":"यह मेलबॉक्स पहले से मौजूद है।","Die Datei ist nicht mehr auf dem Server.":"फ़ाइल अब सर्वर पर नहीं है।","Das Paket ist zu gross.":"पैकेट बहुत बड़ा है।","Das Postfach ist voll.":"मेलबॉक्स भर गया है।","Ein Teil ist zu gross für den Server.":"एक हिस्सा सर्वर के लिए बहुत बड़ा है।","Auf dem Server ist kaum noch Platz.":"सर्वर पर लगभग जगह नहीं बची।","Unbekannte Anfrage.":"अज्ञात अनुरोध।","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"सेटअप अपलोड के बाद केवल 3 दिन खुला रहता है: funkbox.php फिर से अपलोड करें।","Neu: Kontakt, QR-Code oder Gruppe":"नया: संपर्क, QR कोड या समूह","Senden oder Sprachnotiz":"भेजें या वॉइस नोट","Suchen":"खोजें","Zurück":"वापस","Kamera: Foto oder Video":"कैमरा: फ़ोटो या वीडियो","Chat-Menü":"चैट मेनू","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"बाईं ओर से कोई चैट चुनें।<br>सब कुछ एंड-टू-एंड एन्क्रिप्टेड है।"},"ha":{"Text {0}":"Rubutu {0}","Heute":"Yau","Gestern":"Jiya","Antwort des Servers unlesbar (läuft PHP?)":"Ba a iya karanta amsar sabar ba (PHP yana aiki?)","Fehler {0}":"Kuskure {0}","Der Server kennt dieses Postfach nicht (mehr).":"Sabar ba ta san wannan akwatin saƙo ba (yanzu).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Babu haɗi da sabar – saƙonni suna jira kuma za su tafi da zarar ya dawo.","Du":"Kai","Unbekannt":"Ba a sani ba","Gruppe":"Ƙungiya","Nicht zustellbar: {0}":"Ba a iya isarwa ba: {0}","Nachricht gelöscht":"An goge saƙo","Sprachnotiz":"Saƙon murya","{0} Videos":"Bidiyo {0}","Video":"Bidiyo","{0} Fotos":"Hotuna {0}","Foto":"Hoto","{0} Fotos und Videos":"Hotuna da bidiyo {0}","nicht mehr auf dem Server":"ba ya kan sabar kuma","Laden fehlgeschlagen":"Lodawa ta kasa","Datei":"Fayil","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} ya duba lambar QR ɗinka. Ku kwatanta lambar tsaro don tabbatarwa.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Hankali: makullin {0} ya canza. Sake tabbatarwa!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} ya kunna saƙonni masu ɓacewa ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} ya kashe saƙonni masu ɓacewa.","{0} Std.":"{0} awa","{0} hat die Gruppe «{1}» erstellt.":"{0} ya ƙirƙiri ƙungiyar «{1}».","{0} hat {1} hinzugefügt.":"{0} ya ƙara {1}.","Du wurdest aus der Gruppe entfernt.":"An cire ka daga ƙungiyar.","{0} hat {1} entfernt.":"{0} ya cire {1}.","{0} hat die Gruppe verlassen.":"{0} ya bar ƙungiyar.","Du hast die Gruppe «{0}» erstellt.":"Ka ƙirƙiri ƙungiyar «{0}».","Neue Nachricht":"Sabon saƙo","Nichts gefunden für «{0}».":"Ba a sami komai don «{0}» ba.","Noch niemand auf Empfang":"Babu kowa a kan layi tukuna","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Ku haɗu na ɗan lokaci: ɗaya ya nuna lambar QR ɗinsa, ɗayan ya duba ta. Shi ke nan.","Meinen QR-Code zeigen":"Nuna lambar QR ɗina","QR-Code scannen":"Duba lambar QR","Team":"Ƙungiyar aiki","Du bist nicht mehr Mitglied":"Ba kai memba ba ne kuma","Verschlüsselt und bestätigt":"An ɓoye kuma an tabbatar","Verschlüsselt, noch nicht bestätigt":"An ɓoye, ba a tabbatar ba tukuna","Du hast diese Nachricht gelöscht":"Ka goge wannan saƙo","Diese Nachricht wurde gelöscht":"An goge wannan saƙo","DATEI":"FAYIL","lädt …":"ana lodawa …","wird gesendet":"ana aikawa","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Saƙonni, hotuna da saƙonnin murya an ɓoye su daga ƙarshe zuwa ƙarshe. Sabar tana ganin bayanan da aka cakuɗa kawai kuma tana goge su bayan kwanaki 140 a ƙalla.","Selbstlöschend: {0}":"Mai ɓacewa: {0}","Sprachnotiz wird geladen …":"Ana loda saƙon murya …","Abspielen nicht möglich: {0} (Format {1})":"Ba za a iya kunnawa ba: {0} (tsari {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Wannan na'ura ba za ta iya naɗar saƙon murya ba.","Kein Zugriff aufs Mikrofon.":"Babu damar shiga makirufo.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Makirufo a shirye – yanzu danna ka riƙe don naɗa.","‹ Wischen zum Abbrechen":"‹ Goge don soke","Abbrechen":"Soke","✔ Fertig – du bist der Admin":"✔ An gama – kai ne Admin","Mein QR-Code":"Lambar QR ɗina","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Yanzu za ka iya gayyatar mutane. Ku haɗu, ɗayan ya saka Funkbox ya duba wannan lambar.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Ɗayan yana danna <b>Duba gayyata</b> (sabo) a cikin Funkbox ɗinsa ko alamar dubawa a sama, ya duba wannan lambar.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Za ka sami lambar koyaushe a <b>+</b> → <b>Lambar QR ɗina</b>.","Als Link schicken":"Aika a matsayin hanyar haɗi","Schliessen":"Rufe","Link statt QR-Code?":"Hanyar haɗi maimakon lambar QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Wani zai iya kama hanyar haɗi a hanya ya canza ta. Ana lura ne kawai idan daga baya kuka kwatanta <b>lambar tsaro</b>. Dubawa ido da ido ya fi aminci.","Trotzdem teilen":"Raba duk da haka","Schreib mir sicher über {0}:":"Rubuta mini cikin aminci ta {0}:","Link kopiert":"An kwafi hanyar haɗi","Kamera wird gestartet …":"Ana kunna kyamara …","Aus einem Bild lesen":"Karanta daga hoto","Einladungslink einfügen":"Liƙa hanyar haɗin gayyata","Einladungslink":"Hanyar haɗin gayyata","Link einfügen":"Liƙa hanyar haɗi","Kein QR-Code im Bild gefunden.":"Ba a sami lambar QR a hoton ba.","Bild nicht lesbar.":"Ba a iya karanta hoton ba.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Babu damar kyamara. Za ka iya karanta lambar daga hoto ko liƙa hanyar haɗi.","Halte den QR-Code in den Rahmen.":"Riƙe lambar QR a cikin firam.","Das ist kein Funkbox-Code.":"Wannan ba lambar Funkbox ba ce.","Das ist der Code einer anderen Person.":"Wannan lambar wani mutum ce.","Achtung":"Hankali","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Makullin da aka duba <b>bai</b> dace da wanda aka adana ba. Wataƙila wani ya shiga tsakani. Ba a tabbatar ba.","✔ Bestätigt: Schlüssel stimmt.":"✔ An tabbatar: makulli ya dace.","Das ist dein eigener Code.":"Wannan lambarka ce.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Ka ƙara {0} ta lambar QR. An tabbatar da makulli.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Ka ƙara {0} ta hanyar haɗi. Ku kwatanta lambar tsaro.","{0} aktualisiert":"An sabunta {0}","{0} hinzugefügt":"An ƙara {0}","Neu":"Sabo","Mein QR-Code zeigen":"Nuna lambar QR ɗina","Jemand scannt dich – fertig":"Wani ya duba ka – shi ke nan","Kontakt hinzufügen":"Ƙara lamba","Neue Gruppe":"Sabuwar ƙungiya","aus deinen Kontakten":"daga lambobinka","Kontakte":"Lambobi","bestätigt":"an tabbatar","nicht bestätigt":"ba a tabbatar ba","Noch keine Kontakte.":"Babu lambobi tukuna.","Alle Kontakte sind schon drin.":"Duk lambobi suna ciki tuni.","Füge zuerst Kontakte hinzu (QR-Code).":"Ƙara lambobi da farko (lambar QR).","Mitglieder hinzufügen":"Ƙara membobi","Name der Gruppe":"Sunan ƙungiya","Hinzufügen":"Ƙara","Gruppe erstellen":"Ƙirƙiri ƙungiya","Wähle mindestens eine Person.":"Zaɓi aƙalla mutum ɗaya.","Du hast {0} hinzugefügt.":"Ka ƙara {0}.","Gib der Gruppe einen Namen.":"Ba ƙungiyar suna.","nennt sich «{0}»":"yana kiran kansa «{0}»","Sicherheitsnummer":"Lambar tsaro","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Ku kwatanta waɗannan lambobi a wayoyin biyu – ko ku duba juna. Idan sun dace, babu mai karantawa.","Schlüssel hat sich geändert":"Makulli ya canza","noch nicht bestätigt":"ba a tabbatar ba tukuna","Code scannen und bestätigen":"Duba lambar ka tabbatar","Zahlen stimmen überein":"Lambobi sun dace","Umbenennen (nur bei dir)":"Canja suna (a wurinka kawai)","Selbstlöschende Nachrichten":"Saƙonni masu ɓacewa","Kontakt und Chat löschen":"Goge lamba da hira","Server":"Sabar","bekannt über eine Gruppe":"an san shi ta ƙungiya","Bestätigt":"An tabbatar","Umbenennen":"Canja suna","Name, den nur du siehst":"Sunan da kai kaɗai kake gani","Kontakt löschen?":"A goge lambar?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Za a goge hira, hotuna da makullin wannan lamba a wannan na'ura.","Löschen":"Goge","{0} Mitglieder":"Membobi {0}","Mitglieder":"Membobi","nicht selbst bestätigt":"ba kai ka tabbatar ba","Gruppe umbenennen":"Canja sunan ƙungiya","Gruppe löschen":"Goge ƙungiya","Gruppe verlassen":"Bar ƙungiya","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Membobin da ba kai ka duba su ba, ka san su ta Admin na ƙungiyar. Don cikakken tsaro: kwatanta lambar tsaro (danna memban).","Entfernen?":"A cire?","{0} aus der Gruppe entfernen?":"A cire {0} daga ƙungiyar?","Entfernen":"Cire","Du hast {0} entfernt.":"Ka cire {0}.","Name":"Suna","Gruppe verlassen?":"A bar ƙungiyar?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Bayan haka ba za ka ƙara samun saƙonnin wannan ƙungiya ba.","Verlassen":"Bar","Du hast die Gruppe verlassen.":"Ka bar ƙungiyar.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Sababbin saƙonni a wannan hira suna ɓacewa bayan lokacin da aka zaɓa – a wurin kowa.","Speichern":"Ajiye","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Ka kunna saƙonni masu ɓacewa ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Ka kashe saƙonni masu ɓacewa.","Gruppen-Info":"Bayanin ƙungiya","Kontakt-Info und Sicherheitsnummer":"Bayanin lamba da lambar tsaro","Nicht mehr anheften":"Cire ɗaurewa","Chat anheften":"Ɗaure hira","Chat leeren":"Share hira","Chat leeren?":"A share hira?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Za a goge duk saƙonni da hotunan wannan hira a wannan na'ura.","Leeren":"Share","Antworten":"Amsa","Kopieren":"Kwafi","Speichern / Teilen":"Ajiye / raba","Info":"Bayani","Für mich löschen":"Goge mini","Für alle löschen":"Goge ga kowa","Kopiert":"An kwafi","Nachricht":"Saƙo","Gesendet: {0}":"An aika: {0}","Zugestellt: {0} von {1}":"An isar: {0} cikin {1}","Gelesen: {0} von {1}":"An karanta: {0} cikin {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«An karanta» yana bayyana ne kawai idan ɗayan ɓangaren ya kunna rasidin karantawa.","Für alle löschen?":"A goge ga kowa?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Za a maye gurbin saƙon da «an goge» a wurin kowa. Wanda ya riga ya gani, ya gani.","sprachnotiz":"sakon-murya","Noch nicht geladen.":"Ba a loda ba tukuna.","{0} von {1}":"{0} cikin {1}","Speichern oder teilen":"Ajiye ko raba","Wird geladen …":"Ana lodawa …","Anhängen":"Haɗa","Galerie":"Taskar hotuna","Kamera":"Kyamara","Dokument":"Takarda","Fotos und Videos gehen in Originalgrösse raus.":"Hotuna da bidiyo suna tafiya da girmansu na asali.","Verwerfen":"Watsar","An {0}":"Zuwa {0}","Bildtext hinzufügen":"Ƙara bayanin hoto","Senden":"Aika","Foto in Originalgrösse":"Hoto da girman asali","Licht":"Haske","Aus der Galerie":"Daga taskar hotuna","Auslöser":"Maɓallin ɗauka","Kamera wechseln":"Canja kyamara","Tippen für ein Foto, halten für ein Video":"Danna don hoto, riƙe don bidiyo","Tippen zum Starten, nochmals tippen zum Stoppen":"Danna don farawa, sake danna don tsayawa","Ohne Mikrofon: Videos haben keinen Ton.":"Ba makirufo: bidiyo ba su da sauti.","Kamera nicht erreichbar":"Ba a sami kyamara ba","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Ba Funkbox damar kyamara a saitunan waya. Ko ɗauki hoton da manhajar kyamara:","Kamera-App öffnen":"Buɗe manhajar kyamara","Videos aufnehmen geht auf diesem Gerät nicht.":"Ba za a iya naɗar bidiyo a wannan na'ura ba.","Zu kurz – länger gedrückt halten.":"Ya yi gajere – riƙe na tsawon lokaci.","Einstellungen":"Saituna","Name ändern":"Canja suna","Sprache":"Harshe","Datenschutz":"Sirri","Lesebestätigungen senden":"Aika rasidin karantawa","Standort (GPS) aus Fotos entfernen":"Cire wuri (GPS) daga hotuna","Text in Benachrichtigungen zeigen":"Nuna rubutu a sanarwa","Benachrichtigungen erlauben":"Bada sanarwa","Sicherung":"Ajiyar tsaro","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Muhimmi a iPhone: Safari na iya goge bayanai. Yi ajiyar tsaro akai-akai – fayil ɗin an ɓoye shi da kalmar sirrinka.","Sicherung erstellen":"Ƙirƙiri ajiyar tsaro","Sicherung wiederherstellen":"Maido da ajiyar tsaro","du bist Admin":"kai ne Admin","wird geprüft …":"ana dubawa …","Statistik (Admin)":"Ƙididdiga (Admin)","Neue Leute nur noch über mich":"Sababbin mutane ta ni kaɗai","Über":"Game da","Version":"Siga","gemeinfrei (The Unlicense)":"mallakar jama'a (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Ɓoyewa: ECDH P-256, HKDF-SHA-256, AES-GCM-256. An cika fakiti zuwa girma ƙayyadaddu.","Nach Update suchen":"Nemi sabuntawa","Alles auf diesem Gerät löschen":"Goge komai a wannan na'ura","erreichbar · Pakete werden nach {0} Tagen gelöscht":"ana samu · ana goge fakiti bayan kwanaki {0}","Dein Name":"Sunanka","So sehen dich neue Kontakte":"Haka sababbin lambobi ke ganinka","Zuerst zum Home-Bildschirm hinzufügen.":"Da farko ƙara zuwa allon gida.","Nicht möglich auf diesem Gerät.":"Ba zai yiwu ba a wannan na'ura.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"An bada. Lura: ba tare da push ba, sai lokacin da manhajar a buɗe take.","Nicht erlaubt.":"Ba a bada ba.","Server-Statistik":"Ƙididdigar sabar","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Akwatunan saƙo: {0} (masu aiki a kwanaki 30: {1})","Wartende Pakete: {0} ({1})":"Fakiti masu jira: {0} ({1})","Dateien: {0} ({1})":"Fayiloli: {0} ({1})","Frist: {0} Tage · frei: {1}":"Wa'adi: kwanaki {0} · fili: {1}","Inhalte sieht auch der Admin nicht.":"Ko Admin ba ya ganin abubuwan ciki.","Admin-Code":"Lambar Admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Kai kaɗai. Kada ka ba kowa. Da ita kake saita sabar da sarrafa shiga.","Neue Leute nur noch über dich?":"Sababbin mutane ta kai kaɗai?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Daga yanzu sai mutanen da suka duba lambar QR <b>ɗinka</b> ne kawai za su iya shiga. Duk hirarrakin da ke akwai suna ci gaba kamar yadda suke.","Ja, so machen":"Ee, a yi haka","Erledigt: Neue Leute nur noch über dich.":"An gama: sababbin mutane ta kai kaɗai.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"An duba. Sabuwar siga za ta fara aiki a farawa ta gaba.","Alles löschen?":"A goge komai?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Za a goge makullai, lambobi, hirarraki da hotuna a wannan na'ura. Ba tare da ajiyar tsaro ba wannan na dindindin ne.","Alles löschen":"Goge komai","Passwort für die Sicherung":"Kalmar sirri don ajiyar tsaro","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Aƙalla haruffa 8 – ba tare da kalmar sirri ba ajiyar ba ta da amfani","Zu kurz.":"Ya yi gajere.","Fotos mitsichern?":"A haɗa hotuna?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Da hotuna da saƙonnin murya fayil ɗin yana ƙara girma.","Mit Fotos":"Da hotuna","Sicherung wird erstellt …":"Ana ƙirƙirar ajiyar tsaro …","Keine Funkbox-Sicherung.":"Ba ajiyar Funkbox ba ce.","Passwort der Sicherung":"Kalmar sirrin ajiyar","Passwort":"Kalmar sirri","Passwort falsch oder Datei beschädigt.":"Kalmar sirri ba daidai ba ko fayil ya lalace.","Wiederherstellen?":"A maido?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Za a maye gurbin komai a wannan na'ura da ajiyar tsaro.","Ersetzen":"Maye gurbi","Wiederhergestellt.":"An maido.","Messenger":"Saƙonni","Sicher schreiben, nur unter euch.":"Rubuta cikin aminci, a tsakaninku kaɗai.","Noch kein Server":"Babu sabar tukuna","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Saƙonni suna aiki ta sync.php na manhajar. Admin yana saita ta a Admin › Daidaitawa & na'urori.","Noch nicht eingerichtet":"Ba a saita ba tukuna","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin yana kunna saƙonni a Admin › Daidaitawa & na'urori › Saƙonni. Bayan haka a daidaita sau ɗaya.","Einen Moment …":"Ɗan lokaci …","Dein Postfach wird eingerichtet.":"Ana saita akwatin saƙonka.","Ich":"Ni","Das hat nicht geklappt":"Hakan bai yi nasara ba","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Lambar shiga ba ta aiki kuma. Da farko a daidaita.","Nochmals versuchen":"Sake gwadawa","Einladung von {0}":"Gayyata daga {0}","Niemand liest mit, auch der Server nicht":"Babu mai karantawa, ko sabar ma","Nur wer eingeladen ist, kommt rein":"Sai waɗanda aka gayyata ne kawai ke shiga","Ohne Telefonnummer":"Ba tare da lambar waya ba","Zuerst auf den Home-Bildschirm":"Da farko zuwa allon gida","So bleiben deine Chats sicher auf dem iPhone.":"Haka hirarrakinka za su kasance cikin aminci a iPhone.","Teilen":"Raba","Zum Home-":"Ƙara zuwa","Bildschirm":"Allon Gida","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Danna <b>⋯</b> a ƙasa dama, sannan <b>Raba</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Tsofaffin iPhone: danna Raba kai tsaye (murabba'i mai kibiya).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Zaɓi <b>Ƙara zuwa Allon Gida</b> ka danna <b>Ƙara</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Rufe Safari ka buɗe <b>Funkbox</b> ta sabuwar alama.","Wie heisst du?":"Menene sunanka?","Diesen Namen sehen deine Kontakte.":"Lambobinka suna ganin wannan suna.","Vorname":"Suna na farko","Beitreten":"Shiga","Einladung scannen":"Duba gayyata","Link statt QR-Code":"Hanyar haɗi maimakon lambar QR","Sicherung laden":"Loda ajiyar tsaro","Als App installieren":"Saka a matsayin manhaja","Dieser Server ist noch frei":"Wannan sabar har yanzu babu kowa","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Kai ne za ka fara saita ta kuma ka zama Admin. Sau ɗaya kawai ake iya yi.","Dein Vorname":"Sunanka na farko","Server einrichten":"Saita sabar","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Wannan manhajar saƙonni ta David’s APP ce. Admin yana kunna ta a can: Admin › Daidaitawa & na'urori › Saƙonni. Bayan haka ana buƙatar gayyata (lambar QR).","Gib zuerst deinen Namen ein.":"Da farko shigar da sunanka.","Das ist keine Funkbox-Einladung.":"Wannan ba gayyatar Funkbox ba ce.","Link hier einfügen":"Liƙa hanyar haɗi a nan","Verbinde …":"Ana haɗawa …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Gayyatar ba ta aiki kuma. Nemi sabuwar lambar QR.","Fehler: {0}":"Kuskure: {0}","Richte ein …":"Ana saitawa …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Ya makara: sake loda funkbox.php, sannan ka saita nan take.","Dieser Server hat schon einen Admin.":"Wannan sabar tana da Admin tuni.","Aufnahme läuft":"Ana naɗa","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Ma'ajiya ba ta samu (bincike na sirri?). Funkbox yana buƙatar IndexedDB.","Neue Version bereit – App neu öffnen.":"Sabuwar siga a shirye – sake buɗe manhajar.","Kontakt hinzufügen?":"A ƙara lamba?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"A ƙara <b>{0}</b> ta hanyar haɗi? Bayan haka ku kwatanta lambar tsaro.","Kein Zugang.":"Babu damar shiga.","Auf dem Server fehlt das Schreibrecht.":"Sabar ba ta da izinin rubutu.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Lambar Admin ta yi gajere (aƙalla haruffa 20).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Admin yana saita saƙonni a David’s APP (Admin › Daidaitawa & na'urori).","Der Server ist voll.":"Sabar ta cika.","Zu viele neue Postfächer heute.":"Sababbin akwatunan saƙo sun yi yawa yau.","Dieses Postfach gibt es schon.":"Wannan akwatin saƙo yana nan tuni.","Die Datei ist nicht mehr auf dem Server.":"Fayil ɗin ba ya kan sabar kuma.","Das Paket ist zu gross.":"Fakitin ya yi girma sosai.","Das Postfach ist voll.":"Akwatin saƙo ya cika.","Ein Teil ist zu gross für den Server.":"Wani sashe ya yi girma ga sabar.","Auf dem Server ist kaum noch Platz.":"Kusan babu sarari a kan sabar.","Unbekannte Anfrage.":"Buƙatar da ba a sani ba.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Saitawa a buɗe take kwanaki 3 kawai bayan lodawa: sake loda funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Sabo: lamba, lambar QR ko ƙungiya","Senden oder Sprachnotiz":"Aika ko saƙon murya","Suchen":"Nema","Zurück":"Koma","Kamera: Foto oder Video":"Kyamara: hoto ko bidiyo","Chat-Menü":"Menu na hira","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Zaɓi hira a hagu.<br>Komai an ɓoye shi daga ƙarshe zuwa ƙarshe."},"yo":{"Text {0}":"Ọ̀rọ̀ {0}","Heute":"Òní","Gestern":"Àná","Antwort des Servers unlesbar (läuft PHP?)":"A kò lè ka ìdáhùn sáfà (ṣé PHP ń ṣiṣẹ́?)","Fehler {0}":"Àṣìṣe {0}","Der Server kennt dieses Postfach nicht (mehr).":"Sáfà kò mọ àpótí ìfiránṣẹ́ yìí (mọ́).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Kò sí ìsopọ̀ mọ́ sáfà – àwọn ìfiránṣẹ́ ń dúró, wọ́n á lọ ní kété tí ó bá tún ṣiṣẹ́.","Du":"Ìwọ","Unbekannt":"A kò mọ̀","Gruppe":"Ẹgbẹ́","Nicht zustellbar: {0}":"A kò lè fi jíṣẹ́: {0}","Nachricht gelöscht":"A ti pa ìfiránṣẹ́ rẹ́","Sprachnotiz":"Ìfiránṣẹ́ ohùn","{0} Videos":"Fídíò {0}","Video":"Fídíò","{0} Fotos":"Fọ́tò {0}","Foto":"Fọ́tò","{0} Fotos und Videos":"Fọ́tò àti fídíò {0}","nicht mehr auf dem Server":"kò sí lórí sáfà mọ́","Laden fehlgeschlagen":"Ìkójọpọ̀ kùnà","Datei":"Fáìlì","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} ti ṣàyẹ̀wò koodu QR rẹ. Ẹ fi nọ́ńbà ààbò wé ara wọn láti rí i dájú.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Ìkìlọ̀: kọ́kọ́rọ́ {0} ti yí padà. Tún fìdí rẹ̀ múlẹ̀!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} tan àwọn ìfiránṣẹ́ tí ń pòórá ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} pa àwọn ìfiránṣẹ́ tí ń pòórá.","{0} Std.":"wákàtí {0}","{0} hat die Gruppe «{1}» erstellt.":"{0} dá ẹgbẹ́ «{1}» sílẹ̀.","{0} hat {1} hinzugefügt.":"{0} fi {1} kún un.","Du wurdest aus der Gruppe entfernt.":"A ti yọ ọ́ kúrò nínú ẹgbẹ́.","{0} hat {1} entfernt.":"{0} yọ {1} kúrò.","{0} hat die Gruppe verlassen.":"{0} kúrò nínú ẹgbẹ́.","Du hast die Gruppe «{0}» erstellt.":"O dá ẹgbẹ́ «{0}» sílẹ̀.","Neue Nachricht":"Ìfiránṣẹ́ tuntun","Nichts gefunden für «{0}».":"A kò rí nǹkan kan fún «{0}».","Noch niemand auf Empfang":"Kò sí ẹnikẹ́ni lórí afẹ́fẹ́ síbẹ̀","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Ẹ pàdé fún ìgbà díẹ̀: ẹnì kan fi koodu QR rẹ̀ hàn, èkejì ṣàyẹ̀wò rẹ̀. Ó parí.","Meinen QR-Code zeigen":"Fi koodu QR mi hàn","QR-Code scannen":"Ṣàyẹ̀wò koodu QR","Team":"Ẹgbẹ́ iṣẹ́","Du bist nicht mehr Mitglied":"O kì í ṣe ọmọ ẹgbẹ́ mọ́","Verschlüsselt und bestätigt":"Ti fi pamọ́ àti ti fìdí múlẹ̀","Verschlüsselt, noch nicht bestätigt":"Ti fi pamọ́, kò tíì fìdí múlẹ̀","Du hast diese Nachricht gelöscht":"O pa ìfiránṣẹ́ yìí rẹ́","Diese Nachricht wurde gelöscht":"A ti pa ìfiránṣẹ́ yìí rẹ́","DATEI":"FÁÌLÌ","lädt …":"ó ń kó jọ …","wird gesendet":"ó ń ránṣẹ́","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Àwọn ìfiránṣẹ́, fọ́tò àti ìfiránṣẹ́ ohùn ni a fi pamọ́ láti òpin dé òpin. Sáfà ń rí dátà tí a dàrú nìkan, ó sì ń pa á rẹ́ lẹ́yìn ọjọ́ 140 ní pẹ́ jù.","Selbstlöschend: {0}":"Tí ń pòórá: {0}","Sprachnotiz wird geladen …":"Ó ń kó ìfiránṣẹ́ ohùn jọ …","Abspielen nicht möglich: {0} (Format {1})":"A kò lè ṣe é: {0} (ọ̀nà {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Ẹ̀rọ yìí kò lè gba ìfiránṣẹ́ ohùn sílẹ̀.","Kein Zugriff aufs Mikrofon.":"Kò sí ààyè sí máíkírófóònù.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Máíkírófóònù ti ṣetán – tẹ̀ kí o sì dì í mú báyìí láti gbà sílẹ̀.","‹ Wischen zum Abbrechen":"‹ Fà láti fagilé","Abbrechen":"Fagilé","✔ Fertig – du bist der Admin":"✔ Ó parí – ìwọ ni Admin","Mein QR-Code":"Koodu QR mi","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Báyìí o lè pe àwọn ènìyàn. Ẹ pàdé, èkejì fi Funkbox sórí ẹ̀rọ, ó sì ṣàyẹ̀wò koodu yìí.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Èkejì tẹ <b>Ṣàyẹ̀wò ìpè</b> (tuntun) nínú Funkbox rẹ̀ tàbí àmì ìṣàyẹ̀wò lókè, ó sì ṣàyẹ̀wò koodu yìí.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Ìgbà gbogbo ni o máa rí koodu náà ní <b>+</b> → <b>Koodu QR mi</b>.","Als Link schicken":"Fi ránṣẹ́ bí ọ̀nà àsopọ̀","Schliessen":"Pa dé","Link statt QR-Code?":"Ọ̀nà àsopọ̀ dípò koodu QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Ẹnì kan lè gba ọ̀nà àsopọ̀ lójú ọ̀nà kí ó sì pààrọ̀ rẹ̀. A máa mọ̀ nìkan tí ẹ bá fi <b>nọ́ńbà ààbò</b> wé ara wọn lẹ́yìn náà. Ṣíṣàyẹ̀wò lójúkojú ní ààbò jù.","Trotzdem teilen":"Pín in bákan náà","Schreib mir sicher über {0}:":"Kọ̀wé sí mi ní ààbò nípasẹ̀ {0}:","Link kopiert":"A ti da ọ̀nà àsopọ̀ kọ","Kamera wird gestartet …":"Ó ń tan kámẹ́rà …","Aus einem Bild lesen":"Kà á láti inú àwòrán","Einladungslink einfügen":"Lẹ ọ̀nà àsopọ̀ ìpè","Einladungslink":"Ọ̀nà àsopọ̀ ìpè","Link einfügen":"Lẹ ọ̀nà àsopọ̀","Kein QR-Code im Bild gefunden.":"A kò rí koodu QR nínú àwòrán náà.","Bild nicht lesbar.":"A kò lè ka àwòrán náà.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Kò sí ààyè sí kámẹ́rà. O tún lè ka koodu náà láti inú àwòrán tàbí lẹ ọ̀nà àsopọ̀.","Halte den QR-Code in den Rahmen.":"Mú koodu QR wà nínú férémù.","Das ist kein Funkbox-Code.":"Èyí kì í ṣe koodu Funkbox.","Das ist der Code einer anderen Person.":"Èyí ni koodu ẹlòmíràn.","Achtung":"Ìkìlọ̀","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Kọ́kọ́rọ́ tí a ṣàyẹ̀wò <b>kò</b> bá èyí tí a fi pamọ́ mu. Ẹnì kan lè ti wọ àárín. A kò fìdí rẹ̀ múlẹ̀.","✔ Bestätigt: Schlüssel stimmt.":"✔ A ti fìdí rẹ̀ múlẹ̀: kọ́kọ́rọ́ bá a mu.","Das ist dein eigener Code.":"Èyí ni koodu tìrẹ.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"O fi {0} kún un pẹ̀lú koodu QR. A ti fìdí kọ́kọ́rọ́ múlẹ̀.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"O fi {0} kún un nípasẹ̀ ọ̀nà àsopọ̀. Ẹ fi nọ́ńbà ààbò wé ara wọn.","{0} aktualisiert":"A ti ṣe {0} ní ọ̀tun","{0} hinzugefügt":"A ti fi {0} kún un","Neu":"Tuntun","Mein QR-Code zeigen":"Fi koodu QR mi hàn","Jemand scannt dich – fertig":"Ẹnì kan ṣàyẹ̀wò rẹ – ó parí","Kontakt hinzufügen":"Fi olùbásọ̀rọ̀ kún un","Neue Gruppe":"Ẹgbẹ́ tuntun","aus deinen Kontakten":"láti inú àwọn olùbásọ̀rọ̀ rẹ","Kontakte":"Àwọn olùbásọ̀rọ̀","bestätigt":"ti fìdí múlẹ̀","nicht bestätigt":"kò fìdí múlẹ̀","Noch keine Kontakte.":"Kò sí olùbásọ̀rọ̀ síbẹ̀.","Alle Kontakte sind schon drin.":"Gbogbo olùbásọ̀rọ̀ ti wà nínú rẹ̀ tẹ́lẹ̀.","Füge zuerst Kontakte hinzu (QR-Code).":"Kọ́kọ́ fi àwọn olùbásọ̀rọ̀ kún un (koodu QR).","Mitglieder hinzufügen":"Fi ọmọ ẹgbẹ́ kún un","Name der Gruppe":"Orúkọ ẹgbẹ́","Hinzufügen":"Fi kún un","Gruppe erstellen":"Dá ẹgbẹ́ sílẹ̀","Wähle mindestens eine Person.":"Yan ènìyàn kan ó kéré tán.","Du hast {0} hinzugefügt.":"O fi {0} kún un.","Gib der Gruppe einen Namen.":"Fún ẹgbẹ́ ní orúkọ.","nennt sich «{0}»":"ń pe ara rẹ̀ ní «{0}»","Sicherheitsnummer":"Nọ́ńbà ààbò","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Ẹ fi àwọn nọ́ńbà wọ̀nyí wé ara wọn lórí fóònù méjèèjì – tàbí kí ẹ ṣàyẹ̀wò ara yín. Tí wọ́n bá bára mu, kò sí ẹni tó ń kà á.","Schlüssel hat sich geändert":"Kọ́kọ́rọ́ ti yí padà","noch nicht bestätigt":"kò tíì fìdí múlẹ̀","Code scannen und bestätigen":"Ṣàyẹ̀wò koodu kí o sì fìdí rẹ̀ múlẹ̀","Zahlen stimmen überein":"Àwọn nọ́ńbà bára mu","Umbenennen (nur bei dir)":"Yí orúkọ padà (lọ́dọ̀ rẹ nìkan)","Selbstlöschende Nachrichten":"Àwọn ìfiránṣẹ́ tí ń pòórá","Kontakt und Chat löschen":"Pa olùbásọ̀rọ̀ àti ìjíròrò rẹ́","Server":"Sáfà","bekannt über eine Gruppe":"a mọ̀ ọ́ nípasẹ̀ ẹgbẹ́ kan","Bestätigt":"Ti fìdí múlẹ̀","Umbenennen":"Yí orúkọ padà","Name, den nur du siehst":"Orúkọ tí ìwọ nìkan ń rí","Kontakt löschen?":"Pa olùbásọ̀rọ̀ rẹ́?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"A ó pa ìjíròrò, fọ́tò àti kọ́kọ́rọ́ olùbásọ̀rọ̀ yìí rẹ́ lórí ẹ̀rọ yìí.","Löschen":"Pa rẹ́","{0} Mitglieder":"Ọmọ ẹgbẹ́ {0}","Mitglieder":"Àwọn ọmọ ẹgbẹ́","nicht selbst bestätigt":"o kò fìdí rẹ̀ múlẹ̀ fúnra rẹ","Gruppe umbenennen":"Yí orúkọ ẹgbẹ́ padà","Gruppe löschen":"Pa ẹgbẹ́ rẹ́","Gruppe verlassen":"Kúrò nínú ẹgbẹ́","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Àwọn ọmọ ẹgbẹ́ tí o kò ṣàyẹ̀wò fúnra rẹ, o mọ̀ wọ́n nípasẹ̀ Admin ẹgbẹ́. Fún ààbò kíkún: fi nọ́ńbà ààbò wéra (tẹ ọmọ ẹgbẹ́ náà).","Entfernen?":"Yọ kúrò?","{0} aus der Gruppe entfernen?":"Yọ {0} kúrò nínú ẹgbẹ́?","Entfernen":"Yọ kúrò","Du hast {0} entfernt.":"O yọ {0} kúrò.","Name":"Orúkọ","Gruppe verlassen?":"Kúrò nínú ẹgbẹ́?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Lẹ́yìn náà o kò ní gba ìfiránṣẹ́ ẹgbẹ́ yìí mọ́.","Verlassen":"Kúrò","Du hast die Gruppe verlassen.":"O kúrò nínú ẹgbẹ́.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Àwọn ìfiránṣẹ́ tuntun nínú ìjíròrò yìí ń pòórá lẹ́yìn àkókò tí a yàn – lọ́dọ̀ gbogbo ènìyàn.","Speichern":"Fi pamọ́","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"O tan àwọn ìfiránṣẹ́ tí ń pòórá ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"O pa àwọn ìfiránṣẹ́ tí ń pòórá.","Gruppen-Info":"Àlàyé ẹgbẹ́","Kontakt-Info und Sicherheitsnummer":"Àlàyé olùbásọ̀rọ̀ àti nọ́ńbà ààbò","Nicht mehr anheften":"Yọ ìdè kúrò","Chat anheften":"Dè ìjíròrò mọ́ òkè","Chat leeren":"Sọ ìjíròrò di òfo","Chat leeren?":"Sọ ìjíròrò di òfo?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"A ó pa gbogbo ìfiránṣẹ́ àti fọ́tò ìjíròrò yìí rẹ́ lórí ẹ̀rọ yìí.","Leeren":"Sọ di òfo","Antworten":"Fèsì","Kopieren":"Daakọ","Speichern / Teilen":"Fi pamọ́ / pín","Info":"Àlàyé","Für mich löschen":"Pa á rẹ́ fún mi","Für alle löschen":"Pa á rẹ́ fún gbogbo ènìyàn","Kopiert":"A ti daakọ","Nachricht":"Ìfiránṣẹ́","Gesendet: {0}":"A fi ránṣẹ́: {0}","Zugestellt: {0} von {1}":"A jíṣẹ́: {0} nínú {1}","Gelesen: {0} von {1}":"A kà á: {0} nínú {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«A kà á» máa hàn nìkan tí ẹnì kejì bá tan ìwé ẹ̀rí kíkà.","Für alle löschen?":"Pa á rẹ́ fún gbogbo ènìyàn?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"A ó fi «a ti pa á rẹ́» rọ́pò ìfiránṣẹ́ náà lọ́dọ̀ gbogbo ènìyàn. Ẹni tó ti rí i, ti rí i.","sprachnotiz":"ifiranse-ohun","Noch nicht geladen.":"A kò tíì kó o jọ.","{0} von {1}":"{0} nínú {1}","Speichern oder teilen":"Fi pamọ́ tàbí pín","Wird geladen …":"Ó ń kó jọ …","Anhängen":"So mọ́","Galerie":"Àwòrán","Kamera":"Kámẹ́rà","Dokument":"Ìwé","Fotos und Videos gehen in Originalgrösse raus.":"Fọ́tò àti fídíò ń lọ ní ìwọ̀n àtilẹ̀wá wọn.","Verwerfen":"Jù sílẹ̀","An {0}":"Sí {0}","Bildtext hinzufügen":"Fi àkọlé kún un","Senden":"Fi ránṣẹ́","Foto in Originalgrösse":"Fọ́tò ní ìwọ̀n àtilẹ̀wá","Licht":"Ìmọ́lẹ̀","Aus der Galerie":"Láti inú àwòrán","Auslöser":"Bọ́tìnnì yíyà","Kamera wechseln":"Pààrọ̀ kámẹ́rà","Tippen für ein Foto, halten für ein Video":"Tẹ̀ fún fọ́tò, dì í mú fún fídíò","Tippen zum Starten, nochmals tippen zum Stoppen":"Tẹ̀ láti bẹ̀rẹ̀, tún tẹ̀ láti dúró","Ohne Mikrofon: Videos haben keinen Ton.":"Láìsí máíkírófóònù: fídíò kò ní ohùn.","Kamera nicht erreichbar":"Kámẹ́rà kò sí","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Fún Funkbox ní ààyè sí kámẹ́rà nínú ètò fóònù. Tàbí ya fọ́tò náà pẹ̀lú áàpù kámẹ́rà:","Kamera-App öffnen":"Ṣí áàpù kámẹ́rà","Videos aufnehmen geht auf diesem Gerät nicht.":"Gbígba fídíò sílẹ̀ kò ṣeé ṣe lórí ẹ̀rọ yìí.","Zu kurz – länger gedrückt halten.":"Ó kúrú jù – dì í mú pẹ́ díẹ̀.","Einstellungen":"Ètò","Name ändern":"Yí orúkọ padà","Sprache":"Èdè","Datenschutz":"Ìpamọ́","Lesebestätigungen senden":"Fi ìwé ẹ̀rí kíkà ránṣẹ́","Standort (GPS) aus Fotos entfernen":"Yọ ibi tí o wà (GPS) kúrò nínú fọ́tò","Text in Benachrichtigungen zeigen":"Fi ọ̀rọ̀ hàn nínú ìfitónilétí","Benachrichtigungen erlauben":"Gbà àwọn ìfitónilétí láàyè","Sicherung":"Àfipamọ́","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Pàtàkì lórí iPhone: Safari lè pa dátà rẹ́. Ṣe àfipamọ́ déédéé – fáìlì náà ni a fi ọ̀rọ̀ aṣínà rẹ dì.","Sicherung erstellen":"Ṣe àfipamọ́","Sicherung wiederherstellen":"Mú àfipamọ́ padà","du bist Admin":"ìwọ ni Admin","wird geprüft …":"ó ń ṣàyẹ̀wò …","Statistik (Admin)":"Ìṣirò (Admin)","Neue Leute nur noch über mich":"Àwọn ènìyàn tuntun nípasẹ̀ mi nìkan","Über":"Nípa","Version":"Ẹ̀dà","gemeinfrei (The Unlicense)":"ohun ìní gbogbo ènìyàn (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Ìfipamọ́: ECDH P-256, HKDF-SHA-256, AES-GCM-256. A kún àwọn àpò sí ìwọ̀n tí kò yí padà.","Nach Update suchen":"Wá ìmúdójúìwọ̀n","Alles auf diesem Gerät löschen":"Pa gbogbo nǹkan rẹ́ lórí ẹ̀rọ yìí","erreichbar · Pakete werden nach {0} Tagen gelöscht":"ó wà · a ń pa àwọn àpò rẹ́ lẹ́yìn ọjọ́ {0}","Dein Name":"Orúkọ rẹ","So sehen dich neue Kontakte":"Báyìí ni àwọn olùbásọ̀rọ̀ tuntun ń rí ọ","Zuerst zum Home-Bildschirm hinzufügen.":"Kọ́kọ́ fi kún ojú ìbẹ̀rẹ̀.","Nicht möglich auf diesem Gerät.":"Kò ṣeé ṣe lórí ẹ̀rọ yìí.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"A gbà á láàyè. Àkíyèsí: láìsí push, nígbà tí áàpù bá ṣí sílẹ̀ nìkan.","Nicht erlaubt.":"A kò gbà á láàyè.","Server-Statistik":"Ìṣirò sáfà","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Àpótí ìfiránṣẹ́: {0} (tí ń ṣiṣẹ́ láàárín ọjọ́ 30: {1})","Wartende Pakete: {0} ({1})":"Àpò tí ń dúró: {0} ({1})","Dateien: {0} ({1})":"Fáìlì: {0} ({1})","Frist: {0} Tage · frei: {1}":"Àkókò: ọjọ́ {0} · òfo: {1}","Inhalte sieht auch der Admin nicht.":"Kódà Admin kò rí àkóónú.","Admin-Code":"Koodu Admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Fún ìwọ nìkan. Má ṣe fún ẹnikẹ́ni láé. Pẹ̀lú rẹ̀ ni o ń ṣeto sáfà, o sì ń ṣàkóso ìdarapọ̀.","Neue Leute nur noch über dich?":"Àwọn ènìyàn tuntun nípasẹ̀ rẹ nìkan?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Láti ìsinsìnyí, àwọn tó bá ṣàyẹ̀wò koodu QR <b>rẹ</b> nìkan ló lè darapọ̀. Gbogbo ìjíròrò tó wà ń bá a lọ bí ó ti wà.","Ja, so machen":"Bẹ́ẹ̀ni, ṣe bẹ́ẹ̀","Erledigt: Neue Leute nur noch über dich.":"Ó parí: àwọn ènìyàn tuntun nípasẹ̀ rẹ nìkan.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"A ti ṣàyẹ̀wò. Ẹ̀dà tuntun máa ṣiṣẹ́ nígbà ìbẹ̀rẹ̀ tó kàn.","Alles löschen?":"Pa gbogbo nǹkan rẹ́?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"A ó pa àwọn kọ́kọ́rọ́, olùbásọ̀rọ̀, ìjíròrò àti fọ́tò rẹ́ lórí ẹ̀rọ yìí. Láìsí àfipamọ́ èyí jẹ́ títí láé.","Alles löschen":"Pa gbogbo nǹkan rẹ́","Passwort für die Sicherung":"Ọ̀rọ̀ aṣínà fún àfipamọ́","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Ó kéré tán àmì 8 – láìsí ọ̀rọ̀ aṣínà àfipamọ́ kò wúlò","Zu kurz.":"Ó kúrú jù.","Fotos mitsichern?":"Fi fọ́tò kún un?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Pẹ̀lú fọ́tò àti ìfiránṣẹ́ ohùn fáìlì á tóbi sí i.","Mit Fotos":"Pẹ̀lú fọ́tò","Sicherung wird erstellt …":"Ó ń ṣe àfipamọ́ …","Keine Funkbox-Sicherung.":"Kì í ṣe àfipamọ́ Funkbox.","Passwort der Sicherung":"Ọ̀rọ̀ aṣínà àfipamọ́","Passwort":"Ọ̀rọ̀ aṣínà","Passwort falsch oder Datei beschädigt.":"Ọ̀rọ̀ aṣínà kò tọ̀nà tàbí fáìlì ti bàjẹ́.","Wiederherstellen?":"Mú padà?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Àfipamọ́ máa rọ́pò gbogbo nǹkan lórí ẹ̀rọ yìí.","Ersetzen":"Rọ́pò","Wiederhergestellt.":"A ti mú un padà.","Messenger":"Ìfiránṣẹ́","Sicher schreiben, nur unter euch.":"Kọ̀wé ní ààbò, láàárín ara yín nìkan.","Noch kein Server":"Kò sí sáfà síbẹ̀","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Ìfiránṣẹ́ ń ṣiṣẹ́ nípasẹ̀ sync.php ti áàpù náà. Admin ń ṣeto rẹ̀ ní Admin › Imuṣiṣẹpọ & awọn ẹrọ.","Noch nicht eingerichtet":"A kò tíì ṣeto rẹ̀","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin ń tan ìfiránṣẹ́ ní Admin › Imuṣiṣẹpọ & awọn ẹrọ › Ìfiránṣẹ́. Lẹ́yìn náà ṣe ìmuṣiṣẹpọ̀ lẹ́ẹ̀kan.","Einen Moment …":"Dúró díẹ̀ …","Dein Postfach wird eingerichtet.":"A ń ṣeto àpótí ìfiránṣẹ́ rẹ.","Ich":"Èmi","Das hat nicht geklappt":"Kò ṣiṣẹ́","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Koodu ìdarapọ̀ kò wúlò mọ́. Jọ̀wọ́ kọ́kọ́ ṣe ìmuṣiṣẹpọ̀.","Nochmals versuchen":"Gbìyànjú lẹ́ẹ̀kan sí i","Einladung von {0}":"Ìpè láti ọ̀dọ̀ {0}","Niemand liest mit, auch der Server nicht":"Kò sí ẹni tó ń kà á, kódà sáfà","Nur wer eingeladen ist, kommt rein":"Àwọn tí a pè nìkan ló ń wọlé","Ohne Telefonnummer":"Láìsí nọ́ńbà fóònù","Zuerst auf den Home-Bildschirm":"Kọ́kọ́ sí ojú ìbẹ̀rẹ̀","So bleiben deine Chats sicher auf dem iPhone.":"Báyìí ni ìjíròrò rẹ máa wà ní ààbò lórí iPhone.","Teilen":"Pín","Zum Home-":"Fi kún","Bildschirm":"Ojú Ìbẹ̀rẹ̀","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Tẹ <b>⋯</b> ní ìsàlẹ̀ ọ̀tún, lẹ́yìn náà <b>Pín</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhone àtijọ́: tẹ Pín tààrà (onígun mẹ́rin pẹ̀lú ọfà).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Yan <b>Fi kún Ojú Ìbẹ̀rẹ̀</b> kí o sì tẹ <b>Fi kún un</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Pa Safari dé kí o sì ṣí <b>Funkbox</b> pẹ̀lú àmì tuntun.","Wie heisst du?":"Kí ni orúkọ rẹ?","Diesen Namen sehen deine Kontakte.":"Àwọn olùbásọ̀rọ̀ rẹ ń rí orúkọ yìí.","Vorname":"Orúkọ àkọ́kọ́","Beitreten":"Darapọ̀","Einladung scannen":"Ṣàyẹ̀wò ìpè","Link statt QR-Code":"Ọ̀nà àsopọ̀ dípò koodu QR","Sicherung laden":"Kó àfipamọ́ jọ","Als App installieren":"Fi sórí ẹ̀rọ bí áàpù","Dieser Server ist noch frei":"Sáfà yìí ṣì ṣófo","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Ìwọ ni yóò kọ́kọ́ ṣeto rẹ̀, ìwọ yóò sì di Admin. Ẹ̀ẹ̀kan ṣoṣo ni èyí ṣeé ṣe.","Dein Vorname":"Orúkọ àkọ́kọ́ rẹ","Server einrichten":"Ṣeto sáfà","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Ìfiránṣẹ́ yìí jẹ́ ti David’s APP. Admin ń tàn án níbẹ̀: Admin › Imuṣiṣẹpọ & awọn ẹrọ › Ìfiránṣẹ́. Lẹ́yìn náà a nílò ìpè (koodu QR).","Gib zuerst deinen Namen ein.":"Kọ́kọ́ kọ orúkọ rẹ.","Das ist keine Funkbox-Einladung.":"Èyí kì í ṣe ìpè Funkbox.","Link hier einfügen":"Lẹ ọ̀nà àsopọ̀ síbí","Verbinde …":"Ó ń sopọ̀ …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Ìpè náà kò wúlò mọ́. Béèrè koodu QR tuntun.","Fehler: {0}":"Àṣìṣe: {0}","Richte ein …":"Ó ń ṣeto …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Ó ti pẹ́ jù: tún gbé funkbox.php sókè, lẹ́yìn náà ṣeto rẹ̀ lẹ́sẹ̀kẹsẹ̀.","Dieser Server hat schon einen Admin.":"Sáfà yìí ti ní Admin tẹ́lẹ̀.","Aufnahme läuft":"Ó ń gbà sílẹ̀","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Ibi ìpamọ́ kò sí (lílọ kiri ní ìkọ̀kọ̀?). Funkbox nílò IndexedDB.","Neue Version bereit – App neu öffnen.":"Ẹ̀dà tuntun ti ṣetán – tún ṣí áàpù náà.","Kontakt hinzufügen?":"Fi olùbásọ̀rọ̀ kún un?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Fi <b>{0}</b> kún un nípasẹ̀ ọ̀nà àsopọ̀? Lẹ́yìn náà ẹ fi nọ́ńbà ààbò wéra.","Kein Zugang.":"Kò sí ààyè.","Auf dem Server fehlt das Schreibrecht.":"Sáfà kò ní àṣẹ kíkọ.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Koodu Admin ti kúrú jù (ó kéré tán àmì 20).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Admin ń ṣeto ìfiránṣẹ́ nínú David’s APP (Admin › Imuṣiṣẹpọ & awọn ẹrọ).","Der Server ist voll.":"Sáfà ti kún.","Zu viele neue Postfächer heute.":"Àpótí ìfiránṣẹ́ tuntun ti pọ̀ jù lónìí.","Dieses Postfach gibt es schon.":"Àpótí ìfiránṣẹ́ yìí ti wà tẹ́lẹ̀.","Die Datei ist nicht mehr auf dem Server.":"Fáìlì náà kò sí lórí sáfà mọ́.","Das Paket ist zu gross.":"Àpò náà ti tóbi jù.","Das Postfach ist voll.":"Àpótí ìfiránṣẹ́ ti kún.","Ein Teil ist zu gross für den Server.":"Apá kan ti tóbi jù fún sáfà.","Auf dem Server ist kaum noch Platz.":"Kò fẹ́rẹ̀ẹ́ sí àyè mọ́ lórí sáfà.","Unbekannte Anfrage.":"Ìbéèrè tí a kò mọ̀.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Ṣíṣeto ṣí sílẹ̀ fún ọjọ́ 3 nìkan lẹ́yìn gbígbé sókè: tún gbé funkbox.php sókè.","Neu: Kontakt, QR-Code oder Gruppe":"Tuntun: olùbásọ̀rọ̀, koodu QR tàbí ẹgbẹ́","Senden oder Sprachnotiz":"Fi ránṣẹ́ tàbí ìfiránṣẹ́ ohùn","Suchen":"Wá","Zurück":"Padà","Kamera: Foto oder Video":"Kámẹ́rà: fọ́tò tàbí fídíò","Chat-Menü":"Àkójọ ìjíròrò","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Yan ìjíròrò ní apá òsì.<br>Gbogbo nǹkan ni a fi pamọ́ láti òpin dé òpin."},"ig":{"Text {0}":"Ederede {0}","Heute":"Taa","Gestern":"Ụnyaahụ","Antwort des Servers unlesbar (läuft PHP?)":"Enweghị ike ịgụ azịza sava (PHP na-arụ ọrụ?)","Fehler {0}":"Njehie {0}","Der Server kennt dieses Postfach nicht (mehr).":"Sava amaghị igbe ozi a (ọzọ).","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Enweghị njikọ na sava – ozi na-echere ma ga-aga ozugbo ọ rụkwara ọrụ.","Du":"Gị","Unbekannt":"Amaghị","Gruppe":"Otu","Nicht zustellbar: {0}":"Enweghị ike iziga: {0}","Nachricht gelöscht":"E hichapụrụ ozi","Sprachnotiz":"Ozi olu","{0} Videos":"Vidiyo {0}","Video":"Vidiyo","{0} Fotos":"Foto {0}","Foto":"Foto","{0} Fotos und Videos":"Foto na vidiyo {0}","nicht mehr auf dem Server":"anọghịzi na sava","Laden fehlgeschlagen":"Ibudata dara","Datei":"Faịlụ","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} nyochara koodu QR gị. Tụlee nọmba nchekwa iji jide n'aka.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Ndụmọdụ: igodo {0} agbanweela. Kwado ọzọ!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} gbanyere ozi na-apụ n'anya ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} gbanyụrụ ozi na-apụ n'anya.","{0} Std.":"awa {0}","{0} hat die Gruppe «{1}» erstellt.":"{0} mepụtara otu «{1}».","{0} hat {1} hinzugefügt.":"{0} tinyere {1}.","Du wurdest aus der Gruppe entfernt.":"E wepụrụ gị n'otu ahụ.","{0} hat {1} entfernt.":"{0} wepụrụ {1}.","{0} hat die Gruppe verlassen.":"{0} hapụrụ otu ahụ.","Du hast die Gruppe «{0}» erstellt.":"Ị mepụtara otu «{0}».","Neue Nachricht":"Ozi ọhụrụ","Nichts gefunden für «{0}».":"Ọ dịghị ihe achọtara maka «{0}».","Noch niemand auf Empfang":"Ọ dịbeghị onye nọ n'ikuku","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Zukọọ nwa oge: otu onye gosi koodu QR ya, onye nke ọzọ nyochaa ya. Ọ gwụla.","Meinen QR-Code zeigen":"Gosi koodu QR m","QR-Code scannen":"Nyochaa koodu QR","Team":"Ndị otu ọrụ","Du bist nicht mehr Mitglied":"Ị bụkwaghị onye otu","Verschlüsselt und bestätigt":"Ezoro ezo ma kwadoro","Verschlüsselt, noch nicht bestätigt":"Ezoro ezo, a kwadobeghị","Du hast diese Nachricht gelöscht":"Ị hichapụrụ ozi a","Diese Nachricht wurde gelöscht":"E hichapụrụ ozi a","DATEI":"FAỊLỤ","lädt …":"na-ebudata …","wird gesendet":"na-eziga","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Ozi, foto na ozi olu bụ nke ezoro ezo site na nsọtụ ruo na nsọtụ. Sava na-ahụ naanị data agwakọtara ma hichapụ ya mgbe ụbọchị 140 gachara kacha.","Selbstlöschend: {0}":"Na-apụ n'anya: {0}","Sprachnotiz wird geladen …":"Na-ebudata ozi olu …","Abspielen nicht möglich: {0} (Format {1})":"Enweghị ike ịkpọ: {0} (ụdị {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Ngwaọrụ a enweghị ike idekọ ozi olu.","Kein Zugriff aufs Mikrofon.":"Enweghị ohere maikrofon.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Maikrofon dị njikere – ugbu a pịa ma jide iji dekọọ.","‹ Wischen zum Abbrechen":"‹ Kpụọ iji kagbuo","Abbrechen":"Kagbuo","✔ Fertig – du bist der Admin":"✔ Emechaala – ị bụ Admin","Mein QR-Code":"Koodu QR m","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Ugbu a ị nwere ike ịkpọ ndị mmadụ. Zukọọ, onye nke ọzọ wụnye Funkbox ma nyochaa koodu a.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Onye nke ọzọ pịa <b>Nyochaa òkù</b> (ọhụrụ) na Funkbox ya ma ọ bụ akara nyocha n'elu, ma nyochaa koodu a.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Ị ga-ahụ koodu ahụ mgbe niile n'okpuru <b>+</b> → <b>Koodu QR m</b>.","Als Link schicken":"Ziga dịka njikọ","Schliessen":"Mechie","Link statt QR-Code?":"Njikọ kama koodu QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Mmadụ nwere ike ijide njikọ n'ụzọ ma gbanwee ya. A ga-ama naanị ma unu tụlee <b>nọmba nchekwa</b> emesịa. Inyocha ihu na ihu dị nchebe karịa.","Trotzdem teilen":"Kesaa n'agbanyeghị","Schreib mir sicher über {0}:":"Dee m ozi n'enweghị nsogbu site na {0}:","Link kopiert":"E depụtaghachiri njikọ","Kamera wird gestartet …":"Na-amalite kamera …","Aus einem Bild lesen":"Gụọ site na foto","Einladungslink einfügen":"Mado njikọ òkù","Einladungslink":"Njikọ òkù","Link einfügen":"Mado njikọ","Kein QR-Code im Bild gefunden.":"Ahụghị koodu QR na foto ahụ.","Bild nicht lesbar.":"Enweghị ike ịgụ foto ahụ.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Enweghị ohere kamera. Ị nwekwara ike ịgụ koodu site na foto ma ọ bụ mado njikọ.","Halte den QR-Code in den Rahmen.":"Jide koodu QR n'ime okpokolo.","Das ist kein Funkbox-Code.":"Nke a abụghị koodu Funkbox.","Das ist der Code einer anderen Person.":"Nke a bụ koodu onye ọzọ.","Achtung":"Ndụmọdụ","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Igodo a nyochara <b>adabaghị</b> na nke echekwara. Mmadụ nwere ike ịbanye n'etiti. A kwadoghị.","✔ Bestätigt: Schlüssel stimmt.":"✔ Akwadoro: igodo dabara.","Das ist dein eigener Code.":"Nke a bụ koodu nke gị.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Ị tinyere {0} site na koodu QR. Akwadoro igodo.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Ị tinyere {0} site na njikọ. Tụlee nọmba nchekwa.","{0} aktualisiert":"E melitere {0}","{0} hinzugefügt":"Etinyere {0}","Neu":"Ọhụrụ","Mein QR-Code zeigen":"Gosi koodu QR m","Jemand scannt dich – fertig":"Mmadụ nyochaa gị – ọ gwụla","Kontakt hinzufügen":"Tinye kọntaktị","Neue Gruppe":"Otu ọhụrụ","aus deinen Kontakten":"site na kọntaktị gị","Kontakte":"Kọntaktị","bestätigt":"akwadoro","nicht bestätigt":"akwadoghị","Noch keine Kontakte.":"Ọ dịbeghị kọntaktị.","Alle Kontakte sind schon drin.":"Kọntaktị niile nọ n'ime ya.","Füge zuerst Kontakte hinzu (QR-Code).":"Buru ụzọ tinye kọntaktị (koodu QR).","Mitglieder hinzufügen":"Tinye ndị otu","Name der Gruppe":"Aha otu","Hinzufügen":"Tinye","Gruppe erstellen":"Mepụta otu","Wähle mindestens eine Person.":"Họrọ opekata mpe otu onye.","Du hast {0} hinzugefügt.":"Ị tinyere {0}.","Gib der Gruppe einen Namen.":"Nye otu ahụ aha.","nennt sich «{0}»":"na-akpọ onwe ya «{0}»","Sicherheitsnummer":"Nọmba nchekwa","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Tụlee nọmba ndị a na ekwentị abụọ ahụ – ma ọ bụ nyochaa ibe unu. Ọ bụrụ na ha dabara, ọ dịghị onye na-agụ.","Schlüssel hat sich geändert":"Igodo agbanweela","noch nicht bestätigt":"a kwadobeghị","Code scannen und bestätigen":"Nyochaa koodu ma kwado","Zahlen stimmen überein":"Nọmba dabara","Umbenennen (nur bei dir)":"Gbanwee aha (naanị n'ebe ị nọ)","Selbstlöschende Nachrichten":"Ozi na-apụ n'anya","Kontakt und Chat löschen":"Hichapụ kọntaktị na mkparịta ụka","Server":"Sava","bekannt über eine Gruppe":"a maara site n'otu","Bestätigt":"Akwadoro","Umbenennen":"Gbanwee aha","Name, den nur du siehst":"Aha naanị gị na-ahụ","Kontakt löschen?":"Hichapụ kọntaktị?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"A ga-ehichapụ mkparịta ụka, foto na igodo kọntaktị a na ngwaọrụ a.","Löschen":"Hichapụ","{0} Mitglieder":"Ndị otu {0}","Mitglieder":"Ndị otu","nicht selbst bestätigt":"ị kwadoghị onwe gị","Gruppe umbenennen":"Gbanwee aha otu","Gruppe löschen":"Hichapụ otu","Gruppe verlassen":"Hapụ otu","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Ndị otu ị nyochaghị n'onwe gị, ị maara ha site na Admin otu ahụ. Maka nchekwa zuru oke: tụlee nọmba nchekwa (pịa onye otu ahụ).","Entfernen?":"Wepụ?","{0} aus der Gruppe entfernen?":"Wepụ {0} n'otu ahụ?","Entfernen":"Wepụ","Du hast {0} entfernt.":"Ị wepụrụ {0}.","Name":"Aha","Gruppe verlassen?":"Hapụ otu?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Mgbe nke ahụ gasịrị, ị gaghị enwetakwa ozi otu a.","Verlassen":"Hapụ","Du hast die Gruppe verlassen.":"Ị hapụrụ otu ahụ.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Ozi ọhụrụ na mkparịta ụka a na-apụ n'anya mgbe oge a họọrọ gachara – n'ebe onye ọ bụla nọ.","Speichern":"Chekwaa","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Ị gbanyere ozi na-apụ n'anya ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Ị gbanyụrụ ozi na-apụ n'anya.","Gruppen-Info":"Ozi gbasara otu","Kontakt-Info und Sicherheitsnummer":"Ozi kọntaktị na nọmba nchekwa","Nicht mehr anheften":"Wepu mkpọchi","Chat anheften":"Kpọchie mkparịta ụka n'elu","Chat leeren":"Hichaa mkparịta ụka","Chat leeren?":"Hichaa mkparịta ụka?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"A ga-ehichapụ ozi na foto niile nke mkparịta ụka a na ngwaọrụ a.","Leeren":"Hichaa","Antworten":"Zaa","Kopieren":"Depụtaghachi","Speichern / Teilen":"Chekwaa / kesaa","Info":"Ozi","Für mich löschen":"Hichapụ maka m","Für alle löschen":"Hichapụ maka onye ọ bụla","Kopiert":"E depụtaghachiri","Nachricht":"Ozi","Gesendet: {0}":"Ezigara: {0}","Zugestellt: {0} von {1}":"Eruola: {0} n'ime {1}","Gelesen: {0} von {1}":"Agụọla: {0} n'ime {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Agụọla» na-apụta naanị ma onye nke ọzọ gbanye akwụkwọ nnata ọgụgụ.","Für alle löschen?":"Hichapụ maka onye ọ bụla?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"A ga-eji «ehichapụrụ» dochie ozi ahụ n'ebe onye ọ bụla nọ. Onye hụburu ya, hụrụ ya.","sprachnotiz":"ozi-olu","Noch nicht geladen.":"Ebudatabeghị.","{0} von {1}":"{0} n'ime {1}","Speichern oder teilen":"Chekwaa ma ọ bụ kesaa","Wird geladen …":"Na-ebudata …","Anhängen":"Tinye","Galerie":"Gallery","Kamera":"Kamera","Dokument":"Akwụkwọ","Fotos und Videos gehen in Originalgrösse raus.":"Foto na vidiyo na-aga n'ogo mbụ ha.","Verwerfen":"Tụfuo","An {0}":"Gaa {0}","Bildtext hinzufügen":"Tinye nkọwa","Senden":"Ziga","Foto in Originalgrösse":"Foto n'ogo mbụ","Licht":"Ìhè","Aus der Galerie":"Site na gallery","Auslöser":"Bọtịnụ ise foto","Kamera wechseln":"Gbanwee kamera","Tippen für ein Foto, halten für ein Video":"Pịa maka foto, jide maka vidiyo","Tippen zum Starten, nochmals tippen zum Stoppen":"Pịa iji malite, pịa ọzọ iji kwụsị","Ohne Mikrofon: Videos haben keinen Ton.":"Na-enweghị maikrofon: vidiyo enweghị ụda.","Kamera nicht erreichbar":"Kamera adịghị","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Kwe ka Funkbox nweta kamera na ntọala ekwentị. Ma ọ bụ see foto ahụ na ngwa kamera:","Kamera-App öffnen":"Mepee ngwa kamera","Videos aufnehmen geht auf diesem Gerät nicht.":"Ndekọ vidiyo agaghị ekwe omume na ngwaọrụ a.","Zu kurz – länger gedrückt halten.":"O dị mkpụmkpụ – jide ogologo oge.","Einstellungen":"Ntọala","Name ändern":"Gbanwee aha","Sprache":"Asụsụ","Datenschutz":"Nzuzo","Lesebestätigungen senden":"Ziga akwụkwọ nnata ọgụgụ","Standort (GPS) aus Fotos entfernen":"Wepụ ọnọdụ (GPS) na foto","Text in Benachrichtigungen zeigen":"Gosi ederede na ọkwa","Benachrichtigungen erlauben":"Kwe ka ọkwa","Sicherung":"Ndabere","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Dị mkpa na iPhone: Safari nwere ike ihichapụ data. Mee ndabere mgbe niile – ezoro faịlụ ahụ ezo site na okwuntughe gị.","Sicherung erstellen":"Mepụta ndabere","Sicherung wiederherstellen":"Weghachi ndabere","du bist Admin":"ị bụ Admin","wird geprüft …":"na-enyocha …","Statistik (Admin)":"Ọnụ ọgụgụ (Admin)","Neue Leute nur noch über mich":"Ndị ọhụrụ naanị site n'aka m","Über":"Maka","Version":"Ụdị","gemeinfrei (The Unlicense)":"ihe nke ọha (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Nzuzo: ECDH P-256, HKDF-SHA-256, AES-GCM-256. A na-ejupụta ngwugwu ruo n'ogo a kapịrị ọnụ.","Nach Update suchen":"Chọọ mmelite","Alles auf diesem Gerät löschen":"Hichapụ ihe niile na ngwaọrụ a","erreichbar · Pakete werden nach {0} Tagen gelöscht":"dị · a na-ehichapụ ngwugwu mgbe ụbọchị {0} gachara","Dein Name":"Aha gị","So sehen dich neue Kontakte":"Otu a ka kọntaktị ọhụrụ si ahụ gị","Zuerst zum Home-Bildschirm hinzufügen.":"Buru ụzọ tinye na ihuenyo mbụ.","Nicht möglich auf diesem Gerät.":"Agaghị ekwe omume na ngwaọrụ a.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Ekwere. Mara: na-enweghị push, naanị mgbe ngwa ahụ ghe oghe.","Nicht erlaubt.":"Ekweghị.","Server-Statistik":"Ọnụ ọgụgụ sava","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Igbe ozi: {0} (na-arụ ọrụ n'ụbọchị 30: {1})","Wartende Pakete: {0} ({1})":"Ngwugwu na-echere: {0} ({1})","Dateien: {0} ({1})":"Faịlụ: {0} ({1})","Frist: {0} Tage · frei: {1}":"Oge: ụbọchị {0} · efu: {1}","Inhalte sieht auch der Admin nicht.":"Ọbụna Admin anaghị ahụ ihe dị n'ime ya.","Admin-Code":"Koodu Admin","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Naanị maka gị. Enyela ya onye ọ bụla. Ọ bụ ya ka i ji edozi sava ma jikwaa isonye.","Neue Leute nur noch über dich?":"Ndị ọhụrụ naanị site n'aka gị?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Site ugbu a, naanị ndị nyochara koodu QR <b>gị</b> nwere ike isonye. Mkparịta ụka niile dị adị na-aga n'ihu dịka ọ dị.","Ja, so machen":"Ee, mee ya","Erledigt: Neue Leute nur noch über dich.":"Emechaala: ndị ọhụrụ naanị site n'aka gị.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Enyochara. Ụdị ọhụrụ ga-amalite ọrụ na mmalite ọzọ.","Alles löschen?":"Hichapụ ihe niile?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"A ga-ehichapụ igodo, kọntaktị, mkparịta ụka na foto na ngwaọrụ a. Na-enweghị ndabere nke a bụ ruo mgbe ebighị ebi.","Alles löschen":"Hichapụ ihe niile","Passwort für die Sicherung":"Okwuntughe maka ndabere","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Opekata mpe mkpụrụedemede 8 – na-enweghị okwuntughe ndabere abaghị uru","Zu kurz.":"O dị mkpụmkpụ.","Fotos mitsichern?":"Tinye foto?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Na foto na ozi olu faịlụ ahụ na-ebuwanye ibu.","Mit Fotos":"Na foto","Sicherung wird erstellt …":"Na-emepụta ndabere …","Keine Funkbox-Sicherung.":"Abụghị ndabere Funkbox.","Passwort der Sicherung":"Okwuntughe ndabere","Passwort":"Okwuntughe","Passwort falsch oder Datei beschädigt.":"Okwuntughe ezighi ezi ma ọ bụ faịlụ mebiri emebi.","Wiederherstellen?":"Weghachi?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Ndabere ga-edochi ihe niile dị na ngwaọrụ a.","Ersetzen":"Dochie","Wiederhergestellt.":"Eweghachiri.","Messenger":"Ozi","Sicher schreiben, nur unter euch.":"Dee n'enweghị nsogbu, naanị n'etiti unu.","Noch kein Server":"Ọ dịbeghị sava","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Ozi na-arụ ọrụ site na sync.php nke ngwa ahụ. Admin na-edozi ya na Admin › Nhazi ọnụ na ngwaọrụ.","Noch nicht eingerichtet":"E dozibeghị ya","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin na-agbanye ozi na Admin › Nhazi ọnụ na ngwaọrụ › Ozi. Mgbe ahụ mee nhazi ọnụ otu ugboro.","Einen Moment …":"Nwa oge …","Dein Postfach wird eingerichtet.":"A na-edozi igbe ozi gị.","Ich":"Mụ","Das hat nicht geklappt":"O meghị","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Koodu isonye adịkwaghị irè. Biko buru ụzọ mee nhazi ọnụ.","Nochmals versuchen":"Nwaa ọzọ","Einladung von {0}":"Òkù sitere n'aka {0}","Niemand liest mit, auch der Server nicht":"Ọ dịghị onye na-agụ, ọbụna sava","Nur wer eingeladen ist, kommt rein":"Naanị ndị a kpọrọ na-abanye","Ohne Telefonnummer":"Na-enweghị nọmba ekwentị","Zuerst auf den Home-Bildschirm":"Nke mbụ gaa n'ihuenyo mbụ","So bleiben deine Chats sicher auf dem iPhone.":"Otu a mkparịta ụka gị ga-anọ n'enweghị nsogbu na iPhone.","Teilen":"Kesaa","Zum Home-":"Tinye na","Bildschirm":"Ihuenyo Mbụ","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Pịa <b>⋯</b> n'okpuru aka nri, mgbe ahụ <b>Kesaa</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhone ochie: pịa Kesaa ozugbo (square nwere akụ).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Họrọ <b>Tinye na Ihuenyo Mbụ</b> ma pịa <b>Tinye</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Mechie Safari ma mepee <b>Funkbox</b> site na akara ọhụrụ ahụ.","Wie heisst du?":"Kedu aha gị?","Diesen Namen sehen deine Kontakte.":"Kọntaktị gị na-ahụ aha a.","Vorname":"Aha mbụ","Beitreten":"Sonye","Einladung scannen":"Nyochaa òkù","Link statt QR-Code":"Njikọ kama koodu QR","Sicherung laden":"Budata ndabere","Als App installieren":"Wụnye dịka ngwa","Dieser Server ist noch frei":"Sava a ka tọgbọ chakoo","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Ị bụ onye mbụ ga-edozi ya ma bụrụ Admin. Nke a na-eme naanị otu ugboro.","Dein Vorname":"Aha mbụ gị","Server einrichten":"Dozie sava","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Ozi a bụ akụkụ nke David’s APP. Admin na-agbanye ya n'ebe ahụ: Admin › Nhazi ọnụ na ngwaọrụ › Ozi. Mgbe ahụ ị chọrọ òkù (koodu QR).","Gib zuerst deinen Namen ein.":"Buru ụzọ dee aha gị.","Das ist keine Funkbox-Einladung.":"Nke a abụghị òkù Funkbox.","Link hier einfügen":"Mado njikọ ebe a","Verbinde …":"Na-ejikọ …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Òkù ahụ adịkwaghị irè. Rịọ maka koodu QR ọhụrụ.","Fehler: {0}":"Njehie: {0}","Richte ein …":"Na-edozi …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Oge agafeela: bulite funkbox.php ọzọ, mgbe ahụ dozie ya ozugbo.","Dieser Server hat schon einen Admin.":"Sava a nweelarị Admin.","Aufnahme läuft":"Na-edekọ","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Nchekwa adịghị (nchọgharị nzuzo?). Funkbox chọrọ IndexedDB.","Neue Version bereit – App neu öffnen.":"Ụdị ọhụrụ dị njikere – mepee ngwa ahụ ọzọ.","Kontakt hinzufügen?":"Tinye kọntaktị?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Tinye <b>{0}</b> site na njikọ? Mgbe ahụ tụlee nọmba nchekwa.","Kein Zugang.":"Enweghị ohere.","Auf dem Server fehlt das Schreibrecht.":"Sava enweghị ikike ide ihe.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Koodu Admin dị mkpụmkpụ (opekata mpe mkpụrụedemede 20).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Admin na-edozi ozi na David’s APP (Admin › Nhazi ọnụ na ngwaọrụ).","Der Server ist voll.":"Sava ejupụtala.","Zu viele neue Postfächer heute.":"Igbe ozi ọhụrụ dị ukwuu taa.","Dieses Postfach gibt es schon.":"Igbe ozi a adịlarị.","Die Datei ist nicht mehr auf dem Server.":"Faịlụ ahụ anọghịzi na sava.","Das Paket ist zu gross.":"Ngwugwu ahụ buru oke ibu.","Das Postfach ist voll.":"Igbe ozi ejupụtala.","Ein Teil ist zu gross für den Server.":"Otu akụkụ buru oke ibu maka sava.","Auf dem Server ist kaum noch Platz.":"Ọ fọrọ nke nta ka ohere ghara ịdị na sava.","Unbekannte Anfrage.":"Arịrịọ amaghị.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Ndozi na-emeghe naanị ụbọchị 3 mgbe ebulitere: bulite funkbox.php ọzọ.","Neu: Kontakt, QR-Code oder Gruppe":"Ọhụrụ: kọntaktị, koodu QR ma ọ bụ otu","Senden oder Sprachnotiz":"Ziga ma ọ bụ ozi olu","Suchen":"Chọọ","Zurück":"Laghachi","Kamera: Foto oder Video":"Kamera: foto ma ọ bụ vidiyo","Chat-Menü":"Menu mkparịta ụka","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Họrọ mkparịta ụka n'aka ekpe.<br>Ezoro ihe niile ezo site na nsọtụ ruo na nsọtụ."},"pl":{"Text {0}":"Tekst {0}","Heute":"Dziś","Gestern":"Wczoraj","Antwort des Servers unlesbar (läuft PHP?)":"Nieczytelna odpowiedź serwera (czy działa PHP?)","Fehler {0}":"Błąd {0}","Der Server kennt dieses Postfach nicht (mehr).":"Serwer nie zna (już) tej skrzynki.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Brak połączenia z serwerem – wiadomości czekają i wyjdą, gdy tylko znów się uda.","Du":"Ty","Unbekannt":"Nieznany","Gruppe":"Grupa","Nicht zustellbar: {0}":"Nie można doręczyć: {0}","Nachricht gelöscht":"Wiadomość usunięta","Sprachnotiz":"Notatka głosowa","{0} Videos":"{0} filmów","Video":"Film","{0} Fotos":"{0} zdjęć","Foto":"Zdjęcie","{0} Fotos und Videos":"{0} zdjęć i filmów","nicht mehr auf dem Server":"już nie ma na serwerze","Laden fehlgeschlagen":"Ładowanie nie powiodło się","Datei":"Plik","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} zeskanował(a) twój kod QR. Porównajcie numer bezpieczeństwa, aby mieć pewność.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Uwaga: klucz osoby {0} się zmienił. Potwierdź ponownie!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} włączył(a) znikające wiadomości ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} wyłączył(a) znikające wiadomości.","{0} Std.":"{0} godz.","{0} hat die Gruppe «{1}» erstellt.":"{0} utworzył(a) grupę «{1}».","{0} hat {1} hinzugefügt.":"{0} dodał(a) {1}.","Du wurdest aus der Gruppe entfernt.":"Usunięto cię z grupy.","{0} hat {1} entfernt.":"{0} usunął(-ęła) {1}.","{0} hat die Gruppe verlassen.":"{0} opuścił(a) grupę.","Du hast die Gruppe «{0}» erstellt.":"Utworzyłeś(-aś) grupę «{0}».","Neue Nachricht":"Nowa wiadomość","Nichts gefunden für «{0}».":"Nic nie znaleziono dla «{0}».","Noch niemand auf Empfang":"Jeszcze nikogo na odbiorze","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Spotkajcie się na chwilę: jedna osoba pokazuje swój kod QR, druga go skanuje. Gotowe.","Meinen QR-Code zeigen":"Pokaż mój kod QR","QR-Code scannen":"Skanuj kod QR","Team":"Zespół","Du bist nicht mehr Mitglied":"Nie jesteś już członkiem","Verschlüsselt und bestätigt":"Zaszyfrowane i potwierdzone","Verschlüsselt, noch nicht bestätigt":"Zaszyfrowane, jeszcze niepotwierdzone","Du hast diese Nachricht gelöscht":"Usunąłeś(-ęłaś) tę wiadomość","Diese Nachricht wurde gelöscht":"Ta wiadomość została usunięta","DATEI":"PLIK","lädt …":"ładowanie …","wird gesendet":"wysyłanie","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"Wiadomości, zdjęcia i notatki głosowe są szyfrowane end-to-end. Serwer widzi tylko nieczytelne dane i usuwa je najpóźniej po 140 dniach.","Selbstlöschend: {0}":"Znikające: {0}","Sprachnotiz wird geladen …":"Ładowanie notatki głosowej …","Abspielen nicht möglich: {0} (Format {1})":"Odtworzenie niemożliwe: {0} (format {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"To urządzenie nie może nagrywać notatek głosowych.","Kein Zugriff aufs Mikrofon.":"Brak dostępu do mikrofonu.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Mikrofon gotowy – teraz przytrzymaj, aby nagrać.","‹ Wischen zum Abbrechen":"‹ Przesuń, aby anulować","Abbrechen":"Anuluj","✔ Fertig – du bist der Admin":"✔ Gotowe – jesteś adminem","Mein QR-Code":"Mój kod QR","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Teraz możesz zapraszać ludzi. Spotykacie się, druga osoba instaluje Funkbox i skanuje ten kod.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"Druga osoba dotyka w swoim Funkbox <b>Skanuj zaproszenie</b> (nowa) lub u góry symbolu skanowania i skanuje ten kod.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Kod znajdziesz zawsze w <b>+</b> → <b>Mój kod QR</b>.","Als Link schicken":"Wyślij jako link","Schliessen":"Zamknij","Link statt QR-Code?":"Link zamiast kodu QR?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Link może ktoś po drodze przechwycić i podmienić. Zauważy się to dopiero, gdy później porównacie <b>numer bezpieczeństwa</b>. Osobiste skanowanie jest bezpieczniejsze.","Trotzdem teilen":"Mimo to udostępnij","Schreib mir sicher über {0}:":"Napisz do mnie bezpiecznie przez {0}:","Link kopiert":"Link skopiowany","Kamera wird gestartet …":"Uruchamianie aparatu …","Aus einem Bild lesen":"Odczytaj z obrazu","Einladungslink einfügen":"Wklej link z zaproszeniem","Einladungslink":"Link z zaproszeniem","Link einfügen":"Wklej link","Kein QR-Code im Bild gefunden.":"Nie znaleziono kodu QR na obrazie.","Bild nicht lesbar.":"Obraz nieczytelny.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Brak dostępu do aparatu. Możesz też odczytać kod z obrazu lub wkleić link.","Halte den QR-Code in den Rahmen.":"Umieść kod QR w ramce.","Das ist kein Funkbox-Code.":"To nie jest kod Funkbox.","Das ist der Code einer anderen Person.":"To kod innej osoby.","Achtung":"Uwaga","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Zeskanowany klucz <b>nie</b> pasuje do zapisanego. Ktoś mógł się wtrącić. Niepotwierdzone.","✔ Bestätigt: Schlüssel stimmt.":"✔ Potwierdzono: klucz się zgadza.","Das ist dein eigener Code.":"To twój własny kod.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Dodałeś(-aś) {0} przez kod QR. Klucz jest potwierdzony.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Dodałeś(-aś) {0} przez link. Porównajcie numer bezpieczeństwa.","{0} aktualisiert":"Zaktualizowano {0}","{0} hinzugefügt":"Dodano {0}","Neu":"Nowe","Mein QR-Code zeigen":"Pokaż mój kod QR","Jemand scannt dich – fertig":"Ktoś cię skanuje – gotowe","Kontakt hinzufügen":"Dodaj kontakt","Neue Gruppe":"Nowa grupa","aus deinen Kontakten":"z twoich kontaktów","Kontakte":"Kontakty","bestätigt":"potwierdzony","nicht bestätigt":"niepotwierdzony","Noch keine Kontakte.":"Jeszcze brak kontaktów.","Alle Kontakte sind schon drin.":"Wszystkie kontakty już są w środku.","Füge zuerst Kontakte hinzu (QR-Code).":"Najpierw dodaj kontakty (kod QR).","Mitglieder hinzufügen":"Dodaj członków","Name der Gruppe":"Nazwa grupy","Hinzufügen":"Dodaj","Gruppe erstellen":"Utwórz grupę","Wähle mindestens eine Person.":"Wybierz co najmniej jedną osobę.","Du hast {0} hinzugefügt.":"Dodałeś(-aś) {0}.","Gib der Gruppe einen Namen.":"Nadaj grupie nazwę.","nennt sich «{0}»":"nazywa się «{0}»","Sicherheitsnummer":"Numer bezpieczeństwa","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Porównajcie te liczby na obu telefonach – albo zeskanujcie się nawzajem. Jeśli się zgadzają, nikt nie czyta.","Schlüssel hat sich geändert":"Klucz się zmienił","noch nicht bestätigt":"jeszcze niepotwierdzony","Code scannen und bestätigen":"Skanuj kod i potwierdź","Zahlen stimmen überein":"Liczby się zgadzają","Umbenennen (nur bei dir)":"Zmień nazwę (tylko u ciebie)","Selbstlöschende Nachrichten":"Znikające wiadomości","Kontakt und Chat löschen":"Usuń kontakt i czat","Server":"Serwer","bekannt über eine Gruppe":"znany przez grupę","Bestätigt":"Potwierdzony","Umbenennen":"Zmień nazwę","Name, den nur du siehst":"Nazwa widoczna tylko dla ciebie","Kontakt löschen?":"Usunąć kontakt?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Czat, zdjęcia i klucz tego kontaktu zostaną usunięte na tym urządzeniu.","Löschen":"Usuń","{0} Mitglieder":"{0} członków","Mitglieder":"Członkowie","nicht selbst bestätigt":"niepotwierdzony przez ciebie","Gruppe umbenennen":"Zmień nazwę grupy","Gruppe löschen":"Usuń grupę","Gruppe verlassen":"Opuść grupę","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Członków, których sam(a) nie zeskanowałeś(-aś), znasz przez admina grupy. Dla pełnego bezpieczeństwa: porównaj numer bezpieczeństwa (dotknij członka).","Entfernen?":"Usunąć?","{0} aus der Gruppe entfernen?":"Usunąć {0} z grupy?","Entfernen":"Usuń","Du hast {0} entfernt.":"Usunąłeś(-ęłaś) {0}.","Name":"Nazwa","Gruppe verlassen?":"Opuścić grupę?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Potem nie dostaniesz już wiadomości z tej grupy.","Verlassen":"Opuść","Du hast die Gruppe verlassen.":"Opuściłeś(-aś) grupę.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Nowe wiadomości w tym czacie znikają po wybranym czasie – u wszystkich.","Speichern":"Zapisz","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Włączyłeś(-aś) znikające wiadomości ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Wyłączyłeś(-aś) znikające wiadomości.","Gruppen-Info":"Info o grupie","Kontakt-Info und Sicherheitsnummer":"Info o kontakcie i numer bezpieczeństwa","Nicht mehr anheften":"Odepnij","Chat anheften":"Przypnij czat","Chat leeren":"Wyczyść czat","Chat leeren?":"Wyczyścić czat?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Wszystkie wiadomości i zdjęcia tego czatu zostaną usunięte na tym urządzeniu.","Leeren":"Wyczyść","Antworten":"Odpowiedz","Kopieren":"Kopiuj","Speichern / Teilen":"Zapisz / udostępnij","Info":"Info","Für mich löschen":"Usuń u mnie","Für alle löschen":"Usuń u wszystkich","Kopiert":"Skopiowano","Nachricht":"Wiadomość","Gesendet: {0}":"Wysłano: {0}","Zugestellt: {0} von {1}":"Doręczono: {0} z {1}","Gelesen: {0} von {1}":"Przeczytano: {0} z {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«Przeczytano» pojawia się tylko, gdy druga strona ma włączone potwierdzenia odczytu.","Für alle löschen?":"Usunąć u wszystkich?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Wiadomość zostanie u wszystkich zastąpiona przez «usunięta». Kto już ją widział, ten widział.","sprachnotiz":"notatka-glosowa","Noch nicht geladen.":"Jeszcze nie załadowano.","{0} von {1}":"{0} z {1}","Speichern oder teilen":"Zapisz lub udostępnij","Wird geladen …":"Ładowanie …","Anhängen":"Załącz","Galerie":"Galeria","Kamera":"Aparat","Dokument":"Dokument","Fotos und Videos gehen in Originalgrösse raus.":"Zdjęcia i filmy wychodzą w oryginalnym rozmiarze.","Verwerfen":"Odrzuć","An {0}":"Do {0}","Bildtext hinzufügen":"Dodaj podpis","Senden":"Wyślij","Foto in Originalgrösse":"Zdjęcie w oryginalnym rozmiarze","Licht":"Światło","Aus der Galerie":"Z galerii","Auslöser":"Spust","Kamera wechseln":"Zmień aparat","Tippen für ein Foto, halten für ein Video":"Dotknij, aby zrobić zdjęcie, przytrzymaj, aby nagrać film","Tippen zum Starten, nochmals tippen zum Stoppen":"Dotknij, aby zacząć, dotknij ponownie, aby zatrzymać","Ohne Mikrofon: Videos haben keinen Ton.":"Bez mikrofonu: filmy nie mają dźwięku.","Kamera nicht erreichbar":"Aparat niedostępny","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Zezwól Funkbox na dostęp do aparatu w ustawieniach telefonu. Albo zrób zdjęcie aplikacją aparatu:","Kamera-App öffnen":"Otwórz aplikację aparatu","Videos aufnehmen geht auf diesem Gerät nicht.":"Nagrywanie filmów nie działa na tym urządzeniu.","Zu kurz – länger gedrückt halten.":"Za krótko – przytrzymaj dłużej.","Einstellungen":"Ustawienia","Name ändern":"Zmień imię","Sprache":"Język","Datenschutz":"Prywatność","Lesebestätigungen senden":"Wysyłaj potwierdzenia odczytu","Standort (GPS) aus Fotos entfernen":"Usuwaj lokalizację (GPS) ze zdjęć","Text in Benachrichtigungen zeigen":"Pokazuj tekst w powiadomieniach","Benachrichtigungen erlauben":"Zezwól na powiadomienia","Sicherung":"Kopia zapasowa","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Ważne na iPhonie: Safari może usuwać dane. Twórz regularnie kopię – plik jest zaszyfrowany twoim hasłem.","Sicherung erstellen":"Utwórz kopię zapasową","Sicherung wiederherstellen":"Przywróć kopię zapasową","du bist Admin":"jesteś adminem","wird geprüft …":"sprawdzanie …","Statistik (Admin)":"Statystyka (admin)","Neue Leute nur noch über mich":"Nowe osoby tylko przeze mnie","Über":"O aplikacji","Version":"Wersja","gemeinfrei (The Unlicense)":"domena publiczna (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Szyfrowanie: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Paczki uzupełniane do stałych rozmiarów.","Nach Update suchen":"Szukaj aktualizacji","Alles auf diesem Gerät löschen":"Usuń wszystko na tym urządzeniu","erreichbar · Pakete werden nach {0} Tagen gelöscht":"osiągalny · paczki są usuwane po {0} dniach","Dein Name":"Twoje imię","So sehen dich neue Kontakte":"Tak widzą cię nowe kontakty","Zuerst zum Home-Bildschirm hinzufügen.":"Najpierw dodaj do ekranu początkowego.","Nicht möglich auf diesem Gerät.":"Niemożliwe na tym urządzeniu.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Dozwolone. Uwaga: bez push tylko, dopóki aplikacja jest otwarta.","Nicht erlaubt.":"Niedozwolone.","Server-Statistik":"Statystyka serwera","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Skrzynki: {0} (aktywne w 30 dniach: {1})","Wartende Pakete: {0} ({1})":"Oczekujące paczki: {0} ({1})","Dateien: {0} ({1})":"Pliki: {0} ({1})","Frist: {0} Tage · frei: {1}":"Termin: {0} dni · wolne: {1}","Inhalte sieht auch der Admin nicht.":"Treści nie widzi nawet admin.","Admin-Code":"Kod admina","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Tylko dla ciebie. Nigdy nie przekazuj. Nim konfigurujesz serwer i zarządzasz dołączaniem.","Neue Leute nur noch über dich?":"Nowe osoby tylko przez ciebie?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Od teraz mogą dołączać tylko osoby, które zeskanują <b>twój</b> kod QR. Wszystkie istniejące czaty działają normalnie dalej.","Ja, so machen":"Tak, zrób tak","Erledigt: Neue Leute nur noch über dich.":"Gotowe: nowe osoby tylko przez ciebie.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Sprawdzono. Nowa wersja będzie aktywna przy następnym starcie.","Alles löschen?":"Usunąć wszystko?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Klucze, kontakty, czaty i zdjęcia na tym urządzeniu zostaną usunięte. Bez kopii zapasowej jest to ostateczne.","Alles löschen":"Usuń wszystko","Passwort für die Sicherung":"Hasło do kopii zapasowej","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Co najmniej 8 znaków – bez hasła kopia jest bezwartościowa","Zu kurz.":"Za krótkie.","Fotos mitsichern?":"Dołączyć zdjęcia do kopii?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Ze zdjęciami i notatkami głosowymi plik będzie większy.","Mit Fotos":"Ze zdjęciami","Sicherung wird erstellt …":"Tworzenie kopii zapasowej …","Keine Funkbox-Sicherung.":"To nie jest kopia zapasowa Funkbox.","Passwort der Sicherung":"Hasło kopii zapasowej","Passwort":"Hasło","Passwort falsch oder Datei beschädigt.":"Błędne hasło lub uszkodzony plik.","Wiederherstellen?":"Przywrócić?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Wszystko na tym urządzeniu zostanie zastąpione kopią zapasową.","Ersetzen":"Zastąp","Wiederhergestellt.":"Przywrócono.","Messenger":"Komunikator","Sicher schreiben, nur unter euch.":"Bezpieczne pisanie, tylko między wami.","Noch kein Server":"Jeszcze brak serwera","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Komunikator działa przez sync.php aplikacji. Admin konfiguruje ją w Admin › Synchronizacja i urządzenia.","Noch nicht eingerichtet":"Jeszcze nieskonfigurowany","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Admin włącza komunikator w Admin › Synchronizacja i urządzenia › Komunikator. Potem raz zsynchronizuj.","Einen Moment …":"Chwileczkę …","Dein Postfach wird eingerichtet.":"Twoja skrzynka jest konfigurowana.","Ich":"Ja","Das hat nicht geklappt":"To się nie udało","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Kod dołączenia jest już nieważny. Najpierw zsynchronizuj.","Nochmals versuchen":"Spróbuj ponownie","Einladung von {0}":"Zaproszenie od {0}","Niemand liest mit, auch der Server nicht":"Nikt nie czyta, nawet serwer","Nur wer eingeladen ist, kommt rein":"Wejdzie tylko zaproszony","Ohne Telefonnummer":"Bez numeru telefonu","Zuerst auf den Home-Bildschirm":"Najpierw na ekran początkowy","So bleiben deine Chats sicher auf dem iPhone.":"Tak twoje czaty pozostaną bezpieczne na iPhonie.","Teilen":"Udostępnij","Zum Home-":"Do ekranu","Bildschirm":"początkowego","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"Dotknij u dołu po prawej <b>⋯</b>, potem <b>Udostępnij</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Starsze iPhone’y: od razu Udostępnij (kwadrat ze strzałką).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Wybierz <b>Do ekranu początkowego</b> i dotknij <b>Dodaj</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Zamknij Safari i otwórz <b>Funkbox</b> nowym symbolem.","Wie heisst du?":"Jak masz na imię?","Diesen Namen sehen deine Kontakte.":"To imię widzą twoje kontakty.","Vorname":"Imię","Beitreten":"Dołącz","Einladung scannen":"Skanuj zaproszenie","Link statt QR-Code":"Link zamiast kodu QR","Sicherung laden":"Wczytaj kopię zapasową","Als App installieren":"Zainstaluj jako aplikację","Dieser Server ist noch frei":"Ten serwer jest jeszcze wolny","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Konfigurujesz go jako pierwszy(-a) i zostajesz adminem. Można to zrobić tylko jeden raz.","Dein Vorname":"Twoje imię","Server einrichten":"Skonfiguruj serwer","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Ten komunikator należy do David’s APP. Admin włącza go tam: Admin › Synchronizacja i urządzenia › Komunikator. Potem potrzebne jest zaproszenie (kod QR).","Gib zuerst deinen Namen ein.":"Najpierw wpisz swoje imię.","Das ist keine Funkbox-Einladung.":"To nie jest zaproszenie Funkbox.","Link hier einfügen":"Wklej tutaj link","Verbinde …":"Łączenie …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Zaproszenie jest już nieważne. Poproś o nowy kod QR.","Fehler: {0}":"Błąd: {0}","Richte ein …":"Konfigurowanie …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Za późno: prześlij ponownie funkbox.php, potem od razu skonfiguruj.","Dieser Server hat schon einen Admin.":"Ten serwer ma już admina.","Aufnahme läuft":"Trwa nagrywanie","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Pamięć niedostępna (przeglądanie prywatne?). Funkbox potrzebuje IndexedDB.","Neue Version bereit – App neu öffnen.":"Nowa wersja gotowa – otwórz aplikację ponownie.","Kontakt hinzufügen?":"Dodać kontakt?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Dodać <b>{0}</b> przez link? Potem porównajcie numer bezpieczeństwa.","Kein Zugang.":"Brak dostępu.","Auf dem Server fehlt das Schreibrecht.":"Na serwerze brakuje prawa zapisu.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Kod admina jest za krótki (co najmniej 20 znaków).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Komunikator konfiguruje admin w David’s APP (Admin › Synchronizacja i urządzenia).","Der Server ist voll.":"Serwer jest pełny.","Zu viele neue Postfächer heute.":"Za dużo nowych skrzynek dzisiaj.","Dieses Postfach gibt es schon.":"Ta skrzynka już istnieje.","Die Datei ist nicht mehr auf dem Server.":"Pliku nie ma już na serwerze.","Das Paket ist zu gross.":"Paczka jest za duża.","Das Postfach ist voll.":"Skrzynka jest pełna.","Ein Teil ist zu gross für den Server.":"Część jest za duża dla serwera.","Auf dem Server ist kaum noch Platz.":"Na serwerze prawie nie ma miejsca.","Unbekannte Anfrage.":"Nieznane żądanie.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Konfiguracja jest otwarta tylko 3 dni po przesłaniu: prześlij ponownie funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Nowe: kontakt, kod QR lub grupa","Senden oder Sprachnotiz":"Wyślij lub notatka głosowa","Suchen":"Szukaj","Zurück":"Wstecz","Kamera: Foto oder Video":"Aparat: zdjęcie lub film","Chat-Menü":"Menu czatu","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Wybierz czat po lewej.<br>Wszystko jest szyfrowane end-to-end."},"tl":{"Text {0}":"Teksto {0}","Heute":"Ngayon","Gestern":"Kahapon","Antwort des Servers unlesbar (läuft PHP?)":"Hindi mabasa ang sagot ng server (tumatakbo ba ang PHP?)","Fehler {0}":"Error {0}","Der Server kennt dieses Postfach nicht (mehr).":"Hindi (na) kilala ng server ang mailbox na ito.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"Walang koneksyon sa server – naghihintay ang mga mensahe at ipapadala kapag gumana na muli.","Du":"Ikaw","Unbekannt":"Hindi kilala","Gruppe":"Grupo","Nicht zustellbar: {0}":"Hindi maihatid: {0}","Nachricht gelöscht":"Nabura ang mensahe","Sprachnotiz":"Voice note","{0} Videos":"{0} video","Video":"Video","{0} Fotos":"{0} larawan","Foto":"Larawan","{0} Fotos und Videos":"{0} larawan at video","nicht mehr auf dem Server":"wala na sa server","Laden fehlgeschlagen":"Hindi na-load","Datei":"File","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"In-scan ni {0} ang iyong QR code. Ikumpara ang safety number para makatiyak.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"Babala: nagbago ang key ni {0}. Kumpirmahin muli!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"Binuksan ni {0} ang naglalahong mensahe ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"Pinatay ni {0} ang naglalahong mensahe.","{0} Std.":"{0} h","{0} hat die Gruppe «{1}» erstellt.":"Ginawa ni {0} ang grupong «{1}».","{0} hat {1} hinzugefügt.":"Idinagdag ni {0} si {1}.","Du wurdest aus der Gruppe entfernt.":"Inalis ka sa grupo.","{0} hat {1} entfernt.":"Inalis ni {0} si {1}.","{0} hat die Gruppe verlassen.":"Umalis si {0} sa grupo.","Du hast die Gruppe «{0}» erstellt.":"Ginawa mo ang grupong «{0}».","Neue Nachricht":"Bagong mensahe","Nichts gefunden für «{0}».":"Walang nakita para sa «{0}».","Noch niemand auf Empfang":"Wala pang nasa ere","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"Magkita sandali: ipapakita ng isa ang QR code niya, i-scan ito ng isa. Tapos.","Meinen QR-Code zeigen":"Ipakita ang aking QR code","QR-Code scannen":"I-scan ang QR code","Team":"Team","Du bist nicht mehr Mitglied":"Hindi ka na miyembro","Verschlüsselt und bestätigt":"Naka-encrypt at kumpirmado","Verschlüsselt, noch nicht bestätigt":"Naka-encrypt, hindi pa kumpirmado","Du hast diese Nachricht gelöscht":"Binura mo ang mensaheng ito","Diese Nachricht wurde gelöscht":"Binura ang mensaheng ito","DATEI":"FILE","lädt …":"naglo-load …","wird gesendet":"ipinapadala","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"End-to-end encrypted ang mga mensahe, larawan at voice note. Walang kahulugang datos lamang ang nakikita ng server at binubura ito pagkalipas ng hindi hihigit sa 140 araw.","Selbstlöschend: {0}":"Naglalaho: {0}","Sprachnotiz wird geladen …":"Nilo-load ang voice note …","Abspielen nicht möglich: {0} (Format {1})":"Hindi ma-play: {0} (format {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"Hindi makakapag-record ng voice note ang device na ito.","Kein Zugriff aufs Mikrofon.":"Walang access sa mikropono.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"Handa ang mikropono – pindutin nang matagal para mag-record.","‹ Wischen zum Abbrechen":"‹ I-swipe para kanselahin","Abbrechen":"Kanselahin","✔ Fertig – du bist der Admin":"✔ Tapos – ikaw ang admin","Mein QR-Code":"Aking QR code","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"Maaari ka nang mag-imbita. Magkita kayo, ii-install ng isa ang Funkbox at ii-scan ang code na ito.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"I-tap ng isa ang <b>I-scan ang imbitasyon</b> (bago) sa kanyang Funkbox o ang scan icon sa itaas at i-scan ang code na ito.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"Laging makikita ang code sa <b>+</b> → <b>Aking QR code</b>.","Als Link schicken":"Ipadala bilang link","Schliessen":"Isara","Link statt QR-Code?":"Link sa halip na QR code?","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"Maaaring harangin at palitan ng iba ang link sa daan. Mapapansin mo lamang kung ikukumpara mo mamaya ang <b>safety number</b>. Mas ligtas ang personal na pag-scan.","Trotzdem teilen":"Ibahagi pa rin","Schreib mir sicher über {0}:":"Sumulat sa akin nang ligtas sa {0}:","Link kopiert":"Nakopya ang link","Kamera wird gestartet …":"Binubuksan ang camera …","Aus einem Bild lesen":"Basahin mula sa larawan","Einladungslink einfügen":"I-paste ang link ng imbitasyon","Einladungslink":"Link ng imbitasyon","Link einfügen":"I-paste ang link","Kein QR-Code im Bild gefunden.":"Walang nakitang QR code sa larawan.","Bild nicht lesbar.":"Hindi mabasa ang larawan.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"Walang access sa camera. Maaari mo ring basahin ang code mula sa larawan o i-paste ang link.","Halte den QR-Code in den Rahmen.":"Hawakan ang QR code sa loob ng frame.","Das ist kein Funkbox-Code.":"Hindi ito Funkbox code.","Das ist der Code einer anderen Person.":"Code ito ng ibang tao.","Achtung":"Babala","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"Ang na-scan na key ay <b>hindi</b> tugma sa naka-save. Baka may nakasingit. Hindi kumpirmado.","✔ Bestätigt: Schlüssel stimmt.":"✔ Kumpirmado: tugma ang key.","Das ist dein eigener Code.":"Ito ang sarili mong code.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"Idinagdag mo si {0} gamit ang QR code. Kumpirmado ang key.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"Idinagdag mo si {0} gamit ang link. Ikumpara ang safety number.","{0} aktualisiert":"Na-update si {0}","{0} hinzugefügt":"Naidagdag si {0}","Neu":"Bago","Mein QR-Code zeigen":"Ipakita ang aking QR code","Jemand scannt dich – fertig":"May mag-i-scan sa iyo – tapos","Kontakt hinzufügen":"Magdagdag ng contact","Neue Gruppe":"Bagong grupo","aus deinen Kontakten":"mula sa iyong mga contact","Kontakte":"Mga contact","bestätigt":"kumpirmado","nicht bestätigt":"hindi kumpirmado","Noch keine Kontakte.":"Wala pang contact.","Alle Kontakte sind schon drin.":"Kasali na ang lahat ng contact.","Füge zuerst Kontakte hinzu (QR-Code).":"Magdagdag muna ng contact (QR code).","Mitglieder hinzufügen":"Magdagdag ng miyembro","Name der Gruppe":"Pangalan ng grupo","Hinzufügen":"Idagdag","Gruppe erstellen":"Gumawa ng grupo","Wähle mindestens eine Person.":"Pumili ng hindi bababa sa isang tao.","Du hast {0} hinzugefügt.":"Idinagdag mo si {0}.","Gib der Gruppe einen Namen.":"Bigyan ng pangalan ang grupo.","nennt sich «{0}»":"tinatawag ang sarili na «{0}»","Sicherheitsnummer":"Safety number","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"Ikumpara ang mga numerong ito sa dalawang phone – o i-scan ang isa't isa. Kung tugma, walang nakikinig.","Schlüssel hat sich geändert":"Nagbago ang key","noch nicht bestätigt":"hindi pa kumpirmado","Code scannen und bestätigen":"I-scan ang code at kumpirmahin","Zahlen stimmen überein":"Tugma ang mga numero","Umbenennen (nur bei dir)":"Palitan ang pangalan (para sa iyo lamang)","Selbstlöschende Nachrichten":"Naglalahong mensahe","Kontakt und Chat löschen":"Burahin ang contact at chat","Server":"Server","bekannt über eine Gruppe":"kilala sa pamamagitan ng grupo","Bestätigt":"Kumpirmado","Umbenennen":"Palitan ang pangalan","Name, den nur du siehst":"Pangalang ikaw lamang ang nakakakita","Kontakt löschen?":"Burahin ang contact?","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"Mabubura sa device na ito ang chat, mga larawan at key ng contact na ito.","Löschen":"Burahin","{0} Mitglieder":"{0} miyembro","Mitglieder":"Mga miyembro","nicht selbst bestätigt":"hindi mo mismo kinumpirma","Gruppe umbenennen":"Palitan ang pangalan ng grupo","Gruppe löschen":"Burahin ang grupo","Gruppe verlassen":"Umalis sa grupo","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"Kilala mo sa pamamagitan ng admin ng grupo ang mga miyembrong hindi mo mismo na-scan. Para sa buong seguridad: ikumpara ang safety number (i-tap ang miyembro).","Entfernen?":"Alisin?","{0} aus der Gruppe entfernen?":"Alisin si {0} sa grupo?","Entfernen":"Alisin","Du hast {0} entfernt.":"Inalis mo si {0}.","Name":"Pangalan","Gruppe verlassen?":"Umalis sa grupo?","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"Hindi ka na makakatanggap ng mensahe mula sa grupong ito.","Verlassen":"Umalis","Du hast die Gruppe verlassen.":"Umalis ka sa grupo.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"Maglalaho ang mga bagong mensahe sa chat na ito pagkalipas ng napiling oras – para sa lahat.","Speichern":"I-save","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"Binuksan mo ang naglalahong mensahe ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"Pinatay mo ang naglalahong mensahe.","Gruppen-Info":"Info ng grupo","Kontakt-Info und Sicherheitsnummer":"Info ng contact at safety number","Nicht mehr anheften":"Alisin ang pin","Chat anheften":"I-pin ang chat","Chat leeren":"Burahin ang laman ng chat","Chat leeren?":"Burahin ang laman ng chat?","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"Mabubura sa device na ito ang lahat ng mensahe at larawan ng chat na ito.","Leeren":"Burahin ang laman","Antworten":"Sumagot","Kopieren":"Kopyahin","Speichern / Teilen":"I-save / ibahagi","Info":"Info","Für mich löschen":"Burahin para sa akin","Für alle löschen":"Burahin para sa lahat","Kopiert":"Nakopya","Nachricht":"Mensahe","Gesendet: {0}":"Naipadala: {0}","Zugestellt: {0} von {1}":"Naihatid: {0} sa {1}","Gelesen: {0} von {1}":"Nabasa: {0} sa {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"Lumalabas lamang ang «Nabasa» kung naka-on ang read receipt sa kabila.","Für alle löschen?":"Burahin para sa lahat?","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"Papalitan ang mensahe ng «nabura» para sa lahat. Ang nakakita na ay nakakita na.","sprachnotiz":"voice-note","Noch nicht geladen.":"Hindi pa na-load.","{0} von {1}":"{0} sa {1}","Speichern oder teilen":"I-save o ibahagi","Wird geladen …":"Naglo-load …","Anhängen":"Mag-attach","Galerie":"Gallery","Kamera":"Camera","Dokument":"Dokumento","Fotos und Videos gehen in Originalgrösse raus.":"Ipinapadala ang mga larawan at video sa orihinal na laki.","Verwerfen":"Itapon","An {0}":"Para kay {0}","Bildtext hinzufügen":"Magdagdag ng caption","Senden":"Ipadala","Foto in Originalgrösse":"Larawan sa orihinal na laki","Licht":"Ilaw","Aus der Galerie":"Mula sa gallery","Auslöser":"Shutter","Kamera wechseln":"Palitan ang camera","Tippen für ein Foto, halten für ein Video":"I-tap para sa larawan, pindutin nang matagal para sa video","Tippen zum Starten, nochmals tippen zum Stoppen":"I-tap para magsimula, i-tap muli para tumigil","Ohne Mikrofon: Videos haben keinen Ton.":"Walang mikropono: walang tunog ang mga video.","Kamera nicht erreichbar":"Hindi available ang camera","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"Payagan ang Funkbox na gamitin ang camera sa settings ng phone. O kumuha ng larawan gamit ang camera app:","Kamera-App öffnen":"Buksan ang camera app","Videos aufnehmen geht auf diesem Gerät nicht.":"Hindi posible ang pag-record ng video sa device na ito.","Zu kurz – länger gedrückt halten.":"Masyadong maikli – pindutin nang mas matagal.","Einstellungen":"Mga setting","Name ändern":"Palitan ang pangalan","Sprache":"Wika","Datenschutz":"Privacy","Lesebestätigungen senden":"Magpadala ng read receipt","Standort (GPS) aus Fotos entfernen":"Alisin ang lokasyon (GPS) sa mga larawan","Text in Benachrichtigungen zeigen":"Ipakita ang teksto sa notification","Benachrichtigungen erlauben":"Payagan ang notification","Sicherung":"Backup","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"Mahalaga sa iPhone: maaaring burahin ng Safari ang datos. Mag-backup nang regular – naka-encrypt ang file gamit ang iyong password.","Sicherung erstellen":"Gumawa ng backup","Sicherung wiederherstellen":"Ibalik ang backup","du bist Admin":"ikaw ang admin","wird geprüft …":"sinusuri …","Statistik (Admin)":"Statistics (admin)","Neue Leute nur noch über mich":"Bagong tao sa pamamagitan ko lamang","Über":"Tungkol sa","Version":"Bersyon","gemeinfrei (The Unlicense)":"public domain (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"Encryption: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Nilalagyan ng padding ang mga packet sa nakapirming laki.","Nach Update suchen":"Tingnan kung may update","Alles auf diesem Gerät löschen":"Burahin ang lahat sa device na ito","erreichbar · Pakete werden nach {0} Tagen gelöscht":"maaabot · binubura ang mga packet pagkalipas ng {0} araw","Dein Name":"Iyong pangalan","So sehen dich neue Kontakte":"Ganito ka makikita ng mga bagong contact","Zuerst zum Home-Bildschirm hinzufügen.":"Idagdag muna sa home screen.","Nicht möglich auf diesem Gerät.":"Hindi posible sa device na ito.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"Pinapayagan. Paalala: kung walang push, habang bukas lamang ang app.","Nicht erlaubt.":"Hindi pinapayagan.","Server-Statistik":"Statistics ng server","Postfächer: {0} (aktiv in 30 Tagen: {1})":"Mga mailbox: {0} (aktibo sa 30 araw: {1})","Wartende Pakete: {0} ({1})":"Naghihintay na packet: {0} ({1})","Dateien: {0} ({1})":"Mga file: {0} ({1})","Frist: {0} Tage · frei: {1}":"Pagtatago: {0} araw · libre: {1}","Inhalte sieht auch der Admin nicht.":"Kahit ang admin ay hindi nakakakita ng nilalaman.","Admin-Code":"Admin code","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"Para sa iyo lamang. Huwag kailanman ibigay. Dito mo sine-set up ang server at pinamamahalaan ang pagsali.","Neue Leute nur noch über dich?":"Bagong tao sa pamamagitan mo lamang?","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"Mula ngayon, ang mga nag-scan lamang ng <b>iyong</b> QR code ang makakasali. Magpapatuloy nang normal ang lahat ng kasalukuyang chat.","Ja, so machen":"Oo, gawin","Erledigt: Neue Leute nur noch über dich.":"Tapos: bagong tao sa pamamagitan mo lamang.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"Nasuri. Magiging aktibo ang bagong bersyon sa susunod na pagbukas.","Alles löschen?":"Burahin ang lahat?","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"Mabubura ang mga key, contact, chat at larawan sa device na ito. Kung walang backup, permanente ito.","Alles löschen":"Burahin ang lahat","Passwort für die Sicherung":"Password para sa backup","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"Hindi bababa sa 8 character – walang silbi ang backup kung walang password","Zu kurz.":"Masyadong maikli.","Fotos mitsichern?":"Isama ang mga larawan?","Mit Fotos und Sprachnotizen wird die Datei grösser.":"Lalaki ang file kung may larawan at voice note.","Mit Fotos":"May larawan","Sicherung wird erstellt …":"Ginagawa ang backup …","Keine Funkbox-Sicherung.":"Hindi ito Funkbox backup.","Passwort der Sicherung":"Password ng backup","Passwort":"Password","Passwort falsch oder Datei beschädigt.":"Maling password o sirang file.","Wiederherstellen?":"Ibalik?","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"Papalitan ng backup ang lahat sa device na ito.","Ersetzen":"Palitan","Wiederhergestellt.":"Naibalik.","Messenger":"Messenger","Sicher schreiben, nur unter euch.":"Sumulat nang ligtas, sa pagitan ninyo lamang.","Noch kein Server":"Wala pang server","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"Tumatakbo ang messenger sa sync.php ng app. Ise-set up ito ng admin sa Admin › Sync at mga device.","Noch nicht eingerichtet":"Hindi pa naka-set up","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"Bubuksan ng admin ang messenger sa Admin › Sync at mga device › Messenger. Pagkatapos, mag-sync nang isang beses.","Einen Moment …":"Sandali lang …","Dein Postfach wird eingerichtet.":"Sine-set up ang iyong mailbox.","Ich":"Ako","Das hat nicht geklappt":"Hindi ito gumana","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"Hindi na wasto ang join code. Mag-sync muna.","Nochmals versuchen":"Subukang muli","Einladung von {0}":"Imbitasyon mula kay {0}","Niemand liest mit, auch der Server nicht":"Walang nakikibasa, kahit ang server","Nur wer eingeladen ist, kommt rein":"Ang inimbitahan lamang ang makakapasok","Ohne Telefonnummer":"Walang numero ng telepono","Zuerst auf den Home-Bildschirm":"Una sa home screen","So bleiben deine Chats sicher auf dem iPhone.":"Sa ganito, ligtas ang iyong mga chat sa iPhone.","Teilen":"Ibahagi","Zum Home-":"Idagdag sa Home","Bildschirm":"Screen","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"I-tap ang <b>⋯</b> sa kanang ibaba, pagkatapos <b>Ibahagi</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"Mas lumang iPhone: i-tap nang direkta ang Ibahagi (parisukat na may arrow).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"Piliin ang <b>Add to Home Screen</b> at i-tap ang <b>Add</b>.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Isara ang Safari at buksan ang <b>Funkbox</b> gamit ang bagong icon.","Wie heisst du?":"Ano ang pangalan mo?","Diesen Namen sehen deine Kontakte.":"Makikita ng iyong mga contact ang pangalang ito.","Vorname":"Pangalan","Beitreten":"Sumali","Einladung scannen":"I-scan ang imbitasyon","Link statt QR-Code":"Link sa halip na QR code","Sicherung laden":"I-load ang backup","Als App installieren":"I-install bilang app","Dieser Server ist noch frei":"Libre pa ang server na ito","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"Ikaw ang unang magse-set up at magiging admin. Isang beses lamang ito gumagana.","Dein Vorname":"Iyong pangalan","Server einrichten":"I-set up ang server","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"Bahagi ang messenger na ito ng David’s APP. Doon ito bubuksan ng admin: Admin › Sync at mga device › Messenger. Pagkatapos, kailangan mo ng imbitasyon (QR code).","Gib zuerst deinen Namen ein.":"Ilagay muna ang iyong pangalan.","Das ist keine Funkbox-Einladung.":"Hindi ito Funkbox na imbitasyon.","Link hier einfügen":"I-paste dito ang link","Verbinde …":"Kumokonekta …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"Hindi na wasto ang imbitasyon. Humingi ng bagong QR code.","Fehler: {0}":"Error: {0}","Richte ein …":"Sine-set up …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"Huli na: i-upload muli ang funkbox.php, pagkatapos i-set up agad.","Dieser Server hat schon einen Admin.":"May admin na ang server na ito.","Aufnahme läuft":"Nagre-record","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"Hindi available ang storage (private browsing?). Kailangan ng Funkbox ang IndexedDB.","Neue Version bereit – App neu öffnen.":"Handa na ang bagong bersyon – buksan muli ang app.","Kontakt hinzufügen?":"Idagdag ang contact?","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"Idagdag si <b>{0}</b> gamit ang link? Ikumpara ang safety number pagkatapos.","Kein Zugang.":"Walang access.","Auf dem Server fehlt das Schreibrecht.":"Walang pahintulot sa pagsulat ang server.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"Masyadong maikli ang admin code (hindi bababa sa 20 character).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"Ise-set up ng admin ang messenger sa David’s APP (Admin › Sync at mga device).","Der Server ist voll.":"Puno na ang server.","Zu viele neue Postfächer heute.":"Masyadong maraming bagong mailbox ngayong araw.","Dieses Postfach gibt es schon.":"Mayroon na ang mailbox na ito.","Die Datei ist nicht mehr auf dem Server.":"Wala na sa server ang file.","Das Paket ist zu gross.":"Masyadong malaki ang packet.","Das Postfach ist voll.":"Puno na ang mailbox.","Ein Teil ist zu gross für den Server.":"Masyadong malaki ang isang bahagi para sa server.","Auf dem Server ist kaum noch Platz.":"Halos wala nang espasyo sa server.","Unbekannte Anfrage.":"Hindi kilalang kahilingan.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"Bukas lamang ang setup sa loob ng 3 araw pagka-upload: i-upload muli ang funkbox.php.","Neu: Kontakt, QR-Code oder Gruppe":"Bago: contact, QR code o grupo","Senden oder Sprachnotiz":"Ipadala o voice note","Suchen":"Hanapin","Zurück":"Bumalik","Kamera: Foto oder Video":"Camera: larawan o video","Chat-Menü":"Menu ng chat","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"Pumili ng chat sa kaliwa.<br>End-to-end encrypted ang lahat."},"fa":{"Text {0}":"متن {0}","Heute":"امروز","Gestern":"دیروز","Antwort des Servers unlesbar (läuft PHP?)":"پاسخ سرور خوانا نیست (آیا PHP اجرا می‌شود؟)","Fehler {0}":"خطا {0}","Der Server kennt dieses Postfach nicht (mehr).":"سرور این صندوق پستی را (دیگر) نمی‌شناسد.","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"اتصال به سرور نیست – پیام‌ها منتظر می‌مانند و به‌محض برقراری فرستاده می‌شوند.","Du":"شما","Unbekannt":"ناشناس","Gruppe":"گروه","Nicht zustellbar: {0}":"قابل تحویل نیست: {0}","Nachricht gelöscht":"پیام حذف شد","Sprachnotiz":"یادداشت صوتی","{0} Videos":"{0} ویدیو","Video":"ویدیو","{0} Fotos":"{0} عکس","Foto":"عکس","{0} Fotos und Videos":"{0} عکس و ویدیو","nicht mehr auf dem Server":"دیگر روی سرور نیست","Laden fehlgeschlagen":"بارگذاری ناموفق بود","Datei":"فایل","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} کد QR شما را اسکن کرد. برای اطمینان شمارهٔ امنیتی را مقایسه کنید.","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"توجه: کلید {0} تغییر کرده است. دوباره تأیید کنید!","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} پیام‌های ناپدیدشونده را روشن کرد ({1}).","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} پیام‌های ناپدیدشونده را خاموش کرد.","{0} Std.":"{0} ساعت","{0} hat die Gruppe «{1}» erstellt.":"{0} گروه «{1}» را ساخت.","{0} hat {1} hinzugefügt.":"{0}، {1} را افزود.","Du wurdest aus der Gruppe entfernt.":"شما از گروه حذف شدید.","{0} hat {1} entfernt.":"{0}، {1} را حذف کرد.","{0} hat die Gruppe verlassen.":"{0} گروه را ترک کرد.","Du hast die Gruppe «{0}» erstellt.":"شما گروه «{0}» را ساختید.","Neue Nachricht":"پیام جدید","Nichts gefunden für «{0}».":"برای «{0}» چیزی یافت نشد.","Noch niemand auf Empfang":"هنوز کسی روی خط نیست","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"کوتاه همدیگر را ببینید: یکی کد QR خود را نشان می‌دهد، دیگری اسکن می‌کند. تمام.","Meinen QR-Code zeigen":"نمایش کد QR من","QR-Code scannen":"اسکن کد QR","Team":"تیم","Du bist nicht mehr Mitglied":"دیگر عضو نیستید","Verschlüsselt und bestätigt":"رمزگذاری‌شده و تأییدشده","Verschlüsselt, noch nicht bestätigt":"رمزگذاری‌شده، هنوز تأیید نشده","Du hast diese Nachricht gelöscht":"این پیام را حذف کردید","Diese Nachricht wurde gelöscht":"این پیام حذف شد","DATEI":"فایل","lädt …":"در حال بارگذاری …","wird gesendet":"در حال ارسال","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"پیام‌ها، عکس‌ها و یادداشت‌های صوتی رمزگذاری سرتاسری دارند. سرور فقط دادهٔ درهم می‌بیند و حداکثر پس از 140 روز حذفش می‌کند.","Selbstlöschend: {0}":"ناپدیدشونده: {0}","Sprachnotiz wird geladen …":"در حال بارگذاری یادداشت صوتی …","Abspielen nicht möglich: {0} (Format {1})":"پخش ممکن نیست: {0} (قالب {1})","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"این دستگاه نمی‌تواند یادداشت صوتی ضبط کند.","Kein Zugriff aufs Mikrofon.":"دسترسی به میکروفون نیست.","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"میکروفون آماده است – اکنون برای ضبط نگه دارید.","‹ Wischen zum Abbrechen":"‹ برای لغو بکشید","Abbrechen":"لغو","✔ Fertig – du bist der Admin":"✔ تمام – شما مدیر هستید","Mein QR-Code":"کد QR من","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"اکنون می‌توانید افراد را دعوت کنید. همدیگر را ببینید، شخص دیگر Funkbox را نصب و این کد را اسکن می‌کند.","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"شخص دیگر در Funkbox خود <b>اسکن دعوت‌نامه</b> (جدید) یا نماد اسکن در بالا را لمس و این کد را اسکن می‌کند.","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"کد را همیشه زیر <b>+</b> ← <b>کد QR من</b> می‌یابید.","Als Link schicken":"ارسال به‌صورت پیوند","Schliessen":"بستن","Link statt QR-Code?":"پیوند به جای کد QR؟","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"کسی ممکن است پیوند را در راه رهگیری و جایگزین کند. فقط وقتی متوجه می‌شوید که بعداً <b>شمارهٔ امنیتی</b> را مقایسه کنید. اسکن حضوری امن‌تر است.","Trotzdem teilen":"با این حال به اشتراک بگذار","Schreib mir sicher über {0}:":"از طریق {0} امن به من پیام دهید:","Link kopiert":"پیوند کپی شد","Kamera wird gestartet …":"در حال روشن کردن دوربین …","Aus einem Bild lesen":"خواندن از تصویر","Einladungslink einfügen":"چسباندن پیوند دعوت","Einladungslink":"پیوند دعوت","Link einfügen":"چسباندن پیوند","Kein QR-Code im Bild gefunden.":"در تصویر کد QR یافت نشد.","Bild nicht lesbar.":"تصویر خوانا نیست.","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"دسترسی به دوربین نیست. می‌توانید کد را از تصویر هم بخوانید یا پیوند را بچسبانید.","Halte den QR-Code in den Rahmen.":"کد QR را درون قاب نگه دارید.","Das ist kein Funkbox-Code.":"این کد Funkbox نیست.","Das ist der Code einer anderen Person.":"این کد شخص دیگری است.","Achtung":"توجه","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"کلید اسکن‌شده با کلید ذخیره‌شده <b>منطبق نیست</b>. شاید کسی در میان آمده باشد. تأیید نشد.","✔ Bestätigt: Schlüssel stimmt.":"✔ تأیید شد: کلید منطبق است.","Das ist dein eigener Code.":"این کد خودتان است.","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"{0} را با کد QR افزودید. کلید تأیید شده است.","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"{0} را از طریق پیوند افزودید. شمارهٔ امنیتی را مقایسه کنید.","{0} aktualisiert":"{0} به‌روز شد","{0} hinzugefügt":"{0} افزوده شد","Neu":"جدید","Mein QR-Code zeigen":"نمایش کد QR من","Jemand scannt dich – fertig":"کسی شما را اسکن می‌کند – تمام","Kontakt hinzufügen":"افزودن مخاطب","Neue Gruppe":"گروه جدید","aus deinen Kontakten":"از مخاطبان شما","Kontakte":"مخاطبان","bestätigt":"تأییدشده","nicht bestätigt":"تأییدنشده","Noch keine Kontakte.":"هنوز مخاطبی نیست.","Alle Kontakte sind schon drin.":"همهٔ مخاطبان از قبل عضوند.","Füge zuerst Kontakte hinzu (QR-Code).":"ابتدا مخاطب بیفزایید (کد QR).","Mitglieder hinzufügen":"افزودن اعضا","Name der Gruppe":"نام گروه","Hinzufügen":"افزودن","Gruppe erstellen":"ساخت گروه","Wähle mindestens eine Person.":"دست‌کم یک نفر را انتخاب کنید.","Du hast {0} hinzugefügt.":"{0} را افزودید.","Gib der Gruppe einen Namen.":"برای گروه نامی بگذارید.","nennt sich «{0}»":"خود را «{0}» می‌نامد","Sicherheitsnummer":"شمارهٔ امنیتی","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"این اعداد را روی هر دو گوشی مقایسه کنید – یا همدیگر را اسکن کنید. اگر منطبق باشند، کسی گوش نمی‌دهد.","Schlüssel hat sich geändert":"کلید تغییر کرده است","noch nicht bestätigt":"هنوز تأیید نشده","Code scannen und bestätigen":"اسکن کد و تأیید","Zahlen stimmen überein":"اعداد منطبق‌اند","Umbenennen (nur bei dir)":"تغییر نام (فقط برای شما)","Selbstlöschende Nachrichten":"پیام‌های ناپدیدشونده","Kontakt und Chat löschen":"حذف مخاطب و گفتگو","Server":"سرور","bekannt über eine Gruppe":"شناخته‌شده از طریق گروه","Bestätigt":"تأییدشده","Umbenennen":"تغییر نام","Name, den nur du siehst":"نامی که فقط شما می‌بینید","Kontakt löschen?":"مخاطب حذف شود؟","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"گفتگو، عکس‌ها و کلید این مخاطب روی این دستگاه حذف می‌شوند.","Löschen":"حذف","{0} Mitglieder":"{0} عضو","Mitglieder":"اعضا","nicht selbst bestätigt":"خودتان تأیید نکرده‌اید","Gruppe umbenennen":"تغییر نام گروه","Gruppe löschen":"حذف گروه","Gruppe verlassen":"ترک گروه","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"اعضایی را که خودتان اسکن نکرده‌اید از طریق مدیر گروه می‌شناسید. برای امنیت کامل: شمارهٔ امنیتی را مقایسه کنید (عضو را لمس کنید).","Entfernen?":"حذف شود؟","{0} aus der Gruppe entfernen?":"{0} از گروه حذف شود؟","Entfernen":"حذف","Du hast {0} entfernt.":"{0} را حذف کردید.","Name":"نام","Gruppe verlassen?":"گروه را ترک می‌کنید؟","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"دیگر پیامی از این گروه دریافت نمی‌کنید.","Verlassen":"ترک","Du hast die Gruppe verlassen.":"گروه را ترک کردید.","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"پیام‌های جدید این گفتگو پس از زمان انتخاب‌شده ناپدید می‌شوند – برای همه.","Speichern":"ذخیره","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"پیام‌های ناپدیدشونده را روشن کردید ({0}).","Du hast selbstlöschende Nachrichten ausgeschaltet.":"پیام‌های ناپدیدشونده را خاموش کردید.","Gruppen-Info":"اطلاعات گروه","Kontakt-Info und Sicherheitsnummer":"اطلاعات مخاطب و شمارهٔ امنیتی","Nicht mehr anheften":"برداشتن سنجاق","Chat anheften":"سنجاق کردن گفتگو","Chat leeren":"پاک کردن گفتگو","Chat leeren?":"گفتگو پاک شود؟","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"همهٔ پیام‌ها و عکس‌های این گفتگو روی این دستگاه حذف می‌شوند.","Leeren":"پاک کردن","Antworten":"پاسخ","Kopieren":"کپی","Speichern / Teilen":"ذخیره / اشتراک","Info":"اطلاعات","Für mich löschen":"حذف برای من","Für alle löschen":"حذف برای همه","Kopiert":"کپی شد","Nachricht":"پیام","Gesendet: {0}":"فرستاده: {0}","Zugestellt: {0} von {1}":"تحویل‌شده: {0} از {1}","Gelesen: {0} von {1}":"خوانده‌شده: {0} از {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"«خوانده‌شده» فقط وقتی می‌آید که طرف دیگر رسید خواندن را روشن کرده باشد.","Für alle löschen?":"برای همه حذف شود؟","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"پیام برای همه با «حذف‌شده» جایگزین می‌شود. هر که آن را دیده، دیده است.","sprachnotiz":"yaddasht-souti","Noch nicht geladen.":"هنوز بارگذاری نشده.","{0} von {1}":"{0} از {1}","Speichern oder teilen":"ذخیره یا اشتراک","Wird geladen …":"در حال بارگذاری …","Anhängen":"پیوست","Galerie":"گالری","Kamera":"دوربین","Dokument":"سند","Fotos und Videos gehen in Originalgrösse raus.":"عکس‌ها و ویدیوها با اندازهٔ اصلی فرستاده می‌شوند.","Verwerfen":"دور انداختن","An {0}":"به {0}","Bildtext hinzufügen":"افزودن توضیح","Senden":"ارسال","Foto in Originalgrösse":"عکس با اندازهٔ اصلی","Licht":"نور","Aus der Galerie":"از گالری","Auslöser":"شاتر","Kamera wechseln":"تعویض دوربین","Tippen für ein Foto, halten für ein Video":"برای عکس لمس کنید، برای ویدیو نگه دارید","Tippen zum Starten, nochmals tippen zum Stoppen":"برای شروع لمس کنید، برای توقف دوباره لمس کنید","Ohne Mikrofon: Videos haben keinen Ton.":"بدون میکروفون: ویدیوها صدا ندارند.","Kamera nicht erreichbar":"دوربین در دسترس نیست","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"در تنظیمات گوشی به Funkbox اجازهٔ دسترسی به دوربین بدهید. یا با برنامهٔ دوربین عکس بگیرید:","Kamera-App öffnen":"باز کردن برنامهٔ دوربین","Videos aufnehmen geht auf diesem Gerät nicht.":"ضبط ویدیو روی این دستگاه ممکن نیست.","Zu kurz – länger gedrückt halten.":"خیلی کوتاه – بیشتر نگه دارید.","Einstellungen":"تنظیمات","Name ändern":"تغییر نام","Sprache":"زبان","Datenschutz":"حریم خصوصی","Lesebestätigungen senden":"ارسال رسید خواندن","Standort (GPS) aus Fotos entfernen":"حذف موقعیت (GPS) از عکس‌ها","Text in Benachrichtigungen zeigen":"نمایش متن در اعلان‌ها","Benachrichtigungen erlauben":"اجازهٔ اعلان‌ها","Sicherung":"پشتیبان","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"مهم روی iPhone: ممکن است Safari داده‌ها را حذف کند. مرتب پشتیبان بگیرید – فایل با رمز شما رمزگذاری می‌شود.","Sicherung erstellen":"ساخت پشتیبان","Sicherung wiederherstellen":"بازیابی پشتیبان","du bist Admin":"شما مدیر هستید","wird geprüft …":"در حال بررسی …","Statistik (Admin)":"آمار (مدیر)","Neue Leute nur noch über mich":"افراد جدید فقط از طریق من","Über":"دربارهٔ برنامه","Version":"نسخه","gemeinfrei (The Unlicense)":"مالکیت عمومی (The Unlicense)","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"رمزگذاری: ECDH P-256، HKDF-SHA-256، AES-GCM-256. بسته‌ها تا اندازه‌های ثابت پر می‌شوند.","Nach Update suchen":"بررسی به‌روزرسانی","Alles auf diesem Gerät löschen":"حذف همه‌چیز روی این دستگاه","erreichbar · Pakete werden nach {0} Tagen gelöscht":"در دسترس · بسته‌ها پس از {0} روز حذف می‌شوند","Dein Name":"نام شما","So sehen dich neue Kontakte":"مخاطبان جدید شما را این‌گونه می‌بینند","Zuerst zum Home-Bildschirm hinzufügen.":"ابتدا به صفحهٔ اصلی بیفزایید.","Nicht möglich auf diesem Gerät.":"روی این دستگاه ممکن نیست.","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"مجاز است. توجه: بدون push فقط تا وقتی برنامه باز است.","Nicht erlaubt.":"مجاز نیست.","Server-Statistik":"آمار سرور","Postfächer: {0} (aktiv in 30 Tagen: {1})":"صندوق‌های پستی: {0} (فعال در 30 روز: {1})","Wartende Pakete: {0} ({1})":"بسته‌های در انتظار: {0} ({1})","Dateien: {0} ({1})":"فایل‌ها: {0} ({1})","Frist: {0} Tage · frei: {1}":"نگهداری: {0} روز · آزاد: {1}","Inhalte sieht auch der Admin nicht.":"حتی مدیر محتوا را نمی‌بیند.","Admin-Code":"کد مدیر","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"فقط برای شما. هرگز به کسی ندهید. با آن سرور را راه‌اندازی و پیوستن را مدیریت می‌کنید.","Neue Leute nur noch über dich?":"افراد جدید فقط از طریق شما؟","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"از این پس فقط کسانی می‌پیوندند که کد QR <b>شما</b> را اسکن کنند. همهٔ گفتگوهای موجود عادی ادامه می‌یابند.","Ja, so machen":"بله، انجام شود","Erledigt: Neue Leute nur noch über dich.":"تمام: افراد جدید فقط از طریق شما.","Geprüft. Neue Version wird beim nächsten Start aktiv.":"بررسی شد. نسخهٔ جدید در شروع بعدی فعال می‌شود.","Alles löschen?":"همه‌چیز حذف شود؟","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"کلیدها، مخاطبان، گفتگوها و عکس‌های روی این دستگاه حذف می‌شوند. بدون پشتیبان این قطعی است.","Alles löschen":"حذف همه‌چیز","Passwort für die Sicherung":"رمز پشتیبان","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"دست‌کم 8 نویسه – بدون رمز پشتیبان بی‌ارزش است","Zu kurz.":"خیلی کوتاه.","Fotos mitsichern?":"عکس‌ها هم باشند؟","Mit Fotos und Sprachnotizen wird die Datei grösser.":"با عکس‌ها و یادداشت‌های صوتی فایل بزرگ‌تر می‌شود.","Mit Fotos":"با عکس‌ها","Sicherung wird erstellt …":"در حال ساخت پشتیبان …","Keine Funkbox-Sicherung.":"پشتیبان Funkbox نیست.","Passwort der Sicherung":"رمز پشتیبان","Passwort":"رمز","Passwort falsch oder Datei beschädigt.":"رمز نادرست یا فایل آسیب‌دیده.","Wiederherstellen?":"بازیابی شود؟","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"همه‌چیز روی این دستگاه با پشتیبان جایگزین می‌شود.","Ersetzen":"جایگزینی","Wiederhergestellt.":"بازیابی شد.","Messenger":"پیام‌رسان","Sicher schreiben, nur unter euch.":"امن بنویسید، فقط میان خودتان.","Noch kein Server":"هنوز سروری نیست","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"پیام‌رسان از طریق sync.php برنامه کار می‌کند. مدیر آن را زیر مدیر › همگام‌سازی و دستگاه‌ها راه‌اندازی می‌کند.","Noch nicht eingerichtet":"هنوز راه‌اندازی نشده","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"مدیر پیام‌رسان را زیر مدیر › همگام‌سازی و دستگاه‌ها › پیام‌رسان روشن می‌کند. سپس یک بار همگام کنید.","Einen Moment …":"یک لحظه …","Dein Postfach wird eingerichtet.":"صندوق پستی شما در حال راه‌اندازی است.","Ich":"من","Das hat nicht geklappt":"موفق نبود","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"کد پیوستن دیگر معتبر نیست. لطفاً ابتدا همگام کنید.","Nochmals versuchen":"تلاش دوباره","Einladung von {0}":"دعوت از {0}","Niemand liest mit, auch der Server nicht":"هیچ‌کس نمی‌خواند، حتی سرور","Nur wer eingeladen ist, kommt rein":"فقط دعوت‌شدگان وارد می‌شوند","Ohne Telefonnummer":"بدون شمارهٔ تلفن","Zuerst auf den Home-Bildschirm":"ابتدا به صفحهٔ اصلی","So bleiben deine Chats sicher auf dem iPhone.":"بدین‌ترتیب گفتگوهایتان روی iPhone امن می‌مانند.","Teilen":"اشتراک","Zum Home-":"افزودن به","Bildschirm":"صفحهٔ اصلی","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"<b>⋯</b> پایین سمت راست را لمس کنید، سپس <b>اشتراک</b>.","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"iPhoneهای قدیمی‌تر: مستقیم اشتراک را لمس کنید (مربع با پیکان).","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"<b>Add to Home Screen</b> را انتخاب و <b>Add</b> را لمس کنید.","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"Safari را ببندید و <b>Funkbox</b> را با نماد جدید باز کنید.","Wie heisst du?":"نام شما چیست؟","Diesen Namen sehen deine Kontakte.":"مخاطبانتان این نام را می‌بینند.","Vorname":"نام","Beitreten":"پیوستن","Einladung scannen":"اسکن دعوت‌نامه","Link statt QR-Code":"پیوند به جای کد QR","Sicherung laden":"بارگذاری پشتیبان","Als App installieren":"نصب به‌صورت برنامه","Dieser Server ist noch frei":"این سرور هنوز آزاد است","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"شما آن را اول راه‌اندازی و مدیر می‌شوید. فقط یک بار ممکن است.","Dein Vorname":"نام شما","Server einrichten":"راه‌اندازی سرور","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"این پیام‌رسان بخشی از David’s APP است. مدیر آن را آنجا روشن می‌کند: مدیر › همگام‌سازی و دستگاه‌ها › پیام‌رسان. پس از آن دعوت‌نامه (کد QR) لازم دارید.","Gib zuerst deinen Namen ein.":"ابتدا نام خود را وارد کنید.","Das ist keine Funkbox-Einladung.":"این دعوت‌نامهٔ Funkbox نیست.","Link hier einfügen":"پیوند را اینجا بچسبانید","Verbinde …":"در حال اتصال …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"دعوت‌نامه دیگر معتبر نیست. کد QR جدید بخواهید.","Fehler: {0}":"خطا: {0}","Richte ein …":"در حال راه‌اندازی …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"خیلی دیر: funkbox.php را دوباره بارگذاری و فوراً راه‌اندازی کنید.","Dieser Server hat schon einen Admin.":"این سرور از قبل مدیر دارد.","Aufnahme läuft":"در حال ضبط","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"حافظه در دسترس نیست (مرور خصوصی؟). Funkbox به IndexedDB نیاز دارد.","Neue Version bereit – App neu öffnen.":"نسخهٔ جدید آماده است – برنامه را دوباره باز کنید.","Kontakt hinzufügen?":"مخاطب افزوده شود؟","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"<b>{0}</b> از طریق پیوند افزوده شود؟ سپس شمارهٔ امنیتی را مقایسه کنید.","Kein Zugang.":"دسترسی نیست.","Auf dem Server fehlt das Schreibrecht.":"سرور اجازهٔ نوشتن ندارد.","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"کد مدیر خیلی کوتاه است (دست‌کم 20 نویسه).","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"مدیر پیام‌رسان را در David’s APP راه‌اندازی می‌کند (مدیر › همگام‌سازی و دستگاه‌ها).","Der Server ist voll.":"سرور پر است.","Zu viele neue Postfächer heute.":"امروز صندوق‌های پستی جدید زیادی ساخته شده.","Dieses Postfach gibt es schon.":"این صندوق پستی از قبل وجود دارد.","Die Datei ist nicht mehr auf dem Server.":"فایل دیگر روی سرور نیست.","Das Paket ist zu gross.":"بسته خیلی بزرگ است.","Das Postfach ist voll.":"صندوق پستی پر است.","Ein Teil ist zu gross für den Server.":"یک بخش برای سرور خیلی بزرگ است.","Auf dem Server ist kaum noch Platz.":"روی سرور تقریباً جایی نمانده است.","Unbekannte Anfrage.":"درخواست ناشناخته.","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"راه‌اندازی فقط تا 3 روز پس از بارگذاری باز است: funkbox.php را دوباره بارگذاری کنید.","Neu: Kontakt, QR-Code oder Gruppe":"جدید: مخاطب، کد QR یا گروه","Senden oder Sprachnotiz":"ارسال یا یادداشت صوتی","Suchen":"جستجو","Zurück":"بازگشت","Kamera: Foto oder Video":"دوربین: عکس یا ویدیو","Chat-Menü":"منوی گفتگو","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"یک گفتگو را از کنار انتخاب کنید.<br>همه‌چیز رمزگذاری سرتاسری دارد."},"zh":{"Text {0}":"文字 {0}","Heute":"今天","Gestern":"昨天","Antwort des Servers unlesbar (läuft PHP?)":"無法讀取伺服器回應（PHP 是否在執行？）","Fehler {0}":"錯誤 {0}","Der Server kennt dieses Postfach nicht (mehr).":"伺服器（已）不認得此信箱。","Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.":"無法連線伺服器 – 訊息會等待，連線恢復後立即送出。","Du":"你","Unbekannt":"未知","Gruppe":"群組","Nicht zustellbar: {0}":"無法送達：{0}","Nachricht gelöscht":"訊息已刪除","Sprachnotiz":"語音訊息","{0} Videos":"{0} 段影片","Video":"影片","{0} Fotos":"{0} 張相片","Foto":"相片","{0} Fotos und Videos":"{0} 張相片和影片","nicht mehr auf dem Server":"已不在伺服器上","Laden fehlgeschlagen":"載入失敗","Datei":"檔案","{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.":"{0} 掃描了你的 QR 碼。請比對安全碼以確認。","Achtung: Der Schlüssel von {0} hat sich geändert. Neu bestätigen!":"注意：{0} 的金鑰已變更。請重新確認！","{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).":"{0} 開啟了限時訊息（{1}）。","{0} hat selbstlöschende Nachrichten ausgeschaltet.":"{0} 關閉了限時訊息。","{0} Std.":"{0} 小時","{0} hat die Gruppe «{1}» erstellt.":"{0} 建立了群組「{1}」。","{0} hat {1} hinzugefügt.":"{0} 加入了 {1}。","Du wurdest aus der Gruppe entfernt.":"你已被移出群組。","{0} hat {1} entfernt.":"{0} 移除了 {1}。","{0} hat die Gruppe verlassen.":"{0} 離開了群組。","Du hast die Gruppe «{0}» erstellt.":"你建立了群組「{0}」。","Neue Nachricht":"新訊息","Nichts gefunden für «{0}».":"找不到「{0}」。","Noch niemand auf Empfang":"尚無人上線","Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.":"見個面：一人出示 QR 碼，另一人掃描。完成。","Meinen QR-Code zeigen":"顯示我的 QR 碼","QR-Code scannen":"掃描 QR 碼","Team":"團隊","Du bist nicht mehr Mitglied":"你已不是成員","Verschlüsselt und bestätigt":"已加密並已確認","Verschlüsselt, noch nicht bestätigt":"已加密，尚未確認","Du hast diese Nachricht gelöscht":"你刪除了這則訊息","Diese Nachricht wurde gelöscht":"這則訊息已被刪除","DATEI":"檔案","lädt …":"載入中 …","wird gesendet":"傳送中","Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.":"訊息、相片和語音訊息皆為端對端加密。伺服器只看到亂碼，最遲 140 天後刪除。","Selbstlöschend: {0}":"限時：{0}","Sprachnotiz wird geladen …":"語音訊息載入中 …","Abspielen nicht möglich: {0} (Format {1})":"無法播放：{0}（格式 {1}）","Dieses Gerät kann keine Sprachnotizen aufnehmen.":"此裝置無法錄製語音訊息。","Kein Zugriff aufs Mikrofon.":"無法存取麥克風。","Mikrofon bereit – jetzt gedrückt halten zum Aufnehmen.":"麥克風已就緒 – 現在按住即可錄音。","‹ Wischen zum Abbrechen":"‹ 滑動以取消","Abbrechen":"取消","✔ Fertig – du bist der Admin":"✔ 完成 – 你是管理員","Mein QR-Code":"我的 QR 碼","Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Funkbox und scannt diesen Code.":"現在可以邀請他人了。見面時，對方安裝 Funkbox 並掃描此碼。","Die andere Person tippt in ihrer Funkbox auf <b>Einladung scannen</b> (neu) oder oben auf das Scan-Symbol und scannt diesen Code.":"對方在其 Funkbox 中點選 <b>掃描邀請</b>（新）或上方的掃描圖示，掃描此碼。","Den Code findest du immer wieder unter <b>+</b> → <b>Mein QR-Code</b>.":"你隨時可在 <b>+</b> → <b>我的 QR 碼</b> 找到此碼。","Als Link schicken":"以連結傳送","Schliessen":"關閉","Link statt QR-Code?":"用連結取代 QR 碼？","Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.":"有人可能在途中攔截並替換連結。只有日後比對 <b>安全碼</b> 才會發現。當面掃描較安全。","Trotzdem teilen":"仍要分享","Schreib mir sicher über {0}:":"透過 {0} 安全地寫信給我：","Link kopiert":"已複製連結","Kamera wird gestartet …":"相機啟動中 …","Aus einem Bild lesen":"從圖片讀取","Einladungslink einfügen":"貼上邀請連結","Einladungslink":"邀請連結","Link einfügen":"貼上連結","Kein QR-Code im Bild gefunden.":"圖片中找不到 QR 碼。","Bild nicht lesbar.":"圖片無法讀取。","Kein Kamerazugriff. Du kannst den Code auch aus einem Bild lesen oder den Link einfügen.":"無法存取相機。你也可以從圖片讀取 QR 碼或貼上連結。","Halte den QR-Code in den Rahmen.":"將 QR 碼保持在框內。","Das ist kein Funkbox-Code.":"這不是 Funkbox 碼。","Das ist der Code einer anderen Person.":"這是另一個人的碼。","Achtung":"注意","Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.":"掃描到的金鑰與已儲存的 <b>不符</b>。可能有人介入。未確認。","✔ Bestätigt: Schlüssel stimmt.":"✔ 已確認：金鑰相符。","Das ist dein eigener Code.":"這是你自己的碼。","Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.":"你已透過 QR 碼加入 {0}。金鑰已確認。","Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.":"你已透過連結加入 {0}。請比對安全碼。","{0} aktualisiert":"{0} 已更新","{0} hinzugefügt":"已加入 {0}","Neu":"新增","Mein QR-Code zeigen":"顯示我的 QR 碼","Jemand scannt dich – fertig":"讓別人掃描你 – 完成","Kontakt hinzufügen":"新增聯絡人","Neue Gruppe":"新群組","aus deinen Kontakten":"從你的聯絡人","Kontakte":"聯絡人","bestätigt":"已確認","nicht bestätigt":"未確認","Noch keine Kontakte.":"尚無聯絡人。","Alle Kontakte sind schon drin.":"所有聯絡人都已加入。","Füge zuerst Kontakte hinzu (QR-Code).":"請先新增聯絡人（QR 碼）。","Mitglieder hinzufügen":"新增成員","Name der Gruppe":"群組名稱","Hinzufügen":"新增","Gruppe erstellen":"建立群組","Wähle mindestens eine Person.":"請至少選一人。","Du hast {0} hinzugefügt.":"你加入了 {0}。","Gib der Gruppe einen Namen.":"請為群組命名。","nennt sich «{0}»":"自稱「{0}」","Sicherheitsnummer":"安全碼","Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.":"在兩支手機上比對這些數字 – 或互相掃描。若相符，就沒有人在竊聽。","Schlüssel hat sich geändert":"金鑰已變更","noch nicht bestätigt":"尚未確認","Code scannen und bestätigen":"掃描並確認","Zahlen stimmen überein":"數字相符","Umbenennen (nur bei dir)":"重新命名（僅你可見）","Selbstlöschende Nachrichten":"限時訊息","Kontakt und Chat löschen":"刪除聯絡人和聊天","Server":"伺服器","bekannt über eine Gruppe":"經由群組認識","Bestätigt":"已確認","Umbenennen":"重新命名","Name, den nur du siehst":"只有你看得到的名稱","Kontakt löschen?":"刪除聯絡人？","Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.":"此裝置上會刪除此聯絡人的聊天、相片和金鑰。","Löschen":"刪除","{0} Mitglieder":"{0} 位成員","Mitglieder":"成員","nicht selbst bestätigt":"你尚未親自確認","Gruppe umbenennen":"重新命名群組","Gruppe löschen":"刪除群組","Gruppe verlassen":"離開群組","Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).":"你未親自掃描的成員是經由群組管理員認識的。若要完全安全：比對安全碼（點選成員）。","Entfernen?":"移除？","{0} aus der Gruppe entfernen?":"將 {0} 移出群組？","Entfernen":"移除","Du hast {0} entfernt.":"你移除了 {0}。","Name":"名稱","Gruppe verlassen?":"離開群組？","Du bekommst danach keine Nachrichten dieser Gruppe mehr.":"你將不再收到此群組的訊息。","Verlassen":"離開","Du hast die Gruppe verlassen.":"你離開了群組。","Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.":"此聊天的新訊息會在選定時間後消失 – 對所有人皆然。","Speichern":"儲存","Du hast selbstlöschende Nachrichten eingeschaltet ({0}).":"你開啟了限時訊息（{0}）。","Du hast selbstlöschende Nachrichten ausgeschaltet.":"你關閉了限時訊息。","Gruppen-Info":"群組資訊","Kontakt-Info und Sicherheitsnummer":"聯絡人資訊和安全碼","Nicht mehr anheften":"取消釘選","Chat anheften":"釘選聊天","Chat leeren":"清除聊天","Chat leeren?":"清除聊天？","Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.":"此裝置上會刪除此聊天的所有訊息和相片。","Leeren":"清除","Antworten":"回覆","Kopieren":"複製","Speichern / Teilen":"儲存 / 分享","Info":"資訊","Für mich löschen":"為我刪除","Für alle löschen":"為所有人刪除","Kopiert":"已複製","Nachricht":"訊息","Gesendet: {0}":"已傳送：{0}","Zugestellt: {0} von {1}":"已送達：{0} / {1}","Gelesen: {0} von {1}":"已讀：{0} / {1}","«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.":"只有對方開啟已讀回條時才會顯示「已讀」。","Für alle löschen?":"為所有人刪除？","Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.":"訊息會對所有人顯示為「已刪除」。已看過的人仍已看過。","sprachnotiz":"yuyin-xunxi","Noch nicht geladen.":"尚未載入。","{0} von {1}":"{0} / {1}","Speichern oder teilen":"儲存或分享","Wird geladen …":"載入中 …","Anhängen":"附加","Galerie":"相簿","Kamera":"相機","Dokument":"文件","Fotos und Videos gehen in Originalgrösse raus.":"相片和影片以原始大小傳送。","Verwerfen":"捨棄","An {0}":"給 {0}","Bildtext hinzufügen":"加入說明","Senden":"傳送","Foto in Originalgrösse":"原始大小的相片","Licht":"燈光","Aus der Galerie":"從相簿","Auslöser":"快門","Kamera wechseln":"切換相機","Tippen für ein Foto, halten für ein Video":"點一下拍照，按住錄影","Tippen zum Starten, nochmals tippen zum Stoppen":"點一下開始，再點一下停止","Ohne Mikrofon: Videos haben keinen Ton.":"沒有麥克風：影片沒有聲音。","Kamera nicht erreichbar":"相機無法使用","Erlaube Funkbox den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:":"請在手機設定中允許 Funkbox 存取相機。或用相機 App 拍照：","Kamera-App öffnen":"開啟相機 App","Videos aufnehmen geht auf diesem Gerät nicht.":"此裝置無法錄影。","Zu kurz – länger gedrückt halten.":"太短 – 請按久一點。","Einstellungen":"設定","Name ändern":"變更名稱","Sprache":"語言","Datenschutz":"隱私","Lesebestätigungen senden":"傳送已讀回條","Standort (GPS) aus Fotos entfernen":"移除相片中的位置（GPS）","Text in Benachrichtigungen zeigen":"在通知中顯示文字","Benachrichtigungen erlauben":"允許通知","Sicherung":"備份","Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.":"iPhone 上請注意：Safari 可能刪除資料。請定期備份 – 檔案以你的密碼加密。","Sicherung erstellen":"建立備份","Sicherung wiederherstellen":"還原備份","du bist Admin":"你是管理員","wird geprüft …":"檢查中 …","Statistik (Admin)":"統計（管理員）","Neue Leute nur noch über mich":"新成員只能透過我加入","Über":"關於","Version":"版本","gemeinfrei (The Unlicense)":"公有領域（The Unlicense）","Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.":"加密：ECDH P-256、HKDF-SHA-256、AES-GCM-256。封包補齊至固定大小。","Nach Update suchen":"檢查更新","Alles auf diesem Gerät löschen":"刪除此裝置上的所有內容","erreichbar · Pakete werden nach {0} Tagen gelöscht":"可連線 · 封包於 {0} 天後刪除","Dein Name":"你的名稱","So sehen dich neue Kontakte":"新聯絡人會看到的樣子","Zuerst zum Home-Bildschirm hinzufügen.":"請先加入主畫面。","Nicht möglich auf diesem Gerät.":"此裝置無法使用。","Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.":"已允許。注意：沒有推播時，僅在 App 開啟時有效。","Nicht erlaubt.":"未允許。","Server-Statistik":"伺服器統計","Postfächer: {0} (aktiv in 30 Tagen: {1})":"信箱：{0}（30 天內活躍：{1}）","Wartende Pakete: {0} ({1})":"待取封包：{0}（{1}）","Dateien: {0} ({1})":"檔案：{0}（{1}）","Frist: {0} Tage · frei: {1}":"保存期：{0} 天 · 可用：{1}","Inhalte sieht auch der Admin nicht.":"連管理員也看不到內容。","Admin-Code":"管理員碼","Nur für dich. Nie weitergeben. Damit richtest du den Server ein und verwaltest den Beitritt.":"僅供你使用。切勿外流。用它設定伺服器並管理加入。","Neue Leute nur noch über dich?":"新成員只能透過你加入？","Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.":"從現在起，只有掃描 <b>你的</b> QR 碼的人才能加入。現有聊天照常進行。","Ja, so machen":"好，就這樣做","Erledigt: Neue Leute nur noch über dich.":"完成：新成員只能透過你加入。","Geprüft. Neue Version wird beim nächsten Start aktiv.":"已檢查。新版本將於下次啟動時生效。","Alles löschen?":"刪除所有內容？","Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.":"此裝置上的金鑰、聯絡人、聊天和相片都會被刪除。沒有備份就無法復原。","Alles löschen":"刪除所有內容","Passwort für die Sicherung":"備份密碼","Mindestens 8 Zeichen – ohne Passwort ist die Sicherung wertlos":"至少 8 個字元 – 沒有密碼的備份毫無價值","Zu kurz.":"太短。","Fotos mitsichern?":"包含相片？","Mit Fotos und Sprachnotizen wird die Datei grösser.":"包含相片和語音訊息時檔案會較大。","Mit Fotos":"包含相片","Sicherung wird erstellt …":"建立備份中 …","Keine Funkbox-Sicherung.":"這不是 Funkbox 備份。","Passwort der Sicherung":"備份密碼","Passwort":"密碼","Passwort falsch oder Datei beschädigt.":"密碼錯誤或檔案損壞。","Wiederherstellen?":"還原？","Alles auf diesem Gerät wird durch die Sicherung ersetzt.":"此裝置上的所有內容都會被備份取代。","Ersetzen":"取代","Wiederhergestellt.":"已還原。","Messenger":"即時通訊","Sicher schreiben, nur unter euch.":"安全通訊，只在你們之間。","Noch kein Server":"尚無伺服器","Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.":"即時通訊透過 App 的 sync.php 運作。管理員在 管理 › 同步與裝置 中設定。","Noch nicht eingerichtet":"尚未設定","Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.":"管理員在 管理 › 同步與裝置 › 即時通訊 中開啟。之後同步一次。","Einen Moment …":"請稍候 …","Dein Postfach wird eingerichtet.":"正在設定你的信箱。","Ich":"我","Das hat nicht geklappt":"沒有成功","Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.":"加入碼已失效。請先同步。","Nochmals versuchen":"再試一次","Einladung von {0}":"來自 {0} 的邀請","Niemand liest mit, auch der Server nicht":"沒有人能讀取，連伺服器也不行","Nur wer eingeladen ist, kommt rein":"只有受邀者才能加入","Ohne Telefonnummer":"不需電話號碼","Zuerst auf den Home-Bildschirm":"先加入主畫面","So bleiben deine Chats sicher auf dem iPhone.":"這樣你的聊天在 iPhone 上才安全。","Teilen":"分享","Zum Home-":"加入","Bildschirm":"主畫面","Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.":"點選右下角的 <b>⋯</b>，再點 <b>分享</b>。","Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).":"較舊的 iPhone：直接點分享（方框加箭頭）。","<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.":"選擇 <b>加入主畫面</b>，再點 <b>新增</b>。","Safari schliessen und <b>Funkbox</b> über das neue Symbol öffnen.":"關閉 Safari，用新圖示開啟 <b>Funkbox</b>。","Wie heisst du?":"你叫什麼名字？","Diesen Namen sehen deine Kontakte.":"你的聯絡人會看到這個名稱。","Vorname":"名字","Beitreten":"加入","Einladung scannen":"掃描邀請","Link statt QR-Code":"用連結取代 QR 碼","Sicherung laden":"載入備份","Als App installieren":"安裝為 App","Dieser Server ist noch frei":"此伺服器仍是空的","Du richtest ihn als Erste oder Erster ein und wirst Admin. Das geht nur ein einziges Mal.":"由你先設定並成為管理員。只能進行一次。","Dein Vorname":"你的名字","Server einrichten":"設定伺服器","Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).":"此即時通訊屬於 David’s APP。管理員在那裡開啟：管理 › 同步與裝置 › 即時通訊。之後你需要邀請（QR 碼）。","Gib zuerst deinen Namen ein.":"請先輸入你的名字。","Das ist keine Funkbox-Einladung.":"這不是 Funkbox 邀請。","Link hier einfügen":"在此貼上連結","Verbinde …":"連線中 …","Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.":"邀請已失效。請索取新的 QR 碼。","Fehler: {0}":"錯誤：{0}","Richte ein …":"設定中 …","Zu spät: funkbox.php nochmals hochladen, dann gleich einrichten.":"太遲了：請重新上傳 funkbox.php，然後立即設定。","Dieser Server hat schon einen Admin.":"此伺服器已有管理員。","Aufnahme läuft":"錄音中","Speicher nicht verfügbar (privates Surfen?). Funkbox braucht IndexedDB.":"無法使用儲存空間（無痕瀏覽？）。Funkbox 需要 IndexedDB。","Neue Version bereit – App neu öffnen.":"新版本已就緒 – 請重新開啟 App。","Kontakt hinzufügen?":"新增聯絡人？","<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.":"透過連結新增 <b>{0}</b>？之後請比對安全碼。","Kein Zugang.":"無法存取。","Auf dem Server fehlt das Schreibrecht.":"伺服器缺少寫入權限。","Der Admin-Code ist zu kurz (mindestens 20 Zeichen).":"管理員碼太短（至少 20 個字元）。","Den Messenger richtet der Admin in David’s APP ein (Admin › Abgleich & Geräte).":"管理員在 David’s APP 中設定即時通訊（管理 › 同步與裝置）。","Der Server ist voll.":"伺服器已滿。","Zu viele neue Postfächer heute.":"今天新增的信箱太多。","Dieses Postfach gibt es schon.":"此信箱已存在。","Die Datei ist nicht mehr auf dem Server.":"檔案已不在伺服器上。","Das Paket ist zu gross.":"封包太大。","Das Postfach ist voll.":"信箱已滿。","Ein Teil ist zu gross für den Server.":"某部分對伺服器而言太大。","Auf dem Server ist kaum noch Platz.":"伺服器幾乎沒有剩餘空間。","Unbekannte Anfrage.":"未知的請求。","Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: funkbox.php nochmals hochladen.":"上傳後只開放設定 3 天：請重新上傳 funkbox.php。","Neu: Kontakt, QR-Code oder Gruppe":"新增：聯絡人、QR 碼或群組","Senden oder Sprachnotiz":"傳送或語音訊息","Suchen":"搜尋","Zurück":"返回","Kamera: Foto oder Video":"相機：相片或影片","Chat-Menü":"聊天選單","Wähle links einen Chat.<br>Alles ist Ende-zu-Ende-verschlüsselt.":"請從左側選擇聊天。<br>所有內容皆為端對端加密。"}};
FBX_L10N_END; }
function funkbox_js_qr() { return <<<'FBX_QR_END'
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

FBX_QR_END; }
function funkbox_js_jsqr() { return <<<'FBX_JSQR_END'
/* jsQR (Cosmo Wolfe) – Apache License 2.0 – https://github.com/cozmo/jsQR */
(function webpackUniversalModuleDefinition(root, factory) {
	if(typeof exports === 'object' && typeof module === 'object')
		module.exports = factory();
	else if(typeof define === 'function' && define.amd)
		define([], factory);
	else if(typeof exports === 'object')
		exports["jsQR"] = factory();
	else
		root["jsQR"] = factory();
})(typeof self !== 'undefined' ? self : this, function() {
return /******/ (function(modules) { // webpackBootstrap
/******/ 	// The module cache
/******/ 	var installedModules = {};
/******/
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/
/******/ 		// Check if module is in cache
/******/ 		if(installedModules[moduleId]) {
/******/ 			return installedModules[moduleId].exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = installedModules[moduleId] = {
/******/ 			i: moduleId,
/******/ 			l: false,
/******/ 			exports: {}
/******/ 		};
/******/
/******/ 		// Execute the module function
/******/ 		modules[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/
/******/ 		// Flag the module as loaded
/******/ 		module.l = true;
/******/
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/
/******/
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__webpack_require__.m = modules;
/******/
/******/ 	// expose the module cache
/******/ 	__webpack_require__.c = installedModules;
/******/
/******/ 	// define getter function for harmony exports
/******/ 	__webpack_require__.d = function(exports, name, getter) {
/******/ 		if(!__webpack_require__.o(exports, name)) {
/******/ 			Object.defineProperty(exports, name, {
/******/ 				configurable: false,
/******/ 				enumerable: true,
/******/ 				get: getter
/******/ 			});
/******/ 		}
/******/ 	};
/******/
/******/ 	// getDefaultExport function for compatibility with non-harmony modules
/******/ 	__webpack_require__.n = function(module) {
/******/ 		var getter = module && module.__esModule ?
/******/ 			function getDefault() { return module['default']; } :
/******/ 			function getModuleExports() { return module; };
/******/ 		__webpack_require__.d(getter, 'a', getter);
/******/ 		return getter;
/******/ 	};
/******/
/******/ 	// Object.prototype.hasOwnProperty.call
/******/ 	__webpack_require__.o = function(object, property) { return Object.prototype.hasOwnProperty.call(object, property); };
/******/
/******/ 	// __webpack_public_path__
/******/ 	__webpack_require__.p = "";
/******/
/******/ 	// Load entry module and return exports
/******/ 	return __webpack_require__(__webpack_require__.s = 3);
/******/ })
/************************************************************************/
/******/ ([
/* 0 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var BitMatrix = /** @class */ (function () {
    function BitMatrix(data, width) {
        this.width = width;
        this.height = data.length / width;
        this.data = data;
    }
    BitMatrix.createEmpty = function (width, height) {
        return new BitMatrix(new Uint8ClampedArray(width * height), width);
    };
    BitMatrix.prototype.get = function (x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return false;
        }
        return !!this.data[y * this.width + x];
    };
    BitMatrix.prototype.set = function (x, y, v) {
        this.data[y * this.width + x] = v ? 1 : 0;
    };
    BitMatrix.prototype.setRegion = function (left, top, width, height, v) {
        for (var y = top; y < top + height; y++) {
            for (var x = left; x < left + width; x++) {
                this.set(x, y, !!v);
            }
        }
    };
    return BitMatrix;
}());
exports.BitMatrix = BitMatrix;


/***/ }),
/* 1 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var GenericGFPoly_1 = __webpack_require__(2);
function addOrSubtractGF(a, b) {
    return a ^ b; // tslint:disable-line:no-bitwise
}
exports.addOrSubtractGF = addOrSubtractGF;
var GenericGF = /** @class */ (function () {
    function GenericGF(primitive, size, genBase) {
        this.primitive = primitive;
        this.size = size;
        this.generatorBase = genBase;
        this.expTable = new Array(this.size);
        this.logTable = new Array(this.size);
        var x = 1;
        for (var i = 0; i < this.size; i++) {
            this.expTable[i] = x;
            x = x * 2;
            if (x >= this.size) {
                x = (x ^ this.primitive) & (this.size - 1); // tslint:disable-line:no-bitwise
            }
        }
        for (var i = 0; i < this.size - 1; i++) {
            this.logTable[this.expTable[i]] = i;
        }
        this.zero = new GenericGFPoly_1.default(this, Uint8ClampedArray.from([0]));
        this.one = new GenericGFPoly_1.default(this, Uint8ClampedArray.from([1]));
    }
    GenericGF.prototype.multiply = function (a, b) {
        if (a === 0 || b === 0) {
            return 0;
        }
        return this.expTable[(this.logTable[a] + this.logTable[b]) % (this.size - 1)];
    };
    GenericGF.prototype.inverse = function (a) {
        if (a === 0) {
            throw new Error("Can't invert 0");
        }
        return this.expTable[this.size - this.logTable[a] - 1];
    };
    GenericGF.prototype.buildMonomial = function (degree, coefficient) {
        if (degree < 0) {
            throw new Error("Invalid monomial degree less than 0");
        }
        if (coefficient === 0) {
            return this.zero;
        }
        var coefficients = new Uint8ClampedArray(degree + 1);
        coefficients[0] = coefficient;
        return new GenericGFPoly_1.default(this, coefficients);
    };
    GenericGF.prototype.log = function (a) {
        if (a === 0) {
            throw new Error("Can't take log(0)");
        }
        return this.logTable[a];
    };
    GenericGF.prototype.exp = function (a) {
        return this.expTable[a];
    };
    return GenericGF;
}());
exports.default = GenericGF;


/***/ }),
/* 2 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var GenericGF_1 = __webpack_require__(1);
var GenericGFPoly = /** @class */ (function () {
    function GenericGFPoly(field, coefficients) {
        if (coefficients.length === 0) {
            throw new Error("No coefficients.");
        }
        this.field = field;
        var coefficientsLength = coefficients.length;
        if (coefficientsLength > 1 && coefficients[0] === 0) {
            // Leading term must be non-zero for anything except the constant polynomial "0"
            var firstNonZero = 1;
            while (firstNonZero < coefficientsLength && coefficients[firstNonZero] === 0) {
                firstNonZero++;
            }
            if (firstNonZero === coefficientsLength) {
                this.coefficients = field.zero.coefficients;
            }
            else {
                this.coefficients = new Uint8ClampedArray(coefficientsLength - firstNonZero);
                for (var i = 0; i < this.coefficients.length; i++) {
                    this.coefficients[i] = coefficients[firstNonZero + i];
                }
            }
        }
        else {
            this.coefficients = coefficients;
        }
    }
    GenericGFPoly.prototype.degree = function () {
        return this.coefficients.length - 1;
    };
    GenericGFPoly.prototype.isZero = function () {
        return this.coefficients[0] === 0;
    };
    GenericGFPoly.prototype.getCoefficient = function (degree) {
        return this.coefficients[this.coefficients.length - 1 - degree];
    };
    GenericGFPoly.prototype.addOrSubtract = function (other) {
        var _a;
        if (this.isZero()) {
            return other;
        }
        if (other.isZero()) {
            return this;
        }
        var smallerCoefficients = this.coefficients;
        var largerCoefficients = other.coefficients;
        if (smallerCoefficients.length > largerCoefficients.length) {
            _a = [largerCoefficients, smallerCoefficients], smallerCoefficients = _a[0], largerCoefficients = _a[1];
        }
        var sumDiff = new Uint8ClampedArray(largerCoefficients.length);
        var lengthDiff = largerCoefficients.length - smallerCoefficients.length;
        for (var i = 0; i < lengthDiff; i++) {
            sumDiff[i] = largerCoefficients[i];
        }
        for (var i = lengthDiff; i < largerCoefficients.length; i++) {
            sumDiff[i] = GenericGF_1.addOrSubtractGF(smallerCoefficients[i - lengthDiff], largerCoefficients[i]);
        }
        return new GenericGFPoly(this.field, sumDiff);
    };
    GenericGFPoly.prototype.multiply = function (scalar) {
        if (scalar === 0) {
            return this.field.zero;
        }
        if (scalar === 1) {
            return this;
        }
        var size = this.coefficients.length;
        var product = new Uint8ClampedArray(size);
        for (var i = 0; i < size; i++) {
            product[i] = this.field.multiply(this.coefficients[i], scalar);
        }
        return new GenericGFPoly(this.field, product);
    };
    GenericGFPoly.prototype.multiplyPoly = function (other) {
        if (this.isZero() || other.isZero()) {
            return this.field.zero;
        }
        var aCoefficients = this.coefficients;
        var aLength = aCoefficients.length;
        var bCoefficients = other.coefficients;
        var bLength = bCoefficients.length;
        var product = new Uint8ClampedArray(aLength + bLength - 1);
        for (var i = 0; i < aLength; i++) {
            var aCoeff = aCoefficients[i];
            for (var j = 0; j < bLength; j++) {
                product[i + j] = GenericGF_1.addOrSubtractGF(product[i + j], this.field.multiply(aCoeff, bCoefficients[j]));
            }
        }
        return new GenericGFPoly(this.field, product);
    };
    GenericGFPoly.prototype.multiplyByMonomial = function (degree, coefficient) {
        if (degree < 0) {
            throw new Error("Invalid degree less than 0");
        }
        if (coefficient === 0) {
            return this.field.zero;
        }
        var size = this.coefficients.length;
        var product = new Uint8ClampedArray(size + degree);
        for (var i = 0; i < size; i++) {
            product[i] = this.field.multiply(this.coefficients[i], coefficient);
        }
        return new GenericGFPoly(this.field, product);
    };
    GenericGFPoly.prototype.evaluateAt = function (a) {
        var result = 0;
        if (a === 0) {
            // Just return the x^0 coefficient
            return this.getCoefficient(0);
        }
        var size = this.coefficients.length;
        if (a === 1) {
            // Just the sum of the coefficients
            this.coefficients.forEach(function (coefficient) {
                result = GenericGF_1.addOrSubtractGF(result, coefficient);
            });
            return result;
        }
        result = this.coefficients[0];
        for (var i = 1; i < size; i++) {
            result = GenericGF_1.addOrSubtractGF(this.field.multiply(a, result), this.coefficients[i]);
        }
        return result;
    };
    return GenericGFPoly;
}());
exports.default = GenericGFPoly;


/***/ }),
/* 3 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var binarizer_1 = __webpack_require__(4);
var decoder_1 = __webpack_require__(5);
var extractor_1 = __webpack_require__(11);
var locator_1 = __webpack_require__(12);
function scan(matrix) {
    var locations = locator_1.locate(matrix);
    if (!locations) {
        return null;
    }
    for (var _i = 0, locations_1 = locations; _i < locations_1.length; _i++) {
        var location_1 = locations_1[_i];
        var extracted = extractor_1.extract(matrix, location_1);
        var decoded = decoder_1.decode(extracted.matrix);
        if (decoded) {
            return {
                binaryData: decoded.bytes,
                data: decoded.text,
                chunks: decoded.chunks,
                version: decoded.version,
                location: {
                    topRightCorner: extracted.mappingFunction(location_1.dimension, 0),
                    topLeftCorner: extracted.mappingFunction(0, 0),
                    bottomRightCorner: extracted.mappingFunction(location_1.dimension, location_1.dimension),
                    bottomLeftCorner: extracted.mappingFunction(0, location_1.dimension),
                    topRightFinderPattern: location_1.topRight,
                    topLeftFinderPattern: location_1.topLeft,
                    bottomLeftFinderPattern: location_1.bottomLeft,
                    bottomRightAlignmentPattern: location_1.alignmentPattern,
                },
            };
        }
    }
    return null;
}
var defaultOptions = {
    inversionAttempts: "attemptBoth",
};
function jsQR(data, width, height, providedOptions) {
    if (providedOptions === void 0) { providedOptions = {}; }
    var options = defaultOptions;
    Object.keys(options || {}).forEach(function (opt) {
        options[opt] = providedOptions[opt] || options[opt];
    });
    var shouldInvert = options.inversionAttempts === "attemptBoth" || options.inversionAttempts === "invertFirst";
    var tryInvertedFirst = options.inversionAttempts === "onlyInvert" || options.inversionAttempts === "invertFirst";
    var _a = binarizer_1.binarize(data, width, height, shouldInvert), binarized = _a.binarized, inverted = _a.inverted;
    var result = scan(tryInvertedFirst ? inverted : binarized);
    if (!result && (options.inversionAttempts === "attemptBoth" || options.inversionAttempts === "invertFirst")) {
        result = scan(tryInvertedFirst ? binarized : inverted);
    }
    return result;
}
jsQR.default = jsQR;
exports.default = jsQR;


/***/ }),
/* 4 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var BitMatrix_1 = __webpack_require__(0);
var REGION_SIZE = 8;
var MIN_DYNAMIC_RANGE = 24;
function numBetween(value, min, max) {
    return value < min ? min : value > max ? max : value;
}
// Like BitMatrix but accepts arbitry Uint8 values
var Matrix = /** @class */ (function () {
    function Matrix(width, height) {
        this.width = width;
        this.data = new Uint8ClampedArray(width * height);
    }
    Matrix.prototype.get = function (x, y) {
        return this.data[y * this.width + x];
    };
    Matrix.prototype.set = function (x, y, value) {
        this.data[y * this.width + x] = value;
    };
    return Matrix;
}());
function binarize(data, width, height, returnInverted) {
    if (data.length !== width * height * 4) {
        throw new Error("Malformed data passed to binarizer.");
    }
    // Convert image to greyscale
    var greyscalePixels = new Matrix(width, height);
    for (var x = 0; x < width; x++) {
        for (var y = 0; y < height; y++) {
            var r = data[((y * width + x) * 4) + 0];
            var g = data[((y * width + x) * 4) + 1];
            var b = data[((y * width + x) * 4) + 2];
            greyscalePixels.set(x, y, 0.2126 * r + 0.7152 * g + 0.0722 * b);
        }
    }
    var horizontalRegionCount = Math.ceil(width / REGION_SIZE);
    var verticalRegionCount = Math.ceil(height / REGION_SIZE);
    var blackPoints = new Matrix(horizontalRegionCount, verticalRegionCount);
    for (var verticalRegion = 0; verticalRegion < verticalRegionCount; verticalRegion++) {
        for (var hortizontalRegion = 0; hortizontalRegion < horizontalRegionCount; hortizontalRegion++) {
            var sum = 0;
            var min = Infinity;
            var max = 0;
            for (var y = 0; y < REGION_SIZE; y++) {
                for (var x = 0; x < REGION_SIZE; x++) {
                    var pixelLumosity = greyscalePixels.get(hortizontalRegion * REGION_SIZE + x, verticalRegion * REGION_SIZE + y);
                    sum += pixelLumosity;
                    min = Math.min(min, pixelLumosity);
                    max = Math.max(max, pixelLumosity);
                }
            }
            var average = sum / (Math.pow(REGION_SIZE, 2));
            if (max - min <= MIN_DYNAMIC_RANGE) {
                // If variation within the block is low, assume this is a block with only light or only
                // dark pixels. In that case we do not want to use the average, as it would divide this
                // low contrast area into black and white pixels, essentially creating data out of noise.
                //
                // Default the blackpoint for these blocks to be half the min - effectively white them out
                average = min / 2;
                if (verticalRegion > 0 && hortizontalRegion > 0) {
                    // Correct the "white background" assumption for blocks that have neighbors by comparing
                    // the pixels in this block to the previously calculated black points. This is based on
                    // the fact that dark barcode symbology is always surrounded by some amount of light
                    // background for which reasonable black point estimates were made. The bp estimated at
                    // the boundaries is used for the interior.
                    // The (min < bp) is arbitrary but works better than other heuristics that were tried.
                    var averageNeighborBlackPoint = (blackPoints.get(hortizontalRegion, verticalRegion - 1) +
                        (2 * blackPoints.get(hortizontalRegion - 1, verticalRegion)) +
                        blackPoints.get(hortizontalRegion - 1, verticalRegion - 1)) / 4;
                    if (min < averageNeighborBlackPoint) {
                        average = averageNeighborBlackPoint;
                    }
                }
            }
            blackPoints.set(hortizontalRegion, verticalRegion, average);
        }
    }
    var binarized = BitMatrix_1.BitMatrix.createEmpty(width, height);
    var inverted = null;
    if (returnInverted) {
        inverted = BitMatrix_1.BitMatrix.createEmpty(width, height);
    }
    for (var verticalRegion = 0; verticalRegion < verticalRegionCount; verticalRegion++) {
        for (var hortizontalRegion = 0; hortizontalRegion < horizontalRegionCount; hortizontalRegion++) {
            var left = numBetween(hortizontalRegion, 2, horizontalRegionCount - 3);
            var top_1 = numBetween(verticalRegion, 2, verticalRegionCount - 3);
            var sum = 0;
            for (var xRegion = -2; xRegion <= 2; xRegion++) {
                for (var yRegion = -2; yRegion <= 2; yRegion++) {
                    sum += blackPoints.get(left + xRegion, top_1 + yRegion);
                }
            }
            var threshold = sum / 25;
            for (var xRegion = 0; xRegion < REGION_SIZE; xRegion++) {
                for (var yRegion = 0; yRegion < REGION_SIZE; yRegion++) {
                    var x = hortizontalRegion * REGION_SIZE + xRegion;
                    var y = verticalRegion * REGION_SIZE + yRegion;
                    var lum = greyscalePixels.get(x, y);
                    binarized.set(x, y, lum <= threshold);
                    if (returnInverted) {
                        inverted.set(x, y, !(lum <= threshold));
                    }
                }
            }
        }
    }
    if (returnInverted) {
        return { binarized: binarized, inverted: inverted };
    }
    return { binarized: binarized };
}
exports.binarize = binarize;


/***/ }),
/* 5 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var BitMatrix_1 = __webpack_require__(0);
var decodeData_1 = __webpack_require__(6);
var reedsolomon_1 = __webpack_require__(9);
var version_1 = __webpack_require__(10);
// tslint:disable:no-bitwise
function numBitsDiffering(x, y) {
    var z = x ^ y;
    var bitCount = 0;
    while (z) {
        bitCount++;
        z &= z - 1;
    }
    return bitCount;
}
function pushBit(bit, byte) {
    return (byte << 1) | bit;
}
// tslint:enable:no-bitwise
var FORMAT_INFO_TABLE = [
    { bits: 0x5412, formatInfo: { errorCorrectionLevel: 1, dataMask: 0 } },
    { bits: 0x5125, formatInfo: { errorCorrectionLevel: 1, dataMask: 1 } },
    { bits: 0x5E7C, formatInfo: { errorCorrectionLevel: 1, dataMask: 2 } },
    { bits: 0x5B4B, formatInfo: { errorCorrectionLevel: 1, dataMask: 3 } },
    { bits: 0x45F9, formatInfo: { errorCorrectionLevel: 1, dataMask: 4 } },
    { bits: 0x40CE, formatInfo: { errorCorrectionLevel: 1, dataMask: 5 } },
    { bits: 0x4F97, formatInfo: { errorCorrectionLevel: 1, dataMask: 6 } },
    { bits: 0x4AA0, formatInfo: { errorCorrectionLevel: 1, dataMask: 7 } },
    { bits: 0x77C4, formatInfo: { errorCorrectionLevel: 0, dataMask: 0 } },
    { bits: 0x72F3, formatInfo: { errorCorrectionLevel: 0, dataMask: 1 } },
    { bits: 0x7DAA, formatInfo: { errorCorrectionLevel: 0, dataMask: 2 } },
    { bits: 0x789D, formatInfo: { errorCorrectionLevel: 0, dataMask: 3 } },
    { bits: 0x662F, formatInfo: { errorCorrectionLevel: 0, dataMask: 4 } },
    { bits: 0x6318, formatInfo: { errorCorrectionLevel: 0, dataMask: 5 } },
    { bits: 0x6C41, formatInfo: { errorCorrectionLevel: 0, dataMask: 6 } },
    { bits: 0x6976, formatInfo: { errorCorrectionLevel: 0, dataMask: 7 } },
    { bits: 0x1689, formatInfo: { errorCorrectionLevel: 3, dataMask: 0 } },
    { bits: 0x13BE, formatInfo: { errorCorrectionLevel: 3, dataMask: 1 } },
    { bits: 0x1CE7, formatInfo: { errorCorrectionLevel: 3, dataMask: 2 } },
    { bits: 0x19D0, formatInfo: { errorCorrectionLevel: 3, dataMask: 3 } },
    { bits: 0x0762, formatInfo: { errorCorrectionLevel: 3, dataMask: 4 } },
    { bits: 0x0255, formatInfo: { errorCorrectionLevel: 3, dataMask: 5 } },
    { bits: 0x0D0C, formatInfo: { errorCorrectionLevel: 3, dataMask: 6 } },
    { bits: 0x083B, formatInfo: { errorCorrectionLevel: 3, dataMask: 7 } },
    { bits: 0x355F, formatInfo: { errorCorrectionLevel: 2, dataMask: 0 } },
    { bits: 0x3068, formatInfo: { errorCorrectionLevel: 2, dataMask: 1 } },
    { bits: 0x3F31, formatInfo: { errorCorrectionLevel: 2, dataMask: 2 } },
    { bits: 0x3A06, formatInfo: { errorCorrectionLevel: 2, dataMask: 3 } },
    { bits: 0x24B4, formatInfo: { errorCorrectionLevel: 2, dataMask: 4 } },
    { bits: 0x2183, formatInfo: { errorCorrectionLevel: 2, dataMask: 5 } },
    { bits: 0x2EDA, formatInfo: { errorCorrectionLevel: 2, dataMask: 6 } },
    { bits: 0x2BED, formatInfo: { errorCorrectionLevel: 2, dataMask: 7 } },
];
var DATA_MASKS = [
    function (p) { return ((p.y + p.x) % 2) === 0; },
    function (p) { return (p.y % 2) === 0; },
    function (p) { return p.x % 3 === 0; },
    function (p) { return (p.y + p.x) % 3 === 0; },
    function (p) { return (Math.floor(p.y / 2) + Math.floor(p.x / 3)) % 2 === 0; },
    function (p) { return ((p.x * p.y) % 2) + ((p.x * p.y) % 3) === 0; },
    function (p) { return ((((p.y * p.x) % 2) + (p.y * p.x) % 3) % 2) === 0; },
    function (p) { return ((((p.y + p.x) % 2) + (p.y * p.x) % 3) % 2) === 0; },
];
function buildFunctionPatternMask(version) {
    var dimension = 17 + 4 * version.versionNumber;
    var matrix = BitMatrix_1.BitMatrix.createEmpty(dimension, dimension);
    matrix.setRegion(0, 0, 9, 9, true); // Top left finder pattern + separator + format
    matrix.setRegion(dimension - 8, 0, 8, 9, true); // Top right finder pattern + separator + format
    matrix.setRegion(0, dimension - 8, 9, 8, true); // Bottom left finder pattern + separator + format
    // Alignment patterns
    for (var _i = 0, _a = version.alignmentPatternCenters; _i < _a.length; _i++) {
        var x = _a[_i];
        for (var _b = 0, _c = version.alignmentPatternCenters; _b < _c.length; _b++) {
            var y = _c[_b];
            if (!(x === 6 && y === 6 || x === 6 && y === dimension - 7 || x === dimension - 7 && y === 6)) {
                matrix.setRegion(x - 2, y - 2, 5, 5, true);
            }
        }
    }
    matrix.setRegion(6, 9, 1, dimension - 17, true); // Vertical timing pattern
    matrix.setRegion(9, 6, dimension - 17, 1, true); // Horizontal timing pattern
    if (version.versionNumber > 6) {
        matrix.setRegion(dimension - 11, 0, 3, 6, true); // Version info, top right
        matrix.setRegion(0, dimension - 11, 6, 3, true); // Version info, bottom left
    }
    return matrix;
}
function readCodewords(matrix, version, formatInfo) {
    var dataMask = DATA_MASKS[formatInfo.dataMask];
    var dimension = matrix.height;
    var functionPatternMask = buildFunctionPatternMask(version);
    var codewords = [];
    var currentByte = 0;
    var bitsRead = 0;
    // Read columns in pairs, from right to left
    var readingUp = true;
    for (var columnIndex = dimension - 1; columnIndex > 0; columnIndex -= 2) {
        if (columnIndex === 6) { // Skip whole column with vertical alignment pattern;
            columnIndex--;
        }
        for (var i = 0; i < dimension; i++) {
            var y = readingUp ? dimension - 1 - i : i;
            for (var columnOffset = 0; columnOffset < 2; columnOffset++) {
                var x = columnIndex - columnOffset;
                if (!functionPatternMask.get(x, y)) {
                    bitsRead++;
                    var bit = matrix.get(x, y);
                    if (dataMask({ y: y, x: x })) {
                        bit = !bit;
                    }
                    currentByte = pushBit(bit, currentByte);
                    if (bitsRead === 8) { // Whole bytes
                        codewords.push(currentByte);
                        bitsRead = 0;
                        currentByte = 0;
                    }
                }
            }
        }
        readingUp = !readingUp;
    }
    return codewords;
}
function readVersion(matrix) {
    var dimension = matrix.height;
    var provisionalVersion = Math.floor((dimension - 17) / 4);
    if (provisionalVersion <= 6) { // 6 and under dont have version info in the QR code
        return version_1.VERSIONS[provisionalVersion - 1];
    }
    var topRightVersionBits = 0;
    for (var y = 5; y >= 0; y--) {
        for (var x = dimension - 9; x >= dimension - 11; x--) {
            topRightVersionBits = pushBit(matrix.get(x, y), topRightVersionBits);
        }
    }
    var bottomLeftVersionBits = 0;
    for (var x = 5; x >= 0; x--) {
        for (var y = dimension - 9; y >= dimension - 11; y--) {
            bottomLeftVersionBits = pushBit(matrix.get(x, y), bottomLeftVersionBits);
        }
    }
    var bestDifference = Infinity;
    var bestVersion;
    for (var _i = 0, VERSIONS_1 = version_1.VERSIONS; _i < VERSIONS_1.length; _i++) {
        var version = VERSIONS_1[_i];
        if (version.infoBits === topRightVersionBits || version.infoBits === bottomLeftVersionBits) {
            return version;
        }
        var difference = numBitsDiffering(topRightVersionBits, version.infoBits);
        if (difference < bestDifference) {
            bestVersion = version;
            bestDifference = difference;
        }
        difference = numBitsDiffering(bottomLeftVersionBits, version.infoBits);
        if (difference < bestDifference) {
            bestVersion = version;
            bestDifference = difference;
        }
    }
    // We can tolerate up to 3 bits of error since no two version info codewords will
    // differ in less than 8 bits.
    if (bestDifference <= 3) {
        return bestVersion;
    }
}
function readFormatInformation(matrix) {
    var topLeftFormatInfoBits = 0;
    for (var x = 0; x <= 8; x++) {
        if (x !== 6) { // Skip timing pattern bit
            topLeftFormatInfoBits = pushBit(matrix.get(x, 8), topLeftFormatInfoBits);
        }
    }
    for (var y = 7; y >= 0; y--) {
        if (y !== 6) { // Skip timing pattern bit
            topLeftFormatInfoBits = pushBit(matrix.get(8, y), topLeftFormatInfoBits);
        }
    }
    var dimension = matrix.height;
    var topRightBottomRightFormatInfoBits = 0;
    for (var y = dimension - 1; y >= dimension - 7; y--) { // bottom left
        topRightBottomRightFormatInfoBits = pushBit(matrix.get(8, y), topRightBottomRightFormatInfoBits);
    }
    for (var x = dimension - 8; x < dimension; x++) { // top right
        topRightBottomRightFormatInfoBits = pushBit(matrix.get(x, 8), topRightBottomRightFormatInfoBits);
    }
    var bestDifference = Infinity;
    var bestFormatInfo = null;
    for (var _i = 0, FORMAT_INFO_TABLE_1 = FORMAT_INFO_TABLE; _i < FORMAT_INFO_TABLE_1.length; _i++) {
        var _a = FORMAT_INFO_TABLE_1[_i], bits = _a.bits, formatInfo = _a.formatInfo;
        if (bits === topLeftFormatInfoBits || bits === topRightBottomRightFormatInfoBits) {
            return formatInfo;
        }
        var difference = numBitsDiffering(topLeftFormatInfoBits, bits);
        if (difference < bestDifference) {
            bestFormatInfo = formatInfo;
            bestDifference = difference;
        }
        if (topLeftFormatInfoBits !== topRightBottomRightFormatInfoBits) { // also try the other option
            difference = numBitsDiffering(topRightBottomRightFormatInfoBits, bits);
            if (difference < bestDifference) {
                bestFormatInfo = formatInfo;
                bestDifference = difference;
            }
        }
    }
    // Hamming distance of the 32 masked codes is 7, by construction, so <= 3 bits differing means we found a match
    if (bestDifference <= 3) {
        return bestFormatInfo;
    }
    return null;
}
function getDataBlocks(codewords, version, ecLevel) {
    var ecInfo = version.errorCorrectionLevels[ecLevel];
    var dataBlocks = [];
    var totalCodewords = 0;
    ecInfo.ecBlocks.forEach(function (block) {
        for (var i = 0; i < block.numBlocks; i++) {
            dataBlocks.push({ numDataCodewords: block.dataCodewordsPerBlock, codewords: [] });
            totalCodewords += block.dataCodewordsPerBlock + ecInfo.ecCodewordsPerBlock;
        }
    });
    // In some cases the QR code will be malformed enough that we pull off more or less than we should.
    // If we pull off less there's nothing we can do.
    // If we pull off more we can safely truncate
    if (codewords.length < totalCodewords) {
        return null;
    }
    codewords = codewords.slice(0, totalCodewords);
    var shortBlockSize = ecInfo.ecBlocks[0].dataCodewordsPerBlock;
    // Pull codewords to fill the blocks up to the minimum size
    for (var i = 0; i < shortBlockSize; i++) {
        for (var _i = 0, dataBlocks_1 = dataBlocks; _i < dataBlocks_1.length; _i++) {
            var dataBlock = dataBlocks_1[_i];
            dataBlock.codewords.push(codewords.shift());
        }
    }
    // If there are any large blocks, pull codewords to fill the last element of those
    if (ecInfo.ecBlocks.length > 1) {
        var smallBlockCount = ecInfo.ecBlocks[0].numBlocks;
        var largeBlockCount = ecInfo.ecBlocks[1].numBlocks;
        for (var i = 0; i < largeBlockCount; i++) {
            dataBlocks[smallBlockCount + i].codewords.push(codewords.shift());
        }
    }
    // Add the rest of the codewords to the blocks. These are the error correction codewords.
    while (codewords.length > 0) {
        for (var _a = 0, dataBlocks_2 = dataBlocks; _a < dataBlocks_2.length; _a++) {
            var dataBlock = dataBlocks_2[_a];
            dataBlock.codewords.push(codewords.shift());
        }
    }
    return dataBlocks;
}
function decodeMatrix(matrix) {
    var version = readVersion(matrix);
    if (!version) {
        return null;
    }
    var formatInfo = readFormatInformation(matrix);
    if (!formatInfo) {
        return null;
    }
    var codewords = readCodewords(matrix, version, formatInfo);
    var dataBlocks = getDataBlocks(codewords, version, formatInfo.errorCorrectionLevel);
    if (!dataBlocks) {
        return null;
    }
    // Count total number of data bytes
    var totalBytes = dataBlocks.reduce(function (a, b) { return a + b.numDataCodewords; }, 0);
    var resultBytes = new Uint8ClampedArray(totalBytes);
    var resultIndex = 0;
    for (var _i = 0, dataBlocks_3 = dataBlocks; _i < dataBlocks_3.length; _i++) {
        var dataBlock = dataBlocks_3[_i];
        var correctedBytes = reedsolomon_1.decode(dataBlock.codewords, dataBlock.codewords.length - dataBlock.numDataCodewords);
        if (!correctedBytes) {
            return null;
        }
        for (var i = 0; i < dataBlock.numDataCodewords; i++) {
            resultBytes[resultIndex++] = correctedBytes[i];
        }
    }
    try {
        return decodeData_1.decode(resultBytes, version.versionNumber);
    }
    catch (_a) {
        return null;
    }
}
function decode(matrix) {
    if (matrix == null) {
        return null;
    }
    var result = decodeMatrix(matrix);
    if (result) {
        return result;
    }
    // Decoding didn't work, try mirroring the QR across the topLeft -> bottomRight line.
    for (var x = 0; x < matrix.width; x++) {
        for (var y = x + 1; y < matrix.height; y++) {
            if (matrix.get(x, y) !== matrix.get(y, x)) {
                matrix.set(x, y, !matrix.get(x, y));
                matrix.set(y, x, !matrix.get(y, x));
            }
        }
    }
    return decodeMatrix(matrix);
}
exports.decode = decode;


/***/ }),
/* 6 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
// tslint:disable:no-bitwise
var BitStream_1 = __webpack_require__(7);
var shiftJISTable_1 = __webpack_require__(8);
var Mode;
(function (Mode) {
    Mode["Numeric"] = "numeric";
    Mode["Alphanumeric"] = "alphanumeric";
    Mode["Byte"] = "byte";
    Mode["Kanji"] = "kanji";
    Mode["ECI"] = "eci";
})(Mode = exports.Mode || (exports.Mode = {}));
var ModeByte;
(function (ModeByte) {
    ModeByte[ModeByte["Terminator"] = 0] = "Terminator";
    ModeByte[ModeByte["Numeric"] = 1] = "Numeric";
    ModeByte[ModeByte["Alphanumeric"] = 2] = "Alphanumeric";
    ModeByte[ModeByte["Byte"] = 4] = "Byte";
    ModeByte[ModeByte["Kanji"] = 8] = "Kanji";
    ModeByte[ModeByte["ECI"] = 7] = "ECI";
    // StructuredAppend = 0x3,
    // FNC1FirstPosition = 0x5,
    // FNC1SecondPosition = 0x9,
})(ModeByte || (ModeByte = {}));
function decodeNumeric(stream, size) {
    var bytes = [];
    var text = "";
    var characterCountSize = [10, 12, 14][size];
    var length = stream.readBits(characterCountSize);
    // Read digits in groups of 3
    while (length >= 3) {
        var num = stream.readBits(10);
        if (num >= 1000) {
            throw new Error("Invalid numeric value above 999");
        }
        var a = Math.floor(num / 100);
        var b = Math.floor(num / 10) % 10;
        var c = num % 10;
        bytes.push(48 + a, 48 + b, 48 + c);
        text += a.toString() + b.toString() + c.toString();
        length -= 3;
    }
    // If the number of digits aren't a multiple of 3, the remaining digits are special cased.
    if (length === 2) {
        var num = stream.readBits(7);
        if (num >= 100) {
            throw new Error("Invalid numeric value above 99");
        }
        var a = Math.floor(num / 10);
        var b = num % 10;
        bytes.push(48 + a, 48 + b);
        text += a.toString() + b.toString();
    }
    else if (length === 1) {
        var num = stream.readBits(4);
        if (num >= 10) {
            throw new Error("Invalid numeric value above 9");
        }
        bytes.push(48 + num);
        text += num.toString();
    }
    return { bytes: bytes, text: text };
}
var AlphanumericCharacterCodes = [
    "0", "1", "2", "3", "4", "5", "6", "7", "8",
    "9", "A", "B", "C", "D", "E", "F", "G", "H",
    "I", "J", "K", "L", "M", "N", "O", "P", "Q",
    "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
    " ", "$", "%", "*", "+", "-", ".", "/", ":",
];
function decodeAlphanumeric(stream, size) {
    var bytes = [];
    var text = "";
    var characterCountSize = [9, 11, 13][size];
    var length = stream.readBits(characterCountSize);
    while (length >= 2) {
        var v = stream.readBits(11);
        var a = Math.floor(v / 45);
        var b = v % 45;
        bytes.push(AlphanumericCharacterCodes[a].charCodeAt(0), AlphanumericCharacterCodes[b].charCodeAt(0));
        text += AlphanumericCharacterCodes[a] + AlphanumericCharacterCodes[b];
        length -= 2;
    }
    if (length === 1) {
        var a = stream.readBits(6);
        bytes.push(AlphanumericCharacterCodes[a].charCodeAt(0));
        text += AlphanumericCharacterCodes[a];
    }
    return { bytes: bytes, text: text };
}
function decodeByte(stream, size) {
    var bytes = [];
    var text = "";
    var characterCountSize = [8, 16, 16][size];
    var length = stream.readBits(characterCountSize);
    for (var i = 0; i < length; i++) {
        var b = stream.readBits(8);
        bytes.push(b);
    }
    try {
        text += decodeURIComponent(bytes.map(function (b) { return "%" + ("0" + b.toString(16)).substr(-2); }).join(""));
    }
    catch (_a) {
        // failed to decode
    }
    return { bytes: bytes, text: text };
}
function decodeKanji(stream, size) {
    var bytes = [];
    var text = "";
    var characterCountSize = [8, 10, 12][size];
    var length = stream.readBits(characterCountSize);
    for (var i = 0; i < length; i++) {
        var k = stream.readBits(13);
        var c = (Math.floor(k / 0xC0) << 8) | (k % 0xC0);
        if (c < 0x1F00) {
            c += 0x8140;
        }
        else {
            c += 0xC140;
        }
        bytes.push(c >> 8, c & 0xFF);
        text += String.fromCharCode(shiftJISTable_1.shiftJISTable[c]);
    }
    return { bytes: bytes, text: text };
}
function decode(data, version) {
    var _a, _b, _c, _d;
    var stream = new BitStream_1.BitStream(data);
    // There are 3 'sizes' based on the version. 1-9 is small (0), 10-26 is medium (1) and 27-40 is large (2).
    var size = version <= 9 ? 0 : version <= 26 ? 1 : 2;
    var result = {
        text: "",
        bytes: [],
        chunks: [],
        version: version,
    };
    while (stream.available() >= 4) {
        var mode = stream.readBits(4);
        if (mode === ModeByte.Terminator) {
            return result;
        }
        else if (mode === ModeByte.ECI) {
            if (stream.readBits(1) === 0) {
                result.chunks.push({
                    type: Mode.ECI,
                    assignmentNumber: stream.readBits(7),
                });
            }
            else if (stream.readBits(1) === 0) {
                result.chunks.push({
                    type: Mode.ECI,
                    assignmentNumber: stream.readBits(14),
                });
            }
            else if (stream.readBits(1) === 0) {
                result.chunks.push({
                    type: Mode.ECI,
                    assignmentNumber: stream.readBits(21),
                });
            }
            else {
                // ECI data seems corrupted
                result.chunks.push({
                    type: Mode.ECI,
                    assignmentNumber: -1,
                });
            }
        }
        else if (mode === ModeByte.Numeric) {
            var numericResult = decodeNumeric(stream, size);
            result.text += numericResult.text;
            (_a = result.bytes).push.apply(_a, numericResult.bytes);
            result.chunks.push({
                type: Mode.Numeric,
                text: numericResult.text,
            });
        }
        else if (mode === ModeByte.Alphanumeric) {
            var alphanumericResult = decodeAlphanumeric(stream, size);
            result.text += alphanumericResult.text;
            (_b = result.bytes).push.apply(_b, alphanumericResult.bytes);
            result.chunks.push({
                type: Mode.Alphanumeric,
                text: alphanumericResult.text,
            });
        }
        else if (mode === ModeByte.Byte) {
            var byteResult = decodeByte(stream, size);
            result.text += byteResult.text;
            (_c = result.bytes).push.apply(_c, byteResult.bytes);
            result.chunks.push({
                type: Mode.Byte,
                bytes: byteResult.bytes,
                text: byteResult.text,
            });
        }
        else if (mode === ModeByte.Kanji) {
            var kanjiResult = decodeKanji(stream, size);
            result.text += kanjiResult.text;
            (_d = result.bytes).push.apply(_d, kanjiResult.bytes);
            result.chunks.push({
                type: Mode.Kanji,
                bytes: kanjiResult.bytes,
                text: kanjiResult.text,
            });
        }
    }
    // If there is no data left, or the remaining bits are all 0, then that counts as a termination marker
    if (stream.available() === 0 || stream.readBits(stream.available()) === 0) {
        return result;
    }
}
exports.decode = decode;


/***/ }),
/* 7 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// tslint:disable:no-bitwise
Object.defineProperty(exports, "__esModule", { value: true });
var BitStream = /** @class */ (function () {
    function BitStream(bytes) {
        this.byteOffset = 0;
        this.bitOffset = 0;
        this.bytes = bytes;
    }
    BitStream.prototype.readBits = function (numBits) {
        if (numBits < 1 || numBits > 32 || numBits > this.available()) {
            throw new Error("Cannot read " + numBits.toString() + " bits");
        }
        var result = 0;
        // First, read remainder from current byte
        if (this.bitOffset > 0) {
            var bitsLeft = 8 - this.bitOffset;
            var toRead = numBits < bitsLeft ? numBits : bitsLeft;
            var bitsToNotRead = bitsLeft - toRead;
            var mask = (0xFF >> (8 - toRead)) << bitsToNotRead;
            result = (this.bytes[this.byteOffset] & mask) >> bitsToNotRead;
            numBits -= toRead;
            this.bitOffset += toRead;
            if (this.bitOffset === 8) {
                this.bitOffset = 0;
                this.byteOffset++;
            }
        }
        // Next read whole bytes
        if (numBits > 0) {
            while (numBits >= 8) {
                result = (result << 8) | (this.bytes[this.byteOffset] & 0xFF);
                this.byteOffset++;
                numBits -= 8;
            }
            // Finally read a partial byte
            if (numBits > 0) {
                var bitsToNotRead = 8 - numBits;
                var mask = (0xFF >> bitsToNotRead) << bitsToNotRead;
                result = (result << numBits) | ((this.bytes[this.byteOffset] & mask) >> bitsToNotRead);
                this.bitOffset += numBits;
            }
        }
        return result;
    };
    BitStream.prototype.available = function () {
        return 8 * (this.bytes.length - this.byteOffset) - this.bitOffset;
    };
    return BitStream;
}());
exports.BitStream = BitStream;


/***/ }),
/* 8 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
exports.shiftJISTable = {
    0x20: 0x0020,
    0x21: 0x0021,
    0x22: 0x0022,
    0x23: 0x0023,
    0x24: 0x0024,
    0x25: 0x0025,
    0x26: 0x0026,
    0x27: 0x0027,
    0x28: 0x0028,
    0x29: 0x0029,
    0x2A: 0x002A,
    0x2B: 0x002B,
    0x2C: 0x002C,
    0x2D: 0x002D,
    0x2E: 0x002E,
    0x2F: 0x002F,
    0x30: 0x0030,
    0x31: 0x0031,
    0x32: 0x0032,
    0x33: 0x0033,
    0x34: 0x0034,
    0x35: 0x0035,
    0x36: 0x0036,
    0x37: 0x0037,
    0x38: 0x0038,
    0x39: 0x0039,
    0x3A: 0x003A,
    0x3B: 0x003B,
    0x3C: 0x003C,
    0x3D: 0x003D,
    0x3E: 0x003E,
    0x3F: 0x003F,
    0x40: 0x0040,
    0x41: 0x0041,
    0x42: 0x0042,
    0x43: 0x0043,
    0x44: 0x0044,
    0x45: 0x0045,
    0x46: 0x0046,
    0x47: 0x0047,
    0x48: 0x0048,
    0x49: 0x0049,
    0x4A: 0x004A,
    0x4B: 0x004B,
    0x4C: 0x004C,
    0x4D: 0x004D,
    0x4E: 0x004E,
    0x4F: 0x004F,
    0x50: 0x0050,
    0x51: 0x0051,
    0x52: 0x0052,
    0x53: 0x0053,
    0x54: 0x0054,
    0x55: 0x0055,
    0x56: 0x0056,
    0x57: 0x0057,
    0x58: 0x0058,
    0x59: 0x0059,
    0x5A: 0x005A,
    0x5B: 0x005B,
    0x5C: 0x00A5,
    0x5D: 0x005D,
    0x5E: 0x005E,
    0x5F: 0x005F,
    0x60: 0x0060,
    0x61: 0x0061,
    0x62: 0x0062,
    0x63: 0x0063,
    0x64: 0x0064,
    0x65: 0x0065,
    0x66: 0x0066,
    0x67: 0x0067,
    0x68: 0x0068,
    0x69: 0x0069,
    0x6A: 0x006A,
    0x6B: 0x006B,
    0x6C: 0x006C,
    0x6D: 0x006D,
    0x6E: 0x006E,
    0x6F: 0x006F,
    0x70: 0x0070,
    0x71: 0x0071,
    0x72: 0x0072,
    0x73: 0x0073,
    0x74: 0x0074,
    0x75: 0x0075,
    0x76: 0x0076,
    0x77: 0x0077,
    0x78: 0x0078,
    0x79: 0x0079,
    0x7A: 0x007A,
    0x7B: 0x007B,
    0x7C: 0x007C,
    0x7D: 0x007D,
    0x7E: 0x203E,
    0x8140: 0x3000,
    0x8141: 0x3001,
    0x8142: 0x3002,
    0x8143: 0xFF0C,
    0x8144: 0xFF0E,
    0x8145: 0x30FB,
    0x8146: 0xFF1A,
    0x8147: 0xFF1B,
    0x8148: 0xFF1F,
    0x8149: 0xFF01,
    0x814A: 0x309B,
    0x814B: 0x309C,
    0x814C: 0x00B4,
    0x814D: 0xFF40,
    0x814E: 0x00A8,
    0x814F: 0xFF3E,
    0x8150: 0xFFE3,
    0x8151: 0xFF3F,
    0x8152: 0x30FD,
    0x8153: 0x30FE,
    0x8154: 0x309D,
    0x8155: 0x309E,
    0x8156: 0x3003,
    0x8157: 0x4EDD,
    0x8158: 0x3005,
    0x8159: 0x3006,
    0x815A: 0x3007,
    0x815B: 0x30FC,
    0x815C: 0x2015,
    0x815D: 0x2010,
    0x815E: 0xFF0F,
    0x815F: 0x005C,
    0x8160: 0x301C,
    0x8161: 0x2016,
    0x8162: 0xFF5C,
    0x8163: 0x2026,
    0x8164: 0x2025,
    0x8165: 0x2018,
    0x8166: 0x2019,
    0x8167: 0x201C,
    0x8168: 0x201D,
    0x8169: 0xFF08,
    0x816A: 0xFF09,
    0x816B: 0x3014,
    0x816C: 0x3015,
    0x816D: 0xFF3B,
    0x816E: 0xFF3D,
    0x816F: 0xFF5B,
    0x8170: 0xFF5D,
    0x8171: 0x3008,
    0x8172: 0x3009,
    0x8173: 0x300A,
    0x8174: 0x300B,
    0x8175: 0x300C,
    0x8176: 0x300D,
    0x8177: 0x300E,
    0x8178: 0x300F,
    0x8179: 0x3010,
    0x817A: 0x3011,
    0x817B: 0xFF0B,
    0x817C: 0x2212,
    0x817D: 0x00B1,
    0x817E: 0x00D7,
    0x8180: 0x00F7,
    0x8181: 0xFF1D,
    0x8182: 0x2260,
    0x8183: 0xFF1C,
    0x8184: 0xFF1E,
    0x8185: 0x2266,
    0x8186: 0x2267,
    0x8187: 0x221E,
    0x8188: 0x2234,
    0x8189: 0x2642,
    0x818A: 0x2640,
    0x818B: 0x00B0,
    0x818C: 0x2032,
    0x818D: 0x2033,
    0x818E: 0x2103,
    0x818F: 0xFFE5,
    0x8190: 0xFF04,
    0x8191: 0x00A2,
    0x8192: 0x00A3,
    0x8193: 0xFF05,
    0x8194: 0xFF03,
    0x8195: 0xFF06,
    0x8196: 0xFF0A,
    0x8197: 0xFF20,
    0x8198: 0x00A7,
    0x8199: 0x2606,
    0x819A: 0x2605,
    0x819B: 0x25CB,
    0x819C: 0x25CF,
    0x819D: 0x25CE,
    0x819E: 0x25C7,
    0x819F: 0x25C6,
    0x81A0: 0x25A1,
    0x81A1: 0x25A0,
    0x81A2: 0x25B3,
    0x81A3: 0x25B2,
    0x81A4: 0x25BD,
    0x81A5: 0x25BC,
    0x81A6: 0x203B,
    0x81A7: 0x3012,
    0x81A8: 0x2192,
    0x81A9: 0x2190,
    0x81AA: 0x2191,
    0x81AB: 0x2193,
    0x81AC: 0x3013,
    0x81B8: 0x2208,
    0x81B9: 0x220B,
    0x81BA: 0x2286,
    0x81BB: 0x2287,
    0x81BC: 0x2282,
    0x81BD: 0x2283,
    0x81BE: 0x222A,
    0x81BF: 0x2229,
    0x81C8: 0x2227,
    0x81C9: 0x2228,
    0x81CA: 0x00AC,
    0x81CB: 0x21D2,
    0x81CC: 0x21D4,
    0x81CD: 0x2200,
    0x81CE: 0x2203,
    0x81DA: 0x2220,
    0x81DB: 0x22A5,
    0x81DC: 0x2312,
    0x81DD: 0x2202,
    0x81DE: 0x2207,
    0x81DF: 0x2261,
    0x81E0: 0x2252,
    0x81E1: 0x226A,
    0x81E2: 0x226B,
    0x81E3: 0x221A,
    0x81E4: 0x223D,
    0x81E5: 0x221D,
    0x81E6: 0x2235,
    0x81E7: 0x222B,
    0x81E8: 0x222C,
    0x81F0: 0x212B,
    0x81F1: 0x2030,
    0x81F2: 0x266F,
    0x81F3: 0x266D,
    0x81F4: 0x266A,
    0x81F5: 0x2020,
    0x81F6: 0x2021,
    0x81F7: 0x00B6,
    0x81FC: 0x25EF,
    0x824F: 0xFF10,
    0x8250: 0xFF11,
    0x8251: 0xFF12,
    0x8252: 0xFF13,
    0x8253: 0xFF14,
    0x8254: 0xFF15,
    0x8255: 0xFF16,
    0x8256: 0xFF17,
    0x8257: 0xFF18,
    0x8258: 0xFF19,
    0x8260: 0xFF21,
    0x8261: 0xFF22,
    0x8262: 0xFF23,
    0x8263: 0xFF24,
    0x8264: 0xFF25,
    0x8265: 0xFF26,
    0x8266: 0xFF27,
    0x8267: 0xFF28,
    0x8268: 0xFF29,
    0x8269: 0xFF2A,
    0x826A: 0xFF2B,
    0x826B: 0xFF2C,
    0x826C: 0xFF2D,
    0x826D: 0xFF2E,
    0x826E: 0xFF2F,
    0x826F: 0xFF30,
    0x8270: 0xFF31,
    0x8271: 0xFF32,
    0x8272: 0xFF33,
    0x8273: 0xFF34,
    0x8274: 0xFF35,
    0x8275: 0xFF36,
    0x8276: 0xFF37,
    0x8277: 0xFF38,
    0x8278: 0xFF39,
    0x8279: 0xFF3A,
    0x8281: 0xFF41,
    0x8282: 0xFF42,
    0x8283: 0xFF43,
    0x8284: 0xFF44,
    0x8285: 0xFF45,
    0x8286: 0xFF46,
    0x8287: 0xFF47,
    0x8288: 0xFF48,
    0x8289: 0xFF49,
    0x828A: 0xFF4A,
    0x828B: 0xFF4B,
    0x828C: 0xFF4C,
    0x828D: 0xFF4D,
    0x828E: 0xFF4E,
    0x828F: 0xFF4F,
    0x8290: 0xFF50,
    0x8291: 0xFF51,
    0x8292: 0xFF52,
    0x8293: 0xFF53,
    0x8294: 0xFF54,
    0x8295: 0xFF55,
    0x8296: 0xFF56,
    0x8297: 0xFF57,
    0x8298: 0xFF58,
    0x8299: 0xFF59,
    0x829A: 0xFF5A,
    0x829F: 0x3041,
    0x82A0: 0x3042,
    0x82A1: 0x3043,
    0x82A2: 0x3044,
    0x82A3: 0x3045,
    0x82A4: 0x3046,
    0x82A5: 0x3047,
    0x82A6: 0x3048,
    0x82A7: 0x3049,
    0x82A8: 0x304A,
    0x82A9: 0x304B,
    0x82AA: 0x304C,
    0x82AB: 0x304D,
    0x82AC: 0x304E,
    0x82AD: 0x304F,
    0x82AE: 0x3050,
    0x82AF: 0x3051,
    0x82B0: 0x3052,
    0x82B1: 0x3053,
    0x82B2: 0x3054,
    0x82B3: 0x3055,
    0x82B4: 0x3056,
    0x82B5: 0x3057,
    0x82B6: 0x3058,
    0x82B7: 0x3059,
    0x82B8: 0x305A,
    0x82B9: 0x305B,
    0x82BA: 0x305C,
    0x82BB: 0x305D,
    0x82BC: 0x305E,
    0x82BD: 0x305F,
    0x82BE: 0x3060,
    0x82BF: 0x3061,
    0x82C0: 0x3062,
    0x82C1: 0x3063,
    0x82C2: 0x3064,
    0x82C3: 0x3065,
    0x82C4: 0x3066,
    0x82C5: 0x3067,
    0x82C6: 0x3068,
    0x82C7: 0x3069,
    0x82C8: 0x306A,
    0x82C9: 0x306B,
    0x82CA: 0x306C,
    0x82CB: 0x306D,
    0x82CC: 0x306E,
    0x82CD: 0x306F,
    0x82CE: 0x3070,
    0x82CF: 0x3071,
    0x82D0: 0x3072,
    0x82D1: 0x3073,
    0x82D2: 0x3074,
    0x82D3: 0x3075,
    0x82D4: 0x3076,
    0x82D5: 0x3077,
    0x82D6: 0x3078,
    0x82D7: 0x3079,
    0x82D8: 0x307A,
    0x82D9: 0x307B,
    0x82DA: 0x307C,
    0x82DB: 0x307D,
    0x82DC: 0x307E,
    0x82DD: 0x307F,
    0x82DE: 0x3080,
    0x82DF: 0x3081,
    0x82E0: 0x3082,
    0x82E1: 0x3083,
    0x82E2: 0x3084,
    0x82E3: 0x3085,
    0x82E4: 0x3086,
    0x82E5: 0x3087,
    0x82E6: 0x3088,
    0x82E7: 0x3089,
    0x82E8: 0x308A,
    0x82E9: 0x308B,
    0x82EA: 0x308C,
    0x82EB: 0x308D,
    0x82EC: 0x308E,
    0x82ED: 0x308F,
    0x82EE: 0x3090,
    0x82EF: 0x3091,
    0x82F0: 0x3092,
    0x82F1: 0x3093,
    0x8340: 0x30A1,
    0x8341: 0x30A2,
    0x8342: 0x30A3,
    0x8343: 0x30A4,
    0x8344: 0x30A5,
    0x8345: 0x30A6,
    0x8346: 0x30A7,
    0x8347: 0x30A8,
    0x8348: 0x30A9,
    0x8349: 0x30AA,
    0x834A: 0x30AB,
    0x834B: 0x30AC,
    0x834C: 0x30AD,
    0x834D: 0x30AE,
    0x834E: 0x30AF,
    0x834F: 0x30B0,
    0x8350: 0x30B1,
    0x8351: 0x30B2,
    0x8352: 0x30B3,
    0x8353: 0x30B4,
    0x8354: 0x30B5,
    0x8355: 0x30B6,
    0x8356: 0x30B7,
    0x8357: 0x30B8,
    0x8358: 0x30B9,
    0x8359: 0x30BA,
    0x835A: 0x30BB,
    0x835B: 0x30BC,
    0x835C: 0x30BD,
    0x835D: 0x30BE,
    0x835E: 0x30BF,
    0x835F: 0x30C0,
    0x8360: 0x30C1,
    0x8361: 0x30C2,
    0x8362: 0x30C3,
    0x8363: 0x30C4,
    0x8364: 0x30C5,
    0x8365: 0x30C6,
    0x8366: 0x30C7,
    0x8367: 0x30C8,
    0x8368: 0x30C9,
    0x8369: 0x30CA,
    0x836A: 0x30CB,
    0x836B: 0x30CC,
    0x836C: 0x30CD,
    0x836D: 0x30CE,
    0x836E: 0x30CF,
    0x836F: 0x30D0,
    0x8370: 0x30D1,
    0x8371: 0x30D2,
    0x8372: 0x30D3,
    0x8373: 0x30D4,
    0x8374: 0x30D5,
    0x8375: 0x30D6,
    0x8376: 0x30D7,
    0x8377: 0x30D8,
    0x8378: 0x30D9,
    0x8379: 0x30DA,
    0x837A: 0x30DB,
    0x837B: 0x30DC,
    0x837C: 0x30DD,
    0x837D: 0x30DE,
    0x837E: 0x30DF,
    0x8380: 0x30E0,
    0x8381: 0x30E1,
    0x8382: 0x30E2,
    0x8383: 0x30E3,
    0x8384: 0x30E4,
    0x8385: 0x30E5,
    0x8386: 0x30E6,
    0x8387: 0x30E7,
    0x8388: 0x30E8,
    0x8389: 0x30E9,
    0x838A: 0x30EA,
    0x838B: 0x30EB,
    0x838C: 0x30EC,
    0x838D: 0x30ED,
    0x838E: 0x30EE,
    0x838F: 0x30EF,
    0x8390: 0x30F0,
    0x8391: 0x30F1,
    0x8392: 0x30F2,
    0x8393: 0x30F3,
    0x8394: 0x30F4,
    0x8395: 0x30F5,
    0x8396: 0x30F6,
    0x839F: 0x0391,
    0x83A0: 0x0392,
    0x83A1: 0x0393,
    0x83A2: 0x0394,
    0x83A3: 0x0395,
    0x83A4: 0x0396,
    0x83A5: 0x0397,
    0x83A6: 0x0398,
    0x83A7: 0x0399,
    0x83A8: 0x039A,
    0x83A9: 0x039B,
    0x83AA: 0x039C,
    0x83AB: 0x039D,
    0x83AC: 0x039E,
    0x83AD: 0x039F,
    0x83AE: 0x03A0,
    0x83AF: 0x03A1,
    0x83B0: 0x03A3,
    0x83B1: 0x03A4,
    0x83B2: 0x03A5,
    0x83B3: 0x03A6,
    0x83B4: 0x03A7,
    0x83B5: 0x03A8,
    0x83B6: 0x03A9,
    0x83BF: 0x03B1,
    0x83C0: 0x03B2,
    0x83C1: 0x03B3,
    0x83C2: 0x03B4,
    0x83C3: 0x03B5,
    0x83C4: 0x03B6,
    0x83C5: 0x03B7,
    0x83C6: 0x03B8,
    0x83C7: 0x03B9,
    0x83C8: 0x03BA,
    0x83C9: 0x03BB,
    0x83CA: 0x03BC,
    0x83CB: 0x03BD,
    0x83CC: 0x03BE,
    0x83CD: 0x03BF,
    0x83CE: 0x03C0,
    0x83CF: 0x03C1,
    0x83D0: 0x03C3,
    0x83D1: 0x03C4,
    0x83D2: 0x03C5,
    0x83D3: 0x03C6,
    0x83D4: 0x03C7,
    0x83D5: 0x03C8,
    0x83D6: 0x03C9,
    0x8440: 0x0410,
    0x8441: 0x0411,
    0x8442: 0x0412,
    0x8443: 0x0413,
    0x8444: 0x0414,
    0x8445: 0x0415,
    0x8446: 0x0401,
    0x8447: 0x0416,
    0x8448: 0x0417,
    0x8449: 0x0418,
    0x844A: 0x0419,
    0x844B: 0x041A,
    0x844C: 0x041B,
    0x844D: 0x041C,
    0x844E: 0x041D,
    0x844F: 0x041E,
    0x8450: 0x041F,
    0x8451: 0x0420,
    0x8452: 0x0421,
    0x8453: 0x0422,
    0x8454: 0x0423,
    0x8455: 0x0424,
    0x8456: 0x0425,
    0x8457: 0x0426,
    0x8458: 0x0427,
    0x8459: 0x0428,
    0x845A: 0x0429,
    0x845B: 0x042A,
    0x845C: 0x042B,
    0x845D: 0x042C,
    0x845E: 0x042D,
    0x845F: 0x042E,
    0x8460: 0x042F,
    0x8470: 0x0430,
    0x8471: 0x0431,
    0x8472: 0x0432,
    0x8473: 0x0433,
    0x8474: 0x0434,
    0x8475: 0x0435,
    0x8476: 0x0451,
    0x8477: 0x0436,
    0x8478: 0x0437,
    0x8479: 0x0438,
    0x847A: 0x0439,
    0x847B: 0x043A,
    0x847C: 0x043B,
    0x847D: 0x043C,
    0x847E: 0x043D,
    0x8480: 0x043E,
    0x8481: 0x043F,
    0x8482: 0x0440,
    0x8483: 0x0441,
    0x8484: 0x0442,
    0x8485: 0x0443,
    0x8486: 0x0444,
    0x8487: 0x0445,
    0x8488: 0x0446,
    0x8489: 0x0447,
    0x848A: 0x0448,
    0x848B: 0x0449,
    0x848C: 0x044A,
    0x848D: 0x044B,
    0x848E: 0x044C,
    0x848F: 0x044D,
    0x8490: 0x044E,
    0x8491: 0x044F,
    0x849F: 0x2500,
    0x84A0: 0x2502,
    0x84A1: 0x250C,
    0x84A2: 0x2510,
    0x84A3: 0x2518,
    0x84A4: 0x2514,
    0x84A5: 0x251C,
    0x84A6: 0x252C,
    0x84A7: 0x2524,
    0x84A8: 0x2534,
    0x84A9: 0x253C,
    0x84AA: 0x2501,
    0x84AB: 0x2503,
    0x84AC: 0x250F,
    0x84AD: 0x2513,
    0x84AE: 0x251B,
    0x84AF: 0x2517,
    0x84B0: 0x2523,
    0x84B1: 0x2533,
    0x84B2: 0x252B,
    0x84B3: 0x253B,
    0x84B4: 0x254B,
    0x84B5: 0x2520,
    0x84B6: 0x252F,
    0x84B7: 0x2528,
    0x84B8: 0x2537,
    0x84B9: 0x253F,
    0x84BA: 0x251D,
    0x84BB: 0x2530,
    0x84BC: 0x2525,
    0x84BD: 0x2538,
    0x84BE: 0x2542,
    0x889F: 0x4E9C,
    0x88A0: 0x5516,
    0x88A1: 0x5A03,
    0x88A2: 0x963F,
    0x88A3: 0x54C0,
    0x88A4: 0x611B,
    0x88A5: 0x6328,
    0x88A6: 0x59F6,
    0x88A7: 0x9022,
    0x88A8: 0x8475,
    0x88A9: 0x831C,
    0x88AA: 0x7A50,
    0x88AB: 0x60AA,
    0x88AC: 0x63E1,
    0x88AD: 0x6E25,
    0x88AE: 0x65ED,
    0x88AF: 0x8466,
    0x88B0: 0x82A6,
    0x88B1: 0x9BF5,
    0x88B2: 0x6893,
    0x88B3: 0x5727,
    0x88B4: 0x65A1,
    0x88B5: 0x6271,
    0x88B6: 0x5B9B,
    0x88B7: 0x59D0,
    0x88B8: 0x867B,
    0x88B9: 0x98F4,
    0x88BA: 0x7D62,
    0x88BB: 0x7DBE,
    0x88BC: 0x9B8E,
    0x88BD: 0x6216,
    0x88BE: 0x7C9F,
    0x88BF: 0x88B7,
    0x88C0: 0x5B89,
    0x88C1: 0x5EB5,
    0x88C2: 0x6309,
    0x88C3: 0x6697,
    0x88C4: 0x6848,
    0x88C5: 0x95C7,
    0x88C6: 0x978D,
    0x88C7: 0x674F,
    0x88C8: 0x4EE5,
    0x88C9: 0x4F0A,
    0x88CA: 0x4F4D,
    0x88CB: 0x4F9D,
    0x88CC: 0x5049,
    0x88CD: 0x56F2,
    0x88CE: 0x5937,
    0x88CF: 0x59D4,
    0x88D0: 0x5A01,
    0x88D1: 0x5C09,
    0x88D2: 0x60DF,
    0x88D3: 0x610F,
    0x88D4: 0x6170,
    0x88D5: 0x6613,
    0x88D6: 0x6905,
    0x88D7: 0x70BA,
    0x88D8: 0x754F,
    0x88D9: 0x7570,
    0x88DA: 0x79FB,
    0x88DB: 0x7DAD,
    0x88DC: 0x7DEF,
    0x88DD: 0x80C3,
    0x88DE: 0x840E,
    0x88DF: 0x8863,
    0x88E0: 0x8B02,
    0x88E1: 0x9055,
    0x88E2: 0x907A,
    0x88E3: 0x533B,
    0x88E4: 0x4E95,
    0x88E5: 0x4EA5,
    0x88E6: 0x57DF,
    0x88E7: 0x80B2,
    0x88E8: 0x90C1,
    0x88E9: 0x78EF,
    0x88EA: 0x4E00,
    0x88EB: 0x58F1,
    0x88EC: 0x6EA2,
    0x88ED: 0x9038,
    0x88EE: 0x7A32,
    0x88EF: 0x8328,
    0x88F0: 0x828B,
    0x88F1: 0x9C2F,
    0x88F2: 0x5141,
    0x88F3: 0x5370,
    0x88F4: 0x54BD,
    0x88F5: 0x54E1,
    0x88F6: 0x56E0,
    0x88F7: 0x59FB,
    0x88F8: 0x5F15,
    0x88F9: 0x98F2,
    0x88FA: 0x6DEB,
    0x88FB: 0x80E4,
    0x88FC: 0x852D,
    0x8940: 0x9662,
    0x8941: 0x9670,
    0x8942: 0x96A0,
    0x8943: 0x97FB,
    0x8944: 0x540B,
    0x8945: 0x53F3,
    0x8946: 0x5B87,
    0x8947: 0x70CF,
    0x8948: 0x7FBD,
    0x8949: 0x8FC2,
    0x894A: 0x96E8,
    0x894B: 0x536F,
    0x894C: 0x9D5C,
    0x894D: 0x7ABA,
    0x894E: 0x4E11,
    0x894F: 0x7893,
    0x8950: 0x81FC,
    0x8951: 0x6E26,
    0x8952: 0x5618,
    0x8953: 0x5504,
    0x8954: 0x6B1D,
    0x8955: 0x851A,
    0x8956: 0x9C3B,
    0x8957: 0x59E5,
    0x8958: 0x53A9,
    0x8959: 0x6D66,
    0x895A: 0x74DC,
    0x895B: 0x958F,
    0x895C: 0x5642,
    0x895D: 0x4E91,
    0x895E: 0x904B,
    0x895F: 0x96F2,
    0x8960: 0x834F,
    0x8961: 0x990C,
    0x8962: 0x53E1,
    0x8963: 0x55B6,
    0x8964: 0x5B30,
    0x8965: 0x5F71,
    0x8966: 0x6620,
    0x8967: 0x66F3,
    0x8968: 0x6804,
    0x8969: 0x6C38,
    0x896A: 0x6CF3,
    0x896B: 0x6D29,
    0x896C: 0x745B,
    0x896D: 0x76C8,
    0x896E: 0x7A4E,
    0x896F: 0x9834,
    0x8970: 0x82F1,
    0x8971: 0x885B,
    0x8972: 0x8A60,
    0x8973: 0x92ED,
    0x8974: 0x6DB2,
    0x8975: 0x75AB,
    0x8976: 0x76CA,
    0x8977: 0x99C5,
    0x8978: 0x60A6,
    0x8979: 0x8B01,
    0x897A: 0x8D8A,
    0x897B: 0x95B2,
    0x897C: 0x698E,
    0x897D: 0x53AD,
    0x897E: 0x5186,
    0x8980: 0x5712,
    0x8981: 0x5830,
    0x8982: 0x5944,
    0x8983: 0x5BB4,
    0x8984: 0x5EF6,
    0x8985: 0x6028,
    0x8986: 0x63A9,
    0x8987: 0x63F4,
    0x8988: 0x6CBF,
    0x8989: 0x6F14,
    0x898A: 0x708E,
    0x898B: 0x7114,
    0x898C: 0x7159,
    0x898D: 0x71D5,
    0x898E: 0x733F,
    0x898F: 0x7E01,
    0x8990: 0x8276,
    0x8991: 0x82D1,
    0x8992: 0x8597,
    0x8993: 0x9060,
    0x8994: 0x925B,
    0x8995: 0x9D1B,
    0x8996: 0x5869,
    0x8997: 0x65BC,
    0x8998: 0x6C5A,
    0x8999: 0x7525,
    0x899A: 0x51F9,
    0x899B: 0x592E,
    0x899C: 0x5965,
    0x899D: 0x5F80,
    0x899E: 0x5FDC,
    0x899F: 0x62BC,
    0x89A0: 0x65FA,
    0x89A1: 0x6A2A,
    0x89A2: 0x6B27,
    0x89A3: 0x6BB4,
    0x89A4: 0x738B,
    0x89A5: 0x7FC1,
    0x89A6: 0x8956,
    0x89A7: 0x9D2C,
    0x89A8: 0x9D0E,
    0x89A9: 0x9EC4,
    0x89AA: 0x5CA1,
    0x89AB: 0x6C96,
    0x89AC: 0x837B,
    0x89AD: 0x5104,
    0x89AE: 0x5C4B,
    0x89AF: 0x61B6,
    0x89B0: 0x81C6,
    0x89B1: 0x6876,
    0x89B2: 0x7261,
    0x89B3: 0x4E59,
    0x89B4: 0x4FFA,
    0x89B5: 0x5378,
    0x89B6: 0x6069,
    0x89B7: 0x6E29,
    0x89B8: 0x7A4F,
    0x89B9: 0x97F3,
    0x89BA: 0x4E0B,
    0x89BB: 0x5316,
    0x89BC: 0x4EEE,
    0x89BD: 0x4F55,
    0x89BE: 0x4F3D,
    0x89BF: 0x4FA1,
    0x89C0: 0x4F73,
    0x89C1: 0x52A0,
    0x89C2: 0x53EF,
    0x89C3: 0x5609,
    0x89C4: 0x590F,
    0x89C5: 0x5AC1,
    0x89C6: 0x5BB6,
    0x89C7: 0x5BE1,
    0x89C8: 0x79D1,
    0x89C9: 0x6687,
    0x89CA: 0x679C,
    0x89CB: 0x67B6,
    0x89CC: 0x6B4C,
    0x89CD: 0x6CB3,
    0x89CE: 0x706B,
    0x89CF: 0x73C2,
    0x89D0: 0x798D,
    0x89D1: 0x79BE,
    0x89D2: 0x7A3C,
    0x89D3: 0x7B87,
    0x89D4: 0x82B1,
    0x89D5: 0x82DB,
    0x89D6: 0x8304,
    0x89D7: 0x8377,
    0x89D8: 0x83EF,
    0x89D9: 0x83D3,
    0x89DA: 0x8766,
    0x89DB: 0x8AB2,
    0x89DC: 0x5629,
    0x89DD: 0x8CA8,
    0x89DE: 0x8FE6,
    0x89DF: 0x904E,
    0x89E0: 0x971E,
    0x89E1: 0x868A,
    0x89E2: 0x4FC4,
    0x89E3: 0x5CE8,
    0x89E4: 0x6211,
    0x89E5: 0x7259,
    0x89E6: 0x753B,
    0x89E7: 0x81E5,
    0x89E8: 0x82BD,
    0x89E9: 0x86FE,
    0x89EA: 0x8CC0,
    0x89EB: 0x96C5,
    0x89EC: 0x9913,
    0x89ED: 0x99D5,
    0x89EE: 0x4ECB,
    0x89EF: 0x4F1A,
    0x89F0: 0x89E3,
    0x89F1: 0x56DE,
    0x89F2: 0x584A,
    0x89F3: 0x58CA,
    0x89F4: 0x5EFB,
    0x89F5: 0x5FEB,
    0x89F6: 0x602A,
    0x89F7: 0x6094,
    0x89F8: 0x6062,
    0x89F9: 0x61D0,
    0x89FA: 0x6212,
    0x89FB: 0x62D0,
    0x89FC: 0x6539,
    0x8A40: 0x9B41,
    0x8A41: 0x6666,
    0x8A42: 0x68B0,
    0x8A43: 0x6D77,
    0x8A44: 0x7070,
    0x8A45: 0x754C,
    0x8A46: 0x7686,
    0x8A47: 0x7D75,
    0x8A48: 0x82A5,
    0x8A49: 0x87F9,
    0x8A4A: 0x958B,
    0x8A4B: 0x968E,
    0x8A4C: 0x8C9D,
    0x8A4D: 0x51F1,
    0x8A4E: 0x52BE,
    0x8A4F: 0x5916,
    0x8A50: 0x54B3,
    0x8A51: 0x5BB3,
    0x8A52: 0x5D16,
    0x8A53: 0x6168,
    0x8A54: 0x6982,
    0x8A55: 0x6DAF,
    0x8A56: 0x788D,
    0x8A57: 0x84CB,
    0x8A58: 0x8857,
    0x8A59: 0x8A72,
    0x8A5A: 0x93A7,
    0x8A5B: 0x9AB8,
    0x8A5C: 0x6D6C,
    0x8A5D: 0x99A8,
    0x8A5E: 0x86D9,
    0x8A5F: 0x57A3,
    0x8A60: 0x67FF,
    0x8A61: 0x86CE,
    0x8A62: 0x920E,
    0x8A63: 0x5283,
    0x8A64: 0x5687,
    0x8A65: 0x5404,
    0x8A66: 0x5ED3,
    0x8A67: 0x62E1,
    0x8A68: 0x64B9,
    0x8A69: 0x683C,
    0x8A6A: 0x6838,
    0x8A6B: 0x6BBB,
    0x8A6C: 0x7372,
    0x8A6D: 0x78BA,
    0x8A6E: 0x7A6B,
    0x8A6F: 0x899A,
    0x8A70: 0x89D2,
    0x8A71: 0x8D6B,
    0x8A72: 0x8F03,
    0x8A73: 0x90ED,
    0x8A74: 0x95A3,
    0x8A75: 0x9694,
    0x8A76: 0x9769,
    0x8A77: 0x5B66,
    0x8A78: 0x5CB3,
    0x8A79: 0x697D,
    0x8A7A: 0x984D,
    0x8A7B: 0x984E,
    0x8A7C: 0x639B,
    0x8A7D: 0x7B20,
    0x8A7E: 0x6A2B,
    0x8A80: 0x6A7F,
    0x8A81: 0x68B6,
    0x8A82: 0x9C0D,
    0x8A83: 0x6F5F,
    0x8A84: 0x5272,
    0x8A85: 0x559D,
    0x8A86: 0x6070,
    0x8A87: 0x62EC,
    0x8A88: 0x6D3B,
    0x8A89: 0x6E07,
    0x8A8A: 0x6ED1,
    0x8A8B: 0x845B,
    0x8A8C: 0x8910,
    0x8A8D: 0x8F44,
    0x8A8E: 0x4E14,
    0x8A8F: 0x9C39,
    0x8A90: 0x53F6,
    0x8A91: 0x691B,
    0x8A92: 0x6A3A,
    0x8A93: 0x9784,
    0x8A94: 0x682A,
    0x8A95: 0x515C,
    0x8A96: 0x7AC3,
    0x8A97: 0x84B2,
    0x8A98: 0x91DC,
    0x8A99: 0x938C,
    0x8A9A: 0x565B,
    0x8A9B: 0x9D28,
    0x8A9C: 0x6822,
    0x8A9D: 0x8305,
    0x8A9E: 0x8431,
    0x8A9F: 0x7CA5,
    0x8AA0: 0x5208,
    0x8AA1: 0x82C5,
    0x8AA2: 0x74E6,
    0x8AA3: 0x4E7E,
    0x8AA4: 0x4F83,
    0x8AA5: 0x51A0,
    0x8AA6: 0x5BD2,
    0x8AA7: 0x520A,
    0x8AA8: 0x52D8,
    0x8AA9: 0x52E7,
    0x8AAA: 0x5DFB,
    0x8AAB: 0x559A,
    0x8AAC: 0x582A,
    0x8AAD: 0x59E6,
    0x8AAE: 0x5B8C,
    0x8AAF: 0x5B98,
    0x8AB0: 0x5BDB,
    0x8AB1: 0x5E72,
    0x8AB2: 0x5E79,
    0x8AB3: 0x60A3,
    0x8AB4: 0x611F,
    0x8AB5: 0x6163,
    0x8AB6: 0x61BE,
    0x8AB7: 0x63DB,
    0x8AB8: 0x6562,
    0x8AB9: 0x67D1,
    0x8ABA: 0x6853,
    0x8ABB: 0x68FA,
    0x8ABC: 0x6B3E,
    0x8ABD: 0x6B53,
    0x8ABE: 0x6C57,
    0x8ABF: 0x6F22,
    0x8AC0: 0x6F97,
    0x8AC1: 0x6F45,
    0x8AC2: 0x74B0,
    0x8AC3: 0x7518,
    0x8AC4: 0x76E3,
    0x8AC5: 0x770B,
    0x8AC6: 0x7AFF,
    0x8AC7: 0x7BA1,
    0x8AC8: 0x7C21,
    0x8AC9: 0x7DE9,
    0x8ACA: 0x7F36,
    0x8ACB: 0x7FF0,
    0x8ACC: 0x809D,
    0x8ACD: 0x8266,
    0x8ACE: 0x839E,
    0x8ACF: 0x89B3,
    0x8AD0: 0x8ACC,
    0x8AD1: 0x8CAB,
    0x8AD2: 0x9084,
    0x8AD3: 0x9451,
    0x8AD4: 0x9593,
    0x8AD5: 0x9591,
    0x8AD6: 0x95A2,
    0x8AD7: 0x9665,
    0x8AD8: 0x97D3,
    0x8AD9: 0x9928,
    0x8ADA: 0x8218,
    0x8ADB: 0x4E38,
    0x8ADC: 0x542B,
    0x8ADD: 0x5CB8,
    0x8ADE: 0x5DCC,
    0x8ADF: 0x73A9,
    0x8AE0: 0x764C,
    0x8AE1: 0x773C,
    0x8AE2: 0x5CA9,
    0x8AE3: 0x7FEB,
    0x8AE4: 0x8D0B,
    0x8AE5: 0x96C1,
    0x8AE6: 0x9811,
    0x8AE7: 0x9854,
    0x8AE8: 0x9858,
    0x8AE9: 0x4F01,
    0x8AEA: 0x4F0E,
    0x8AEB: 0x5371,
    0x8AEC: 0x559C,
    0x8AED: 0x5668,
    0x8AEE: 0x57FA,
    0x8AEF: 0x5947,
    0x8AF0: 0x5B09,
    0x8AF1: 0x5BC4,
    0x8AF2: 0x5C90,
    0x8AF3: 0x5E0C,
    0x8AF4: 0x5E7E,
    0x8AF5: 0x5FCC,
    0x8AF6: 0x63EE,
    0x8AF7: 0x673A,
    0x8AF8: 0x65D7,
    0x8AF9: 0x65E2,
    0x8AFA: 0x671F,
    0x8AFB: 0x68CB,
    0x8AFC: 0x68C4,
    0x8B40: 0x6A5F,
    0x8B41: 0x5E30,
    0x8B42: 0x6BC5,
    0x8B43: 0x6C17,
    0x8B44: 0x6C7D,
    0x8B45: 0x757F,
    0x8B46: 0x7948,
    0x8B47: 0x5B63,
    0x8B48: 0x7A00,
    0x8B49: 0x7D00,
    0x8B4A: 0x5FBD,
    0x8B4B: 0x898F,
    0x8B4C: 0x8A18,
    0x8B4D: 0x8CB4,
    0x8B4E: 0x8D77,
    0x8B4F: 0x8ECC,
    0x8B50: 0x8F1D,
    0x8B51: 0x98E2,
    0x8B52: 0x9A0E,
    0x8B53: 0x9B3C,
    0x8B54: 0x4E80,
    0x8B55: 0x507D,
    0x8B56: 0x5100,
    0x8B57: 0x5993,
    0x8B58: 0x5B9C,
    0x8B59: 0x622F,
    0x8B5A: 0x6280,
    0x8B5B: 0x64EC,
    0x8B5C: 0x6B3A,
    0x8B5D: 0x72A0,
    0x8B5E: 0x7591,
    0x8B5F: 0x7947,
    0x8B60: 0x7FA9,
    0x8B61: 0x87FB,
    0x8B62: 0x8ABC,
    0x8B63: 0x8B70,
    0x8B64: 0x63AC,
    0x8B65: 0x83CA,
    0x8B66: 0x97A0,
    0x8B67: 0x5409,
    0x8B68: 0x5403,
    0x8B69: 0x55AB,
    0x8B6A: 0x6854,
    0x8B6B: 0x6A58,
    0x8B6C: 0x8A70,
    0x8B6D: 0x7827,
    0x8B6E: 0x6775,
    0x8B6F: 0x9ECD,
    0x8B70: 0x5374,
    0x8B71: 0x5BA2,
    0x8B72: 0x811A,
    0x8B73: 0x8650,
    0x8B74: 0x9006,
    0x8B75: 0x4E18,
    0x8B76: 0x4E45,
    0x8B77: 0x4EC7,
    0x8B78: 0x4F11,
    0x8B79: 0x53CA,
    0x8B7A: 0x5438,
    0x8B7B: 0x5BAE,
    0x8B7C: 0x5F13,
    0x8B7D: 0x6025,
    0x8B7E: 0x6551,
    0x8B80: 0x673D,
    0x8B81: 0x6C42,
    0x8B82: 0x6C72,
    0x8B83: 0x6CE3,
    0x8B84: 0x7078,
    0x8B85: 0x7403,
    0x8B86: 0x7A76,
    0x8B87: 0x7AAE,
    0x8B88: 0x7B08,
    0x8B89: 0x7D1A,
    0x8B8A: 0x7CFE,
    0x8B8B: 0x7D66,
    0x8B8C: 0x65E7,
    0x8B8D: 0x725B,
    0x8B8E: 0x53BB,
    0x8B8F: 0x5C45,
    0x8B90: 0x5DE8,
    0x8B91: 0x62D2,
    0x8B92: 0x62E0,
    0x8B93: 0x6319,
    0x8B94: 0x6E20,
    0x8B95: 0x865A,
    0x8B96: 0x8A31,
    0x8B97: 0x8DDD,
    0x8B98: 0x92F8,
    0x8B99: 0x6F01,
    0x8B9A: 0x79A6,
    0x8B9B: 0x9B5A,
    0x8B9C: 0x4EA8,
    0x8B9D: 0x4EAB,
    0x8B9E: 0x4EAC,
    0x8B9F: 0x4F9B,
    0x8BA0: 0x4FA0,
    0x8BA1: 0x50D1,
    0x8BA2: 0x5147,
    0x8BA3: 0x7AF6,
    0x8BA4: 0x5171,
    0x8BA5: 0x51F6,
    0x8BA6: 0x5354,
    0x8BA7: 0x5321,
    0x8BA8: 0x537F,
    0x8BA9: 0x53EB,
    0x8BAA: 0x55AC,
    0x8BAB: 0x5883,
    0x8BAC: 0x5CE1,
    0x8BAD: 0x5F37,
    0x8BAE: 0x5F4A,
    0x8BAF: 0x602F,
    0x8BB0: 0x6050,
    0x8BB1: 0x606D,
    0x8BB2: 0x631F,
    0x8BB3: 0x6559,
    0x8BB4: 0x6A4B,
    0x8BB5: 0x6CC1,
    0x8BB6: 0x72C2,
    0x8BB7: 0x72ED,
    0x8BB8: 0x77EF,
    0x8BB9: 0x80F8,
    0x8BBA: 0x8105,
    0x8BBB: 0x8208,
    0x8BBC: 0x854E,
    0x8BBD: 0x90F7,
    0x8BBE: 0x93E1,
    0x8BBF: 0x97FF,
    0x8BC0: 0x9957,
    0x8BC1: 0x9A5A,
    0x8BC2: 0x4EF0,
    0x8BC3: 0x51DD,
    0x8BC4: 0x5C2D,
    0x8BC5: 0x6681,
    0x8BC6: 0x696D,
    0x8BC7: 0x5C40,
    0x8BC8: 0x66F2,
    0x8BC9: 0x6975,
    0x8BCA: 0x7389,
    0x8BCB: 0x6850,
    0x8BCC: 0x7C81,
    0x8BCD: 0x50C5,
    0x8BCE: 0x52E4,
    0x8BCF: 0x5747,
    0x8BD0: 0x5DFE,
    0x8BD1: 0x9326,
    0x8BD2: 0x65A4,
    0x8BD3: 0x6B23,
    0x8BD4: 0x6B3D,
    0x8BD5: 0x7434,
    0x8BD6: 0x7981,
    0x8BD7: 0x79BD,
    0x8BD8: 0x7B4B,
    0x8BD9: 0x7DCA,
    0x8BDA: 0x82B9,
    0x8BDB: 0x83CC,
    0x8BDC: 0x887F,
    0x8BDD: 0x895F,
    0x8BDE: 0x8B39,
    0x8BDF: 0x8FD1,
    0x8BE0: 0x91D1,
    0x8BE1: 0x541F,
    0x8BE2: 0x9280,
    0x8BE3: 0x4E5D,
    0x8BE4: 0x5036,
    0x8BE5: 0x53E5,
    0x8BE6: 0x533A,
    0x8BE7: 0x72D7,
    0x8BE8: 0x7396,
    0x8BE9: 0x77E9,
    0x8BEA: 0x82E6,
    0x8BEB: 0x8EAF,
    0x8BEC: 0x99C6,
    0x8BED: 0x99C8,
    0x8BEE: 0x99D2,
    0x8BEF: 0x5177,
    0x8BF0: 0x611A,
    0x8BF1: 0x865E,
    0x8BF2: 0x55B0,
    0x8BF3: 0x7A7A,
    0x8BF4: 0x5076,
    0x8BF5: 0x5BD3,
    0x8BF6: 0x9047,
    0x8BF7: 0x9685,
    0x8BF8: 0x4E32,
    0x8BF9: 0x6ADB,
    0x8BFA: 0x91E7,
    0x8BFB: 0x5C51,
    0x8BFC: 0x5C48,
    0x8C40: 0x6398,
    0x8C41: 0x7A9F,
    0x8C42: 0x6C93,
    0x8C43: 0x9774,
    0x8C44: 0x8F61,
    0x8C45: 0x7AAA,
    0x8C46: 0x718A,
    0x8C47: 0x9688,
    0x8C48: 0x7C82,
    0x8C49: 0x6817,
    0x8C4A: 0x7E70,
    0x8C4B: 0x6851,
    0x8C4C: 0x936C,
    0x8C4D: 0x52F2,
    0x8C4E: 0x541B,
    0x8C4F: 0x85AB,
    0x8C50: 0x8A13,
    0x8C51: 0x7FA4,
    0x8C52: 0x8ECD,
    0x8C53: 0x90E1,
    0x8C54: 0x5366,
    0x8C55: 0x8888,
    0x8C56: 0x7941,
    0x8C57: 0x4FC2,
    0x8C58: 0x50BE,
    0x8C59: 0x5211,
    0x8C5A: 0x5144,
    0x8C5B: 0x5553,
    0x8C5C: 0x572D,
    0x8C5D: 0x73EA,
    0x8C5E: 0x578B,
    0x8C5F: 0x5951,
    0x8C60: 0x5F62,
    0x8C61: 0x5F84,
    0x8C62: 0x6075,
    0x8C63: 0x6176,
    0x8C64: 0x6167,
    0x8C65: 0x61A9,
    0x8C66: 0x63B2,
    0x8C67: 0x643A,
    0x8C68: 0x656C,
    0x8C69: 0x666F,
    0x8C6A: 0x6842,
    0x8C6B: 0x6E13,
    0x8C6C: 0x7566,
    0x8C6D: 0x7A3D,
    0x8C6E: 0x7CFB,
    0x8C6F: 0x7D4C,
    0x8C70: 0x7D99,
    0x8C71: 0x7E4B,
    0x8C72: 0x7F6B,
    0x8C73: 0x830E,
    0x8C74: 0x834A,
    0x8C75: 0x86CD,
    0x8C76: 0x8A08,
    0x8C77: 0x8A63,
    0x8C78: 0x8B66,
    0x8C79: 0x8EFD,
    0x8C7A: 0x981A,
    0x8C7B: 0x9D8F,
    0x8C7C: 0x82B8,
    0x8C7D: 0x8FCE,
    0x8C7E: 0x9BE8,
    0x8C80: 0x5287,
    0x8C81: 0x621F,
    0x8C82: 0x6483,
    0x8C83: 0x6FC0,
    0x8C84: 0x9699,
    0x8C85: 0x6841,
    0x8C86: 0x5091,
    0x8C87: 0x6B20,
    0x8C88: 0x6C7A,
    0x8C89: 0x6F54,
    0x8C8A: 0x7A74,
    0x8C8B: 0x7D50,
    0x8C8C: 0x8840,
    0x8C8D: 0x8A23,
    0x8C8E: 0x6708,
    0x8C8F: 0x4EF6,
    0x8C90: 0x5039,
    0x8C91: 0x5026,
    0x8C92: 0x5065,
    0x8C93: 0x517C,
    0x8C94: 0x5238,
    0x8C95: 0x5263,
    0x8C96: 0x55A7,
    0x8C97: 0x570F,
    0x8C98: 0x5805,
    0x8C99: 0x5ACC,
    0x8C9A: 0x5EFA,
    0x8C9B: 0x61B2,
    0x8C9C: 0x61F8,
    0x8C9D: 0x62F3,
    0x8C9E: 0x6372,
    0x8C9F: 0x691C,
    0x8CA0: 0x6A29,
    0x8CA1: 0x727D,
    0x8CA2: 0x72AC,
    0x8CA3: 0x732E,
    0x8CA4: 0x7814,
    0x8CA5: 0x786F,
    0x8CA6: 0x7D79,
    0x8CA7: 0x770C,
    0x8CA8: 0x80A9,
    0x8CA9: 0x898B,
    0x8CAA: 0x8B19,
    0x8CAB: 0x8CE2,
    0x8CAC: 0x8ED2,
    0x8CAD: 0x9063,
    0x8CAE: 0x9375,
    0x8CAF: 0x967A,
    0x8CB0: 0x9855,
    0x8CB1: 0x9A13,
    0x8CB2: 0x9E78,
    0x8CB3: 0x5143,
    0x8CB4: 0x539F,
    0x8CB5: 0x53B3,
    0x8CB6: 0x5E7B,
    0x8CB7: 0x5F26,
    0x8CB8: 0x6E1B,
    0x8CB9: 0x6E90,
    0x8CBA: 0x7384,
    0x8CBB: 0x73FE,
    0x8CBC: 0x7D43,
    0x8CBD: 0x8237,
    0x8CBE: 0x8A00,
    0x8CBF: 0x8AFA,
    0x8CC0: 0x9650,
    0x8CC1: 0x4E4E,
    0x8CC2: 0x500B,
    0x8CC3: 0x53E4,
    0x8CC4: 0x547C,
    0x8CC5: 0x56FA,
    0x8CC6: 0x59D1,
    0x8CC7: 0x5B64,
    0x8CC8: 0x5DF1,
    0x8CC9: 0x5EAB,
    0x8CCA: 0x5F27,
    0x8CCB: 0x6238,
    0x8CCC: 0x6545,
    0x8CCD: 0x67AF,
    0x8CCE: 0x6E56,
    0x8CCF: 0x72D0,
    0x8CD0: 0x7CCA,
    0x8CD1: 0x88B4,
    0x8CD2: 0x80A1,
    0x8CD3: 0x80E1,
    0x8CD4: 0x83F0,
    0x8CD5: 0x864E,
    0x8CD6: 0x8A87,
    0x8CD7: 0x8DE8,
    0x8CD8: 0x9237,
    0x8CD9: 0x96C7,
    0x8CDA: 0x9867,
    0x8CDB: 0x9F13,
    0x8CDC: 0x4E94,
    0x8CDD: 0x4E92,
    0x8CDE: 0x4F0D,
    0x8CDF: 0x5348,
    0x8CE0: 0x5449,
    0x8CE1: 0x543E,
    0x8CE2: 0x5A2F,
    0x8CE3: 0x5F8C,
    0x8CE4: 0x5FA1,
    0x8CE5: 0x609F,
    0x8CE6: 0x68A7,
    0x8CE7: 0x6A8E,
    0x8CE8: 0x745A,
    0x8CE9: 0x7881,
    0x8CEA: 0x8A9E,
    0x8CEB: 0x8AA4,
    0x8CEC: 0x8B77,
    0x8CED: 0x9190,
    0x8CEE: 0x4E5E,
    0x8CEF: 0x9BC9,
    0x8CF0: 0x4EA4,
    0x8CF1: 0x4F7C,
    0x8CF2: 0x4FAF,
    0x8CF3: 0x5019,
    0x8CF4: 0x5016,
    0x8CF5: 0x5149,
    0x8CF6: 0x516C,
    0x8CF7: 0x529F,
    0x8CF8: 0x52B9,
    0x8CF9: 0x52FE,
    0x8CFA: 0x539A,
    0x8CFB: 0x53E3,
    0x8CFC: 0x5411,
    0x8D40: 0x540E,
    0x8D41: 0x5589,
    0x8D42: 0x5751,
    0x8D43: 0x57A2,
    0x8D44: 0x597D,
    0x8D45: 0x5B54,
    0x8D46: 0x5B5D,
    0x8D47: 0x5B8F,
    0x8D48: 0x5DE5,
    0x8D49: 0x5DE7,
    0x8D4A: 0x5DF7,
    0x8D4B: 0x5E78,
    0x8D4C: 0x5E83,
    0x8D4D: 0x5E9A,
    0x8D4E: 0x5EB7,
    0x8D4F: 0x5F18,
    0x8D50: 0x6052,
    0x8D51: 0x614C,
    0x8D52: 0x6297,
    0x8D53: 0x62D8,
    0x8D54: 0x63A7,
    0x8D55: 0x653B,
    0x8D56: 0x6602,
    0x8D57: 0x6643,
    0x8D58: 0x66F4,
    0x8D59: 0x676D,
    0x8D5A: 0x6821,
    0x8D5B: 0x6897,
    0x8D5C: 0x69CB,
    0x8D5D: 0x6C5F,
    0x8D5E: 0x6D2A,
    0x8D5F: 0x6D69,
    0x8D60: 0x6E2F,
    0x8D61: 0x6E9D,
    0x8D62: 0x7532,
    0x8D63: 0x7687,
    0x8D64: 0x786C,
    0x8D65: 0x7A3F,
    0x8D66: 0x7CE0,
    0x8D67: 0x7D05,
    0x8D68: 0x7D18,
    0x8D69: 0x7D5E,
    0x8D6A: 0x7DB1,
    0x8D6B: 0x8015,
    0x8D6C: 0x8003,
    0x8D6D: 0x80AF,
    0x8D6E: 0x80B1,
    0x8D6F: 0x8154,
    0x8D70: 0x818F,
    0x8D71: 0x822A,
    0x8D72: 0x8352,
    0x8D73: 0x884C,
    0x8D74: 0x8861,
    0x8D75: 0x8B1B,
    0x8D76: 0x8CA2,
    0x8D77: 0x8CFC,
    0x8D78: 0x90CA,
    0x8D79: 0x9175,
    0x8D7A: 0x9271,
    0x8D7B: 0x783F,
    0x8D7C: 0x92FC,
    0x8D7D: 0x95A4,
    0x8D7E: 0x964D,
    0x8D80: 0x9805,
    0x8D81: 0x9999,
    0x8D82: 0x9AD8,
    0x8D83: 0x9D3B,
    0x8D84: 0x525B,
    0x8D85: 0x52AB,
    0x8D86: 0x53F7,
    0x8D87: 0x5408,
    0x8D88: 0x58D5,
    0x8D89: 0x62F7,
    0x8D8A: 0x6FE0,
    0x8D8B: 0x8C6A,
    0x8D8C: 0x8F5F,
    0x8D8D: 0x9EB9,
    0x8D8E: 0x514B,
    0x8D8F: 0x523B,
    0x8D90: 0x544A,
    0x8D91: 0x56FD,
    0x8D92: 0x7A40,
    0x8D93: 0x9177,
    0x8D94: 0x9D60,
    0x8D95: 0x9ED2,
    0x8D96: 0x7344,
    0x8D97: 0x6F09,
    0x8D98: 0x8170,
    0x8D99: 0x7511,
    0x8D9A: 0x5FFD,
    0x8D9B: 0x60DA,
    0x8D9C: 0x9AA8,
    0x8D9D: 0x72DB,
    0x8D9E: 0x8FBC,
    0x8D9F: 0x6B64,
    0x8DA0: 0x9803,
    0x8DA1: 0x4ECA,
    0x8DA2: 0x56F0,
    0x8DA3: 0x5764,
    0x8DA4: 0x58BE,
    0x8DA5: 0x5A5A,
    0x8DA6: 0x6068,
    0x8DA7: 0x61C7,
    0x8DA8: 0x660F,
    0x8DA9: 0x6606,
    0x8DAA: 0x6839,
    0x8DAB: 0x68B1,
    0x8DAC: 0x6DF7,
    0x8DAD: 0x75D5,
    0x8DAE: 0x7D3A,
    0x8DAF: 0x826E,
    0x8DB0: 0x9B42,
    0x8DB1: 0x4E9B,
    0x8DB2: 0x4F50,
    0x8DB3: 0x53C9,
    0x8DB4: 0x5506,
    0x8DB5: 0x5D6F,
    0x8DB6: 0x5DE6,
    0x8DB7: 0x5DEE,
    0x8DB8: 0x67FB,
    0x8DB9: 0x6C99,
    0x8DBA: 0x7473,
    0x8DBB: 0x7802,
    0x8DBC: 0x8A50,
    0x8DBD: 0x9396,
    0x8DBE: 0x88DF,
    0x8DBF: 0x5750,
    0x8DC0: 0x5EA7,
    0x8DC1: 0x632B,
    0x8DC2: 0x50B5,
    0x8DC3: 0x50AC,
    0x8DC4: 0x518D,
    0x8DC5: 0x6700,
    0x8DC6: 0x54C9,
    0x8DC7: 0x585E,
    0x8DC8: 0x59BB,
    0x8DC9: 0x5BB0,
    0x8DCA: 0x5F69,
    0x8DCB: 0x624D,
    0x8DCC: 0x63A1,
    0x8DCD: 0x683D,
    0x8DCE: 0x6B73,
    0x8DCF: 0x6E08,
    0x8DD0: 0x707D,
    0x8DD1: 0x91C7,
    0x8DD2: 0x7280,
    0x8DD3: 0x7815,
    0x8DD4: 0x7826,
    0x8DD5: 0x796D,
    0x8DD6: 0x658E,
    0x8DD7: 0x7D30,
    0x8DD8: 0x83DC,
    0x8DD9: 0x88C1,
    0x8DDA: 0x8F09,
    0x8DDB: 0x969B,
    0x8DDC: 0x5264,
    0x8DDD: 0x5728,
    0x8DDE: 0x6750,
    0x8DDF: 0x7F6A,
    0x8DE0: 0x8CA1,
    0x8DE1: 0x51B4,
    0x8DE2: 0x5742,
    0x8DE3: 0x962A,
    0x8DE4: 0x583A,
    0x8DE5: 0x698A,
    0x8DE6: 0x80B4,
    0x8DE7: 0x54B2,
    0x8DE8: 0x5D0E,
    0x8DE9: 0x57FC,
    0x8DEA: 0x7895,
    0x8DEB: 0x9DFA,
    0x8DEC: 0x4F5C,
    0x8DED: 0x524A,
    0x8DEE: 0x548B,
    0x8DEF: 0x643E,
    0x8DF0: 0x6628,
    0x8DF1: 0x6714,
    0x8DF2: 0x67F5,
    0x8DF3: 0x7A84,
    0x8DF4: 0x7B56,
    0x8DF5: 0x7D22,
    0x8DF6: 0x932F,
    0x8DF7: 0x685C,
    0x8DF8: 0x9BAD,
    0x8DF9: 0x7B39,
    0x8DFA: 0x5319,
    0x8DFB: 0x518A,
    0x8DFC: 0x5237,
    0x8E40: 0x5BDF,
    0x8E41: 0x62F6,
    0x8E42: 0x64AE,
    0x8E43: 0x64E6,
    0x8E44: 0x672D,
    0x8E45: 0x6BBA,
    0x8E46: 0x85A9,
    0x8E47: 0x96D1,
    0x8E48: 0x7690,
    0x8E49: 0x9BD6,
    0x8E4A: 0x634C,
    0x8E4B: 0x9306,
    0x8E4C: 0x9BAB,
    0x8E4D: 0x76BF,
    0x8E4E: 0x6652,
    0x8E4F: 0x4E09,
    0x8E50: 0x5098,
    0x8E51: 0x53C2,
    0x8E52: 0x5C71,
    0x8E53: 0x60E8,
    0x8E54: 0x6492,
    0x8E55: 0x6563,
    0x8E56: 0x685F,
    0x8E57: 0x71E6,
    0x8E58: 0x73CA,
    0x8E59: 0x7523,
    0x8E5A: 0x7B97,
    0x8E5B: 0x7E82,
    0x8E5C: 0x8695,
    0x8E5D: 0x8B83,
    0x8E5E: 0x8CDB,
    0x8E5F: 0x9178,
    0x8E60: 0x9910,
    0x8E61: 0x65AC,
    0x8E62: 0x66AB,
    0x8E63: 0x6B8B,
    0x8E64: 0x4ED5,
    0x8E65: 0x4ED4,
    0x8E66: 0x4F3A,
    0x8E67: 0x4F7F,
    0x8E68: 0x523A,
    0x8E69: 0x53F8,
    0x8E6A: 0x53F2,
    0x8E6B: 0x55E3,
    0x8E6C: 0x56DB,
    0x8E6D: 0x58EB,
    0x8E6E: 0x59CB,
    0x8E6F: 0x59C9,
    0x8E70: 0x59FF,
    0x8E71: 0x5B50,
    0x8E72: 0x5C4D,
    0x8E73: 0x5E02,
    0x8E74: 0x5E2B,
    0x8E75: 0x5FD7,
    0x8E76: 0x601D,
    0x8E77: 0x6307,
    0x8E78: 0x652F,
    0x8E79: 0x5B5C,
    0x8E7A: 0x65AF,
    0x8E7B: 0x65BD,
    0x8E7C: 0x65E8,
    0x8E7D: 0x679D,
    0x8E7E: 0x6B62,
    0x8E80: 0x6B7B,
    0x8E81: 0x6C0F,
    0x8E82: 0x7345,
    0x8E83: 0x7949,
    0x8E84: 0x79C1,
    0x8E85: 0x7CF8,
    0x8E86: 0x7D19,
    0x8E87: 0x7D2B,
    0x8E88: 0x80A2,
    0x8E89: 0x8102,
    0x8E8A: 0x81F3,
    0x8E8B: 0x8996,
    0x8E8C: 0x8A5E,
    0x8E8D: 0x8A69,
    0x8E8E: 0x8A66,
    0x8E8F: 0x8A8C,
    0x8E90: 0x8AEE,
    0x8E91: 0x8CC7,
    0x8E92: 0x8CDC,
    0x8E93: 0x96CC,
    0x8E94: 0x98FC,
    0x8E95: 0x6B6F,
    0x8E96: 0x4E8B,
    0x8E97: 0x4F3C,
    0x8E98: 0x4F8D,
    0x8E99: 0x5150,
    0x8E9A: 0x5B57,
    0x8E9B: 0x5BFA,
    0x8E9C: 0x6148,
    0x8E9D: 0x6301,
    0x8E9E: 0x6642,
    0x8E9F: 0x6B21,
    0x8EA0: 0x6ECB,
    0x8EA1: 0x6CBB,
    0x8EA2: 0x723E,
    0x8EA3: 0x74BD,
    0x8EA4: 0x75D4,
    0x8EA5: 0x78C1,
    0x8EA6: 0x793A,
    0x8EA7: 0x800C,
    0x8EA8: 0x8033,
    0x8EA9: 0x81EA,
    0x8EAA: 0x8494,
    0x8EAB: 0x8F9E,
    0x8EAC: 0x6C50,
    0x8EAD: 0x9E7F,
    0x8EAE: 0x5F0F,
    0x8EAF: 0x8B58,
    0x8EB0: 0x9D2B,
    0x8EB1: 0x7AFA,
    0x8EB2: 0x8EF8,
    0x8EB3: 0x5B8D,
    0x8EB4: 0x96EB,
    0x8EB5: 0x4E03,
    0x8EB6: 0x53F1,
    0x8EB7: 0x57F7,
    0x8EB8: 0x5931,
    0x8EB9: 0x5AC9,
    0x8EBA: 0x5BA4,
    0x8EBB: 0x6089,
    0x8EBC: 0x6E7F,
    0x8EBD: 0x6F06,
    0x8EBE: 0x75BE,
    0x8EBF: 0x8CEA,
    0x8EC0: 0x5B9F,
    0x8EC1: 0x8500,
    0x8EC2: 0x7BE0,
    0x8EC3: 0x5072,
    0x8EC4: 0x67F4,
    0x8EC5: 0x829D,
    0x8EC6: 0x5C61,
    0x8EC7: 0x854A,
    0x8EC8: 0x7E1E,
    0x8EC9: 0x820E,
    0x8ECA: 0x5199,
    0x8ECB: 0x5C04,
    0x8ECC: 0x6368,
    0x8ECD: 0x8D66,
    0x8ECE: 0x659C,
    0x8ECF: 0x716E,
    0x8ED0: 0x793E,
    0x8ED1: 0x7D17,
    0x8ED2: 0x8005,
    0x8ED3: 0x8B1D,
    0x8ED4: 0x8ECA,
    0x8ED5: 0x906E,
    0x8ED6: 0x86C7,
    0x8ED7: 0x90AA,
    0x8ED8: 0x501F,
    0x8ED9: 0x52FA,
    0x8EDA: 0x5C3A,
    0x8EDB: 0x6753,
    0x8EDC: 0x707C,
    0x8EDD: 0x7235,
    0x8EDE: 0x914C,
    0x8EDF: 0x91C8,
    0x8EE0: 0x932B,
    0x8EE1: 0x82E5,
    0x8EE2: 0x5BC2,
    0x8EE3: 0x5F31,
    0x8EE4: 0x60F9,
    0x8EE5: 0x4E3B,
    0x8EE6: 0x53D6,
    0x8EE7: 0x5B88,
    0x8EE8: 0x624B,
    0x8EE9: 0x6731,
    0x8EEA: 0x6B8A,
    0x8EEB: 0x72E9,
    0x8EEC: 0x73E0,
    0x8EED: 0x7A2E,
    0x8EEE: 0x816B,
    0x8EEF: 0x8DA3,
    0x8EF0: 0x9152,
    0x8EF1: 0x9996,
    0x8EF2: 0x5112,
    0x8EF3: 0x53D7,
    0x8EF4: 0x546A,
    0x8EF5: 0x5BFF,
    0x8EF6: 0x6388,
    0x8EF7: 0x6A39,
    0x8EF8: 0x7DAC,
    0x8EF9: 0x9700,
    0x8EFA: 0x56DA,
    0x8EFB: 0x53CE,
    0x8EFC: 0x5468,
    0x8F40: 0x5B97,
    0x8F41: 0x5C31,
    0x8F42: 0x5DDE,
    0x8F43: 0x4FEE,
    0x8F44: 0x6101,
    0x8F45: 0x62FE,
    0x8F46: 0x6D32,
    0x8F47: 0x79C0,
    0x8F48: 0x79CB,
    0x8F49: 0x7D42,
    0x8F4A: 0x7E4D,
    0x8F4B: 0x7FD2,
    0x8F4C: 0x81ED,
    0x8F4D: 0x821F,
    0x8F4E: 0x8490,
    0x8F4F: 0x8846,
    0x8F50: 0x8972,
    0x8F51: 0x8B90,
    0x8F52: 0x8E74,
    0x8F53: 0x8F2F,
    0x8F54: 0x9031,
    0x8F55: 0x914B,
    0x8F56: 0x916C,
    0x8F57: 0x96C6,
    0x8F58: 0x919C,
    0x8F59: 0x4EC0,
    0x8F5A: 0x4F4F,
    0x8F5B: 0x5145,
    0x8F5C: 0x5341,
    0x8F5D: 0x5F93,
    0x8F5E: 0x620E,
    0x8F5F: 0x67D4,
    0x8F60: 0x6C41,
    0x8F61: 0x6E0B,
    0x8F62: 0x7363,
    0x8F63: 0x7E26,
    0x8F64: 0x91CD,
    0x8F65: 0x9283,
    0x8F66: 0x53D4,
    0x8F67: 0x5919,
    0x8F68: 0x5BBF,
    0x8F69: 0x6DD1,
    0x8F6A: 0x795D,
    0x8F6B: 0x7E2E,
    0x8F6C: 0x7C9B,
    0x8F6D: 0x587E,
    0x8F6E: 0x719F,
    0x8F6F: 0x51FA,
    0x8F70: 0x8853,
    0x8F71: 0x8FF0,
    0x8F72: 0x4FCA,
    0x8F73: 0x5CFB,
    0x8F74: 0x6625,
    0x8F75: 0x77AC,
    0x8F76: 0x7AE3,
    0x8F77: 0x821C,
    0x8F78: 0x99FF,
    0x8F79: 0x51C6,
    0x8F7A: 0x5FAA,
    0x8F7B: 0x65EC,
    0x8F7C: 0x696F,
    0x8F7D: 0x6B89,
    0x8F7E: 0x6DF3,
    0x8F80: 0x6E96,
    0x8F81: 0x6F64,
    0x8F82: 0x76FE,
    0x8F83: 0x7D14,
    0x8F84: 0x5DE1,
    0x8F85: 0x9075,
    0x8F86: 0x9187,
    0x8F87: 0x9806,
    0x8F88: 0x51E6,
    0x8F89: 0x521D,
    0x8F8A: 0x6240,
    0x8F8B: 0x6691,
    0x8F8C: 0x66D9,
    0x8F8D: 0x6E1A,
    0x8F8E: 0x5EB6,
    0x8F8F: 0x7DD2,
    0x8F90: 0x7F72,
    0x8F91: 0x66F8,
    0x8F92: 0x85AF,
    0x8F93: 0x85F7,
    0x8F94: 0x8AF8,
    0x8F95: 0x52A9,
    0x8F96: 0x53D9,
    0x8F97: 0x5973,
    0x8F98: 0x5E8F,
    0x8F99: 0x5F90,
    0x8F9A: 0x6055,
    0x8F9B: 0x92E4,
    0x8F9C: 0x9664,
    0x8F9D: 0x50B7,
    0x8F9E: 0x511F,
    0x8F9F: 0x52DD,
    0x8FA0: 0x5320,
    0x8FA1: 0x5347,
    0x8FA2: 0x53EC,
    0x8FA3: 0x54E8,
    0x8FA4: 0x5546,
    0x8FA5: 0x5531,
    0x8FA6: 0x5617,
    0x8FA7: 0x5968,
    0x8FA8: 0x59BE,
    0x8FA9: 0x5A3C,
    0x8FAA: 0x5BB5,
    0x8FAB: 0x5C06,
    0x8FAC: 0x5C0F,
    0x8FAD: 0x5C11,
    0x8FAE: 0x5C1A,
    0x8FAF: 0x5E84,
    0x8FB0: 0x5E8A,
    0x8FB1: 0x5EE0,
    0x8FB2: 0x5F70,
    0x8FB3: 0x627F,
    0x8FB4: 0x6284,
    0x8FB5: 0x62DB,
    0x8FB6: 0x638C,
    0x8FB7: 0x6377,
    0x8FB8: 0x6607,
    0x8FB9: 0x660C,
    0x8FBA: 0x662D,
    0x8FBB: 0x6676,
    0x8FBC: 0x677E,
    0x8FBD: 0x68A2,
    0x8FBE: 0x6A1F,
    0x8FBF: 0x6A35,
    0x8FC0: 0x6CBC,
    0x8FC1: 0x6D88,
    0x8FC2: 0x6E09,
    0x8FC3: 0x6E58,
    0x8FC4: 0x713C,
    0x8FC5: 0x7126,
    0x8FC6: 0x7167,
    0x8FC7: 0x75C7,
    0x8FC8: 0x7701,
    0x8FC9: 0x785D,
    0x8FCA: 0x7901,
    0x8FCB: 0x7965,
    0x8FCC: 0x79F0,
    0x8FCD: 0x7AE0,
    0x8FCE: 0x7B11,
    0x8FCF: 0x7CA7,
    0x8FD0: 0x7D39,
    0x8FD1: 0x8096,
    0x8FD2: 0x83D6,
    0x8FD3: 0x848B,
    0x8FD4: 0x8549,
    0x8FD5: 0x885D,
    0x8FD6: 0x88F3,
    0x8FD7: 0x8A1F,
    0x8FD8: 0x8A3C,
    0x8FD9: 0x8A54,
    0x8FDA: 0x8A73,
    0x8FDB: 0x8C61,
    0x8FDC: 0x8CDE,
    0x8FDD: 0x91A4,
    0x8FDE: 0x9266,
    0x8FDF: 0x937E,
    0x8FE0: 0x9418,
    0x8FE1: 0x969C,
    0x8FE2: 0x9798,
    0x8FE3: 0x4E0A,
    0x8FE4: 0x4E08,
    0x8FE5: 0x4E1E,
    0x8FE6: 0x4E57,
    0x8FE7: 0x5197,
    0x8FE8: 0x5270,
    0x8FE9: 0x57CE,
    0x8FEA: 0x5834,
    0x8FEB: 0x58CC,
    0x8FEC: 0x5B22,
    0x8FED: 0x5E38,
    0x8FEE: 0x60C5,
    0x8FEF: 0x64FE,
    0x8FF0: 0x6761,
    0x8FF1: 0x6756,
    0x8FF2: 0x6D44,
    0x8FF3: 0x72B6,
    0x8FF4: 0x7573,
    0x8FF5: 0x7A63,
    0x8FF6: 0x84B8,
    0x8FF7: 0x8B72,
    0x8FF8: 0x91B8,
    0x8FF9: 0x9320,
    0x8FFA: 0x5631,
    0x8FFB: 0x57F4,
    0x8FFC: 0x98FE,
    0x9040: 0x62ED,
    0x9041: 0x690D,
    0x9042: 0x6B96,
    0x9043: 0x71ED,
    0x9044: 0x7E54,
    0x9045: 0x8077,
    0x9046: 0x8272,
    0x9047: 0x89E6,
    0x9048: 0x98DF,
    0x9049: 0x8755,
    0x904A: 0x8FB1,
    0x904B: 0x5C3B,
    0x904C: 0x4F38,
    0x904D: 0x4FE1,
    0x904E: 0x4FB5,
    0x904F: 0x5507,
    0x9050: 0x5A20,
    0x9051: 0x5BDD,
    0x9052: 0x5BE9,
    0x9053: 0x5FC3,
    0x9054: 0x614E,
    0x9055: 0x632F,
    0x9056: 0x65B0,
    0x9057: 0x664B,
    0x9058: 0x68EE,
    0x9059: 0x699B,
    0x905A: 0x6D78,
    0x905B: 0x6DF1,
    0x905C: 0x7533,
    0x905D: 0x75B9,
    0x905E: 0x771F,
    0x905F: 0x795E,
    0x9060: 0x79E6,
    0x9061: 0x7D33,
    0x9062: 0x81E3,
    0x9063: 0x82AF,
    0x9064: 0x85AA,
    0x9065: 0x89AA,
    0x9066: 0x8A3A,
    0x9067: 0x8EAB,
    0x9068: 0x8F9B,
    0x9069: 0x9032,
    0x906A: 0x91DD,
    0x906B: 0x9707,
    0x906C: 0x4EBA,
    0x906D: 0x4EC1,
    0x906E: 0x5203,
    0x906F: 0x5875,
    0x9070: 0x58EC,
    0x9071: 0x5C0B,
    0x9072: 0x751A,
    0x9073: 0x5C3D,
    0x9074: 0x814E,
    0x9075: 0x8A0A,
    0x9076: 0x8FC5,
    0x9077: 0x9663,
    0x9078: 0x976D,
    0x9079: 0x7B25,
    0x907A: 0x8ACF,
    0x907B: 0x9808,
    0x907C: 0x9162,
    0x907D: 0x56F3,
    0x907E: 0x53A8,
    0x9080: 0x9017,
    0x9081: 0x5439,
    0x9082: 0x5782,
    0x9083: 0x5E25,
    0x9084: 0x63A8,
    0x9085: 0x6C34,
    0x9086: 0x708A,
    0x9087: 0x7761,
    0x9088: 0x7C8B,
    0x9089: 0x7FE0,
    0x908A: 0x8870,
    0x908B: 0x9042,
    0x908C: 0x9154,
    0x908D: 0x9310,
    0x908E: 0x9318,
    0x908F: 0x968F,
    0x9090: 0x745E,
    0x9091: 0x9AC4,
    0x9092: 0x5D07,
    0x9093: 0x5D69,
    0x9094: 0x6570,
    0x9095: 0x67A2,
    0x9096: 0x8DA8,
    0x9097: 0x96DB,
    0x9098: 0x636E,
    0x9099: 0x6749,
    0x909A: 0x6919,
    0x909B: 0x83C5,
    0x909C: 0x9817,
    0x909D: 0x96C0,
    0x909E: 0x88FE,
    0x909F: 0x6F84,
    0x90A0: 0x647A,
    0x90A1: 0x5BF8,
    0x90A2: 0x4E16,
    0x90A3: 0x702C,
    0x90A4: 0x755D,
    0x90A5: 0x662F,
    0x90A6: 0x51C4,
    0x90A7: 0x5236,
    0x90A8: 0x52E2,
    0x90A9: 0x59D3,
    0x90AA: 0x5F81,
    0x90AB: 0x6027,
    0x90AC: 0x6210,
    0x90AD: 0x653F,
    0x90AE: 0x6574,
    0x90AF: 0x661F,
    0x90B0: 0x6674,
    0x90B1: 0x68F2,
    0x90B2: 0x6816,
    0x90B3: 0x6B63,
    0x90B4: 0x6E05,
    0x90B5: 0x7272,
    0x90B6: 0x751F,
    0x90B7: 0x76DB,
    0x90B8: 0x7CBE,
    0x90B9: 0x8056,
    0x90BA: 0x58F0,
    0x90BB: 0x88FD,
    0x90BC: 0x897F,
    0x90BD: 0x8AA0,
    0x90BE: 0x8A93,
    0x90BF: 0x8ACB,
    0x90C0: 0x901D,
    0x90C1: 0x9192,
    0x90C2: 0x9752,
    0x90C3: 0x9759,
    0x90C4: 0x6589,
    0x90C5: 0x7A0E,
    0x90C6: 0x8106,
    0x90C7: 0x96BB,
    0x90C8: 0x5E2D,
    0x90C9: 0x60DC,
    0x90CA: 0x621A,
    0x90CB: 0x65A5,
    0x90CC: 0x6614,
    0x90CD: 0x6790,
    0x90CE: 0x77F3,
    0x90CF: 0x7A4D,
    0x90D0: 0x7C4D,
    0x90D1: 0x7E3E,
    0x90D2: 0x810A,
    0x90D3: 0x8CAC,
    0x90D4: 0x8D64,
    0x90D5: 0x8DE1,
    0x90D6: 0x8E5F,
    0x90D7: 0x78A9,
    0x90D8: 0x5207,
    0x90D9: 0x62D9,
    0x90DA: 0x63A5,
    0x90DB: 0x6442,
    0x90DC: 0x6298,
    0x90DD: 0x8A2D,
    0x90DE: 0x7A83,
    0x90DF: 0x7BC0,
    0x90E0: 0x8AAC,
    0x90E1: 0x96EA,
    0x90E2: 0x7D76,
    0x90E3: 0x820C,
    0x90E4: 0x8749,
    0x90E5: 0x4ED9,
    0x90E6: 0x5148,
    0x90E7: 0x5343,
    0x90E8: 0x5360,
    0x90E9: 0x5BA3,
    0x90EA: 0x5C02,
    0x90EB: 0x5C16,
    0x90EC: 0x5DDD,
    0x90ED: 0x6226,
    0x90EE: 0x6247,
    0x90EF: 0x64B0,
    0x90F0: 0x6813,
    0x90F1: 0x6834,
    0x90F2: 0x6CC9,
    0x90F3: 0x6D45,
    0x90F4: 0x6D17,
    0x90F5: 0x67D3,
    0x90F6: 0x6F5C,
    0x90F7: 0x714E,
    0x90F8: 0x717D,
    0x90F9: 0x65CB,
    0x90FA: 0x7A7F,
    0x90FB: 0x7BAD,
    0x90FC: 0x7DDA,
    0x9140: 0x7E4A,
    0x9141: 0x7FA8,
    0x9142: 0x817A,
    0x9143: 0x821B,
    0x9144: 0x8239,
    0x9145: 0x85A6,
    0x9146: 0x8A6E,
    0x9147: 0x8CCE,
    0x9148: 0x8DF5,
    0x9149: 0x9078,
    0x914A: 0x9077,
    0x914B: 0x92AD,
    0x914C: 0x9291,
    0x914D: 0x9583,
    0x914E: 0x9BAE,
    0x914F: 0x524D,
    0x9150: 0x5584,
    0x9151: 0x6F38,
    0x9152: 0x7136,
    0x9153: 0x5168,
    0x9154: 0x7985,
    0x9155: 0x7E55,
    0x9156: 0x81B3,
    0x9157: 0x7CCE,
    0x9158: 0x564C,
    0x9159: 0x5851,
    0x915A: 0x5CA8,
    0x915B: 0x63AA,
    0x915C: 0x66FE,
    0x915D: 0x66FD,
    0x915E: 0x695A,
    0x915F: 0x72D9,
    0x9160: 0x758F,
    0x9161: 0x758E,
    0x9162: 0x790E,
    0x9163: 0x7956,
    0x9164: 0x79DF,
    0x9165: 0x7C97,
    0x9166: 0x7D20,
    0x9167: 0x7D44,
    0x9168: 0x8607,
    0x9169: 0x8A34,
    0x916A: 0x963B,
    0x916B: 0x9061,
    0x916C: 0x9F20,
    0x916D: 0x50E7,
    0x916E: 0x5275,
    0x916F: 0x53CC,
    0x9170: 0x53E2,
    0x9171: 0x5009,
    0x9172: 0x55AA,
    0x9173: 0x58EE,
    0x9174: 0x594F,
    0x9175: 0x723D,
    0x9176: 0x5B8B,
    0x9177: 0x5C64,
    0x9178: 0x531D,
    0x9179: 0x60E3,
    0x917A: 0x60F3,
    0x917B: 0x635C,
    0x917C: 0x6383,
    0x917D: 0x633F,
    0x917E: 0x63BB,
    0x9180: 0x64CD,
    0x9181: 0x65E9,
    0x9182: 0x66F9,
    0x9183: 0x5DE3,
    0x9184: 0x69CD,
    0x9185: 0x69FD,
    0x9186: 0x6F15,
    0x9187: 0x71E5,
    0x9188: 0x4E89,
    0x9189: 0x75E9,
    0x918A: 0x76F8,
    0x918B: 0x7A93,
    0x918C: 0x7CDF,
    0x918D: 0x7DCF,
    0x918E: 0x7D9C,
    0x918F: 0x8061,
    0x9190: 0x8349,
    0x9191: 0x8358,
    0x9192: 0x846C,
    0x9193: 0x84BC,
    0x9194: 0x85FB,
    0x9195: 0x88C5,
    0x9196: 0x8D70,
    0x9197: 0x9001,
    0x9198: 0x906D,
    0x9199: 0x9397,
    0x919A: 0x971C,
    0x919B: 0x9A12,
    0x919C: 0x50CF,
    0x919D: 0x5897,
    0x919E: 0x618E,
    0x919F: 0x81D3,
    0x91A0: 0x8535,
    0x91A1: 0x8D08,
    0x91A2: 0x9020,
    0x91A3: 0x4FC3,
    0x91A4: 0x5074,
    0x91A5: 0x5247,
    0x91A6: 0x5373,
    0x91A7: 0x606F,
    0x91A8: 0x6349,
    0x91A9: 0x675F,
    0x91AA: 0x6E2C,
    0x91AB: 0x8DB3,
    0x91AC: 0x901F,
    0x91AD: 0x4FD7,
    0x91AE: 0x5C5E,
    0x91AF: 0x8CCA,
    0x91B0: 0x65CF,
    0x91B1: 0x7D9A,
    0x91B2: 0x5352,
    0x91B3: 0x8896,
    0x91B4: 0x5176,
    0x91B5: 0x63C3,
    0x91B6: 0x5B58,
    0x91B7: 0x5B6B,
    0x91B8: 0x5C0A,
    0x91B9: 0x640D,
    0x91BA: 0x6751,
    0x91BB: 0x905C,
    0x91BC: 0x4ED6,
    0x91BD: 0x591A,
    0x91BE: 0x592A,
    0x91BF: 0x6C70,
    0x91C0: 0x8A51,
    0x91C1: 0x553E,
    0x91C2: 0x5815,
    0x91C3: 0x59A5,
    0x91C4: 0x60F0,
    0x91C5: 0x6253,
    0x91C6: 0x67C1,
    0x91C7: 0x8235,
    0x91C8: 0x6955,
    0x91C9: 0x9640,
    0x91CA: 0x99C4,
    0x91CB: 0x9A28,
    0x91CC: 0x4F53,
    0x91CD: 0x5806,
    0x91CE: 0x5BFE,
    0x91CF: 0x8010,
    0x91D0: 0x5CB1,
    0x91D1: 0x5E2F,
    0x91D2: 0x5F85,
    0x91D3: 0x6020,
    0x91D4: 0x614B,
    0x91D5: 0x6234,
    0x91D6: 0x66FF,
    0x91D7: 0x6CF0,
    0x91D8: 0x6EDE,
    0x91D9: 0x80CE,
    0x91DA: 0x817F,
    0x91DB: 0x82D4,
    0x91DC: 0x888B,
    0x91DD: 0x8CB8,
    0x91DE: 0x9000,
    0x91DF: 0x902E,
    0x91E0: 0x968A,
    0x91E1: 0x9EDB,
    0x91E2: 0x9BDB,
    0x91E3: 0x4EE3,
    0x91E4: 0x53F0,
    0x91E5: 0x5927,
    0x91E6: 0x7B2C,
    0x91E7: 0x918D,
    0x91E8: 0x984C,
    0x91E9: 0x9DF9,
    0x91EA: 0x6EDD,
    0x91EB: 0x7027,
    0x91EC: 0x5353,
    0x91ED: 0x5544,
    0x91EE: 0x5B85,
    0x91EF: 0x6258,
    0x91F0: 0x629E,
    0x91F1: 0x62D3,
    0x91F2: 0x6CA2,
    0x91F3: 0x6FEF,
    0x91F4: 0x7422,
    0x91F5: 0x8A17,
    0x91F6: 0x9438,
    0x91F7: 0x6FC1,
    0x91F8: 0x8AFE,
    0x91F9: 0x8338,
    0x91FA: 0x51E7,
    0x91FB: 0x86F8,
    0x91FC: 0x53EA,
    0x9240: 0x53E9,
    0x9241: 0x4F46,
    0x9242: 0x9054,
    0x9243: 0x8FB0,
    0x9244: 0x596A,
    0x9245: 0x8131,
    0x9246: 0x5DFD,
    0x9247: 0x7AEA,
    0x9248: 0x8FBF,
    0x9249: 0x68DA,
    0x924A: 0x8C37,
    0x924B: 0x72F8,
    0x924C: 0x9C48,
    0x924D: 0x6A3D,
    0x924E: 0x8AB0,
    0x924F: 0x4E39,
    0x9250: 0x5358,
    0x9251: 0x5606,
    0x9252: 0x5766,
    0x9253: 0x62C5,
    0x9254: 0x63A2,
    0x9255: 0x65E6,
    0x9256: 0x6B4E,
    0x9257: 0x6DE1,
    0x9258: 0x6E5B,
    0x9259: 0x70AD,
    0x925A: 0x77ED,
    0x925B: 0x7AEF,
    0x925C: 0x7BAA,
    0x925D: 0x7DBB,
    0x925E: 0x803D,
    0x925F: 0x80C6,
    0x9260: 0x86CB,
    0x9261: 0x8A95,
    0x9262: 0x935B,
    0x9263: 0x56E3,
    0x9264: 0x58C7,
    0x9265: 0x5F3E,
    0x9266: 0x65AD,
    0x9267: 0x6696,
    0x9268: 0x6A80,
    0x9269: 0x6BB5,
    0x926A: 0x7537,
    0x926B: 0x8AC7,
    0x926C: 0x5024,
    0x926D: 0x77E5,
    0x926E: 0x5730,
    0x926F: 0x5F1B,
    0x9270: 0x6065,
    0x9271: 0x667A,
    0x9272: 0x6C60,
    0x9273: 0x75F4,
    0x9274: 0x7A1A,
    0x9275: 0x7F6E,
    0x9276: 0x81F4,
    0x9277: 0x8718,
    0x9278: 0x9045,
    0x9279: 0x99B3,
    0x927A: 0x7BC9,
    0x927B: 0x755C,
    0x927C: 0x7AF9,
    0x927D: 0x7B51,
    0x927E: 0x84C4,
    0x9280: 0x9010,
    0x9281: 0x79E9,
    0x9282: 0x7A92,
    0x9283: 0x8336,
    0x9284: 0x5AE1,
    0x9285: 0x7740,
    0x9286: 0x4E2D,
    0x9287: 0x4EF2,
    0x9288: 0x5B99,
    0x9289: 0x5FE0,
    0x928A: 0x62BD,
    0x928B: 0x663C,
    0x928C: 0x67F1,
    0x928D: 0x6CE8,
    0x928E: 0x866B,
    0x928F: 0x8877,
    0x9290: 0x8A3B,
    0x9291: 0x914E,
    0x9292: 0x92F3,
    0x9293: 0x99D0,
    0x9294: 0x6A17,
    0x9295: 0x7026,
    0x9296: 0x732A,
    0x9297: 0x82E7,
    0x9298: 0x8457,
    0x9299: 0x8CAF,
    0x929A: 0x4E01,
    0x929B: 0x5146,
    0x929C: 0x51CB,
    0x929D: 0x558B,
    0x929E: 0x5BF5,
    0x929F: 0x5E16,
    0x92A0: 0x5E33,
    0x92A1: 0x5E81,
    0x92A2: 0x5F14,
    0x92A3: 0x5F35,
    0x92A4: 0x5F6B,
    0x92A5: 0x5FB4,
    0x92A6: 0x61F2,
    0x92A7: 0x6311,
    0x92A8: 0x66A2,
    0x92A9: 0x671D,
    0x92AA: 0x6F6E,
    0x92AB: 0x7252,
    0x92AC: 0x753A,
    0x92AD: 0x773A,
    0x92AE: 0x8074,
    0x92AF: 0x8139,
    0x92B0: 0x8178,
    0x92B1: 0x8776,
    0x92B2: 0x8ABF,
    0x92B3: 0x8ADC,
    0x92B4: 0x8D85,
    0x92B5: 0x8DF3,
    0x92B6: 0x929A,
    0x92B7: 0x9577,
    0x92B8: 0x9802,
    0x92B9: 0x9CE5,
    0x92BA: 0x52C5,
    0x92BB: 0x6357,
    0x92BC: 0x76F4,
    0x92BD: 0x6715,
    0x92BE: 0x6C88,
    0x92BF: 0x73CD,
    0x92C0: 0x8CC3,
    0x92C1: 0x93AE,
    0x92C2: 0x9673,
    0x92C3: 0x6D25,
    0x92C4: 0x589C,
    0x92C5: 0x690E,
    0x92C6: 0x69CC,
    0x92C7: 0x8FFD,
    0x92C8: 0x939A,
    0x92C9: 0x75DB,
    0x92CA: 0x901A,
    0x92CB: 0x585A,
    0x92CC: 0x6802,
    0x92CD: 0x63B4,
    0x92CE: 0x69FB,
    0x92CF: 0x4F43,
    0x92D0: 0x6F2C,
    0x92D1: 0x67D8,
    0x92D2: 0x8FBB,
    0x92D3: 0x8526,
    0x92D4: 0x7DB4,
    0x92D5: 0x9354,
    0x92D6: 0x693F,
    0x92D7: 0x6F70,
    0x92D8: 0x576A,
    0x92D9: 0x58F7,
    0x92DA: 0x5B2C,
    0x92DB: 0x7D2C,
    0x92DC: 0x722A,
    0x92DD: 0x540A,
    0x92DE: 0x91E3,
    0x92DF: 0x9DB4,
    0x92E0: 0x4EAD,
    0x92E1: 0x4F4E,
    0x92E2: 0x505C,
    0x92E3: 0x5075,
    0x92E4: 0x5243,
    0x92E5: 0x8C9E,
    0x92E6: 0x5448,
    0x92E7: 0x5824,
    0x92E8: 0x5B9A,
    0x92E9: 0x5E1D,
    0x92EA: 0x5E95,
    0x92EB: 0x5EAD,
    0x92EC: 0x5EF7,
    0x92ED: 0x5F1F,
    0x92EE: 0x608C,
    0x92EF: 0x62B5,
    0x92F0: 0x633A,
    0x92F1: 0x63D0,
    0x92F2: 0x68AF,
    0x92F3: 0x6C40,
    0x92F4: 0x7887,
    0x92F5: 0x798E,
    0x92F6: 0x7A0B,
    0x92F7: 0x7DE0,
    0x92F8: 0x8247,
    0x92F9: 0x8A02,
    0x92FA: 0x8AE6,
    0x92FB: 0x8E44,
    0x92FC: 0x9013,
    0x9340: 0x90B8,
    0x9341: 0x912D,
    0x9342: 0x91D8,
    0x9343: 0x9F0E,
    0x9344: 0x6CE5,
    0x9345: 0x6458,
    0x9346: 0x64E2,
    0x9347: 0x6575,
    0x9348: 0x6EF4,
    0x9349: 0x7684,
    0x934A: 0x7B1B,
    0x934B: 0x9069,
    0x934C: 0x93D1,
    0x934D: 0x6EBA,
    0x934E: 0x54F2,
    0x934F: 0x5FB9,
    0x9350: 0x64A4,
    0x9351: 0x8F4D,
    0x9352: 0x8FED,
    0x9353: 0x9244,
    0x9354: 0x5178,
    0x9355: 0x586B,
    0x9356: 0x5929,
    0x9357: 0x5C55,
    0x9358: 0x5E97,
    0x9359: 0x6DFB,
    0x935A: 0x7E8F,
    0x935B: 0x751C,
    0x935C: 0x8CBC,
    0x935D: 0x8EE2,
    0x935E: 0x985B,
    0x935F: 0x70B9,
    0x9360: 0x4F1D,
    0x9361: 0x6BBF,
    0x9362: 0x6FB1,
    0x9363: 0x7530,
    0x9364: 0x96FB,
    0x9365: 0x514E,
    0x9366: 0x5410,
    0x9367: 0x5835,
    0x9368: 0x5857,
    0x9369: 0x59AC,
    0x936A: 0x5C60,
    0x936B: 0x5F92,
    0x936C: 0x6597,
    0x936D: 0x675C,
    0x936E: 0x6E21,
    0x936F: 0x767B,
    0x9370: 0x83DF,
    0x9371: 0x8CED,
    0x9372: 0x9014,
    0x9373: 0x90FD,
    0x9374: 0x934D,
    0x9375: 0x7825,
    0x9376: 0x783A,
    0x9377: 0x52AA,
    0x9378: 0x5EA6,
    0x9379: 0x571F,
    0x937A: 0x5974,
    0x937B: 0x6012,
    0x937C: 0x5012,
    0x937D: 0x515A,
    0x937E: 0x51AC,
    0x9380: 0x51CD,
    0x9381: 0x5200,
    0x9382: 0x5510,
    0x9383: 0x5854,
    0x9384: 0x5858,
    0x9385: 0x5957,
    0x9386: 0x5B95,
    0x9387: 0x5CF6,
    0x9388: 0x5D8B,
    0x9389: 0x60BC,
    0x938A: 0x6295,
    0x938B: 0x642D,
    0x938C: 0x6771,
    0x938D: 0x6843,
    0x938E: 0x68BC,
    0x938F: 0x68DF,
    0x9390: 0x76D7,
    0x9391: 0x6DD8,
    0x9392: 0x6E6F,
    0x9393: 0x6D9B,
    0x9394: 0x706F,
    0x9395: 0x71C8,
    0x9396: 0x5F53,
    0x9397: 0x75D8,
    0x9398: 0x7977,
    0x9399: 0x7B49,
    0x939A: 0x7B54,
    0x939B: 0x7B52,
    0x939C: 0x7CD6,
    0x939D: 0x7D71,
    0x939E: 0x5230,
    0x939F: 0x8463,
    0x93A0: 0x8569,
    0x93A1: 0x85E4,
    0x93A2: 0x8A0E,
    0x93A3: 0x8B04,
    0x93A4: 0x8C46,
    0x93A5: 0x8E0F,
    0x93A6: 0x9003,
    0x93A7: 0x900F,
    0x93A8: 0x9419,
    0x93A9: 0x9676,
    0x93AA: 0x982D,
    0x93AB: 0x9A30,
    0x93AC: 0x95D8,
    0x93AD: 0x50CD,
    0x93AE: 0x52D5,
    0x93AF: 0x540C,
    0x93B0: 0x5802,
    0x93B1: 0x5C0E,
    0x93B2: 0x61A7,
    0x93B3: 0x649E,
    0x93B4: 0x6D1E,
    0x93B5: 0x77B3,
    0x93B6: 0x7AE5,
    0x93B7: 0x80F4,
    0x93B8: 0x8404,
    0x93B9: 0x9053,
    0x93BA: 0x9285,
    0x93BB: 0x5CE0,
    0x93BC: 0x9D07,
    0x93BD: 0x533F,
    0x93BE: 0x5F97,
    0x93BF: 0x5FB3,
    0x93C0: 0x6D9C,
    0x93C1: 0x7279,
    0x93C2: 0x7763,
    0x93C3: 0x79BF,
    0x93C4: 0x7BE4,
    0x93C5: 0x6BD2,
    0x93C6: 0x72EC,
    0x93C7: 0x8AAD,
    0x93C8: 0x6803,
    0x93C9: 0x6A61,
    0x93CA: 0x51F8,
    0x93CB: 0x7A81,
    0x93CC: 0x6934,
    0x93CD: 0x5C4A,
    0x93CE: 0x9CF6,
    0x93CF: 0x82EB,
    0x93D0: 0x5BC5,
    0x93D1: 0x9149,
    0x93D2: 0x701E,
    0x93D3: 0x5678,
    0x93D4: 0x5C6F,
    0x93D5: 0x60C7,
    0x93D6: 0x6566,
    0x93D7: 0x6C8C,
    0x93D8: 0x8C5A,
    0x93D9: 0x9041,
    0x93DA: 0x9813,
    0x93DB: 0x5451,
    0x93DC: 0x66C7,
    0x93DD: 0x920D,
    0x93DE: 0x5948,
    0x93DF: 0x90A3,
    0x93E0: 0x5185,
    0x93E1: 0x4E4D,
    0x93E2: 0x51EA,
    0x93E3: 0x8599,
    0x93E4: 0x8B0E,
    0x93E5: 0x7058,
    0x93E6: 0x637A,
    0x93E7: 0x934B,
    0x93E8: 0x6962,
    0x93E9: 0x99B4,
    0x93EA: 0x7E04,
    0x93EB: 0x7577,
    0x93EC: 0x5357,
    0x93ED: 0x6960,
    0x93EE: 0x8EDF,
    0x93EF: 0x96E3,
    0x93F0: 0x6C5D,
    0x93F1: 0x4E8C,
    0x93F2: 0x5C3C,
    0x93F3: 0x5F10,
    0x93F4: 0x8FE9,
    0x93F5: 0x5302,
    0x93F6: 0x8CD1,
    0x93F7: 0x8089,
    0x93F8: 0x8679,
    0x93F9: 0x5EFF,
    0x93FA: 0x65E5,
    0x93FB: 0x4E73,
    0x93FC: 0x5165,
    0x9440: 0x5982,
    0x9441: 0x5C3F,
    0x9442: 0x97EE,
    0x9443: 0x4EFB,
    0x9444: 0x598A,
    0x9445: 0x5FCD,
    0x9446: 0x8A8D,
    0x9447: 0x6FE1,
    0x9448: 0x79B0,
    0x9449: 0x7962,
    0x944A: 0x5BE7,
    0x944B: 0x8471,
    0x944C: 0x732B,
    0x944D: 0x71B1,
    0x944E: 0x5E74,
    0x944F: 0x5FF5,
    0x9450: 0x637B,
    0x9451: 0x649A,
    0x9452: 0x71C3,
    0x9453: 0x7C98,
    0x9454: 0x4E43,
    0x9455: 0x5EFC,
    0x9456: 0x4E4B,
    0x9457: 0x57DC,
    0x9458: 0x56A2,
    0x9459: 0x60A9,
    0x945A: 0x6FC3,
    0x945B: 0x7D0D,
    0x945C: 0x80FD,
    0x945D: 0x8133,
    0x945E: 0x81BF,
    0x945F: 0x8FB2,
    0x9460: 0x8997,
    0x9461: 0x86A4,
    0x9462: 0x5DF4,
    0x9463: 0x628A,
    0x9464: 0x64AD,
    0x9465: 0x8987,
    0x9466: 0x6777,
    0x9467: 0x6CE2,
    0x9468: 0x6D3E,
    0x9469: 0x7436,
    0x946A: 0x7834,
    0x946B: 0x5A46,
    0x946C: 0x7F75,
    0x946D: 0x82AD,
    0x946E: 0x99AC,
    0x946F: 0x4FF3,
    0x9470: 0x5EC3,
    0x9471: 0x62DD,
    0x9472: 0x6392,
    0x9473: 0x6557,
    0x9474: 0x676F,
    0x9475: 0x76C3,
    0x9476: 0x724C,
    0x9477: 0x80CC,
    0x9478: 0x80BA,
    0x9479: 0x8F29,
    0x947A: 0x914D,
    0x947B: 0x500D,
    0x947C: 0x57F9,
    0x947D: 0x5A92,
    0x947E: 0x6885,
    0x9480: 0x6973,
    0x9481: 0x7164,
    0x9482: 0x72FD,
    0x9483: 0x8CB7,
    0x9484: 0x58F2,
    0x9485: 0x8CE0,
    0x9486: 0x966A,
    0x9487: 0x9019,
    0x9488: 0x877F,
    0x9489: 0x79E4,
    0x948A: 0x77E7,
    0x948B: 0x8429,
    0x948C: 0x4F2F,
    0x948D: 0x5265,
    0x948E: 0x535A,
    0x948F: 0x62CD,
    0x9490: 0x67CF,
    0x9491: 0x6CCA,
    0x9492: 0x767D,
    0x9493: 0x7B94,
    0x9494: 0x7C95,
    0x9495: 0x8236,
    0x9496: 0x8584,
    0x9497: 0x8FEB,
    0x9498: 0x66DD,
    0x9499: 0x6F20,
    0x949A: 0x7206,
    0x949B: 0x7E1B,
    0x949C: 0x83AB,
    0x949D: 0x99C1,
    0x949E: 0x9EA6,
    0x949F: 0x51FD,
    0x94A0: 0x7BB1,
    0x94A1: 0x7872,
    0x94A2: 0x7BB8,
    0x94A3: 0x8087,
    0x94A4: 0x7B48,
    0x94A5: 0x6AE8,
    0x94A6: 0x5E61,
    0x94A7: 0x808C,
    0x94A8: 0x7551,
    0x94A9: 0x7560,
    0x94AA: 0x516B,
    0x94AB: 0x9262,
    0x94AC: 0x6E8C,
    0x94AD: 0x767A,
    0x94AE: 0x9197,
    0x94AF: 0x9AEA,
    0x94B0: 0x4F10,
    0x94B1: 0x7F70,
    0x94B2: 0x629C,
    0x94B3: 0x7B4F,
    0x94B4: 0x95A5,
    0x94B5: 0x9CE9,
    0x94B6: 0x567A,
    0x94B7: 0x5859,
    0x94B8: 0x86E4,
    0x94B9: 0x96BC,
    0x94BA: 0x4F34,
    0x94BB: 0x5224,
    0x94BC: 0x534A,
    0x94BD: 0x53CD,
    0x94BE: 0x53DB,
    0x94BF: 0x5E06,
    0x94C0: 0x642C,
    0x94C1: 0x6591,
    0x94C2: 0x677F,
    0x94C3: 0x6C3E,
    0x94C4: 0x6C4E,
    0x94C5: 0x7248,
    0x94C6: 0x72AF,
    0x94C7: 0x73ED,
    0x94C8: 0x7554,
    0x94C9: 0x7E41,
    0x94CA: 0x822C,
    0x94CB: 0x85E9,
    0x94CC: 0x8CA9,
    0x94CD: 0x7BC4,
    0x94CE: 0x91C6,
    0x94CF: 0x7169,
    0x94D0: 0x9812,
    0x94D1: 0x98EF,
    0x94D2: 0x633D,
    0x94D3: 0x6669,
    0x94D4: 0x756A,
    0x94D5: 0x76E4,
    0x94D6: 0x78D0,
    0x94D7: 0x8543,
    0x94D8: 0x86EE,
    0x94D9: 0x532A,
    0x94DA: 0x5351,
    0x94DB: 0x5426,
    0x94DC: 0x5983,
    0x94DD: 0x5E87,
    0x94DE: 0x5F7C,
    0x94DF: 0x60B2,
    0x94E0: 0x6249,
    0x94E1: 0x6279,
    0x94E2: 0x62AB,
    0x94E3: 0x6590,
    0x94E4: 0x6BD4,
    0x94E5: 0x6CCC,
    0x94E6: 0x75B2,
    0x94E7: 0x76AE,
    0x94E8: 0x7891,
    0x94E9: 0x79D8,
    0x94EA: 0x7DCB,
    0x94EB: 0x7F77,
    0x94EC: 0x80A5,
    0x94ED: 0x88AB,
    0x94EE: 0x8AB9,
    0x94EF: 0x8CBB,
    0x94F0: 0x907F,
    0x94F1: 0x975E,
    0x94F2: 0x98DB,
    0x94F3: 0x6A0B,
    0x94F4: 0x7C38,
    0x94F5: 0x5099,
    0x94F6: 0x5C3E,
    0x94F7: 0x5FAE,
    0x94F8: 0x6787,
    0x94F9: 0x6BD8,
    0x94FA: 0x7435,
    0x94FB: 0x7709,
    0x94FC: 0x7F8E,
    0x9540: 0x9F3B,
    0x9541: 0x67CA,
    0x9542: 0x7A17,
    0x9543: 0x5339,
    0x9544: 0x758B,
    0x9545: 0x9AED,
    0x9546: 0x5F66,
    0x9547: 0x819D,
    0x9548: 0x83F1,
    0x9549: 0x8098,
    0x954A: 0x5F3C,
    0x954B: 0x5FC5,
    0x954C: 0x7562,
    0x954D: 0x7B46,
    0x954E: 0x903C,
    0x954F: 0x6867,
    0x9550: 0x59EB,
    0x9551: 0x5A9B,
    0x9552: 0x7D10,
    0x9553: 0x767E,
    0x9554: 0x8B2C,
    0x9555: 0x4FF5,
    0x9556: 0x5F6A,
    0x9557: 0x6A19,
    0x9558: 0x6C37,
    0x9559: 0x6F02,
    0x955A: 0x74E2,
    0x955B: 0x7968,
    0x955C: 0x8868,
    0x955D: 0x8A55,
    0x955E: 0x8C79,
    0x955F: 0x5EDF,
    0x9560: 0x63CF,
    0x9561: 0x75C5,
    0x9562: 0x79D2,
    0x9563: 0x82D7,
    0x9564: 0x9328,
    0x9565: 0x92F2,
    0x9566: 0x849C,
    0x9567: 0x86ED,
    0x9568: 0x9C2D,
    0x9569: 0x54C1,
    0x956A: 0x5F6C,
    0x956B: 0x658C,
    0x956C: 0x6D5C,
    0x956D: 0x7015,
    0x956E: 0x8CA7,
    0x956F: 0x8CD3,
    0x9570: 0x983B,
    0x9571: 0x654F,
    0x9572: 0x74F6,
    0x9573: 0x4E0D,
    0x9574: 0x4ED8,
    0x9575: 0x57E0,
    0x9576: 0x592B,
    0x9577: 0x5A66,
    0x9578: 0x5BCC,
    0x9579: 0x51A8,
    0x957A: 0x5E03,
    0x957B: 0x5E9C,
    0x957C: 0x6016,
    0x957D: 0x6276,
    0x957E: 0x6577,
    0x9580: 0x65A7,
    0x9581: 0x666E,
    0x9582: 0x6D6E,
    0x9583: 0x7236,
    0x9584: 0x7B26,
    0x9585: 0x8150,
    0x9586: 0x819A,
    0x9587: 0x8299,
    0x9588: 0x8B5C,
    0x9589: 0x8CA0,
    0x958A: 0x8CE6,
    0x958B: 0x8D74,
    0x958C: 0x961C,
    0x958D: 0x9644,
    0x958E: 0x4FAE,
    0x958F: 0x64AB,
    0x9590: 0x6B66,
    0x9591: 0x821E,
    0x9592: 0x8461,
    0x9593: 0x856A,
    0x9594: 0x90E8,
    0x9595: 0x5C01,
    0x9596: 0x6953,
    0x9597: 0x98A8,
    0x9598: 0x847A,
    0x9599: 0x8557,
    0x959A: 0x4F0F,
    0x959B: 0x526F,
    0x959C: 0x5FA9,
    0x959D: 0x5E45,
    0x959E: 0x670D,
    0x959F: 0x798F,
    0x95A0: 0x8179,
    0x95A1: 0x8907,
    0x95A2: 0x8986,
    0x95A3: 0x6DF5,
    0x95A4: 0x5F17,
    0x95A5: 0x6255,
    0x95A6: 0x6CB8,
    0x95A7: 0x4ECF,
    0x95A8: 0x7269,
    0x95A9: 0x9B92,
    0x95AA: 0x5206,
    0x95AB: 0x543B,
    0x95AC: 0x5674,
    0x95AD: 0x58B3,
    0x95AE: 0x61A4,
    0x95AF: 0x626E,
    0x95B0: 0x711A,
    0x95B1: 0x596E,
    0x95B2: 0x7C89,
    0x95B3: 0x7CDE,
    0x95B4: 0x7D1B,
    0x95B5: 0x96F0,
    0x95B6: 0x6587,
    0x95B7: 0x805E,
    0x95B8: 0x4E19,
    0x95B9: 0x4F75,
    0x95BA: 0x5175,
    0x95BB: 0x5840,
    0x95BC: 0x5E63,
    0x95BD: 0x5E73,
    0x95BE: 0x5F0A,
    0x95BF: 0x67C4,
    0x95C0: 0x4E26,
    0x95C1: 0x853D,
    0x95C2: 0x9589,
    0x95C3: 0x965B,
    0x95C4: 0x7C73,
    0x95C5: 0x9801,
    0x95C6: 0x50FB,
    0x95C7: 0x58C1,
    0x95C8: 0x7656,
    0x95C9: 0x78A7,
    0x95CA: 0x5225,
    0x95CB: 0x77A5,
    0x95CC: 0x8511,
    0x95CD: 0x7B86,
    0x95CE: 0x504F,
    0x95CF: 0x5909,
    0x95D0: 0x7247,
    0x95D1: 0x7BC7,
    0x95D2: 0x7DE8,
    0x95D3: 0x8FBA,
    0x95D4: 0x8FD4,
    0x95D5: 0x904D,
    0x95D6: 0x4FBF,
    0x95D7: 0x52C9,
    0x95D8: 0x5A29,
    0x95D9: 0x5F01,
    0x95DA: 0x97AD,
    0x95DB: 0x4FDD,
    0x95DC: 0x8217,
    0x95DD: 0x92EA,
    0x95DE: 0x5703,
    0x95DF: 0x6355,
    0x95E0: 0x6B69,
    0x95E1: 0x752B,
    0x95E2: 0x88DC,
    0x95E3: 0x8F14,
    0x95E4: 0x7A42,
    0x95E5: 0x52DF,
    0x95E6: 0x5893,
    0x95E7: 0x6155,
    0x95E8: 0x620A,
    0x95E9: 0x66AE,
    0x95EA: 0x6BCD,
    0x95EB: 0x7C3F,
    0x95EC: 0x83E9,
    0x95ED: 0x5023,
    0x95EE: 0x4FF8,
    0x95EF: 0x5305,
    0x95F0: 0x5446,
    0x95F1: 0x5831,
    0x95F2: 0x5949,
    0x95F3: 0x5B9D,
    0x95F4: 0x5CF0,
    0x95F5: 0x5CEF,
    0x95F6: 0x5D29,
    0x95F7: 0x5E96,
    0x95F8: 0x62B1,
    0x95F9: 0x6367,
    0x95FA: 0x653E,
    0x95FB: 0x65B9,
    0x95FC: 0x670B,
    0x9640: 0x6CD5,
    0x9641: 0x6CE1,
    0x9642: 0x70F9,
    0x9643: 0x7832,
    0x9644: 0x7E2B,
    0x9645: 0x80DE,
    0x9646: 0x82B3,
    0x9647: 0x840C,
    0x9648: 0x84EC,
    0x9649: 0x8702,
    0x964A: 0x8912,
    0x964B: 0x8A2A,
    0x964C: 0x8C4A,
    0x964D: 0x90A6,
    0x964E: 0x92D2,
    0x964F: 0x98FD,
    0x9650: 0x9CF3,
    0x9651: 0x9D6C,
    0x9652: 0x4E4F,
    0x9653: 0x4EA1,
    0x9654: 0x508D,
    0x9655: 0x5256,
    0x9656: 0x574A,
    0x9657: 0x59A8,
    0x9658: 0x5E3D,
    0x9659: 0x5FD8,
    0x965A: 0x5FD9,
    0x965B: 0x623F,
    0x965C: 0x66B4,
    0x965D: 0x671B,
    0x965E: 0x67D0,
    0x965F: 0x68D2,
    0x9660: 0x5192,
    0x9661: 0x7D21,
    0x9662: 0x80AA,
    0x9663: 0x81A8,
    0x9664: 0x8B00,
    0x9665: 0x8C8C,
    0x9666: 0x8CBF,
    0x9667: 0x927E,
    0x9668: 0x9632,
    0x9669: 0x5420,
    0x966A: 0x982C,
    0x966B: 0x5317,
    0x966C: 0x50D5,
    0x966D: 0x535C,
    0x966E: 0x58A8,
    0x966F: 0x64B2,
    0x9670: 0x6734,
    0x9671: 0x7267,
    0x9672: 0x7766,
    0x9673: 0x7A46,
    0x9674: 0x91E6,
    0x9675: 0x52C3,
    0x9676: 0x6CA1,
    0x9677: 0x6B86,
    0x9678: 0x5800,
    0x9679: 0x5E4C,
    0x967A: 0x5954,
    0x967B: 0x672C,
    0x967C: 0x7FFB,
    0x967D: 0x51E1,
    0x967E: 0x76C6,
    0x9680: 0x6469,
    0x9681: 0x78E8,
    0x9682: 0x9B54,
    0x9683: 0x9EBB,
    0x9684: 0x57CB,
    0x9685: 0x59B9,
    0x9686: 0x6627,
    0x9687: 0x679A,
    0x9688: 0x6BCE,
    0x9689: 0x54E9,
    0x968A: 0x69D9,
    0x968B: 0x5E55,
    0x968C: 0x819C,
    0x968D: 0x6795,
    0x968E: 0x9BAA,
    0x968F: 0x67FE,
    0x9690: 0x9C52,
    0x9691: 0x685D,
    0x9692: 0x4EA6,
    0x9693: 0x4FE3,
    0x9694: 0x53C8,
    0x9695: 0x62B9,
    0x9696: 0x672B,
    0x9697: 0x6CAB,
    0x9698: 0x8FC4,
    0x9699: 0x4FAD,
    0x969A: 0x7E6D,
    0x969B: 0x9EBF,
    0x969C: 0x4E07,
    0x969D: 0x6162,
    0x969E: 0x6E80,
    0x969F: 0x6F2B,
    0x96A0: 0x8513,
    0x96A1: 0x5473,
    0x96A2: 0x672A,
    0x96A3: 0x9B45,
    0x96A4: 0x5DF3,
    0x96A5: 0x7B95,
    0x96A6: 0x5CAC,
    0x96A7: 0x5BC6,
    0x96A8: 0x871C,
    0x96A9: 0x6E4A,
    0x96AA: 0x84D1,
    0x96AB: 0x7A14,
    0x96AC: 0x8108,
    0x96AD: 0x5999,
    0x96AE: 0x7C8D,
    0x96AF: 0x6C11,
    0x96B0: 0x7720,
    0x96B1: 0x52D9,
    0x96B2: 0x5922,
    0x96B3: 0x7121,
    0x96B4: 0x725F,
    0x96B5: 0x77DB,
    0x96B6: 0x9727,
    0x96B7: 0x9D61,
    0x96B8: 0x690B,
    0x96B9: 0x5A7F,
    0x96BA: 0x5A18,
    0x96BB: 0x51A5,
    0x96BC: 0x540D,
    0x96BD: 0x547D,
    0x96BE: 0x660E,
    0x96BF: 0x76DF,
    0x96C0: 0x8FF7,
    0x96C1: 0x9298,
    0x96C2: 0x9CF4,
    0x96C3: 0x59EA,
    0x96C4: 0x725D,
    0x96C5: 0x6EC5,
    0x96C6: 0x514D,
    0x96C7: 0x68C9,
    0x96C8: 0x7DBF,
    0x96C9: 0x7DEC,
    0x96CA: 0x9762,
    0x96CB: 0x9EBA,
    0x96CC: 0x6478,
    0x96CD: 0x6A21,
    0x96CE: 0x8302,
    0x96CF: 0x5984,
    0x96D0: 0x5B5F,
    0x96D1: 0x6BDB,
    0x96D2: 0x731B,
    0x96D3: 0x76F2,
    0x96D4: 0x7DB2,
    0x96D5: 0x8017,
    0x96D6: 0x8499,
    0x96D7: 0x5132,
    0x96D8: 0x6728,
    0x96D9: 0x9ED9,
    0x96DA: 0x76EE,
    0x96DB: 0x6762,
    0x96DC: 0x52FF,
    0x96DD: 0x9905,
    0x96DE: 0x5C24,
    0x96DF: 0x623B,
    0x96E0: 0x7C7E,
    0x96E1: 0x8CB0,
    0x96E2: 0x554F,
    0x96E3: 0x60B6,
    0x96E4: 0x7D0B,
    0x96E5: 0x9580,
    0x96E6: 0x5301,
    0x96E7: 0x4E5F,
    0x96E8: 0x51B6,
    0x96E9: 0x591C,
    0x96EA: 0x723A,
    0x96EB: 0x8036,
    0x96EC: 0x91CE,
    0x96ED: 0x5F25,
    0x96EE: 0x77E2,
    0x96EF: 0x5384,
    0x96F0: 0x5F79,
    0x96F1: 0x7D04,
    0x96F2: 0x85AC,
    0x96F3: 0x8A33,
    0x96F4: 0x8E8D,
    0x96F5: 0x9756,
    0x96F6: 0x67F3,
    0x96F7: 0x85AE,
    0x96F8: 0x9453,
    0x96F9: 0x6109,
    0x96FA: 0x6108,
    0x96FB: 0x6CB9,
    0x96FC: 0x7652,
    0x9740: 0x8AED,
    0x9741: 0x8F38,
    0x9742: 0x552F,
    0x9743: 0x4F51,
    0x9744: 0x512A,
    0x9745: 0x52C7,
    0x9746: 0x53CB,
    0x9747: 0x5BA5,
    0x9748: 0x5E7D,
    0x9749: 0x60A0,
    0x974A: 0x6182,
    0x974B: 0x63D6,
    0x974C: 0x6709,
    0x974D: 0x67DA,
    0x974E: 0x6E67,
    0x974F: 0x6D8C,
    0x9750: 0x7336,
    0x9751: 0x7337,
    0x9752: 0x7531,
    0x9753: 0x7950,
    0x9754: 0x88D5,
    0x9755: 0x8A98,
    0x9756: 0x904A,
    0x9757: 0x9091,
    0x9758: 0x90F5,
    0x9759: 0x96C4,
    0x975A: 0x878D,
    0x975B: 0x5915,
    0x975C: 0x4E88,
    0x975D: 0x4F59,
    0x975E: 0x4E0E,
    0x975F: 0x8A89,
    0x9760: 0x8F3F,
    0x9761: 0x9810,
    0x9762: 0x50AD,
    0x9763: 0x5E7C,
    0x9764: 0x5996,
    0x9765: 0x5BB9,
    0x9766: 0x5EB8,
    0x9767: 0x63DA,
    0x9768: 0x63FA,
    0x9769: 0x64C1,
    0x976A: 0x66DC,
    0x976B: 0x694A,
    0x976C: 0x69D8,
    0x976D: 0x6D0B,
    0x976E: 0x6EB6,
    0x976F: 0x7194,
    0x9770: 0x7528,
    0x9771: 0x7AAF,
    0x9772: 0x7F8A,
    0x9773: 0x8000,
    0x9774: 0x8449,
    0x9775: 0x84C9,
    0x9776: 0x8981,
    0x9777: 0x8B21,
    0x9778: 0x8E0A,
    0x9779: 0x9065,
    0x977A: 0x967D,
    0x977B: 0x990A,
    0x977C: 0x617E,
    0x977D: 0x6291,
    0x977E: 0x6B32,
    0x9780: 0x6C83,
    0x9781: 0x6D74,
    0x9782: 0x7FCC,
    0x9783: 0x7FFC,
    0x9784: 0x6DC0,
    0x9785: 0x7F85,
    0x9786: 0x87BA,
    0x9787: 0x88F8,
    0x9788: 0x6765,
    0x9789: 0x83B1,
    0x978A: 0x983C,
    0x978B: 0x96F7,
    0x978C: 0x6D1B,
    0x978D: 0x7D61,
    0x978E: 0x843D,
    0x978F: 0x916A,
    0x9790: 0x4E71,
    0x9791: 0x5375,
    0x9792: 0x5D50,
    0x9793: 0x6B04,
    0x9794: 0x6FEB,
    0x9795: 0x85CD,
    0x9796: 0x862D,
    0x9797: 0x89A7,
    0x9798: 0x5229,
    0x9799: 0x540F,
    0x979A: 0x5C65,
    0x979B: 0x674E,
    0x979C: 0x68A8,
    0x979D: 0x7406,
    0x979E: 0x7483,
    0x979F: 0x75E2,
    0x97A0: 0x88CF,
    0x97A1: 0x88E1,
    0x97A2: 0x91CC,
    0x97A3: 0x96E2,
    0x97A4: 0x9678,
    0x97A5: 0x5F8B,
    0x97A6: 0x7387,
    0x97A7: 0x7ACB,
    0x97A8: 0x844E,
    0x97A9: 0x63A0,
    0x97AA: 0x7565,
    0x97AB: 0x5289,
    0x97AC: 0x6D41,
    0x97AD: 0x6E9C,
    0x97AE: 0x7409,
    0x97AF: 0x7559,
    0x97B0: 0x786B,
    0x97B1: 0x7C92,
    0x97B2: 0x9686,
    0x97B3: 0x7ADC,
    0x97B4: 0x9F8D,
    0x97B5: 0x4FB6,
    0x97B6: 0x616E,
    0x97B7: 0x65C5,
    0x97B8: 0x865C,
    0x97B9: 0x4E86,
    0x97BA: 0x4EAE,
    0x97BB: 0x50DA,
    0x97BC: 0x4E21,
    0x97BD: 0x51CC,
    0x97BE: 0x5BEE,
    0x97BF: 0x6599,
    0x97C0: 0x6881,
    0x97C1: 0x6DBC,
    0x97C2: 0x731F,
    0x97C3: 0x7642,
    0x97C4: 0x77AD,
    0x97C5: 0x7A1C,
    0x97C6: 0x7CE7,
    0x97C7: 0x826F,
    0x97C8: 0x8AD2,
    0x97C9: 0x907C,
    0x97CA: 0x91CF,
    0x97CB: 0x9675,
    0x97CC: 0x9818,
    0x97CD: 0x529B,
    0x97CE: 0x7DD1,
    0x97CF: 0x502B,
    0x97D0: 0x5398,
    0x97D1: 0x6797,
    0x97D2: 0x6DCB,
    0x97D3: 0x71D0,
    0x97D4: 0x7433,
    0x97D5: 0x81E8,
    0x97D6: 0x8F2A,
    0x97D7: 0x96A3,
    0x97D8: 0x9C57,
    0x97D9: 0x9E9F,
    0x97DA: 0x7460,
    0x97DB: 0x5841,
    0x97DC: 0x6D99,
    0x97DD: 0x7D2F,
    0x97DE: 0x985E,
    0x97DF: 0x4EE4,
    0x97E0: 0x4F36,
    0x97E1: 0x4F8B,
    0x97E2: 0x51B7,
    0x97E3: 0x52B1,
    0x97E4: 0x5DBA,
    0x97E5: 0x601C,
    0x97E6: 0x73B2,
    0x97E7: 0x793C,
    0x97E8: 0x82D3,
    0x97E9: 0x9234,
    0x97EA: 0x96B7,
    0x97EB: 0x96F6,
    0x97EC: 0x970A,
    0x97ED: 0x9E97,
    0x97EE: 0x9F62,
    0x97EF: 0x66A6,
    0x97F0: 0x6B74,
    0x97F1: 0x5217,
    0x97F2: 0x52A3,
    0x97F3: 0x70C8,
    0x97F4: 0x88C2,
    0x97F5: 0x5EC9,
    0x97F6: 0x604B,
    0x97F7: 0x6190,
    0x97F8: 0x6F23,
    0x97F9: 0x7149,
    0x97FA: 0x7C3E,
    0x97FB: 0x7DF4,
    0x97FC: 0x806F,
    0x9840: 0x84EE,
    0x9841: 0x9023,
    0x9842: 0x932C,
    0x9843: 0x5442,
    0x9844: 0x9B6F,
    0x9845: 0x6AD3,
    0x9846: 0x7089,
    0x9847: 0x8CC2,
    0x9848: 0x8DEF,
    0x9849: 0x9732,
    0x984A: 0x52B4,
    0x984B: 0x5A41,
    0x984C: 0x5ECA,
    0x984D: 0x5F04,
    0x984E: 0x6717,
    0x984F: 0x697C,
    0x9850: 0x6994,
    0x9851: 0x6D6A,
    0x9852: 0x6F0F,
    0x9853: 0x7262,
    0x9854: 0x72FC,
    0x9855: 0x7BED,
    0x9856: 0x8001,
    0x9857: 0x807E,
    0x9858: 0x874B,
    0x9859: 0x90CE,
    0x985A: 0x516D,
    0x985B: 0x9E93,
    0x985C: 0x7984,
    0x985D: 0x808B,
    0x985E: 0x9332,
    0x985F: 0x8AD6,
    0x9860: 0x502D,
    0x9861: 0x548C,
    0x9862: 0x8A71,
    0x9863: 0x6B6A,
    0x9864: 0x8CC4,
    0x9865: 0x8107,
    0x9866: 0x60D1,
    0x9867: 0x67A0,
    0x9868: 0x9DF2,
    0x9869: 0x4E99,
    0x986A: 0x4E98,
    0x986B: 0x9C10,
    0x986C: 0x8A6B,
    0x986D: 0x85C1,
    0x986E: 0x8568,
    0x986F: 0x6900,
    0x9870: 0x6E7E,
    0x9871: 0x7897,
    0x9872: 0x8155,
    0x989F: 0x5F0C,
    0x98A0: 0x4E10,
    0x98A1: 0x4E15,
    0x98A2: 0x4E2A,
    0x98A3: 0x4E31,
    0x98A4: 0x4E36,
    0x98A5: 0x4E3C,
    0x98A6: 0x4E3F,
    0x98A7: 0x4E42,
    0x98A8: 0x4E56,
    0x98A9: 0x4E58,
    0x98AA: 0x4E82,
    0x98AB: 0x4E85,
    0x98AC: 0x8C6B,
    0x98AD: 0x4E8A,
    0x98AE: 0x8212,
    0x98AF: 0x5F0D,
    0x98B0: 0x4E8E,
    0x98B1: 0x4E9E,
    0x98B2: 0x4E9F,
    0x98B3: 0x4EA0,
    0x98B4: 0x4EA2,
    0x98B5: 0x4EB0,
    0x98B6: 0x4EB3,
    0x98B7: 0x4EB6,
    0x98B8: 0x4ECE,
    0x98B9: 0x4ECD,
    0x98BA: 0x4EC4,
    0x98BB: 0x4EC6,
    0x98BC: 0x4EC2,
    0x98BD: 0x4ED7,
    0x98BE: 0x4EDE,
    0x98BF: 0x4EED,
    0x98C0: 0x4EDF,
    0x98C1: 0x4EF7,
    0x98C2: 0x4F09,
    0x98C3: 0x4F5A,
    0x98C4: 0x4F30,
    0x98C5: 0x4F5B,
    0x98C6: 0x4F5D,
    0x98C7: 0x4F57,
    0x98C8: 0x4F47,
    0x98C9: 0x4F76,
    0x98CA: 0x4F88,
    0x98CB: 0x4F8F,
    0x98CC: 0x4F98,
    0x98CD: 0x4F7B,
    0x98CE: 0x4F69,
    0x98CF: 0x4F70,
    0x98D0: 0x4F91,
    0x98D1: 0x4F6F,
    0x98D2: 0x4F86,
    0x98D3: 0x4F96,
    0x98D4: 0x5118,
    0x98D5: 0x4FD4,
    0x98D6: 0x4FDF,
    0x98D7: 0x4FCE,
    0x98D8: 0x4FD8,
    0x98D9: 0x4FDB,
    0x98DA: 0x4FD1,
    0x98DB: 0x4FDA,
    0x98DC: 0x4FD0,
    0x98DD: 0x4FE4,
    0x98DE: 0x4FE5,
    0x98DF: 0x501A,
    0x98E0: 0x5028,
    0x98E1: 0x5014,
    0x98E2: 0x502A,
    0x98E3: 0x5025,
    0x98E4: 0x5005,
    0x98E5: 0x4F1C,
    0x98E6: 0x4FF6,
    0x98E7: 0x5021,
    0x98E8: 0x5029,
    0x98E9: 0x502C,
    0x98EA: 0x4FFE,
    0x98EB: 0x4FEF,
    0x98EC: 0x5011,
    0x98ED: 0x5006,
    0x98EE: 0x5043,
    0x98EF: 0x5047,
    0x98F0: 0x6703,
    0x98F1: 0x5055,
    0x98F2: 0x5050,
    0x98F3: 0x5048,
    0x98F4: 0x505A,
    0x98F5: 0x5056,
    0x98F6: 0x506C,
    0x98F7: 0x5078,
    0x98F8: 0x5080,
    0x98F9: 0x509A,
    0x98FA: 0x5085,
    0x98FB: 0x50B4,
    0x98FC: 0x50B2,
    0x9940: 0x50C9,
    0x9941: 0x50CA,
    0x9942: 0x50B3,
    0x9943: 0x50C2,
    0x9944: 0x50D6,
    0x9945: 0x50DE,
    0x9946: 0x50E5,
    0x9947: 0x50ED,
    0x9948: 0x50E3,
    0x9949: 0x50EE,
    0x994A: 0x50F9,
    0x994B: 0x50F5,
    0x994C: 0x5109,
    0x994D: 0x5101,
    0x994E: 0x5102,
    0x994F: 0x5116,
    0x9950: 0x5115,
    0x9951: 0x5114,
    0x9952: 0x511A,
    0x9953: 0x5121,
    0x9954: 0x513A,
    0x9955: 0x5137,
    0x9956: 0x513C,
    0x9957: 0x513B,
    0x9958: 0x513F,
    0x9959: 0x5140,
    0x995A: 0x5152,
    0x995B: 0x514C,
    0x995C: 0x5154,
    0x995D: 0x5162,
    0x995E: 0x7AF8,
    0x995F: 0x5169,
    0x9960: 0x516A,
    0x9961: 0x516E,
    0x9962: 0x5180,
    0x9963: 0x5182,
    0x9964: 0x56D8,
    0x9965: 0x518C,
    0x9966: 0x5189,
    0x9967: 0x518F,
    0x9968: 0x5191,
    0x9969: 0x5193,
    0x996A: 0x5195,
    0x996B: 0x5196,
    0x996C: 0x51A4,
    0x996D: 0x51A6,
    0x996E: 0x51A2,
    0x996F: 0x51A9,
    0x9970: 0x51AA,
    0x9971: 0x51AB,
    0x9972: 0x51B3,
    0x9973: 0x51B1,
    0x9974: 0x51B2,
    0x9975: 0x51B0,
    0x9976: 0x51B5,
    0x9977: 0x51BD,
    0x9978: 0x51C5,
    0x9979: 0x51C9,
    0x997A: 0x51DB,
    0x997B: 0x51E0,
    0x997C: 0x8655,
    0x997D: 0x51E9,
    0x997E: 0x51ED,
    0x9980: 0x51F0,
    0x9981: 0x51F5,
    0x9982: 0x51FE,
    0x9983: 0x5204,
    0x9984: 0x520B,
    0x9985: 0x5214,
    0x9986: 0x520E,
    0x9987: 0x5227,
    0x9988: 0x522A,
    0x9989: 0x522E,
    0x998A: 0x5233,
    0x998B: 0x5239,
    0x998C: 0x524F,
    0x998D: 0x5244,
    0x998E: 0x524B,
    0x998F: 0x524C,
    0x9990: 0x525E,
    0x9991: 0x5254,
    0x9992: 0x526A,
    0x9993: 0x5274,
    0x9994: 0x5269,
    0x9995: 0x5273,
    0x9996: 0x527F,
    0x9997: 0x527D,
    0x9998: 0x528D,
    0x9999: 0x5294,
    0x999A: 0x5292,
    0x999B: 0x5271,
    0x999C: 0x5288,
    0x999D: 0x5291,
    0x999E: 0x8FA8,
    0x999F: 0x8FA7,
    0x99A0: 0x52AC,
    0x99A1: 0x52AD,
    0x99A2: 0x52BC,
    0x99A3: 0x52B5,
    0x99A4: 0x52C1,
    0x99A5: 0x52CD,
    0x99A6: 0x52D7,
    0x99A7: 0x52DE,
    0x99A8: 0x52E3,
    0x99A9: 0x52E6,
    0x99AA: 0x98ED,
    0x99AB: 0x52E0,
    0x99AC: 0x52F3,
    0x99AD: 0x52F5,
    0x99AE: 0x52F8,
    0x99AF: 0x52F9,
    0x99B0: 0x5306,
    0x99B1: 0x5308,
    0x99B2: 0x7538,
    0x99B3: 0x530D,
    0x99B4: 0x5310,
    0x99B5: 0x530F,
    0x99B6: 0x5315,
    0x99B7: 0x531A,
    0x99B8: 0x5323,
    0x99B9: 0x532F,
    0x99BA: 0x5331,
    0x99BB: 0x5333,
    0x99BC: 0x5338,
    0x99BD: 0x5340,
    0x99BE: 0x5346,
    0x99BF: 0x5345,
    0x99C0: 0x4E17,
    0x99C1: 0x5349,
    0x99C2: 0x534D,
    0x99C3: 0x51D6,
    0x99C4: 0x535E,
    0x99C5: 0x5369,
    0x99C6: 0x536E,
    0x99C7: 0x5918,
    0x99C8: 0x537B,
    0x99C9: 0x5377,
    0x99CA: 0x5382,
    0x99CB: 0x5396,
    0x99CC: 0x53A0,
    0x99CD: 0x53A6,
    0x99CE: 0x53A5,
    0x99CF: 0x53AE,
    0x99D0: 0x53B0,
    0x99D1: 0x53B6,
    0x99D2: 0x53C3,
    0x99D3: 0x7C12,
    0x99D4: 0x96D9,
    0x99D5: 0x53DF,
    0x99D6: 0x66FC,
    0x99D7: 0x71EE,
    0x99D8: 0x53EE,
    0x99D9: 0x53E8,
    0x99DA: 0x53ED,
    0x99DB: 0x53FA,
    0x99DC: 0x5401,
    0x99DD: 0x543D,
    0x99DE: 0x5440,
    0x99DF: 0x542C,
    0x99E0: 0x542D,
    0x99E1: 0x543C,
    0x99E2: 0x542E,
    0x99E3: 0x5436,
    0x99E4: 0x5429,
    0x99E5: 0x541D,
    0x99E6: 0x544E,
    0x99E7: 0x548F,
    0x99E8: 0x5475,
    0x99E9: 0x548E,
    0x99EA: 0x545F,
    0x99EB: 0x5471,
    0x99EC: 0x5477,
    0x99ED: 0x5470,
    0x99EE: 0x5492,
    0x99EF: 0x547B,
    0x99F0: 0x5480,
    0x99F1: 0x5476,
    0x99F2: 0x5484,
    0x99F3: 0x5490,
    0x99F4: 0x5486,
    0x99F5: 0x54C7,
    0x99F6: 0x54A2,
    0x99F7: 0x54B8,
    0x99F8: 0x54A5,
    0x99F9: 0x54AC,
    0x99FA: 0x54C4,
    0x99FB: 0x54C8,
    0x99FC: 0x54A8,
    0x9A40: 0x54AB,
    0x9A41: 0x54C2,
    0x9A42: 0x54A4,
    0x9A43: 0x54BE,
    0x9A44: 0x54BC,
    0x9A45: 0x54D8,
    0x9A46: 0x54E5,
    0x9A47: 0x54E6,
    0x9A48: 0x550F,
    0x9A49: 0x5514,
    0x9A4A: 0x54FD,
    0x9A4B: 0x54EE,
    0x9A4C: 0x54ED,
    0x9A4D: 0x54FA,
    0x9A4E: 0x54E2,
    0x9A4F: 0x5539,
    0x9A50: 0x5540,
    0x9A51: 0x5563,
    0x9A52: 0x554C,
    0x9A53: 0x552E,
    0x9A54: 0x555C,
    0x9A55: 0x5545,
    0x9A56: 0x5556,
    0x9A57: 0x5557,
    0x9A58: 0x5538,
    0x9A59: 0x5533,
    0x9A5A: 0x555D,
    0x9A5B: 0x5599,
    0x9A5C: 0x5580,
    0x9A5D: 0x54AF,
    0x9A5E: 0x558A,
    0x9A5F: 0x559F,
    0x9A60: 0x557B,
    0x9A61: 0x557E,
    0x9A62: 0x5598,
    0x9A63: 0x559E,
    0x9A64: 0x55AE,
    0x9A65: 0x557C,
    0x9A66: 0x5583,
    0x9A67: 0x55A9,
    0x9A68: 0x5587,
    0x9A69: 0x55A8,
    0x9A6A: 0x55DA,
    0x9A6B: 0x55C5,
    0x9A6C: 0x55DF,
    0x9A6D: 0x55C4,
    0x9A6E: 0x55DC,
    0x9A6F: 0x55E4,
    0x9A70: 0x55D4,
    0x9A71: 0x5614,
    0x9A72: 0x55F7,
    0x9A73: 0x5616,
    0x9A74: 0x55FE,
    0x9A75: 0x55FD,
    0x9A76: 0x561B,
    0x9A77: 0x55F9,
    0x9A78: 0x564E,
    0x9A79: 0x5650,
    0x9A7A: 0x71DF,
    0x9A7B: 0x5634,
    0x9A7C: 0x5636,
    0x9A7D: 0x5632,
    0x9A7E: 0x5638,
    0x9A80: 0x566B,
    0x9A81: 0x5664,
    0x9A82: 0x562F,
    0x9A83: 0x566C,
    0x9A84: 0x566A,
    0x9A85: 0x5686,
    0x9A86: 0x5680,
    0x9A87: 0x568A,
    0x9A88: 0x56A0,
    0x9A89: 0x5694,
    0x9A8A: 0x568F,
    0x9A8B: 0x56A5,
    0x9A8C: 0x56AE,
    0x9A8D: 0x56B6,
    0x9A8E: 0x56B4,
    0x9A8F: 0x56C2,
    0x9A90: 0x56BC,
    0x9A91: 0x56C1,
    0x9A92: 0x56C3,
    0x9A93: 0x56C0,
    0x9A94: 0x56C8,
    0x9A95: 0x56CE,
    0x9A96: 0x56D1,
    0x9A97: 0x56D3,
    0x9A98: 0x56D7,
    0x9A99: 0x56EE,
    0x9A9A: 0x56F9,
    0x9A9B: 0x5700,
    0x9A9C: 0x56FF,
    0x9A9D: 0x5704,
    0x9A9E: 0x5709,
    0x9A9F: 0x5708,
    0x9AA0: 0x570B,
    0x9AA1: 0x570D,
    0x9AA2: 0x5713,
    0x9AA3: 0x5718,
    0x9AA4: 0x5716,
    0x9AA5: 0x55C7,
    0x9AA6: 0x571C,
    0x9AA7: 0x5726,
    0x9AA8: 0x5737,
    0x9AA9: 0x5738,
    0x9AAA: 0x574E,
    0x9AAB: 0x573B,
    0x9AAC: 0x5740,
    0x9AAD: 0x574F,
    0x9AAE: 0x5769,
    0x9AAF: 0x57C0,
    0x9AB0: 0x5788,
    0x9AB1: 0x5761,
    0x9AB2: 0x577F,
    0x9AB3: 0x5789,
    0x9AB4: 0x5793,
    0x9AB5: 0x57A0,
    0x9AB6: 0x57B3,
    0x9AB7: 0x57A4,
    0x9AB8: 0x57AA,
    0x9AB9: 0x57B0,
    0x9ABA: 0x57C3,
    0x9ABB: 0x57C6,
    0x9ABC: 0x57D4,
    0x9ABD: 0x57D2,
    0x9ABE: 0x57D3,
    0x9ABF: 0x580A,
    0x9AC0: 0x57D6,
    0x9AC1: 0x57E3,
    0x9AC2: 0x580B,
    0x9AC3: 0x5819,
    0x9AC4: 0x581D,
    0x9AC5: 0x5872,
    0x9AC6: 0x5821,
    0x9AC7: 0x5862,
    0x9AC8: 0x584B,
    0x9AC9: 0x5870,
    0x9ACA: 0x6BC0,
    0x9ACB: 0x5852,
    0x9ACC: 0x583D,
    0x9ACD: 0x5879,
    0x9ACE: 0x5885,
    0x9ACF: 0x58B9,
    0x9AD0: 0x589F,
    0x9AD1: 0x58AB,
    0x9AD2: 0x58BA,
    0x9AD3: 0x58DE,
    0x9AD4: 0x58BB,
    0x9AD5: 0x58B8,
    0x9AD6: 0x58AE,
    0x9AD7: 0x58C5,
    0x9AD8: 0x58D3,
    0x9AD9: 0x58D1,
    0x9ADA: 0x58D7,
    0x9ADB: 0x58D9,
    0x9ADC: 0x58D8,
    0x9ADD: 0x58E5,
    0x9ADE: 0x58DC,
    0x9ADF: 0x58E4,
    0x9AE0: 0x58DF,
    0x9AE1: 0x58EF,
    0x9AE2: 0x58FA,
    0x9AE3: 0x58F9,
    0x9AE4: 0x58FB,
    0x9AE5: 0x58FC,
    0x9AE6: 0x58FD,
    0x9AE7: 0x5902,
    0x9AE8: 0x590A,
    0x9AE9: 0x5910,
    0x9AEA: 0x591B,
    0x9AEB: 0x68A6,
    0x9AEC: 0x5925,
    0x9AED: 0x592C,
    0x9AEE: 0x592D,
    0x9AEF: 0x5932,
    0x9AF0: 0x5938,
    0x9AF1: 0x593E,
    0x9AF2: 0x7AD2,
    0x9AF3: 0x5955,
    0x9AF4: 0x5950,
    0x9AF5: 0x594E,
    0x9AF6: 0x595A,
    0x9AF7: 0x5958,
    0x9AF8: 0x5962,
    0x9AF9: 0x5960,
    0x9AFA: 0x5967,
    0x9AFB: 0x596C,
    0x9AFC: 0x5969,
    0x9B40: 0x5978,
    0x9B41: 0x5981,
    0x9B42: 0x599D,
    0x9B43: 0x4F5E,
    0x9B44: 0x4FAB,
    0x9B45: 0x59A3,
    0x9B46: 0x59B2,
    0x9B47: 0x59C6,
    0x9B48: 0x59E8,
    0x9B49: 0x59DC,
    0x9B4A: 0x598D,
    0x9B4B: 0x59D9,
    0x9B4C: 0x59DA,
    0x9B4D: 0x5A25,
    0x9B4E: 0x5A1F,
    0x9B4F: 0x5A11,
    0x9B50: 0x5A1C,
    0x9B51: 0x5A09,
    0x9B52: 0x5A1A,
    0x9B53: 0x5A40,
    0x9B54: 0x5A6C,
    0x9B55: 0x5A49,
    0x9B56: 0x5A35,
    0x9B57: 0x5A36,
    0x9B58: 0x5A62,
    0x9B59: 0x5A6A,
    0x9B5A: 0x5A9A,
    0x9B5B: 0x5ABC,
    0x9B5C: 0x5ABE,
    0x9B5D: 0x5ACB,
    0x9B5E: 0x5AC2,
    0x9B5F: 0x5ABD,
    0x9B60: 0x5AE3,
    0x9B61: 0x5AD7,
    0x9B62: 0x5AE6,
    0x9B63: 0x5AE9,
    0x9B64: 0x5AD6,
    0x9B65: 0x5AFA,
    0x9B66: 0x5AFB,
    0x9B67: 0x5B0C,
    0x9B68: 0x5B0B,
    0x9B69: 0x5B16,
    0x9B6A: 0x5B32,
    0x9B6B: 0x5AD0,
    0x9B6C: 0x5B2A,
    0x9B6D: 0x5B36,
    0x9B6E: 0x5B3E,
    0x9B6F: 0x5B43,
    0x9B70: 0x5B45,
    0x9B71: 0x5B40,
    0x9B72: 0x5B51,
    0x9B73: 0x5B55,
    0x9B74: 0x5B5A,
    0x9B75: 0x5B5B,
    0x9B76: 0x5B65,
    0x9B77: 0x5B69,
    0x9B78: 0x5B70,
    0x9B79: 0x5B73,
    0x9B7A: 0x5B75,
    0x9B7B: 0x5B78,
    0x9B7C: 0x6588,
    0x9B7D: 0x5B7A,
    0x9B7E: 0x5B80,
    0x9B80: 0x5B83,
    0x9B81: 0x5BA6,
    0x9B82: 0x5BB8,
    0x9B83: 0x5BC3,
    0x9B84: 0x5BC7,
    0x9B85: 0x5BC9,
    0x9B86: 0x5BD4,
    0x9B87: 0x5BD0,
    0x9B88: 0x5BE4,
    0x9B89: 0x5BE6,
    0x9B8A: 0x5BE2,
    0x9B8B: 0x5BDE,
    0x9B8C: 0x5BE5,
    0x9B8D: 0x5BEB,
    0x9B8E: 0x5BF0,
    0x9B8F: 0x5BF6,
    0x9B90: 0x5BF3,
    0x9B91: 0x5C05,
    0x9B92: 0x5C07,
    0x9B93: 0x5C08,
    0x9B94: 0x5C0D,
    0x9B95: 0x5C13,
    0x9B96: 0x5C20,
    0x9B97: 0x5C22,
    0x9B98: 0x5C28,
    0x9B99: 0x5C38,
    0x9B9A: 0x5C39,
    0x9B9B: 0x5C41,
    0x9B9C: 0x5C46,
    0x9B9D: 0x5C4E,
    0x9B9E: 0x5C53,
    0x9B9F: 0x5C50,
    0x9BA0: 0x5C4F,
    0x9BA1: 0x5B71,
    0x9BA2: 0x5C6C,
    0x9BA3: 0x5C6E,
    0x9BA4: 0x4E62,
    0x9BA5: 0x5C76,
    0x9BA6: 0x5C79,
    0x9BA7: 0x5C8C,
    0x9BA8: 0x5C91,
    0x9BA9: 0x5C94,
    0x9BAA: 0x599B,
    0x9BAB: 0x5CAB,
    0x9BAC: 0x5CBB,
    0x9BAD: 0x5CB6,
    0x9BAE: 0x5CBC,
    0x9BAF: 0x5CB7,
    0x9BB0: 0x5CC5,
    0x9BB1: 0x5CBE,
    0x9BB2: 0x5CC7,
    0x9BB3: 0x5CD9,
    0x9BB4: 0x5CE9,
    0x9BB5: 0x5CFD,
    0x9BB6: 0x5CFA,
    0x9BB7: 0x5CED,
    0x9BB8: 0x5D8C,
    0x9BB9: 0x5CEA,
    0x9BBA: 0x5D0B,
    0x9BBB: 0x5D15,
    0x9BBC: 0x5D17,
    0x9BBD: 0x5D5C,
    0x9BBE: 0x5D1F,
    0x9BBF: 0x5D1B,
    0x9BC0: 0x5D11,
    0x9BC1: 0x5D14,
    0x9BC2: 0x5D22,
    0x9BC3: 0x5D1A,
    0x9BC4: 0x5D19,
    0x9BC5: 0x5D18,
    0x9BC6: 0x5D4C,
    0x9BC7: 0x5D52,
    0x9BC8: 0x5D4E,
    0x9BC9: 0x5D4B,
    0x9BCA: 0x5D6C,
    0x9BCB: 0x5D73,
    0x9BCC: 0x5D76,
    0x9BCD: 0x5D87,
    0x9BCE: 0x5D84,
    0x9BCF: 0x5D82,
    0x9BD0: 0x5DA2,
    0x9BD1: 0x5D9D,
    0x9BD2: 0x5DAC,
    0x9BD3: 0x5DAE,
    0x9BD4: 0x5DBD,
    0x9BD5: 0x5D90,
    0x9BD6: 0x5DB7,
    0x9BD7: 0x5DBC,
    0x9BD8: 0x5DC9,
    0x9BD9: 0x5DCD,
    0x9BDA: 0x5DD3,
    0x9BDB: 0x5DD2,
    0x9BDC: 0x5DD6,
    0x9BDD: 0x5DDB,
    0x9BDE: 0x5DEB,
    0x9BDF: 0x5DF2,
    0x9BE0: 0x5DF5,
    0x9BE1: 0x5E0B,
    0x9BE2: 0x5E1A,
    0x9BE3: 0x5E19,
    0x9BE4: 0x5E11,
    0x9BE5: 0x5E1B,
    0x9BE6: 0x5E36,
    0x9BE7: 0x5E37,
    0x9BE8: 0x5E44,
    0x9BE9: 0x5E43,
    0x9BEA: 0x5E40,
    0x9BEB: 0x5E4E,
    0x9BEC: 0x5E57,
    0x9BED: 0x5E54,
    0x9BEE: 0x5E5F,
    0x9BEF: 0x5E62,
    0x9BF0: 0x5E64,
    0x9BF1: 0x5E47,
    0x9BF2: 0x5E75,
    0x9BF3: 0x5E76,
    0x9BF4: 0x5E7A,
    0x9BF5: 0x9EBC,
    0x9BF6: 0x5E7F,
    0x9BF7: 0x5EA0,
    0x9BF8: 0x5EC1,
    0x9BF9: 0x5EC2,
    0x9BFA: 0x5EC8,
    0x9BFB: 0x5ED0,
    0x9BFC: 0x5ECF,
    0x9C40: 0x5ED6,
    0x9C41: 0x5EE3,
    0x9C42: 0x5EDD,
    0x9C43: 0x5EDA,
    0x9C44: 0x5EDB,
    0x9C45: 0x5EE2,
    0x9C46: 0x5EE1,
    0x9C47: 0x5EE8,
    0x9C48: 0x5EE9,
    0x9C49: 0x5EEC,
    0x9C4A: 0x5EF1,
    0x9C4B: 0x5EF3,
    0x9C4C: 0x5EF0,
    0x9C4D: 0x5EF4,
    0x9C4E: 0x5EF8,
    0x9C4F: 0x5EFE,
    0x9C50: 0x5F03,
    0x9C51: 0x5F09,
    0x9C52: 0x5F5D,
    0x9C53: 0x5F5C,
    0x9C54: 0x5F0B,
    0x9C55: 0x5F11,
    0x9C56: 0x5F16,
    0x9C57: 0x5F29,
    0x9C58: 0x5F2D,
    0x9C59: 0x5F38,
    0x9C5A: 0x5F41,
    0x9C5B: 0x5F48,
    0x9C5C: 0x5F4C,
    0x9C5D: 0x5F4E,
    0x9C5E: 0x5F2F,
    0x9C5F: 0x5F51,
    0x9C60: 0x5F56,
    0x9C61: 0x5F57,
    0x9C62: 0x5F59,
    0x9C63: 0x5F61,
    0x9C64: 0x5F6D,
    0x9C65: 0x5F73,
    0x9C66: 0x5F77,
    0x9C67: 0x5F83,
    0x9C68: 0x5F82,
    0x9C69: 0x5F7F,
    0x9C6A: 0x5F8A,
    0x9C6B: 0x5F88,
    0x9C6C: 0x5F91,
    0x9C6D: 0x5F87,
    0x9C6E: 0x5F9E,
    0x9C6F: 0x5F99,
    0x9C70: 0x5F98,
    0x9C71: 0x5FA0,
    0x9C72: 0x5FA8,
    0x9C73: 0x5FAD,
    0x9C74: 0x5FBC,
    0x9C75: 0x5FD6,
    0x9C76: 0x5FFB,
    0x9C77: 0x5FE4,
    0x9C78: 0x5FF8,
    0x9C79: 0x5FF1,
    0x9C7A: 0x5FDD,
    0x9C7B: 0x60B3,
    0x9C7C: 0x5FFF,
    0x9C7D: 0x6021,
    0x9C7E: 0x6060,
    0x9C80: 0x6019,
    0x9C81: 0x6010,
    0x9C82: 0x6029,
    0x9C83: 0x600E,
    0x9C84: 0x6031,
    0x9C85: 0x601B,
    0x9C86: 0x6015,
    0x9C87: 0x602B,
    0x9C88: 0x6026,
    0x9C89: 0x600F,
    0x9C8A: 0x603A,
    0x9C8B: 0x605A,
    0x9C8C: 0x6041,
    0x9C8D: 0x606A,
    0x9C8E: 0x6077,
    0x9C8F: 0x605F,
    0x9C90: 0x604A,
    0x9C91: 0x6046,
    0x9C92: 0x604D,
    0x9C93: 0x6063,
    0x9C94: 0x6043,
    0x9C95: 0x6064,
    0x9C96: 0x6042,
    0x9C97: 0x606C,
    0x9C98: 0x606B,
    0x9C99: 0x6059,
    0x9C9A: 0x6081,
    0x9C9B: 0x608D,
    0x9C9C: 0x60E7,
    0x9C9D: 0x6083,
    0x9C9E: 0x609A,
    0x9C9F: 0x6084,
    0x9CA0: 0x609B,
    0x9CA1: 0x6096,
    0x9CA2: 0x6097,
    0x9CA3: 0x6092,
    0x9CA4: 0x60A7,
    0x9CA5: 0x608B,
    0x9CA6: 0x60E1,
    0x9CA7: 0x60B8,
    0x9CA8: 0x60E0,
    0x9CA9: 0x60D3,
    0x9CAA: 0x60B4,
    0x9CAB: 0x5FF0,
    0x9CAC: 0x60BD,
    0x9CAD: 0x60C6,
    0x9CAE: 0x60B5,
    0x9CAF: 0x60D8,
    0x9CB0: 0x614D,
    0x9CB1: 0x6115,
    0x9CB2: 0x6106,
    0x9CB3: 0x60F6,
    0x9CB4: 0x60F7,
    0x9CB5: 0x6100,
    0x9CB6: 0x60F4,
    0x9CB7: 0x60FA,
    0x9CB8: 0x6103,
    0x9CB9: 0x6121,
    0x9CBA: 0x60FB,
    0x9CBB: 0x60F1,
    0x9CBC: 0x610D,
    0x9CBD: 0x610E,
    0x9CBE: 0x6147,
    0x9CBF: 0x613E,
    0x9CC0: 0x6128,
    0x9CC1: 0x6127,
    0x9CC2: 0x614A,
    0x9CC3: 0x613F,
    0x9CC4: 0x613C,
    0x9CC5: 0x612C,
    0x9CC6: 0x6134,
    0x9CC7: 0x613D,
    0x9CC8: 0x6142,
    0x9CC9: 0x6144,
    0x9CCA: 0x6173,
    0x9CCB: 0x6177,
    0x9CCC: 0x6158,
    0x9CCD: 0x6159,
    0x9CCE: 0x615A,
    0x9CCF: 0x616B,
    0x9CD0: 0x6174,
    0x9CD1: 0x616F,
    0x9CD2: 0x6165,
    0x9CD3: 0x6171,
    0x9CD4: 0x615F,
    0x9CD5: 0x615D,
    0x9CD6: 0x6153,
    0x9CD7: 0x6175,
    0x9CD8: 0x6199,
    0x9CD9: 0x6196,
    0x9CDA: 0x6187,
    0x9CDB: 0x61AC,
    0x9CDC: 0x6194,
    0x9CDD: 0x619A,
    0x9CDE: 0x618A,
    0x9CDF: 0x6191,
    0x9CE0: 0x61AB,
    0x9CE1: 0x61AE,
    0x9CE2: 0x61CC,
    0x9CE3: 0x61CA,
    0x9CE4: 0x61C9,
    0x9CE5: 0x61F7,
    0x9CE6: 0x61C8,
    0x9CE7: 0x61C3,
    0x9CE8: 0x61C6,
    0x9CE9: 0x61BA,
    0x9CEA: 0x61CB,
    0x9CEB: 0x7F79,
    0x9CEC: 0x61CD,
    0x9CED: 0x61E6,
    0x9CEE: 0x61E3,
    0x9CEF: 0x61F6,
    0x9CF0: 0x61FA,
    0x9CF1: 0x61F4,
    0x9CF2: 0x61FF,
    0x9CF3: 0x61FD,
    0x9CF4: 0x61FC,
    0x9CF5: 0x61FE,
    0x9CF6: 0x6200,
    0x9CF7: 0x6208,
    0x9CF8: 0x6209,
    0x9CF9: 0x620D,
    0x9CFA: 0x620C,
    0x9CFB: 0x6214,
    0x9CFC: 0x621B,
    0x9D40: 0x621E,
    0x9D41: 0x6221,
    0x9D42: 0x622A,
    0x9D43: 0x622E,
    0x9D44: 0x6230,
    0x9D45: 0x6232,
    0x9D46: 0x6233,
    0x9D47: 0x6241,
    0x9D48: 0x624E,
    0x9D49: 0x625E,
    0x9D4A: 0x6263,
    0x9D4B: 0x625B,
    0x9D4C: 0x6260,
    0x9D4D: 0x6268,
    0x9D4E: 0x627C,
    0x9D4F: 0x6282,
    0x9D50: 0x6289,
    0x9D51: 0x627E,
    0x9D52: 0x6292,
    0x9D53: 0x6293,
    0x9D54: 0x6296,
    0x9D55: 0x62D4,
    0x9D56: 0x6283,
    0x9D57: 0x6294,
    0x9D58: 0x62D7,
    0x9D59: 0x62D1,
    0x9D5A: 0x62BB,
    0x9D5B: 0x62CF,
    0x9D5C: 0x62FF,
    0x9D5D: 0x62C6,
    0x9D5E: 0x64D4,
    0x9D5F: 0x62C8,
    0x9D60: 0x62DC,
    0x9D61: 0x62CC,
    0x9D62: 0x62CA,
    0x9D63: 0x62C2,
    0x9D64: 0x62C7,
    0x9D65: 0x629B,
    0x9D66: 0x62C9,
    0x9D67: 0x630C,
    0x9D68: 0x62EE,
    0x9D69: 0x62F1,
    0x9D6A: 0x6327,
    0x9D6B: 0x6302,
    0x9D6C: 0x6308,
    0x9D6D: 0x62EF,
    0x9D6E: 0x62F5,
    0x9D6F: 0x6350,
    0x9D70: 0x633E,
    0x9D71: 0x634D,
    0x9D72: 0x641C,
    0x9D73: 0x634F,
    0x9D74: 0x6396,
    0x9D75: 0x638E,
    0x9D76: 0x6380,
    0x9D77: 0x63AB,
    0x9D78: 0x6376,
    0x9D79: 0x63A3,
    0x9D7A: 0x638F,
    0x9D7B: 0x6389,
    0x9D7C: 0x639F,
    0x9D7D: 0x63B5,
    0x9D7E: 0x636B,
    0x9D80: 0x6369,
    0x9D81: 0x63BE,
    0x9D82: 0x63E9,
    0x9D83: 0x63C0,
    0x9D84: 0x63C6,
    0x9D85: 0x63E3,
    0x9D86: 0x63C9,
    0x9D87: 0x63D2,
    0x9D88: 0x63F6,
    0x9D89: 0x63C4,
    0x9D8A: 0x6416,
    0x9D8B: 0x6434,
    0x9D8C: 0x6406,
    0x9D8D: 0x6413,
    0x9D8E: 0x6426,
    0x9D8F: 0x6436,
    0x9D90: 0x651D,
    0x9D91: 0x6417,
    0x9D92: 0x6428,
    0x9D93: 0x640F,
    0x9D94: 0x6467,
    0x9D95: 0x646F,
    0x9D96: 0x6476,
    0x9D97: 0x644E,
    0x9D98: 0x652A,
    0x9D99: 0x6495,
    0x9D9A: 0x6493,
    0x9D9B: 0x64A5,
    0x9D9C: 0x64A9,
    0x9D9D: 0x6488,
    0x9D9E: 0x64BC,
    0x9D9F: 0x64DA,
    0x9DA0: 0x64D2,
    0x9DA1: 0x64C5,
    0x9DA2: 0x64C7,
    0x9DA3: 0x64BB,
    0x9DA4: 0x64D8,
    0x9DA5: 0x64C2,
    0x9DA6: 0x64F1,
    0x9DA7: 0x64E7,
    0x9DA8: 0x8209,
    0x9DA9: 0x64E0,
    0x9DAA: 0x64E1,
    0x9DAB: 0x62AC,
    0x9DAC: 0x64E3,
    0x9DAD: 0x64EF,
    0x9DAE: 0x652C,
    0x9DAF: 0x64F6,
    0x9DB0: 0x64F4,
    0x9DB1: 0x64F2,
    0x9DB2: 0x64FA,
    0x9DB3: 0x6500,
    0x9DB4: 0x64FD,
    0x9DB5: 0x6518,
    0x9DB6: 0x651C,
    0x9DB7: 0x6505,
    0x9DB8: 0x6524,
    0x9DB9: 0x6523,
    0x9DBA: 0x652B,
    0x9DBB: 0x6534,
    0x9DBC: 0x6535,
    0x9DBD: 0x6537,
    0x9DBE: 0x6536,
    0x9DBF: 0x6538,
    0x9DC0: 0x754B,
    0x9DC1: 0x6548,
    0x9DC2: 0x6556,
    0x9DC3: 0x6555,
    0x9DC4: 0x654D,
    0x9DC5: 0x6558,
    0x9DC6: 0x655E,
    0x9DC7: 0x655D,
    0x9DC8: 0x6572,
    0x9DC9: 0x6578,
    0x9DCA: 0x6582,
    0x9DCB: 0x6583,
    0x9DCC: 0x8B8A,
    0x9DCD: 0x659B,
    0x9DCE: 0x659F,
    0x9DCF: 0x65AB,
    0x9DD0: 0x65B7,
    0x9DD1: 0x65C3,
    0x9DD2: 0x65C6,
    0x9DD3: 0x65C1,
    0x9DD4: 0x65C4,
    0x9DD5: 0x65CC,
    0x9DD6: 0x65D2,
    0x9DD7: 0x65DB,
    0x9DD8: 0x65D9,
    0x9DD9: 0x65E0,
    0x9DDA: 0x65E1,
    0x9DDB: 0x65F1,
    0x9DDC: 0x6772,
    0x9DDD: 0x660A,
    0x9DDE: 0x6603,
    0x9DDF: 0x65FB,
    0x9DE0: 0x6773,
    0x9DE1: 0x6635,
    0x9DE2: 0x6636,
    0x9DE3: 0x6634,
    0x9DE4: 0x661C,
    0x9DE5: 0x664F,
    0x9DE6: 0x6644,
    0x9DE7: 0x6649,
    0x9DE8: 0x6641,
    0x9DE9: 0x665E,
    0x9DEA: 0x665D,
    0x9DEB: 0x6664,
    0x9DEC: 0x6667,
    0x9DED: 0x6668,
    0x9DEE: 0x665F,
    0x9DEF: 0x6662,
    0x9DF0: 0x6670,
    0x9DF1: 0x6683,
    0x9DF2: 0x6688,
    0x9DF3: 0x668E,
    0x9DF4: 0x6689,
    0x9DF5: 0x6684,
    0x9DF6: 0x6698,
    0x9DF7: 0x669D,
    0x9DF8: 0x66C1,
    0x9DF9: 0x66B9,
    0x9DFA: 0x66C9,
    0x9DFB: 0x66BE,
    0x9DFC: 0x66BC,
    0x9E40: 0x66C4,
    0x9E41: 0x66B8,
    0x9E42: 0x66D6,
    0x9E43: 0x66DA,
    0x9E44: 0x66E0,
    0x9E45: 0x663F,
    0x9E46: 0x66E6,
    0x9E47: 0x66E9,
    0x9E48: 0x66F0,
    0x9E49: 0x66F5,
    0x9E4A: 0x66F7,
    0x9E4B: 0x670F,
    0x9E4C: 0x6716,
    0x9E4D: 0x671E,
    0x9E4E: 0x6726,
    0x9E4F: 0x6727,
    0x9E50: 0x9738,
    0x9E51: 0x672E,
    0x9E52: 0x673F,
    0x9E53: 0x6736,
    0x9E54: 0x6741,
    0x9E55: 0x6738,
    0x9E56: 0x6737,
    0x9E57: 0x6746,
    0x9E58: 0x675E,
    0x9E59: 0x6760,
    0x9E5A: 0x6759,
    0x9E5B: 0x6763,
    0x9E5C: 0x6764,
    0x9E5D: 0x6789,
    0x9E5E: 0x6770,
    0x9E5F: 0x67A9,
    0x9E60: 0x677C,
    0x9E61: 0x676A,
    0x9E62: 0x678C,
    0x9E63: 0x678B,
    0x9E64: 0x67A6,
    0x9E65: 0x67A1,
    0x9E66: 0x6785,
    0x9E67: 0x67B7,
    0x9E68: 0x67EF,
    0x9E69: 0x67B4,
    0x9E6A: 0x67EC,
    0x9E6B: 0x67B3,
    0x9E6C: 0x67E9,
    0x9E6D: 0x67B8,
    0x9E6E: 0x67E4,
    0x9E6F: 0x67DE,
    0x9E70: 0x67DD,
    0x9E71: 0x67E2,
    0x9E72: 0x67EE,
    0x9E73: 0x67B9,
    0x9E74: 0x67CE,
    0x9E75: 0x67C6,
    0x9E76: 0x67E7,
    0x9E77: 0x6A9C,
    0x9E78: 0x681E,
    0x9E79: 0x6846,
    0x9E7A: 0x6829,
    0x9E7B: 0x6840,
    0x9E7C: 0x684D,
    0x9E7D: 0x6832,
    0x9E7E: 0x684E,
    0x9E80: 0x68B3,
    0x9E81: 0x682B,
    0x9E82: 0x6859,
    0x9E83: 0x6863,
    0x9E84: 0x6877,
    0x9E85: 0x687F,
    0x9E86: 0x689F,
    0x9E87: 0x688F,
    0x9E88: 0x68AD,
    0x9E89: 0x6894,
    0x9E8A: 0x689D,
    0x9E8B: 0x689B,
    0x9E8C: 0x6883,
    0x9E8D: 0x6AAE,
    0x9E8E: 0x68B9,
    0x9E8F: 0x6874,
    0x9E90: 0x68B5,
    0x9E91: 0x68A0,
    0x9E92: 0x68BA,
    0x9E93: 0x690F,
    0x9E94: 0x688D,
    0x9E95: 0x687E,
    0x9E96: 0x6901,
    0x9E97: 0x68CA,
    0x9E98: 0x6908,
    0x9E99: 0x68D8,
    0x9E9A: 0x6922,
    0x9E9B: 0x6926,
    0x9E9C: 0x68E1,
    0x9E9D: 0x690C,
    0x9E9E: 0x68CD,
    0x9E9F: 0x68D4,
    0x9EA0: 0x68E7,
    0x9EA1: 0x68D5,
    0x9EA2: 0x6936,
    0x9EA3: 0x6912,
    0x9EA4: 0x6904,
    0x9EA5: 0x68D7,
    0x9EA6: 0x68E3,
    0x9EA7: 0x6925,
    0x9EA8: 0x68F9,
    0x9EA9: 0x68E0,
    0x9EAA: 0x68EF,
    0x9EAB: 0x6928,
    0x9EAC: 0x692A,
    0x9EAD: 0x691A,
    0x9EAE: 0x6923,
    0x9EAF: 0x6921,
    0x9EB0: 0x68C6,
    0x9EB1: 0x6979,
    0x9EB2: 0x6977,
    0x9EB3: 0x695C,
    0x9EB4: 0x6978,
    0x9EB5: 0x696B,
    0x9EB6: 0x6954,
    0x9EB7: 0x697E,
    0x9EB8: 0x696E,
    0x9EB9: 0x6939,
    0x9EBA: 0x6974,
    0x9EBB: 0x693D,
    0x9EBC: 0x6959,
    0x9EBD: 0x6930,
    0x9EBE: 0x6961,
    0x9EBF: 0x695E,
    0x9EC0: 0x695D,
    0x9EC1: 0x6981,
    0x9EC2: 0x696A,
    0x9EC3: 0x69B2,
    0x9EC4: 0x69AE,
    0x9EC5: 0x69D0,
    0x9EC6: 0x69BF,
    0x9EC7: 0x69C1,
    0x9EC8: 0x69D3,
    0x9EC9: 0x69BE,
    0x9ECA: 0x69CE,
    0x9ECB: 0x5BE8,
    0x9ECC: 0x69CA,
    0x9ECD: 0x69DD,
    0x9ECE: 0x69BB,
    0x9ECF: 0x69C3,
    0x9ED0: 0x69A7,
    0x9ED1: 0x6A2E,
    0x9ED2: 0x6991,
    0x9ED3: 0x69A0,
    0x9ED4: 0x699C,
    0x9ED5: 0x6995,
    0x9ED6: 0x69B4,
    0x9ED7: 0x69DE,
    0x9ED8: 0x69E8,
    0x9ED9: 0x6A02,
    0x9EDA: 0x6A1B,
    0x9EDB: 0x69FF,
    0x9EDC: 0x6B0A,
    0x9EDD: 0x69F9,
    0x9EDE: 0x69F2,
    0x9EDF: 0x69E7,
    0x9EE0: 0x6A05,
    0x9EE1: 0x69B1,
    0x9EE2: 0x6A1E,
    0x9EE3: 0x69ED,
    0x9EE4: 0x6A14,
    0x9EE5: 0x69EB,
    0x9EE6: 0x6A0A,
    0x9EE7: 0x6A12,
    0x9EE8: 0x6AC1,
    0x9EE9: 0x6A23,
    0x9EEA: 0x6A13,
    0x9EEB: 0x6A44,
    0x9EEC: 0x6A0C,
    0x9EED: 0x6A72,
    0x9EEE: 0x6A36,
    0x9EEF: 0x6A78,
    0x9EF0: 0x6A47,
    0x9EF1: 0x6A62,
    0x9EF2: 0x6A59,
    0x9EF3: 0x6A66,
    0x9EF4: 0x6A48,
    0x9EF5: 0x6A38,
    0x9EF6: 0x6A22,
    0x9EF7: 0x6A90,
    0x9EF8: 0x6A8D,
    0x9EF9: 0x6AA0,
    0x9EFA: 0x6A84,
    0x9EFB: 0x6AA2,
    0x9EFC: 0x6AA3,
    0x9F40: 0x6A97,
    0x9F41: 0x8617,
    0x9F42: 0x6ABB,
    0x9F43: 0x6AC3,
    0x9F44: 0x6AC2,
    0x9F45: 0x6AB8,
    0x9F46: 0x6AB3,
    0x9F47: 0x6AAC,
    0x9F48: 0x6ADE,
    0x9F49: 0x6AD1,
    0x9F4A: 0x6ADF,
    0x9F4B: 0x6AAA,
    0x9F4C: 0x6ADA,
    0x9F4D: 0x6AEA,
    0x9F4E: 0x6AFB,
    0x9F4F: 0x6B05,
    0x9F50: 0x8616,
    0x9F51: 0x6AFA,
    0x9F52: 0x6B12,
    0x9F53: 0x6B16,
    0x9F54: 0x9B31,
    0x9F55: 0x6B1F,
    0x9F56: 0x6B38,
    0x9F57: 0x6B37,
    0x9F58: 0x76DC,
    0x9F59: 0x6B39,
    0x9F5A: 0x98EE,
    0x9F5B: 0x6B47,
    0x9F5C: 0x6B43,
    0x9F5D: 0x6B49,
    0x9F5E: 0x6B50,
    0x9F5F: 0x6B59,
    0x9F60: 0x6B54,
    0x9F61: 0x6B5B,
    0x9F62: 0x6B5F,
    0x9F63: 0x6B61,
    0x9F64: 0x6B78,
    0x9F65: 0x6B79,
    0x9F66: 0x6B7F,
    0x9F67: 0x6B80,
    0x9F68: 0x6B84,
    0x9F69: 0x6B83,
    0x9F6A: 0x6B8D,
    0x9F6B: 0x6B98,
    0x9F6C: 0x6B95,
    0x9F6D: 0x6B9E,
    0x9F6E: 0x6BA4,
    0x9F6F: 0x6BAA,
    0x9F70: 0x6BAB,
    0x9F71: 0x6BAF,
    0x9F72: 0x6BB2,
    0x9F73: 0x6BB1,
    0x9F74: 0x6BB3,
    0x9F75: 0x6BB7,
    0x9F76: 0x6BBC,
    0x9F77: 0x6BC6,
    0x9F78: 0x6BCB,
    0x9F79: 0x6BD3,
    0x9F7A: 0x6BDF,
    0x9F7B: 0x6BEC,
    0x9F7C: 0x6BEB,
    0x9F7D: 0x6BF3,
    0x9F7E: 0x6BEF,
    0x9F80: 0x9EBE,
    0x9F81: 0x6C08,
    0x9F82: 0x6C13,
    0x9F83: 0x6C14,
    0x9F84: 0x6C1B,
    0x9F85: 0x6C24,
    0x9F86: 0x6C23,
    0x9F87: 0x6C5E,
    0x9F88: 0x6C55,
    0x9F89: 0x6C62,
    0x9F8A: 0x6C6A,
    0x9F8B: 0x6C82,
    0x9F8C: 0x6C8D,
    0x9F8D: 0x6C9A,
    0x9F8E: 0x6C81,
    0x9F8F: 0x6C9B,
    0x9F90: 0x6C7E,
    0x9F91: 0x6C68,
    0x9F92: 0x6C73,
    0x9F93: 0x6C92,
    0x9F94: 0x6C90,
    0x9F95: 0x6CC4,
    0x9F96: 0x6CF1,
    0x9F97: 0x6CD3,
    0x9F98: 0x6CBD,
    0x9F99: 0x6CD7,
    0x9F9A: 0x6CC5,
    0x9F9B: 0x6CDD,
    0x9F9C: 0x6CAE,
    0x9F9D: 0x6CB1,
    0x9F9E: 0x6CBE,
    0x9F9F: 0x6CBA,
    0x9FA0: 0x6CDB,
    0x9FA1: 0x6CEF,
    0x9FA2: 0x6CD9,
    0x9FA3: 0x6CEA,
    0x9FA4: 0x6D1F,
    0x9FA5: 0x884D,
    0x9FA6: 0x6D36,
    0x9FA7: 0x6D2B,
    0x9FA8: 0x6D3D,
    0x9FA9: 0x6D38,
    0x9FAA: 0x6D19,
    0x9FAB: 0x6D35,
    0x9FAC: 0x6D33,
    0x9FAD: 0x6D12,
    0x9FAE: 0x6D0C,
    0x9FAF: 0x6D63,
    0x9FB0: 0x6D93,
    0x9FB1: 0x6D64,
    0x9FB2: 0x6D5A,
    0x9FB3: 0x6D79,
    0x9FB4: 0x6D59,
    0x9FB5: 0x6D8E,
    0x9FB6: 0x6D95,
    0x9FB7: 0x6FE4,
    0x9FB8: 0x6D85,
    0x9FB9: 0x6DF9,
    0x9FBA: 0x6E15,
    0x9FBB: 0x6E0A,
    0x9FBC: 0x6DB5,
    0x9FBD: 0x6DC7,
    0x9FBE: 0x6DE6,
    0x9FBF: 0x6DB8,
    0x9FC0: 0x6DC6,
    0x9FC1: 0x6DEC,
    0x9FC2: 0x6DDE,
    0x9FC3: 0x6DCC,
    0x9FC4: 0x6DE8,
    0x9FC5: 0x6DD2,
    0x9FC6: 0x6DC5,
    0x9FC7: 0x6DFA,
    0x9FC8: 0x6DD9,
    0x9FC9: 0x6DE4,
    0x9FCA: 0x6DD5,
    0x9FCB: 0x6DEA,
    0x9FCC: 0x6DEE,
    0x9FCD: 0x6E2D,
    0x9FCE: 0x6E6E,
    0x9FCF: 0x6E2E,
    0x9FD0: 0x6E19,
    0x9FD1: 0x6E72,
    0x9FD2: 0x6E5F,
    0x9FD3: 0x6E3E,
    0x9FD4: 0x6E23,
    0x9FD5: 0x6E6B,
    0x9FD6: 0x6E2B,
    0x9FD7: 0x6E76,
    0x9FD8: 0x6E4D,
    0x9FD9: 0x6E1F,
    0x9FDA: 0x6E43,
    0x9FDB: 0x6E3A,
    0x9FDC: 0x6E4E,
    0x9FDD: 0x6E24,
    0x9FDE: 0x6EFF,
    0x9FDF: 0x6E1D,
    0x9FE0: 0x6E38,
    0x9FE1: 0x6E82,
    0x9FE2: 0x6EAA,
    0x9FE3: 0x6E98,
    0x9FE4: 0x6EC9,
    0x9FE5: 0x6EB7,
    0x9FE6: 0x6ED3,
    0x9FE7: 0x6EBD,
    0x9FE8: 0x6EAF,
    0x9FE9: 0x6EC4,
    0x9FEA: 0x6EB2,
    0x9FEB: 0x6ED4,
    0x9FEC: 0x6ED5,
    0x9FED: 0x6E8F,
    0x9FEE: 0x6EA5,
    0x9FEF: 0x6EC2,
    0x9FF0: 0x6E9F,
    0x9FF1: 0x6F41,
    0x9FF2: 0x6F11,
    0x9FF3: 0x704C,
    0x9FF4: 0x6EEC,
    0x9FF5: 0x6EF8,
    0x9FF6: 0x6EFE,
    0x9FF7: 0x6F3F,
    0x9FF8: 0x6EF2,
    0x9FF9: 0x6F31,
    0x9FFA: 0x6EEF,
    0x9FFB: 0x6F32,
    0x9FFC: 0x6ECC,
    0xA1: 0xFF61,
    0xA2: 0xFF62,
    0xA3: 0xFF63,
    0xA4: 0xFF64,
    0xA5: 0xFF65,
    0xA6: 0xFF66,
    0xA7: 0xFF67,
    0xA8: 0xFF68,
    0xA9: 0xFF69,
    0xAA: 0xFF6A,
    0xAB: 0xFF6B,
    0xAC: 0xFF6C,
    0xAD: 0xFF6D,
    0xAE: 0xFF6E,
    0xAF: 0xFF6F,
    0xB0: 0xFF70,
    0xB1: 0xFF71,
    0xB2: 0xFF72,
    0xB3: 0xFF73,
    0xB4: 0xFF74,
    0xB5: 0xFF75,
    0xB6: 0xFF76,
    0xB7: 0xFF77,
    0xB8: 0xFF78,
    0xB9: 0xFF79,
    0xBA: 0xFF7A,
    0xBB: 0xFF7B,
    0xBC: 0xFF7C,
    0xBD: 0xFF7D,
    0xBE: 0xFF7E,
    0xBF: 0xFF7F,
    0xC0: 0xFF80,
    0xC1: 0xFF81,
    0xC2: 0xFF82,
    0xC3: 0xFF83,
    0xC4: 0xFF84,
    0xC5: 0xFF85,
    0xC6: 0xFF86,
    0xC7: 0xFF87,
    0xC8: 0xFF88,
    0xC9: 0xFF89,
    0xCA: 0xFF8A,
    0xCB: 0xFF8B,
    0xCC: 0xFF8C,
    0xCD: 0xFF8D,
    0xCE: 0xFF8E,
    0xCF: 0xFF8F,
    0xD0: 0xFF90,
    0xD1: 0xFF91,
    0xD2: 0xFF92,
    0xD3: 0xFF93,
    0xD4: 0xFF94,
    0xD5: 0xFF95,
    0xD6: 0xFF96,
    0xD7: 0xFF97,
    0xD8: 0xFF98,
    0xD9: 0xFF99,
    0xDA: 0xFF9A,
    0xDB: 0xFF9B,
    0xDC: 0xFF9C,
    0xDD: 0xFF9D,
    0xDE: 0xFF9E,
    0xDF: 0xFF9F,
    0xE040: 0x6F3E,
    0xE041: 0x6F13,
    0xE042: 0x6EF7,
    0xE043: 0x6F86,
    0xE044: 0x6F7A,
    0xE045: 0x6F78,
    0xE046: 0x6F81,
    0xE047: 0x6F80,
    0xE048: 0x6F6F,
    0xE049: 0x6F5B,
    0xE04A: 0x6FF3,
    0xE04B: 0x6F6D,
    0xE04C: 0x6F82,
    0xE04D: 0x6F7C,
    0xE04E: 0x6F58,
    0xE04F: 0x6F8E,
    0xE050: 0x6F91,
    0xE051: 0x6FC2,
    0xE052: 0x6F66,
    0xE053: 0x6FB3,
    0xE054: 0x6FA3,
    0xE055: 0x6FA1,
    0xE056: 0x6FA4,
    0xE057: 0x6FB9,
    0xE058: 0x6FC6,
    0xE059: 0x6FAA,
    0xE05A: 0x6FDF,
    0xE05B: 0x6FD5,
    0xE05C: 0x6FEC,
    0xE05D: 0x6FD4,
    0xE05E: 0x6FD8,
    0xE05F: 0x6FF1,
    0xE060: 0x6FEE,
    0xE061: 0x6FDB,
    0xE062: 0x7009,
    0xE063: 0x700B,
    0xE064: 0x6FFA,
    0xE065: 0x7011,
    0xE066: 0x7001,
    0xE067: 0x700F,
    0xE068: 0x6FFE,
    0xE069: 0x701B,
    0xE06A: 0x701A,
    0xE06B: 0x6F74,
    0xE06C: 0x701D,
    0xE06D: 0x7018,
    0xE06E: 0x701F,
    0xE06F: 0x7030,
    0xE070: 0x703E,
    0xE071: 0x7032,
    0xE072: 0x7051,
    0xE073: 0x7063,
    0xE074: 0x7099,
    0xE075: 0x7092,
    0xE076: 0x70AF,
    0xE077: 0x70F1,
    0xE078: 0x70AC,
    0xE079: 0x70B8,
    0xE07A: 0x70B3,
    0xE07B: 0x70AE,
    0xE07C: 0x70DF,
    0xE07D: 0x70CB,
    0xE07E: 0x70DD,
    0xE080: 0x70D9,
    0xE081: 0x7109,
    0xE082: 0x70FD,
    0xE083: 0x711C,
    0xE084: 0x7119,
    0xE085: 0x7165,
    0xE086: 0x7155,
    0xE087: 0x7188,
    0xE088: 0x7166,
    0xE089: 0x7162,
    0xE08A: 0x714C,
    0xE08B: 0x7156,
    0xE08C: 0x716C,
    0xE08D: 0x718F,
    0xE08E: 0x71FB,
    0xE08F: 0x7184,
    0xE090: 0x7195,
    0xE091: 0x71A8,
    0xE092: 0x71AC,
    0xE093: 0x71D7,
    0xE094: 0x71B9,
    0xE095: 0x71BE,
    0xE096: 0x71D2,
    0xE097: 0x71C9,
    0xE098: 0x71D4,
    0xE099: 0x71CE,
    0xE09A: 0x71E0,
    0xE09B: 0x71EC,
    0xE09C: 0x71E7,
    0xE09D: 0x71F5,
    0xE09E: 0x71FC,
    0xE09F: 0x71F9,
    0xE0A0: 0x71FF,
    0xE0A1: 0x720D,
    0xE0A2: 0x7210,
    0xE0A3: 0x721B,
    0xE0A4: 0x7228,
    0xE0A5: 0x722D,
    0xE0A6: 0x722C,
    0xE0A7: 0x7230,
    0xE0A8: 0x7232,
    0xE0A9: 0x723B,
    0xE0AA: 0x723C,
    0xE0AB: 0x723F,
    0xE0AC: 0x7240,
    0xE0AD: 0x7246,
    0xE0AE: 0x724B,
    0xE0AF: 0x7258,
    0xE0B0: 0x7274,
    0xE0B1: 0x727E,
    0xE0B2: 0x7282,
    0xE0B3: 0x7281,
    0xE0B4: 0x7287,
    0xE0B5: 0x7292,
    0xE0B6: 0x7296,
    0xE0B7: 0x72A2,
    0xE0B8: 0x72A7,
    0xE0B9: 0x72B9,
    0xE0BA: 0x72B2,
    0xE0BB: 0x72C3,
    0xE0BC: 0x72C6,
    0xE0BD: 0x72C4,
    0xE0BE: 0x72CE,
    0xE0BF: 0x72D2,
    0xE0C0: 0x72E2,
    0xE0C1: 0x72E0,
    0xE0C2: 0x72E1,
    0xE0C3: 0x72F9,
    0xE0C4: 0x72F7,
    0xE0C5: 0x500F,
    0xE0C6: 0x7317,
    0xE0C7: 0x730A,
    0xE0C8: 0x731C,
    0xE0C9: 0x7316,
    0xE0CA: 0x731D,
    0xE0CB: 0x7334,
    0xE0CC: 0x732F,
    0xE0CD: 0x7329,
    0xE0CE: 0x7325,
    0xE0CF: 0x733E,
    0xE0D0: 0x734E,
    0xE0D1: 0x734F,
    0xE0D2: 0x9ED8,
    0xE0D3: 0x7357,
    0xE0D4: 0x736A,
    0xE0D5: 0x7368,
    0xE0D6: 0x7370,
    0xE0D7: 0x7378,
    0xE0D8: 0x7375,
    0xE0D9: 0x737B,
    0xE0DA: 0x737A,
    0xE0DB: 0x73C8,
    0xE0DC: 0x73B3,
    0xE0DD: 0x73CE,
    0xE0DE: 0x73BB,
    0xE0DF: 0x73C0,
    0xE0E0: 0x73E5,
    0xE0E1: 0x73EE,
    0xE0E2: 0x73DE,
    0xE0E3: 0x74A2,
    0xE0E4: 0x7405,
    0xE0E5: 0x746F,
    0xE0E6: 0x7425,
    0xE0E7: 0x73F8,
    0xE0E8: 0x7432,
    0xE0E9: 0x743A,
    0xE0EA: 0x7455,
    0xE0EB: 0x743F,
    0xE0EC: 0x745F,
    0xE0ED: 0x7459,
    0xE0EE: 0x7441,
    0xE0EF: 0x745C,
    0xE0F0: 0x7469,
    0xE0F1: 0x7470,
    0xE0F2: 0x7463,
    0xE0F3: 0x746A,
    0xE0F4: 0x7476,
    0xE0F5: 0x747E,
    0xE0F6: 0x748B,
    0xE0F7: 0x749E,
    0xE0F8: 0x74A7,
    0xE0F9: 0x74CA,
    0xE0FA: 0x74CF,
    0xE0FB: 0x74D4,
    0xE0FC: 0x73F1,
    0xE140: 0x74E0,
    0xE141: 0x74E3,
    0xE142: 0x74E7,
    0xE143: 0x74E9,
    0xE144: 0x74EE,
    0xE145: 0x74F2,
    0xE146: 0x74F0,
    0xE147: 0x74F1,
    0xE148: 0x74F8,
    0xE149: 0x74F7,
    0xE14A: 0x7504,
    0xE14B: 0x7503,
    0xE14C: 0x7505,
    0xE14D: 0x750C,
    0xE14E: 0x750E,
    0xE14F: 0x750D,
    0xE150: 0x7515,
    0xE151: 0x7513,
    0xE152: 0x751E,
    0xE153: 0x7526,
    0xE154: 0x752C,
    0xE155: 0x753C,
    0xE156: 0x7544,
    0xE157: 0x754D,
    0xE158: 0x754A,
    0xE159: 0x7549,
    0xE15A: 0x755B,
    0xE15B: 0x7546,
    0xE15C: 0x755A,
    0xE15D: 0x7569,
    0xE15E: 0x7564,
    0xE15F: 0x7567,
    0xE160: 0x756B,
    0xE161: 0x756D,
    0xE162: 0x7578,
    0xE163: 0x7576,
    0xE164: 0x7586,
    0xE165: 0x7587,
    0xE166: 0x7574,
    0xE167: 0x758A,
    0xE168: 0x7589,
    0xE169: 0x7582,
    0xE16A: 0x7594,
    0xE16B: 0x759A,
    0xE16C: 0x759D,
    0xE16D: 0x75A5,
    0xE16E: 0x75A3,
    0xE16F: 0x75C2,
    0xE170: 0x75B3,
    0xE171: 0x75C3,
    0xE172: 0x75B5,
    0xE173: 0x75BD,
    0xE174: 0x75B8,
    0xE175: 0x75BC,
    0xE176: 0x75B1,
    0xE177: 0x75CD,
    0xE178: 0x75CA,
    0xE179: 0x75D2,
    0xE17A: 0x75D9,
    0xE17B: 0x75E3,
    0xE17C: 0x75DE,
    0xE17D: 0x75FE,
    0xE17E: 0x75FF,
    0xE180: 0x75FC,
    0xE181: 0x7601,
    0xE182: 0x75F0,
    0xE183: 0x75FA,
    0xE184: 0x75F2,
    0xE185: 0x75F3,
    0xE186: 0x760B,
    0xE187: 0x760D,
    0xE188: 0x7609,
    0xE189: 0x761F,
    0xE18A: 0x7627,
    0xE18B: 0x7620,
    0xE18C: 0x7621,
    0xE18D: 0x7622,
    0xE18E: 0x7624,
    0xE18F: 0x7634,
    0xE190: 0x7630,
    0xE191: 0x763B,
    0xE192: 0x7647,
    0xE193: 0x7648,
    0xE194: 0x7646,
    0xE195: 0x765C,
    0xE196: 0x7658,
    0xE197: 0x7661,
    0xE198: 0x7662,
    0xE199: 0x7668,
    0xE19A: 0x7669,
    0xE19B: 0x766A,
    0xE19C: 0x7667,
    0xE19D: 0x766C,
    0xE19E: 0x7670,
    0xE19F: 0x7672,
    0xE1A0: 0x7676,
    0xE1A1: 0x7678,
    0xE1A2: 0x767C,
    0xE1A3: 0x7680,
    0xE1A4: 0x7683,
    0xE1A5: 0x7688,
    0xE1A6: 0x768B,
    0xE1A7: 0x768E,
    0xE1A8: 0x7696,
    0xE1A9: 0x7693,
    0xE1AA: 0x7699,
    0xE1AB: 0x769A,
    0xE1AC: 0x76B0,
    0xE1AD: 0x76B4,
    0xE1AE: 0x76B8,
    0xE1AF: 0x76B9,
    0xE1B0: 0x76BA,
    0xE1B1: 0x76C2,
    0xE1B2: 0x76CD,
    0xE1B3: 0x76D6,
    0xE1B4: 0x76D2,
    0xE1B5: 0x76DE,
    0xE1B6: 0x76E1,
    0xE1B7: 0x76E5,
    0xE1B8: 0x76E7,
    0xE1B9: 0x76EA,
    0xE1BA: 0x862F,
    0xE1BB: 0x76FB,
    0xE1BC: 0x7708,
    0xE1BD: 0x7707,
    0xE1BE: 0x7704,
    0xE1BF: 0x7729,
    0xE1C0: 0x7724,
    0xE1C1: 0x771E,
    0xE1C2: 0x7725,
    0xE1C3: 0x7726,
    0xE1C4: 0x771B,
    0xE1C5: 0x7737,
    0xE1C6: 0x7738,
    0xE1C7: 0x7747,
    0xE1C8: 0x775A,
    0xE1C9: 0x7768,
    0xE1CA: 0x776B,
    0xE1CB: 0x775B,
    0xE1CC: 0x7765,
    0xE1CD: 0x777F,
    0xE1CE: 0x777E,
    0xE1CF: 0x7779,
    0xE1D0: 0x778E,
    0xE1D1: 0x778B,
    0xE1D2: 0x7791,
    0xE1D3: 0x77A0,
    0xE1D4: 0x779E,
    0xE1D5: 0x77B0,
    0xE1D6: 0x77B6,
    0xE1D7: 0x77B9,
    0xE1D8: 0x77BF,
    0xE1D9: 0x77BC,
    0xE1DA: 0x77BD,
    0xE1DB: 0x77BB,
    0xE1DC: 0x77C7,
    0xE1DD: 0x77CD,
    0xE1DE: 0x77D7,
    0xE1DF: 0x77DA,
    0xE1E0: 0x77DC,
    0xE1E1: 0x77E3,
    0xE1E2: 0x77EE,
    0xE1E3: 0x77FC,
    0xE1E4: 0x780C,
    0xE1E5: 0x7812,
    0xE1E6: 0x7926,
    0xE1E7: 0x7820,
    0xE1E8: 0x792A,
    0xE1E9: 0x7845,
    0xE1EA: 0x788E,
    0xE1EB: 0x7874,
    0xE1EC: 0x7886,
    0xE1ED: 0x787C,
    0xE1EE: 0x789A,
    0xE1EF: 0x788C,
    0xE1F0: 0x78A3,
    0xE1F1: 0x78B5,
    0xE1F2: 0x78AA,
    0xE1F3: 0x78AF,
    0xE1F4: 0x78D1,
    0xE1F5: 0x78C6,
    0xE1F6: 0x78CB,
    0xE1F7: 0x78D4,
    0xE1F8: 0x78BE,
    0xE1F9: 0x78BC,
    0xE1FA: 0x78C5,
    0xE1FB: 0x78CA,
    0xE1FC: 0x78EC,
    0xE240: 0x78E7,
    0xE241: 0x78DA,
    0xE242: 0x78FD,
    0xE243: 0x78F4,
    0xE244: 0x7907,
    0xE245: 0x7912,
    0xE246: 0x7911,
    0xE247: 0x7919,
    0xE248: 0x792C,
    0xE249: 0x792B,
    0xE24A: 0x7940,
    0xE24B: 0x7960,
    0xE24C: 0x7957,
    0xE24D: 0x795F,
    0xE24E: 0x795A,
    0xE24F: 0x7955,
    0xE250: 0x7953,
    0xE251: 0x797A,
    0xE252: 0x797F,
    0xE253: 0x798A,
    0xE254: 0x799D,
    0xE255: 0x79A7,
    0xE256: 0x9F4B,
    0xE257: 0x79AA,
    0xE258: 0x79AE,
    0xE259: 0x79B3,
    0xE25A: 0x79B9,
    0xE25B: 0x79BA,
    0xE25C: 0x79C9,
    0xE25D: 0x79D5,
    0xE25E: 0x79E7,
    0xE25F: 0x79EC,
    0xE260: 0x79E1,
    0xE261: 0x79E3,
    0xE262: 0x7A08,
    0xE263: 0x7A0D,
    0xE264: 0x7A18,
    0xE265: 0x7A19,
    0xE266: 0x7A20,
    0xE267: 0x7A1F,
    0xE268: 0x7980,
    0xE269: 0x7A31,
    0xE26A: 0x7A3B,
    0xE26B: 0x7A3E,
    0xE26C: 0x7A37,
    0xE26D: 0x7A43,
    0xE26E: 0x7A57,
    0xE26F: 0x7A49,
    0xE270: 0x7A61,
    0xE271: 0x7A62,
    0xE272: 0x7A69,
    0xE273: 0x9F9D,
    0xE274: 0x7A70,
    0xE275: 0x7A79,
    0xE276: 0x7A7D,
    0xE277: 0x7A88,
    0xE278: 0x7A97,
    0xE279: 0x7A95,
    0xE27A: 0x7A98,
    0xE27B: 0x7A96,
    0xE27C: 0x7AA9,
    0xE27D: 0x7AC8,
    0xE27E: 0x7AB0,
    0xE280: 0x7AB6,
    0xE281: 0x7AC5,
    0xE282: 0x7AC4,
    0xE283: 0x7ABF,
    0xE284: 0x9083,
    0xE285: 0x7AC7,
    0xE286: 0x7ACA,
    0xE287: 0x7ACD,
    0xE288: 0x7ACF,
    0xE289: 0x7AD5,
    0xE28A: 0x7AD3,
    0xE28B: 0x7AD9,
    0xE28C: 0x7ADA,
    0xE28D: 0x7ADD,
    0xE28E: 0x7AE1,
    0xE28F: 0x7AE2,
    0xE290: 0x7AE6,
    0xE291: 0x7AED,
    0xE292: 0x7AF0,
    0xE293: 0x7B02,
    0xE294: 0x7B0F,
    0xE295: 0x7B0A,
    0xE296: 0x7B06,
    0xE297: 0x7B33,
    0xE298: 0x7B18,
    0xE299: 0x7B19,
    0xE29A: 0x7B1E,
    0xE29B: 0x7B35,
    0xE29C: 0x7B28,
    0xE29D: 0x7B36,
    0xE29E: 0x7B50,
    0xE29F: 0x7B7A,
    0xE2A0: 0x7B04,
    0xE2A1: 0x7B4D,
    0xE2A2: 0x7B0B,
    0xE2A3: 0x7B4C,
    0xE2A4: 0x7B45,
    0xE2A5: 0x7B75,
    0xE2A6: 0x7B65,
    0xE2A7: 0x7B74,
    0xE2A8: 0x7B67,
    0xE2A9: 0x7B70,
    0xE2AA: 0x7B71,
    0xE2AB: 0x7B6C,
    0xE2AC: 0x7B6E,
    0xE2AD: 0x7B9D,
    0xE2AE: 0x7B98,
    0xE2AF: 0x7B9F,
    0xE2B0: 0x7B8D,
    0xE2B1: 0x7B9C,
    0xE2B2: 0x7B9A,
    0xE2B3: 0x7B8B,
    0xE2B4: 0x7B92,
    0xE2B5: 0x7B8F,
    0xE2B6: 0x7B5D,
    0xE2B7: 0x7B99,
    0xE2B8: 0x7BCB,
    0xE2B9: 0x7BC1,
    0xE2BA: 0x7BCC,
    0xE2BB: 0x7BCF,
    0xE2BC: 0x7BB4,
    0xE2BD: 0x7BC6,
    0xE2BE: 0x7BDD,
    0xE2BF: 0x7BE9,
    0xE2C0: 0x7C11,
    0xE2C1: 0x7C14,
    0xE2C2: 0x7BE6,
    0xE2C3: 0x7BE5,
    0xE2C4: 0x7C60,
    0xE2C5: 0x7C00,
    0xE2C6: 0x7C07,
    0xE2C7: 0x7C13,
    0xE2C8: 0x7BF3,
    0xE2C9: 0x7BF7,
    0xE2CA: 0x7C17,
    0xE2CB: 0x7C0D,
    0xE2CC: 0x7BF6,
    0xE2CD: 0x7C23,
    0xE2CE: 0x7C27,
    0xE2CF: 0x7C2A,
    0xE2D0: 0x7C1F,
    0xE2D1: 0x7C37,
    0xE2D2: 0x7C2B,
    0xE2D3: 0x7C3D,
    0xE2D4: 0x7C4C,
    0xE2D5: 0x7C43,
    0xE2D6: 0x7C54,
    0xE2D7: 0x7C4F,
    0xE2D8: 0x7C40,
    0xE2D9: 0x7C50,
    0xE2DA: 0x7C58,
    0xE2DB: 0x7C5F,
    0xE2DC: 0x7C64,
    0xE2DD: 0x7C56,
    0xE2DE: 0x7C65,
    0xE2DF: 0x7C6C,
    0xE2E0: 0x7C75,
    0xE2E1: 0x7C83,
    0xE2E2: 0x7C90,
    0xE2E3: 0x7CA4,
    0xE2E4: 0x7CAD,
    0xE2E5: 0x7CA2,
    0xE2E6: 0x7CAB,
    0xE2E7: 0x7CA1,
    0xE2E8: 0x7CA8,
    0xE2E9: 0x7CB3,
    0xE2EA: 0x7CB2,
    0xE2EB: 0x7CB1,
    0xE2EC: 0x7CAE,
    0xE2ED: 0x7CB9,
    0xE2EE: 0x7CBD,
    0xE2EF: 0x7CC0,
    0xE2F0: 0x7CC5,
    0xE2F1: 0x7CC2,
    0xE2F2: 0x7CD8,
    0xE2F3: 0x7CD2,
    0xE2F4: 0x7CDC,
    0xE2F5: 0x7CE2,
    0xE2F6: 0x9B3B,
    0xE2F7: 0x7CEF,
    0xE2F8: 0x7CF2,
    0xE2F9: 0x7CF4,
    0xE2FA: 0x7CF6,
    0xE2FB: 0x7CFA,
    0xE2FC: 0x7D06,
    0xE340: 0x7D02,
    0xE341: 0x7D1C,
    0xE342: 0x7D15,
    0xE343: 0x7D0A,
    0xE344: 0x7D45,
    0xE345: 0x7D4B,
    0xE346: 0x7D2E,
    0xE347: 0x7D32,
    0xE348: 0x7D3F,
    0xE349: 0x7D35,
    0xE34A: 0x7D46,
    0xE34B: 0x7D73,
    0xE34C: 0x7D56,
    0xE34D: 0x7D4E,
    0xE34E: 0x7D72,
    0xE34F: 0x7D68,
    0xE350: 0x7D6E,
    0xE351: 0x7D4F,
    0xE352: 0x7D63,
    0xE353: 0x7D93,
    0xE354: 0x7D89,
    0xE355: 0x7D5B,
    0xE356: 0x7D8F,
    0xE357: 0x7D7D,
    0xE358: 0x7D9B,
    0xE359: 0x7DBA,
    0xE35A: 0x7DAE,
    0xE35B: 0x7DA3,
    0xE35C: 0x7DB5,
    0xE35D: 0x7DC7,
    0xE35E: 0x7DBD,
    0xE35F: 0x7DAB,
    0xE360: 0x7E3D,
    0xE361: 0x7DA2,
    0xE362: 0x7DAF,
    0xE363: 0x7DDC,
    0xE364: 0x7DB8,
    0xE365: 0x7D9F,
    0xE366: 0x7DB0,
    0xE367: 0x7DD8,
    0xE368: 0x7DDD,
    0xE369: 0x7DE4,
    0xE36A: 0x7DDE,
    0xE36B: 0x7DFB,
    0xE36C: 0x7DF2,
    0xE36D: 0x7DE1,
    0xE36E: 0x7E05,
    0xE36F: 0x7E0A,
    0xE370: 0x7E23,
    0xE371: 0x7E21,
    0xE372: 0x7E12,
    0xE373: 0x7E31,
    0xE374: 0x7E1F,
    0xE375: 0x7E09,
    0xE376: 0x7E0B,
    0xE377: 0x7E22,
    0xE378: 0x7E46,
    0xE379: 0x7E66,
    0xE37A: 0x7E3B,
    0xE37B: 0x7E35,
    0xE37C: 0x7E39,
    0xE37D: 0x7E43,
    0xE37E: 0x7E37,
    0xE380: 0x7E32,
    0xE381: 0x7E3A,
    0xE382: 0x7E67,
    0xE383: 0x7E5D,
    0xE384: 0x7E56,
    0xE385: 0x7E5E,
    0xE386: 0x7E59,
    0xE387: 0x7E5A,
    0xE388: 0x7E79,
    0xE389: 0x7E6A,
    0xE38A: 0x7E69,
    0xE38B: 0x7E7C,
    0xE38C: 0x7E7B,
    0xE38D: 0x7E83,
    0xE38E: 0x7DD5,
    0xE38F: 0x7E7D,
    0xE390: 0x8FAE,
    0xE391: 0x7E7F,
    0xE392: 0x7E88,
    0xE393: 0x7E89,
    0xE394: 0x7E8C,
    0xE395: 0x7E92,
    0xE396: 0x7E90,
    0xE397: 0x7E93,
    0xE398: 0x7E94,
    0xE399: 0x7E96,
    0xE39A: 0x7E8E,
    0xE39B: 0x7E9B,
    0xE39C: 0x7E9C,
    0xE39D: 0x7F38,
    0xE39E: 0x7F3A,
    0xE39F: 0x7F45,
    0xE3A0: 0x7F4C,
    0xE3A1: 0x7F4D,
    0xE3A2: 0x7F4E,
    0xE3A3: 0x7F50,
    0xE3A4: 0x7F51,
    0xE3A5: 0x7F55,
    0xE3A6: 0x7F54,
    0xE3A7: 0x7F58,
    0xE3A8: 0x7F5F,
    0xE3A9: 0x7F60,
    0xE3AA: 0x7F68,
    0xE3AB: 0x7F69,
    0xE3AC: 0x7F67,
    0xE3AD: 0x7F78,
    0xE3AE: 0x7F82,
    0xE3AF: 0x7F86,
    0xE3B0: 0x7F83,
    0xE3B1: 0x7F88,
    0xE3B2: 0x7F87,
    0xE3B3: 0x7F8C,
    0xE3B4: 0x7F94,
    0xE3B5: 0x7F9E,
    0xE3B6: 0x7F9D,
    0xE3B7: 0x7F9A,
    0xE3B8: 0x7FA3,
    0xE3B9: 0x7FAF,
    0xE3BA: 0x7FB2,
    0xE3BB: 0x7FB9,
    0xE3BC: 0x7FAE,
    0xE3BD: 0x7FB6,
    0xE3BE: 0x7FB8,
    0xE3BF: 0x8B71,
    0xE3C0: 0x7FC5,
    0xE3C1: 0x7FC6,
    0xE3C2: 0x7FCA,
    0xE3C3: 0x7FD5,
    0xE3C4: 0x7FD4,
    0xE3C5: 0x7FE1,
    0xE3C6: 0x7FE6,
    0xE3C7: 0x7FE9,
    0xE3C8: 0x7FF3,
    0xE3C9: 0x7FF9,
    0xE3CA: 0x98DC,
    0xE3CB: 0x8006,
    0xE3CC: 0x8004,
    0xE3CD: 0x800B,
    0xE3CE: 0x8012,
    0xE3CF: 0x8018,
    0xE3D0: 0x8019,
    0xE3D1: 0x801C,
    0xE3D2: 0x8021,
    0xE3D3: 0x8028,
    0xE3D4: 0x803F,
    0xE3D5: 0x803B,
    0xE3D6: 0x804A,
    0xE3D7: 0x8046,
    0xE3D8: 0x8052,
    0xE3D9: 0x8058,
    0xE3DA: 0x805A,
    0xE3DB: 0x805F,
    0xE3DC: 0x8062,
    0xE3DD: 0x8068,
    0xE3DE: 0x8073,
    0xE3DF: 0x8072,
    0xE3E0: 0x8070,
    0xE3E1: 0x8076,
    0xE3E2: 0x8079,
    0xE3E3: 0x807D,
    0xE3E4: 0x807F,
    0xE3E5: 0x8084,
    0xE3E6: 0x8086,
    0xE3E7: 0x8085,
    0xE3E8: 0x809B,
    0xE3E9: 0x8093,
    0xE3EA: 0x809A,
    0xE3EB: 0x80AD,
    0xE3EC: 0x5190,
    0xE3ED: 0x80AC,
    0xE3EE: 0x80DB,
    0xE3EF: 0x80E5,
    0xE3F0: 0x80D9,
    0xE3F1: 0x80DD,
    0xE3F2: 0x80C4,
    0xE3F3: 0x80DA,
    0xE3F4: 0x80D6,
    0xE3F5: 0x8109,
    0xE3F6: 0x80EF,
    0xE3F7: 0x80F1,
    0xE3F8: 0x811B,
    0xE3F9: 0x8129,
    0xE3FA: 0x8123,
    0xE3FB: 0x812F,
    0xE3FC: 0x814B,
    0xE440: 0x968B,
    0xE441: 0x8146,
    0xE442: 0x813E,
    0xE443: 0x8153,
    0xE444: 0x8151,
    0xE445: 0x80FC,
    0xE446: 0x8171,
    0xE447: 0x816E,
    0xE448: 0x8165,
    0xE449: 0x8166,
    0xE44A: 0x8174,
    0xE44B: 0x8183,
    0xE44C: 0x8188,
    0xE44D: 0x818A,
    0xE44E: 0x8180,
    0xE44F: 0x8182,
    0xE450: 0x81A0,
    0xE451: 0x8195,
    0xE452: 0x81A4,
    0xE453: 0x81A3,
    0xE454: 0x815F,
    0xE455: 0x8193,
    0xE456: 0x81A9,
    0xE457: 0x81B0,
    0xE458: 0x81B5,
    0xE459: 0x81BE,
    0xE45A: 0x81B8,
    0xE45B: 0x81BD,
    0xE45C: 0x81C0,
    0xE45D: 0x81C2,
    0xE45E: 0x81BA,
    0xE45F: 0x81C9,
    0xE460: 0x81CD,
    0xE461: 0x81D1,
    0xE462: 0x81D9,
    0xE463: 0x81D8,
    0xE464: 0x81C8,
    0xE465: 0x81DA,
    0xE466: 0x81DF,
    0xE467: 0x81E0,
    0xE468: 0x81E7,
    0xE469: 0x81FA,
    0xE46A: 0x81FB,
    0xE46B: 0x81FE,
    0xE46C: 0x8201,
    0xE46D: 0x8202,
    0xE46E: 0x8205,
    0xE46F: 0x8207,
    0xE470: 0x820A,
    0xE471: 0x820D,
    0xE472: 0x8210,
    0xE473: 0x8216,
    0xE474: 0x8229,
    0xE475: 0x822B,
    0xE476: 0x8238,
    0xE477: 0x8233,
    0xE478: 0x8240,
    0xE479: 0x8259,
    0xE47A: 0x8258,
    0xE47B: 0x825D,
    0xE47C: 0x825A,
    0xE47D: 0x825F,
    0xE47E: 0x8264,
    0xE480: 0x8262,
    0xE481: 0x8268,
    0xE482: 0x826A,
    0xE483: 0x826B,
    0xE484: 0x822E,
    0xE485: 0x8271,
    0xE486: 0x8277,
    0xE487: 0x8278,
    0xE488: 0x827E,
    0xE489: 0x828D,
    0xE48A: 0x8292,
    0xE48B: 0x82AB,
    0xE48C: 0x829F,
    0xE48D: 0x82BB,
    0xE48E: 0x82AC,
    0xE48F: 0x82E1,
    0xE490: 0x82E3,
    0xE491: 0x82DF,
    0xE492: 0x82D2,
    0xE493: 0x82F4,
    0xE494: 0x82F3,
    0xE495: 0x82FA,
    0xE496: 0x8393,
    0xE497: 0x8303,
    0xE498: 0x82FB,
    0xE499: 0x82F9,
    0xE49A: 0x82DE,
    0xE49B: 0x8306,
    0xE49C: 0x82DC,
    0xE49D: 0x8309,
    0xE49E: 0x82D9,
    0xE49F: 0x8335,
    0xE4A0: 0x8334,
    0xE4A1: 0x8316,
    0xE4A2: 0x8332,
    0xE4A3: 0x8331,
    0xE4A4: 0x8340,
    0xE4A5: 0x8339,
    0xE4A6: 0x8350,
    0xE4A7: 0x8345,
    0xE4A8: 0x832F,
    0xE4A9: 0x832B,
    0xE4AA: 0x8317,
    0xE4AB: 0x8318,
    0xE4AC: 0x8385,
    0xE4AD: 0x839A,
    0xE4AE: 0x83AA,
    0xE4AF: 0x839F,
    0xE4B0: 0x83A2,
    0xE4B1: 0x8396,
    0xE4B2: 0x8323,
    0xE4B3: 0x838E,
    0xE4B4: 0x8387,
    0xE4B5: 0x838A,
    0xE4B6: 0x837C,
    0xE4B7: 0x83B5,
    0xE4B8: 0x8373,
    0xE4B9: 0x8375,
    0xE4BA: 0x83A0,
    0xE4BB: 0x8389,
    0xE4BC: 0x83A8,
    0xE4BD: 0x83F4,
    0xE4BE: 0x8413,
    0xE4BF: 0x83EB,
    0xE4C0: 0x83CE,
    0xE4C1: 0x83FD,
    0xE4C2: 0x8403,
    0xE4C3: 0x83D8,
    0xE4C4: 0x840B,
    0xE4C5: 0x83C1,
    0xE4C6: 0x83F7,
    0xE4C7: 0x8407,
    0xE4C8: 0x83E0,
    0xE4C9: 0x83F2,
    0xE4CA: 0x840D,
    0xE4CB: 0x8422,
    0xE4CC: 0x8420,
    0xE4CD: 0x83BD,
    0xE4CE: 0x8438,
    0xE4CF: 0x8506,
    0xE4D0: 0x83FB,
    0xE4D1: 0x846D,
    0xE4D2: 0x842A,
    0xE4D3: 0x843C,
    0xE4D4: 0x855A,
    0xE4D5: 0x8484,
    0xE4D6: 0x8477,
    0xE4D7: 0x846B,
    0xE4D8: 0x84AD,
    0xE4D9: 0x846E,
    0xE4DA: 0x8482,
    0xE4DB: 0x8469,
    0xE4DC: 0x8446,
    0xE4DD: 0x842C,
    0xE4DE: 0x846F,
    0xE4DF: 0x8479,
    0xE4E0: 0x8435,
    0xE4E1: 0x84CA,
    0xE4E2: 0x8462,
    0xE4E3: 0x84B9,
    0xE4E4: 0x84BF,
    0xE4E5: 0x849F,
    0xE4E6: 0x84D9,
    0xE4E7: 0x84CD,
    0xE4E8: 0x84BB,
    0xE4E9: 0x84DA,
    0xE4EA: 0x84D0,
    0xE4EB: 0x84C1,
    0xE4EC: 0x84C6,
    0xE4ED: 0x84D6,
    0xE4EE: 0x84A1,
    0xE4EF: 0x8521,
    0xE4F0: 0x84FF,
    0xE4F1: 0x84F4,
    0xE4F2: 0x8517,
    0xE4F3: 0x8518,
    0xE4F4: 0x852C,
    0xE4F5: 0x851F,
    0xE4F6: 0x8515,
    0xE4F7: 0x8514,
    0xE4F8: 0x84FC,
    0xE4F9: 0x8540,
    0xE4FA: 0x8563,
    0xE4FB: 0x8558,
    0xE4FC: 0x8548,
    0xE540: 0x8541,
    0xE541: 0x8602,
    0xE542: 0x854B,
    0xE543: 0x8555,
    0xE544: 0x8580,
    0xE545: 0x85A4,
    0xE546: 0x8588,
    0xE547: 0x8591,
    0xE548: 0x858A,
    0xE549: 0x85A8,
    0xE54A: 0x856D,
    0xE54B: 0x8594,
    0xE54C: 0x859B,
    0xE54D: 0x85EA,
    0xE54E: 0x8587,
    0xE54F: 0x859C,
    0xE550: 0x8577,
    0xE551: 0x857E,
    0xE552: 0x8590,
    0xE553: 0x85C9,
    0xE554: 0x85BA,
    0xE555: 0x85CF,
    0xE556: 0x85B9,
    0xE557: 0x85D0,
    0xE558: 0x85D5,
    0xE559: 0x85DD,
    0xE55A: 0x85E5,
    0xE55B: 0x85DC,
    0xE55C: 0x85F9,
    0xE55D: 0x860A,
    0xE55E: 0x8613,
    0xE55F: 0x860B,
    0xE560: 0x85FE,
    0xE561: 0x85FA,
    0xE562: 0x8606,
    0xE563: 0x8622,
    0xE564: 0x861A,
    0xE565: 0x8630,
    0xE566: 0x863F,
    0xE567: 0x864D,
    0xE568: 0x4E55,
    0xE569: 0x8654,
    0xE56A: 0x865F,
    0xE56B: 0x8667,
    0xE56C: 0x8671,
    0xE56D: 0x8693,
    0xE56E: 0x86A3,
    0xE56F: 0x86A9,
    0xE570: 0x86AA,
    0xE571: 0x868B,
    0xE572: 0x868C,
    0xE573: 0x86B6,
    0xE574: 0x86AF,
    0xE575: 0x86C4,
    0xE576: 0x86C6,
    0xE577: 0x86B0,
    0xE578: 0x86C9,
    0xE579: 0x8823,
    0xE57A: 0x86AB,
    0xE57B: 0x86D4,
    0xE57C: 0x86DE,
    0xE57D: 0x86E9,
    0xE57E: 0x86EC,
    0xE580: 0x86DF,
    0xE581: 0x86DB,
    0xE582: 0x86EF,
    0xE583: 0x8712,
    0xE584: 0x8706,
    0xE585: 0x8708,
    0xE586: 0x8700,
    0xE587: 0x8703,
    0xE588: 0x86FB,
    0xE589: 0x8711,
    0xE58A: 0x8709,
    0xE58B: 0x870D,
    0xE58C: 0x86F9,
    0xE58D: 0x870A,
    0xE58E: 0x8734,
    0xE58F: 0x873F,
    0xE590: 0x8737,
    0xE591: 0x873B,
    0xE592: 0x8725,
    0xE593: 0x8729,
    0xE594: 0x871A,
    0xE595: 0x8760,
    0xE596: 0x875F,
    0xE597: 0x8778,
    0xE598: 0x874C,
    0xE599: 0x874E,
    0xE59A: 0x8774,
    0xE59B: 0x8757,
    0xE59C: 0x8768,
    0xE59D: 0x876E,
    0xE59E: 0x8759,
    0xE59F: 0x8753,
    0xE5A0: 0x8763,
    0xE5A1: 0x876A,
    0xE5A2: 0x8805,
    0xE5A3: 0x87A2,
    0xE5A4: 0x879F,
    0xE5A5: 0x8782,
    0xE5A6: 0x87AF,
    0xE5A7: 0x87CB,
    0xE5A8: 0x87BD,
    0xE5A9: 0x87C0,
    0xE5AA: 0x87D0,
    0xE5AB: 0x96D6,
    0xE5AC: 0x87AB,
    0xE5AD: 0x87C4,
    0xE5AE: 0x87B3,
    0xE5AF: 0x87C7,
    0xE5B0: 0x87C6,
    0xE5B1: 0x87BB,
    0xE5B2: 0x87EF,
    0xE5B3: 0x87F2,
    0xE5B4: 0x87E0,
    0xE5B5: 0x880F,
    0xE5B6: 0x880D,
    0xE5B7: 0x87FE,
    0xE5B8: 0x87F6,
    0xE5B9: 0x87F7,
    0xE5BA: 0x880E,
    0xE5BB: 0x87D2,
    0xE5BC: 0x8811,
    0xE5BD: 0x8816,
    0xE5BE: 0x8815,
    0xE5BF: 0x8822,
    0xE5C0: 0x8821,
    0xE5C1: 0x8831,
    0xE5C2: 0x8836,
    0xE5C3: 0x8839,
    0xE5C4: 0x8827,
    0xE5C5: 0x883B,
    0xE5C6: 0x8844,
    0xE5C7: 0x8842,
    0xE5C8: 0x8852,
    0xE5C9: 0x8859,
    0xE5CA: 0x885E,
    0xE5CB: 0x8862,
    0xE5CC: 0x886B,
    0xE5CD: 0x8881,
    0xE5CE: 0x887E,
    0xE5CF: 0x889E,
    0xE5D0: 0x8875,
    0xE5D1: 0x887D,
    0xE5D2: 0x88B5,
    0xE5D3: 0x8872,
    0xE5D4: 0x8882,
    0xE5D5: 0x8897,
    0xE5D6: 0x8892,
    0xE5D7: 0x88AE,
    0xE5D8: 0x8899,
    0xE5D9: 0x88A2,
    0xE5DA: 0x888D,
    0xE5DB: 0x88A4,
    0xE5DC: 0x88B0,
    0xE5DD: 0x88BF,
    0xE5DE: 0x88B1,
    0xE5DF: 0x88C3,
    0xE5E0: 0x88C4,
    0xE5E1: 0x88D4,
    0xE5E2: 0x88D8,
    0xE5E3: 0x88D9,
    0xE5E4: 0x88DD,
    0xE5E5: 0x88F9,
    0xE5E6: 0x8902,
    0xE5E7: 0x88FC,
    0xE5E8: 0x88F4,
    0xE5E9: 0x88E8,
    0xE5EA: 0x88F2,
    0xE5EB: 0x8904,
    0xE5EC: 0x890C,
    0xE5ED: 0x890A,
    0xE5EE: 0x8913,
    0xE5EF: 0x8943,
    0xE5F0: 0x891E,
    0xE5F1: 0x8925,
    0xE5F2: 0x892A,
    0xE5F3: 0x892B,
    0xE5F4: 0x8941,
    0xE5F5: 0x8944,
    0xE5F6: 0x893B,
    0xE5F7: 0x8936,
    0xE5F8: 0x8938,
    0xE5F9: 0x894C,
    0xE5FA: 0x891D,
    0xE5FB: 0x8960,
    0xE5FC: 0x895E,
    0xE640: 0x8966,
    0xE641: 0x8964,
    0xE642: 0x896D,
    0xE643: 0x896A,
    0xE644: 0x896F,
    0xE645: 0x8974,
    0xE646: 0x8977,
    0xE647: 0x897E,
    0xE648: 0x8983,
    0xE649: 0x8988,
    0xE64A: 0x898A,
    0xE64B: 0x8993,
    0xE64C: 0x8998,
    0xE64D: 0x89A1,
    0xE64E: 0x89A9,
    0xE64F: 0x89A6,
    0xE650: 0x89AC,
    0xE651: 0x89AF,
    0xE652: 0x89B2,
    0xE653: 0x89BA,
    0xE654: 0x89BD,
    0xE655: 0x89BF,
    0xE656: 0x89C0,
    0xE657: 0x89DA,
    0xE658: 0x89DC,
    0xE659: 0x89DD,
    0xE65A: 0x89E7,
    0xE65B: 0x89F4,
    0xE65C: 0x89F8,
    0xE65D: 0x8A03,
    0xE65E: 0x8A16,
    0xE65F: 0x8A10,
    0xE660: 0x8A0C,
    0xE661: 0x8A1B,
    0xE662: 0x8A1D,
    0xE663: 0x8A25,
    0xE664: 0x8A36,
    0xE665: 0x8A41,
    0xE666: 0x8A5B,
    0xE667: 0x8A52,
    0xE668: 0x8A46,
    0xE669: 0x8A48,
    0xE66A: 0x8A7C,
    0xE66B: 0x8A6D,
    0xE66C: 0x8A6C,
    0xE66D: 0x8A62,
    0xE66E: 0x8A85,
    0xE66F: 0x8A82,
    0xE670: 0x8A84,
    0xE671: 0x8AA8,
    0xE672: 0x8AA1,
    0xE673: 0x8A91,
    0xE674: 0x8AA5,
    0xE675: 0x8AA6,
    0xE676: 0x8A9A,
    0xE677: 0x8AA3,
    0xE678: 0x8AC4,
    0xE679: 0x8ACD,
    0xE67A: 0x8AC2,
    0xE67B: 0x8ADA,
    0xE67C: 0x8AEB,
    0xE67D: 0x8AF3,
    0xE67E: 0x8AE7,
    0xE680: 0x8AE4,
    0xE681: 0x8AF1,
    0xE682: 0x8B14,
    0xE683: 0x8AE0,
    0xE684: 0x8AE2,
    0xE685: 0x8AF7,
    0xE686: 0x8ADE,
    0xE687: 0x8ADB,
    0xE688: 0x8B0C,
    0xE689: 0x8B07,
    0xE68A: 0x8B1A,
    0xE68B: 0x8AE1,
    0xE68C: 0x8B16,
    0xE68D: 0x8B10,
    0xE68E: 0x8B17,
    0xE68F: 0x8B20,
    0xE690: 0x8B33,
    0xE691: 0x97AB,
    0xE692: 0x8B26,
    0xE693: 0x8B2B,
    0xE694: 0x8B3E,
    0xE695: 0x8B28,
    0xE696: 0x8B41,
    0xE697: 0x8B4C,
    0xE698: 0x8B4F,
    0xE699: 0x8B4E,
    0xE69A: 0x8B49,
    0xE69B: 0x8B56,
    0xE69C: 0x8B5B,
    0xE69D: 0x8B5A,
    0xE69E: 0x8B6B,
    0xE69F: 0x8B5F,
    0xE6A0: 0x8B6C,
    0xE6A1: 0x8B6F,
    0xE6A2: 0x8B74,
    0xE6A3: 0x8B7D,
    0xE6A4: 0x8B80,
    0xE6A5: 0x8B8C,
    0xE6A6: 0x8B8E,
    0xE6A7: 0x8B92,
    0xE6A8: 0x8B93,
    0xE6A9: 0x8B96,
    0xE6AA: 0x8B99,
    0xE6AB: 0x8B9A,
    0xE6AC: 0x8C3A,
    0xE6AD: 0x8C41,
    0xE6AE: 0x8C3F,
    0xE6AF: 0x8C48,
    0xE6B0: 0x8C4C,
    0xE6B1: 0x8C4E,
    0xE6B2: 0x8C50,
    0xE6B3: 0x8C55,
    0xE6B4: 0x8C62,
    0xE6B5: 0x8C6C,
    0xE6B6: 0x8C78,
    0xE6B7: 0x8C7A,
    0xE6B8: 0x8C82,
    0xE6B9: 0x8C89,
    0xE6BA: 0x8C85,
    0xE6BB: 0x8C8A,
    0xE6BC: 0x8C8D,
    0xE6BD: 0x8C8E,
    0xE6BE: 0x8C94,
    0xE6BF: 0x8C7C,
    0xE6C0: 0x8C98,
    0xE6C1: 0x621D,
    0xE6C2: 0x8CAD,
    0xE6C3: 0x8CAA,
    0xE6C4: 0x8CBD,
    0xE6C5: 0x8CB2,
    0xE6C6: 0x8CB3,
    0xE6C7: 0x8CAE,
    0xE6C8: 0x8CB6,
    0xE6C9: 0x8CC8,
    0xE6CA: 0x8CC1,
    0xE6CB: 0x8CE4,
    0xE6CC: 0x8CE3,
    0xE6CD: 0x8CDA,
    0xE6CE: 0x8CFD,
    0xE6CF: 0x8CFA,
    0xE6D0: 0x8CFB,
    0xE6D1: 0x8D04,
    0xE6D2: 0x8D05,
    0xE6D3: 0x8D0A,
    0xE6D4: 0x8D07,
    0xE6D5: 0x8D0F,
    0xE6D6: 0x8D0D,
    0xE6D7: 0x8D10,
    0xE6D8: 0x9F4E,
    0xE6D9: 0x8D13,
    0xE6DA: 0x8CCD,
    0xE6DB: 0x8D14,
    0xE6DC: 0x8D16,
    0xE6DD: 0x8D67,
    0xE6DE: 0x8D6D,
    0xE6DF: 0x8D71,
    0xE6E0: 0x8D73,
    0xE6E1: 0x8D81,
    0xE6E2: 0x8D99,
    0xE6E3: 0x8DC2,
    0xE6E4: 0x8DBE,
    0xE6E5: 0x8DBA,
    0xE6E6: 0x8DCF,
    0xE6E7: 0x8DDA,
    0xE6E8: 0x8DD6,
    0xE6E9: 0x8DCC,
    0xE6EA: 0x8DDB,
    0xE6EB: 0x8DCB,
    0xE6EC: 0x8DEA,
    0xE6ED: 0x8DEB,
    0xE6EE: 0x8DDF,
    0xE6EF: 0x8DE3,
    0xE6F0: 0x8DFC,
    0xE6F1: 0x8E08,
    0xE6F2: 0x8E09,
    0xE6F3: 0x8DFF,
    0xE6F4: 0x8E1D,
    0xE6F5: 0x8E1E,
    0xE6F6: 0x8E10,
    0xE6F7: 0x8E1F,
    0xE6F8: 0x8E42,
    0xE6F9: 0x8E35,
    0xE6FA: 0x8E30,
    0xE6FB: 0x8E34,
    0xE6FC: 0x8E4A,
    0xE740: 0x8E47,
    0xE741: 0x8E49,
    0xE742: 0x8E4C,
    0xE743: 0x8E50,
    0xE744: 0x8E48,
    0xE745: 0x8E59,
    0xE746: 0x8E64,
    0xE747: 0x8E60,
    0xE748: 0x8E2A,
    0xE749: 0x8E63,
    0xE74A: 0x8E55,
    0xE74B: 0x8E76,
    0xE74C: 0x8E72,
    0xE74D: 0x8E7C,
    0xE74E: 0x8E81,
    0xE74F: 0x8E87,
    0xE750: 0x8E85,
    0xE751: 0x8E84,
    0xE752: 0x8E8B,
    0xE753: 0x8E8A,
    0xE754: 0x8E93,
    0xE755: 0x8E91,
    0xE756: 0x8E94,
    0xE757: 0x8E99,
    0xE758: 0x8EAA,
    0xE759: 0x8EA1,
    0xE75A: 0x8EAC,
    0xE75B: 0x8EB0,
    0xE75C: 0x8EC6,
    0xE75D: 0x8EB1,
    0xE75E: 0x8EBE,
    0xE75F: 0x8EC5,
    0xE760: 0x8EC8,
    0xE761: 0x8ECB,
    0xE762: 0x8EDB,
    0xE763: 0x8EE3,
    0xE764: 0x8EFC,
    0xE765: 0x8EFB,
    0xE766: 0x8EEB,
    0xE767: 0x8EFE,
    0xE768: 0x8F0A,
    0xE769: 0x8F05,
    0xE76A: 0x8F15,
    0xE76B: 0x8F12,
    0xE76C: 0x8F19,
    0xE76D: 0x8F13,
    0xE76E: 0x8F1C,
    0xE76F: 0x8F1F,
    0xE770: 0x8F1B,
    0xE771: 0x8F0C,
    0xE772: 0x8F26,
    0xE773: 0x8F33,
    0xE774: 0x8F3B,
    0xE775: 0x8F39,
    0xE776: 0x8F45,
    0xE777: 0x8F42,
    0xE778: 0x8F3E,
    0xE779: 0x8F4C,
    0xE77A: 0x8F49,
    0xE77B: 0x8F46,
    0xE77C: 0x8F4E,
    0xE77D: 0x8F57,
    0xE77E: 0x8F5C,
    0xE780: 0x8F62,
    0xE781: 0x8F63,
    0xE782: 0x8F64,
    0xE783: 0x8F9C,
    0xE784: 0x8F9F,
    0xE785: 0x8FA3,
    0xE786: 0x8FAD,
    0xE787: 0x8FAF,
    0xE788: 0x8FB7,
    0xE789: 0x8FDA,
    0xE78A: 0x8FE5,
    0xE78B: 0x8FE2,
    0xE78C: 0x8FEA,
    0xE78D: 0x8FEF,
    0xE78E: 0x9087,
    0xE78F: 0x8FF4,
    0xE790: 0x9005,
    0xE791: 0x8FF9,
    0xE792: 0x8FFA,
    0xE793: 0x9011,
    0xE794: 0x9015,
    0xE795: 0x9021,
    0xE796: 0x900D,
    0xE797: 0x901E,
    0xE798: 0x9016,
    0xE799: 0x900B,
    0xE79A: 0x9027,
    0xE79B: 0x9036,
    0xE79C: 0x9035,
    0xE79D: 0x9039,
    0xE79E: 0x8FF8,
    0xE79F: 0x904F,
    0xE7A0: 0x9050,
    0xE7A1: 0x9051,
    0xE7A2: 0x9052,
    0xE7A3: 0x900E,
    0xE7A4: 0x9049,
    0xE7A5: 0x903E,
    0xE7A6: 0x9056,
    0xE7A7: 0x9058,
    0xE7A8: 0x905E,
    0xE7A9: 0x9068,
    0xE7AA: 0x906F,
    0xE7AB: 0x9076,
    0xE7AC: 0x96A8,
    0xE7AD: 0x9072,
    0xE7AE: 0x9082,
    0xE7AF: 0x907D,
    0xE7B0: 0x9081,
    0xE7B1: 0x9080,
    0xE7B2: 0x908A,
    0xE7B3: 0x9089,
    0xE7B4: 0x908F,
    0xE7B5: 0x90A8,
    0xE7B6: 0x90AF,
    0xE7B7: 0x90B1,
    0xE7B8: 0x90B5,
    0xE7B9: 0x90E2,
    0xE7BA: 0x90E4,
    0xE7BB: 0x6248,
    0xE7BC: 0x90DB,
    0xE7BD: 0x9102,
    0xE7BE: 0x9112,
    0xE7BF: 0x9119,
    0xE7C0: 0x9132,
    0xE7C1: 0x9130,
    0xE7C2: 0x914A,
    0xE7C3: 0x9156,
    0xE7C4: 0x9158,
    0xE7C5: 0x9163,
    0xE7C6: 0x9165,
    0xE7C7: 0x9169,
    0xE7C8: 0x9173,
    0xE7C9: 0x9172,
    0xE7CA: 0x918B,
    0xE7CB: 0x9189,
    0xE7CC: 0x9182,
    0xE7CD: 0x91A2,
    0xE7CE: 0x91AB,
    0xE7CF: 0x91AF,
    0xE7D0: 0x91AA,
    0xE7D1: 0x91B5,
    0xE7D2: 0x91B4,
    0xE7D3: 0x91BA,
    0xE7D4: 0x91C0,
    0xE7D5: 0x91C1,
    0xE7D6: 0x91C9,
    0xE7D7: 0x91CB,
    0xE7D8: 0x91D0,
    0xE7D9: 0x91D6,
    0xE7DA: 0x91DF,
    0xE7DB: 0x91E1,
    0xE7DC: 0x91DB,
    0xE7DD: 0x91FC,
    0xE7DE: 0x91F5,
    0xE7DF: 0x91F6,
    0xE7E0: 0x921E,
    0xE7E1: 0x91FF,
    0xE7E2: 0x9214,
    0xE7E3: 0x922C,
    0xE7E4: 0x9215,
    0xE7E5: 0x9211,
    0xE7E6: 0x925E,
    0xE7E7: 0x9257,
    0xE7E8: 0x9245,
    0xE7E9: 0x9249,
    0xE7EA: 0x9264,
    0xE7EB: 0x9248,
    0xE7EC: 0x9295,
    0xE7ED: 0x923F,
    0xE7EE: 0x924B,
    0xE7EF: 0x9250,
    0xE7F0: 0x929C,
    0xE7F1: 0x9296,
    0xE7F2: 0x9293,
    0xE7F3: 0x929B,
    0xE7F4: 0x925A,
    0xE7F5: 0x92CF,
    0xE7F6: 0x92B9,
    0xE7F7: 0x92B7,
    0xE7F8: 0x92E9,
    0xE7F9: 0x930F,
    0xE7FA: 0x92FA,
    0xE7FB: 0x9344,
    0xE7FC: 0x932E,
    0xE840: 0x9319,
    0xE841: 0x9322,
    0xE842: 0x931A,
    0xE843: 0x9323,
    0xE844: 0x933A,
    0xE845: 0x9335,
    0xE846: 0x933B,
    0xE847: 0x935C,
    0xE848: 0x9360,
    0xE849: 0x937C,
    0xE84A: 0x936E,
    0xE84B: 0x9356,
    0xE84C: 0x93B0,
    0xE84D: 0x93AC,
    0xE84E: 0x93AD,
    0xE84F: 0x9394,
    0xE850: 0x93B9,
    0xE851: 0x93D6,
    0xE852: 0x93D7,
    0xE853: 0x93E8,
    0xE854: 0x93E5,
    0xE855: 0x93D8,
    0xE856: 0x93C3,
    0xE857: 0x93DD,
    0xE858: 0x93D0,
    0xE859: 0x93C8,
    0xE85A: 0x93E4,
    0xE85B: 0x941A,
    0xE85C: 0x9414,
    0xE85D: 0x9413,
    0xE85E: 0x9403,
    0xE85F: 0x9407,
    0xE860: 0x9410,
    0xE861: 0x9436,
    0xE862: 0x942B,
    0xE863: 0x9435,
    0xE864: 0x9421,
    0xE865: 0x943A,
    0xE866: 0x9441,
    0xE867: 0x9452,
    0xE868: 0x9444,
    0xE869: 0x945B,
    0xE86A: 0x9460,
    0xE86B: 0x9462,
    0xE86C: 0x945E,
    0xE86D: 0x946A,
    0xE86E: 0x9229,
    0xE86F: 0x9470,
    0xE870: 0x9475,
    0xE871: 0x9477,
    0xE872: 0x947D,
    0xE873: 0x945A,
    0xE874: 0x947C,
    0xE875: 0x947E,
    0xE876: 0x9481,
    0xE877: 0x947F,
    0xE878: 0x9582,
    0xE879: 0x9587,
    0xE87A: 0x958A,
    0xE87B: 0x9594,
    0xE87C: 0x9596,
    0xE87D: 0x9598,
    0xE87E: 0x9599,
    0xE880: 0x95A0,
    0xE881: 0x95A8,
    0xE882: 0x95A7,
    0xE883: 0x95AD,
    0xE884: 0x95BC,
    0xE885: 0x95BB,
    0xE886: 0x95B9,
    0xE887: 0x95BE,
    0xE888: 0x95CA,
    0xE889: 0x6FF6,
    0xE88A: 0x95C3,
    0xE88B: 0x95CD,
    0xE88C: 0x95CC,
    0xE88D: 0x95D5,
    0xE88E: 0x95D4,
    0xE88F: 0x95D6,
    0xE890: 0x95DC,
    0xE891: 0x95E1,
    0xE892: 0x95E5,
    0xE893: 0x95E2,
    0xE894: 0x9621,
    0xE895: 0x9628,
    0xE896: 0x962E,
    0xE897: 0x962F,
    0xE898: 0x9642,
    0xE899: 0x964C,
    0xE89A: 0x964F,
    0xE89B: 0x964B,
    0xE89C: 0x9677,
    0xE89D: 0x965C,
    0xE89E: 0x965E,
    0xE89F: 0x965D,
    0xE8A0: 0x965F,
    0xE8A1: 0x9666,
    0xE8A2: 0x9672,
    0xE8A3: 0x966C,
    0xE8A4: 0x968D,
    0xE8A5: 0x9698,
    0xE8A6: 0x9695,
    0xE8A7: 0x9697,
    0xE8A8: 0x96AA,
    0xE8A9: 0x96A7,
    0xE8AA: 0x96B1,
    0xE8AB: 0x96B2,
    0xE8AC: 0x96B0,
    0xE8AD: 0x96B4,
    0xE8AE: 0x96B6,
    0xE8AF: 0x96B8,
    0xE8B0: 0x96B9,
    0xE8B1: 0x96CE,
    0xE8B2: 0x96CB,
    0xE8B3: 0x96C9,
    0xE8B4: 0x96CD,
    0xE8B5: 0x894D,
    0xE8B6: 0x96DC,
    0xE8B7: 0x970D,
    0xE8B8: 0x96D5,
    0xE8B9: 0x96F9,
    0xE8BA: 0x9704,
    0xE8BB: 0x9706,
    0xE8BC: 0x9708,
    0xE8BD: 0x9713,
    0xE8BE: 0x970E,
    0xE8BF: 0x9711,
    0xE8C0: 0x970F,
    0xE8C1: 0x9716,
    0xE8C2: 0x9719,
    0xE8C3: 0x9724,
    0xE8C4: 0x972A,
    0xE8C5: 0x9730,
    0xE8C6: 0x9739,
    0xE8C7: 0x973D,
    0xE8C8: 0x973E,
    0xE8C9: 0x9744,
    0xE8CA: 0x9746,
    0xE8CB: 0x9748,
    0xE8CC: 0x9742,
    0xE8CD: 0x9749,
    0xE8CE: 0x975C,
    0xE8CF: 0x9760,
    0xE8D0: 0x9764,
    0xE8D1: 0x9766,
    0xE8D2: 0x9768,
    0xE8D3: 0x52D2,
    0xE8D4: 0x976B,
    0xE8D5: 0x9771,
    0xE8D6: 0x9779,
    0xE8D7: 0x9785,
    0xE8D8: 0x977C,
    0xE8D9: 0x9781,
    0xE8DA: 0x977A,
    0xE8DB: 0x9786,
    0xE8DC: 0x978B,
    0xE8DD: 0x978F,
    0xE8DE: 0x9790,
    0xE8DF: 0x979C,
    0xE8E0: 0x97A8,
    0xE8E1: 0x97A6,
    0xE8E2: 0x97A3,
    0xE8E3: 0x97B3,
    0xE8E4: 0x97B4,
    0xE8E5: 0x97C3,
    0xE8E6: 0x97C6,
    0xE8E7: 0x97C8,
    0xE8E8: 0x97CB,
    0xE8E9: 0x97DC,
    0xE8EA: 0x97ED,
    0xE8EB: 0x9F4F,
    0xE8EC: 0x97F2,
    0xE8ED: 0x7ADF,
    0xE8EE: 0x97F6,
    0xE8EF: 0x97F5,
    0xE8F0: 0x980F,
    0xE8F1: 0x980C,
    0xE8F2: 0x9838,
    0xE8F3: 0x9824,
    0xE8F4: 0x9821,
    0xE8F5: 0x9837,
    0xE8F6: 0x983D,
    0xE8F7: 0x9846,
    0xE8F8: 0x984F,
    0xE8F9: 0x984B,
    0xE8FA: 0x986B,
    0xE8FB: 0x986F,
    0xE8FC: 0x9870,
    0xE940: 0x9871,
    0xE941: 0x9874,
    0xE942: 0x9873,
    0xE943: 0x98AA,
    0xE944: 0x98AF,
    0xE945: 0x98B1,
    0xE946: 0x98B6,
    0xE947: 0x98C4,
    0xE948: 0x98C3,
    0xE949: 0x98C6,
    0xE94A: 0x98E9,
    0xE94B: 0x98EB,
    0xE94C: 0x9903,
    0xE94D: 0x9909,
    0xE94E: 0x9912,
    0xE94F: 0x9914,
    0xE950: 0x9918,
    0xE951: 0x9921,
    0xE952: 0x991D,
    0xE953: 0x991E,
    0xE954: 0x9924,
    0xE955: 0x9920,
    0xE956: 0x992C,
    0xE957: 0x992E,
    0xE958: 0x993D,
    0xE959: 0x993E,
    0xE95A: 0x9942,
    0xE95B: 0x9949,
    0xE95C: 0x9945,
    0xE95D: 0x9950,
    0xE95E: 0x994B,
    0xE95F: 0x9951,
    0xE960: 0x9952,
    0xE961: 0x994C,
    0xE962: 0x9955,
    0xE963: 0x9997,
    0xE964: 0x9998,
    0xE965: 0x99A5,
    0xE966: 0x99AD,
    0xE967: 0x99AE,
    0xE968: 0x99BC,
    0xE969: 0x99DF,
    0xE96A: 0x99DB,
    0xE96B: 0x99DD,
    0xE96C: 0x99D8,
    0xE96D: 0x99D1,
    0xE96E: 0x99ED,
    0xE96F: 0x99EE,
    0xE970: 0x99F1,
    0xE971: 0x99F2,
    0xE972: 0x99FB,
    0xE973: 0x99F8,
    0xE974: 0x9A01,
    0xE975: 0x9A0F,
    0xE976: 0x9A05,
    0xE977: 0x99E2,
    0xE978: 0x9A19,
    0xE979: 0x9A2B,
    0xE97A: 0x9A37,
    0xE97B: 0x9A45,
    0xE97C: 0x9A42,
    0xE97D: 0x9A40,
    0xE97E: 0x9A43,
    0xE980: 0x9A3E,
    0xE981: 0x9A55,
    0xE982: 0x9A4D,
    0xE983: 0x9A5B,
    0xE984: 0x9A57,
    0xE985: 0x9A5F,
    0xE986: 0x9A62,
    0xE987: 0x9A65,
    0xE988: 0x9A64,
    0xE989: 0x9A69,
    0xE98A: 0x9A6B,
    0xE98B: 0x9A6A,
    0xE98C: 0x9AAD,
    0xE98D: 0x9AB0,
    0xE98E: 0x9ABC,
    0xE98F: 0x9AC0,
    0xE990: 0x9ACF,
    0xE991: 0x9AD1,
    0xE992: 0x9AD3,
    0xE993: 0x9AD4,
    0xE994: 0x9ADE,
    0xE995: 0x9ADF,
    0xE996: 0x9AE2,
    0xE997: 0x9AE3,
    0xE998: 0x9AE6,
    0xE999: 0x9AEF,
    0xE99A: 0x9AEB,
    0xE99B: 0x9AEE,
    0xE99C: 0x9AF4,
    0xE99D: 0x9AF1,
    0xE99E: 0x9AF7,
    0xE99F: 0x9AFB,
    0xE9A0: 0x9B06,
    0xE9A1: 0x9B18,
    0xE9A2: 0x9B1A,
    0xE9A3: 0x9B1F,
    0xE9A4: 0x9B22,
    0xE9A5: 0x9B23,
    0xE9A6: 0x9B25,
    0xE9A7: 0x9B27,
    0xE9A8: 0x9B28,
    0xE9A9: 0x9B29,
    0xE9AA: 0x9B2A,
    0xE9AB: 0x9B2E,
    0xE9AC: 0x9B2F,
    0xE9AD: 0x9B32,
    0xE9AE: 0x9B44,
    0xE9AF: 0x9B43,
    0xE9B0: 0x9B4F,
    0xE9B1: 0x9B4D,
    0xE9B2: 0x9B4E,
    0xE9B3: 0x9B51,
    0xE9B4: 0x9B58,
    0xE9B5: 0x9B74,
    0xE9B6: 0x9B93,
    0xE9B7: 0x9B83,
    0xE9B8: 0x9B91,
    0xE9B9: 0x9B96,
    0xE9BA: 0x9B97,
    0xE9BB: 0x9B9F,
    0xE9BC: 0x9BA0,
    0xE9BD: 0x9BA8,
    0xE9BE: 0x9BB4,
    0xE9BF: 0x9BC0,
    0xE9C0: 0x9BCA,
    0xE9C1: 0x9BB9,
    0xE9C2: 0x9BC6,
    0xE9C3: 0x9BCF,
    0xE9C4: 0x9BD1,
    0xE9C5: 0x9BD2,
    0xE9C6: 0x9BE3,
    0xE9C7: 0x9BE2,
    0xE9C8: 0x9BE4,
    0xE9C9: 0x9BD4,
    0xE9CA: 0x9BE1,
    0xE9CB: 0x9C3A,
    0xE9CC: 0x9BF2,
    0xE9CD: 0x9BF1,
    0xE9CE: 0x9BF0,
    0xE9CF: 0x9C15,
    0xE9D0: 0x9C14,
    0xE9D1: 0x9C09,
    0xE9D2: 0x9C13,
    0xE9D3: 0x9C0C,
    0xE9D4: 0x9C06,
    0xE9D5: 0x9C08,
    0xE9D6: 0x9C12,
    0xE9D7: 0x9C0A,
    0xE9D8: 0x9C04,
    0xE9D9: 0x9C2E,
    0xE9DA: 0x9C1B,
    0xE9DB: 0x9C25,
    0xE9DC: 0x9C24,
    0xE9DD: 0x9C21,
    0xE9DE: 0x9C30,
    0xE9DF: 0x9C47,
    0xE9E0: 0x9C32,
    0xE9E1: 0x9C46,
    0xE9E2: 0x9C3E,
    0xE9E3: 0x9C5A,
    0xE9E4: 0x9C60,
    0xE9E5: 0x9C67,
    0xE9E6: 0x9C76,
    0xE9E7: 0x9C78,
    0xE9E8: 0x9CE7,
    0xE9E9: 0x9CEC,
    0xE9EA: 0x9CF0,
    0xE9EB: 0x9D09,
    0xE9EC: 0x9D08,
    0xE9ED: 0x9CEB,
    0xE9EE: 0x9D03,
    0xE9EF: 0x9D06,
    0xE9F0: 0x9D2A,
    0xE9F1: 0x9D26,
    0xE9F2: 0x9DAF,
    0xE9F3: 0x9D23,
    0xE9F4: 0x9D1F,
    0xE9F5: 0x9D44,
    0xE9F6: 0x9D15,
    0xE9F7: 0x9D12,
    0xE9F8: 0x9D41,
    0xE9F9: 0x9D3F,
    0xE9FA: 0x9D3E,
    0xE9FB: 0x9D46,
    0xE9FC: 0x9D48,
    0xEA40: 0x9D5D,
    0xEA41: 0x9D5E,
    0xEA42: 0x9D64,
    0xEA43: 0x9D51,
    0xEA44: 0x9D50,
    0xEA45: 0x9D59,
    0xEA46: 0x9D72,
    0xEA47: 0x9D89,
    0xEA48: 0x9D87,
    0xEA49: 0x9DAB,
    0xEA4A: 0x9D6F,
    0xEA4B: 0x9D7A,
    0xEA4C: 0x9D9A,
    0xEA4D: 0x9DA4,
    0xEA4E: 0x9DA9,
    0xEA4F: 0x9DB2,
    0xEA50: 0x9DC4,
    0xEA51: 0x9DC1,
    0xEA52: 0x9DBB,
    0xEA53: 0x9DB8,
    0xEA54: 0x9DBA,
    0xEA55: 0x9DC6,
    0xEA56: 0x9DCF,
    0xEA57: 0x9DC2,
    0xEA58: 0x9DD9,
    0xEA59: 0x9DD3,
    0xEA5A: 0x9DF8,
    0xEA5B: 0x9DE6,
    0xEA5C: 0x9DED,
    0xEA5D: 0x9DEF,
    0xEA5E: 0x9DFD,
    0xEA5F: 0x9E1A,
    0xEA60: 0x9E1B,
    0xEA61: 0x9E1E,
    0xEA62: 0x9E75,
    0xEA63: 0x9E79,
    0xEA64: 0x9E7D,
    0xEA65: 0x9E81,
    0xEA66: 0x9E88,
    0xEA67: 0x9E8B,
    0xEA68: 0x9E8C,
    0xEA69: 0x9E92,
    0xEA6A: 0x9E95,
    0xEA6B: 0x9E91,
    0xEA6C: 0x9E9D,
    0xEA6D: 0x9EA5,
    0xEA6E: 0x9EA9,
    0xEA6F: 0x9EB8,
    0xEA70: 0x9EAA,
    0xEA71: 0x9EAD,
    0xEA72: 0x9761,
    0xEA73: 0x9ECC,
    0xEA74: 0x9ECE,
    0xEA75: 0x9ECF,
    0xEA76: 0x9ED0,
    0xEA77: 0x9ED4,
    0xEA78: 0x9EDC,
    0xEA79: 0x9EDE,
    0xEA7A: 0x9EDD,
    0xEA7B: 0x9EE0,
    0xEA7C: 0x9EE5,
    0xEA7D: 0x9EE8,
    0xEA7E: 0x9EEF,
    0xEA80: 0x9EF4,
    0xEA81: 0x9EF6,
    0xEA82: 0x9EF7,
    0xEA83: 0x9EF9,
    0xEA84: 0x9EFB,
    0xEA85: 0x9EFC,
    0xEA86: 0x9EFD,
    0xEA87: 0x9F07,
    0xEA88: 0x9F08,
    0xEA89: 0x76B7,
    0xEA8A: 0x9F15,
    0xEA8B: 0x9F21,
    0xEA8C: 0x9F2C,
    0xEA8D: 0x9F3E,
    0xEA8E: 0x9F4A,
    0xEA8F: 0x9F52,
    0xEA90: 0x9F54,
    0xEA91: 0x9F63,
    0xEA92: 0x9F5F,
    0xEA93: 0x9F60,
    0xEA94: 0x9F61,
    0xEA95: 0x9F66,
    0xEA96: 0x9F67,
    0xEA97: 0x9F6C,
    0xEA98: 0x9F6A,
    0xEA99: 0x9F77,
    0xEA9A: 0x9F72,
    0xEA9B: 0x9F76,
    0xEA9C: 0x9F95,
    0xEA9D: 0x9F9C,
    0xEA9E: 0x9FA0,
    0xEA9F: 0x582F,
    0xEAA0: 0x69C7,
    0xEAA1: 0x9059,
    0xEAA2: 0x7464,
    0xEAA3: 0x51DC,
    0xEAA4: 0x7199,
};


/***/ }),
/* 9 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var GenericGF_1 = __webpack_require__(1);
var GenericGFPoly_1 = __webpack_require__(2);
function runEuclideanAlgorithm(field, a, b, R) {
    var _a;
    // Assume a's degree is >= b's
    if (a.degree() < b.degree()) {
        _a = [b, a], a = _a[0], b = _a[1];
    }
    var rLast = a;
    var r = b;
    var tLast = field.zero;
    var t = field.one;
    // Run Euclidean algorithm until r's degree is less than R/2
    while (r.degree() >= R / 2) {
        var rLastLast = rLast;
        var tLastLast = tLast;
        rLast = r;
        tLast = t;
        // Divide rLastLast by rLast, with quotient in q and remainder in r
        if (rLast.isZero()) {
            // Euclidean algorithm already terminated?
            return null;
        }
        r = rLastLast;
        var q = field.zero;
        var denominatorLeadingTerm = rLast.getCoefficient(rLast.degree());
        var dltInverse = field.inverse(denominatorLeadingTerm);
        while (r.degree() >= rLast.degree() && !r.isZero()) {
            var degreeDiff = r.degree() - rLast.degree();
            var scale = field.multiply(r.getCoefficient(r.degree()), dltInverse);
            q = q.addOrSubtract(field.buildMonomial(degreeDiff, scale));
            r = r.addOrSubtract(rLast.multiplyByMonomial(degreeDiff, scale));
        }
        t = q.multiplyPoly(tLast).addOrSubtract(tLastLast);
        if (r.degree() >= rLast.degree()) {
            return null;
        }
    }
    var sigmaTildeAtZero = t.getCoefficient(0);
    if (sigmaTildeAtZero === 0) {
        return null;
    }
    var inverse = field.inverse(sigmaTildeAtZero);
    return [t.multiply(inverse), r.multiply(inverse)];
}
function findErrorLocations(field, errorLocator) {
    // This is a direct application of Chien's search
    var numErrors = errorLocator.degree();
    if (numErrors === 1) {
        return [errorLocator.getCoefficient(1)];
    }
    var result = new Array(numErrors);
    var errorCount = 0;
    for (var i = 1; i < field.size && errorCount < numErrors; i++) {
        if (errorLocator.evaluateAt(i) === 0) {
            result[errorCount] = field.inverse(i);
            errorCount++;
        }
    }
    if (errorCount !== numErrors) {
        return null;
    }
    return result;
}
function findErrorMagnitudes(field, errorEvaluator, errorLocations) {
    // This is directly applying Forney's Formula
    var s = errorLocations.length;
    var result = new Array(s);
    for (var i = 0; i < s; i++) {
        var xiInverse = field.inverse(errorLocations[i]);
        var denominator = 1;
        for (var j = 0; j < s; j++) {
            if (i !== j) {
                denominator = field.multiply(denominator, GenericGF_1.addOrSubtractGF(1, field.multiply(errorLocations[j], xiInverse)));
            }
        }
        result[i] = field.multiply(errorEvaluator.evaluateAt(xiInverse), field.inverse(denominator));
        if (field.generatorBase !== 0) {
            result[i] = field.multiply(result[i], xiInverse);
        }
    }
    return result;
}
function decode(bytes, twoS) {
    var outputBytes = new Uint8ClampedArray(bytes.length);
    outputBytes.set(bytes);
    var field = new GenericGF_1.default(0x011D, 256, 0); // x^8 + x^4 + x^3 + x^2 + 1
    var poly = new GenericGFPoly_1.default(field, outputBytes);
    var syndromeCoefficients = new Uint8ClampedArray(twoS);
    var error = false;
    for (var s = 0; s < twoS; s++) {
        var evaluation = poly.evaluateAt(field.exp(s + field.generatorBase));
        syndromeCoefficients[syndromeCoefficients.length - 1 - s] = evaluation;
        if (evaluation !== 0) {
            error = true;
        }
    }
    if (!error) {
        return outputBytes;
    }
    var syndrome = new GenericGFPoly_1.default(field, syndromeCoefficients);
    var sigmaOmega = runEuclideanAlgorithm(field, field.buildMonomial(twoS, 1), syndrome, twoS);
    if (sigmaOmega === null) {
        return null;
    }
    var errorLocations = findErrorLocations(field, sigmaOmega[0]);
    if (errorLocations == null) {
        return null;
    }
    var errorMagnitudes = findErrorMagnitudes(field, sigmaOmega[1], errorLocations);
    for (var i = 0; i < errorLocations.length; i++) {
        var position = outputBytes.length - 1 - field.log(errorLocations[i]);
        if (position < 0) {
            return null;
        }
        outputBytes[position] = GenericGF_1.addOrSubtractGF(outputBytes[position], errorMagnitudes[i]);
    }
    return outputBytes;
}
exports.decode = decode;


/***/ }),
/* 10 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
exports.VERSIONS = [
    {
        infoBits: null,
        versionNumber: 1,
        alignmentPatternCenters: [],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 7,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 19 }],
            },
            {
                ecCodewordsPerBlock: 10,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 16 }],
            },
            {
                ecCodewordsPerBlock: 13,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 13 }],
            },
            {
                ecCodewordsPerBlock: 17,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 9 }],
            },
        ],
    },
    {
        infoBits: null,
        versionNumber: 2,
        alignmentPatternCenters: [6, 18],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 10,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 34 }],
            },
            {
                ecCodewordsPerBlock: 16,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 28 }],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 22 }],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 16 }],
            },
        ],
    },
    {
        infoBits: null,
        versionNumber: 3,
        alignmentPatternCenters: [6, 22],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 15,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 55 }],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 44 }],
            },
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 17 }],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 13 }],
            },
        ],
    },
    {
        infoBits: null,
        versionNumber: 4,
        alignmentPatternCenters: [6, 26],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 20,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 80 }],
            },
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 32 }],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 24 }],
            },
            {
                ecCodewordsPerBlock: 16,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 9 }],
            },
        ],
    },
    {
        infoBits: null,
        versionNumber: 5,
        alignmentPatternCenters: [6, 30],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [{ numBlocks: 1, dataCodewordsPerBlock: 108 }],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 43 }],
            },
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 15 },
                    { numBlocks: 2, dataCodewordsPerBlock: 16 },
                ],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 11 },
                    { numBlocks: 2, dataCodewordsPerBlock: 12 },
                ],
            },
        ],
    },
    {
        infoBits: null,
        versionNumber: 6,
        alignmentPatternCenters: [6, 34],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 68 }],
            },
            {
                ecCodewordsPerBlock: 16,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 27 }],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 19 }],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 15 }],
            },
        ],
    },
    {
        infoBits: 0x07C94,
        versionNumber: 7,
        alignmentPatternCenters: [6, 22, 38],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 20,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 78 }],
            },
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 31 }],
            },
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 14 },
                    { numBlocks: 4, dataCodewordsPerBlock: 15 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 13 },
                    { numBlocks: 1, dataCodewordsPerBlock: 14 },
                ],
            },
        ],
    },
    {
        infoBits: 0x085BC,
        versionNumber: 8,
        alignmentPatternCenters: [6, 24, 42],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 97 }],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 38 },
                    { numBlocks: 2, dataCodewordsPerBlock: 39 },
                ],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 18 },
                    { numBlocks: 2, dataCodewordsPerBlock: 19 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 14 },
                    { numBlocks: 2, dataCodewordsPerBlock: 15 },
                ],
            },
        ],
    },
    {
        infoBits: 0x09A99,
        versionNumber: 9,
        alignmentPatternCenters: [6, 26, 46],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [{ numBlocks: 2, dataCodewordsPerBlock: 116 }],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 36 },
                    { numBlocks: 2, dataCodewordsPerBlock: 37 },
                ],
            },
            {
                ecCodewordsPerBlock: 20,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 16 },
                    { numBlocks: 4, dataCodewordsPerBlock: 17 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 12 },
                    { numBlocks: 4, dataCodewordsPerBlock: 13 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0A4D3,
        versionNumber: 10,
        alignmentPatternCenters: [6, 28, 50],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 18,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 68 },
                    { numBlocks: 2, dataCodewordsPerBlock: 69 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 43 },
                    { numBlocks: 1, dataCodewordsPerBlock: 44 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 19 },
                    { numBlocks: 2, dataCodewordsPerBlock: 20 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 15 },
                    { numBlocks: 2, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0BBF6,
        versionNumber: 11,
        alignmentPatternCenters: [6, 30, 54],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 20,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 81 }],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 1, dataCodewordsPerBlock: 50 },
                    { numBlocks: 4, dataCodewordsPerBlock: 51 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 22 },
                    { numBlocks: 4, dataCodewordsPerBlock: 23 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 12 },
                    { numBlocks: 8, dataCodewordsPerBlock: 13 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0C762,
        versionNumber: 12,
        alignmentPatternCenters: [6, 32, 58],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 92 },
                    { numBlocks: 2, dataCodewordsPerBlock: 93 },
                ],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 36 },
                    { numBlocks: 2, dataCodewordsPerBlock: 37 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 20 },
                    { numBlocks: 6, dataCodewordsPerBlock: 21 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 7, dataCodewordsPerBlock: 14 },
                    { numBlocks: 4, dataCodewordsPerBlock: 15 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0D847,
        versionNumber: 13,
        alignmentPatternCenters: [6, 34, 62],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [{ numBlocks: 4, dataCodewordsPerBlock: 107 }],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 37 },
                    { numBlocks: 1, dataCodewordsPerBlock: 38 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 20 },
                    { numBlocks: 4, dataCodewordsPerBlock: 21 },
                ],
            },
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 12, dataCodewordsPerBlock: 11 },
                    { numBlocks: 4, dataCodewordsPerBlock: 12 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0E60D,
        versionNumber: 14,
        alignmentPatternCenters: [6, 26, 46, 66],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 115 },
                    { numBlocks: 1, dataCodewordsPerBlock: 116 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 40 },
                    { numBlocks: 5, dataCodewordsPerBlock: 41 },
                ],
            },
            {
                ecCodewordsPerBlock: 20,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 16 },
                    { numBlocks: 5, dataCodewordsPerBlock: 17 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 12 },
                    { numBlocks: 5, dataCodewordsPerBlock: 13 },
                ],
            },
        ],
    },
    {
        infoBits: 0x0F928,
        versionNumber: 15,
        alignmentPatternCenters: [6, 26, 48, 70],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 22,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 87 },
                    { numBlocks: 1, dataCodewordsPerBlock: 88 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 41 },
                    { numBlocks: 5, dataCodewordsPerBlock: 42 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 24 },
                    { numBlocks: 7, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 12 },
                    { numBlocks: 7, dataCodewordsPerBlock: 13 },
                ],
            },
        ],
    },
    {
        infoBits: 0x10B78,
        versionNumber: 16,
        alignmentPatternCenters: [6, 26, 50, 74],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 98 },
                    { numBlocks: 1, dataCodewordsPerBlock: 99 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 7, dataCodewordsPerBlock: 45 },
                    { numBlocks: 3, dataCodewordsPerBlock: 46 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [
                    { numBlocks: 15, dataCodewordsPerBlock: 19 },
                    { numBlocks: 2, dataCodewordsPerBlock: 20 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 15 },
                    { numBlocks: 13, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1145D,
        versionNumber: 17,
        alignmentPatternCenters: [6, 30, 54, 78],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 1, dataCodewordsPerBlock: 107 },
                    { numBlocks: 5, dataCodewordsPerBlock: 108 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 10, dataCodewordsPerBlock: 46 },
                    { numBlocks: 1, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 1, dataCodewordsPerBlock: 22 },
                    { numBlocks: 15, dataCodewordsPerBlock: 23 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 14 },
                    { numBlocks: 17, dataCodewordsPerBlock: 15 },
                ],
            },
        ],
    },
    {
        infoBits: 0x12A17,
        versionNumber: 18,
        alignmentPatternCenters: [6, 30, 56, 82],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 120 },
                    { numBlocks: 1, dataCodewordsPerBlock: 121 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 9, dataCodewordsPerBlock: 43 },
                    { numBlocks: 4, dataCodewordsPerBlock: 44 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 17, dataCodewordsPerBlock: 22 },
                    { numBlocks: 1, dataCodewordsPerBlock: 23 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 14 },
                    { numBlocks: 19, dataCodewordsPerBlock: 15 },
                ],
            },
        ],
    },
    {
        infoBits: 0x13532,
        versionNumber: 19,
        alignmentPatternCenters: [6, 30, 58, 86],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 113 },
                    { numBlocks: 4, dataCodewordsPerBlock: 114 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 44 },
                    { numBlocks: 11, dataCodewordsPerBlock: 45 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 17, dataCodewordsPerBlock: 21 },
                    { numBlocks: 4, dataCodewordsPerBlock: 22 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 9, dataCodewordsPerBlock: 13 },
                    { numBlocks: 16, dataCodewordsPerBlock: 14 },
                ],
            },
        ],
    },
    {
        infoBits: 0x149A6,
        versionNumber: 20,
        alignmentPatternCenters: [6, 34, 62, 90],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 107 },
                    { numBlocks: 5, dataCodewordsPerBlock: 108 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 41 },
                    { numBlocks: 13, dataCodewordsPerBlock: 42 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 15, dataCodewordsPerBlock: 24 },
                    { numBlocks: 5, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 15, dataCodewordsPerBlock: 15 },
                    { numBlocks: 10, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x15683,
        versionNumber: 21,
        alignmentPatternCenters: [6, 28, 50, 72, 94],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 116 },
                    { numBlocks: 4, dataCodewordsPerBlock: 117 },
                ],
            },
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [{ numBlocks: 17, dataCodewordsPerBlock: 42 }],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 17, dataCodewordsPerBlock: 22 },
                    { numBlocks: 6, dataCodewordsPerBlock: 23 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 16 },
                    { numBlocks: 6, dataCodewordsPerBlock: 17 },
                ],
            },
        ],
    },
    {
        infoBits: 0x168C9,
        versionNumber: 22,
        alignmentPatternCenters: [6, 26, 50, 74, 98],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 111 },
                    { numBlocks: 7, dataCodewordsPerBlock: 112 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [{ numBlocks: 17, dataCodewordsPerBlock: 46 }],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 7, dataCodewordsPerBlock: 24 },
                    { numBlocks: 16, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 24,
                ecBlocks: [{ numBlocks: 34, dataCodewordsPerBlock: 13 }],
            },
        ],
    },
    {
        infoBits: 0x177EC,
        versionNumber: 23,
        alignmentPatternCenters: [6, 30, 54, 74, 102],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 121 },
                    { numBlocks: 5, dataCodewordsPerBlock: 122 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 47 },
                    { numBlocks: 14, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 24 },
                    { numBlocks: 14, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 16, dataCodewordsPerBlock: 15 },
                    { numBlocks: 14, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x18EC4,
        versionNumber: 24,
        alignmentPatternCenters: [6, 28, 54, 80, 106],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 117 },
                    { numBlocks: 4, dataCodewordsPerBlock: 118 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 45 },
                    { numBlocks: 14, dataCodewordsPerBlock: 46 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 24 },
                    { numBlocks: 16, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 30, dataCodewordsPerBlock: 16 },
                    { numBlocks: 2, dataCodewordsPerBlock: 17 },
                ],
            },
        ],
    },
    {
        infoBits: 0x191E1,
        versionNumber: 25,
        alignmentPatternCenters: [6, 32, 58, 84, 110],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 26,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 106 },
                    { numBlocks: 4, dataCodewordsPerBlock: 107 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 47 },
                    { numBlocks: 13, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 7, dataCodewordsPerBlock: 24 },
                    { numBlocks: 22, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 22, dataCodewordsPerBlock: 15 },
                    { numBlocks: 13, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1AFAB,
        versionNumber: 26,
        alignmentPatternCenters: [6, 30, 58, 86, 114],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 10, dataCodewordsPerBlock: 114 },
                    { numBlocks: 2, dataCodewordsPerBlock: 115 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 46 },
                    { numBlocks: 4, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 28, dataCodewordsPerBlock: 22 },
                    { numBlocks: 6, dataCodewordsPerBlock: 23 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 33, dataCodewordsPerBlock: 16 },
                    { numBlocks: 4, dataCodewordsPerBlock: 17 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1B08E,
        versionNumber: 27,
        alignmentPatternCenters: [6, 34, 62, 90, 118],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 122 },
                    { numBlocks: 4, dataCodewordsPerBlock: 123 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 22, dataCodewordsPerBlock: 45 },
                    { numBlocks: 3, dataCodewordsPerBlock: 46 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 8, dataCodewordsPerBlock: 23 },
                    { numBlocks: 26, dataCodewordsPerBlock: 24 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 12, dataCodewordsPerBlock: 15 },
                    { numBlocks: 28, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1CC1A,
        versionNumber: 28,
        alignmentPatternCenters: [6, 26, 50, 74, 98, 122],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 117 },
                    { numBlocks: 10, dataCodewordsPerBlock: 118 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 3, dataCodewordsPerBlock: 45 },
                    { numBlocks: 23, dataCodewordsPerBlock: 46 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 24 },
                    { numBlocks: 31, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 15 },
                    { numBlocks: 31, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1D33F,
        versionNumber: 29,
        alignmentPatternCenters: [6, 30, 54, 78, 102, 126],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 7, dataCodewordsPerBlock: 116 },
                    { numBlocks: 7, dataCodewordsPerBlock: 117 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 21, dataCodewordsPerBlock: 45 },
                    { numBlocks: 7, dataCodewordsPerBlock: 46 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 1, dataCodewordsPerBlock: 23 },
                    { numBlocks: 37, dataCodewordsPerBlock: 24 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 15 },
                    { numBlocks: 26, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1ED75,
        versionNumber: 30,
        alignmentPatternCenters: [6, 26, 52, 78, 104, 130],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 5, dataCodewordsPerBlock: 115 },
                    { numBlocks: 10, dataCodewordsPerBlock: 116 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 47 },
                    { numBlocks: 10, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 15, dataCodewordsPerBlock: 24 },
                    { numBlocks: 25, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 23, dataCodewordsPerBlock: 15 },
                    { numBlocks: 25, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x1F250,
        versionNumber: 31,
        alignmentPatternCenters: [6, 30, 56, 82, 108, 134],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 13, dataCodewordsPerBlock: 115 },
                    { numBlocks: 3, dataCodewordsPerBlock: 116 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 46 },
                    { numBlocks: 29, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 42, dataCodewordsPerBlock: 24 },
                    { numBlocks: 1, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 23, dataCodewordsPerBlock: 15 },
                    { numBlocks: 28, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x209D5,
        versionNumber: 32,
        alignmentPatternCenters: [6, 34, 60, 86, 112, 138],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [{ numBlocks: 17, dataCodewordsPerBlock: 115 }],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 10, dataCodewordsPerBlock: 46 },
                    { numBlocks: 23, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 10, dataCodewordsPerBlock: 24 },
                    { numBlocks: 35, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 15 },
                    { numBlocks: 35, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x216F0,
        versionNumber: 33,
        alignmentPatternCenters: [6, 30, 58, 86, 114, 142],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 17, dataCodewordsPerBlock: 115 },
                    { numBlocks: 1, dataCodewordsPerBlock: 116 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 14, dataCodewordsPerBlock: 46 },
                    { numBlocks: 21, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 29, dataCodewordsPerBlock: 24 },
                    { numBlocks: 19, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 11, dataCodewordsPerBlock: 15 },
                    { numBlocks: 46, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x228BA,
        versionNumber: 34,
        alignmentPatternCenters: [6, 34, 62, 90, 118, 146],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 13, dataCodewordsPerBlock: 115 },
                    { numBlocks: 6, dataCodewordsPerBlock: 116 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 14, dataCodewordsPerBlock: 46 },
                    { numBlocks: 23, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 44, dataCodewordsPerBlock: 24 },
                    { numBlocks: 7, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 59, dataCodewordsPerBlock: 16 },
                    { numBlocks: 1, dataCodewordsPerBlock: 17 },
                ],
            },
        ],
    },
    {
        infoBits: 0x2379F,
        versionNumber: 35,
        alignmentPatternCenters: [6, 30, 54, 78, 102, 126, 150],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 12, dataCodewordsPerBlock: 121 },
                    { numBlocks: 7, dataCodewordsPerBlock: 122 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 12, dataCodewordsPerBlock: 47 },
                    { numBlocks: 26, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 39, dataCodewordsPerBlock: 24 },
                    { numBlocks: 14, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 22, dataCodewordsPerBlock: 15 },
                    { numBlocks: 41, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x24B0B,
        versionNumber: 36,
        alignmentPatternCenters: [6, 24, 50, 76, 102, 128, 154],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 121 },
                    { numBlocks: 14, dataCodewordsPerBlock: 122 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 6, dataCodewordsPerBlock: 47 },
                    { numBlocks: 34, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 46, dataCodewordsPerBlock: 24 },
                    { numBlocks: 10, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 2, dataCodewordsPerBlock: 15 },
                    { numBlocks: 64, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x2542E,
        versionNumber: 37,
        alignmentPatternCenters: [6, 28, 54, 80, 106, 132, 158],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 17, dataCodewordsPerBlock: 122 },
                    { numBlocks: 4, dataCodewordsPerBlock: 123 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 29, dataCodewordsPerBlock: 46 },
                    { numBlocks: 14, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 49, dataCodewordsPerBlock: 24 },
                    { numBlocks: 10, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 24, dataCodewordsPerBlock: 15 },
                    { numBlocks: 46, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x26A64,
        versionNumber: 38,
        alignmentPatternCenters: [6, 32, 58, 84, 110, 136, 162],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 4, dataCodewordsPerBlock: 122 },
                    { numBlocks: 18, dataCodewordsPerBlock: 123 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 13, dataCodewordsPerBlock: 46 },
                    { numBlocks: 32, dataCodewordsPerBlock: 47 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 48, dataCodewordsPerBlock: 24 },
                    { numBlocks: 14, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 42, dataCodewordsPerBlock: 15 },
                    { numBlocks: 32, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x27541,
        versionNumber: 39,
        alignmentPatternCenters: [6, 26, 54, 82, 110, 138, 166],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 20, dataCodewordsPerBlock: 117 },
                    { numBlocks: 4, dataCodewordsPerBlock: 118 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 40, dataCodewordsPerBlock: 47 },
                    { numBlocks: 7, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 43, dataCodewordsPerBlock: 24 },
                    { numBlocks: 22, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 10, dataCodewordsPerBlock: 15 },
                    { numBlocks: 67, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
    {
        infoBits: 0x28C69,
        versionNumber: 40,
        alignmentPatternCenters: [6, 30, 58, 86, 114, 142, 170],
        errorCorrectionLevels: [
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 19, dataCodewordsPerBlock: 118 },
                    { numBlocks: 6, dataCodewordsPerBlock: 119 },
                ],
            },
            {
                ecCodewordsPerBlock: 28,
                ecBlocks: [
                    { numBlocks: 18, dataCodewordsPerBlock: 47 },
                    { numBlocks: 31, dataCodewordsPerBlock: 48 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 34, dataCodewordsPerBlock: 24 },
                    { numBlocks: 34, dataCodewordsPerBlock: 25 },
                ],
            },
            {
                ecCodewordsPerBlock: 30,
                ecBlocks: [
                    { numBlocks: 20, dataCodewordsPerBlock: 15 },
                    { numBlocks: 61, dataCodewordsPerBlock: 16 },
                ],
            },
        ],
    },
];


/***/ }),
/* 11 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var BitMatrix_1 = __webpack_require__(0);
function squareToQuadrilateral(p1, p2, p3, p4) {
    var dx3 = p1.x - p2.x + p3.x - p4.x;
    var dy3 = p1.y - p2.y + p3.y - p4.y;
    if (dx3 === 0 && dy3 === 0) { // Affine
        return {
            a11: p2.x - p1.x,
            a12: p2.y - p1.y,
            a13: 0,
            a21: p3.x - p2.x,
            a22: p3.y - p2.y,
            a23: 0,
            a31: p1.x,
            a32: p1.y,
            a33: 1,
        };
    }
    else {
        var dx1 = p2.x - p3.x;
        var dx2 = p4.x - p3.x;
        var dy1 = p2.y - p3.y;
        var dy2 = p4.y - p3.y;
        var denominator = dx1 * dy2 - dx2 * dy1;
        var a13 = (dx3 * dy2 - dx2 * dy3) / denominator;
        var a23 = (dx1 * dy3 - dx3 * dy1) / denominator;
        return {
            a11: p2.x - p1.x + a13 * p2.x,
            a12: p2.y - p1.y + a13 * p2.y,
            a13: a13,
            a21: p4.x - p1.x + a23 * p4.x,
            a22: p4.y - p1.y + a23 * p4.y,
            a23: a23,
            a31: p1.x,
            a32: p1.y,
            a33: 1,
        };
    }
}
function quadrilateralToSquare(p1, p2, p3, p4) {
    // Here, the adjoint serves as the inverse:
    var sToQ = squareToQuadrilateral(p1, p2, p3, p4);
    return {
        a11: sToQ.a22 * sToQ.a33 - sToQ.a23 * sToQ.a32,
        a12: sToQ.a13 * sToQ.a32 - sToQ.a12 * sToQ.a33,
        a13: sToQ.a12 * sToQ.a23 - sToQ.a13 * sToQ.a22,
        a21: sToQ.a23 * sToQ.a31 - sToQ.a21 * sToQ.a33,
        a22: sToQ.a11 * sToQ.a33 - sToQ.a13 * sToQ.a31,
        a23: sToQ.a13 * sToQ.a21 - sToQ.a11 * sToQ.a23,
        a31: sToQ.a21 * sToQ.a32 - sToQ.a22 * sToQ.a31,
        a32: sToQ.a12 * sToQ.a31 - sToQ.a11 * sToQ.a32,
        a33: sToQ.a11 * sToQ.a22 - sToQ.a12 * sToQ.a21,
    };
}
function times(a, b) {
    return {
        a11: a.a11 * b.a11 + a.a21 * b.a12 + a.a31 * b.a13,
        a12: a.a12 * b.a11 + a.a22 * b.a12 + a.a32 * b.a13,
        a13: a.a13 * b.a11 + a.a23 * b.a12 + a.a33 * b.a13,
        a21: a.a11 * b.a21 + a.a21 * b.a22 + a.a31 * b.a23,
        a22: a.a12 * b.a21 + a.a22 * b.a22 + a.a32 * b.a23,
        a23: a.a13 * b.a21 + a.a23 * b.a22 + a.a33 * b.a23,
        a31: a.a11 * b.a31 + a.a21 * b.a32 + a.a31 * b.a33,
        a32: a.a12 * b.a31 + a.a22 * b.a32 + a.a32 * b.a33,
        a33: a.a13 * b.a31 + a.a23 * b.a32 + a.a33 * b.a33,
    };
}
function extract(image, location) {
    var qToS = quadrilateralToSquare({ x: 3.5, y: 3.5 }, { x: location.dimension - 3.5, y: 3.5 }, { x: location.dimension - 6.5, y: location.dimension - 6.5 }, { x: 3.5, y: location.dimension - 3.5 });
    var sToQ = squareToQuadrilateral(location.topLeft, location.topRight, location.alignmentPattern, location.bottomLeft);
    var transform = times(sToQ, qToS);
    var matrix = BitMatrix_1.BitMatrix.createEmpty(location.dimension, location.dimension);
    var mappingFunction = function (x, y) {
        var denominator = transform.a13 * x + transform.a23 * y + transform.a33;
        return {
            x: (transform.a11 * x + transform.a21 * y + transform.a31) / denominator,
            y: (transform.a12 * x + transform.a22 * y + transform.a32) / denominator,
        };
    };
    for (var y = 0; y < location.dimension; y++) {
        for (var x = 0; x < location.dimension; x++) {
            var xValue = x + 0.5;
            var yValue = y + 0.5;
            var sourcePixel = mappingFunction(xValue, yValue);
            matrix.set(x, y, image.get(Math.floor(sourcePixel.x), Math.floor(sourcePixel.y)));
        }
    }
    return {
        matrix: matrix,
        mappingFunction: mappingFunction,
    };
}
exports.extract = extract;


/***/ }),
/* 12 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
var MAX_FINDERPATTERNS_TO_SEARCH = 4;
var MIN_QUAD_RATIO = 0.5;
var MAX_QUAD_RATIO = 1.5;
var distance = function (a, b) { return Math.sqrt(Math.pow((b.x - a.x), 2) + Math.pow((b.y - a.y), 2)); };
function sum(values) {
    return values.reduce(function (a, b) { return a + b; });
}
// Takes three finder patterns and organizes them into topLeft, topRight, etc
function reorderFinderPatterns(pattern1, pattern2, pattern3) {
    var _a, _b, _c, _d;
    // Find distances between pattern centers
    var oneTwoDistance = distance(pattern1, pattern2);
    var twoThreeDistance = distance(pattern2, pattern3);
    var oneThreeDistance = distance(pattern1, pattern3);
    var bottomLeft;
    var topLeft;
    var topRight;
    // Assume one closest to other two is B; A and C will just be guesses at first
    if (twoThreeDistance >= oneTwoDistance && twoThreeDistance >= oneThreeDistance) {
        _a = [pattern2, pattern1, pattern3], bottomLeft = _a[0], topLeft = _a[1], topRight = _a[2];
    }
    else if (oneThreeDistance >= twoThreeDistance && oneThreeDistance >= oneTwoDistance) {
        _b = [pattern1, pattern2, pattern3], bottomLeft = _b[0], topLeft = _b[1], topRight = _b[2];
    }
    else {
        _c = [pattern1, pattern3, pattern2], bottomLeft = _c[0], topLeft = _c[1], topRight = _c[2];
    }
    // Use cross product to figure out whether bottomLeft (A) and topRight (C) are correct or flipped in relation to topLeft (B)
    // This asks whether BC x BA has a positive z component, which is the arrangement we want. If it's negative, then
    // we've got it flipped around and should swap topRight and bottomLeft.
    if (((topRight.x - topLeft.x) * (bottomLeft.y - topLeft.y)) - ((topRight.y - topLeft.y) * (bottomLeft.x - topLeft.x)) < 0) {
        _d = [topRight, bottomLeft], bottomLeft = _d[0], topRight = _d[1];
    }
    return { bottomLeft: bottomLeft, topLeft: topLeft, topRight: topRight };
}
// Computes the dimension (number of modules on a side) of the QR Code based on the position of the finder patterns
function computeDimension(topLeft, topRight, bottomLeft, matrix) {
    var moduleSize = (sum(countBlackWhiteRun(topLeft, bottomLeft, matrix, 5)) / 7 + // Divide by 7 since the ratio is 1:1:3:1:1
        sum(countBlackWhiteRun(topLeft, topRight, matrix, 5)) / 7 +
        sum(countBlackWhiteRun(bottomLeft, topLeft, matrix, 5)) / 7 +
        sum(countBlackWhiteRun(topRight, topLeft, matrix, 5)) / 7) / 4;
    if (moduleSize < 1) {
        throw new Error("Invalid module size");
    }
    var topDimension = Math.round(distance(topLeft, topRight) / moduleSize);
    var sideDimension = Math.round(distance(topLeft, bottomLeft) / moduleSize);
    var dimension = Math.floor((topDimension + sideDimension) / 2) + 7;
    switch (dimension % 4) {
        case 0:
            dimension++;
            break;
        case 2:
            dimension--;
            break;
    }
    return { dimension: dimension, moduleSize: moduleSize };
}
// Takes an origin point and an end point and counts the sizes of the black white run from the origin towards the end point.
// Returns an array of elements, representing the pixel size of the black white run.
// Uses a variant of http://en.wikipedia.org/wiki/Bresenham's_line_algorithm
function countBlackWhiteRunTowardsPoint(origin, end, matrix, length) {
    var switchPoints = [{ x: Math.floor(origin.x), y: Math.floor(origin.y) }];
    var steep = Math.abs(end.y - origin.y) > Math.abs(end.x - origin.x);
    var fromX;
    var fromY;
    var toX;
    var toY;
    if (steep) {
        fromX = Math.floor(origin.y);
        fromY = Math.floor(origin.x);
        toX = Math.floor(end.y);
        toY = Math.floor(end.x);
    }
    else {
        fromX = Math.floor(origin.x);
        fromY = Math.floor(origin.y);
        toX = Math.floor(end.x);
        toY = Math.floor(end.y);
    }
    var dx = Math.abs(toX - fromX);
    var dy = Math.abs(toY - fromY);
    var error = Math.floor(-dx / 2);
    var xStep = fromX < toX ? 1 : -1;
    var yStep = fromY < toY ? 1 : -1;
    var currentPixel = true;
    // Loop up until x == toX, but not beyond
    for (var x = fromX, y = fromY; x !== toX + xStep; x += xStep) {
        // Does current pixel mean we have moved white to black or vice versa?
        // Scanning black in state 0,2 and white in state 1, so if we find the wrong
        // color, advance to next state or end if we are in state 2 already
        var realX = steep ? y : x;
        var realY = steep ? x : y;
        if (matrix.get(realX, realY) !== currentPixel) {
            currentPixel = !currentPixel;
            switchPoints.push({ x: realX, y: realY });
            if (switchPoints.length === length + 1) {
                break;
            }
        }
        error += dy;
        if (error > 0) {
            if (y === toY) {
                break;
            }
            y += yStep;
            error -= dx;
        }
    }
    var distances = [];
    for (var i = 0; i < length; i++) {
        if (switchPoints[i] && switchPoints[i + 1]) {
            distances.push(distance(switchPoints[i], switchPoints[i + 1]));
        }
        else {
            distances.push(0);
        }
    }
    return distances;
}
// Takes an origin point and an end point and counts the sizes of the black white run in the origin point
// along the line that intersects with the end point. Returns an array of elements, representing the pixel sizes
// of the black white run. Takes a length which represents the number of switches from black to white to look for.
function countBlackWhiteRun(origin, end, matrix, length) {
    var _a;
    var rise = end.y - origin.y;
    var run = end.x - origin.x;
    var towardsEnd = countBlackWhiteRunTowardsPoint(origin, end, matrix, Math.ceil(length / 2));
    var awayFromEnd = countBlackWhiteRunTowardsPoint(origin, { x: origin.x - run, y: origin.y - rise }, matrix, Math.ceil(length / 2));
    var middleValue = towardsEnd.shift() + awayFromEnd.shift() - 1; // Substract one so we don't double count a pixel
    return (_a = awayFromEnd.concat(middleValue)).concat.apply(_a, towardsEnd);
}
// Takes in a black white run and an array of expected ratios. Returns the average size of the run as well as the "error" -
// that is the amount the run diverges from the expected ratio
function scoreBlackWhiteRun(sequence, ratios) {
    var averageSize = sum(sequence) / sum(ratios);
    var error = 0;
    ratios.forEach(function (ratio, i) {
        error += Math.pow((sequence[i] - ratio * averageSize), 2);
    });
    return { averageSize: averageSize, error: error };
}
// Takes an X,Y point and an array of sizes and scores the point against those ratios.
// For example for a finder pattern takes the ratio list of 1:1:3:1:1 and checks horizontal, vertical and diagonal ratios
// against that.
function scorePattern(point, ratios, matrix) {
    try {
        var horizontalRun = countBlackWhiteRun(point, { x: -1, y: point.y }, matrix, ratios.length);
        var verticalRun = countBlackWhiteRun(point, { x: point.x, y: -1 }, matrix, ratios.length);
        var topLeftPoint = {
            x: Math.max(0, point.x - point.y) - 1,
            y: Math.max(0, point.y - point.x) - 1,
        };
        var topLeftBottomRightRun = countBlackWhiteRun(point, topLeftPoint, matrix, ratios.length);
        var bottomLeftPoint = {
            x: Math.min(matrix.width, point.x + point.y) + 1,
            y: Math.min(matrix.height, point.y + point.x) + 1,
        };
        var bottomLeftTopRightRun = countBlackWhiteRun(point, bottomLeftPoint, matrix, ratios.length);
        var horzError = scoreBlackWhiteRun(horizontalRun, ratios);
        var vertError = scoreBlackWhiteRun(verticalRun, ratios);
        var diagDownError = scoreBlackWhiteRun(topLeftBottomRightRun, ratios);
        var diagUpError = scoreBlackWhiteRun(bottomLeftTopRightRun, ratios);
        var ratioError = Math.sqrt(horzError.error * horzError.error +
            vertError.error * vertError.error +
            diagDownError.error * diagDownError.error +
            diagUpError.error * diagUpError.error);
        var avgSize = (horzError.averageSize + vertError.averageSize + diagDownError.averageSize + diagUpError.averageSize) / 4;
        var sizeError = (Math.pow((horzError.averageSize - avgSize), 2) +
            Math.pow((vertError.averageSize - avgSize), 2) +
            Math.pow((diagDownError.averageSize - avgSize), 2) +
            Math.pow((diagUpError.averageSize - avgSize), 2)) / avgSize;
        return ratioError + sizeError;
    }
    catch (_a) {
        return Infinity;
    }
}
function recenterLocation(matrix, p) {
    var leftX = Math.round(p.x);
    while (matrix.get(leftX, Math.round(p.y))) {
        leftX--;
    }
    var rightX = Math.round(p.x);
    while (matrix.get(rightX, Math.round(p.y))) {
        rightX++;
    }
    var x = (leftX + rightX) / 2;
    var topY = Math.round(p.y);
    while (matrix.get(Math.round(x), topY)) {
        topY--;
    }
    var bottomY = Math.round(p.y);
    while (matrix.get(Math.round(x), bottomY)) {
        bottomY++;
    }
    var y = (topY + bottomY) / 2;
    return { x: x, y: y };
}
function locate(matrix) {
    var finderPatternQuads = [];
    var activeFinderPatternQuads = [];
    var alignmentPatternQuads = [];
    var activeAlignmentPatternQuads = [];
    var _loop_1 = function (y) {
        var length_1 = 0;
        var lastBit = false;
        var scans = [0, 0, 0, 0, 0];
        var _loop_2 = function (x) {
            var v = matrix.get(x, y);
            if (v === lastBit) {
                length_1++;
            }
            else {
                scans = [scans[1], scans[2], scans[3], scans[4], length_1];
                length_1 = 1;
                lastBit = v;
                // Do the last 5 color changes ~ match the expected ratio for a finder pattern? 1:1:3:1:1 of b:w:b:w:b
                var averageFinderPatternBlocksize = sum(scans) / 7;
                var validFinderPattern = Math.abs(scans[0] - averageFinderPatternBlocksize) < averageFinderPatternBlocksize &&
                    Math.abs(scans[1] - averageFinderPatternBlocksize) < averageFinderPatternBlocksize &&
                    Math.abs(scans[2] - 3 * averageFinderPatternBlocksize) < 3 * averageFinderPatternBlocksize &&
                    Math.abs(scans[3] - averageFinderPatternBlocksize) < averageFinderPatternBlocksize &&
                    Math.abs(scans[4] - averageFinderPatternBlocksize) < averageFinderPatternBlocksize &&
                    !v; // And make sure the current pixel is white since finder patterns are bordered in white
                // Do the last 3 color changes ~ match the expected ratio for an alignment pattern? 1:1:1 of w:b:w
                var averageAlignmentPatternBlocksize = sum(scans.slice(-3)) / 3;
                var validAlignmentPattern = Math.abs(scans[2] - averageAlignmentPatternBlocksize) < averageAlignmentPatternBlocksize &&
                    Math.abs(scans[3] - averageAlignmentPatternBlocksize) < averageAlignmentPatternBlocksize &&
                    Math.abs(scans[4] - averageAlignmentPatternBlocksize) < averageAlignmentPatternBlocksize &&
                    v; // Is the current pixel black since alignment patterns are bordered in black
                if (validFinderPattern) {
                    // Compute the start and end x values of the large center black square
                    var endX_1 = x - scans[3] - scans[4];
                    var startX_1 = endX_1 - scans[2];
                    var line = { startX: startX_1, endX: endX_1, y: y };
                    // Is there a quad directly above the current spot? If so, extend it with the new line. Otherwise, create a new quad with
                    // that line as the starting point.
                    var matchingQuads = activeFinderPatternQuads.filter(function (q) {
                        return (startX_1 >= q.bottom.startX && startX_1 <= q.bottom.endX) ||
                            (endX_1 >= q.bottom.startX && startX_1 <= q.bottom.endX) ||
                            (startX_1 <= q.bottom.startX && endX_1 >= q.bottom.endX && ((scans[2] / (q.bottom.endX - q.bottom.startX)) < MAX_QUAD_RATIO &&
                                (scans[2] / (q.bottom.endX - q.bottom.startX)) > MIN_QUAD_RATIO));
                    });
                    if (matchingQuads.length > 0) {
                        matchingQuads[0].bottom = line;
                    }
                    else {
                        activeFinderPatternQuads.push({ top: line, bottom: line });
                    }
                }
                if (validAlignmentPattern) {
                    // Compute the start and end x values of the center black square
                    var endX_2 = x - scans[4];
                    var startX_2 = endX_2 - scans[3];
                    var line = { startX: startX_2, y: y, endX: endX_2 };
                    // Is there a quad directly above the current spot? If so, extend it with the new line. Otherwise, create a new quad with
                    // that line as the starting point.
                    var matchingQuads = activeAlignmentPatternQuads.filter(function (q) {
                        return (startX_2 >= q.bottom.startX && startX_2 <= q.bottom.endX) ||
                            (endX_2 >= q.bottom.startX && startX_2 <= q.bottom.endX) ||
                            (startX_2 <= q.bottom.startX && endX_2 >= q.bottom.endX && ((scans[2] / (q.bottom.endX - q.bottom.startX)) < MAX_QUAD_RATIO &&
                                (scans[2] / (q.bottom.endX - q.bottom.startX)) > MIN_QUAD_RATIO));
                    });
                    if (matchingQuads.length > 0) {
                        matchingQuads[0].bottom = line;
                    }
                    else {
                        activeAlignmentPatternQuads.push({ top: line, bottom: line });
                    }
                }
            }
        };
        for (var x = -1; x <= matrix.width; x++) {
            _loop_2(x);
        }
        finderPatternQuads.push.apply(finderPatternQuads, activeFinderPatternQuads.filter(function (q) { return q.bottom.y !== y && q.bottom.y - q.top.y >= 2; }));
        activeFinderPatternQuads = activeFinderPatternQuads.filter(function (q) { return q.bottom.y === y; });
        alignmentPatternQuads.push.apply(alignmentPatternQuads, activeAlignmentPatternQuads.filter(function (q) { return q.bottom.y !== y; }));
        activeAlignmentPatternQuads = activeAlignmentPatternQuads.filter(function (q) { return q.bottom.y === y; });
    };
    for (var y = 0; y <= matrix.height; y++) {
        _loop_1(y);
    }
    finderPatternQuads.push.apply(finderPatternQuads, activeFinderPatternQuads.filter(function (q) { return q.bottom.y - q.top.y >= 2; }));
    alignmentPatternQuads.push.apply(alignmentPatternQuads, activeAlignmentPatternQuads);
    var finderPatternGroups = finderPatternQuads
        .filter(function (q) { return q.bottom.y - q.top.y >= 2; }) // All quads must be at least 2px tall since the center square is larger than a block
        .map(function (q) {
        var x = (q.top.startX + q.top.endX + q.bottom.startX + q.bottom.endX) / 4;
        var y = (q.top.y + q.bottom.y + 1) / 2;
        if (!matrix.get(Math.round(x), Math.round(y))) {
            return;
        }
        var lengths = [q.top.endX - q.top.startX, q.bottom.endX - q.bottom.startX, q.bottom.y - q.top.y + 1];
        var size = sum(lengths) / lengths.length;
        var score = scorePattern({ x: Math.round(x), y: Math.round(y) }, [1, 1, 3, 1, 1], matrix);
        return { score: score, x: x, y: y, size: size };
    })
        .filter(function (q) { return !!q; }) // Filter out any rejected quads from above
        .sort(function (a, b) { return a.score - b.score; })
        // Now take the top finder pattern options and try to find 2 other options with a similar size.
        .map(function (point, i, finderPatterns) {
        if (i > MAX_FINDERPATTERNS_TO_SEARCH) {
            return null;
        }
        var otherPoints = finderPatterns
            .filter(function (p, ii) { return i !== ii; })
            .map(function (p) { return ({ x: p.x, y: p.y, score: p.score + (Math.pow((p.size - point.size), 2)) / point.size, size: p.size }); })
            .sort(function (a, b) { return a.score - b.score; });
        if (otherPoints.length < 2) {
            return null;
        }
        var score = point.score + otherPoints[0].score + otherPoints[1].score;
        return { points: [point].concat(otherPoints.slice(0, 2)), score: score };
    })
        .filter(function (q) { return !!q; }) // Filter out any rejected finder patterns from above
        .sort(function (a, b) { return a.score - b.score; });
    if (finderPatternGroups.length === 0) {
        return null;
    }
    var _a = reorderFinderPatterns(finderPatternGroups[0].points[0], finderPatternGroups[0].points[1], finderPatternGroups[0].points[2]), topRight = _a.topRight, topLeft = _a.topLeft, bottomLeft = _a.bottomLeft;
    var alignment = findAlignmentPattern(matrix, alignmentPatternQuads, topRight, topLeft, bottomLeft);
    var result = [];
    if (alignment) {
        result.push({
            alignmentPattern: { x: alignment.alignmentPattern.x, y: alignment.alignmentPattern.y },
            bottomLeft: { x: bottomLeft.x, y: bottomLeft.y },
            dimension: alignment.dimension,
            topLeft: { x: topLeft.x, y: topLeft.y },
            topRight: { x: topRight.x, y: topRight.y },
        });
    }
    // We normally use the center of the quads as the location of the tracking points, which is optimal for most cases and will account
    // for a skew in the image. However, In some cases, a slight skew might not be real and instead be caused by image compression
    // errors and/or low resolution. For those cases, we'd be better off centering the point exactly in the middle of the black area. We
    // compute and return the location data for the naively centered points as it is little additional work and allows for multiple
    // attempts at decoding harder images.
    var midTopRight = recenterLocation(matrix, topRight);
    var midTopLeft = recenterLocation(matrix, topLeft);
    var midBottomLeft = recenterLocation(matrix, bottomLeft);
    var centeredAlignment = findAlignmentPattern(matrix, alignmentPatternQuads, midTopRight, midTopLeft, midBottomLeft);
    if (centeredAlignment) {
        result.push({
            alignmentPattern: { x: centeredAlignment.alignmentPattern.x, y: centeredAlignment.alignmentPattern.y },
            bottomLeft: { x: midBottomLeft.x, y: midBottomLeft.y },
            topLeft: { x: midTopLeft.x, y: midTopLeft.y },
            topRight: { x: midTopRight.x, y: midTopRight.y },
            dimension: centeredAlignment.dimension,
        });
    }
    if (result.length === 0) {
        return null;
    }
    return result;
}
exports.locate = locate;
function findAlignmentPattern(matrix, alignmentPatternQuads, topRight, topLeft, bottomLeft) {
    var _a;
    // Now that we've found the three finder patterns we can determine the blockSize and the size of the QR code.
    // We'll use these to help find the alignment pattern but also later when we do the extraction.
    var dimension;
    var moduleSize;
    try {
        (_a = computeDimension(topLeft, topRight, bottomLeft, matrix), dimension = _a.dimension, moduleSize = _a.moduleSize);
    }
    catch (e) {
        return null;
    }
    // Now find the alignment pattern
    var bottomRightFinderPattern = {
        x: topRight.x - topLeft.x + bottomLeft.x,
        y: topRight.y - topLeft.y + bottomLeft.y,
    };
    var modulesBetweenFinderPatterns = ((distance(topLeft, bottomLeft) + distance(topLeft, topRight)) / 2 / moduleSize);
    var correctionToTopLeft = 1 - (3 / modulesBetweenFinderPatterns);
    var expectedAlignmentPattern = {
        x: topLeft.x + correctionToTopLeft * (bottomRightFinderPattern.x - topLeft.x),
        y: topLeft.y + correctionToTopLeft * (bottomRightFinderPattern.y - topLeft.y),
    };
    var alignmentPatterns = alignmentPatternQuads
        .map(function (q) {
        var x = (q.top.startX + q.top.endX + q.bottom.startX + q.bottom.endX) / 4;
        var y = (q.top.y + q.bottom.y + 1) / 2;
        if (!matrix.get(Math.floor(x), Math.floor(y))) {
            return;
        }
        var lengths = [q.top.endX - q.top.startX, q.bottom.endX - q.bottom.startX, (q.bottom.y - q.top.y + 1)];
        var size = sum(lengths) / lengths.length;
        var sizeScore = scorePattern({ x: Math.floor(x), y: Math.floor(y) }, [1, 1, 1], matrix);
        var score = sizeScore + distance({ x: x, y: y }, expectedAlignmentPattern);
        return { x: x, y: y, score: score };
    })
        .filter(function (v) { return !!v; })
        .sort(function (a, b) { return a.score - b.score; });
    // If there are less than 15 modules between finder patterns it's a version 1 QR code and as such has no alignmemnt pattern
    // so we can only use our best guess.
    var alignmentPattern = modulesBetweenFinderPatterns >= 15 && alignmentPatterns.length ? alignmentPatterns[0] : expectedAlignmentPattern;
    return { alignmentPattern: alignmentPattern, dimension: dimension };
}


/***/ })
/******/ ])["default"];
});
FBX_JSQR_END; }

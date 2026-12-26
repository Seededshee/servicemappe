/* ====================== Backup-Ablage (ab Version 7) ======================
   Das automatische Backup der App: «sicherung/d/<Zeit>.php» ist ein Stand aller Daten, «sicherung/f/<Prüfsumme>.php» je ein Foto
   oder eine Datei. Fotos liegen nur einmal da, auch wenn viele Stände sie brauchen. Alles ist mit dem Schlüssel des Teams
   verschlüsselt; der Server kann nichts davon lesen. Vor jeder Datei steht eine PHP-Sperre, über das Web gibt es sie also nicht.
   Behalten werden die $SICH_NEUSTE neusten Stände, dazu der erste aus jeder der letzten $SICH_WOCHEN Wochen und jedem der letzten $SICH_MONATE Monate.
   Zurückholen ohne Gerät: Das neue Gerät bekommt das Schloss («sich-schloss»), öffnet es mit dem Wiederherstellungscode und
   weist sich mit einem daraus berechneten Lesecode aus (X-Sicherung). Der Server kennt davon nur den Fingerabdruck.
   Löschen geht über die Schnittstelle nicht, und Vorhandenes wird nie überschrieben: Auch wer ein Gerät des Teams in die Hand
   bekommt, kann die älteren Stände nicht vernichten. Alles löschen: den Ordner «sicherung» beim Hoster löschen. */
$SICH_NEUSTE = 8;
$SICH_WOCHEN = 6;
$SICH_MONATE = 12;
$SICH_TEIL = 8 * 1048576;          /* höchstens so viel pro Anfrage */
$SICH_ANTWORT = 6 * 1048576;       /* so viele Fotos auf einmal zurück */

function siOrdner($neu = true) { global $ORDNER_APP; $d = $ORDNER_APP . '/sicherung'; if ($neu || is_dir($d)) ordnerAnlegen($d, ['d', 'f', 't']); return $d; }
function siVoll() { fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.'); }
function siIdD($x) { return is_string($x) && preg_match('/^\d{14}-[0-9a-f]{4,12}$/', $x) ? $x : ''; }
function siIdF($x) { return is_string($x) && preg_match('/^[A-Za-z0-9_-]{22}$/', $x) ? $x : ''; }
function siStand($d) { $j = jsonLesen($d . '/stand.json'); $L = []; foreach (isset($j['L']) && is_array($j['L']) ? $j['L'] : [] as $e) if (is_array($e) && isset($e['id']) && file_exists($d . '/d/' . $e['id'] . '.php')) $L[] = $e; $j['L'] = $L; return $j; }
/* Inhalt ohne Wächterzeile */
function siGroesse($f) { global $WAECHTER; clearstatcache(true, $f); $g = @filesize($f); return $g === false ? -1 : $g - strlen($WAECHTER); }
function siFotos($d) { $o = []; foreach (@scandir($d . '/f') ?: [] as $f) if (substr($f, -4) === '.php' && siIdF(substr($f, 0, -4)) !== '') $o[] = substr($f, 0, -4); return $o; }

/* welche Stände bleiben */
function siBehalten($L) {
  global $SICH_NEUSTE, $SICH_WOCHEN, $SICH_MONATE; usort($L, function ($x, $y) { return $y['am'] - $x['am']; });
  $gut = []; $da = [];
  foreach ($L as $i => $e) if ($i < $SICH_NEUSTE) $gut[$e['id']] = 1;
  foreach (array_reverse($L) as $e) { $t = (int)$e['am'];
    foreach ([[gmdate('o\WW', $t), $SICH_WOCHEN * 7], [gmdate('Ym', $t), ($SICH_MONATE + 1) * 31]] as $k) if ($t >= time() - $k[1] * 86400 && !isset($da[$k[0]])) { $da[$k[0]] = 1; $gut[$e['id']] = 1; } }
  return $gut;
}
/* Fotos, die kein Stand mehr braucht, nach einer Woche löschen; dazu liegengebliebene Teile */
function siPutzen($d, $L) {
  $da = []; $grenze = time() - 7 * 86400;
  foreach ($L as $e) { $j = jsonLesen($d . '/d/' . $e['id'] . '.json'); if (!isset($j['f']) || !is_array($j['f'])) return; foreach ($j['f'] as $h) $da[(string)$h] = 1; }   /* eine Liste fehlt: lieber nichts löschen */
  foreach (siFotos($d) as $h) { $f = $d . '/f/' . $h . '.php'; if (!isset($da[$h]) && @filemtime($f) < $grenze) @unlink($f); }
  foreach (glob($d . '/t/*', GLOB_ONLYDIR) ?: [] as $t) if (@filemtime($t) < time() - 86400) { foreach (glob($t . '/*') ?: [] as $f) @unlink($f); @rmdir($t); }
  foreach (glob($d . '/d/*.php') ?: [] as $f) { $id = basename($f, '.php'); $k = false; foreach ($L as $e) if ($e['id'] === $id) $k = true; if (!$k && @filemtime($f) < time() - 86400) { @unlink($f); @unlink($d . '/d/' . $id . '.json'); } }
}
/* mehrere Fotos in einer Anfrage oder Antwort: je 22 Zeichen Prüfsumme, 4 Bytes Länge, Inhalt */
function siAuspacken($roh) {
  $o = []; $i = 0; $n = strlen($roh);
  while ($i < $n) {
    if ($i + 26 > $n) return null; $h = substr($roh, $i, 22); $l = unpack('N', substr($roh, $i + 22, 4)); $l = (int)$l[1];
    if (siIdF($h) === '' || $l < 30 || $i + 26 + $l > $n) return null; $o[$h] = substr($roh, $i + 26, $l); $i += 26 + $l;
  }
  return $o;
}

/* ---------- lesen: mit Zugangscode oder mit Lesecode ---------- */
function siLesen($a) {
  global $SICH_ANTWORT, $SICH_TEIL, $WAECHTER; $d = siOrdner(); $w = strlen($WAECHTER);
  if ($a === 'sich-stand') {
    $st = siStand($d); $L = $st['L']; usort($L, function ($x, $y) { return $y['am'] - $x['am']; });
    $out = []; foreach ($L as $e) $out[] = ['id' => $e['id'], 'am' => (int)$e['am'], 'groesse' => siGroesse($d . '/d/' . $e['id'] . '.php'), 'dev' => isset($e['dev']) ? $e['dev'] : '', 'n' => isset($e['n']) ? (int)$e['n'] : 0, 'fotos' => isset($e['fotos']) ? (int)$e['fotos'] : 0];
    $F = siFotos($d); $fb = 0; foreach ($F as $h) $fb += max(0, siGroesse($d . '/f/' . $h . '.php'));
    antwort(['ok' => true, 'staende' => $out, 'fotos' => isset($_GET['fotos']) ? $F : count($F), 'fotoBytes' => $fb, 'schloss' => !empty($st['lh']), 'frei' => platzFrei($d), 'zeit' => time()]);
  }
  if ($a === 'sich-get') {   /* ein Stand oder ein Foto, stückweise ab «ab» */
    $art = isset($_GET['art']) && $_GET['art'] === 'f' ? 'f' : 'd'; $id = $art === 'f' ? siIdF(isset($_GET['id']) ? $_GET['id'] : '') : siIdD(isset($_GET['id']) ? $_GET['id'] : '');
    $f = $d . '/' . $art . '/' . $id . '.php'; if ($id === '' || !file_exists($f)) fehlerAntwort('fehlt', 404);
    $g = siGroesse($f); $ab = isset($_GET['ab']) ? max(0, (int)$_GET['ab']) : 0; $n = max(0, min($SICH_TEIL, $g - $ab));
    header('Content-Type: application/octet-stream'); header('X-Groesse: ' . $g); header('Access-Control-Expose-Headers: X-Groesse'); header('Content-Length: ' . $n);
    if ($n) { $z = fopen($f, 'rb'); fseek($z, $w + $ab); while ($n > 0 && ($t = fread($z, min(262144, $n))) !== false && $t !== '') { echo $t; $n -= strlen($t); } fclose($z); }
    exit;
  }
  if ($a === 'sich-holen' && $_SERVER['REQUEST_METHOD'] === 'POST') {   /* viele Fotos auf einmal: so viele, wie Platz haben */
    $j = jsonBody(262144); $out = ''; $n = 0;
    foreach (isset($j['h']) && is_array($j['h']) ? array_slice($j['h'], 0, 400) : [] as $h) {
      $h = siIdF($h); $f = $d . '/f/' . $h . '.php'; if ($h === '' || !file_exists($f)) continue; $g = siGroesse($f); if ($g < 30) continue;
      if ($n && strlen($out) + $g > $SICH_ANTWORT) break; if (!$n && $g > $SICH_TEIL) continue;   /* sehr grosse holt die App einzeln */
      $t = substr((string)file_get_contents($f), $w); $out .= $h . pack('N', strlen($t)) . $t; $n++;
    }
    header('Content-Type: application/octet-stream'); header('Content-Length: ' . strlen($out)); echo $out; exit;
  }
}
/* öffentlich, aber nur mit dem Lesecode: Er lässt sich nur aus dem geöffneten Schloss berechnen */
function sicherungOhneGeraet($a) {
  $d = siOrdner(false); $st = siStand($d); $lh = isset($st['lh']) ? (string)$st['lh'] : '';
  if ($a === 'sich-schloss') { if ($lh === '' || empty($st['k']) || !count($st['L'])) fehlerAntwort('keins', 404, 'Auf diesem Webspace liegt kein Backup.'); antwort(['ok' => true, 'k' => $st['k'], 'art' => isset($st['art']) ? $st['art'] : 'code']); }
  if ($lh === '' || !hash_equals($lh, hash('sha256', (string)$_SERVER['HTTP_X_SICHERUNG']))) { usleep(400000); fehlerAntwort('zugang', 403, 'Kein Zugang.'); }
  siLesen($a); fehlerAntwort('anfrage', 400);
}

/* ---------- schreiben: nur mit Zugangscode ---------- */
function sicherungAnfrage($a, $gerat) {
  global $ORDNER_APP, $SICH_TEIL, $WAECHTER; $post = $_SERVER['REQUEST_METHOD'] === 'POST';
  siLesen($a);
  if (!$post) fehlerAntwort('anfrage', 400);
  if ($gerat === '') fehlerAntwort('anfrage', 400);
  $d = siOrdner();
  if ($a === 'sich-fotos') {   /* mehrere Fotos */
    $roh = (string)file_get_contents('php://input'); if ($roh === '' || strlen($roh) > $SICH_TEIL) fehlerAntwort('groesse', 413, 'Zu gross für diesen Webspace.');
    if (isset($_GET['h']) && hash('sha256', $roh) !== strtolower((string)$_GET['h'])) fehlerAntwort('beschaedigt', 409, 'Das Paket kam nicht vollständig an.');
    $L = siAuspacken($roh); if ($L === null) fehlerAntwort('anfrage', 400); $n = 0;
    foreach ($L as $h => $t) { $f = $d . '/f/' . $h . '.php'; if (file_exists($f)) { @touch($f); $n++; continue; } if (!sicherSchreiben($f, $WAECHTER . $t)) siVoll(); $n++; }
    antwort(['ok' => true, 'n' => $n]);
  }
  if ($a === 'sich-put') {   /* ein Stand oder ein grosses Foto, in Teilen */
    $art = isset($_GET['art']) && $_GET['art'] === 'f' ? 'f' : 'd'; $id = $art === 'f' ? siIdF(isset($_GET['id']) ? $_GET['id'] : '') : siIdD(isset($_GET['id']) ? $_GET['id'] : '');
    $i = isset($_GET['i']) ? (int)$_GET['i'] : -1; $n = isset($_GET['n']) ? (int)$_GET['n'] : 0; $h = isset($_GET['h']) ? strtolower((string)$_GET['h']) : '';
    if ($id === '' || $n < 1 || $n > 500 || $i < 0 || $i >= $n || !preg_match('/^[0-9a-f]{64}$/', $h)) fehlerAntwort('anfrage', 400);
    if (file_exists($d . '/' . $art . '/' . $id . '.php')) antwort(['ok' => true, 'fertig' => true, 'schon' => true]);
    $roh = (string)file_get_contents('php://input'); if ($roh === '' || strlen($roh) > $SICH_TEIL) fehlerAntwort('groesse', 413, 'Zu gross für diesen Webspace.');
    $t = $d . '/t/' . $art . $id; if (!is_dir($t)) @mkdir($t, 0700, true);
    if (@file_put_contents($t . '/' . $i . '.part', $roh) !== strlen($roh)) { @unlink($t . '/' . $i . '.part'); siVoll(); }
    for ($k = 0; $k < $n; $k++) if (!file_exists($t . '/' . $k . '.part')) antwort(['ok' => true, 'teil' => $i]);
    $f = $d . '/' . $art . '/' . $id . '.php'; $z = @fopen($f . '.neu', 'wb'); $gut = $z && fwrite($z, $WAECHTER) === strlen($WAECHTER); $c = hash_init('sha256'); $g = 0;
    for ($k = 0; $k < $n && $gut; $k++) { $x = (string)file_get_contents($t . '/' . $k . '.part'); hash_update($c, $x); $g += strlen($x); if (@fwrite($z, $x) !== strlen($x)) $gut = false; }
    if ($z && !fclose($z)) $gut = false;
    if (!$gut || siGroesse($f . '.neu') !== $g) { @unlink($f . '.neu'); siVoll(); }
    foreach (glob($t . '/*') ?: [] as $x) @unlink($x); @rmdir($t);
    if (hash_final($c) !== $h) { @unlink($f . '.neu'); fehlerAntwort('beschaedigt', 409, 'Das Paket kam nicht vollständig an.'); }
    if (!@rename($f . '.neu', $f)) siVoll();
    antwort(['ok' => true, 'fertig' => true, 'groesse' => $g]);
  }
  if ($a === 'sich-fertig') {   /* erst jetzt gilt der Stand: Liste der Fotos, Schloss für den Wiederherstellungscode */
    $j = jsonBody(4 * 1048576); $id = siIdD(isset($j['id']) ? $j['id'] : ''); if ($id === '' || !file_exists($d . '/d/' . $id . '.php')) fehlerAntwort('fehlt', 404);
    $F = []; foreach (isset($j['f']) && is_array($j['f']) ? array_slice($j['f'], 0, 200000) : [] as $h) if (siIdF($h) !== '') $F[] = $h;
    $s = sperren($ORDNER_APP); $st = siStand($d); $fehlt = []; foreach ($F as $h) if (!file_exists($d . '/f/' . $h . '.php')) $fehlt[] = $h;
    if (!jsonSchreiben($d . '/d/' . $id . '.json', ['f' => $F])) { entsperren($s); siVoll(); }
    $L = []; foreach ($st['L'] as $e) if ($e['id'] !== $id) $L[] = $e;
    $L[] = ['id' => $id, 'am' => time(), 'dev' => $gerat, 'n' => isset($j['n']) ? (int)$j['n'] : 0, 'fotos' => count($F) - count($fehlt)];
    $gut = siBehalten($L); $neu = []; $alt = []; foreach ($L as $e) if (isset($gut[$e['id']])) $neu[] = $e; else $alt[] = $e['id'];
    $lh = isset($j['lh']) && is_string($j['lh']) && preg_match('/^[0-9a-f]{64}$/', $j['lh']) ? $j['lh'] : ''; $K = [];
    foreach (isset($j['k']) && is_array($j['k']) ? array_slice($j['k'], 0, 20) : [] as $k) if (is_array($k) && isset($k['s'], $k['n'], $k['w']['iv'], $k['w']['ct']) && strlen(json_encode($k)) < 2000) $K[] = ['s' => (string)$k['s'], 'n' => (int)$k['n'], 'w' => ['iv' => (string)$k['w']['iv'], 'ct' => (string)$k['w']['ct']]];
    $st = ['L' => $neu]; if ($lh !== '' && count($K)) $st += ['lh' => $lh, 'k' => $K, 'art' => 'code'];
    if (!jsonSchreiben($d . '/stand.json', $st)) { entsperren($s); siVoll(); }
    foreach ($alt as $x) { @unlink($d . '/d/' . $x . '.php'); @unlink($d . '/d/' . $x . '.json'); }
    siPutzen($d, $neu); entsperren($s);
    antwort(['ok' => true, 'staende' => count($neu), 'fehlt' => array_slice($fehlt, 0, 5000)]);
  }
  fehlerAntwort('anfrage', 400);
}

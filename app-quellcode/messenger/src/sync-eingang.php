/* ====================== Webseite, Shop und E-Mail-Versand (ab Version 4) ======================
   Eingang: Das Kontaktformular der Webseite verschlüsselt im Browser des Besuchers, Bestellungen aus WooCommerce
   und Shopify verschlüsselt der Server sofort nach der Prüfung der Unterschrift. Beides mit dem öffentlichen
   Schlüssel der Firma (RSA-OAEP und AES-256-GCM). Lesen kann es nur die App; sie holt die Einträge ab und der
   Server löscht sie danach. Nicht abgeholte Einträge löscht er nach $EINGANG_TAGE Tagen.
   Zugangsdaten für Shop und Mailserver liegen hier nur verschlüsselt; den Schlüssel schickt die App bei jeder
   Anfrage mit (X-Schluessel). Wer nur diese Datei und den Datenordner hat, kann sie nicht lesen. */
if (!function_exists('mb_substr')) { function mb_substr($s, $start, $len = null) { $a = preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY); return implode('', array_slice($a ?: [], $start, $len)); } }
$EINGANG_MAX = 2000;              /* so viele Einträge warten höchstens */
$EINGANG_TAGE = 60;               /* nicht abgeholte Einträge werden danach gelöscht */
$FORMULAR_PRO_STUNDE = 10;        /* Formulare pro Stunde und Internet-Anschluss */
$MAIL_PRO_TAG = 400;              /* E-Mails pro Tag über diesen Server */
$MAIL_MAX_MB = 20;                /* eine E-Mail mit allen Anhängen */
$SHOPIFY_API = '2026-10';         /* Version der Shopify-Schnittstelle */

function vbDatei() { global $ORDNER_APP; return $ORDNER_APP . '/verbindungen.php'; }
function vbLesen() {
  $f = vbDatei(); if (!file_exists($f)) return [];
  $t = (string)file_get_contents($f); $p = strpos($t, "\n");
  $j = json_decode($p === false ? '' : substr($t, $p + 1), true); return is_array($j) ? $j : [];
}
function vbSchreiben($d) { global $WAECHTER; $t = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); return is_string($t) && sicherSchreiben(vbDatei(), $WAECHTER . $t); }
/* Ist der Webspace voll, bleiben die bisherigen Konten und Shops stehen, und die App erfährt es */
function vbAendern($fn) {
  global $ORDNER_APP; $s = sperren($ORDNER_APP); $d = $fn(vbLesen()); $gut = vbSchreiben($d); entsperren($s);
  if (!$gut) fehlerAntwort('voll', 507, 'Auf dem Webspace ist kein Platz mehr.');
  return $d;
}
function txt($a, $k, $max = 500) { if (!is_array($a) || !isset($a[$k]) || is_array($a[$k]) || is_object($a[$k])) return ''; return mb_substr(trim(str_replace(["\r", "\0"], '', (string)$a[$k])), 0, $max); }
function jsonBody($max = 1048576) {
  $roh = (string)file_get_contents('php://input');
  if ($roh === '' && isset($_SERVER['CONTENT_LENGTH']) && (int)$_SERVER['CONTENT_LENGTH'] > 0) fehlerAntwort('groesse', 413, 'Zu gross für diesen Webspace (post_max_size ' . ini_get('post_max_size') . ').');
  if (strlen($roh) > $max) fehlerAntwort('groesse', 413, 'Zu gross.');
  $j = json_decode($roh, true); if (!is_array($j)) fehlerAntwort('anfrage', 400, 'Unlesbare Anfrage.'); return $j;
}

/* ---------- Schlüssel der App (für Zugangsdaten) ---------- */
function appSchluessel() {
  $k = isset($_SERVER['HTTP_X_SCHLUESSEL']) ? base64_decode((string)$_SERVER['HTTP_X_SCHLUESSEL'], true) : false;
  if ($k === false || strlen($k) !== 32) fehlerAntwort('schluessel', 400, 'Der Schlüssel der App fehlt.');
  return $k;
}
function geheimZu($text, $k) { $iv = random_bytes(12); $tag = ''; $c = openssl_encrypt($text, 'aes-256-gcm', $k, OPENSSL_RAW_DATA, $iv, $tag); return base64_encode($iv . $tag . $c); }
function geheimAuf($b64, $k) {
  $r = base64_decode((string)$b64, true); if ($r === false || strlen($r) < 28) return null;
  $t = openssl_decrypt(substr($r, 28), 'aes-256-gcm', $k, OPENSSL_RAW_DATA, substr($r, 0, 12), substr($r, 12, 16)); return $t === false ? null : $t;
}
function geheimLesenApp($b64, $k) { if (!$b64) fehlerAntwort('fehlt', 400, 'Noch nicht eingerichtet.'); $t = geheimAuf($b64, $k); if ($t === null) fehlerAntwort('schluessel', 403, 'Der Schlüssel passt nicht: in der App neu einrichten.'); $j = json_decode($t, true); return is_array($j) ? $j : []; }

/* ---------- Umschlag für den Eingang (öffentlicher Schlüssel der Firma) ---------- */
function pubPem($spki) { return "-----BEGIN PUBLIC KEY-----\n" . chunk_split($spki, 64, "\n") . "-----END PUBLIC KEY-----\n"; }
function umschlag($e, $daten) {
  if (empty($e['spki']) || empty($e['kid'])) return null;
  $key = random_bytes(32); $iv = random_bytes(12); $tag = ''; $wk = '';
  $c = openssl_encrypt($daten, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
  if ($c === false || !openssl_public_encrypt($key, $wk, pubPem($e['spki']), OPENSSL_PKCS1_OAEP_PADDING)) return null;
  return ['v' => 1, 'kid' => $e['kid'], 'k' => base64_encode($wk), 'iv' => base64_encode($iv), 'c' => base64_encode($c . $tag)];
}
function istUmschlag($u, $kid) {
  return is_array($u) && isset($u['v'], $u['kid'], $u['k'], $u['iv'], $u['c']) && $u['v'] === 1 && $u['kid'] === $kid
    && is_string($u['k']) && strlen($u['k']) <= 2048 && is_string($u['iv']) && strlen($u['iv']) <= 32 && is_string($u['c']) && strlen($u['c']) <= 98304;
}

/* ---------- Eingang: ablegen, aufräumen ---------- */
function egOrdner() { global $ORDNER_APP; $d = $ORDNER_APP . '/eingang'; if (!is_dir($d . '/e')) @mkdir($d . '/e', 0700, true); return $d; }
function egAufraeumen() {
  global $EINGANG_TAGE; $d = egOrdner(); $m = $d . '/aufgeraeumt'; if (file_exists($m) && filemtime($m) > time() - 3600) return; @touch($m);
  $grenze = time() - $EINGANG_TAGE * 86400;
  foreach (glob($d . '/e/*.json') ?: [] as $f) if (filemtime($f) < $grenze) @unlink($f);
}
function egAblegen($art, $u, $einmal = '', $pruefen = null) {
  global $EINGANG_MAX, $ORDNER_APP; $d = egOrdner(); egAufraeumen();
  $s = sperren($ORDNER_APP);
  if (count(glob($d . '/e/*.json') ?: []) >= $EINGANG_MAX) { entsperren($s); return 'voll'; }
  $g = []; $h = '';
  if ($einmal !== '') {   /* Bestellungen kommen manchmal doppelt: nur einmal annehmen */
    $g = jsonLesen($d . '/gesehen.json'); $h = hash('sha256', $einmal);
    if (isset($g[$h])) { entsperren($s); return 'doppelt'; }
  }
  $id = date('YmdHis') . '-' . bin2hex(random_bytes(6));
  /* Zuerst speichern, dann als gesehen merken: Ist der Webspace voll, meldet der Server es, und der Shop oder der Besucher versucht es nochmals */
  if (!jsonSchreiben($d . '/e/' . $id . '.json', ['id' => $id, 'art' => $art, 'am' => time(), 'u' => $u])) { entsperren($s); return 'voll'; }
  if ($pruefen) { $f = $pruefen($id, $d); if ($f !== '') { @unlink($d . '/e/' . $id . '.json'); entsperren($s); return $f; } }   /* z. B. Termin noch frei? (unter derselben Sperre) */
  if ($h !== '') { $g[$h] = time(); if (count($g) > 3000) { asort($g); $g = array_slice($g, -2000, null, true); } jsonSchreiben($d . '/gesehen.json', $g); }
  entsperren($s); return $id;
}

/* ---------- Online-Termine (ab Version 6) ----------
   Die App veröffentlicht die freien Zeitfenster (Schlüssel «JJJJ-MM-TTTHH:MM» in der Ortszeit der Firma, Zeitstempel, freie Plätze).
   Eine Terminanfrage hält ihr Fenster, bis die App sie kennt und erledigt hat; so kann es nicht zweimal angefragt werden.
   Der Termin gilt erst, wenn die Firma ihn bestätigt. Gespeichert wird nur die Uhrzeit, kein Name. */
function tmDaten() { $vb = vbLesen(); return isset($vb['termine']) && is_array($vb['termine']) ? $vb['termine'] : []; }
function tmHalte($d, $jetzt) {
  $h = jsonLesen($d . '/halte.json'); $neu = [];
  foreach ($h as $sid => $x) {
    if (!is_array($x) || !isset($x['ts'], $x['bis'])) continue;
    if ((int)$x['bis'] < $jetzt) continue;                                        /* Termin vorbei */
    if (!empty($x['los']) && (int)$x['los'] < $jetzt - 1800) continue;           /* von der App erledigt: nach 30 Minuten frei */
    if (isset($x['am']) && (int)$x['am'] < $jetzt - 120 * 86400) continue;
    $neu[(string)$sid] = $x;
  }
  return $neu;
}
function tmFreie($t, $halte, $jetzt) {
  $out = []; if (empty($t['aktiv'])) return $out;
  $vor = max(0, (int)(isset($t['vorlauf']) ? $t['vorlauf'] : 24)) * 3600; $dauer = max(5, (int)(isset($t['dauer']) ? $t['dauer'] : 60)) * 60;
  foreach (isset($t['slots']) && is_array($t['slots']) ? $t['slots'] : [] as $z) {
    if (!is_array($z) || count($z) < 3) continue; $k = (string)$z[0]; $ts = (int)$z[1]; $frei = (int)$z[2];
    if ($ts <= $jetzt + $vor) continue;
    foreach ($halte as $x) if ((int)$x['ts'] < $ts + $dauer && (int)$x['bis'] > $ts) $frei--;
    if ($frei > 0) $out[$k] = $ts;
  }
  return $out;
}
function tmOeffentlich($jetzt) {   /* für das Formular: nur freie Zeitfenster, ohne Namen */
  $t = tmDaten(); if (empty($t['aktiv'])) return null;
  $fr = tmFreie($t, tmHalte(egOrdner(), $jetzt), $jetzt);
  return ['dauer' => (int)$t['dauer'], 'hinweis' => txt($t, 'hinweis', 400), 'slots' => array_keys($fr)];
}
function ipZaehlen($max) {   /* je Stunde und Internet-Anschluss; gespeichert wird nur ein Fingerabdruck, der täglich wechselt */
  global $ORDNER_APP; $d = egOrdner(); $f = $d . '/ips.json'; $h = hash('sha256', date('Ymd') . '|' . (isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : ''));
  $stunde = (int)floor(time() / 3600); $s = sperren($ORDNER_APP); $ips = jsonLesen($f);
  foreach ($ips as $k => $v) if (!is_array($v) || $v[0] < $stunde - 24) unset($ips[$k]);
  $e = isset($ips[$h]) && $ips[$h][0] === $stunde ? $ips[$h] : [$stunde, 0];
  if ($e[1] >= $max) { entsperren($s); return false; }
  $e[1]++; $ips[$h] = $e; jsonSchreiben($f, $ips); entsperren($s); return true;
}
function herkunftOk($e) {
  $erlaubt = isset($e['origins']) && is_array($e['origins']) ? $e['origins'] : []; if (!count($erlaubt)) return true;
  $o = isset($_SERVER['HTTP_ORIGIN']) ? (string)$_SERVER['HTTP_ORIGIN'] : ''; $host = strtolower((string)parse_url($o, PHP_URL_HOST));
  if ($host === '') return false;
  $eigen = strtolower(preg_replace('/:\d+$/', '', isset($_SERVER['HTTP_HOST']) ? (string)$_SERVER['HTTP_HOST'] : ''));
  if ($host === $eigen) return true;
  $host = preg_replace('/^www\./', '', $host);   /* «firma.ch» und «www.firma.ch» gelten gleich */
  foreach ($erlaubt as $d) { $d = preg_replace('/^www\./', '', strtolower(trim((string)$d))); if ($d !== '' && ($host === $d || substr($host, -strlen($d) - 1) === '.' . $d)) return true; }
  return false;
}

/* ---------- Bestellungen auf das Nötige kürzen (vor dem Verschlüsseln) ---------- */
function wooBestellung($o) {
  $adr = function ($x) { return ['vorname' => txt($x, 'first_name'), 'nachname' => txt($x, 'last_name'), 'firma' => txt($x, 'company'), 'strasse' => trim(txt($x, 'address_1') . ' ' . txt($x, 'address_2')), 'plz' => txt($x, 'postcode', 20), 'ort' => txt($x, 'city'), 'land' => txt($x, 'country', 4), 'email' => txt($x, 'email'), 'telefon' => txt($x, 'phone', 60)]; };
  $pos = [];
  foreach (isset($o['line_items']) && is_array($o['line_items']) ? $o['line_items'] : [] as $p) {
    if (!is_array($p)) continue; $m = max(1, (float)(isset($p['quantity']) ? $p['quantity'] : 1)); $t = (float)(isset($p['total']) ? $p['total'] : 0) + (float)(isset($p['total_tax']) ? $p['total_tax'] : 0);
    $pos[] = ['name' => txt($p, 'name'), 'sku' => txt($p, 'sku', 100), 'menge' => $m, 'preis' => round($t / $m, 2), 'total' => round($t, 2)];
  }
  foreach (isset($o['shipping_lines']) && is_array($o['shipping_lines']) ? $o['shipping_lines'] : [] as $p) {
    if (!is_array($p)) continue; $t = (float)(isset($p['total']) ? $p['total'] : 0) + (float)(isset($p['total_tax']) ? $p['total_tax'] : 0);
    if ($t > 0) $pos[] = ['name' => txt($p, 'method_title') ?: 'Versand', 'sku' => '', 'menge' => 1, 'preis' => round($t, 2), 'total' => round($t, 2), 'versand' => true];
  }
  $st = txt($o, 'status', 40); $gmt = txt($o, 'date_created_gmt', 40);
  return ['id' => (string)(isset($o['id']) ? $o['id'] : ''), 'nr' => txt($o, 'number', 40) ?: (string)(isset($o['id']) ? $o['id'] : ''), 'am' => $gmt !== '' ? $gmt . 'Z' : txt($o, 'date_created', 40),
    'status' => $st, 'bezahlt' => txt($o, 'date_paid', 40) !== '' || in_array($st, ['processing', 'completed'], true), 'waehrung' => txt($o, 'currency', 8),
    'total' => round((float)(isset($o['total']) ? $o['total'] : 0), 2), 'steuer' => round((float)(isset($o['total_tax']) ? $o['total_tax'] : 0), 2), 'inklSteuer' => true,
    'zahlart' => txt($o, 'payment_method_title', 120), 'notiz' => txt($o, 'customer_note', 4000), 'kunde' => $adr(isset($o['billing']) ? $o['billing'] : []), 'liefer' => $adr(isset($o['shipping']) ? $o['shipping'] : []), 'pos' => $pos];
}
function shopifyBestellung($o) {
  $adr = function ($x) { return ['vorname' => txt($x, 'first_name'), 'nachname' => txt($x, 'last_name'), 'firma' => txt($x, 'company'), 'strasse' => trim(txt($x, 'address1') . ' ' . txt($x, 'address2')), 'plz' => txt($x, 'zip', 20), 'ort' => txt($x, 'city'), 'land' => txt($x, 'country_code', 4), 'email' => '', 'telefon' => txt($x, 'phone', 60)]; };
  $c = isset($o['customer']) && is_array($o['customer']) ? $o['customer'] : [];
  $b = isset($o['billing_address']) && is_array($o['billing_address']) ? $o['billing_address'] : []; $l = isset($o['shipping_address']) && is_array($o['shipping_address']) ? $o['shipping_address'] : [];
  $k = $adr(count($b) ? $b : $l); $k['email'] = txt($o, 'email') ?: txt($c, 'email');
  if ($k['telefon'] === '') $k['telefon'] = txt($o, 'phone', 60) ?: txt($c, 'phone', 60);
  if ($k['vorname'] === '' && $k['nachname'] === '') { $k['vorname'] = txt($c, 'first_name'); $k['nachname'] = txt($c, 'last_name'); }
  $pos = [];
  foreach (isset($o['line_items']) && is_array($o['line_items']) ? $o['line_items'] : [] as $p) {
    if (!is_array($p)) continue; $m = max(1, (float)(isset($p['quantity']) ? $p['quantity'] : 1)); $pr = (float)(isset($p['price']) ? $p['price'] : 0);
    $n = txt($p, 'title'); $v = txt($p, 'variant_title'); if ($v !== '' && $v !== 'Default Title') $n .= ' – ' . $v;
    $pos[] = ['name' => $n, 'sku' => txt($p, 'sku', 100), 'menge' => $m, 'preis' => round($pr, 2), 'total' => round($pr * $m, 2)];
  }
  foreach (isset($o['shipping_lines']) && is_array($o['shipping_lines']) ? $o['shipping_lines'] : [] as $p) {
    if (!is_array($p)) continue; $t = (float)(isset($p['price']) ? $p['price'] : 0);
    if ($t > 0) $pos[] = ['name' => txt($p, 'title') ?: 'Versand', 'sku' => '', 'menge' => 1, 'preis' => round($t, 2), 'total' => round($t, 2), 'versand' => true];
  }
  $fs = txt($o, 'financial_status', 40); $gw = isset($o['payment_gateway_names']) && is_array($o['payment_gateway_names']) ? implode(', ', array_map('strval', array_slice($o['payment_gateway_names'], 0, 5))) : '';
  return ['id' => (string)(isset($o['id']) ? $o['id'] : ''), 'nr' => txt($o, 'name', 40) ?: (string)(isset($o['order_number']) ? $o['order_number'] : ''), 'am' => txt($o, 'created_at', 40),
    'status' => $fs, 'bezahlt' => $fs === 'paid', 'waehrung' => txt($o, 'currency', 8), 'total' => round((float)(isset($o['total_price']) ? $o['total_price'] : 0), 2),
    'steuer' => round((float)(isset($o['total_tax']) ? $o['total_tax'] : 0), 2), 'inklSteuer' => !empty($o['taxes_included']), 'zahlart' => mb_substr($gw, 0, 120), 'notiz' => txt($o, 'note', 4000),
    'kunde' => $k, 'liefer' => $adr($l), 'pos' => $pos, 'test' => !empty($o['test'])];
}

/* ---------- öffentlich: Formular und Webhooks der Shops ---------- */
function eingangOeffentlich($a) {
  global $FORMULAR_PRO_STUNDE;
  $vb = vbLesen(); $e = isset($vb['eingang']) && is_array($vb['eingang']) ? $vb['eingang'] : [];
  $aktiv = !empty($e['aktiv']) && !empty($e['spki']);
  if ($a === 'formular-js') { header('Content-Type: text/javascript; charset=utf-8'); header('Cache-Control: max-age=300'); echo formular_js(); exit; }
  if ($a === 'formular-seite') {
    $f = isset($e['form']) && is_array($e['form']) ? $e['form'] : []; $l = isset($_GET['l']) ? preg_replace('/[^a-z]/', '', substr((string)$_GET['l'], 0, 2)) : '';
    $t = htmlspecialchars(txt($f, 'firma', 120) ?: 'Kontakt', ENT_QUOTES, 'UTF-8');
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="' . ($l ?: 'de') . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' . $t . '</title>'
      . '<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f8f8;color:#16323a}main{max-width:640px;margin:0 auto;padding:28px 18px 56px}h1{font-size:1.45rem;margin:0 0 16px}</style></head>'
      . '<body><main><h1>' . $t . '</h1><div id="davidsapp-formular"' . ($l ? ' data-sprache="' . $l . '"' : '') . '></div></main><script src="' . htmlspecialchars(basename(__FILE__), ENT_QUOTES, 'UTF-8') . '?a=formular-js"></script></body></html>';
    exit;
  }
  if ($a === 'formular' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    if (!$aktiv) antwort(['ok' => true, 'aktiv' => false]);
    $tm = tmOeffentlich(time());
    antwort(['ok' => true, 'aktiv' => true, 'kid' => $e['kid'], 'spki' => $e['spki'], 'form' => isset($e['form']) && is_array($e['form']) ? $e['form'] : (object)[]] + ($tm ? ['termine' => $tm] : []));
  }
  if ($a === 'formular') {
    if (!$aktiv) fehlerAntwort('aus', 403, 'Das Formular ist ausgeschaltet.');
    if (!herkunftOk($e)) fehlerAntwort('herkunft', 403, 'Diese Webseite darf das Formular nicht senden.');
    $roh = (string)file_get_contents('php://input'); if (strlen($roh) > 131072) fehlerAntwort('groesse', 413, 'Zu gross.');
    $j = json_decode($roh, true); if (!is_array($j) || !isset($j['u'])) fehlerAntwort('anfrage', 400);
    if (!istUmschlag($j['u'], $e['kid'])) fehlerAntwort('schluessel', 409, 'Das Formular ist veraltet: Seite neu laden.');
    if ((isset($j['hp']) && $j['hp'] !== '') || (isset($j['t']) && (int)$j['t'] < 2500)) antwort(['ok' => true]);   /* Roboter: still verwerfen */
    $slot = isset($j['slot']) && is_string($j['slot']) ? $j['slot'] : '';
    if ($slot !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/', $slot)) fehlerAntwort('anfrage', 400);
    if (!ipZaehlen($FORMULAR_PRO_STUNDE)) fehlerAntwort('zuviel', 429, 'Zu viele Anfragen. Bitte später nochmals.');
    $pruefen = null;
    if ($slot !== '') {
      $t = tmDaten(); if (empty($t['aktiv'])) fehlerAntwort('vergeben', 409, 'Online-Termine sind zurzeit nicht möglich.');
      $pruefen = function ($id, $d) use ($t, $slot) {
        $jetzt = time(); $h = tmHalte($d, $jetzt); $fr = tmFreie($t, $h, $jetzt);
        if (!isset($fr[$slot])) return 'vergeben';
        $h[$id] = ['k' => $slot, 'ts' => $fr[$slot], 'bis' => $fr[$slot] + max(5, (int)$t['dauer']) * 60, 'am' => $jetzt];
        return jsonSchreiben($d . '/halte.json', $h, JSON_FORCE_OBJECT) ? '' : 'voll';
      };
    }
    $id = egAblegen('formular', $j['u'], '', $pruefen); if ($id === 'voll') fehlerAntwort('voll', 507, 'Der Eingang ist voll.');
    if ($id === 'vergeben') fehlerAntwort('vergeben', 409, 'Dieser Termin ist inzwischen vergeben.');
    antwort(['ok' => true] + ($slot !== '' ? ['slot' => $slot] : []));
  }
  if ($a === 'shop') {   /* Webhooks: «?a=shop&s=woo» bzw. «?a=shop&s=shopify» */
    $typ = isset($_GET['s']) ? (string)$_GET['s'] : '';
    $shop = isset($vb['shops'][$typ]) && is_array($vb['shops'][$typ]) ? $vb['shops'][$typ] : null;
    $roh = (string)file_get_contents('php://input'); if (strlen($roh) > 4 * 1048576) fehlerAntwort('groesse', 413);
    if ($typ === 'woo' && preg_match('/^webhook_id=\d+$/', trim($roh))) antwort(['ok' => true]);   /* Test beim Anlegen des Webhooks */
    if (!$shop || empty($shop['secret'])) fehlerAntwort('aus', 403, 'Dieser Shop ist in David’s APP nicht verbunden.');
    if (!$aktiv) fehlerAntwort('eingang', 503, 'Der Eingang ist nicht eingerichtet.');
    $sig = $typ === 'woo' ? (isset($_SERVER['HTTP_X_WC_WEBHOOK_SIGNATURE']) ? (string)$_SERVER['HTTP_X_WC_WEBHOOK_SIGNATURE'] : '') : (isset($_SERVER['HTTP_X_SHOPIFY_HMAC_SHA256']) ? (string)$_SERVER['HTTP_X_SHOPIFY_HMAC_SHA256'] : '');
    if ($sig === '' || !hash_equals(base64_encode(hash_hmac('sha256', $roh, (string)$shop['secret'], true)), $sig)) { usleep(300000); fehlerAntwort('unterschrift', 401, 'Unterschrift passt nicht.'); }
    $thema = $typ === 'woo' ? (isset($_SERVER['HTTP_X_WC_WEBHOOK_TOPIC']) ? (string)$_SERVER['HTTP_X_WC_WEBHOOK_TOPIC'] : '') : (isset($_SERVER['HTTP_X_SHOPIFY_TOPIC']) ? (string)$_SERVER['HTTP_X_SHOPIFY_TOPIC'] : '');
    if (!in_array($thema, ['order.created', 'orders/create'], true)) antwort(['ok' => true, 'ignoriert' => $thema]);
    $o = json_decode($roh, true); if (!is_array($o)) fehlerAntwort('anfrage', 400);
    $d = $typ === 'woo' ? wooBestellung($o) : shopifyBestellung($o);
    $d['art'] = 'bestellung'; $d['shop'] = $typ; $d['quelle'] = txt($shop, 'url', 200); $d['erhalten'] = time();
    $u = umschlag($e, json_encode($d, JSON_UNESCAPED_UNICODE)); if (!$u) fehlerAntwort('schluessel', 500, 'Verschlüsseln ging nicht.');
    $id = egAblegen('bestellung', $u, $typ . ':' . $d['id']); if ($id === 'voll') fehlerAntwort('voll', 507, 'Der Eingang ist voll.');
    antwort(['ok' => true]);
  }
}

/* ---------- Webadressen abrufen (Shop-Schnittstellen) ---------- */
function http($methode, $url, $kopf = [], $body = null, $auth = null) {
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $methode, CURLOPT_HTTPHEADER => $kopf, CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_HEADER => true, CURLOPT_USERAGENT => 'Davids-APP-sync']);
    if ($body !== null) curl_setopt($c, CURLOPT_POSTFIELDS, $body);
    if ($auth !== null) { curl_setopt($c, CURLOPT_USERPWD, $auth); curl_setopt($c, CURLOPT_HTTPAUTH, CURLAUTH_BASIC); }
    $r = curl_exec($c); $code = (int)curl_getinfo($c, CURLINFO_HTTP_CODE); $hl = (int)curl_getinfo($c, CURLINFO_HEADER_SIZE); $err = curl_error($c); curl_close($c);
    if ($r === false) return ['code' => 0, 'kopf' => '', 'body' => '', 'fehler' => $err];
    return ['code' => $code, 'kopf' => substr($r, 0, $hl), 'body' => (string)substr($r, $hl), 'fehler' => ''];
  }
  if ($auth !== null) $kopf[] = 'Authorization: Basic ' . base64_encode($auth);
  $ctx = stream_context_create(['http' => ['method' => $methode, 'header' => implode("\r\n", array_merge($kopf, ['User-Agent: Davids-APP-sync'])), 'content' => $body === null ? '' : $body, 'timeout' => 25, 'ignore_errors' => true, 'follow_location' => 0]]);
  $r = @file_get_contents($url, false, $ctx); $h = isset($http_response_header) ? $http_response_header : [];
  $code = 0; if (count($h) && preg_match('#^HTTP/\S+\s+(\d+)#', $h[0], $m)) $code = (int)$m[1];
  return ['code' => $code, 'kopf' => implode("\r\n", $h), 'body' => $r === false ? '' : $r, 'fehler' => $r === false ? 'keine Verbindung' : ''];
}
function httpFehler($r, $was) {
  if ($r['code'] === 0) return $was . ': keine Verbindung' . ($r['fehler'] ? ' (' . $r['fehler'] . ')' : '');
  $j = json_decode($r['body'], true); $m = '';
  if (is_array($j)) { if (isset($j['message'])) $m = (string)$j['message']; elseif (isset($j['errors'])) $m = is_string($j['errors']) ? $j['errors'] : json_encode($j['errors'], JSON_UNESCAPED_UNICODE); }
  return $was . ': Antwort ' . $r['code'] . ($m !== '' ? ' (' . mb_substr($m, 0, 200) . ')' : '');
}
function wooBasis($shop) { return rtrim((string)$shop['url'], '/') . '/wp-json/wc/v3/'; }
function wooAnfrage($shop, $api, $methode, $pfad, $daten = null) {
  $auth = $api['key'] . ':' . $api['secret']; $kopf = ['Accept: application/json']; if ($daten !== null) $kopf[] = 'Content-Type: application/json';
  $r = http($methode, wooBasis($shop) . $pfad, $kopf, $daten === null ? null : json_encode($daten), $auth);
  if ($r['code'] === 401) {   /* manche Webspaces geben die Anmeldung nicht weiter: dann über die Adresse (nur https) */
    $u = wooBasis($shop) . $pfad; $u .= (strpos($u, '?') === false ? '?' : '&') . 'consumer_key=' . rawurlencode($api['key']) . '&consumer_secret=' . rawurlencode($api['secret']);
    if (stripos($u, 'https://') === 0) $r = http($methode, $u, $kopf, $daten === null ? null : json_encode($daten));
  }
  return $r;
}
function shopifyDomain($u) { $d = strtolower(preg_replace('#^https?://#i', '', trim((string)$u))); $d = preg_replace('#/.*$#', '', $d); if ($d !== '' && strpos($d, '.') === false) $d .= '.myshopify.com'; return $d; }
function shopifyToken($shop, $api, $k) {
  if (!empty($api['token'])) return $api['token'];
  if (!empty($shop['tokenGeheim'])) { $t = json_decode((string)geheimAuf($shop['tokenGeheim'], $k), true); if (is_array($t) && isset($t['t'], $t['bis']) && $t['bis'] > time() + 300) return $t['t']; }
  $r = http('POST', 'https://' . shopifyDomain($shop['url']) . '/admin/oauth/access_token', ['Content-Type: application/x-www-form-urlencoded', 'Accept: application/json'],
    http_build_query(['grant_type' => 'client_credentials', 'client_id' => (string)$api['clientId'], 'client_secret' => (string)$api['clientSecret']]));
  $j = json_decode($r['body'], true);
  if ($r['code'] !== 200 || !is_array($j) || empty($j['access_token'])) fehlerAntwort('shop', 502, httpFehler($r, 'Shopify-Anmeldung'));
  $bis = time() + (isset($j['expires_in']) ? (int)$j['expires_in'] : 86000); $geheim = geheimZu(json_encode(['t' => $j['access_token'], 'bis' => $bis]), $k);
  vbAendern(function ($d) use ($geheim) { if (isset($d['shops']['shopify'])) $d['shops']['shopify']['tokenGeheim'] = $geheim; return $d; });
  return $j['access_token'];
}
function shopifyGql($shop, $api, $k, $query, $vars = []) {
  global $SHOPIFY_API;
  $r = http('POST', 'https://' . shopifyDomain($shop['url']) . '/admin/api/' . $SHOPIFY_API . '/graphql.json', ['Content-Type: application/json', 'Accept: application/json', 'X-Shopify-Access-Token: ' . shopifyToken($shop, $api, $k)],
    json_encode(['query' => $query, 'variables' => count($vars) ? $vars : new stdClass()]));
  $j = json_decode($r['body'], true);
  if ($r['code'] !== 200 || !is_array($j)) fehlerAntwort('shop', 502, httpFehler($r, 'Shopify'));
  if (!empty($j['errors'])) fehlerAntwort('shop', 502, 'Shopify: ' . mb_substr(is_string($j['errors']) ? $j['errors'] : json_encode($j['errors'], JSON_UNESCAPED_UNICODE), 0, 300));
  return isset($j['data']) ? $j['data'] : [];
}

/* ---------- E-Mail: Nachricht bauen und senden ---------- */
function kopfWort($t) {
  $t = str_replace(["\r", "\n"], ' ', (string)$t);
  if (!preg_match('/[^\x20-\x7e]/', $t)) return $t;
  $out = []; $teil = '';
  foreach (preg_split('//u', $t, -1, PREG_SPLIT_NO_EMPTY) as $z) { if (strlen($teil . $z) > 42) { $out[] = '=?UTF-8?B?' . base64_encode($teil) . '?='; $teil = ''; } $teil .= $z; }
  if ($teil !== '') $out[] = '=?UTF-8?B?' . base64_encode($teil) . '?=';
  return implode("\r\n ", $out);
}
function adressKopf($name, $mail) {
  $name = trim(str_replace(["\r", "\n", '"'], ' ', (string)$name)); if ($name === '') return $mail;
  if (preg_match('/[^\x20-\x7e]/', $name)) return kopfWort($name) . ' <' . $mail . '>';
  return (preg_match('/[()<>@,;:\\\\.\[\]]/', $name) ? '"' . $name . '"' : $name) . ' <' . $mail . '>';
}
function mailListe($v) {
  $out = []; foreach (is_array($v) ? $v : preg_split('/[,;]\s*/', (string)$v) as $x) { $x = trim((string)$x); if ($x === '') continue; if (!filter_var($x, FILTER_VALIDATE_EMAIL)) fehlerAntwort('adresse', 400, 'Ungültige Adresse: ' . mb_substr($x, 0, 80)); $out[] = $x; }
  return array_values(array_unique($out));
}
function mailBauen($cfg, $m, &$empfaenger) {
  $an = mailListe(isset($m['an']) ? $m['an'] : []); $cc = mailListe(isset($m['cc']) ? $m['cc'] : []); $bcc = mailListe(isset($m['bcc']) ? $m['bcc'] : []);
  $empfaenger = array_values(array_unique(array_merge($an, $cc, $bcc))); if (!count($empfaenger)) fehlerAntwort('adresse', 400, 'Kein Empfänger.');
  if (count($empfaenger) > 60) fehlerAntwort('adresse', 400, 'Höchstens 60 Empfänger pro E-Mail.');
  $von = (string)$cfg['absender']; $dom = substr(strrchr($von, '@'), 1) ?: 'localhost';
  $antwort = isset($m['antwort']) && filter_var((string)$m['antwort'], FILTER_VALIDATE_EMAIL) ? (string)$m['antwort'] : '';
  $grenze = 'da-' . bin2hex(random_bytes(12));
  $k = ['Date: ' . date('r'), 'From: ' . adressKopf(isset($m['name']) && $m['name'] !== '' ? $m['name'] : (isset($cfg['name']) ? $cfg['name'] : ''), $von)];
  if (count($an)) $k[] = 'To: ' . implode(', ', $an); elseif (!count($cc)) $k[] = 'To: undisclosed-recipients:;';
  if (count($cc)) $k[] = 'Cc: ' . implode(', ', $cc);
  if ($antwort !== '' && strtolower($antwort) !== strtolower($von)) $k[] = 'Reply-To: ' . $antwort;
  $k[] = 'Subject: ' . kopfWort(mb_substr((string)(isset($m['betreff']) ? $m['betreff'] : ''), 0, 400));
  if (isset($m['bezug']) && preg_match('/^<[^<>\s]{3,250}>$/', (string)$m['bezug'])) $k[] = 'In-Reply-To: ' . $m['bezug'];   /* Antwort: im Verlauf des Empfängers einordnen */
  $rv = isset($m['referenzen']) ? (is_array($m['referenzen']) ? implode(' ', array_map(function ($x) { return is_scalar($x) ? (string)$x : ''; }, $m['referenzen'])) : (string)$m['referenzen']) : '';
  if ($rv !== '' && preg_match_all('/<[^<>\s]{3,250}>/', $rv, $rf)) $k[] = 'References: ' . implode(' ', array_slice($rf[0], -12));
  $GLOBALS['MAIL_LETZTE_ID'] = '<' . bin2hex(random_bytes(16)) . '@' . $dom . '>'; $k[] = 'Message-ID: ' . $GLOBALS['MAIL_LETZTE_ID']; $k[] = 'MIME-Version: 1.0'; $k[] = 'X-Mailer: Davids APP';
  $text = str_replace(["\r\n", "\r"], "\n", (string)(isset($m['text']) ? $m['text'] : '')); $text = str_replace("\n", "\r\n", $text);
  $textTeil = "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n" . quoted_printable_encode($text);
  $anh = isset($m['anhaenge']) && is_array($m['anhaenge']) ? $m['anhaenge'] : [];
  if (!count($anh)) return implode("\r\n", $k) . "\r\n" . $textTeil . "\r\n";
  $b = "Content-Type: multipart/mixed; boundary=\"$grenze\"\r\n\r\nThis is a multi-part message in MIME format.\r\n\r\n--$grenze\r\n" . $textTeil . "\r\n";
  foreach (array_slice($anh, 0, 20) as $a) {
    if (!is_array($a) || !isset($a['name'], $a['b64'])) continue; $daten = base64_decode((string)$a['b64'], true); if ($daten === false) continue;
    $n = str_replace(["\r", "\n", '"', '/', '\\'], '_', mb_substr((string)$a['name'], 0, 120)); $typ = preg_match('#^[a-z0-9.+-]+/[a-z0-9.+-]+$#i', (string)(isset($a['typ']) ? $a['typ'] : '')) ? $a['typ'] : 'application/octet-stream';
    $ascii = !preg_match('/[^\x20-\x7e]/', $n);   /* Umlaute: Name nach RFC 2047, Dateiname nach RFC 2231 (wie Thunderbird) */
    $b .= "--$grenze\r\nContent-Type: $typ; name=\"" . ($ascii ? $n : '=?UTF-8?B?' . base64_encode($n) . '?=') . "\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; "
      . ($ascii ? "filename=\"$n\"" : "filename*=UTF-8''" . rawurlencode($n)) . "\r\n\r\n" . chunk_split(base64_encode($daten), 76, "\r\n");
  }
  return implode("\r\n", $k) . "\r\n" . $b . "--$grenze--\r\n";
}
function smtpGeduld($s) { stream_set_timeout($s, 300); mehrZeit(400); }   /* nach der Übergabe prüft der Mailserver die Nachricht, das kann Minuten dauern (RFC 5321: bis 10) */
function smtpLesen($s) { $t = ''; while (($z = fgets($s, 4096)) !== false) { $t .= $z; if (strlen($z) < 4 || $z[3] !== '-') break; } return $t; }
function smtpRede($s, $befehl, $ok, $zeige = null) {
  if ($befehl !== null) fwrite($s, $befehl . "\r\n");
  $r = smtpLesen($s); $code = (int)substr($r, 0, 3);
  if (!in_array($code, (array)$ok, true)) throw new Exception(($zeige !== null ? $zeige : ($befehl !== null ? strtok($befehl, ' ') : 'Start')) . ': ' . (trim($r) !== '' ? mb_substr(trim(preg_replace('/\s+/', ' ', $r)), 0, 300) : 'keine Antwort'));
  return $r;
}
/* Bleibt die letzte Antwort aus, ist offen, ob die Nachricht angekommen ist: anders melden als «nicht gesendet» */
function smtpUebergabe($s) {
  smtpGeduld($s); $r = smtpLesen($s); if (trim($r) === '') throw new Exception('UNKLAR');
  if ((int)substr($r, 0, 3) !== 250) throw new Exception('Übergabe: ' . mb_substr(trim(preg_replace('/\s+/', ' ', $r)), 0, 300));
}
function versandFehler($x, $text) {
  if ($x->getMessage() === 'UNKLAR') fehlerAntwort('unklar', 504, 'Der Mailserver hat die E-Mail angenommen, den Empfang aber nicht bestätigt. Vielleicht ist sie angekommen: Bitte zuerst nachfragen, bevor du sie nochmals sendest.');
  fehlerAntwort('versand', 502, $text);
}
function smtpSenden($cfg, $pass, $empfaenger, $nachricht) {
  $host = (string)$cfg['host']; $port = (int)$cfg['port']; $sich = (string)$cfg['sicherheit'];
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
  $s = @stream_socket_client(($sich === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $en, $es, 20, STREAM_CLIENT_CONNECT, $ctx);
  if (!$s) throw new Exception('Keine Verbindung zu ' . $host . ':' . $port . ($es ? ' (' . $es . ')' : ''));
  stream_set_timeout($s, 40);
  try {
    smtpRede($s, null, 220); $ich = preg_replace('/[^A-Za-z0-9.-]/', '', isset($_SERVER['SERVER_NAME']) ? (string)$_SERVER['SERVER_NAME'] : '') ?: 'localhost';
    $ehlo = smtpRede($s, 'EHLO ' . $ich, 250);
    if ($sich === 'starttls') {
      smtpRede($s, 'STARTTLS', 220);
      $m = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT') ? STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT : 0);
      if (!@stream_socket_enable_crypto($s, true, $m)) throw new Exception('Verschlüsselung (STARTTLS) ging nicht');
      $ehlo = smtpRede($s, 'EHLO ' . $ich, 250);
    }
    if ((string)$cfg['benutzer'] !== '') {
      if (preg_match('/^250[ -]AUTH[ =].*\bPLAIN\b/mi', $ehlo)) smtpRede($s, 'AUTH PLAIN ' . base64_encode("\0" . $cfg['benutzer'] . "\0" . $pass), 235, 'Anmeldung');
      else { smtpRede($s, 'AUTH LOGIN', 334, 'Anmeldung'); smtpRede($s, base64_encode((string)$cfg['benutzer']), 334, 'Anmeldung'); smtpRede($s, base64_encode($pass), 235, 'Anmeldung'); }
    }
    smtpRede($s, 'MAIL FROM:<' . $cfg['absender'] . '>', 250, 'Absender');
    foreach ($empfaenger as $e) smtpRede($s, 'RCPT TO:<' . $e . '>', [250, 251], 'Empfänger ' . $e);
    smtpRede($s, 'DATA', 354);
    $daten = preg_replace('/^\./m', '..', $nachricht) . "\r\n.\r\n";
    for ($i = 0, $n = strlen($daten); $i < $n; $i += $w) { $w = fwrite($s, substr($daten, $i, 65536)); if ($w === false || $w === 0) throw new Exception('Senden abgebrochen'); }
    smtpUebergabe($s);
    try { smtpRede($s, 'QUIT', [221, 250]); } catch (Exception $x) {}
  } finally { fclose($s); }
}
function mailZaehlen($n) {
  global $MAIL_PRO_TAG, $ORDNER_APP; $f = $ORDNER_APP . '/mail-zaehler.json'; $tag = date('Ymd'); $s = sperren($ORDNER_APP); $z = jsonLesen($f);
  if (!isset($z['tag']) || $z['tag'] !== $tag) $z = ['tag' => $tag, 'n' => 0];
  if ($z['n'] + $n > $MAIL_PRO_TAG) { entsperren($s); fehlerAntwort('zuviel', 429, 'Heute wurden schon ' . $z['n'] . ' E-Mails über diesen Server gesendet (höchstens ' . $MAIL_PRO_TAG . ').'); }
  $z['n'] += $n; jsonSchreiben($f, $z); entsperren($s);
}
function mailVersenden($vb, $k, $m) {
  global $MAIL_MAX_MB;
  if (empty($vb['mail']['aktiv'])) fehlerAntwort('aus', 403, 'Der Versand über den Server ist nicht eingerichtet.');
  $cfg = $vb['mail']; $geheim = $cfg['art'] === 'smtp' ? geheimLesenApp(isset($cfg['geheim']) ? $cfg['geheim'] : '', $k) : [];
  $empf = []; $nachricht = mailBauen($cfg, $m, $empf);
  if (strlen($nachricht) > $MAIL_MAX_MB * 1048576) fehlerAntwort('groesse', 413, 'Die E-Mail ist zu gross (höchstens ' . $MAIL_MAX_MB . ' MB).');
  mailZaehlen(1);
  try {
    if ($cfg['art'] === 'smtp') smtpSenden($cfg, isset($geheim['pass']) ? (string)$geheim['pass'] : '', $empf, $nachricht);
    else {
      $p = strpos($nachricht, "\r\n\r\n"); $kopf = substr($nachricht, 0, $p); $body = substr($nachricht, $p + 4);
      $to = ''; $subj = ''; $rest = [];
      foreach (preg_split('/\r\n(?![ \t])/', $kopf) as $z) { $z1 = preg_replace('/\r\n[ \t]+/', ' ', $z); if (stripos($z1, 'To: ') === 0) $to = substr($z1, 4); elseif (stripos($z1, 'Subject: ') === 0) $subj = substr($z1, 9); else $rest[] = $z; }
      $bcc = mailListe(isset($m['bcc']) ? $m['bcc'] : []); if (count($bcc)) $rest[] = 'Bcc: ' . implode(', ', $bcc);
      if (!@mail($to, $subj, $body, implode("\r\n", $rest), '-f' . $cfg['absender'])) throw new Exception('Der Webspace hat die E-Mail nicht angenommen (PHP mail)');
    }
  } catch (Exception $x) { versandFehler($x, $x->getMessage()); }
  return count($empf);
}

/* ---------- mit Zugangscode: Einrichten, Abholen, Shop, Versand ---------- */
function verbindungenAnfrage($a, $gerat) {
  global $ORDNER_APP, $EINGANG_TAGE, $MAIL_MAX_MB, $SHOPIFY_API;
  $post = $_SERVER['REQUEST_METHOD'] === 'POST';
  if ($a === 'verbindungen') {
    $vb = vbLesen(); $e = isset($vb['eingang']) ? $vb['eingang'] : []; $d = egOrdner(); $shops = [];
    foreach (isset($vb['shops']) && is_array($vb['shops']) ? $vb['shops'] : [] as $t => $s) $shops[$t] = ['url' => txt($s, 'url', 200), 'webhook' => !empty($s['secret']), 'api' => !empty($s['api']), 'ort' => txt($s, 'ortName', 120), 'am' => isset($s['am']) ? $s['am'] : 0];
    $m = isset($vb['mail']) ? $vb['mail'] : [];
    $tm = tmDaten(); $jetzt = time(); $hl = tmHalte($d, $jetzt);
    antwort(['ok' => true, 'sync' => 7, 'termine' => ['aktiv' => !empty($tm['aktiv']), 'am' => isset($tm['am']) ? (int)$tm['am'] : 0, 'frei' => count(tmFreie($tm, $hl, $jetzt)), 'halte' => count($hl)], 'konten' => array_values(array_map('ktOeffentlich', ktAlle())), 'eingang' => ['aktiv' => !empty($e['aktiv']), 'kid' => txt($e, 'kid', 40), 'wartet' => count(glob($d . '/e/*.json') ?: []), 'tage' => $EINGANG_TAGE],
      'shops' => (object)$shops, 'mail' => ['aktiv' => !empty($m['aktiv']), 'art' => txt($m, 'art', 10), 'host' => txt($m, 'host', 200), 'absender' => txt($m, 'absender', 200)],
      'maxPost' => (string)ini_get('post_max_size'), 'maxMail' => $MAIL_MAX_MB, 'curl' => function_exists('curl_init'), 'shopifyApi' => $SHOPIFY_API, 'php' => PHP_VERSION]);
  }
  if ($a === 'eingang-setup' && $post) {
    $j = jsonBody(65536); $spki = isset($j['spki']) ? preg_replace('/[^A-Za-z0-9+\/=]/', '', (string)$j['spki']) : ''; $kid = isset($j['kid']) ? preg_replace('/[^0-9a-f]/', '', (string)$j['kid']) : '';
    if (strlen($spki) < 200 || strlen($kid) !== 16) fehlerAntwort('anfrage', 400);
    if (!@openssl_pkey_get_public(pubPem($spki))) fehlerAntwort('anfrage', 400, 'Der Schlüssel ist ungültig.');
    $origins = []; foreach (isset($j['origins']) && is_array($j['origins']) ? array_slice($j['origins'], 0, 20) : [] as $o) { $o = strtolower(preg_replace('#^https?://|/.*$#i', '', trim((string)$o))); if (preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $o)) $origins[] = $o; }
    $form = []; $f = isset($j['form']) && is_array($j['form']) ? $j['form'] : [];
    foreach (['titel' => 120, 'text' => 600, 'dank' => 400, 'firma' => 120, 'datenschutz' => 300, 'farbe' => 9] as $k => $max) $form[$k] = txt($f, $k, $max);
    if (!preg_match('/^#[0-9a-f]{3,8}$/i', $form['farbe'])) $form['farbe'] = '';
    if ($form['datenschutz'] !== '' && !preg_match('#^https://#i', $form['datenschutz'])) $form['datenschutz'] = '';
    $form['felder'] = []; foreach (['firma', 'adresse', 'termin'] as $k) $form['felder'][$k] = !empty($f['felder'][$k]);
    vbAendern(function ($d) use ($spki, $kid, $origins, $form, $j) { $d['eingang'] = ['aktiv' => !empty($j['aktiv']), 'spki' => $spki, 'kid' => $kid, 'origins' => $origins, 'form' => $form, 'am' => time()]; return $d; });
    antwort(['ok' => true]);
  }
  if ($a === 'termine-setup' && $post) {   /* freie Zeitfenster veröffentlichen; erledigte Anfragen geben ihr Fenster frei */
    $j = jsonBody(524288); $slots = [];
    foreach (isset($j['slots']) && is_array($j['slots']) ? array_slice($j['slots'], 0, 2000) : [] as $z) {
      if (!is_array($z) || count($z) < 3) continue; $k = (string)$z[0]; if (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/', $k)) continue;
      $slots[] = [$k, (int)$z[1], max(0, min(99, (int)$z[2]))];
    }
    $t = ['aktiv' => !empty($j['aktiv']), 'dauer' => max(5, min(600, (int)(isset($j['dauer']) ? $j['dauer'] : 60))), 'vorlauf' => max(0, min(2160, (int)(isset($j['vorlauf']) ? $j['vorlauf'] : 24))),
      'hinweis' => txt($j, 'hinweis', 400), 'slots' => $slots, 'am' => time()];
    if (empty($j['aktiv'])) $t['slots'] = [];
    vbAendern(function ($d) use ($t) { $d['termine'] = $t; return $d; });
    $fertig = isset($j['fertig']) && is_array($j['fertig']) ? array_map('strval', array_slice($j['fertig'], 0, 5000)) : [];
    $d = egOrdner(); $s = sperren($ORDNER_APP); $jetzt = time(); $h = tmHalte($d, $jetzt);
    foreach ($fertig as $sid) if (isset($h[$sid]) && empty($h[$sid]['los'])) $h[$sid]['los'] = $jetzt;
    jsonSchreiben($d . '/halte.json', $h, JSON_FORCE_OBJECT); entsperren($s);
    antwort(['ok' => true, 'aktiv' => $t['aktiv'], 'frei' => count(tmFreie($t, $h, $jetzt)), 'halte' => count($h)]);
  }
  if ($a === 'eingang-nimm' && $post) {   /* bis zu 25 Einträge für dieses Gerät reservieren (10 Minuten) und ausliefern */
    $j0 = jsonBody(65536); $kids = isset($j0['kids']) && is_array($j0['kids']) ? array_map('strval', array_slice($j0['kids'], 0, 10)) : null;   /* nur, was das Gerät lesen kann */
    $d = egOrdner(); egAufraeumen(); $s = sperren($ORDNER_APP); $res = jsonLesen($d . '/reserviert.json'); $jetzt = time(); $out = []; $groesse = 0; $fremd = 0;
    foreach ($res as $id => $r) if (!is_array($r) || $r['bis'] < $jetzt || !file_exists($d . '/e/' . $id . '.json')) unset($res[$id]);
    foreach (glob($d . '/e/*.json') ?: [] as $f) {
      $id = basename($f, '.json'); if (isset($res[$id]) && $res[$id]['dev'] !== $gerat) continue;
      $j = jsonLesen($f); if (!isset($j['u'])) continue;
      if ($kids !== null && !in_array(isset($j['u']['kid']) ? (string)$j['u']['kid'] : '', $kids, true)) { $fremd++; continue; }
      $groesse += filesize($f);
      $out[] = ['id' => $id, 'art' => isset($j['art']) ? $j['art'] : '', 'am' => isset($j['am']) ? $j['am'] : 0, 'u' => $j['u']]; $res[$id] = ['dev' => $gerat, 'bis' => $jetzt + 600];
      if (count($out) >= 25 || $groesse > 3 * 1048576) break;
    }
    jsonSchreiben($d . '/reserviert.json', $res, JSON_FORCE_OBJECT); entsperren($s);
    antwort(['ok' => true, 'eintraege' => $out, 'wartet' => count(glob($d . '/e/*.json') ?: []), 'fremd' => $fremd]);
  }
  if ($a === 'eingang-weg' && $post) {
    $j = jsonBody(65536); $d = egOrdner(); $n = 0;
    foreach (isset($j['ids']) && is_array($j['ids']) ? array_slice($j['ids'], 0, 200) : [] as $id) { $id = preg_replace('/[^0-9a-f-]/', '', (string)$id); if ($id !== '' && @unlink($d . '/e/' . $id . '.json')) $n++; }
    antwort(['ok' => true, 'geloescht' => $n]);
  }
  if ($a === 'shop-setup' && $post) {
    $j = jsonBody(65536); $typ = isset($j['typ']) ? (string)$j['typ'] : ''; if (!in_array($typ, ['woo', 'shopify'], true)) fehlerAntwort('anfrage', 400);
    if (!empty($j['loeschen'])) { vbAendern(function ($d) use ($typ) { unset($d['shops'][$typ]); return $d; }); antwort(['ok' => true]); }
    $url = trim((string)(isset($j['url']) ? $j['url'] : ''));
    if ($typ === 'woo' && !preg_match('#^https://[^\s/]+#i', $url) && !preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?(/|$)#i', $url)) fehlerAntwort('anfrage', 400, 'Die Adresse des Shops muss mit https:// beginnen.');
    if ($typ === 'shopify') { $url = shopifyDomain($url); if (!preg_match('/^[a-z0-9-]+\.myshopify\.com$/', $url)) fehlerAntwort('anfrage', 400, 'Bitte die Shopify-Adresse wie «mein-shop.myshopify.com» eintragen.'); }
    $secret = trim((string)(isset($j['secret']) ? $j['secret'] : ''));
    $api = isset($j['api']) && is_array($j['api']) ? $j['api'] : null; $k = $api ? appSchluessel() : null; $apiGeheim = null;
    if ($api) {
      if ($typ === 'woo') { if (!preg_match('/^ck_[A-Za-z0-9]+$/', (string)$api['key']) || !preg_match('/^cs_[A-Za-z0-9]+$/', (string)$api['secret'])) fehlerAntwort('anfrage', 400, 'Schlüssel beginnen mit ck_ und cs_.'); $api = ['key' => (string)$api['key'], 'secret' => (string)$api['secret']]; }
      else { $api = !empty($api['token']) ? ['token' => trim((string)$api['token'])] : ['clientId' => trim((string)(isset($api['clientId']) ? $api['clientId'] : '')), 'clientSecret' => trim((string)(isset($api['clientSecret']) ? $api['clientSecret'] : ''))];
        if (empty($api['token']) && ($api['clientId'] === '' || $api['clientSecret'] === '')) fehlerAntwort('anfrage', 400, 'Zugang zur Shopify-Schnittstelle fehlt.'); }
      $apiGeheim = geheimZu(json_encode($api), $k);
    }
    $behalten = !empty($j['apiBehalten']);
    vbAendern(function ($d) use ($typ, $url, $secret, $apiGeheim, $behalten) {
      $alt = isset($d['shops'][$typ]) ? $d['shops'][$typ] : [];
      $d['shops'][$typ] = ['url' => $url, 'secret' => $secret !== '' ? $secret : (isset($alt['secret']) ? $alt['secret'] : ''), 'api' => $apiGeheim !== null ? $apiGeheim : ($behalten && isset($alt['api']) ? $alt['api'] : null), 'am' => time()];
      if ($apiGeheim === null && $behalten && isset($alt['tokenGeheim'])) $d['shops'][$typ]['tokenGeheim'] = $alt['tokenGeheim'];
      if ($behalten && isset($alt['ort'])) { $d['shops'][$typ]['ort'] = $alt['ort']; $d['shops'][$typ]['ortName'] = isset($alt['ortName']) ? $alt['ortName'] : ''; }
      return $d; });
    antwort(['ok' => true]);
  }
  if (in_array($a, ['shop-test', 'shop-lesen', 'shop-schreiben'], true) && $post) {
    $j = jsonBody(4 * 1048576); $typ = isset($j['typ']) ? (string)$j['typ'] : ''; $vb = vbLesen(); $shop = isset($vb['shops'][$typ]) ? $vb['shops'][$typ] : null;
    if (!$shop) fehlerAntwort('aus', 404, 'Dieser Shop ist nicht verbunden.'); $k = appSchluessel(); $api = geheimLesenApp(isset($shop['api']) ? $shop['api'] : '', $k);
    if ($typ === 'woo') {
      if ($a === 'shop-test') { $r = wooAnfrage($shop, $api, 'GET', 'products?per_page=1&_fields=id'); if ($r['code'] !== 200) fehlerAntwort('shop', 502, httpFehler($r, 'WooCommerce')); antwort(['ok' => true, 'name' => parse_url($shop['url'], PHP_URL_HOST)]); }
      if ($a === 'shop-lesen') {
        $seite = max(1, (int)(isset($j['weiter']) ? $j['weiter'] : 1)); $out = [];
        $r = wooAnfrage($shop, $api, 'GET', 'products?per_page=20&page=' . $seite . '&orderby=id&order=asc&_fields=id,name,sku,type,manage_stock,stock_quantity');
        if ($r['code'] !== 200) fehlerAntwort('shop', 502, httpFehler($r, 'WooCommerce'));
        $L = json_decode($r['body'], true); if (!is_array($L)) $L = [];
        foreach ($L as $p) {
          if (!is_array($p)) continue;
          if (isset($p['type']) && $p['type'] === 'variable') {
            $rv = wooAnfrage($shop, $api, 'GET', 'products/' . (int)$p['id'] . '/variations?per_page=100&_fields=id,sku,name,manage_stock,stock_quantity,attributes');
            $V = $rv['code'] === 200 ? json_decode($rv['body'], true) : []; if (!is_array($V)) $V = [];
            foreach ($V as $v) { if (!is_array($v)) continue; $zus = []; foreach (isset($v['attributes']) && is_array($v['attributes']) ? $v['attributes'] : [] as $at) if (is_array($at) && isset($at['option'])) $zus[] = (string)$at['option'];
              $out[] = ['sku' => txt($v, 'sku', 100), 'name' => txt($p, 'name', 200) . (count($zus) ? ' – ' . implode(', ', $zus) : ''), 'id' => (int)$v['id'], 'eltern' => (int)$p['id'], 'bestand' => isset($v['stock_quantity']) && $v['stock_quantity'] !== null ? (int)$v['stock_quantity'] : null, 'verwaltet' => !empty($v['manage_stock']) && $v['manage_stock'] !== 'parent']; }
          } else $out[] = ['sku' => txt($p, 'sku', 100), 'name' => txt($p, 'name', 200), 'id' => (int)$p['id'], 'eltern' => 0, 'bestand' => isset($p['stock_quantity']) && $p['stock_quantity'] !== null ? (int)$p['stock_quantity'] : null, 'verwaltet' => !empty($p['manage_stock'])];
        }
        $total = preg_match('/^X-WP-TotalPages:\s*(\d+)/mi', $r['kopf'], $m) ? (int)$m[1] : ($seite + (count($L) >= 20 ? 1 : 0));
        antwort(['ok' => true, 'eintraege' => $out, 'weiter' => $seite < $total ? $seite + 1 : null]);
      }
      $liste = isset($j['liste']) && is_array($j['liste']) ? array_slice($j['liste'], 0, 100) : []; $gruppen = [];
      foreach ($liste as $x) { if (!is_array($x) || !isset($x['id'], $x['menge'])) continue; $gruppen[(int)(isset($x['eltern']) ? $x['eltern'] : 0)][] = ['id' => (int)$x['id'], 'manage_stock' => true, 'stock_quantity' => max(0, (int)$x['menge'])]; }
      $ok = 0; $fehler = [];
      foreach ($gruppen as $el => $upd) {
        $r = wooAnfrage($shop, $api, 'POST', $el ? 'products/' . $el . '/variations/batch' : 'products/batch', ['update' => $upd]);
        $j2 = json_decode($r['body'], true);
        if ($r['code'] !== 200 || !is_array($j2)) { $fehler[] = httpFehler($r, 'WooCommerce'); continue; }
        foreach (isset($j2['update']) && is_array($j2['update']) ? $j2['update'] : [] as $u) { if (isset($u['error'])) $fehler[] = '#' . (isset($u['id']) ? $u['id'] : '?') . ': ' . (is_array($u['error']) && isset($u['error']['message']) ? $u['error']['message'] : 'Fehler'); else $ok++; }
      }
      antwort(['ok' => true, 'gesendet' => $ok, 'fehler' => array_slice($fehler, 0, 20)]);
    }
    /* Shopify: Lager-Standort einmal bestimmen (der erste aktive) */
    if (empty($shop['ort']) || $a === 'shop-test') {
      $d = shopifyGql($shop, $api, $k, '{ shop { name } locations(first: 10) { nodes { id name isActive } } }');
      $ort = null; foreach (isset($d['locations']['nodes']) ? $d['locations']['nodes'] : [] as $l) if (!empty($l['isActive'])) { $ort = $l; break; }
      if (!$ort) fehlerAntwort('shop', 502, 'Shopify: kein aktiver Lagerort gefunden.');
      $shop['ort'] = $ort['id']; $shop['ortName'] = (string)$ort['name']; $nm = isset($d['shop']['name']) ? (string)$d['shop']['name'] : '';
      vbAendern(function ($x) use ($ort) { if (isset($x['shops']['shopify'])) { $x['shops']['shopify']['ort'] = $ort['id']; $x['shops']['shopify']['ortName'] = (string)$ort['name']; } return $x; });
      if ($a === 'shop-test') antwort(['ok' => true, 'name' => $nm, 'ort' => $shop['ortName']]);
    }
    if ($a === 'shop-lesen') {
      $nach = isset($j['weiter']) && is_string($j['weiter']) ? $j['weiter'] : null;
      $d = shopifyGql($shop, $api, $k, 'query($n: Int!, $nach: String, $ort: ID!) { productVariants(first: $n, after: $nach) { pageInfo { hasNextPage endCursor } nodes { sku displayName inventoryItem { id tracked inventoryLevel(locationId: $ort) { quantities(names: ["available"]) { quantity } } } } } }',
        ['n' => 50, 'nach' => $nach, 'ort' => $shop['ort']]);
      $out = []; $pv = isset($d['productVariants']) ? $d['productVariants'] : [];
      foreach (isset($pv['nodes']) ? $pv['nodes'] : [] as $v) { $ii = isset($v['inventoryItem']) ? $v['inventoryItem'] : []; $lv = isset($ii['inventoryLevel']['quantities'][0]['quantity']) ? (int)$ii['inventoryLevel']['quantities'][0]['quantity'] : null;
        $out[] = ['sku' => txt($v, 'sku', 100), 'name' => txt($v, 'displayName', 200), 'id' => isset($ii['id']) ? (string)$ii['id'] : '', 'eltern' => 0, 'bestand' => $lv, 'verwaltet' => !empty($ii['tracked'])]; }
      antwort(['ok' => true, 'eintraege' => $out, 'weiter' => !empty($pv['pageInfo']['hasNextPage']) ? (string)$pv['pageInfo']['endCursor'] : null, 'ort' => isset($shop['ortName']) ? $shop['ortName'] : '']);
    }
    $q = []; foreach (isset($j['liste']) && is_array($j['liste']) ? array_slice($j['liste'], 0, 250) : [] as $x) if (is_array($x) && isset($x['id'], $x['menge']) && strpos((string)$x['id'], 'gid://shopify/InventoryItem/') === 0)
      $q[] = ['inventoryItemId' => (string)$x['id'], 'locationId' => $shop['ort'], 'quantity' => max(0, (int)$x['menge']), 'changeFromQuantity' => null];
    if (!count($q)) antwort(['ok' => true, 'gesendet' => 0, 'fehler' => []]);
    $d = shopifyGql($shop, $api, $k, 'mutation($input: InventorySetQuantitiesInput!, $key: String!) { inventorySetQuantities(input: $input) @idempotent(key: $key) { userErrors { field message } } }',
      ['input' => ['name' => 'available', 'reason' => 'correction', 'referenceDocumentUri' => 'davidsapp://lager/' . date('c'), 'quantities' => $q], 'key' => bin2hex(random_bytes(16))]);
    $fe = isset($d['inventorySetQuantities']['userErrors']) ? $d['inventorySetQuantities']['userErrors'] : [];
    antwort(['ok' => true, 'gesendet' => count($fe) ? 0 : count($q), 'fehler' => array_map(function ($x) { return isset($x['message']) ? (string)$x['message'] : 'Fehler'; }, array_slice($fe, 0, 20))]);
  }
  if ($a === 'mail-setup' && $post) {
    $j = jsonBody(65536);
    if (!empty($j['loeschen'])) { vbAendern(function ($d) { unset($d['mail']); return $d; }); antwort(['ok' => true]); }
    $art = isset($j['art']) && $j['art'] === 'mail' ? 'mail' : 'smtp'; $abs = trim((string)(isset($j['absender']) ? $j['absender'] : ''));
    if (!filter_var($abs, FILTER_VALIDATE_EMAIL) || !preg_match('/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/', $abs)) fehlerAntwort('anfrage', 400, 'Bitte eine gültige Absender-Adresse eintragen.');   /* keine Sonderzeichen: Die Adresse geht als Parameter an mail() */
    $cfg = ['aktiv' => true, 'art' => $art, 'absender' => $abs, 'name' => txt($j, 'name', 120), 'am' => time()];
    if ($art === 'smtp') {
      $cfg['host'] = preg_replace('/[^A-Za-z0-9.-]/', '', (string)(isset($j['host']) ? $j['host'] : '')); $cfg['port'] = max(1, min(65535, (int)(isset($j['port']) ? $j['port'] : 587)));
      $cfg['sicherheit'] = in_array(isset($j['sicherheit']) ? $j['sicherheit'] : '', ['ssl', 'starttls'], true) ? $j['sicherheit'] : 'starttls'; $cfg['benutzer'] = txt($j, 'benutzer', 200);
      if (isset($j['sicherheit']) && $j['sicherheit'] === 'keine' && in_array($cfg['host'], ['localhost', '127.0.0.1'], true)) $cfg['sicherheit'] = 'keine';   /* nur der Mailserver des Webspace selbst */
      if ($cfg['host'] === '') fehlerAntwort('anfrage', 400, 'Bitte den Mailserver eintragen.');
      $pass = isset($j['pass']) ? (string)$j['pass'] : ''; $alt = vbLesen();
      if ($pass === '' && !empty($j['passBehalten']) && isset($alt['mail']['geheim'])) $cfg['geheim'] = $alt['mail']['geheim'];
      else $cfg['geheim'] = geheimZu(json_encode(['pass' => $pass]), appSchluessel());
    }
    vbAendern(function ($d) use ($cfg) { $d['mail'] = $cfg; return $d; });
    antwort(['ok' => true]);
  }
  if ($a === 'mail-senden' && $post) {
    $j = jsonBody(($MAIL_MAX_MB + 8) * 1048576);
    if (!empty($j['konto'])) { $r = ktSenden($j); antwort(['ok' => true, 'empfaenger' => $r['empfaenger'], 'gesendetOrdner' => $r['gesendetOrdner'], 'msgid' => isset($GLOBALS['MAIL_LETZTE_ID']) ? $GLOBALS['MAIL_LETZTE_ID'] : '']); }   /* ab Version 5: geprüftes Konto */
    $vb = vbLesen(); $k = !empty($vb['mail']['art']) && $vb['mail']['art'] === 'smtp' ? appSchluessel() : null;
    $n = mailVersenden($vb, $k, $j); antwort(['ok' => true, 'empfaenger' => $n, 'msgid' => isset($GLOBALS['MAIL_LETZTE_ID']) ? $GLOBALS['MAIL_LETZTE_ID'] : '']);
  }
  fehlerAntwort('anfrage', 400);
}

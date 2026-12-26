/* ====================== E-Mail-Konten (ab Version 5) ======================
   Jedes Konto meldet sich beim Anbieter an: Eingang über IMAP oder POP3, Versand über SMTP. Erst wenn beides
   klappt, gilt die Adresse als geprüft. Passwörter liegen hier nur verschlüsselt
   (Schlüssel der App, X-Schluessel). Der Posteingang wird nur durchgereicht: Der Server speichert keine Nachrichten.
   Gmail und Microsoft sind bewusst nicht eingebunden (eigene Anmeldeverfahren): solche Adressen gehen über die
   Mail-App des Geräts. */
$POST_MAX_MB = 15;                /* eine Nachricht im Posteingang höchstens (grössere: gekürzt) */
$POST_LISTE = 50;                 /* Nachrichten pro Abruf */
$ISPDB = 'https://autoconfig.thunderbird.net/v1.1/';

function ktId($x) { return substr(preg_replace('/[^a-z0-9]/', '', strtolower((string)$x)), 0, 32); }
function ktHost($h) { return substr(preg_replace('/[^A-Za-z0-9.-]/', '', (string)$h), 0, 200); }
function ktLokal($h) { return in_array(strtolower((string)$h), ['localhost', '127.0.0.1'], true); }
function ktServer($x, $standardPort, $proto = null) {
  $x = is_array($x) ? $x : []; $host = ktHost(isset($x['host']) ? $x['host'] : '');
  $sich = isset($x['sich']) && in_array($x['sich'], ['ssl', 'starttls', 'keine'], true) ? $x['sich'] : 'ssl';
  if ($sich === 'keine' && !ktLokal($host)) $sich = 'starttls';   /* unverschlüsselt nur zum eigenen Rechner (Test) */
  $r = ['host' => $host, 'port' => max(1, min(65535, (int)(isset($x['port']) ? $x['port'] : $standardPort))), 'sich' => $sich];
  if ($proto !== null) $r['proto'] = isset($x['proto']) && $x['proto'] === 'pop3' ? 'pop3' : 'imap';
  return $r;
}
function ktCfg($j) {
  $adr = trim((string)(isset($j['adresse']) ? $j['adresse'] : ''));
  if (!filter_var($adr, FILTER_VALIDATE_EMAIL)) fehlerAntwort('anfrage', 400, 'Bitte eine gültige E-Mail-Adresse eintragen.');
  $ein = ktServer(isset($j['ein']) ? $j['ein'] : [], 993, true); $aus = ktServer(isset($j['aus']) ? $j['aus'] : [], 465);
  if ($ein['host'] === '' || $aus['host'] === '') fehlerAntwort('anfrage', 400, 'Bitte die Server für Eingang und Versand eintragen.');
  $ben = txt($j, 'benutzer', 200); if ($ben === '') $ben = $adr;
  return ['adresse' => $adr, 'name' => txt($j, 'name', 120), 'ein' => $ein, 'aus' => $aus, 'benutzer' => $ben,
    'auth' => 'pass'];
}
function ktOeffentlich($k) {
  return ['id' => $k['id'], 'adresse' => $k['adresse'], 'name' => isset($k['name']) ? $k['name'] : '', 'ein' => $k['ein'], 'aus' => $k['aus'],
    'benutzer' => $k['benutzer'], 'auth' => $k['auth'], 'geprueft' => isset($k['geprueft']) ? (int)$k['geprueft'] : 0,
    'fehler' => isset($k['fehler']) ? (string)$k['fehler'] : '', 'am' => isset($k['am']) ? (int)$k['am'] : 0];
}
function ktAlle() { $vb = vbLesen(); return isset($vb['konten']) && is_array($vb['konten']) ? $vb['konten'] : []; }
function ktLaden($id, $key) {
  $alle = ktAlle(); if ($id === '' || !isset($alle[$id])) fehlerAntwort('konto', 404, 'Dieses E-Mail-Konto ist auf dem Server nicht eingerichtet: in der App neu prüfen.');
  $k = $alle[$id]; $g = geheimLesenApp(isset($k['geheim']) ? $k['geheim'] : '', $key); return [$k, $g];
}
function ktGeheimSichern($id, &$g, $key) {   /* nach einer Token-Erneuerung */
  if (empty($g['_neu'])) return; unset($g['_neu']); $neu = geheimZu(json_encode($g), $key);
  vbAendern(function ($d) use ($id, $neu) { if (isset($d['konten'][$id])) $d['konten'][$id]['geheim'] = $neu; return $d; });
}

/* ---------- Verbindung ---------- */
function ktVerbinden($host, $port, $sich, $was) {
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
  $s = @stream_socket_client(($sich === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . (int)$port, $en, $es, 15, STREAM_CLIENT_CONNECT, $ctx);
  if (!$s) throw new Exception($was . ': keine Verbindung zu ' . $host . ':' . $port . ($es ? ' (' . trim($es) . ')' : ''));
  stream_set_timeout($s, 30); return $s;
}
function ktTls($s, $was) {
  $m = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT') ? STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT : 0);
  if (!@stream_socket_enable_crypto($s, true, $m)) throw new Exception($was . ': Verschlüsselung (STARTTLS) ging nicht');
}
function ktKurz($t) { return mb_substr(trim(preg_replace('/\s+/', ' ', (string)$t)), 0, 240); }

/* IMAP-Daten lesen: Liste, Text in Anführungszeichen, Literal {n}, NIL, Atom (mit […] am Stück) */
function ktParse($s, &$i) {
  $n = strlen($s);
  while ($i < $n && strpos(" \r\n", $s[$i]) !== false) $i++;
  if ($i >= $n) return null;
  $c = $s[$i];
  if ($c === '(') {
    $i++; $l = [];
    while (true) {
      while ($i < $n && strpos(" \r\n", $s[$i]) !== false) $i++;
      if ($i >= $n) return $l;
      if ($s[$i] === ')') { $i++; return $l; }
      $l[] = ktParse($s, $i);
    }
  }
  if ($c === '"') { $i++; $t = ''; while ($i < $n && $s[$i] !== '"') { if ($s[$i] === '\\' && $i + 1 < $n) $i++; $t .= $s[$i]; $i++; } $i++; return $t; }
  if ($c === '{' && preg_match('/\G\{(\d+)\+?\}\r\n/', $s, $m, 0, $i)) { $i += strlen($m[0]); $t = (string)substr($s, $i, (int)$m[1]); $i += (int)$m[1]; return $t; }
  if ($c === ')') { $i++; return null; }
  $t = ''; $tiefe = 0;
  while ($i < $n) {
    $c = $s[$i];
    if ($c === '[') $tiefe++; elseif ($c === ']') $tiefe--;
    elseif ($tiefe <= 0 && strpos(" ()\r\n", $c) !== false) break;
    $t .= $c; $i++;
  }
  return strtoupper($t) === 'NIL' ? null : $t;
}
function ktFetchTeile($z) {   /* «* 5 FETCH (UID 9 FLAGS (\Seen) …)» -> ['UID' => '9', 'FLAGS' => [...], 'BODY[]' => …] */
  $p = stripos($z, ' FETCH '); if ($p === false) return null;
  $i = $p + 7; $l = ktParse($z, $i); if (!is_array($l)) return null; $r = [];
  for ($j = 0; $j + 1 < count($l); $j += 2) { $k = strtoupper((string)$l[$j]); if (strpos($k, 'BODY[') === 0 || strpos($k, 'RFC822') === 0 && $k !== 'RFC822.SIZE') $k = 'BODY'; $r[$k] = $l[$j + 1]; }
  if (preg_match('/^\*\s+(\d+)\s+FETCH/i', $z, $m)) $r['SEQ'] = (int)$m[1];
  return $r;
}

class KtImap {
  public $s; public $cap = ''; private $n = 0;
  function __construct($host, $port, $sich) {
    $this->s = ktVerbinden($host, $port, $sich, 'Eingang');
    $g = $this->zeile(); if (strpos($g, '* OK') !== 0 && strpos($g, '* PREAUTH') !== 0) throw new Exception('Eingang: kein IMAP-Server (' . ktKurz($g) . ')');
    if (preg_match('/\[CAPABILITY ([^\]]*)\]/i', $g, $m)) $this->cap = ' ' . strtoupper($m[1]) . ' ';
    if ($sich === 'starttls') { $this->befehl('STARTTLS'); ktTls($this->s, 'Eingang'); $this->cap = ''; }
    if ($this->cap === '') $this->faehigkeiten();
  }
  function faehigkeiten() { foreach ($this->befehl('CAPABILITY') as $z) if (stripos($z, '* CAPABILITY ') === 0) $this->cap = ' ' . strtoupper(trim(substr($z, 13))) . ' '; }
  function kann($x) { return strpos($this->cap, ' ' . $x . ' ') !== false; }
  function zeile() {
    $z = fgets($this->s, 65536);
    if ($z === false) { $i = stream_get_meta_data($this->s); throw new Exception(!empty($i['timed_out']) ? 'Eingang: Zeitüberschreitung' : 'Eingang: Verbindung unterbrochen'); }
    return $z;
  }
  function lesen($n) {
    $d = '';
    while (strlen($d) < $n) {
      $t = fread($this->s, min(65536, $n - strlen($d)));
      if ($t === false || $t === '') { $i = stream_get_meta_data($this->s); if (!empty($i['timed_out']) || feof($this->s)) throw new Exception('Eingang: Verbindung unterbrochen'); continue; }
      $d .= $t;
    }
    return $d;
  }
  function antwortZeile() {   /* eine Antwort samt Literalen */
    $z = $this->zeile(); $voll = $z;
    while (preg_match('/\{(\d+)\+?\}\r?\n$/', $z, $m)) { $voll .= $this->lesen((int)$m[1]); $z = $this->zeile(); $voll .= $z; }
    return $voll;
  }
  /* $weiter: was auf «+» folgt (Anmeldung, APPEND); danach leere Zeilen, damit Fehlermeldungen sauber enden */
  function befehl($c, $weiter = null, $zeige = null) {
    $tag = 'K' . (++$this->n); fwrite($this->s, $tag . ' ' . $c . "\r\n"); $out = [];
    while (true) {
      $z = $this->antwortZeile();
      if ($z[0] === '+') { fwrite($this->s, ($weiter === null ? '' : $weiter) . "\r\n"); $weiter = null; continue; }
      if (strpos($z, $tag . ' ') === 0) {
        $rest = substr($z, strlen($tag) + 1);
        if (stripos($rest, 'OK') === 0) return $out;
        throw new Exception(($zeige !== null ? $zeige : 'Eingang (' . strtok($c, ' ') . ')') . ': ' . ktKurz($rest));
      }
      $out[] = $z;
    }
  }
  function anmelden($user, $pass) {
    if ($this->kann('AUTH=PLAIN')) {
      $b = base64_encode("\0" . $user . "\0" . $pass);
      if ($this->kann('SASL-IR')) $this->befehl('AUTHENTICATE PLAIN ' . $b, null, 'Anmeldung Eingang'); else $this->befehl('AUTHENTICATE PLAIN', $b, 'Anmeldung Eingang');
    } else {
      $q = function ($t) { return '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $t) . '"'; };
      $this->befehl('LOGIN ' . $q($user) . ' ' . $q($pass), null, 'Anmeldung Eingang');
    }
  }
  function waehlen($box, $schreiben) {
    $r = ['exists' => 0, 'uidvalidity' => 0, 'uidnext' => 0];
    foreach ($this->befehl(($schreiben ? 'SELECT ' : 'EXAMINE ') . ktImapName($box)) as $z) {
      if (preg_match('/^\*\s+(\d+)\s+EXISTS/i', $z, $m)) $r['exists'] = (int)$m[1];
      if (preg_match('/\[UIDVALIDITY\s+(\d+)\]/i', $z, $m)) $r['uidvalidity'] = (int)$m[1];
      if (preg_match('/\[UIDNEXT\s+(\d+)\]/i', $z, $m)) $r['uidnext'] = (int)$m[1];
    }
    return $r;
  }
  function suche($krit) { $u = []; foreach ($this->befehl('UID SEARCH ' . $krit) as $z) if (preg_match('/^\*\s+SEARCH\s*(.*)$/i', trim($z), $m)) foreach (preg_split('/\s+/', trim($m[1])) as $x) if ($x !== '' && ctype_digit($x)) $u[] = (int)$x; return $u; }
  function holen($menge, $was, $uid = true) { $r = []; foreach ($this->befehl(($uid ? 'UID ' : '') . 'FETCH ' . $menge . ' ' . $was) as $z) { $t = ktFetchTeile($z); if ($t) $r[] = $t; } return $r; }
  function ordnerGesendet() {
    $sp = $this->kann('SPECIAL-USE'); $L = [];
    try { $L = $this->befehl('LIST "" "*"' . ($sp ? ' RETURN (SPECIAL-USE)' : '')); } catch (Exception $x) { try { $L = $this->befehl('LIST "" "*"'); } catch (Exception $y) { return ''; } }
    $namen = [];
    foreach ($L as $z) {
      if (stripos($z, '* LIST ') !== 0) continue; $i = 7; $fl = ktParse($z, $i); ktParse($z, $i); $name = ktParse($z, $i);
      if (!is_string($name)) continue; $namen[] = $name;
      if (is_array($fl)) foreach ($fl as $f) if (strcasecmp((string)$f, '\\Sent') === 0) return $name;
    }
    foreach (['Sent', 'Sent Items', 'Sent Messages', 'Gesendet', 'Gesendete Objekte', 'Gesendete Elemente', 'Gesendete Nachrichten', 'INBOX.Sent', 'INBOX/Sent', 'INBOX.Gesendet', 'INBOX.Sent Items', 'Envoyés', 'Inviata', 'Posta inviata'] as $w)
      foreach ($namen as $n) if (strcasecmp($n, $w) === 0) return $n;
    return '';
  }
  function anhaengen($box, $nachricht) {
    $this->befehl('APPEND ' . ktImapName($box) . ' (\\Seen) {' . strlen($nachricht) . '}', $nachricht, 'Gesendet ablegen');
  }
  function ende() { try { fwrite($this->s, 'K' . (++$this->n) . " LOGOUT\r\n"); } catch (Exception $x) {} @fclose($this->s); }
}
function ktImapName($n) { $n = (string)$n; return preg_match('/^[A-Za-z0-9._\/-]+$/', $n) ? $n : '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $n) . '"'; }

class KtPop {
  public $s;
  function __construct($host, $port, $sich) {
    $this->s = ktVerbinden($host, $port, $sich, 'Eingang'); $this->ok('Eingang');
    if ($sich === 'starttls') { $this->befehl('STLS'); ktTls($this->s, 'Eingang'); }
  }
  function zeile() {
    $z = fgets($this->s, 65536);
    if ($z === false) { $i = stream_get_meta_data($this->s); throw new Exception(!empty($i['timed_out']) ? 'Eingang: Zeitüberschreitung' : 'Eingang: Verbindung unterbrochen'); }
    return $z;
  }
  function ok($was) { $z = $this->zeile(); if (strpos($z, '+OK') !== 0 && strpos($z, '+ ') !== 0) throw new Exception($was . ': ' . ktKurz($z)); return $z; }
  function befehl($c, $zeige = null) { fwrite($this->s, $c . "\r\n"); return $this->ok($zeige !== null ? $zeige : 'Eingang (' . strtok($c, ' ') . ')'); }
  function mehrzeilig() { $d = ''; while (true) { $z = $this->zeile(); if (rtrim($z, "\r\n") === '.') break; if (strpos($z, '..') === 0) $z = substr($z, 1); $d .= $z; } return $d; }
  function anmelden($u, $p) { $this->befehl('USER ' . $u, 'Anmeldung Eingang'); $this->befehl('PASS ' . $p, 'Anmeldung Eingang'); }
  function uidl() { $this->befehl('UIDL'); $r = []; foreach (preg_split('/\r?\n/', $this->mehrzeilig()) as $z) { $p = preg_split('/\s+/', trim($z), 2); if (count($p) === 2 && ctype_digit($p[0])) $r[(int)$p[0]] = $p[1]; } return $r; }
  function groessen() { $this->befehl('LIST'); $r = []; foreach (preg_split('/\r?\n/', $this->mehrzeilig()) as $z) { $p = preg_split('/\s+/', trim($z), 2); if (count($p) === 2 && ctype_digit($p[0])) $r[(int)$p[0]] = (int)$p[1]; } return $r; }
  function kopf($nr) { $this->befehl('TOP ' . (int)$nr . ' 0'); return $this->mehrzeilig(); }
  function ganz($nr) { $this->befehl('RETR ' . (int)$nr); return $this->mehrzeilig(); }
  function ende() { try { fwrite($this->s, "QUIT\r\n"); } catch (Exception $x) {} @fclose($this->s); }
}

/* ---------- Anmeldung ---------- */
function ktEinOffen($k, &$g) {
  $e = $k['ein'];
  if ($e['proto'] === 'pop3') { $c = new KtPop($e['host'], $e['port'], $e['sich']); $c->anmelden($k['benutzer'], (string)$g['pass']); return $c; }
  $c = new KtImap($e['host'], $e['port'], $e['sich']);
  $c->anmelden($k['benutzer'], (string)$g['pass']);
  return $c;
}
function ktSmtp($k, &$g, $empfaenger = null, $nachricht = null) {   /* ohne Empfänger: nur anmelden (Prüfung) */
  $a = $k['aus']; $s = ktVerbinden($a['host'], $a['port'], $a['sich'], 'Versand');
  try {
    smtpRede($s, null, 220, 'Versand'); $ich = preg_replace('/[^A-Za-z0-9.-]/', '', isset($_SERVER['SERVER_NAME']) ? (string)$_SERVER['SERVER_NAME'] : '') ?: 'localhost';
    $ehlo = smtpRede($s, 'EHLO ' . $ich, 250, 'Versand');
    if ($a['sich'] === 'starttls') { smtpRede($s, 'STARTTLS', 220, 'Versand'); ktTls($s, 'Versand'); $ehlo = smtpRede($s, 'EHLO ' . $ich, 250, 'Versand'); }
    if (preg_match('/^250[ -]AUTH[ =].*\bPLAIN\b/mi', $ehlo)) smtpRede($s, 'AUTH PLAIN ' . base64_encode("\0" . $k['benutzer'] . "\0" . $g['pass']), 235, 'Anmeldung Versand');
    elseif (preg_match('/^250[ -]AUTH[ =].*\bLOGIN\b/mi', $ehlo)) { smtpRede($s, 'AUTH LOGIN', 334, 'Anmeldung Versand'); smtpRede($s, base64_encode((string)$k['benutzer']), 334, 'Anmeldung Versand'); smtpRede($s, base64_encode((string)$g['pass']), 235, 'Anmeldung Versand'); }
    else throw new Exception('Anmeldung Versand: Der Server bietet keine Anmeldung an (ohne Anmeldung sendet die App nicht).');
    if ($empfaenger !== null) {
      smtpRede($s, 'MAIL FROM:<' . $k['adresse'] . '>', 250, 'Absender');
      foreach ($empfaenger as $e) smtpRede($s, 'RCPT TO:<' . $e . '>', [250, 251], 'Empfänger ' . $e);
      smtpRede($s, 'DATA', 354, 'Versand');
      $daten = preg_replace('/^\./m', '..', $nachricht) . "\r\n.\r\n";
      for ($i = 0, $n = strlen($daten); $i < $n; $i += $w) { $w = fwrite($s, substr($daten, $i, 65536)); if ($w === false || $w === 0) throw new Exception('Senden abgebrochen'); }
      smtpUebergabe($s);
    }
    try { smtpRede($s, 'QUIT', [221, 250]); } catch (Exception $x) {}
  } finally { @fclose($s); }
}
function ktPruefen($k, &$g) {
  $ein = ['ok' => false, 'text' => '']; $aus = ['ok' => false, 'text' => ''];
  try {
    $c = ktEinOffen($k, $g);
    if ($k['ein']['proto'] === 'pop3') { $st = $c->befehl('STAT'); $ein['anzahl'] = (int)(preg_split('/\s+/', trim($st))[1] ?? 0); }
    else { $w = $c->waehlen('INBOX', false); $ein['anzahl'] = $w['exists']; }
    $c->ende(); $ein['ok'] = true;
  } catch (Exception $x) { $ein['text'] = ktTipp($k, $x->getMessage(), 'ein'); }
  try { ktSmtp($k, $g); $aus['ok'] = true; } catch (Exception $x) { $aus['text'] = ktTipp($k, $x->getMessage(), 'aus'); }
  return ['ein' => $ein, 'aus' => $aus];
}
function ktTipp($k, $t, $was) {   /* häufige Gründe verständlich dazuschreiben */
  $h = strtolower($k[$was === 'ein' ? 'ein' : 'aus']['host']); $l = strtolower($t);
  if (preg_match('/outlook|office365|hotmail|live\.com|gmail|google/', $h))
    return $t . ' – Gmail und Microsoft sind nicht eingebunden: Solche Adressen gehen über die Mail-App des Geräts.';
  if (preg_match('/icloud|me\.com|yahoo/', $h) && preg_match('/auth|login|password|passwort/', $l))
    return $t . ' – Dieser Anbieter braucht ein App-spezifisches Passwort.';
  if (preg_match('/keine verbindung/', $l)) return $t . ' – Server und Port prüfen; manche Webspaces sperren ausgehende Verbindungen.';
  return $t;
}

/* ---------- Server erkennen (wie Thunderbird: Autoconfig des Anbieters, Datenbank von Mozilla, MX) ---------- */
function ktXmlServer($x, $adr) {
  $lok = strstr($adr, '@', true); $r = [];
  foreach (['incomingServer' => 'ein', 'outgoingServer' => 'aus'] as $tag => $art)
    if (preg_match_all('#<' . $tag . '\s+type="(imap|pop3|smtp)"[^>]*>(.*?)</' . $tag . '>#s', $x, $mm, PREG_SET_ORDER))
      foreach ($mm as $m) {
        $f = function ($n) use ($m) { return preg_match('#<' . $n . '>\s*([^<]*?)\s*</' . $n . '>#', $m[2], $q) ? html_entity_decode($q[1], ENT_QUOTES | ENT_XML1, 'UTF-8') : ''; };
        $sock = strtoupper($f('socketType')); $u = str_replace(['%EMAILADDRESS%', '%EMAILLOCALPART%', '%EMAILDOMAIN%'], [$adr, $lok, substr(strrchr($adr, '@'), 1)], $f('username'));
        $auth = strtolower($f('authentication'));
        $r[] = ['art' => $art, 'proto' => $m[1], 'host' => ktHost($f('hostname')), 'port' => (int)$f('port'), 'sich' => $sock === 'SSL' ? 'ssl' : ($sock === 'STARTTLS' ? 'starttls' : 'keine'), 'benutzer' => $u, 'oauth' => strpos($x, 'OAuth2') !== false && $auth === 'oauth2'];
      }
  return $r;
}
function ktErkennen($adr) {
  global $ISPDB; $dom = strtolower(substr(strrchr($adr, '@'), 1)); $ergebnis = [];
  $versuch = function ($url, $quelle) use ($adr, &$ergebnis) {
    $r = http('GET', $url, ['Accept: application/xml, text/xml']); if ($r['code'] !== 200 || stripos($r['body'], 'clientConfig') === false) return false;
    $name = preg_match('#<displayName>([^<]*)</displayName>#', $r['body'], $m) ? html_entity_decode($m[1], ENT_QUOTES | ENT_XML1, 'UTF-8') : '';
    $s = ktXmlServer($r['body'], $adr); if (!count($s)) return false;
    $ergebnis = ['quelle' => $quelle, 'anbieter' => mb_substr($name, 0, 80), 'server' => $s]; return true;
  };
  if (!preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $dom)) return null;
  if ($versuch('https://autoconfig.' . $dom . '/mail/config-v1.1.xml?emailaddress=' . rawurlencode($adr), 'anbieter')) return $ergebnis;
  if ($versuch('https://' . $dom . '/.well-known/autoconfig/mail/config-v1.1.xml?emailaddress=' . rawurlencode($adr), 'anbieter')) return $ergebnis;
  if ($versuch($ISPDB . $dom, 'mozilla')) return $ergebnis;
  $mx = []; if (function_exists('getmxrr') && @getmxrr($dom, $hosts, $gew)) { array_multisort($gew, $hosts); $mx = $hosts; }
  foreach (array_slice($mx, 0, 2) as $h) {
    $p = explode('.', strtolower(rtrim($h, '.'))); if (count($p) < 2) continue;
    $basis = implode('.', array_slice($p, -2)); if (in_array($basis, ['co.uk', 'com.au'], true) && count($p) > 2) $basis = implode('.', array_slice($p, -3));
    if ($basis !== $dom && $versuch($ISPDB . $basis, 'mx')) { $ergebnis['mx'] = $basis; return $ergebnis; }
    if (preg_match('/mail\.protection\.outlook\.com$/', $h)) return ['quelle' => 'mx', 'anbieter' => 'Microsoft 365', 'mx' => 'outlook.com', 'server' => [
      ['art' => 'ein', 'proto' => 'imap', 'host' => 'outlook.office365.com', 'port' => 993, 'sich' => 'ssl', 'benutzer' => $adr, 'oauth' => true],
      ['art' => 'aus', 'proto' => 'smtp', 'host' => 'smtp.office365.com', 'port' => 587, 'sich' => 'starttls', 'benutzer' => $adr, 'oauth' => true]]];
  }
  return null;
}

/* ---------- Anfragen mit Zugangscode ---------- */
function kontenAnfrage($a) {
  global $POST_MAX_MB, $POST_LISTE, $MAIL_MAX_MB;
  $post = $_SERVER['REQUEST_METHOD'] === 'POST'; if (!$post) fehlerAntwort('anfrage', 405);
  if ($a === 'konto-erkennen') {
    $j = jsonBody(4096); $adr = trim((string)(isset($j['adresse']) ? $j['adresse'] : '')); if (!filter_var($adr, FILTER_VALIDATE_EMAIL)) fehlerAntwort('anfrage', 400, 'Ungültige Adresse.');
    $e = ktErkennen($adr); antwort(['ok' => true, 'gefunden' => (bool)$e, 'ergebnis' => $e]);
  }
  if ($a === 'konto-pruefen') {
    $j = jsonBody(65536); $key = appSchluessel(); $cfg = ktCfg($j); $alle = ktAlle();
    $id = ktId(isset($j['id']) ? $j['id'] : ''); if ($id === '') $id = bin2hex(random_bytes(8)); $alt = isset($alle[$id]) ? $alle[$id] : null;
    $pass = (string)(isset($j['pass']) ? $j['pass'] : '');
    if ($pass === '' && $alt && !empty($alt['geheim']) && $alt['auth'] === 'pass') $g = geheimLesenApp($alt['geheim'], $key); else $g = ['pass' => $pass];
    if ((string)$g['pass'] === '') fehlerAntwort('anfrage', 400, 'Bitte das Passwort eintragen.');
    $kt = $cfg + ['id' => $id];
    $erg = ktPruefen($kt, $g); unset($g['_neu']); $gut = $erg['ein']['ok'] && $erg['aus']['ok'];
    $kt['geheim'] = geheimZu(json_encode($g), $key); $kt['geprueft'] = $gut ? time() : 0; $kt['am'] = time();
    $kt['fehler'] = $gut ? '' : mb_substr(trim(($erg['ein']['ok'] ? '' : $erg['ein']['text']) . ' ' . ($erg['aus']['ok'] ? '' : $erg['aus']['text'])), 0, 500);
    if (!empty($j['speichern']) && ($gut || $alt)) vbAendern(function ($d) use ($kt) { if (!isset($d['konten']) || !is_array($d['konten'])) $d['konten'] = []; $d['konten'][$kt['id']] = $kt; return $d; });
    antwort(['ok' => true, 'id' => $id, 'gueltig' => $gut, 'gespeichert' => !empty($j['speichern']) && ($gut || $alt), 'ein' => $erg['ein'], 'aus' => $erg['aus'], 'konto' => ktOeffentlich($kt)]);
  }
  if ($a === 'konto-loeschen') {
    $j = jsonBody(4096); $id = ktId(isset($j['id']) ? $j['id'] : '');
    vbAendern(function ($d) use ($id) { unset($d['konten'][$id]); return $d; }); antwort(['ok' => true]);
  }
  if ($a === 'konten') { $out = []; foreach (ktAlle() as $k) $out[] = ktOeffentlich($k); antwort(['ok' => true, 'konten' => $out]); }
  if ($a === 'post-liste') {
    $j = jsonBody(8192); $key = appSchluessel(); $id = ktId(isset($j['id']) ? $j['id'] : ''); list($k, $g) = ktLaden($id, $key);
    $max = max(1, min($POST_LISTE, (int)(isset($j['max']) ? $j['max'] : 30))); $bis = (int)(isset($j['bis']) ? $j['bis'] : 0); $liste = []; $info = [];
    try {
      $c = ktEinOffen($k, $g);
      if ($k['ein']['proto'] === 'pop3') {
        $ids = $c->uidl(); $gr = $c->groessen(); $nrn = array_keys($ids); sort($nrn); $oben = $bis > 0 ? $bis - 1 : (count($nrn) ? max($nrn) : 0);
        $wahl = array_slice(array_values(array_filter($nrn, function ($n) use ($oben) { return $n <= $oben; })), -$max);
        foreach (array_reverse($wahl) as $n) $liste[] = ['uid' => (string)$ids[$n], 'nr' => $n, 'groesse' => isset($gr[$n]) ? $gr[$n] : 0, 'flags' => [], 'kopf' => base64_encode($c->kopf($n))];
        $info = ['gesamt' => count($nrn), 'ungelesen' => null, 'bis' => count($wahl) ? min($wahl) : 0, 'mehr' => count($wahl) && min($wahl) > 1];
      } else {
        $w = $c->waehlen('INBOX', false); $ex = $w['exists'];
        $oben = $bis > 0 ? min($ex, $bis - 1) : $ex; $unten = max(1, $oben - $max + 1);
        if ($oben >= 1) foreach ($c->holen($unten . ':' . $oben, '(UID FLAGS RFC822.SIZE INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO CC REPLY-TO SUBJECT DATE MESSAGE-ID CONTENT-TYPE)])', false) as $t)
          $liste[] = ['uid' => (string)(isset($t['UID']) ? $t['UID'] : ''), 'nr' => isset($t['SEQ']) ? $t['SEQ'] : 0, 'groesse' => (int)(isset($t['RFC822.SIZE']) ? $t['RFC822.SIZE'] : 0),
            'flags' => is_array(isset($t['FLAGS']) ? $t['FLAGS'] : null) ? array_values(array_filter($t['FLAGS'], 'is_string')) : [], 'datum' => isset($t['INTERNALDATE']) ? (string)$t['INTERNALDATE'] : '',
            'kopf' => base64_encode(isset($t['BODY']) && is_string($t['BODY']) ? $t['BODY'] : '')];
        usort($liste, function ($x, $y) { return $y['nr'] - $x['nr']; });
        $ung = null; try { $ung = count($c->suche('UNSEEN')); } catch (Exception $x) {}
        $info = ['gesamt' => $ex, 'ungelesen' => $ung, 'uidvalidity' => $w['uidvalidity'], 'bis' => $oben >= 1 ? $unten : 0, 'mehr' => $unten > 1];
      }
      $c->ende(); ktGeheimSichern($id, $g, $key);
    } catch (Exception $x) { fehlerAntwort('post', 502, ktTipp($k, $x->getMessage(), 'ein')); }
    antwort(['ok' => true, 'proto' => $k['ein']['proto'], 'liste' => $liste] + $info);
  }
  if ($a === 'post-holen' || $a === 'post-markieren') {
    $j = jsonBody(8192); $key = appSchluessel(); $id = ktId(isset($j['id']) ? $j['id'] : ''); list($k, $g) = ktLaden($id, $key);
    $uid = (string)(isset($j['uid']) ? $j['uid'] : ''); $max = $POST_MAX_MB * 1048576; $roh = ''; $gekuerzt = false;
    try {
      $c = ktEinOffen($k, $g);
      if ($k['ein']['proto'] === 'pop3') {
        if ($a === 'post-markieren') { $c->ende(); antwort(['ok' => true, 'lokal' => true]); }
        $nr = array_search($uid, $c->uidl(), true); if ($nr === false) throw new Exception('Die Nachricht ist auf dem Server nicht mehr vorhanden.');
        $gr = $c->groessen(); if (isset($gr[$nr]) && $gr[$nr] > $max) { $roh = $c->kopf($nr); $gekuerzt = true; } else $roh = $c->ganz($nr);
      } else {
        if (!ctype_digit($uid)) throw new Exception('Ungültige Nachricht.');
        $gelesen = !empty($j['gelesen']); $c->waehlen('INBOX', $a === 'post-markieren' || $gelesen);
        if ($a === 'post-markieren') { $c->befehl('UID STORE ' . $uid . ' ' . ($gelesen ? '+' : '-') . 'FLAGS.SILENT (\\Seen)'); $c->ende(); ktGeheimSichern($id, $g, $key); antwort(['ok' => true]); }
        $t = $c->holen($uid, '(UID RFC822.SIZE)'); if (!count($t)) throw new Exception('Die Nachricht ist auf dem Server nicht mehr vorhanden.');
        $gr = (int)(isset($t[0]['RFC822.SIZE']) ? $t[0]['RFC822.SIZE'] : 0);
        $t = $c->holen($uid, $gr > $max ? '(UID BODY.PEEK[]<0.' . $max . '>)' : '(UID BODY.PEEK[])'); $gekuerzt = $gr > $max;
        $roh = count($t) && isset($t[0]['BODY']) && is_string($t[0]['BODY']) ? $t[0]['BODY'] : '';
        if ($gelesen) try { $c->befehl('UID STORE ' . $uid . ' +FLAGS.SILENT (\\Seen)'); } catch (Exception $x) {}
      }
      $c->ende(); ktGeheimSichern($id, $g, $key);
    } catch (Exception $x) { fehlerAntwort('post', 502, ktTipp($k, $x->getMessage(), 'ein')); }
    antwort(['ok' => true, 'roh' => base64_encode($roh), 'gekuerzt' => $gekuerzt]);
  }
  fehlerAntwort('anfrage', 400);
}

/* Versand über ein geprüftes Konto (von «mail-senden» mit «konto») */
function ktSenden($j) {
  global $MAIL_MAX_MB;
  $key = appSchluessel(); $id = ktId($j['konto']); list($k, $g) = ktLaden($id, $key);
  if (empty($k['geprueft'])) fehlerAntwort('konto', 403, 'Dieses E-Mail-Konto ist nicht geprüft: zuerst «Anmelden und prüfen».');
  $empf = []; $nachricht = mailBauen(['absender' => $k['adresse'], 'name' => $k['name']], $j, $empf);
  if (strlen($nachricht) > $MAIL_MAX_MB * 1048576) fehlerAntwort('groesse', 413, 'Die E-Mail ist zu gross (höchstens ' . $MAIL_MAX_MB . ' MB).');
  mailZaehlen(1);
  try { ktSmtp($k, $g, $empf, $nachricht); } catch (Exception $x) { versandFehler($x, ktTipp($k, $x->getMessage(), 'aus')); }
  $abgelegt = null;   /* Kopie in «Gesendet» (Gmail und Microsoft legen sie selbst ab; ein Backup an sich selber braucht keine) */
  if (empty($j['ohneKopie']) && $k['ein']['proto'] === 'imap' && !preg_match('/gmail|google|outlook|office365/i', $k['aus']['host'])) {
    try { $c = ktEinOffen($k, $g); $box = $c->ordnerGesendet(); if ($box !== '') { $c->anhaengen($box, $nachricht); $abgelegt = $box; } else $abgelegt = ''; $c->ende(); } catch (Exception $x) { $abgelegt = ''; }
  }
  ktGeheimSichern($id, $g, $key);
  return ['empfaenger' => count($empf), 'gesendetOrdner' => $abgelegt];
}
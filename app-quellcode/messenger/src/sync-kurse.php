/* ====================== Kurse (ab Version 12) ======================
   Tageskurse für die App: Währungen (Schweiz: Bundesamt für Zoll und Grenzsicherheit BAZG, sonst Europäische Zentralbank EZB) und Krypto (Coinbase, ersatzweise CoinGecko).
   Gefragt wird nur bei diesen festen Adressen. Aus der Anfrage kommen nur geprüfte Währungscodes und ein Tag; von den Daten der Firma geht nichts hinaus.
   Die Antworten liegen kurz im Ordner «kurse», damit nicht jedes Gerät neu fragt. Kurse früherer Tage ändern sich nicht mehr. */
$KU_KRYPTO = ['BTC' => 'bitcoin', 'ETH' => 'ethereum', 'USDC' => 'usd-coin', 'USDT' => 'tether', 'LTC' => 'litecoin', 'TRX' => 'tron', 'SOL' => 'solana'];
class KuFehler extends Exception {}
function kuUrl($wo, $pfad) {
  $B = ['bazg' => 'https://www.backend-rates.bazg.admin.ch/api/', 'ezb' => 'https://www.ecb.europa.eu/stats/eurofxref/', 'ezbalt' => 'https://data-api.ecb.europa.eu/service/data/', 'coinbase' => 'https://api.coinbase.com/v2/', 'coingecko' => 'https://api.coingecko.com/api/v3/'];
  $t = getenv('DAVIDSAPP_TESTKURSE');   /* nur für die Prüfungen auf dem eigenen Rechner */
  return ($t ? rtrim($t, '/') . '/' . $wo . '/' : $B[$wo]) . $pfad;
}
/* Antwort holen oder aus dem Ordner nehmen; gespeichert wird nur, was nach einer Kursliste aussieht */
function kuLaden($wo, $pfad, $name, $frist, $muss) {
  global $ORDNER_APP, $WAECHTER; $d = $ORDNER_APP . '/kurse'; ordnerAnlegen($d, []); $f = $d . '/' . $name . '.php'; clearstatcache(true, $f);
  if (is_file($f) && time() - filemtime($f) < $frist) return [substr((string)file_get_contents($f), strlen($WAECHTER)), filemtime($f)];
  $r = http('GET', kuUrl($wo, $pfad), ['Accept: */*']);
  if ($r['code'] === 0) throw new KuFehler($r['fehler'] !== '' ? $r['fehler'] : 'keine Verbindung', 1);
  if ($r['code'] !== 200) throw new KuFehler('Antwort ' . $r['code'], $r['code'] === 404 ? 2 : 1);
  if (!preg_match($muss, $r['body'])) throw new KuFehler('unerwartete Antwort', 2);
  sicherSchreiben($f, $WAECHTER . $r['body']);
  if (mt_rand(0, 40) === 0) foreach (glob($d . '/*.php') ?: [] as $x) if (time() - filemtime($x) > 400 * 86400) @unlink($x);
  return [$r['body'], time()];
}
/* BAZG: Franken für eine Einheit. Die Liste eines Werktags gilt ab dem nächsten Tag (am Freitag bis Montag); massgebend ist die Angabe «gueltigkeit» */
function kuBazg($tag) {
  $soll = date('d.m.Y', strtotime($tag)); $ersatz = null; $netz = null;
  foreach ([1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10] as $i) {
    $t = strtotime($tag . ' -' . $i . ' day'); if (date('N', $t) > 5 || $t > time()) continue; $ymd = date('Ymd', $t);
    try { list($x, $am) = kuLaden('bazg', 'xmldaily?d=' . $ymd . '&locale=de', 'bazg-' . $ymd, $ymd < date('Ymd') ? 380 * 86400 : 1800, '#<(?:\w+:)?devise\b#'); }
    catch (KuFehler $e) { if ($e->getCode() === 1) { $netz = $e; break; } continue; }
    $g = preg_match('#<(?:\w+:)?gueltigkeit>\s*([^<]+)#', $x, $m) ? array_map('trim', explode(',', $m[1])) : []; $k = ['CHF' => 1.0];
    preg_match_all('#<(?:\w+:)?devise\b[^>]*>(.*?)</(?:\w+:)?devise>#s', $x, $D);
    foreach ($D[1] as $z) if (preg_match('#<(?:\w+:)?waehrung>\s*(\d+)\s+([A-Z]{3})#', $z, $w) && preg_match('#<(?:\w+:)?kurs>\s*([0-9.]+)#', $z, $q) && (float)$q[1] > 0) $k[$w[2]] = (float)$q[1] / (int)$w[1];
    if (count($k) < 5) continue;
    if (in_array($soll, $g, true)) return ['k' => $k, 'tag' => $tag, 'am' => $am];
    if ($i > 0 && $ersatz === null) $ersatz = ['k' => $k, 'tag' => date('Y-m-d', $t), 'am' => $am];
  }
  if ($ersatz) return $ersatz;
  throw $netz ?: new KuFehler('keine Liste für diesen Tag', 2);
}
/* EZB: Einheiten für einen Euro, hier umgedreht zu Euro für eine Einheit */
function kuEzb($tag) {
  $alt = strtotime($tag) < time() - 80 * 86400; $k = ['EUR' => 1.0]; $d = '';
  if (!$alt) {
    list($x, $am) = kuLaden('ezb', 'eurofxref-hist-90d.xml', 'ezb', 1800, '#<Cube\s+time=#');
    preg_match_all('#<Cube\s+time=["\'](\d{4}-\d\d-\d\d)["\']\s*>(.*?)</Cube>#s', $x, $T, PREG_SET_ORDER);
    foreach ($T as $t) if ($t[1] <= $tag && $t[1] > $d) { $d = $t[1]; $k = ['EUR' => 1.0]; preg_match_all('#currency=["\']([A-Z]{3})["\']\s+rate=["\']([0-9.]+)["\']#', $t[2], $R, PREG_SET_ORDER); foreach ($R as $r) if ((float)$r[2] > 0) $k[$r[1]] = 1 / (float)$r[2]; }
  } else {
    $von = date('Y-m-d', strtotime($tag . ' -10 day'));
    list($x, $am) = kuLaden('ezbalt', 'EXR/D..EUR.SP00.A?startPeriod=' . $von . '&endPeriod=' . $tag . '&format=csvdata', 'ezb-' . str_replace('-', '', $tag), 380 * 86400, '#OBS_VALUE#');
    $Z = preg_split('/\r?\n/', trim($x)); $H = explode(',', (string)array_shift($Z));   /* die ersten Spalten enthalten kein Komma */ $iw = array_search('CURRENCY', $H); $it = array_search('TIME_PERIOD', $H); $io = array_search('OBS_VALUE', $H); $T = [];
    foreach ($Z as $z) { $c = explode(',', $z); if (isset($c[$iw], $c[$it], $c[$io]) && (float)$c[$io] > 0) { $T[$c[$it]][$c[$iw]] = 1 / (float)$c[$io]; } }
    foreach ($T as $t => $r) if ($t <= $tag && $t > $d) { $d = $t; $k = ['EUR' => 1.0] + $r; }
  }
  if ($d === '') throw new KuFehler('kein Kurs für diesen Tag', 2);
  return ['k' => $k, 'tag' => $d, 'am' => $am];
}
function kuWaehrung($von, $nach, $tag) {
  $fehler = null;
  foreach ($nach === 'CHF' || ($von === 'CHF' && $nach !== 'EUR') ? ['BAZG', 'EZB'] : ['EZB', 'BAZG'] as $q) {
    try { $x = $q === 'BAZG' ? kuBazg($tag) : kuEzb($tag); if (isset($x['k'][$von], $x['k'][$nach])) return ['kurs' => $x['k'][$von] / $x['k'][$nach], 'quelle' => $q, 'tag' => $x['tag'], 'am' => $x['am']]; if (!$fehler) $fehler = new KuFehler('kein Kurs für ' . $von, 2); }
    catch (KuFehler $e) { if (!$fehler || $fehler->getCode() === 2) $fehler = $e; }
  }
  throw $fehler;
}
function kuKrypto($coin, $nach, $tag) {
  global $KU_KRYPTO; $heute = $tag >= date('Y-m-d'); $fehler = null; $id = $KU_KRYPTO[$coin]; $n = strtolower($nach); $fr = $heute ? 60 : 380 * 86400; $nm = strtolower($coin) . '-' . ($heute ? 'jetzt' : str_replace('-', '', $tag));
  foreach ([$nach, 'USD'] as $w) {   /* gibt es die Währung dort nicht, über den Dollar und den amtlichen Tageskurs */
    if ($w !== $nach && $nach === 'USD') break; $um = 1.0; $q2 = '';
    if ($w !== $nach) { try { $f = kuWaehrung('USD', $nach, $heute ? date('Y-m-d') : $tag); $um = $f['kurs']; $q2 = ' und ' . $f['quelle']; } catch (KuFehler $e) { break; } }
    foreach (['Coinbase', 'CoinGecko'] as $q) {
      try {
        if ($q === 'Coinbase') {
          if ($heute) { list($x, $am) = kuLaden('coinbase', 'exchange-rates?currency=' . $coin, 'cb-' . $nm, $fr, '#"rates"#'); $j = json_decode($x, true); $v = isset($j['data']['rates'][$w]) ? (float)$j['data']['rates'][$w] : 0; }
          else { list($x, $am) = kuLaden('coinbase', 'prices/' . $coin . '-' . $w . '/spot?date=' . $tag, 'cb-' . $nm . '-' . strtolower($w), $fr, '#"amount"#'); $j = json_decode($x, true); $v = isset($j['data']['amount']) ? (float)$j['data']['amount'] : 0; }
        } else {
          $lw = strtolower($w);
          if ($heute) { list($x, $am) = kuLaden('coingecko', 'simple/price?ids=' . $id . '&vs_currencies=' . $lw, 'cg-' . $nm . '-' . $lw, $fr, '#"' . $id . '"#'); $j = json_decode($x, true); $v = isset($j[$id][$lw]) ? (float)$j[$id][$lw] : 0; }
          else { list($x, $am) = kuLaden('coingecko', 'coins/' . $id . '/history?date=' . date('d-m-Y', strtotime($tag)) . '&localization=false', 'cg-' . $nm, $fr, '#"current_price"#'); $j = json_decode($x, true); $v = isset($j['market_data']['current_price'][$lw]) ? (float)$j['market_data']['current_price'][$lw] : 0; }
        }
        if ($v > 0) return ['kurs' => $v * $um, 'quelle' => $q . $q2, 'tag' => $heute ? date('Y-m-d') : $tag, 'am' => $am];
        if (!$fehler) $fehler = new KuFehler('kein Kurs für ' . $coin, 2);
      } catch (KuFehler $e) { if (!$fehler || $fehler->getCode() === 2) $fehler = $e; }
    }
  }
  throw $fehler;
}
function kurseAnfrage() {
  global $KU_KRYPTO; $von = isset($_GET['von']) ? (string)$_GET['von'] : ''; $nach = isset($_GET['nach']) ? (string)$_GET['nach'] : ''; $tag = isset($_GET['tag']) ? (string)$_GET['tag'] : '';
  if (!preg_match('/^[A-Z]{3,4}$/', $von) || !preg_match('/^[A-Z]{3}$/', $nach) || !preg_match('/^(20\d\d)-(\d\d)-(\d\d)$/', $tag, $m) || !checkdate((int)$m[2], (int)$m[3], (int)$m[1])) fehlerAntwort('anfrage', 400);
  if ($tag > date('Y-m-d', time() + 86400)) fehlerAntwort('anfrage', 400, 'Der Tag liegt in der Zukunft.');
  @set_time_limit(60);
  try { $r = $von === $nach ? ['kurs' => 1.0, 'quelle' => '', 'tag' => $tag, 'am' => time()] : (isset($KU_KRYPTO[$von]) ? kuKrypto($von, $nach, $tag) : kuWaehrung($von, $nach, $tag)); }
  catch (KuFehler $e) { fehlerAntwort($e->getCode() === 2 ? 'kurs-keiner' : 'kurs-netz', 502, $e->getMessage()); }
  antwort(['ok' => true, 'von' => $von, 'nach' => $nach, 'kurs' => $r['kurs'], 'quelle' => $r['quelle'], 'tag' => $r['tag'], 'zeit' => $r['am']]);
}

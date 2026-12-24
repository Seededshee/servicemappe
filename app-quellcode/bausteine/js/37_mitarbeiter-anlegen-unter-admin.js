/* ===== ab 1.48: «Mitarbeiter anlegen» unter Admin › Mitarbeiter: Vorauswahl bearbeiten (gespeichert, auf allen Geräten), dann anlegen ===== */
var TEAM_STANDARD=[];
function teamListe(){var L=settings().teamVorwahl;if(Array.isArray(L))return L.filter(function(p){return p&&p.id});return TEAM_STANDARD.map(function(p,i){return {id:'tv'+i,vor:p[0],nach:p[1],rolle:p[2]}})}
var TV_T=null;
function teamSpeichern(L,sofort){clearTimeout(TV_T);var go=function(){var st=settings();st.teamVorwahl=L;saveSettings(st)};if(sofort)go();else TV_T=setTimeout(go,600)}
function teamUser(p){var n=normLogin((p.vor||'')+' '+(p.nach||''));return benutzer().filter(function(u){return normLogin(u.name)===n})[0]||null}
teamFehlt=function(){return teamListe().filter(function(p){return String(p.vor||'').trim()&&String(p.nach||'').trim()&&!teamUser(p)})};
teamAnlegenDialog=function(){admNav('ma','teamanlegen',true)};
function teamSeiteHTML(){var L=teamListe();
  return '<div class="card teamseite"><h2>Vorauswahl <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 10px">Personen eintragen, dann «Ausgewählte anlegen».'+
    qh('Die Liste bleibt gespeichert und gilt nach dem Abgleich auf allen Geräten. Jede neue Person bekommt ein Kürzel, ein Startpasswort und einen Wiederherstellungscode. Lehrlinge haben weniger Rechte. Wer schon angelegt ist, wird unter Benutzer bearbeitet.')+'</p>'+
    '<div class="teamlist">'+L.map(function(p){var u=teamUser(p),da=!!u,dis=da?' disabled':'';
      return '<div class="teamrow'+(da?' da':'')+'" data-tid="'+esc(p.id)+'"><input type="checkbox" data-tv="an"'+(da?' disabled':' checked')+' aria-label="Auswählen">'+
        '<input data-tv="vor" value="'+esc(p.vor||'')+'" placeholder="Vorname" aria-label="Vorname" autocomplete="off"'+dis+'><input data-tv="nach" value="'+esc(p.nach||'')+'" placeholder="Nachname" aria-label="Nachname" autocomplete="off"'+dis+'>'+
        '<select data-tv="rolle" aria-label="Rolle"'+dis+'><option value="user"'+(p.rolle!=='lehrling'?' selected':'')+'>Benutzer</option><option value="lehrling"'+(p.rolle==='lehrling'?' selected':'')+'>Lehrling</option></select>'+
        (da?'<span class="teamda">'+kzChipT(u,'Angelegt')+'angelegt</span>':'<button type="button" class="chip" data-act="tv-del" data-tid="'+esc(p.id)+'" aria-label="Aus der Liste entfernen">×</button>')+'</div>'}).join('')+'</div>'+
    '<div class="actions"><button type="button" class="btn" data-act="tv-add">'+I.plus+'Person</button><button type="button" class="btn primary" data-act="tv-anlegen">Ausgewählte anlegen</button></div><p class="err" id="teamErr" role="alert"></p></div>'}
var admTilesHTMLV147=admTilesHTML;
admTilesHTML=function(head,T){if(Array.isArray(T)&&isAdmin()){T=T.slice();var i=T.map(function(x){return x.id}).indexOf('benutzer'),F=teamFehlt();
    T.splice(i>=0?i+1:T.length,0,{id:'teamanlegen',dir:'ma',t:'Mitarbeiter anlegen',ic:'plus',html:S.admSub==='teamanlegen'?teamSeiteHTML():'',s:'Vorauswahl bearbeiten, dann anlegen',n:F.length||0})}
  return admTilesHTMLV147.apply(this,[head,T])};
function teamZeile(id){return teamListe().filter(function(p){return p.id===id})[0]}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset||!t.dataset.tv||t.dataset.tv==='an'||!isAdmin())return;var row=t.closest('.teamrow');if(!row)return;
  var L=teamListe(),p=L.filter(function(x){return x.id===row.dataset.tid})[0];if(!p)return;p[t.dataset.tv]=t.value;teamSpeichern(L)});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.tv!=='rolle'||!isAdmin())return;var row=t.closest('.teamrow');if(!row)return;
  var L=teamListe(),p=L.filter(function(x){return x.id===row.dataset.tid})[0];if(!p)return;p.rolle=t.value==='lehrling'?'lehrling':'user';teamSpeichern(L,true)});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="tv-add"],[data-act="tv-del"],[data-act="tv-anlegen"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var act=b.dataset.act;
  if(act==='tv-add'){var L=teamListe();L.push({id:newId(),vor:'',nach:'',rolle:'user'});teamSpeichern(L,true);render();setTimeout(function(){var x=document.querySelectorAll('#app .teamrow input[data-tv="vor"]');if(x.length)x[x.length-1].focus()},50);return}
  if(act==='tv-del'){var L2=teamListe().filter(function(p){return p.id!==b.dataset.tid});teamSpeichern(L2,true);render();return}
  if(act==='tv-anlegen'){teamAusListe()}});
async function teamAusListe(){var err=$('#teamErr'),out=[],rows=[].slice.call(document.querySelectorAll('#app .teamrow')).filter(function(r){var c=r.querySelector('[data-tv="an"]');return c&&c.checked&&!c.disabled});
  if(!rows.length){if(err)err.textContent='Bitte mindestens eine Person auswählen.';return}
  if(!Sec.teamRaw){if(err)err.textContent='Bitte als Admin angemeldet sein.';return}
  clearTimeout(TV_T);var L=teamListe(),b=$('#app [data-act="tv-anlegen"]');if(b){b.disabled=true;b.textContent='Wird angelegt …'}
  for(var i=0;i<rows.length;i++){var p=L.filter(function(x){return x.id===rows[i].dataset.tid})[0];if(!p)continue;
    var vor=String(p.vor||'').trim().replace(/\s+/g,' '),nach=String(p.nach||'').trim().replace(/\s+/g,' '),rolle=p.rolle==='lehrling'?'lehrling':'user',name=vor+' '+nach;
    if(!vor||!nach){out.push({name:name.trim()||'(ohne Namen)',fehler:true});continue}if(teamVorhanden(vor,nach)){out.push({name:name,schon:true});continue}
    try{var kz=kzVorschlag(vor,nach,null),pw=startPw(),rc=Sec.recoveryCode(),c={};Object.assign(c,await Sec.newCred(pw,Sec.teamRaw),await Sec.newRecovery(rc,Sec.teamRaw));
      var u=newRec('benutzer',{name:name,email:'',role:rolle,disabled:false,sendMail:'',mail2:'',cred:c,mustChange:true,createdOn:Dev.id(),vorname:vor,nachname:nach,kuerzel:kz});
      await signUser(u);touch(u,{now:true});audit('Benutzer angelegt: '+name+' ('+kz+(rolle==='lehrling'?', Lehrling':'')+')');out.push({name:name,kz:kz,pw:pw,rc:rc,rolle:rolle})}catch(e){console.warn(e);out.push({name:name,fehler:true})}}
  await usersToMeta();teamSpeichern(L,true);render();teamErgebnis(out)}
/* ===== ab 1.49: Standort pro Mitarbeiter, Abgleich über einen Server ===== */
/* ---------- Standort: der Admin ordnet jede Person einem Standort zu ---------- */
var standortOfV148=standortOf;
standortOf=function(uid){var u=uid?rec(uid):null,b=u&&!u.deleted?String(u.standort||''):'';if(b&&anfBasen().indexOf(b)>=0)return b;return standortOfV148.apply(this,arguments)};
function ortSelHTML(id,cur,attr){return '<select'+(id?' id="'+id+'"':'')+(attr?' '+attr:'')+'><option value="">Standort –</option>'+anfBasen().map(function(b){return '<option value="'+esc(b)+'"'+(cur===b?' selected':'')+'>'+esc(b)+'</option>'}).join('')+'</select>'}
var userDialogV148=userDialog;
userDialog=function(u){var r=userDialogV148.apply(this,arguments);try{var h=$('#nuRole');if(h&&!$('#nuOrt'))h.insertAdjacentHTML('beforebegin','<div class="fld"><label class="lab" for="nuOrt">Standort</label>'+ortSelHTML('nuOrt',(u&&u.standort)||'')+'<span class="fhint">Wo die Person arbeitet.'+qh('Danach richten sich der Kalender und die Auswertung pro Standort.')+'</span></div>')}catch(e){console.warn(e)}return r};
var userSaveV148=userSave;
userSave=async function(id){var o=$('#nuOrt'),ort=o?o.value:null,name=(String(($('#nuVor')||{}).value||'').trim()+' '+String(($('#nuNach')||{}).value||'').trim()).replace(/\s+/g,' ').trim();
  var r=await userSaveV148.apply(this,arguments);
  try{if(ort!=null){var u=id?rec(id):benutzer().filter(function(x){return normLogin(x.name)===normLogin(name)})[0];if(u&&(u.standort||'')!==ort){u.standort=ort;touch(u,{now:true});audit('Standort '+(u.name||'')+': '+(ort||'keiner'));try{admUserListRender()}catch(e){}}}}catch(e){console.warn(e)}return r};
var admUserListRenderV148=admUserListRender;
admUserListRender=async function(){var r=await admUserListRenderV148.apply(this,arguments);try{var el=$('#admUserList');if(el){var rows=el.querySelectorAll('.urow'),us=benutzer();
  for(var i=0;i<rows.length&&i<us.length;i++){var b=rows[i].querySelector('b'),s=standortOf(us[i].id);if(b&&s&&!rows[i].querySelector('.ortpill'))b.insertAdjacentHTML('afterend',' <span class="pill ortpill">'+esc(s)+'</span>')}}}catch(e){console.warn(e)}return r};
/* Vorauswahl: Standort pro Person */
var TEAM_NEU2=[];
TEAM_STANDARD=TEAM_STANDARD.concat(TEAM_NEU2);
var TEAM_ERG=false;
function teamErgaenzen(){if(TEAM_ERG||!isAdmin())return;TEAM_ERG=true;var st=settings();if(!Array.isArray(st.teamVorwahl)||st.teamVorwahlV>=2)return;var L=st.teamVorwahl.slice();
  TEAM_NEU2.forEach(function(p){var n=normLogin(p[0]+' '+p[1]);if(!L.some(function(x){return normLogin((x.vor||'')+' '+(x.nach||''))===n}))L.push({id:newId(),vor:p[0],nach:p[1],rolle:p[2]})});
  st.teamVorwahl=L;st.teamVorwahlV=2;saveSettings(st);setTimeout(function(){try{render()}catch(e){}},0)}
teamSeiteHTML=function(){var L=teamListe();
  return '<div class="card teamseite"><h2>Vorauswahl <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 10px">Personen eintragen, dann «Ausgewählte anlegen».'+
    qh('Die Liste bleibt gespeichert und gilt nach dem Abgleich auf allen Geräten. Jede neue Person bekommt ein Kürzel, ein Startpasswort und einen Wiederherstellungscode. Lehrlinge haben weniger Rechte. Wer schon angelegt ist, wird unter Benutzer bearbeitet.')+'</p>'+
    '<div class="teamlist">'+L.map(function(p){var u=teamUser(p),da=!!u,dis=da?' disabled':'';
      return '<div class="teamrow'+(da?' da':'')+'" data-tid="'+esc(p.id)+'"><input type="checkbox" data-tv="an"'+(da?' disabled':' checked')+' aria-label="Auswählen">'+
        '<input data-tv="vor" value="'+esc(p.vor||'')+'" placeholder="Vorname" aria-label="Vorname" autocomplete="off"'+dis+'><input data-tv="nach" value="'+esc(p.nach||'')+'" placeholder="Nachname" aria-label="Nachname" autocomplete="off"'+dis+'>'+
        '<select data-tv="rolle" aria-label="Rolle"'+dis+'><option value="user"'+(p.rolle!=='lehrling'?' selected':'')+'>Benutzer</option><option value="lehrling"'+(p.rolle==='lehrling'?' selected':'')+'>Lehrling</option></select>'+
        ortSelHTML('',da?(standortOf(u.id)||''):(p.ort||''),'data-tv="ort" aria-label="Standort"'+dis)+
        (da?'<span class="teamda">'+kzChipT(u,'Angelegt')+'angelegt</span>':'<button type="button" class="chip" data-act="tv-del" data-tid="'+esc(p.id)+'" aria-label="Aus der Liste entfernen">×</button>')+'</div>'}).join('')+'</div>'+
    '<div class="actions"><button type="button" class="btn" data-act="tv-add">'+I.plus+'Person</button><button type="button" class="btn primary" data-act="tv-anlegen">Ausgewählte anlegen</button></div><p class="err" id="teamErr" role="alert"></p></div>'};
teamAusListe=async function(){var err=$('#teamErr'),out=[],rows=[].slice.call(document.querySelectorAll('#app .teamrow')).filter(function(r){var c=r.querySelector('[data-tv="an"]');return c&&c.checked&&!c.disabled});
  if(!rows.length){if(err)err.textContent='Bitte mindestens eine Person auswählen.';return}
  if(!Sec.teamRaw){if(err)err.textContent='Bitte als Admin angemeldet sein.';return}
  clearTimeout(TV_T);var L=teamListe(),b=$('#app [data-act="tv-anlegen"]');if(b){b.disabled=true;b.textContent='Wird angelegt …'}
  for(var i=0;i<rows.length;i++){var p=L.filter(function(x){return x.id===rows[i].dataset.tid})[0];if(!p)continue;
    var vor=String(p.vor||'').trim().replace(/\s+/g,' '),nach=String(p.nach||'').trim().replace(/\s+/g,' '),rolle=p.rolle==='lehrling'?'lehrling':'user',name=vor+' '+nach,ort=anfBasen().indexOf(p.ort)>=0?p.ort:'';
    if(!vor||!nach){out.push({name:name.trim()||'(ohne Namen)',fehler:true});continue}if(teamVorhanden(vor,nach)){out.push({name:name,schon:true});continue}
    try{var kz=kzVorschlag(vor,nach,null),pw=startPw(),rc=Sec.recoveryCode(),c={};Object.assign(c,await Sec.newCred(pw,Sec.teamRaw),await Sec.newRecovery(rc,Sec.teamRaw));
      var u=newRec('benutzer',{name:name,email:'',role:rolle,disabled:false,sendMail:'',mail2:'',cred:c,mustChange:true,createdOn:Dev.id(),vorname:vor,nachname:nach,kuerzel:kz,standort:ort});
      await signUser(u);touch(u,{now:true});audit('Benutzer angelegt: '+name+' ('+kz+(rolle==='lehrling'?', Lehrling':'')+(ort?', '+ort:'')+')');out.push({name:name,kz:kz,pw:pw,rc:rc,rolle:rolle})}catch(e){console.warn(e);out.push({name:name,fehler:true})}}
  await usersToMeta();teamSpeichern(L,true);render();teamErgebnis(out)};
/* ---------- Abgleich über den Server: dieselben verschlüsselten Pakete wie beim Abgleich per Datei ----------
   Hochladen: alles seit dem letzten Hochladen (in Teilen zu 4 MB). Holen: alle neuen Pakete der anderen Geräte, der Reihe nach.
   Der Server speichert nur, was das Gerät verschlüsselt hat (Schlüssel des Teams); lesen kann er nichts. */
var SRV_PHP="<?php\n/* David’s APP: Abgleich über den Server (sync.php, Version 2).\n   Der Server speichert nur verschlüsselte Pakete der Geräte und verteilt sie an die anderen Geräte.\n   Lesen kann er sie nicht: Verschlüsselt wird auf dem Gerät mit dem Schlüssel des Teams.\n   Zugangscode: In dieser Datei steht nie der Code selbst, höchstens sein Fingerabdruck (SHA-256).\n   Ist unten keiner eingetragen, übernimmt der Server beim ersten Verbinden den Code des Admin-Geräts,\n   und zwar nur innert 3 Tagen nach dem Hochladen dieser Datei. Danach gilt nur noch dieser Code.\n   Für das Protokoll in der App merkt sich der Server pro Gerät, wann es zuletzt verbunden war,\n   bis zu welchem Paket es alles abgeholt hat (seq, geholt) und wann es zuletzt etwas gesendet hat. */\n\n$ZUGANG = '__ZUGANG__';                 /* Fingerabdruck des Zugangscodes; leer = Einrichtung durch das Admin-Gerät */\n$ORDNER = __DIR__ . '/servicemappe-daten';   /* hier liegen die Pakete; der Ordner wird vor dem Web gesperrt */\n$MAX_TAGE = 400;                        /* ältere Pakete werden gelöscht */\n$MAX_TEIL = 8 * 1048576;                /* höchstens 8 MB pro Teil */\n$EINRICHTEN_TAGE = 3;                   /* so lange nach dem Hochladen ist die Einrichtung offen */\n\nheader('Access-Control-Allow-Origin: *');\nheader('Access-Control-Allow-Headers: X-Token, X-Dev, X-Einrichten, Content-Type');\nheader('Access-Control-Allow-Methods: GET, POST, OPTIONS');\nheader('Cache-Control: no-store');\nif ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }\n\nfunction antwort($daten, $code = 200) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }\nfunction fehlerAntwort($code, $status, $text = '') { antwort(['fehler' => $text !== '' ? $text : $code, 'code' => $code], $status); }\nfunction jsonLesen($datei) { if (!file_exists($datei)) return []; $j = json_decode((string)file_get_contents($datei), true); return is_array($j) ? $j : []; }\nfunction jsonSchreiben($datei, $daten, $flags = 0) { file_put_contents($datei . '.neu', json_encode($daten, $flags)); rename($datei . '.neu', $datei); }\nfunction sperren($ordner) { $s = @fopen($ordner . '/sperre', 'c'); if ($s) flock($s, LOCK_EX); return $s; }\nfunction entsperren($s) { if ($s) { flock($s, LOCK_UN); fclose($s); } }\nfunction letzteSeq($idx) { return count($idx) ? (int)$idx[count($idx) - 1]['seq'] : 0; }\nfunction zugangLesen($datei) {\n  if (!file_exists($datei)) return '';\n  $t = (string)file_get_contents($datei); $p = strpos($t, \"\\n\");\n  $j = json_decode($p === false ? '' : substr($t, $p + 1), true);\n  return (is_array($j) && isset($j['hash']) && preg_match('/^[0-9a-f]{64}$/', $j['hash'])) ? $j['hash'] : '';\n}\n/* Pro Gerät: zuletzt verbunden, abgeholt bis (seq), zuletzt gesendet, verschlüsselte Geräte-Info */\nfunction geraetMerken($ordner, $gerat, $felder) {\n  if ($gerat === '' || strpos($gerat, 'app-') === 0) return;\n  $datei = $ordner . '/geraete.json'; $s = sperren($ordner);\n  $g = jsonLesen($datei); $e = (isset($g[$gerat]) && is_array($g[$gerat])) ? $g[$gerat] : [];\n  $e['zuletzt'] = time();\n  foreach ($felder as $k => $v) $e[$k] = $v;\n  $g[$gerat] = $e;\n  if (count($g) > 100) { uasort($g, function ($a, $b) { return (isset($b['zuletzt']) ? $b['zuletzt'] : 0) - (isset($a['zuletzt']) ? $a['zuletzt'] : 0); }); $g = array_slice($g, 0, 100, true); }\n  jsonSchreiben($datei, $g, JSON_FORCE_OBJECT);\n  entsperren($s);\n}\n\n$token = isset($_SERVER['HTTP_X_TOKEN']) ? (string)$_SERVER['HTTP_X_TOKEN'] : '';\n$gerat = isset($_SERVER['HTTP_X_DEV']) ? substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_SERVER['HTTP_X_DEV']), 0, 64) : '';\n$a = isset($_GET['a']) ? (string)$_GET['a'] : '';\n\n/* Datenordner anlegen und vor dem Web sperren */\nif (!is_dir($ORDNER)) @mkdir($ORDNER, 0700, true);\nforeach (['pakete', 'teile'] as $u) if (!is_dir($ORDNER . '/' . $u)) @mkdir($ORDNER . '/' . $u, 0700, true);\nif (!file_exists($ORDNER . '/.htaccess')) @file_put_contents($ORDNER . '/.htaccess', \"Require all denied\\nDeny from all\\n\");\nif (!is_dir($ORDNER . '/pakete') || !is_writable($ORDNER . '/pakete')) fehlerAntwort('ordner', 500);\n\n/* Zugang: Fingerabdruck aus dieser Datei, sonst der beim Einrichten gespeicherte */\n$zugangDatei = $ORDNER . '/zugang.php';\n$soll = preg_match('/^[0-9a-f]{64}$/', $ZUGANG) ? $ZUGANG : zugangLesen($zugangDatei);\n$ist = hash('sha256', $token);\nif ($soll === '') {\n  $einrichten = isset($_SERVER['HTTP_X_EINRICHTEN']) && $_SERVER['HTTP_X_EINRICHTEN'] === '1';\n  if (!$einrichten || strlen($token) < 20 || strlen($token) > 200 || $gerat === '')\n    fehlerAntwort('einrichten', 403, 'Der Server ist noch nicht eingerichtet: am Admin-Gerät (App ab 1.84) Adresse und Zugangscode speichern, dann «Verbindung testen».');\n  if (time() - filemtime(__FILE__) > $EINRICHTEN_TAGE * 86400)\n    fehlerAntwort('frist', 403, 'Die Einrichtung ist nur 3 Tage nach dem Hochladen offen: sync.php nochmals hochladen.');\n  $s = sperren($ORDNER);\n  $soll = zugangLesen($zugangDatei);\n  if ($soll === '') {\n    $soll = $ist;\n    file_put_contents($zugangDatei . '.neu', \"<?php http_response_code(404); exit; ?>\\n\" . json_encode(['hash' => $ist, 'am' => time(), 'dev' => $gerat]));\n    rename($zugangDatei . '.neu', $zugangDatei);\n  }\n  entsperren($s);\n}\nif (!hash_equals($soll, $ist)) { usleep(300000); fehlerAntwort('zugang', 403); }\n\n$indexDatei = $ORDNER . '/index.json';\n$geraeteDatei = $ORDNER . '/geraete.json';\n\nif ($a === 'ping') {\n  geraetMerken($ORDNER, $gerat, []);\n  antwort(['ok' => true, 'version' => 2, 'seq' => letzteSeq(jsonLesen($indexDatei)), 'zeit' => time()]);\n}\n\nif ($a === 'list') {\n  $nach = isset($_GET['nach']) ? max(0, (int)$_GET['nach']) : 0; $out = []; $idx = jsonLesen($indexDatei);\n  foreach ($idx as $e) { if ($e['seq'] > $nach) { $out[] = $e; if (count($out) >= 200) break; } }\n  geraetMerken($ORDNER, $gerat, ['seq' => min($nach, letzteSeq($idx))]);   /* bis hier hat das Gerät alles abgeholt */\n  antwort($out);\n}\n\nif ($a === 'get') {\n  $seq = isset($_GET['seq']) ? (int)$_GET['seq'] : 0; $f = $ORDNER . '/pakete/' . $seq . '.bin';\n  if ($seq < 1 || !file_exists($f)) fehlerAntwort('fehlt', 404);\n  geraetMerken($ORDNER, $gerat, ['geholt' => $seq]);   /* die Geräte holen der Reihe nach: alles davor ist durch */\n  header('Content-Type: application/octet-stream'); header('Content-Length: ' . filesize($f)); readfile($f); exit;\n}\n\nif ($a === 'put' && $_SERVER['REQUEST_METHOD'] === 'POST') {\n  $id = isset($_GET['id']) ? preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_GET['id']) : '';\n  $i = isset($_GET['i']) ? (int)$_GET['i'] : -1; $n = isset($_GET['n']) ? (int)$_GET['n'] : 0;\n  $anz = isset($_GET['anz']) ? (int)$_GET['anz'] : -1;\n  if ($id === '' || strlen($id) > 64 || $n < 1 || $n > 500 || $i < 0 || $i >= $n || $gerat === '') fehlerAntwort('anfrage', 400);\n  $daten = file_get_contents('php://input');\n  if ($daten === false || strlen($daten) === 0 || strlen($daten) > $MAX_TEIL) fehlerAntwort('groesse', 413);\n  $tDir = $ORDNER . '/teile/' . $id; if (!is_dir($tDir)) @mkdir($tDir, 0700, true);\n  file_put_contents($tDir . '/' . $i . '.part', $daten);\n  for ($k = 0; $k < $n; $k++) if (!file_exists($tDir . '/' . $k . '.part')) { geraetMerken($ORDNER, $gerat, []); antwort(['ok' => true, 'teil' => $i]); }\n  /* alle Teile da: zusammensetzen und eine fortlaufende Nummer vergeben */\n  $s = sperren($ORDNER);\n  $idx = jsonLesen($indexDatei); $seq = letzteSeq($idx) + 1;\n  $ziel = fopen($ORDNER . '/pakete/' . $seq . '.bin', 'wb'); $gesamt = 0;\n  for ($k = 0; $k < $n; $k++) { $teil = file_get_contents($tDir . '/' . $k . '.part'); $gesamt += strlen($teil); fwrite($ziel, $teil); @unlink($tDir . '/' . $k . '.part'); }\n  fclose($ziel); @rmdir($tDir);\n  $eintrag = ['seq' => $seq, 'dev' => $gerat, 'size' => $gesamt, 'at' => time()];\n  if ($anz >= 0 && $anz <= 1000000) $eintrag['anz'] = $anz;   /* nur die Anzahl Datensätze, nie der Inhalt */\n  $idx[] = $eintrag;\n  /* Aufräumen: alte Pakete und liegengebliebene Teile */\n  $grenze = time() - $MAX_TAGE * 86400; $behalten = [];\n  foreach ($idx as $e) { if ($e['at'] < $grenze && $e['seq'] !== $seq) @unlink($ORDNER . '/pakete/' . $e['seq'] . '.bin'); else $behalten[] = $e; }\n  jsonSchreiben($indexDatei, $behalten);\n  foreach (glob($ORDNER . '/teile/*', GLOB_ONLYDIR) ?: [] as $d) { if (filemtime($d) < time() - 86400) { foreach (glob($d . '/*') ?: [] as $f) @unlink($f); @rmdir($d); } }\n  entsperren($s);\n  geraetMerken($ORDNER, $gerat, ['gesendet' => $seq, 'gesendetAm' => time()]);\n  antwort(['ok' => true, 'seq' => $seq]);\n}\n\n/* Geräte-Info: vom Gerät verschlüsselt (Name, Version), der Server kann sie nicht lesen */\nif ($a === 'hallo' && $_SERVER['REQUEST_METHOD'] === 'POST') {\n  $daten = file_get_contents('php://input');\n  if ($daten === false || strlen($daten) < 10 || strlen($daten) > 16384 || $gerat === '' || strpos($gerat, 'app-') === 0) fehlerAntwort('anfrage', 400);\n  geraetMerken($ORDNER, $gerat, ['info' => base64_encode($daten), 'infoAm' => time()]);\n  antwort(['ok' => true]);\n}\n\n/* Übersicht für das Protokoll: welches Gerät hat was abgeholt */\nif ($a === 'status') {\n  geraetMerken($ORDNER, $gerat, []);\n  $idx = jsonLesen($indexDatei);\n  antwort(['ok' => true, 'version' => 2, 'seq' => letzteSeq($idx), 'zeit' => time(), 'geraete' => (object)jsonLesen($geraeteDatei), 'pakete' => array_slice($idx, -300)]);\n}\n\n/* Gerät aus der Übersicht nehmen (meldet es sich wieder, erscheint es von selbst) */\nif ($a === 'vergessen') {\n  $weg = isset($_GET['dev']) ? substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_GET['dev']), 0, 64) : '';\n  if ($weg === '') fehlerAntwort('anfrage', 400);\n  $s = sperren($ORDNER); $g = jsonLesen($geraeteDatei); unset($g[$weg]); jsonSchreiben($geraeteDatei, $g, JSON_FORCE_OBJECT); entsperren($s);\n  antwort(['ok' => true]);\n}\n\nfehlerAntwort('anfrage', 400);\n";
var SRV={busy:false,fehler:'',letzt:+lsGet('servicemappe.srvLast')||0,timer:null},SRV_DEV={id:'srv',name:'Server'};
function srvConf(){var s=settings();return {url:String(s.srvUrl||'').trim(),token:String(s.srvToken||''),auto:s.srvAuto!==false}}
function srvBereit(){var c=srvConf();return !!(c.url&&c.token)}
function srvUrlOk(u){return /^https:\/\/[^\s]+$/i.test(u)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(u)}
async function srvFetch(q,opt,conf){var c=conf||srvConf();opt=opt||{};var h={'X-Token':c.token,'X-Dev':Dev.id()};for(var k in (opt.headers||{}))h[k]=opt.headers[k];
  var ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=ctl?setTimeout(function(){ctl.abort()},opt.timeout||60000):null;
  try{var r=await fetch(c.url+(c.url.indexOf('?')>=0?'&':'?')+q,{method:opt.method||'GET',body:opt.body,headers:h,cache:'no-store',signal:ctl?ctl.signal:undefined});
    if(!r.ok){var j=null;try{j=await r.json()}catch(e){}throw new Error(j&&(j.code||j.fehler)?String(j.code||j.fehler):'http '+r.status)}return r}finally{if(tm)clearTimeout(tm)}}
function srvFehlerText(m){var T={zugang:'Der Zugangscode stimmt nicht.',einrichten:(isAdmin()?'Der Server ist noch nicht eingerichtet: Adresse und Zugangscode speichern, dann «Verbindung testen».':'Der Server ist noch nicht eingerichtet. Das macht der Admin an seinem Gerät.'),frist:'Die Einrichtung ist nur 3 Tage nach dem Hochladen der sync.php offen: sync.php nochmals hochladen.',ordner:'Auf dem Server fehlt das Schreibrecht.',groesse:'Ein Teil war zu gross für den Server.',fehlt:'Ein Paket fehlt auf dem Server.'};
  return T[m]||(/fetch|network|abort/i.test(m)?'Der Server ist nicht erreichbar.':m)}
function srvRuhig(){var a=document.activeElement;return !(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))&&!document.querySelector('#scrim h2')}
async function srvAbgleich(still){if(SRV.busy||!Auth.unlocked||!Auth.user||!srvBereit())return null;SRV.busy=true;var tx=0,rx=0,ok=false;
  try{if(!(SyncLog.get().srv||{}).rx)SyncLog.add(SRV_DEV,'rx',0);   /* der Server bekommt keine Team-Übergabe */
    var p=await QRS.pack('srv');
    if(p.count||p.ann){var id=newId(),B=p.bytes,CH=4*1048576,n=Math.max(1,Math.ceil(B.length/CH));
      for(var i=0;i<n;i++)await srvFetch('a=put&id='+encodeURIComponent(id)+'&i='+i+'&n='+n,{method:'POST',body:B.subarray(i*CH,Math.min(B.length,(i+1)*CH)),headers:{'Content-Type':'application/octet-stream'},timeout:300000});
      lsSet('servicemappe.qrSent.srv',String(p.maxTs));tx=p.count;SyncLog.add(SRV_DEV,'tx',tx)}
    for(var runde=0;runde<50;runde++){var nach=+lsGet('servicemappe.srvSeq')||0,L=await (await srvFetch('a=list&nach='+nach)).json();if(!Array.isArray(L)||!L.length)break;
      for(var j=0;j<L.length;j++){var e=L[j];if(/^app-\d+$/.test(String(e.dev||''))){try{await appSrvEintrag(e)}catch(x){console.warn('App-Paket '+e.seq,x)}lsSet('servicemappe.srvSeq',String(e.seq));continue}if(e.dev!==Dev.id()){try{var buf=new Uint8Array(await (await srvFetch('a=get&seq='+e.seq,{timeout:300000})).arrayBuffer());var res=await QRS.unpack(buf);rx+=(res&&res.merged)||0}
          catch(err){if(String(err&&err.message)!=='selbst')console.warn('Server-Paket '+e.seq,err)}}
        lsSet('servicemappe.srvSeq',String(e.seq))}
      if(L.length<200)break}
    try{await appSrvSenden()}catch(x){console.warn('App-Paket senden',x)}
    SyncLog.add(SRV_DEV,'rx',rx);ok=true;SRV.fehler='';SRV.letzt=Date.now();lsSet('servicemappe.srvLast',String(SRV.letzt));lsSet('servicemappe.srvInfo',JSON.stringify({tx:tx,rx:rx}));
    if(!still)toast('Server-Abgleich: '+tx+' gesendet, '+rx+' empfangen.')}
  catch(err){SRV.fehler=srvFehlerText(String(err&&err.message||err));if(!still)toast('Server-Abgleich: '+SRV.fehler)}
  finally{SRV.busy=false;try{updateSyncBtns()}catch(e){}var k=document.getElementById('srvCard');if(k){var d=document.createElement('div');d.innerHTML=srvKarteHTML();k.replaceWith(d.firstChild)}}
  return ok}
function srvAuto(){if(Auth.unlocked&&srvBereit()&&srvConf().auto&&navigator.onLine!==false&&!document.hidden&&srvRuhig())srvAbgleich(true)}
SRV.timer=setInterval(srvAuto,5*60000);
window.addEventListener('online',function(){setTimeout(srvAuto,2000)});
document.addEventListener('visibilitychange',function(){if(!document.hidden&&Date.now()-SRV.letzt>2*60000)setTimeout(srvAuto,1500)});
var openSessionV148=openSession;
openSession=async function(){var r=await openSessionV148.apply(this,arguments);setTimeout(srvAuto,3000);return r};
/* Admin › Geräte & Abgleich: Server einrichten; im Abgleich-Fenster: «Jetzt über Server» */
function srvKarteHTML(){var c=srvConf(),last=+lsGet('servicemappe.srvLast')||0,info={};try{info=JSON.parse(lsGet('servicemappe.srvInfo')||'{}')}catch(e){}
  var st=!srvBereit()?'Noch nicht eingerichtet.':(SRV.fehler?SRV.fehler:(last?'Zuletzt '+fmtStamp(last)+': '+(info.tx||0)+' gesendet, '+(info.rx||0)+' empfangen.':'Eingerichtet, noch kein Abgleich.'));
  return '<div class="card srvcard" id="srvCard"><h2>Abgleich über Server</h2><p class="hint" style="margin:0 0 8px">'+esc(st)+
    qh('Der Server speichert nur verschlüsselte Pakete und verteilt sie an die anderen Geräte; lesen kann er nichts. Einrichten: sync.php herunterladen (darin steht nur ein Fingerabdruck des Zugangscodes), auf den Webspace laden (PHP, HTTPS), Adresse hier eintragen, «Verbindung testen». Der Abgleich per Datei oder QR-Code bleibt daneben möglich.')+'</p>'+
    (isAdmin()?'<div class="grid"><label class="fld wide"><span class="lab">Server-Adresse</span><input id="srvUrl" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://www.beispiel.ch/app/sync.php" value="'+esc(c.url)+'"></label>'+
      '<label class="fld wide"><span class="lab">Zugangscode</span><input id="srvToken" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(c.token)+'"></label></div>'+
      '<label class="kechk"><input type="checkbox" id="srvAuto"'+(c.auto?' checked':'')+'> Automatisch abgleichen (alle 5 Minuten und beim Anmelden)</label>'+
      '<div class="actions"><button type="button" class="btn" data-act="srv-code">Neuer Zugangscode</button><button type="button" class="btn" data-act="srv-php">'+I.download+'sync.php</button><button type="button" class="btn" data-act="srv-save">Speichern</button><button type="button" class="btn" data-act="srv-test">Verbindung testen</button></div>':'')+
    (srvBereit()?'<div class="actions"><button type="button" class="btn primary" data-act="srv-jetzt"'+(SRV.busy?' disabled':'')+'>'+I.sync+(SRV.busy?'Läuft …':'Über Server abgleichen')+'</button><button type="button" class="btn" data-act="abg-protokoll">'+I.doc+'Protokoll</button></div>':'')+'</div>'}
function srvFelder(){return {url:String(($('#srvUrl')||{}).value||'').trim(),token:String(($('#srvToken')||{}).value||'').trim(),auto:!!($('#srvAuto')&&$('#srvAuto').checked)}}
function srvNeuerCode(){var b=new Uint8Array(24);crypto.getRandomValues(b);return Array.prototype.map.call(b,function(x){return 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x%56]}).join('')}
function srvSpeichern(f){if(f.url&&!srvUrlOk(f.url)){toast('Die Adresse muss mit https:// beginnen.');return false}if(f.token&&f.token.length<20){toast('Der Zugangscode braucht mindestens 20 Zeichen.');return false}
  var st=settings();st.srvUrl=f.url;st.srvToken=f.token;st.srvAuto=f.auto;saveSettings(st);audit('Abgleich über Server: '+(f.url?f.url:'ausgeschaltet'));return true}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="srv-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='srv-jetzt'){b.disabled=true;await srvAbgleich(false);return}
  if(!isAdmin())return;var f=srvFelder();
  if(act==='srv-code'){var t=$('#srvToken');if(t){if(t.value&&!window.confirm('Neuen Zugangscode erzeugen? Danach muss auch sync.php auf dem Server neu hochgeladen werden.'))return;t.value=srvNeuerCode()}return}
  if(act==='srv-php'){if(!f.token||f.token.length<20){f.token=srvNeuerCode();var t2=$('#srvToken');if(t2)t2.value=f.token}if(!srvSpeichern(f))return;
    if(await saveFile('sync.php',SRV_PHP.replace("'__ZUGANG__'","'"+(await srvHash(f.token))+"'"),'text/plain'))toast('sync.php gespeichert. Auf den Webspace laden (die alte ersetzen), dann «Verbindung testen».');return}
  if(act==='srv-save'){if(srvSpeichern(f)){toast('Gespeichert');var k=$('#srvCard');if(k){var d=document.createElement('div');d.innerHTML=srvKarteHTML();k.replaceWith(d.firstChild)}}return}
  if(act==='srv-test'){if(!f.url||!f.token){toast('Bitte Adresse und Zugangscode eintragen.');return}if(!srvUrlOk(f.url)){toast('Die Adresse muss mit https:// beginnen.');return}
    b.disabled=true;try{var j=await (await srvFetch('a=ping',{timeout:20000},f)).json();toast(j&&j.ok?'Verbindung in Ordnung.':'Unerwartete Antwort vom Server.')}catch(e){toast(srvFehlerText(String(e&&e.message||e)))}b.disabled=false}});
var admTilesHTMLV148=admTilesHTML;
admTilesHTML=function(head,T){try{if(isAdmin())setTimeout(teamErgaenzen,0)}catch(e){}if(Array.isArray(T)&&S.admSub==='geraete'){T=T.map(function(x){return x.id==='geraete'?Object.assign({},x,{html:srvKarteHTML()+(x.html||'')}):x})}return admTilesHTMLV148.apply(this,[head,T])};
var qrsOpenV148=QRS.open;
QRS.open=function(){var r=qrsOpenV148.apply(this,arguments);try{if(srvBereit()){var h=document.querySelector('#scrim h2');if(h&&!document.getElementById('srvNote')){var last=+lsGet('servicemappe.srvLast')||0;
  h.insertAdjacentHTML('afterend','<div class="note srvnote" id="srvNote"><span><b>Über Server</b>'+(srvConf().auto?' <span>(automatisch)</span>':'')+'<b>:</b> '+(SRV.fehler?esc(SRV.fehler):(last?'zuletzt verbunden '+esc(fmtStamp(last)):'noch nie verbunden'))+'</span><button type="button" class="btn sm primary" data-act="srv-jetzt">Über Server abgleichen</button></div>')}}}catch(e){console.warn(e)}return r};
/* ===== ab 1.50: Android-App (Capacitor): Dateien speichern und teilen über Android; Sicherheits-Merkblatt mit den Spezialfunktionen ===== */
/* ---------- In der Android-App (Capacitor) ----------
   Capacitor stellt window.Capacitor bereit; die Plugins Filesystem und Share stehen unter Capacitor.Plugins, ohne zusätzliches Skript.
   Speichern: in den Ordner «Documents › Davids APP» des Handys (sonst Teilen-Dialog). Teilen: über den Teilen-Dialog von Android.
   Im Browser ändert sich nichts. */
function capNativ(){try{var C=window.Capacitor;if(!C)return false;
  if(typeof C.isNativePlatform==='function')return !!C.isNativePlatform();
  if(typeof C.getPlatform==='function')return C.getPlatform()!=='web';
  return !!window.androidBridge}catch(e){return false}}
function capPlugin(n){try{return (window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins[n])||null}catch(e){return null}}
function capHat(n){var C=window.Capacitor;if(!C)return false;if(capPlugin(n))return true;
  try{return Array.isArray(C.PluginHeaders)&&C.PluginHeaders.some(function(h){return h&&h.name===n})}catch(e){return false}}
function capRufen(n,m,o){var p=capPlugin(n),C=window.Capacitor;
  try{if(p&&typeof p[m]==='function')return Promise.resolve(p[m](o||{}));
    if(C&&typeof C.nativePromise==='function')return C.nativePromise(n,m,o||{})}catch(e){return Promise.reject(e)}
  return Promise.reject(new Error(n+'.'+m+' ist nicht verfügbar'))}
async function capB64(data,mime){var blob=data instanceof Blob?data:new Blob([data],{type:mime||'application/octet-stream'}),buf=new Uint8Array(await blob.arrayBuffer()),s='',CH=0x8000;
  for(var i=0;i<buf.length;i+=CH)s+=String.fromCharCode.apply(null,buf.subarray(i,i+CH));return btoa(s)}
function capName(n){return String(n||'Datei').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,'_').replace(/^[.\s]+/,'').slice(0,120)||'Datei'}
function capAbbruch(e){return /cancel|abgebrochen/i.test(String(e&&(e.message||e)))}
var CAP_ORDNER='Davids APP',capGespeichert=0;
async function capZwischen(name,b64){var w=await capRufen('Filesystem','writeFile',{path:'teilen/'+capName(name),data:b64,directory:'CACHE',recursive:true});return w&&w.uri}
/* Teilen-Dialog von Android (für navigator.share) */
async function capTeilen(d){d=d||{};var uris=[],files=d.files?Array.prototype.slice.call(d.files):[];
  for(var i=0;i<files.length;i++){var f=files[i];uris.push(await capZwischen(f.name||('Datei '+(i+1)),await capB64(f,f.type)))}
  var o={dialogTitle:'Teilen'};if(d.title)o.title=String(d.title);if(d.text)o.text=String(d.text);if(d.url)o.url=String(d.url);if(uris.length)o.files=uris;
  try{await capRufen('Share','share',o)}catch(e){if(capAbbruch(e)){var ab=new Error('Abgebrochen');ab.name='AbortError';throw ab}throw e}}
/* Ablegen in «Documents › Davids APP». Gibt es den Namen schon (z. B. nach einer Neuinstallation), mit Zeitstempel. */
async function capAblegen(name,b64){
  try{await capRufen('Filesystem','writeFile',{path:CAP_ORDNER+'/'+name,data:b64,directory:'DOCUMENTS',recursive:true});return true}catch(e){
    try{var n2=name.replace(/(\.[^.]*)?$/,function(x){return ' '+new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')+(x||'')});
      await capRufen('Filesystem','writeFile',{path:CAP_ORDNER+'/'+n2,data:b64,directory:'DOCUMENTS',recursive:true});return true}catch(e2){console.warn('Ablegen in Documents nicht möglich',e,e2);return false}}}
var saveFileV149=saveFile;
saveFile=async function(name,data,mime){if(!capNativ()||!capHat('Filesystem'))return saveFileV149.apply(this,arguments);
  var nm=capName(name);
  try{var b64=await capB64(data,mime);
    if(await capAblegen(nm,b64)){capGespeichert=Date.now();return true}
    if(!capHat('Share')){toast('Die Datei liess sich nicht speichern.');return false}
    var uri=await capZwischen(nm,b64);
    try{await capRufen('Share','share',{title:nm,files:[uri],dialogTitle:'Speichern oder teilen'});return true}catch(e){if(capAbbruch(e))return false;throw e}
  }catch(e){console.warn(e);toast('Die Datei liess sich nicht speichern.');return false}};
/* Sicherungskopie beim App-Update: in der Android-App ebenfalls über saveFile */
if(typeof auDownload==='function'){var auDownloadV149=auDownload;auDownload=function(name,u8){if(!capNativ())return auDownloadV149.apply(this,arguments);saveFile(name,u8,'text/html');return true}}
/* Nach dem Speichern sagt die Meldung, in welchem Ordner die Datei liegt */
var toastV149=toast;
toast=function(msg){if(typeof msg==='string'&&capGespeichert&&Date.now()-capGespeichert<3000&&capNativ()){
    msg=msg.replace(/ ?\((?:im )?Download-Ordner\)/,'').replace(/ im Download-Ordner/,'');
    if(msg.indexOf('Documents')<0)msg+=' · Ordner: Documents › '+CAP_ORDNER}
  return toastV149.call(this,msg)};
/* Die Android-WebView kennt navigator.share nicht: über das Share-Plugin nachbilden. So gibt es «Teilen» und den Mail-Anhang wie im Browser am Handy. */
function capTeilenEinrichten(){if(!capNativ()||!capHat('Share')||!capHat('Filesystem')||navigator.share)return false;
  try{Object.defineProperty(navigator,'share',{configurable:true,writable:true,value:function(d){return capTeilen(d)}})}catch(e){try{navigator.share=function(d){return capTeilen(d)}}catch(x){}}
  try{Object.defineProperty(navigator,'canShare',{configurable:true,writable:true,value:function(d){return !!d&&!!((d.files&&d.files.length)||d.text||d.title||d.url)}})}catch(e){try{navigator.canShare=function(d){return !!d}}catch(x){}}
  return !!navigator.share}
capTeilenEinrichten();
if(capNativ()){try{document.documentElement.classList.add('app-android')}catch(e){}}
/* Statusleiste in der Android-App: dunkle Symbole auf hellem Design, helle auf dunklem (folgt dem gewählten Design der App) */
function capBalken(){if(!capNativ()||!capHat('SystemBars'))return;
  try{var c=getComputedStyle(document.documentElement).getPropertyValue('--plate-a').trim();if(!c){var m=document.querySelector('meta[name="theme-color"]');c=String(m&&m.getAttribute('content')||'')}
    var r,g,b,x=/^#?([0-9a-f]{6})$/i.exec(c),y;if(x){var n=parseInt(x[1],16);r=n>>16&255;g=n>>8&255;b=n&255}else if((y=/rgba?\((\d+)\D+(\d+)\D+(\d+)/.exec(c))){r=+y[1];g=+y[2];b=+y[3]}else return;
    capRufen('SystemBars','setStyle',{style:(0.299*r+0.587*g+0.114*b)>150?'LIGHT':'DARK'}).catch(function(){})}catch(e){}}
if(capNativ()){try{var _tc=document.querySelector('meta[name="theme-color"]');if(_tc&&window.MutationObserver)new MutationObserver(function(){setTimeout(capBalken,30)}).observe(_tc,{attributes:true,attributeFilter:['content']});
    if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){setTimeout(capBalken,60)})}catch(e){}
  setTimeout(capBalken,0)}
/* ---------- Neues Gerät: Server-Zugang kommt mit der Einladung, Einstellungen erst nach dem ersten Abgleich ----------
   Vor dem Anmelden gibt es keinen Abgleich: Die Daten sind mit dem Teamschlüssel verschlüsselt, den erst die Anmeldung öffnet.
   Ist der Server eingerichtet, enthält die Einladung (Einladung_….txt / QR) Adresse und Zugangscode. Nach der ersten Admin-Anmeldung auf dem
   neuen Gerät liegt der Zugang nur auf diesem Gerät (servicemappe.srvLokal) und der Abgleich holt alles vom Server. Mit den Einstellungen kommt
   der Zugang dann regulär; die lokale Kopie wird gelöscht.
   Schutz: Ein beigetretenes Gerät ohne Einstellungen und ohne ersten Abgleich speichert keine Einstellungen. Sonst wären sie neuer als die
   echten und würden sie auf allen Geräten überschreiben (die Einstellungen sind ein einziger Datensatz). */
var GER_BEIGETRETEN=false,INV_SRV=null;
function geraetWartetAufAbgleich(){try{if(!GER_BEIGETRETEN)return false;var s=Store.cases.get('settings');if(s&&!s.deleted)return false;
  if(+lsGet('servicemappe.srvLast')>0)return false;
  return !SyncLog.list().some(function(e){return e.id!=='srv'&&(e.rx||0)>0})}catch(e){return false}}
var saveSettingsV149=saveSettings;
saveSettings=function(v){if(geraetWartetAufAbgleich()){setTimeout(function(){toast('Dieses Gerät ist neu: Einstellungen erst nach dem ersten Abgleich ändern.')},60);return false}
  return saveSettingsV149.apply(this,arguments)};
function srvLokal(){try{var o=JSON.parse(lsGet('servicemappe.srvLokal')||'null');return o&&o.url&&o.token?o:null}catch(e){return null}}
var srvConfV149=srvConf;
srvConf=function(){var c=srvConfV149();if(c.url&&c.token)return c;var l=srvLokal();return l?{url:String(l.url),token:String(l.token),auto:l.auto!==false,lokal:true}:c};
var srvAbgleichV149=srvAbgleich;
srvAbgleich=async function(){var r=await srvAbgleichV149.apply(this,arguments);
  try{var c=srvConfV149();if(c.url&&c.token&&srvLokal())localStorage.removeItem('servicemappe.srvLokal')}catch(e){}
  return r};
var srvSpeichernV149=srvSpeichern;
srvSpeichern=function(f){if(!geraetWartetAufAbgleich())return srvSpeichernV149.apply(this,arguments);
  if(!f.url||!f.token){toast('Bitte Adresse und Zugangscode vom Admin-Gerät eintragen.');return false}
  if(!srvUrlOk(f.url)){toast('Die Adresse muss mit https:// beginnen.');return false}
  if(f.token.length<20){toast('Der Zugangscode braucht mindestens 20 Zeichen.');return false}
  lsSet('servicemappe.srvLokal',JSON.stringify({url:f.url,token:f.token,auto:f.auto!==false}));
  setTimeout(function(){srvAbgleich(false)},80);return true};
var srvKarteHTMLV149=srvKarteHTML;
srvKarteHTML=function(){var h=srvKarteHTMLV149.apply(this,arguments);if(!geraetWartetAufAbgleich())return h;
  h=h.replace('<h2>Abgleich über Server</h2>','<h2>Abgleich über Server</h2><div class="note gold" style="margin:0 0 10px">Neues Gerät: Adresse und Zugangscode wie auf dem Admin-Gerät eintragen und «Speichern». Alles andere kommt mit dem ersten Abgleich. Hier keinen neuen Zugangscode und kein neues sync.php erstellen.</div>');
  return h.replace('<button type="button" class="btn" data-act="srv-code">Neuer Zugangscode</button>','').replace(/<button type="button" class="btn" data-act="srv-php">[\s\S]*?<\/button>/,'')};
var inviteCodeV149=inviteCode;
inviteCode=async function(){var c=await inviteCodeV149.apply(this,arguments);
  try{var k=srvConf();if(!(k.url&&k.token))return c;var o=JSON.parse(TD.decode(b64ud(c.slice(5))));o.srv={u:k.url,k:k.token};return 'SMPI1'+b64ue(TE.encode(JSON.stringify(o)))}catch(e){return c}};
var applyInviteTextV149=applyInviteText;
applyInviteText=function(txt){var r=applyInviteTextV149.apply(this,arguments);
  try{var s=r&&LOCK.invite&&LOCK.invite.srv;INV_SRV=s&&s.u&&s.k?{url:String(s.u),token:String(s.k)}:null}catch(e){INV_SRV=null}return r};
var openSessionV149=openSession;
openSession=async function(){var r=await openSessionV149.apply(this,arguments);
  try{var a2=await DB.get('meta','auth2');GER_BEIGETRETEN=!!(a2&&a2.joined)}catch(e){GER_BEIGETRETEN=false}
  try{var s=INV_SRV;INV_SRV=null;
    if(s&&GER_BEIGETRETEN&&!srvBereit()&&srvUrlOk(s.url)&&s.token.length>=20){lsSet('servicemappe.srvLokal',JSON.stringify({url:s.url,token:s.token,auto:true}));
      setTimeout(function(){srvAbgleich(true).then(function(){try{refreshView()}catch(e){}})},700)}}catch(e){}
  return r};
/* ---------- Sicherheits-Merkblatt: Spezialfunktionen für den Admin ---------- */
function merkblattSpezial(o,abs,p,bullets){function sub(t){o.need(40);o.y-=6;o.text(t,o.L,10.5,true,o.ink);o.y-=16}
  abs('Spezialfunktionen für den Admin');
  p('Diese Funktionen sind mit den Versionen 1.41 bis 1.50 dazugekommen. Die meisten erreicht nur der Admin.');
  sub('Mitarbeiter anlegen und verwalten');
  bullets(['Admin › Mitarbeiter › Mitarbeiter anlegen: Die Vorauswahl ist eine gespeicherte Liste mit Vorname, Nachname, Rolle und Standort. Ergänzen, korrigieren, dann «Ausgewählte anlegen».',
    'Jede neue Person bekommt ein Kürzel (aus Vor- und Nachname, eindeutig), ein Startpasswort und einen Wiederherstellungscode. Beides persönlich übergeben; die Datei «Zugänge» nach dem Verteilen löschen.',
    'Erste Anmeldung: Vor- und Nachname und Startpasswort. Danach verlangt die App sofort ein eigenes Passwort; das Startpasswort gilt dann nicht mehr.',
    'Neues Gerät für eine Person: zuerst das Team aufs Gerät holen, mit «Aus Backup wiederherstellen» oder dem QR-Code (Admin › Abgleich & Geräte › «QR-Code zeigen», dort einmal das Admin-Passwort). Dann bei der Anmeldung «Neuer Mitarbeiter»: Generalschlüssel eingeben, die Person wählt ihr Passwort selbst. Nach dem QR-Code geht es auch direkt im Fenster «Gerät eingerichtet». Danach kurz der erste Abgleich.',
    'Gerät zurücksetzen (Anmeldeseite) löscht alles auf dem Gerät, auch die Gerätekennung. Nicht abgeglichene Änderungen gehen verloren.',
    'Standort pro Person: bestimmt die Auswahl im Kalender und die Auswertung pro Standort.',
    'Rollen: Admin (alles), Benutzer (Alltag), Lehrling (keine Rechnungen versenden, kein E-Mail-Bereich, keine Anrufe, keine Löschungen, keine Einstellungen). Wer geht: Konto sperren, nicht löschen.',
    'Die Bereiche Laden, Service und Büro bestimmen nur die Ansicht, nicht die Rechte.']);
  sub('Kürzel richtig lesen');
  bullets(['Vorne farbig: wer verantwortlich ist. Beim Servicegang das ganze Team, bis drei Personen; die erste ist verantwortlich.',
    'Hinten grau, zum Beispiel (EP 26.11.): wer den Auftrag oder den Eintrag erfasst hat, und wann.',
    'Verantwortlich wählt man oben im Auftrag per Kürzel. «Automatisch» heisst: wer den nächsten Servicegang hat.']);
  sub('Servicegänge und Kalender');
  bullets(['Neu erfassen › Servicegang: jetzt beginnen (Service-Auftrag, ausführlich, Werkstatt, Installation), später mit Termin planen oder offene Servicegänge nach Mitarbeiter filtern.',
    'Mehrere Techniker: «Mit dabei» in «Termine verteilen», beim Planen oder im Servicegang unter «Wer geht?». Alle sehen den Termin unter «Meine Termine»; Terminkonflikte gelten für alle.',
    'Ein ausführlicher Servicegang oder eine Installation lässt sich vor der Unterschrift auf das Formular «Service-Auftrag» umstellen; Erfasstes bleibt.',
    'Kalendereintrag: kurzer Text mit Datum, Zeit (auch ungefähr ~), Standort und «für wen». «Auftrag daraus erstellen» übernimmt Text und Datum; der Eintrag zeigt danach, in welchen Auftrag er umgewandelt wurde.',
    'Bereich Laden: Es öffnen sich nur Werkstattreparaturen. Einsätze vor Ort plant das Büro.']);
  sub('Kunden: Geräte, Adressen, Schemas');
  bullets(['Kundengeräte stehen im Auftrag und beim Kunden, miteinander verknüpft. Gekaufte Geräte kommen nach der Übergabe dazu.',
    'Weitere Adressen, zum Beispiel ein Zweitwohnsitz: Im Auftrag wählt man den Einsatzort. Formulare nennen ihn, die Rechnung geht an die Hauptadresse.',
    'Schemas und Pläne lädt nur der Admin hoch: jedes Format, bis 60 MB, je einer Adresse zugeordnet. Alle anderen laden sie nur herunter. Grosse Dateien verlangsamen den Abgleich.']);
  sub('Abgleich über den Server');
  bullets(['Einrichten unter Admin › Abgleich & Geräte › Abgleich über Server: Adresse eintragen, «sync.php» herunterladen (darin steht nur ein Fingerabdruck des Zugangscodes, nicht der Code selbst), auf den Webspace laden (PHP, HTTPS), dann «Verbindung testen».',
    'Der Server bekommt nur verschlüsselte Pakete (Schlüssel des Teams) und kann nichts lesen. Er löscht Pakete nach 400 Tagen.',
    'Die Geräte gleichen beim Anmelden und alle 5 Minuten ab, aber nicht, während jemand tippt. «Jetzt abgleichen» geht jederzeit, auch im Abgleich-Fenster.',
    'Protokoll › «Über Server: Wer hat was bekommen»: pro Gerät, wann es zuletzt verbunden war und ob es alle Pakete abgeholt hat. Ein Gerät, das nicht mehr gebraucht wird, dort entfernen.',
    'Neues Gerät: Der QR-Code (Admin › Abgleich & Geräte › «QR-Code zeigen») enthält den Server-Zugang. Ein Backup enthält ihn in den Einstellungen; fehlt er, lässt er sich im Fenster «Abgleich» eintippen. Nach der ersten Admin-Anmeldung auf dem neuen Gerät kommen alle Daten von selbst. Vorher gibt es keinen Abgleich, weil die Daten erst mit einer Anmeldung lesbar werden.',
    'Ein neues Gerät speichert Einstellungen erst nach dem ersten Abgleich. So überschreibt es nicht die echten Einstellungen der anderen Geräte.',
    'Verdacht, dass der Zugangscode bekannt ist: «Neuer Zugangscode», sync.php neu herunterladen und hochladen, dann auf allen Geräten einmal abgleichen.',
    'Fällt der Server aus, bleibt der Abgleich per Datei oder QR-Code. Admingeräte 1 und 2 trotzdem regelmässig direkt miteinander abgleichen.']);
  sub('Inhaberprotokoll');
  bullets(['Zeichnet jede Anmeldung, jeden Fehlversuch und alle Änderungen im Admin-Konto auf: Benutzer, Einstellungen, Löschungen.',
    'Jeder Eintrag ist für den Inhaber verschlüsselt. Lesen kann ihn nur, wer den Wiederherstellungsschlüssel des Inhabers (16 Ziffern) hat, auch der Admin nicht.',
    'Einrichten und herunterladen: Admin › Inhaberprotokoll, Schlüssel eingeben. Es gibt nur eine CSV-Datei, keine Anzeige in der App. Auch das Herunterladen steht im Protokoll.',
    'Erfasst wird erst ab der Einrichtung. Fehlversuche bei gesperrter App warten verschlüsselt auf dem Gerät, bis sich jemand anmeldet.']);
  sub('Android-App');
  bullets(['Die Android-App enthält dieselbe App wie die HTML-Datei. Ihre Daten liegen im geschützten Speicher der App, nicht im Browser, und gehen nicht in die Google-Sicherung. Ein neues Handy bekommt die Daten über den Abgleich.',
    'Gespeicherte Dateien (PDF, Backup, Listen) liegen im Ordner «Documents › Davids APP» des Handys. «Teilen» öffnet den Teilen-Dialog von Android, zum Beispiel für eine E-Mail mit Anhang.',
    'Installieren: APK aufs Handy laden und öffnen, einmal «Installation aus dieser Quelle erlauben».',
    'Neue App-Version: kommt mit dem Abgleich (Frage «Installieren?») oder von Hand unter Einstellungen › App-Version (PIN nur, wenn festgelegt). Eine neue APK braucht es nur, wenn sich der Android-Teil ändert. Sie wird über die alte installiert, die Daten bleiben.',
    'Die APK ist mit dem Signierschlüssel der Firma unterschrieben. Ihn sicher aufbewahren (Passwortmanager und eine Kopie offline). Ohne ihn lässt sich die App nur noch deinstallieren und neu einrichten.',
    'Vor dem Deinstallieren immer zuerst abgleichen: Deinstallieren löscht die Daten auf dem Gerät.']);
  sub('Checkliste für den Admin (monatlich)');
  bullets(['Ordner-Backup machen (Daten & Archiv) und sicher ablegen.','Admingeräte 1 und 2 miteinander abgleichen.','Server-Abgleich: «Zuletzt» prüfen, Fehlermeldungen klären.',
    'Benutzer prüfen: Wer gegangen ist, sperren. Lehrlinge nach der Lehre auf Benutzer umstellen.','Mit dem Inhaber das Inhaberprotokoll durchsehen (Fehlversuche, Änderungen).'])}

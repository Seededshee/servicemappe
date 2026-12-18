/* David’s APP: Kontaktformular für die eigene Webseite (gemeinfrei, The Unlicense).
   Einbau:  <div id="davidsapp-formular"></div>
            <script src="https://ihre-domain.ch/sync.php?a=formular-js" async></script>
   Optional am div: data-sprache="de|en|fr|it". Die Angaben werden im Browser des Besuchers mit dem öffentlichen
   Schlüssel der Firma verschlüsselt (RSA-OAEP und AES-256-GCM). Der Server speichert nur Datensalat;
   lesen kann sie nur David’s APP. */
(function () {
  'use strict';
  var me = document.currentScript;
  var SRV = ((me && me.src) || location.href).replace(/[?#].*$/, '');
  var T = {
    de: { name: 'Name', firma: 'Firma', email: 'E-Mail', tel: 'Telefon', strasse: 'Strasse und Nr.', plz: 'PLZ', ort: 'Ort', anliegen: 'Ihr Anliegen', termin: 'Wunschtermin', zeit: 'Tageszeit',
      egal: 'egal', vorm: 'vormittags', nachm: 'nachmittags', opt: 'freiwillig', einw: 'Ich bin einverstanden, dass meine Angaben zur Bearbeitung der Anfrage gespeichert werden.', ds: 'Datenschutz',
      senden: 'Absenden', sendet: 'Wird verschlüsselt gesendet …', dank: 'Vielen Dank! Ihre Anfrage ist bei uns angekommen. Wir melden uns so bald wie möglich.',
      fName: 'Bitte Ihren Namen eintragen.', fKontakt: 'Bitte E-Mail oder Telefon angeben.', fMail: 'Die E-Mail-Adresse stimmt nicht.', fText: 'Bitte Ihr Anliegen beschreiben.', fEinw: 'Bitte das Einverständnis bestätigen.',
      fNetz: 'Das Senden hat nicht geklappt. Bitte später nochmals versuchen oder anrufen.', fAus: 'Das Formular ist zurzeit nicht verfügbar.', fHttps: 'Das Formular braucht eine sichere Verbindung (https).', sicher: 'Verschlüsselt übertragen' },
    en: { name: 'Name', firma: 'Company', email: 'Email', tel: 'Phone', strasse: 'Street and no.', plz: 'Postcode', ort: 'City', anliegen: 'Your request', termin: 'Preferred date', zeit: 'Time of day',
      egal: 'any time', vorm: 'morning', nachm: 'afternoon', opt: 'optional', einw: 'I agree that my details are stored to handle this request.', ds: 'Privacy policy',
      senden: 'Send', sendet: 'Sending encrypted …', dank: 'Thank you! Your request has reached us. We will get back to you as soon as possible.',
      fName: 'Please enter your name.', fKontakt: 'Please give an email address or phone number.', fMail: 'The email address is not valid.', fText: 'Please describe your request.', fEinw: 'Please confirm your consent.',
      fNetz: 'Sending did not work. Please try again later or call us.', fAus: 'The form is not available at the moment.', fHttps: 'The form needs a secure connection (https).', sicher: 'Sent encrypted' },
    fr: { name: 'Nom', firma: 'Entreprise', email: 'E-mail', tel: 'Téléphone', strasse: 'Rue et n°', plz: 'NPA', ort: 'Localité', anliegen: 'Votre demande', termin: 'Date souhaitée', zeit: 'Moment',
      egal: 'peu importe', vorm: 'le matin', nachm: 'l’après-midi', opt: 'facultatif', einw: 'J’accepte que mes données soient enregistrées pour traiter cette demande.', ds: 'Protection des données',
      senden: 'Envoyer', sendet: 'Envoi chiffré …', dank: 'Merci ! Votre demande nous est bien parvenue. Nous vous répondrons dès que possible.',
      fName: 'Veuillez indiquer votre nom.', fKontakt: 'Veuillez indiquer un e-mail ou un téléphone.', fMail: 'L’adresse e-mail n’est pas valable.', fText: 'Veuillez décrire votre demande.', fEinw: 'Veuillez confirmer votre accord.',
      fNetz: 'L’envoi n’a pas fonctionné. Veuillez réessayer plus tard ou nous appeler.', fAus: 'Le formulaire n’est pas disponible pour le moment.', fHttps: 'Le formulaire nécessite une connexion sécurisée (https).', sicher: 'Transmis de façon chiffrée' },
    it: { name: 'Nome', firma: 'Ditta', email: 'E-mail', tel: 'Telefono', strasse: 'Via e n.', plz: 'NPA', ort: 'Località', anliegen: 'La sua richiesta', termin: 'Data desiderata', zeit: 'Momento',
      egal: 'indifferente', vorm: 'mattina', nachm: 'pomeriggio', opt: 'facoltativo', einw: 'Acconsento che i miei dati vengano salvati per trattare la richiesta.', ds: 'Protezione dei dati',
      senden: 'Invia', sendet: 'Invio cifrato …', dank: 'Grazie! La sua richiesta ci è arrivata. La contatteremo al più presto.',
      fName: 'Indichi il suo nome.', fKontakt: 'Indichi un’e-mail o un telefono.', fMail: 'L’indirizzo e-mail non è valido.', fText: 'Descriva la sua richiesta.', fEinw: 'Confermi il suo consenso.',
      fNetz: 'L’invio non è riuscito. Riprovi più tardi o ci chiami.', fAus: 'Il modulo non è disponibile al momento.', fHttps: 'Il modulo richiede una connessione sicura (https).', sicher: 'Trasmesso in modo cifrato' }
  };
  function sprache(el) {
    var l = String(el.getAttribute('data-sprache') || document.documentElement.lang || navigator.language || 'de').slice(0, 2).toLowerCase();
    return T[l] ? l : 'en';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function b64d(s) { var r = atob(s), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  async function umschlag(spki, kid, obj) {
    var pub = await crypto.subtle.importKey('spki', b64d(spki), { name: 'RSA-OAEP', hash: 'SHA-1' }, false, ['encrypt']);
    var key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    var k = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', key));
    return { v: 1, kid: kid, k: b64(k), iv: b64(iv), c: b64(c) };
  }
  var CSS = ':host{display:block}*{box-sizing:border-box}.f{font:inherit;color:inherit;max-width:620px}' +
    '.intro{margin:0 0 12px}h3{margin:0 0 8px;font-size:1.2em}label{display:block;margin:12px 0 4px;font-weight:600}label small{font-weight:400;opacity:.7}' +
    'input,textarea,select{width:100%;padding:10px 12px;border:1px solid #b6c6c9;border-radius:9px;font:inherit;background:#fff;color:#16323a}textarea{min-height:120px;resize:vertical}' +
    'input:focus,textarea:focus,select:focus{outline:2px solid var(--fa,#1d5f66);outline-offset:1px;border-color:transparent}' +
    '.z{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.z3{display:grid;grid-template-columns:2fr 1fr 2fr;gap:0 12px}@media(max-width:560px){.z,.z3{grid-template-columns:1fr}}' +
    '.chk{display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:14px}.chk input{width:auto;margin-top:4px}' +
    'button{margin-top:16px;background:var(--fa,#1d5f66);color:#fff;border:0;border-radius:999px;padding:12px 24px;font:inherit;font-weight:600;cursor:pointer}button[disabled]{opacity:.6;cursor:default}' +
    '.st{margin-top:12px;min-height:1.2em}.err{color:#a3311f}.ok{padding:14px 16px;border-radius:12px;background:#e7f4ec;color:#145c33}.sic{font-size:.85em;opacity:.7;margin-top:10px}' +
    '.hp{position:absolute!important;left:-10000px!important;width:1px;height:1px;overflow:hidden}a{color:var(--fa,#1d5f66)}';
  function baue(el) {
    if (el.__davidsapp) return; el.__davidsapp = true;
    var t = T[sprache(el)], root = el.attachShadow ? el.attachShadow({ mode: 'open' }) : el, t0 = Date.now();
    function zeige(h) { root.innerHTML = '<style>' + CSS + '</style><div class="f">' + h + '</div>'; }
    if (!window.crypto || !crypto.subtle) { zeige('<p class="err">' + esc(t.fHttps) + '</p>'); return; }
    fetch(SRV + '?a=formular', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (cfg) {
      if (!cfg || !cfg.aktiv) { zeige('<p>' + esc(t.fAus) + '</p>'); return; }
      var f = cfg.form || {}, fe = f.felder || {}, heute = new Date(); heute.setDate(heute.getDate() + 1);
      var min = heute.getFullYear() + '-' + String(heute.getMonth() + 1).padStart(2, '0') + '-' + String(heute.getDate()).padStart(2, '0');
      var opt = ' <small>(' + esc(t.opt) + ')</small>';
      zeige((f.titel ? '<h3>' + esc(f.titel) + '</h3>' : '') + (f.text ? '<p class="intro">' + esc(f.text) + '</p>' : '') +
        '<form novalidate>' +
        '<label>' + esc(t.name) + '<input name="name" autocomplete="name" required maxlength="120"></label>' +
        (fe.firma ? '<label>' + esc(t.firma) + opt + '<input name="firma" autocomplete="organization" maxlength="120"></label>' : '') +
        '<div class="z"><label>' + esc(t.email) + '<input name="email" type="email" autocomplete="email" maxlength="160"></label><label>' + esc(t.tel) + '<input name="telefon" type="tel" autocomplete="tel" maxlength="40"></label></div>' +
        (fe.adresse ? '<div class="z3"><label>' + esc(t.strasse) + opt + '<input name="strasse" autocomplete="street-address" maxlength="160"></label><label>' + esc(t.plz) + '<input name="plz" autocomplete="postal-code" maxlength="12"></label><label>' + esc(t.ort) + '<input name="ort" autocomplete="address-level2" maxlength="80"></label></div>' : '') +
        '<label>' + esc(t.anliegen) + '<textarea name="anliegen" required maxlength="4000"></textarea></label>' +
        (fe.termin ? '<div class="z"><label>' + esc(t.termin) + opt + '<input name="datum" type="date" min="' + min + '"></label><label>' + esc(t.zeit) + '<select name="zeit"><option value="">' + esc(t.egal) + '</option><option value="vormittags">' + esc(t.vorm) + '</option><option value="nachmittags">' + esc(t.nachm) + '</option></select></label></div>' : '') +
        '<div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<label class="chk"><input type="checkbox" name="einw"><span>' + esc(t.einw) + (f.datenschutz ? ' <a href="' + esc(f.datenschutz) + '" target="_blank" rel="noopener">' + esc(t.ds) + '</a>' : '') + '</span></label>' +
        '<button type="submit">' + esc(t.senden) + '</button><div class="st" role="status" aria-live="polite"></div><div class="sic">🔒 ' + esc(t.sicher) + '</div></form>');
      if (f.farbe) root.querySelector('.f').style.setProperty('--fa', f.farbe);
      var form = root.querySelector('form'), st = root.querySelector('.st'), knopf = root.querySelector('button');
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault(); var v = function (n) { var x = form.elements[n]; return x ? String(x.value || '').trim() : ''; };
        var fehl = !v('name') ? t.fName : (!v('email') && !v('telefon') ? t.fKontakt : (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email')) ? t.fMail : (!v('anliegen') ? t.fText : (!form.elements.einw.checked ? t.fEinw : ''))));
        if (fehl) { st.className = 'st err'; st.textContent = fehl; return; }
        knopf.disabled = true; st.className = 'st'; st.textContent = t.sendet;
        try {
          var daten = { art: 'formular', am: new Date().toISOString(), seite: String(location.href).slice(0, 300), sprache: sprache(el),
            felder: { name: v('name'), firma: v('firma'), email: v('email'), telefon: v('telefon'), strasse: v('strasse'), plz: v('plz'), ort: v('ort'), anliegen: v('anliegen'), datum: v('datum'), zeit: v('zeit') }, einwilligung: true };
          var u = await umschlag(cfg.spki, cfg.kid, daten);
          var r = await fetch(SRV + '?a=formular', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ u: u, hp: v('website'), t: Date.now() - t0 }) });
          if (!r.ok) { var j = null; try { j = await r.json(); } catch (e) {} throw new Error(j && j.fehler ? j.fehler : 'http ' + r.status); }
          zeige('<div class="ok" role="status">' + esc(f.dank || t.dank) + '</div>');
        } catch (e) { knopf.disabled = false; st.className = 'st err'; st.textContent = t.fNetz; if (window.console) console.warn('Formular', e); }
      });
    }).catch(function () { zeige('<p class="err">' + esc(t.fNetz) + '</p>'); });
  }
  function start() { var els = document.querySelectorAll('#davidsapp-formular, .davidsapp-formular'); for (var i = 0; i < els.length; i++) baue(els[i]); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

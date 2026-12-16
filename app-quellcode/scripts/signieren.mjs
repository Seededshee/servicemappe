// Unterschrift der App-Datei www/index.html:
// RSASSA-PKCS1-v1_5 mit SHA-256 über die ganze Datei (UTF-8, LF), darin Prüfsumme = 64 Nullen und Unterschrift = 1024 Nullen.
// Danach die Prüfsumme (SHA-256 über die Datei mit Unterschrift, nur der Prüfsummenwert genullt).
// Aufruf:  node scripts/signieren.mjs DATEI              → nur prüfen (Exit 0 = gültig, 2 = fehlt oder ungültig)
//          node scripts/signieren.mjs DATEI SCHLUESSEL.pem → gültig: nichts tun; sonst unterschreiben und nochmals prüfen
// Der Schlüssel ist ein RSA-Schlüssel mit 4096 Bit; sein öffentlicher Teil steht in der App-Datei (var PUB=…).
import fs from 'node:fs';
import crypto from 'node:crypto';

const [datei, pem] = process.argv.slice(2);
if (!datei) { console.error('Aufruf: node scripts/signieren.mjs DATEI [SCHLUESSEL.pem]'); process.exit(1); }
const SUM = /(<meta name="servicemappe-pruefsumme" content="sha256:)([0-9a-f]{64})(">)/;
const SIG = /(<meta name="servicemappe-signatur" content="rsa-sha256:)([0-9a-f]{1024})(">)/;
const PAD = { padding: crypto.constants.RSA_PKCS1_PADDING };
const kopf = (t) => { const i = t.indexOf('<script'); return i >= 0 ? t.slice(0, i) : t.slice(0, 4000); };
const ersetzen = (t, re, wert) => { const h = kopf(t); return h.replace(re, (m, a, b, c) => a + wert + c) + t.slice(h.length); };
const kanonisch = (t) => ersetzen(ersetzen(t, SUM, '0'.repeat(64)), SIG, '0'.repeat(1024));
const pruefsumme = (t) => crypto.createHash('sha256').update(ersetzen(t, SUM, '0'.repeat(64)), 'utf8').digest('hex');

let t = fs.readFileSync(datei, 'utf8');
if (t.includes('\r')) { console.error(datei + ': enthält CR-Zeichen (Datei muss LF haben).'); process.exit(1); }
const h = kopf(t);
if (!SUM.test(h) || !SIG.test(h)) { console.error(datei + ': Meta-Zeilen für Prüfsumme oder Unterschrift fehlen.'); process.exit(pem ? 1 : 2); }
const pubM = /var PUB=(\{"kty":"RSA","n":"[A-Za-z0-9_-]+","e":"[A-Za-z0-9_-]+"\})/.exec(t);
if (!pubM) { console.error(datei + ': öffentlicher Schlüssel (var PUB=…) nicht gefunden.'); process.exit(1); }
const pub = crypto.createPublicKey({ key: JSON.parse(pubM[1]), format: 'jwk' });

function gueltig(text) {
  const m = SIG.exec(kopf(text));
  if (!m || /^0+$/.test(m[2])) return false;
  const ok = crypto.verify('sha256', Buffer.from(kanonisch(text), 'utf8'), { key: pub, ...PAD }, Buffer.from(m[2], 'hex'));
  return ok && SUM.exec(kopf(text))[2] === pruefsumme(text);
}

const build = (/name="servicemappe-build" content="(\d+)"/.exec(h) || [])[1];
if (gueltig(t)) { console.log(`${datei}: Build ${build} ist gültig unterschrieben.`); process.exit(0); }
if (!pem) { console.log(`${datei}: Build ${build} ist NICHT gültig unterschrieben.`); process.exit(2); }

const key = crypto.createPrivateKey(fs.readFileSync(pem));
const a = crypto.createPublicKey(key).export({ format: 'jwk' }), b = pub.export({ format: 'jwk' });
if (a.n !== b.n || a.e !== b.e) { console.error('Der Schlüssel passt nicht zum öffentlichen Schlüssel in der App-Datei (siehe scripts/schluessel-einsetzen.mjs).'); process.exit(1); }
const sig = crypto.sign('sha256', Buffer.from(kanonisch(t), 'utf8'), { key, ...PAD }).toString('hex');
if (sig.length !== 1024) { console.error('Unterschrift hat die falsche Länge (es braucht einen RSA-Schlüssel mit 4096 Bit).'); process.exit(1); }
t = ersetzen(t, SIG, sig);
t = ersetzen(t, SUM, pruefsumme(t));
if (!gueltig(t)) { console.error('Nach dem Unterschreiben ungültig.'); process.exit(1); }
fs.writeFileSync(datei, t, 'utf8');
console.log(`${datei}: Build ${build} unterschrieben, Prüfsumme ${SUM.exec(kopf(t))[2]}.`);

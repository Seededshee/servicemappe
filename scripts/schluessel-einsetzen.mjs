// Eigenen Signierschlüssel in die App-Datei einsetzen (für eine eigene Ausgabe oder einen Fork).
// Die App nimmt nur Versionen an, die mit dem Schlüssel unterschrieben sind, dessen öffentlicher Teil in ihr steht.
// Darum steht der öffentliche Schlüssel zweimal in www/index.html: im Startlader (var PUB=…) und in der App (var SM_SIG_PUB=…).
//
// Aufruf:  node scripts/schluessel-einsetzen.mjs www/index.html SCHLUESSEL.(pem|crt)
//   SCHLUESSEL: privater Schlüssel, Zertifikat oder öffentlicher Schlüssel im PEM-Format, RSA mit 4096 Bit.
// Danach die Datei neu unterschreiben:  node scripts/signieren.mjs www/index.html privat.pem
// Achtung: Geräte, die eine Version mit dem alten Schlüssel installiert haben, nehmen danach keine Updates mehr an.
import fs from 'node:fs';
import crypto from 'node:crypto';

const [datei, pemDatei] = process.argv.slice(2);
if (!datei || !pemDatei) { console.error('Aufruf: node scripts/schluessel-einsetzen.mjs www/index.html SCHLUESSEL.pem'); process.exit(1); }
const pem = fs.readFileSync(pemDatei, 'utf8');
let pub;
try {
  if (pem.includes('CERTIFICATE')) pub = new crypto.X509Certificate(pem).publicKey;
  else if (pem.includes('PRIVATE KEY')) pub = crypto.createPublicKey(crypto.createPrivateKey(pem));
  else pub = crypto.createPublicKey(pem);
} catch (e) { console.error('Schlüssel nicht lesbar: ' + e.message); process.exit(1); }
const jwk = pub.export({ format: 'jwk' });
if (jwk.kty !== 'RSA') { console.error('Es braucht einen RSA-Schlüssel.'); process.exit(1); }
const bits = Buffer.from(jwk.n, 'base64url').length * 8;
if (bits !== 4096) { console.error(`Der Schlüssel hat ${bits} Bit; die App erwartet 4096 Bit.`); process.exit(1); }
const neu = JSON.stringify({ kty: 'RSA', n: jwk.n, e: jwk.e });
let t = fs.readFileSync(datei, 'utf8');
const RE = [/var PUB=\{"kty":"RSA","n":"[A-Za-z0-9_-]+","e":"[A-Za-z0-9_-]+"\}/, /var SM_SIG_PUB=\{"kty":"RSA","n":"[A-Za-z0-9_-]+","e":"[A-Za-z0-9_-]+"\}/];
for (const re of RE) {
  if (!re.test(t)) { console.error('Nicht gefunden: ' + re.source.slice(0, 20) + '…'); process.exit(1); }
  t = t.replace(re, (m) => m.slice(0, m.indexOf('=') + 1) + neu);
}
fs.writeFileSync(datei, t, 'utf8');
console.log(`${datei}: öffentlicher Schlüssel ersetzt (${bits} Bit). Jetzt neu unterschreiben: node scripts/signieren.mjs ${datei} privat.pem`);

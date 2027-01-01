/* Briefanger (bis 2.33 «Breo», davor «Funkbox») – sicherer Messenger als Web-App (PWA). Gemeinfrei (The Unlicense).
   Speichernamen, Protokoll-Kennungen und «?fb» heissen weiter «funkbox»: So bleiben Chats, Schlüssel und alte Geräte verbunden.
   Alles wird auf dem Gerät verschlüsselt (ECDH P-256 + AES-GCM-256). Der Server (relais.php) sieht nur Datensalat. */
'use strict';
const APP_NAME = 'Briefanger', APP_VERSION = 7;
/* Eingebettet in David's APP: dort kommt die Einrichtung (Server, Name, Beitritt, Team) von der App */
const EMB = window.FUNKBOX_EMBED || null;
const DBNAME = EMB && EMB.db ? 'funkbox-' + EMB.db : 'funkbox';   /* in der App: eigener Speicher pro Person */
/* Sprache: in der App die Sprache der App, sonst die gespeicherte Wahl oder die Sprache des Handys */
const LANGS = ['de', 'en', 'fr', 'it', 'es', 'nl', 'fi', 'hr', 'tr', 'ru', 'ar', 'hi', 'ha', 'yo', 'ig', 'pl', 'tl', 'fa', 'zh', 'sv', 'nb', 'is', 'cs', 'sk', 'sl', 'mk', 'ja', 'th', 'af', 'zu', 'st', 'xh', 'sw'];
const LANG_NAMES = { de: 'Deutsch', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español', nl: 'Nederlands', fi: 'Suomi', hr: 'Hrvatski', tr: 'Türkçe', ru: 'Русский', ar: 'العربية', hi: 'हिन्दी', ha: 'Hausa', yo: 'Yorùbá', ig: 'Igbo', pl: 'Polski', tl: 'Filipino', fa: 'فارسی', zh: '中文（繁體）', sv: 'Svenska', nb: 'Norsk', is: 'Íslenska', cs: 'Čeština', sk: 'Slovenčina', sl: 'Slovenščina', mk: 'Македонски', ja: '日本語', th: 'ไทย', af: 'Afrikaans', zu: 'isiZulu', st: 'Sesotho', xh: 'isiXhosa', sw: 'Kiswahili' };
const LANG = (() => {
  const ok = l => { l = String(l || '').toLowerCase(); l = /^fil/.test(l) ? 'tl' : /^(no|nn)(-|$)/.test(l) ? 'nb' : l.slice(0, 2); return LANGS.includes(l) ? l : ''; };
  if (EMB && ok(EMB.lang)) return ok(EMB.lang);
  try { const s = ok(localStorage.getItem('funkbox-lang')); if (s) return s; } catch (e) { }
  for (const l of (navigator.languages || [navigator.language])) if (ok(l)) return ok(l);
  return 'en';
})();
const LOC = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH', es: 'es-ES', nl: 'nl-NL', fi: 'fi-FI', hr: 'hr-HR', tr: 'tr-TR', ru: 'ru-RU', ar: 'ar', hi: 'hi-IN', ha: 'ha-NG', yo: 'yo-NG', ig: 'ig-NG', pl: 'pl-PL', tl: 'fil-PH', fa: 'fa-IR-u-nu-latn', zh: 'zh-TW', sv: 'sv-SE', nb: 'nb-NO', is: 'is-IS', cs: 'cs-CZ', sk: 'sk-SK', sl: 'sl-SI', mk: 'mk-MK', ja: 'ja-JP', th: 'th-TH', af: 'af-ZA', zu: 'zu-ZA', st: 'st-ZA', xh: 'xh-ZA', sw: 'sw-TZ' }[LANG];
const L10N = (window.FUNKBOX_L10N || {})[LANG] || {};
/* iOS gibt es nicht auf Afrikaans, isiZulu, Sesotho und isiXhosa: dort sind die Knöpfe des iPhones englisch */
const IOS_EN = ['af', 'zu', 'st', 'xh', 'sw'].includes(LANG);
/* T('Text {0}', wert): Text in der gewählten Sprache; Deutsch ist die Vorlage */
function T(s, ...a) { const t = (LANG !== 'de' && L10N[s]) || s; return a.length ? t.replace(/\{(\d)\}/g, (m, i) => a[i] != null ? a[i] : m) : t; }
document.documentElement.lang = LANG; if (LANG === 'ar' || LANG === 'fa') document.documentElement.dir = 'rtl';
const $ = s => document.querySelector(s);
const te = new TextEncoder(), td = new TextDecoder();
const S = { me: null, contacts: new Map(), byHint: new Map(), chats: new Map(), cur: null, reply: null, urls: new Map(), dl: new Set(), acks: new Map(), reads: new Map(), net: true, uploading: new Set(), weg: new Set(), ruht: false, gezeichnet: 0, zeige: 500, paar: new Map(), nachher: [], vorab: new Set(), gelesen: [], holt: new Set(), gefragt: new Set(), gefragtAm: 0, fehltBei: new Map(), versuche: new Map(), bedient: new Set(), andere: [], geschaut: false, fraglich: null, ga: 0 };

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
// Tages- und Monatsnamen für Sprachen, die der Browser nicht kennt (Chrome hat z. B. kein Isländisch und kein Hausa)
const DN = {"is": [["sunnudagur", "mánudagur", "þriðjudagur", "miðvikudagur", "fimmtudagur", "föstudagur", "laugardagur"], ["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"], ".", "."], "ha": [["Lahadi", "Litinin", "Talata", "Laraba", "Alhamis", "Juma'a", "Asabar"], ["Janairu", "Faburairu", "Maris", "Afirilu", "Mayu", "Yuni", "Yuli", "Agusta", "Satumba", "Oktoba", "Nuwamba", "Disamba"], "", "/"], "yo": [["Ọjọ Aiku", "Ọjọ Aje", "Ọjọ Iṣẹgun", "Ọjọru", "Ọjọbọ", "Ọjọ Ẹti", "Ọjọ Abamẹta"], ["Oṣu Kinni", "Oṣu Keji", "Oṣu Kẹta", "Oṣu Kẹrin", "Oṣu Karun", "Oṣu Kẹfa", "Oṣu Keje", "Oṣu Kẹjọ", "Oṣu Kẹsan", "Oṣu Kẹwa", "Oṣu Kọkanla", "Oṣu Kejila"], "", "/"], "ig": [["Sọndee", "Mọnde", "Tiuzdee", "Wenezdee", "Tọọzdee", "Fraịdee", "Satọdee"], ["Jenụwarị", "Febụwarị", "Maachị", "Eprel", "Mee", "Jun", "Julaị", "Ọgọọst", "Septemba", "Ọktoba", "Novemba", "Disemba"], "", "/"], "mk": [["недела", "понеделник", "вторник", "среда", "четврток", "петок", "сабота"], ["јануари", "февруари", "март", "април", "мај", "јуни", "јули", "август", "септември", "октомври", "ноември", "декември"], "", "."], "af": [["Sondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrydag", "Saterdag"], ["Januarie", "Februarie", "Maart", "April", "Mei", "Junie", "Julie", "Augustus", "September", "Oktober", "November", "Desember"], "", "/"], "zu": [["iSonto", "uMsombuluko", "uLwesibili", "uLwesithathu", "uLwesine", "uLwesihlanu", "uMgqibelo"], ["Januwari", "Februwari", "Mashi", "Ephreli", "Meyi", "Juni", "Julayi", "Agasti", "Septhemba", "Okthoba", "Novemba", "Disemba"], "", "/"], "st": [["Sontaha", "Mantaha", "Labobedi", "Laboraro", "Labone", "Labohlano", "Moqebelo"], ["Pherekgong", "Hlakola", "Hlakubele", "Mmesa", "Motsheanong", "Phupjane", "Phupu", "Phato", "Lwetse", "Mphalane", "Pudungwana", "Tshitwe"], "", "/"], "xh": [["iCawe", "uMvulo", "uLwesibini", "uLwesithathu", "uLwesine", "uLwesihlanu", "uMgqibelo"], ["Janyuwari", "Februwari", "Matshi", "Epreli", "Meyi", "Juni", "Julayi", "Agasti", "Septemba", "Okthobha", "Novemba", "Disemba"], "", "/"]};
const DNX = (() => { try { return DN[LANG] && !Intl.DateTimeFormat.supportedLocalesOf([LOC]).length ? DN[LANG] : null; } catch (e) { return null; } })();
const fmtTime = ts => new Date(ts).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
function fmtDay(ts) {
  const d = new Date(ts), n = new Date(); const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  if (ts >= t0) return T('Heute'); if (ts >= t0 - 864e5) return T('Gestern');
  if (ts >= t0 - 6 * 864e5) return DNX ? DNX[0][d.getDay()] : d.toLocaleDateString(LOC, { weekday: 'long' });
  if (DNX) return d.getDate() + DNX[2] + ' ' + DNX[1][d.getMonth()] + ' ' + d.getFullYear();
  return d.toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtListTime(ts) { const d = fmtDay(ts); return d === T('Heute') ? fmtTime(ts) : d === T('Gestern') ? d : DNX ? (x => [x.getDate(), x.getMonth() + 1, x.getFullYear() % 100].map(v => String(v).padStart(2, '0')).join(DNX[3]))(new Date(ts)) : new Date(ts).toLocaleDateString(LOC, { day: '2-digit', month: '2-digit', year: '2-digit' }); }
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const COLORS = ['#0a66d6', '#5a4fe0', '#8a3fd1', '#b8328f', '#c93a4e', '#b4560f', '#0b7a99', '#3d5a9e', '#5c6484', '#2b6cb0'];
const GRUPPE = '#1b3f8f';
function avatar(id, name, cls = '') { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const ini = String(name || '?').trim().split(/\s+/).map(w => (w.match(/[\p{L}\p{N}]/u) || [''])[0]).filter(Boolean).slice(0, 2).join('').toUpperCase(); return `<div class="av ${cls}" style="background:${COLORS[h % COLORS.length]}">${esc(ini || '?')}</div>`; }
function linkify(s) { return esc(s).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)"']/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`); }
function toast(t, ms = 2600) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms); }

/* Schriftzug «Briefanger»: aus eigenen Linien gezeichnet, der Funke über dem i ist das Zeichen für «es kommt etwas an» */
const LOGO = '<svg class="logo" viewBox="0 0 418 84" role="img" aria-label="Briefanger"><path d="M12 10v52M12 10h17a12.5 12.5 0 0 1 0 25H12M29 35h4a13.5 13.5 0 0 1 0 27H12M66 62V32M66 46c0-9 6-14 15-14M97 62V32M114 47h31a15.7 15.7 0 1 0-6 12M182 11h-4a12 12 0 0 0-12 12v39M155 33h23M190.3 47a15.7 15.7 0 1 0 31.4 0a15.7 15.7 0 1 0 -31.4 0M221.7 32v30M242 62V32M242 46a14 14 0 0 1 28 0v16M290.3 47a15.7 15.7 0 1 0 31.4 0a15.7 15.7 0 1 0 -31.4 0M321.7 32v30a14 14 0 0 1-14 14h-3c-6 0-10-2-13-5M341 47h31a15.7 15.7 0 1 0-6 12M392 62V32M392 46c0-9 6-14 15-14"/><circle class="fk" cx="97" cy="13" r="6.5"/></svg>';   /* ein einziger Pfad: Ein senkrechter Strich allein bekäme keinen Farbverlauf und wäre unsichtbar */
const WELLE = '<svg class="welle" viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true"><path class="ruhe" d="M0 22h400"/><path d="M0 22h96c14 0 14-15 26-15s13 30 26 30 14-34 28-34 14 38 28 38 13-30 26-30 12 11 26 11h144"/></svg>';
const logoSetzen = r => r.querySelectorAll('[data-logo]').forEach(e => { if (!e.firstChild) e.innerHTML = LOGO; });
/* Hell oder dunkel: in David's APP gilt deren Einstellung, sonst die des Geräts */
function farbwelt() { let t = ''; try { t = EMB && EMB.theme ? EMB.theme() : ''; } catch (e) { } if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
farbwelt(); window.funkboxTheme = farbwelt;

const IC = {
  send: '<path d="M5 12h13M12.5 6l6 6-6 6"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2M20 14v6h-4M14 18v2"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  group: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', reply: '<path d="M10 9 5 14l5 5"/><path d="M5 14h9a6 6 0 0 0 6-6V5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v8"/>', flag: '<path d="M6 21V4h12l-2.5 4L18 12H6"/>', ban: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', weg: '<circle cx="12" cy="12" r="8.5"/><path d="M6 18 18 6"/>', chat: '<rect x="3.5" y="5" width="17" height="6" rx="3"/><rect x="3.5" y="14" width="12" height="6" rx="3"/>',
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
  open() { return new Promise((res, rej) => { const r = indexedDB.open(DBNAME, 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('contacts', { keyPath: 'id' }); d.createObjectStore('chats', { keyPath: 'id' }); const m = d.createObjectStore('msgs', { keyPath: 'id' }); m.createIndex('chat', ['chat', 'ts']); d.createObjectStore('files'); d.createObjectStore('out', { keyPath: 'id' }); }; r.onsuccess = () => { this.db = r.result; r.result.onversionchange = () => { r.result.close(); if (!S.ruht) { S.ruht = true; setTimeout(() => location.reload(), 200); } }; res(); }; r.onerror = () => rej(r.error); }); },
  tx(st, mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction(st, mode); const s = t.objectStore(st); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
  /* Schreiben läuft der Reihe nach, Lesen wartet auf alles, was vorher geschrieben wurde: Verschlüsseln dauert unterschiedlich lange */
  kette: {},
  reihe(st, f) { const p = (this.kette[st] || Promise.resolve()).then(f); this.kette[st] = p.catch(() => { }); return p; },
  zu(st) { return TRESOR.key && !!TRESOR.klar[st]; },
  async get(st, k) { if (!this.zu(st)) return this.tx(st, 'readonly', s => s.get(k)); await this.kette[st]; return tresorAuf(st, k, await this.tx(st, 'readonly', s => s.get(k))); },
  put(st, v, k) {
    const ab = x => this.tx(st, 'readwrite', s => k === undefined ? s.put(x) : s.put(x, k)); if (!this.zu(st)) return ab(v);
    const pack = tresorZu(st, k === undefined ? v.id : k, v); return this.reihe(st, async () => ab(await pack()));
  },
  async da(st, k) { if (this.zu(st)) await this.kette[st]; return !!await this.tx(st, 'readonly', s => s.count(k)); },
  del(st, k) { const f = () => this.tx(st, 'readwrite', s => s.delete(k)); return this.zu(st) ? this.reihe(st, f) : f(); },
  async all(st) { return this.offen(st, () => this.roh(st)); },
  roh(st) { return this.tx(st, 'readonly', s => s.getAll()); },
  async offen(st, lies) { if (!this.zu(st)) return lies(); await this.kette[st]; const L = await lies(); return (await Promise.all(L.map(x => tresorAuf(st, x.id, x)))).filter(Boolean); },
  keys(st) { return this.tx(st, 'readonly', s => s.getAllKeys()); },
  clear(st) { const f = () => this.tx(st, 'readwrite', s => s.clear()); return this.zu(st) ? this.reihe(st, f) : f(); },
  byChat(chat) { return this.offen('msgs', () => this.tx('msgs', 'readonly', s => s.index('chat').getAll(IDBKeyRange.bound([chat, 0], [chat, Infinity])))); }
};
/* In David's APP liegt auf dem Gerät alles verschlüsselt: Die App gibt Briefanger einen Schlüssel, der aus ihrem eigenen entsteht und nur nach dem Anmelden da ist.
   Offen bleiben nur Kennungen und Zeiten, nach denen der Speicher sortiert. Eingeladene im Browser haben keinen solchen Schlüssel; dort entsteht er aus dem Passwort, wenn eines gesetzt ist. */
const TRESOR = { key: null, klar: { kv: [], contacts: ['id'], chats: ['id'], msgs: ['id', 'chat', 'ts', 'up'], files: [] }, merk: new Map(), kaputt: 0, STUECK: 4194304, jwk: new WeakMap() };
const tresorAD = (st, k, mehr) => te.encode('breo-lokal/1/' + st + '/' + k + (mehr ? '/' + mehr : ''));
const tresorIV = (iv, n) => cat(iv, new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]));
/* gibt eine Funktion zurück: Der Inhalt wird sofort festgehalten, verschlüsselt wird, wenn die Reihe daran ist */
function tresorZu(st, k, v) {
  if (st === 'files') return async () => {
    const iv = rnd(8), teile = [], S0 = TRESOR.STUECK;
    for (let i = 0, n = 0; n === 0 || i < v.size; i += S0, n++) teile.push(new Blob([await crypto.subtle.encrypt({ name: 'AES-GCM', iv: tresorIV(iv, n), additionalData: tresorAD(st, k, n + '/' + v.size) }, TRESOR.key, await new Response(v.slice(i, i + S0)).arrayBuffer())]));
    return { z: 1, iv, t: v.type, n: v.size, s: S0, b: new Blob(teile) };
  };
  const o = Object.assign({}, v), priv = st === 'kv' ? o.priv : null, klar = {}; if (priv) delete o.priv; if (st === 'contacts') delete o.key; TRESOR.klar[st].forEach(n => { if (v[n] !== undefined) klar[n] = v[n]; });
  let txt = JSON.stringify(o);
  return async () => {
    if (priv) { let j = TRESOR.jwk.get(priv); if (!j) { j = await crypto.subtle.exportKey('jwk', priv); TRESOR.jwk.set(priv, j); } txt = JSON.stringify(Object.assign(JSON.parse(txt), { priv: j })); }
    const iv = rnd(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: tresorAD(st, k) }, TRESOR.key, te.encode(txt));
    if (st === 'msgs') tresorMerk(k, iv, txt); return Object.assign(klar, { z: 1, iv, ct });
  };
}
function tresorMerk(k, iv, txt) { const M = TRESOR.merk; M.delete(k); M.set(k, { iv: b64u.enc(iv), txt }); if (M.size > 6000) M.delete(M.keys().next().value); }
async function tresorAuf(st, k, r) {
  if (!r || r.z !== 1) return r;   /* noch aus der Zeit vor dem Verschlüsseln */
  try {
    if (st === 'files') {
      const L = r.s + 16, teile = [];
      for (let n = 0; n === 0 || n * r.s < r.n; n++) teile.push(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tresorIV(r.iv, n), additionalData: tresorAD(st, k, n + '/' + r.n) }, TRESOR.key, await new Response(r.b.slice(n * L, (n + 1) * L)).arrayBuffer())]));
      return new Blob(teile, { type: r.t });
    }
    const m = st === 'msgs' && TRESOR.merk.get(k); if (m && m.iv === b64u.enc(r.iv)) return JSON.parse(m.txt);
    const txt = td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv, additionalData: tresorAD(st, k) }, TRESOR.key, r.ct)); if (st === 'msgs') tresorMerk(k, r.iv, txt);
    const o = JSON.parse(txt);
    if (st === 'kv' && o.priv) { const j = o.priv; o.priv = await crypto.subtle.importKey('jwk', j, EC, true, ['deriveBits']); TRESOR.jwk.set(o.priv, j); }
    if (st === 'contacts') { const pk = await pairKeys(o.p); o.key = pk.key; o.hint = pk.hint; }
    return o;
  } catch (e) { TRESOR.kaputt++; console.warn('Briefanger: Eintrag nicht lesbar', st, e && e.name); return null; }
}
/* ---------- Passwort im Browser (ohne die App) ----------
   Alles, was auf dem Gerät liegt, ist dann mit einem zufälligen Schlüssel verschlüsselt. Der liegt nur mit dem Passwort verpackt daneben (Eintrag «schloss»).
   Ein neues Passwort verpackt ihn neu, ausschalten legt ihn offen hin; die Einträge selber bleiben, wie sie sind. In der App braucht es das nicht: Dort gilt ihre Anmeldung. */
const SCHLOSS = { zu: false, weg: 0 }, schlossAD = te.encode('briefanger-schloss/1');
const schlossLesen = () => DB.tx('kv', 'readonly', s => s.get('schloss'));
const schlossKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function schlossOeffnen(s, pw) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.iv, additionalData: schlossAD }, await pwKey(pw, s.salt), s.ct)); }   /* falsches Passwort: Fehler */
async function schlossSetzen(pw, bisher) {   /* pw leer: Sperre ausschalten */
  const s = await schlossLesen(), raw = !s ? rnd(32) : s.offen ? s.offen : await schlossOeffnen(s, bisher), salt = rnd(16), iv = rnd(12);
  const neu = pw ? { v: 1, salt, iv, ct: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: schlossAD }, await pwKey(pw, salt), raw)) } : { v: 1, offen: raw };
  await DB.tx('kv', 'readwrite', t => t.put(neu, 'schloss')); SCHLOSS.zu = !!pw; if (!TRESOR.key) TRESOR.key = await schlossKey(raw);
}
const PW_MIN = 6;
async function pwNeu(titel) {   /* zweimal eingeben: Ein Tippfehler würde die Chats verschliessen */
  const a = await prompt2(titel, T('Mindestens {0} Zeichen', PW_MIN), '', 'password'); if (a == null) return null; if (a.length < PW_MIN) { toast(T('Zu kurz.')); return null; }
  return await pwGleich(a) ? a : null;
}
async function pwGleich(a) { const b = await prompt2(T('Passwort wiederholen'), T('Passwort'), '', 'password'); if (b == null) return false; if (a !== b) { toast(T('Die beiden Passwörter sind nicht gleich.'), 4000); return false; } return true; }
function sperrSeite(s) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'onb'; d.id = 'sperre';
    d.innerHTML = `<div class="hero">${LOGO}<p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>${WELLE}</div><div class="deck"><div class="key">${ico('lock')}</div><h2>${T('Passwort eingeben')}</h2>
      <label class="fld"><input id="spw" type="password" autocomplete="current-password" aria-label="${T('Passwort')}"></label><button class="btn" data-a="auf">${T('Öffnen')}</button><div class="links"><a href="#" data-a="vergessen">${T('Passwort vergessen?')}</a></div></div>`;
    document.body.appendChild(d); const i = d.querySelector('#spw'), b = d.querySelector('[data-a=auf]'); setTimeout(() => i.focus(), 60);
    const auf = async () => {
      if (!i.value || b.disabled) return i.focus(); b.disabled = true;
      let raw = null; try { raw = await schlossOeffnen(s, i.value); } catch (e) { }
      b.disabled = false; if (!raw) { i.value = ''; i.focus(); return toast(T('Passwort falsch.')); }
      TRESOR.key = await schlossKey(raw); SCHLOSS.zu = true; d.remove(); res();
    };
    d.onclick = async e => {
      const a = e.target.closest('[data-a]'); if (!a) return; e.preventDefault(); if (a.dataset.a === 'auf') return auf();
      if (await ask(T('Passwort vergessen?'), T('Ohne das Passwort lassen sich die Chats auf diesem Gerät nicht öffnen. Du kannst hier alles löschen und neu anfangen; mit einer Sicherung sind die Chats danach wieder da.'), T('Alles löschen'), true)) allesWeg();
    };
    i.onkeydown = e => { if (e.key === 'Enter') auf(); };
  });
}
/* Lange weg gewesen: wieder zusperren */
document.addEventListener('visibilitychange', () => { if (document.hidden) SCHLOSS.weg = Date.now(); else if (SCHLOSS.zu && SCHLOSS.weg && Date.now() - SCHLOSS.weg > 600000) location.reload(); });
function allesWeg() { S.me = null; DB.db.close(); indexedDB.deleteDatabase(DBNAME); setTimeout(() => location.reload(), 300); }
/* Schlüssel der App holen und zuerst probieren, ob er in diesem Browser geht. Liefert false, wenn verschlüsselte Einträge da sind, aber kein Schlüssel. */
async function tresorStart() {
  if (TRESOR.key) return true;   /* mit dem Passwort geöffnet */
  let k = null; try { k = EMB && EMB.key ? await EMB.key : null; } catch (e) { console.warn(e); }
  if (k) try { const iv = rnd(12), p = te.encode('probe'), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, p); if (td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, c)) === 'probe') TRESOR.key = k; } catch (e) { console.warn(e); }
  if (TRESOR.key) return true; const r = await DB.tx('kv', 'readonly', s => s.get('me')); return !(r && r.z === 1);
}
/* Einträge aus der Zeit davor nachträglich verschlüsseln, in Ruhe und einer nach dem anderen */
async function tresorUmzug() {
  if (!TRESOR.key || await DB.tx('kv', 'readonly', s => s.get('tresor'))) return;
  for (const st of ['kv', 'contacts', 'chats', 'msgs', 'files']) {
    let n = 0;
    for (const k of await DB.keys(st)) {
      if (st === 'kv' && k === 'schloss') continue;
      await DB.reihe(st, async () => { const v = await DB.tx(st, 'readonly', s => s.get(k)); if (!v || v.z === 1) return; const x = await tresorZu(st, k, v)(); await DB.tx(st, 'readwrite', s => s.keyPath ? s.put(x) : s.put(x, k)); });
      if (++n % 40 === 0 || st === 'files') await sleep(20);
    }
  }
  await DB.tx('kv', 'readwrite', s => s.put({ v: 1, at: Date.now() }, 'tresor'));
}
const saveMe = () => DB.put('kv', S.me, 'me');
/* Eine Nachricht ändern: lesen, ändern, schreiben als ein Schritt, einer nach dem anderen. So geht keine Bestätigung verloren, wenn zwei gleichzeitig kommen.
   fn liefert false: nichts ändern. Ergebnis: die geänderte Nachricht oder null. */
let aendernKette = Promise.resolve();
function aendern(id, fn) {
  const p = aendernKette.then(async () => { const m = await DB.get('msgs', id); if (!m || fn(m) === false) return null; await DB.put('msgs', m); return m; });
  aendernKette = p.catch(() => { }); return p;
}

/* ---------- Kryptografie ---------- */
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const AD = te.encode('funkbox1');
async function importPub(b) { return crypto.subtle.importKey('raw', typeof b === 'string' ? b64u.dec(b) : b, EC, true, []); }
async function hkdf(bits, salt, info, len) { const k = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, k, len * 8)); }
async function pairKeys(theirPub, ich = S.me) {   /* ich: unter welcher eigenen Kennung */
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPub(theirPub) }, await privVon(ich), 256);
  const a = b64u.dec(ich.pub), b = b64u.dec(theirPub); const [x, y] = cmp(a, b) < 0 ? [a, b] : [b, a];
  const out = await hkdf(bits, cat(x, y), 'funkbox-paar-v1', 40);
  return { key: await crypto.subtle.importKey('raw', out.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), hint: b64u.enc(out.slice(32, 40)) };
}
async function safetyNumber(theirPub, ich = S.me) {
  const a = b64u.dec(ich.pub), b = b64u.dec(theirPub); const [x, y] = cmp(a, b) < 0 ? [a, b] : [b, a];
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
async function openPkt(p, ich = S.me) {   /* ich: Postfach, aus dem das Paket kommt */
  if (p[0] === 1) {
    const c = S.byHint.get(b64u.enc(p.subarray(1, 9))); if (!c) throw new Error('unknown sender');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(9, 21), additionalData: AD }, c.key, p.subarray(21));
    return { c: c.c, b: c.b, o: JSON.parse(td.decode(unpad(new Uint8Array(pt)))) };
  }
  if (p[0] === 2) {
    const ep = p.subarray(1, 66), mine = b64u.dec(ich.pub);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPub(ep) }, await privVon(ich), 256);
    const k = await crypto.subtle.importKey('raw', await hkdf(bits, cat(ep, mine), 'funkbox-hallo-v1', 32), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(66, 78), additionalData: AD }, k, p.subarray(78));
    return { hello: true, b: ich.box, o: JSON.parse(td.decode(unpad(new Uint8Array(pt)))) };
  }
  throw new Error('packet type');
}

/*__GERAETE__*/
/* ---------- Server ---------- */
/* Jede Anfrage hat eine Zeitgrenze: Bleibt eine Verbindung hängen (Handy wechselt vom WLAN ins Mobilnetz), käme sonst nichts mehr an, bis man neu öffnet */
async function api(a, { q = '', method = 'GET', h = {}, body, server, raw = false, frist = 45000 } = {}) {
  const url = (server || S.me.server) + (String(server || S.me.server).includes('?') ? '&' : '?') + 'a=' + a + q;
  const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), frist);
  try { return await api2(await fetch(url, { method, headers: h, body, cache: 'no-store', credentials: 'omit', signal: ab.signal }), raw); }
  catch (e) { if (e && e.name === 'AbortError') throw new Error(T('Keine Antwort vom Server.')); throw e; } finally { clearTimeout(uhr); }
}
async function api2(r, raw) {
  if (raw && r.ok) return new Uint8Array(await r.arrayBuffer());
  let j = {}; try { j = await r.json(); } catch (e) { if (r.ok) throw new Error(T('Antwort des Servers unlesbar (läuft PHP?)')); }
  if (!r.ok) { const e = new Error(j.fehler ? T(j.fehler) : T('Fehler {0}', r.status)); e.code = j.code; e.status = r.status; throw e; }
  return j;
}
const own = (k = S.me) => ({ 'X-Box': k.box, 'X-Key': k.rk });
async function register(server, join) {
  const box = rid(18), rk = rid(32), wk = rid(32);
  await api('reg', { method: 'POST', server, h: { 'X-Join': join, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: box, rh: await fpHex(rk), wh: await fpHex(wk) }) });
  return { box, rk, wk };
}
/* In David's APP: Kennt der Server das Postfach nicht mehr (Server neu aufgesetzt), dasselbe Postfach mit denselben Schlüsseln neu anmelden */
async function reRegister(k = S.me) {
  if (!EMB || !EMB.join || !S.me) return; S.rereg = S.rereg || new Set(); if (S.rereg.has(k.box)) return; S.rereg.add(k.box);
  try { await api('reg', { method: 'POST', server: k.server, h: { 'X-Join': EMB.join, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: k.box, rh: await fpHex(k.rk), wh: await fpHex(k.wk) }) }); k.lastSeq = 0; await saveMe(); setNet(true); poll(); } catch (e) { if (e.status !== 409) console.warn(e); }
}
/* Hinweis über der Liste und im offenen Chat */
function netText(t) { document.querySelectorAll('.netst').forEach(e => { e.textContent = t; e.classList.toggle('hide', !t); }); }
function setNet(ok, err) {
  if (!ok && err && err.status === 403 && EMB) reRegister();
  S.net = ok; if (ok) { if (!S.voll) netText(''); return; }
  netText(err && err.status === 403 ? T('Der Server kennt dieses Postfach nicht (mehr).') : T('Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.'));
}

/* ---------- Eingangskontrolle ----------
   Was von aussen kommt (Nachrichten, Karten, Gruppen), wird geprüft, bevor es gespeichert oder gezeigt wird: Kennungen, Zahlen, Bilddaten und
   Serveradressen müssen die Form haben, die Briefanger selber schickt. Alles andere fällt weg. */
const istId = x => typeof x === 'string' && /^[\w-]{6,64}$/.test(x);
const zahl = (x, max = 1e15) => { x = Number(x); return isFinite(x) && x > 0 ? Math.min(Math.round(x), max) : 0; };
const bildDaten = x => typeof x === 'string' && x.length < 600000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) ? x : '';
const reinText = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n);
const wirt = u => { try { return new URL(u).host; } catch (e) { return ''; } };
/* https überall; http nur im eigenen Netz oder auf dem eigenen Server */
const istServer = x => typeof x === 'string' && x.length < 400 && !!wirt(x) && (/^https:\/\//.test(x) || /^http:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|[\w-]+\.local\b|[\w-]+(?=[:/]))/.test(x) || (/^http:\/\//.test(x) && !!S.me && wirt(x) === wirt(S.me.server)));
const karteOk = k => !!(k && istId(k.b) && istId(k.w) && typeof k.p === 'string' && /^[\w-]{80,100}$/.test(k.p) && istServer(k.s));
function reinDatei(f, c) {
  if (!f || !istId(f.b) || !istId(f.k) || !istServer(f.sv) || ![wirt(c.s), wirt(S.me.server)].includes(wirt(f.sv))) return null;   /* nur vom Server der Person oder vom eigenen */
  const mt = String(f.mt || '').toLowerCase(), o = { b: f.b, k: f.k, s: zahl(f.s, 4294967296), mt: /^[\w.+-]+\/[\w.+-]+(;[\w\s=.,"+-]*)?$/.test(mt) && !/html|xml|svg|script/.test(mt) ? mt : 'application/octet-stream', sv: f.sv };
  if (f.n != null) o.n = reinText(f.n, 120).replace(/[\\/:*?"<>|\n\t]/g, '_').replace(/^\.+/, '') || T('Datei');
  if (zahl(f.w) && zahl(f.h)) { o.w = zahl(f.w, 100000); o.h = zahl(f.h, 100000); } if (zahl(f.d)) o.d = zahl(f.d, 86400000); const th = bildDaten(f.th); if (th) o.th = th;
  return o;
}
/* Nur wer im Chat ist, darf dort etwas ändern (Gelesen, Reaktion, Frist) */
function imChat(c, id) { const ch = S.chats.get(id); return !!ch && (ch.type === 'c' ? id === 'c:' + c.id : dabei(ch, c)); }
const reinFrist = e => EXP.some(x => x[0] === Number(e)) ? Number(e) : 0;

/* ---------- Kontakte und Karten ---------- */
const karteVon = k => ({ n: S.me.name, b: k.box, w: k.wk, p: k.pub, s: k.server });
const myCard = j => { const c = karteVon(S.me); if (j) c.j = j; return c; };
const cardOf = c => ({ n: c.name, b: c.id, w: c.w, p: c.p, s: c.s });
const cName = id => { if (istIch(id)) return T('Du'); const c = haupt(S.contacts.get(id)); return c ? c.alias || c.name : T('Unbekannt'); };
/* Einladungen laufen ab: In QR-Code und Link steht nicht der Beitritts-Code, sondern ein Schein «2.<Ablauf>.<Prüfwert>», den der Server für 2 Stunden ausstellt
   (sync.php ab Version 11). Ob er noch gilt, entscheidet der Server mit seiner Uhr. Läuft dort eine ältere sync.php, bleibt es beim Beitritts-Code ohne Ablauf. */
const scheinBis = j => { const m = /^2\.(\d{10})\.[0-9a-f]{64}$/.exec(String(j || '')); return m ? Number(m[1]) * 1000 : 0; };
/* {j, bis}: bis in der Uhr dieses Geräts, 0 = läuft nicht ab. Darf man hier niemanden mehr einladen, bleibt j leer: Der Code dient dann nur noch zum Bestätigen und für Leute, die schon dabei sind */
async function einladung() {
  try { const r = await api('einl', { method: 'POST', frist: 15000, h: Object.assign(own(), S.me.join ? { 'X-Join': S.me.join } : {}) }); return { j: r.j, bis: Date.now() + (r.bis - r.zeit) * 1000 }; }
  catch (e) { if (e.status === 403) { if ((await api('ping', { frist: 15000 })).einl) return { j: '', bis: 0 }; } else if (e.status !== 400 && e.status !== 404) throw e; return { j: S.me.join || '', bis: 0, alt: true }; }
}
function karteUrl(j) { const u = new URL(EMB ? pageUrl(S.me.server) : location.href); u.hash = 'i=' + b64u.enc(te.encode(JSON.stringify(myCard(j)))); u.search = ''; return u.toString(); }
const inviteUrl = async () => karteUrl((await einladung()).j);
/* Ist diese Einladung abgelaufen? Es zählt die Uhr des Servers, zu dem sie gehört. Antwortet er nicht, entscheidet er beim Beitreten.
   Neue Leute kommen auf einem Server ab Version 11 nur noch mit einem Schein herein, nicht mehr mit einem Code von früher */
async function verfallen(card) {
  try { const p = await api('ping', { server: card.s, frist: 8000 }), b = scheinBis(card.j); return !!p.einl && (b ? b <= p.zeit * 1000 : !S.me); } catch (e) { return false; }
}
const VERFALLEN = () => T('Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.');
function parseInvite(text) {
  const t = String(text || '').trim(); const i = t.indexOf('#i='); const raw = i >= 0 ? t.slice(i + 3) : t;
  try { const c = JSON.parse(td.decode(b64u.dec(raw))); if (karteOk(c)) return c; } catch (e) { }
  return null;
}
async function addContact(card, opt = {}) {
  let c = S.contacts.get(card.b);
  if (c && c.p !== card.p) throw new Error('schluessel');   /* Ein Postfach wechselt seinen Schlüssel nie: Wer das versucht, gibt sich als jemand anderes aus */
  const pk = await pairKeys(card.p);
  if (c) hintsWeg(c.id);
  c = Object.assign(c || { added: Date.now(), verified: false }, { id: card.b, name: reinText(card.n, 40).trim() || T('Unbekannt'), w: card.w, p: card.p, s: card.s, key: pk.key, hint: pk.hint });
  if (opt.verified) { c.verified = true; c.keyChanged = false; }
  if (opt.via && !c.via) c.via = opt.via;
  if (opt.direct) c.via = null;
  if (!S.contacts.has(c.id)) S.neuDa = true; S.contacts.set(c.id, c); await paareFuer(c); await DB.put('contacts', c);
  if (!opt.noChat) await ensureChat('c:' + c.id);
  return c;
}
async function ensureChat(id, init = {}) {
  let ch = S.chats.get(id);
  if (!ch) { ch = Object.assign({ id, type: id[0], last: null, unread: 0, exp: 0, pinned: false, created: Date.now() }, init); S.chats.set(id, ch); await DB.put('chats', ch); }
  return ch;
}
const saveChat = ch => DB.put('chats', ch);
function chatTitle(ch) { if (ch.type === 'g') return ch.name || T('Gruppe'); if (istIch(ch.id.slice(2))) return T('Du'); const c = S.contacts.get(ch.id.slice(2)); return c ? (c.alias || c.name) : T('Unbekannt'); }
function recipients(ch) {
  if (ch.type === 'c') { const c = S.contacts.get(ch.id.slice(2)); return c ? [c] : []; }
  return [...new Set((ch.members || []).filter(b => !istIch(b)).map(b => haupt(S.contacts.get(b))).filter(Boolean))];
}

/* ---------- Senden ---------- */
let outBusy = false, outMehr = false, outMarke = 0;
const marke = () => outMarke = Math.max(Date.now(), outMarke + 0.01);
async function queue(c, obj, msgId, b) {   /* b: unter welcher eigenen Kennung; ohne Angabe die, unter der mich diese Person kennt */
  const von = b || c.mit || S.me.box, paar = von !== S.me.box && S.paar.get(von + '|' + c.id) || c; const pkt = c.known === false ? await sealHello(cardOf(c), obj) : await seal(paar, obj); await DB.put('out', { id: rid(9), to: c.id, pkt, msg: msgId || null, at: marke() }); }   /* «at» steigt immer: Was zuerst geschrieben wurde, geht zuerst raus */
async function sendObj(cs, obj, msgId, b) { for (const c of cs) await queue(c, obj, msgId, b); kickOut(); }
const anAlle = (ch, obj, msgId, m) => sendObj(recipients(ch), obj, msgId, m ? anBox(m, ch) : ichIn(ch));   /* an alle im Chat; m: Es geht um diese Nachricht */
async function kickOut() {
  if (!S.me || S.ruht) return; if (outBusy) { outMehr = true; return; } outBusy = true;
  try { do { outMehr = false; await outLeeren(); } while (outMehr && !S.ruht); } finally { outBusy = false; }
}
async function outLeeren() {
    const items = (await DB.all('out')).sort((a, b) => a.at - b.at); const stumm = new Set();
    for (const it of items) {
      if (S.ruht || !S.me) return;
      const c = it.ziel || (it.eigen ? eigenZiel(it.to) : S.contacts.get(it.to)); if (!c) { await DB.del('out', it.id); continue; }
      if (stumm.has(c.s)) continue;   /* dieser Server antwortet gerade nicht: die anderen trotzdem beliefern, Reihenfolge bleibt */
      try { await api('put', { method: 'POST', server: c.s, h: { 'X-Box': c.id, 'X-Write': c.w }, body: it.pkt }); if (c.s === S.me.server) setNet(true); }
      catch (e) {
        if (!S.me) return;
        if (e.status === 403 && it.eigen) { if (Date.now() - it.at > 7 * 86400000) await DB.del('out', it.id); continue; }   /* eigenes Postfach gerade nicht angelegt: hält die anderen nicht auf */
        if (e.status === 403 || e.status === 413 || e.status === 400) { await DB.del('out', it.id); if (it.msg) await msgFailed(it.msg, e); continue; }
        stumm.add(c.s); if (c.s === S.me.server) setNet(false, e); continue;
      }
      await DB.del('out', it.id); if (it.msg) await msgSent(it.msg);
    }
}
async function msgSent(id) { const m = await aendern(id, m => { m.pend = Math.max(0, (m.pend || 1) - 1); if (m.pend === 0 && m.st < 1) m.st = 1; }); if (m) updMsg(m); }
/* «Nicht gesendet» antippen: nochmals versuchen */
async function nochmal(id) {
  const v = await DB.get('msgs', id), ch = v && S.chats.get(v.chat); if (!ch) return; const rc = recipients(ch); let hoch = false;
  const m = await aendern(id, m => { if (m.from !== 'me' || !m.fail || m.del || m.up) return false; hoch = (m.f || []).concat(m.v ? [m.v] : []).some(f => f.err); m.fail = null; if (hoch) m.up = 1; else { m.st = 0; m.pend = rc.length; } });
  if (!m) return; updMsg(m); if (hoch) doUpload(m.id); else await sendObj(rc, wire(m, ch), m.id, anBox(m, ch));
}
async function msgFailed(id, e) { const m = await aendern(id, m => { m.fail = e.message; }); if (!m || m.del) return; updMsg(m); toast(T('Nicht zustellbar: {0}', e.message)); }

async function newMsg(ch, payload, local = {}) {
  const id = rid(12), ts = Date.now(); const rc = recipients(ch);
  const m = Object.assign({ id, chat: ch.id, ts, from: 'me', x: payload.x || '', r: payload.r || null, f: payload.f || null, v: payload.v || null, st: rc.length ? 0 : 1, pend: rc.length, n: rc.length, dl: [], rd: [], re: {}, exp: ch.exp ? ts + ch.exp * 1000 : 0 }, local); if (ch.type === 'c' && rc.length) m.an = rc[0].mit || S.me.box;
  await DB.put('msgs', m); await touchChat(ch, m); return m;
}
function wire(m, ch) { const o = { t: 'm', id: m.id, ts: m.ts }; if (m.x) o.x = m.x; if (m.r) o.r = m.r; if (m.f) o.f = m.f.map((f, i) => ({ b: f.b, k: f.k, s: f.s, mt: f.mt, n: f.n, w: f.w, h: f.h, d: f.d, th: i < 4 ? f.th : undefined, sv: f.sv })); if (m.v) { const v = m.v; o.v = { b: v.b, k: v.k, s: v.s, mt: v.mt, d: v.d, w: v.w, sv: v.sv }; } if (ch.type === 'g') o.g = ch.id.slice(2); if (ch.exp) o.e = ch.exp; return o; }
async function sendText(ch, x) {
  const r = S.reply ? { id: S.reply.id, x: S.reply.x, a: S.reply.from === 'me' ? S.me.box : S.reply.from } : null; setReply(null);
  const m = await newMsg(ch, { x, r }, { up: true }); if (S.cur === ch.id) entwurfMerken(); else if (ch.entwurf && ch.entwurf.trim() === x) { delete ch.entwurf; saveChat(ch).catch(e => console.warn('Briefanger', e)); }   /* erst jetzt: Die Nachricht ist gespeichert */
  renderMsgs(true); renderList(); await doUpload(m.id);
}
async function touchChat(ch, m) { ch.last = { x: preview(m), ts: m.ts, from: m.from }; ch.lastTs = m.ts; if (ch.hidden) ch.hidden = false; await saveChat(ch); }
function preview(m) {
  if (m.del) return T('Nachricht gelöscht'); if (m.sys) return m.x;
  if (m.v) return T('Sprachnotiz') + ' ' + fmtDur(m.v.d || 0);
  if (m.f && m.f.length) {
    const n = m.f.length, vids = m.f.filter(f => /^video\//.test(f.mt)).length, imgs = m.f.filter(f => /^image\//.test(f.mt)).length;
    const label = vids === n ? (n > 1 ? T('{0} Videos', n) : T('Video') + (m.f[0].d ? ' ' + fmtDur(m.f[0].d) : '')) : imgs === n ? (n > 1 ? T('{0} Fotos', n) : T('Foto')) : vids + imgs === n ? T('{0} Fotos und Videos', n) : m.f[0].n;
    return label + (m.x ? ': ' + m.x : '');
  }
  return m.x;
}

/* ---------- Dateien: verschlüsselt hoch- und herunterladen ---------- */
const CH = 1 << 20;
const teilStand = new Map();   /* Datei → so viele Stücke liegen schon auf dem Server */
async function upload(blob, f, dl, onp, weg, e) {
  const k = await crypto.subtle.importKey('raw', b64u.dec(f.k), 'AES-GCM', false, ['encrypt']); const n = Math.max(1, Math.ceil(blob.size / CH));
  for (let i = teilStand.get(f.b) || 0; i < n; i++) {
    if (weg && weg()) return false;
    const pt = new Uint8Array(await blob.slice(i * CH, (i + 1) * CH).arrayBuffer()); const iv = rnd(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(f.b + ':' + i + ':' + n) }, k, pt));
    let j; try { j = await api('bput', { method: 'POST', q: `&id=${f.b}&i=${i}&n=${n}&dl=${Math.max(1, dl)}${e ? '&e=' + e : ''}`, h: own(), body: cat(iv, ct), frist: 240000 }); }
    catch (e) { if (e.status === 409) { teilStand.delete(f.b); return 'schon'; } throw e; }   /* liegt schon dort */
    if (i === n - 1 && !j.fertig) { teilStand.delete(f.b); throw new Error('unvollstaendig'); }
    teilStand.set(f.b, i + 1); if (onp) onp((i + 1) / n);
  }
  teilStand.delete(f.b); return true;
}
async function download(f) {
  const data = await api('bget', { q: '&id=' + f.b, server: f.sv, raw: true, frist: 60000 + (f.s || 0) / 20 });
  const k = await crypto.subtle.importKey('raw', b64u.dec(f.k), 'AES-GCM', false, ['decrypt']); const n = Math.max(1, Math.ceil(f.s / CH)); const parts = []; let p = 0;
  for (let i = 0; i < n; i++) { const len = Math.min(CH, f.s - i * CH) + 28; const iv = data.subarray(p, p + 12); parts.push(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: te.encode(f.b + ':' + i + ':' + n) }, k, data.subarray(p + 12, p + len)))); p += len; }
  return new Blob(parts, { type: /html|xml|svg|script/i.test(f.mt || '') ? 'application/octet-stream' : f.mt || 'application/octet-stream' });
}
async function fileUrl(id) { if (S.urls.has(id)) return S.urls.get(id); const b = await DB.get('files', id); if (!b) return null; const u = URL.createObjectURL(b); S.urls.set(id, u); return u; }
const dlRunning = {};
function fetchFile(m, f) {   /* läuft der Download schon, warten alle auf denselben */
  if (!dlRunning[f.b]) dlRunning[f.b] = fetchFile2(m, f).finally(() => { delete dlRunning[f.b]; });
  return dlRunning[f.b];
}
/* Was von selber geladen wird: Bilder und Sprachnotizen bis 40 MB, Videos bis 25 MB */
const autoLaden = (f, ton) => (f.s <= 40 * 1048576 && (/^(image|audio)\//.test(f.mt) || ton)) || (/^video\//.test(f.mt) && f.s <= 25 * 1048576);
const dateienVon = m => (m.f || []).concat(m.v ? [m.v] : []);
/* Sie stehen auf einer Liste, bis sie da sind: Bricht die Verbindung ab oder geht die App zu, lädt es später von selber weiter. Eintrag: [Nachricht, Datei, Versuche, zuletzt] */
let ladeKette = Promise.resolve(), ladeAb = 0, ladend = false;
const ladeListe = fn => ladeKette = ladeKette.then(async () => { const l = (await DB.get('kv', 'laden') || {}).l || [], n = fn(l); if (n !== l) await DB.put('kv', { l: n.slice(-3000) }, 'laden'); }).catch(e => console.warn('Briefanger', e));
const ladeFertig = b => ladeListe(l => l.some(x => x[1] === b) ? l.filter(x => x[1] !== b) : l);
async function selberLaden(m) { const l = dateienVon(m).filter(f => autoLaden(f, !!m.v)); if (!l.length) return; await ladeListe(x => x.concat(l.map(f => [m.id, f.b, 0, 0]))); for (const f of l) fetchFile(m, f); }
const LADE_PAUSE = [0, 10, 30, 120, 600, 1800, 7200, 21600, 86400];   /* Sekunden bis zum nächsten Versuch; danach nur noch beim Antippen */
async function nachladen() {
  if (ladend || S.ruht || Date.now() < ladeAb) return; ladend = true;
  try {
    for (const [id, b, n, am] of (await DB.get('kv', 'laden') || {}).l || []) {
      if (S.ruht) return; if (dlRunning[b] || Date.now() - am < LADE_PAUSE[n] * 1000) continue;
      const m = await DB.get('msgs', id), f = m && !m.del && dateienVon(m).find(x => x.b === b); if (!f || n >= LADE_PAUSE.length) { await ladeFertig(b); continue; }
      if (!await DB.da('files', b)) await fetchFile(m, f); else if (await habeIch(m, f)) await ladeFertig(b); else await ladeListe(l => l.map(x => x[1] === b ? [x[0], b, n + 1, Date.now()] : x));   /* geladen, aber der Server weiss es noch nicht */
    }
  } finally { ladend = false; ladeAb = Date.now() + 10000; }
}
/* «habe ich»: Mit mehreren eigenen Geräten zählt die Person einmal, sobald alle ihre Geräte die Datei haben. Eine eigene Datei zählt nur, wenn die eigenen Geräte beim Hochladen
   mitgezählt wurden (z). Ein älterer Server, etwa bei einer anderen Firma, zählt jedes Gerät einzeln: Dort meldet sich nur eines, sonst wäre die Datei weg, bevor alle anderen sie haben.
   Ergebnis: true, wenn nichts mehr zu tun ist. Der neue Server zählt jede Person nur einmal, darum darf die Meldung nach einem Unterbruch nochmals hin */
async function habeIch(m, f) {
  const ich = m.from === 'me'; if (ich && !f.z) return true; const kann = await zaehltPersonen(f.sv); if (kann === null) return false; let q = '&id=' + f.b;
  if (kann) q += `&p=${await zeichen(S.me.box, f.b)}&g=g${await zeichen(S.me.dev, f.b)}&n=${mehrere() ? Math.max(1, andereZahl() + (ich ? 0 : 1)) : 1}`; else if (mehrere() && Object.keys(S.me.ger).sort()[0] !== S.me.dev) return true;
  try { await api('bdone', { method: 'POST', q, server: f.sv }); return true; } catch (e) { return !kann || (!!e.status && e.status < 500); }
}
async function bestaetigen(m, f) { if (await habeIch(m, f)) return ladeFertig(f.b); await ladeListe(l => l.some(x => x[1] === f.b) ? l : l.concat([[m.id, f.b, 1, Date.now()]])); }
async function fetchFile2(m, f) {
  if (await DB.da('files', f.b)) return; S.dl.add(f.b); updMsg(m);
  try { const blob = await download(f), da = await DB.get('msgs', m.id); if (da && !da.del) { await DB.put('files', blob, f.b); if (dateienVon(da).some(x => x.b === f.b && x.err)) await aendern(m.id, mm => { dateienVon(mm).forEach(x => { if (x.b === f.b) delete x.err; }); }); } bestaetigen(m, f).catch(e => console.warn('Briefanger', e)); }
  catch (e) { if (e.status === 404 || e instanceof DOMException) await ladeFertig(f.b); else await ladeListe(l => l.map(x => x[1] === f.b ? [x[0], x[1], (x[2] || 0) + 1, Date.now()] : x)); if (e.status === 404 && mehrere()) { S.dl.delete(f.b); return dateiBitten(m, f); } f.err = e.status === 404 ? T('nicht mehr auf dem Server') : T('Laden fehlgeschlagen'); await aendern(m.id, mm => { (mm.f || []).concat(mm.v ? [mm.v] : []).forEach(x => { if (x.b === f.b) x.err = f.err; }); }); }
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
    let m = await DB.get('msgs', id); if (!m || !m.up || m.del) { S.pendingUp.delete(id); return; } const ch = S.chats.get(m.chat); const eig = mehrere() && andereZahl() > 0, dl = recipients(ch).length + (eig ? 1 : 0);   /* die eigenen anderen Geräte zählen zusammen als eine Person */
    for (const f of (m.f || []).concat(m.v ? [m.v] : [])) {
      if (f.ok) continue; const blob = await DB.get('files', f.b); if (!blob) continue; const weg = () => S.weg.has(id) || S.ruht;
      const r = await upload(blob, f, dl, p => { S.prog = S.prog || {}; S.prog[f.b] = p; if (!weg()) updMsg(m); }, weg, eig ? await zeichen(S.me.box, f.b) : ''); if (!r) { S.pendingUp.delete(id); return; }
      f.ok = 1; const neu = await aendern(id, x => { if (x.del) return false; (x.f || []).concat(x.v ? [x.v] : []).forEach(y => { if (y.b === f.b) { y.ok = 1; if (eig && r !== 'schon') y.z = 1; } }); }); if (!neu) { S.pendingUp.delete(id); return; }   /* unterwegs gelöscht: nichts mehr schicken */
    }
    /* Zuerst einreihen, dann abhaken: Geht die App dazwischen zu, reiht sie beim nächsten Start nochmals ein. Doppelt stört nicht, jede Nachricht hat eine feste Nummer */
    m = await DB.get('msgs', id); if (!m || m.del || S.weg.has(id)) { S.pendingUp.delete(id); return; } await meldeGesendet(m); await anAlle(ch, wire(m, ch), id, m);
    if (m.re && m.re.me) await anAlle(ch, { t: 're', id, e: m.re.me }, null, m);   /* reagiert, während sie noch hochlud */
    m = await aendern(id, x => { x.up = false; }); S.pendingUp.delete(id); if (m && dateienVon(m).length) updMsg(m);
  } catch (e) { S.pendingUp.add(id); setNet(false, e); } finally { S.uploading.delete(id); }
}

/* ---------- Empfangen ---------- */
let polling = false;
async function poll() {
  if (!S.me || polling || S.ruht) return; polling = true;
  try {
    await holen(S.me); if (S.nachher.length) await danach();
    if ((S.me.alias || []).length && Date.now() - (S.aliasAm || 0) > 15000) { S.aliasAm = Date.now(); for (const k of [...S.me.alias]) { try { await holen(k); } catch (e) { if (e.status === 403) reRegister(k); else console.warn('Briefanger', e); } if (S.nachher.length) { await danach(); break; } } }
    await flushReceipts();
  } catch (e) { setNet(false, e); } finally { polling = false; }
  kickOut(); for (const id of [...(S.pendingUp || [])]) doUpload(id); arbeiten().catch(e => console.warn('Briefanger', e)); if (S.net) nachladen().catch(e => console.warn('Briefanger', e));
}
/* Eine eigene Kennung dazubekommen oder gewechselt: erst wenn gerade nichts abgeholt wird */
async function danach() { while (S.nachher.length) { try { await S.nachher.shift()(); } catch (e) { console.warn('Briefanger', e); } } setTimeout(poll, 50); }
async function holen(k) {   /* ein Postfach leeren */
    const g = S.me.ger ? '&g=' + S.me.dev : '', j = await api('poll', { q: '&nach=' + (k.lastSeq || 0) + g, h: own(k), server: k.server }); if (k === S.me) setNet(true);
    if (j.n < (k.lastSeq || 0)) { k.lastSeq = 0; await saveMe(); }
    const done = [], fremd = []; let voll = false;
    for (const it of j.m) {
      if (S.ruht) return;   /* ein anderes Fenster hat übernommen: Es holt sich die Nachrichten */
      let r = null; try { r = await openPkt(b64u.dec(it.d), k); } catch (e) { if (e && e.message === 'unknown sender') fremd.push(it.d); console.warn('Paket nicht lesbar', e); }
      /* Kann das Gerät nicht speichern (Speicher voll), bleibt die Nachricht auf dem Server und kommt beim nächsten Mal wieder */
      if (r) try { if (await handle(r) === 'spaeter') fremd.push(it.d); } catch (e) { if (S.ruht) return; if (e instanceof DOMException && /Quota|Abort|Unknown|InvalidState|TransactionInactive|ReadOnly|Constraint/.test(e.name)) { console.warn('Speichern nicht möglich', e); voll = true; break; } console.warn('Nachricht nicht verarbeitet', e); }
      done.push(it.s); if (it.s > (k.lastSeq || 0)) k.lastSeq = it.s; if (S.nachher.length) break;
    }
    if (S.voll && !voll) { S.voll = false; setNet(true); } if (voll) { S.voll = true; speicherVoll(); }
    if (fremd.length) await aufheben(fremd); if (S.neuDa) await nachholen();
    if (done.length) { await flushReceipts().catch(e => console.warn('Briefanger', e)); await saveMe(); await api('del', { method: 'POST', q: g, server: k.server, h: Object.assign(own(k), { 'Content-Type': 'application/json' }), body: JSON.stringify(done) }); renderList(); if (S.cur) renderMsgs(); }
    if (j.m.length >= 100) setTimeout(poll, 50); if (g && !S.nachher.length) await geraetStand(k, j);
}
/* Eine Nachricht von jemandem, den dieses Gerät noch nicht kennt (z. B. ein neues Mitglied einer Gruppe, dessen Vorstellung noch unterwegs ist),
   wird aufgehoben und nochmals versucht, sobald ein Kontakt oder eine Gruppe dazukommt. Höchstens 200 Pakete, 30 Tage */
async function aufheben(neu) {
  const alt = (await DB.get('kv', 'fremd') || {}).l || [], jetzt = Date.now();
  let l = alt.filter(x => jetzt - x.at < 2592000000).concat(neu.filter(d => d.length < 400000 && !alt.some(x => x.d === d)).map(d => ({ d, at: jetzt }))).slice(-200);
  while (l.length && l.reduce((n, x) => n + x.d.length, 0) > 8000000) l = l.slice(1); await DB.put('kv', { l }, 'fremd');
}
async function nachholen() {
  S.neuDa = false; const alt = (await DB.get('kv', 'fremd') || {}).l || []; if (!alt.length) return; const rest = [];
  for (const x of alt) { let bleibt = false; try { bleibt = await handle(await openPkt(b64u.dec(x.d))) === 'spaeter'; } catch (e) { bleibt = !!e && e.message === 'unknown sender'; } if (bleibt) rest.push(x); }
  if (rest.length !== alt.length) { await DB.put('kv', { l: rest }, 'fremd'); renderList(); if (S.cur) renderMsgs(); }
}
function speicherVoll() { netText(T('Auf diesem Gerät ist kein Speicherplatz mehr frei. Neue Nachrichten warten auf dem Server, bis wieder Platz ist.')); }
async function handle(r) {
  if (r.hello) return r.o && r.o.t === 'bund' ? onBund(r.o) : r.o && r.o.t === 'wunsch' ? onWunsch(r.o) : onHello(r.o, r.b);
  if (r.c.eigen) return r.o && r.o.t === 'ich' ? eigenes(r.o) : undefined;
  if (r.c.known === false) { r.c.known = true; await DB.put('contacts', r.c); }
  const c = haupt(r.c), o = r.o;   /* zwei alte Einträge derselben Person: Es gilt der heutige */
  if (c.block && (/^(m|re|set)$/.test(o.t) || (o.t === 'gi' && !(o.g && S.chats.has('g:' + o.g.id))))) return;   /* blockiert: keine Nachrichten, auch nicht in Gruppen, und keine neuen Gruppen */
  if (o.t === 'm' && !o.g && (c.mit || S.me.box) !== r.b) { c.mit = r.b; await DB.put('contacts', c); }   /* antworten unter der Kennung, an die geschrieben wurde */
  switch (o.t) {
    case 'm': return onMsg(c, o, r);
    case 'ack': return onAck(c, o.ids, 2);
    case 'rd': return onAck(c, o.ids, 3);
    case 're': return onReact(c, o);
    case 'del': return onDelete(c, o);
    case 'gi': return onGroup(c, o.g);
    case 'gl': return onLeave(c, o.g);
    case 'set': return onSetExp(c, o);
    case 'ist': return onIst(r.c, o);
    case 'eins': return onEins(c, o);
    case 'card': c.name = reinText(o.n, 40).trim() || c.name; if (istServer(o.s)) c.s = o.s; await DB.put('contacts', c); renderList(); return;   /* neuer Name oder neuer Server: gilt, weil das Paket mit dem gemeinsamen Schlüssel kam */
  }
}
async function onHello(o, b) {
  const card = o.c; if (!karteOk(card) || istIch(card.b)) return;
  const had = S.contacts.get(card.b);
  if (had && had.p !== card.p) { if (Date.now() - (had.warn || 0) > 86400000) { had.warn = Date.now(); await DB.put('contacts', had); await sysMsg(await ensureChat('c:' + haupt(had).id), T('Achtung: Jemand hat versucht, sich als {0} auszugeben. Briefanger hat das abgewiesen, es wurde nichts geändert.', had.alias || had.name)); renderList(); } return; }
  if (had && (had.fuer || had.block)) return;   /* früheres Postfach einer bekannten Person, oder blockiert */
  if (had) { card.w = had.w; card.s = had.s; if (had.name) card.n = had.name; }   /* bekannt: Eine Begrüssung allein ändert nichts */
  const team = o.team && teamCard(card.b); const tv = team && team.p === card.p;   /* Teamkollege aus der App: Karte kommt verschlüsselt über den Abgleich */
  const c = await addContact(card, { direct: true, verified: tv, noChat: false }); if (!had && b && b !== S.me.box) { c.mit = b; await DB.put('contacts', c); }
  if (tv) { c.team = true; await DB.put('contacts', c); const ch = S.chats.get('c:' + c.id); if (ch && !ch.team) { ch.team = true; await saveChat(ch); } renderList(); return; }
  if (!had) await sysMsg(S.chats.get('c:' + c.id), T('{0} hat deinen QR-Code gescannt. Vergleicht die Sicherheitsnummer, um sicherzugehen.', c.name), { hallo: 1 });
  renderList();
}
/* Bestätigt der Abgleich der App den neuen Kontakt als Teamkollegen, ist der Hinweis vom Scannen überholt */
async function halloWeg(id) { let weg = false; for (const m of await DB.byChat(id)) if (m.hallo) { await wipeMsg(m, false, true); weg = true; } if (weg) { await vorschauNeu(id); if (S.cur === id) renderMsgs(); } }
async function sysMsg(ch, x, mehr) { if (!ch) return; const m = Object.assign({ id: rid(12), chat: ch.id, ts: Date.now(), from: 'sys', sys: true, x }, mehr || {}); await DB.put('msgs', m); await touchChat(ch, m); if (S.cur === ch.id) renderMsgs(true); }
async function onMsg(c, o, r) {
  if (!istId(o.id) || (o.g && !istId(o.g))) return;
  const chatId = o.g ? 'g:' + o.g : 'c:' + c.id;
  let ch = S.chats.get(chatId);
  if (o.g && (!ch || !dabei(ch, c))) return ch && (ch.left || istIch(ch.admin)) ? undefined : 'spaeter';   /* Gruppe oder Mitglied noch nicht bekannt */
  if (!ch) ch = await ensureChat(chatId);
  addReceipt(S.acks, r.c.id, o.id, r.b);
  const war = await DB.get('msgs', o.id);
  if (war) {   /* kam schon an. Ging die App gleich danach zu, fehlen vielleicht noch der Eintrag in der Liste und die Fotos */
    if (war.del || war.chat !== chatId || person(war.from) !== c.id) return; if (war.seen) { if (S.me.receipts !== false) addReceipt(S.reads, r.c.id, war.id, r.b); if (mehrere()) S.gelesen.push(war.id); }
    if ((ch.lastTs || 0) < war.ts) await touchChat(ch, war); await zaehleNach([ch], true); return selberLaden(war);
  }
  const m = { id: o.id, chat: chatId, ts: Math.min(zahl(o.ts) || Date.now(), Date.now() + 60000), rcv: Date.now(), from: c.id, x: reinText(o.x, 65000), r: null, f: null, v: null, re: {}, exp: 0 };
  if (o.r && typeof o.r === 'object') m.r = { id: istId(o.r.id) ? o.r.id : '', x: reinText(o.r.x, 200), a: istId(o.r.a) ? o.r.a : '' };
  if (Array.isArray(o.f)) { m.f = o.f.slice(0, 30).map(f => reinDatei(f, c)).filter(Boolean).map(f => Object.assign(f, { n: f.n || T('Datei') })); if (!m.f.length) m.f = null; }
  if (o.v && typeof o.v === 'object') { m.v = reinDatei(o.v, c); if (m.v) m.v.w = (Array.isArray(o.v.w) ? o.v.w : []).slice(0, 40).map(x => zahl(x, 31)); }
  if (!m.x && !m.f && !m.v) return; if (!o.g) m.an = r.b;
  const frist = reinFrist(o.e); if (frist) { m.exp = Date.now() + frist * 1000; ch.exp = frist; }
  await DB.put('msgs', m); const vis = S.cur === chatId && !document.hidden && !(EMB && EMB.hidden && EMB.hidden()), dort = S.vorab.delete(m.id);   /* dort: auf einem anderen eigenen Gerät schon gelesen */
  if (!dort && !vis) ch.unread = (ch.unread || 0) + 1; await touchChat(ch, m);   /* in einem Zug: Geht die App dazwischen zu, stimmt beides trotzdem */
  if (dort) await aendern(m.id, x => { x.seen = 1; });
  else if (vis) { if (S.me.receipts !== false) addReceipt(S.reads, r.c.id, m.id, r.b); await aendern(m.id, x => { x.seen = 1; }); S.gelesen.push(m.id); } else notify(ch, c, m);
  await selberLaden(m);
  badge();
}
function addReceipt(map, to, id, b) { const k = to + '|' + (b || ''); if (!map.has(k)) map.set(k, []); map.get(k).push(id); }
async function flushReceipts() {
  for (const [map, t] of [[S.acks, 'ack'], [S.reads, 'rd']]) {
    for (const [k, ids] of map) { const [to, b] = k.split('|'), c = S.contacts.get(to); map.delete(k); if (c) for (let i = 0; i < ids.length; i += 500) await sendObj([c], { t, ids: ids.slice(i, i + 500) }, null, b || undefined); }
  }
  while (S.gelesen.length) await anMich({ k: 'gel', ids: S.gelesen.splice(0, 500) });
}
async function onAck(c, ids, lvl) {
  for (const id of (ids || []).slice(0, 500)) {
    const m = istId(id) && await aendern(id, m => {
      if (m.from !== 'me' || !imChat(c, m.chat)) return false; if (!m.dl.includes(c.id)) m.dl.push(c.id); if (lvl === 3 && !m.rd.includes(c.id)) m.rd.push(c.id);
      const n = m.n || 1; m.st = Math.max(m.st, m.rd.length >= n ? 3 : m.dl.length >= n ? 2 : 1);
    }); if (m) updMsg(m);
  }
}
async function onReact(c, o) { const m = istId(o.id) && await aendern(o.id, m => { if (m.del || !imChat(c, m.chat)) return false; if (o.e) m.re[c.id] = reinText(o.e, 8); else delete m.re[c.id]; }); if (m) updMsg(m); }
async function onDelete(c, o) { const m = istId(o.id) && await DB.get('msgs', o.id); if (!m || person(m.from) !== c.id) return; await wipeMsg(m, true); await vorschauNeu(m.chat); const ch = S.chats.get(m.chat); if (ch && !m.seen) await zaehleNach([ch]); }
async function wipeMsg(m, forAll, still) {
  if (S.uploading.has(m.id)) S.weg.add(m.id);
  for (const f of (m.f || []).concat(m.v ? [m.v] : [])) { await DB.del('files', f.b); const u = S.urls.get(f.b); if (u) { URL.revokeObjectURL(u); S.urls.delete(f.b); } }
  if (forAll) { const n = await aendern(m.id, x => { Object.assign(x, { del: true, x: '', f: null, v: null, r: null, re: {}, up: false, fail: null }); }); if (n) updMsg(n); }
  else { await (aendernKette = aendernKette.then(() => DB.del('msgs', m.id)).catch(e => console.warn('Briefanger', e))); if (!still && S.cur === m.chat) renderMsgs(); }
}
/* Noch nicht fertig hochgeladen: Niemand hat die Nachricht, also bleibt auch kein «gelöscht» stehen */
async function niemandHat(id) {
  if (S.uploading.has(id)) { S.weg.add(id); for (let i = 0; i < 250 && S.uploading.has(id); i++) await sleep(20); }   /* hört gleich auf, oder die Nachricht ist gleich draussen */
  const m = await DB.get('msgs', id); if (!m || !m.up || !dateienVon(m).some(f => !f.ok)) return false; await wipeMsg(m, false); S.pendingUp.delete(id); await vorschauNeu(m.chat); return true;
}
/* Ging die App mitten im Abholen zu, kann die Zahl der ungelesenen danebenliegen. Sie wird bei den Chats nachgezählt, die eine zeigen */
async function zaehleNach(l, alle) {
  let neu = false; for (const ch of l) { const vor = ch.unread || 0; if (!vor && !alle) continue; const n = (await DB.byChat(ch.id)).filter(m => m.from !== 'me' && !m.sys && !m.seen && !m.del).length; if ((alle ? n !== vor : n < vor) && (ch.unread || 0) === vor) { ch.unread = n; await saveChat(ch); neu = true; } }
  if (neu) { badge(); renderList(); }
}
/* Beim Start, vor dem ersten Abholen: Sonst drehen beide gleichzeitig an der Zahl */
async function ersteZahl() {
  polling = true;
  try { const l = [...S.chats.values()], z = l.filter(c => c.zaehl); await zaehleNach(z, true); for (const c of z) { delete c.zaehl; await saveChat(c); } await zaehleNach(l); } catch (e) { console.warn('Briefanger', e); } finally { polling = false; }
}
/* Was im Chat verschwindet (gelöscht oder abgelaufen), verschwindet auch aus der Vorschau in der Liste */
async function vorschauNeu(id) {
  const ch = S.chats.get(id); if (!ch || !ch.last) return;
  const jetzt = Date.now(), ms = (await DB.byChat(id)).filter(m => !m.exp || m.exp > jetzt), m = ms[ms.length - 1];
  ch.last = m ? { x: preview(m), ts: m.ts, from: m.from } : { x: '', ts: ch.lastTs || ch.last.ts, from: 'sys' };
  await saveChat(ch); renderList();
}
async function onSetExp(c, o) {
  const ch = S.chats.get(o.g ? 'g:' + o.g : 'c:' + c.id); if (!ch || !imChat(c, ch.id) || (ch.exp || 0) === reinFrist(o.e)) return; ch.exp = reinFrist(o.e); await saveChat(ch);
  await sysMsg(ch, ch.exp ? T('{0} hat selbstlöschende Nachrichten eingeschaltet ({1}).', c.alias || c.name, expName(ch.exp)) : T('{0} hat selbstlöschende Nachrichten ausgeschaltet.', c.alias || c.name)); renderList();
}
const EXP = [[0, 'Aus'], [3600, '1 Stunde'], [86400, '24 Stunden'], [604800, '7 Tage'], [7776000, '90 Tage']];
const expName = e => { const x = EXP.find(x => x[0] === e); return x ? T(x[1]) : T('{0} Std.', Math.round(e / 3600)); };

/* ---------- Gruppen ---------- */
async function onGroup(c, g) {
  if (!g || !istId(g.id) || !Array.isArray(g.m)) return; g.m = g.m.slice(0, 256).filter(k => k && (istIch(k.b) || karteOk(k)));
  const id = 'g:' + g.id; let ch = S.chats.get(id);
  if (ch && ch.admin && person(ch.admin) !== c.id) return;          /* nur der Gruppen-Admin darf ändern */
  if (!ch && person(g.a) !== c.id) return;
  for (const card of g.m) if (!istIch(card.b) && !S.contacts.has(card.b)) await addContact(card, { via: g.id, noChat: true });
  const members = g.m.map(x => x.b); const isNew = !ch;
  ch = await ensureChat(id, { type: 'g' }); const before = ch.members || [];
  Object.assign(ch, { name: reinText(g.n, 60).trim() || T('Gruppe'), admin: istId(g.a) ? g.a : c.id, members, left: !members.some(istIch) }); const ich = members.find(istIch); if (ich) ch.ich = ich; await saveChat(ch);
  if (isNew) await sysMsg(ch, T('{0} hat die Gruppe «{1}» erstellt.', c.alias || c.name, ch.name));
  else {
    const wer = l => [...new Set(l.map(b => istIch(b) ? S.me.box : person(b)))], vor = wer(before), nach = wer(members), add = nach.filter(b => !vor.includes(b)), rem = vor.filter(b => !nach.includes(b));
    if (add.length) await sysMsg(ch, T('{0} hat {1} hinzugefügt.', c.alias || c.name, add.map(cName).join(', ')));
    if (rem.length) await sysMsg(ch, rem.some(istIch) ? T('Du wurdest aus der Gruppe entfernt.') : T('{0} hat {1} entfernt.', c.alias || c.name, rem.map(cName).join(', ')));
  }
  S.neuDa = true; renderList(); if (S.cur === id) openChat(id);
}
async function onLeave(c, gid) {
  const ch = S.chats.get('g:' + gid); if (!ch || !dabei(ch, c)) return;
  ch.members = ch.members.filter(b => person(b) !== c.id); if (person(ch.admin) === c.id) ch.admin = ch.members.slice().sort()[0] || null;
  await saveChat(ch); await sysMsg(ch, T('{0} hat die Gruppe verlassen.', c.alias || c.name)); renderList();
}
function groupWire(ch) { return { t: 'gi', g: { id: ch.id.slice(2), n: ch.name, a: ch.admin, m: ch.members.map(b => istIch(b) ? karteVon(kennung(b)) : S.contacts.has(b) ? cardOf(S.contacts.get(b)) : null).filter(x => x && x.p) } }; }
const meldeGruppe = async ch => { const am = stempel(ch, 'giAm'); await saveChat(ch); await anMich({ k: 'gi', am, left: ch.left ? 1 : 0, ich: ichIn(ch), g: groupWire(ch).g }); };
async function createGroup(name, ids) {
  const ch = await ensureChat('g:' + rid(12), { type: 'g', name, admin: S.me.box, members: [S.me.box, ...ids], ich: S.me.box }); await meldeGruppe(ch);
  await sysMsg(ch, T('Du hast die Gruppe «{0}» erstellt.', name)); await anAlle(ch, groupWire(ch)); renderList(); openChat(ch.id);
}

/* ---------- Benachrichtigungen ---------- */
function notify(ch, c, m) {
  if (EMB) { badge(); if (EMB.onNotify) try { EMB.onNotify(chatTitle(ch), preview(m).slice(0, 80), ch.id); } catch (e) { } return; }
  document.title = `(${[...S.chats.values()].reduce((a, x) => a + (x.unread || 0), 0)}) ${APP_NAME}`;
  if (!document.hidden) { if (S.cur !== ch.id) toast(`${chatTitle(ch)}: ${preview(m).slice(0, 60)}`); return; }
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.controller)
    navigator.serviceWorker.ready.then(r => r.showNotification(chatTitle(ch), { body: S.me.notifyText === false ? T('Neue Nachricht') : preview(m).slice(0, 100), tag: ch.id, icon: '?icon=192', badge: '?icon=192', data: { chat: ch.id } })).catch(() => { });
}
function badge() { const n = [...S.chats.values()].reduce((a, x) => a + (x.unread || 0), 0); document.title = n ? `(${n}) ${APP_NAME}` : APP_NAME; try { if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) { } if (EMB && EMB.onUnread) try { EMB.onUnread(n + (S.fraglich ? 1 : 0)); } catch (e) { } }

/* ---------- Oberfläche: Chatliste ---------- */
const EMPTY_ART = `<svg class="art" viewBox="0 0 210 120" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="10" y="30" width="56" height="56" rx="18"/><circle cx="38" cy="51" r="8"/><path d="M24 75a14 14 0 0 1 28 0"/><rect x="144" y="30" width="56" height="56" rx="18"/><circle cx="172" cy="51" r="8"/><path d="M158 75a14 14 0 0 1 28 0"/><path d="M76 58h8c4 0 4-10 8-10s4 20 8 20 4-24 9-24 4 24 8 24 4-10 8-10h9" stroke="url(#ng)" stroke-width="3.4"/></svg>`;
function renderList() {
  if (!S.me) return; const q = ($('#q').value || '').trim().toLowerCase(); if (S.me.neu && !S.chats.size) { $('#chatList').innerHTML = ''; return; }   /* wartet auf das andere eigene Gerät */
  const list = [...S.chats.values()].filter(ch => !ch.hidden && (ch.last || ch.type === 'g' || ch.team || ch.entwurf || q)).filter(ch => !q || chatTitle(ch).toLowerCase().includes(q) || (ch.last && String(ch.last.x).toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || ((b.lastTs || b.created) - (a.lastTs || a.created)));
  const el = $('#chatList');
  if (!list.length) { el.innerHTML = q ? `<div class="empty"><p>${T('Nichts gefunden für «{0}».', esc(q))}</p></div>` : `<div class="empty">${EMPTY_ART}<h3>${T('Noch niemand auf Empfang')}</h3><p>${T('Trefft euch kurz: Eine Person zeigt ihren QR-Code, die andere scannt ihn. Fertig.')}</p><button class="btn" data-empty="qr">${ico('qr')} ${T('Meinen QR-Code zeigen')}</button><button class="btn sec" data-empty="scan">${ico('scan')} ${T('QR-Code scannen')}</button>${EMB && EMB.guide ? `<button class="btn sec" data-empty="guide">${ico('file')} ${esc(EMB.guide.text)}</button>` : ''}</div>`; return; }
  el.innerHTML = list.map(ch => {
    const l = ch.last; const who = l && ch.type === 'g' && l.from !== 'sys' ? (l.from === 'me' ? T('Du') + ': ' : cName(l.from) + ': ') : '';
    return `<div class="row${S.cur === ch.id ? ' sel' : ''}${ch.unread ? ' neu' : ''}" data-chat="${esc(ch.id)}">${ch.type === 'g' ? `<div class="av" style="background:${GRUPPE}">${ico('group', 'style="width:25px;height:25px"')}</div>` : avatar(ch.id, chatTitle(ch))}
    <div class="mid"><div class="top"><span class="nm">${ch.pinned ? `<span class="pinz">${ico('pin', 'style="width:14px;height:14px"')}</span>` : ''}${esc(chatTitle(ch))}</span><span class="tm${ch.unread ? ' un' : ''}">${l ? fmtListTime(l.ts) : ''}</span></div>
    <div class="sub"><span>${ch.exp ? ico('timer', 'style="width:14px;height:14px;vertical-align:-2px"') + ' ' : ''}${ch.entwurf && S.cur !== ch.id ? `<b class="entw">${T('Entwurf')}:</b> ${esc(ch.entwurf.slice(0, 120))}` : esc(who + (l ? l.x : (ch.team ? T('Team') : '')))}</span>${ch.unread ? `<span class="badge">${ch.unread}</span>` : ''}</div></div></div>`;
  }).join('');
}

/* ---------- Oberfläche: Chat ---------- */
async function openChat(id) {
  const ch = S.chats.get(id); if (!ch) return; const neu = S.cur !== id; if (neu) { entwurfMerken(); S.zeige = 500; if (S.drawn && S.drawn.chat !== id) $('#msgs').innerHTML = ''; } S.cur = id; document.body.classList.add('inchat'); if (neu) entwurfZeigen(ch);
  if (!EMB && location.hash !== '#chat') history.pushState({ chat: id }, '', '#chat');
  ['#chatBar', '#msgs', '#inputBar'].forEach(s => $(s).classList.remove('hide')); $('#noChat').classList.add('hide');
  $('#chatName').textContent = chatTitle(ch);
  $('#chatAv').outerHTML = ch.type === 'g' ? `<div class="av s" id="chatAv" style="background:${GRUPPE}">${ico('group', 'style="width:21px;height:21px"')}</div>` : avatar(ch.id, chatTitle(ch), 's" id="chatAv');
  let sub;
  if (ch.type === 'g') sub = ch.left ? T('Du bist nicht mehr Mitglied') : mitglieder(ch).map(cName).join(', ');
  else if (blockiert(ch)) sub = T('Blockiert'); else if (istIch(id.slice(2))) sub = T('Verschlüsselt und bestätigt'); else { const c = S.contacts.get(id.slice(2)); sub = c && c.verified ? T('Verschlüsselt und bestätigt') : T('Verschlüsselt, noch nicht bestätigt'); }
  $('#chatSub').textContent = (ch.exp ? expName(ch.exp) + ' · ' : '') + sub;
  $('#inputBar').classList.toggle('hide', !!ch.left || blockiert(ch));
  setReply(null); anhZu();
  if (ch.unread) { ch.unread = 0; ch.zaehl = 1; await saveChat(ch); badge(); }   /* zaehl: noch nicht bei jeder Nachricht vermerkt. Geht die App vorher zu, zählt sie beim nächsten Start genau nach */
  await renderMsgs(true); markRead(ch); renderList(); updSendBtn();
  if (matchMedia('(pointer:fine)').matches) $('#txt').focus();
}
/* Angefangener Text gehört zu dem Chat, in dem er getippt wurde: Er geht nicht an die nächste Person und ist nach dem Schliessen noch da */
let entwurfUhr = 0;
function entwurfMerken() {
  clearTimeout(entwurfUhr); const ch = S.cur && S.chats.get(S.cur); if (!ch || S.ruht) return; const t = $('#txt').value.trim() ? $('#txt').value.slice(0, 60000) : ''; if ((ch.entwurf || '') === t) return;
  if (t) ch.entwurf = t; else delete ch.entwurf; saveChat(ch).catch(e => console.warn('Briefanger', e));
}
function entwurfZeigen(ch) { const t = $('#txt'); t.value = ch.entwurf || ''; t.oninput && t.oninput(); }
function closeChat() { entwurfMerken(); $('#txt').value = ''; $('#txt').style.height = ''; if (rec.on) { rec.cancel = true; recStop(false); toast(T('Aufnahme verworfen')); } anhZu(); S.cur = null; document.body.classList.remove('inchat'); renderList(); }
async function markRead(ch) {
  if (document.hidden || (EMB && EMB.hidden && EMB.hidden())) return; const neu = (await DB.byChat(ch.id)).filter(m => m.from !== 'me' && m.from !== 'sys' && !m.seen);
  /* Zuerst die Bestätigung einreihen, dann bei sich vermerken: Geht die App dazwischen zu, kommt sie beim nächsten Öffnen nochmals, statt nie */
  for (const m of neu) { if (mehrere()) S.gelesen.push(m.id); if (S.me.receipts !== false) addReceipt(S.reads, m.from, m.id, anBox(m, ch)); }
  if (neu.length) { await flushReceipts(); kickOut(); } for (const m of neu) await aendern(m.id, x => { x.seen = 1; });
  if (ch.zaehl) { delete ch.zaehl; await saveChat(ch); } await zaehleNach([ch]);   /* kam etwas an, während die App verdeckt war, verschwindet auch diese Zahl */
}
/* Stand einer Nachricht in Worten, mit einem Punkt, der sich füllt: wartet · gesendet · angekommen · gelesen */
function tick(m) {
  const [k, t] = m.fail ? ['sf', T('Nicht gesendet, nochmals?')] : m.st === 0 ? ['s0', T('wartet')] : m.st === 1 ? ['s1', T('gesendet')] : m.st === 3 ? ['s3', T('gelesen')] : ['s2', T('angekommen')];
  return `<span class="stand ${k}"${m.fail ? ` data-nochmal title="${esc(m.fail)}"` : ''}>${t}</span>`;
}
/* Gehören zwei Nachrichten zusammen (gleiche Person, gleicher Tag, höchstens 5 Minuten)? Zeit und Stand stehen nur unter der letzten */
const folgt = (a, b) => !!(a && b && !a.sys && !b.sys && a.from === b.from && b.ts - a.ts <= 300000 && fmtDay(a.ts) === fmtDay(b.ts));
function msgHtml(m, prev, next) {
  if (m.sys) return `<div class="sys" data-id="${esc(m.id)}">${esc(m.x)}</div>`;
  const me = m.from === 'me', ch = S.chats.get(m.chat), grp = !me && ch && ch.type === 'g'; const first = !folgt(prev, m), last = !folgt(m, next);
  let vor = '', h = '';
  if (grp && first) vor = `${avatar('c:' + m.from, cName(m.from), 'xs')}<div class="who">${esc(cName(m.from))}</div>`;
  if (m.del) h += `<div class="tx">${ico('weg', 'style="width:16px;height:16px;vertical-align:-3px"')} ${T('Zurückgezogen')}</div>`;
  else {
    if (m.r) h += `<div class="quote" data-jump="${esc(m.r.id)}"><b>${esc(cName(m.r.a))}</b><span>${esc(m.r.x)}</span></div>`;
    if (m.f && m.f.length) {
      const imgs = m.f.filter(isMedia), other = m.f.filter(f => !isMedia(f));
      if (imgs.length) h += `<div class="ph n${Math.min(imgs.length, 4)}">` + imgs.slice(0, 4).map((f, i) => { const vid = isVid(f); return `<div data-img="${esc(f.b)}"${vid ? ` data-vid="${esc(f.b)}" data-size="${zahl(f.s)}"` : ''} style="aspect-ratio:${imgs.length > 1 ? '1' : (zahl(f.w) && zahl(f.h) ? zahl(f.w) + '/' + zahl(f.h) : '4/3')}"><img ${vid ? '' : `data-fid="${esc(f.b)}" `}src="${bildDaten(f.th)}" alt="">${vid ? `<span class="playo">${ico('play')}</span>${f.d ? `<span class="vdur">${fmtDur(f.d)}</span>` : ''}` : ''}${fileState(m, f)}${i === 3 && imgs.length > 4 ? `<div class="prog" style="font-size:22px">+${imgs.length - 4}</div>` : ''}</div>`; }).join('') + '</div>';
      h += other.map(f => `<div class="fileb" data-file="${esc(f.b)}"><div class="fi">${esc((f.n.split('.').pop() || T('DATEI')).slice(0, 4).toUpperCase())}</div><div style="min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.n)}</div><div class="small">${fmtSize(f.s)} ${fileStateText(m, f)}</div></div></div>`).join('');
    }
    if (m.v) { const w = m.v.w || []; h += `<div class="voice" data-voice="${esc(m.v.b)}"><button class="pb">${ico('play')}</button><div class="wave">${Array.from({ length: 40 }, (_, i) => `<i style="height:${Math.max(3, Math.round(((w[i] || 0) / 31) * 30))}px"></i>`).join('')}</div><button class="sp">1×</button></div><div class="du">${fmtDur(m.v.d || 0)} ${fileStateText(m, m.v)}</div>`; }
    if (m.x) h += `<span class="tx">${linkify(m.x)}</span>`;
  }
  let nach = ''; const rs = Object.values(m.re || {}); if (rs.length) { const cnt = {}; rs.forEach(e => cnt[e] = (cnt[e] || 0) + 1); nach = `<div class="reacts">${Object.entries(cnt).map(([e, n]) => `<span>${esc(e)}${n > 1 ? ' ' + n : ''}</span>`).join('')}</div>`; }
  return `<div class="m${me ? ' me' : ''}${grp ? ' g' : ''}${first ? ' first' : ''}${last ? ' last' : ''}${m.fail ? ' fehl' : ''}${m.del ? ' del' : ''}" data-id="${esc(m.id)}">${vor}<div class="k">${h}</div>${nach}<div class="meta">${m.exp ? ico('timer', 'style="width:14px;height:14px"') : ''}<span>${fmtTime(m.ts)}</span>${me ? '<span>·</span>' + tick(m) : ''}</div></div>`;
}
function fileState(m, f) { if (S.holt.has(f.b)) return `<div class="prog">${T('kommt vom anderen Gerät …')}</div>`; if (S.prog && S.prog[f.b] < 1 && m.up) return `<div class="prog">${Math.round(S.prog[f.b] * 100)} %</div>`; if (m.up) return `<div class="prog">…</div>`; if (S.dl.has(f.b)) return `<div class="prog">${T('lädt …')}</div>`; if (f.err) return `<div class="prog">${esc(f.err)}</div>`; return ''; }
function fileStateText(m, f) { if (S.holt.has(f.b)) return '· ' + T('kommt vom anderen Gerät …'); if (m.up) return '· ' + T('wird gesendet'); if (S.dl.has(f.b)) return '· ' + T('lädt …'); if (f.err) return '· ' + esc(f.err); return ''; }
const isVid = f => /^video\//.test(f.mt || ''), isMedia = f => /^(image|video)\//.test(f.mt || '');
async function renderMsgs(bottom) {
  if (!S.cur) return; const cur = S.cur, nr = ++S.gezeichnet, box = $('#msgs'); const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120; if (bottom) S.nachUnten = cur;
  let ms = (await DB.byChat(cur)).filter(m => !m.exp || m.exp > Date.now()); if (nr !== S.gezeichnet || S.cur !== cur) return;   /* inzwischen ist ein anderer Chat offen oder es wird schon neuer gezeichnet */
  const frueher = Math.max(0, ms.length - S.zeige), hoehe = box.scrollHeight - box.scrollTop; if (frueher) ms = ms.slice(-S.zeige);
  let html = '', day = '', prev = null; if (frueher) html += `<div class="frueher"><button class="btn sec" data-frueher>${T('Frühere Nachrichten anzeigen')}</button></div>`;
  const ch = S.chats.get(cur); if (!frueher) html += `<div class="sys schutz">${ico('shield')}<span>${T('Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt. Der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.')}${ch && ch.exp ? '<br>' + T('Selbstlöschend: {0}', expName(ch.exp)) : ''}</span></div>`;
  ms.forEach((m, i) => { const d = fmtDay(m.ts); if (d !== day) { html += `<div class="day">${d}</div>`; day = d; prev = null; } html += msgHtml(m, prev, ms[i + 1]); prev = m; });
  box.innerHTML = html;
  /* Neue Nachrichten sanft einblenden (nur was seit dem letzten Zeichnen dazukam) */
  const ids = new Set(ms.map(m => m.id));
  if (S.drawn && S.drawn.chat === cur && !S.mehr) box.querySelectorAll('.m[data-id]').forEach(e => { if (!S.drawn.ids.has(e.dataset.id)) e.classList.add('pop'); });
  S.drawn = { chat: cur, ids };
  if (S.mehr) { S.mehr = false; box.scrollTop = box.scrollHeight - hoehe; await loadImgs(box); return; }   /* Frühere dazu: Die Stelle, an der man las, bleibt stehen */
  const runter = S.nachUnten === cur || nearBottom; if (runter) box.scrollTop = box.scrollHeight;
  await loadImgs(box); if (S.cur !== cur) return; if (runter && nr === S.gezeichnet) { box.scrollTop = box.scrollHeight; S.nachUnten = null; }
}
async function loadImgs(root) {
  for (const img of root.querySelectorAll('img[data-fid]')) { const u = await fileUrl(img.dataset.fid); if (u) img.src = u; }
  for (const v of root.querySelectorAll('[data-vid]')) if (!v.querySelector('.prog') && !(await fileUrl(v.dataset.vid))) v.insertAdjacentHTML('beforeend', `<div class="prog" style="align-content:end;padding-bottom:10px">${ico('down', 'style="width:18px;height:18px;vertical-align:-4px"')} ${fmtSize(+v.dataset.size || 0)}</div>`);
}
async function updMsg(m) {
  if (S.cur !== m.chat) return; const el = document.querySelector(`.m[data-id="${CSS.escape(m.id)}"]`); if (!el) { if (S.cur === m.chat) renderMsgs(); return; }
  const nb = async e => e && e.classList.contains('m') ? await DB.get('msgs', e.dataset.id) : null; const prev = await nb(el.previousElementSibling), next = await nb(el.nextElementSibling);
  const t = document.createElement('div'); t.innerHTML = msgHtml(m, prev, next); const n = t.firstElementChild; if (el.classList.contains('zeig')) n.classList.add('zeig'); el.replaceWith(n); await loadImgs(n);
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
  if (rec.on || rec.wart) return false; rec.wart = true; const chat = S.cur; let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { rec.wart = false; toast(T('Kein Zugriff aufs Mikrofon.')); return false; }
  rec.wart = false; if (S.cur !== chat) { stream.getTracks().forEach(t => t.stop()); return false; }
  if (player.a) player.a.pause(); const mime = pickMime();
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : {});
  Object.assign(rec, { on: true, stream, mr, chunks: [], levels: [], t0: Date.now(), cancel: false, chat, ac: null, an: null });
  mr.ondataavailable = e => e.data && e.data.size && rec.chunks.push(e.data); mr.start(250);
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an); rec.ac = ac; rec.an = an; } catch (e) { }
  const buf = new Uint8Array(512);
  rec.timer = setInterval(() => { $('#recTime').textContent = fmtDur(Date.now() - rec.t0); if (rec.an) { rec.an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) * (v - 128); const lv = Math.sqrt(s / buf.length); rec.levels.push(lv); const w = $('#recWave'), b = document.createElement('i'); b.style.height = Math.max(3, Math.min(30, 3 + lv * 1.1)) + 'px'; w.appendChild(b); while (w.children.length > 70) w.firstChild.remove(); } if (Date.now() - rec.t0 > 15 * 60000) recStop(true); }, 100);
  $('#recTime').textContent = '0:00'; $('#recWave').innerHTML = ''; $('#schreib').classList.add('hide'); $('#recBar').classList.remove('hide');
  if (navigator.vibrate) navigator.vibrate(30); return true;
}
async function recStop(send) {
  if (!rec.on) return; rec.on = false; clearInterval(rec.timer);
  await new Promise(r => { rec.mr.onstop = r; try { rec.mr.stop(); } catch (e) { r(); } });
  rec.stream.getTracks().forEach(t => t.stop()); if (rec.ac) rec.ac.close().catch(() => { });
  $('#schreib').classList.remove('hide'); $('#recBar').classList.add('hide');
  const d = Date.now() - rec.t0; if (!send || rec.cancel) return; if (d < 700) { toast(T('Zu kurz, nichts gesendet.')); return; }
  const L = rec.levels, mx = Math.max(1, ...L); const w = Array.from({ length: 40 }, (_, i) => { const a = L.slice(Math.floor(i * L.length / 40), Math.floor((i + 1) * L.length / 40)); return Math.round(31 * (a.length ? Math.max(...a) : 0) / mx); });
  const blob = new Blob(rec.chunks, { type: (rec.mr.mimeType || 'audio/mp4').split(';')[0] });
  const ch = S.chats.get(rec.chat); if (ch && blob.size) sendVoice(ch, blob, d, w);
}
function updSendBtn() { $('#btnSend').disabled = !$('#txt').value.trim(); }

/* ---------- Blätter, Dialoge, Ganzseiten ---------- */
function sheet(html, onclose) { const ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = `<div class="sheet">${html}</div>`; ov.addEventListener('click', e => { if (e.target === ov) close(); }); document.body.appendChild(ov); function close() { ov.remove(); if (onclose) onclose(); } ov.close = close; return ov; }
function page(title, html) { const p = document.createElement('div'); p.className = 'full'; p.innerHTML = `<header class="bar"><button class="ib" data-close>${ico('back')}</button><h1>${esc(title)}</h1></header><div class="scroll">${html}</div>`; p.querySelector('[data-close]').onclick = () => p.remove(); document.body.appendChild(p); return p; }
function ask(title, text, ok = 'OK', danger) { return new Promise(res => { const s = sheet(`<h2>${esc(title)}</h2><p>${text}</p><button class="btn${danger ? ' dan' : ''}" data-ok>${esc(ok)}</button><button class="btn sec" data-no>${T('Abbrechen')}</button>`, () => res(false)); s.querySelector('[data-ok]').onclick = () => { res(true); s.remove(); }; s.querySelector('[data-no]').onclick = () => { res(false); s.remove(); }; }); }
function prompt2(title, label, val = '', type = 'text') { return new Promise(res => { const s = sheet(`<h2>${esc(title)}</h2><label class="fld"><span>${esc(label)}</span><input data-v type="${type}" value="${esc(val)}" autocomplete="off"></label><button class="btn" data-ok>OK</button><button class="btn sec" data-no>${T('Abbrechen')}</button>`, () => res(null)); const i = s.querySelector('[data-v]'); setTimeout(() => i.focus(), 50); const go = () => { res(i.value); s.remove(); }; s.querySelector('[data-ok]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; s.querySelector('[data-no]').onclick = () => { res(null); s.remove(); }; }); }
function qrCanvas(text) {
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(), sc = 8, m = 3; const cv = document.createElement('canvas'); cv.width = cv.height = (n + m * 2) * sc;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#0a1433';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + m) * sc, (r + m) * sc, sc, sc); return cv;
}
function showMyQr(first) {
  let url = '', bis = 0, laeuft = false; const uhr = setInterval(() => { if (!s.isConnected) return clearInterval(uhr); if (!laeuft && (bis ? bis - Date.now() < 6600000 : bis === null)) zeig(); }, 5000);
  const s = sheet(`<h2>${first ? T('✔ Fertig – du bist der Admin') : T('Mein QR-Code')}</h2><p>${first ? T('Jetzt kannst du Leute einladen. Ihr trefft euch, die andere Person installiert Briefanger und scannt diesen Code.') : T('Die andere Person tippt in Briefanger auf <b>Scannen</b> (beim ersten Start auf <b>Einladung scannen</b>) und scannt diesen Code.')}</p><div class="qrbox" id="qrHere"></div>
  <p class="qrgilt hide" id="qrGilt" role="status"></p>
  <p class="small">${T('Den Code findest du immer wieder unter <b>Neu</b> → <b>Mein QR-Code</b>.')}</p>
  <button class="btn sec" data-share disabled>${ico('link')} ${T('Als Link schicken')}</button><button class="btn sec" data-x>${T('Schliessen')}</button>`, () => clearInterval(uhr));
  /* Solange das Fenster offen ist, kommt alle 10 Minuten ein neuer Code: Wer ihn scannt oder als Link bekommt, hat immer fast 2 Stunden Zeit */
  const zeig = async () => {
    laeuft = true; let e = null; try { e = await einladung(); } catch (x) { console.warn('Briefanger', x); } laeuft = false; if (!s.isConnected) return;
    if (!e && url && bis > Date.now()) return;   /* gerade keine Verbindung: Der bisherige Code gilt noch */
    bis = e ? e.bis : null; url = karteUrl(e ? e.j : ''); s.querySelector('#qrHere').replaceChildren(qrCanvas(url)); s.querySelector('[data-share]').disabled = !e || !e.j;
    const g = s.querySelector('#qrGilt'); g.textContent = !e ? T('Keine Antwort vom Server.') : bis ? T('Gültig bis {0}', fmtTime(bis)) : !e.j ? T('Neue Leute lädt nur noch der Admin ein.') : EMB && EMB.admin ? T('Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.') : '';
    g.classList.toggle('hide', !g.textContent);
  };
  s.querySelector('[data-x]').onclick = () => s.close();
  s.querySelector('[data-share]').onclick = async () => {
    if (!await ask(T('Link statt QR-Code?'), T('Einen Link kann unterwegs jemand abfangen und austauschen. Das merkt man nur, wenn ihr später die <b>Sicherheitsnummer</b> vergleicht. Persönlich scannen ist sicherer.'), T('Trotzdem teilen'))) return;
    try { if (navigator.share) await navigator.share({ title: APP_NAME, text: T('Schreib mir sicher über {0}:', APP_NAME), url }); else { await navigator.clipboard.writeText(url); toast(T('Link kopiert')); } } catch (e) { }
  };
  zeig();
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
    const card = parseInvite(t); if (!card) return toast(T('Das ist kein Briefanger-Code.'));
    if (verifyId) { const c = S.contacts.get(verifyId), x = S.contacts.get(card.b); if (!x || haupt(x) !== c || x.ohne) return toast(T('Das ist der Code einer anderen Person.')); if (card.p !== x.p) { await ask(T('Achtung'), T('Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.'), 'OK', true); return; } c.verified = true; c.qr = 1; c.keyChanged = false; await DB.put('contacts', c); await meldeKontakt(c); toast(T('✔ Bestätigt: Schlüssel stimmt.')); if (S.cur === 'c:' + c.id) openChat(S.cur); return; }
    await acceptInvite(card, true);
  });
}
const meldeKontakt = async c => { const am = stempel(c, 'koAm'); await DB.put('contacts', c); await anMich({ k: 'ko', l: [{ am, c: cardOf(c), v: c.verified ? 1 : 0, a: c.alias || '', t: c.team ? 1 : 0, via: c.via || '', kn: c.known !== false, mit: c.mit || S.me.box, bl: c.block ? 1 : 0, jetzt: 1 }] }); };
async function acceptInvite(card, scanned, dabei) {   /* dabei: gerade eben mit dieser Einladung beigetreten */
  if (istIch(card.b)) return toast(T('Das ist dein eigener Code.'));
  if (!dabei && scheinBis(card.j) && await verfallen(card)) return toast(VERFALLEN(), 5000);
  const had = S.contacts.get(card.b);
  if (had && had.p !== card.p) { await ask(T('Achtung'), T('Der gescannte Schlüssel passt <b>nicht</b> zum gespeicherten. Jemand könnte sich dazwischengeschaltet haben. Nicht bestätigt.'), 'OK', true); return; }
  const c = await addContact(card, { verified: scanned, direct: true, noChat: !!(had && had.fuer) }); if (scanned) { c.qr = 1; await DB.put('contacts', c); }
  if (c.fuer) { const n = haupt(c); if (scanned && !c.ohne) { n.verified = true; await DB.put('contacts', n); } toast(T('{0} aktualisiert', cName(n.id))); renderList(); return openChat('c:' + n.id); }
  if (!had) await anMich({ k: 'ko', l: [{ c: cardOf(c), v: c.verified ? 1 : 0, a: '', mit: S.me.box, ch: 1, neu: scanned ? 'qr' : 'link' }] }); else if (scanned) await meldeKontakt(c);
  c.known = false; await sendObj([c], { t: 'hello', c: myCard() }); c.known = true; await DB.put('contacts', c);
  if (!had || had.via) await sysMsg(S.chats.get('c:' + c.id), scanned ? T('Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.', c.name) : T('Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.', c.name));
  toast(had && !had.via ? T('{0} aktualisiert', c.name) : T('{0} hinzugefügt', c.name)); renderList(); openChat('c:' + c.id);
}

/* ---------- Regeln, Blockieren, Melden ----------
   Google Play verlangt das von jeder App, in der man sich schreibt, auch im Firmenteam (David, 1.1.2027, 23:57). Die Regeln bestätigt jeder, bevor er schreiben kann.
   Eine Meldung ist eine gewöhnliche, verschlüsselte Nachricht an den Admin: So kommt sie auch bei einer älteren Version an, und der Server sieht nichts davon. */
const REGELN = () => [T('Verboten sind Beleidigungen, Drohungen, Hass, Gewalt, sexuelle Inhalte, besonders mit Kindern, und alles, was gegen das Gesetz ist.'), T('Stört dich etwas: Halte die Nachricht gedrückt und melde sie, oder blockiere die Person.')];
function regelnSeite() {
  if (S.me.regeln || $('#regeln')) return; const d = document.createElement('div'); d.className = 'onb'; d.id = 'regeln';
  d.innerHTML = `<div class="hero">${LOGO}<p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>${WELLE}</div><div class="deck"><h2>${T('Regeln')}</h2>${REGELN().map(x => `<p>${x}</p>`).join('')}<button class="btn" data-a="ja">${T('Einverstanden')}</button></div>`;
  d.querySelector('[data-a=ja]').onclick = () => { d.remove(); S.me.regeln = Date.now(); saveMe().catch(e => console.warn('Briefanger', e)); }; document.body.appendChild(d);
}
const blockiert = ch => !!ch && ch.type === 'c' && !!(haupt(S.contacts.get(ch.id.slice(2))) || {}).block;
const blockierte = () => [...S.contacts.values()].filter(c => c.block && !c.fuer).sort((a, b) => (a.alias || a.name).localeCompare(b.alias || b.name));
async function blockieren(c, an) { if (an) c.block = 1; else delete c.block; await meldeKontakt(c); renderList(); if (S.cur === 'c:' + c.id) openChat(S.cur); if (an) toast(T('Blockiert')); return true; }
async function blockFrage(c) { return await ask(T('Blockieren'), T('Du bekommst von {0} keine Nachrichten mehr, auch in Gruppen nicht. {0} erfährt nichts davon.', esc(c.alias || c.name)), T('Blockieren'), true) && blockieren(c, true); }
/* Wer bekommt die Meldung? In der App die Admins der Firma; für Leute ohne die App die Person, die sie eingeladen hat */
function meldeAn(c) {
  const l = EMB ? (EMB.team || []).filter(k => k && k.chef).map(k => k.b) : [S.contacts.has(S.me.gast) ? S.me.gast : ([...S.contacts.values()].filter(x => !x.fuer && !x.via).sort((a, b) => (a.added || 0) - (b.added || 0))[0] || {}).id];
  return [...new Set(l.map(b => haupt(S.contacts.get(b))))].filter(x => x && x.id !== c.id && !istIch(x.id));
}
function melden(c, m) {
  if (!c) return; const an = meldeAn(c);
  const s = sheet(`<h2>${T('Melden')}: ${esc(c.alias || c.name)}</h2>${an.length ? `<p>${T('Die Meldung geht an {0}, mit deinem Namen und dem, was du meldest.', an.map(x => esc(x.alias || x.name)).join(', '))}</p><label class="fld"><span>${T('Was ist passiert? (freiwillig)')}</span><input id="mw" maxlength="300"></label><button class="btn" data-ok>${T('Melden')}</button>` : `<p>${T('Hier gibt es sonst keinen Admin. Du kannst die Person blockieren.')}</p>`}${c.block ? '' : `<button class="btn sec" data-bl>${T('Blockieren')}</button>`}`);
  const ok = s.querySelector('[data-ok]'), bl = s.querySelector('[data-bl]');
  if (bl) bl.onclick = () => { s.remove(); blockFrage(c); };
  if (ok) ok.onclick = async () => {
    const w = s.querySelector('#mw').value.trim(), wo = m && S.chats.get(m.chat); s.remove();
    const x = '⚑ ' + T('Meldung über {0}', c.name) + (m ? `\n«${preview(m).slice(0, 1500)}» (${wo && wo.type === 'g' ? chatTitle(wo) + ', ' : ''}${new Date(m.ts).toLocaleString(LOC)})` : '') + (w ? '\n' + w : '');
    for (const z of an) { const n = await newMsg(await ensureChat('c:' + z.id), { x }, { up: true }); await doUpload(n.id); }
    renderList(); if (S.cur) renderMsgs(true); toast(T('Gemeldet'));
  };
}

/* ---------- Seiten ---------- */
function newSheet() {
  const s = sheet(`<h2>${T('Neu')}</h2>
    <button class="mi" data-a="qr">${ico('qr')} <div><div>${T('Mein QR-Code zeigen')}</div><div class="small">${T('Jemand scannt dich – fertig')}</div></div></button>
    <button class="mi" data-a="scan">${ico('scan')} <div><div>${T('QR-Code scannen')}</div><div class="small">${T('Kontakt hinzufügen')}</div></div></button>
    <button class="mi" data-a="group">${ico('group')} <div><div>${T('Neue Gruppe')}</div><div class="small">${T('aus deinen Kontakten')}</div></div></button>
    <h3 class="small" style="margin:14px 0 4px">${T('Kontakte')}</h3><div id="cl"></div>`);
  const cs = [...S.contacts.values()].filter(c => !c.via && !c.fuer).sort((a, b) => (a.alias || a.name).localeCompare(b.alias || b.name));
  s.querySelector('#cl').innerHTML = cs.length ? cs.map(c => `<div class="row" data-c="${esc(c.id)}">${avatar('c:' + c.id, c.alias || c.name, 's')}<div class="mid"><div class="nm">${esc(c.alias || c.name)}</div><div class="small">${c.team ? T('Team') + ' · ' : ''}${c.verified ? '✔ ' + T('bestätigt') : T('nicht bestätigt')}</div></div></div>`).join('') : `<p>${T('Noch keine Kontakte.')}</p>`;
  s.onclick = async e => {
    const a = e.target.closest('[data-a]'), r = e.target.closest('[data-c]');
    if (a) { s.remove(); if (a.dataset.a === 'qr') showMyQr(); if (a.dataset.a === 'scan') scanContact(); if (a.dataset.a === 'group') groupPicker(); }
    if (r) { s.remove(); const ch = await ensureChat('c:' + r.dataset.c); ch.hidden = false; await saveChat(ch); openChat(ch.id); }
  };
}
function groupPicker(ch) {
  const cs = [...S.contacts.values()].filter(c => !c.via && !c.fuer && !c.block && (!ch || !dabei(ch, c))).sort((a, b) => (a.alias || a.name).localeCompare(b.alias || b.name));
  if (!cs.length) return toast(ch ? T('Alle Kontakte sind schon drin.') : T('Füge zuerst Kontakte hinzu (QR-Code).'));
  const s = sheet(`<h2>${ch ? T('Mitglieder hinzufügen') : T('Neue Gruppe')}</h2>${ch ? '' : `<label class="fld"><span>${T('Name der Gruppe')}</span><input id="gn" maxlength="60"></label>`}
    ${cs.map(c => `<label class="chk"><input type="checkbox" value="${esc(c.id)}"> ${esc(c.alias || c.name)} ${c.verified ? '' : `<span class="pill warn">${T('nicht bestätigt')}</span>`}</label>`).join('')}
    <button class="btn" data-ok>${ch ? T('Hinzufügen') : T('Gruppe erstellen')}</button>`);
  s.querySelector('[data-ok]').onclick = async () => {
    const ids = [...s.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value); if (!ids.length) return toast(T('Wähle mindestens eine Person.'));
    if (ch) { ch.members = [...ch.members, ...ids]; await saveChat(ch); await meldeGruppe(ch); await anAlle(ch, groupWire(ch)); await sysMsg(ch, T('Du hast {0} hinzugefügt.', ids.map(cName).join(', '))); s.remove(); openChat(ch.id); return; }
    const n = s.querySelector('#gn').value.trim(); if (!n) return toast(T('Gib der Gruppe einen Namen.')); s.remove(); createGroup(n, ids);
  };
}
async function kontaktLoeschen(id) {
  const c = S.contacts.get(id); await deleteChat('c:' + id); if (!c || c.block) return;   /* blockiert bleibt blockiert */
  if (![...S.chats.values()].some(ch => ch.type === 'g' && dabei(ch, c))) for (const x of [...S.contacts.values()]) { if (x.id === id || x.fuer === id) { hintsWeg(x.id); S.contacts.delete(x.id); await DB.del('contacts', x.id); } } else { c.via = 'gruppe'; await DB.put('contacts', c); }
}
async function contactPage(id) {
  const c = haupt(S.contacts.get(id)); if (!c) return; id = c.id; const sn = await safetyNumber(c.p, kennung(c.mit));
  const p = page(c.alias || c.name, `<div style="text-align:center;padding:20px">${avatar('c:' + c.id, c.alias || c.name).replace('class="av ', 'class="av " style="width:96px;height:96px;font-size:36px;margin:0 auto;').replace('" style="background', ';background')}<h2 style="margin:10px 0 2px">${esc(c.alias || c.name)}</h2><div class="small">${T('nennt sich «{0}»', esc(c.name))}${c.team ? ' · ' + T('Team') : ''}</div></div>
  <div class="card"><h3>${T('Sicherheitsnummer')}</h3><p class="small">${T('Vergleicht diese Zahlen auf beiden Handys – oder scannt euch gegenseitig. Stimmen sie, liest niemand mit.')}</p><div class="safety">${sn.map(x => `<span>${x}</span>`).join('')}</div>
  <p>${c.verified ? `<span class="pill ok">✔ ${T('bestätigt')}</span>` : c.keyChanged ? `<span class="pill warn">${T('Schlüssel hat sich geändert')}</span>` : `<span class="pill warn">${T('noch nicht bestätigt')}</span>`}</p>
  <button class="btn" data-a="scan">${ico('scan')} ${T('Code scannen und bestätigen')}</button>${c.verified ? '' : `<button class="btn sec" data-a="ok">${T('Zahlen stimmen überein')}</button>`}</div>
  <div class="card"><button class="mi" data-a="name">${ico('edit')} ${T('Umbenennen (nur bei dir)')}</button><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button>
  <button class="mi" data-a="melden">${ico('flag')} ${T('Melden')}</button><button class="mi${c.block ? '' : ' dan'}" data-a="block">${ico('ban')} ${c.block ? T('Blockierung aufheben') : T('Blockieren')}</button>
  <button class="mi dan" data-a="del">${ico('trash')} ${T('Kontakt und Chat löschen')}</button></div>
  <p class="small" style="padding:0 16px">${T('Server')}: ${esc(wirt(c.s))}${c.via ? ' · ' + T('bekannt über eine Gruppe') : ''}</p>`);
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'scan') { p.remove(); scanContact(c.id); }
    if (a.dataset.a === 'ok') { c.verified = true; c.qr = 1; c.keyChanged = false; await DB.put('contacts', c); await meldeKontakt(c); p.remove(); contactPage(id); toast('✔ ' + T('Bestätigt')); }
    if (a.dataset.a === 'name') { const n = await prompt2(T('Umbenennen'), T('Name, den nur du siehst'), c.alias || c.name); if (n !== null) { c.alias = n.trim() || null; await DB.put('contacts', c); await meldeKontakt(c); p.remove(); renderList(); if (S.cur) openChat(S.cur); } }
    if (a.dataset.a === 'exp') { p.remove(); expPicker(S.chats.get('c:' + id)); }
    if (a.dataset.a === 'melden') melden(c);
    if (a.dataset.a === 'block') { if (c.block ? await blockieren(c, false) : await blockFrage(c)) { p.remove(); contactPage(id); } }
    if (a.dataset.a === 'del') { if (!await ask(T('Kontakt löschen?'), T('Chat, Fotos und Schlüssel dieses Kontakts werden auf diesem Gerät gelöscht.'), T('Löschen'), true)) return; await anMich({ k: 'kw', c: 'c:' + id }); await kontaktLoeschen(id); p.remove(); closeChat(); }
  };
}
async function groupPage(id) {
  const ch = S.chats.get(id); const amAdmin = istIch(ch.admin) && !ch.left, wer = mitglieder(ch), chef = istIch(ch.admin) ? S.me.box : person(ch.admin);
  const p = page(ch.name, `<div style="text-align:center;padding:20px"><div class="av" style="width:96px;height:96px;margin:0 auto;background:#5e5e5e">${ico('group', 'style="width:48px;height:48px"')}</div><h2 style="margin:10px 0 2px">${esc(ch.name)}</h2><div class="small">${T('{0} Mitglieder', wer.length)}</div></div>
  <div class="card"><h3>${T('Mitglieder')}</h3>${wer.map(b => { const c = S.contacts.get(b); return `<div class="row" data-m="${esc(b)}" style="padding:8px 0">${avatar('c:' + b, cName(b), 's')}<div class="mid" style="border:0"><div class="nm">${esc(cName(b))}${b === chef ? ' <span class="pill">Admin</span>' : ''}</div><div class="small">${b === S.me.box ? '' : c && c.block ? T('Blockiert') : c && c.verified ? '✔ ' + T('bestätigt') : T('nicht selbst bestätigt')}</div></div>${amAdmin && b !== S.me.box ? `<button class="ib" data-rm="${esc(b)}" style="color:var(--danger)">${ico('x')}</button>` : ''}</div>`; }).join('')}
  ${amAdmin ? `<button class="mi" data-a="add">${ico('plus')} ${T('Mitglieder hinzufügen')}</button><button class="mi" data-a="name">${ico('edit')} ${T('Gruppe umbenennen')}</button>` : ''}</div>
  <div class="card"><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button>${ch.left ? `<button class="mi dan" data-a="del">${ico('trash')} ${T('Gruppe löschen')}</button>` : `<button class="mi dan" data-a="leave">${ico('out')} ${T('Gruppe verlassen')}</button>`}</div>
  <p class="small" style="padding:0 16px">${T('Mitglieder, die du nicht selbst gescannt hast, kennst du über den Admin der Gruppe. Für volle Sicherheit: Sicherheitsnummer vergleichen (auf das Mitglied tippen).')}</p>`);
  p.onclick = async e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { e.stopPropagation(); if (!await ask(T('Entfernen?'), T('{0} aus der Gruppe entfernen?', esc(cName(rm.dataset.rm))), T('Entfernen'), true)) return; const old = recipients(ch); ch.members = ch.members.filter(b => person(b) !== rm.dataset.rm); await saveChat(ch); await meldeGruppe(ch); await sendObj(old, groupWire(ch), null, ichIn(ch)); await sysMsg(ch, T('Du hast {0} entfernt.', cName(rm.dataset.rm))); p.remove(); groupPage(id); return; }
    const mm = e.target.closest('[data-m]'); if (mm && mm.dataset.m !== S.me.box) { contactPage(mm.dataset.m); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'add') { p.remove(); groupPicker(ch); }
    if (a.dataset.a === 'name') { const n = await prompt2(T('Gruppe umbenennen'), T('Name'), ch.name); if (n && n.trim()) { ch.name = n.trim().slice(0, 60); await saveChat(ch); await meldeGruppe(ch); await anAlle(ch, groupWire(ch)); p.remove(); openChat(id); } }
    if (a.dataset.a === 'exp') { p.remove(); expPicker(ch); }
    if (a.dataset.a === 'leave') { if (!await ask(T('Gruppe verlassen?'), T('Du bekommst danach keine Nachrichten dieser Gruppe mehr.'), T('Verlassen'), true)) return; await anMich({ k: 'gl', c: id }); await anAlle(ch, { t: 'gl', g: id.slice(2) }); ch.left = true; ch.members = ch.members.filter(b => !istIch(b)); await saveChat(ch); await sysMsg(ch, T('Du hast die Gruppe verlassen.')); p.remove(); openChat(id); }
    if (a.dataset.a === 'del') { await anMich({ k: 'kw', c: id }); await deleteChat(id); p.remove(); closeChat(); }
  };
}
function expPicker(ch) {
  const s = sheet(`<h2>${T('Selbstlöschende Nachrichten')}</h2><p>${T('Neue Nachrichten in diesem Chat verschwinden nach der gewählten Zeit – bei allen.')}</p>${EXP.map(([v, n]) => `<label class="chk"><input type="radio" name="ex" value="${v}" ${ch.exp === v ? 'checked' : ''}> ${T(n)}</label>`).join('')}<button class="btn" data-ok>${T('Speichern')}</button>`);
  s.querySelector('[data-ok]').onclick = async () => { const v = +s.querySelector('input:checked').value; s.remove(); if (v === ch.exp) return; ch.exp = v; const am = stempel(ch, 'expAm'); await saveChat(ch); const o = { t: 'set', e: v }; if (ch.type === 'g') o.g = ch.id.slice(2); await anMich({ k: 'set', c: ch.id, e: v, am }); await anAlle(ch, o); await sysMsg(ch, v ? T('Du hast selbstlöschende Nachrichten eingeschaltet ({0}).', expName(v)) : T('Du hast selbstlöschende Nachrichten ausgeschaltet.')); openChat(ch.id); };
}
async function deleteChat(id) { for (const m of await DB.byChat(id)) await wipeMsg(m, false, true); S.drawn = null; if (S.cur === id) renderMsgs(); const ch = S.chats.get(id); if (ch && ch.type === 'c') { ch.last = null; ch.lastTs = 0; ch.unread = 0; ch.hidden = true; if (S.cur === id) $('#txt').value = ''; delete ch.entwurf; await saveChat(ch); } else { S.chats.delete(id); await DB.del('chats', id); } renderList(); }
async function chatLeeren(id, bis) { for (const m of await DB.byChat(id)) if (m.ts <= bis + 60000) await wipeMsg(m, false, true); await vorschauNeu(id); if (S.cur === id) renderMsgs(); }
function chatMenu() {
  const ch = S.chats.get(S.cur); if (!ch) return;
  const s = sheet(`<button class="mi" data-a="info">${ico('info')} ${ch.type === 'g' ? T('Gruppen-Info') : T('Kontakt-Info und Sicherheitsnummer')}</button><button class="mi" data-a="exp">${ico('timer')} ${T('Selbstlöschende Nachrichten')}</button><button class="mi" data-a="pin">${ico('pin')} ${ch.pinned ? T('Nicht mehr anheften') : T('Chat anheften')}</button><button class="mi dan" data-a="clear">${ico('trash')} ${T('Chat leeren')}</button>`);
  s.onclick = async e => { const a = e.target.closest('[data-a]'); if (!a) return; s.remove(); const k = a.dataset.a;
    if (k === 'info') ch.type === 'g' ? groupPage(ch.id) : contactPage(ch.id.slice(2));
    if (k === 'exp') expPicker(ch);
    if (k === 'pin') { ch.pinned = !ch.pinned; const am = stempel(ch, 'pinAm'); await saveChat(ch); await anMich({ k: 'cm', c: ch.id, p: ch.pinned ? 1 : 0, am }); renderList(); }
    if (k === 'clear') { if (!await ask(T('Chat leeren?'), T('Alle Nachrichten und Fotos dieses Chats werden auf diesem Gerät gelöscht.'), T('Leeren'), true)) return; const bis = Date.now(); await anMich({ k: 'leer', c: ch.id, bis }); await chatLeeren(ch.id, bis); }
  };
}
function msgMenu(el, x, y) {
  DB.get('msgs', el.dataset.id).then(m => {
    if (!m || m.sys) return; document.querySelectorAll('.ctx').forEach(e => e.remove()); const mine = m.from === 'me'; const myR = (m.re || {}).me;
    const d = document.createElement('div'); d.className = 'ctx';
    d.innerHTML = (m.del ? '' : `<div class="em">${['👍', '✅', '👀', '❓', '😄', '💙'].map(e => `<button data-e="${e}" class="${myR === e ? 'on' : ''}">${e}</button>`).join('')}</div>`) +
      (m.del ? '' : `<button class="mi" data-a="reply">${ico('reply')} ${T('Antworten')}</button>`) + (m.x && !m.del ? `<button class="mi" data-a="copy">${ico('copy')} ${T('Kopieren')}</button>` : '') +
      ((m.f || m.v) && !m.del ? `<button class="mi" data-a="save">${ico('save')} ${T('Speichern / Teilen')}</button>` : '') +
      (mine && m.n > 0 ? `<button class="mi" data-a="info">${ico('info')} ${T('Info')}</button>` : '') +
      (!mine && !m.del && S.contacts.has(m.from) ? `<button class="mi" data-a="melden">${ico('flag')} ${T('Melden')}</button>` : '') +
      `<button class="mi dan" data-a="delme">${ico('trash')} ${T('Für mich löschen')}</button>` + (mine && !m.del ? `<button class="mi dan" data-a="delall">${ico('trash')} ${T('Für alle löschen')}</button>` : '');
    document.body.appendChild(d); const r = d.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; d.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    const off = e => { if (!d.contains(e.target)) { d.remove(); document.removeEventListener('pointerdown', off, true); } }; setTimeout(() => document.addEventListener('pointerdown', off, true), 10);
    d.onclick = async e => {
      const em = e.target.closest('[data-e]'), a = e.target.closest('[data-a]'); d.remove(); const ch = S.chats.get(m.chat);
      if (em) { const v = myR === em.dataset.e ? '' : em.dataset.e, n = await aendern(m.id, x => { if (x.del) return false; if (v) x.re.me = v; else delete x.re.me; stempel(x, 'reAm'); }); if (!n) return; updMsg(n); const o = { t: 're', id: m.id, e: v }; if (ch.type === 'g') o.g = ch.id.slice(2); await anMich({ k: 're', id: m.id, e: v, am: n.reAm }); anAlle(ch, o, null, m); return; }
      if (!a) return; const k = a.dataset.a;
      if (k === 'reply') setReply(m);
      if (k === 'copy') { try { await navigator.clipboard.writeText(m.x); toast(T('Kopiert')); } catch (e) { } }
      if (k === 'save') saveFiles(m);
      if (k === 'melden') melden(haupt(S.contacts.get(m.from)), m);
      if (k === 'info') { const n = m.n || 1; sheet(`<h2>${T('Nachricht')}</h2><p>${T('Gesendet: {0}', new Date(m.ts).toLocaleString(LOC))}</p><p>${T('Zugestellt: {0} von {1}', m.dl.length, n)}${m.dl.length ? ' (' + m.dl.map(cName).map(esc).join(', ') + ')' : ''}</p><p>${T('Gelesen: {0} von {1}', m.rd.length, n)}${m.rd.length ? ' (' + m.rd.map(cName).map(esc).join(', ') + ')' : ''}</p><p class="small">${T('«Gelesen» erscheint nur, wenn die andere Seite Lesebestätigungen eingeschaltet hat.')}</p>`); }
      if (k === 'delme') { await anMich({ k: 'weg', ids: [m.id] }); await wipeMsg(m, false); await vorschauNeu(m.chat); }
      if (k === 'delall') { if (!await ask(T('Für alle löschen?'), T('Die Nachricht wird bei allen ersetzt durch «gelöscht». Wer sie schon gesehen hat, hat sie gesehen.'), T('Löschen'), true)) return; if (await niemandHat(m.id)) return; const o = { t: 'del', id: m.id }; await anMich({ k: 'del', id: m.id }); await anAlle(ch, o, null, m); await wipeMsg(m, true); await vorschauNeu(m.chat); }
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
      <div class="stage">${u ? (isVid(f) ? `<video src="${esc(u)}" controls playsinline autoplay></video>` : `<img src="${esc(u)}" alt="">`) : `<div style="text-align:center">${bildDaten(f.th) ? `<img src="${bildDaten(f.th)}" alt="" style="max-height:46vh;opacity:.45">` : ''}<p>${f.err ? esc(f.err) : T('Wird geladen …')}</p></div>`}</div>${m.x ? `<div class="cap">${esc(m.x)}</div>` : '<div style="height:calc(14px + var(--safeB))"></div>'}`;
    if (!u && !f.err) { await fetchFile(m, f); const mm = await DB.get('msgs', m.id); if (mm && mm.f) { const nf = mm.f.find(x => x.b === f.b); if (nf) f.err = nf.err; } if (document.body.contains(v) && list[i] === f) show(); }
  }
  show(); let sx = 0;
  v.onclick = e => { if (e.target.closest('[data-x]')) close(); if (e.target.closest('[data-s]')) saveFiles({ id: m.id, chat: m.chat, f: [list[i]] }); };
  v.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  v.addEventListener('touchend', e => { if (e.target.closest('video')) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && list.length > 1) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } });
}
/* Anhängen: klappt direkt im Schreibfeld auf */
function anhZu() { const a = $('#anh'); if (a) { a.classList.add('hide'); a.innerHTML = ''; $('#btnAttach').classList.remove('on'); $('#btnAttach').setAttribute('aria-expanded', 'false'); } }
function attachSheet() {
  const a = $('#anh'); if (!a.classList.contains('hide')) return anhZu();
  a.innerHTML = `<button data-a="photo">${ico('image')} ${T('Galerie')}</button><button data-a="file">${ico('file')} ${T('Dokument')}</button><span class="small" style="flex:1 1 100%;padding:0 4px">${T('Fotos und Videos gehen in Originalgrösse raus.')}</span>`;
  a.classList.remove('hide'); $('#btnAttach').classList.add('on'); $('#btnAttach').setAttribute('aria-expanded', 'true');
  a.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; anhZu(); (b.dataset.a === 'photo' ? $('#photoPick') : $('#filePick')).click(); };
}
function previewSend(files) { openSendView(files); }

/* Senden-Vorschau: gross anzeigen, Bildtext dazu, abschicken */
function openSendView(files, reuse) {
  const ch = S.chats.get(S.cur); if (!ch || !files.length) return;
  const items = files.map(f => { const kind = /^image\//.test(f.type) ? 'img' : /^video\//.test(f.type) ? 'vid' : 'doc'; return { f, kind, url: kind === 'doc' ? null : URL.createObjectURL(f) }; });
  let i = 0; const el = document.createElement('div'); el.id = 'sendv';
  el.innerHTML = `<div class="vbar"><button class="ib" data-x aria-label="${T('Verwerfen')}">${ico('x')}</button><div style="flex:1;min-width:0"><div style="font-weight:650">${T('An {0}', esc(chatTitle(ch)))}</div><div class="small" id="svInfo"></div></div></div>
    <div class="stage" id="svStage"></div>${items.length > 1 ? '<div class="thumbs" id="svThumbs"></div>' : ''}
    <div class="sendrow"><input id="svCap" placeholder="${T('Bildtext hinzufügen')}" maxlength="2000" enterkeyhint="send" autocomplete="off"><button class="send" data-send><span>${T('Senden')}</span>${ico('send')}</button></div>`;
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
  cam.el.querySelector('#camMsg').innerHTML = `<div style="max-width:320px"><p style="font-size:18px;font-weight:650;margin:0 0 6px">${T('Kamera nicht erreichbar')}</p><p style="color:rgba(255,255,255,.75);margin:0 0 14px">${T('Erlaube Briefanger den Zugriff auf die Kamera in den Einstellungen des Handys. Oder nimm das Foto mit der Kamera-App auf:')}</p><button class="btn" data-c="native">${ico('cam')} ${T('Kamera-App öffnen')}</button></div>`;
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
   ${EMB ? '' : `<button class="mi" data-a="notif">${ico('bell')} ${T('Benachrichtigungen erlauben')}</button>`}<button class="mi" data-a="regeln">${ico('info')} ${T('Regeln')}</button>${blockierte().length ? `<button class="mi" data-a="blockierte">${ico('ban')} ${T('Blockierte Personen')} (${blockierte().length})</button>` : ''}</div>
  ${EMB ? '' : `<div class="card"><h3>${T('Passwort')}</h3><p class="small">${T('Damit bleiben deine Chats auf diesem Gerät verschlossen. Briefanger fragt bei jedem Öffnen danach.')}</p>${SCHLOSS.zu ? `<button class="mi" data-a="pwneu">${ico('key')} ${T('Passwort ändern')}</button><button class="mi" data-a="pwaus">${ico('x')} ${T('Passwort ausschalten')}</button>` : `<button class="mi" data-a="pwneu">${ico('lock')} ${T('Mit Passwort sperren')}</button>`}</div>`}
  ${geraeteKarte()}
  <div class="card"><h3>${T('Sicherung')}</h3><p class="small">${T('Wichtig auf dem iPhone: Safari kann Daten löschen. Sichere regelmässig – die Datei ist mit deinem Passwort verschlüsselt.')}</p>
   <button class="mi" data-a="export">${ico('save')} ${T('Sicherung erstellen')}</button><button class="mi" data-a="import">${ico('refresh')} ${T('Sicherung wiederherstellen')}</button></div>
  <div class="card"><h3>${T('Server')}${me.admin ? ' · ' + T('du bist Admin') : ''}</h3><p class="small mono">${esc(me.server)}</p><p class="small" id="srvState">${T('wird geprüft …')}</p>${me.admin ? `<button class="mi" data-a="stats">${ico('server')} ${T('Statistik (Admin)')}</button><button class="mi dan" data-a="rejoin">${ico('lock')} ${T('Neue Leute nur noch über mich')}</button>` : ''}</div>
  <div class="card"><h3>${T('Über')}</h3><p class="small">${APP_NAME} ${T('Version')} ${APP_VERSION} · ${T('gemeinfrei (The Unlicense)')}<br>${T('Verschlüsselung: ECDH P-256, HKDF-SHA-256, AES-GCM-256. Pakete auf feste Grössen aufgefüllt.')}</p>${EMB && EMB.guide ? `<button class="mi" data-a="guide">${ico('file')} ${esc(EMB.guide.text)}</button>` : ''}${EMB ? '' : `<button class="mi" data-a="update">${ico('refresh')} ${T('Nach Update suchen')}</button>`}<button class="mi dan" data-a="wipe">${ico('trash')} ${T('Alles auf diesem Gerät löschen')}</button></div>`);
  const ls = p.querySelector('#lang'); if (ls) ls.onchange = () => { try { localStorage.setItem('funkbox-lang', ls.value); } catch (e) { } location.reload(); };
  api('ping').then(j => { p.querySelector('#srvState').textContent = '✔ ' + T('erreichbar · Pakete werden nach {0} Tagen gelöscht', j.frist); }).catch(e => { p.querySelector('#srvState').textContent = '✖ ' + e.message; });
  geraeteKarteBereit(p, () => { p.remove(); settings(); });
  p.onchange = async e => { const k = e.target.dataset.k; if (k) { me[k] = e.target.checked; await saveMe(); } };
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'name') { const n = await prompt2(T('Dein Name'), T('So sehen dich neue Kontakte'), me.name); if (n && n.trim()) { me.name = n.trim().slice(0, 40); const am = stempel(me, 'nameAm'); await saveMe(); await anMich({ k: 'name', n: me.name, am }); await sendObj([...S.contacts.values()].filter(c => !c.fuer), { t: 'card', n: me.name }); publishCard(); p.remove(); settings(); } }
    if (k === 'qr') showMyQr();
    if (k === 'regeln') sheet(`<h2>${T('Regeln')}</h2>${REGELN().map(x => `<p>${x}</p>`).join('')}`);
    if (k === 'blockierte') { const b = sheet(`<h2>${T('Blockierte Personen')}</h2>${blockierte().map(c => `<button class="mi" data-b="${esc(c.id)}">${ico('user')} ${esc(c.alias || c.name)}</button>`).join('')}`); b.onclick = e => { const x = e.target.closest('[data-b]'); if (x) { b.remove(); p.remove(); contactPage(x.dataset.b); } }; }
    if (k === 'guide') EMB.guide.open();
    if (k === 'notif') { if (!('Notification' in window)) return toast(isIOS && !standalone() ? T('Zuerst zum Home-Bildschirm hinzufügen.') : T('Nicht möglich auf diesem Gerät.')); const r = await Notification.requestPermission(); toast(r === 'granted' ? T('Erlaubt. Hinweis: Ohne Push nur, solange die App offen ist.') : T('Nicht erlaubt.')); }
    if (k === 'pwneu' || k === 'pwaus') {
      let alt = null; if (SCHLOSS.zu) { alt = await prompt2(T('Bisheriges Passwort'), T('Passwort'), '', 'password'); if (alt == null) return; try { await schlossOeffnen(await schlossLesen(), alt); } catch (e) { return toast(T('Passwort falsch.')); } }
      let neu = ''; if (k === 'pwneu') { neu = await pwNeu(T('Neues Passwort')); if (!neu) return; }
      try { await schlossSetzen(neu, alt); await tresorUmzug(); } catch (e) { console.warn(e); return toast(T('Fehler: {0}', e.message), 5000); }
      toast(neu ? T('Gespeichert. Briefanger fragt beim nächsten Öffnen nach dem Passwort.') : T('Das Passwort ist ausgeschaltet.'), 4000); p.remove(); settings();
    }
    if (k === 'export') exportBackup();
    if (k === 'import') $('#importPick').click();
    if (k === 'stats') { try { const j = await api('stats', { h: { 'X-Admin': me.admin } }); sheet(`<h2>${T('Server-Statistik')}</h2><p>${T('Postfächer: {0} (aktiv in 30 Tagen: {1})', j.postfaecher, j.aktiv30)}</p><p>${T('Wartende Pakete: {0} ({1})', j.pakete, fmtSize(j.paketBytes))}</p><p>${T('Dateien: {0} ({1})', j.dateien, fmtSize(j.dateiBytes))}</p><p>${T('Frist: {0} Tage · frei: {1}', j.frist, j.frei ? fmtSize(j.frei) : '?')}</p><p class="small">${T('Inhalte sieht auch der Admin nicht.')}</p>`); } catch (e) { toast(e.message); } }
    if (k === 'rejoin') { if (!await ask(T('Neue Leute nur noch über dich?'), T('Ab jetzt können nur noch Personen beitreten, die <b>deinen</b> QR-Code scannen. Alle bestehenden Chats laufen normal weiter.'), T('Ja, so machen'), true)) return; const j = rid(24); try { await api('join', { method: 'POST', h: { 'X-Admin': me.admin }, body: j }); me.join = j; await saveMe(); if (EMB && EMB.onJoin) EMB.onJoin(j); toast(T('Erledigt: Neue Leute nur noch über dich.')); } catch (e) { toast(e.message); } }
    if (k === 'update') { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); toast(T('Geprüft. Neue Version wird beim nächsten Start aktiv.')); }
    if (k === 'wipe') { if (!await ask(T('Alles löschen?'), T('Schlüssel, Kontakte, Chats und Fotos auf diesem Gerät werden gelöscht. Ohne Sicherung ist das endgültig.'), T('Alles löschen'), true)) return; if (mehrere()) { toast(T('Einen Moment …')); await geraetWeg(S.me.dev); } else if (EMB && EMB.geraetWeg) try { EMB.geraetWeg(S.me.dev); } catch (e) { } allesWeg(); }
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
  const salt = rnd(16), iv = rnd(12); let ct;
  try { ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt), te.encode(JSON.stringify(data)))); } catch (e) { console.warn(e); return toast(withFiles ? T('Mit allen Fotos ist die Sicherung zu gross für dieses Gerät. Bitte ohne Fotos sichern.') : T('Fehler: {0}', e.message), 6000); }
  const file = new File([te.encode('FBK1'), salt, iv, ct], `${T('Briefanger-Sicherung')}_${stamp().slice(0, 8)}.briefanger`, { type: 'application/octet-stream' });
  if (EMB && EMB.saveFile) { try { await EMB.saveFile(file); } catch (e) { toast(e.message || String(e)); } return; }
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function importBackup(file) {
  const u = new Uint8Array(await file.arrayBuffer()); if (td.decode(u.subarray(0, 4)) !== 'FBK1') return toast(T('Keine Briefanger-Sicherung.'));
  const pw = await prompt2(T('Passwort der Sicherung'), T('Passwort'), '', 'password'); if (!pw) return;
  let data; try { data = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(20, 32) }, await pwKey(pw, u.subarray(4, 20)), u.subarray(32)))); } catch (e) { return toast(T('Passwort falsch oder Datei beschädigt.')); }
  if (S.me && !await ask(T('Wiederherstellen?'), T('Alles auf diesem Gerät wird durch die Sicherung ersetzt.'), T('Ersetzen'), true)) return;
  /* Alles in einem Zug: Reicht der Platz nicht, bleibt der alte Stand vollständig erhalten */
  const ST = ['kv', 'contacts', 'chats', 'msgs', 'files', 'out'], alt = S.me;
  try {
    S.ruht = true;   /* bis zum Neuladen nichts mehr abholen */
    const mich = data.me, andere = verlinkbar() ? (EMB.geraete || []).filter(g => g && !(alt && g.dev === alt.dev)) : [];
    /* Das bisherige Postfach dieses Geräts bleibt als weitere Kennung, sonst gingen Nachrichten verloren, die noch dorthin kommen */
    const raus = alt && !alt.neu && alt.box !== mich.box && !(mich.alias || []).some(k => k.box === alt.box) && (EMB || S.contacts.size) ? await Promise.all(kennungen().map(kennungRaus)) : [];
    mich.priv = await crypto.subtle.importKey('jwk', mich.priv, EC, true, ['deriveBits']); mich.dev = 'g' + rid(9); for (const k of ['auf', 'will', 'neu', 'neuGer', 'dazu']) delete mich[k]; if (alt && alt.dev) { if (mich.ger) delete mich.ger[alt.dev]; mich.fort = [...(mich.fort || []), alt.dev].slice(-30); }
    if (raus.length) mich.dazu = { ids: raus, an: [...S.contacts.keys()] }; if (andere.length) mich.will = Date.now(); S.me = mich;   /* läuft dasselbe Postfach noch auf einem anderen Gerät, melden sie sich an */
    for (const c of data.contacts) { const pk = await pairKeys(c.p); c.key = pk.key; c.hint = pk.hint; }
    const ein = [], dazu = async (st, v, k) => { ein.push([st, TRESOR.key ? await tresorZu(st, k === undefined ? v.id : k, v)() : v, k]); };
    await dazu('kv', data.me, 'me'); for (const c of data.contacts) await dazu('contacts', c); for (const ch of data.chats) await dazu('chats', ch); for (const m of data.msgs) await dazu('msgs', m);
    for (const [k, f] of Object.entries(data.files || {})) { const b = new Blob([b64.dec(f.d)], { type: f.t }); f.d = ''; await dazu('files', b, k); }
    for (const st of ST) await DB.kette[st]; const sl = await schlossLesen();
    await new Promise((res, rej) => {
      const t = DB.db.transaction(ST, 'readwrite'); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error || new Error('abort')); const o = n => t.objectStore(n);
      ST.forEach(n => o(n).clear()); ein.forEach(([st, v, k]) => k === undefined ? o(st).put(v) : o(st).put(v, k)); if (sl) o('kv').put(sl, 'schloss'); if (TRESOR.key) o('kv').put({ v: 1, at: Date.now() }, 'tresor');
    });
  } catch (e) { S.me = alt; S.ruht = false; console.warn(e); return toast(T('Wiederherstellen ging nicht, es wurde nichts geändert. Ist genug Speicherplatz frei?'), 6000); }
  toast(T('Wiederhergestellt.')); if (alt && verlinkbar()) { S.me = alt; try { await (alt.neu ? postfachEnde(alt) : abmelden(alt.dev)); } catch (e) { console.warn('Briefanger', e); } }
  setTimeout(() => location.reload(), 600);
}

/* ---------- Start (Onboarding) ---------- */
/* App und Server sind dieselbe Datei. «?fb» trennt die Messenger-Anfragen von anderen Aufgaben derselben Datei (z. B. sync.php von David's APP); funkbox.php überliest es. */
const SERVER = () => location.origin + location.pathname + '?fb';
const pageUrl = s => String(s || '').replace(/([?&])fb(=[^&#]*)?(?=&|#|$)/, '$1').replace(/[?&]+$/, '');   /* Adresse der Seite zum Installieren */
const teamCard = b => (EMB && Array.isArray(EMB.team) ? EMB.team.find(x => x && x.b === b) : null) || null;
/* Teamkollegen aus David's APP als Kontakte übernehmen: Ihre Karten kommen verschlüsselt über den Abgleich der App */
async function importTeam(cards) {
  if (!S.me || !Array.isArray(cards)) return; if (EMB) EMB.team = cards; if (S.me.neu) return; let any = false;   /* neu: wartet noch auf das andere eigene Gerät */
  for (const card of cards) {
    if (!card || typeof card.b !== 'string' || typeof card.p !== 'string' || typeof card.w !== 'string' || !/^https?:\/\//.test(card.s || '') || istIch(card.b)) continue;
    const had = S.contacts.get(card.b); if (had && (had.p !== card.p || (had.fuer && !had.ohne))) continue;   /* die Karte eines früheren Postfachs ist veraltet */
    if (had && had.team && had.p === card.p && had.w === card.w && had.s === card.s && had.name === String(card.n || had.name).slice(0, 40)) { if (await teamStand(had, card, cards)) any = true; continue; }
    const c = await addContact(card, { verified: true, direct: true, noChat: true }); c.team = true; await DB.put('contacts', c);
    const ch = await ensureChat('c:' + c.id, { team: true }); if (!ch.team) { ch.team = true; await saveChat(ch); }
    if (had) await halloWeg(ch.id);
    if (!had) { c.known = false; await sendObj([c], { t: 'hello', c: myCard(), team: true }); c.known = true; await DB.put('contacts', c); }
    await teamStand(c, card, cards); any = true;
  }
  if (any) renderList();
}
/* Umzug auf einen anderen Webspace oder neuer Beitritts-Code: Die App kennt den neuen, Briefanger zieht mit und sagt es den Kontakten */
async function serverAbgleich() {
  if (!EMB || !S.me) return; let neu = false;
  if (EMB.join && S.me.join !== EMB.join) { S.me.join = EMB.join; neu = true; }
  /* Name in der App geändert: Briefanger zieht nach, ausser jemand hat ihn hier selber geändert */
  const vor = S.me.nameApp || (S.me.name === 'Admin' ? 'Admin' : ''), umbenannt = !!EMB.name && EMB.name !== S.me.name && !!vor && S.me.name === vor;
  if (umbenannt) S.me.name = String(EMB.name).slice(0, 40); if (EMB.name && S.me.nameApp !== EMB.name) { S.me.nameApp = EMB.name; neu = true; }
  if (EMB.server && EMB.server !== S.me.server) {
    for (const k of kennungen()) { k.server = EMB.server; k.lastSeq = 0; } S.rereg = null; S.kann = undefined; await saveMe();
    try { await poll(); } catch (e) { }   /* kennt der neue Server das Postfach nicht, meldet setNet es neu an */
    await sendObj([...S.contacts.values()].filter(c => c.known !== false), { t: 'card', n: S.me.name, s: S.me.server }); publishCard(); return;
  }
  if (neu) await saveMe();
  if (umbenannt) { await sendObj([...S.contacts.values()].filter(c => c.known !== false), { t: 'card', n: S.me.name, s: S.me.server }); publishCard(); }
}
window.funkboxServer = () => S.ruht ? null : serverAbgleich().catch(e => console.warn(e));
window.funkboxTeam = cards => S.ruht ? null : importTeam(cards);
/* Zurück-Taste der App: oberstes Fenster bzw. den Chat schliessen; false = nichts mehr zu schliessen */
window.funkboxBack = () => { const o = OV[OV.length - 1]; if (o) { ovClose(o, false); return true; } if (S.cur) { closeChat(); return true; } return false; };
window.funkboxOpen = id => { if (S.chats.has(id)) openChat(id); };
/* Die App zeigt den Messenger wieder: offenen Chat als gelesen markieren */
window.funkboxShown = async () => { if (S.ruht) return location.reload(); if (!S.me) return; const ch = S.cur && S.chats.get(S.cur); if (ch && ch.unread) { entwurfMerken(); const id = S.cur; S.cur = null; await openChat(id); } };
function publishCard() { if (EMB && EMB.onCard && S.me && !S.me.neu) try { EMB.onCard(myCard(), S.me.ersetzt || []); } catch (e) { } }
/* In David's APP: kein Onboarding mit QR-Code, die App liefert Server, Name und Beitritts-Code */
function embedStart() {
  const d = document.createElement('div'); d.className = 'onb'; d.id = 'onb'; S.onb = d;
  const hero = `<div class="hero">${LOGO}<p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>${WELLE}</div>`;
  const msg = (h, p, btn) => { d.innerHTML = hero + `<div class="deck"><h2>${h}</h2><p>${p}</p>${btn ? `<button class="btn" data-a="go">${btn}</button>` : ''}</div>`; };
  document.body.appendChild(d);
  if (!EMB.server) return msg(T('Noch kein Server'), T('Der Messenger läuft über die sync.php der App. Der Admin richtet sie unter Admin › Abgleich & Geräte ein.'));
  if (!EMB.join) return msg(T('Noch nicht eingerichtet'), T('Der Admin schaltet den Messenger unter Admin › Abgleich & Geräte › Messenger ein. Danach einmal abgleichen.'));
  const andere = () => (EMB.geraete || []).filter(g => geraetOk(g));
  const go = async (warten, ohne) => {   /* warten: Dieses Gerät übernimmt gleich die Nachrichten eines anderen eigenen Geräts. ohne: Das andere ist verloren */
    msg(T('Einen Moment …'), T('Dein Postfach wird eingerichtet.'));
    try {
      const reg = await register(EMB.server, EMB.join); await makeMe(EMB.name || T('Ich'), EMB.server, EMB.join, reg); if (warten || ohne) { S.me.neu = 1; await saveMe(); }
      await boot(); if (warten) { if (!await verbinden()) geraetZeigen(); } else if (ohne) await neuBeginnen(); else { publishCard(); importTeam(EMB.team || []); }
    } catch (e) { msg(T('Das hat nicht geklappt'), esc(e.status === 403 ? T('Der Beitritts-Code gilt nicht mehr. Bitte zuerst abgleichen.') : e.message), T('Nochmals versuchen')); }
  };
  const start = async () => {
    if (!istAus() && EMB.abgeglichen) { msg(T('Einen Moment …'), T('Dein Postfach wird eingerichtet.')); await EMB.abgeglichen(); }   /* neues Gerät: zuerst wissen, ob es schon andere eigene gibt */
    if (istAus()) { msg(T('Briefanger ist auf diesem Gerät ausgeschaltet.'), T('Deine Nachrichten siehst du auf deinem anderen Gerät.'), T('Einschalten')); d.querySelector('[data-a=go]').dataset.a = 'an'; return; }
    const l = andere(); if (!l.length || await serverKann() === false) return go();
    msg(T('Deine Nachrichten auch hier?'), T('Du benutzt Briefanger schon auf einem anderen Gerät: {0}. Hier erscheinen dann dieselben Nachrichten.', `<b>${esc(geraetNamen(l))}</b>`), T('Ja, auch hier'));
    d.querySelector('[data-a=go]').dataset.a = 'ja'; d.querySelector('.deck').insertAdjacentHTML('beforeend', `<button class="btn sec" data-a="aus">${T('Nicht auf diesem Gerät')}</button><button class="btn sec" data-a="neu">${T('Das andere Gerät gibt es nicht mehr')}</button>`);
  };
  d.onclick = async e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'go') go(); if (k === 'ja') go(true); if (k === 'aus') { setzAus(true); start(); } if (k === 'an') { setzAus(false); start(); } if (k === 'neu' && await ohneFrage()) go(false, true); };
  start();
}
/* ---------- Nur ein Fenster auf einmal ----------
   Zwei offene Fenster derselben Person würden sich gegenseitig Nachrichten wegholen und alte Stände zurückschreiben (neue Kontakte, Gruppen).
   Das Fenster, das gerade gebraucht wird, holt sich das Recht. Das andere ruht, bis man dort weitermacht oder das erste zu ist. */
const imBlick = () => !document.hidden && !(EMB && EMB.hidden && EMB.hidden());
function fensterRecht(nehmen) {   /* löst auf, sobald dieses Fenster an der Reihe ist. Ohne Web Locks (alte Browser): wie bisher */
  return new Promise(res => {
    let l = null; try { l = navigator.locks; } catch (e) { } if (!l || !l.request) return res();
    let habe = false; const frei = () => { habe = true; res(); return new Promise(() => { }); };
    try { l.request('briefanger/' + DBNAME, nehmen ? { steal: true } : {}, frei).catch(e => { if (habe) ruhen(); else { console.warn('Briefanger', e); res(); } }); } catch (e) { res(); }
  });
}
function ruhen() {   /* ein anderes Fenster hat übernommen */
  if (S.ruht) return; S.ruht = true; if (EMB && EMB.onUnread) try { EMB.onUnread(0); } catch (e) { }
  ruheSeite(); setTimeout(() => { try { DB.db.close(); } catch (e) { } }, 400);   /* zu: So schreibt hier nichts Altes mehr */
  fensterRecht(false).then(() => { if (navigator.locks) location.reload(); });
}
function ruheSeite() {
  if ($('#ruht')) return; const d = document.createElement('div'); d.className = 'onb'; d.id = 'ruht';
  d.innerHTML = `<div class="hero">${LOGO}<p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>${WELLE}</div><div class="deck"><h2>${T('In einem anderen Fenster offen')}</h2><p>${T('Briefanger läuft immer nur in einem Fenster, damit keine Nachricht verloren geht.')}</p><button class="btn" data-a="hier">${T('Hier weitermachen')}</button></div>`;
  d.querySelector('[data-a=hier]').onclick = () => location.reload(); document.body.appendChild(d);
}
let installEvt = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; const b = document.getElementById('instBtn'); if (b) b.classList.remove('hide'); });
/* Einfaches Linienbild: so installiert man auf dem iPhone */
/* Linienbild: so kommt Briefanger auf dem iPhone auf den Home-Bildschirm (iOS 26: Teilen steckt hinter ⋯) */
const HOWTO_IOS = `<svg class="howto" viewBox="0 0 340 112" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui,sans-serif">
<rect x="4" y="8" width="96" height="96" rx="16"/><rect x="14" y="74" width="54" height="20" rx="10"/><circle cx="84" cy="84" r="10"/><g fill="currentColor" stroke="none"><circle cx="80" cy="84" r="1.6"/><circle cx="84" cy="84" r="1.6"/><circle cx="88" cy="84" r="1.6"/></g><circle cx="84" cy="84" r="15" stroke="#19b5ff" stroke-width="2.6"/>
<path d="M106 56h12M114 52l4 4-4 4"/>
<rect x="124" y="8" width="96" height="96" rx="12"/><path d="M124 38h96M124 70h96"/><rect x="128" y="42" width="88" height="24" rx="6" stroke="#19b5ff" stroke-width="2.6"/><path d="M140 59v-9M136 53l4-4 4 4M135 55v6h10v-6"/><text x="152" y="58" font-size="11.5" fill="currentColor" stroke="none">Teilen</text>
<path d="M226 56h12M234 52l4 4-4 4"/>
<rect x="244" y="8" width="92" height="96" rx="12"/><path d="M244 38h92M244 70h92"/><rect x="248" y="42" width="84" height="24" rx="6" stroke="#19b5ff" stroke-width="2.6"/><rect x="254" y="48" width="12" height="12" rx="3"/><path d="M260 51v6M257 54h6"/><text x="270" y="52" font-size="9" fill="currentColor" stroke="none">Zum Home-</text><text x="270" y="62" font-size="9" fill="currentColor" stroke="none">Bildschirm</text></svg>`;
function onboarding(invite) {
  const d = document.createElement('div'); d.className = 'onb'; d.id = 'onb'; S.onb = d;
  const iosBrowser = isIOS && !standalone();
  const hero = `<div class="hero">${LOGO}<p class="promise">${T('Sicher schreiben, nur unter euch.')}</p>
    ${invite ? `<div class="chip">${ico('invite')} ${T('Einladung von {0}', esc(invite.n))}</div>` : `<ul class="facts"><li>${ico('lock')} ${T('Niemand liest mit, auch der Server nicht')}</li><li>${ico('invite')} ${T('Nur wer eingeladen ist, kommt rein')}</li><li>${ico('nophone')} ${T('Ohne Telefonnummer')}</li></ul>`}
    ${WELLE}</div>`;
  if (iosBrowser) {   /* iPhone im Browser: zuerst installieren, sonst nichts */
    d.innerHTML = hero + `<div class="deck"><h2>${T('Zuerst auf den Home-Bildschirm')}</h2><p>${T('So bleiben deine Chats sicher auf dem iPhone.')}</p>${HOWTO_IOS.replace('>Teilen<', '>' + (IOS_EN ? 'Share' : T('Teilen')) + '<').replace('>Zum Home-<', '>' + T('Zum Home-') + '<').replace('>Bildschirm<', '>' + T('Bildschirm') + '<')}
      <ol><li><span>${T('Unten rechts auf <b>⋯</b> tippen, dann auf <b>Teilen</b>.')}<span class="alt">${T('Ältere iPhones: direkt auf Teilen (Viereck mit Pfeil).')}</span></span></li>
      <li><span>${T('<b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.')}</span></li>
      <li><span>${T('Safari schliessen und <b>Briefanger</b> über das neue Symbol öffnen.')}</span></li></ol></div>`;
    document.body.appendChild(d); return;
  }
  const userDeck = (nm = '') => `<h2>${T('Wie heisst du?')}</h2><p>${T('Diesen Namen sehen deine Kontakte.')}</p>
    <label class="fld"><input id="nm" maxlength="40" autocomplete="nickname" placeholder="${T('Vorname')}" value="${esc(nm)}" aria-label="${T('Dein Name')}"></label>
    ${SCHLOSS.zu ? '' : `<label class="fld"><input id="npw" type="password" autocomplete="new-password" placeholder="${T('Passwort (freiwillig)')}" aria-label="${T('Passwort (freiwillig)')}"></label><p class="small">${T('Damit bleiben deine Chats auf diesem Gerät verschlossen. Briefanger fragt bei jedem Öffnen danach.')}</p>`}
    ${invite ? `<button class="btn" data-a="join">${ico('invite')} ${T('Beitreten')}</button>` : `<button class="btn" data-a="scan">${ico('scan')} ${T('Einladung scannen')}</button>
    <div class="links"><a href="#" data-a="paste">${T('Link statt QR-Code')}</a>&emsp;<a href="#" data-a="restore">${T('Sicherung laden')}</a></div>`}
    ${!standalone() ? `<button class="btn sec${installEvt ? '' : ' hide'}" id="instBtn">${ico('save')} ${T('Als App installieren')}</button>` : ''}
    <label class="fld" style="margin-top:14px"><select id="onbLang" aria-label="${T('Sprache')}">${LANGS.map(l => `<option value="${l}"${l === LANG ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label>`;
  const appDeck = () => `<div class="key">${ico('key')}</div><h2>${T('Noch nicht eingerichtet')}</h2><p>${T('Dieser Messenger gehört zu David’s APP. Der Admin schaltet ihn dort ein: Admin › Abgleich & Geräte › Messenger. Danach braucht es eine Einladung (QR-Code).')}</p>`;
  d.innerHTML = hero + `<div class="deck" id="deck">${userDeck()}</div>`;
  document.body.appendChild(d);
  d.addEventListener('change', e => { if (e.target.id === 'onbLang') { try { localStorage.setItem('funkbox-lang', e.target.value); } catch (x) { } location.reload(); } });
  api('ping', { server: SERVER() }).then(p => { if (!p.eingerichtet && !invite) d.querySelector('#deck').innerHTML = appDeck(); }).catch(() => { });
  if (invite) verfallen(invite).then(v => { if (v && d.isConnected && !S.me) { d.remove(); onboarding(null); toast(VERFALLEN(), 8000); } });   /* gleich sagen, nicht erst nach dem Ausfüllen */
  const name = () => { const n = d.querySelector('#nm').value.trim(); if (!n) { toast(T('Gib zuerst deinen Namen ein.')); d.querySelector('#nm').focus(); } return n; };
  d.onclick = async e => {
    const a = e.target.closest('[data-a],#instBtn'); if (!a) return; e.preventDefault();
    if (a.id === 'instBtn') { if (installEvt) { installEvt.prompt(); installEvt = null; a.classList.add('hide'); } return; }
    const k = a.dataset.a;
    if (k === 'restore') { $('#importPick').click(); return; }
    const n = name(); if (!n) return;
    const np = d.querySelector('#npw'), pw = np ? np.value : '';
    if (pw && pw !== S.neuPw) { if (pw.length < PW_MIN) { toast(T('Das Passwort braucht mindestens {0} Zeichen.', PW_MIN), 4000); return np.focus(); } if (!await pwGleich(pw)) return; }
    S.neuPw = pw;
    if (k === 'join') join(n, invite, a);
    if (k === 'scan') scanner(t => { const c = parseInvite(t); if (!c || !c.j) return toast(T('Das ist keine Briefanger-Einladung.')); join(n, c, a, true); });
    if (k === 'paste') { const t = await prompt2(T('Einladungslink'), T('Link hier einfügen')); const c = parseInvite(t); if (!c || !c.j) return toast(T('Das ist keine Briefanger-Einladung.')); join(n, c, a, false); }
  };
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nm') { const b = d.querySelector('[data-a=join],[data-a=scan]'); if (b) b.click(); } });
}
async function makeMe(name, server, join, reg) {
  if (!EMB && S.neuPw && !SCHLOSS.zu) { await schlossSetzen(S.neuPw); S.neuPw = ''; }
  const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  S.me = { name, server, join, box: reg.box, rk: reg.rk, wk: reg.wk, priv: kp.privateKey, pub: b64u.enc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), lastSeq: 0, created: Date.now(), receipts: true, noGps: true };
  await saveMe(); try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { }
}
async function join(n, card, btn, scanned = true) {
  btn.disabled = true; btn.textContent = T('Verbinde …');
  try {
    if (!scheinBis(card.j) && await verfallen(card)) throw Object.assign(new Error('Einladung'), { status: 403 });
    const reg = await register(card.s, card.j); await makeMe(n, card.s, scheinBis(card.j) ? '' : card.j, reg); S.me.gast = card.b; await saveMe(); await boot(); await acceptInvite(card, scanned, true);
  } catch (e) { btn.disabled = false; btn.textContent = T('Nochmals versuchen'); toast(e.status === 403 ? VERFALLEN() : T('Fehler: {0}', e.message), 5000); }
}

/* ---------- Ereignisse ---------- */
function wireUi() {
  $('#chatList').onclick = e => { const r = e.target.closest('[data-chat]'); if (r) openChat(r.dataset.chat); const em = e.target.closest('[data-empty]'); if (em) em.dataset.empty === 'qr' ? showMyQr() : em.dataset.empty === 'guide' ? EMB.guide.open() : scanContact(); };
  $('#q').oninput = renderList;
  $('#btnNew').onclick = newSheet; $('#btnScan').onclick = () => scanContact(); $('#btnMenu').onclick = settings; $('#dkChats').onclick = () => { $('#q').value = ''; renderList(); $('#chatList').scrollTo({ top: 0, behavior: 'smooth' }); };
  $('#btnBack').onclick = () => EMB ? window.funkboxBack() : history.back(); $('#btnChatMenu').onclick = chatMenu;
  $('#chatHead').onclick = () => { const ch = S.chats.get(S.cur); if (ch) ch.type === 'g' ? groupPage(ch.id) : contactPage(ch.id.slice(2)); };
  $('#btnAttach').onclick = attachSheet; $('#btnCam').onclick = openCamera;
  $('#photoPick').onchange = e => { previewSend([...e.target.files]); e.target.value = ''; };
  $('#filePick').onchange = e => { previewSend([...e.target.files]); e.target.value = ''; };
  const txt = $('#txt');
  txt.oninput = () => { txt.style.height = 'auto'; txt.style.height = Math.min(150, txt.scrollHeight) + 'px'; updSendBtn(); clearTimeout(entwurfUhr); entwurfUhr = setTimeout(entwurfMerken, 400); };
  window.addEventListener('pagehide', entwurfMerken);
  txt.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); doSend(); } };
  function doSend() { const x = txt.value.trim(); if (!x || !S.cur) return; anhZu(); txt.value = ''; txt.oninput(); clearTimeout(entwurfUhr); sendText(S.chats.get(S.cur), x); if (matchMedia('(pointer:fine)').matches || document.activeElement === $('#btnSend')) txt.focus(); }
  /* Senden, ohne dass die Handy-Tastatur zuklappt */
  $('#btnSend').addEventListener('pointerdown', e => e.preventDefault()); $('#btnSend').onclick = doSend;
  /* Sprachnotiz: antippen, sprechen, senden. Kein Halten, kein Wischen */
  $('#btnMic').onclick = () => { anhZu(); recStart(); }; $('#recSend').onclick = () => recStop(true); $('#recCancel').onclick = () => { rec.cancel = true; recStop(false); };
  /* Nachrichten: lange drücken = Menü, nach rechts wischen = antworten */
  const box = $('#msgs'); let lp = null, sw = null, unten = true;
  box.addEventListener('scroll', () => { unten = box.scrollHeight - box.scrollTop - box.clientHeight < 60; }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { if (unten) box.scrollTop = box.scrollHeight; }).observe(box);
  box.addEventListener('contextmenu', e => { const m = e.target.closest('.m'); if (m) { e.preventDefault(); msgMenu(m, e.clientX, e.clientY); } });
  box.addEventListener('touchstart', e => { const m = e.target.closest('.m'); if (!m) return; const t = e.touches[0]; sw = { el: m, x: t.clientX, y: t.clientY, dx: 0 }; lp = setTimeout(() => { if (sw && Math.abs(sw.dx) < 8) { if (navigator.vibrate) navigator.vibrate(15); msgMenu(m, t.clientX, t.clientY); sw = null; } }, 480); }, { passive: true });
  box.addEventListener('touchmove', e => { if (!sw) return; const t = e.touches[0]; sw.dx = t.clientX - sw.x; if (Math.abs(t.clientY - sw.y) > 12) { clearTimeout(lp); sw.el.style.transform = ''; sw = null; return; } if (sw.dx > 6) { clearTimeout(lp); sw.el.style.transform = `translateX(${Math.min(80, sw.dx)}px)`; } }, { passive: true });
  box.addEventListener('touchend', async () => { clearTimeout(lp); if (!sw) return; const s = sw; sw = null; s.el.style.transform = ''; if (s.dx > 60) { const m = await DB.get('msgs', s.el.dataset.id); if (m && !m.sys && !m.del) setReply(m); } });
  box.addEventListener('click', async e => {
    if (e.target.closest('a')) return;
    if (e.target.closest('[data-frueher]')) { S.zeige += 500; S.mehr = true; renderMsgs(); return; }
    const nm = e.target.closest('[data-nochmal]'); if (nm) { nochmal(nm.closest('.m').dataset.id); return; }
    const vb = e.target.closest('.voice'); if (vb) { if (e.target.closest('.sp')) { player.rate = player.rate === 1 ? 1.5 : player.rate === 1.5 ? 2 : 1; if (player.a) player.a.playbackRate = player.rate; document.querySelectorAll('.voice .sp').forEach(x => x.textContent = player.rate + '×'); return; } playVoice(vb); return; }
    const im = e.target.closest('[data-img]'); if (im) { const m = await DB.get('msgs', im.closest('.m').dataset.id); if (m) { const f = m.f.find(x => x.b === im.dataset.img); if (f && f.err) { f.err = null; fetchFile(m, f); return; } viewer(m, im.dataset.img); } return; }
    const fb = e.target.closest('[data-file]'); if (fb) { const m = await DB.get('msgs', fb.closest('.m').dataset.id); const f = m.f.find(x => x.b === fb.dataset.file); if (await DB.da('files', f.b)) saveFiles({ id: m.id, chat: m.chat, f: [f] }); else fetchFile(m, f); return; }
    const q = e.target.closest('[data-jump]'); if (q) { const t = document.querySelector(`.m[data-id="${CSS.escape(q.dataset.jump)}"]`); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); const k = t.querySelector('.k') || t; k.style.boxShadow = '0 0 0 2px var(--n)'; setTimeout(() => k.style.boxShadow = '', 1400); } return; }
    const kk = e.target.closest('.k'); if (kk && !String(getSelection() || '')) kk.parentElement.classList.toggle('zeig');   /* Antippen zeigt Zeit und Stand */
  });
  window.addEventListener('popstate', () => { if (S.cur && location.hash !== '#chat') closeChat(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) entwurfMerken(); else { poll(); if (S.cur) markRead(S.chats.get(S.cur)); } });
  window.addEventListener('online', () => { poll(); kickOut(); });
}

/* ---------- Hauptschleife ---------- */
let lastPoll = 0;
function loop() {
  const now = Date.now(); const iv = document.hidden ? 30000 : S.cur ? 3000 : 5000;
  if (now - lastPoll >= iv && S.me && !S.ruht) { lastPoll = now; poll(); }
}
async function cleanup() {
  if (S.me && !S.ruht) { geraetZeigen(); if (Date.now() - (S.sagUhr || 0) > 3600000) { S.sagUhr = Date.now(); sagFaellig().catch(e => console.warn('Briefanger', e)); } }
  if (S.ruht) return;
  const now = Date.now();
  for (const ch of S.chats.values()) { if (!ch.exp && !ch.hadExp) continue; ch.hadExp = true; let weg = false; for (const m of await DB.byChat(ch.id)) if (m.exp && m.exp < now) { await wipeMsg(m, false, true); weg = true; } if (weg) { await vorschauNeu(ch.id); if (S.cur === ch.id) renderMsgs(); } }
}
async function boot() {
  if (S.onb) { S.onb.remove(); S.onb = null; }
  if (!S.me.dev) { S.me.dev = 'g' + rid(9); await saveMe(); }
  for (const c of await DB.all('contacts')) S.contacts.set(c.id, c);
  if ((S.me.alias || []).length) await schluesselNeu(); else { for (const c of S.contacts.values()) S.byHint.set(c.hint, { c, key: c.key, b: S.me.box }); if (verlinkbar()) await selbstPaar(S.me); }
  for (const ch of await DB.all('chats')) S.chats.set(ch.id, ch);
  S.pendingUp = new Set((await DB.roh('msgs')).filter(m => m.up).map(m => m.id));
  wireUi(); renderList(); updSendBtn(); badge(); regelnSeite(); if (S.me.dazu) { const l = S.me.dazu; delete S.me.dazu; await uebernehmen(l.ids, S.me.ger, [], l.an).catch(e => console.warn('Briefanger', e)); }
  if (EMB) { publishCard(); importTeam(EMB.team || []); window.funkboxServer(); geraeteStart().catch(e => console.warn('Briefanger', e)); }
  setInterval(loop, 1000); setInterval(cleanup, 30000); cleanup(); ersteZahl().then(poll); setTimeout(() => tresorUmzug().catch(e => console.warn('Briefanger', e)), 4000);
}
/* Feste Texte aus index.html übersetzen */
function l10nStatic() {
  logoSetzen(document); if (LANG === 'de') return;
  document.querySelectorAll('[aria-label],[placeholder]').forEach(e => { for (const k of ['aria-label', 'placeholder']) if (e.hasAttribute(k)) e.setAttribute(k, T(e.getAttribute(k))); });
  document.querySelectorAll('.dock span,.tools span,#recBar button span').forEach(e => { e.textContent = T(e.textContent); });
  const nc = $('#noChat p'); if (nc) nc.innerHTML = T(nc.innerHTML);
}
async function main() {
  l10nStatic();
  try { await DB.open(); } catch (e) { document.body.innerHTML = `<p style="padding:30px">${T('Speicher nicht verfügbar (privates Surfen?). Briefanger braucht IndexedDB.')}</p>`; return; }
  if (!EMB && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('?sw').then(r => { r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(T('Neue Version bereit – App neu öffnen.'), 5000); }); }); }).catch(() => { });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.chat && S.chats.has(e.data.chat)) openChat(e.data.chat); });
  }
  $('#importPick').onchange = e => { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
  let invite = null; if (location.hash.startsWith('#i=')) { invite = parseInvite(location.hash); history.replaceState(null, '', location.pathname); }
  if (!EMB) { const sl = await schlossLesen().catch(() => null); if (sl && sl.offen) TRESOR.key = await schlossKey(sl.offen); else if (sl) await sperrSeite(sl); }
  const zeig = setTimeout(() => { S.ruht = true; ruheSeite(); }, 1500); await fensterRecht(imBlick()); clearTimeout(zeig); if (S.ruht) return location.reload();
  if (!await tresorStart()) { document.body.innerHTML = `<p style="padding:30px">${T('Speicher nicht verfügbar (privates Surfen?). Briefanger braucht IndexedDB.')}</p>`; return; }
  S.me = await DB.get('kv', 'me');
  if (!S.me && TRESOR.kaputt) {   /* anderer Schlüssel (Beitritt zu einem anderen Team): neu anfangen, das Alte bleibt liegen und gilt wieder, wenn sein Schlüssel zurück ist */
    const jetzt = await DB.tx('kv', 'readonly', s => s.get('me')), alt = await DB.tx('kv', 'readonly', s => s.get('me-alt')), o = alt ? await tresorAuf('kv', 'me', alt) : null;
    await DB.tx('kv', 'readwrite', s => { s.put(jetzt, 'me-alt'); if (o) s.put(alt, 'me'); }); if (o) S.me = o;
  }
  if (!S.me) return EMB ? embedStart() : onboarding(invite);
  await boot();
  if (invite && invite.b !== S.me.box) { if (await ask(T('Kontakt hinzufügen?'), T('<b>{0}</b> über einen Link hinzufügen? Vergleicht danach die Sicherheitsnummer.', esc(invite.n)), T('Hinzufügen'))) acceptInvite(invite, false); }
  const q = new URLSearchParams(location.search).get('chat'); if (q && S.chats.has(q)) openChat(q);
}
main();

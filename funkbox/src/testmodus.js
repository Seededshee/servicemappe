/* Funkbox TESTMODUS: eingebauter Schein-Server + «Testperson», die antwortet. Nur für funkbox-test.html. */
'use strict';
window.FUNKBOX_TEST = true;
(function () {
  const HOST = 'test.funkbox.local';
  const te = new TextEncoder(), td = new TextDecoder();
  const u8b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const b64u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64uEnc = u => u8b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64uDec = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return b64u8(s); };
  const sha = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(t))), b => b.toString(16).padStart(2, '0')).join('');
  const rid = n => b64uEnc(crypto.getRandomValues(new Uint8Array(n)));
  const cat = (...a) => { let n = 0; a.forEach(x => n += x.length); const o = new Uint8Array(n); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

  /* ---------- Schein-Server (verhält sich wie funkbox.php) ---------- */
  let st = JSON.parse(localStorage.getItem('fbx-test-server') || 'null') || { admin: '', join: '', boxes: {} };
  const blobs = new Map(), parts = new Map();
  const save = () => { try { localStorage.setItem('fbx-test-server', JSON.stringify(st)); } catch (e) { } };
  const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const NEIN = () => J({ fehler: 'Kein Zugang.', code: 'zugang' }, 403);
  const hdr = (h, k) => { if (!h) return ''; if (h instanceof Headers) return h.get(k) || ''; for (const x in h) if (x.toLowerCase() === k.toLowerCase()) return String(h[x]); return ''; };
  const bodyU8 = b => b == null ? new Uint8Array(0) : typeof b === 'string' ? te.encode(b) : b instanceof Uint8Array ? b : new Uint8Array(b);
  const origFetch = window.fetch.bind(window);
  window.fetch = async (url, opt = {}) => {
    const u = new URL(String(url), 'https://x/'); if (u.host !== HOST) return origFetch(url, opt);
    await new Promise(r => setTimeout(r, 60));
    const a = u.searchParams.get('a'), h = opt.headers, body = bodyU8(opt.body);
    if (a === 'ping') { if (typeof S !== 'undefined' && !S.me) { st = { admin: '', join: '', boxes: {} }; save(); localStorage.removeItem('fbx-test-bot'); } return J({ ok: true, version: 1, eingerichtet: !!st.admin, beitritt: !!st.join, frist: 140 }); }
    if (a === 'setup') { const f = await sha(hdr(h, 'X-Admin')); if (st.admin && st.admin !== f) return NEIN(); st.admin = f; save(); return J({ ok: true }); }
    if (a === 'join') { if (await sha(hdr(h, 'X-Admin')) !== st.admin) return NEIN(); st.join = await sha(td.decode(body)); save(); return J({ ok: true }); }
    if (a === 'reg') { if (!st.join || await sha(hdr(h, 'X-Join')) !== st.join) return NEIN(); const j = JSON.parse(td.decode(body)); st.boxes[j.id] = { rh: j.rh, wh: j.wh, n: 0, m: [] }; save(); return J({ ok: true }); }
    if (a === 'bget') { const b = blobs.get(u.searchParams.get('id')); return b ? new Response(b) : J({ fehler: 'Die Datei ist nicht mehr auf dem Server.', code: 'fehlt' }, 404); }
    if (a === 'bdone') return J({ ok: true });
    const box = st.boxes[hdr(h, 'X-Box')]; if (!box) return NEIN();
    if (a === 'put') { if (await sha(hdr(h, 'X-Write')) !== box.wh) return NEIN(); box.m.push({ s: ++box.n, a: Date.now() / 1000 | 0, d: u8b64(body) }); save(); if (hdr(h, 'X-Box') === botBox()) setTimeout(botRun, 700); return J({ ok: true, seq: box.n }); }
    if (await sha(hdr(h, 'X-Key')) !== box.rh) return NEIN();
    if (a === 'poll') { const nach = +u.searchParams.get('nach') || 0; return J({ n: box.n, m: box.m.filter(x => x.s > nach) }); }
    if (a === 'del') { const ids = JSON.parse(td.decode(body)); box.m = box.m.filter(x => !ids.includes(x.s)); save(); return J({ ok: true }); }
    if (a === 'bput') { const id = u.searchParams.get('id'), i = +u.searchParams.get('i'), n = +u.searchParams.get('n'); if (!parts.has(id)) parts.set(id, []); const p = parts.get(id); p[i] = body.slice(); if (p.filter(Boolean).length === n) { blobs.set(id, cat(...p)); parts.delete(id); } return J({ ok: true }); }
    return J({ fehler: 'Unbekannte Anfrage.' }, 400);
  };
  const pushTo = (boxId, pkt) => { const b = st.boxes[boxId]; if (!b) return; b.m.push({ s: ++b.n, a: Date.now() / 1000 | 0, d: u8b64(pkt) }); save(); };

  /* ---------- Testperson (eigene Schlüssel, antwortet automatisch) ---------- */
  const EC = { name: 'ECDH', namedCurve: 'P-256' }, AD = te.encode('funkbox1');
  let bot = null;
  function botBox() { const b = JSON.parse(localStorage.getItem('fbx-test-bot') || 'null'); return b && b.box; }
  async function hkdf(bits, salt, info, len) { const k = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, k, len * 8)); }
  const pad = u => { const L = u.length + 1; let B = 256; while (B < L) B = B < 65536 ? B * 4 : B + 65536; const o = new Uint8Array(B); o.set(u); o[u.length] = 0x80; return o; };
  const unpad = u => { let i = u.length - 1; while (i >= 0 && u[i] === 0) i--; return u.subarray(0, i); };
  async function loadBot() {
    if (bot) return bot; let b = JSON.parse(localStorage.getItem('fbx-test-bot') || 'null');
    if (!b) {
      const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']); const box = rid(18), rk = rid(32), wk = rid(32);
      st.boxes[box] = { rh: await sha(rk), wh: await sha(wk), n: 0, m: [] }; save();
      b = { box, rk, wk, jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64uEnc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), peer: null };
      localStorage.setItem('fbx-test-bot', JSON.stringify(b));
    }
    b.priv = await crypto.subtle.importKey('jwk', b.jwk, EC, false, ['deriveBits']); bot = b; if (b.peer) await pairUp(); return b;
  }
  async function pairUp() {
    const mine = b64uDec(bot.pub), theirs = b64uDec(bot.peer.p);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, EC, true, []) }, bot.priv, 256);
    const [x, y] = cmp(mine, theirs) < 0 ? [mine, theirs] : [theirs, mine]; const out = await hkdf(bits, cat(x, y), 'funkbox-paar-v1', 40);
    bot.key = await crypto.subtle.importKey('raw', out.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); bot.hint = out.slice(32, 40);
  }
  async function send(o) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AD }, bot.key, pad(te.encode(JSON.stringify(o))))); pushTo(bot.peer.b, cat([1], bot.hint, iv, ct)); }
  const say = (x, g, r) => send(Object.assign({ t: 'm', id: rid(12), ts: Date.now(), x }, g ? { g } : {}, r ? { r } : {}));
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
  let running = false;
  async function botRun() {
    if (running) return; running = true;
    try {
      await loadBot(); const box = st.boxes[bot.box]; const items = box.m.splice(0); save();
      for (const it of items) {
        const p = b64u8(it.d);
        try {
          if (p[0] === 2) {
            const ep = p.subarray(1, 66), mine = b64uDec(bot.pub);
            const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ep, EC, true, []) }, bot.priv, 256);
            const k = await crypto.subtle.importKey('raw', await hkdf(bits, cat(ep, mine), 'funkbox-hallo-v1', 32), 'AES-GCM', false, ['decrypt']);
            const o = JSON.parse(td.decode(unpad(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(66, 78), additionalData: AD }, k, p.subarray(78))))));
            bot.peer = o.c; const save2 = Object.assign({}, bot); delete save2.priv; delete save2.key; delete save2.hint; localStorage.setItem('fbx-test-bot', JSON.stringify(save2)); await pairUp();
            await say(`Hoi ${o.c.n}! 👋 Ich bin die Testperson. Alles, was du mir schickst, beantworte ich – so siehst du, ob es verschlüsselt ankommt. Probier: Text, Foto oder Video (Kamera-Symbol: tippen = Foto, halten = Video), Sprachnotiz (Mikrofon gedrückt halten) oder Antworten (Nachricht nach rechts wischen).`);
            continue;
          }
          if (p[0] !== 1 || !bot.key) continue;
          const o = JSON.parse(td.decode(unpad(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(9, 21), additionalData: AD }, bot.key, p.subarray(21))))));
          if (o.t !== 'm') continue;
          await send({ t: 'ack', ids: [o.id] }); await new Promise(r => setTimeout(r, 600)); await send({ t: 'rd', ids: [o.id] }); await new Promise(r => setTimeout(r, 900));
          const r = { id: o.id, x: (o.x || (o.v ? '🎤 Sprachnotiz' : o.f && o.f.every(f => /^video\//.test(f.mt)) ? '🎬 Video' : '📷 Foto')).slice(0, 80), a: bot.peer.b };
          if (o.v) await say(`🎤 Deine Sprachnotiz ist angekommen (${Math.round((o.v.d || 0) / 1000)} s, ${kb(o.v.s)}, Format ${o.v.mt}).`, o.g, r);
          else if (o.f) {
            await send(Object.assign({ t: 're', id: o.id, e: '❤️' }, o.g ? { g: o.g } : {}));
            const vids = o.f.filter(f => /^video\//.test(f.mt)), dur = ms => { const t = Math.round((ms || 0) / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
            if (vids.length === o.f.length) await say(`🎬 Video angekommen: ${vids.map(f => (f.d ? dur(f.d) + ', ' : '') + kb(f.s) + ', ' + f.mt).join(' / ')}. Sieht gut aus!`, o.g, r);
            else await say(`📷 ${o.f.length > 1 ? o.f.length + ' Dateien' : 'Foto'} angekommen, in Originalgrösse: ${o.f.map(f => kb(f.s)).join(', ')}.`, o.g, r);
          }
          else if (o.x) { await say(/hallo|hoi|hi|grüezi/i.test(o.x) ? 'Hoi zäme! 😄 Schreib mir irgendwas.' : `Angekommen und entschlüsselt: «${o.x.slice(0, 200)}» ✔`, o.g); }
        } catch (e) { console.warn('Testperson', e); }
      }
    } finally { running = false; }
  }
  /* Sobald du eingerichtet bist: Testperson einmal als Kontakt hinzufügen */
  const tick = setInterval(async () => {
    if (typeof S === 'undefined' || !S.me || !document.getElementById('app')) return;
    const b = await loadBot();
    if (!b.peer && !S.contacts.has(b.box) && !S.linking) { S.linking = true; await acceptInvite({ n: 'Testperson 🤖', b: b.box, w: b.wk, p: b.pub, s: SERVER() }, true); }
    if (b.peer) clearInterval(tick);
  }, 1200);
  setInterval(() => { if (botBox() && st.boxes[botBox()] && st.boxes[botBox()].m.length) botRun(); }, 2000);
  window.addEventListener('DOMContentLoaded', () => { const d = document.createElement('div'); d.textContent = 'TESTMODUS · ohne Server'; d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:env(safe-area-inset-top,0px);z-index:99;background:#d85a30;color:#fff;font:600 9px/1 sans-serif;padding:3px 7px;border-radius:0 0 6px 6px;pointer-events:none'; document.body.appendChild(d); });
})();

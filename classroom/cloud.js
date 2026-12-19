/* Mein Classroom (Web) – Anmeldung, Speichern in Supabase und Ersatz für die Claude-Fähigkeiten.
   Läuft vor der eigentlichen App (Skript #cs-app) und startet sie, sobald die Daten geladen sind. */
(function () {
  'use strict';
  var CFG = window.CS_CFG || {};
  var CLOUD = window.CLOUD = { uid: null, email: '', rev: 0, known: new Set(), firstRun: false, files: {}, since: null, live: false };
  var root = document.getElementById('boot');
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function screen(kids) { root.hidden = false; root.replaceChildren(el('div', { class: 'bt-card' }, kids)); }
  function status(t, sub) { screen([el('div', { class: 'bt-logo', text: '🧑‍🏫' }), el('h1', { text: t }), sub ? el('p', { class: 'bt-sub', text: sub }) : null]); }

  if (!/^(https:\/\/|http:\/\/localhost)/.test(CFG.url || '') || !CFG.key || !window.supabase) { status('Verbindung fehlt', 'config.js oder supabase.js konnte nicht geladen werden.'); return; }
  var sb = CLOUD.sb = supabase.createClient(CFG.url, CFG.key, { auth: { storageKey: 'cs-web-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

  function err(r) { var e = new Error(r.error.message || 'Fehler'); e.code = r.error.message; return e; }
  async function rpc(fn, args) {
    var r;
    try { r = await sb.rpc(fn, args || {}); } catch (x) { var e = new Error('Keine Verbindung zum Server'); e.code = 'netz'; throw e; }
    if (r.error) throw err(r);
    return r.data;
  }
  CLOUD.rpc = rpc;

  /* ---------- Bilder getrennt speichern (data:-URLs → Tabelle cs.blobs) ---------- */
  var hashCache = new Map();
  async function sha1(s) {
    if (hashCache.has(s)) return hashCache.get(s);
    var b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
    var h = Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    hashCache.set(s, h); return h;
  }
  function bigStrings(o, out) {
    if (typeof o === 'string') { if (o.length > 2000 && o.slice(0, 5) === 'data:') out.add(o); }
    else if (o && typeof o === 'object') for (var k in o) bigStrings(o[k], out);
    return out;
  }
  async function pack(state) {
    var big = Array.from(bigStrings(state, new Set())), map = new Map(), todo = [];
    for (var i = 0; i < big.length; i++) { var h = await sha1(big[i]); map.set(big[i], h); if (!CLOUD.known.has(h)) todo.push([h, big[i]]); }
    for (var j = 0; j < todo.length; j++) { await rpc('cs_blob_put', { p_h: todo[j][0], p_d: todo[j][1] }); CLOUD.known.add(todo[j][0]); }
    return JSON.parse(JSON.stringify(state, function (k, v) { return typeof v === 'string' && map.has(v) ? 'csblob:' + map.get(v) : v; }));
  }
  var BLOB_CACHE = 'cs-blobs-v1';
  async function blobsFor(hashes, progress) {
    var got = {}, miss = [], cache = null;
    try { cache = await caches.open(BLOB_CACHE); } catch (e) { }
    for (var i = 0; i < hashes.length; i++) {
      var r = cache && await cache.match('/cs-blob/' + hashes[i]).catch(function () { return null; });
      if (r) got[hashes[i]] = await r.text(); else miss.push(hashes[i]);
    }
    for (var j = 0; j < miss.length; j += 3) {
      progress && progress(j, miss.length);
      var part = await rpc('cs_blobs', { p_h: miss.slice(j, j + 3) });
      for (var h in part) { got[h] = part[h]; if (cache) cache.put('/cs-blob/' + h, new Response(part[h])).catch(function () { }); }
    }
    return got;
  }
  function refs(o, out) {
    if (typeof o === 'string') { if (o.slice(0, 7) === 'csblob:') out.add(o.slice(7)); }
    else if (o && typeof o === 'object') for (var k in o) refs(o[k], out);
    return out;
  }
  function unpack(o, b) {
    if (typeof o === 'string') return o.slice(0, 7) === 'csblob:' ? (b[o.slice(7)] || '') : o;
    if (Array.isArray(o)) return o.map(function (x) { return unpack(x, b); });
    if (o && typeof o === 'object') { var r = {}; for (var k in o) r[k] = unpack(o[k], b); return r; }
    return o;
  }

  var saving = null;
  CLOUD.save = function (snap) {
    var run = async function () {
      var packed = await pack(snap);
      try { CLOUD.rev = await rpc('cs_save', { p_state: packed, p_rev: CLOUD.rev }); }
      catch (e) { if (e.code === 'conflict') { var c = new Error('conflict'); c.code = 'conflict'; throw c; } throw e; }
    };
    saving = (saving || Promise.resolve()).catch(function () { }).then(run);
    return saving;
  };

  /* ---------- Gemeinsame Dateien mit der Agenda ---------- */
  var filesBusy = false;
  async function filesPull() {
    if (filesBusy) return; filesBusy = true;
    try {
      var r = await rpc('cs_files', { p_since: CLOUD.since });
      CLOUD.since = r.now;
      r.files.forEach(function (f) { CLOUD.files[f.n] = f.b; });
    } catch (e) { } finally { filesBusy = false; }
  }
  var soonT = null;
  CLOUD.filesSoon = function () { clearTimeout(soonT); soonT = setTimeout(filesPull, 150); };
  function filesLoop() { setTimeout(function () { filesPull().finally(filesLoop); }, document.hidden ? 20000 : 4000); }
  var base = function (p) { return String(p).split('/').pop(); };
  var desk = {
    fs: {
      readFile: async function (p) { var n = base(p); if (!/Agenda-Classroom\//.test(p) || !(n in CLOUD.files)) throw new Error('ENOENT: ' + n); return CLOUD.files[n]; },
      writeFile: async function (p, d) { var n = base(p); if (!/Agenda-Classroom\//.test(p)) throw new Error('EPERM: ' + n); CLOUD.files[n] = String(d); await rpc('cs_file_put', { p_name: n, p_body: String(d) }); },
      mkdir: async function () { },
      exists: async function (p) { return base(p) in CLOUD.files; }
    },
    permissions: { state: async function () { return 'granted'; }, request: async function () { return { 'full-access': 'granted' }; }, manage: async function () { } },
    install: { state: async function () { return 'unavailable'; } }
  };

  /* ---------- Leinwand: Echtzeit-Kanal ---------- */
  var me = Math.random().toString(36).slice(2), chan = null, handlers = {}, peerList = [], connCbs = [], peerCbs = [], connected = false;
  function startChannel() {
    chan = sb.channel('cs:' + CLOUD.uid, { config: { private: true, broadcast: { self: false, ack: false }, presence: { key: me } } });
    chan.on('broadcast', { event: '*' }, function (p) {
      if (p.event === 'cs-files') { CLOUD.filesSoon(); return; }
      (handlers[p.event] || []).forEach(function (fn) { try { fn({ data: p.payload, sameTab: false }); } catch (e) { console.warn(e); } });
    });
    chan.on('presence', { event: 'sync' }, function () {
      var st = chan.presenceState(); peerList = Object.keys(st).filter(function (k) { return k !== me; }).map(function (k) { return { id: k, sameTab: false }; });
    });
    chan.on('presence', { event: 'join' }, function (e) {
      if (e.key === me) return; var j = [{ id: e.key, sameTab: false }];
      if (!peerList.some(function (p) { return p.id === e.key; })) peerList.push(j[0]);
      peerCbs.forEach(function (fn) { try { fn({ joined: j, left: [] }); } catch (x) { } });
    });
    chan.on('presence', { event: 'leave' }, function (e) { peerList = peerList.filter(function (p) { return p.id !== e.key; }); });
    chan.subscribe(function (st) {
      var on = st === 'SUBSCRIBED'; CLOUD.live = on;
      if (on) chan.track({ t: Date.now(), board: /^#?leinwand$/i.test(location.hash) }).catch(function () { });
      if (on !== connected) { connected = on; connCbs.forEach(function (fn) { try { fn(on); } catch (x) { } }); }
    });
  }
  var room = {
    on: function (t, fn) { (handlers[t] = handlers[t] || []).push(fn); },
    emit: function (t, d) { return chan.send({ type: 'broadcast', event: t, payload: d }).then(function (r) { if (r !== 'ok') throw new Error(String(r)); }); },
    peers: function () { return peerList.slice(); },
    onConnection: function (fn) { connCbs.push(fn); if (connected) setTimeout(function () { fn(true); }, 0); },
    onPeers: function (fn) { peerCbs.push(fn); }
  };

  /* ---------- Ersatz für claude.use(...) ---------- */
  var caps = {
    artifact: { publish: function () { return Promise.reject(new Error('nicht verfügbar')); } },
    user: { id: async function () { return CLOUD.uid; } },
    db: {
      collection: function () {
        return {
          doc: function (name) {
            return {
              get: async function () { var v = await rpc('cs_kv_get', { p_k: name }); return { exists: v != null, data: function () { return v; } }; },
              set: async function (v) { await rpc('cs_kv_set', { p_k: name, p_v: v }); }
            };
          }
        };
      }
    },
    downloads: {
      save: async function (o) {
        var b = o.data instanceof Blob ? o.data : new Blob([o.data], { type: /\.ics$/i.test(o.filename) ? 'text/calendar' : 'application/json' });
        var u = URL.createObjectURL(b), a = el('a', { href: u, download: o.filename });
        document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 10000);
      }
    },
    room: room,
    desktop: desk
  };
  window.claude = { use: async function (name) { return caps[name] || null; } };

  /* ---------- Anmelden und Start ---------- */
  function login(msg) {
    var m = el('input', { type: 'email', autocomplete: 'username', placeholder: 'E-Mail', 'aria-label': 'E-Mail' });
    var p = el('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Passwort', 'aria-label': 'Passwort' });
    var e = el('p', { class: 'bt-err', role: 'alert', text: msg || '' }), b = el('button', { type: 'submit', class: 'bt-btn', text: 'Anmelden' });
    var f = el('form', {}, [el('div', { class: 'bt-logo', text: '🧑‍🏫' }), el('h1', { text: 'Mein Classroom' }), el('p', { class: 'bt-sub', text: 'Melde dich mit deinem Konto an (gleich wie bei LL Live).' }), m, p, e, b]);
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault(); b.disabled = true; e.textContent = '';
      var r = await sb.auth.signInWithPassword({ email: m.value.trim(), password: p.value });
      b.disabled = false;
      if (r.error) { e.textContent = /invalid/i.test(r.error.message) ? 'E-Mail oder Passwort stimmt nicht.' : 'Anmelden hat nicht geklappt: ' + r.error.message; return; }
      start();
    });
    root.hidden = false; root.replaceChildren(el('div', { class: 'bt-card' }, [f])); m.focus();
  }
  async function start() {
    status('Lädt …');
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return login();
    CLOUD.email = s.user.email;
    var L;
    try { L = await rpc('cs_load'); }
    catch (e) {
      if (e.code === 'lehrer') { await sb.auth.signOut(); return login('Dieses Konto ist nicht als Lehrperson eingetragen.'); }
      return screen([el('h1', { text: 'Keine Verbindung' }), el('p', { class: 'bt-sub', text: 'Der Classroom konnte nicht geladen werden. Prüfe die Internetverbindung.' }), el('button', { class: 'bt-btn', text: 'Nochmals versuchen', onclick: start })]);
    }
    CLOUD.uid = L.uid; CLOUD.rev = +L.rev || 0; (L.blobs || []).forEach(function (h) { CLOUD.known.add(h); });
    var state = L.state;
    if (state) {
      var need = Array.from(refs(state, new Set()));
      if (need.length) {
        var b = await blobsFor(need, function (i, n) { status('Bilder werden geladen …', (i + 1) + ' von ' + n); });
        state = unpack(state, b);
      }
    } else { CLOUD.firstRun = true; try { localStorage.setItem('cs-help-seen', '1'); } catch (e) { } }
    await filesPull();
    try { var g = JSON.parse(CLOUD.files['goto.json'] || 'null'); if (g && g.ts && Date.now() - g.ts > 30000) { var last = +(localStorage.getItem('cs-goto-last') || 0); if (g.ts > last) localStorage.setItem('cs-goto-last', String(g.ts)); } } catch (e) { }
    startChannel(); filesLoop();
    sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT') location.reload(); });
    document.getElementById('cs-data').textContent = JSON.stringify(state).replace(/</g, '\\u003c');
    root.hidden = true; root.replaceChildren();
    var code = document.getElementById('cs-app').textContent, sc = document.createElement('script');
    sc.textContent = code; document.body.append(sc);
  }
  CLOUD.signOut = async function () { await sb.auth.signOut(); location.reload(); };
  CLOUD.reloadSoon = function () { setTimeout(function () { location.reload(); }, 2500); };
  start();
})();

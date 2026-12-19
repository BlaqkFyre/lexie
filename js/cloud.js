/* Lexie cloud: Link devices, through Firebase Cloud Firestore (the bridging-terms project).
 *
 * Kept apart from Bridging Terms, which uses the same Firebase project on the same site:
 * - Lexie starts Firebase under its own app name ('lexie'), so it has its own anonymous account
 *   in each browser (no sign-in, no password);
 * - its data lives only under lexieSync/{code}, with its own security rules (bridging-terms/firestore.rules).
 * Firebase is loaded from gstatic only once this device is linked; an unlinked Lexie never loads it.
 *
 * lexieSync/{code}              { owner, created }   code: 24 letters and digits, private to your devices
 * lexieSync/{code}/entries/{id} one saved word (see sync.js), or a removal marker
 *
 * This device's link is kept in localStorage lexie_sync_v1: { code, owner, linkedAt }.
 */
(function (global) {
  'use strict';
  const S = global.LexieSync;
  // Web settings from the Firebase console. They're public by design: the security rules decide
  // who can read or change what, and the key only works from blaqkfyre.github.io (and localhost for testing).
  const CONFIG = {
    apiKey: 'AIzaSyCcyHRo-bKIwwyGZiRG4jz3qIYPtFKYvyg',
    authDomain: 'bridging-terms.firebaseapp.com',
    projectId: 'bridging-terms',
    storageBucket: 'bridging-terms.firebasestorage.app',
    messagingSenderId: '538522845392',
    appId: '1:538522845392:web:fe729fa7f0f6a5a7ea9ed5'
  };
  const VER = '13.4.0';
  const KEY = 'lexie_sync_v1';
  const BATCH_BYTES = 4e6, BATCH_DOCS = 300;   // Firestore takes up to 500 writes and about 10 MB per batch

  let fbP = null;
  function fb() {
    if (!fbP) fbP = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${VER}/`;
      const [A, U, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
      // Lexie's own app name: its own anonymous account, apart from Bridging Terms on the same site.
      const app = A.getApps().find(a => a.name === 'lexie') || A.initializeApp(CONFIG, 'lexie');
      const auth = U.getAuth(app);
      await auth.authStateReady();
      if (!auth.currentUser) await U.signInAnonymously(auth);
      return { F, db: F.getFirestore(app), uid: auth.currentUser.uid };
    })().catch(e => { fbP = null; throw e; });
    return fbP;
  }

  let storage = null;
  try { storage = global.localStorage; } catch (_) { storage = null; }
  function saved() {
    try {
      const v = JSON.parse((storage && storage.getItem(KEY)) || 'null');
      return v && S.cleanCode(v.code) ? { code: v.code, owner: v.owner === true, linkedAt: Number(v.linkedAt) || 0 } : null;
    } catch (_) { return null; }
  }
  function setSaved(v) {
    if (!storage) return;
    if (v) storage.setItem(KEY, JSON.stringify(v)); else storage.removeItem(KEY);
  }

  let Store = null;
  let unsubs = [];
  let remote = new Map();          // id → { updatedAt, deleted }: what the cloud has
  let ready = false;               // the first list of words has arrived
  let pushTimer = 0, pushing = null;
  const state = { status: 'off', error: '', syncedAt: 0 };
  const listeners = new Set();

  function info() {
    const s = saved();
    let words = 0;
    for (const r of remote.values()) if (!r.deleted) words++;
    return { linked: !!s, code: s ? s.code : null, owner: !!(s && s.owner), status: s ? state.status : 'off',
      error: state.error, syncedAt: state.syncedAt, words };
  }
  function set(st) {
    Object.assign(state, st);
    const i = info();
    for (const fn of listeners) { try { fn(i); } catch (_) {} }
  }
  /** fn(info) now and whenever the link or its status changes. Returns a function that stops it. */
  function onStatus(fn) { listeners.add(fn); try { fn(info()); } catch (_) {} return () => listeners.delete(fn); }

  function stopListening() {
    for (const u of unsubs) { try { u(); } catch (_) {} }
    unsubs = [];
    ready = false;
    clearTimeout(pushTimer);
  }
  function fail(e) {
    console.warn('Lexie sync', e);
    const denied = e && e.code === 'permission-denied';
    set({ status: 'error', error: denied
      ? 'The sync service refused this device. If this keeps happening, unlink and link again.'
      : 'Syncing stopped for now. Your words are safe on this device; Lexie tries again later.' });
  }

  /** Listen to the cloud copy and send what's newer here. */
  async function start() {
    const s = saved();
    if (!s || !Store) return;
    stopListening();
    set({ status: 'connecting', error: '' });
    let f;
    try { f = await fb(); } catch (e) {
      console.warn('Lexie sync', e);
      set({ status: 'offline', error: 'Can’t reach the sync service. Your words are safe here; Lexie tries again when you’re back online.' });
      return;
    }
    if (!saved() || saved().code !== s.code) return;   // unlinked meanwhile
    const { F, db } = f;
    const parent = F.doc(db, 'lexieSync', s.code);
    remote = new Map();
    // The link itself: when the device that started syncing stops it everywhere, this one unlinks (and keeps its words).
    // Only a link that stays gone counts: a change this device tried that the server refused is shown
    // for a moment and then rolled back, so wait a few seconds, then ask the server again.
    let linkThere = true, goneTimer = 0;
    unsubs.push(() => clearTimeout(goneTimer));
    unsubs.push(F.onSnapshot(parent, snap => {
      linkThere = snap.exists() || snap.metadata.fromCache;
      if (linkThere) { clearTimeout(goneTimer); return; }
      clearTimeout(goneTimer);
      goneTimer = setTimeout(() => {
        if (linkThere || !saved() || saved().code !== s.code) return;
        F.getDocFromServer(parent).then(s2 => { if (!s2.exists() && !linkThere && saved() && saved().code === s.code) ended(); }).catch(() => {});
      }, 5000);
    }, fail));
    unsubs.push(F.onSnapshot(F.collection(parent, 'entries'), snap => {
      const docs = [];
      for (const ch of snap.docChanges()) {
        const id = ch.doc.id;
        if (ch.type === 'removed') { remote.delete(id); continue; }
        const d = S.fromDoc(id, ch.doc.data());
        if (!d) continue;
        remote.set(id, { updatedAt: d.updatedAt, deleted: !!d.deleted });
        if (!ch.doc.metadata.hasPendingWrites) docs.push(d);
      }
      if (docs.length) { try { Store.applyRemote(docs); } catch (e) { console.warn('Lexie sync: couldn’t save words from the cloud', e); } }
      ready = true;
      set({ status: 'on', error: '', syncedAt: Date.now() });
      schedulePush(0);
    }, fail));
  }

  function schedulePush(ms) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushing = (pushing || Promise.resolve()).then(pushNow).catch(fail).finally(() => { pushing = null; }); }, ms == null ? 400 : ms);
  }

  /** Send every word the cloud lacks or has an older copy of (removals too). */
  async function pushNow() {
    const s = saved();
    if (!s || !ready || !Store) return;
    const entries = Store.list();
    const g = Store.gone();
    const ids = S.toPush(entries, g, remote);
    if (!ids.length) return;
    const { F, db } = await fb();
    const byId = new Map(entries.map(e => [e.id, e]));
    let batch = F.writeBatch(db), n = 0, bytes = 0;
    const commits = [];
    for (const id of ids) {
      const e = byId.get(id) || { deleted: true, updatedAt: g[id] };
      const d = S.toDoc(e);
      const size = (d.raw ? d.raw.length * 3 : 0) + 2000;   // Greek is 2–3 bytes a letter
      if (n && (n >= BATCH_DOCS || bytes + size > BATCH_BYTES)) { commits.push(batch.commit()); batch = F.writeBatch(db); n = 0; bytes = 0; }
      batch.set(F.doc(db, 'lexieSync', s.code, 'entries', id), d);
      remote.set(id, { updatedAt: d.updatedAt, deleted: !!d.deleted });
      n++; bytes += size;
    }
    if (n) commits.push(batch.commit());
    // While offline these wait in Firebase's queue and go up later; don't hold anything up for them.
    Promise.all(commits).then(() => set({ syncedAt: Date.now() })).catch(e => { remote = new Map(); fail(e); setTimeout(start, 30000); });
  }

  /** Start syncing from this device: make a private code. Returns the code. */
  async function create() {
    const { F, db, uid } = await fb();
    const code = S.newCode();
    await F.setDoc(F.doc(db, 'lexieSync', code), { owner: uid, created: Date.now() });
    setSaved({ code, owner: true, linkedAt: Date.now() });
    start();
    return code;
  }

  /** Link this device to words already syncing elsewhere (from a link or a typed code). */
  async function join(text) {
    const code = S.cleanCode(text);
    if (!code) throw new Error('That isn’t a Lexie link code (24 letters and digits).');
    const { F, db } = await fb();
    const snap = await F.getDoc(F.doc(db, 'lexieSync', code));
    if (!snap.exists()) throw new Error('This link isn’t active any more. Make a new one on the other device.');
    setSaved({ code, owner: false, linkedAt: Date.now() });
    start();
    return code;
  }

  /** Stop syncing on this device only. Its words stay here, and the other devices carry on. */
  function unlink() {
    stopListening();
    setSaved(null);
    remote = new Map();
    set({ status: 'off', error: '', syncedAt: 0 });
  }

  /** The device that started syncing can end it for everyone: the cloud copy is deleted; every device keeps its words. */
  async function stopEverywhere() {
    const s = saved();
    if (!s || !s.owner) throw new Error('Only the device that started syncing can stop it everywhere.');
    const { F, db } = await fb();
    stopListening();
    const all = await F.getDocs(F.collection(db, 'lexieSync', s.code, 'entries'));
    let batch = F.writeBatch(db), n = 0;
    for (const d of all.docs) {
      batch.delete(d.ref);
      if (++n === 400) { await batch.commit(); batch = F.writeBatch(db); n = 0; }
    }
    if (n) await batch.commit();
    await F.deleteDoc(F.doc(db, 'lexieSync', s.code));
    unlink();
  }

  function ended() {
    unlink();
    set({ status: 'off', error: 'Syncing was stopped on the device that started it. Your words are still here.' });
  }

  /** Called once by app.js with LexieStore: sync starts if this device is linked. */
  function init(store) {
    Store = store;
    if (!Store || !Store.onChange) return;
    Store.onChange(src => { if (src === 'local' && saved() && ready) schedulePush(); });
    if (saved()) start();
    global.addEventListener('online', () => { if (saved() && state.status !== 'on') start(); });
  }

  global.LexieCloud = { init, create, join, unlink, stopEverywhere, onStatus, info, start };
})(window);

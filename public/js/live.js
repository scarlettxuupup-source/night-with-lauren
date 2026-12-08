// Live shared session: Firebase Realtime Database + Anonymous Auth.
// Only aggregate counters and anonymous presence are readable by others;
// each participant's own result and vote are readable only by that participant.
import { FIREBASE_CONFIG, ROOM_ID } from "./config.js";

const SDK = "https://www.gstatic.com/firebasejs/12.6.0";
const BASE = `rooms/${ROOM_ID}`;

let fb = null, db = null, auth = null;
let uid = null, joinPromise = null, presenceStarted = false;
const subs = new Set();

const state = {
  status: "connecting",   // connecting | live | unavailable
  reason: "",
  connected: false,
  statsLoaded: false,
  presenceLoaded: false,
  stats: null,
  online: null,
  joined: false,
};

function emit() { const s = snapshot(); subs.forEach((fn) => { try { fn(s); } catch (e) { console.error(e); } }); }
function snapshot() { return JSON.parse(JSON.stringify(state)); }
export function onLive(fn) { subs.add(fn); fn(snapshot()); return () => subs.delete(fn); }

function recompute() {
  if (state.reason && state.reason !== "offline") { state.status = "unavailable"; }
  else if (state.connected && state.statsLoaded && state.presenceLoaded) { state.status = "live"; state.reason = ""; }
  else if (state.everLive && !state.connected) { state.status = "unavailable"; state.reason = "offline"; }
  else state.status = "connecting";
  if (state.status === "live") state.everLive = true;
  emit();
}

const timeout = (ms, label) => new Promise((_, rej) => setTimeout(() => rej(new Error(label + " timed out")), ms));

export async function initLive() {
  if (!FIREBASE_CONFIG || !FIREBASE_CONFIG.databaseURL) {
    state.reason = "not-configured"; recompute(); return false;
  }
  try {
    const mods = await Promise.race([
      Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-database.js`)]),
      timeout(15000, "Firebase SDK"),
    ]);
    fb = Object.assign({}, ...mods);
    const app = fb.initializeApp(FIREBASE_CONFIG);
    db = fb.getDatabase(app);
    auth = fb.getAuth(app);
  } catch (e) {
    console.warn("Live results unavailable:", e);
    state.reason = "sdk"; recompute(); return false;
  }

  fb.onValue(fb.ref(db, ".info/connected"), (snap) => { state.connected = snap.val() === true; recompute(); });
  fb.onValue(fb.ref(db, `${BASE}/stats`), (snap) => {
    state.stats = normalizeStats(snap.val()); state.statsLoaded = true; recompute();
  }, (err) => { console.warn(err); state.reason = "rules"; recompute(); });
  fb.onValue(fb.ref(db, `${BASE}/presence`), (snap) => {
    const v = snap.val() || {};
    state.online = Object.keys(v).filter((k) => v[k] && typeof v[k] === "object" && Object.keys(v[k]).length > 0).length;
    state.presenceLoaded = true; recompute();
  }, (err) => { console.warn(err); state.reason = "rules"; recompute(); });

  // If nothing connects within 12 s, say so instead of showing numbers.
  setTimeout(() => { if (state.status === "connecting") { state.reason = "timeout"; recompute(); } }, 12000);
  return true;
}

function num(x) { return typeof x === "number" && isFinite(x) ? Math.max(0, x) : 0; }
function normalizeStats(s) {
  s = s || {};
  const f = s.flavors || {}, v = s.votes || {};
  return {
    joined: num(s.joined), completed: num(s.completed),
    flavors: { cranberry: num(f.cranberry), grape: num(f.grape), pineapple: num(f.pineapple), raspberry: num(f.raspberry) },
    votes: { spotify: num(v.spotify), ubereats: num(v.ubereats), creators: num(v.creators) },
  };
}

export function isReady() { return !!(fb && db && auth); }

// Join the shared room: anonymous sign-in (persists across refreshes and tabs),
// write-once participant marker + counter, then connection presence.
export function join() {
  if (!isReady()) return Promise.reject(new Error("Live session unavailable"));
  if (!joinPromise) joinPromise = doJoin().catch((e) => { joinPromise = null; throw e; });
  return joinPromise;
}

async function doJoin() {
  await auth.authStateReady();
  if (!auth.currentUser) await fb.signInAnonymously(auth);
  uid = auth.currentUser.uid;
  const pRef = fb.ref(db, `${BASE}/participants/${uid}`);
  for (let attempt = 0; attempt < 4; attempt++) {
    const snap = await fb.get(pRef);
    if (snap.exists()) break;
    try {
      await fb.update(fb.ref(db, BASE), {
        [`participants/${uid}`]: fb.serverTimestamp(),
        "stats/joined": fb.increment(1),
      });
      break;
    } catch (e) {
      // Another tab may have joined at the same moment; re-check and retry.
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 300 + Math.random() * 500));
    }
  }
  startPresence();
  state.joined = true; emit();
  return uid;
}

function startPresence() {
  if (presenceStarted) return; presenceStarted = true;
  const mine = fb.ref(db, `${BASE}/presence/${uid}`);
  let conn = null;
  fb.onValue(fb.ref(db, ".info/connected"), async (snap) => {
    if (snap.val() !== true) return;
    try {
      conn = fb.push(mine);
      await fb.onDisconnect(conn).remove();
      await fb.set(conn, fb.serverTimestamp());
    } catch (e) { console.warn("presence", e); }
  });
  // Leave promptly when the tab is closed (onDisconnect is the backstop).
  window.addEventListener("pagehide", () => { if (conn) fb.remove(conn).catch(() => {}); });
}

// Submit / revise the participant's flavor match. Counters move atomically with
// the participant's own record, so refreshes and re-submissions never double count.
export async function submitResult(flavor) {
  await join();
  return transition("results", "flavors", "flavor", flavor, true);
}

export async function submitVote(activation) {
  await join();
  return transition("votes", "votes", "activation", activation, false);
}

async function transition(node, counterGroup, field, value, countCompletion) {
  const ref = fb.ref(db, `${BASE}/${node}/${uid}`);
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const prev = (await fb.get(ref)).val();
      const prevValue = prev ? prev[field] : null;
      if (prevValue === value) return { changed: false, previous: prevValue };
      const updates = { [`${node}/${uid}`]: { [field]: value, updatedAt: fb.serverTimestamp() } };
      updates[`stats/${counterGroup}/${value}`] = fb.increment(1);
      if (prevValue) updates[`stats/${counterGroup}/${prevValue}`] = fb.increment(-1);
      else if (countCompletion) updates["stats/completed"] = fb.increment(1);
      await fb.update(fb.ref(db, BASE), updates);
      return { changed: true, previous: prevValue };
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 250 + Math.random() * 600));
    }
  }
  throw lastErr;
}

// Read back this participant's own submission (for recovery on a new device state).
export async function readMine() {
  await join();
  const [r, v] = await Promise.all([fb.get(fb.ref(db, `${BASE}/results/${uid}`)), fb.get(fb.ref(db, `${BASE}/votes/${uid}`))]);
  return { flavor: r.val()?.flavor || null, vote: v.val()?.activation || null };
}

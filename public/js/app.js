import { initLive, onLive, join, submitResult, submitVote, readMine, isReady } from "./live.js";

/* ================= Data ================= */
const DIMS = ["classic", "curious", "energetic", "relaxed"];
const DIM_LABEL = { classic: "Classic & familiar", curious: "Curious & adventurous", energetic: "Energetic & outgoing", relaxed: "Relaxed & thoughtful" };
const DIM_COLOR = { classic: "#B3123B", curious: "#6B4A8E", energetic: "#E0A526", relaxed: "#C93A6B" };
const DIM_TO_FLAVOR = { classic: "cranberry", curious: "grape", energetic: "pineapple", relaxed: "raspberry" };
const FLAVORS = {
  cranberry: { dim: "classic", name: "Cranberry", lines: ["", "Cranberry"], persona: "The Classic Connector", color: "#B3123B", tint: "#F7DCE2",
    blurb: "You're the friend who knows what everyone loves. You bring the familiar favorite, done right, and it brings people together." },
  grape: { dim: "curious", name: "Cran-Grape", lines: ["Cran-", "Grape"], persona: "The Curious Explorer", color: "#6B4A8E", tint: "#E9E1F1",
    blurb: "You find the new thing first and love it most when your friends try it with you. Your taste is the discovery." },
  pineapple: { dim: "energetic", name: "Cran-Pineapple", lines: ["Cran-", "Pineapple"], persona: "The Energy Starter", color: "#E0A526", tint: "#FBEFD2",
    blurb: "You turn a few friends into a whole night. You're bright, upbeat, and ready the second the playlist drops." },
  raspberry: { dim: "relaxed", name: "Cran-Raspberry", lines: ["Cran-", "Raspberry"], persona: "The Cozy Host", color: "#C93A6B", tint: "#F8DDE7",
    blurb: "You make people feel at home. Good snacks, soft lighting and real conversation make your nights feel easy." },
};
const FLAVOR_ORDER = ["cranberry", "grape", "pineapple", "raspberry"];
const ACTIVATIONS = { spotify: { name: "Spotify Activation", color: "#1DB954" }, ubereats: { name: "Uber Eats Activation", color: "#1B2A4A" }, creators: { name: "Creators Activation", color: "#C93A6B" } };

// Five meaningful choices across the story. Each option adds points to playful dimensions.
const CHOICES = {
  reply: { label: "Group-chat reply", where: "Chapter 1 · Lauren's phone", link: "#ch-meet", obj: "phone", options: {
    classic:   { text: "“Bringing the crowd favorites. You know the ones.”", short: "Bring the crowd favorites", pts: { classic: 2, relaxed: 1 } },
    curious:   { text: "“I found something new. Trust me on this one.”", short: "Bring something new", pts: { curious: 2, energetic: 1 } },
    energetic: { text: "“Let's turn it into a whole party!!”", short: "Make it a whole party", pts: { energetic: 2, classic: 1 } },
    relaxed:   { text: "“Come as you are. I'll set up snacks and good vibes.”", short: "Keep it easy and cozy", pts: { relaxed: 2, classic: 1 } },
  } },
  decor: { label: "Setting the scene", where: "Chapter 1 · party decorations", link: "#ch-meet", obj: "decor", options: {
    classic:   { text: "Warm string lights, like always", short: "String lights, like always", pts: { classic: 2, relaxed: 1 } },
    curious:   { text: "A DIY theme nobody has tried yet", short: "A brand-new DIY theme", pts: { curious: 2, relaxed: 1 } },
    energetic: { text: "Disco ball and balloons", short: "Disco ball and balloons", pts: { energetic: 2, curious: 1 } },
    relaxed:   { text: "Candles, blankets and floor cushions", short: "Candles and blankets", pts: { relaxed: 2, classic: 1 } },
  } },
  playlist: { label: "Pre-game playlist", where: "4A · Spotify Activation", link: "#act-spotify", options: {
    classic:   { text: "Throwback Anthems", short: "Throwback Anthems", pts: { classic: 2, energetic: 1 } },
    curious:   { text: "Fresh Finds", short: "Fresh Finds", pts: { curious: 2, energetic: 1 } },
    energetic: { text: "Pre-Game Hype", short: "Pre-Game Hype", pts: { energetic: 2, curious: 1 } },
    relaxed:   { text: "Golden Hour", short: "Golden Hour", pts: { relaxed: 2, curious: 1 } },
  } },
  food: { label: "Dinner order", where: "4B · Uber Eats Activation", link: "#act-ubereats", options: {
    classic:   { text: "Pizza from her go-to spot", short: "Pizza from the go-to spot", pts: { classic: 2, relaxed: 1 } },
    curious:   { text: "The new fusion taco place", short: "The new fusion taco place", pts: { curious: 2, energetic: 1 } },
    energetic: { text: "Wings & sliders for everyone", short: "Wings and sliders for everyone", pts: { energetic: 2, classic: 1 } },
    relaxed:   { text: "A grazing board & dessert", short: "A grazing board and dessert", pts: { relaxed: 2, curious: 1 } },
  } },
  share: { label: "Post you'd share", where: "4C · Creators Activation", link: "#act-creators", options: {
    curious:   { text: "Quenlin Blackwell's off-script episode clip", short: "Quen's off-script episode clip", pts: { curious: 2, energetic: 1 } },
    relaxed:   { text: "Quenlin Blackwell's behind-the-scenes Stories", short: "Quen's behind-the-scenes Stories", pts: { relaxed: 2, curious: 1 } },
    energetic: { text: "John Summit's GRWM before a set", short: "John Summit's pre-set GRWM", pts: { energetic: 2, curious: 1 } },
    classic:   { text: "John Summit's after-party skit", short: "John Summit's after-party skit", pts: { classic: 2, energetic: 1 } },
  } },
};
const CHOICE_ORDER = ["reply", "decor", "playlist", "food", "share"];
const MIN_CHOICES = 3;

/* ================= State ================= */
const KEY = "anwl-journey-v1";
const blank = () => ({ consent: false, choices: {}, seq: 0, explored: [], seen: [], done: [], revealed: null, submitted: null, vote: null, voteSent: null, uberStep: 0 });
let S = load();
function load() { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return blank(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let liveState = { status: "connecting" };

/* ================= Lauren (line art) ================= */
const LAUREN = `
<g class="lauren">
  <path class="l-hair" d="M-18,-178 C-26,-204 -4,-214 6,-211 C22,-208 28,-192 23,-172 L25,-146 C14,-139 -13,-139 -24,-147 Z"/>
  <g class="l-leg l-leg-b"><path d="M-7,-94 L-10,-8"/><path class="l-shoe" d="M-4,-8 h-18 q-4,0 -4,6 v2 h22 z"/></g>
  <g class="l-leg l-leg-f"><path d="M7,-94 L10,-8"/><path class="l-shoe" d="M2,-8 h14 q8,0 10,6 v2 h-24 z"/></g>
  <g class="l-arm l-arm-b"><path d="M-14,-142 Q-24,-118 -21,-96"/></g>
  <path class="l-bag" d="M-33,-120 h20 l4,32 h-28 z"/><path class="l-detail" d="M-27,-120 q4,-14 10,0"/>
  <path class="l-top" d="M-17,-148 Q0,-154 17,-148 L23,-96 Q0,-90 -23,-96 Z"/>
  <circle class="l-face" cx="1" cy="-172" r="15"/>
  <path class="l-hair" d="M-15,-175 C-13,-192 9,-195 16,-179 C7,-184 -3,-182 -15,-175 Z"/>
  <circle class="l-eye" cx="8" cy="-172" r="1.6"/>
  <path class="l-detail" d="M6,-165 q4,3 7,0"/>
  <g class="l-arm l-arm-f"><path d="M14,-142 Q22,-120 26,-102"/><circle class="l-hand" cx="26" cy="-100" r="4"/><g class="l-phone"><rect x="22" y="-114" width="10" height="17" rx="2.5"/><rect class="scr" x="23.5" y="-112" width="7" height="12" rx="1.5"/></g></g>
</g>`;
$$("g[data-lauren]").forEach((g) => { g.innerHTML = LAUREN; if (g.dataset.pose) g.setAttribute("class", "pose-" + g.dataset.pose); });

/* ================= Toast ================= */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }

/* ================= Gate / consent ================= */
const gate = $("#gate");
function enterStory(scroll) {
  document.body.classList.remove("gated");
  startObservers();
  if (scroll) requestAnimationFrame(() => $("#ch-meet").scrollIntoView({ behavior: RM ? "auto" : "smooth" }));
}
$("#startBtn").addEventListener("click", () => {
  if (S.consent) { enterStory(true); return; }
  if (typeof gate.showModal === "function") gate.showModal(); else if (confirm("Please confirm you are 21 or older to join anonymously.")) acceptGate();
});
$("#continueBtn").addEventListener("click", () => {
  const last = S.seen[S.seen.length - 1];
  const el = last && document.querySelector(`[data-chapter="${last}"]`);
  (el || $("#ch-meet")).scrollIntoView({ behavior: RM ? "auto" : "smooth" });
});
gate.addEventListener("close", () => {
  if (gate.returnValue === "yes") acceptGate();
  else if (gate.returnValue === "no") { $("#under21").hidden = false; }
});
function acceptGate() {
  S.consent = true; save();
  enterStory(true);
  $("#continueBtn").hidden = true;
  if (isReady()) joinRoom();
}
function joinRoom() {
  join().then(() => readMine()).then((mine) => {
    // The server is the source of truth (e.g. after the room is reset between rehearsals).
    S.submitted = mine.flavor || null;
    S.voteSent = mine.vote || null;
    if (mine.vote) S.vote = mine.vote;
    if (!mine.vote && S.vote) $("#voteStatus").textContent = "Your vote isn't counted yet. Tap an option to send it.";
    save(); syncVote(); renderSubmitRow(); renderBarsAll();
  }).catch((e) => { console.warn("join failed", e); });
}

/* ================= Navigation ================= */
const menuBtn = $("#menuToggle"), nav = $("#chapterNav");
menuBtn.addEventListener("click", () => { const o = nav.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", o); });
nav.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.focus(); } });
$("#choicesPill").addEventListener("click", () => $("#ch-conclusion").scrollIntoView({ behavior: RM ? "auto" : "smooth" }));
const CH_NAME = { meet: "1 · Meet the Social Sipper", measure: "2 · Measurement Plan", comms: "3 · Communications Strategy", activation: "4 · Activation Ideas", spotify: "4 · Spotify Activation", ubereats: "4 · Uber Eats Activation", creators: "4 · Creators Activation", conclusion: "5 · Conclusion" };
const SUBS = ["spotify", "ubereats", "creators"];
const SEGMENTS = ["meet", "measure", "comms", "spotify", "ubereats", "creators", "conclusion"];

function setActive(ch) {
  $$(".chapters a").forEach((a) => { a.classList.remove("active"); a.removeAttribute("aria-current"); });
  const a = $(`.chapters a[data-nav="${ch}"]`);
  if (a) { a.classList.add("active"); a.setAttribute("aria-current", "true"); }
  if (SUBS.includes(ch)) $(`.chapters a[data-nav="activation"]`).classList.add("active");
  $("#menuLabel").textContent = CH_NAME[ch] || "Chapters";
  if (!S.seen.includes(ch)) { S.seen.push(ch); } else { S.seen = S.seen.filter((x) => x !== ch).concat(ch); }
  if (ch === "measure") markDone("measure");
  if (ch === "activation") markDone("activation");
  save(); renderProgress();
}
function markDone(seg) { if (!S.done.includes(seg)) { S.done.push(seg); save(); renderProgress(); } }
function renderProgress() {
  SEGMENTS.forEach((seg) => {
    const el = $(`.progress [data-seg="${seg}"]`);
    el.classList.toggle("seen", S.seen.includes(seg));
    el.classList.toggle("done", S.done.includes(seg));
  });
  $$(".chapters a[data-nav]").forEach((a) => {
    const k = a.dataset.nav;
    const visited = k === "activation" ? SUBS.some((s) => S.seen.includes(s)) : S.seen.includes(k);
    a.classList.toggle("visited", visited);
  });
  const pct = Math.round((SEGMENTS.filter((s) => S.done.includes(s)).length / SEGMENTS.length) * 100);
  $("#progressBar").setAttribute("aria-valuenow", pct);
  const n = madeCount();
  $$(".cp-dots i").forEach((d, i) => d.classList.toggle("on", i < n));
  $("#choicesPillText").innerHTML = n >= MIN_CHOICES ? `${n} choices<span class="cp-extra"> · reveal ready</span>` : `${n}<span class="cp-extra"> of ${MIN_CHOICES}</span><span class="cp-short">/${MIN_CHOICES}</span> choices`;
}

let observersStarted = false;
function startObservers() {
  if (observersStarted) return; observersStarted = true;
  if (!("IntersectionObserver" in window)) { $$("[data-reveal]").forEach((el) => el.classList.add("in")); return; }
  const rev = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rev.unobserve(e.target); } }), { threshold: 0.12 });
  $$("[data-reveal]").forEach((el) => rev.observe(el));
  const chap = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) setActive(e.target.dataset.chapter); }), { rootMargin: "-45% 0px -54% 0px" });
  $$("[data-chapter]").forEach((el) => chap.observe(el));
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
}

/* ================= Timeline draw ================= */
const tlPath = $("#tlPath");
if (tlPath) { tlPath.setAttribute("pathLength", "1"); tlPath.style.strokeDasharray = "1 1"; tlPath.style.strokeDashoffset = "1"; }
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const tl = $("#timeline"); if (!tl) return;
    const r = tl.getBoundingClientRect(), vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
    tlPath.style.strokeDashoffset = String(RM ? 0 : 1 - p);
    if (p > 0.85) markDone("comms");
  });
}

/* ================= Choices ================= */
function madeCount() { return CHOICE_ORDER.filter((id) => S.choices[id]).length; }
function setChoice(id, opt) {
  const def = CHOICES[id]; if (!def || !def.options[opt]) return;
  const prev = S.choices[id] && S.choices[id].opt;
  S.seq += 1; S.choices[id] = { opt, seq: S.seq };
  save(); syncChoiceButtons(); renderProgress(); renderGate();
  if (id === "decor") applyDecor();
  if (id === "playlist") playPlaylist(opt);
  if (id === "share") groupChatReply(opt);
  if (id === "reply") renderPanel("phone", true);
  if (["reply", "decor"].every((k) => S.choices[k])) markDone("meet");
  if (id === "playlist") markDone("spotify");
  if (id === "share") markDone("creators");
  const was = madeCount();
  toast(prev && prev !== opt ? `Updated: ${def.options[opt].short}` : `Added to your journey: ${def.options[opt].short}`);
  if (S.revealed && S.revealed !== computeMatch().flavor) { $("#revealBtn").textContent = "Update my flavor"; }
  if (!prev && was === MIN_CHOICES) setTimeout(() => toast("Your flavor reveal is unlocked in the Conclusion"), 2700);
}
function syncChoiceButtons() {
  $$("[data-choice][data-option]").forEach((b) => {
    const c = S.choices[b.dataset.choice];
    b.setAttribute("aria-pressed", c && c.opt === b.dataset.option ? "true" : "false");
  });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-choice][data-option]");
  if (b) setChoice(b.dataset.choice, b.dataset.option);
});

/* ================= Flavor match ================= */
function computeMatch() {
  const scores = { classic: 0, curious: 0, energetic: 0, relaxed: 0 };
  const made = CHOICE_ORDER.filter((id) => S.choices[id] && CHOICES[id].options[S.choices[id].opt]).map((id) => ({ id, ...S.choices[id], def: CHOICES[id].options[S.choices[id].opt] }));
  made.forEach((m) => Object.entries(m.def.pts).forEach(([d, p]) => { scores[d] += p; }));
  const max = Math.max(...Object.values(scores));
  let tied = DIMS.filter((d) => scores[d] === max);
  let winner = tied[0], tieBy = null;
  if (tied.length > 1) {
    // Deterministic tie-break: walk back from the most recent choice; the tied
    // dimension that choice weighted most wins.
    const recent = made.slice().sort((a, b) => b.seq - a.seq);
    for (const m of recent) {
      const cand = tied.filter((d) => m.def.pts[d]);
      if (!cand.length) continue;
      const best = Math.max(...cand.map((d) => m.def.pts[d]));
      const top = cand.filter((d) => m.def.pts[d] === best);
      if (top.length === 1) { winner = top[0]; tieBy = m; break; }
      tied = top;
    }
    if (!tieBy) winner = DIMS.find((d) => tied.includes(d));
  }
  return { scores, dim: winner, flavor: DIM_TO_FLAVOR[winner], tiedWith: DIMS.filter((d) => d !== winner && scores[d] === max), tieBy, made };
}

/* ================= Apartment ================= */
const apt = $(".apt-scene");
function applyDecor() { const c = S.choices.decor; if (c) apt.setAttribute("data-decor", c.opt); else apt.removeAttribute("data-decor"); }
function optsHTML(id) {
  const c = S.choices[id];
  return `<div class="opts" role="group" aria-label="${esc(CHOICES[id].label)}">` + Object.entries(CHOICES[id].options).map(([k, o]) =>
    `<button class="opt" type="button" data-choice="${id}" data-option="${k}" aria-pressed="${c && c.opt === k}">${esc(o.text)}</button>`).join("") + `</div>`;
}
const PANELS = {
  phone: () => {
    const c = S.choices.reply;
    return `<p class="sp-kicker">5:45 pm · group chat</p><p class="sp-title">Tonight's plan</p>
    <div class="chat"><p class="bubble"><small>Maya</small>we're coming over tonight!! 8pm? 🎉</p><p class="bubble"><small>Jordan</small>what should we bring?</p>
    <p class="bubble"><small>Sam</small>Lauren, you always find the good stuff 👀</p>${c ? `<p class="bubble me">${esc(CHOICES.reply.options[c.opt].text.replace(/[“”]/g, ""))}</p>` : ""}</div>
    <p class="q-label">How does Lauren reply?</p>${optsHTML("reply")}`;
  },
  calendar: () => `<p class="sp-kicker">The calendar</p><p class="sp-title">Two weeks in the making</p>
    <ul class="mini-timeline"><li><b>2 weeks before:</b> Lauren decided to host a casual night and started thinking about what to serve.</li>
    <li><b>The week of:</b> she saved hosting ideas from creators she follows and started building the playlist.</li>
    <li><b>The day of:</b> she'll order a couple of hours before everyone arrives.</li><li><b>Tonight:</b> 8 pm. Friends at the door.</li></ul>
    <p class="next-hint">This is the journey our campaign follows. See it in <a href="#ch-comms">Chapter 3</a>.</p>`,
  speaker: () => `<p class="sp-kicker">The speaker</p><p class="sp-title">Music sets the mood</p>
    <p class="sp-text">Lauren streams music almost every day, and tonight the playlist is half the vibe. Her friends' picks matter as much as her own.</p>
    <p class="next-hint">She'll choose the pre-game mood in the <a href="#act-spotify">Spotify Activation</a>.</p>`,
  bag: () => `<p class="sp-kicker">The shopping bag</p><p class="sp-title">What to bring?</p>
    <p class="sp-text">Snacks are covered. The drinks are the part that says something about her. Lauren wants something new that reflects her taste and that everyone can enjoy. Choosing it can feel like a little test.</p>
    <p class="sp-text">She checks whether a brand feels trendy, reads reviews, and leans toward names she already knows.</p>
    <p class="next-hint">Where she shops comes up in the <a href="#act-ubereats">Uber Eats Activation</a>.</p>`,
  decor: () => `<p class="sp-kicker">The party box</p><p class="sp-title">Set the scene</p>
    <p class="sp-text">Leftover decorations from the last get-together. Lauren wants the room to feel like her.</p>
    <p class="q-label">How does she set it up?</p>${optsHTML("decor")}`,
};
function renderPanel(obj, keepFocus) {
  const panel = $("#storyPanel");
  panel.innerHTML = `<div class="sp-enter">${PANELS[obj]()}</div>`;
  $$(".hotspot").forEach((h) => h.classList.toggle("current", h.dataset.object === obj));
  if (!S.explored.includes(obj)) { S.explored.push(obj); save(); }
  markExplored();
  $(".apt-scene").classList.toggle("speaker-on", obj === "speaker" || $(".apt-scene").classList.contains("speaker-on"));
  if (!keepFocus && window.innerWidth < 900) panel.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "nearest" });
  if (S.explored.length >= 5) markDone("meet");
}
function markExplored() {
  $$(".hotspot").forEach((h) => h.classList.toggle("explored", S.explored.includes(h.dataset.object)));
  $("#exploreCount").textContent = `${S.explored.length} of 5 explored`;
}
$$(".hotspot").forEach((h) => {
  h.addEventListener("click", () => renderPanel(h.dataset.object));
  h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); renderPanel(h.dataset.object); $("#storyPanel").focus(); } });
});

/* ================= Spotify ================= */
const PL_COLOR = { classic: "#B3123B", curious: "#6B4A8E", energetic: "#E0A526", relaxed: "#C93A6B" };
function playPlaylist(opt) {
  const tt = $(".turntable"); tt.classList.add("on");
  $(".vinyl-label").style.fill = PL_COLOR[opt];
  $("#nowPlaying").classList.add("on");
  $("#npText").textContent = `Queued: ${CHOICES.playlist.options[opt].text} · mock-up, no audio`;
}
const AUX = ["Maya added a track", "Jordan added a track", "Sam added a track"];
let auxN = 0;
$("#passAux").addEventListener("click", (e) => {
  const ul = $("#auxSlots");
  if (auxN === 0) ul.innerHTML = "";
  if (auxN < AUX.length) {
    const li = document.createElement("li"); li.className = "new"; li.textContent = "＋ " + AUX[auxN]; ul.appendChild(li); auxN++;
    e.currentTarget.innerHTML = auxN < AUX.length ? "Pass the Aux again ↻" : "Side B shared to the group chat ✓";
    if (auxN === AUX.length) toast("Side B is ready to share with friends");
  }
});

/* ================= Uber Eats ================= */
const uberPhone = $("#uberPhone");
function setUberStep(n) {
  uberPhone.dataset.step = n;
  $$("#uberStepper li").forEach((li) => { const i = +li.dataset.step; li.classList.toggle("active", i === n); li.classList.toggle("done", i < n); });
  S.uberStep = Math.max(S.uberStep || 0, n); save();
  if (n === 2) {
    const f = S.choices.food;
    $("#orderSummary").textContent = f ? `${CHOICES.food.options[f.opt].text}, on the way` : "Lauren's dinner is on the way";
    const d = $(".delivery"); d.classList.remove("go"); void d.offsetWidth; d.classList.add("go");
    $("#arriveText").textContent = "Delivery on its way…";
    setTimeout(() => { $("#arriveText").textContent = "Delivered. Friends arrive in 45 minutes."; }, RM ? 0 : 2700);
    if (!RM) setTimeout(() => $("#ueVideo").classList.add("playing"), 900);
    markDone("ubereats");
  }
}
$$("#uberStepper button").forEach((b) => b.addEventListener("click", () => setUberStep(+b.closest("li").dataset.step)));
$$("[data-goto]").forEach((b) => b.addEventListener("click", () => setUberStep(+b.dataset.goto)));
$$(".ue-prod").forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true")));
$("#playVideo").addEventListener("click", () => { const v = $("#ueVideo"); v.classList.remove("playing"); void v.offsetWidth; v.classList.add("playing"); });

/* ================= Creators ================= */
$$(".feed-filters button").forEach((b) => b.addEventListener("click", () => {
  $$(".feed-filters button").forEach((x) => x.setAttribute("aria-selected", x === b));
  $$(".post").forEach((p) => p.classList.toggle("hidden", b.dataset.filter !== "all" && p.dataset.creator !== b.dataset.filter));
}));
const GC_REPLY = { curious: "Maya: 😂 I need to see this whole episode", relaxed: "Sam: this is literally us on a Sunday", energetic: "Jordan: ok we're going out after", classic: "Jordan: lol this is you every single weekend" };
function groupChatReply(opt) { const g = $("#groupChat"); g.hidden = false; $("#gcReply").textContent = GC_REPLY[opt]; }

/* ================= Conclusion ================= */
function renderGate() {
  const n = madeCount();
  $("#rgCount").textContent = Math.min(n, 5);
  $(".rg-count").innerHTML = n >= MIN_CHOICES ? `<span id="rgCount">${n}</span> choices made. Your reveal is ready.` : `<span id="rgCount">${n}</span> of ${MIN_CHOICES} choices needed`;
  $("#rgList").innerHTML = CHOICE_ORDER.map((id) => {
    const c = S.choices[id], d = CHOICES[id];
    return `<li class="${c ? "made" : ""}"><span class="st" aria-hidden="true">${c ? "✓" : ""}</span><span><b>${esc(d.label)}</b> <span class="val">${c ? "· " + esc(d.options[c.opt].short) : "· " + esc(d.where)}</span></span>${c ? `<a href="${d.link}">Change</a>` : `<a href="${d.link}">Go →</a>`}</li>`;
  }).join("");
  const btn = $("#revealBtn");
  btn.disabled = n < MIN_CHOICES;
  if (n < MIN_CHOICES) btn.textContent = `Make ${MIN_CHOICES - n} more choice${MIN_CHOICES - n > 1 ? "s" : ""} to reveal`;
  else if (!S.revealed) btn.textContent = "Reveal my flavor";
  else btn.textContent = S.revealed === computeMatch().flavor ? "Replay the reveal" : "Update my flavor";
}
function canSVG(key) {
  const f = FLAVORS[key];
  return `<svg viewBox="0 0 100 196" role="img" aria-label="${esc(f.name)} can">
    <ellipse cx="50" cy="14" rx="36" ry="8" fill="#DCD6CC" stroke="#1B2A4A" stroke-width="3"/>
    <path d="M14 14 V172 Q14 184 50 184 Q86 184 86 172 V14" fill="${f.color}" stroke="#1B2A4A" stroke-width="3" stroke-linejoin="round"/>
    <rect x="15.5" y="68" width="69" height="62" fill="#FFFDF9"/><path d="M14 68 H86 M14 130 H86" stroke="#1B2A4A" stroke-width="2"/>
    <text x="50" y="42" text-anchor="middle" class="can-label">ABSOLUT</text><text x="50" y="56" text-anchor="middle" class="can-label">× OCEAN SPRAY</text>
    <text x="50" y="${f.lines[0] ? 95 : 104}" text-anchor="middle" class="can-name">${esc(f.lines[0])}</text><text x="50" y="${f.lines[0] ? 113 : 104}" text-anchor="middle" class="can-name">${f.lines[0] ? esc(f.lines[1]) : ""}</text>
    ${f.lines[0] ? "" : `<text x="50" y="104" text-anchor="middle" class="can-name">${esc(f.lines[1])}</text>`}
    <path d="M24 24 V160" stroke="rgba(255,255,255,.32)" stroke-width="6" stroke-linecap="round"/>
    <text x="50" y="158" text-anchor="middle" class="can-label">VODKA COCKTAIL</text>
  </svg>`;
}
const wait = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
let revealing = false;
async function reveal(animate) {
  if (revealing) return;
  const m = computeMatch();
  if (m.made.length < MIN_CHOICES) return;
  revealing = true;
  const stage = $("#revealStage"), cans = $("#cans"), result = $("#result");
  stage.hidden = false; result.innerHTML = ""; cans.className = "cans";
  cans.innerHTML = FLAVOR_ORDER.map((k) => `<div class="can" data-f="${k}">${canSVG(k)}</div>`).join("");
  const els = $$(".can", cans);
  if (animate) {
    stage.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    for (const el of els) { await wait(160); el.classList.add("enter"); }
    await wait(700); els.forEach((el) => el.classList.add("shuffle"));
    await wait(1100); els.forEach((el) => el.classList.remove("shuffle"));
  } else els.forEach((el) => el.classList.add("enter"));
  els.forEach((el) => { el.classList.toggle("win", el.dataset.f === m.flavor); el.classList.toggle("dim", el.dataset.f !== m.flavor); });
  if (animate) await wait(900);
  cans.classList.add("done");
  S.revealed = m.flavor; save();
  renderResult(m);
  renderGate();
  markDone("conclusion");
  if (animate) result.focus({ preventScroll: true });
  revealing = false;
}
function renderResult(m) {
  const f = FLAVORS[m.flavor];
  const lean = m.made.filter((x) => Object.entries(x.def.pts).sort((a, b) => b[1] - a[1])[0][0] === m.dim);
  const quote = (x) => `<b>${esc(x.def.short.toLowerCase().startsWith("john") || x.def.short.startsWith("Quen") ? x.def.short : x.def.short.charAt(0).toLowerCase() + x.def.short.slice(1))}</b>`;
  let why = lean.length
    ? `You leaned <b>${esc(DIM_LABEL[m.dim].toLowerCase())}</b>: ${lean.map((x) => `${esc(CHOICES[x.id].label.toLowerCase())}, ${quote(x)}`).join("; ")}.`
    : `Your choices added up to <b>${esc(DIM_LABEL[m.dim].toLowerCase())}</b> across the night.`;
  if (m.tieBy) why += ` It was a tie with ${m.tiedWith.map((d) => esc(DIM_LABEL[d].toLowerCase())).join(" and ")}, so your most recent choice (${esc(CHOICES[m.tieBy.id].label.toLowerCase())}) decided it.`;
  const max = Math.max(1, ...Object.values(m.scores));
  $("#result").innerHTML = `<div class="result-card" style="--fc:${f.color};--ft:${f.tint}">
    <div class="rc-main">
      <p class="rc-k">Your flavor match</p>
      <h3>${esc(f.name)}</h3>
      <p class="rc-persona">${esc(f.persona)}</p>
      <p class="rc-why">${esc(f.blurb)}</p>
      <p class="rc-why">${why}</p>
      <div class="mix" aria-label="Your journey mix">${DIMS.map((d) => `<div class="mix-row"><span>${esc(DIM_LABEL[d])}</span><span class="tr"><span class="fl" style="--c:${DIM_COLOR[d]};width:${(m.scores[d] / max) * 100}%"></span></span><b>${m.scores[d]}</b></div>`).join("")}</div>
      <p class="rc-note">Just for fun: a playful creative experience, not a scientific personality assessment. Change any choice above and your match updates.</p>
    </div>
    <div class="journey-card" aria-label="Your journey card">
      <p class="jc-k">Social Sipper Journey Card</p>
      <p class="jc-title">${esc(f.persona)}</p>
      <p class="jc-sub">Matched flavor: <b>${esc(f.name)}</b></p>
      <ul class="jc-list">${m.made.map((x) => `<li><span>${esc(CHOICES[x.id].label.replace("Post you'd share", "Shared").replace("Group-chat reply", "Replied").replace("Setting the scene", "Scene").replace("Pre-game playlist", "Playlist").replace("Dinner order", "Ordered"))}</span>${esc(x.def.short)}</li>`).join("")}</ul>
      <p class="jc-foot">A Night with Lauren · Absolut × Ocean Spray RTD Cocktails · ADV 307</p>
    </div>
    <div class="submit-row" id="submitRow"></div>
  </div>`;
  renderSubmitRow();
}
function renderSubmitRow() {
  const row = $("#submitRow"); if (!row) return;
  const flavor = S.revealed; if (!flavor) return;
  const live = liveState.status === "live";
  const same = S.submitted === flavor;
  let msg, btn = "";
  if (!live) msg = `<p class="err">Live results unavailable right now. Your match is saved on this device; try submitting again in a moment.</p>`;
  else if (same) msg = `<p class="ok">✓ Your ${esc(FLAVORS[flavor].name)} match is counted in the live audience results.</p>`;
  else if (S.submitted) { msg = `<p>You previously submitted ${esc(FLAVORS[S.submitted].name)}. Submitting again replaces it.</p>`; btn = `<button class="btn btn-primary" id="submitBtn" type="button">Update my submitted result</button>`; }
  else { msg = `<p>Add your match to the shared audience statistics. It's anonymous and counted once.</p>`; btn = `<button class="btn btn-primary" id="submitBtn" type="button">Submit my result anonymously</button>`; }
  row.innerHTML = btn + msg;
  const b = $("#submitBtn");
  if (b) b.addEventListener("click", async () => {
    b.disabled = true; b.textContent = "Submitting…";
    try {
      await submitResult(flavor);
      S.submitted = flavor; save(); toast("Result submitted to the live audience results");
    } catch (e) { console.warn(e); toast("Couldn't reach the live room. Please try again."); }
    renderSubmitRow(); renderBarsAll();
  });
}
$("#revealBtn").addEventListener("click", () => reveal(true));

/* ================= Live board + vote ================= */
function renderBars(kind, counts, live) {
  const host = $$(`[data-bars="${kind}"]`);
  const keys = kind === "flavors" ? FLAVOR_ORDER : Object.keys(ACTIVATIONS);
  const total = live ? keys.reduce((a, k) => a + (counts[k] || 0), 0) : 0;
  const mine = kind === "flavors" ? S.submitted : S.voteSent;
  host.forEach((h) => {
    if (!h.children.length) h.innerHTML = keys.map((k) => {
      const name = kind === "flavors" ? FLAVORS[k].name : ACTIVATIONS[k].name;
      const color = kind === "flavors" ? FLAVORS[k].color : ACTIVATIONS[k].color;
      return `<div class="bar" data-k="${k}"><span class="bar-name">${esc(name)}</span><span class="bar-track"><span class="bar-fill" style="--c:${color}"></span></span><span class="bar-val">–</span></div>`;
    }).join("");
    h.classList.toggle("unavailable", !live);
    keys.forEach((k) => {
      const row = $(`.bar[data-k="${k}"]`, h);
      const n = live ? counts[k] || 0 : 0, pct = total ? Math.round((n / total) * 100) : 0;
      $(".bar-fill", row).style.width = live ? pct + "%" : "0%";
      $(".bar-val", row).innerHTML = live ? `<b>${n}</b> · ${pct}%` : "–";
      row.classList.toggle("mine", live && mine === k);
      row.setAttribute("aria-label", live ? `${k}: ${n} (${pct}%)` : `${k}: live results unavailable`);
    });
  });
}
function renderBarsAll() {
  const live = liveState.status === "live" && liveState.stats;
  renderBars("flavors", live ? liveState.stats.flavors : {}, !!live);
  renderBars("votes", live ? liveState.stats.votes : {}, !!live);
}
function syncVote() { $$("[data-vote]").forEach((b) => b.setAttribute("aria-pressed", S.vote === b.dataset.vote)); }
$$("[data-vote]").forEach((b) => b.addEventListener("click", async () => {
  const act = b.dataset.vote, prev = S.voteSent;
  S.vote = act; save(); syncVote();
  const st = $("#voteStatus");
  if (liveState.status !== "live") { st.textContent = "Live results unavailable, so your vote couldn't be sent. It's saved here; tap again once the live room reconnects."; return; }
  st.textContent = "Sending your vote…";
  try {
    await submitVote(act);
    S.voteSent = act; save();
    st.textContent = prev && prev !== act ? `Vote changed to ${ACTIVATIONS[act].name}. Your earlier vote was replaced.` : `Vote recorded: ${ACTIVATIONS[act].name}. You can change it anytime.`;
  } catch (e) { console.warn(e); st.textContent = "Couldn't reach the live room. Please try again."; }
  renderBarsAll();
}));

onLive((s) => {
  const wasLive = liveState.status === "live";
  liveState = s;
  const live = s.status === "live";
  $$("[data-stat]").forEach((el) => {
    const k = el.dataset.stat;
    el.textContent = live ? String(k === "online" ? s.online : s.stats[k]) : "–";
  });
  $$("[data-live-status]").forEach((el) => {
    el.textContent = live ? "Live · shared audience room" : s.status === "connecting" ? "Connecting to the live room…" : "Live results unavailable";
    el.classList.toggle("is-live", live); el.classList.toggle("is-down", s.status === "unavailable");
  });
  renderBarsAll();
  if (wasLive !== live) renderSubmitRow();
  if (live && S.consent && !s.joined && isReady()) joinRoom();
});

/* ================= Reset ================= */
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Restart your journey on this device? Your choices here will be cleared. Anything you already submitted stays counted once and is replaced if you submit again.")) return;
  const keep = { consent: S.consent, submitted: S.submitted, voteSent: S.voteSent, vote: S.vote };
  S = Object.assign(blank(), keep); save();
  location.hash = "#ch-meet"; location.reload();
});

/* ================= Init ================= */
if (S.consent) { enterStory(false); if (S.seen.length) $("#continueBtn").hidden = false; }
applyDecor(); syncChoiceButtons(); markExplored(); renderProgress(); renderGate(); syncVote();
setUberStep(Math.min(S.uberStep || 0, 1)); // land on a live screen, not the end state
if (S.choices.playlist) playPlaylist(S.choices.playlist.opt);
if (S.choices.share) groupChatReply(S.choices.share.opt);
if (S.revealed && madeCount() >= MIN_CHOICES) reveal(false);
initLive();

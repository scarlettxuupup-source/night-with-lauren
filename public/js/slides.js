// Original presentation slides: a thumbnail card in each chapter + an enlarge viewer.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const SLIDE_TITLES = {
  5: "Meet Social Sipper, Lauren", 6: "Social Sippers want to make an impression…", 7: "…but making that impression can feel intimidating",
  8: "Consumer Journey", 9: "How Social Sippers use media", 10: "Target Insight", 11: "Measurement Plan", 12: "Strategy Statement", 13: "Media Mix",
  14: "Spotify Activation: Refresh the Pre-Game", 15: "Spotify Activation: Pick Your Flavor. Pick Your Night.", 16: "Uber Eats Activation: The Idea",
  17: "Uber Eats Activation: Execution", 18: "Creators Activation: Where Influencers Meet Their Audiences", 19: "Creators Activation: Quen(lin) Blackwell",
  20: "Creators Activation: John Summit", 21: "Conclusion",
};
const SLIDE_GROUPS = {
  meet: { name: "Meet the Social Sipper", pages: [5, 6, 7, 8, 9, 10] },
  measure: { name: "Measurement Plan", pages: [11] },
  comms: { name: "Communications Strategy", pages: [12, 13] },
  spotify: { name: "Spotify Activation", pages: [14, 15] },
  ubereats: { name: "Uber Eats Activation", pages: [16, 17] },
  creators: { name: "Creators Activation", pages: [18, 19, 20] },
  conclusion: { name: "Conclusion", pages: [21] },
};
const pad = (n) => String(n).padStart(2, "0");
const slideSrc = (n, size) => `slides/slide-${pad(n)}-${size}.jpg`;
const pagesLabel = (p) => (p.length > 1 ? `pp. ${p[0]}–${p[p.length - 1]}` : `p. ${p[0]}`);

$$(".slide-ref[data-slides]").forEach((el) => {
  const g = SLIDE_GROUPS[el.dataset.slides]; if (!g) return;
  const n = g.pages.length, pl = n > 1 ? "s" : "";
  el.innerHTML = `<button type="button" class="sr-card" data-open-slides="${el.dataset.slides}" aria-label="See original slide${pl} for ${esc(g.name)}, ${pagesLabel(g.pages)}">
      <span class="sr-thumbs${n > 1 ? " stack" : ""}" aria-hidden="true">
        ${n > 2 ? `<img src="${slideSrc(g.pages[2], "thumb")}" alt="" loading="lazy" class="sr-back2">` : ""}
        ${n > 1 ? `<img src="${slideSrc(g.pages[1], "thumb")}" alt="" loading="lazy" class="sr-back1">` : ""}
        <img src="${slideSrc(g.pages[0], "thumb")}" alt="" loading="lazy" class="sr-front">
        <span class="sr-zoom">⤢</span>
      </span>
      <span class="sr-text"><span class="sr-k">Original slide${pl}</span><span class="sr-pages">${pagesLabel(g.pages)} · ${n} slide${pl}</span><span class="sr-cta">See original slide${pl} →</span></span>
    </button>`;
});

const viewer = $("#slideViewer");
let vGroup = null, vIndex = 0;
function showSlide(i) {
  const g = SLIDE_GROUPS[vGroup];
  vIndex = (i + g.pages.length) % g.pages.length;
  const n = g.pages[vIndex];
  const img = $("#svImg");
  img.src = slideSrc(n, "full");
  img.alt = `Presentation slide ${n}: ${SLIDE_TITLES[n]}`;
  $("#svTitle").innerHTML = `<b>${esc(g.name)}</b> · Slide ${n}: ${esc(SLIDE_TITLES[n])} <span>(${vIndex + 1} of ${g.pages.length})</span>`;
  $("#svOpen").href = slideSrc(n, "full");
  $$("#svStrip button").forEach((b, k) => b.setAttribute("aria-current", k === vIndex ? "true" : "false"));
  const multi = g.pages.length > 1;
  $("#svPrev").hidden = !multi; $("#svNext").hidden = !multi; $("#svStrip").hidden = !multi;
  // Preload the neighbours so paging feels instant.
  if (multi) [1, -1].forEach((d) => { const m = g.pages[(vIndex + d + g.pages.length) % g.pages.length]; new Image().src = slideSrc(m, "full"); });
}
function openSlides(key, i = 0) {
  vGroup = key;
  const g = SLIDE_GROUPS[key];
  $("#svStrip").innerHTML = g.pages.map((n) => `<button type="button" aria-label="Slide ${n}"><img src="${slideSrc(n, "thumb")}" alt=""><span>${n}</span></button>`).join("");
  $$("#svStrip button").forEach((b, k) => b.addEventListener("click", () => showSlide(k)));
  showSlide(i);
  if (typeof viewer.showModal === "function") viewer.showModal();
  else window.open(slideSrc(g.pages[i], "full"), "_blank");
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-open-slides]"); if (b) openSlides(b.dataset.openSlides); });
$("#svPrev").addEventListener("click", () => showSlide(vIndex - 1));
$("#svNext").addEventListener("click", () => showSlide(vIndex + 1));
$("#svClose").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") { e.preventDefault(); showSlide(vIndex + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); showSlide(vIndex - 1); }
});
let tx = null;
$(".sv-stage").addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
$(".sv-stage").addEventListener("touchend", (e) => {
  if (tx == null) return;
  const dx = e.changedTouches[0].clientX - tx;
  if (Math.abs(dx) > 40) showSlide(vIndex + (dx < 0 ? 1 : -1));
  tx = null;
});

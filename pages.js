/* ============================================================
   2GEN MEDIA — subpage interactions
   Function library only — nothing runs until a page's own boot
   script (at the bottom of each .html file) calls what it needs.
   This keeps every page free of errors from missing elements.
============================================================ */
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // don't treat a mobile URL-bar show/hide as a real resize

/* ----------------------------------------------------------
   SAFE BOOT — run an init function without letting a thrown
   error cancel every init call that comes after it on the page
---------------------------------------------------------- */
function safeInit(fn, label) {
  try { fn(); }
  catch (err) { console.error(`[2Gen Media] ${label || fn.name} failed — skipping it, rest of the page still runs.`, err); }
}

/* runBoot remembers the page's own list of {fn, label} steps so
   reloadAnimations() can safely re-run exactly this page's setup
   after a full teardown — no page-specific code needed elsewhere. */
function runBoot(steps) {
  window.__pageBootSteps = steps;
  steps.forEach(({ fn, label }) => safeInit(fn, label));
}

/* ----------------------------------------------------------
   RESIZE RECOVERY
   A big, instant resize (e.g. "restore down" from a maximized
   window) can leave ScrollTrigger's cached pin/trigger geometry
   out of sync with the new layout — that's what can look like
   "the animation crashed". Debounced refresh on resize; if the
   refresh itself errors, fully tear down every ScrollTrigger and
   rebuild this page's animations from scratch.
---------------------------------------------------------- */
function reloadAnimations() {
  try {
    ScrollTrigger.getAll().forEach((st) => st.kill(true)); // true = also remove pin-spacers
    if (window.__lenis) window.__lenis.resize();
    (window.__pageBootSteps || []).forEach(({ fn, label }) => safeInit(fn, label));
    safeInit(() => ScrollTrigger.refresh(), "ScrollTrigger.refresh (rebuild)");
  } catch (err) {
    console.error("[2Gen Media] Full animation rebuild failed.", err);
  }
}
window.reloadAnimations = reloadAnimations; // callable manually from the console if ever needed

let resizeTimer;
function initResizeRecovery() {
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      try {
        if (window.__lenis) window.__lenis.resize();
        ScrollTrigger.refresh();
      } catch (err) {
        console.error("[2Gen Media] resize refresh failed — rebuilding animations.", err);
        reloadAnimations();
      }
    }, 200);
  });
}

/* ----------------------------------------------------------
   FILTER BAR HELPERS — shared by Assets + Portfolio
   1. initSlidingHighlight — an animated pill that glides behind
      whichever button in a filter bar is currently active.
   2. annotateCounts — writes a live "(n)" item count onto each
      filter button based on the current card set.
   3. filterAnimate — fades/scales cards in or out instead of an
      instant show/hide when a filter changes.
---------------------------------------------------------- */
function initSlidingHighlight(container) {
  if (!container) return null;
  let hl = container.querySelector(".filter-highlight");
  if (!hl) {
    hl = document.createElement("span");
    hl.className = "filter-highlight";
    container.prepend(hl);
  }

  function moveTo(btn, animate = true) {
    if (!btn) { gsap.to(hl, { opacity: 0, duration: .2 }); return; }
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const vars = {
      x: bRect.left - cRect.left, y: bRect.top - cRect.top,
      width: bRect.width, height: bRect.height, opacity: 1
    };
    if (animate) gsap.to(hl, { ...vars, duration: .45, ease: "power3.out" });
    else gsap.set(hl, vars);
  }

  window.addEventListener("resize", () => {
    const active = container.querySelector(".filter-btn.active, .subfilter-btn.active");
    if (active) moveTo(active, false);
  });

  return { moveTo, el: hl };
}

function annotateCounts(buttons, cards, matchFn) {
  buttons.forEach((b) => {
    const val = b.dataset.filter ?? b.dataset.cat ?? b.dataset.sub;
    const count = val === "all" ? cards.length : cards.filter((c) => matchFn(c, val)).length;
    let span = b.querySelector(".filter-count");
    if (!span) { span = document.createElement("span"); span.className = "filter-count"; b.appendChild(span); }
    span.textContent = String(count);
  });
}

function filterAnimate(cards, matchFn, emptyEl) {
  let visible = 0;
  cards.forEach((c) => {
    const show = matchFn(c);
    if (show) visible++;
    const isHidden = c.classList.contains("hidden-item");
    if (show && isHidden) {
      c.classList.remove("hidden-item");
      gsap.fromTo(c, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .4, ease: "power2.out" });
    } else if (!show && !isHidden) {
      gsap.to(c, {
        opacity: 0, scale: .94, duration: .22, ease: "power2.in",
        onComplete: () => c.classList.add("hidden-item")
      });
    }
  });
  if (emptyEl) emptyEl.style.display = visible ? "none" : "block";
}

/* ----------------------------------------------------------
   NAV show/hide on scroll direction (same behaviour as home)
---------------------------------------------------------- */
function initNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  let last = 0;
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: (self) => {
      const y = self.scroll();
      nav.classList.toggle("scrolled", y > 40);
      if (y > last && y > 400) nav.classList.add("hide");
      else nav.classList.remove("hide");
      last = y;
    }
  });
}

/* ----------------------------------------------------------
   CUSTOM CURSOR
---------------------------------------------------------- */
function initCursor() {
  if (matchMedia("(hover: none)").matches) return;
  const cur = document.getElementById("cursor");
  const dot = document.getElementById("cursorDot");
  if (!cur || !dot) return;
  if (cur.dataset.cursorInit) return; // already wired — don't stack duplicate listeners/tickers
  cur.dataset.cursorInit = "1";
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const cp = { x: pos.x, y: pos.y };

  window.addEventListener("mousemove", (e) => { pos.x = e.clientX; pos.y = e.clientY; });
  gsap.ticker.add(() => {
    cp.x += (pos.x - cp.x) * .18; cp.y += (pos.y - cp.y) * .18;
    gsap.set(cur, { x: cp.x, y: cp.y });
    gsap.set(dot, { x: pos.x, y: pos.y });
  });

  const hoverables = "a, button, input, textarea, select, [data-hover], .team-card, .asset-card, .pf-card, .filter-btn, .subfilter-btn, .faq-item, .value, .result-card, .process-step";
  document.querySelectorAll(hoverables).forEach((el) => {
    el.addEventListener("mouseenter", () => cur.classList.add("grow"));
    el.addEventListener("mouseleave", () => cur.classList.remove("grow"));
  });
}

/* ----------------------------------------------------------
   GENERIC SCROLL REVEALS
---------------------------------------------------------- */
function initGenericReveals() {
  gsap.utils.toArray(".section-tag, .section-title, .page-hero__title, .page-hero__sub, .page-hero__aside, .resources__sub").forEach((el) => {
    gsap.from(el, {
      y: 40, opacity: 0, duration: .9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" }
    });
  });
}

function initWordReveal() {
  document.querySelectorAll(".reveal-words").forEach((el) => {
    if (!el.dataset.wordsInit) {
      el.dataset.wordsInit = "1";
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map(w => `<span class="word">${w}</span>`).join(" ");
    }
    // safe to re-attach after a rebuild — any prior ScrollTrigger was already killed
    gsap.fromTo(el.querySelectorAll(".word"),
      { opacity: .18 },
      {
        opacity: 1, ease: "none", stagger: .4,
        scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 55%", scrub: true }
      });
  });
}

/* stagger-reveal every direct item matching a selector as it scrolls in */
function initGridReveal(selector) {
  gsap.utils.toArray(selector).forEach((el, i) => {
    gsap.from(el, {
      y: 36, opacity: 0, duration: .7, delay: (i % 4) * 0.06, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%" }
    });
  });
}

/* ----------------------------------------------------------
   COUNT-UP for any [data-to] element
---------------------------------------------------------- */
function initCounters() {
  gsap.utils.toArray("[data-to]").forEach((el) => {
    const to = +el.dataset.to;
    const suffix = el.dataset.suffix || "";
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 90%", once: true,
      onEnter: () => gsap.to(obj, {
        v: to, duration: 1.7, ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(obj.v) + suffix; }
      })
    });
  });
}

/* ----------------------------------------------------------
   FOOTER NAME — split into letters, rise on scroll
---------------------------------------------------------- */
function initFooterName() {
  const fName = document.querySelector(".footer__name");
  if (!fName) return;
  if (!fName.dataset.splitInit) {
    fName.dataset.splitInit = "1";
    fName.innerHTML = fName.textContent.trim().split("").map(c =>
      c === " " ? "<span class='char'>&nbsp;</span>" : `<span class='char'>${c}</span>`
    ).join("");
  }
  gsap.from(fName.querySelectorAll(".char"), {
    yPercent: 120, opacity: 0, duration: .8, stagger: .04, ease: "power4.out",
    scrollTrigger: { trigger: ".footer", start: "top 80%" }
  });
}

/* ----------------------------------------------------------
   TOAST — lightweight feedback for demo actions
---------------------------------------------------------- */
function showToast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 3200);
}

/* ----------------------------------------------------------
   ABOUT — team flip cards (hover on desktop, tap on touch)
---------------------------------------------------------- */
function initTeamFlip() {
  document.querySelectorAll(".team-card").forEach((card) => {
    if (card.dataset.flipInit) return;
    card.dataset.flipInit = "1";
    card.addEventListener("click", () => card.classList.toggle("flipped"));
  });
}

/* ----------------------------------------------------------
   ASSETS — pricing filter x type sub-filter
---------------------------------------------------------- */
function initAssetFilters() {
  const priceContainer = document.querySelector(".filters--price");
  const typeContainer = document.querySelector(".filters--type");
  const cards = [...document.querySelectorAll(".asset-card")];
  const empty = document.getElementById("assetsEmpty");
  if (!cards.length) return;

  // already wired once (e.g. this is a post-resize rebuild) — the click
  // handlers below are still attached and working, just resync the pill
  // position in case the layout shifted under it.
  if (priceContainer?.dataset.wired) {
    const priceHL = initSlidingHighlight(priceContainer);
    const typeHL = initSlidingHighlight(typeContainer);
    priceHL?.moveTo(priceContainer.querySelector(".filter-btn.active"), false);
    typeHL?.moveTo(typeContainer?.querySelector(".subfilter-btn.active"), false);
    return;
  }
  if (priceContainer) priceContainer.dataset.wired = "1";

  const priceBtns = priceContainer ? [...priceContainer.querySelectorAll(".filter-btn")] : [];
  const typeBtns = typeContainer ? [...typeContainer.querySelectorAll(".subfilter-btn")] : [];
  let price = "all", type = "all";

  const priceHL = initSlidingHighlight(priceContainer);
  const typeHL = initSlidingHighlight(typeContainer);

  function apply() {
    filterAnimate(cards, (c) =>
      (price === "all" || c.dataset.price === price) &&
      (type === "all" || c.dataset.type === type),
      empty
    );
  }

  priceBtns.forEach((b) => b.addEventListener("click", () => {
    if (b.classList.contains("active")) return;
    priceBtns.forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    price = b.dataset.filter;
    apply();
    priceHL?.moveTo(b);
  }));
  typeBtns.forEach((b) => b.addEventListener("click", () => {
    if (b.classList.contains("active")) return;
    typeBtns.forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    type = b.dataset.filter;
    apply();
    typeHL?.moveTo(b);
  }));
  document.querySelectorAll(".asset-card__btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      showToast("Preview coming soon — this is a demo library.");
    });
  });

  annotateCounts(priceBtns, cards, (c, val) => c.dataset.price === val);
  annotateCounts(typeBtns, cards, (c, val) => c.dataset.type === val);
  priceHL?.moveTo(priceContainer?.querySelector(".filter-btn.active"), false);
  typeHL?.moveTo(typeContainer?.querySelector(".subfilter-btn.active"), false);
}

/* ----------------------------------------------------------
   PORTFOLIO — category filter + dynamic sub-category chips
---------------------------------------------------------- */
const PF_SUBCATS = {
  all:        ["All"],
  video:      ["All", "Restaurant", "Real Estate", "Fitness", "E-commerce"],
  thumbnails: ["All", "Gaming", "Podcast", "Vlog", "Tutorial"],
  webdev:     ["All", "E-commerce", "Portfolio", "SaaS", "Booking"],
  social:     ["All", "Auto Garage", "Restaurant", "E-commerce", "Perfume"],
  marketing:  ["All", "Retail", "Launch Campaign", "Lead Gen", "Local Business"]
};
const PF_CAT_ORDER = ["video", "thumbnails", "webdev", "social", "marketing"];
const PF_CAT_LABELS = {
  video: "Video Ads",
  thumbnails: "Thumbnails",
  webdev: "Web Dev",
  social: "Social Media Branding",
  marketing: "Marketing"
};

/* Rebuilds the grid as labelled groups instead of a flat filtered list:
   - cat "all"          -> one heading per main category
   - cat set, sub "all" -> one heading for the category, then one per sub-category
   - cat set, sub set   -> one heading for the category, one for the sub-category */
function renderPortfolioGroups(grid, cards, cat, sub, emptyEl) {
  grid.querySelectorAll(".pf-group-heading").forEach((h) => h.remove());
  cards.forEach((c) => c.classList.add("hidden-item"));

  const addHeading = (text, count, variant) => {
    const heading = document.createElement("div");
    heading.className = "pf-group-heading" + (variant === "sub" ? " pf-group-heading--sub" : "");
    heading.innerHTML = `<h3>${text}</h3><span>${count} project${count === 1 ? "" : "s"}</span>`;
    grid.appendChild(heading);
  };
  const addCards = (list) => {
    list.forEach((c) => { c.classList.remove("hidden-item"); grid.appendChild(c); });
  };

  let visible = 0;

  if (cat === "all") {
    PF_CAT_ORDER.forEach((key) => {
      const group = cards.filter((c) => c.dataset.cat === key);
      if (!group.length) return;
      addHeading(PF_CAT_LABELS[key], group.length, "cat");
      addCards(group);
      visible += group.length;
    });
  } else {
    const catCards = cards.filter((c) => c.dataset.cat === cat);
    addHeading(PF_CAT_LABELS[cat] || cat, catCards.length, "cat");

    if (sub === "all") {
      (PF_SUBCATS[cat] || []).filter((s) => s !== "All").forEach((subVal) => {
        const group = catCards.filter((c) => c.dataset.sub === subVal);
        if (!group.length) return;
        addHeading(subVal, group.length, "sub");
        addCards(group);
        visible += group.length;
      });
    } else {
      const group = catCards.filter((c) => c.dataset.sub === sub);
      addHeading(sub, group.length, "sub");
      addCards(group);
      visible += group.length;
    }
  }

  if (emptyEl) emptyEl.style.display = visible ? "none" : "block";

  gsap.fromTo(grid.querySelectorAll(".pf-group-heading, .pf-card:not(.hidden-item)"),
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: .45, stagger: .04, ease: "power2.out" }
  );
}

function initPortfolioFilters() {
  const catContainer = document.querySelector(".portfolio .filters");
  const subWrap = document.getElementById("subfilters");
  const grid = document.getElementById("pfGrid");
  const cards = [...document.querySelectorAll(".pf-card")];
  const empty = document.getElementById("pfEmpty");
  if (!cards.length || !subWrap || !grid) return;

  // already wired once (e.g. this is a post-resize rebuild) — listeners and
  // filter state are still intact, just resync both pills to the new layout.
  if (catContainer?.dataset.wired) {
    const catHL = initSlidingHighlight(catContainer);
    const subHL = initSlidingHighlight(subWrap);
    catHL?.moveTo(catContainer.querySelector(".filter-btn.active"), false);
    subHL?.moveTo(subWrap.querySelector(".subfilter-btn.active"), false);
    return;
  }
  if (catContainer) catContainer.dataset.wired = "1";

  const catBtns = catContainer ? [...catContainer.querySelectorAll(".filter-btn")] : [];
  let cat = "all", sub = "all";

  const catHL = initSlidingHighlight(catContainer);
  let subHL = null;

  function apply() {
    renderPortfolioGroups(grid, cards, cat, sub, empty);
  }

  function renderSubs() {
    const subs = PF_SUBCATS[cat] || ["All"];
    subWrap.innerHTML = subs.map((s, i) =>
      `<button class="subfilter-btn${i === 0 ? " active" : ""}" data-sub="${s === "All" ? "all" : s}">${s}</button>`
    ).join("");
    const subBtns = [...subWrap.querySelectorAll(".subfilter-btn")];
    const catCards = cards.filter((c) => cat === "all" || c.dataset.cat === cat);
    annotateCounts(subBtns, catCards, (c, val) => c.dataset.sub === val);

    subBtns.forEach((b) => {
      b.addEventListener("click", () => {
        if (b.classList.contains("active")) return;
        subBtns.forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        sub = b.dataset.sub;
        apply();
        subHL?.moveTo(b);
      });
      b.addEventListener("mouseenter", () => document.getElementById("cursor")?.classList.add("grow"));
      b.addEventListener("mouseleave", () => document.getElementById("cursor")?.classList.remove("grow"));
    });

    subHL = initSlidingHighlight(subWrap);
    subHL?.moveTo(subWrap.querySelector(".subfilter-btn.active"), false);
  }

  catBtns.forEach((b) => b.addEventListener("click", () => {
    if (b.classList.contains("active")) return;
    catBtns.forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    cat = b.dataset.cat;
    sub = "all";
    renderSubs();
    apply();
    catHL?.moveTo(b);
  }));

  annotateCounts(catBtns, cards, (c, val) => c.dataset.cat === val);
  renderSubs();
  apply();
  catHL?.moveTo(catContainer?.querySelector(".filter-btn.active"), false);
}

/* quick-view modal populated from each card's data-* attributes,
   reusing the .modal / .modal__box styles already defined in styles.css */
function initPortfolioModal() {
  const modal = document.getElementById("pfModal");
  if (!modal || modal.dataset.wired) return;
  modal.dataset.wired = "1";
  const els = {
    tag: document.getElementById("pfModalTag"),
    title: document.getElementById("pfModalTitle"),
    desc: document.getElementById("pfModalDesc"),
    shot: document.getElementById("pfModalShot"),
    stats: document.getElementById("pfModalStats")
  };

  const close = () => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  const open = (card) => {
    els.tag.textContent = card.dataset.catLabel || "";
    els.title.textContent = card.dataset.title || "";
    els.desc.textContent = card.dataset.desc || "";
    els.shot.setAttribute("data-c", card.querySelector(".pf-card__img")?.dataset.c || "1");
    const stats = (card.dataset.stats || "").split("|").filter(Boolean);
    els.stats.innerHTML = stats.map((s) => {
      const [b, label] = s.split(":");
      return `<div><b>${b}</b><span>${label}</span></div>`;
    }).join("");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  document.querySelectorAll(".pf-card").forEach((card) => {
    card.addEventListener("click", () => open(card));
  });
  modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", close));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
}

/* ----------------------------------------------------------
   CONTACT — form (intentionally not wired to a backend) + FAQ
---------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form || form.dataset.wired) return;
  form.dataset.wired = "1";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    showToast("This is a preview form — email us directly at hello@2genmedia.com");
  });
}

function initFaq() {
  document.querySelectorAll(".faq-item").forEach((item) => {
    if (item.dataset.wired) return;
    item.dataset.wired = "1";
    item.querySelector(".faq-item__q").addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach((o) => o.classList.remove("open"));
      if (!isOpen) item.classList.add("open");
    });
  });
}

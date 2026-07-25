let resizeTimeout;

window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);

    resizeTimeout = setTimeout(() => {
        ScrollTrigger.refresh();
    }, 300);
});








/* ============================================================
   2GEN MEDIA — GSAP interactions
============================================================ */
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // don't treat a mobile URL-bar show/hide as a real resize

/* ----------------------------------------------------------
   1. PRELOADER — counter + brand mask + curtain wipe
---------------------------------------------------------- */
function runPreloader() {
  const pre     = document.getElementById("preloader");
  const countEl = document.getElementById("preCount");
  const barEl   = document.getElementById("preBar");
  const counter = { v: 0 };

  // if the preloader markup isn't present, don't lock scrolling for nothing —
  // just start the hero and bail out safely.
  if (!pre) { startHero(); return; }

  const reveal = () => { pre.style.display = "none"; document.body.style.overflow = ""; };
  // failsafe: whatever happens with the timeline, never leave scrolling locked
  const failsafe = setTimeout(reveal, 6000);

  const tl = gsap.timeline({
    onComplete: () => { clearTimeout(failsafe); reveal(); }
  });

  document.body.style.overflow = "hidden";

  // count 0 -> 100 while the bar fills
  tl.to(counter, {
    v: 100, duration: 2.2, ease: "power2.inOut",
    onUpdate: () => {
      if (countEl) countEl.textContent = Math.round(counter.v);
      if (barEl) barEl.style.width = counter.v + "%";
    }
  });

  // brand words rise into view
  tl.to(".preloader__word", { y: "0%", duration: .9, stagger: .12, ease: "power4.out" }, "-=1.4");
  tl.to(".preloader__tag", { opacity: 1, duration: .6 }, "-=.6");

  // curtain panels wipe up to reveal the site
  tl.to(".preloader__inner, .preloader__bar", { opacity: 0, duration: .4 }, "+=.2");
  tl.to(".curtain i", {
    scaleY: 1, duration: .7, stagger: .08, ease: "power4.inOut"
  }, "-=.1");

  tl.add(() => startHero());
  return tl;
}

/* ----------------------------------------------------------
   2. HERO — lines rise, then zoom on scroll
---------------------------------------------------------- */
function startHero() {
  gsap.set(".hero__title .line > span", { y: "110%" });
  gsap.to(".hero__title .line > span", {
    y: "0%", duration: 1.1, stagger: .12, ease: "power4.out"
  });

  gsap.from(".hero__eyebrow, .hero__sub, .hero__actions", {
    y: 30, opacity: 0, duration: 1, stagger: .12, ease: "power3.out", delay: .3
  });
}

/* ----------------------------------------------------------
   3. MARQUEE — dual layer, opposite directions, scroll-velocity aware
---------------------------------------------------------- */
function initMarquee() {
  document.querySelectorAll(".marquee__row").forEach((row) => {
    const dir   = parseFloat(row.dataset.dir) || 1;
    const track = row.querySelector(".marquee__track");
    if (!track || !track.scrollWidth) return; // nothing to loop — skip safely
    if (track.dataset.marqueeInit) return;     // already looping — don't stack a second tween
    track.dataset.marqueeInit = "1";
    const half  = track.scrollWidth / 2;   // track content is duplicated

    // seamless loop across one half-width, wrapped with modifiers
    const wrap = gsap.utils.wrap(-half, 0);
    const x = gsap.to(track, {
      x: dir > 0 ? -half : half,
      duration: 20, ease: "none", repeat: -1,
      modifiers: { x: (v) => wrap(parseFloat(v)) + "px" }
    });

    // speed up (and briefly reverse feel) with scroll velocity
    ScrollTrigger.create({
      trigger: ".marquee", start: "top bottom", end: "bottom top",
      onUpdate: (self) => { x.timeScale(1 + Math.min(Math.abs(self.getVelocity()) / 600, 6)); }
    });
  });
}

/* ----------------------------------------------------------
   4. WORD-BY-WORD REVEAL (manifesto + contact)
---------------------------------------------------------- */
function initWordReveal() {
  document.querySelectorAll(".reveal-words").forEach((el) => {
    if (!el.dataset.wordsInit) {
      el.dataset.wordsInit = "1";
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map(w => `<span class="word">${w}</span>`).join(" ");
    }
    // re-attaching this is safe even after a rebuild — the old ScrollTrigger
    // (if any) was already killed, so this never stacks a duplicate.
    gsap.fromTo(el.querySelectorAll(".word"),
      { opacity: .18 },
      {
        opacity: 1, ease: "none", stagger: .4,
        scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 55%", scrub: true }
      });
  });
}

/* ----------------------------------------------------------
   5. SERVICES — pinned stacked cards (scale + fade as they stack)
---------------------------------------------------------- */
function initCards() {
  const cards = gsap.utils.toArray(".card");
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.to(card, {
      scale: .92, opacity: .35, 
      ease: "none",
      scrollTrigger: {
        trigger: card, start: "top 90px",
        endTrigger: cards[i + 1], end: "top 90px", scrub: true
      }
    });
  });

  // entrance for each card body
  cards.forEach((card) => {
    gsap.from(card.querySelectorAll(".card__flag, .card__title, .card__desc, .card__list"), {
      y: 40, opacity: 0, duration: .8, stagger: .08, ease: "power3.out",
      scrollTrigger: { trigger: card, start: "top 70%" }
    });
  });
}

/* ----------------------------------------------------------
   6. WORK — portfolio card reveal
---------------------------------------------------------- */
function initHorizontal() {
  const projects = gsap.utils.toArray(".proj");
  if (!projects.length) return;

  projects.forEach((proj) => {
    gsap.from(proj, {
      y: 40,
      opacity: 0,
      duration: .9,
      ease: "power3.out",
      scrollTrigger: {
        trigger: proj,
        start: "top 90%",
        toggleActions: "play none none reverse"
      }
    });
  });

  gsap.from(".work__intro, .work__sub", {
    y: 30,
    opacity: 0,
    duration: .9,
    ease: "power3.out",
    stagger: .1,
    scrollTrigger: { trigger: ".work", start: "top 90%" }
  });
}

/* ----------------------------------------------------------
   7. STATS — count up + chat bubbles pop in
---------------------------------------------------------- */
function initStats() {
  gsap.utils.toArray(".stat__num").forEach((el) => {
    const to     = +el.dataset.to;
    const suffix = el.dataset.suffix || "";
    const obj    = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.to(obj, {
        v: to, duration: 1.8, ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(obj.v) + suffix; }
      })
    });
  });

  gsap.from(".bubble", {
    y: 20, opacity: 0, scale: .8, duration: .5, stagger: .12, ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".chat", start: "top 80%" }
  });
  gsap.from(".portrait", {
    y: 50, opacity: 0, duration: 1, ease: "power3.out",
    scrollTrigger: { trigger: ".why__cards", start: "top 80%" }
  });
}

/* ----------------------------------------------------------
   8. GENERIC REVEALS + feature panel
---------------------------------------------------------- */
function initReveals() {
  gsap.utils.toArray(".section-tag, .section-title, .resources__sub").forEach((el) => {
    gsap.from(el, {
      y: 40, opacity: 0, duration: .9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  gsap.from(".res", {
    y: 60, opacity: 0, duration: .8, stagger: .1, ease: "power3.out",
    scrollTrigger: { trigger: ".resources__grid", start: "top 80%" }
  });

  gsap.from(".feature__content > *", {
    y: 50, opacity: 0, duration: .9, stagger: .1, ease: "power3.out",
    scrollTrigger: { trigger: ".feature", start: "top 70%" }
  });
  gsap.from(".feature__margin", {
    xPercent: -20, opacity: 0, duration: 1, ease: "power3.out",
    scrollTrigger: { trigger: ".feature", start: "top 75%" }
  });

  // footer name — split into letters, rise on scroll
  const fName = document.querySelector(".footer__name");
  if (fName) {
    if (!fName.dataset.splitInit) {
      fName.dataset.splitInit = "1";
      fName.innerHTML = fName.textContent.trim().split("").map(c =>
        c === " " ? "<span class='char'>&nbsp;</span>"
                  : `<span class='char'>${c}</span>`
      ).join("");
    }
    gsap.from(fName.querySelectorAll(".char"), {
      yPercent: 120, opacity: 0, duration: .8, stagger: .04, ease: "power4.out",
      scrollTrigger: { trigger: ".footer", start: "top 80%" }
    });
  }
}

/* ----------------------------------------------------------
   9. NAV show/hide on scroll direction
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

function initMobileNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  const toggle = nav.querySelector(".nav__toggle");
  const mobile = nav.querySelector(".nav__mobile");
  const links = nav.querySelectorAll(".nav__mobile-links a, .nav__mobile-cta");
  if (!toggle || !mobile) return;
  if (toggle.dataset.mobileNavInit) return;
  toggle.dataset.mobileNavInit = "1";

  const close = () => {
    mobile.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("nav--open");
    document.body.style.overflow = "";
  };

  const open = () => {
    mobile.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    nav.classList.add("nav--open");
    document.body.style.overflow = "hidden";
  };

  toggle.addEventListener("click", () => {
    mobile.getAttribute("aria-hidden") === "true" ? open() : close();
  });

  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target) && nav.classList.contains("nav--open")) {
      close();
    }
  });

  links.forEach((link) => {
    link.addEventListener("click", close);
  });
}

/* ----------------------------------------------------------
   10. CUSTOM CURSOR
---------------------------------------------------------- */
function initCursor() {
  if (matchMedia("(hover: none)").matches) return;
  const cur = document.getElementById("cursor");
  const dot = document.getElementById("cursorDot");
  if (!cur || !dot) return;
  if (cur.dataset.cursorInit) return; // already wired — don't stack duplicate listeners/tickers
  cur.dataset.cursorInit = "1";
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const cp  = { x: pos.x, y: pos.y };

  window.addEventListener("mousemove", (e) => { pos.x = e.clientX; pos.y = e.clientY; });
  gsap.ticker.add(() => {
    cp.x += (pos.x - cp.x) * .18; cp.y += (pos.y - cp.y) * .18;
    gsap.set(cur, { x: cp.x, y: cp.y });
    gsap.set(dot, { x: pos.x, y: pos.y });
  });

  document.querySelectorAll("a, button, [data-hover], .proj").forEach((el) => {
    el.addEventListener("mouseenter", () => cur.classList.add("grow"));
    el.addEventListener("mouseleave", () => cur.classList.remove("grow"));
  });
}

/* ----------------------------------------------------------
   11. WORK MODALS — click a project card to open
---------------------------------------------------------- */
function initModals() {
  let openEl = null;

  const close = () => {
    if (!openEl) return;
    openEl.classList.remove("open");
    openEl.setAttribute("aria-hidden", "true");
    const vid = openEl.querySelector("video");
    if (vid) vid.pause();
    openEl = null;
    document.body.style.overflow = "";
  };

  const open = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    openEl = modal;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  document.querySelectorAll(".proj[data-modal]").forEach((card) => {
    if (card.dataset.modalInit) return;
    card.dataset.modalInit = "1";
    card.addEventListener("click", () => open(card.dataset.modal));
  });
  document.querySelectorAll("[data-close]").forEach((el) => {
    if (el.dataset.closeInit) return;
    el.dataset.closeInit = "1";
    el.addEventListener("click", close);
  });
  if (!window.__modalsKeyInit) {
    window.__modalsKeyInit = true;
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }
}

/* ----------------------------------------------------------
   12. TRUSTED-BY — continuous logo slider
---------------------------------------------------------- */
function initTrusted() {
  const track = document.getElementById("trustedTrack");
  if (!track) return;
  if (track.dataset.trustedInit) return; // already looping — don't stack a second tween
  track.dataset.trustedInit = "1";
  const half = track.scrollWidth / 2;   // content is duplicated
  const wrap = gsap.utils.wrap(-half, 0);
  const anim = gsap.to(track, {
    x: -half, duration: 24, ease: "none", repeat: -1,
    modifiers: { x: (v) => wrap(parseFloat(v)) + "px" }
  });
  // subtle slow-down on hover
  track.addEventListener("mouseenter", () => gsap.to(anim, { timeScale: .25, duration: .4 }));
  track.addEventListener("mouseleave", () => gsap.to(anim, { timeScale: 1, duration: .4 }));
}

/* ----------------------------------------------------------
   BOOT
---------------------------------------------------------- */
/* ----------------------------------------------------------
   SAFE BOOT — isolate every init so one bad selector or DOM
   mismatch can't throw and cancel every animation after it
---------------------------------------------------------- */
function safeInit(fn, label) {
  try { fn(); }
  catch (err) { console.error(`[2Gen Media] ${label} failed — skipping it, rest of the page still runs.`, err); }
}

/* ----------------------------------------------------------
   RESIZE RECOVERY
   Lenis virtualizes scroll, so a big, instant resize (like
   "restore down" from a maximized window) can leave Lenis's
   cached scroll height and ScrollTrigger's pin/spacer math out
   of sync with each other — that's what reads as "GSAP crashed".
   Fix: on resize, resync Lenis then ask ScrollTrigger to
   refresh. If that itself fails for any reason, fully tear down
   every ScrollTrigger (restoring the original layout) and
   rebuild all the animations from scratch.
---------------------------------------------------------- */
function reloadAnimations() {
  try {
    ScrollTrigger.getAll().forEach((st) => st.kill(true)); // true = also remove pin-spacers
    if (window.__lenis) window.__lenis.resize();
    safeInit(initCursor, "initCursor");
    safeInit(initNav, "initNav");
    safeInit(initMarquee, "initMarquee");
    safeInit(initWordReveal, "initWordReveal");
    safeInit(initCards, "initCards");
    safeInit(initHorizontal, "initHorizontal");
    safeInit(initStats, "initStats");
    safeInit(initReveals, "initReveals");
    safeInit(initModals, "initModals");
    safeInit(initTrusted, "initTrusted");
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
    }, 200); // debounced so a drag-resize doesn't refresh dozens of times a second
  });
}

window.addEventListener("load", () => {
  safeInit(initCursor, "initCursor");
  safeInit(initNav, "initNav");
  safeInit(initMarquee, "initMarquee");
  safeInit(initWordReveal, "initWordReveal");
  safeInit(initCards, "initCards");
  safeInit(initHorizontal, "initHorizontal");
  safeInit(initStats, "initStats");
  safeInit(initReveals, "initReveals");
  safeInit(initModals, "initModals");
  safeInit(initTrusted, "initTrusted");
  safeInit(initMobileNav, "initMobileNav");
  safeInit(runPreloader, "runPreloader");
  safeInit(initResizeRecovery, "initResizeRecovery");
  safeInit(() => ScrollTrigger.refresh(), "ScrollTrigger.refresh");
});



window.addEventListener("resize", () => {
    lenis.resize();
    ScrollTrigger.refresh();
});

window.addEventListener("pageshow", () => {
    ScrollTrigger.refresh();
});
/* MyEventScape landing — motion layer (GSAP + ScrollTrigger + Lenis)
   Degrades gracefully: no GSAP / reduced motion → fully static page. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

  /* ---------- marquee: duplicate track for a seamless loop ---------- */
  var marquee = document.querySelector("[data-marquee]");
  if (marquee) {
    var track = marquee.querySelector(".marquee__track");
    if (track) {
      var clone = track.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a, [id]").forEach(function (n) {
        n.removeAttribute("id");
      });
      // merge clone children into the single animated track
      while (clone.firstChild) track.appendChild(clone.firstChild);
      if (!reduceMotion) marquee.classList.add("is-ready");
    }
  }

  /* ---------- mobile menu ---------- */
  var navToggle = document.getElementById("navToggle");
  var mobileMenu = document.getElementById("mobileMenu");
  var menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    if (navToggle) {
      navToggle.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (mobileMenu) {
      mobileMenu.classList.toggle("is-open", open);
      mobileMenu.setAttribute("aria-hidden", String(!open));
    }
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
  }

  if (navToggle) {
    navToggle.addEventListener("click", function () {
      setMenu(!menuOpen);
    });
  }
  if (mobileMenu) {
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
  }

  /* ---------- sticky nav ---------- */
  var nav = document.getElementById("nav");
  function onScrollPos(y) {
    if (nav) nav.classList.toggle("is-stuck", y > 24);
  }
  window.addEventListener(
    "scroll",
    function () {
      onScrollPos(window.scrollY || 0);
    },
    { passive: true }
  );
  onScrollPos(window.scrollY || 0);

  /* ---------- counters ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  function counterText(el, value) {
    el.textContent = String(value) + (el.getAttribute("data-suffix") || "");
  }
  function settleCounters() {
    counters.forEach(function (el) {
      counterText(el, parseInt(el.getAttribute("data-count"), 10) || 0);
    });
  }

  /* ---------- static fallback (no GSAP or reduced motion) ---------- */
  function applyStatic() {
    settleCounters();
    document.querySelectorAll(".flow-step").forEach(function (s) {
      s.classList.add("is-active");
    });
    var rail = document.getElementById("flowRailFill");
    if (rail) rail.style.height = "100%";
    var toTop = document.getElementById("toTop");
    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }
  }

  if (reduceMotion || !hasGsap) {
    applyStatic();
    return;
  }

  /* ============================================================
     full motion build
     ============================================================ */
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  var EASE = "power3.out";

  /* ---------- Lenis smooth scroll ---------- */
  var lenis = null;
  if (typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.12, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on("scroll", function (e) {
      onScrollPos(e.scroll || 0);
      ScrollTrigger.update();
    });
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToTarget(target, offset) {
    if (lenis) {
      lenis.scrollTo(target, { offset: offset || 0, duration: 1.1 });
    } else if (typeof target === "number") {
      window.scrollTo({ top: target, behavior: "smooth" });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (menuOpen) setMenu(false);
      scrollToTarget(target, -70);
    });
  });

  var toTop = document.getElementById("toTop");
  if (toTop) {
    toTop.addEventListener("click", function () {
      scrollToTarget(0, 0);
    });
  }

  /* ---------- hero intro ---------- */
  var deck = document.getElementById("deck");
  var heroBits = gsap.utils.toArray("[data-hero]");
  var chips = gsap.utils.toArray(".chip");
  var floats = gsap.utils.toArray(".float");

  gsap.set(heroBits, { opacity: 0, y: 34 });
  gsap.set(chips, { opacity: 0, scale: 0.6 });
  gsap.set(floats, { opacity: 0, scale: 0.85, y: 18 });
  if (deck) gsap.set(deck, { opacity: 0, y: 90, rotationX: 16 });

  var intro = gsap.timeline({ defaults: { ease: EASE } });
  intro
    .to(heroBits, { opacity: 1, y: 0, duration: 0.85, stagger: 0.09 }, 0.15)
    .to(chips, { opacity: 1, scale: 1, duration: 0.6, stagger: 0.055, ease: "back.out(1.7)" }, 0.55);
  if (deck) intro.to(deck, { opacity: 1, y: 0, duration: 1.1 }, 0.5);
  intro.to(floats, { opacity: 1, scale: 1, y: 0, duration: 0.7, stagger: 0.12 }, 1.0);

  /* ---------- hero scroll choreography ---------- */
  if (deck) {
    gsap.fromTo(
      deck,
      { rotationX: 16, scale: 0.975 },
      {
        rotationX: 0,
        scale: 1,
        ease: "none",
        immediateRender: false,
        scrollTrigger: {
          trigger: ".deck-zone",
          start: "top 88%",
          end: "top 30%",
          scrub: 0.6,
        },
      }
    );
  }

  floats.forEach(function (el) {
    var factor = parseFloat(el.getAttribute("data-parallax")) || 0.1;
    gsap.to(el, {
      y: factor * 240,
      ease: "none",
      scrollTrigger: {
        trigger: ".deck-zone",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
  });

  chips.forEach(function (el, i) {
    gsap.to(el, {
      y: -(36 + (i % 3) * 22),
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  });

  /* ---------- flow: pinned, scrubbed chapter timeline ---------- */
  var mm = gsap.matchMedia();
  mm.add("(min-width: 1025px)", function () {
    var steps = gsap.utils.toArray(".flow-step");
    var visuals = gsap.utils.toArray(".flow-card");
    var railFill = document.getElementById("flowRailFill");
    var flowBg = document.getElementById("flowBg");

    gsap.set(visuals, { autoAlpha: 0 });
    gsap.set(visuals[0], { autoAlpha: 1 });

    function activate(idx) {
      steps.forEach(function (s, i) {
        s.classList.toggle("is-active", i === idx);
      });
    }
    activate(0);

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: "#flowPin",
        start: "top top",
        end: "+=230%",
        pin: true,
        scrub: 0.7,
        anticipatePin: 1,
        onUpdate: function (self) {
          activate(Math.min(2, Math.floor(self.progress * 3)));
        },
      },
      defaults: { ease: "none" },
    });

    if (railFill) tl.fromTo(railFill, { height: "2%" }, { height: "100%", duration: 3 }, 0);
    if (flowBg) tl.fromTo(flowBg, { yPercent: -5.5 }, { yPercent: 5.5, duration: 3 }, 0);

    tl.to(visuals[0], { autoAlpha: 0, duration: 0.22 }, 0.95)
      .to(visuals[1], { autoAlpha: 1, duration: 0.22 }, 1.05)
      .to(visuals[1], { autoAlpha: 0, duration: 0.22 }, 1.95)
      .to(visuals[2], { autoAlpha: 1, duration: 0.22 }, 2.05);

    return function () {
      steps.forEach(function (s) {
        s.classList.add("is-active");
      });
    };
  });

  mm.add("(max-width: 1024px)", function () {
    var steps = gsap.utils.toArray(".flow-step");
    var railFill = document.getElementById("flowRailFill");
    steps.forEach(function (s) {
      s.classList.add("is-active");
    });
    if (railFill) {
      gsap.fromTo(
        railFill,
        { height: "0%" },
        {
          height: "100%",
          ease: "none",
          scrollTrigger: {
            trigger: ".flow__steps",
            start: "top 75%",
            end: "bottom 45%",
            scrub: true,
          },
        }
      );
    }
  });

  /* ---------- reveals (created after the pin — ordering law) ---------- */
  var reveals = gsap.utils.toArray("[data-reveal]");
  gsap.set(reveals, { opacity: 0, y: 30 });
  ScrollTrigger.batch(reveals, {
    start: "top 88%",
    once: true,
    onEnter: function (batch) {
      gsap.to(batch, { opacity: 1, y: 0, duration: 0.75, ease: EASE, stagger: 0.1 });
    },
  });

  /* ---------- counters ---------- */
  counters.forEach(function (el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    var state = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      once: true,
      onEnter: function () {
        gsap.to(state, {
          v: target,
          duration: 1.6,
          ease: "power2.out",
          onUpdate: function () {
            counterText(el, Math.round(state.v));
          },
        });
      },
    });
  });

  /* safety: if fonts/images shift layout late, refresh measurements */
  window.addEventListener("load", function () {
    ScrollTrigger.refresh();
  });
})();

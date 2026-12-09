/* STEVE portfolio — shared page behaviour (home + project pages)
   Vanilla JS, no dependencies. Every block checks for its own elements,
   so the same file runs safely on every page.

   0. Media protection
   1. Reveal on scroll        5. Motion — 3D video wheel
   2. Header + scrollspy      6. Campaign sliders
   3. Mobile nav              7. Visit counter
   4. Lightbox                                                    */
(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;

  /* Runs fn at most once per animation frame. */
  const rafThrottle = (fn) => {
    let queued = false;
    return (...args) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fn(...args); });
    };
  };

  /* ---------- 0. Media protection ----------
     Makes casual saving harder: no right-click "Save image/video as…", no
     dragging media to the desktop, no download / picture-in-picture buttons
     on videos, no Ctrl/Cmd+S page save. NOTE: anything a browser can show can
     still be captured (screenshots, screen recording, dev tools) — this is a
     deterrent, not DRM. Watermark work you must not lose. */
  const MEDIA = "img, video, canvas, picture, .sf-photo, .proj-media, .camp-media, .vc-frame";
  const protectVideo = (v) => {
    v.setAttribute("controlsList", "nodownload noplaybackrate noremoteplayback");
    v.disablePictureInPicture = true;
    v.disableRemotePlayback = true;
  };
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest && e.target.closest(MEDIA)) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest && e.target.closest(MEDIA)) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) e.preventDefault();
  });
  document.querySelectorAll("video").forEach(protectVideo);
  document.querySelectorAll("img").forEach((img) => { img.draggable = false; });

  /* ---------- 1. Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  const revealNow = (el) => el.classList.add("in");

  if (reducedMotion || !hasIO) {
    revealEls.forEach(revealNow);
  } else {
    // Elements entering together get a small stagger. The delay is removed once
    // the entrance finishes, so it never slows down later hover transitions.
    let batchIndex = 0;
    let batchTimer = 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        el.style.transitionDelay = `${Math.min(batchIndex++, 4) * 80}ms`;
        revealNow(el);
        el.addEventListener("transitionend", () => { el.style.transitionDelay = ""; }, { once: true });
      });
      clearTimeout(batchTimer);
      batchTimer = setTimeout(() => { batchIndex = 0; }, 120);
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));

    // Safety net: a tab opened in the background may never fire IO callbacks.
    setTimeout(() => {
      if (document.querySelector(".reveal.in")) return;
      const all = () => revealEls.forEach(revealNow);
      if (document.visibilityState === "visible") all();
      else document.addEventListener("visibilitychange", all, { once: true });
    }, 2500);
  }

  /* ---------- 1b. Education panel — path draw, pin drop, idle sway (CSS does the motion) ---------- */
  const journey = document.getElementById("journey");
  if (journey) {
    const play = () => {
      journey.classList.add("is-in");
      // once the last card has landed, drop the stagger delays and start the idle motion
      setTimeout(() => journey.classList.add("is-done"), reducedMotion ? 0 : 2400);
    };
    if (reducedMotion || !hasIO) play();
    else {
      const jio = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        jio.disconnect();
        play();
      }, { threshold: 0.3 });
      jio.observe(journey);
    }
  }

  /* ---------- 1c. Text & element motion ----------
     - headings rise in word by word (masked), on load for the hero, on scroll elsewhere
     - groups of cards / chips / links enter one after another
     - hero numbers count up
     - project cards tilt toward the cursor with a soft glare; main buttons lean toward it
     - thin scroll-progress line under the header                                     */
  const SPLIT_SEL = ".hero-title, .section-head h2:not(.sr-only), .kicker-lg, .contact-inner .display, " +
    ".quote-wrap blockquote p:not(.q-mark), .ft-mark, .camp-title";
  const STAGGER_SEL = ".glass-grid, .proj-grid, .tiles, .about-lists ul, .socials, .ft-cols, .vibe-chips, .vibe-links";
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const splitWords = (el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const mask = document.createElement("span");
            mask.className = "w";
            const word = document.createElement("span");
            word.textContent = part;
            word.style.setProperty("--i", i++);
            mask.appendChild(word);
            frag.appendChild(mask);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR" && n.tagName !== "SUP") {
          walk(n);
        }
      });
    };
    walk(el);
    el.classList.add("split");
  };

  // one observer that adds .in once to anything registered with it
  const onceIn = hasIO ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      onceIn.unobserve(e.target);
      e.target.classList.add("in");
      e.target.dispatchEvent(new CustomEvent("entered"));
    });
  }, { threshold: 0.25, rootMargin: "0px 0px -5% 0px" }) : null;
  const watch = (el) => (onceIn ? onceIn.observe(el) : el.classList.add("in"));

  if (!reducedMotion) {
    document.querySelectorAll(SPLIT_SEL).forEach((el) => {
      splitWords(el);
      if (el.closest(".hero")) requestAnimationFrame(() => setTimeout(() => el.classList.add("in"), 120));
      else watch(el);
    });

    document.querySelectorAll(STAGGER_SEL).forEach((group) => {
      const kids = [...group.children];
      kids.forEach((k, i) => k.style.setProperty("--i", i));
      group.classList.add("stagger");
      group.classList.remove("reveal"); // the stagger replaces the plain fade
      group.addEventListener("entered", () => {
        setTimeout(() => group.classList.add("settled"), kids.length * 80 + 900);
      }, { once: true });
      watch(group);
    });

    /* hero numbers count up: "40+" → 0…40 then the "+" */
    document.querySelectorAll(".hero-stats strong").forEach((el, n) => {
      const m = el.textContent.trim().match(/^(\d+)(.*)$/);
      if (!m) return;
      const target = Number(m[1]), suffix = m[2];
      el.textContent = `0${suffix}`;
      const start = performance.now() + 500 + n * 120;
      const DUR = 1300;
      const step = (t) => {
        const p = Math.min(1, Math.max(0, (t - start) / DUR));
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    if (finePointer) {
      /* project cards: 3D tilt toward the cursor + moving glare */
      document.querySelectorAll(".proj-card").forEach((card) => {
        const move = rafThrottle((e) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
          card.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
          card.style.setProperty("--mx", `${x * 100}%`);
          card.style.setProperty("--my", `${y * 100}%`);
        });
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", () => {
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      });

      /* main buttons lean toward the cursor (magnetic) */
      document.querySelectorAll(".btn-primary, .btn-secondary, .cta-pill").forEach((btn) => {
        const move = rafThrottle((e) => {
          const r = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          btn.style.translate = `${dx * 0.14}px ${dy * 0.22}px`;
        });
        btn.addEventListener("pointermove", move);
        btn.addEventListener("pointerleave", () => { btn.style.translate = ""; });
      });
    }
  }

  /* scroll progress line */
  {
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    const update = rafThrottle(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- 2. Header stuck state + nav scrollspy ---------- */
  const header = document.querySelector(".header");
  if (header) {
    const update = rafThrottle(() => header.classList.toggle("is-stuck", window.scrollY > 24));
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  const navLinks = [...document.querySelectorAll(".nav a")];
  const spySections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (spySections.length && hasIO) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const href = `#${entry.target.id}`;
        navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === href));
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    spySections.forEach((s) => spy.observe(s));
  }

  /* ---------- 3. Mobile nav ---------- */
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("primaryNav");
  if (navToggle && navMenu) {
    const setNav = (open) => {
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      navMenu.classList.toggle("is-open", open);
    };
    navToggle.addEventListener("click", () => setNav(navToggle.getAttribute("aria-expanded") !== "true"));
    navMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setNav(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navMenu.classList.contains("is-open")) {
        setNav(false);
        navToggle.focus();
      }
    });
    window.matchMedia("(min-width: 761px)").addEventListener("change", (e) => { if (e.matches) setNav(false); });
  }

  /* ---------- 4. Lightbox ---------- */
  const lb = document.getElementById("lightbox");
  if (lb) {
    const lbImg = document.getElementById("lbImg");
    const lbTitle = document.getElementById("lbTitle");
    const lbCat = document.getElementById("lbCat");
    const lbDesc = document.getElementById("lbDesc");
    const lbClose = document.getElementById("lbClose");
    const lbBackdrop = document.getElementById("lbBackdrop");
    let lastFocus = null;

    const open = (d) => {
      lastFocus = document.activeElement;
      // hide the previous image until the new one has decoded — no flash of old content
      lbImg.classList.remove("is-loaded");
      lbImg.onload = () => lbImg.classList.add("is-loaded");
      lbImg.src = d.img;
      if (lbImg.complete) lbImg.classList.add("is-loaded");
      lbImg.alt = d.title || "";
      lbTitle.textContent = d.title || "";
      lbCat.textContent = d.cat || "";
      lbDesc.textContent = d.desc || "";
      lb.setAttribute("open", "");
      document.documentElement.classList.add("lb-lock");
      requestAnimationFrame(() => {
        lb.classList.add("open");
        if (lbBackdrop) lbBackdrop.classList.add("open");
        lbClose && lbClose.focus({ preventScroll: true });
      });
    };
    const close = () => {
      if (!lb.classList.contains("open")) return;
      lb.classList.remove("open");
      if (lbBackdrop) lbBackdrop.classList.remove("open");
      document.documentElement.classList.remove("lb-lock");
      setTimeout(() => { if (!lb.classList.contains("open")) lb.removeAttribute("open"); }, 320);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };

    window.openWorkLightboxData = open; // used by selected-gallery.js
    if (lbClose) lbClose.addEventListener("click", close);
    if (lbBackdrop) lbBackdrop.addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  /* ---------- 4b. App screen galleries (project pages): click to enlarge, ←/→ to browse ---------- */
  const sgShots = [...document.querySelectorAll(".sg-shot")];
  if (sgShots.length) {
    const box = document.createElement("div");
    box.className = "sg-lb";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Screen preview");
    box.innerHTML = '<button class="sg-x" type="button" aria-label="Close">\u00d7</button>' +
      '<button class="sg-prev" type="button" aria-label="Previous screen">\u2039</button>' +
      '<button class="sg-next" type="button" aria-label="Next screen">\u203a</button>' +
      '<figure><img alt=""><figcaption><b></b><span></span></figcaption></figure>';
    document.body.appendChild(box);
    const img = box.querySelector("img"), capB = box.querySelector("b"), capS = box.querySelector("figcaption span");
    let at = 0, back = null;
    const show = (i) => {
      at = (i + sgShots.length) % sgShots.length;
      const b = sgShots[at], cap = b.closest("figure").querySelector("figcaption");
      img.src = b.dataset.full;
      img.alt = b.querySelector("img").alt;
      capB.textContent = cap.querySelector("b").textContent;
      capS.textContent = cap.querySelector("span").textContent;
    };
    const close = () => {
      box.classList.remove("open");
      document.documentElement.classList.remove("lb-lock");
      back && back.focus({ preventScroll: true });
    };
    sgShots.forEach((b, i) => b.addEventListener("click", () => {
      back = b; show(i);
      box.classList.add("open");
      document.documentElement.classList.add("lb-lock");
      box.querySelector(".sg-x").focus({ preventScroll: true });
    }));
    box.querySelector(".sg-x").addEventListener("click", close);
    box.querySelector(".sg-prev").addEventListener("click", () => show(at - 1));
    box.querySelector(".sg-next").addEventListener("click", () => show(at + 1));
    box.addEventListener("click", (e) => { if (e.target === box) close(); });
    document.addEventListener("keydown", (e) => {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(at - 1);
      else if (e.key === "ArrowRight") show(at + 1);
    });
    // Phones: swipe left / right to browse
    let sx = null, sy = 0;
    box.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    box.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------- 5. Motion — 3D video wheel (SaaS-style showcase) ----------
     Drag / arrow keys / control bar to browse, click a side card to bring it forward and play,
     click the front card to play or pause. Auto-advances every few seconds (with a progress
     fill on the active step) while it is on screen, not hovered, not dragged and nothing plays. */
  const cgStage = document.getElementById("cgStage");
  const cgRing = document.getElementById("cgRing");
  if (cgStage && cgRing) {
    const VIDEOS = [
      { v: "assets/videos/reel-11.mp4", p: "assets/videos/reel-11-poster.jpg" },
      ...Array.from({ length: 13 }, (_, i) => {
        const n = String(i + 1).padStart(2, "0");
        return { v: `assets/videos/video-${n}.mp4`, p: `assets/videos/video-${n}-poster.jpg` };
      }),
    ];
    const cgCount = document.getElementById("cgCount");
    const cgTrack = document.getElementById("cgTrack");
    const N = VIDEOS.length;
    const STEP = 360 / N;
    const AUTO_MS = 4200;   // time on each reel before auto-advancing
    const RESUME_MS = 2500; // quiet time after an interaction before auto-advance resumes
    const TILT = -4;        // look down on the wheel a little
    const pad = (n) => String(n).padStart(2, "0");

    let rot = 0, current = 0, R = 0, progress = 0;
    let dragX = null, dragStartRot = 0, dragMoved = false, downSlide = null;
    let hovering = false, inView = false, lastAct = Date.now();
    let rafId = 0, lastT = 0;

    const norm = (i) => ((i % N) + N) % N;
    const shortestTo = (a) => rot + ((((a - rot) % 360) + 540) % 360) - 180;
    const measure = () => {
      const w = parseFloat(getComputedStyle(cgRing).getPropertyValue("--cg-w")) || 236;
      R = Math.round(w / 2 / Math.tan(Math.PI / N)) + 24;
    };

    // build slides (activation is handled on pointerup — pointer capture swallows clicks)
    const slides = VIDEOS.map((vid, i) => {
      const el = document.createElement("article");
      el.className = "cg-slide";
      el.dataset.i = i;
      el.tabIndex = 0;
      el.setAttribute("aria-label", `Play reel ${i + 1} of ${N}`);
      el.innerHTML =
        `<img class="vc-poster" src="${vid.p}" alt="" loading="lazy" decoding="async">` +
        `<span class="vc-tag" aria-hidden="true">${pad(i + 1)}</span>` +
        '<span class="vc-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Play reel</span>' +
        '<div class="vc-frame"></div>';
      el.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        activate(i);
      });
      cgRing.appendChild(el);
      return el;
    });

    // step dots in the control bar
    const segs = VIDEOS.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cg-seg";
      b.setAttribute("aria-label", `Reel ${i + 1}`);
      b.addEventListener("click", () => { lastAct = Date.now(); select(i, false); });
      cgTrack?.appendChild(b);
      return b;
    });

    const placeSlides = () => {
      slides.forEach((el, i) => { el.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`; });
    };
    let lastShown = -1;
    const apply = () => {
      cgRing.style.transform = `translateZ(${-R}px) rotateX(${TILT}deg) rotateY(${rot}deg)`;
      if (current === lastShown) return;
      slides.forEach((el, i) => {
        const d = Math.min(norm(i - current), norm(current - i)); // steps away from the front
        el.style.setProperty("--d", d);
        el.classList.toggle("is-active", d === 0);
      });
      segs.forEach((s, i) => {
        s.classList.toggle("is-active", i === current);
        if (i === current) s.setAttribute("aria-current", "true"); else s.removeAttribute("aria-current");
      });
      if (cgCount) cgCount.innerHTML = `<b>${pad(current + 1)}</b> / ${pad(N)}`;
      lastShown = current;
      progress = 0;
      segs[current]?.style.setProperty("--p", reducedMotion ? 1 : 0);
    };
    const setAnimated = (on) => cgRing.classList.toggle("no-anim", !on);

    /* video playback */
    const liveVideos = new Set();
    const pauseAll = () => liveVideos.forEach((v) => v.pause());
    const anyPlaying = () => [...liveVideos].some((v) => !v.paused);

    const playSlide = (slide) => {
      pauseAll();
      const frame = slide.querySelector(".vc-frame");
      let v = frame.querySelector("video");
      if (!v) {
        v = document.createElement("video");
        v.src = VIDEOS[Number(slide.dataset.i)].v;
        v.controls = true;
        v.playsInline = true;
        v.preload = "metadata";
        protectVideo(v);
        frame.appendChild(v);
        liveVideos.add(v);
        // listeners are attached once, when the video element is created
        v.addEventListener("play", () => slide.classList.add("is-playing"));
        v.addEventListener("pause", () => { slide.classList.remove("is-playing"); lastAct = Date.now(); });
        v.addEventListener("ended", () => slide.classList.remove("is-playing"));
      }
      v.play().catch(() => {});
    };
    const togglePlay = (slide) => {
      const v = slide.querySelector(".vc-frame video");
      if (!v || v.paused) playSlide(slide); else v.pause();
    };

    function select(i, autoplay) {
      pauseAll();
      setAnimated(true);
      current = norm(i);
      rot = shortestTo(-current * STEP);
      apply();
      if (autoplay) setTimeout(() => playSlide(slides[current]), 650);
    }
    const activate = (i) => { lastAct = Date.now(); norm(i) === current ? togglePlay(slides[current]) : select(i, true); };
    const settle = () => {
      current = norm(Math.round(-rot / STEP));
      setAnimated(true);
      rot = shortestTo(-current * STEP);
      apply();
    };

    /* auto-advance — only runs while the wheel is on screen */
    const tick = (t) => {
      rafId = 0;
      const dt = lastT ? Math.min(t - lastT, 50) : 16;
      lastT = t;
      const auto = !reducedMotion && !hovering && dragX === null && !document.hidden &&
        Date.now() - lastAct > RESUME_MS && !anyPlaying();
      if (auto) {
        progress += dt / AUTO_MS;
        if (progress >= 1) select(current + 1, false);
        else segs[current]?.style.setProperty("--p", progress.toFixed(3));
      }
      if (inView) rafId = requestAnimationFrame(tick);
    };
    const startLoop = () => { if (!rafId && inView) { lastT = 0; rafId = requestAnimationFrame(tick); } };

    if (hasIO) {
      new IntersectionObserver(([e]) => {
        inView = e.isIntersecting;
        if (inView) startLoop();
        else { pauseAll(); if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
      }, { threshold: 0.35 }).observe(cgStage);
    }

    /* drag to spin */
    cgStage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      downSlide = e.target.closest(".cg-slide");
      dragX = e.clientX; dragStartRot = rot; dragMoved = false;
      setAnimated(false);
      try { cgStage.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
      lastAct = Date.now();
    });
    cgStage.addEventListener("pointermove", (e) => {
      if (dragX === null) return;
      const dx = e.clientX - dragX;
      if (Math.abs(dx) > 5) dragMoved = true;
      rot = dragStartRot + dx * 0.22;
      current = norm(Math.round(-rot / STEP));
      apply();
    });
    const endDrag = () => {
      if (dragX === null) return;
      dragX = null;
      lastAct = Date.now();
      const target = downSlide;
      downSlide = null;
      if (!dragMoved && target) { activate(Number(target.dataset.i)); return; }
      settle();
    };
    cgStage.addEventListener("pointerup", endDrag);
    cgStage.addEventListener("pointercancel", endDrag);
    cgStage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovering = true; });
    cgStage.addEventListener("pointerleave", () => { hovering = false; lastAct = Date.now(); });

    const go = (dir) => { lastAct = Date.now(); select(current + dir, false); };
    document.getElementById("cgPrev")?.addEventListener("click", () => go(-1));
    document.getElementById("cgNext")?.addEventListener("click", () => go(1));
    cgStage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); slides[current].focus({ preventScroll: true }); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); slides[current].focus({ preventScroll: true }); }
    });

    // resize: re-measure without animating, so the wheel does not swing around
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { setAnimated(false); measure(); placeSlides(); apply(); }, 120);
    });

    setAnimated(false);
    measure();
    placeSlides();
    apply();
    if (!hasIO) { inView = true; startLoop(); }
  }

  /* ---------- 6. Campaign sliders (drag-to-scroll + arrows) ---------- */
  document.querySelectorAll(".camp-slider").forEach((slider) => {
    const row = slider.querySelector(".camp-row");
    if (!row) return;
    row.querySelectorAll("img").forEach((img) => { img.draggable = false; });

    let down = false, startX = 0, startL = 0, moved = false;
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return; // touch scrolls natively
      down = true; moved = false; startX = e.clientX; startL = row.scrollLeft;
      row.classList.add("dragging");
      try { row.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
    });
    row.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 3) moved = true;
      row.scrollLeft = startL - dx;
    });
    const end = () => { down = false; row.classList.remove("dragging"); };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    row.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);

    const prev = slider.querySelector(".camp-prev");
    const next = slider.querySelector(".camp-next");
    const step = () => Math.max(row.clientWidth * 0.7, 260);
    prev?.addEventListener("click", () => row.scrollBy({ left: -step(), behavior: reducedMotion ? "auto" : "smooth" }));
    next?.addEventListener("click", () => row.scrollBy({ left: step(), behavior: reducedMotion ? "auto" : "smooth" }));
    const edges = rafThrottle(() => {
      if (prev) prev.hidden = row.scrollLeft <= 4;
      if (next) next.hidden = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4;
    });
    row.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", edges);
    window.addEventListener("load", edges);
    edges();
  });

  /* ---------- 7. Total visits counter (Abacus free API; +1 per browser session) ---------- */
  const visitPill = document.getElementById("visitCount");
  if (visitPill) {
    const VISITS_BASE = 745; // seeded start: displayed total = base + live API count
    const counted = sessionStorage.getItem("vc-session") === "1";
    sessionStorage.setItem("vc-session", "1");
    fetch(`https://abacus.jasoncameron.dev/${counted ? "get" : "hit"}/steve-portfolio/site-visits-v2`)
      .then((r) => r.json())
      .then((d) => {
        const v = Number(d.value);
        visitPill.querySelector("b").textContent = (VISITS_BASE + (Number.isFinite(v) ? v : 0)).toLocaleString();
        visitPill.hidden = false;
        requestAnimationFrame(() => visitPill.classList.add("in"));
      })
      .catch(() => {}); // offline or API down → pill stays hidden
  }
})();

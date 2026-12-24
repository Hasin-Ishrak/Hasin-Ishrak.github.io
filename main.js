/* ==========================================================================
   Hasin Ishrak — Portfolio interactions
   Plain JavaScript, no build step (works as-is on GitHub Pages).
   ========================================================================== */
(() => {
  "use strict";
  window.__hiReady = true;

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const CV_URL = "assets/Hasin_Ishrak_CV.pdf";
  const EMAIL = "ishrakhasin758@gmail.com";

  const debounce = (fn, ms) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  };

  /* ---------- Preloader (first visit per session) ---------- */
  const preloader = $(".preloader");
  if (preloader && root.classList.contains("first-visit")) {
    const started = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const wait = Math.max(0, 850 - (performance.now() - started));
      setTimeout(() => {
        preloader.classList.add("done");
        root.classList.remove("preloading");
        try {
          sessionStorage.setItem("hi-visited", "1");
        } catch (e) {
          /* storage unavailable */
        }
      }, wait);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish);
    setTimeout(finish, 2200); // never block longer than this
  } else {
    root.classList.remove("preloading");
  }

  /* ---------- Theme toggle (circular reveal where supported) ---------- */
  const themeBtn = $("#themeToggle");
  const applyTheme = (light) => {
    root.classList.toggle("light", light);
    try {
      localStorage.setItem("theme", light ? "light" : "dark");
    } catch (e) {
      /* storage unavailable */
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f9f7fc" : "#030a24");
    if (themeBtn) themeBtn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
  };
  if (themeBtn) {
    applyTheme(root.classList.contains("light"));
    themeBtn.addEventListener("click", () => {
      const next = !root.classList.contains("light");
      if (!document.startViewTransition || reduceMotion) {
        applyTheme(next);
        return;
      }
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const transition = document.startViewTransition(() => applyTheme(next));
      transition.ready
        .then(() => {
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
          );
        })
        .catch(() => {});
    });
  }

  /* ---------- Navigation ---------- */
  const header = $(".site-header");
  const page = document.body.dataset.page;
  $$(".nav-links a").forEach((a) => {
    if (a.dataset.page === page) {
      a.classList.add("active");
      a.setAttribute("aria-current", "page");
    }
  });
  const menuBtn = $(".menu-toggle");
  const closeMenu = () => {
    if (!header) return;
    header.classList.remove("nav-open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  };
  if (menuBtn && header) {
    menuBtn.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-links a").forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("click", (e) => {
      if (header.classList.contains("nav-open") && !header.contains(e.target)) closeMenu();
    });
  }

  /* ---------- Scroll-driven bits: header, progress, back-to-top, timeline ---------- */
  const progressBar = $(".scroll-progress");
  const toTop = $(".to-top");
  const ringBar = toTop ? $(".ring-bar", toTop) : null;
  const RING = 144.5; // 2 * PI * 23
  const timeline = $(".timeline");
  const timelineFill = timeline ? $(".timeline-fill", timeline) : null;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, y / max) : 0;
    if (header) header.classList.toggle("scrolled", y > 20);
    if (progressBar) progressBar.style.transform = `scaleX(${p})`;
    if (toTop) {
      toTop.classList.toggle("show", y > 600);
      if (ringBar) ringBar.style.strokeDashoffset = String(RING * (1 - p));
    }
    if (timeline && timelineFill) {
      const r = timeline.getBoundingClientRect();
      const start = window.innerHeight * 0.7;
      const tp = Math.min(1, Math.max(0, (start - r.top) / r.height));
      timelineFill.style.transform = `translateX(-50%) scaleY(${tp})`;
    }
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", debounce(onScroll, 150));
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
  }

  /* ---------- Split text into animated characters ---------- */
  $$("[data-split]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = text.trim();
    el.appendChild(sr);
    Array.from(text.trim()).forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = "char";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", i);
      s.textContent = ch === " " ? "\u00A0" : ch;
      el.appendChild(s);
    });
  });

  /* ---------- Stagger helpers ---------- */
  $$("[data-stagger]").forEach((group) => {
    const step = parseFloat(group.dataset.stagger) || 0.08;
    Array.from(group.children).forEach((child, i) => {
      if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
      child.style.setProperty("--d", `${(i * step).toFixed(2)}s`);
    });
  });
  $$(".chip-list").forEach((list) => {
    Array.from(list.children).forEach((chip, i) => chip.style.setProperty("--i", i));
  });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Animated counters ---------- */
  const counters = $$("[data-count]");
  const formatCount = (el, value) => {
    const dec = parseInt(el.dataset.decimals || "0", 10);
    el.textContent = value.toFixed(dec) + (el.dataset.suffix || "");
  };
  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    if (reduceMotion) {
      formatCount(el, target);
      return;
    }
    const duration = 1900;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 4);
      formatCount(el, target * eased);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window && !reduceMotion) {
    counters.forEach((el) => formatCount(el, 0));
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          cio.unobserve(entry.target);
          runCounter(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => cio.observe(el));
  }

  /* ---------- Typed roles (hero) ---------- */
  const typedEl = $("#typed");
  if (typedEl) {
    const roles = [
      "Frontend-focused Full-Stack Engineer",
      "Next.js & React Developer",
      "Flutter App Developer",
      "Competitive Programmer",
      "Problem Solver",
    ];
    if (window.Typed && !reduceMotion) {
      // eslint-disable-next-line no-new
      new window.Typed("#typed", {
        strings: roles,
        typeSpeed: 50,
        backSpeed: 28,
        backDelay: 1600,
        startDelay: root.classList.contains("first-visit") ? 1900 : 1100,
        loop: true,
        smartBackspace: true,
        cursorChar: "|",
      });
    } else {
      typedEl.textContent = roles[0];
    }
  }

  /* ---------- Infinite marquee (duplicate content for a seamless loop) ---------- */
  $$(".marquee-track").forEach((track) => {
    Array.from(track.children).forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  });

  /* ---------- Particle constellation (hero) ---------- */
  const canvas = $("#particles");
  if (canvas && canvas.getContext && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    const host = canvas.parentElement;
    const LINK = 130;
    let w = 0;
    let h = 0;
    let pts = [];
    let raf = 0;
    let visible = true;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(85, (w * h) / 15000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const rgb = root.classList.contains("light") ? "108,74,182" : "195,147,239";
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const mx = p.x - mouse.x;
        const my = p.y - mouse.y;
        const md = Math.hypot(mx, my);
        if (md > 0 && md < 120) {
          p.x += (mx / md) * 0.9;
          p.y += (my / md) * 0.9;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb},0.75)`;
        ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            ctx.strokeStyle = `rgba(${rgb},${((1 - Math.sqrt(d2) / LINK) * 0.22).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(draw);
    };

    resize();
    start();
    window.addEventListener("resize", debounce(resize, 200));
    host.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    host.addEventListener("pointerleave", () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        start();
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", start);
  }

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer && !reduceMotion) {
    // Soft glow that follows the cursor
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    let gx = window.innerWidth / 2;
    let gy = window.innerHeight / 2;
    let tx = gx;
    let ty = gy;
    let glowRaf = 0;
    const follow = () => {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
      glowRaf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        document.body.classList.add("has-pointer");
        if (!glowRaf) glowRaf = requestAnimationFrame(follow);
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => document.body.classList.remove("has-pointer"));

    // 3D tilt
    $$("[data-tilt]").forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 8;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1100px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });

    // Magnetic buttons
    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${(x * 0.22).toFixed(1)}px, ${(y * 0.32).toFixed(1)}px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });
  }

  // Spotlight position (works with touch too, harmless)
  $$(".spotlight").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Decorative QR codes in mockups ---------- */
  $$("[data-qr]").forEach((el) => {
    const n = 21;
    let seed = parseInt(el.dataset.qr, 10) || 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    let rects = "";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!inFinder(x, y) && rnd() > 0.52) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
    }
    const finder = (x, y) =>
      `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1"/>` +
      `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".5"/>`;
    el.innerHTML =
      `<svg viewBox="0 0 ${n} ${n}" fill="currentColor" aria-hidden="true">` +
      finder(0, 0) +
      finder(n - 7, 0) +
      finder(0, n - 7) +
      rects +
      `</svg>`;
  });

  /* ---------- Project filters ---------- */
  const filterBtns = $$(".filter-btn");
  const projects = $$(".project");
  const relayout = () => {
    let i = 0;
    projects.forEach((p) => {
      if (!p.classList.contains("filtered-out")) {
        p.classList.toggle("flip", i % 2 === 1);
        i++;
      }
    });
  };
  if (filterBtns.length && projects.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.dataset.filter;
        filterBtns.forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        projects.forEach((p) => {
          const show = f === "all" || (p.dataset.category || "").split(" ").includes(f);
          if (show) {
            p.hidden = false;
            requestAnimationFrame(() => p.classList.remove("filtered-out"));
          } else {
            p.classList.add("filtered-out");
            setTimeout(() => {
              if (p.classList.contains("filtered-out")) p.hidden = true;
            }, 360);
          }
        });
        relayout();
      });
    });
  }

  /* ---------- Toast ---------- */
  let toastEl = null;
  let toastTimer = 0;
  const toast = (msg, icon = "fa-circle-check") => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = `<i class="fa-solid ${icon}"></i><span></span>`;
    toastEl.querySelector("span").textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  };

  /* ---------- Copy to clipboard ---------- */
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        toast("Email copied to clipboard");
      } catch (e) {
        toast(text, "fa-envelope");
      }
      btn.classList.add("copied");
      setTimeout(() => btn.classList.remove("copied"), 1600);
    });
  });

  /* ---------- Contact form → composes an email ---------- */
  const form = $("#contactForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const from = String(data.get("email") || "").trim();
      const subject = String(data.get("subject") || "").trim() || `Hello from ${name}`;
      const body = `${String(data.get("message") || "").trim()}\n\n— ${name} (${from})`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast("Opening your email app…", "fa-paper-plane");
    });
  }

  /* ---------- CV preview modal ---------- */
  let modal = null;
  let lastFocus = null;
  const canInlinePdf = navigator.pdfViewerEnabled !== false && !window.matchMedia("(max-width: 680px)").matches;

  const buildModal = () => {
    modal = document.createElement("div");
    modal.className = "modal" + (canInlinePdf ? "" : " no-inline");
    modal.id = "cvModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Hasin Ishrak — CV preview");
    modal.innerHTML = `
      <div class="modal-backdrop" data-close></div>
      <div class="modal-dialog">
        <div class="modal-head">
          <div class="modal-title">
            <i class="fa-regular fa-file-lines"></i>
            <div><b>Hasin Ishrak — CV</b><small>Software Engineering · SUST</small></div>
          </div>
          <div class="modal-actions">
            <a class="btn btn-sm btn-outline" href="${CV_URL}" target="_blank" rel="noopener">
              <i class="fa-solid fa-arrow-up-right-from-square"></i><span>Open</span>
            </a>
            <a class="btn btn-sm btn-primary" href="${CV_URL}" download="Hasin_Ishrak_CV.pdf">
              <i class="fa-solid fa-download"></i><span>Download</span>
            </a>
            <button class="icon-btn" type="button" data-close aria-label="Close CV preview">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div class="modal-body">
          <iframe title="Hasin Ishrak CV (PDF)"></iframe>
          <div class="modal-fallback">
            <i class="fa-regular fa-file-pdf big"></i>
            <p>Your browser can't show PDFs inside the page. Open or download the CV instead.</p>
            <div class="cta-actions">
              <a class="btn btn-primary" href="${CV_URL}" target="_blank" rel="noopener"><i class="fa-solid fa-eye"></i>Open CV</a>
              <a class="btn btn-outline" href="${CV_URL}" download="Hasin_Ishrak_CV.pdf"><i class="fa-solid fa-download"></i>Download</a>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    $$("[data-close]", modal).forEach((el) => el.addEventListener("click", closeModal));
    modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const focusable = $$("a[href], button, iframe", modal).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  };

  function openModal() {
    if (!modal) buildModal();
    const frame = $("iframe", modal);
    if (canInlinePdf && !frame.getAttribute("src")) frame.setAttribute("src", `${CV_URL}#navpanes=0&view=FitH`);
    lastFocus = document.activeElement;
    modal.classList.add("open");
    document.body.classList.add("modal-lock");
    closeMenu();
    setTimeout(() => {
      const closeBtn = $("button[data-close]", modal);
      if (closeBtn) closeBtn.focus();
    }, 50);
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    document.body.classList.remove("modal-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $$("[data-cv-open]").forEach((el) =>
    el.addEventListener("click", (e) => {
      e.preventDefault();
      openModal();
    })
  );
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (modal && modal.classList.contains("open")) closeModal();
    else closeMenu();
  });

  /* ---------- Smooth page transitions between the 4 pages ---------- */
  if (!reduceMotion) {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (!/(\.html|\/)$/.test(url.pathname)) return;
      if (url.pathname === window.location.pathname) return;
      e.preventDefault();
      document.body.classList.add("is-leaving");
      setTimeout(() => {
        window.location.href = url.href;
      }, 260);
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) document.body.classList.remove("is-leaving");
    });
  }

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();

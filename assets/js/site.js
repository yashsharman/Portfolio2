(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Preloader
  // ---------------------------------------------------------------------------
  const loader = document.getElementById("page-loader");
  const loaderStatus = document.getElementById("loader-status");
  const loaderMessages = [
    "Powering up.. mind the ghosts.",
    "Chomping through the pixels…",
    "Collecting the good dots…",
  ];
  if (loaderStatus) {
    loaderStatus.textContent =
      loaderMessages[Math.floor(Math.random() * loaderMessages.length)];
  }
  const hideLoader = () => loader && loader.classList.add("is-done");
  window.addEventListener("load", () => setTimeout(hideLoader, 380));
  setTimeout(hideLoader, 1100);

  // ---------------------------------------------------------------------------
  // 2. Day / Night Theme Toggle
  // ---------------------------------------------------------------------------
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const applyTheme = (isNight) => {
    document.body.classList.toggle("night", isNight);
    if (sunIcon && moonIcon) {
      sunIcon.style.display = isNight ? "none" : "block";
      moonIcon.style.display = isNight ? "block" : "none";
    }
    try {
      localStorage.setItem("yash-theme", isNight ? "night" : "day");
    } catch (_) {}
  };

  try {
    if (localStorage.getItem("yash-theme") === "night") {
      applyTheme(true);
    }
  } catch (_) {}

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("night"));
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Hero Letter Hover Split + Rotating Hero Verb
  // ---------------------------------------------------------------------------
  const splitLetters = (el, text) => {
    if (!el) return;
    el.innerHTML = "";
    for (const ch of text) {
      if (ch === " ") {
        const sp = document.createElement("span");
        sp.className = "h-space";
        sp.innerHTML = "&nbsp;";
        el.appendChild(sp);
      } else {
        const span = document.createElement("span");
        span.className = "h-letter";
        span.textContent = ch;
        el.appendChild(span);
      }
    }
  };

  const heroLine1 = document.getElementById("hero-line-1");
  const heroVerb = document.getElementById("hero-verb");
  const verbs = ["Builds", "Ships", "Solves", "Scales"];
  let verbIdx = 0;

  if (heroLine1) {
    splitLetters(heroLine1, heroLine1.textContent.trim());
  }

  if (heroVerb) {
    splitLetters(heroVerb, verbs[0]);
    setInterval(() => {
      heroVerb.classList.add("is-switching");
      setTimeout(() => {
        verbIdx = (verbIdx + 1) % verbs.length;
        splitLetters(heroVerb, verbs[verbIdx]);
        heroVerb.classList.remove("is-switching");
      }, 240);
    }, 2800);
  }

  // ---------------------------------------------------------------------------
  // 4. Unified Audio Player Engine (Start/Stop + Rewind -5s + Seek + Reel Spin)
  // ---------------------------------------------------------------------------
  const formatTime = (secs) => {
    if (!Number.isFinite(secs) || secs < 0) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const navMusicBtn = document.getElementById("nav-music-btn");
  const bgAudio = new Audio("assets/sounds/bg_lofi.mp3");
  bgAudio.loop = true;
  bgAudio.preload = "metadata";
  bgAudio.volume = 0.4;

  const players = [];
  let activePlayer = null;

  const updateNavMusicState = () => {
    if (!navMusicBtn) return;
    navMusicBtn.classList.toggle("is-playing", !bgAudio.paused);
    if (bgAudio) {
      bgAudio.volume = activePlayer ? 0.1 : 0.4;
    }
  };

  const stopPlayer = (player) => {
    if (!player) return;
    player.audio.pause();
    player.audio.currentTime = 0;
    player.el.classList.remove("is-playing");
    player.iconStart.style.display = "block";
    player.iconStop.style.display = "none";
    player.btnLabel.textContent = "Start";
    player.toggleBtn.setAttribute("aria-label", "Start audio clip");
    player.fill.style.width = "0%";
    player.curEl.textContent = "0:00";
    if (activePlayer === player) {
      activePlayer = null;
      updateNavMusicState();
    }
  };

  document.querySelectorAll("[data-audio-player]").forEach((el) => {
    const src = el.getAttribute("data-audio-src");
    const audio = new Audio(src);
    audio.preload = "metadata";

    const toggleBtn = el.querySelector("[data-toggle]");
    const rewindBtn = el.querySelector("[data-rewind]");
    const iconStart = el.querySelector("[data-icon-start]");
    const iconStop = el.querySelector("[data-icon-stop]");
    const btnLabel = el.querySelector("[data-btn-label]");
    const track = el.querySelector(".rec-track");
    const fill = el.querySelector(".rec-fill");
    const curEl = el.querySelector("[data-time-cur]");
    const durEl = el.querySelector("[data-time-dur]");

    const player = {
      id: el.getAttribute("data-audio-id"),
      el,
      audio,
      toggleBtn,
      iconStart,
      iconStop,
      btnLabel,
      fill,
      curEl,
      durEl,
    };
    players.push(player);

    const syncProgress = () => {
      const dur = audio.duration || 0;
      const pct = dur > 0 ? Math.min(100, (audio.currentTime / dur) * 100) : 0;
      fill.style.width = `${pct}%`;
      curEl.textContent = formatTime(audio.currentTime);
    };

    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration)) {
        durEl.textContent = formatTime(audio.duration);
      }
    });

    audio.addEventListener("timeupdate", syncProgress);

    audio.addEventListener("ended", () => {
      stopPlayer(player);
    });

    // Start / Stop Button
    toggleBtn.addEventListener("click", () => {
      const isCurrentlyPlaying = activePlayer === player && !audio.paused;
      if (isCurrentlyPlaying) {
        stopPlayer(player);
        return;
      }
      if (activePlayer && activePlayer !== player) {
        stopPlayer(activePlayer);
      }
      audio
        .play()
        .then(() => {
          activePlayer = player;
          el.classList.add("is-playing");
          iconStart.style.display = "none";
          iconStop.style.display = "block";
          btnLabel.textContent = "Stop";
          toggleBtn.setAttribute("aria-label", "Stop audio clip");
          updateNavMusicState();
        })
        .catch(() => {
          // Ignore autoplay restrictions if triggered programmatically
        });
    });

    // Rewind -5s Button
    rewindBtn.addEventListener("click", () => {
      audio.currentTime = Math.max(0, audio.currentTime - 5);
      syncProgress();
    });

    // Click / Keyboard Seek on Progress Bar
    const seekByRatio = (ratio) => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      audio.currentTime = Math.max(0, Math.min(1, ratio)) * audio.duration;
      syncProgress();
    };

    track.addEventListener("click", (e) => {
      const rect = track.getBoundingClientRect();
      seekByRatio((e.clientX - rect.left) / rect.width);
    });

    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        audio.currentTime = Math.max(0, audio.currentTime - 3);
        syncProgress();
      } else if (e.key === "ArrowRight" && Number.isFinite(audio.duration)) {
        e.preventDefault();
        audio.currentTime = Math.min(audio.duration, audio.currentTime + 3);
        syncProgress();
      }
    });
  });

  // Top-right Nav Audio Button toggles looping lofi background music
  if (navMusicBtn) {
    navMusicBtn.addEventListener("click", () => {
      if (bgAudio.paused) {
        bgAudio
          .play()
          .then(updateNavMusicState)
          .catch(() => {});
      } else {
        bgAudio.pause();
        updateNavMusicState();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Scroll Behaviors: Compact Nav Pill, Active Link, & Paper Plane Path
  // ---------------------------------------------------------------------------
  const navPill = document.getElementById("nav-pill");
  const navSide = document.querySelector(".nav-side");
  const navLinks = document.querySelectorAll("[data-nav-link]");
  const trackedSections = ["work", "career", "fun-facts", "cv"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const planeStage = document.getElementById("plane-stage");
  const planePath = document.getElementById("plane-path");
  const paperPlane = document.getElementById("paper-plane");
  const planeLen = planePath ? planePath.getTotalLength() : 0;

  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;

    // Smooth compact pill with hysteresis so it doesn't jitter at threshold
    if (navPill) {
      if (y > 280) {
        navPill.classList.add("compact");
      } else if (y < 210) {
        navPill.classList.remove("compact");
      }
    }
    if (navSide) {
      navSide.classList.toggle("nav-side--hero", y < window.innerHeight * 0.72);
    }

    // Active section highlight
    let currentId = "work";
    const probe = y + window.innerHeight * 0.35;
    trackedSections.forEach((sec) => {
      if (sec.offsetTop <= probe) {
        currentId = sec.id;
      }
    });
    navLinks.forEach((link) => {
      link.classList.toggle(
        "is-active",
        link.getAttribute("data-nav-link") === currentId
      );
    });

    // Paper Plane glides along SVG curve
    if (planeStage && planePath && paperPlane && planeLen > 0) {
      const rect = planeStage.getBoundingClientRect();
      const viewH = window.innerHeight;
      const raw = (viewH - rect.top) / (viewH + rect.height);
      const t = Math.max(0, Math.min(1, raw));
      const pt = planePath.getPointAtLength(t * planeLen);
      const ptNext = planePath.getPointAtLength(
        Math.min(planeLen, t * planeLen + 6)
      );
      const angle =
        (Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * 180) / Math.PI + 24;

      const xPx = (pt.x / 1200) * planeStage.clientWidth - 28;
      const yPx = (pt.y / 160) * planeStage.clientHeight - 28;
      paperPlane.style.transform = `translate3d(${xPx}px, ${yPx}px, 0) rotate(${angle}deg)`;
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  // ---------------------------------------------------------------------------
  // 6. Project Tile Reveal & Case Study Modal
  // ---------------------------------------------------------------------------
  const tiles = document.querySelectorAll(".project-tile");
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.14 }
    );
    tiles.forEach((tile) => obs.observe(tile));
  } else {
    tiles.forEach((tile) => tile.classList.add("is-visible"));
  }

  const PROJECTS = {
    servhub: {
      eyebrow: "DESKTOP TOOLING · PYTHON + QT 6",
      title: "ServHub: Server Launcher",
      desc: "Windows desktop dashboard built to group, start, stop, and monitor Node.js, Python, and custom local servers with live telemetry.",
      images: ["assets/img/portfolio/servhub.png"],
      bullets: [
        "Real-time CPU and RAM telemetry alongside color-coded streaming console logs.",
        "Clean process-tree termination powered by psutil and automatic port conflict detection/freeing.",
        "One-click dependency setup (npm / Python venv) plus a built-in .env manager.",
      ],
      tags: ["Python", "PySide6 (Qt 6)", "psutil", "PyInstaller"],
      links: [
        { label: "View GitHub Profile ↗", href: "https://github.com/yashsharman" },
      ],
    },
    aftermiles: {
      eyebrow: "PRODUCTION EVENT PLATFORM",
      title: "Aftermiles Admin",
      desc: "Demo application used in production for end-to-end event management, attendee verification, and analytics.",
      images: [
        "assets/img/portfolio/adminaftermiles_homepage.png",
        "assets/img/portfolio/adminaftermiles_qr_checkin.png",
        "assets/img/portfolio/adminaftermiles_registraction%27.png",
      ],
      bullets: [
        "QR-based attendee check-in and digital pass management.",
        "Offline check-in sync queue so gate teams never stall on patchy venue Wi-Fi.",
        "Role-based access control (RBAC) and live attendance analytics dashboard.",
      ],
      tags: ["React 19", "TypeScript", "FastAPI", "Python", "MongoDB"],
      links: [
        {
          label: "Open Live Demo ↗",
          href: "https://adminaftermiles.vercel.app/login",
        },
      ],
    },
    pdfai: {
      eyebrow: "GENERATIVE AI · SEMANTIC RAG",
      title: "PDF AI",
      desc: "AI-powered PDF workspace using semantic vector search and grounded document retrieval.",
      bullets: [
        "Integrated OpenAI embeddings and Qdrant vector store for fast document chunking & retrieval.",
        "Built citation highlighting so every AI answer links back to exact source passages.",
      ],
      tags: ["React", "FastAPI", "OpenAI API", "Qdrant"],
      links: [
        {
          label: "Open Live Demo ↗",
          href: "https://pdf-ai-frontend-eta.vercel.app/",
        },
      ],
    },
    procuraai: {
      eyebrow: "INTERACTIVE SAAS WEB EXPERIENCE",
      title: "ProcuraAI",
      desc: "High-energy SaaS landing experience engineered with modular React/Next.js architecture and smooth animations.",
      bullets: [
        "Built interactive sections, parallax effects, and responsive layouts.",
        "Engineered for high Lighthouse performance (95+ score).",
      ],
      tags: ["React", "Next.js", "Tailwind CSS", "Animations"],
      links: [
        {
          label: "Open Live Demo ↗",
          href: "https://saas-landing-page-kappa-two.vercel.app/",
        },
      ],
    },
  };

  const projectModal = document.getElementById("project-modal");
  const pmClose = document.getElementById("pm-close");
  const pmEyebrow = document.getElementById("pm-eyebrow");
  const pmTitle = document.getElementById("pm-title");
  const pmDesc = document.getElementById("pm-desc");
  const pmBullets = document.getElementById("pm-bullets");
  const pmGallery = document.getElementById("pm-gallery");
  const pmTags = document.getElementById("pm-tags");
  const pmLinks = document.getElementById("pm-links");

  const openProjectModal = (key) => {
    const data = PROJECTS[key];
    if (!data || !projectModal) return;
    pmEyebrow.textContent = data.eyebrow;
    pmTitle.textContent = data.title;
    pmDesc.textContent = data.desc;
    if (pmGallery) {
      pmGallery.innerHTML = (data.images || [])
        .map((src) => `<img src="${src}" alt="${data.title}" />`)
        .join("");
    }
    pmBullets.innerHTML = data.bullets.map((b) => `<li>${b}</li>`).join("");
    pmTags.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join("");
    pmLinks.innerHTML = data.links
      .map(
        (l) =>
          `<a class="btn-pill-dark" href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`
      )
      .join("");
    projectModal.classList.add("is-open");
    projectModal.setAttribute("aria-hidden", "false");
  };

  const closeProjectModal = () => {
    if (!projectModal) return;
    projectModal.classList.remove("is-open");
    projectModal.setAttribute("aria-hidden", "true");
  };

  document.querySelectorAll("[data-project]").forEach((el) => {
    el.addEventListener("click", () =>
      openProjectModal(el.getAttribute("data-project"))
    );
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectModal(el.getAttribute("data-project"));
      }
    });
  });

  if (pmClose) pmClose.addEventListener("click", closeProjectModal);
  if (projectModal) {
    projectModal.addEventListener("click", (e) => {
      if (e.target === projectModal) closeProjectModal();
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Career Accordion
  // ---------------------------------------------------------------------------
  document.querySelectorAll(".exp-item .exp-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".exp-item");
      const icon = trigger.querySelector(".exp-toggle-icon");
      const isOpen = item.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(isOpen));
      if (icon) icon.innerHTML = isOpen ? "&times;" : "+";
    });
  });

  // ---------------------------------------------------------------------------
  // 8. Fun Facts Checklist, Global Dot Cursor, & Dense Interactive Garden
  // ---------------------------------------------------------------------------
  document.querySelectorAll(".todo-item").forEach((item) => {
    const toggleTodo = () => {
      const checked = item.classList.toggle("is-checked");
      const box = item.querySelector(".todo-box");
      if (box) box.textContent = checked ? "✓" : "";
    };
    item.addEventListener("click", toggleTodo);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleTodo();
      }
    });
  });

  // 8A. Global Difference-Blended Dot Cursor (Desktop fine pointer)
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer) {
    const dot = document.createElement("div");
    dot.className = "dot-cursor";
    dot.setAttribute("aria-hidden", "true");
    const dotLabel = document.createElement("span");
    dotLabel.className = "dot-label";
    dotLabel.textContent = "Press play, stranger";
    dot.appendChild(dotLabel);
    document.body.appendChild(dot);
    document.documentElement.classList.add("dot-cursor-on");

    const HOT_SEL =
      'a,button,[role="button"],input,textarea,select,label,summary,[data-cursor="hot"]';
    let cx = -100;
    let cy = -100;
    let rafId = 0;

    const renderDot = () => {
      rafId = 0;
      dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        cx = e.clientX;
        cy = e.clientY;
        dot.classList.add("on");
        if (!rafId) rafId = requestAnimationFrame(renderDot);

        const rec = e.target.closest(".recorder");
        const labelled = !rec && e.target.closest("[data-cursor-label]");
        if (rec) {
          dotLabel.textContent = "Press play, stranger";
          dot.classList.add("reel");
          dot.classList.remove("labelled", "hot");
        } else if (labelled) {
          dotLabel.textContent = labelled.getAttribute("data-cursor-label");
          dot.classList.add("labelled");
          dot.classList.remove("reel", "hot");
        } else {
          dot.classList.remove("reel", "labelled");
          dot.classList.toggle("hot", Boolean(e.target.closest(HOT_SEL)));
        }
      },
      { passive: true }
    );

    window.addEventListener("pointerdown", () => dot.classList.add("down"));
    window.addEventListener("pointerup", () => dot.classList.remove("down"));
    document.addEventListener("mouseleave", () => dot.classList.remove("on"));
  }

  // 8B. Procedural Dense Meadow Garden + Watering Can Cursor + Click-to-Grow
  const initGarden = () => {
    const footer = document.getElementById("hire-me");
    const meadow = document.getElementById("ft-meadow");
    const garden = document.getElementById("ft-garden");
    const fxLayer = document.getElementById("ft-fx");
    if (!footer || !meadow || !garden || !fxLayer) return;

    // Cubic Bezier evaluator matching .ft-hills upper ridge (viewBox 0 0 1440 170)
    const cubicY = (p0, p1, p2, p3, t) => {
      const m = 1 - t;
      return (
        m * m * m * p0 +
        3 * m * m * t * p1 +
        3 * m * t * t * p2 +
        t * t * t * p3
      );
    };

    const ridgeSvgY = (xFrac) => {
      const x = Math.max(0, Math.min(1440, xFrac * 1440));
      if (x <= 960) {
        return cubicY(78, 30, 66, 42, x / 960);
      }
      return cubicY(42, 26, 10, 24, (x - 960) / 480);
    };

    const makeDaisySvg = (uid) => {
      const stemColors = ["#b06a4d", "#a95c42", "#bb765b"];
      const stem = stemColors[uid % stemColors.length];
      const petals = [];
      const nPetals = 12;
      for (let i = 0; i < nPetals; i++) {
        const deg = (i * 360) / nPetals + (uid % 2 === 0 ? 5 : 0);
        petals.push(
          `<ellipse cx="0" cy="-14" rx="4.2" ry="10.8" transform="rotate(${deg})" fill="#faf5e6" stroke="#e2d5b0" stroke-width="0.6" />`
        );
      }
      return `
        <svg viewBox="0 0 96 220">
          <g class="sway">
            <path d="M48 220 Q${44 + (uid % 3) * 2} 140 48 48" stroke="${stem}" stroke-width="3.2" stroke-linecap="round" fill="none" />
            <path d="M48 214 Q28 186 16 198 Q28 214 48 214Z" fill="#33361a" />
            <path d="M48 212 Q68 184 80 196 Q68 212 48 212Z" fill="#3c4020" />
            <path d="M48 206 Q36 172 47 166 Q54 182 48 206Z" fill="#2b2e14" />
            <g class="head" transform="translate(48,42)">
              ${petals.join("")}
              <circle r="8.2" fill="#e89a1c" />
              <circle cx="-2.5" cy="-2" r="1.2" fill="#f6c740" />
              <circle cx="2.6" cy="-1.5" r="1.1" fill="#f6c740" />
              <circle cx="0" cy="2.6" r="1.2" fill="#b9791a" />
              <circle cx="-3" cy="2" r="1" fill="#f6c740" />
              <circle cx="3" cy="2.5" r="1" fill="#b9791a" />
            </g>
          </g>
        </svg>
      `;
    };

    const makeLavenderSvg = (uid) => {
      const florets = [];
      const purples = ["#7c5fa6", "#684c90", "#8f73b8", "#5b4680", "#9a80c2"];
      for (let row = 0; row < 13; row++) {
        const y = 30 + row * 7.5;
        const spread = row < 3 ? 3 : 6.5;
        florets.push(
          `<circle cx="${28 - spread}" cy="${y + 1}" r="3.4" fill="${purples[(row + uid) % purples.length]}" />`,
          `<circle cx="${28 + spread}" cy="${y}" r="3.3" fill="${purples[(row + 2 + uid) % purples.length]}" />`,
          `<circle cx="28" cy="${y - 2}" r="3.8" fill="${purples[(row + 1 + uid) % purples.length]}" />`
        );
      }
      return `
        <svg viewBox="0 0 56 196">
          <g class="sway">
            <path d="M28 196 Q26 125 28 32" stroke="#5c7d3f" stroke-width="2.6" stroke-linecap="round" fill="none" />
            <path d="M28 192 Q14 156 8 164 Q16 184 28 192Z" fill="#4a6b33" />
            <path d="M28 190 Q42 154 48 162 Q40 182 28 190Z" fill="#6f9450" />
            <g class="head">
              ${florets.join("")}
            </g>
          </g>
        </svg>
      `;
    };

    const makeTuftSvg = (uid) => {
      const greens = ["#33361a", "#2b2e14", "#3c4020", "#454a24"];
      const blades = [
        "M55 120 Q28 74 14 82 Q24 102 55 120Z",
        "M55 120 Q36 52 24 58 Q34 86 55 120Z",
        "M55 120 Q48 34 40 38 Q46 76 55 120Z",
        "M55 120 Q60 32 68 38 Q64 78 55 120Z",
        "M55 120 Q74 54 86 60 Q76 88 55 120Z",
        "M55 120 Q84 76 96 84 Q86 104 55 120Z",
      ];
      return `
        <svg viewBox="0 0 110 120">
          <g class="sway">
            ${blades
              .map(
                (d, i) =>
                  `<path d="${d}" fill="${greens[(i + uid) % greens.length]}" />`
              )
              .join("")}
          </g>
        </svg>
      `;
    };

    // Deterministic clumped placement (24 plants on desktop, 14 on mobile)
    const isNarrow = window.innerWidth <= 640;
    const total = isNarrow ? 14 : 24;
    const clumps = isNarrow
      ? [0.1, 0.28, 0.5, 0.72, 0.9]
      : [0.07, 0.22, 0.37, 0.54, 0.71, 0.89];

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const plants = [];
    for (let i = 0; i < total; i++) {
      const center = clumps[i % clumps.length];
      const minX = isNarrow ? 0.11 : 0.05;
      const maxX = isNarrow ? 0.89 : 0.95;
      const xFrac = Math.max(minX, Math.min(maxX, center + (rand() - 0.5) * 0.12));
      const roll = rand();
      let kind = "daisy";
      let w = 96;
      let h = 175 + rand() * 68;
      if (roll >= 0.5 && roll < 0.78) {
        kind = "lavender";
        w = 56;
        h = 155 + rand() * 55;
      } else if (roll >= 0.78) {
        kind = "tuft";
        w = 110;
        h = 84 + rand() * 42;
      }

      const el = document.createElement("div");
      el.className = "ft-plant";
      const g0 = isNarrow ? 0.48 + rand() * 0.28 : 0.56 + rand() * 0.38;
      el.style.setProperty("--x", `${(xFrac * 100).toFixed(2)}%`);
      el.style.setProperty("--w", `${w}px`);
      el.style.setProperty("--h", `${h.toFixed(1)}px`);
      el.style.setProperty("--g", g0.toFixed(3));
      el.style.setProperty("--sway", `${(4.1 + rand() * 2.8).toFixed(2)}s`);
      el.style.setProperty("--swayA", `${(1.5 + rand() * 2.1).toFixed(2)}deg`);
      el.style.setProperty("--sway-d", `${(-rand() * 4).toFixed(2)}s`);
      el.style.zIndex = kind === "tuft" ? "3" : rand() > 0.5 ? "2" : "1";
      el.innerHTML =
        kind === "daisy"
          ? makeDaisySvg(i)
          : kind === "lavender"
            ? makeLavenderSvg(i)
            : makeTuftSvg(i);
      garden.appendChild(el);

      plants.push({
        el,
        xFrac,
        kind,
        fullH: h,
        g: g0,
      });
    }

    const layoutPlants = () => {
      const hillsEl = meadow.querySelector(".ft-hills");
      const hillsH = hillsEl ? hillsEl.getBoundingClientRect().height : 170;
      plants.forEach((pl) => {
        const ySvg = ridgeSvgY(pl.xFrac);
        const bottomPx = ((170 - ySvg) / 170) * hillsH - 12;
        pl.el.style.setProperty("--y", `${bottomPx.toFixed(1)}px`);
      });
    };
    layoutPlants();
    window.addEventListener("resize", layoutPlants, { passive: true });

    // Water Droplets Physics
    const drops = [];
    let dropRaf = 0;

    const tickDrops = () => {
      dropRaf = 0;
      const mRect = meadow.getBoundingClientRect();
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 0.42;
        d.x += d.vx;
        d.y += d.vy;
        d.life -= 0.022;
        d.el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`;
        d.el.style.opacity = String(Math.max(0, d.life));
        if (d.life <= 0 || d.y > mRect.bottom + 10) {
          d.el.remove();
          drops.splice(i, 1);
        }
      }
      if (drops.length > 0) {
        dropRaf = requestAnimationFrame(tickDrops);
      }
    };

    const emitDrops = (clientX, clientY, count, spread) => {
      const maxDrops = 90;
      for (let i = 0; i < count && drops.length < maxDrops; i++) {
        const size = 2.6 + Math.random() * 2.4;
        const el = document.createElement("span");
        el.className = "ft-drop";
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        fxLayer.appendChild(el);
        drops.push({
          el,
          x: clientX + (Math.random() - 0.5) * 14,
          y: clientY + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * spread,
          vy: 0.6 + Math.random() * 1.8,
          life: 0.95,
        });
      }
      if (!dropRaf) dropRaf = requestAnimationFrame(tickDrops);
    };

    // Grow nearby plants on click / tap
    const GROW_REACH = 95;
    const growNear = (clientX, clientY) => {
      const mRect = meadow.getBoundingClientRect();
      const ftHead = footer.querySelector(".ft-head");
      const ceilTop = ftHead ? ftHead.getBoundingClientRect().bottom + 14 : mRect.top;

      plants.forEach((pl) => {
        const r = pl.el.getBoundingClientRect();
        const stemX = r.left + r.width * 0.5;
        const stemTop = r.top;
        const stemBottom = r.bottom;
        const clampedY = Math.max(stemTop, Math.min(stemBottom, clientY));
        const dist = Math.hypot(clientX - stemX, clientY - clampedY);
        if (dist <= GROW_REACH) {
          const maxScale = Math.min(
            1.72,
            Math.max(0.95, (stemBottom - ceilTop) / pl.fullH)
          );
          if (pl.g < maxScale - 0.02) {
            pl.g = Math.min(maxScale, pl.g + 0.16 + Math.random() * 0.09);
            pl.el.style.setProperty("--g", pl.g.toFixed(3));
          } else {
            pl.el.classList.remove("bloomed");
            void pl.el.offsetWidth;
            pl.el.classList.add("bloomed");
          }
        }
      });
    };

    // Watering Can SVG Cursor + "CLICK TO GROW" Tip (desktop fine pointer)
    if (finePointer) {
      const can = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      can.setAttribute("class", "ft-cursor");
      can.setAttribute("viewBox", "0 0 64 64");
      can.setAttribute("aria-hidden", "true");
      can.innerHTML = `
        <g transform="rotate(-18 32 32)">
          <path d="M38 22 C49 18 55 28 48 39" fill="none" stroke="#b96d54" stroke-width="4" stroke-linecap="round"/>
          <rect x="24" y="24" width="22" height="20" rx="5" fill="#d9876c" stroke="#9e543e" stroke-width="1.6"/>
          <path d="M24 38 L10 46 L12 50 L25 43 Z" fill="#c9775d" stroke="#9e543e" stroke-width="1.4"/>
          <ellipse cx="9" cy="48" rx="3.2" ry="4.5" transform="rotate(-24 9 48)" fill="#e8aa93" stroke="#9e543e" stroke-width="1.2"/>
          <g class="tip-spray" fill="#6cc2ee">
            <circle cx="4" cy="52" r="1.7"/>
            <circle cx="7" cy="56" r="1.4"/>
            <circle cx="2" cy="56" r="1.5"/>
          </g>
        </g>
      `;
      document.body.appendChild(can);

      const tip = document.createElement("div");
      tip.className = "ft-tip";
      tip.textContent = "CLICK TO GROW";
      document.body.appendChild(tip);

      let lastMist = 0;
      footer.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType && e.pointerType !== "mouse") return;
          const overUi = Boolean(
            e.target.closest(".recorder, .ft-head, .ft-cta-row, .ft-socials, a, button")
          );
          if (overUi) {
            can.classList.remove("on");
            tip.classList.remove("on");
            return;
          }

          can.classList.add("on");
          can.style.transform = `translate3d(${e.clientX - 12}px, ${e.clientY - 46}px, 0)`;

          const nearPlant = plants.some((pl) => {
            const r = pl.el.getBoundingClientRect();
            const sx = r.left + r.width * 0.5;
            const cy = Math.max(r.top, Math.min(r.bottom, e.clientY));
            return Math.hypot(e.clientX - sx, e.clientY - cy) <= GROW_REACH;
          });

          tip.classList.toggle("on", nearPlant);
          tip.style.transform = `translate3d(${e.clientX + 18}px, ${e.clientY + 4}px, 0)`;

          const now = performance.now();
          if (now - lastMist > 130 && e.clientY > meadow.getBoundingClientRect().top - 40) {
            lastMist = now;
            emitDrops(e.clientX, e.clientY, 1, 1.4);
          }
        },
        { passive: true }
      );

      footer.addEventListener("pointerleave", () => {
        can.classList.remove("on");
        tip.classList.remove("on");
      });
    }

    footer.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".recorder, .ft-head, .ft-cta-row, .ft-socials, a, button")) {
        return;
      }
      emitDrops(e.clientX, e.clientY, 16, 2.8);
      growNear(e.clientX, e.clientY);
    });
  };

  initGarden();

  // ---------------------------------------------------------------------------
  // 9. Contact Slide-Over Drawer & Mobile Menu
  // ---------------------------------------------------------------------------
  const drawer = document.getElementById("contact-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const drawerClose = document.getElementById("drawer-close");
  const contactForm = document.getElementById("contact-form");
  const cdError = document.getElementById("cd-error");
  const cdSuccess = document.getElementById("cd-success");

  const mobileMenu = document.getElementById("mobile-menu");
  const mobileOpenBtn = document.getElementById("mobile-menu-open");
  const mobileCloseBtn = document.getElementById("mobile-menu-close");

  const closeMobileMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
  };

  if (mobileOpenBtn && mobileMenu) {
    mobileOpenBtn.addEventListener("click", () => {
      mobileMenu.classList.add("is-open");
      mobileMenu.setAttribute("aria-hidden", "false");
    });
  }
  if (mobileCloseBtn) {
    mobileCloseBtn.addEventListener("click", closeMobileMenu);
  }
  document.querySelectorAll("[data-mobile-link]").forEach((a) => {
    a.addEventListener("click", closeMobileMenu);
  });

  const openContact = () => {
    closeMobileMenu();
    if (!drawer || !backdrop) return;
    drawer.classList.add("is-open");
    backdrop.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
  };

  const closeContact = () => {
    if (!drawer || !backdrop) return;
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  };

  document.querySelectorAll("[data-open-contact]").forEach((btn) => {
    btn.addEventListener("click", openContact);
  });
  if (drawerClose) drawerClose.addEventListener("click", closeContact);
  if (backdrop) backdrop.addEventListener("click", closeContact);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeContact();
      closeProjectModal();
      closeMobileMenu();
    }
  });

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = contactForm.elements.name.value.trim();
      const email = contactForm.elements.email.value.trim();
      const message = contactForm.elements.message.value.trim();

      if (!name || !email || !email.includes("@") || !message) {
        cdError.textContent = "Please fill in your name, a valid email, and a quick note.";
        return;
      }

      cdError.textContent = "";
      const subject = encodeURIComponent(`Hiring / Project Inquiry from ${name}`);
      const body = encodeURIComponent(
        `Hi Yash,\n\n${message}\n\nBest,\n${name} (${email})`
      );
      window.location.href = `mailto:yashsharman06@gmail.com?subject=${subject}&body=${body}`;

      contactForm.style.display = "none";
      cdSuccess.classList.add("is-shown");
    });
  }
})();

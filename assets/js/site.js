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
  // 3. Rotating Hero Verb
  // ---------------------------------------------------------------------------
  const heroVerb = document.getElementById("hero-verb");
  const verbs = ["Builds", "Ships", "Solves", "Scales"];
  let verbIdx = 0;

  if (heroVerb) {
    setInterval(() => {
      heroVerb.classList.add("is-switching");
      setTimeout(() => {
        verbIdx = (verbIdx + 1) % verbs.length;
        heroVerb.textContent = verbs[verbIdx];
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
  const players = [];
  let activePlayer = null;

  const updateNavMusicState = () => {
    if (!navMusicBtn) return;
    navMusicBtn.classList.toggle("is-playing", Boolean(activePlayer));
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

  // Top-right Nav Audio Button controls active clip or Hero intro
  if (navMusicBtn) {
    navMusicBtn.addEventListener("click", () => {
      if (activePlayer) {
        stopPlayer(activePlayer);
      } else if (players[0]) {
        players[0].toggleBtn.click();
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
      bullets: [
        "QR-based attendee check-in and digital pass management.",
        "Offline check-in sync queue so gate teams never stall on patchy venue Wi-Fi.",
        "Role-based access control (RBAC) and live attendance analytics dashboard.",
      ],
      tags: ["React 19", "TypeScript", "FastAPI", "Python", "MongoDB"],
      links: [],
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
      links: [],
    },
    forgelife: {
      eyebrow: "CROSS-PLATFORM MOBILE APP",
      title: "Forge Life",
      desc: "Fitness and personal productivity mobile application built with React Native and Expo.",
      bullets: [
        "Tracks daily workout streaks, body metrics, personal goals, and wishlist milestones.",
        "Designed dark-first mobile UI cards for fast daily check-ins.",
      ],
      tags: ["React Native", "Expo", "Mobile UI"],
      links: [],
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
    auraspace: {
      eyebrow: "EDITORIAL BRAND EXPERIENCE",
      title: "Aura Space",
      desc: "Modern, visually immersive web experience with editorial serif typography and smooth UI transitions.",
      bullets: [
        "Crafted parallax motion, refined color hierarchy, and responsive component design.",
      ],
      tags: ["React", "Next.js", "Responsive UI"],
      links: [
        {
          label: "Open Live Demo ↗",
          href: "https://demo-2-ashy-seven.vercel.app/",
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
  const pmTags = document.getElementById("pm-tags");
  const pmLinks = document.getElementById("pm-links");

  const openProjectModal = (key) => {
    const data = PROJECTS[key];
    if (!data || !projectModal) return;
    pmEyebrow.textContent = data.eyebrow;
    pmTitle.textContent = data.title;
    pmDesc.textContent = data.desc;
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
  // 8. Fun Facts Checklist & Meadow Wildflowers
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

  document.querySelectorAll(".flower-stem").forEach((stem) => {
    stem.addEventListener("click", () => {
      stem.classList.toggle("is-bloomed");
    });
  });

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

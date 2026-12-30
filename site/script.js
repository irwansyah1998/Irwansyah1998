"use strict";

(() => {
  const root = document.documentElement;
  root.classList.add("has-js");

  const themeToggle = document.querySelector(".theme-toggle");
  const themeLabel = document.querySelector(".theme-label");
  const effectsToggle = document.querySelector(".effects-toggle");
  const effectsLabel = document.querySelector(".effects-label");
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".navigation");
  const navLinks = [...document.querySelectorAll(".nav-link")];
  const railDots = [...document.querySelectorAll(".rail-dot")];
  const projectCards = [...document.querySelectorAll(".project-card")];
  const filterButtons = [...document.querySelectorAll(".filter-button")];
  const projectSearch = document.querySelector("#project-search");
  const projectEmptyNote = document.querySelector("#project-empty-note");
  const countOutput = document.querySelector("#visible-project-count");
  const skillPanels = [...document.querySelectorAll("#expertise-grid .expertise-panel")];
  const skillFilterButtons = [...document.querySelectorAll(".skill-filter-btn")];
  const skillCountOutput = document.querySelector("#visible-skill-count");
  const skillButtons = [...document.querySelectorAll(".tag-btn")];
  const skillSpotlight = document.querySelector("#skill-spotlight");
  const skillSpotlightTag = document.querySelector("#skill-spotlight-tag");
  const skillSpotlightText = document.querySelector("#skill-spotlight-text");
  const skillJumpBtn = document.querySelector("#skill-jump-btn");
  const skillClearBtn = document.querySelector("#skill-clear-btn");
  const heroModeButtons = [...document.querySelectorAll("[data-hero-mode]")];
  const heroModeCaption = document.querySelector("#hero-mode-caption");
  const heroExplodeBtn = document.querySelector("#hero-explode-btn");
  const heroProjBtn = document.querySelector("#hero-proj-btn");
  const heroZoomInBtn = document.querySelector("#hero-zoom-in");
  const heroZoomOutBtn = document.querySelector("#hero-zoom-out");
  const archSwitchButtons = [...document.querySelectorAll("[data-arch-pattern]")];
  const archProjButtons = [...document.querySelectorAll("[data-arch-proj]")];
  const archZoomInBtn = document.querySelector("#arch-zoom-in");
  const archZoomOutBtn = document.querySelector("#arch-zoom-out");
  const archResetButton = document.querySelector("#arch-reset-view");
  const archTraceButton = document.querySelector("#arch-trace-btn");
  const archNodePills = [...document.querySelectorAll(".arch-node-pill")];
  const archNodeKicker = document.querySelector("#arch-node-kicker");
  const archNodeDetail = document.querySelector("#arch-node-detail");
  const archTraceStatus = document.querySelector("#arch-trace-status");
  const archBadge = document.querySelector("#arch-active-badge");
  const archLegendSummary = document.querySelector("#arch-legend-summary");
  const copyEmailBtn = document.querySelector("#copy-email-btn");
  const toastEl = document.querySelector("#toast");
  const progressBar = document.querySelector("#scroll-progress-bar");
  const backToTop = document.querySelector(".back-to-top-floating");
  const yearOutput = document.querySelector("#year");
  const cmdDialog = document.querySelector("#command-palette");
  const cmdOpenBtn = document.querySelector("#open-command-palette");
  const cmdInput = document.querySelector("#cmd-input");
  const cmdList = document.querySelector("#cmd-list");
  const projectModal = document.querySelector("#project-modal");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Live toast notification */
  let toastTimer = 0;
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
      toastTimer = window.setTimeout(() => {
        toastEl.hidden = true;
      }, 240);
    }, 2600);
  };

  /* Ambient 3D shader pulse helper */
  const emitPulse = (x = 0.5, y = 0.5) => {
    window.dispatchEvent(new CustomEvent("portfolio:pulse", { detail: { x, y } }));
  };

  /* Theme management */
  const setTheme = (theme, persist = true) => {
    root.dataset.theme = theme;
    const nextTheme = theme === "dark" ? "light" : "dark";
    const label = `Switch to ${nextTheme} theme`;
    if (themeToggle) {
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);
    }
    if (themeLabel) themeLabel.textContent = label;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = theme === "dark" ? "#111214" : "#f5f5f0";
    if (persist) {
      try {
        localStorage.setItem("portfolio-theme", theme);
      } catch {
        // Page-local theme continues working without storage access.
      }
    }
    window.dispatchEvent(new CustomEvent("portfolio:themechange", { detail: { theme } }));
  };

  let initialTheme = "dark";
  try {
    const savedTheme = localStorage.getItem("portfolio-theme");
    if (savedTheme === "light" || savedTheme === "dark") initialTheme = savedTheme;
    else if (window.matchMedia("(prefers-color-scheme: light)").matches) initialTheme = "light";
  } catch {
    if (window.matchMedia("(prefers-color-scheme: light)").matches) initialTheme = "light";
  }
  setTheme(initialTheme, false);

  themeToggle?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    showToast(`Switched to ${next} theme`);
  });

  /* 3D Effects toggle */
  const set3DEffects = (enabled, persist = true) => {
    const mode = enabled ? "on" : "off";
    root.dataset["3d"] = mode;
    const label = enabled ? "Disable 3D effects" : "Enable 3D effects";
    if (effectsToggle) {
      effectsToggle.setAttribute("aria-pressed", String(enabled));
      effectsToggle.setAttribute("aria-label", label);
      effectsToggle.setAttribute("title", label);
    }
    if (effectsLabel) effectsLabel.textContent = label;
    if (persist) {
      try {
        localStorage.setItem("portfolio-3d", mode);
      } catch {
        // Page-local 3D state still works without storage access.
      }
    }
    window.dispatchEvent(new CustomEvent("portfolio:3dchange", { detail: { enabled } }));
  };

  let initial3D = true;
  try {
    const saved3D = localStorage.getItem("portfolio-3d");
    if (saved3D === "on" || saved3D === "off") initial3D = saved3D === "on";
  } catch {
    // Keep 3D enabled by default; three-scene.js scales motion down if reduced motion is active.
  }
  set3DEffects(initial3D, false);

  effectsToggle?.addEventListener("click", () => {
    const next = root.dataset["3d"] !== "on";
    set3DEffects(next);
    showToast(next ? "Three.js 3D effects enabled" : "3D effects paused — showing static fallback");
  });

  /* Mobile navigation */
  const closeMenu = (restoreFocus = false) => {
    if (!navigation || !menuToggle) return;
    navigation.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    const sr = menuToggle.querySelector(".sr-only");
    if (sr) sr.textContent = "Open navigation menu";
    if (restoreFocus) menuToggle.focus();
  };

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    const sr = menuToggle.querySelector(".sr-only");
    if (sr) sr.textContent = isOpen ? "Open navigation menu" : "Close navigation menu";
    navigation?.classList.toggle("is-open", !isOpen);
    if (!isOpen) navigation?.querySelector("a")?.focus();
  });

  navLinks.forEach((link) => link.addEventListener("click", () => closeMenu()));
  document.addEventListener("click", (event) => {
    if (
      menuToggle?.getAttribute("aria-expanded") === "true" &&
      !navigation?.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  /* Hero 3D Sculpture modes + Explode toggle (two-way synchronized with 3D Raycaster) */
  const heroModeNotes = {
    observe: "Mapping real workflows, manual-entry risks, and operational constraints first.",
    design: "Structuring clean API contracts, trust boundaries, and proportionate architecture.",
    build: "Shipping maintainable systems focused on correctness, traceability, and efficiency.",
  };

  const applyHeroMode = (mode) => {
    heroModeButtons.forEach((item) => {
      const isActive = item.dataset.heroMode === mode;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });
    if (heroModeCaption && heroModeNotes[mode]) {
      heroModeCaption.textContent = heroModeNotes[mode];
    }
    window.dispatchEvent(new CustomEvent("portfolio:heromode", { detail: { mode } }));
    emitPulse(0.72, 0.52);
  };

  heroModeButtons.forEach((button) => {
    button.addEventListener("click", () => applyHeroMode(button.dataset.heroMode || "observe"));
  });

  window.addEventListener("portfolio:selectheromode", (event) => {
    const mode = event.detail?.mode;
    if (mode && heroModeNotes[mode]) {
      applyHeroMode(mode);
      showToast(`3D Core focused: ${mode.toUpperCase()}`);
    }
  });

  heroExplodeBtn?.addEventListener("click", () => {
    const next = heroExplodeBtn.getAttribute("aria-pressed") !== "true";
    window.dispatchEvent(new CustomEvent("portfolio:heroexplode", { detail: { exploded: next } }));
  });

  window.addEventListener("portfolio:heroexplodechange", (event) => {
    const isExploded = Boolean(event.detail?.exploded);
    if (heroExplodeBtn) {
      heroExplodeBtn.setAttribute("aria-pressed", String(isExploded));
      heroExplodeBtn.classList.toggle("is-active", isExploded);
      heroExplodeBtn.textContent = isExploded ? "Stack" : "Explode";
    }
  });

  heroProjBtn?.addEventListener("click", () => {
    const isIso = heroProjBtn.getAttribute("aria-pressed") !== "true";
    heroProjBtn.setAttribute("aria-pressed", String(isIso));
    heroProjBtn.classList.toggle("is-active", isIso);
    heroProjBtn.textContent = isIso ? "3D Persp" : "Iso CAD";
    window.dispatchEvent(
      new CustomEvent("portfolio:heroprojection", { detail: { projection: isIso ? "isometric" : "perspective" } }),
    );
    showToast(isIso ? "Hero switched to Isometric CAD projection" : "Hero switched to 3D Perspective projection");
  });

  heroZoomInBtn?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("portfolio:herozoom", { detail: { delta: 0.14 } }));
  });
  heroZoomOutBtn?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("portfolio:herozoom", { detail: { delta: -0.14 } }));
  });

  /* Skill domain filtering & interactive skill cross-highlighting */
  skillFilterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const group = button.dataset.skillFilter || "all";
      let visible = 0;
      skillPanels.forEach((panel) => {
        const groups = (panel.dataset.skillGroup || "").split(/\s+/);
        const show = group === "all" || groups.includes(group);
        panel.hidden = !show;
        if (show) visible += 1;
      });
      skillFilterButtons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
      if (skillCountOutput) skillCountOutput.textContent = String(visible);
      emitPulse(0.45, 0.5);
    });
  });

  let activeSkillKeyword = "";
  const skillHints = {
    Python: "Powers the live Omnichannel AI Hub FastAPI orchestrator, SQLite WAL persistence, and 14-tool MCP server.",
    FastAPI: "Async Python API & webhook orchestrator behind apicustom.irwansyah-saja.id with ~4 ms status latency.",
    Gemini: "Drives multimodal WhatsApp DM auto-replies via Gemini Interactions API (v1beta/interactions) reading text, images, and voice notes.",
    MCP: "14-tool Model Context Protocol server connecting WhatsApp, Instagram, TikTok, Traffic Analytics, and Google Suite.",
    Baileys: "Node.js 20 Baileys v7 WhatsApp Linked-Devices QR bridge with @lid reply_jid routing, 1-on-1 DM filtering, and anti-flood.",
    OAuth: "OAuth 2.0 auto-refresh connectors for Meta/Instagram Insights, TikTok Open API v2, and 7 Google Workspace apps.",
    SQLite: "Persistent SQLite WAL mode with 9 composite indexes storing 16-turn chat memory cleanly without base64 bloat.",
    Nginx: "HTTP/2 TLS reverse proxy with upstream keepalive, brute-force rate limiting, and locked /internal/* & /docs paths.",
    systemd: "Hardened Linux service units with MemoryMax, TasksMax, PrivateTmp, and auto-restart on VPS.",
    "HMAC-SHA256": "Constant-time X-Hub-Signature-256 webhook verification paired with CSRF Origin and Bearer guards.",
    "Circuit Breaker": "120-second AI model circuit breaker failing over automatically from gemini-4-hydrogen to gemini-3.5-flash-lite.",
    pytest: "43/43 automated integration & unit tests verifying WhatsApp auto-reply, history deletion, OAuth, and traffic analytics.",
    "Three.js": "Powers this portfolio's locally vendored r172 WebGL scenes, raycasting, and 3D topology viewer.",
    WebGL: "Drives hardware-accelerated rendering with graceful fallback when WebGL or 3D mode is turned off.",
    GLSL: "Custom vertex/fragment shaders render the interactive architectural grid, pointer gravity well, and soft particles.",
    "3D UI": "Combines 3D raycast inspection, perspective card tilt, and reduced-motion accessibility.",
    Vue: "Live in FrontendApp (frontend.irwansyah-saja.id) and Architecture 02 (Vue 3.2.13 SPA via Axios to Laravel API).",
    Axios: "HTTP client transport layer connecting the live Vue 3 FrontendApp sandbox to the Laravel REST API.",
    Laravel: "Live in BackendApp (backend.irwansyah-saja.id) with Sanctum bearer-token auth, OpenAPI / Swagger, and PHPUnit 10.",
    Sanctum: "Stateless bearer-token middleware live in BackendApp and Reference Architecture 02.",
    CodeIgniter: "Verified public source in TugasAkhir & SiMadik, plus Reference Architecture 03 (CodeIgniter 3 + MySQL).",
    MySQL: "Relational persistence layer documented in Reference Architecture 03 (CodeIgniter 3 monolith).",
    PHP: "Core backend language across BackendApp, TugasAkhir, SiMadik, and multi-language study.",
    Flutter: "Exploration stack for Peer-to-peer chat, Android memory inspector, and multi-language research.",
    Android: "Target platform for Metered Connection, P2P chat, Memory Inspector, and Floating Auto-Tap concepts.",
    Rust: "Studied in Multi-language architecture research for native desktop/runtime boundaries.",
    Linux: "Production VPS foundation for Nginx, systemd services, and the IRW OS · Server core research concept.",
    Operational: "Hands-on stock control and shift reconciliation across 8 rotary machines at PT AKM (operational role).",
  };

  const countMatchingProjects = (kw) => {
    const needle = kw.toLowerCase();
    return projectCards.filter((card) => card.textContent.toLowerCase().includes(needle)).length;
  };

  skillButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const skill = btn.dataset.skill || btn.textContent.trim();
      const alreadyActive = btn.classList.contains("is-selected");
      skillButtons.forEach((b) => b.classList.remove("is-selected"));

      if (alreadyActive) {
        activeSkillKeyword = "";
        if (skillSpotlight) skillSpotlight.hidden = true;
        return;
      }

      btn.classList.add("is-selected");
      activeSkillKeyword = skill;
      const matches = countMatchingProjects(skill);
      const customNote = skillHints[skill];
      const matchSummary =
        matches > 0
          ? `${matches} portfolio ${matches === 1 ? "entry mentions" : "entries mention"} “${skill}”.`
          : `Part of the documented technical toolkit in this portfolio.`;

      if (skillSpotlightTag) skillSpotlightTag.textContent = `SKILL SPOTLIGHT · ${skill.toUpperCase()}`;
      if (skillSpotlightText) {
        skillSpotlightText.textContent = customNote ? `${customNote} ${matchSummary}` : matchSummary;
      }
      if (skillJumpBtn) skillJumpBtn.hidden = matches === 0;
      if (skillSpotlight) skillSpotlight.hidden = false;
      emitPulse(0.5, 0.45);
    });
  });

  skillClearBtn?.addEventListener("click", () => {
    activeSkillKeyword = "";
    skillButtons.forEach((b) => b.classList.remove("is-selected"));
    if (skillSpotlight) skillSpotlight.hidden = true;
  });

  /* Project status filtering + live keyword search */
  let currentProjectFilter = "all";
  let currentSearchQuery = "";

  const projectCounts = { all: projectCards.length };
  projectCards.forEach((card) => {
    const status = card.dataset.status;
    if (status) projectCounts[status] = (projectCounts[status] || 0) + 1;
  });
  document.querySelectorAll("[data-count]").forEach((count) => {
    count.textContent = String(projectCounts[count.dataset.count] ?? 0);
  });

  const applyProjectFilters = () => {
    const query = currentSearchQuery.trim().toLowerCase();
    let visibleCount = 0;
    projectCards.forEach((card) => {
      const matchesStatus = currentProjectFilter === "all" || card.dataset.status === currentProjectFilter;
      const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
      const isVisible = matchesStatus && matchesQuery;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    filterButtons.forEach((item) => {
      const isActive = item.dataset.filter === currentProjectFilter;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });
    if (countOutput) countOutput.textContent = String(visibleCount);
    if (projectEmptyNote) projectEmptyNote.hidden = visibleCount > 0;
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentProjectFilter = button.dataset.filter || "all";
      applyProjectFilters();
    });
  });

  projectSearch?.addEventListener("input", () => {
    currentSearchQuery = projectSearch.value;
    applyProjectFilters();
  });

  skillJumpBtn?.addEventListener("click", () => {
    if (!activeSkillKeyword) return;
    currentProjectFilter = "all";
    currentSearchQuery = activeSkillKeyword;
    if (projectSearch) projectSearch.value = activeSkillKeyword;
    applyProjectFilters();
    document.querySelector("#work")?.scrollIntoView({ behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
    showToast(`Filtered work entries for “${activeSkillKeyword}”`);
  });

  /* Project Deep-Dive Modal */
  const openProjectModal = (card) => {
    if (!projectModal) return;
    const number = card.querySelector(".project-number")?.textContent || "ENTRY";
    const statusEl = card.querySelector(".status");
    const title = card.querySelector("h3")?.textContent || "Project details";
    const summary = card.querySelector(".project-summary")?.textContent || "";
    const context = card.querySelector(".project-context");
    const detailsSummary = card.querySelector(".project-details summary");
    const detailsList = card.querySelector(".project-details ul");
    const tags = card.querySelectorAll(".tag-row .tag");
    const repoLinks = [...card.querySelectorAll(".project-link")];

    document.querySelector("#project-modal-number").textContent = number;
    const statusWrap = document.querySelector("#project-modal-status");
    statusWrap.innerHTML = statusEl ? statusEl.outerHTML : "";
    document.querySelector("#project-modal-title").textContent = title;
    document.querySelector("#project-modal-summary").textContent = summary;
    document.querySelector("#project-modal-context").innerHTML = context ? context.innerHTML : "";

    const extraWrap = document.querySelector("#project-modal-extra");
    if (detailsList) {
      const heading = detailsSummary?.textContent?.trim()?.toUpperCase() || "DETAILED BREAKDOWN";
      extraWrap.innerHTML = `<p class="panel-index">${heading}</p><ul>${detailsList.innerHTML}</ul>`;
      extraWrap.hidden = false;
    } else {
      extraWrap.hidden = true;
      extraWrap.innerHTML = "";
    }

    const tagsWrap = document.querySelector("#project-modal-tags");
    tagsWrap.innerHTML = "";
    tags.forEach((t) => tagsWrap.appendChild(t.cloneNode(true)));

    const footerWrap = document.querySelector("#project-modal-footer");
    footerWrap.innerHTML = "";
    if (repoLinks.length > 0) {
      const linkGroup = document.createElement("div");
      linkGroup.className = "project-modal-footer-links";
      repoLinks.forEach((link, idx) => {
        const linkClone = link.cloneNode(true);
        linkClone.className = idx === 0 ? "button button-primary" : "button button-quiet";
        linkGroup.appendChild(linkClone);
      });
      footerWrap.appendChild(linkGroup);
    } else {
      const note = document.createElement("span");
      note.className = "project-footnote";
      note.style.margin = "0";
      note.textContent = "Documented concept / operational record — no public deployment claimed.";
      footerWrap.appendChild(note);
    }

    if (typeof projectModal.showModal === "function") projectModal.showModal();
    else projectModal.setAttribute("open", "");
  };

  projectCards.forEach((card) => {
    card.querySelector(".card-inspect-btn")?.addEventListener("click", () => openProjectModal(card));
  });

  /* 3D Architecture & Operational Workflow switcher, Projections, Inspector & Live Trace */
  const archMeta = {
    omnichannel: {
      badge: "LIVE PRODUCTION · WHATSAPP AI OMNICHANNEL · 5 TIERS",
      summary:
        "<strong>WhatsApp AI flow:</strong> Inbound personal WhatsApp DMs (text, image, voice note, quote) pass through Baileys v7 QR Bridge or Meta Cloud webhook into FastAPI + SQLite WAL (16-turn memory), invoke Gemini Multimodal AI with circuit-breaker fallback, and return live replies via <code>reply_jid</code> + Web Control Center &amp; 14-tool MCP.",
    },
    decoupled: {
      badge: "DECOUPLED · 5 SCULPTED TIERS · CLICK NODE OR TRACE",
      summary:
        "<strong>Decoupled flow:</strong> Vue 3 SPA sends stateless HTTP requests via Axios through Laravel Sanctum bearer-token middleware into PHP services and relational persistence.",
    },
    monolith: {
      badge: "MONOLITH · SINGLE BOUNDARY · 4 ROLE GATES",
      summary:
        "<strong>Monolith flow:</strong> AdminLTE / jQuery browser views render through CodeIgniter 3 MVC with session-based role guards (Admin, Promosi, Manager, Staff) directly backed by MySQL.",
    },
    operations: {
      badge: "OPERATIONAL WORKFLOW · PT AKM · SPREADSHEET PROCESS (NOT SOFTWARE)",
      summary:
        "<strong>Shop-floor workflow (not completed software):</strong> Peeled wood & waiting stock move across eight rotary machines, recorded per shift by grade and volume in operational spreadsheets and reconciled manually.",
    },
  };

  const archNodeSpecs = {
    wa_dm: {
      kicker: "INBOUND CHANNEL · WHATSAPP & SOCIAL DM",
      detail:
        "<strong>Personal 1-on-1 DM &amp; Media:</strong> Accepts text, quoted replies, disappearing/view-once messages, images, and OGG/Opus voice notes (&lt;= 4 MB) from WhatsApp users (<code>@s.whatsapp.net</code> &amp; <code>@lid</code>), plus Instagram &amp; TikTok events.",
    },
    wa_bridge: {
      kicker: "CONNECTION LAYER · BAILEYS V7 QR / META CLOUD API",
      detail:
        "<strong>Dual Connection Methods:</strong> Method A uses Node.js 20 + Baileys v7 Linked-Devices QR pairing (<code>127.0.0.1:8091</code>, strict DM filter skipping groups/channels, anti-flood 6 msg/30s). Method B accepts Meta Graph v21.0 webhooks verified with constant-time <code>X-Hub-Signature-256</code> HMAC-SHA256.",
    },
    fastapi_hub: {
      kicker: "ORCHESTRATOR & STATE · FASTAPI + SQLITE WAL",
      detail:
        "<strong>FastAPI Hub + SQLite WAL:</strong> Terminates HTTPS via Nginx HTTP/2, verifies Bearer / HMAC-SHA256 &amp; CSRF guards, loads 16-turn chat memory from 9 indexed WAL tables (without storing raw base64), and routes prompts via a shared <code>httpx</code> pool.",
    },
    gemini_ai: {
      kicker: "MULTIMODAL ENGINE · GEMINI INTERACTIONS API",
      detail:
        "<strong>Gemini Multimodal AI:</strong> Calls <code>v1beta/interactions</code> with inline <code>image</code> and <code>audio/ogg</code> inputs + 16-turn context, guarded by a 120s circuit breaker (<code>gemini-4-hydrogen</code> → <code>gemini-3.5-flash-lite</code>).",
    },
    wa_ops: {
      kicker: "DELIVERY & OBSERVABILITY · REPLY, WEB UI & 14 MCP TOOLS",
      detail:
        "<strong>Live Reply &amp; Control Center:</strong> Sends replies back through <code>reply_jid</code>, exposes Web Dashboard (<code>apicustom.irwansyah-saja.id</code>), WA admin slash commands, IG/TikTok Traffic Analytics, Google Suite OAuth 2.0, and 14 MCP tools.",
    },
    vue: {
      kicker: "PRESENTATION · VUE 3.2.13 SPA",
      detail:
        "<strong>Vue 3 Single-Page App:</strong> Owns client views, local UI state, and protected route transitions while keeping presentation decoupled from PHP backend services.",
    },
    axios: {
      kicker: "TRANSPORT · AXIOS HTTP CLIENT",
      detail:
        "<strong>Axios Request Layer:</strong> Dispatches JSON REST calls and attaches bearer tokens; requires clear XSS hygiene when tokens are persisted in browser local storage.",
    },
    laravel: {
      kicker: "AUTH / ROUTES · LARAVEL 10 + SANCTUM",
      detail:
        "<strong>Laravel API + Sanctum:</strong> Authenticates stateless bearer tokens on protected routes and documents the REST API surface with OpenAPI / L5 Swagger.",
    },
    services: {
      kicker: "APPLICATION · PHP SERVICES + PHPUNIT 10",
      detail:
        "<strong>Backend Services:</strong> Encapsulates business logic, input validation, and test-verifiable application rules before hitting persistence.",
    },
    database: {
      kicker: "PERSISTENCE · RELATIONAL DATABASE",
      detail:
        "<strong>Relational Data Store:</strong> Stores normalized records and enforces referential integrity; vendor is intentionally left unspecified where undocumented.",
    },
    adminlte: {
      kicker: "INTERFACE · ADMINLTE + JQUERY",
      detail:
        "<strong>Server-Rendered Views:</strong> AdminLTE and jQuery render operational forms and tables directly from the CodeIgniter application boundary.",
    },
    codeigniter: {
      kicker: "ONE APPLICATION · CODEIGNITER 3.1.9 MVC",
      detail:
        "<strong>CodeIgniter 3 MVC Core:</strong> Consolidates routing, controllers, models, and views into one straightforward deployable unit for defined operational teams.",
    },
    roles: {
      kicker: "ACCESS CONTROL · SESSION + 4 ROLES",
      detail:
        "<strong>Role Gates:</strong> Session authentication enforces four documented roles — <em>Admin</em> (CRUD/users), <em>Promosi</em> (catalog/assets), <em>Manager</em> (reports/approvals), and <em>Staff</em> (materials/orders).",
    },
    mysql: {
      kicker: "PERSISTENCE · MYSQL",
      detail:
        "<strong>MySQL Database:</strong> Directly queried by CodeIgniter models for business records, inventory attributes, and order workflows.",
    },
    intake: {
      kicker: "OPERATIONS · RAW MATERIAL & WAITING STOCK",
      detail:
        "<strong>Peeled Wood & Staging Stock:</strong> Tracks incoming peeled wood and material waiting for rotary processing — the starting point for volume and stock balance.",
    },
    rotaries: {
      kicker: "SHOP FLOOR · EIGHT ROTARY MACHINES (PT AKM)",
      detail:
        "<strong>8 Rotary Processing Lines:</strong> Shift-by-shift production input/output, wood grades, and volumes recorded across eight rotary machines in an operational manufacturing role.",
    },
    spreadsheet: {
      kicker: "REPORTING · SPREADSHEET WORKFLOW (NOT COMPLETED SOFTWARE)",
      detail:
        "<strong>Manual Shift & Formula Reconciliation:</strong> Current spreadsheet-supported reporting highlights manual-entry risks, recalculation drift, and where proposed validation/audit trails could help.",
    },
  };

  const traceMessages = {
    omnichannel: {
      req: {
        wa_dm: "1/5 IN → Customer sends WhatsApp DM (text, image, or voice note)",
        wa_bridge: "2/5 IN → Baileys v7 QR Bridge filters 1-on-1 DM, downloads media <=4MB & checks anti-flood",
        fastapi_hub: "3/5 IN → FastAPI verifies Bearer/HMAC & loads 16-turn chat memory from SQLite WAL",
        gemini_ai: "4/5 AI → Gemini Interactions API reads text + inline image/audio (with circuit breaker)",
        wa_ops: "5/5 OPS → Orchestrator formats reply, logs metrics & syncs Web Dashboard / MCP",
      },
      res: {
        wa_ops: "OUT ← Reply queued with resolved reply_jid (@lid safe) & audit record",
        gemini_ai: "OUT ← Multimodal AI output cleared with zero base64 persisted to SQLite",
        fastapi_hub: "OUT ← FastAPI dispatches outbound payload over localhost Bearer bridge",
        wa_bridge: "OUT ← Baileys v7 / Meta Cloud API transmits live WhatsApp message",
        wa_dm: "OUT ← Customer receives contextual AI reply in real time",
      },
    },
    decoupled: {
      req: {
        vue: "1/5 REQ → Vue 3 SPA dispatches user action",
        axios: "2/5 REQ → Axios attaches Bearer token header",
        laravel: "3/5 REQ → Laravel Sanctum verifies route access",
        services: "4/5 REQ → PHP Service validates & builds query",
        database: "5/5 REQ → Relational DB executes transaction",
      },
      res: {
        database: "RES ← Relational DB returns verified rows",
        services: "RES ← Service formats OpenAPI JSON payload",
        laravel: "RES ← Laravel API signs HTTP 200 response",
        axios: "RES ← Axios resolves promise to client store",
        vue: "RES ← Vue 3 SPA updates reactive view",
      },
    },
    monolith: {
      req: {
        adminlte: "1/4 REQ → AdminLTE / jQuery submits browser request",
        codeigniter: "2/4 REQ → CodeIgniter MVC routes to controller",
        roles: "3/4 REQ → Session checks role gate (Admin/Promosi/Manager/Staff)",
        mysql: "4/4 REQ → Model executes relational query on MySQL",
      },
      res: {
        mysql: "RES ← MySQL returns result set",
        roles: "RES ← Role-filtered dataset cleared for view",
        codeigniter: "RES ← CodeIgniter renders server-side HTML view",
        adminlte: "RES ← AdminLTE updates browser interface",
      },
    },
    operations: {
      req: {
        intake: "1/3 FLOW → Peeled wood & waiting stock logged at intake",
        rotaries: "2/3 FLOW → Input/output, grades & volumes tracked across 8 rotary machines",
        spreadsheet: "3/3 FLOW → Shift records entered into operational spreadsheets",
      },
      res: {
        spreadsheet: "CHECK ← Formulas flag discrepancies & stock reconciliation gaps",
        rotaries: "CHECK ← Shift output re-verified against rotary logs",
        intake: "CHECK ← Remaining material stock balanced for next shift",
      },
    },
  };

  const updateInspectorUI = (nodeId) => {
    const spec = archNodeSpecs[nodeId];
    if (!spec) return;
    if (archNodeKicker) archNodeKicker.textContent = spec.kicker;
    if (archNodeDetail) archNodeDetail.innerHTML = spec.detail;
    archNodePills.forEach((pill) => {
      const active = pill.dataset.archNode === nodeId;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
  };

  const switchArchPattern = (pattern) => {
    const safePattern =
      pattern === "decoupled" || pattern === "monolith" || pattern === "operations" ? pattern : "omnichannel";
    archSwitchButtons.forEach((item) => {
      const isActive = item.dataset.archPattern === safePattern;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });
    archNodePills.forEach((pill) => {
      pill.hidden = pill.dataset.nodePattern !== safePattern;
    });
    const info = archMeta[safePattern];
    if (info) {
      if (archBadge) archBadge.textContent = info.badge;
      if (archLegendSummary) archLegendSummary.innerHTML = info.summary;
    }
    if (archTraceStatus) {
      archTraceStatus.textContent = "Idle — click “Trace flow” to animate a live round-trip traversal.";
      archTraceStatus.classList.remove("is-live");
    }
    window.dispatchEvent(new CustomEvent("portfolio:archpattern", { detail: { pattern: safePattern } }));
    const defaultNode =
      safePattern === "omnichannel"
        ? "fastapi_hub"
        : safePattern === "decoupled"
          ? "laravel"
          : safePattern === "monolith"
            ? "codeigniter"
            : "rotaries";
    updateInspectorUI(defaultNode);
  };

  archSwitchButtons.forEach((button) => {
    button.addEventListener("click", () => switchArchPattern(button.dataset.archPattern));
  });

  const setArchProjectionUI = (proj) => {
    archProjButtons.forEach((b) => {
      const active = b.dataset.archProj === proj;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  };

  archProjButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const proj = btn.dataset.archProj || "perspective";
      setArchProjectionUI(proj);
      window.dispatchEvent(new CustomEvent("portfolio:archprojection", { detail: { projection: proj } }));
    });
  });

  archZoomInBtn?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("portfolio:archzoom", { detail: { delta: 0.16 } }));
  });
  archZoomOutBtn?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("portfolio:archzoom", { detail: { delta: -0.16 } }));
  });

  archNodePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const nodeId = pill.dataset.archNode;
      if (!nodeId) return;
      updateInspectorUI(nodeId);
      window.dispatchEvent(new CustomEvent("portfolio:archnodeselect", { detail: { nodeId } }));
    });
  });

  window.addEventListener("portfolio:archnodechange", (event) => {
    if (event.detail?.nodeId) updateInspectorUI(event.detail.nodeId);
  });

  archTraceButton?.addEventListener("click", () => {
    if (root.dataset["3d"] === "off") {
      set3DEffects(true);
    }
    window.dispatchEvent(new CustomEvent("portfolio:archtrace"));
    if (archTraceStatus) {
      archTraceStatus.textContent = "Tracing live 3D packet flow…";
      archTraceStatus.classList.add("is-live");
    }
  });

  window.addEventListener("portfolio:archtracestep", (event) => {
    const { pattern, phase, nodeId } = event.detail || {};
    if (!archTraceStatus) return;
    if (phase === "done") {
      archTraceStatus.textContent = "Trace complete — round-trip verified across reference boundary.";
      archTraceStatus.classList.remove("is-live");
      return;
    }
    const msg = traceMessages[pattern]?.[phase]?.[nodeId];
    if (msg) {
      archTraceStatus.textContent = msg;
      archTraceStatus.classList.add("is-live");
    }
  });

  archResetButton?.addEventListener("click", () => {
    setArchProjectionUI("perspective");
    window.dispatchEvent(new CustomEvent("portfolio:archreset"));
    showToast("3D projection camera reset");
  });

  /* Interactive Engineering Principles Accordion */
  document.querySelectorAll(".principle-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".principle-item");
      const detail = item?.querySelector(".principle-practice");
      const icon = trigger.querySelector(".principle-toggle-icon");
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      trigger.setAttribute("aria-expanded", String(!isExpanded));
      item?.classList.toggle("is-open", !isExpanded);
      if (detail) detail.hidden = isExpanded;
      if (icon) icon.textContent = isExpanded ? "+" : "−";
    });
  });

  /* One-click Copy Helper (Email + Sandbox Demo Credentials) */
  const copyText = async (value, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label}: ${value}`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(`${label}: ${value}`);
    }
    emitPulse(0.5, 0.25);
  };
  const copyEmail = () => copyText(copyEmailBtn?.dataset.email || "nigun1998@gmail.com", "Email copied");
  copyEmailBtn?.addEventListener("click", copyEmail);

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.copy || "";
      const lbl = btn.dataset.copyLabel || "Copied";
      if (val) copyText(val, `${lbl} copied`);
    });
  });

  /* Command Palette (Ctrl+K / /) */
  const commands = [
    { label: "Jump to Home & 3D Core", hint: "Section 00", group: "Navigate", run: () => jumpTo("#home") },
    { label: "Jump to About", hint: "Section 01", group: "Navigate", run: () => jumpTo("#about") },
    { label: "Jump to Experience", hint: "Section 02", group: "Navigate", run: () => jumpTo("#experience") },
    { label: "Jump to Expertise & Skills", hint: "Section 03", group: "Navigate", run: () => jumpTo("#expertise") },
    { label: "Open Omnichannel AI Hub Control Center (WhatsApp AI)", hint: "apicustom.irwansyah-saja.id", group: "Live Systems", run: () => window.open("https://apicustom.irwansyah-saja.id/", "_blank", "noopener,noreferrer") },
    { label: "Jump to WhatsApp Auto-Reply Flow & Connection Methods", hint: "Architecture 01", group: "Live Systems", run: () => jumpTo("#whatsapp-ai-architecture") },
    { label: "Jump to Live Sandbox Showcase (Vue 3 + Laravel 10)", hint: "Sandbox", group: "Sandbox", run: () => jumpTo("#sandbox-showcase") },
    { label: "Open FrontendApp Sandbox (Vue 3 SPA)", hint: "frontend.irwansyah-saja.id", group: "Sandbox", run: () => window.open("https://frontend.irwansyah-saja.id/", "_blank", "noopener,noreferrer") },
    { label: "Open BackendApp Swagger API Docs", hint: "backend.irwansyah-saja.id", group: "Sandbox", run: () => window.open("https://backend.irwansyah-saja.id/api/documentation", "_blank", "noopener,noreferrer") },
    { label: "Copy Sandbox Demo Email (user1@example.com)", hint: "Demo login", group: "Sandbox", run: () => copyText("user1@example.com", "Sandbox demo email copied") },
    { label: "Jump to Selected Work (14 entries)", hint: "Section 04", group: "Navigate", run: () => jumpTo("#work") },
    { label: "Jump to 3D Architecture Viewer", hint: "Section 05", group: "Navigate", run: () => jumpTo("#architecture") },
    { label: "Jump to Engineering Principles", hint: "Section 06", group: "Navigate", run: () => jumpTo("#principles") },
    { label: "Jump to Education & Contact", hint: "Section 07–08", group: "Navigate", run: () => jumpTo("#contact") },
    {
      label: "Hero 3D: Explode / Stack Architecture Layers",
      hint: "Three.js",
      group: "3D Actions",
      run: () => {
        jumpTo("#home");
        window.dispatchEvent(new CustomEvent("portfolio:heroexplode"));
      },
    },
    {
      label: "Hero 3D: Toggle Isometric CAD Projection",
      hint: "Ortho / Persp",
      group: "3D Actions",
      run: () => {
        jumpTo("#home");
        heroProjBtn?.click();
      },
    },
    {
      label: "3D Viewer: Simulate Live Flow Trace",
      hint: "Three.js",
      group: "3D Actions",
      run: () => {
        jumpTo("#architecture");
        window.setTimeout(() => archTraceButton?.click(), 220);
      },
    },
    {
      label: "3D Viewer: WhatsApp AI Omnichannel Hub",
      hint: "Model 01",
      group: "3D Actions",
      run: () => {
        jumpTo("#architecture");
        switchArchPattern("omnichannel");
      },
    },
    {
      label: "3D Viewer: Vue 3 + Laravel REST API",
      hint: "Model 02",
      group: "3D Actions",
      run: () => {
        jumpTo("#architecture");
        switchArchPattern("decoupled");
      },
    },
    {
      label: "3D Viewer: CodeIgniter 3 + MySQL Monolith",
      hint: "Model 03",
      group: "3D Actions",
      run: () => {
        jumpTo("#architecture");
        switchArchPattern("monolith");
      },
    },
    {
      label: "3D Viewer: PT AKM · 8 Rotary Operational Workflow",
      hint: "Model 04",
      group: "3D Actions",
      run: () => {
        jumpTo("#architecture");
        switchArchPattern("operations");
      },
    },
    {
      label: "Filter Work: Verified & Live Systems Only",
      hint: "5 entries",
      group: "Filters",
      run: () => {
        currentProjectFilter = "verified";
        currentSearchQuery = "";
        if (projectSearch) projectSearch.value = "";
        applyProjectFilters();
        jumpTo("#work");
      },
    },
    {
      label: "Filter Work: Operational Case Study (PT AKM)",
      hint: "Case study",
      group: "Filters",
      run: () => {
        currentProjectFilter = "operational";
        currentSearchQuery = "";
        if (projectSearch) projectSearch.value = "";
        applyProjectFilters();
        jumpTo("#work");
      },
    },
    {
      label: "Toggle Dark / Light Theme",
      hint: "Appearance",
      group: "Preferences",
      run: () => themeToggle?.click(),
    },
    {
      label: "Toggle Three.js 3D Effects",
      hint: "Performance",
      group: "Preferences",
      run: () => effectsToggle?.click(),
    },
    {
      label: "Copy Email (nigun1998@gmail.com)",
      hint: "Clipboard",
      group: "Contact",
      run: () => copyEmail(),
    },
  ];

  function jumpTo(selector) {
    document.querySelector(selector)?.scrollIntoView({ behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
  }

  let filteredCmds = [...commands];
  let selectedCmdIdx = 0;

  const renderCommands = () => {
    if (!cmdList) return;
    cmdList.innerHTML = "";
    if (filteredCmds.length === 0) {
      const empty = document.createElement("li");
      empty.className = "cmd-empty";
      empty.textContent = "No matching commands.";
      cmdList.appendChild(empty);
      return;
    }
    filteredCmds.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.role = "option";
      li.className = `cmd-item${idx === selectedCmdIdx ? " is-selected" : ""}`;
      li.setAttribute("aria-selected", String(idx === selectedCmdIdx));
      li.innerHTML = `<span class="cmd-item-main"><small>${cmd.group}</small><strong>${cmd.label}</strong></span><span class="cmd-item-hint">${cmd.hint}</span>`;
      li.addEventListener("mouseenter", () => {
        selectedCmdIdx = idx;
        renderCommands();
      });
      li.addEventListener("click", () => {
        closeDialog(cmdDialog);
        cmd.run();
      });
      cmdList.appendChild(li);
    });
  };

  const closeDialog = (dlg) => {
    if (!dlg) return;
    if (typeof dlg.close === "function" && dlg.open) dlg.close();
    else dlg.removeAttribute("open");
  };

  const openCommandPalette = () => {
    if (!cmdDialog) return;
    if (cmdInput) cmdInput.value = "";
    filteredCmds = [...commands];
    selectedCmdIdx = 0;
    renderCommands();
    if (typeof cmdDialog.showModal === "function") cmdDialog.showModal();
    else cmdDialog.setAttribute("open", "");
    cmdInput?.focus();
  };

  cmdOpenBtn?.addEventListener("click", openCommandPalette);

  cmdInput?.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCmds = commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q),
    );
    selectedCmdIdx = 0;
    renderCommands();
  });

  cmdInput?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredCmds.length) {
        selectedCmdIdx = (selectedCmdIdx + 1) % filteredCmds.length;
        renderCommands();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredCmds.length) {
        selectedCmdIdx = (selectedCmdIdx - 1 + filteredCmds.length) % filteredCmds.length;
        renderCommands();
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeDialog(cmdDialog);
    } else if (event.key === "Enter" && filteredCmds[selectedCmdIdx]) {
      event.preventDefault();
      const action = filteredCmds[selectedCmdIdx];
      closeDialog(cmdDialog);
      action.run();
    }
  });

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => closeDialog(btn.closest("dialog")));
  });

  [cmdDialog, projectModal].forEach((dlg) => {
    dlg?.addEventListener("click", (event) => {
      if (event.target === dlg) closeDialog(dlg);
    });
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (cmdDialog?.open) closeDialog(cmdDialog);
      else openCommandPalette();
      return;
    }
    const targetTag = event.target?.tagName;
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      targetTag !== "INPUT" &&
      targetTag !== "TEXTAREA" &&
      !cmdDialog?.open &&
      !projectModal?.open
    ) {
      event.preventDefault();
      openCommandPalette();
      return;
    }
    if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });

  /* Restrained 3D perspective tilt + specular cursor light + subtle magnetic primary CTA */
  const finePointer = window.matchMedia("(pointer: fine)");
  if (finePointer.matches) {
    document.querySelectorAll(".tilt-surface").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        if (root.dataset["3d"] !== "on" || reducedMotionQuery.matches) return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 6.5;
        const ry = (px - 0.5) * 6.5;
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(960px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });

    document.querySelectorAll(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        if (root.dataset["3d"] !== "on" || reducedMotionQuery.matches) return;
        const rect = el.getBoundingClientRect();
        const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
        const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 6;
        el.style.transform = `translate(${dx.toFixed(1)}px, ${(dy - 2).toFixed(1)}px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });
  }

  /* Active section observer + reveal observer + spatial rail sync */
  if ("IntersectionObserver" in window) {
    const observedSections = [...document.querySelectorAll("main section[id]")];
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
          railDots.forEach((dot) => {
            const active = dot.dataset.rail === id;
            dot.classList.toggle("is-active", active);
            if (active) dot.setAttribute("aria-current", "location");
            else dot.removeAttribute("aria-current");
          });
          window.dispatchEvent(new CustomEvent("portfolio:sectionchange", { detail: { id } }));
        });
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    observedSections.forEach((section) => sectionObserver.observe(section));

    const revealElements = [...document.querySelectorAll(".reveal")];
    if (reducedMotionQuery.matches) {
      revealElements.forEach((el) => el.classList.add("is-revealed"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
      );
      revealElements.forEach((el) => revealObserver.observe(el));
    }
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-revealed"));
  }

  /* Scroll progress bar + back-to-top visibility */
  let scrollScheduled = false;
  const updateScrollUI = () => {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (backToTop) backToTop.classList.toggle("is-visible", scrollTop > 520);
    scrollScheduled = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      window.requestAnimationFrame(updateScrollUI);
    },
    { passive: true },
  );
  updateScrollUI();

  if (yearOutput) yearOutput.textContent = String(new Date().getFullYear());
})();

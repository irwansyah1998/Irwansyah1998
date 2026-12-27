# Portfolio documentation

## Overview

This repository is the GitHub profile repository for Indra Gunawan Ardiansyah. A self-contained, zero-build static portfolio with interactive Three.js 3D visualization lives in [`site/`](site/). Its purpose is to present professional experience, operational knowledge, technical skills, public source projects, reference architectures, and future engineering interests with explicit boundaries between verified work and concepts.

## Requirements

- A modern browser with ES Modules and WebGL support for the interactive Three.js 3D scenes, filtering, and saved preferences. Core content remains readable without JavaScript or WebGL.
- Python 3 is optional and needed only for the documented local HTTP server and validator.
- No npm, bundler, Composer, environment variables, or third-party runtime CDN requests are required (Three.js r172 is vendored locally in `site/vendor/`).

## Local development

From the repository root:

```powershell
python -m http.server 4173 --directory site
```

Visit `http://localhost:4173`. HTML, CSS, JavaScript, and the vendored Three.js ES module are served directly as static files over HTTP so ES module imports work cleanly without a build step.

Validate local file references, Three.js assets, accessibility hooks, and WCAG AA design-token contrast contracts:

```powershell
python scripts/validate_site.py
```

## Site architecture

- `site/index.html` owns the semantic content, section structure, skill domains, project status taxonomy, metadata, accessible static architecture diagrams, and Three.js stage containers (`#bg-canvas`, `#hero-canvas`, `#arch-canvas`).
- `site/styles.css` provides the tokenized dark/light design system (≥ 4.5:1 WCAG AA contrast across key foreground/surface pairs), frosted-glass architectural surfaces, 3D hover tilt/sheen treatment, responsive layouts, focus treatment, and `prefers-reduced-motion` / `data-3d="off"` behavior.
- `site/script.js` implements theme switching and persistence, the **3D** effects toggle, mobile menu, hero 3D mode controls, skill domain filtering, project status filtering/counts, 3D architecture topology switching, restrained 3D card tilt, scroll progress/reveal, active section indication, and back-to-top navigation.
- `site/three-scene.js` (ES module) imports `./vendor/three.module.min.js` and orchestrates three synchronized WebGL scenes:
  1. **Ambient Architectural Blueprint (`#bg-canvas`)** — custom GLSL dual-scale CAD grid wave shader + pointer gravity well + shockwave ripples + soft circular depth particles.
  2. **Hero Full-Stack 3D Stack Projection (`#hero-canvas`)** — sculpted 3-layer engineering stack (Frontend UI Glass Viewport, Octagonal API Gateway & Sanctum Shield, Relational Database + 8-Rotary Operational Ring), vertical animated data-bus columns, `Perspective / Isometric CAD` dual-camera toggle, zoom `+/−`, layer explode/stack choreography, and Three.js raycast clicking.
  3. **3D Architecture & Operational Workflow Viewer (`#arch-canvas`)** — distinct sculpted 3D component models for three documented systems (`01 Vue 3 + Laravel REST API`, `02 CodeIgniter 3 + MySQL Monolith`, and `03 PT AKM · 8 Rotary Workflow` clearly labeled as an operational spreadsheet workflow, not completed software), featuring directional 3D conduit arrowheads, `3D Orbit / Isometric CAD / Top Plan` projections, camera auto-focus on clicked nodes, live hover tooltips, and animated round-trip flow tracing.
- `site/vendor/` contains the locally vendored Three.js r172 ES modules (`three.module.min.js`, `three.core.min.js`) and its MIT license (`THREE-LICENSE.txt`).
- `site/assets/` contains the first-party SVG favicon and social-preview artwork.
- `docs/ARCHITECTURE.md` documents the portfolio 3D implementation and the two referenced application architecture patterns.

No router is needed for a single-page portfolio. The page has no data service or form backend. Project disclosures and architecture models are local and static, so they cannot silently fail due to a missing API.

## Interaction contracts

- **Theme toggle** updates `html[data-theme]`, accessible labels, `meta[name="theme-color"]`, dispatches `portfolio:themechange` so all Three.js scenes transition palettes cleanly, and stores only the theme name under `portfolio-theme`.
- **3D effects toggle** updates `html[data-3d]` (`on` / `off`), `aria-pressed`, dispatches `portfolio:3dchange` to pause or resume all WebGL render loops, reveals clean non-3D fallbacks when off, and stores only `on`/`off` under `portfolio-3d`. Under `prefers-reduced-motion: reduce`, Three.js remains visible in calm low-motion mode while CSS transitions and card tilt are minimized.
- **Hero 3D stage** supports pointer drag-to-orbit with damping, direct Three.js raycast clicking on the central core (toggle exploded/assembled view) and orbiting satellites, live orbital telemetry (`θ` / `φ`), and three keyboard-accessible mode buttons (`01 Observe`, `02 Design`, `03 Build`) using `aria-pressed`.
- **Skill domain filter & spotlight** uses `data-skill-group` on capability panels with `aria-pressed` state, plus clickable skill buttons that display documented portfolio context and jump directly to matching project entries.
- **Project filters, search & detail modal** use `data-status` on the 11 project cards combined with live keyword search (`#project-search`) and an accessible deep-dive `<dialog>` (`#project-modal`); all 11 cards remain in the DOM when filtered.
- **3D Architecture topology viewer** switches between `decoupled` and `monolith` reference patterns via `aria-pressed` controls, supports Three.js raycast clicking/hovering on individual 3D nodes, synchronized tier inspector pills, a live **"Trace request"** animated round-trip simulation, drag rotation, and a `Reset` action, paired with complete semantic HTML diagrams below.
- **Command palette (`Ctrl+K` / `/`) & contact utilities** provide keyboard-first section navigation, 3D scene triggers, project filtering, theme/3D toggles, and one-click clipboard copy for `nigun1998@gmail.com` with live toast feedback.
- **Resource discipline**: offscreen canvases (`#hero-canvas`, `#arch-canvas`) pause via `IntersectionObserver`, all render loops pause when `document.hidden` is true, device pixel ratio is capped at `2`, and WebGL initialization errors set `html[data-webgl="unavailable"]` cleanly.
- **Mobile navigation** exposes `aria-expanded`, opens by button, closes on Escape, outside click, or link selection, and returns focus on Escape.

## Content verification and status policy

- Owner-provided employment, education, operational workflow, and skill context is presented without adding clients, quantified results, or IT responsibilities to the PT AKM role.
- `TugasAkhir` and `SiMadik` source repositories are public. No running deployment was verified. The SiMadik repository carries a custom restrictive license.
- Indra Metered Connection, P2P Chat, Android Memory Inspector, and Floating Auto-Tap are labeled with unverified implementation/prototype/concept status. Remaining forward-looking work is labeled research or future concept.
- The operational stock-control story describes an existing spreadsheet-supported workflow, not an already completed enterprise application.
- The CIF concept intentionally does not define a file format.
- Contact is limited to the email address and GitHub profile supplied by the owner; no unverified social accounts or availability claims are published.
- Certificate names, credential IDs, registration numbers, and dates not supplied by the owner are not invented.

## SEO and metadata

The document has a unique title, description, author, Open Graph title/description/PNG image dimensions/alt text, Twitter summary card metadata, language, and favicon. The repository has no verified deployed origin, so it intentionally has no canonical link, production `og:url`, production sitemap, or domain-specific robots rules. The Open Graph artwork is an absolute raw-repository asset URL; it is not a claim that the portfolio itself is live. Revisit metadata if a public domain is configured.

## Deployment

The contents of `site/` (including `site/vendor/` and `site/assets/`) are the static production files. Publish `site/` as the static host's document root over HTTP/HTTPS (not `file://`) so ES modules load properly.

A ready-to-run Linux VPS deployment kit targeting **`vps.irwansyah-saja.id`** is provided in [`deploy/vps/`](deploy/vps/) with step-by-step instructions in [`docs/VPS-DEPLOYMENT.md`](docs/VPS-DEPLOYMENT.md) (Nginx and Apache configs, `install-vps.sh`, `update-vps.sh`, and Windows SSH deployer `deploy-from-local.ps1`). The installer publishes only `site/` into `/var/www/vps.irwansyah-saja.id/public` while keeping source files in `/opt/irwansyah-portfolio`. Remote live deployment must be executed and verified by the server owner before claiming the URL as verified live.

## Security and privacy

There are no third-party network requests at runtime, credentials, API requests, analytics, or forms. Three.js r172 is vendored locally with its MIT license preserved. Browser local storage contains only optional UI preferences (`portfolio-theme` and `portfolio-3d`). External links opened in another browsing context set `rel="noopener noreferrer"`. The website does not make claims about the security posture of external linked projects.

## Known limitations and next steps

- Formal Lighthouse/Core Web Vitals and assistive-technology audits should be measured against a deployed origin and target mobile/desktop hardware before reporting measured production metrics.
- The social-preview PNG is rendered from a first-party SVG source; regenerate it if that artwork changes.
- No public website, production URL, live demos, certificate IDs, or project screenshots are available in this repository.
- If adding any contact form, first configure a real receiving service and provide success/error behavior and privacy disclosures.

## Change record

See [CHANGELOG.md](CHANGELOG.md) for the current revision summary.

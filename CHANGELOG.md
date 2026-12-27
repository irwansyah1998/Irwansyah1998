# Changelog

## Unreleased

### Three.js 3D Web Portfolio & Skill Synchronization
- Upgraded the static portfolio in `site/` into an elegant, modern Three.js 3D interactive web experience while preserving zero-build static hosting and zero external runtime CDN requests.
- Vendored Three.js r172 (`site/vendor/three.module.min.js`, `site/vendor/three.core.min.js`, and MIT `site/vendor/THREE-LICENSE.txt`).
- Added `site/three-scene.js` powering three theme-synchronized WebGL scenes:
  - Full-viewport ambient CAD blueprint field with a custom GLSL dual-scale major/minor wave-grid shader, pointer gravity well, shockwave ripples, section-reactive atmosphere, scroll-choreographed camera glide, and depth constellations.
  - Interactive Hero Full-Stack 3D Stack Projection depicting sculpted Frontend UI, API/Sanctum Gateway, and Relational DB + 8-Rotary Operational layers connected by live vertical data buses, with `Perspective / Isometric CAD` dual-camera projection, zoom controls, vertical explode/stack mode, raycast clicking, and live orbital telemetry.
  - Interactive 3D Architecture & Operational Workflow Viewer with distinct sculpted 3D hardware/software component icons, directional conduit arrowheads, `3D Orbit / Isometric CAD / Top Plan` projections, camera auto-focus on clicked nodes, floating hover tooltips, animated **Trace flow** simulations, and three selectable models (`01 Vue 3 + Laravel REST API`, `02 CodeIgniter 3 + MySQL Monolith`, and `03 PT AKM · 8 Rotary Workflow` clearly labeled as an operational spreadsheet process, not completed software).
- Added keyboard-first **Command Palette** (`Ctrl+K` / `/`), live project keyword search, accessible project deep-dive modal (`<dialog>`), clickable skill spotlight cross-linking into `#work`, expandable engineering-principle practice notes, right-edge desktop spatial section rail, and one-click email copy with live toast notifications.
- Added frosted-glass architectural surfaces, restrained 3D perspective card tilt with cursor specular sheen, top scroll progress indicator, smooth scroll-reveal animations, and a dedicated **3D** effects toggle respecting `prefers-reduced-motion` and WebGL fallback states.
- Updated and synchronized technical skills across `site/index.html`, `README.md`, `Documentation.md`, and `docs/ARCHITECTURE.md` (adding Three.js, WebGL, GLSL Shaders, and 3D UI & Motion alongside harmonized backend, database, infrastructure, operational, mobile exploration, and desktop/multi-runtime research areas) with interactive skill domain filters.
- Added production Linux VPS installation & deployment kit for `vps.irwansyah-saja.id` in `deploy/vps/` (Nginx & Apache configs with CSP/gzip/caching, idempotent `install-vps.sh`, `update-vps.sh`, and Windows SSH helper `deploy-from-local.ps1`) plus `docs/VPS-DEPLOYMENT.md`.
- Extended `scripts/validate_site.py` to validate the vendored Three.js ES modules, 3D scene module, 3D toggle control, canvas landmarks, and skill domain controls while keeping all WCAG AA `>= 4.5:1` contrast checks intact.

### Initial Portfolio Reconstruction
- Replaced the profile-only README presentation with repository and portfolio instructions while retaining the existing root assets.
- Added a responsive, dependency-free single-page portfolio with dark/light themes, keyboard-friendly mobile navigation, project status filtering, and back-to-top navigation.
- Added accurate experience, skill, education, project, contact, engineering-principle, and architecture sections with verified status labels and explicit limitations.
- Added a custom first-party SVG favicon, SVG/PNG social-preview artwork, and search/social metadata.
- Added repository audit and architecture documents and an optional standard-library static-site validator.
- No deployment, hosting workflow, or repository-wide license were added.

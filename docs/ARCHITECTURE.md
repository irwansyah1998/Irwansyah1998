# Portfolio and reference architecture notes

## Portfolio site

```text
Browser (same-origin static HTTP, no build step)
  ├─ site/index.html               semantic content, skill/project data, 3D stages
  ├─ site/styles.css               WCAG AA dark/light tokens, glass surfaces, 3D tilt, responsive layout
  ├─ site/script.js                UI state, theme/3D toggles, filters, card tilt, custom event bus
  ├─ site/three-scene.js           Three.js ES module (ambient field, hero sculpture, 3D topology viewer)
  ├─ site/vendor/
  │   ├─ three.module.min.js       vendored Three.js r172 ES module (no external CDN)
  │   ├─ three.core.min.js         vendored Three.js r172 core module
  │   └─ THREE-LICENSE.txt         MIT License
  └─ site/assets/*                 first-party favicon and social-preview artwork
```

The browser loads all static files from the same origin. There is no API, server-side rendering, npm build pipeline, tracking, or contact backend. Core portfolio content lives directly in semantic HTML; `script.js` coordinates progressive enhancements and emits lightweight `CustomEvent` messages (`portfolio:themechange`, `portfolio:3dchange`, `portfolio:heromode`, `portfolio:archpattern`, `portfolio:archreset`) consumed by `three-scene.js`.

## Three.js 3D scene architecture & lifecycle

`site/three-scene.js` manages three focused WebGL scenes with strict resource boundaries:

1. **Ambient Spatial Blueprint (`#bg-canvas`)** — fixed background canvas running a custom GLSL dual-scale CAD grid shader with pointer gravity well, click/action shockwave ripples, section-reactive spatial mood shifts, and soft circular particle constellations.
2. **Hero Full-Stack 3D Projection (`#hero-canvas`)** — sculpted 3-layer stack (*03 Web UI & Three.js Viewport* → *02 Octagonal API Gateway & Sanctum Shield* → *01 Relational DB & 8-Rotary Operational Ring*), animated vertical data-bus rails, `Perspective / Isometric CAD` dual-camera switcher, zoom controls, vertical explode/stack choreography with floating 3D badges, and raycast click/hover across layers and phase satellites.
3. **3D Architecture & Operational Workflow Viewer (`#arch-canvas`)** — sculpted component models toggling across `01 Vue 3 + Laravel REST API`, `02 CodeIgniter 3 + MySQL Monolith`, and `03 PT AKM · 8 Rotary Workflow` (explicitly marked as a current spreadsheet-supported operational workflow, not completed software), featuring directional 3D arrowheads on conduits, `3D Orbit / Isometric CAD / Top Plan` projections, camera auto-focus on node selection, live floating hover tooltips, and animated **"Trace flow"** round-trip simulations.

### Performance and graceful degradation contracts

- Pixel ratio is capped at `Math.min(window.devicePixelRatio, 2)` with `ACESFilmicToneMapping` and `SRGBColorSpace`.
- Offscreen 3D stages (`#hero-canvas` and `#arch-canvas`) pause automatically via `IntersectionObserver`.
- All WebGL animation frames stop when `document.hidden` becomes true (`visibilitychange`) or when `html[data-3d="off"]`.
- `prefers-reduced-motion: reduce` scales autonomous WebGL animation speed down to a calm low-motion mode, disables scroll reveals and 3D card tilt, and visitors can disable WebGL entirely at any time via the `3D` header control to reveal the static CSS architectural fallback in the hero and the full semantic flow diagrams in the architecture section.
- If WebGL context initialization fails, `html[data-webgl="unavailable"]` is set automatically so fallbacks appear cleanly without breaking page layout or controls.

## State and accessibility contracts

- CSS custom properties define dark/light design tokens; `data-theme` on `<html>` selects the palette and keeps all tested foreground/surface pairs at `>= 4.5:1` WCAG AA contrast.
- Only `portfolio-theme` and `portfolio-3d` are persisted in `localStorage`; unavailable storage falls back cleanly to page-local state.
- The mobile menu communicates open/closed state with `aria-expanded`, supports Escape and outside-click close, and maintains visible keyboard focus.
- Skill domain filters (`data-skill-group`), project status filters (`data-status`), hero 3D modes (`data-hero-mode`), 3D effects toggle (`.effects-toggle`), and 3D architecture switchers (`data-arch-pattern`) all expose accessible `aria-pressed` state.
- Section navigation indicates the intersecting section via `aria-current="location"` when `IntersectionObserver` is supported.

## Reference implementation: decoupled Vue and Laravel

```text
Vue 3 SPA
    │ Axios / HTTP
    ▼
Laravel REST API routes
    │ Sanctum authentication middleware
    ▼
Backend services and application logic
    │ relational queries
    ▼
Database
```

The portfolio describes a Vue 3.2.13 frontend and Laravel 10 API, Axios transport, Laravel Sanctum, bearer-token authentication, local-storage token persistence, protected routes, L5 Swagger/OpenAPI, and PHPUnit 10 tests. This is a reference implementation description (also rendered in the interactive 3D topology viewer), not a claim that the application is currently hosted.

The frontend owns presentation and request state. Axios communicates over the REST contract. Middleware authenticates protected requests; backend services implement application behavior and interact with persistence. OpenAPI describes the API contract, while tests can verify backend behavior.

Trade-offs include independent UI/API development and clearer boundaries in exchange for deployment/API coordination. Storing bearer tokens in local storage exposes them to same-origin script access; an implementation should weigh that risk and use appropriate XSS controls and session/token policy. The diagram does not assert an undocumented database vendor.

## Reference implementation: CodeIgniter monolith

```text
AdminLTE / jQuery browser views
    │ browser request / server-rendered response
    ▼
CodeIgniter 3 routes, controllers, MVC application
    │ session authentication + role checks
    │ models / queries
    ▼
MySQL
```

The documented stack includes CodeIgniter 3.1.9, MySQL, AdminLTE, jQuery, MVC, session-based authentication, and role-based access. The role descriptions are:

| Role | Documented responsibilities |
|---|---|
| Admin | Full system CRUD and user management |
| Promosi | Product catalog and visual assets |
| Manager | Reporting, operational oversight, and approvals |
| Staff | Raw material, labor, color, type, and order management |

A monolith can be practical when one application boundary closely matches the operational workflows and deployment needs. Its trade-offs include tighter coupling and potentially harder independent scaling, testing, or component replacement as scope grows. This description is not a claim of public deployment.

## Status and source evidence

The two linked repositories are public source references. The `SiMadik` repository has its own custom restrictive license; repository visibility is not an unrestricted-use grant. No live environment, service endpoint, production data, or deployed demo is included in these diagrams or 3D models.

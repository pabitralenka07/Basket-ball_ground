<div align="center">

# BasketBall Arena: Interactive 3D Stadium Seat Map & Ticketing Experience

[![GitHub Repo](https://img.shields.io/badge/GitHub-Basket--ball__ground-181717?style=flat&logo=github&logoColor=white)](https://github.com/pabitralenka07/Basket-ball_ground)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.169.0-000000?style=flat&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.10-646CFF?style=flat&logo=vite&logoColor=white)](https://vite.dev/)
[![Zustand](https://img.shields.io/badge/Zustand-4.5.5-443E38?style=flat&logo=react&logoColor=white)](https://zustand-demo.pmnd.rs/)

**An interactive WebGL 3D arena seat-selection and first-person seat-view preview web app built with React, Three.js, React Three Fiber, Zustand, and Vite.**

<!-- TODO: Replace with live hosted URL after deploying to Vercel (e.g. [Live Demo](https://basket-ball-ground.vercel.app)) -->
<!-- TODO: Add preview screenshot / GIF here -->
[Overview](#-overview) • [Architecture](#-system-architecture) • [Quick Start](#-quick-start-local-development) • [Deployment](#-deployment)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Project Directory Structure](#-project-directory-structure)
- [Quick Start (Local Development)](#-quick-start-local-development)
- [Special Capabilities](#-special-capabilities)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)
- [Author](#-author)
- [Acknowledgments](#-acknowledgments)

---

## 🚀 Overview

BasketBall Arena lets event-goers explore a 56-section indoor arena in real-time 3D, inspect exact sightlines from any seat before purchasing, and manage their ticket cart in a responsive HUD.

- **Explore in True 3D**: Orbit smoothly around a procedurally generated superellipse arena with Lower Bowl, Premium Suite, and Upper Level tiers plus dynamic court and concert configurations.
- **Preview Seat Sightlines**: Fly from the arena overview straight into any seat's eye-level 360° POV (`y + 1.17`) with center-hung jumbotron visibility and constrained pan/zoom controls.
- **Find Seats Faster**: Filter by 7 price tiers (`P`, `1`–`5`, `GA`), hover sections for live availability, or auto-pick adjacent centered seats with the Best Available finder.
- **Switch Events Live**: Toggle seamlessly between basketball games and an arena concert with behind-stage section blocking, animated floor crowd shaders, and General Admission standing tickets.

---

## ✨ Key Features

### 1. Procedural 3D Arena & Multi-Event Staging
- **Superellipse Bowl Geometry**: Generates 56 sections across 3 tiers (`lower`: 16 sections × 18 rows, `suite`: 20 sections × 2 rows, `upper`: 20 sections × 15 rows) in `src/lib/geometry.js` using a 4,096-sample arc-length table (`ARC_TABLE`).
- **Dual Event Modes**: Switches between `BasketballCourt` (procedural hardwood planks, hoops, scorer's table, team benches) and `ConcertStage` (T-stage, neon trim, animated truss light cones, front-of-house booth, and animated floor crowd) in `src/scene/EventsFloor.jsx`.
- **Dynamic Canvas Textures**: Renders the basketball court, scrolling HDR LED ribbons, jumbotron scoreboards, and stage backdrops procedurally on 2D canvases in `src/scene/textures.js`.
- **Adaptive Quality & Post-Processing**: Auto-detects `low`, `medium`, or `high` quality in `src/App.jsx` (or via `?q=low|medium|high`), toggling ACES Filmic tone mapping, HDR Bloom (`luminanceThreshold={1.05}`), Vignette, SMAA, and half-resolution `N8AO` ambient occlusion in `src/scene/PostProcessing.jsx`.

### 2. Interactive Seat Selection & 360° Seat POV
- **Dual-LOD Instanced Rendering**: Renders all seats across 5 `InstancedMesh` pools in `src/scene/Seats.jsx`, dynamically swapping up to `NEAR_POOL = 1400` seats within a 40-unit radius (`d2 < 1600`) to detailed rounded-shell and frame meshes when the camera target shifts (`distanceToSquared > 9`).
- **Section-to-Seat Picking**: Raycasts against lightweight per-section overlay meshes (`SectionOverlay`) in `src/scene/Overlays3D.jsx` and resolves exact seat clicks via `nearestSeat()` spatial distance lookup.
- **Four-Stage Camera Choreography**: Animates smoothly between `intro`, `overview`, `section`, and `seat` modes via `camera-controls` in `src/scene/CameraRig.jsx`, including responsive panel focal offsets and a two-step fly-in to seat eye level.
- **Keyboard & Pointer Shortcuts**: Pressing `Escape` steps backward cleanly from checkout modal → cart drawer → seat POV → section view → overview (`src/App.jsx`).

### 3. Ticketing, Filtering & Reservation Hold
- **USD Pricing & Category Filters**: Supports 7 USD price categories (`P`: `$249`, `1`: `$95`, `2`: `$69`, `3`: `$49`, `4`: `$35`, `5`: `$25`, `GA`: `$45`) scaled per event by `priceFactor` (`0.8x`, `1x`, `1.25x`), with a 6% service fee rounded to the nearest cent in `src/store/useArenaStore.js`.
- **Ticket Limits & Hold Timer**: Enforces `maxTickets = 8` per order and starts a 10-minute reservation countdown (`holdMinutes = 10`) upon the first seat or GA ticket selection, automatically releasing tickets on expiry.
- **Responsive HUD & Mobile Bottom Sheet**: Adapts from a left glass sidebar (`340px`) on desktop to a touch-swipeable bottom sheet (`<= 760px` breakpoint in `src/index.css`) with sticky selection totals (`SheetSummary`) and a slide-over `CartDrawer`.

---

## 🏗️ System Architecture

All state, geometry, inventory, and WebGL rendering run client-side in the browser with no external backend or database required:

```text
+-----------------------------------------------------------------------------+
|                              Browser Client                                 |
|                                                                             |
|  +-----------------------------------+   +-------------------------------+  |
|  |       React HUD (`src/ui/`)       |   |  R3F WebGL Canvas (`src/scene/`) |
|  |  Topbar, Panel, SeatBar, HoverTip |   |  ArenaBowl, Seats (Dual-LOD), |  |
|  |  CartDrawer, CheckoutModal, Toast |   |  EventsFloor, Crowd, RoofRig, |  |
|  +-----------------+-----------------+   |  Jumbotron, Overlays3D,       |  |
|                    |                     |  CameraRig, PostProcessing    |  |
|                    | subscribe / actions +---------------+---------------+  |
|                    v                                     ^                  |
|  +-------------------------------------------------------+---------------+  |
|  |               Zustand Store (`src/store/useArenaStore.js`)            |  |
|  |  mode, eventId, sec, viewSeat, picked, ga, cats, holdUntil, cartOpen  |  |
|  +-----------+-------------------------------+---------------------------+  |
|              |                               |                              |
|              v                               v                              |
|  +-----------------------+     +-----------------------------------------+  |
|  | `src/lib/inventory.js`|     | `src/lib/geometry.js` & `src/config/arena.js` |
|  | Deterministic seeded  |     | Superellipse ARENA_LAYOUT typed arrays  |  |
|  | stock & best-seat     |<----| & tier/event/category configuration     |  |
|  +-----------------------+     +-----------------------------------------+  |
+-----------------------------------------------------------------------------+
```

---

## 💻 Technology Stack

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| **UI & Framework** | `react` (`^18.3.1`), `react-dom` (`^18.3.1`) | Declarative HUD components, cart drawer, modals, and lifecycle management |
| **3D Engine** | `three` (`^0.169.0`), `@react-three/fiber` (`^8.17.10`), `@react-three/drei` (`^9.114.0`) | WebGL scene graph, instanced seat meshes, HTML pins, lighting, and environment maps |
| **Post-Processing** | `@react-three/postprocessing` (`^2.16.3`), `postprocessing` (`^6.36.3`), `n8ao` (`^1.9.3`) | HDR Bloom, ACES Filmic tone mapping, SMAA, Vignette, and ambient occlusion |
| **Camera Controls** | `camera-controls` (`^2.9.0`) | Smooth damped orbit transitions, focal offsets, and constrained 360° seat POV |
| **State Management** | `zustand` (`^4.5.5`) | Lightweight global store for view modes, seat selection, filters, and hold timers |
| **Typography & Styling** | `@fontsource-variable/inter` (`^5.0.18`), `@fontsource/barlow-condensed` (`^5.0.18`), CSS3 | Self-hosted display/body fonts and responsive glassmorphic HUD layout |
| **Build Tooling** | `vite` (`^5.4.10`), `@vitejs/plugin-react` (`^4.3.2`) | ES module dev server with HMR and optimized production bundling |
| **Hosting** | Vercel (recommended) / GitHub | Static SPA build output (`dist/`) ready for zero-config edge deployment |

---

## 📂 Project Directory Structure

```text
Basket-ball_ground/
├── index.html                  # App shell, metadata, and root mount point
├── package.json                # Dependencies and Vite npm scripts
├── vite.config.js              # Vite React plugin config and relative base ("./")
├── LICENSE                     # MIT License
├── public/
│   └── og.jpg                  # Open Graph preview image
└── src/
    ├── main.jsx                # React root mount and self-hosted font imports
    ├── App.jsx                 # Quality detection, font gate, global shortcuts, HUD
    ├── index.css               # Design tokens, glass HUD styles, mobile bottom sheet
    ├── config/
    │   └── arena.js            # Venue metadata, superellipse shape, tiers, prices, events
    ├── lib/
    │   ├── geometry.js         # Superellipse math, ARENA_LAYOUT builder, mesh generators
    │   ├── inventory.js        # Seeded deterministic inventory and best-seat finder
    │   └── i18n.js             # English copy dictionary and USD/date formatters
    ├── store/
    │   └── useArenaStore.js    # Zustand store for camera modes, cart, hold timer, filters
    ├── scene/
    │   ├── ArenaScene.jsx      # R3F Canvas, dynamic near-clip plane, scene composition
    │   ├── ArenaBowl.jsx       # Bowl tiers, suite glass/dividers, roof, LED ribbons
    │   ├── CameraRig.jsx       # CameraControls choreography for all 4 camera modes
    │   ├── Crowd.jsx           # GPU-animated 128 BPM instanced concert floor crowd
    │   ├── EventsFloor.jsx     # BasketballCourt and ConcertStage floor assemblies
    │   ├── Jumbotron.jsx       # Center-hung 4-sided jumbotron shown in seat POV
    │   ├── Lighting.jsx        # Spotlights, directional fill, and Lightformer IBL
    │   ├── Overlays3D.jsx      # Section hover/click meshes, GA zone, HTML seat pins
    │   ├── PostProcessing.jsx  # Conditional N8AO, Bloom, ACES tone mapping, Vignette, SMAA
    │   ├── RoofRig.jsx         # Overhead truss beams, ring catwalk, and instanced lights
    │   ├── Seats.jsx           # Dual-LOD instanced seat rendering and dynamic recoloring
    │   └── textures.js         # Offscreen 2D canvas generators for court, ribbons, screens
    └── ui/
        ├── CartDrawer.jsx      # Slide-over ticket cart with hold countdown and fee totals
        ├── CheckoutModal.jsx   # Demo payment handoff dialog
        ├── Hint.jsx            # Mode-aware bottom navigation hint
        ├── HoverTip.jsx        # Cursor-following section price and availability tooltip
        ├── Icons.jsx           # Inline SVG icon set and arena BrandMark
        ├── Loader.jsx          # Fullscreen startup loader overlay
        ├── Panel.jsx           # Event overview, category filters, section info, mobile sheet
        ├── SeatBar.jsx         # Floating active-seat action bar (preview/select/remove)
        ├── Toast.jsx           # Auto-dismissing (4.2s) status notifications
        ├── Topbar.jsx          # Venue branding, event switcher dropdown, cart button
        ├── ViewBadge.jsx       # 360° seat-POV back button and indicator badge
        └── helpers.jsx         # Stepper control, hold countdown hook, seat label formatters
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- **Node.js**: `v18+` recommended (tested on `v20.18.0`)
- **npm**: `v9+` recommended (tested on `10.8.2`)
- **Browser**: Modern desktop or mobile browser with **WebGL2** enabled

### 1. Clone & Run Locally

```bash
# Clone the repository
git clone https://github.com/pabitralenka07/Basket-ball_ground.git
cd Basket-ball_ground

# Install dependencies
npm install

# Start the Vite development server with HMR
npm run dev
```

Once started, open the local dev URL printed by Vite:
- **App**: `http://localhost:5173/`

Optional quality override query parameters for testing graphics tiers locally:
- `http://localhost:5173/?q=low` — Disables post-processing and uses lower-detail seat bevels
- `http://localhost:5173/?q=medium` — Enables Bloom, ToneMapping, Vignette, and SMAA (no N8AO)
- `http://localhost:5173/?q=high` — Full pipeline including half-resolution `N8AO` ambient occlusion

To preview a production build locally:

```bash
# Build production bundle into dist/
npm run build

# Serve the production dist/ folder locally
npm run preview
```

---

## 🤖 Special Capabilities

- **Arc-Length Superellipse Parameterization (`src/lib/geometry.js`)**: Standard angular sampling bunches seats near sharp corners on superellipses (`n = 3`). `ARC_TABLE` precomputes 4,096 cumulative perimeter samples and uses binary search (`angleAtFraction`) so every section and seat maintains uniform physical spacing around the bowl.
- **Best-Available Contiguous Seat Finder (`src/lib/inventory.js`)**: `findBestAvailable()` filters out blocked/excluded categories, ranks sections by `category.rank * 10 - anglePenalty * 6` (favoring center-court views for basketball and stage-facing views for concerts), scans preferred middle rows first, and selects the most centered contiguous seat block (`bestDist < row.count * 0.34`).
- **Dual-LOD Seat Streaming (`src/scene/Seats.jsx`)**: Avoids rendering tens of thousands of high-poly bevels simultaneously by maintaining one global low-poly `InstancedMesh` and swapping only the nearest `1,400` seats within 40 units into rounded-box seat shells and metallic/suite frames on demand.
- **Custom Vertex-Shader Concert Crowd (`src/scene/Crowd.jsx`)**: Animates 5 procedural crowd poses (`down`, `one`, `both`, `phone`, `clap`) at `128 BPM` directly in the vertex shader (`onBeforeCompile`) using per-instance attributes (`aSkin`, `aShirt`, `aPants`, `aHair`, `aMotion`) with zero per-frame CPU bone updates.

---

## 🧪 Testing & Quality Assurance

No automated test runner, linter, or TypeScript compiler is configured in `package.json`. Production bundling is verified with Vite:

```bash
# Verify production build output in dist/
npm run build
```

Observed build verification output:
- `vite build` transformed **726 modules** and generated `dist/` cleanly in **2.41s** (`dist/index.html`, CSS, self-hosted `.woff`/`.woff2` fonts, and JS bundle).

---

## ☁️ Deployment

This repository is configured as a standard **Vite** static single-page application (`"build": "vite build"` outputting to `dist/`, with `base: "./"` in `vite.config.js`), so **no `vercel.json` is required** for root deployment on Vercel.

### Deploy to Vercel (via GitHub)
1. Push your changes to `https://github.com/pabitralenka07/Basket-ball_ground`.
2. Open [Vercel New Project](https://vercel.com/new) and import `pabitralenka07/Basket-ball_ground`.
3. Keep the auto-detected **Vite** preset (`Build Command`: `npm run build`, `Output Directory`: `dist`) and click **Deploy**.

For CLI-based workflows, see the [Vercel Deployments documentation](https://vercel.com/docs/deployments).

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository (`https://github.com/pabitralenka07/Basket-ball_ground`).
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Commit your changes (`git commit -m "feat: add your feature"`).
4. Push to your fork (`git push origin feat/your-feature`) and open a Pull Request.

---

## 📄 License

BasketBall Arena is open-source software licensed under the [MIT License](LICENSE).

---

<div align="center">

### 👤 Author

**Pabitra Lenka**

[![GitHub](https://img.shields.io/badge/GitHub-pabitralenka07-181717?style=flat&logo=github)](https://github.com/pabitralenka07)
<!-- TODO: add LinkedIn / portfolio / email -->

⭐ If you find this project useful, please give it a star!

</div>

---

## 🙏 Acknowledgments

- [Three.js](https://threejs.org/) — Core WebGL 3D rendering engine
- [React Three Fiber](https://r3f.docs.pmnd.rs/) & [Drei](https://drei.docs.pmnd.rs/) — React reconciler and helper primitives for Three.js
- [postprocessing](https://pmndrs.github.io/postprocessing/) & [N8AO](https://github.com/N8python/n8ao) — Bloom, ACES Filmic tone mapping, SMAA, and screen-space ambient occlusion
- [camera-controls](https://github.com/yomotsu/camera-controls) — Damped orbit and POV camera transitions
- [Zustand](https://zustand-demo.pmnd.rs/) — Minimal reactive state management
- [Fontsource](https://fontsource.org/) — Self-hosted `Inter Variable` and `Barlow Condensed` fonts

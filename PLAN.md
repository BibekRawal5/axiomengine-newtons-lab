# Master Execution Plan — Transforming 1,000 Static STEM Questions into Interactive Learning Experiences

> **Prepared:** Saturday, December 26, 2026  
> **Submission Deadline:** Monday, December 28, 2026  
> **Deliverables:** (1) *AxiomEngine* System Architecture & Pitch PDF (6 pages, A4), (2) *Newton's Lab* Live Interactive Web Prototype, (3) 90-second Walkthrough Video, (4) Shareable Google Drive Package  
> **Status:** Awaiting approval before writing any application code

---

## Executive Thesis

Most "AI-powered EdTech" prototypes wrap static textbook questions in a chat box. That fails students for three reasons:
1. **Passive consumption remains unchanged** — students still read answers instead of predicting and testing physical intuition.
2. **LLMs hallucinate math and draw broken diagrams** — a single wrong sign or mis-scaled arrow destroys learner trust.
3. **One-off bespoke demos do not scale to 1,000 questions** — hand-coding 1,000 simulations takes years.

**Our approach separates *creative pedagogy* (AI) from *mathematical truth and rendering* (deterministic engines).**  
We design **AxiomEngine**, a 6-stage automated pipeline that compiles 1,000 static engineering Math & Physics questions into **verified, parameterized, re-skinnable, interactive learning objects**—and prove the end-to-end concept with **Newton's Lab**, a studio-grade interactive prototype for Newton's Laws of Motion.

---

## 1. The "1,000-Question AI Transformation Pipeline" — *AxiomEngine*

### 1.1 High-Level 6-Stage Architecture

```mermaid
flowchart LR
    A["1. Ingestion & Parsing<br/>(PDF/LaTeX/OCR -> Raw AST)"] --> B["2. Canonical Problem IR<br/>(LLM -> Structured JSON Schema)"]
    B --> C{"3. Symbolic Verification Gate<br/>(Python / SymPy + Pint)"}
    C -- "Pass" --> D["4. Programmatic Visual Compiler<br/>(Visual IR -> Canvas / SVG / Manim)"]
    C -- "Fail (auto-retry <= 3x)" --> B
    C -- "Residual ~2-5%" --> Q["Human SME Review Queue"]
    D --> E["5. Context Re-Skinning Engine<br/>(Invariant Math -> Domain Themes)"]
    D --> F["6. Misconception & Socratic Compiler<br/>(Distractor Trees + 3-Rung Hints)"]
    E --> G["Interactive Learning Object Store<br/>(Versioned JSON + Asset Bundle)"]
    F --> G
```

Every stage has a strict contract:
- **AI handles semantic extraction, pedagogical framing, misconception hypotheses, and story re-skinning.**
- **Deterministic code handles parameter sampling, symbolic algebra, dimensional checks, physics simulation, vector geometry, and grading.**

---

### 1.2 Automated Parameterization & Anti-Memorization

Instead of storing 1,000 fixed text strings, AxiomEngine compiles each question into a **Canonical STEM Problem IR (Intermediate Representation)**. Each student receives a **seeded deterministic instance** (`hash(student_id, problem_id, attempt)`), eliminating answer sharing while giving instructors 100% reproducible grading keys.

#### Concrete JSON Schema Excerpt (`mech-newton2-friction-042`)

```json
{
  "id": "mech-newton2-friction-042",
  "version": "1.0.0",
  "domain": "classical_mechanics.newtons_laws",
  "difficulty": 2,
  "concepts": ["stiction_threshold", "kinetic_friction", "net_force_2nd_law"],
  "variables": {
    "m":    { "unit": "kg",    "range": [8, 40],   "step": 2,    "role": "mass" },
    "F":    { "unit": "N",     "range": [40, 260], "step": 10,   "role": "applied_force" },
    "mu_s": { "unit": "1",     "range": [0.25, 0.65], "step": 0.05, "role": "static_coeff" },
    "mu_k": { "unit": "1",     "range": [0.15, 0.50], "step": 0.05, "role": "kinetic_coeff" },
    "g":    { "unit": "m/s^2", "from_skin": true,  "default": 9.81, "role": "gravity" }
  },
  "invariants": [
    "m > 0",
    "0 <= mu_k",
    "mu_k < mu_s",
    "F > 0"
  ],
  "symbolic_solution": {
    "N": "m * g",
    "f_s_max": "mu_s * N",
    "state": "Piecewise(('static', F <= f_s_max), ('kinetic', True))",
    "f_actual": "Piecewise((F, F <= f_s_max), (mu_k * N, True))",
    "F_net": "F - f_actual",
    "a": "F_net / m"
  },
  "fbd_spec": {
    "engine": "mechanics_2d_fbd",
    "body_anchor": "center_of_mass",
    "vectors": [
      { "id": "F_app", "label": "F_app", "dir_deg": 0,   "mag_expr": "F",        "color": "applied" },
      { "id": "f",     "label": "f",     "dir_deg": 180, "mag_expr": "f_actual", "color": "friction" },
      { "id": "N",     "label": "N",     "dir_deg": 90,  "mag_expr": "N",        "color": "normal" },
      { "id": "W",     "label": "W",     "dir_deg": 270, "mag_expr": "m * g",    "color": "weight" }
    ]
  },
  "skins": ["warehouse_crate", "lunar_rover", "ice_sled"],
  "misconception_detectors": [
    {
      "code": "FORGOT_FRICTION",
      "predicate": "abs(ans - (F / m)) < tol",
      "rung1_visual_cue": "pulse_vector:f",
      "rung2_question": "Does the ground push back against your {F} N pull? Check the red vector.",
      "rung3_sandbox": "compare_surface:ice_sled"
    },
    {
      "code": "STATIC_AS_KINETIC",
      "predicate": "F <= f_s_max and abs(ans - ((F - mu_k * m * g) / m)) < tol",
      "rung1_visual_cue": "highlight_threshold:f_s_max",
      "rung2_question": "The object starts at rest. Must you overcome mu_s ({mu_s}) or mu_k ({mu_k}) first?",
      "rung3_sandbox": "sweep_force_across_breakaway"
    },
    {
      "code": "MASS_VS_WEIGHT",
      "predicate": "abs(ans - ((F - mu_k * m) / m)) < tol",
      "rung1_visual_cue": "pulse_vector:W",
      "rung2_question": "Check the units of mu_k * m. Where does gravitational acceleration g = {g} m/s^2 enter?",
      "rung3_sandbox": "toggle_skin:lunar_rover"
    },
    {
      "code": "LINEAR_SCALING_TRAP_WITH_FRICTION",
      "predicate": "abs(ans - (a_prev / 2)) < tol and mu_k > 0",
      "rung1_visual_cue": "pulse_vectors:f,W",
      "rung2_question": "When mass doubles from {m} kg to {2*m} kg, what else on the surface changes besides inertia?",
      "rung3_sandbox": "double_mass_live_diff"
    },
    {
      "code": "SIGN_INVERSION",
      "predicate": "abs(ans - ((F + f_actual) / m)) < tol",
      "rung1_visual_cue": "highlight_axes_opposing:F_app,f",
      "rung2_question": "Applied force and friction point in opposite directions. Should their magnitudes add or subtract?",
      "rung3_sandbox": "toggle_fbd_isolation"
    }
  ],
  "poe_stages": ["predict_motion_state", "observe_simulation", "explain_net_force"],
  "verification": {
    "status": "verified",
    "engine": "sympy-1.13+pint-0.24",
    "cases_tested": 250,
    "unit_check": "m/s^2 == m/s^2"
  }
}
```

**Why this beats naive randomization:**
- Constraints like `mu_k < mu_s` prevent unphysical problems.
- Edge-case stratification ensures every student sees at least one *stiction* case and one *breakaway* case during mastery practice.
- The exact same IR drives UI sliders, FBD rendering, worked solutions, and Socratic feedback.

---

### 1.3 Programmatic Visuals at Scale

Raster AI image generators (Midjourney/DALL-E/etc.) **fail catastrophically** in engineering education: vector arrows have wrong relative lengths, axes point in impossible directions, and math subscripts garble.

Instead, AxiomEngine uses a **Declarative Visual IR + Reusable Renderer Registry**. Rather than generating 1,000 custom apps, we build **8 parametric rendering engines** that cover roughly **90% of undergraduate engineering Math & Physics problems**:

| # | Renderer Engine | Core Visual Primitive | Domain Coverage (~1,000 Qs) |
|---|---|---|---|
| 1 | `mechanics_2d_fbd` | Bodies, slopes, pulleys, proportional SVG force vectors, motion trails | ~200 Qs (Statics, Newton's Laws, Friction) |
| 2 | `kinematics_grapher` | Synchronized `x(t)`, `v(t)`, `a(t)` curves, tangent/area scrubbers | ~140 Qs (1D/2D Motion, Projectiles) |
| 3 | `circuit_kirchhoff` | Nodal/mesh topology, animated current loops, live probe meters | ~120 Qs (DC/AC Circuits, RC/RL Transients) |
| 4 | `vector_eigen_space` | Draggable basis vectors, span grids, eigenvectors, dot/cross projections | ~130 Qs (Linear Algebra, Vector Calculus) |
| 5 | `wave_oscillator` | Phase portraits, damped/driven springs, standing-wave superposition | ~100 Qs (SHM, Waves, Resonance) |
| 6 | `ray_optics_bench` | Lenses, mirrors, Snell refraction rays, live focal point dragging | ~70 Qs (Geometric Optics) |
| 7 | `surface_field_3d` | Gradient arrows, contour slices, flux/curl overlays, Riemann sums | ~100 Qs (Multivariable Calc, E&M Fields) |
| 8 | `thermo_pv_diagram` | Interactive PV/TS loops, shaded work integrals, state-point tooltips | ~60 Qs (Thermodynamics, Carnot/Otto Cycles) |

**Optional Video Extension:** For the highest-confusion worked solutions (~150 bottleneck problems), the same verified IR exports directly to batch **Manim / Remotion** templates (5–15 second silent loops + captions), eliminating manual video editing.

---

### 1.4 Misconception-Aware Socratic Tutoring

Pure LLM tutors tend to either blurt out the answer or give vague encouragement ("Almost! Try again!"). AxiomEngine uses a **Hybrid Misconception Classifier + Constrained 3-Rung Socratic Escalation Ladder**:

1. **Deterministic Classifier (Zero Latency, Zero Hallucination):** Before calling any LLM, the engine evaluates the student's wrong answer against algebraic distractor expressions compiled in `misconception_detectors` (covering sign errors, unit/factor-of-`g` errors, forgotten forces, static-vs-kinetic swaps, and linear-scaling traps).
2. **Constrained 3-Rung Escalation:**
   - **Rung 1 — Visual Cue:** Highlight or pulse the specific vector/axis on the FBD where the misconception lives (no prose spoiler).
   - **Rung 2 — Parameterized Socratic Question:** Ask one targeted question substituting the student's *exact* numbers (e.g., *"With mass doubled to 20 kg, what happens to the red friction vector on concrete?"*).
   - **Rung 3 — Interactive Counterexample:** Prompt a concrete one-click experiment inside the sandbox (e.g., switch to *Lunar Rover* or *Ice Sled*) so the student *discovers* the contradiction firsthand.
3. **LLM Fallback (Only for Freeform Questions):** If a student types an open-ended question ("Why doesn't the object slow down on Mars the same way?"), a constrained LLM receives the verified IR + current slider state + active misconception code, with a hard system guardrail: *never state the final numeric answer; ground every number in the injected verified state.*

---

### 1.5 Predict–Observe–Explain (POE) & Context Re-Skinning

- **Predict–Observe–Explain (POE) Loop:** Cognitive science consistently shows that passive watching produces weak retention. Every micro-challenge locks in the student's **Prediction** *before* unlocking the simulation. Seeing a ghost marker of their prediction diverge from the physical simulation triggers productive cognitive conflict, followed by a short **Explain** reflection prompt.
- **Context Re-Skinning (Far Transfer):** Students often memorize surface cues ("crate problem = formula A"). By decoupling the invariant math IR from thematic **Skins** (Logistics, Space Exploration, Winter Sports, Robotics, Civil Engineering), AxiomEngine renders the same underlying physics under multiple real-world scenarios—training deep structural transfer rather than pattern matching.

---

### 1.6 Math/Physics Verification Layer (Zero-Hallucination Guarantee)

Every LLM-generated Problem IR must pass **four automated gates** before entering the production bank:

| Gate | Tooling | What It Checks | Action on Failure |
|---|---|---|---|
| **1. Schema & Invariants** | JSON Schema (AJV / Pydantic) | Required keys, valid ranges, `mu_k < mu_s`, valid engine ID | Auto-retry with validator error trace (up to 3×) |
| **2. Symbolic Equivalence** | Python / **SymPy** | `simplify(llm_solution - reference_expr) == 0`, algebraic continuity | Auto-retry; escalate to SME queue after 3× |
| **3. Dimensional Analysis** | Python / **Pint** | Every term in sums/equations shares compatible SI units (e.g., `N` vs `kg·m/s²`) | Hard reject — forces LLM to fix missing `g` or unit mismatch |
| **4. Numerical Fuzzing & Render QA** | NumPy (250 edge cases) + Playwright | No `NaN`/div-by-zero, piecewise boundary smoothness, SVG vectors don't clip/overlap | Flag for visual layout adjustment or SME queue |

#### Batch Economics for 1,000 Questions (Realistic Estimate)

- **Compute & Tokens:** ~2,500 input + ~1,500 output tokens per question across parsing/IR/skins/distractors + retry buffer (1.3×) ≈ **~5.2M tokens total**. Using modern batch-tier pricing (50% batch discount) with frontier + fast routing models: **\$12–\$25 total compute** for all 1,000 questions.
- **Wall-Clock Runtime:** Parallelized async batch pipeline (50 concurrent workers for SymPy/Pint + Batch API): **~15–25 minutes** end-to-end.
- **Human-in-the-Loop Budget:** Automated gates clear ~95–98% cleanly; the residual **~20–50 flagged items** route to a focused Subject Matter Expert (SME) review dashboard (~2–3 hours of review total instead of 500+ hours of authoring).

---

## 2. The Interactive Prototype — *Newton's Lab*

To make the hiring team *feel* AxiomEngine rather than just read about it, we will build **Newton's Lab**: a responsive, studio-grade single-page web application implementing Newton's Laws of Motion end-to-end.

### 2.1 Architecture & Stack

- **Stack:** Vite + React 18 + TypeScript + Tailwind CSS (100% static client-side bundle; deployable to **Vercel** or **GitHub Pages** in under 2 minutes with zero backend cost).
- **Testing:** Vitest unit tests covering the deterministic physics kernel and misconception classifier.
- **Zero-Friction AI Experience:**
  - Ships with a **zero-latency deterministic Socratic Engine** powered by the exact misconception rules from Section 1.4—so any reviewer opening the link gets instant, personalized feedback with **no API key or login**.
  - Includes an optional **"Connect Live AI (BYO Gemini Key)"** drawer for reviewers who want to ask freeform follow-up physics questions grounded in the live simulation state (never stored server-side).

### 2.2 Visual Direction (Intentional Editorial-Scientific Aesthetic)

In line with our design discipline, we explicitly **reject** dark-mode neon sci-fi dashboards, glowing glass cards, random ALL-CAPS eyebrows, bullet-dot metadata strings, and decorative clutter.

- **Mood:** *Brilliant.org* tactile clarity meets *3Blue1Brown* vector precision, styled like a refined modern scientific field notebook / lab bench.
- **Color System (Base Palette):**
  - Studio Paper Background: `#F8F7F4` (warm alabaster, high eye comfort)
  - Elevated Surface / Cards: `#FFFFFF` with crisp `1px solid #E2E0D8` hairline rules
  - Primary Ink: `#141923` (deep slate-black, contrast `> 15:1`)
  - Secondary Ink: `#525B6B` (muted cool slate, contrast `> 6.2:1`)
  - Subtle Lab Grid: `#ECEAE3` (canvas drafting grid lines)
- **Semantic Physics Vector Palette** (identical across SVG arrows, equation bar, sliders, and chart legends):
  - Applied Force $\vec{F}_{\text{app}}$: `#2563EB` (blueprint blue)
  - Friction Force $\vec{f}$: `#DC2626` (signal crimson)
  - Normal Force $\vec{N}$: `#059669` (precision emerald)
  - Weight $\vec{W}$: `#D97706` (ochre amber)
  - Net Force $\vec{F}_{\text{net}}$: `#4F46E5` (deep indigo)
- **Typography Roles:**
  - Editorial Headings: *Newsreader* (clean scholarly serif, sentence case, tight tracking)
  - UI & Body Copy: *Plus Jakarta Sans* (crisp geometric sans, line lengths `< 72ch`)
  - Equations, Live Telemetry & IR JSON: *JetBrains Mono* with `font-variant-numeric: tabular-nums` (zero horizontal jitter while simulating)
- **Layout Principle:** Spend boldness in **one place** — the wide interactive Canvas + SVG Free-Body Diagram stage. Keep controls, equation bar, and telemetry clean, quiet, and aligned to a clear visual grid.

```text
+------------------------------------------------------------------------------+
| Newton's Lab         [ Sandbox | Challenges (3) ]    [ Crate | Rover | Sled ]|
+------------------------------------------------------------------------------+
|                                                      |                       |
|   LIVE SIMULATION CANVAS (HiDPI)                     |  CONTROL PANEL        |
|   + Crisp Proportional SVG FBD Vector Overlay        |  - Applied Force (F)  |
|   - Toggle: [ FBD Isolation ] [ 3rd Law Pairs ]      |  - Mass (m)           |
|   - Run / Pause / Step / Reset  |  Time: 1.42 s      |  - Static mu_s        |
|                                                      |  - Kinetic mu_k       |
|------------------------------------------------------|  - Preset scenarios   |
| Live Eq: F_net = 140.0 N - 62.8 N = 77.2 N -> a = 3.86 m/s^2  (STATIC/KINETIC)|
+------------------------------------------------------+-----------------------+
|  VELOCITY v(t) & BREAKAWAY GRAPH     |  ACCELERATION a(t) GRAPH              |
+--------------------------------------+---------------------------------------+
|  [ Inspect 1,000-Q IR & SymPy Gate ] (collapsible drawer showing live JSON)  |
+------------------------------------------------------------------------------+
```

### 2.3 Deterministic Physics Engine (`src/physics/engine.ts`)

Pure TypeScript module with zero React/DOM dependencies:
- **Fixed-Timestep Accumulator:** `FIXED_DT = 1 / 120` s (frame delta clamped to `<= 0.05` s) using semi-implicit Euler integration for frame-rate-independent stability.
- **Explicit Stiction & Kinetic Friction State Machine:**
  - If `|v| < 1e-4` and `|F_app| <= mu_s * N`: hold `v = 0`, `a = 0`, `f = -F_app`, `state = 'static'`.
  - If `|F_app| > mu_s * N`: break away to `state = 'kinetic'`, `f = -sign(dir) * mu_k * N`.
  - Zero-crossing capture: when kinetic friction reverses velocity across `0` while `|F_app| <= mu_s * N`, snap cleanly to rest (`state = 'static'`) with zero oscillation jitter.
- **Enforced Invariants:** Auto-clamps `mu_k <= mu_s` smoothly during slider drag, `m > 0`, `g > 0`.

### 2.4 Core Interactive Features

1. **Real-Time Sandbox + Proportional SVG FBD Overlay**
   - Tactile sliders for Applied Force ($F_{\text{app}}$: `-250 N` to `+250 N`), Mass ($m$: `5 kg` to `50 kg`), Static Friction ($\mu_s$), and Kinetic Friction ($\mu_k$).
   - **FBD Isolation Mode:** Fades out environmental scenery, leaving the textbook point-mass dot, coordinate axes, and exact vector decomposition.
   - **Newton's 3rd Law Action–Reaction Overlay:** Reveals paired equal-and-opposite forces acting on the *ground surface* and *pushing actuator* so learners grasp why action/reaction pairs never cancel on the same body.
   - **Live Symbolic + Numeric Equation Bar:** Substitutes exact current values in real time with `tabular-nums` alignment.
   - Explicit scaling indicator when large vectors use compressed display scaling so learners are never misled about magnitudes.

2. **Synchronized 60fps Telemetry Charts (`v(t)` & `a(t)`)**
   - Lightweight crisp SVG/Canvas charts plotting velocity and acceleration against time with a subtle vertical marker at the exact instant static friction breaks away to kinetic motion.
   - Ghost trace comparison lets students overlay their previous run (e.g., before vs. after doubling mass) to visually verify scaling laws.

3. **Live Context Switcher (Context Re-Skinning Demo)**
   Instant toggle proving the exact same canonical Problem IR across 3 distinct environments:

   | Skin | Gravity $g$ | Default $\mu_s / \mu_k$ | Teaching Moment |
   |---|---|---|---|
   | **Warehouse Crate** | $9.81\text{ m/s}^2$ (Earth) | `0.45 / 0.32` (concrete) | Everyday baseline intuition with noticeable stiction breakaway |
   | **Lunar Rover** | $1.62\text{ m/s}^2$ (Moon) | `0.55 / 0.40` (regolith) | Dramatically separates **gravitational weight** (6× lower → tiny friction) from **inertial mass** (unchanged!) |
   | **Ice Sled** | $9.81\text{ m/s}^2$ (Earth) | `0.06 / 0.03` (ice) | Nearly frictionless Newton's 1st Law glide demonstrating inertia after force drops to `0` |

4. **AI-Simulated Socratic Challenge Mode (3 Progressive POE Micro-Challenges)**
   - **Challenge 1 — "Will It Budge?" (1st Law & Stiction):** Students predict *Stays at rest* vs. *Breaks away and accelerates* for a locked crate setup before running the simulation. Diagnoses `FORGOT_FRICTION` and `STATIC_AS_KINETIC`.
   - **Challenge 2 — "Double the Mass" (2nd Law Misconception Trap):** Baseline acceleration is shown on concrete; mass doubles while applied force stays fixed. Students predict the new acceleration (trapping the classic "half acceleration" mistake when friction also doubles!). Shows ghost prediction marker vs. actual `a(t)` curve and triggers 3-rung Socratic hints using their exact numbers.
   - **Challenge 3 — "Earth vs. Moon Payload" (Mass vs. Weight):** Moving the same 30 kg payload from Warehouse to Lunar Rover, students predict the required thrust for a target `2.0 m/s²` acceleration. Diagnoses the "low gravity = low inertia" fallacy by breaking down `F = mu_k * m * g + m * a`.
   - Includes a clean **Explain** step with concise synthesis once verified.

5. **"Under the Hood: 1,000-Question IR Inspector" Drawer**
   - Collapsible bottom drawer displaying the live parameterized JSON IR for the active skin & challenge, live `SymPy + Pint Verified` badge, and copyable JSON export—directly connecting the interactive prototype back to *AxiomEngine*.

### 2.5 Proposed Project File Tree

```text
/media/bibek/NewVolume/EduTask/
├── PLAN.md                          # This approved master plan
├── index.html                       # Web app entry (fonts, metadata)
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx                      # Editorial shell, mode/skin switchers
│   ├── index.css                    # Design tokens, tabular-nums, print/reduced-motion
│   ├── physics/
│   │   ├── engine.ts                # Pure TS fixed-dt solver + friction state machine
│   │   ├── misconceptions.ts        # Deterministic misconception classifier + 3-rung hints
│   │   └── ir.ts                    # Canonical Problem IR builder & live JSON serializer
│   ├── data/
│   │   ├── skins.ts                 # Warehouse Crate, Lunar Rover, Ice Sled configs
│   │   └── challenges.ts            # 3 progressive POE micro-challenges
│   ├── hooks/
│   │   └── useSimulationLoop.ts     # rAF loop + fixed-dt accumulator + history buffer
│   └── components/
│       ├── SimulationCanvas.tsx     # HiDPI HTML5 Canvas + SVG FBD & 3rd Law overlay
│       ├── ControlPanel.tsx         # Tactile sliders, presets, FBD/3rd-Law toggles
│       ├── EquationBar.tsx          # Live substituted F_net = F - f = m*a bar
│       ├── TelemetryCharts.tsx      # Synchronized v(t) & a(t) plots with ghost overlay
│       ├── ChallengePanel.tsx       # POE lock-in flow + Socratic hint ladder
│       ├── IrInspectorDrawer.tsx    # Collapsible 1,000-Q JSON IR + verification badge
│       └── LiveAiModal.tsx          # Optional BYO Gemini API key freeform Q&A drawer
├── tests/
│   ├── engine.test.ts               # Unit tests: stiction, breakaway, stop-capture, Moon vs Earth
│   └── misconceptions.test.ts       # Unit tests: all 5 misconception detectors
└── submission/                      # Deliverable pitch PDF & build scripts
    ├── deck.html                    # Semantic HTML5 + CSS3 Paged Media (6 A4 pages)
    ├── assets/                      # High-DPI prototype screenshots + QR SVG
    └── generate_pdf.sh              # Headless Chrome compilation & verification script
```

---

## 3. The Executive Submission Package (PDF + Google Drive)

### 3.1 Production Toolchain

- **Authoring:** Semantic HTML5 + CSS3 Paged Media (`@page { size: A4 portrait; margin: 0; }`, fixed `210mm × 297mm` `.page` containers with `break-after: page` and `-webkit-print-color-adjust: exact`).
- **Diagrams:** Inline crisp vector SVGs (zero pixelated screenshots of diagrams).
- **Prototype Captures:** High-DPI (`2×` DPR, `>= 1600px` wide) screenshots taken directly from the live deployed *Newton's Lab* app with numbered callouts.
- **Compilation:** Local `google-chrome --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf=...` (Chrome 159 already installed on this machine).
- **Audit:** Convert every generated page to PNG and inspect visually for zero clipping, zero overflow, legible type (`>= 8.5pt` floor), balanced whitespace, and working clickable `https://` links.

### 3.2 Page-by-Page 6-Page PDF Blueprint

| Page | Title & Focus | Key Visuals & Content |
|---|---|---|
| **01** | **Cover & Executive Thesis** | Editorial title block (*AxiomEngine: Turning 1,000 Static Engineering Questions into Interactive Mastery*), 3-pillar summary strip (Zero-Hallucination Math, Programmatic Visuals, POE Tutoring), and prominent **Live Prototype + 90-Second Demo** link card with QR code. |
| **02** | **The 1,000-Question Pipeline (*AxiomEngine*)** | Full-width custom vector SVG 6-stage architecture diagram, compact annotated JSON IR snippet (`mech-newton2-friction-042`), and realistic **Batch Economics** callout (`\$12–\$25` compute, `~20 min` pipeline, `95–98%` auto-verified). |
| **03** | **Pedagogy & Zero-Hallucination Engineering** | Split layout: (Left) Predict–Observe–Explain loop + 3-Rung Socratic Escalation matrix mapping concrete Newton's Laws misconceptions; (Right) 4-Gate SymPy + Pint + Playwright Verification Harness showing how AI hallucinations are caught before reaching students. |
| **04** | **Live Prototype Showcase — *Newton's Lab*** | Annotated high-DPI screenshots of the live app: (a) Warehouse Crate sandbox with FBD Isolation & live equation bar, (b) Lunar Rover context switch showing mass vs. weight shift, (c) Challenge 2 POE ghost prediction + Socratic feedback. Includes clickable live URL + QR code. |
| **05** | **Scaling Across All 1,000 Questions** | Crisp 8-tile visual grid of the **Programmatic Renderer Registry** (Mechanics FBD, Kinematics, Circuits, Linear Algebra, Waves, Ray Optics, 3D Fields, Thermo PV) with problem-count coverage, plus Context Re-Skinning matrix and optional Manim/Remotion video export lane. |
| **06** | **90-Day Rollout Roadmap & Closing Note** | Phased execution timeline (Weeks 1–2 Pilot 50 Qs → Weeks 3–6 Core 5 Engines / 500 Qs → Weeks 7–12 Full 1,000 Qs + Analytics), SME Human-in-the-Loop QA loop, measurable learning KPIs (prediction accuracy delta, time-to-mastery, misconception resolution rate), and concise contact/links footer. |

### 3.3 90-Second Demo Video / Loom Script

| Timestamp | On-Screen Action | Spoken Narration (Tight & Natural) |
|---|---|---|
| **0:00 – 0:15** | Open *Newton's Lab* (Warehouse Crate, clean calm studio view). Slowly drag Applied Force up until crate breaks away. | *"If you give students 1,000 static physics PDFs, adding a chatbot doesn't build intuition. Here's my alternative: **AxiomEngine**, a pipeline that turns static problems into verified interactive labs—starting with Newton's Laws."* |
| **0:15 – 0:35** | Click **FBD Isolation** toggle, then **3rd Law Pairs**. Point to live equation bar updating in sync with `v(t)` / `a(t)` charts. | *"Every vector is driven by a deterministic fixed-timestep solver, never hallucinated by an LLM. Students can isolate the free-body diagram, reveal action–reaction pairs, and watch exact numbers flow straight into $F_{\text{net}} = F - f = ma$."* |
| **0:35 – 0:55** | Switch Context dropdown from **Warehouse Crate → Lunar Rover → Ice Sled** with identical mass and force. | *"Here's Context Re-Skinning live. Same canonical problem schema—swap concrete on Earth for lunar regolith or ice, and gravity changes while inertial mass stays put. One problem template yields infinite transfer scenarios."* |
| **0:55 – 1:15** | Switch to **Challenges → #2 Double the Mass**. Deliberately submit the trap answer (`half acceleration`), lock prediction, run sim, open Socratic hints. | *"In Challenge mode, students must predict before they run. When I fall for the classic trap—assuming double mass halves acceleration with friction—the misconception classifier triggers a targeted Socratic hint using my exact numbers, not a spoiler."* |
| **1:15 – 1:30** | Expand **Inspect 1,000-Q IR** drawer showing JSON + SymPy badge, then fade to Page 2 PDF pipeline diagram. | *"Under the hood, it's just structured JSON verified by SymPy and Pint—meaning the exact same engine scales across 1,000 Math and Physics questions for under twenty-five dollars of batch compute. Thanks for watching!"* |

### 3.4 Google Drive & Submission Packaging Checklist

- **Folder Name:** `AxiomEngine_NewtonsLab_CreativeChallenge/`
  - `AxiomEngine_Proposal_and_Prototype.pdf` (primary submission, clickable links verified)
  - `90s_Walkthrough_Demo.mp4` (or unlisted Loom/YouTube link inside PDF + folder README)
  - `README_Links.txt` (plain-text backup with live hosted URL, GitHub repo URL, and video URL)
- **Sharing Settings:** *"Anyone with the link → Viewer"*, verified in an incognito browser window before emailing the link.

---

## 4. Execution Roadmap (Sat Dec 26 → Mon Dec 28, 2026)

| Milestone | Target Window | Key Deliverables | Verification Checkpoint |
|---|---|---|---|
| **M0 — Environment & Plan** *(Complete)* | Sat Dec 26 (Evening) | Global skills installed (`addyosmani/agent-skills`, `anthropics/skills`, custom `interactive-stem-physics-viz` & `executive-pitch-pdf`); `PLAN.md` authored | `npx skills ls -g` verified; user approval on `PLAN.md` |
| **M1 — Scaffold & Physics Core** | Sat Dec 26 (Night) | Vite + React + TS + Tailwind scaffold; `src/physics/engine.ts`, `misconceptions.ts`, `ir.ts`, `skins.ts`, `challenges.ts` | `vitest run` passes all stiction, breakaway, stop-capture, Earth vs. Moon, and misconception tests |
| **M2 — Studio UI & Interactive Lab** | Sun Dec 27 (Morning) | `SimulationCanvas` (HiDPI + SVG FBD + 3rd Law), `ControlPanel`, `EquationBar`, `TelemetryCharts`, `ChallengePanel`, `IrInspectorDrawer`, optional `LiveAiModal` | `tsc --noEmit && vite build` clean; zero console errors; visual review of screenshots in headless browser at 1280×800 and mobile |
| **M3 — Polish, Deploy & Capture** | Sun Dec 27 (Afternoon) | Accessibility audit (`prefers-reduced-motion`, keyboard nav, WCAG AA contrast), responsive tweaks, deploy to Vercel or GitHub Pages, capture 2× DPR screenshots | Live HTTPS URL verified (`200 OK`, smooth 60fps interaction, zero network errors) |
| **M4 — 6-Page Executive PDF & Video** | Sun Dec 27 (Evening) | Build `submission/deck.html` with inline SVGs + live screenshots + QR code; compile PDF via headless Chrome; record 90-sec Loom/screen walkthrough | Visual PNG audit of all 6 pages (zero clipping/overflow, exact 6 pages, clickable links verified, crisp SVGs) |
| **M5 — Final QA & Submit** | Mon Dec 28 (Morning) | Package Google Drive folder, test every link in incognito window, final proofread of PDF and submission email, submit ahead of deadline | All 3 artifacts accessible publicly via incognito check |

---

## Open Decisions for Your Approval

Before I begin **Milestone 1** (writing the application code), please confirm:
1. **Overall Concept & Branding:** Do you like **AxiomEngine** (pipeline) and **Newton's Lab** (prototype), or prefer different names?
2. **Visual Aesthetic:** Approved on the warm alabaster editorial-scientific aesthetic (`#F8F7F4` paper, `#141923` ink, crisp hairline cards, semantic vector colors — no dark-mode neon clichés)?
3. **Hosting Target:** Should I prepare the repo for **Vercel** (fastest zero-config deploy) or **GitHub Pages**?
4. **Optional Live AI Drawer:** Keep the zero-latency deterministic Socratic engine as the default + optional "BYO Gemini API Key" drawer?

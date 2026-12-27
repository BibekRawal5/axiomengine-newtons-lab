# AxiomEngine & Newton’s Lab

> Transforming 1,000 static engineering Math & Physics questions into verified, parameterized, interactive mastery labs.

- **Live Prototype (Vercel):** https://axiomengine-newtons-lab.vercel.app
- **2-Minute Narrated Walkthrough (Real Human Voice + Music):** https://axiomengine-newtons-lab.vercel.app/demo.html
- **Direct 2-Min MP4 (Release):** https://github.com/BibekRawal5/axiomengine-newtons-lab/releases/download/v1.0.0/AxiomEngine_NewtonsLab_Walkthrough_2m.mp4
- **6-Page Executive PDF (Release):** https://github.com/BibekRawal5/axiomengine-newtons-lab/releases/download/v1.0.0/AxiomEngine_NewtonsLab_Proposal.pdf
- **GitHub Pages Backup:** https://bibekrawal5.github.io/axiomengine-newtons-lab/

Built for the creative engineering challenge, this repository pairs **AxiomEngine** (a 6-stage AI-to-deterministic compilation architecture described in the 6-page executive PDF) with **Newton’s Lab** - a live, zero-backend interactive prototype for Newton’s Laws of Motion.

---

## Key Highlights

- **Deterministic Physics Core (`src/physics/engine.ts`):** Pure TypeScript fixed-timestep (`Δt = 1/120 s`) semi-implicit Euler solver with explicit static-vs-kinetic Coulomb friction state machine and zero-crossing stiction capture (zero micro-jitter).
- **Exterior Zero-Overlap FBD Vectors + Bespoke SVG Vehicles (`src/components/SimulationCanvas.tsx`, `VehicleArt.tsx`):** Every force arrow (`N`, `W`, `Push`, `Friction/Grip`, `Net`) anchors cleanly outside the vehicle artwork in Scene Mode, or snaps to a classic textbook center-of-mass diagram in **Pure FBD view**. Includes a touch- & mouse-friendly `↔` drag-to-push handle.
- **Plain-English Pedagogy & Kid-Friendly Explainers (`src/data/laws.ts`, `LearnPanel.tsx`, `QuizExplainerCard.tsx`):** Guides learners through Newton’s 1st, 2nd, and 3rd Laws with everyday analogies, live plain-English narration, a Push-vs-Grip tug-of-war bar, and a warm bottom `Why it works` Quiz explainer (with exact math tucked neatly underneath).
- **14 Real Human-Voice Audio Clips (`public/audio/`, `useVoiceGuide.ts`, `VoiceGlossaryStrip.tsx`):** Natural human-voice explanations (never robotic browser speech) powered by Cartesia `sonic-3` across all 3 laws, 6 simple physics glossary terms, 4 Quiz answers, and Sandbox mode; playback continues while learners move sliders and run simulations.
- **Studio Dark / Light Mode (`src/index.css`, `SimulationCanvas.tsx`, `TelemetryCharts.tsx`):** Zero-flash boot script, `D` keyboard shortcut, `localStorage` persistence synced with `demo.html`, dark blueprint Pure FBD mode, twilight arctic Ice Sled, and evening Warehouse bay.
- **Context Re-Skinning Across 3 Worlds (`src/data/skins.ts`):** Toggle one canonical Problem IR between **Warehouse Crate** (`g = 9.81 m/s²`, concrete), **Lunar Rover** (`g = 1.62 m/s²`, regolith), and **Alpine Ice Sled** (`μₖ = 0.03`, ice).
- **Predict–Observe–Explain (POE) Quiz & Misconception Engine (`src/data/challenges.ts`, `src/physics/misconceptions.ts`):** 3 progressive challenges with seeded anti-memorization variants, deterministic misconception classification (`FORGOT_FRICTION`, `STATIC_AS_KINETIC`, `MASS_VS_WEIGHT`, `LINEAR_SCALING_TRAP_WITH_FRICTION`, `GRAVITY_SCALES_INERTIA`, `SIGN_INVERSION`), and a 3-rung Socratic hint ladder.
- **Dual-Key Optional Live AI Tutor (`src/components/LiveAiModal.tsx`):** Zero API key required for core learning. Reviewers can optionally drop either an **OpenAI key** (defaults to **`gpt-6-luna`**) or a **Gemini key** (stored strictly in browser `sessionStorage`) to ask freeform Socratic questions grounded in the verified JSON IR.
- **Fractional Batch Economics:** Compiling all 1,000 questions (~5.2M tokens including 1.3× retry buffer) on **OpenAI `gpt-6-luna` Batch API** (`$0.05/1M` input · `$0.25/1M` output) costs **`~$0.55–$0.65` total** (`<$0.001` per question).

---

## Quick Start

```bash
npm install
npm test        # 12/12 Vitest unit tests (physics invariants & misconception classifier)
npm run dev     # local dev server
npm run build   # strict TypeScript check + Vite production build -> dist/
```

## Regenerate Deliverables

```bash
# Re-capture 2x DPR screenshots from running preview server
node submission/capture_screenshots.mjs

# Re-record 2-minute annotated walkthrough video (requires ffmpeg + Chrome)
node submission/record_demo.mjs

# Compile 6-page A4 Executive PDF with live URLs & vector QR codes
node submission/build_pdf.mjs \
  --live-url "https://YOUR-VERCEL-URL" \
  --video-url "https://YOUR-VERCEL-URL/demo.html" \
  --repo-url "https://github.com/BibekRawal5/axiomengine-newtons-lab"
```

---

## Repository Structure

```text
src/
  physics/        Pure TS fixed-dt solver, misconception classifier, live IR builder
  data/           3-law curriculum, Earth/Moon/Ice skins, seeded POE challenges
  hooks/          requestAnimationFrame loop + ghost trace history buffer
  components/     SVG vehicles, FBD canvas, Learn/Quiz panels, charts, dual-key AI modal
tests/            Vitest unit tests (physics invariants & misconception branches)
public/           Demo watch page (demo.html), 2-min narrated MP4, and 14 real human-voice MP3s
submission/       6-page executive pitch PDF, HTML/CSS generator, recorders, checklists
```

## License

MIT - Created by Bibek Rawal.

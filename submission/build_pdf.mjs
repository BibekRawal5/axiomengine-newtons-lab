import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_HTML = path.join(__dirname, 'deck.html');
const OUT_PDF = path.join(__dirname, 'AxiomEngine_NewtonsLab_Proposal.pdf');

function parseArgs(argv) {
  const args = {
    liveUrl: 'https://axiomengine-newtons-lab.vercel.app',
    videoUrl: 'https://axiomengine-newtons-lab.vercel.app/demo.html',
    repoUrl: 'https://github.com/BibekRawal5/axiomengine-newtons-lab',
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--live-url' && argv[i + 1]) args.liveUrl = argv[++i];
    else if (argv[i] === '--video-url' && argv[i + 1]) args.videoUrl = argv[++i];
    else if (argv[i] === '--repo-url' && argv[i + 1]) args.repoUrl = argv[++i];
  }
  return args;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function generateHtml({ liveUrl, videoUrl, repoUrl }) {
  const qrSvgRaw = await QRCode.toString(liveUrl, {
    type: 'svg',
    margin: 1,
    width: 96,
    color: { dark: '#111827', light: '#FFFFFF' },
  });
  const qrSvg = qrSvgRaw.replace('<svg ', '<svg class="qr-svg" aria-label="QR code to live Newton\'s Lab prototype" ');

  const safeLive = escapeHtml(liveUrl);
  const safeVideo = escapeHtml(videoUrl);
  const safeRepo = escapeHtml(repoUrl);
  const shortLive = escapeHtml(liveUrl.replace(/^https?:\/\//, ''));
  const shortRepo = escapeHtml(repoUrl.replace(/^https?:\/\//, ''));

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>AxiomEngine - Transforming 1,000 Static STEM Questions into Interactive Mastery</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #E5E7EB;
      color: #111827;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 9.2pt;
      line-height: 1.44;
    }
    .page {
      width: 210mm;
      height: 297mm;
      background: #FFFFFF;
      position: relative;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      padding: 12mm 15mm 11mm;
      display: flex;
      flex-direction: column;
    }
    .page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    /* Running Chrome */
    .running-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #DDDAD1;
      padding-bottom: 2mm;
      margin-bottom: 3.8mm;
      font-size: 7.4pt;
      color: #6B7280;
      letter-spacing: 0.01em;
    }
    .running-header strong {
      color: #111827;
      font-weight: 600;
    }
    .running-footer {
      margin-top: auto;
      padding-top: 2mm;
      border-top: 1px solid #DDDAD1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 7.3pt;
      color: #6B7280;
    }
    .page-num {
      font-family: "JetBrains Mono", monospace;
      font-weight: 600;
      color: #111827;
      font-size: 7.4pt;
    }
    /* Typography */
    h1, h2, h3, .serif {
      font-family: "Newsreader", Georgia, Cambria, serif;
      margin: 0;
      font-weight: 500;
      color: #111827;
    }
    .mono {
      font-family: "JetBrains Mono", ui-monospace, Menlo, monospace;
      font-variant-numeric: tabular-nums;
    }
    .section-kicker {
      font-size: 7.4pt;
      font-weight: 600;
      color: #1D4ED8;
      margin-bottom: 1.2mm;
    }
    .page-title {
      font-size: 19pt;
      line-height: 1.14;
      letter-spacing: -0.015em;
      margin-bottom: 1.8mm;
    }
    .page-lead {
      font-size: 8.7pt;
      color: #4B5563;
      margin: 0 0 3.5mm;
      max-width: 164mm;
      line-height: 1.42;
    }
    .card {
      background: #F7F6F2;
      border: 1px solid #DDDAD1;
      border-radius: 6px;
      padding: 2.8mm 3.4mm;
    }
    .card-white {
      background: #FFFFFF;
      border: 1px solid #DDDAD1;
      border-radius: 6px;
      padding: 2.8mm 3.4mm;
    }
    .card-ink {
      background: #111827;
      color: #F9FAFB;
      border-radius: 6px;
      padding: 3.4mm 4.2mm;
    }
    .badge {
      display: inline-block;
      border-radius: 999px;
      padding: 0.7mm 2.3mm;
      font-size: 7pt;
      font-weight: 600;
      line-height: 1.25;
      border: 1px solid transparent;
    }
    .badge-blue { background: #EFF6FF; color: #1D4ED8; border-color: #BFDBFE; }
    .badge-green { background: #ECFDF5; color: #047857; border-color: #A7F3D0; }
    .badge-amber { background: #FFFBEB; color: #B45309; border-color: #FDE68A; }
    .badge-red { background: #FEF2F2; color: #B91C1C; border-color: #FECACA; }
    .badge-indigo { background: #EEF2FF; color: #4338CA; border-color: #C7D2FE; }
    a {
      color: #1D4ED8;
      text-decoration: none;
      font-weight: 500;
    }
    .qr-svg {
      width: 24mm;
      height: 24mm;
      display: block;
      border: 1px solid #DDDAD1;
      border-radius: 4px;
      background: #FFFFFF;
    }
    .qr-svg-sm {
      width: 19mm;
      height: 19mm;
    }
    .code-block {
      background: #111827;
      color: #E5E7EB;
      font-family: "JetBrains Mono", monospace;
      font-size: 5.95pt;
      line-height: 1.3;
      border-radius: 5px;
      padding: 2.8mm 3.2mm;
      margin: 0;
      white-space: pre;
      overflow: hidden;
    }
    .hl-k { color: #93C5FD; }
    .hl-s { color: #A7F3D0; }
    .hl-n { color: #FCD34D; }
    .hl-c { color: #9CA3AF; }
    /* Compact data tables */
    table.clean {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.1pt;
    }
    table.clean th {
      text-align: left;
      font-weight: 600;
      color: #111827;
      background: #F1EFE9;
      padding: 1.35mm 2.1mm;
      border-bottom: 1.2px solid #C8C4B9;
      font-size: 6.8pt;
    }
    table.clean td {
      padding: 1.25mm 2.1mm;
      border-bottom: 1px solid #E7E4DC;
      color: #374151;
      vertical-align: top;
      line-height: 1.3;
    }
    table.clean tr:last-child td {
      border-bottom: none;
    }
    /* Cover specific */
    .cover-grid-bg {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(17,24,39,0.035) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(17,24,39,0.035) 1px, transparent 1px);
      background-size: 9mm 9mm;
      pointer-events: none;
      mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0) 75%);
    }
    .cover-body {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .shot-frame {
      border: 1px solid #C8C4B9;
      border-radius: 6px;
      overflow: hidden;
      background: #F7F6F2;
      position: relative;
    }
    .shot-frame img {
      display: block;
      width: 100%;
      height: auto;
    }
    .pin {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 4.6mm;
      height: 4.6mm;
      border-radius: 50%;
      background: #1D4ED8;
      color: #FFFFFF;
      font-family: "JetBrains Mono", monospace;
      font-size: 6.5pt;
      font-weight: 700;
      flex-shrink: 0;
      margin-right: 1.4mm;
    }
    .engine-card {
      background: #FAF9F6;
      border: 1px solid #DDDAD1;
      border-radius: 6px;
      padding: 3mm 3.2mm;
      display: flex;
      flex-direction: column;
      gap: 1.4mm;
    }
    .kpi-card {
      background: #F7F6F2;
      border: 1px solid #DDDAD1;
      border-top: 3px solid #1D4ED8;
      border-radius: 6px;
      padding: 3mm 3.2mm;
    }
    @media print {
      body { background: #FFFFFF; }
    }
  </style>
</head>
<body>

<!-- ==================== PAGE 1: FLAGSHIP COVER & EXECUTIVE THESIS ==================== -->
<section class="page" id="page-1" style="padding:0;">
  <!-- Full-Bleed Architectural Dark-Slate Hero Masthead -->
  <div style="background:#0F172A; color:#FFFFFF; padding:12mm 15mm 9mm; position:relative; overflow:hidden;">
    <div style="position:absolute; inset:0; background-image:linear-gradient(to right, rgba(148,163,184,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.09) 1px, transparent 1px); background-size:9mm 9mm; pointer-events:none;"></div>
    <div style="position:relative; z-index:1;">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.16); padding-bottom:2.8mm; margin-bottom:6.5mm;">
        <div style="display:flex; align-items:center; gap:2.5mm;">
          <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="4" fill="#1D4ED8"/>
            <line x1="7" y1="17" x2="17" y2="7" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/>
            <polyline points="11.5,7 17,7 17,12.5" fill="none" stroke="#93C5FD" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="7" cy="17" r="2.2" fill="#FBBF24"/>
          </svg>
          <span style="font-weight:700; font-size:10pt; letter-spacing:-0.01em; color:#FFFFFF;">AxiomEngine</span>
          <span style="color:#94A3B8; font-size:7.8pt; margin-left:1.5mm;">Creative Engineering Challenge</span>
        </div>
        <span class="mono" style="font-size:7.2pt; color:#CBD5E1;">December 2026 · STEM Product Pitch</span>
      </div>

      <div style="display:inline-flex; gap:1.8mm; margin-bottom:3.2mm;">
        <span style="border-radius:999px; padding:0.7mm 2.4mm; font-size:6.8pt; font-weight:600; background:rgba(37,99,235,0.28); color:#BFDBFE; border:1px solid rgba(147,197,253,0.4);">System Architecture</span>
        <span style="border-radius:999px; padding:0.7mm 2.4mm; font-size:6.8pt; font-weight:600; background:rgba(16,185,129,0.24); color:#A7F3D0; border:1px solid rgba(110,231,183,0.35);">Live Prototype</span>
        <span style="border-radius:999px; padding:0.7mm 2.4mm; font-size:6.8pt; font-weight:600; background:rgba(245,158,11,0.22); color:#FDE68A; border:1px solid rgba(252,211,77,0.35);">Learning Science</span>
      </div>

      <h1 style="font-size:29.5pt; line-height:1.07; letter-spacing:-0.02em; margin-bottom:3.4mm; max-width:170mm; color:#FFFFFF;">
        Turning 1,000 Static STEM Questions into Verified Interactive Mastery
      </h1>
      <p style="font-size:10pt; line-height:1.46; color:#CBD5E1; max-width:162mm; margin:0;">
        An automated AI-to-deterministic compilation pipeline; paired with <strong style="color:#FFFFFF;">Newton’s Lab</strong>, a live interactive prototype proving how plain-English guidance, bespoke vector diagrams, and misconception-aware coaching replace passive PDFs.
      </p>
    </div>
  </div>

  <!-- Crisp White Editorial Lower Body -->
  <div style="padding:7mm 15mm 10mm; display:flex; flex-direction:column; flex:1; gap:4.5mm;">
    <!-- Core Thesis Contrast Box -->
    <div class="card" style="padding:3.4mm 4.2mm; border-left:3.5px solid #1D4ED8;">
      <div style="font-size:7.4pt; font-weight:700; color:#1D4ED8; margin-bottom:0.8mm;">Core architectural thesis</div>
      <p style="margin:0; font-size:8.9pt; color:#1F2937; line-height:1.45;">
        Most “AI EdTech” wraps static problems in a chat box, leaving passive consumption intact while letting LLMs hallucinate algebra. <strong>AxiomEngine cleanly separates creative pedagogy (AI) from mathematical truth and vector rendering (deterministic engines).</strong>
      </p>
    </div>

    <!-- 3 Proof Pillars -->
    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:3.4mm;">
      <div class="card-white" style="border-top:2.5px solid #047857;">
        <div class="mono" style="font-size:14.5pt; font-weight:600; color:#047857; margin-bottom:0.6mm;">0% math drift</div>
        <div style="font-weight:700; font-size:8pt; margin-bottom:0.8mm;">Zero-hallucination gate</div>
        <p style="margin:0; font-size:7.1pt; color:#4B5563; line-height:1.36;">Every LLM-authored Problem IR passes SymPy symbolic checks, Pint SI dimensional analysis, and 250 fuzz tests before publishing.</p>
      </div>
      <div class="card-white" style="border-top:2.5px solid #1D4ED8;">
        <div class="mono" style="font-size:14.5pt; font-weight:600; color:#1D4ED8; margin-bottom:0.6mm;">8 engines</div>
        <div style="font-weight:700; font-size:8pt; margin-bottom:0.8mm;">Programmatic visuals at scale</div>
        <p style="margin:0; font-size:7.1pt; color:#4B5563; line-height:1.36;">Instead of hand-coding 1,000 sims or broken AI images, 8 reusable parametric engines cover ~92% of engineering Math &amp; Physics.</p>
      </div>
      <div class="card-white" style="border-top:2.5px solid #B45309;">
        <div class="mono" style="font-size:14.5pt; font-weight:600; color:#B45309; margin-bottom:0.6mm;">~$0.65</div>
        <div style="font-weight:700; font-size:8pt; margin-bottom:0.8mm;">Batch compute · 1,000 Qs</div>
        <p style="margin:0; font-size:7.1pt; color:#4B5563; line-height:1.36;">With OpenAI <strong>gpt-6-luna</strong> Batch API ($0.05/1M in · $0.25/1M out), all 1,000 Qs compile for under a dollar (&lt;$0.001 per question).</p>
      </div>
    </div>

    <!-- Edge-to-Edge Browser-Framed Hero Showcase (ZERO letterboxing!) -->
    <div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.4mm;">
        <span style="font-size:7.6pt; font-weight:700; color:#111827;">Live prototype showcase - Newton’s Lab (Lunar Rover · Action &amp; Reaction)</span>
        <span class="mono" style="font-size:6.8pt; color:#047857; font-weight:600;">12/12 unit tests · Touch drag-to-push</span>
      </div>
      <div style="border:1px solid #C8C4B9; border-radius:7px; overflow:hidden; background:#0B1221;">
        <div style="background:#F1EFE9; border-bottom:1px solid #DDDAD1; padding:1.4mm 3mm; display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:1.4mm; align-items:center;">
            <span style="width:2.1mm; height:2.1mm; border-radius:50%; background:#EF4444; display:inline-block;"></span>
            <span style="width:2.1mm; height:2.1mm; border-radius:50%; background:#F59E0B; display:inline-block;"></span>
            <span style="width:2.1mm; height:2.1mm; border-radius:50%; background:#10B981; display:inline-block;"></span>
          </div>
          <span class="mono" style="font-size:6.4pt; color:#4B5563;">${shortLive}</span>
          <span class="mono" style="font-size:6.2pt; color:#6B7280;">60fps · SVG FBD</span>
        </div>
        <img src="assets/shot_hero_lunar.png" alt="Newton's Lab Lunar Rover Earthrise interactive simulation" style="width:100%; height:auto; display:block;" />
      </div>
    </div>

    <!-- Live Link + Vector QR Strip -->
    <div class="card-ink" style="display:flex; align-items:center; justify-content:space-between; gap:4.5mm; padding:3.4mm 4.4mm;">
      <div style="flex:1;">
        <div style="font-size:7.2pt; color:#93C5FD; font-weight:600; margin-bottom:0.8mm;">Open the interactive prototype right now (zero login or API key needed)</div>
        <div style="font-size:10.4pt; font-weight:600; margin-bottom:1.6mm;">
          <a href="${safeLive}" style="color:#FFFFFF; text-decoration:underline; text-decoration-color:#60A5FA;">${shortLive}</a>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:4mm; font-size:7.3pt; color:#D1D5DB;">
          <span>2-Min Demo (Voice + Music): <a href="${safeVideo}" style="color:#93C5FD; text-decoration:underline;">Watch walkthrough</a></span>
          <span>Source: <a href="${safeRepo}" style="color:#93C5FD; text-decoration:underline;">${shortRepo}</a></span>
        </div>
      </div>
      <div style="background:#FFFFFF; padding:1.2mm; border-radius:4px; text-align:center;">
        ${qrSvgRaw.replace('<svg ', '<svg class="qr-svg qr-svg-sm" aria-label="QR code to live Newton\'s Lab prototype" ')}
        <div class="mono" style="font-size:5.6pt; color:#374151; margin-top:0.5mm;">Scan to launch</div>
      </div>
    </div>

    <!-- Table of Contents strip -->
    <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:2mm; margin-top:auto; padding-top:2.5mm; border-top:1px solid #DDDAD1; font-size:7pt; color:#4B5563;">
      <div><strong class="mono" style="color:#111827;">02</strong> Pipeline &amp; IR</div>
      <div><strong class="mono" style="color:#111827;">03</strong> Pedagogy &amp; QA</div>
      <div><strong class="mono" style="color:#111827;">04</strong> Newton’s Lab</div>
      <div><strong class="mono" style="color:#111827;">05</strong> Scale to 1,000 Qs</div>
      <div><strong class="mono" style="color:#111827;">06</strong> 90-Day Roadmap</div>
    </div>
  </div>
</section>

<!-- ==================== PAGE 2: AXIOMENGINE 6-STAGE PIPELINE ==================== -->
<section class="page" id="page-2">
  <div class="running-header">
    <span><strong>AxiomEngine</strong> · Creative Engineering Challenge</span>
    <span>System Design & Automated Compilation</span>
  </div>

  <div class="section-kicker">Architecture - 1,000-question transformation pipeline</div>
  <h2 class="page-title">Compiling static textbooks into parameterized learning objects</h2>
  <p class="page-lead">
    Rather than prompting an LLM once per student at runtime (slow, expensive, error-prone), <strong>AxiomEngine</strong> runs an offline 6-stage compiler once per question bank. Every question emits a versioned, mathematically verified JSON Intermediate Representation (IR) that drives visuals, anti-memorization variants, and tutoring deterministically.
  </p>

  <!-- Crisp Full-Width Vector SVG Architecture Diagram -->
  <div class="card-white" style="padding:2.6mm 3mm; margin-bottom:3.4mm;">
    <div style="display:flex; justify-content:space-between; align-items:center; gap:2mm; margin-bottom:1.4mm;">
      <span style="font-size:7.5pt; font-weight:600; color:#111827;">Figure 1 - AxiomEngine 6-stage compilation pipeline</span>
      <span class="mono" style="font-size:6.3pt; color:#6B7280; white-space:nowrap;">Blue = AI · Green = Deterministic gate · Slate = Runtime</span>
    </div>
    <svg viewBox="0 0 740 182" width="100%" style="max-height:46mm; display:block;" aria-label="AxiomEngine 6-stage architecture diagram">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#4B5563"/>
        </marker>
        <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#DC2626"/>
        </marker>
        <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#B45309"/>
        </marker>
      </defs>

      <!-- Stage 1 -->
      <rect x="6" y="20" width="104" height="72" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.3"/>
      <text x="58" y="37" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="600" fill="#1D4ED8">STAGE 01</text>
      <text x="58" y="52" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.5" font-weight="700" fill="#111827">Ingest & Parse</text>
      <text x="58" y="66" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#374151">PDF / LaTeX / OCR</text>
      <text x="58" y="78" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#374151">→ Raw Problem AST</text>

      <!-- Arrow 1->2 -->
      <line x1="110" y1="56" x2="128" y2="56" stroke="#4B5563" stroke-width="1.4" marker-end="url(#arr)"/>

      <!-- Stage 2 -->
      <rect x="130" y="20" width="110" height="72" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.3"/>
      <text x="185" y="37" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="600" fill="#1D4ED8">STAGE 02</text>
      <text x="185" y="52" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.5" font-weight="700" fill="#111827">Canonical IR</text>
      <text x="185" y="66" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#374151">LLM extracts variables,</text>
      <text x="185" y="78" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#374151">invariants &amp; equations</text>

      <!-- Arrow 2->3 -->
      <line x1="240" y1="56" x2="258" y2="56" stroke="#4B5563" stroke-width="1.4" marker-end="url(#arr)"/>

      <!-- Stage 3 Verification Gate -->
      <rect x="260" y="14" width="118" height="84" rx="6" fill="#ECFDF5" stroke="#047857" stroke-width="1.8"/>
      <text x="319" y="31" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="700" fill="#047857">STAGE 03 · GATE</text>
      <text x="319" y="46" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.5" font-weight="700" fill="#111827">Verify &amp; Fuzz</text>
      <text x="319" y="60" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#065F46">• JSON Schema + Rules</text>
      <text x="319" y="71" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#065F46">• SymPy + Pint SI Units</text>
      <text x="319" y="82" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.4" fill="#065F46">• 250 NumPy Edge Cases</text>

      <!-- Retry Loop 3 -> 2 -->
      <path d="M 295 98 L 295 124 L 185 124 L 185 95" fill="none" stroke="#DC2626" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arr-red)"/>
      <rect x="200" y="116" width="84" height="15" rx="3" fill="#FEF2F2" stroke="#FECACA"/>
      <text x="242" y="126.5" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.8" font-weight="600" fill="#B91C1C">Fail: Auto-retry ≤ 3×</text>

      <!-- Residual Queue 3 -> SME -->
      <path d="M 342 98 L 342 152 L 386 152" fill="none" stroke="#B45309" stroke-width="1.3" stroke-dasharray="3 2" marker-end="url(#arr-amber)"/>
      <rect x="388" y="136" width="142" height="32" rx="5" fill="#FFFBEB" stroke="#D97706" stroke-width="1.1"/>
      <text x="459" y="150" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8" font-weight="700" fill="#92400E">Human SME Review Queue</text>
      <text x="459" y="161" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#92400E">~2–5% residual ambiguous items</text>

      <!-- Pass Arrow 3->4 -->
      <line x1="378" y1="56" x2="398" y2="56" stroke="#047857" stroke-width="1.6" marker-end="url(#arr)"/>
      <text x="388" y="49" text-anchor="middle" font-family="JetBrains Mono" font-size="6.5" font-weight="600" fill="#047857">PASS</text>

      <!-- Stage 4 -->
      <rect x="400" y="20" width="102" height="72" rx="6" fill="#F7F6F2" stroke="#4B5563" stroke-width="1.2"/>
      <text x="451" y="37" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="600" fill="#4B5563">STAGE 04</text>
      <text x="451" y="52" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.3" font-weight="700" fill="#111827">Visual Compiler</text>
      <text x="451" y="66" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.3" fill="#374151">FBD Spec → SVG /</text>
      <text x="451" y="78" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="7.3" fill="#374151">Canvas / Manim clip</text>

      <!-- Split arrows 4 -> 5a & 5b -->
      <line x1="502" y1="42" x2="520" y2="38" stroke="#4B5563" stroke-width="1.2" marker-end="url(#arr)"/>
      <line x1="502" y1="70" x2="520" y2="78" stroke="#4B5563" stroke-width="1.2" marker-end="url(#arr)"/>

      <!-- Stage 5A (Re-skinning) -->
      <rect x="522" y="14" width="100" height="42" rx="5" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.2"/>
      <text x="572" y="30" text-anchor="middle" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#1D4ED8">STAGE 05 · SKINS</text>
      <text x="572" y="42" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8.2" font-weight="700" fill="#111827">Context Re-Skin</text>
      <text x="572" y="51" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.6" fill="#4B5563">Crate · Rover · Sled</text>

      <!-- Stage 5B (Socratic) -->
      <rect x="522" y="63" width="100" height="42" rx="5" fill="#EEF2FF" stroke="#4338CA" stroke-width="1.2"/>
      <text x="572" y="79" text-anchor="middle" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#4338CA">STAGE 06 · TUTOR</text>
      <text x="572" y="91" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8.2" font-weight="700" fill="#111827">Misconceptions</text>
      <text x="572" y="100" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.6" fill="#4B5563">3-Rung Socratic Graph</text>

      <!-- Merge arrows -> Stage Store -->
      <line x1="622" y1="36" x2="640" y2="50" stroke="#4B5563" stroke-width="1.2" marker-end="url(#arr)"/>
      <line x1="622" y1="84" x2="640" y2="70" stroke="#4B5563" stroke-width="1.2" marker-end="url(#arr)"/>

      <!-- Final Output Store -->
      <rect x="642" y="22" width="92" height="76" rx="6" fill="#111827"/>
      <text x="688" y="42" text-anchor="middle" font-family="JetBrains Mono" font-size="7.4" font-weight="600" fill="#93C5FD">OUTPUT</text>
      <text x="688" y="57" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.2" font-weight="700" fill="#FFFFFF">Interactive</text>
      <text x="688" y="69" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="9.2" font-weight="700" fill="#FFFFFF">Object Store</text>
      <text x="688" y="84" text-anchor="middle" font-family="JetBrains Mono" font-size="6.6" fill="#D1D5DB">Versioned JSON +</text>
      <text x="688" y="92" text-anchor="middle" font-family="JetBrains Mono" font-size="6.6" fill="#D1D5DB">Deterministic UI</text>
    </svg>
  </div>

  <!-- Two-Column: Concrete IR JSON + Anti-Memorization Design -->
  <div style="display:grid; grid-template-columns:1.22fr 0.78fr; gap:3.4mm; margin-bottom:3.4mm;">
    <div>
      <div style="font-size:7.8pt; font-weight:600; color:#111827; margin-bottom:1.5mm;">
        Concrete Canonical Problem IR (<span class="mono" style="font-weight:500; font-size:7.2pt;">mech-newton2-friction-042</span>)
      </div>
      <pre class="code-block">{
  <span class="hl-k">"id"</span>: <span class="hl-s">"mech-newton2-friction-042"</span>,
  <span class="hl-k">"renderer_engine"</span>: <span class="hl-s">"mechanics_2d_fbd"</span>,
  <span class="hl-k">"variables"</span>: {
    <span class="hl-k">"m"</span>:    { <span class="hl-k">"unit"</span>: <span class="hl-s">"kg"</span>,    <span class="hl-k">"range"</span>: [<span class="hl-n">8</span>, <span class="hl-n">40</span>],   <span class="hl-k">"step"</span>: <span class="hl-n">2</span> },
    <span class="hl-k">"F"</span>:    { <span class="hl-k">"unit"</span>: <span class="hl-s">"N"</span>,     <span class="hl-k">"range"</span>: [<span class="hl-n">40</span>, <span class="hl-n">260</span>], <span class="hl-k">"step"</span>: <span class="hl-n">10</span> },
    <span class="hl-k">"mu_s"</span>: { <span class="hl-k">"unit"</span>: <span class="hl-s">"1"</span>,     <span class="hl-k">"range"</span>: [<span class="hl-n">0.25</span>, <span class="hl-n">0.65</span>] },
    <span class="hl-k">"mu_k"</span>: { <span class="hl-k">"unit"</span>: <span class="hl-s">"1"</span>,     <span class="hl-k">"range"</span>: [<span class="hl-n">0.15</span>, <span class="hl-n">0.50</span>] },
    <span class="hl-k">"g"</span>:    { <span class="hl-k">"unit"</span>: <span class="hl-s">"m/s^2"</span>, <span class="hl-k">"from_skin"</span>: <span class="hl-n">true</span> }
  },
  <span class="hl-k">"invariants"</span>: [<span class="hl-s">"m &gt; 0"</span>, <span class="hl-s">"0 &lt;= mu_k"</span>, <span class="hl-s">"mu_k &lt; mu_s"</span>],
  <span class="hl-k">"symbolic_solution"</span>: {
    <span class="hl-k">"N"</span>: <span class="hl-s">"m * g"</span>,
    <span class="hl-k">"f_s_max"</span>: <span class="hl-s">"mu_s * N"</span>,
    <span class="hl-k">"f_actual"</span>: <span class="hl-s">"Piecewise((-F, Abs(F)&lt;=f_s_max), (-mu_k*N, True))"</span>,
    <span class="hl-k">"a"</span>: <span class="hl-s">"(F + f_actual) / m"</span>
  },
  <span class="hl-k">"skins"</span>: [<span class="hl-s">"warehouse_crate"</span>, <span class="hl-s">"lunar_rover"</span>, <span class="hl-s">"ice_sled"</span>],
  <span class="hl-k">"misconception_detectors"</span>: [
    <span class="hl-s">"FORGOT_FRICTION"</span>, <span class="hl-s">"STATIC_AS_KINETIC"</span>,
    <span class="hl-s">"MASS_VS_WEIGHT"</span>,  <span class="hl-s">"LINEAR_SCALING_TRAP_WITH_FRICTION"</span>
  ],
  <span class="hl-k">"verification"</span>: {
    <span class="hl-k">"status"</span>: <span class="hl-s">"verified"</span>,
    <span class="hl-k">"engine"</span>: <span class="hl-s">"sympy-1.13 + pint-0.24"</span>,
    <span class="hl-k">"fuzz_cases_passed"</span>: <span class="hl-n">250</span>
  }
}</pre>
    </div>

    <div style="display:flex; flex-direction:column; gap:2.2mm;">
      <div class="card" style="padding:2.3mm 3mm;">
        <div style="font-weight:700; font-size:7.9pt; margin-bottom:0.8mm; color:#111827;">Seeded anti-memorization</div>
        <p style="margin:0; font-size:7.1pt; color:#374151; line-height:1.36;">
          Every student attempt spawns a deterministic seed: <span class="mono" style="font-size:6.4pt;">hash(student_id, q_id, attempt)</span>. Parameters regenerate inside valid bounds (<span class="mono">μₖ &lt; μₛ</span>), eliminating answer sharing while keeping 100% reproducible grading keys.
        </p>
      </div>
      <div class="card" style="padding:2.3mm 3mm;">
        <div style="font-weight:700; font-size:7.9pt; margin-bottom:0.8mm; color:#111827;">Edge-case stratification</div>
        <p style="margin:0; font-size:7.1pt; color:#374151; line-height:1.36;">
          AxiomEngine enforces mastery quotas, ensuring each student encounters at least one <em>stiction hold</em> (<span class="mono">F ≤ fₛ,max</span>) and one <em>breakaway</em> variant per topic.
        </p>
      </div>
      <div class="card" style="background:#EFF6FF; border-color:#BFDBFE; padding:2.3mm 3mm;">
        <div style="font-weight:700; font-size:7.9pt; margin-bottom:0.8mm; color:#1E40AF;">Why not raster AI images?</div>
        <p style="margin:0; font-size:7.05pt; color:#1E3A8A; line-height:1.36;">
          Image diffusion models draw wrong arrow lengths and garbled subscripts. Compiling a declarative <strong>Visual IR</strong> into crisp SVG/Canvas guarantees exact scale parity with the physics solver.
        </p>
      </div>
    </div>
  </div>

  <!-- Batch Economics Table -->
  <div class="card-white" style="padding:2.8mm 3.4mm;">
    <div style="font-size:7.6pt; font-weight:700; color:#111827; margin-bottom:1.5mm;">
      Batch economics &amp; throughput - transforming all 1,000 engineering questions
    </div>
    <table class="clean">
      <thead>
        <tr>
          <th style="width:27%;">Pipeline Dimension</th>
          <th style="width:23%;">Traditional Manual</th>
          <th style="width:27%;">AxiomEngine (Batch AI + Gates)</th>
          <th style="width:23%;">Impact / Savings</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Total Authoring Effort</strong></td>
          <td>500–800 SME hours (~40 min/Q)</td>
          <td>~20 min compute + <strong>2–3 hrs SME review</strong></td>
          <td><span class="badge badge-green">~99% faster</span></td>
        </tr>
        <tr>
          <td><strong>Token &amp; Compute Budget</strong></td>
          <td>$25,000–$60,000 contractor cost</td>
          <td><strong>gpt-6-luna</strong> Batch (5.2M tok, 1.3× retry) = <strong>$0.55–$0.65</strong></td>
          <td><span class="badge badge-blue">&lt;$0.001 per Q</span></td>
        </tr>
        <tr>
          <td><strong>Visual Asset Generation</strong></td>
          <td>Bespoke Illustrator/GeoGebra files</td>
          <td>8 declarative renderer engines + optional Manim</td>
          <td>Zero broken diagrams</td>
        </tr>
        <tr>
          <td><strong>Quality / Accuracy Gate</strong></td>
          <td>Manual spot-check sampling</td>
          <td>100% automated SymPy + Pint + 250-case fuzzing</td>
          <td>95–98% straight-through</td>
        </tr>
        <tr>
          <td><strong>Anti-Memorization Variants</strong></td>
          <td>1 static instance per question</td>
          <td>Seeded infinite valid variants per schema</td>
          <td>Cheating-resistant</td>
        </tr>
      </tbody>
    </table>
    <p style="margin:2.2mm 0 0; font-size:7pt; color:#6B7280;">
      <strong>Pricing math (OpenAI gpt-6-luna Batch API, 50% off):</strong> $0.05/1M input · $0.25/1M output · $0.005/1M cached input. At ~2,500 in + ~1,500 out tokens/Q with 1.3× retry buffer (3.25M in + 1.95M out = 5.2M tokens): 3.25×$0.05 + 1.95×$0.25 = <strong>$0.65 uncached</strong> (~<strong>$0.55</strong> with cached shared schema). Q&amp;A defaults to <span class="mono">gpt-6-luna</span> with optional Gemini fallback.
    </p>
  </div>

  <div class="running-footer">
    <span>AxiomEngine Architecture Brief · Option A (PDF + Live Prototype)</span>
    <span class="page-num">02 / 06</span>
  </div>
</section>

<!-- ==================== PAGE 3: PEDAGOGY & ZERO-HALLUCINATION GATE ==================== -->
<section class="page" id="page-3">
  <div class="running-header">
    <span><strong>AxiomEngine</strong> · Creative Engineering Challenge</span>
    <span>Learning Science &amp; Mathematical Verification</span>
  </div>

  <div class="section-kicker">Pedagogy &amp; reliability engineering</div>
  <h2 class="page-title">Diagnosing <em>why</em> students miss, and catching AI errors first</h2>
  <p class="page-lead">
    Effective STEM software does two things relentlessly well: it activates student intuition <strong>before</strong> revealing answers (Predict–Observe–Explain), and it guarantees that no hallucinated formula ever reaches a learner’s screen.
  </p>

  <div style="display:grid; grid-template-columns:1.05fr 0.95fr; gap:3.4mm; margin-bottom:3.4mm;">
    <!-- Left Column: POE Loop SVG -->
    <div class="card-white" style="display:flex; flex-direction:column; gap:2mm; padding:2.6mm 3mm;">
      <div style="font-size:7.6pt; font-weight:700; color:#111827;">Figure 2 - Predict–Observe–Explain (POE) active recall loop</div>
      <svg viewBox="0 0 380 116" width="100%" style="max-height:30mm; display:block;" aria-label="Predict Observe Explain active recall cycle">
        <defs>
          <marker id="poe-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#1D4ED8"/>
          </marker>
        </defs>
        <!-- Node 1 -->
        <rect x="6" y="18" width="104" height="72" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.3"/>
        <text x="58" y="36" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="700" fill="#1D4ED8">1. PREDICT</text>
        <text x="58" y="51" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8.2" font-weight="700" fill="#111827">Lock intuition</text>
        <text x="58" y="64" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">Sliders lock until user</text>
        <text x="58" y="74" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">commits hypothesis</text>
        <line x1="110" y1="54" x2="132" y2="54" stroke="#1D4ED8" stroke-width="1.5" marker-end="url(#poe-arr)"/>
        <!-- Node 2 -->
        <rect x="136" y="18" width="106" height="72" rx="6" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.3"/>
        <text x="189" y="36" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="700" fill="#DC2626">2. OBSERVE</text>
        <text x="189" y="51" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8.2" font-weight="700" fill="#111827">Cognitive conflict</text>
        <text x="189" y="64" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">Sim runs with ghost</text>
        <text x="189" y="74" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">prediction vs. truth</text>
        <line x1="242" y1="54" x2="264" y2="54" stroke="#1D4ED8" stroke-width="1.5" marker-end="url(#poe-arr)"/>
        <!-- Node 3 -->
        <rect x="268" y="18" width="106" height="72" rx="6" fill="#ECFDF5" stroke="#047857" stroke-width="1.3"/>
        <text x="321" y="36" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="700" fill="#047857">3. EXPLAIN</text>
        <text x="321" y="51" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="8.2" font-weight="700" fill="#111827">Transfer synthesis</text>
        <text x="321" y="64" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">3-rung Socratic guide</text>
        <text x="321" y="74" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.9" fill="#374151">links math to FBD</text>
        <!-- Return feedback -->
        <path d="M 321 90 L 321 108 L 58 108 L 58 93" fill="none" stroke="#6B7280" stroke-width="1" stroke-dasharray="3 3" marker-end="url(#poe-arr)"/>
        <text x="189" y="105" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="6.7" fill="#4B5563">New seeded variant / Context Re-Skin confirms genuine transfer</text>
      </svg>

      <div style="font-size:7.6pt; color:#374151; line-height:1.42; background:#F7F6F2; border:1px solid #E7E4DC; border-radius:4px; padding:2.5mm 3mm;">
        <strong>Hybrid tutor architecture:</strong> Deterministic algebraic detectors classify 80–90% of predictable errors in <em>&lt;1 ms at zero API cost</em>. Only open-ended student questions fall through to a constrained LLM injected with the verified IR; a strict system rule prohibiting spoiler answers.
      </div>
    </div>

    <!-- Right Column: 4-Gate Zero-Hallucination Harness -->
    <div class="card-white" style="display:flex; flex-direction:column; gap:1.6mm; padding:2.6mm 3mm;">
      <div style="font-size:7.6pt; font-weight:700; color:#111827;">Figure 3 - 4-gate symbolic &amp; visual verification harness</div>

      <div style="display:flex; flex-direction:column; gap:1.3mm;">
        <div style="display:flex; gap:2mm; align-items:flex-start; background:#FAF9F6; border:1px solid #E7E4DC; border-radius:4px; padding:1.4mm 2mm;">
          <span class="badge badge-blue mono" style="flex-shrink:0;">G1</span>
          <div style="font-size:6.95pt; line-height:1.28;"><strong>Schema &amp; Invariants (Pydantic / AJV)</strong> - Rejects missing fields, invalid renderer IDs, or impossible <span class="mono">μₖ &gt; μₛ</span>.</div>
        </div>
        <div style="display:flex; gap:2mm; align-items:flex-start; background:#FAF9F6; border:1px solid #E7E4DC; border-radius:4px; padding:1.4mm 2mm;">
          <span class="badge badge-green mono" style="flex-shrink:0;">G2</span>
          <div style="font-size:6.95pt; line-height:1.28;"><strong>Symbolic Equivalence (SymPy)</strong> - Checks <span class="mono">simplify(llm - ref) == 0</span> and piecewise breakaway continuity.</div>
        </div>
        <div style="display:flex; gap:2mm; align-items:flex-start; background:#FAF9F6; border:1px solid #E7E4DC; border-radius:4px; padding:1.4mm 2mm;">
          <span class="badge badge-amber mono" style="flex-shrink:0;">G3</span>
          <div style="font-size:6.95pt; line-height:1.28;"><strong>Dimensional Analysis (Pint)</strong> - Validates SI compatibility on every term (<span class="mono">kg·m/s² == N</span>, never <span class="mono">N − kg</span>).</div>
        </div>
        <div style="display:flex; gap:2mm; align-items:flex-start; background:#FAF9F6; border:1px solid #E7E4DC; border-radius:4px; padding:1.4mm 2mm;">
          <span class="badge badge-indigo mono" style="flex-shrink:0;">G4</span>
          <div style="font-size:6.95pt; line-height:1.28;"><strong>Fuzz &amp; Render QA (NumPy + Chrome)</strong> - 250 draws check zero NaN/div-by-zero; headless checks flag clipped labels.</div>
        </div>
      </div>

      <!-- Concrete Caught Hallucination Example -->
      <div style="background:#FEF2F2; border:1px solid #FECACA; border-left:3px solid #DC2626; border-radius:4px; padding:1.8mm 2.4mm; font-size:6.8pt; line-height:1.3;">
        <div style="font-weight:700; color:#991B1B; margin-bottom:0.5mm;">Real failure caught by Gate 3 (Pint)</div>
        <div class="mono" style="font-size:6.15pt; color:#7F1D1D;">LLM: f_k = mu_k * m   // dropped g<br/>Pint: DimensionalityError [force]-[mass]<br/>Retry: f_k = mu_k*m*g → [N] == [N] PASS</div>
      </div>
    </div>
  </div>

  <!-- Full-Width Misconception Matrix -->
  <div class="card-white" style="margin-bottom:3.2mm; padding:2.6mm 3.2mm;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2mm;">
      <span style="font-size:8pt; font-weight:700; color:#111827;">Misconception-to-Socratic Escalation Matrix (implemented live in Newton’s Lab)</span>
      <span class="mono" style="font-size:6.9pt; color:#6B7280;">Every hint interpolates the student’s exact slider values</span>
    </div>
    <table class="clean">
      <thead>
        <tr>
          <th style="width:21%;">Misconception Code</th>
          <th style="width:18%;">Algebraic Signature</th>
          <th style="width:19%;">Rung 1 · Visual Cue</th>
          <th style="width:22%;">Rung 2 · Socratic Question</th>
          <th style="width:20%;">Rung 3 · Experiment</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">LINEAR_SCALING_TRAP</span></td>
          <td class="mono" style="font-size:6.6pt;">ans ≈ a₁ / 2<br/>(while μₖ &gt; 0)</td>
          <td>Pulse amber <strong>W</strong> &amp; red <strong>f</strong> vectors growing 2×</td>
          <td>“Mass doubled to 30 kg; what else grew besides inertia?”</td>
          <td>One-click flip to <em>Ice Sled</em> (μₖ = 0.03) to see a₁/2 hold</td>
        </tr>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">FORGOT_FRICTION</span></td>
          <td class="mono" style="font-size:6.6pt;">ans ≈ F / m</td>
          <td>Pulse crimson <strong>f</strong> arrow opposing <strong>F<sub>app</sub></strong></td>
          <td>“Does concrete push back against your {F} N force?”</td>
          <td>Compare concrete vs. near-frictionless track</td>
        </tr>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">STATIC_AS_KINETIC</span></td>
          <td class="mono" style="font-size:6.6pt;">F ≤ f<sub>s,max</sub> &amp; used μₖ</td>
          <td>Highlight red ceiling notch on Force slider</td>
          <td>“Starting at rest, must you beat μₛ ({μₛ}) or μₖ ({μₖ})?”</td>
          <td>Isolate FBD to verify F<sub>net</sub> = 0 N</td>
        </tr>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">MASS_VS_WEIGHT</span></td>
          <td class="mono" style="font-size:6.6pt;">used μₖ · m (no g)</td>
          <td>Pulse green <strong>N</strong> &amp; amber <strong>W = m·g</strong></td>
          <td>“What are the units of μₖ·m? Where does g enter?”</td>
          <td>Switch to <em>Lunar Rover</em> to watch W shrink 6×</td>
        </tr>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">GRAVITY_SCALES_INERTIA</span></td>
          <td class="mono" style="font-size:6.6pt;">F<sub>earth</sub> · (g<sub>M</sub>/g<sub>E</sub>)</td>
          <td>Contrast tiny <strong>W</strong> vs. large <strong>F<sub>app</sub></strong> on Moon</td>
          <td>“In zero-g deep space, how much thrust moves {m} kg?”</td>
          <td>Toggle Earth ↔ Moon side by side</td>
        </tr>
        <tr>
          <td><span class="mono" style="font-size:6.4pt; font-weight:600; color:#B45309;">SIGN_INVERSION</span></td>
          <td class="mono" style="font-size:6.6pt;">ans ≈ (F + fₖ) / m</td>
          <td>Highlight opposing <strong>F<sub>app</sub></strong> &amp; <strong>f</strong> axes</td>
          <td>“Opposing arrows point +x and −x. Add or subtract?”</td>
          <td>Toggle FBD Isolation axis overlay</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Why Context Re-Skinning Drives Far Transfer -->
  <div class="card" style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:4mm; border-left:3.5px solid #1D4ED8;">
    <div>
      <div style="font-weight:700; font-size:8pt; color:#111827; margin-bottom:1mm;">1. Deep structural transfer</div>
      <p style="margin:0; font-size:7.4pt; color:#374151; line-height:1.38;">Students stop memorizing “wood crate = formula #2.” Seeing the same IR inside Aerospace, Logistics, and Winter Sports exposes the invariant physics underneath.</p>
    </div>
    <div>
      <div style="font-weight:700; font-size:8pt; color:#111827; margin-bottom:1mm;">2. Discipline-specific engagement</div>
      <p style="margin:0; font-size:7.4pt; color:#374151; line-height:1.38;">Mechanical engineers can learn with cranes; aerospace students with lunar rovers; robotics majors with wheeled AGVs; zero extra math authoring cost.</p>
    </div>
    <div>
      <div style="font-weight:700; font-size:8pt; color:#111827; margin-bottom:1mm;">3. Zero-key accessibility</div>
      <p style="margin:0; font-size:7.4pt; color:#374151; line-height:1.38;">Because the deterministic misconception graph runs locally in the browser, reviewers and low-bandwidth classrooms get instant feedback with zero API latency or cost.</p>
    </div>
  </div>

  <div class="running-footer">
    <span>AxiomEngine Architecture Brief · Option A (PDF + Live Prototype)</span>
    <span class="page-num">03 / 06</span>
  </div>
</section>

<!-- ==================== PAGE 4: LIVE PROTOTYPE SHOWCASE ==================== -->
<section class="page" id="page-4">
  <div class="running-header">
    <span><strong>AxiomEngine</strong> · Creative Engineering Challenge</span>
    <span>Live Prototype Showcase - Newton’s Lab</span>
  </div>

  <div class="section-kicker">Working proof of concept - built with Vite, React, TypeScript &amp; Vitest</div>
  <h2 class="page-title">Newton’s Lab: every concept wired to real physics</h2>
  <p class="page-lead">
    All three screenshots below were captured directly from the live running prototype at 2× DPR. Zero hardcoded mock states; every vector arrow, slider notch, equation term, and graph point is driven by a pure fixed-timestep solver (<span class="mono">Δt = 1/120 s</span>) with explicit static-vs-kinetic stiction capture.
  </p>

  <!-- Zero-Letterbox Asymmetric Gallery: Challenge 2 (Left) + All 3 Worlds (Right) -->
  <div style="display:grid; grid-template-columns:1.05fr 0.95fr; gap:3.4mm; margin-bottom:3.4mm; align-items:start;">
    <div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:2mm; margin-bottom:1.2mm;">
        <span style="font-size:7.3pt; font-weight:700; color:#111827;">A. Quiz - “Double the mass” POE trap diagnosis</span>
        <span class="badge badge-amber" style="font-size:6.2pt;">2.53 vs 1.06 m/s²</span>
      </div>
      <div style="border:1px solid #C8C4B9; border-radius:6px; overflow:hidden; background:#FFFFFF;">
        <img src="assets/shot_challenge.png" alt="Challenge 2 Double the Mass full workflow with misconception diagnosis and telemetry graphs" style="width:100%; height:auto; display:block;" />
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:3mm;">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.1mm;">
          <span style="font-size:7.2pt; font-weight:700; color:#111827;">B. Learn view - Warehouse Crate + narrator</span>
          <span class="mono" style="font-size:6.1pt; color:#6B7280;">W=196 N · fₖ=62.8 N</span>
        </div>
        <div style="border:1px solid #C8C4B9; border-radius:6px; overflow:hidden; background:#FFFFFF;">
          <img src="assets/shot_hero_crate.png" alt="V3 Learn mode with sunlit Warehouse Crate, exterior vectors, and live narrator" style="width:100%; height:auto; display:block;" />
        </div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.1mm;">
          <span style="font-size:7.2pt; font-weight:700; color:#111827;">C. 1st Law - Alpine Ice Sled (inertia glide)</span>
          <span class="mono" style="font-size:6.1pt; color:#6B7280;">v=4.3 m/s · f=5.9 N</span>
        </div>
        <div style="border:1px solid #C8C4B9; border-radius:6px; overflow:hidden; background:#E8F6FE;">
          <img src="assets/shot_hero_ice.png" alt="V3 Alpine Ice Sled gliding with zero-overlap exterior force arrows" style="width:100%; height:auto; display:block;" />
        </div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.1mm;">
          <span style="font-size:7.2pt; font-weight:700; color:#111827;">D. 3rd Law - Lunar Rover + reaction pairs</span>
          <span class="mono" style="font-size:6.1pt; color:#6B7280;">g=1.62 · W=32 N</span>
        </div>
        <div style="border:1px solid #C8C4B9; border-radius:6px; overflow:hidden; background:#0B1221;">
          <img src="assets/shot_hero_lunar.png" alt="V3 Lunar Rover with starry Earthrise sky and reaction pairs" style="width:100%; height:auto; display:block;" />
        </div>
      </div>
    </div>
  </div>

  <!-- Numbered Callout Legend Grid -->
  <div style="display:grid; grid-template-columns:1fr 1fr; gap:2.2mm 4mm; margin-bottom:3.4mm; font-size:7.2pt; color:#374151; line-height:1.35;">
    <div style="display:flex; align-items:flex-start;"><span class="pin">1</span><div><strong>Fixed-timestep physics engine:</strong> Semi-implicit Euler solver (<span class="mono">Δt = 1/120 s</span>) with zero-crossing stiction capture prevents micro-jitter at rest. 12/12 Vitest unit tests verify invariants.</div></div>
    <div style="display:flex; align-items:flex-start;"><span class="pin">2</span><div><strong>Proportional SVG FBD + 3rd Law pairs:</strong> Arrows scale directly with Newtons (<span class="mono">Scale: 1 px = X N</span> badge shown live). Toggle <em>FBD isolation</em> or dashed reaction pairs on surface/pusher.</div></div>
    <div style="display:flex; align-items:flex-start;"><span class="pin">3</span><div><strong>Real human-voice guide &amp; Dark/Light Mode:</strong> 14 natural Cartesia human-voice clips explain laws, terms, and kid-friendly bottom Quiz answers while learners move sliders. Press <span class="mono">D</span> to toggle Dark Mode anytime.</div></div>
    <div style="display:flex; align-items:flex-start;"><span class="pin">4</span><div><strong>IR Inspector + optional Live AI tutor:</strong> Collapsible drawer reveals the live JSON IR &amp; SymPy gate badges; optional BYO <strong>OpenAI (<span class="mono">gpt-6-luna</span>)</strong> or Gemini key enables freeform Socratic Q&amp;A using whichever key is supplied.</div></div>
  </div>

  <!-- Live CTA Bar -->
  <div class="card" style="display:flex; align-items:center; justify-content:space-between; gap:4mm; background:#EFF6FF; border-color:#BFDBFE; padding:2.6mm 3.6mm; margin-bottom:2mm;">
    <div style="flex:1;">
      <div style="font-size:8.2pt; font-weight:700; color:#1E3A8A; margin-bottom:0.6mm;">Test every feature interactively in your browser</div>
      <div style="font-size:7.2pt; color:#1E40AF; line-height:1.38;">
        Submit <span class="mono">2.53 m/s²</span> on Challenge 2, switch <strong>Crate → Rover → Sled</strong>, click <strong>New variant</strong>, and open <strong>Inspect JSON</strong>.<br/>
        Live app: <a href="${safeLive}" style="text-decoration:underline; font-weight:600;">${shortLive}</a>
      </div>
    </div>
    <div style="background:#FFFFFF; padding:1mm; border-radius:4px;">
      ${qrSvgRaw.replace('<svg ', '<svg class="qr-svg qr-svg-sm" aria-label="QR code to Newton\'s Lab" ')}
    </div>
  </div>

  <div class="running-footer">
    <span>AxiomEngine Architecture Brief · Option A (PDF + Live Prototype)</span>
    <span class="page-num">04 / 06</span>
  </div>
</section>

<!-- ==================== PAGE 5: SCALING TO 1,000 QUESTIONS ==================== -->
<section class="page" id="page-5">
  <div class="running-header">
    <span><strong>AxiomEngine</strong> · Creative Engineering Challenge</span>
    <span>Scaling Across 1,000 Engineering Math &amp; Physics Questions</span>
  </div>

  <div class="section-kicker">Reusable renderer registry - horizontal scalability</div>
  <h2 class="page-title">8 parametric engines power 92% of an entire engineering bank</h2>
  <p class="page-lead">
    The secret to scaling beyond Newton’s Laws isn’t building 1,000 bespoke React pages; it’s building a compact registry of <strong>8 composable visual engines</strong> parameterized by our Canonical Problem IR. Adding 100 new circuit or eigenvalue problems requires <em>zero new frontend code</em>.
  </p>

  <!-- 8-Tile Engine Registry Grid -->
  <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:3.2mm; margin-bottom:4.8mm;">
    <!-- 1 Mechanics -->
    <div class="engine-card" style="border-top:2.5px solid #1D4ED8;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="8" y1="28" x2="102" y2="28" stroke="#78716C" stroke-width="1.5"/>
        <rect x="38" y="10" width="26" height="18" rx="2" fill="#E5E7EB" stroke="#374151" stroke-width="1.2"/>
        <line x1="51" y1="19" x2="86" y2="19" stroke="#1D4ED8" stroke-width="2"/>
        <polygon points="86,19 80,15.5 80,22.5" fill="#1D4ED8"/>
        <line x1="51" y1="28" x2="22" y2="28" stroke="#DC2626" stroke-width="1.8"/>
        <polygon points="22,28 28,25 28,31" fill="#DC2626"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">mechanics_2d_fbd</div>
      <div class="mono" style="font-size:6.8pt; color:#1D4ED8; font-weight:600;">~200 Qs · BUILT LIVE</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Statics, Newton’s Laws, friction, ramps, pulleys, torque.</div>
    </div>

    <!-- 2 Kinematics -->
    <div class="engine-card" style="border-top:2.5px solid #047857;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="12" y1="28" x2="100" y2="28" stroke="#9CA3AF" stroke-width="1"/>
        <line x1="12" y1="6" x2="12" y2="28" stroke="#9CA3AF" stroke-width="1"/>
        <path d="M 12 27 Q 45 2, 96 27" fill="none" stroke="#047857" stroke-width="1.8"/>
        <path d="M 12 27 L 54 11" fill="none" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="3 2"/>
        <circle cx="54" cy="14.5" r="2.6" fill="#047857"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">kinematics_grapher</div>
      <div class="mono" style="font-size:6.8pt; color:#047857; font-weight:600;">~140 Qs · Phase 2</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Synced x(t), v(t), a(t) curves, projectiles, area/tangent scrubbers.</div>
    </div>

    <!-- 3 Circuits -->
    <div class="engine-card" style="border-top:2.5px solid #B45309;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <rect x="20" y="7" width="70" height="20" fill="none" stroke="#374151" stroke-width="1.3"/>
        <rect x="44" y="3" width="22" height="8" rx="1" fill="#FFFBEB" stroke="#B45309" stroke-width="1.3"/>
        <line x1="14" y1="14" x2="26" y2="14" stroke="#B45309" stroke-width="2"/>
        <line x1="17" y1="19" x2="23" y2="19" stroke="#B45309" stroke-width="1.4"/>
        <circle cx="90" cy="17" r="4" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.3"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">circuit_kirchhoff</div>
      <div class="mono" style="font-size:6.8pt; color:#B45309; font-weight:600;">~120 Qs · Phase 2</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Nodal/mesh loops, animated current flow, RC/RL transients, probes.</div>
    </div>

    <!-- 4 Vector / Eigen -->
    <div class="engine-card" style="border-top:2.5px solid #4338CA;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="16" y1="28" x2="96" y2="28" stroke="#D1D5DB" stroke-width="1"/>
        <line x1="22" y1="6" x2="22" y2="30" stroke="#D1D5DB" stroke-width="1"/>
        <line x1="22" y1="28" x2="72" y2="9" stroke="#4338CA" stroke-width="2"/>
        <polygon points="72,9 65,9 68,14.5" fill="#4338CA"/>
        <line x1="22" y1="28" x2="80" y2="24" stroke="#1D4ED8" stroke-width="1.6"/>
        <polygon points="80,24 74,21.5 74.5,27" fill="#1D4ED8"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">vector_eigen_space</div>
      <div class="mono" style="font-size:6.8pt; color:#4338CA; font-weight:600;">~130 Qs · Phase 2</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Draggable basis vectors, matrix warps, eigenvectors, dot/cross.</div>
    </div>

    <!-- 5 Waves -->
    <div class="engine-card" style="border-top:2.5px solid #0369A1;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="8" y1="17" x2="102" y2="17" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="2 2"/>
        <path d="M 8 17 C 20 2, 32 2, 44 17 C 56 32, 68 32, 80 17 C 88 7, 94 7, 102 17" fill="none" stroke="#0369A1" stroke-width="1.8"/>
        <path d="M 8 17 C 20 28, 32 28, 44 17 C 56 6, 68 6, 80 17 C 88 25, 94 25, 102 17" fill="none" stroke="#93C5FD" stroke-width="1.2" stroke-dasharray="3 2"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">wave_oscillator</div>
      <div class="mono" style="font-size:6.8pt; color:#0369A1; font-weight:600;">~100 Qs · Phase 2</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">SHM springs, damped resonance, phase portraits, standing waves.</div>
    </div>

    <!-- 6 Optics -->
    <div class="engine-card" style="border-top:2.5px solid #7C3AED;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="8" y1="17" x2="102" y2="17" stroke="#CBD5E1" stroke-width="1"/>
        <ellipse cx="55" cy="17" rx="4.5" ry="13" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.3"/>
        <polyline points="12,10 55,10 96,24" fill="none" stroke="#DC2626" stroke-width="1.3"/>
        <polyline points="12,24 55,24 96,10" fill="none" stroke="#DC2626" stroke-width="1.3"/>
        <circle cx="75.5" cy="17" r="2" fill="#7C3AED"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">ray_optics_bench</div>
      <div class="mono" style="font-size:6.8pt; color:#7C3AED; font-weight:600;">~70 Qs · Phase 3</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Lenses, mirrors, Snell refraction rays, live focal point dragging.</div>
    </div>

    <!-- 7 Surface / Fields 3D -->
    <div class="engine-card" style="border-top:2.5px solid #0F766E;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <ellipse cx="55" cy="17" rx="34" ry="11" fill="none" stroke="#99F6E4" stroke-width="1.3"/>
        <ellipse cx="55" cy="17" rx="22" ry="7" fill="none" stroke="#14B8A6" stroke-width="1.3"/>
        <ellipse cx="55" cy="17" rx="10" ry="3.2" fill="#CCFBF1" stroke="#0F766E" stroke-width="1.3"/>
        <line x1="74" y1="12" x2="88" y2="6" stroke="#0F766E" stroke-width="1.5"/>
        <polygon points="88,6 82,6 85,10.5" fill="#0F766E"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">surface_field_3d</div>
      <div class="mono" style="font-size:6.8pt; color:#0F766E; font-weight:600;">~100 Qs · Phase 3</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Contours, gradient arrows, E&amp;M flux/curl fields, Riemann sums.</div>
    </div>

    <!-- 8 Thermo PV -->
    <div class="engine-card" style="border-top:2.5px solid #BE123C;">
      <svg width="100%" height="34" viewBox="0 0 110 34" aria-hidden="true">
        <line x1="16" y1="28" x2="96" y2="28" stroke="#9CA3AF" stroke-width="1"/>
        <line x1="16" y1="6" x2="16" y2="28" stroke="#9CA3AF" stroke-width="1"/>
        <path d="M 28 10 Q 52 14, 78 16 L 82 24 Q 55 21, 32 23 Z" fill="#FFE4E6" stroke="#BE123C" stroke-width="1.4"/>
        <circle cx="28" cy="10" r="2" fill="#BE123C"/>
        <circle cx="82" cy="24" r="2" fill="#BE123C"/>
      </svg>
      <div style="font-weight:700; font-size:8pt; color:#111827;">thermo_pv_diagram</div>
      <div class="mono" style="font-size:6.8pt; color:#BE123C; font-weight:600;">~60 Qs · Phase 3</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.32;">Carnot/Otto PV &amp; TS cycles, shaded work integrals, state tooltips.</div>
    </div>
  </div>

  <!-- Coverage Bar Chart SVG -->
  <div class="card" style="margin-bottom:4.5mm; padding:3.2mm 4mm;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2mm;">
      <span style="font-size:7.8pt; font-weight:700; color:#111827;">Coverage breakdown of 1,000 static engineering Math &amp; Physics problems</span>
      <span class="mono" style="font-size:7pt; color:#4B5563;">920 visual interactive + 80 symbolic step-checkers = 1,000</span>
    </div>
    <svg viewBox="0 0 700 26" width="100%" aria-label="Coverage bar across 1000 questions">
      <rect x="0" y="3" width="140" height="18" rx="3" fill="#1D4ED8"/>
      <rect x="142" y="3" width="98" height="18" rx="2" fill="#047857"/>
      <rect x="242" y="3" width="91" height="18" rx="2" fill="#4338CA"/>
      <rect x="335" y="3" width="84" height="18" rx="2" fill="#B45309"/>
      <rect x="421" y="3" width="70" height="18" rx="2" fill="#0369A1"/>
      <rect x="493" y="3" width="70" height="18" rx="2" fill="#0F766E"/>
      <rect x="565" y="3" width="49" height="18" rx="2" fill="#7C3AED"/>
      <rect x="616" y="3" width="42" height="18" rx="2" fill="#BE123C"/>
      <rect x="660" y="3" width="40" height="18" rx="3" fill="#4B5563"/>
      <text x="70" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="600" fill="#FFFFFF">Mech 200</text>
      <text x="191" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="600" fill="#FFFFFF">Kin 140</text>
      <text x="287" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="600" fill="#FFFFFF">LinAlg 130</text>
      <text x="377" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="600" fill="#FFFFFF">Circ 120</text>
      <text x="456" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="7" font-weight="600" fill="#FFFFFF">Wave 100</text>
      <text x="528" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="7" font-weight="600" fill="#FFFFFF">3D 100</text>
      <text x="589" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#FFFFFF">Opt 70</text>
      <text x="637" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="6.5" font-weight="600" fill="#FFFFFF">PV 60</text>
      <text x="680" y="15" text-anchor="middle" font-family="JetBrains Mono" font-size="6.5" font-weight="600" fill="#FFFFFF">Proof 80</text>
    </svg>
  </div>

  <!-- Context Re-Skinning Matrix + Batch Video Lane -->
  <div style="display:grid; grid-template-columns:1.25fr 0.75fr; gap:4mm;">
    <div class="card-white">
      <div style="font-size:8pt; font-weight:700; color:#111827; margin-bottom:2mm;">Context Re-Skinning transfer matrix (one IR → multiple domains)</div>
      <table class="clean">
        <thead>
          <tr>
            <th>Canonical Concept</th>
            <th>Aerospace Skin</th>
            <th>Robotics / Logistics</th>
            <th>Sports / Everyday</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Newton’s 2nd + Friction</strong></td>
            <td>Lunar cargo rover on regolith</td>
            <td>Warehouse pallet on concrete</td>
            <td>Ice sled / bobsled run</td>
          </tr>
          <tr>
            <td><strong>RC Transient Decay</strong></td>
            <td>Satellite capacitor backup</td>
            <td>Servo power bus smoothing</td>
            <td>Camera flash recharge</td>
          </tr>
          <tr>
            <td><strong>Eigenvalues / Modes</strong></td>
            <td>Wing flutter resonance</td>
            <td>Robotic arm stability</td>
            <td>Suspension damper tuning</td>
          </tr>
          <tr>
            <td><strong>Thermodynamic Cycle</strong></td>
            <td>Rocket turbopump stage</td>
            <td>Data-center heat pump</td>
            <td>Domestic refrigerator</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card" style="display:flex; flex-direction:column; gap:2.2mm; border-left:3.5px solid #4338CA;">
      <div style="font-size:8pt; font-weight:700; color:#111827;">Optional batch video lane (Manim / Remotion)</div>
      <p style="margin:0; font-size:7.4pt; color:#374151; line-height:1.42;">
        For the ~<strong>150 highest-drop-off bottleneck problems</strong> identified by telemetry, the exact same verified IR auto-renders 10–15 second silent captioned micro-animations via <strong>Manim</strong> (for proofs &amp; calculus) or <strong>Remotion</strong> (for clean UI-synced vector walkthroughs).
      </p>
      <div style="font-size:7.1pt; color:#4338CA; background:#EEF2FF; border:1px solid #C7D2FE; border-radius:4px; padding:2mm 2.5mm; font-weight:500;">
        Result: Every student gets an interactive lab first, plus a 12-second crystal-clear visual recap only when stuck.
      </div>
    </div>
  </div>

  <div class="running-footer">
    <span>AxiomEngine Architecture Brief · Option A (PDF + Live Prototype)</span>
    <span class="page-num">05 / 06</span>
  </div>
</section>

<!-- ==================== PAGE 6: 90-DAY ROADMAP & CLOSING ==================== -->
<section class="page" id="page-6">
  <div class="running-header">
    <span><strong>AxiomEngine</strong> · Creative Engineering Challenge</span>
    <span>90-Day Rollout, Measurable KPIs &amp; Submission Summary</span>
  </div>

  <div class="section-kicker">Execution &amp; productization roadmap</div>
  <h2 class="page-title">From 1 prototype today to 1,000 verified labs in 12 weeks</h2>
  <p class="page-lead">
    Because our architecture minimizes bespoke frontend work and verifies math programmatically, shipping all 1,000 interactive questions follows a disciplined, low-risk 90-day rollout with measurable learning gates at every phase.
  </p>

  <!-- 12-Week Rollout Timeline SVG -->
  <div class="card-white" style="padding:3.8mm 4mm; margin-bottom:4.8mm;">
    <div style="font-size:8pt; font-weight:700; color:#111827; margin-bottom:2.5mm;">Figure 4 - 90-day staged rollout plan</div>
    <svg viewBox="0 0 720 122" width="100%" aria-label="90-day rollout roadmap">
      <!-- Track line -->
      <line x1="20" y1="22" x2="700" y2="22" stroke="#DDDAD1" stroke-width="3" stroke-linecap="round"/>
      <!-- Phase 1 -->
      <rect x="16" y="15" width="138" height="14" rx="7" fill="#1D4ED8"/>
      <text x="85" y="25" text-anchor="middle" font-family="JetBrains Mono" font-size="7.2" font-weight="600" fill="#FFFFFF">WEEKS 1–2 · PILOT</text>
      <rect x="16" y="38" width="160" height="76" rx="5" fill="#EFF6FF" stroke="#BFDBFE"/>
      <text x="26" y="54" font-family="Plus Jakarta Sans" font-size="8.4" font-weight="700" fill="#1E3A8A">50 Mechanics Questions</text>
      <text x="26" y="68" font-family="Plus Jakarta Sans" font-size="7.2" fill="#1E40AF">• Harden SymPy + Pint gates</text>
      <text x="26" y="80" font-family="Plus Jakarta Sans" font-size="7.2" fill="#1E40AF">• Launch SME review queue</text>
      <text x="26" y="92" font-family="Plus Jakarta Sans" font-size="7.2" fill="#1E40AF">• Classroom A/B vs. static PDF</text>
      <text x="26" y="105" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#1D4ED8">Gate: ≥95% auto-pass</text>

      <!-- Phase 2 -->
      <rect x="192" y="15" width="234" height="14" rx="7" fill="#047857"/>
      <text x="309" y="25" text-anchor="middle" font-family="JetBrains Mono" font-size="7.2" font-weight="600" fill="#FFFFFF">WEEKS 3–6 · CORE EXPANSION</text>
      <rect x="192" y="38" width="250" height="76" rx="5" fill="#ECFDF5" stroke="#A7F3D0"/>
      <text x="202" y="54" font-family="Plus Jakarta Sans" font-size="8.4" font-weight="700" fill="#065F46">5 Engines · 500 Questions</text>
      <text x="202" y="68" font-family="Plus Jakarta Sans" font-size="7.2" fill="#065F46">• Ship Kinematics, Circuits, LinAlg &amp; Waves</text>
      <text x="202" y="80" font-family="Plus Jakarta Sans" font-size="7.2" fill="#065F46">• Expand misconception taxonomy library</text>
      <text x="202" y="92" font-family="Plus Jakarta Sans" font-size="7.2" fill="#065F46">• Add seeded LMS / LTI grade passback</text>
      <text x="202" y="105" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#047857">Gate: &lt;1% reported error rate</text>

      <!-- Phase 3 -->
      <rect x="460" y="15" width="244" height="14" rx="7" fill="#111827"/>
      <text x="582" y="25" text-anchor="middle" font-family="JetBrains Mono" font-size="7.2" font-weight="600" fill="#FFFFFF">WEEKS 7–12 · FULL 1,000 BANK</text>
      <rect x="460" y="38" width="244" height="76" rx="5" fill="#F7F6F2" stroke="#C8C4B9"/>
      <text x="470" y="54" font-family="Plus Jakarta Sans" font-size="8.4" font-weight="700" fill="#111827">All 8 Engines · 1,000 Questions</text>
      <text x="470" y="68" font-family="Plus Jakarta Sans" font-size="7.2" fill="#374151">• Optics, 3D Fields, Thermo PV + 80 proofs</text>
      <text x="470" y="80" font-family="Plus Jakarta Sans" font-size="7.2" fill="#374151">• Telemetry-driven Manim/Remotion clips</text>
      <text x="470" y="92" font-family="Plus Jakarta Sans" font-size="7.2" fill="#374151">• Adaptive spaced-repetition mastery graph</text>
      <text x="470" y="105" font-family="JetBrains Mono" font-size="6.8" font-weight="600" fill="#111827">Target: +25% far-transfer gain</text>
    </svg>
  </div>

  <!-- 4 Measurable Learning KPIs -->
  <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:3.2mm; margin-bottom:4.8mm;">
    <div class="kpi-card">
      <div class="mono" style="font-size:15pt; font-weight:700; color:#1D4ED8; margin-bottom:0.8mm;">+25%</div>
      <div style="font-weight:700; font-size:7.8pt; color:#111827; margin-bottom:0.8mm;">Prediction accuracy delta</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.34;">Lift from initial intuition prediction to unseen re-skinned transfer item.</div>
    </div>
    <div class="kpi-card" style="border-top-color:#047857;">
      <div class="mono" style="font-size:15pt; font-weight:700; color:#047857; margin-bottom:0.8mm;">≥75%</div>
      <div style="font-weight:700; font-size:7.8pt; color:#111827; margin-bottom:0.8mm;">Misconception recovery</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.34;">Students who resolve a flagged trap within 2 Socratic hints, without spoilers.</div>
    </div>
    <div class="kpi-card" style="border-top-color:#B45309;">
      <div class="mono" style="font-size:15pt; font-weight:700; color:#B45309; margin-bottom:0.8mm;">&lt;0.5%</div>
      <div style="font-weight:700; font-size:7.8pt; color:#111827; margin-bottom:0.8mm;">Math defect escape rate</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.34;">Student-flagged calculation bugs across all live parameterized variants.</div>
    </div>
    <div class="kpi-card" style="border-top-color:#4338CA;">
      <div class="mono" style="font-size:15pt; font-weight:700; color:#4338CA; margin-bottom:0.8mm;">−30%</div>
      <div style="font-weight:700; font-size:7.8pt; color:#111827; margin-bottom:0.8mm;">Time to verified mastery</div>
      <div style="font-size:6.9pt; color:#4B5563; line-height:1.34;">Reduction vs. reading static worked PDFs measured by post-test transfer.</div>
    </div>
  </div>

  <!-- Two-Column: Risk Mitigations + 90-Second Walkthrough Beats -->
  <div style="display:grid; grid-template-columns:1fr 1fr; gap:4mm; margin-bottom:5mm;">
    <div class="card-white">
      <div style="font-size:8pt; font-weight:700; color:#111827; margin-bottom:2mm;">Human-in-the-loop QA &amp; risk controls</div>
      <table class="clean">
        <tbody>
          <tr>
            <td><strong>Ambiguous textbook OCR</strong></td>
            <td>Low-confidence parse score routes straight to SME queue before entering IR generation.</td>
          </tr>
          <tr>
            <td><strong>Subtle wording bias</strong></td>
            <td>Second blind LLM judge checks that re-skinned prompts preserve exact physical givens.</td>
          </tr>
          <tr>
            <td><strong>Accessibility (WCAG AA)</strong></td>
            <td>Keyboard sliders, <span class="mono">aria-live</span> Socratic updates, and <span class="mono">prefers-reduced-motion</span> fallbacks built into every engine.</td>
          </tr>
          <tr>
            <td><strong>Live AI hallucination</strong></td>
            <td>Runtime tutor is strictly optional and receives verified IR state; never computes grading keys.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div style="font-size:8pt; font-weight:700; color:#111827; margin-bottom:2mm;">2-minute narrated video outline (real human voice)</div>
      <div style="display:flex; flex-direction:column; gap:1.35mm; font-size:7.1pt; color:#374151;">
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">0:00–0:14</span> · Intro, plain-English laws &amp; exterior FBD arrows</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">0:14–0:29</span> · 14 real human-voice Simple Physics Guide terms</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">0:29–0:47</span> · Grip breakaway, Pure FBD &amp; Dark Mode switcher</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">0:47–1:01</span> · Lunar Rover 3rd Law reaction pairs (Dark Mode)</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">1:01–1:14</span> · Arctic Twilight Ice Sled &amp; Light Mode toggle</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">1:14–1:29</span> · Quiz trap (<span class="mono">2.53 m/s²</span>) &amp; Socratic hint ladder</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">1:29–1:43</span> · Kid-friendly bottom Explainer + live graphs</div>
        <div><span class="mono" style="font-weight:600; color:#1D4ED8;">1:43–2:00</span> · Seeded variants &amp; SymPy-verified 1,000-Q IR</div>
      </div>
      <p style="margin:2mm 0 0; font-size:6.8pt; color:#4B5563;">
        Cartesia cloned voice + ducked music · Script in <span class="mono">DEMO_SCRIPT.md</span>.
      </p>
    </div>
  </div>

  <!-- Closing Statement & Artifact Links -->
  <div class="card-ink" style="padding:4.8mm 5.2mm; display:flex; align-items:center; justify-content:space-between; gap:5mm;">
    <div style="flex:1;">
      <h3 style="color:#FFFFFF; font-size:15pt; margin-bottom:1.5mm;">Thank you for reviewing AxiomEngine &amp; Newton’s Lab</h3>
      <p style="margin:0 0 3mm; font-size:8pt; color:#D1D5DB; line-height:1.45;">
        Every piece of this challenge (from the deterministic physics kernel and Vitest suite to the canonical JSON IR and this compiled pitch deck) was engineered to reflect how I approach real EdTech products: <strong>pair AI creativity with rigorous engineering verification so learners gain durable intuition.</strong>
      </p>
      <div style="display:flex; flex-wrap:wrap; gap:4.5mm; font-size:7.8pt;">
        <a href="${safeLive}" style="color:#93C5FD; text-decoration:underline;">Live Prototype ↗</a>
        <a href="${safeVideo}" style="color:#93C5FD; text-decoration:underline;">2-Min Narrated Video ↗</a>
        <a href="${safeRepo}" style="color:#93C5FD; text-decoration:underline;">Source Repository ↗</a>
      </div>
    </div>
    <div style="background:#FFFFFF; padding:1.4mm; border-radius:5px; text-align:center;">
      ${qrSvgRaw.replace('<svg ', '<svg class="qr-svg qr-svg-sm" aria-label="QR code to live prototype" ')}
      <div class="mono" style="font-size:5.8pt; color:#374151; margin-top:0.7mm;">Launch app</div>
    </div>
  </div>

  <div class="running-footer">
    <span>AxiomEngine Architecture Brief · Built with React, TypeScript, Vite, Vitest &amp; CSS Paged Media</span>
    <span class="page-num">06 / 06</span>
  </div>
</section>

</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const html = await generateHtml(args);
  await fs.writeFile(OUT_HTML, html, 'utf8');
  console.log(`Wrote ${OUT_HTML}`);

  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      '--virtual-time-budget=8000',
      `--print-to-pdf=${OUT_PDF}`,
      `file://${OUT_HTML}`,
    ],
    { stdio: 'inherit' },
  );

  const stat = await fs.stat(OUT_PDF);
  console.log(`Compiled ${OUT_PDF} (${Math.round(stat.size / 1024)} KB)`);
  console.log(`  Live URL stamped:  ${args.liveUrl}`);
  console.log(`  Video URL stamped: ${args.videoUrl}`);
  console.log(`  Repo URL stamped:  ${args.repoUrl}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

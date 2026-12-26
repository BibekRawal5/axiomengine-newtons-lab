import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const APP_URL = process.env.APP_URL || 'http://localhost:4173/';
const OUT_MP4 = path.resolve('public/demo/walkthrough.mp4');
const CHAPTERS_JSON = '/tmp/demo_chapters.json';
const PORT = 9231;
const FPS = 15;
const TOTAL_TARGET_FRAMES = 120 * FPS; // 1800 frames = exact 120.0s

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForChrome(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await sleep(150);
  }
  throw new Error('Timed out waiting for headless Chrome DevTools port');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      console.warn('Eval warning:', res.exceptionDetails.text);
    }
    return res.result?.value;
  }
  async captureJpeg() {
    const res = await this.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 86,
      fromSurface: true,
    });
    return Buffer.from(res.data, 'base64');
  }
  close() {
    this.ws.close();
  }
}

const OVERLAY_SETUP_JS = `(() => {
  if (document.getElementById('demo-overlay-root')) return;
  const style = document.createElement('style');
  style.textContent = \`
    #demo-overlay-root {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 99999;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    #demo-spotlight {
      position: fixed;
      border: 2.5px solid #2563EB;
      border-radius: 10px;
      box-shadow: 0 0 0 5px rgba(37,99,235,0.18), 0 0 24px rgba(37,99,235,0.22);
      transition: all 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
      opacity: 0;
    }
    #demo-card {
      position: fixed;
      left: 50%;
      transform: translateX(-50%);
      max-width: 700px;
      width: calc(100% - 48px);
      background: rgba(15, 23, 42, 0.94);
      backdrop-filter: blur(8px);
      color: #F8FAFC;
      border: 1px solid rgba(148, 163, 184, 0.35);
      border-radius: 12px;
      padding: 13px 18px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.34);
      display: flex;
      align-items: flex-start;
      gap: 13px;
      transition: top 260ms ease, bottom 260ms ease, opacity 200ms ease;
    }
    #demo-card.pos-bottom { bottom: 20px; top: auto; }
    #demo-card.pos-top { top: 64px; bottom: auto; }
    #demo-badge {
      background: #2563EB;
      color: #FFFFFF;
      font-family: "JetBrains Mono", monospace;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: 6px;
      white-space: nowrap;
      margin-top: 2px;
    }
    #demo-title {
      font-size: 15px;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: -0.01em;
      line-height: 1.25;
      margin: 0 0 3px;
    }
    #demo-body {
      font-size: 12.6px;
      color: #CBD5E1;
      line-height: 1.4;
      margin: 0;
    }
    #demo-cursor {
      position: fixed;
      width: 22px;
      height: 22px;
      transform: translate(-3px, -2px);
      filter: drop-shadow(0 2px 6px rgba(15,23,42,0.45));
      z-index: 100001;
    }
    #demo-ripple {
      position: fixed;
      width: 36px;
      height: 36px;
      margin-left: -18px;
      margin-top: -18px;
      border-radius: 50%;
      border: 2.5px solid #2563EB;
      background: rgba(37,99,235,0.22);
      opacity: 0;
      transform: scale(0.4);
      z-index: 100000;
    }
    #demo-progress-wrap {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 4px;
      background: rgba(15, 23, 42, 0.25);
      z-index: 100002;
    }
    #demo-progress {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #2563EB, #38BDF8);
    }
    #demo-watermark {
      position: fixed;
      right: 16px;
      bottom: 10px;
      font-family: "JetBrains Mono", monospace;
      font-size: 10.5px;
      font-weight: 600;
      color: rgba(15,23,42,0.58);
      background: rgba(255,255,255,0.85);
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid rgba(15,23,42,0.1);
    }
  \`;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'demo-overlay-root';
  root.innerHTML = \`
    <div id="demo-spotlight"></div>
    <div id="demo-card" class="pos-bottom">
      <div id="demo-badge">01 / 08</div>
      <div>
        <div id="demo-title">AxiomEngine · Newton’s Lab</div>
        <div id="demo-body">Loading walkthrough...</div>
      </div>
    </div>
    <div id="demo-ripple"></div>
    <svg id="demo-cursor" viewBox="0 0 24 24" style="left:640px; top:360px;">
      <path d="M4 2 L20 11.5 L12.5 13.5 L9.5 21 L4 2 Z" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>
    <div id="demo-watermark">Newton’s Lab · 2-Min Walkthrough</div>
    <div id="demo-progress-wrap"><div id="demo-progress"></div></div>
  \`;
  document.body.appendChild(root);

  window.__demo = {
    cursorX: 640,
    cursorY: 360,
    setCard(badge, title, body, pos = 'bottom') {
      document.getElementById('demo-badge').textContent = badge;
      document.getElementById('demo-title').textContent = title;
      document.getElementById('demo-body').textContent = body;
      const card = document.getElementById('demo-card');
      card.className = pos === 'top' ? 'pos-top' : 'pos-bottom';
    },
    setProgress(pct) {
      document.getElementById('demo-progress').style.width = Math.max(0, Math.min(100, pct)).toFixed(2) + '%';
    },
    setCursor(x, y) {
      this.cursorX = x;
      this.cursorY = y;
      const c = document.getElementById('demo-cursor');
      c.style.left = x + 'px';
      c.style.top = y + 'px';
    },
    setRipple(x, y, phase) {
      const r = document.getElementById('demo-ripple');
      if (phase <= 0 || phase >= 1) {
        r.style.opacity = '0';
        return;
      }
      r.style.left = x + 'px';
      r.style.top = y + 'px';
      r.style.opacity = String(1 - phase);
      r.style.transform = 'scale(' + (0.45 + phase * 1.15).toFixed(2) + ')';
    },
    spotlightRect(r) {
      const s = document.getElementById('demo-spotlight');
      if (!r) {
        s.style.opacity = '0';
        return;
      }
      s.style.opacity = '1';
      s.style.left = Math.max(4, r.left - 5) + 'px';
      s.style.top = Math.max(4, r.top - 5) + 'px';
      s.style.width = (r.width + 10) + 'px';
      s.style.height = (r.height + 10) + 'px';
    },
    findButtonCenter(substr, scopeSelector = null) {
      const rootEl = scopeSelector ? document.querySelector(scopeSelector) : document;
      if (!rootEl) return null;
      const btn = [...rootEl.querySelectorAll('button')].find(
        (b) => (b.textContent.includes(substr) || (b.getAttribute('aria-label') || '').includes(substr)) && b.offsetParent !== null,
      );
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: { left: r.left, top: r.top, width: r.width, height: r.height } };
    },
    findRect(selector) {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    },
    findTextSectionRect(substr, tag = 'section') {
      const el = [...document.querySelectorAll(tag)].find(s => s.textContent.includes(substr) && s.offsetParent !== null);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    },
    getElementTopY(selector, offset = 76) {
      const el = document.querySelector(selector);
      if (!el) return window.scrollY;
      return Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - offset));
    },
    setSliderValue(id, val) {
      const el = document.getElementById(id);
      if (!el) return null;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, String(val));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const r = el.getBoundingClientRect();
      const min = Number(el.min || 0);
      const max = Number(el.max || 100);
      const ratio = (val - min) / (max - min);
      return { x: r.left + ratio * r.width, y: r.top + r.height / 2, rect: { left: r.left, top: r.top, width: r.width, height: r.height } };
    },
    setInputValue(id, val) {
      const el = document.getElementById(id);
      if (!el) return null;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, String(val));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: { left: r.left, top: r.top, width: r.width, height: r.height } };
    }
  };
})();`;

async function run() {
  await fs.mkdir(path.dirname(OUT_MP4), { recursive: true });

  const chrome = spawn(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${PORT}`,
      '--window-size=1280,720',
      '--user-data-dir=/tmp/chrome-edutask-demo',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-y',
      '-loglevel', 'error',
      '-f', 'image2pipe',
      '-framerate', String(FPS),
      '-vcodec', 'mjpeg',
      '-i', '-',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'medium',
      '-crf', '24',
      '-movflags', '+faststart',
      OUT_MP4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );

  const writeFrame = (buf) =>
    new Promise((resolve, reject) => {
      if (!ffmpeg.stdin.write(buf)) {
        ffmpeg.stdin.once('drain', resolve);
        ffmpeg.stdin.once('error', reject);
      } else {
        resolve();
      }
    });

  let framesWritten = 0;
  let cdp;
  const chapters = [];
  const markChapter = (id) => {
    const startSec = Number((framesWritten / FPS).toFixed(2));
    chapters.push({ id, startSec });
    console.log(`>> Chapter ${id} starts at ${startSec.toFixed(2)}s (frame ${framesWritten})`);
  };

  const snap = async (count = 1) => {
    for (let i = 0; i < count; i += 1) {
      await cdp.eval(`window.__demo.setProgress(${(framesWritten / TOTAL_TARGET_FRAMES) * 100})`);
      const buf = await cdp.captureJpeg();
      await writeFrame(buf);
      framesWritten += 1;
    }
  };

  const setCard = (badge, title, body, pos = 'bottom') =>
    cdp.eval(`window.__demo.setCard(${JSON.stringify(badge)}, ${JSON.stringify(title)}, ${JSON.stringify(body)}, ${JSON.stringify(pos)})`);

  const spotlight = async (rectExpr) => {
    await cdp.eval(`window.__demo.spotlightRect(${rectExpr})`);
  };

  const moveCursorTo = async (targetX, targetY, frames = 10) => {
    const start = await cdp.eval('({x: window.__demo.cursorX, y: window.__demo.cursorY})');
    for (let i = 1; i <= frames; i += 1) {
      const t = i / frames;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = start.x + (targetX - start.x) * ease;
      const y = start.y + (targetY - start.y) * ease;
      await cdp.eval(`window.__demo.setCursor(${x.toFixed(1)}, ${y.toFixed(1)})`);
      await snap(1);
    }
  };

  const clickButton = async (labelSubstr, moveFrames = 10, pauseAfter = 6, scopeSelector = null) => {
    const info = await cdp.eval(
      `window.__demo.findButtonCenter(${JSON.stringify(labelSubstr)}, ${JSON.stringify(scopeSelector)})`,
    );
    if (!info) {
      console.warn('Button not found:', labelSubstr, scopeSelector || '');
      return false;
    }
    await cdp.eval(`window.__demo.spotlightRect(${JSON.stringify(info.rect)})`);
    await moveCursorTo(info.x, info.y, moveFrames);
    await cdp.eval(`(() => {
      const rootEl = ${scopeSelector ? `document.querySelector(${JSON.stringify(scopeSelector)})` : 'document'};
      const btn = rootEl ? [...rootEl.querySelectorAll('button')].find(
        (b) => (b.textContent.includes(${JSON.stringify(labelSubstr)}) || (b.getAttribute('aria-label') || '').includes(${JSON.stringify(labelSubstr)})) && b.offsetParent !== null,
      ) : null;
      if (btn) btn.click();
    })()`);
    for (let k = 1; k <= 4; k += 1) {
      await cdp.eval(`window.__demo.setRipple(${info.x}, ${info.y}, ${k / 4})`);
      await snap(1);
    }
    await cdp.eval(`window.__demo.setRipple(0, 0, 0)`);
    await snap(pauseAfter);
    return true;
  };

  const smoothScrollTo = async (targetY, frames = 12) => {
    const startY = await cdp.eval('window.scrollY');
    for (let i = 1; i <= frames; i += 1) {
      const t = i / frames;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      await cdp.eval(`window.scrollTo(0, ${Math.round(startY + (targetY - startY) * ease)})`);
      await snap(1);
    }
  };

  const scrollToElement = async (selector, offset = 76, frames = 12) => {
    const y = await cdp.eval(`window.__demo.getElementTopY(${JSON.stringify(selector)}, ${offset})`);
    await smoothScrollTo(y, frames);
  };

  const animateSlider = async (id, fromVal, toVal, frames = 20) => {
    for (let i = 0; i <= frames; i += 1) {
      const v = Math.round(fromVal + (toVal - fromVal) * (i / frames));
      const info = await cdp.eval(`window.__demo.setSliderValue(${JSON.stringify(id)}, ${v})`);
      if (info) {
        await cdp.eval(`window.__demo.setCursor(${info.x.toFixed(1)}, ${info.y.toFixed(1)})`);
        if (i === 0) await cdp.eval(`window.__demo.spotlightRect(${JSON.stringify(info.rect)})`);
      }
      await snap(1);
    }
  };

  try {
    const targets = await waitForChrome(PORT);
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
    cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.open();

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: APP_URL });
    await sleep(1800);
    // Start cleanly in Light Mode for Chapter 1
    await cdp.eval(`localStorage.setItem('newtonslab-theme', 'light'); document.documentElement.classList.remove('dark');`);
    await cdp.send('Page.reload');
    await sleep(1500);
    await cdp.eval(OVERLAY_SETUP_JS);

    // ===== CHAPTER 1: Intro, Plain-English Laws & Exterior FBD (~15s) =====
    markChapter('ch1');
    await setCard(
      '01 / 08',
      'Turning 1,000 Static STEM Questions into Interactive Labs',
      'Welcome to Newton’s Lab - the live AxiomEngine prototype. Plain English first, real physics second, zero hallucinated arrows.',
      'bottom',
    );
    await spotlight('null');
    await snap(54);

    await setCard(
      '01 / 08',
      'Plain-English 3-Law Guide + Real Human Voice Pill',
      'Every law opens with everyday language and a real human-voice Listen button. Click here to run a live 2nd Law demo.',
      'bottom',
    );
    const listenPos = await cdp.eval(`window.__demo.findButtonCenter('Listen', 'section[aria-label*="Learn Newton"]')`);
    if (listenPos) await spotlight(JSON.stringify(listenPos.rect));
    await snap(42);
    await clickButton('Compare heavy vs. light', 12, 10);

    await smoothScrollTo(140, 12);
    await setCard(
      '01 / 08',
      'Exterior Zero-Overlap Force Arrows & Live Narrator',
      'Normal sits above, Weight below, Push right, Friction left. Never guessed by AI, with a Push-vs-Grip tug-of-war meter below.',
      'top',
    );
    await spotlight(`window.__demo.findRect('[role="img"][aria-label*="Interactive Newton"]')`);
    await snap(72);

    // ===== CHAPTER 2: Real Human-Voice Guide & Simple Terms (~16s) =====
    markChapter('ch2');
    await scrollToElement('section[aria-label*="Simple physics word guide"]', 160, 14);
    await setCard(
      '02 / 08',
      '14 Real Human-Voice Audio Explanations Built In',
      'Never robotic browser speech! Kids tap any simple word chip to hear a warm human voice invite them to move bars and experiment.',
      'top',
    );
    await spotlight(`window.__demo.findRect('section[aria-label*="Simple physics word guide"]')`);
    await snap(60);

    await clickButton('Surface grip', 12, 68, 'section[aria-label*="Simple physics word guide"]');
    await clickButton('Mass vs. weight', 10, 62, 'section[aria-label*="Simple physics word guide"]');

    // ===== CHAPTER 3: Push-vs-Grip Breakaway, Pure FBD & Dark Mode (~16s) =====
    markChapter('ch3');
    await smoothScrollTo(135, 12);
    await setCard(
      '03 / 08',
      'Static Grip vs. Breakaway (Push Force Slider)',
      'Drag Push force below the 88 N red grip notch; static friction rises to match exactly, keeping the crate stuck still.',
      'bottom',
    );
    await clickButton('Reset simulation', 10, 4);
    await animateSlider('slider-force', 120, 65, 22);
    await clickButton('Run motion', 8, 6);
    await snap(26);

    await setCard(
      '03 / 08',
      'Breaking Free Past Static Friction',
      'Push past 88 N and the crate snaps free. Static grip drops to sliding friction and acceleration climbs live.',
      'bottom',
    );
    await animateSlider('slider-force', 65, 165, 22);
    await snap(24);

    await setCard(
      '03 / 08',
      'Pure FBD View + Instant Dark Mode Switcher',
      'One tap isolates textbook Free-Body Diagram axes. Switch to Dark Mode anytime (or press D) for low-glare blueprint viewing.',
      'bottom',
    );
    await clickButton('Pure FBD view', 10, 18);
    await clickButton('Switch to dark mode', 12, 34);
    await clickButton('Pure FBD view', 8, 22);

    // ===== CHAPTER 4: Lunar Rover & 3rd Law Pairs in Dark Mode (~15s) =====
    markChapter('ch4');
    await smoothScrollTo(0, 12);
    await setCard(
      '04 / 08',
      'Context Re-Skinning: Same Math, New World',
      'Click Law 3 - Action & Reaction to swap Earth concrete for lunar regolith. Same canonical IR, zero rewritten code.',
      'bottom',
    );
    await clickButton('Action & Reaction', 12, 12);
    await clickButton('Reveal Lunar reaction pairs', 10, 10);

    await smoothScrollTo(140, 12);
    await setCard(
      '04 / 08',
      'Lunar Rover (g = 1.62 m/s²) + 3rd Law Twin Arrows',
      'Weight drops 6× (196 N → 32 N) while 20 kg inertial mass stays unchanged. Crisp white dashed arrows show reaction pairs.',
      'top',
    );
    await spotlight(`window.__demo.findRect('[role="img"][aria-label*="Interactive Newton"]')`);
    await snap(136);

    // ===== CHAPTER 5: Alpine Ice Sled Twilight -> Light Mode (~13s) =====
    markChapter('ch5');
    await smoothScrollTo(0, 12);
    await setCard(
      '05 / 08',
      '1st Law of Inertia - Arctic Twilight Ice Sled',
      'Law 1 launches a streamlined sled coasting at 4.5 m/s with ZERO forward push; only tiny 5.9 N ice friction resists it.',
      'bottom',
    );
    await clickButton('Law of Inertia', 12, 10);
    await clickButton('Watch inertia glide', 10, 10);
    await smoothScrollTo(140, 12);
    await spotlight(`window.__demo.findRect('[role="img"][aria-label*="Interactive Newton"]')`);
    await snap(78);

    await setCard(
      '05 / 08',
      'Seamless Dark / Light Viewing Switcher',
      'Flip back to Light Mode anytime; your theme preference saves automatically and syncs across the entire app and demo page.',
      'bottom',
    );
    await clickButton('Switch to light mode', 12, 34);

    // ===== CHAPTER 6: Quiz Mode POE Trap & Socratic Hints (~19s) =====
    markChapter('ch6');
    await smoothScrollTo(0, 12);
    await setCard(
      '06 / 08',
      'Predict-Observe-Explain (Quiz Mode)',
      'Students commit to a guess before the simulation unlocks. Let’s try the classic trap in #2: Double the mass.',
      'bottom',
    );
    await clickButton('Quiz', 10, 10);
    await clickButton('2. Double the mass', 10, 12);

    await setCard(
      '06 / 08',
      'Submitting the Classic Misconception (2.53 m/s²)',
      'Doubling mass does NOT halve acceleration when friction also doubles! Typing a₁ / 2 = 2.53 triggers targeted diagnosis.',
      'bottom',
    );
    const inp = await cdp.eval(`window.__demo.setInputValue('prediction-input', '2.53')`);
    if (inp) {
      await cdp.eval(`window.__demo.spotlightRect(${JSON.stringify(inp.rect)})`);
      await moveCursorTo(inp.x, inp.y, 10);
      await snap(10);
    }
    await clickButton('Lock prediction', 10, 14);

    await setCard(
      '06 / 08',
      'Zero-Latency Socratic Diagnosis',
      'The classifier flags LINEAR_SCALING_TRAP_WITH_FRICTION in <1 ms and escalates hints using exact 15 → 30 kg numbers.',
      'bottom',
    );
    await spotlight(`window.__demo.findRect('[aria-live="polite"]')`);
    await snap(54);
    await clickButton('Reveal hint 3', 10, 22);
    await clickButton('See explanation', 10, 10);

    // ===== CHAPTER 7: Kid-Friendly Bottom Explainer + Live Graphs (~14s) =====
    markChapter('ch7');
    await scrollToElement('#quiz-explainer-bottom', 130, 14);
    await setCard(
      '07 / 08',
      'Kid-Friendly “Why It Works” + Real Human Voice',
      'Right beneath the stage: everyday language, a real human-voice button, a Try It Yourself prompt, and exact math tucked below.',
      'top',
    );
    await spotlight(`window.__demo.findRect('#quiz-explainer-bottom')`);
    await snap(100);

    await scrollToElement('section[aria-label*="Live velocity"]', 145, 14);
    await setCard(
      '07 / 08',
      'Ghost Baseline vs. Predicted vs. Reality',
      'Dashed grey = lighter crate baseline · Red line = student guess (2.53 m/s²) · Solid blue = actual physics (1.06 m/s²).',
      'top',
    );
    await spotlight(`window.__demo.findRect('section[aria-label*="Live velocity"]')`);
    await snap(76);

    // ===== CHAPTER 8: Seeded Anti-Memorization & 1,000-Q IR (~12s) =====
    markChapter('ch8');
    await smoothScrollTo(0, 12);
    await setCard(
      '08 / 08',
      'Seeded Anti-Memorization Variants',
      'Click New variant to regenerate valid parameters from a fresh seed, blocking answer sharing with reproducible grading keys.',
      'bottom',
    );
    await clickButton('New variant', 10, 16);

    await scrollToElement('section button[aria-expanded]', 180, 14);
    await clickButton('Inspect JSON', 10, 14);
    await scrollToElement('pre', 220, 12);
    await setCard(
      '08 / 08',
      'AxiomEngine · Verified IR Scaling to 1,000 Qs (~$0.65)',
      'Every slider feeds a SymPy + Pint verified JSON schema. Compiled via gpt-6-luna Batch API for under a dollar per 1,000 Qs.',
      'top',
    );
    await spotlight(`window.__demo.findTextSectionRect('1,000-question IR inspector')`);
    const remaining = Math.max(45, TOTAL_TARGET_FRAMES - framesWritten);
    await snap(remaining);

    // Write exact chapter timings for voiceover alignment
    await fs.writeFile(CHAPTERS_JSON, JSON.stringify({ durationSec: framesWritten / FPS, chapters }, null, 2));
    console.log(`Saved chapter map to ${CHAPTERS_JSON}`);
    console.log(`Finishing encoding... total frames = ${framesWritten} (${(framesWritten / FPS).toFixed(1)}s)`);

    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}`));
      });
    });

    const stat = await fs.stat(OUT_MP4);
    console.log(`Saved ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

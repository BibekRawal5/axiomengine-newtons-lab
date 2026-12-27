import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const APP_URL = process.env.APP_URL || 'http://localhost:4173/';
const OUT_DIR = path.resolve('submission/assets');
const PORT = 9229;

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
    this.consoleErrors = [];
    this.pageErrors = [];
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text);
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
      throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }
  async screenshot(filePath, clip) {
    const res = await this.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
    });
    await fs.writeFile(filePath, Buffer.from(res.data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const chrome = spawn(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${PORT}`,
      '--window-size=1440,940',
      '--user-data-dir=/tmp/chrome-edutask-v3',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let cdp;
  try {
    const targets = await waitForChrome(PORT);
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
    cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.open();

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 940,
      deviceScaleFactor: 2,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: APP_URL });
    await sleep(1700);

    // 1. V3 Hero - Warehouse Crate (Full header + compact Learn + Stage + Live Narrator + Controls)
    await cdp.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Compare heavy vs. light'));
      if (btn) btn.click();
    })()`);
    await sleep(1050);
    await cdp.eval(`(() => {
      const pause = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Pause'));
      if (pause) pause.click();
    })()`);
    await sleep(220);
    const crateBottom = await cdp.eval(`(() => {
      const strip = document.querySelector('section[aria-label*="Plain-English explanation"]');
      const aside = document.querySelector('aside');
      return Math.ceil(Math.max(strip ? strip.getBoundingClientRect().bottom : 830, aside ? aside.getBoundingClientRect().bottom : 830) + 16);
    })()`);
    await cdp.screenshot(path.join(OUT_DIR, 'shot_hero_crate.png'), {
      x: 0,
      y: 0,
      width: 1440,
      height: Math.min(890, crateBottom),
    });
    console.log('Saved shot_hero_crate.png (height:', Math.min(890, crateBottom), ')');

    // Helper to grab tight bounding box of the simulation canvas element for crisp PDF panels
    const getCanvasClip = async () =>
      cdp.eval(`(() => {
        const el = document.querySelector('[role="img"][aria-label*="Interactive Newton"]');
        const r = el.getBoundingClientRect();
        return { x: Math.max(0, Math.floor(r.left)), y: Math.max(0, Math.floor(r.top)), width: Math.ceil(r.width), height: Math.ceil(r.height) };
      })()`);

    // 2. V3 Lunar Rover - tight crisp scene crop (Earthrise sky + thruster + exterior 3rd Law pairs!)
    await cdp.eval(`(() => {
      const law3 = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Action & Reaction'));
      if (law3) law3.click();
    })()`);
    await sleep(250);
    await cdp.eval(`(() => {
      const demo = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Reveal Lunar reaction pairs'));
      if (demo) demo.click();
    })()`);
    await sleep(950);
    await cdp.eval(`(() => {
      const pause = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Pause'));
      if (pause) pause.click();
    })()`);
    await sleep(250);
    await cdp.screenshot(path.join(OUT_DIR, 'shot_hero_lunar.png'), await getCanvasClip());
    // Also capture full desktop view of Lunar Rover for PDF cover option
    await cdp.screenshot(path.join(OUT_DIR, 'shot_lunar_full.png'), {
      x: 0,
      y: 0,
      width: 1440,
      height: 895,
    });
    console.log('Saved shot_hero_lunar.png + shot_lunar_full.png');

    // 3. V3 Alpine Ice Sled - tight crisp scene crop verifying zero-overlap exterior Friction 5.9 N!
    await cdp.eval(`(() => {
      const law1 = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Law of Inertia'));
      if (law1) law1.click();
    })()`);
    await sleep(250);
    await cdp.eval(`(() => {
      const demo = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Watch inertia glide'));
      if (demo) demo.click();
    })()`);
    await sleep(800);
    await cdp.eval(`(() => {
      const pause = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Pause'));
      if (pause) pause.click();
    })()`);
    await sleep(250);
    await cdp.screenshot(path.join(OUT_DIR, 'shot_hero_ice.png'), await getCanvasClip());
    console.log('Saved shot_hero_ice.png');

    // 4. V3 Challenge 2 ("Double the mass") submitting trap 2.53 m/s^2
    await cdp.eval(`(() => {
      const quizBtn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Quiz'));
      if (quizBtn) quizBtn.click();
    })()`);
    await sleep(350);
    await cdp.eval(`(() => {
      const tab2 = [...document.querySelectorAll('button')].find(b => b.textContent.includes('2. Double the mass'));
      if (tab2) tab2.click();
    })()`);
    await sleep(350);
    await cdp.eval(`(() => {
      const inp = document.getElementById('prediction-input');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(inp, '2.53');
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      const lockBtn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Lock prediction'));
      if (lockBtn) lockBtn.click();
    })()`);
    await sleep(1300);
    await cdp.eval(`(() => {
      const pause = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Pause'));
      if (pause) pause.click();
    })()`);
    await sleep(220);
    const quizBottom = await cdp.eval(`(() => {
      const el = document.getElementById('quiz-explainer-bottom');
      return el ? Math.ceil(el.getBoundingClientRect().bottom + window.scrollY + 18) : 1380;
    })()`);
    const contentH = Math.min(1650, quizBottom);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: contentH,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await sleep(220);
    await cdp.screenshot(path.join(OUT_DIR, 'shot_challenge.png'), {
      x: 0,
      y: 0,
      width: 1440,
      height: contentH,
    });
    console.log('Saved shot_challenge.png (height:', contentH, ')');

    const bodyText = await cdp.eval('document.body.innerText');
    const hasTrap = bodyText.includes('LINEAR_SCALING_TRAP_WITH_FRICTION');
    console.log('Challenge trap diagnosis verified:', hasTrap);

    // 5. Mobile 390x844 check
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await cdp.send('Page.navigate', { url: APP_URL });
    await sleep(1500);
    const overflow = await cdp.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
    console.log('Mobile horizontal overflow:', overflow);
    await cdp.screenshot(path.join(OUT_DIR, 'shot_mobile.png'));
    console.log('Saved shot_mobile.png');

    console.log('Console errors:', cdp.consoleErrors.length, cdp.consoleErrors);
    console.log('Page errors:', cdp.pageErrors.length, cdp.pageErrors);

    if (cdp.consoleErrors.length > 0 || cdp.pageErrors.length > 0 || !hasTrap || overflow) {
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

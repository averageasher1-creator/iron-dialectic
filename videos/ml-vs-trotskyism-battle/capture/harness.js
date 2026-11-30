// Captures real Iron Dialectic gameplay as 1080x1920 clips for the video.
//
// explainroo's own `record` saves the page at its CSS size, which for the
// game's phone layout (432 px wide) would be upscaled 2.5 times and look soft.
// This runs the same real game in a phone-sized browser at 2.5x pixel density
// and steps the page's clock by hand, one video frame at a time, so every tap
// lands on the frame the narration needs and the text stays sharp.
//
// Nothing in the game is changed: the script only taps, scrolls and waits.
//
// It plays the build in this repository. Serve the repository root first:
//   python3 -m http.server 8765 --bind 127.0.0.1
// or point GAME_URL at another copy of the game.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VIEW = { width: 432, height: 768 };
const DSF = 2.5;
// Without this the screenshot comes back at CSS size (432x768); with it, the
// page's own 2.5x pixels, 1080x1920.
const CLIP = { x: 0, y: 0, width: VIEW.width, height: VIEW.height, scale: DSF };
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/index.html';

// Replaces the page's clock (timers, animation frames, Date, performance.now)
// with one that only moves when __adv(ms) is called. CSS transitions and
// animations follow the same clock.
const CLOCK = `(() => {
  let now = 0; const base = __BASE__;
  let id = 1; const timers = new Map(); let rafs = [];
  const RealDate = Date;
  performance.now = () => now;
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(base + now); else super(...a); }
    static now() { return base + now; }
  }
  window.Date = FakeDate;
  window.setTimeout = (fn, d, ...a) => { const i = id++; timers.set(i, { t: now + Math.max(0, +d || 0), fn, a, rep: 0 }); return i; };
  window.setInterval = (fn, d, ...a) => { const i = id++; const r = Math.max(1, +d || 0); timers.set(i, { t: now + r, fn, a, rep: r }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (fn) => { const i = id++; rafs.push({ i, fn }); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter((r) => r.i !== i); };
  const anims = new Map();
  // An animation that has run to its end and still holds its last frame stays
  // in getAnimations(); it must not be started again.
  const done = new WeakSet();
  function syncAnims() {
    if (!document.getAnimations) return;
    const live = new Set(document.getAnimations());
    for (const a of anims.keys()) if (!live.has(a)) anims.delete(a);
    for (const a of live) {
      if (done.has(a)) continue;
      let st = anims.get(a);
      if (st === undefined) { st = now; anims.set(a, st); try { a.pause(); } catch (e) {} }
      try {
        const end = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().endTime : Infinity;
        if (Number.isFinite(end) && now - st >= end) { a.finish(); anims.delete(a); done.add(a); }
        else a.currentTime = now - st;
      } catch (e) {}
    }
  }
  window.__adv = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 20000; guard++) {
      let pick = null, pt = Infinity;
      for (const [i, t] of timers) if (t.t <= target && t.t < pt) { pick = i; pt = t.t; }
      if (pick === null) break;
      const t = timers.get(pick); now = Math.max(now, t.t);
      if (t.rep) t.t += t.rep; else timers.delete(pick);
      try { if (typeof t.fn === 'function') t.fn(...t.a); } catch (e) { console.error('timer', e); }
    }
    now = target;
    const cur = rafs; rafs = [];
    for (const r of cur) { try { r.fn(now); } catch (e) { console.error('raf', e); } }
    syncAnims();
    return now;
  };
  // A ring where a finger taps, so the viewer sees what was pressed.
  window.__ripple = (x, y) => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;left:' + (x - 26) + 'px;top:' + (y - 26) + 'px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(23,20,15,.85);box-shadow:0 0 0 2px rgba(255,255,255,.9)';
    document.body.appendChild(d);
    const a = d.animate([{ transform: 'scale(.45)', opacity: 1 }, { transform: 'scale(1)', opacity: .95, offset: .35 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
    a.onfinish = () => d.remove();
  };
  // Eased scrolling on the fake clock.
  window.__scroll = (el, top, dur) => {
    const from = el.scrollTop, t0 = now;
    const ease = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const step = () => { const p = Math.min(1, (now - t0) / dur); el.scrollTop = from + (top - from) * ease(p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  // The smallest visible element whose own text starts with the words given.
  window.__find = (text, scope, tag) => {
    const root = scope ? document.querySelector(scope) : document.body;
    if (!root) return null;
    let best = null;
    for (const e of root.querySelectorAll(tag || '*')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const t = (e.innerText || '').trim();
      if (!t.startsWith(text)) continue;
      if (!best || t.length <= (best.innerText || '').trim().length) best = e;
    }
    return best;
  };
  window.__rect = (text, scope, tag) => {
    const e = window.__find(text, scope, tag); if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, w: r.width, h: r.height };
  };
})();`;

// `height` is the window's height: the title screen lays itself out best in a
// taller window, and the clip still shows its top 768 px.
async function open({ height = VIEW.height } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: VIEW.width, height }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
  await page.addInitScript(CLOCK.replace('__BASE__', String(Date.now())));
  await page.goto(URL);
  const cdp = await ctx.newCDPSession(page);
  const g = {
    browser, page, cdp,
    adv: (ms) => page.evaluate((m) => window.__adv(m), ms),
    async pump(ms, step = 40) { for (let t = 0; t < ms; t += step) await g.adv(step); },
    rect: (text, scope, tag) => page.evaluate(([t, s, g2]) => window.__rect(t, s, g2), [text, scope, tag]),
    async tapAt(x, y, ring = true) {
      if (ring) await page.evaluate(([a, b]) => window.__ripple(a, b), [x, y]);
      await page.touchscreen.tap(x, y);
    },
    // Taps the element that starts with these words.
    async tap(text, scope, opts = {}) {
      // The rail of panels scrolls sideways on a phone, so bring the button in first.
      if (opts.into) await page.evaluate(([t, s, tg]) => { const e = window.__find(t, s, tg); if (e) e.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [text, scope, opts.tag]);
      const r = await g.rect(text, scope, opts.tag);
      if (!r) throw new Error(`nothing on screen starts with "${text}" in ${scope || 'the page'}`);
      await g.tapAt(r.x, r.y, opts.ring !== false);
      return r;
    },
    // Scroll position that puts the element `y` px below the top of the window.
    scrollTarget: (text, scope, scroller, y, tag) => page.evaluate(([t, s, sc, yy, tg]) => {
      const e = window.__find(t, s, tg); const el = document.querySelector(sc);
      if (!e || !el) return null;
      return Math.max(0, Math.min(el.scrollHeight - el.clientHeight, el.scrollTop + e.getBoundingClientRect().top - yy));
    }, [text, scope, scroller, y, tag]),
    scroll: (scroller, top, dur) => page.evaluate(([sc, t, d]) => { const el = document.querySelector(sc); if (d > 0) window.__scroll(el, t, d); else el.scrollTop = t; }, [scroller, top, dur]),
    // Drags the map, in steps, with the clock moving between them.
    async drag(x1, y1, x2, y2, steps = 12) {
      await page.mouse.move(x1, y1);
      await page.mouse.down();
      await g.adv(40);
      for (let i = 1; i <= steps; i++) {
        await page.mouse.move(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps);
        await g.adv(40);
      }
      await g.adv(200);
      await page.mouse.up();
      await g.pump(600);
    },
    // Press and hold: the game explains whatever is under the finger.
    press: (x, y) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] }),
    release: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    shot: async (file) => { const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: CLIP }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); },
    // Opens a panel from the rail at the bottom of the game.
    panel: async (name, ring = false) => { const r = await g.tap(name, '#rail', { ring, into: true, tag: 'button' }); return r; },
    text: (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\n+/g, ' / ') : null; }, sel),
  };
  await g.pump(2500);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await g.pump(300);
  return g;
}

// Opens "New campaign" with Karsova chosen. `ideo` picks the system of
// government from the game's own dropdown.
async function newCampaign(g, ideo) {
  await g.tap('New campaign', '#title', { ring: false });
  await g.pump(700);
  await g.page.evaluate(() => { const e = [...document.querySelectorAll('#title button.nrow')].find((b) => /^Karsova/.test(b.innerText.trim())); e.scrollIntoView({ block: 'center' }); });
  await g.pump(100);
  await g.tap('Karsova', '#title', { ring: false, tag: 'button.nrow' });
  await g.pump(500);
  if (ideo) await pickSystem(g, ideo);
  await g.scroll('#title .db', 0, 0);
  await g.pump(200);
}

async function pickSystem(g, ideo) {
  await g.page.evaluate((v) => {
    const s = document.getElementById('sel-ideo'); s.value = v;
    s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
  }, ideo);
}

async function begin(g) {
  await g.tap('Begin', '#title', { ring: false, tag: 'button' });
  await g.pump(3000);
}

// Records `seconds` of the page as an MP4. `timeline` is a list of
// { t, run } in seconds; each runs on the frame its time falls on.
// `speed(t)` says how many clock steps pass per frame (a timelapse).
// `each(frame)`, when given, runs before every frame and moves the clock itself.
async function record(g, file, seconds, timeline = [], speed = () => 1, each = null) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  const frames = Math.round(seconds * FPS);
  const todo = [...timeline].sort((a, b) => a.t - b.t);
  let k = 0;
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    while (k < todo.length && todo[k].t <= t + 1e-6) { await todo[k].run(g); k++; }
    if (each) await each(f);
    else { const n = Math.max(1, Math.round(speed(t))); for (let i = 0; i < n; i++) await g.adv(1000 / FPS); }
    const r = await g.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, clip: CLIP });
    if (!ff.stdin.write(Buffer.from(r.data, 'base64'))) await new Promise((res) => ff.stdin.once('drain', res));
  }
  ff.stdin.end();
  await done;
  console.log('wrote', file, frames, 'frames');
}

module.exports = { open, newCampaign, pickSystem, begin, record, FPS, VIEW, DSF };

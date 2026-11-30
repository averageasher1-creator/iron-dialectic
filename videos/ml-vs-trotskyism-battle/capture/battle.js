// The war: Marxist-Leninist Karsova against Trotskyist Suyan, both played by
// the game's own AI ("Watch the world"), recorded as the clips of the video.
//
// How the match is set up, all with the game's own screens:
//   - New campaign, The Three Continents. Karsova keeps its historical system,
//     Marxism-Leninism. Suyan, its neighbour, gets Trotskyism and the same
//     starting situation as Karsova, "Young revolution" (Customize this country).
//   - "Watch the world": the AI plays every country, Suyan included.
//   - The war is started with the dev console that ships in the game (the ` key),
//     "War on selected", and started again every time the two AIs sign a peace.
//
//   node capture/battle.js dry     plays the war and writes capture/events.json
//   node capture/battle.js         records the clips, timed from events.json
//   node capture/battle.js swap    the second run: the two systems swapped
//
// The dry run and the recording play the game the same way, step for step, so
// the war comes out the same in both.
const h = require('./harness');
const fs = require('fs');
const path = require('path');

const MODE = process.argv[2] || 'record';
const OUT = path.join(__dirname, '..', 'assets', 'clips');
const EVENTS = path.join(__dirname, 'events.json');
const K = 8; // Karsova's id in The Three Continents
const S = 10; // Suyan's

// Scene starts in the video, in seconds, and the cues inside them, from
// `explainroo words --json`.
const SCENE = { hook: 0, rules: 4.17, fight: 11.37, end: 17.93, bait: 25.13, done: 32.0 };
const CUE = { declare: 0.34, ai: 3.59, sea: 0.30, break: 4.78, gone: 1.61, swap: 3.13, again: 5.67, split: 1.42 };
const T_SCROLL = '#title .db';

const click = (g, fn, arg) => g.page.evaluate(fn, arg);

// New campaign with Suyan chosen. In the second run the systems are swapped:
// Suyan is Marxist-Leninist and Karsova is rewritten as Trotskyist, in the
// game's own "Other countries" list. That part is recorded as a clip.
async function setup(swap) {
  const g = await h.open();
  await g.tap('New campaign', '#title', { ring: false });
  await g.pump(700);
  await click(g, () => [...document.querySelectorAll('#title button.nrow')].find((b) => /^Suyan/.test(b.innerText.trim())).click());
  await g.pump(400);
  await h.pickSystem(g, swap ? 'ml' : 'trot');
  await g.pump(300);
  await click(g, () => document.querySelector('#title [data-act=custOpen]').click());
  await g.pump(600);
  await click(g, () => {
    const s = [...document.querySelectorAll('#modal select')].find((x) => [...x.options].some((o) => o.text === 'Young revolution'));
    s.value = 'revolution';
    s.dispatchEvent(new Event('input', { bubbles: true }));
    s.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await g.pump(300);
  await click(g, () => [...document.querySelectorAll('#modal button')].find((b) => b.innerText.trim() === 'Done').click());
  await g.pump(500);
  if (swap) {
    await click(g, () => document.querySelector('#title [data-act=govToggle]').click());
    await g.pump(400);
    await g.scroll(T_SCROLL, 0, 0);
    await g.pump(200);
    const row = 'select[data-change=pickIdeo][data-n="8"]';
    const rowTop = () => g.page.evaluate(([sel, sc]) => { const e = document.querySelector('#title ' + sel).closest('.govrow'), el = document.querySelector(sc); return Math.max(0, el.scrollTop + e.getBoundingClientRect().top - 190); }, [row, T_SCROLL]);
    const frames = Math.round((CUE.again - CUE.swap) * h.FPS) + 6;
    await h.record(g, `${OUT}/swap-setup.mp4`, frames / h.FPS, [
      { t: 0.75, run: async () => g.scroll(T_SCROLL, await rowTop(), 420) },
      { t: 1.55, run: async () => {
        const r = await g.page.evaluate((sel) => { const b = document.querySelector('#title ' + sel).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, row);
        await g.page.evaluate(([x, y]) => window.__ripple(x, y), [r.x, r.y]);
        await click(g, (sel) => { const s = document.querySelector('#title ' + sel); s.value = 'trot'; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }, row);
      } },
    ]);
    console.log('Karsova starts as:', await g.page.evaluate((sel) => document.querySelector('#title ' + sel).selectedOptions[0].text, row));
  }
  await click(g, () => document.querySelector('#title [data-act=watch]').click());
  await g.pump(9000);
  // Zoom out until both countries fit, and colour the map by system of government.
  await g.page.mouse.move(216, 300);
  for (let i = 0; i < 2; i++) { await g.page.mouse.wheel(0, 240); await g.pump(200); }
  await g.drag(216, 300, 236, 330);
  await click(g, () => document.querySelector('#modes .mtog').click());
  await g.pump(300);
  await click(g, () => [...document.querySelectorAll('#modes button')].find((b) => b.innerText.trim().startsWith('Ideology')).click());
  await g.pump(500);
  await g.page.mouse.move(430, 764);
  await g.pump(300);
  return g;
}

const state = (g) => g.page.evaluate(([k, s]) => {
  const G = window.ID.UI.G, D = window.ID.Diplomacy, a = G.nations[k], b = G.nations[s];
  const m = document.getElementById('modal'), hl = document.getElementById('headline');
  return {
    tick: G.tick, date: document.querySelector('#top').innerText.split('\n').slice(-3, -2)[0],
    k: a.alive ? a.tiles : 0, s: b.alive ? b.tiles : 0, kt: a.alive ? Math.round(a.troops) : 0, st: b.alive ? Math.round(b.troops) : 0,
    ki: a.ideo, si: b.ideo, alive: a.alive && b.alive, war: a.alive && b.alive ? !!D.warOf(G, k, s) : false,
    modal: m.hidden ? null : m.innerText.replace(/\n+/g, ' / ').slice(0, 140),
    // The game's front pages ("The World Dispatch") come up in #headline and leave by themselves.
    head: hl && !hl.hidden ? hl.innerText.replace(/\n+/g, ' / ').slice(0, 200) : null,
  };
}, [K, S]);

// Puts down the yearly newspaper, which waits for a button.
const dismiss = (g) => click(g, () => {
  const m = document.getElementById('modal');
  if (m.hidden) return;
  const b = [...m.querySelectorAll('button')];
  const pick = b.find((x) => /paperOk|superOk/i.test(x.dataset.act || '')) || b[b.length - 1];
  if (pick) pick.click();
});
// A click on a front page puts it away, as it does for a player.
const putAway = (g) => click(g, () => { const e = document.getElementById('headline'); if (e && !e.hidden) e.click(); });
const startClock = (g) => click(g, () => { document.getElementById('b-pause').click(); document.getElementById('b-spdc').click(); document.getElementById('b-spdc').click(); });

// "War on selected" in the dev console, on a tile of Karsova.
async function declare(g) {
  const wasRunning = await click(g, () => { const G = window.ID.UI.G; if (!G.paused) { document.getElementById('b-pause').click(); return true; } return false; });
  const spot = await g.page.evaluate((k) => {
    const G = window.ID.UI.G, R = window.ID.Render, pts = [];
    for (let y = 110; y < 600; y += 6) for (let x = 10; x < 425; x += 6) { const t = R.tileAt(x, y); if (t >= 0 && G.owner[t] === k) pts.push([x, y]); }
    if (!pts.length) return null;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    pts.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    return pts[0];
  }, K);
  if (!spot) throw new Error('none of Karsova is on screen');
  await g.page.mouse.click(spot[0], spot[1]);
  await g.adv(34);
  if (await g.page.evaluate(() => { const d = document.getElementById('dev'); return !d || d.hidden; })) { await g.page.keyboard.press('`'); await g.adv(34); }
  await click(g, () => [...document.querySelectorAll('#dev button')].find((b) => b.innerText.trim() === 'War on selected').click());
  await g.adv(34);
  await g.page.keyboard.press('`');
  await g.adv(34);
  await click(g, () => { const s = document.getElementById('sel'); if (!s.hidden) { const c = s.querySelector('button'); if (c) c.click(); } });
  await g.page.mouse.move(430, 764);
  await g.adv(34);
  if (wasRunning) await click(g, () => { if (window.ID.UI.G.paused) document.getElementById('b-pause').click(); });
}

// One step of the game's clock. A peace starts the war again. The front
// pages the video tells, each once and in this order, stay up (`show`);
// every other one is put away before the next frame.
const WANTED = [/DEFEAT: THE BATTLE OF SUYAN/i, /KARSOVA.S CAPITAL TAKEN/i, /KARSOVA IS NO MORE/i, /SUYAN DIVIDED/i];
const log = [];
async function step(g, flags) {
  await g.adv(1000 / h.FPS);
  let st = await state(g);
  if (st.alive && !st.war && flags.started) {
    log.push({ what: 'peace, war declared again', tick: st.tick, date: st.date });
    await declare(g);
    st = await state(g);
  }
  if (st.modal) { await dismiss(g); await g.adv(1); st = await state(g); }
  if (st.head && flags.last !== st.head) {
    flags.last = st.head;
    log.push({ what: 'paper', text: st.head, tick: st.tick, date: st.date });
    if (flags.papers && WANTED.length && WANTED[0].test(st.head)) { WANTED.shift(); log[log.length - 1].shown = true; flags.keep = st.head; return { st, show: true }; }
  }
  // (A step of no time lets the page react without moving the game's clock.)
  if (st.head && st.head !== flags.keep) { await putAway(g); await g.adv(0); st = await state(g); }
  if (!flags.million && st.st >= 1000) { flags.million = true; log.push({ what: 'Suyan has a million men', tick: st.tick, date: st.date }); }
  if (flags.ki !== st.ki || flags.si !== st.si) { log.push({ what: 'systems', karsova: st.ki, suyan: st.si, tick: st.tick, date: st.date }); flags.ki = st.ki; flags.si = st.si; }
  return { st, show: false };
}
const printLog = () => console.log(log.filter((e) => e.shown || e.what !== 'paper').map((e) => JSON.stringify(e)).join('\n'));

async function dry() {
  const g = await setup(false);
  const flags = { started: false, papers: true };
  const first = await state(g);
  console.log('start', JSON.stringify(first));
  await declare(g);
  flags.started = true;
  await g.pump(400);
  await putAway(g);
  await g.adv(34);
  await startClock(g);
  let st = first, after = 0;
  for (let i = 0; i < 8000; i++) {
    const r = await step(g, flags);
    st = r.st;
    if (r.show) { flags.keep = null; await putAway(g); await g.adv(0); }
    if (i % 150 === 0) console.log(st.date, '| Karsova', st.k, st.kt + 'K', st.ki, '| Suyan', st.s, st.st + 'K', st.si);
    if (!WANTED.length && ++after > 40) break;
  }
  fs.writeFileSync(EVENTS, JSON.stringify({ start: first.tick, log }, null, 1));
  printLog();
  await g.browser.close();
}

async function record() {
  const g = await setup(false);
  const flags = { started: false, papers: true };
  const first = await state(g);
  // Video time maps to the game's day count through these anchors, so the
  // front pages of the war come up on the words that name them.
  const ev = JSON.parse(fs.readFileSync(EVENTS, 'utf8'));
  const paper = (re) => ev.log.find((e) => e.what === 'paper' && e.shown && re.test(e.text));
  const sea = paper(/BATTLE OF SUYAN/i), capital = paper(/CAPITAL TAKEN/i), gone = paper(/IS NO MORE/i), civil = paper(/SUYAN DIVIDED/i);
  const HOLD = { sea: 1.25, capital: 1.05, gone: 1.5, civil: 1.8 };
  const at = { unpause: SCENE.rules + CUE.ai, sea: SCENE.fight + CUE.sea, capital: SCENE.fight + CUE.break, gone: SCENE.end + CUE.gone, civil: SCENE.bait + CUE.split };
  const anchors = [
    [at.unpause, ev.start], [at.sea, sea.tick], [at.sea + HOLD.sea, sea.tick],
    [at.capital, capital.tick], [at.capital + HOLD.capital, capital.tick],
    [at.gone, gone.tick], [at.gone + HOLD.gone, gone.tick],
    [at.civil, civil.tick], [at.civil + HOLD.civil, civil.tick], [SCENE.done + 0.6, civil.tick + 75],
  ];
  const target = (t) => {
    if (t <= anchors[0][0]) return anchors[0][1];
    for (let i = 1; i < anchors.length; i++) if (t <= anchors[i][0]) { const [t0, a] = anchors[i - 1], [t1, b] = anchors[i]; return a + (b - a) * (t - t0) / (t1 - t0); }
    return anchors[anchors.length - 1][1];
  };
  const holdFor = (text) => (/IS NO MORE/i.test(text) ? HOLD.gone : /CAPITAL TAKEN/i.test(text) ? HOLD.capital : /DIVIDED/i.test(text) ? HOLD.civil : HOLD.sea);

  const score = {};
  let st = first;
  let declared = false, unpaused = false, hookAway = false, holding = false, holdStart = 0, holdUntil = -1;
  const frameOf = (t) => Math.round(t * h.FPS);
  const clips = [['hook', SCENE.hook, SCENE.rules], ['rules', SCENE.rules, SCENE.fight], ['fight', SCENE.fight, SCENE.end], ['end', SCENE.end, SCENE.bait], ['bait', SCENE.bait, SCENE.done + 0.5]];
  for (const [name, from, to] of clips) {
    const rows = [];
    const f0 = frameOf(from), frames = frameOf(to) - f0;
    await h.record(g, `${OUT}/${name}.mp4`, frames / h.FPS, [], () => 1, async (f) => {
      const t = (f0 + f) / h.FPS;
      // hook: the war is declared a third of a second in, and the game's front page comes up.
      if (!declared && t >= CUE.declare) { declared = true; await declare(g); flags.started = true; }
      if (!unpaused) {
        if (t >= SCENE.rules && !hookAway) { hookAway = true; await putAway(g); }
        // While the front page of the hook is up, the clock runs at half speed, so it stays for the scene.
        if (t < 0.9 || t >= SCENE.rules || f % 2 === 0) await g.adv(1000 / h.FPS);
        if (t >= at.unpause) { unpaused = true; await startClock(g); }
      } else if (holding && t < holdUntil) {
        if (t - holdStart < 0.45) st = (await step(g, flags)).st; // the page comes in, then the game waits
      } else {
        if (holding) { holding = false; flags.keep = null; await putAway(g); await g.adv(0); }
        const want = target(t);
        for (let i = 0; i < 14 && st.tick < want; i++) {
          const r = await step(g, flags);
          st = r.st;
          if (r.show) { holding = true; holdStart = t; holdUntil = t + holdFor(st.head); break; }
        }
      }
      st = await state(g);
      rows.push([st.k, st.s, st.kt, st.st, st.date]);
    });
    score[name] = rows;
  }
  printLog();
  console.log('Suyan recruits by:', await g.page.evaluate((s2) => window.ID.UI.G.nations[s2].laws.recruit, S));
  await g.browser.close();
  return score;
}

// The second run, systems swapped. Records the setup and a stretch of the
// war, then plays on to see how it ends.
async function swap() {
  const g = await setup(true);
  const flags = { started: false, papers: false };
  let st = await state(g);
  console.log('start', JSON.stringify(st));
  await declare(g);
  flags.started = true;
  await g.pump(400);
  await putAway(g);
  await g.adv(34);
  await startClock(g);
  for (let i = 0; i < 6000; i++) { st = (await step(g, flags)).st; if (i % 150 === 0) console.log(st.date, '| Karsova', st.k, st.kt + 'K', st.ki, '| Suyan', st.s, st.st + 'K', st.si); if (st.s < 1300 || st.tick >= 1150 || !st.alive) break; }
  const rows = [];
  const frames = Math.round((SCENE.bait - SCENE.end - CUE.again) * h.FPS) + 8;
  await h.record(g, `${OUT}/swap-war.mp4`, frames / h.FPS, [], () => 1, async () => {
    for (let i = 0; i < 4; i++) st = (await step(g, flags)).st;
    rows.push([st.k, st.s, st.kt, st.st, st.date]);
  });
  // How it ends: the Marxist-Leninist side is annexed, or its regime falls.
  for (let i = 0; i < 3000 && st.alive && st.si === 'ml' && st.tick < 1700; i++) st = (await step(g, flags)).st;
  console.log('second run ends', JSON.stringify(st));
  printLog();
  await g.browser.close();
  return rows;
}

const SCORE = path.join(__dirname, 'score.js');
const writeScore = (part) => {
  let all = {};
  if (fs.existsSync(SCORE)) all = JSON.parse(fs.readFileSync(SCORE, 'utf8').replace(/^[\s\S]*?export default /, '').replace(/;\s*$/, ''));
  Object.assign(all, part);
  fs.writeFileSync(SCORE, '// Written by capture/battle.js: land and troops of both sides on every frame of each clip.\n// [Karsova tiles, Suyan tiles, Karsova troops (K), Suyan troops (K), date]\nexport default ' + JSON.stringify(all) + ';\n');
};

(async () => {
  if (MODE === 'dry') await dry();
  else if (MODE === 'swap') writeScore({ swap: await swap() });
  else writeScore(await record());
})().catch((e) => { console.error(e); process.exit(1); });

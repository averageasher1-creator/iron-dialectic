// The five takes of the video, one clip per scene. The times are the spoken
// cues of each scene, from `explainroo words`. Run one take by name:
//   node capture/takes.js hook ml trot end
const h = require('./harness');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'clips');
const D = '#drawer .db';
const T = '#title .db';
const only = process.argv.slice(2);
const want = (n) => !only.length || only.includes(n);

// Puts the element that starts with `text` at `y` px from the top of the window.
const to = (g, scope, scroller, text, y, dur, tag) => async () => g.scroll(scroller, await g.scrollTarget(text, scope, scroller, y, tag), dur);

// hook: the New campaign screen, same country under both systems.
async function hook() {
  const g = await h.open();
  await h.newCampaign(g); // Karsova under its historical system, Marxism-Leninism
  await h.record(g, OUT + '/hook.mp4', 5.6, [
    { t: 1.02, run: () => h.pickSystem(g, 'trot') },
    { t: 2.40, run: to(g, '#title', T, 'Trotskyism. The revolution', 58, 620) },
    { t: 3.36, run: () => h.pickSystem(g, 'ml') },
  ]);
  await g.browser.close();
}

// ml: launch a Five-Year Plan, see the budget locked, then the reported figures.
async function ml() {
  const g = await h.open();
  await h.newCampaign(g);
  await h.begin(g);
  await g.pump(9000); // the "clock is stopped" hint goes away
  await g.panel('State');
  await g.pump(600);
  await to(g, '#drawer', D, 'DOCTRINE', 150, 0)();
  await g.pump(200);
  const enact = () => g.page.evaluate(() => {
    const card = [...document.querySelectorAll('#drawer .dec')].find((d) => d.querySelector('h4') && d.querySelector('h4').innerText.trim() === 'Launch a Five-Year Plan');
    const r = card.querySelector('button').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await h.record(g, OUT + '/ml.mp4', 8.9, [
    { t: 1.15, run: to(g, '#drawer', D, 'Launch a Five-Year Plan', 175, 900, 'h4') },
    { t: 2.63, run: async () => { const p = await enact(); await g.tapAt(p.x, p.y); } },
    { t: 3.38, run: () => g.panel('Economy') },
    { t: 3.47, run: to(g, '#drawer', D, 'Plan distortion', 150, 0) },
    { t: 4.20, run: to(g, '#drawer', D, 'Budget', 150, 550, 'h3') },
    { t: 5.58, run: () => g.panel('State') },
    { t: 5.67, run: to(g, '#drawer', D, 'Factions', 150, 0) },
  ]);
  await g.browser.close();
}

// trot and thermidor: one session. Fund a movement next door, watch it grow
// on the Opposition map, watch fervour fall, then the Drift list.
async function trot() {
  const g = await h.open();
  await h.newCampaign(g, 'trot');
  await h.begin(g);
  await g.pump(9000);
  // Before the take: drag the map so Pavon, the neighbour to the south, sits
  // in the middle of the picture, and switch to the Opposition map mode.
  await g.panel('Foreign');
  await g.pump(400);
  await g.tap('Pavon', '#drawer', { ring: false, tag: 'tr' });
  await g.pump(400);
  await g.page.evaluate(() => document.querySelector('#drawer [data-act=closeTab]').click());
  await g.pump(400);
  await g.drag(216, 420, 216, 362);
  await g.page.evaluate(() => document.querySelector('#modes .mtog').click());
  await g.pump(300);
  await g.page.evaluate(() => [...document.querySelectorAll('#modes button')].find((b) => b.innerText.trim().startsWith('Opposition')).click());
  await g.pump(500);
  console.log('map mode:', await g.text('#modes'), '| selection panel hidden:', await g.page.evaluate(() => document.getElementById('sel').hidden));
  await g.panel('State');
  await g.pump(600);
  await to(g, '#drawer', D, 'DOCTRINE', 150, 0)();
  await g.pump(200);
  const date = () => g.page.evaluate(() => document.querySelector('#top').innerText.split('\n').slice(-3, -2)[0]);
  const click = (sel) => g.page.evaluate((s2) => document.querySelector(s2).click(), sel);

  let fast = 1;
  if (want('trot')) {
    await h.record(g, OUT + '/trot.mp4', 9.2, [
      { t: 2.10, run: () => g.panel('Foreign') },
      { t: 2.14, run: async () => { if (await g.rect('Pavon', '#drawer', 'tr')) await g.tap('Pavon', '#drawer', { ring: false, tag: 'tr' }); } },
      { t: 2.17, run: to(g, '#drawer', D, 'Covert', 150, 0) },
      { t: 3.40, run: () => g.tap('Fund a movement', '#drawer', { tag: 'button' }) },
      { t: 3.76, run: () => click('#drawer [data-act=closeTab]') },
      // The clock starts, at the game's top speed.
      { t: 3.81, run: async () => { await click('#b-pause'); await click('#b-spdc'); await click('#b-spdc'); fast = MAP_FAST; } },
      { t: 5.30, run: async () => { fast = 1; await g.panel('State'); } },
      { t: 5.37, run: to(g, '#drawer', D, 'Where legitimacy comes from', 150, 0) },
    ], () => fast);
    console.log('trot take ends on', await date());
  }
  if (want('thermidor')) {
    fast = 1;
    await g.page.evaluate(() => { if (!window.ID.UI.G.paused) document.getElementById('b-pause').click(); });
    if (!want('trot')) { await g.pump(300); }
    let at = null;
    await h.record(g, OUT + '/thermidor.mp4', 6.4, [
      { t: 0.25, run: to(g, '#drawer', D, 'Drift', 250, 800) },
      // Press and hold on the Thermidor row: the game explains it.
      { t: 1.55, run: async () => { const r = await g.rect('Thermidor', '#drawer'); at = r; await g.page.evaluate(([x, y]) => window.__ripple(x, y), [r.x + 40, r.y + 4]); await g.press(r.x + 40, r.y + 4); } },
    ]);
    console.log('thermidor row', JSON.stringify(await g.page.evaluate(() => { const e = window.__find('Thermidor', '#drawer').closest('.drift'); const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width, h: r.height }; })));
    console.log('tip', JSON.stringify(await g.page.evaluate(() => { const r = document.getElementById('tip').getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width, h: r.height, text: document.getElementById('tip').innerText }; })));
    await g.release();
  }
  await g.browser.close();
}
// How many clock steps pass per frame while the map runs: a timelapse.
const MAP_FAST = Number(process.env.MAP_FAST || 2);

// end: the game's own title screen.
async function end() {
  const g = await h.open({ height: 860 });
  await h.record(g, OUT + '/end.mp4', 4.4, []);
  await g.browser.close();
}

(async () => {
  if (want('hook')) await hook();
  if (want('ml')) await ml();
  if (want('trot') || want('thermidor')) await trot();
  if (want('end')) await end();
})().catch((e) => { console.error(e); process.exit(1); });

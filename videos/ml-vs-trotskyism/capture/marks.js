// Prints where the things the video points at sit, in video pixels (2.5x the
// game's own), for the scroll positions the takes use.
const h = require('./harness');
const D = '#drawer .db';
const K = h.DSF;
(async () => {
  const box = async (g, text, up = 0, tag) => g.page.evaluate(([t, u, tg, k]) => {
    let e = window.__find(t, '#drawer', tg); for (let i = 0; i < u && e; i++) e = e.parentElement;
    const r = e.getBoundingClientRect();
    return { x: Math.round((r.left + r.width / 2) * k), y: Math.round((r.top + r.height / 2) * k), w: Math.round(r.width * k), h: Math.round(r.height * k), tag: e.tagName + '.' + e.className };
  }, [text, up, tag, K]);
  const at = async (g, text, y, tag) => { await g.scroll(D, await g.scrollTarget(text, '#drawer', D, y, tag), 0); await g.pump(120); };

  let g = await h.open();
  await h.newCampaign(g); await h.begin(g); await g.pump(9000);
  await g.panel('State'); await g.pump(500);
  await at(g, 'DOCTRINE', 150);
  console.log('ml unity', JSON.stringify(await box(g, 'Party unity', 1)));
  await at(g, 'Launch a Five-Year Plan', 175, 'h4');
  console.log('ml plan card', JSON.stringify(await box(g, 'Launch a Five-Year Plan', 1, 'h4')));
  await g.page.evaluate(() => [...document.querySelectorAll('#drawer .dec')].find((d) => d.querySelector('h4').innerText.trim() === 'Launch a Five-Year Plan').querySelector('button').click());
  await g.pump(300);
  await g.panel('Economy'); await g.pump(400);
  await at(g, 'Plan distortion', 150);
  console.log('ml plan banner', JSON.stringify(await box(g, 'Five-Year Plan to', 0)), JSON.stringify(await box(g, 'Five-Year Plan to', 1)));
  await at(g, 'Budget', 150, 'h3');
  console.log('ml budget note', JSON.stringify(await box(g, 'The Five-Year Plan fixes', 0)));
  await g.panel('State'); await g.pump(400);
  await at(g, 'Factions', 150);
  console.log('ml factions note', JSON.stringify(await box(g, 'Under state censorship', 0)));
  await g.browser.close();

  g = await h.open();
  await h.newCampaign(g, 'trot'); await h.begin(g); await g.pump(9000);
  await g.panel('State'); await g.pump(500);
  await at(g, 'DOCTRINE', 150);
  console.log('trot momentum', JSON.stringify(await box(g, 'Revolutionary momentum', 0)), JSON.stringify(await box(g, 'Revolutionary momentum', 1)));
  await at(g, 'Where legitimacy comes from', 150);
  console.log('trot fervour', JSON.stringify(await box(g, 'Revolutionary fervour', 0)), JSON.stringify(await box(g, 'Revolutionary fervour', 1)));
  await g.panel('Foreign'); await g.pump(400);
  await g.tap('Pavon', '#drawer', { ring: false, tag: 'tr' }); await g.pump(400);
  await at(g, 'Covert', 150);
  console.log('trot fund', JSON.stringify(await box(g, 'Fund a movement', 0, 'button')));
  await g.browser.close();
})();

// Marxism-Leninism vs Trotskyism, the war. For the Iron Dialectic channel.
// Every picture is the real game: capture/battle.js sets up the two countries,
// lets the game's AI fight the war, and records it. The front pages
// ("The World Dispatch") are the game's own.
import score from './capture/score.js';

const RED = '#c41e2a'; // the game's colour for Marxism-Leninism
const ORANGE = '#e8582a'; // and for Trotskyism
const INK = '#17140f'; // the game's own dark
const PAPER = '#f1e9d2';

const clip = (name) => `assets/clips/${name}.mp4`;

// The game is pale, so the captions get a dark band to sit on.
function scrim(s) {
  const top = s.safe.bottom - 70;
  s.draw({ at: 0 }, (ctx) => {
    const g = ctx.createLinearGradient(0, top, 0, top + 190);
    g.addColorStop(0, 'rgba(23,20,15,0)');
    g.addColorStop(1, 'rgba(23,20,15,0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, s.W, 190);
    ctx.fillStyle = 'rgba(23,20,15,0.9)';
    ctx.fillRect(0, top + 190, s.W, s.H - top - 190);
  });
}

// Who holds how much of the two countries' land, frame by frame, from the
// game itself. Left is the Marxist-Leninist side, right the Trotskyist one.
// `hide` lists the stretches where a front page of the game is up.
function scoreboard(s, rows, { ml, trot, from = 0, to = Infinity, hide = [], swapped = false }) {
  const { left, w, top } = s.safe;
  s.draw({ at: from, out: to === Infinity ? undefined : to }, (ctx) => {
    const t = s.t;
    let a = Math.min(1, Math.max(0, (t - from) / 0.25));
    for (const [h0, h1] of hide) a = Math.min(a, t < h0 ? Math.min(1, (h0 - t) / 0.2) : t > h1 ? Math.min(1, (t - h1) / 0.2) : 0);
    if (a <= 0) return;
    const row = rows[Math.max(0, Math.min(rows.length - 1, Math.floor((t - from) * 30)))];
    const mlLand = swapped ? row[1] : row[0], trotLand = swapped ? row[0] : row[1];
    const share = mlLand / Math.max(1, mlLand + trotLand);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(23,20,15,0.93)';
    ctx.fillRect(0, top - 8, s.W, 168);
    // the two sides
    ctx.textBaseline = 'middle';
    ctx.font = '800 34px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff6b76';
    ctx.fillText('MARXISM-LENINISM', left, top + 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff9a6e';
    ctx.fillText('TROTSKYISM', left + w, top + 22);
    // the bar: land held
    const y = top + 50, hgt = 34, cut = Math.round(w * share);
    ctx.fillStyle = RED;
    ctx.fillRect(left, y, cut, hgt);
    ctx.fillStyle = ORANGE;
    ctx.fillRect(left + cut, y, w - cut, hgt);
    ctx.fillStyle = PAPER;
    ctx.fillRect(left + cut - 3, y - 6, 6, hgt + 12);
    // names and shares
    ctx.font = '700 36px Inter, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(`${ml} ${Math.round(share * 100)}%`, left, top + 118);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round((1 - share) * 100)}% ${trot}`, left + w, top + 118);
    ctx.restore();
  });
}

export default {
  // The war is declared, and the game prints its front page.
  hook(s) {
    // A small push in on the front page, from its top edge so it stays under the title.
    s.camera(s.short.punch('infighting', { x: s.W / 2, y: 560, zoom: 1.05, hold: 0.8 }));
    s.short.interrupt('#war', { color: RED, alpha: 0.3 });
    s.bg(INK);
    s.clip(clip('hook'), { x: s.W / 2, y: 540 + 690, w: s.W, crop: [0, 225, 1080, 1380], radius: 0, shadow: false, enter: 'none', at: 0 });
    scrim(s);
    s.short.hook('Marxist-Leninists', { y: 372, size: 78, kicker: 'Iron Dialectic', slab: RED, color: '#ffffff', screen: true });
    s.short.hook('vs *Trotskyists*', { y: 470, size: 78, slab: PAPER, color: INK, keyBg: ORANGE, keyColor: '#ffffff', screen: true });
    s.short.flash(0.36, { color: RED, alpha: 0.4 });
  },

  // Who is who, and the rules.
  rules(s) {
    s.camera([]);
    s.clip(clip('rules'), { full: true, at: 0 });
    scrim(s);
    scoreboard(s, score.rules, { ml: 'Karsova', trot: 'Suyan' });
    s.short.sticker('Marxist-Leninist', { x: 400, y: 560, color: RED, textColor: '#ffffff', rotate: -3, at: '#k', out: '#ai' });
    s.short.sticker('Trotskyist', { x: 640, y: 830, color: ORANGE, textColor: '#ffffff', rotate: 3, at: '#s', out: '#ai' });
    s.short.sticker('AI vs AI', { x: s.cx, y: 900, rotate: -2, at: '#ai', out: 6.9 });
    s.short.sticker('*No* truces', { x: s.cx, y: 1000, rotate: 2, at: '#truce', out: 6.9 });
  },

  // 1910 to 1912: the sea battle, the mass levy, the capital.
  fight(s) {
    s.camera([]);
    s.clip(clip('fight'), { full: true, at: 0 });
    scrim(s);
    scoreboard(s, score.fight, { ml: 'Karsova', trot: 'Suyan', hide: [[0.3, 1.58], [4.78, 5.86]] });
    s.short.sticker('Mass levy: *1M+* men', { x: s.cx, y: 960, rotate: -2, at: 'levy', out: '#break' });
  },

  // 1913: the annexation. Then the second run, with the systems swapped.
  end(s) {
    s.camera([]);
    s.clip(clip('end'), { full: true, at: 0, out: '#swap', exit: 'none' });
    s.clip(clip('swap-setup'), { full: true, at: '#swap', out: '#again', exit: 'none' });
    s.clip(clip('swap-war'), { full: true, at: '#again' });
    scrim(s);
    scoreboard(s, score.end, { ml: 'Karsova', trot: 'Suyan', to: s.time('#swap'), hide: [[1.61, 3.2]] });
    s.short.kicker('Run 2: systems swapped', { y: 400, color: INK, at: '#swap', out: '#again' });
    scoreboard(s, score.swap, { ml: 'Suyan', trot: 'Karsova', from: s.time('#again'), swapped: true });
    s.short.sticker('Trotskyism *2–0*', { x: s.cx, y: 960, rotate: -3, at: 'won' });
  },

  // Seven months later: the game's front page, "Suyan divided".
  bait(s) {
    s.camera([]);
    s.clip(clip('bait'), { full: true, at: 0 });
    scrim(s);
    s.short.hook('Trotskyism wins *2–0*', { y: 330, maxLines: 1, slab: INK, color: '#ffffff', keyBg: ORANGE, keyColor: '#ffffff', at: -1, out: 1.3 });
    s.short.hook('Who *really* won?', { y: 970, maxLines: 1, kicker: 'Free browser game', slab: INK, color: '#ffffff', keyBg: RED, keyColor: '#ffffff', at: '#bait' });
  },
};

// Marxism-Leninism vs Trotskyism, for the Iron Dialectic channel.
// Every picture is the real game: capture/takes.js plays it and records the
// five clips in assets/clips/, one per scene, timed to the narration.

const RED = '#c41e2a'; // the game's colour for Marxism-Leninism
const ORANGE = '#e8582a'; // and for Trotskyism
const INK = '#17140f'; // the game's own dark
const GOLD = '#ffd43b';

const clip = (name) => `assets/clips/${name}.mp4`;

// Where things sit in the clips, in video pixels (capture/marks.js prints them).
const AT = {
  unity: { x: 550, y: 482, w: 990, h: 108 },
  planBanner: { x: 540, y: 480, w: 1020, h: 77 },
  budgetNote: { x: 540, y: 498, w: 1020, h: 77 },
  reported: { x: 540, y: 546, w: 1020, h: 172 },
  momentum: { x: 550, y: 481, w: 990, h: 108 },
  fund: { x: 540, y: 536, w: 1020, h: 90 },
  fervour: { x: 540, y: 483, w: 1020, h: 47 },
  thermidor: { x: 540, y: 781, w: 1020, h: 141 },
};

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

// Which side the game on screen is playing, on the dark strip at the top of
// the game's panel.
function side(s, text, color) {
  s.short.kicker(text, { x: s.cx + 60, y: s.safe.top + 42, color, at: -1 });
}

const mark = (s, box, options) => s.annotate(box, { type: 'box', color: GOLD, width: 9, padding: 4, ...options });

export default {
  // New campaign: one country, and the system of government changes under it.
  hook(s) {
    s.camera([]);
    s.bg(INK);
    s.clip(clip('hook'), { x: s.W / 2, y: 520 + 700, w: s.W, crop: [0, 112, 1080, 1400], radius: 0, shadow: false, enter: 'none', at: 0 });
    scrim(s);
    s.short.hook('Marxism-Leninism', { y: 352, size: 80, kicker: 'Iron Dialectic', slab: RED, color: '#ffffff' });
    s.short.hook('vs *Trotskyism*', { y: 452, size: 80, slab: '#f1e9d2', color: INK, keyBg: ORANGE, keyColor: '#ffffff' });
    s.short.flash('#flip', { color: ORANGE, alpha: 0.35 });
    s.short.flash(3.36, { color: RED, alpha: 0.3 });
  },

  // The State panel, the Five-Year Plan, the locked budget, the reported figures.
  ml(s) {
    s.camera([]);
    s.clip(clip('ml'), { full: true, at: 0 });
    scrim(s);
    side(s, 'Marxism-Leninism', RED);
    mark(s, AT.unity, { at: '#party', out: 1.15 });
    mark(s, AT.planBanner, { at: 3.6, out: 4.2 });
    mark(s, AT.budgetNote, { at: 4.8, out: 5.58 });
    mark(s, AT.reported, { at: 'statistics' });
  },

  // Permanent Revolution, a movement funded next door, and fervour falling.
  trot(s) {
    s.camera([]);
    s.clip(clip('trot'), { full: true, at: 0 });
    scrim(s);
    side(s, 'Trotskyism', ORANGE);
    mark(s, AT.momentum, { at: 'momentum', out: 2.1 });
    mark(s, AT.fund, { at: 2.4, out: 3.74 });
    // Every other system pays 6 gold a month for the same operation.
    s.short.sticker('Others pay *6*', { x: s.cx + 150, y: 690, at: 'abroad', out: 3.74, rotate: -3 });
    mark(s, AT.fervour, { at: 'fervour' });
  },

  // The Drift list, and the game's own explanation of Thermidor.
  thermidor(s) {
    s.camera([]);
    s.clip(clip('thermidor'), { full: true, at: 0 });
    scrim(s);
    side(s, 'Trotskyism', ORANGE);
    mark(s, AT.thermidor, { at: '#drift' });
  },

  // The game's title screen.
  end(s) {
    s.camera([]);
    s.clip(clip('end'), { full: true, at: 0 });
    scrim(s);
    s.short.hook('Which one *wins?*', { y: 950, maxLines: 1, kicker: 'Free browser game', slab: INK, color: '#ffffff', keyBg: RED, keyColor: '#ffffff', at: 0.15 });
  },
};

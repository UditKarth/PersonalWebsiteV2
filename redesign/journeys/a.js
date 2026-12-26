// Version A: through the ring, round the planet, along the shell, down to the sea.
// One star is drawn for the whole journey; every scene is placed around it.
import halo from '../sections/hero/halo.js';
import limb from '../sections/experience/limb.js';
import nautilus from '../sections/education/nautilus.js';
import prism from '../sections/projects/prism.js';
import tide from '../sections/contact/tide.js';
import { lerp, zoomTo, bump, span, smooth, clamp01 } from '../engine/journey.js';

const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const DISC = .222;             // planet shrunk to the size of the shell
const HEART = [-.110, .045];   // first room of the shell, in the shell's own space

export default {
  id: 'a',
  name: 'Halo to Tide',
  scenes: { halo, limb, nautilus, prism, tide },
  length: 19,
  // scroll positions with a settled picture, for reduced motion: [from, show]
  rests: [[0, 0], [1.3, 3.2], [6.2, 7.6], [7.9, 9.6], [10.4, 11.6], [15, 15.4], [16.8, 19]],

  frame(s, { half, wide, pointer, time, intro }) {
    const at = span(s), layers = [];

    // where things rest on screen
    const ringAt = [lerp(0, half[0] * .44, wide), lerp(half[1] * .34, 0, wide)];
    const planet = lerp([-.72, -1.25], [-.46, -1.40], wide), R = lerp(1.31, 1.42, wide);
    const sa = lerp(.52, .30, wide);
    const dawn = [planet[0] + (R + .05) * Math.sin(sa), planet[1] + (R + .05) * Math.cos(sa)];
    const raise = [0, lerp(.46, 0, wide)];                        // phones: lift the horizon clear of the words
    const apex = [lerp(0, -.04, wide), lerp(.36, .30, wide)];     // Prism's own star position
    const shell = [lerp(-.02, HEART[0], wide), lerp(.10, HEART[1], wide)];
    const low = [0, lerp(-.17, -.13, wide) + .085];

    const through = at(.25, 1.75);
    const pivot = lerp(ringAt, plus(dawn, raise), at(.25, 1.45));
    let star = { at: pivot, size: lerp(.95, .92, through) * lerp(1.6, 1, intro) * (1 + 1.9 * bump(s, .7, 1.55, 1.6, 2.5)), angle: lerp(.22, .16, through), tint: [1, .97, .95], on: 1 };
    let mate = null, glow = null, mix = 0, pointerGain = 1;

    // 1. Halo: fly into the star
    if (s < 1.95) layers.push({ scene: 'halo', at: pivot, look: [0, 0], zoom: zoomTo(1, 8.5, Math.pow(clamp01((s - .2) / 1.7), 1.5)), enter: intro, pointer: 1 - at(.3, 1) });

    // 2. Limb: come out of the same star, already above the horizon
    const away = at(5.5, 6.85);                                      // pull back until the planet is a disc
    if (s > 1.2 && s < 7.2) {
      if (s < 1.95) mix = at(1.2, 1.9);
      const z = zoomTo(zoomTo(6.5, 1, at(1.2, 2.7)), DISC, away);
      const w = (z - DISC) / (1 - DISC);
      const seen = s < 5.4 ? { at: pivot, look: dawn } : { at: lerp(plus(shell, [.015, .0]), plus(planet, raise), w), look: planet };
      layers.push({ scene: 'limb', ...seen, zoom: z, key: [lerp(-.30, .34, at(2, 5.8)), at(5.5, 6.4), 0, 0], pointer: at(2, 2.6) * (1 - at(5.2, 5.6)) });
      if (s > 5.4) star.at = lerp(plus(seen.at, plus(dawn, planet, -1), z), shell, at(5.95, 6.7));
      mate = { at: plus(star.at, [.092 * z, .090 * z]), size: .56, angle: .16, tint: [1, .97, .94], on: at(2, 2.7) * (1 - at(5.4, 6)) };
    }

    // 3. Nautilus: the lit disc turns out to be a shell, then the shell unrolls
    const unroll = at(7.9, 9.5), close = at(10.1, 11.3);
    if (s > 6.2 && s < 11.2) {
      if (s < 7.2) mix = at(6.45, 7.05);
      if (s > 7) star = { at: lerp(shell, apex, at(8, 9.6)), size: lerp(.75, .82, unroll), angle: .30 - .2 * unroll, tint: lerp([1, .93, .86], [1, .84, .68], unroll), on: 1 };
      layers.push({
        scene: 'nautilus', at: star.at, look: HEART, enter: lerp(.80, 1, at(6.3, 7.7)), pointer: 1 - at(7.6, 8),
        zoom: lerp(.86, 1, wide),
        key: [unroll, lerp(lerp(-1.42, -.78, wide), lerp(-1.0, -.42, wide), close) * unroll - .05 * Math.max(0, s - 9.2), lerp(2.35, 2.25, wide) * unroll, close],
      });
    }

    // 4. Prism: the last sliver of shell is the first ribbon. Then we sink.
    const sink = Math.max(0, s - 11.6), drop = .235 * sink * smooth(sink / 1.2);
    if (s > 10 && s < 16.2) {
      if (s < 11.2) mix = at(10.1, 11.1);
      layers.push({ scene: 'prism', look: [0, -drop], at: [0, 0], enter: smooth((s - 10) / 1.7), scroll: .5 * at(12, 16), pointer: at(11, 11.6) });
      if (s > 11) star = { at: plus(apex, [0, drop * .38]), size: .82, angle: .10, tint: [1, .84, .68], on: 1 - at(11.8, lerp(12.6, 14.6, wide)) };
      glow = [.5 * at(10.4, 11.2), .030];
    }

    // 5. Tide: still sinking, out of the dark and onto the water
    if (s > 14.7) {
      if (s < 16.2) mix = at(14.8, 16.1);
      const above = 1.25 * (1 - smooth((s - 14.2) / 3.7));
      layers.push({ scene: 'tide', look: [0, above], at: [0, 0], enter: at(15.8, 18), pointer: at(17, 18) });
      if (s > 15) { star = { at: [0, low[1] - above], size: 1.12, angle: 0, tint: [1, .88, .76], on: at(15.4, 17.2) }; glow = null; }
    }

    star.at = plus(star.at, pointer, .012 * pointerGain);
    star.angle += .05 * Math.sin(time * .12);
    return { layers, mix, stars: [star, mate], glow, travel: s * .55 };
  },
};

// Version C: down into the water, up as a flower, and out on the wind.
import tide from '../sections/contact/tide.js';
import echo from '../sections/skills/echo.js';
import seed from '../sections/projects/seed.js';
import lanterns from '../sections/contact/lanterns.js';
import trails from '../sections/experience/trails.js';
import marbles, { roll } from './marbles.js';
import { lerp, zoomTo, bump, span, smooth, clamp01 } from '../engine/journey.js';

const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];

// each third of the flower: [wind rises, wind drops]; and its seed: [lets go, close, leaves, gone]
const GUSTS = [[3.5, 4.6], [6.0, 7.1], [8.5, 9.6]];
const SEEDS = [[4.0, 5.0, 6.05, 6.8], [6.5, 7.5, 8.55, 9.3], [9.0, 10.0, 11.05, 11.8]];
const ORBS = [[13, 15.7, 16.8, 18], [16.95, 18.15, 19.2, 20.4], [19.35, 20.55, 21.6, 22.8], [21.75, 22.95, 24, 99]];
const FAR = .30;               // how small the lake gets at the end
const SUN = [.116, .174];      // the sun's place inside the first marble, in its radii

export default {
  id: 'c',
  name: 'Tide to Trails',
  scenes: { tide, echo, seed, marbles, lanterns, trails },
  length: 30.4,
  rests: [[0, 0], [1.3, 2.1], [2.9, 3.5], [4.3, 5.5], [6.9, 8], [9.4, 10.5], [11.5, 12.5], [14.2, 16.2], [17.5, 18.7], [19.9, 21.1], [22.3, 23.5], [24.8, 26.5], [28.4, 30.4]],

  frame(s, { half, wide, pointer, time, intro }) {
    const at = span(s), layers = [];
    let mix = 0, inside = false, stars = null, travel = s * .3;

    const heart = [lerp(0, -.06, wide), lerp(.10, .055, wide)];

    // 1. Tide, then tilt down off the horizon into the water at your feet
    const tilt = 1.3 * at(.35, 2.05);
    if (s < 1.75) layers.push({ scene: 'tide', at: [0, 0], look: [0, -tilt], enter: intro, star: true, pointer: 1 - at(.3, .8) });
    // 2. Echo: the star's reflection, under a warmer sky, which keeps warming
    if (s > .95 && s < 3.45) {
      if (s < 1.75) mix = at(.95, 1.65);
      layers.push({
        scene: 'echo', at: lerp([0, tilt - 1.3], plus(heart, [0, -.055]), at(2.1, 2.9)), look: [0, 0], star: true,
        zoom: lerp(1, 1.25, at(2.3, 3.4)), key: [0, 0, lerp(.38, 1, at(1.9, 3)), 0], pointer: at(1.7, 2.1) * (1 - at(2.2, 2.6)),
      });
    }

    // 3. Seed: rings of water become rings of seeds around the same star
    const dive = Math.pow(clamp01((s - 13.05) / 1.35), 1.7);
    if (s > 2.45 && s < 14.6) {
      if (s < 3.45) mix = at(2.45, 3.35);
      const aside = at(3.3, 4.2) * (1 - at(12.9, 13.9));                           // step back to make room for words
      const where = plus(heart, lerp([0, .44], [half[0] * .46, 0], wide), aside);
      const blown = GUSTS.reduce((sum, [a, b]) => sum + at(a, b) / 3, 0);
      const orbs = [[0, 0, 0, 0], [0, 0, 0, 0]];
      SEEDS.forEach(([a, b, c, d], i) => {
        if (s <= a || s >= d) return;
        const come = smooth((s - a) / (b - a)), go = clamp01((s - c) / (d - c));
        const turn = ((i + .75) / 3 - .08) * 2 * Math.PI;                            // where on the head it grew
        const from = plus(where, [Math.cos(turn) * .2, Math.sin(turn) * .2]);
        const close = lerp([0, -.40], [-half[0] * .46, 0], wide);
        const drift = [.010 * Math.sin(time * .5), .012 * Math.sin(time * .37)];
        let xy = plus(lerp(from, close, come), [0, .22 * Math.sin(Math.PI * come)]);
        xy = plus(plus(xy, drift, come), [-1.1 * go * go, .35 * go * go]);
        const size = zoomTo(.055, lerp(.60, .455, wide), come) * (1 + 1.1 * go * go);
        orbs[0] = [...plus(plus(xy, where, -1), heart), size, lerp(turn, 1.6, come) + .05 * Math.sin(time * .3) + go * .5];
        orbs[1] = [smooth(come * 8) * (1 - smooth((go - .35) / .6)), smooth(go * 1.4), 0, 0];
      });
      // bare now: nothing left but the star, so go and look at it
      layers.push({ scene: 'seed', at: where, look: heart, zoom: zoomTo(1, 15, dive), enter: at(2.4, 3.6), star: true, key: [blown, 1, at(13.4, 14.1), 0], orbs, pointer: at(3.6, 4) * (1 - at(12.7, 13.1)) });
    }

    // 4. Marbles: that light was the sun inside the first one
    const enter = at(24, 25.6), out = at(27.3, 28.75);
    const shore = lerp(-.22, -.17, wide), sky = lerp(.60, .42, wide);   // pole star above Trails' mountains
    const rise = .10 * at(25.4, 27.3) + (sky / FAR - .294) * out;
    const flame = [0, shore + .235 - .041 + rise];
    const pole = [lerp(0, -.05, wide), lerp(.24, .13, wide)];
    const lift = lerp(.30, 0, wide) * at(24.6, 26);                  // on phones, clear of the skills list
    const lake = {
      scene: 'lanterns', star: true, key: [1.1 * at(23, 27.5) + .5 * out, rise, at(27.0, 28.5), s > 27 ? 1 : 0],
      at: lerp([0, lift], pole, out), look: lerp([0, .03 * (1 - enter)], flame, out),
      zoom: lerp(lerp(.80, .74, wide), 1, enter) * zoomTo(1, FAR, out), pointer: at(25.3, 26) * (1 - at(27, 27.4)),
    };
    if (s > 13.9 && s < 25.6) {
      const { orbs, hz, R0 } = roll(s, ORBS, [3, 0, 1, 2], [24, 25.6], { half, wide });
      const back = at(13.95, 15.7);
      if (s < 15.7) {                                                                // pull back out of its light
        const r = zoomTo(11, R0, back), sun = lerp(heart, [SUN[0] * R0, SUN[1] * R0], back);
        orbs.splice(0, 2, [sun[0] - SUN[0] * r, sun[1] - SUN[1] * r, r, 3], [0, 0, 0, 0]);
      }
      if (s < 14.6) mix = at(13.95, 14.45);
      if (s > ORBS[3][0]) { layers.push(lake); inside = true; }
      layers.push({ scene: 'marbles', orbs, key: [1, hz, enter, 1], pointer: at(15.7, 16.2) });
      const first = orbs.find(o => o[3] === 3 && o[2] > 0);
      if (first) stars = [{
        at: plus(first, SUN, first[2]), size: lerp(3.4, .95, back) * lerp(.6, 1, at(13.95, 14.4)), angle: .20, tint: [1, .84, .60], on: at(13.95, 14.4) * (1 - at(14.9, 15.6)),
      }];
    }

    // 5. Lanterns, then far enough back that each is only a point of light
    if (s >= 25.6 && s < 29.1) layers.push(lake);
    // 6. Trails: the shutter opens, and the points draw where they have been
    if (s > 28.1) {
      if (s < 29.1) mix = at(28.1, 29.1);
      layers.push({ scene: 'trails', at: [0, 0], star: false, key: [1 - at(28.8, 30.2), 0, 0, 0], enter: at(27.3, 30.2), pointer: at(29, 29.6) });
    }
    // one star all the way: it lifts out of your lantern and becomes the pole
    if (s > 27) {
      const cool = at(27.3, 28.9), sway = [.012 * Math.sin(time * .33), .010 * Math.sin(time * .27)];
      const from = plus(lake.at, plus(plus(flame, sway), lake.look, -1), lake.zoom);
      stars = [{
        at: lerp(from, pole, at(28.2, 29)), size: lerp(.82 * lerp(1, .8, bump(s, 27.3, 28, 28.2, 28.9)), 1.05, at(28.2, 29.4)),
        angle: lerp(.04 * Math.sin(time * .3), .12 + .05 * Math.sin(time * .1), cool), tint: lerp([1, .80, .50], [.92, .96, 1], cool), on: 1,
      }];
    }
    travel += tilt * -3 + 2 * out;
    return { layers, mix, inside, stars, travel };
  },
};

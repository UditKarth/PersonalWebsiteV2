// Version B: into the eclipse, past the marbles, under turning stars that wind up into
// a galaxy, then rain, and up off the water to the horizon.
import corona from '../sections/hero/corona.js';
import trails from '../sections/experience/trails.js';
import spiral from '../sections/education/spiral.js';
import echo from '../sections/skills/echo.js';
import tide from '../sections/contact/tide.js';
import marbles, { roll } from './marbles.js';
import { lerp, zoomTo, bump, span, smooth, clamp01 } from '../engine/journey.js';

// when each marble starts approaching, is close, starts leaving, is gone
const ORBS = [[1.9, 3.1, 4.3, 5.5], [4.5, 5.7, 6.9, 8.1], [7.1, 8.3, 9.5, 99]];

export default {
  id: 'b',
  name: 'Corona to Tide',
  scenes: { corona, marbles, trails, spiral, echo, tide },
  length: 23.1,
  rests: [[0, 0], [1.9, 3.6], [5, 6.3], [7.6, 8.9], [10.2, 11.6], [13.3, 14.7], [17.7, 19.5], [21.1, 23.1]],

  frame(s, { half, wide, pointer, time, intro }) {
    const at = span(s), layers = [];
    let mix = 0, inside = false, dark = 0, fall = 0, ring = null, stars = null, glow = null, trail = 0;

    // 1. Corona: the name sits on the moon, then the moon takes the whole sky
    const moon = [0, lerp(.10, 0, wide)];
    if (s < 1.95) {
      const z = zoomTo(lerp(2.2, 1.62, wide), lerp(16, 9.5, wide), Math.pow(clamp01((s - .15) / 1.55), 1.35));
      layers.push({ scene: 'corona', at: moon, look: [0, 0], zoom: z, enter: intro, star: true, key: [at(.5, 1.5), 0, 0, 0], pointer: 1 - at(.2, 1) });
      dark = at(1.6, 1.9);
    }

    // 2. Marbles. The third holds the real Trails scene.
    // Scrolling turns the sky a little all along, then much faster as it winds up into the galaxy.
    const enter = at(9.4, 11), turn = s * .62 + 6.5 * at(12, 14.3);
    const pole = [lerp(0, -.05, wide), lerp(.24, .13, wide)], heart = [lerp(.01, -.02, wide), .225];
    const rush = 1 + .22 * bump(s, 12.3, 13.2, 13.3, 14.3);                            // lean in while it spins
    const sky = {
      scene: 'trails', at: lerp(lerp([0, 0], pole, at(11, 11.5)), heart, at(12, 13.3)), look: lerp([0, 0], pole, at(11, 11.5)),
      zoom: lerp(.95, 1, enter) * rush, star: s < 12, enter: lerp(.55, 1, at(8.2, 11.4)),
      key: [0, at(12, 13.2), at(12.2, 13.6), turn], pointer: at(10.6, 11.4) * (1 - at(11.7, 12)),
    };
    if (s >= 1.95 && s < 11) {
      fall = 1 - clamp01((s - 1.95) / 1.35);                                         // specks drop in while the first one rolls up
      const { orbs, hz } = roll(s, ORBS, [0, 1, 2], [9.4, 11], { half, wide }, true);
      const third = s > ORBS[2][0];
      if (third) { layers.push(sky); inside = true; }
      layers.push({ scene: 'marbles', orbs, key: [at(1.95, 2.9), hz, enter, 0], pointer: 1 });
    } else if (s >= 11 && s < 13.8) layers.push(sky);

    // 3. The rings tip over, gather into two arms, and are a galaxy. More scrolling lifts us
    // over it; at the end it lies level, like water.
    const galaxy = {
      scene: 'spiral', at: heart, look: heart, zoom: rush, star: s >= 14.4,
      key: [turn, at(13.2, 16.3), at(15.9, 17.7), at(16.7, 17.45)], pointer: at(14.4, 15) * (1 - at(16.3, 16.7)),
    };
    if (s > 12.9 && s < 18.9) {
      if (s < 13.8) mix = at(12.9, 13.8);
      layers.push(galaxy);
    }
    if (s >= 12 && s < 14.4) {                                                       // the pole star becomes the galaxy's heart
      const warm = at(12.4, 14.2);
      stars = [{ at: sky.at, size: lerp(1.05, 1.35, warm), angle: .12 + lerp(.05 * Math.sin(time * .1), .06 * Math.sin(time * .12), warm), tint: lerp([.92, .96, 1], [1, .80, .56], warm), on: 1 }];
    }

    // 4. The star at its heart lets go, falls, and its splash is the next scene
    const home = [0, .055];
    if (s > 16.7 && s < 18.3) {
      const drop = Math.pow(clamp01((s - 16.75) / 1.0), 2.2);
      galaxy.star = false;
      stars = [{ at: lerp(heart, home, drop), size: lerp(1.35, 1.05, drop), angle: .12 + .06 * Math.sin(time * .12), tint: lerp([1, .80, .56], [1, .96, .88], drop), on: s < 17.75 ? 1 : 0 }];
      glow = [.75 * smooth((s - 16.7) / .1) * (1 - drop), .042];
      trail = .55 * smooth(drop * 3) * (1 - smooth((s - 17.65) / .1));
    }
    const tilt = 1.3 * (1 - at(19.9, 22.5));                                          // look up, off the water, to the horizon
    if (s > 17.72 && s < 21.4) {
      const front = Math.pow(clamp01((s - 17.75) / 1.25), 1.3) * 3.4;
      if (s < 18.9) { ring = [...home, front, 1 - at(18.5, 18.9)]; mix = 1; }       // mix: for when the ring has faded out
      layers.push({ scene: 'echo', look: [0, 1.3 - tilt], at: [0, 0], star: true, key: [front, 1 - at(18.3, 19.3), .16 * at(19.8, 21.2), 0], pointer: at(18.7, 19.3) * (1 - at(19.8, 20.3)) });
    }

    // 5. Tide: the light the water was holding is a star over the sea
    if (s > 20.2) {
      if (s < 21.4) mix = at(20.2, 21.35);
      layers.push({ scene: 'tide', look: [0, -tilt], at: [0, 0], star: true, enter: at(19.6, 22.6), pointer: at(22.2, 22.8) });
    }
    return { layers, mix, inside, dark, fall, ring, stars, glow, trail, travel: s * .35 - (1.3 - tilt) * 3 };
  },
};

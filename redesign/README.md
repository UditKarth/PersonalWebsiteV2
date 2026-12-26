# Redesign

Work in progress for the new site. The live site is still the files in the repo
root; nothing here is linked from it, and `.vercelignore` keeps this folder out
of deployments.

    sections/<name>/*.js        candidate visuals for that section; its text and layout go here later
    sections/index.js           page order and candidates (first one = current pick)
    journeys/                  the three full versions being compared (see below)
    engine/journey.js          plays several visuals as one scroll: cameras, joins, the travelling star
    engine/visual.js           mounts a single visual: sizing, scroll, pointer, pausing, fallbacks
    engine/glsl.js             the shared look: star, dust, grain, spectrum, noise
    engine/quality.js          lowers resolution when frames are slow
    preview/                    workbench for the visuals (not the site layout)
    reference/                  the original parallax pen and css-doodle pieces

| Section    | Candidates (first = current pick) |
| ---------- | --------------------------------- |
| hero       | Halo, Corona, Medusa              |
| experience | Limb, Strata, Trails              |
| education  | Spiral, Ridge, Nautilus           |
| projects   | Prism, Seed, Marble               |
| skills     | Bloom, Echo                       |
| contact    | Tide, Beacon, Lanterns            |

Each file has a `story` line saying what it is about. The same four-point star
appears in every one. Once picks are final, reorder `sections/index.js` and
delete the rest.

## The three versions

    journeys/a.js              Halo > Limb > Nautilus > Prism > Tide
    journeys/b.js              Corona > Marbles > Trails > Spiral > Echo > Tide
    journeys/c.js              Tide > Echo > Seed > Marbles > Lanterns > Trails
    journeys/marbles.js        the marbles scene, used by B and C
    journeys/content.js        the words: one place for every version and the quick read
    journeys/read.html, .js, .css   quick read: the whole site as one plain page, with the case studies
    journeys/diagrams.js       one drawing per case study
    journeys/still-*.jpg       its top picture: each version's opening scene, captured once
    journeys/page.js, .css     panels, menu, version switch; the same for all three

Everything is timed in units of scroll. `PACE` in `page.js` is how many screens of real
scrolling one unit takes: lower it to make scrolling stronger. In `a.js`, `b.js` and `c.js`, `at(5.5, 7)` runs
from 0 to 1 while the page goes from unit 5.5 to 7. Text windows are the
`[in, out]` pairs in `page.js`. In the browser console, `goto(6.8, true)` jumps to a moment.

A scene reads its scroll-driven settings from `uKey` (documented in each shader).
They are zero in the gallery, so the single visuals look the same as before.

## Preview

From the repo root (no build step, no dependencies):

    python3 -m http.server 4317 --directory redesign

- http://localhost:4317/journeys/?v=a, ?v=b and ?v=c are the full versions; the switch keeps your section
- http://localhost:4317/preview/ compares every candidate; Pick is remembered in that browser
- http://localhost:4317/preview/?view=picks scrolls through the picks like the page would
- http://localhost:4317/preview/?only=tide shows one full screen; arrow keys step through

## Using a visual

```js
import { mount } from './engine/visual.js';
import hero from './sections/hero/halo.js';

const v = mount(element, hero, { focus: [0.45, 0] });  // subject right, room for text left
v.scroll = -0.5;   // drive the transition yourself: -1 below, 0 centred, 1 above
v.scroll = null;   // back to following the page
```

`element` needs `position: relative` and a size. A shader provides
`vec3 scene(vec2 p, out float dust)`; the uniforms are documented in `engine/glsl.js`.

Opening the reference pieces loads css-doodle from a CDN. Nothing else here uses the network.

## File names

Avoid script names that content blockers match, such as `beacon.js`, `ads.js`,
`analytics.js` or `tracker.js`. One blocked import stops the whole page. That is why
the Beacon scene lives in `sections/contact/lighthouse.js`.

## AWS figures

The pages carry only the AWS figures printed in `resume.pdf`. Keep it that way: this repository is public.

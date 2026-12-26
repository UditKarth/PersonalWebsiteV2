# Personal website

https://uditk.vercel.app. Plain files, no build step: Vercel deploys whatever is on `main`.

    index.html, read.html    the scroll journey, and the quick read (the same work as one plain page)
    site/content.js          the words, shared by both pages
    site/page.js, .css       the journey's panels and menu
    site/journey.js          the choreography: Corona > Marbles > Trails > Spiral > Echo > Tide
    site/read.js, .css       the quick read
    site/diagrams.js         one drawing per case study
    site/still.jpg           its top picture: the opening scene, captured once
    scenes/                  one shader per scene
    engine/journey.js        plays the scenes as one scroll: cameras, joins, the travelling star
    engine/glsl.js           the shared look: star, dust, grain, spectrum, noise
    engine/quality.js        lowers resolution when frames are slow

## Preview

    python3 -m http.server 4317 --bind 127.0.0.1

## Timing

Everything is timed in units of scroll. `PACE` in `page.js` is how many screens of real
scrolling one unit takes: lower it to make scrolling stronger. In `journey.js`, `at(5.5, 7)`
runs from 0 to 1 while the page goes from unit 5.5 to 7. Text windows are the `[in, out]`
pairs in `page.js`. In the browser console, `goto(6.8, true)` jumps to a moment.

A scene reads its scroll-driven settings from `uKey`, documented in each shader.

## Notes

- Avoid script names that content blockers match, such as `beacon.js`, `ads.js`,
  `analytics.js` or `tracker.js`. One blocked import stops the journey.
- The pages carry only the AWS figures printed in `resume.pdf`. Keep it that way: this
  repository is public.
- Two other full versions and a gallery of unused scenes are in the history: see
  `redesign/` at commit `9d861d8`. The site before this one is at `ec2182c`.

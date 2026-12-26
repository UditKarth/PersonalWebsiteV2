// Prism: ribbons of silk light, each splitting into colour where it bends.
// Arrives as folded slivers that unfurl; the ribbons ripple continuously.
export default {
  name: 'Prism',
  story: 'Plain light goes in; folded colour comes out.',
  alt: 'Layered ribbons of white light splitting into orange and blue as they fold across a dark night, under a small star',
  fallback: 'radial-gradient(60% 18% at 60% 62%, #f2c69f 0%, #c76a45 45%, transparent 100%), radial-gradient(50% 14% at 45% 48%, #cfe0ee 0%, #48627c 55%, transparent 100%), #24231d',
  start: 6,
  shader: /* glsl */ `
struct Ribbon { vec2 c; float angle, len, up, down, bend, split, amp; };
// up/down: softness on each side of the fold (a crisp edge against a long falloff)
const Ribbon R[8] = Ribbon[8](
  Ribbon(vec2( .34, -.215),  -.30, .66, .050, .085,  .22,  .200, 1.25),  // the great sweep
  Ribbon(vec2(-.22, -.165),   .20, .42, .070, .060, -.12, -.085,  .55),
  Ribbon(vec2( .05, -.020),   .30, .36, .010, .050,  .20,  .042, 1.15),
  Ribbon(vec2(-.10,  .035),   .42, .27, .034, .008, -.35, -.040, 1.10),
  Ribbon(vec2( .20,  .010),   .24, .34, .007, .030,  .30,  .044,  .95),
  Ribbon(vec2(-.02,  .085),   .50, .30, .006, .026, -.25,  .030,  .70),
  Ribbon(vec2( .02,  .010),   .28, .22, .022, .020,  .00,  .000, -.62),  // shadows between folds
  Ribbon(vec2( .02, -.110),   .10, .52, .030, .040,  .10,  .000, -.30)
);
// this prism splits white into coral, cream and steel blue rather than a full rainbow
vec3 silk(float t) {
  return t < .5 ? mix(vec3(1.18, .27, .11), vec3(1., .86, .70), t * 2.)
                : mix(vec3(1., .86, .70), vec3(.20, .58, 1.10), t * 2. - 1.);
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .18 + mix(-.02, .03, WIDE));
  float air = fbm(q * 1.4 + vec2(-T * .03, T * .02));

  vec3 col = vec3(.125, .120, .104) + vec3(-.012, .0, .012) * q.y;
  col += vec3(.040, .105, .175) * exp(-dot((q - vec2(.02, .13)) / vec2(.62, .27), (q - vec2(.02, .13)) / vec2(.62, .27))) * (.55 + .9 * air);
  col += vec3(.050, .095, .080) * exp(-dot((q - vec2(-.30, -.20)) / vec2(.42, .13), (q - vec2(-.30, -.20)) / vec2(.42, .13))) * (.5 + air);

  vec3 light = vec3(0.), sum = vec3(0.);
  for (int j = 0; j < 7; j++) sum += silk(float(j) / 6.);

  for (int i = 0; i < 8; i++) {
    Ribbon r = R[i];
    float fi = float(i), near = .4 + .6 * fract(fi * .618 + .2);
    vec2 c = r.c - uPointer * .030 * near;
    c.x *= mix(.80, 1.15, WIDE);
    c.y += uScroll * .16 * (near - .5);
    float fold = (1. - ENTER) * (.55 + .15 * fi) * (mod(fi, 2.) < 1. ? 1. : -1.);
    vec2 a = rot(r.angle + .045 * sin(T * .21 + fi * 1.9) + fold * .55 + EXIT * .25 * (near - .5)) * (q - c);
    float len = r.len * mix(.30, 1., ENTER) * mix(1., 1.18, WIDE) * (1. + .35 * EXIT);
    float u = a.x / len;

    // travelling ripple, stronger towards the loose ends
    float wave = .012 * sin(a.x * 9. - T * .55 + fi * 2.3) + .007 * sin(a.x * 17. + T * .38 + fi);
    float s = a.y - r.bend * a.x * a.x - wave * (.35 + min(u * u, 1.4)) * smoothstep(.0, .04, r.up + r.down);
    float pinch = .30 + .70 * exp(-1.6 * u * u);
    float up = r.up * pinch, down = r.down * pinch;
    float amp = r.amp * exp(-1.9 * pow(abs(u), 2.4)) * (.86 + .22 * sin(T * .33 + fi * 1.3));
    float split = r.split * (.55 + .75 * smoothstep(-.5, .9, u)) * (1. + .5 * uPointer.x * .4);

    vec3 g = vec3(0.);
    for (int j = 0; j < 7; j++) {
      float t = float(j) / 6.;
      float y = s - (t - .42) * split;
      g += silk(t) * gs(y, y > 0. ? up : down);
    }
    light += g / sum * amp;
  }
  light = mix(vec3(luma(light)), light, 1.35);
  light = max(light, vec3(-.09));
  col = 1. - (1. - col) * exp(-1.75 * light);

  float l = luma(max(light, 0.));
  dust = .10 + .62 * smoothstep(.05, .6, l);
  vec2 sp = p - vec2(mix(.0, -.04, WIDE), mix(.36, .30, WIDE)) + vec2(0., uScroll * .28) - uPointer * .008;
  vec4 st = star(sp, .82 * mix(.4, 1., ENTER), .10 + .06 * sin(T * .13), vec3(1., .84, .68));
  col = mix(col, vec3(1., .74, .52), .5 * exp(-pow(length(sp) / .030, 1.4)) * (1. - uStarOff));
  return addStar(col, st);
}
`,
};

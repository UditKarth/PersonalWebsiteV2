// Spiral: a galaxy turning in a deep field. Drawn for the education section:
// astrophysics, cosmology surveys, and a lot of small lights adding up.
export default {
  name: 'Spiral',
  story: 'Two hundred billion small lights, all learning to turn together.',
  alt: 'A spiral galaxy with a golden heart and teal and rose arms, turning among small distant galaxies',
  fallback: 'radial-gradient(60% 34% at 50% 30%, #ffd9a0 0%, #b07a74 16%, #3f6f86 42%, #171d38 74%, #090b18 100%)',
  start: 30,
  shader: /* glsl */ `
// key.x: how far the wheel has turned (radians); the deep field slides with it
// key.y: 0 seen low across the disc .. 1 seen from above
// key.z: 1 when the disc lies level, like the water it is about to become
// key.w: 1 when the light at its heart has gone

// far galaxies: a grid of small tilted smudges, nearer ones larger and faster
vec3 field(vec2 p) {
  vec3 c = vec3(0.);
  for (int k = 0; k < 3; k++) {
    float z = float(k) / 2., cell = mix(.075, .27, z);
    vec2 q = p + vec2(uKey.x * mix(.020, .085, z) + T * .0006, 0.) - uPointer * mix(.003, .012, z) + z * 3.7;
    q.y += uScroll * mix(.04, .12, z);
    vec2 id = floor(q / cell), l = q / cell - id - .5;
    vec4 h = hash4(id + 13.1 + 47. * z), g = hash4(id + 71.7 + 29. * z);
    l -= (h.xy - .5) * .5;
    float on = step(h.z, mix(.42, .30, z));
    vec2 e = rot(h.w * 6.28) * l;
    e.y /= mix(.22, .95, g.x);
    float size = mix(.035, .085, g.y * g.y), r = length(e) / size;
    vec3 tint = g.z < .45 ? vec3(1., .70, .44) : g.z < .75 ? vec3(.52, .74, 1.) : vec3(1., .56, .62);
    float arm = .75 + .25 * cos(2. * atan(e.y, e.x) - 3.5 * log(r + .1));
    c += (tint * exp(-r * 1.1) * arm * .55 + vec3(1., .93, .82) * exp(-r * r * 5.) * .55) * on * smoothstep(.5, .3, max(abs(l.x), abs(l.y))) * mix(.55, 1., g.w);
  }
  return c;
}
vec3 scene(vec2 p, out float dust) {
  vec2 heart = vec2(mix(.01, -.02, WIDE), .225);
  vec2 q = p - heart + vec2(0., uScroll * .22) - uPointer * .010;
  float level = uKey.z, S = mix(.86, 1., WIDE);

  // night, with a little colour in it so the galaxy has something to sit in
  float air = fbm(p * 1.25 + vec2(uKey.x * .05 + T * .006, 4.));
  float veil = fbm(rot(.7) * p * 1.7 + vec2(uKey.x * .08, 9.) + air);
  vec3 col = mix(vec3(.020, .026, .062), vec3(.058, .050, .128), smoothstep(.25, .75, air));
  col += vec3(.022, .072, .092) * smoothstep(.25, 1.05, veil) * smoothstep(.55, -.55, p.y);
  col += field(p) * mix(.4, 1., ENTER);

  // the disc, tipped away from us
  float lean = mix(-.36, 0., level) + .015 * sin(T * .07);
  float open = mix(mix(.36, .60, uKey.y), .62, level);
  vec2 d = rot(lean) * q / S;
  float side = d.y;                                              // below: the near edge
  d.y /= open;
  float r = length(d) + 1e-4;
  float grow = mix(.72, 1., ENTER);
  r /= grow; d /= grow;

  // unwind the spiral: in these coordinates every arm is a straight spoke
  float wind = 2.75 * log(r + .035) , turn = uKey.x + T * .022;
  vec2 w = rot(-wind + turn) * d;
  float a = atan(w.y, w.x);
  float swirl = fbm(w * 7.5 + 3.), fine = fbm(w * vec2(21.) + 8.);
  float ripple = (swirl - .42) * 1.5;
  float main = .5 + .5 * cos(2. * a + ripple), spur = .5 + .5 * cos(4. * a + 1.3 + ripple * 1.6);
  float arms = pow(main, 2.2) + .30 * pow(spur, 3.) * smoothstep(.10, .30, r);
  float disc = exp(-r / .200) * smoothstep(.72, .36, r);
  float light = disc * (.20 + 1.55 * arms * (.45 + .95 * fine));

  // old stars gold in the middle, young ones teal in the arms, rose where they form
  vec3 hue = mix(vec3(1., .74, .46), vec3(.80, .66, .78), smoothstep(.05, .19, r));
  hue = mix(hue, vec3(.36, .72, .86), smoothstep(.13, .33, r));
  hue = mix(hue, vec3(.30, .52, .92), smoothstep(.32, .60, r));
  float lit = 1. - uKey.w;                                       // the middle burns low once its star has left
  light *= mix(.62, 1., smoothstep(.02, .16, r)) * mix(mix(.16, 1., smoothstep(.04, .34, r)), 1., lit);
  vec3 g = hue * light * 1.75;
  float nursery = smoothstep(.56, .80, noise(w * 25. + 5.)) * pow(main, 3.) * smoothstep(.09, .16, r) * smoothstep(.60, .30, r);
  g += vec3(1., .30, .42) * nursery * .62 * (disc + .10);

  // dust lanes hug the inside of each arm and darken the near side
  float lane = pow(.5 + .5 * cos(2. * a - 1.05 + ripple * 1.3), 5.) * smoothstep(.035, .10, r) * smoothstep(.58, .26, r);
  float near = mix(.55, 1., smoothstep(.06, -.06, side));
  float murk = sat(lane * (.35 + 1.1 * swirl) * near);
  g *= 1. - murk * vec3(.62, .76, .86);
  col *= 1. - .5 * sat(disc * 1.8 + murk * .4);
  col += g;

  // the stars themselves, thick along the arms; they ride the disc as it turns
  for (int k = 0; k < 2; k++) {
    float cell = k == 0 ? .0125 : .026;
    vec2 v = rot(turn * 1.) * d, id = floor(v / cell);
    vec4 h = hash4(id + 5.7 + float(k) * 61.);
    vec2 o = (v / cell - id - .25 - .5 * h.xy) * cell;
    o.y = (rot(-turn) * o).y * open; o.x = (rot(-turn) * (v - (id + .25 + .5 * h.xy) * cell)).x;   // round on screen
    float size = max((k == 0 ? .0007 : .0012) * (.6 + h.z), PX * .6);
    float on = step(h.w, sat((k == 0 ? .75 : .42) * (arms * .9 + .10) * smoothstep(.70, .25, r)));
    float tw = .75 + .25 * sin(T * (.7 + 2. * h.x) + h.y * 40.);
    vec3 tint = h.z > .86 ? vec3(1., .62, .52) : mix(vec3(1., .90, .74), vec3(.76, .92, 1.), smoothstep(.08, .28, r));
    col += tint * gs(length(o), size) * on * tw * (k == 0 ? .55 : .95) * ENTER;
  }

  // the heart: a round swell of old light standing out of the disc
  float b = length(q * vec2(1., 1.22)) / S;
  col += vec3(1., .72, .42) * (.62 * exp(-b / .026) + .30 * exp(-b / .085)) * mix(.06, 1., lit);
  col += vec3(.95, .50, .42) * exp(-b / .20) * .13 * mix(.2, 1., lit);

  col = addStar(col, star(q, 1.35 * mix(.6, 1., ENTER), .12 + .06 * sin(T * .12), vec3(1., .80, .56)));
  dust = .07;
  return col;
}
`,
};

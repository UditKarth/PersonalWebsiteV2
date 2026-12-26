// Echo: rain on still water. One ring is a small thing; where they cross, patterns start.
export default {
  name: 'Echo',
  story: 'One drop is one lesson. The interesting part is where the rings begin to cross.',
  alt: 'Raindrops sending overlapping silver ripples across dark jade water that holds the reflection of a star',
  fallback: 'radial-gradient(60% 44% at 50% 56%, #b9d8cc 0%, #4f8a80 26%, #17393b 60%, #0a1518 100%)',
  start: 7,
  shader: /* glsl */ `
const int N = 9;
vec2 ground(vec2 q) { float w = 1. / max(1.12 - .80 * q.y, .28); return vec2(q.x * w, q.y * 1.75 * w); }
vec2 screen(vec2 g) { float y = 1.12 * g.y / (1.75 + .80 * g.y); return vec2(g.x * (1.12 - .80 * y), y); }
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .18) - uPointer * .010;
  vec2 g = ground(q);

  // the surface: a slow breath of wind plus every ring still travelling
  float e = .06;
  vec2 wind = vec2(noise(g * 3.1 + vec2(T * .16 + e, 0.)) - noise(g * 3.1 + vec2(T * .16 - e, 0.)),
                   noise(g * 3.1 + vec2(T * .16, e)) - noise(g * 3.1 + vec2(T * .16, -e))) * 1.1;
  vec2 n = wind * .55;
  float crest = 0.;
  vec3 splash = vec3(0.);
  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float period = i == 0 ? 6.5 : 7.5 + 4. * hash(vec2(fi, 1.7));
    float clock = T / period + hash(vec2(fi, 9.2));
    float beat = floor(clock), age = (clock - beat) * period;
    vec2 h = hash4(vec2(fi * 5.3, i == 0 ? 0. : beat)).xy;
    vec2 at = i == 0 ? vec2(0., .02) : (h * 2. - 1.) * vec2(mix(.62, 1.0, WIDE), .85);
    // rain begins as you arrive, thickens as you leave
    float on = i == 0 ? 1. : step(fi / float(N), .25 + .75 * ENTER);
    float amp = (i == 0 ? 1.25 : .55 + .5 * h.x) * on * (1. + .6 * EXIT);

    vec2 d = g - at;
    float r = length(d) + 1e-4;
    float front = age * .185;
    float width = .045 + .055 * age;
    float env = exp(-pow((r - front * .82) / width, 2.)) * exp(-age * .36) * smoothstep(0., .15, age);
    float ph = (r - front) * mix(105., 58., sat(age / 5.));
    n += d / r * cos(ph) * env * amp;
    crest += sin(ph) * env * amp;

    // the drop itself: a thread of light, then a flash
    vec2 sc = screen(at), dq = q - sc;
    float fall = period - age;
    float thread = gs(dq.x, max(.0011, PX * .7)) * smoothstep(.0, .02, dq.y) * smoothstep(.26, .02, dq.y - fall * 1.6) * smoothstep(.16, .0, fall);
    float flash = exp(-age * 5.5);
    splash += vec3(.86, 1., .95) * (thread * .55 + flash * (gs(length(dq * vec2(1., 1.7)), .012) + .22 * exp(-length(dq) / .035))) * on;
  }

  // key.x: front of the great ring that opens this scene, key.y: its strength
  if (uKey.y > 0.) {
    vec2 d = g - ground(vec2(0., .055));
    float r = length(d) + 1e-4;
    n += d / r * cos((r - uKey.x) * 46.) * exp(-pow((r - uKey.x * .86) / .16, 2.)) * uKey.y * 1.5;
  }

  // what the water reflects: jade dusk, a pale opening in the cloud, one star
  vec2 m = q + n * vec2(.055, .080);
  float open = fbm(m * 1.9 + vec2(T * .02, 2.));
  float up = q.y / HALF.y;
  float sky = .20 + .30 * open + .20 * up + dot(n, vec2(.25, .85)) * .34;
  sky += .46 * exp(-pow(length((m - vec2(0., .06)) / vec2(.46, .30)), 1.6)) * mix(.4, 1., ENTER);
  vec3 col = mix(vec3(.022, .052, .064), vec3(.050, .165, .165), smoothstep(.05, .34, sky));
  col = mix(col, vec3(.200, .430, .395), smoothstep(.30, .58, sky));
  col = mix(col, vec3(.560, .760, .690), smoothstep(.54, .84, sky));
  col = mix(col, vec3(1., .930, .820), smoothstep(.78, 1.16, sky));
  col += vec3(.30, .105, .060) * smoothstep(.10, .75, sky) * smoothstep(-.1, 1., up) * open;   // last of the sunset, far side

  // the star's reflection breaks into colour along each ring
  vec3 glint = vec3(0.), sum = vec3(0.);
  vec2 home = vec2(0., .055);
  for (int i = 0; i < 6; i++) {
    float t = float(i) / 5.; vec3 w = spec(t);
    vec2 o = q + n * (.105 + .050 * t) - home;
    float l = length(o * vec2(1., .62));
    glint += w * (gs(l, .020) + .30 * exp(-l / .040) + .10 * exp(-l / .13)); sum += w;
  }
  col += glint / sum * vec3(1., .93, .80) * 1.25 * mix(.3, 1., ENTER);
  col += vec3(.80, 1., .92) * pow(sat(crest), 3.) * .20;
  col += splash;
  col *= 1. - .30 * smoothstep(.6, 1.15, length(q / HALF));

  // key.z: the same water under a yellower sky
  col = mix(col, (vec3(luma(col)) * .55 + col * .45) * vec3(1.30, 1.02, .56), uKey.z);

  dust = .018;
  vec2 calm = q + n * .016 - home;
  return addStar(col, star(calm, 1.05 * mix(.5, 1., ENTER), .10 + .05 * sin(T * .1), vec3(1., .96, .88)) * (.80 - .35 * sat(length(n))));
}
`,
};

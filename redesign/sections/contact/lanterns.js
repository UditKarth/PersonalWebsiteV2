// Lanterns: messages set alight and let go over a lake.
export default {
  name: 'Lanterns',
  story: 'Write it down, light it, and let it go up with all the others.',
  alt: 'Glowing paper lanterns rising over a still lake at violet dusk, their light doubled in the water',
  fallback: 'radial-gradient(60% 34% at 50% 58%, #f0a25a 0%, #8a4a5e 34%, #2c2750 68%, #10111f 100%)',
  start: 25,
  shader: /* glsl */ `
// one paper lantern, unit half-height, lit from below
vec3 lantern(vec2 l, float soft, out float a) {
  float w = .66 + .20 * l.y - .10 * l.y * l.y;
  vec2 e = vec2(abs(l.x) - w + .22, abs(l.y) - 1. + .22);
  float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .22;
  a = smoothstep(soft, -soft, d);
  float flame = exp(-length((l - vec2(0., -.72)) * vec2(1., .62)) / .55);
  vec3 c = mix(vec3(.80, .20, .070), vec3(1., .52, .17), sat(flame * 1.7));
  c = mix(c, vec3(1., .90, .62), smoothstep(.45, 1., flame));
  c *= .72 + .42 * flame;
  c *= 1. - .20 * smoothstep(.35, .95, abs(l.x) / w);              // paper turns away at the sides
  c *= 1. - .10 * smoothstep(.80, 1., cos(l.x / w * 7.));          // ribs
  return c;
}
// key.z: 1 when dusk has become the night of Trails, key.w: 1 when the journey draws your star
vec3 sky(vec2 s, float up, float blur) {
  float night = uKey.z, h = up / (PX * min(uRes.x, uRes.y));      // h: height as it looks on screen
  float air = fbm(vec2(s.x * 1.4 + T * .02, up * 3.4));
  vec3 c = mix(vec3(.225, .135, .270), vec3(.050, .052, .120), smoothstep(.0, .62, up));
  c = mix(c, vec3(.026, .030, .070), smoothstep(.5, 1.3, up));
  c += vec3(.62, .270, .180) * exp(-up / .085) * (.45 + .65 * air);
  c += vec3(.24, .110, .200) * exp(-up / .24) * air;
  if (night > 0.) {
    vec3 n = mix(vec3(.105, .165, .300), vec3(.036, .046, .098), smoothstep(-.05, .75, h));
    n += vec3(.10, .16, .33) * exp(-length(vec2(s.x / (PX * min(uRes.x, uRes.y)), h - .42)) / .34) * .85;
    n += vec3(.62, .30, .20) * exp(-max(h, 0.) / .095) * .65;
    c = mix(c, n, night);
  }
  // hills along the far shore
  for (int i = 0; i < 2; i++) {
    float z = float(i);
    float top = mix(.070, .030, z) + mix(.105, .070, z) * (fbm(vec2(s.x * mix(2.1, 3.4, z) + 5. + z * 8., z)) - .30);
    c = mix(c, mix(mix(vec3(.150, .092, .170), vec3(.052, .040, .086), z), mix(vec3(.140, .150, .225), vec3(.045, .052, .085), z), night) + vec3(.30, .12, .06) * exp(-up / .022) * .5,
            smoothstep(-.0015 - blur * .01, .0015 + blur * .01, top - up));
  }
  // five depths of lanterns, all climbing
  for (int k = 0; k < 5; k++) {
    float z = float(k) / 4.;
    float cell = mix(.058, .300, z * z * .7 + z * .3);
    float wind = .010 * sin(T * .21 + z * 4.) - uPointer.x * mix(.002, .026, z);
    float climb = T * mix(.0045, .0190, z) + (EXIT + uKey.x) * mix(.05, .45, z) - (1. - ENTER) * mix(.02, .30, z);
    vec2 v = vec2(s.x + wind + z * .37, up - climb);
    v.y += hash(vec2(floor(v.x / cell), 7.3 + z)) * cell;           // stagger the columns
    vec2 id = floor(v / cell);
    vec4 h = hash4(id + 31.7 * float(k) + 4.);
    vec2 j = (h.xy - .5) * .46 + vec2(.05 * sin(T * .4 + h.z * 40.), 0.);
    vec2 l = v / cell - id - .5 - j;
    float size = mix(.095, .168, h.z);
    float height = (id.y + .5 + j.y) * cell + climb;               // how far this one has risen
    float on = step(h.w, mix(.44, .30, z)) * smoothstep(.02, .12, height) * smoothstep(1.55, .8, height) * smoothstep(.0, .5, ENTER);
    if (on > 0.) {
      vec2 u = rot(.13 * sin(T * .5 + h.x * 30.)) * (l / size);
      float a;
      vec3 body = lantern(u, .10 + blur + PX / (cell * size) + .30 * smoothstep(.9, 1., z), a);
      float edge = smoothstep(.235, .02, length(l));
      float flick = .90 + .10 * sin(T * (2.1 + h.y * 2.) + h.x * 50.);
      float dim = mix(.55, 1., z);
      c += vec3(1., .42, .15) * exp(-length(u * vec2(1., .85)) / 1.15) * .46 * on * edge * flick * dim;
      c = mix(c, body * flick * mix(.85, 1.05, z), a * on * dim);
    }
  }
  // yours, just released
  vec2 at = vec2(.0 + .012 * sin(T * .33), mix(.02, .235, ENTER) + .010 * sin(T * .27) + .30 * EXIT + uKey.y);   // key.x: scroll lifts them all, key.y: and yours
  vec2 u = rot(.06 * sin(T * .42)) * (vec2(s.x, up) - at - vec2(uPointer.x * .020, 0.)) / .058;
  float a;
  vec3 body = lantern(u, .05 + blur * .7, a);
  c += vec3(1., .46, .18) * (exp(-length(u) / 1.7) * .52 + exp(-length(u) / 5.5) * .20) * mix(.4, 1., ENTER) * (1. - night);
  c = mix(c, body * 1.12, a * (1. - smoothstep(.45, 1., night)));
  vec4 st = star((vec2(s.x, up) - at - vec2(uPointer.x * .020, -.041)), .82, .04 * sin(T * .3), vec3(1., .80, .50));
  return addStar(c, st * (1. - blur * .6) * (blur > 0. ? 1. - night : 1. - uKey.w));
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p - uPointer * vec2(0., .006);
  float shore = mix(-.22, -.17, WIDE) - uScroll * .13;
  float up = q.y - shore;
  if (up > 0.) { dust = .03 + .07 * smoothstep(.1, .7, up); return sky(q, up, 0.); }

  float dep = -up;
  vec3 sw = swell(q.x * .7, dep * .8);
  vec2 m = vec2(q.x + sw.x * sw.z * .16, dep * 1.04 + abs(sw.y) * sw.z * .42);
  // smear the reflection downwards, the way light does on slow water
  vec3 col = sky(m, m.y, .30 + dep) * .62 + sky(m + vec2(0., .018 + dep * .05), m.y + .018 + dep * .05, .6 + dep) * .38;
  col *= mix(.86, .42, sat(dep / .42)) * (.92 + .36 * sw.y);
  col = mix(col, vec3(.040, .036, .078), .16 + .20 * sat(dep / .5));
  col += vec3(1., .54, .32) * exp(-dep / .004) * .16;
  dust = .012;
  return col;
}
`,
};

// Seed: a dandelion clock against the last sun. Every project is one of these, let go.
export default {
  name: 'Seed',
  story: 'Hold an idea up to the light, breathe out, and see where it lands.',
  alt: 'A backlit dandelion seed head glowing in golden dusk light, seeds drifting away on the wind',
  fallback: 'radial-gradient(34% 40% at 50% 46%, #fff0c8 0%, #dca860 30%, #7a5a34 62%, #211d18 100%)',
  start: 14,
  shader: /* glsl */ `
// a parachute of fine hairs opening along +x from the origin
float tuft(vec2 v, float s, float seed) {
  v /= s;
  float l = length(v), a = atan(v.y, v.x);
  float fan = smoothstep(1.42, 1.05, abs(a));
  float hair = pow(.5 + .5 * cos(a * 17. + seed), 5.);
  float I = fan * hair * smoothstep(1.05, .70, l) * smoothstep(.02, .20, l) * .85;
  I += fan * .15 * smoothstep(1.05, .1, l);
  return I + fan * gs(l - .92, .09) * (.10 + .32 * hair);
}
// key.x: how much of the head has blown away, key.y: 1 when scroll drives the wind
// uOrb[0]: the seed that comes to you (x, y, size, turn), uOrb[1].x: its strength, .y: blur
uniform vec4 uOrb[2];
float order(float turn) { return fract(turn + .08); }            // the wind works round from the right

// the same parachute seen face on: a wheel of fine barbed hairs
float plume(vec2 v, float s, float blur, vec2 sun) {
  float l = length(v) / s;
  if (l > 1.25) return 0.;
  float a = atan(v.y, v.x) / (2. * PI), I = 0.;
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 74. : 173.;
    float bend = .006 * sin(a * 6.2832 * 3. + T * .5) * l * l + .003 * sin(T * .9 + l * 5.);
    float u = (a + bend) * n + float(k) * .4, id = mod(floor(u), n);
    float h = hash(vec2(id, 3. + float(k) * 9.));
    float off = abs(fract(u) - .5 - (h - .5) * .5) * 6.2832 / n * l * s;
    float w = max(.0013 + blur * .012, PX * .8) * mix(1.25, .75, l);
    float reach = .84 + .20 * h;
    float hair = gs(off, w) * smoothstep(reach + .02 + blur * .2, reach - .05 - blur * .2, l);
    I += hair * (k == 0 ? .95 : .42 * smoothstep(.45, .75, l)) * mix(.16, 1., smoothstep(.30, .85, l)) / (1. + blur * 5.);
  }
  I += .26 * gs(l - .92, .11) + .07 * smoothstep(1.05, .4, l);
  return I * (.95 + .75 * dot(v / (length(v) + 1e-4), sun));
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .20) - uPointer * .014;
  vec2 heart = vec2(mix(0., -.06, WIDE), mix(.10, .055, WIDE));
  float sway = .018 * sin(T * .45) + .008 * sin(T * 1.1) + uPointer.x * .012 + .05 * EXIT;
  heart.x += sway;
  vec2 v = q - heart;
  float r = length(v);

  // dusk: a low sun directly behind the flower
  float air = fbm(q * vec2(1.3, 2.2) + vec2(-T * .03, 0.));
  float up = q.y - heart.y;
  vec3 col = mix(vec3(.190, .150, .078), vec3(.058, .070, .072), smoothstep(-.1, .70, up));
  col += vec3(.62, .400, .135) * exp(-r / .38) * (.55 + .75 * air) * mix(.35, 1., ENTER);
  col += vec3(.46, .255, .085) * exp(-pow((up + .16) / .19, 2.)) * (.35 + .7 * air);
  col += vec3(1., .74, .36) * exp(-r / .120) * .66 * ENTER;
  // out-of-focus lights in the field behind
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec4 h = hash4(vec2(fi, 8.1));
    vec2 b = q + uPointer * .010 - vec2((h.x * 2. - 1.) * HALF.x, -.42 + .34 * h.y) - vec2(.02 * sin(T * .2 + fi), 0.);
    float R = .022 + .042 * h.z;
    col += mix(vec3(1., .60, .24), vec3(.80, .78, .38), h.w) * smoothstep(R, R * .82, length(b)) * (.030 + .055 * h.w) * (1. + .4 * smoothstep(R * .6, R, length(b)));
  }

  // a meadow out of focus, with a few nearer blades catching the light
  for (int i = 0; i < 3; i++) {
    float z = float(i) / 2.;
    float x = q.x + uPointer.x * .02 * z;
    float top = -HALF.y + mix(.225, .045, z) + .075 * (noise(vec2(x * mix(1.7, 2.6, z) + z * 9., 4.)) - .3) - uScroll * .12 * z;
    float fuzz = noise(vec2(x * mix(60., 110., z) + (q.y - top) * 22., z * 5.)) * mix(.012, .030, z);
    vec3 g = mix(vec3(.420, .300, .095), vec3(.050, .056, .030), pow(z, .7));
    g += vec3(.62, .40, .13) * exp(-max(top - q.y, 0.) / .035) * exp(-abs(q.x - heart.x) / .45) * (1. - z * .6);
    col = mix(col, g, smoothstep(-.020 - .012 * z, .024, top + fuzz - q.y) * .94);
  }
  for (int i = 0; i < 16; i++) {
    vec4 h = hash4(vec2(float(i), 12.9));
    float x0 = (h.x * 2. - 1.) * HALF.x * 1.05, tall = .10 + .17 * h.y, y = q.y + HALF.y;
    float t = max(y, 0.) / tall;                                  // straight below the frame, for when it pans up
    if (t < 1.) {
      float bend = (h.z - .4) * .16 * t * t + .012 * sin(T * .7 + h.w * 20.) * t * t;
      float w = mix(.0034, .0006, t) * (.7 + h.w);
      col = mix(col, mix(vec3(.055, .055, .028), vec3(.95, .66, .26), t * t * .55), smoothstep(w + PX * 1.5, w - PX, abs(q.x - x0 - bend)) * .85);
    }
  }
  float down = heart.y - q.y;
  if (down > 0.) {
    float sx = q.x - heart.x + down * down * (.10 + sway * 1.5);
    float w = .0032 + .0016 * down;
    float stem = smoothstep(w + PX, w - PX, abs(sx));
    col = mix(col, vec3(.150, .115, .055) + vec3(.75, .48, .20) * smoothstep(-w, w, sx) * exp(-down / .3), stem * .95 * (1. - uKey.z));
  }

  // the head: three shells of seeds, back to front
  float grow = mix(.42, 1., ENTER) * mix(1.04, 1., WIDE);
  float a = atan(v.y, v.x) / (2. * PI);
  vec3 light = vec3(0.);
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float n = 27. - fk * 6., r0 = (.212 - .050 * fk) * grow;
    float u = a * n + fk * .37 + .10 * sin(T * .3 + fk);
    float base = floor(u + .5);
    for (int j = -1; j <= 1; j++) {
      float id = base + float(j);
      float h = hash(vec2(mod(id, n), fk * 7.7 + 1.));
      float gone = step(h, -.04 + EXIT * 1.25 + .10);           // a few are already missing
      if (uKey.y > 0.) gone = max(gone, step(order((id - fk * .37) / n) + (h - .5) * .07, uKey.x * 1.08 - .04));
      float t = (id - fk * .37 - .10 * sin(T * .3 + fk) + (h - .5) * .55) / n * 2. * PI;
      vec2 d = vec2(cos(t), sin(t));
      vec2 l = vec2(dot(v, d), d.x * v.y - d.y * v.x);
      float len = r0 * (.84 + .26 * hash(vec2(mod(id, n), fk * 3.1 + 40.)));
      float hair = gs(l.y, max(.00075, PX * .6)) * smoothstep(.015, .04, l.x) * smoothstep(len + .003, len - .003, l.x);
      float I = hair * .42 + tuft(l - vec2(len, 0.), .062 * grow, h * 6.) * (1. - .22 * fk);
      float tw = .85 + .25 * sin(T * .8 + h * 40.);
      light += mix(vec3(1., .82, .55), vec3(1., .96, .86), smoothstep(.10, .26, r)) * I * (1. - gone) * tw;
    }
  }
  col = 1. - (1. - min(col, 1.)) * exp(-.92 * light);
  float knob = smoothstep(.027, .019, r + .004 * noise(v * 260.));
  col = mix(col, vec3(.30, .165, .070) + .3 * noise(v * 340.), knob * .85 * (1. - uKey.z));                    // key.z: only light left

  // the ones just let go, each leaving from its own place on the head
  if (uKey.y > 0.) for (int i = 0; i < 30; i++) {
    float fi = float(i), o = (fi + .5) / 30., th = (o - .08) * 6.2832;
    float t = (uKey.x * 1.08 - .04 - o) * 6.;
    if (t <= 0. || t > 1.7) continue;
    vec4 h = hash4(vec2(fi, 21.7));
    vec2 at = heart + vec2(cos(th), sin(th)) * .20 * grow + vec2(.62 * t + .30 * t * t, (.26 + .30 * (h.x - .4)) * t + .012 * sin(T * .8 + fi));
    float s = .056 * (.75 + .6 * h.y) * (1. + .55 * t);
    vec2 w = q - at;
    if (dot(w, w) > s * s * 9.) continue;
    vec2 d = rot(mix(atan(sin(th), cos(th)), .9 + .5 * h.z, sat(t * 1.6)) + .12 * sin(T * .7 + fi * 1.7)) * w;
    float on = smoothstep(0., .06, t) * smoothstep(1.7, 1.1, t);
    float hair = gs(d.y, max(.0008, PX * .6)) * smoothstep(-s * 2.2, -s * 2., d.x) * smoothstep(0., -.002, d.x);
    float body = smoothstep(1., .5, length((d + vec2(s * 2.2, 0.)) / vec2(.0075, .0026)));
    col += vec3(1., .93, .80) * (tuft(d, s, fi) * .66 + hair * .42) * on;
    col = mix(col, vec3(.40, .22, .10), body * on);
  }

  // seeds already on the wind
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    vec4 h = hash4(vec2(fi, 3.3));
    float life = fract(T * (.016 + .012 * h.x) + h.y);
    float near = .55 + .9 * h.z;
    vec2 at = heart + vec2(.13 + life * (HALF.x + .25) * near, .03 + .30 * (h.w - .35) + life * .34 * (h.x + .15));
    at += vec2(0., .022 * sin(T * .6 + fi * 2.)) + uPointer * .020 * near;
    float on = max(step(fi, 4.5), EXIT) * smoothstep(0., .10, life) * smoothstep(1., .75, life) * ENTER;
    vec2 d = rot(1.15 + .35 * sin(T * .5 + fi * 1.7)) * (q - at);
    float s = .040 * near;
    if (on > .0 && dot(d, d) < s * s * 9.) {
      float blur = gs(d.y, max(.0007, PX * .6)) * smoothstep(-s * 1.7, -s * 1.5, d.x) * smoothstep(0., -.002, d.x);
      float seed = smoothstep(1., .5, length((d + vec2(s * 1.75, 0.)) / vec2(.0065, .0022)));
      col += vec3(1., .93, .80) * (tuft(d, s, fi) * .62 + blur * .40) * on;
      col = mix(col, vec3(.40, .22, .10), seed * on);
    }
  }

  dust = .05 + .26 * exp(-r / .30) * ENTER;
  col = addStar(col, star(v, 1.0 * mix(.5, 1., ENTER), .24 + .06 * sin(T * .11), vec3(1., .82, .56)) * .95);

  float near = uOrb[1].x;
  if (near > 0.) {
    vec2 w = p - uOrb[0].xy;
    float s = uOrb[0].z, face = smoothstep(.09, .20, s);
    vec2 d = rot(uOrb[0].w) * w;
    col *= 1. - .12 * near * face * smoothstep(1.15, .75, length(w) / s);
    float side = tuft(d, s, 2.) * .8 + .5 * gs(d.y, max(.0009, PX * .6)) * smoothstep(-s * 2.2, -s * 2., d.x) * smoothstep(0., -.002, d.x);
    float I = mix(side, plume(d, s, uOrb[1].y, rot(uOrb[0].w) * normalize(heart - uOrb[0].xy)), face);
    col = 1. - (1. - min(col, 1.)) * exp(-vec3(1., .84, .58) * I * near * 1.45);
    dust *= 1. - near * face * smoothstep(1.1, .8, length(w) / s);
  }
  return col;
}
`,
};

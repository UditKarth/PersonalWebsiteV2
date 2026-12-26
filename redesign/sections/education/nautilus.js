// Nautilus: a shell that only grows by building the next, larger room.
export default {
  name: 'Nautilus',
  story: 'Each chamber is built from the one before it, a little larger, until there is room for the sea.',
  alt: 'A pearlescent nautilus shell in cross-section, its glowing chambers spiralling outward from a star',
  fallback: 'radial-gradient(38% 42% at 50% 50%, #fbe9dc 0%, #dba9a4 34%, #5b6f86 62%, #14161f 100%)',
  start: 9,
  shader: /* glsl */ `
// Along the shell every room is a scaled copy of the last, so in (log r, angle)
// space the whole shell is one slanted strip. Unrolling just straightens the strip:
// key.x: 0 coiled .. 1 a straight horn, key.y: turn, key.z: log scale, key.w: closing
vec3 unrolled(vec2 v, float G) {                               // phi, f, distance outside in f
  float k = 1. - uKey.x, a = log(G), b = 6.2832 * k, c = a * k, d = -mix(.52, .06, uKey.w) * uKey.x;
  float Lr = log((length(v) + 1e-5) / .186) - uKey.z, th = atan(v.y, v.x), det = a * d - c * b;
  vec3 best = vec3(-9., 9., 9.);
  for (int i = -5; i < 2; i++) {
    float tk = th + 6.2832 * float(i);
    float phi = (Lr * d - c * tk) / det, f = (a * tk - b * Lr) / det;
    float o = max(-f, f - 1.);
    if (phi < .12 && o < best.z) best = vec3(phi, f, o);
  }
  return best;
}
vec3 pearl(float x) { return vec3(.80, .70, .72) + vec3(.20, .17, .20) * cos(6.2832 * (x + vec3(.02, .30, .62))); }
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .20) - uPointer * .012;
  float air = fbm(q * 1.6 + vec2(T * .02, -T * .03));
  vec3 col = vec3(.052, .058, .082) + vec3(.035, .105, .135) * gs(length(q - vec2(-.25, .15)), .70) * (.4 + air);
  col += vec3(.150, .062, .055) * gs(length(q - vec2(.30, -.22)), .50) * (.4 + air);

  // log-polar: one step of s is one full turn of the shell
  const float G = 3.05;
  vec2 v = q - vec2(-.110, .045);
  v *= exp(-2.4 * EXIT * EXIT);                                // leave by falling into the spiral
  v = rot(.35 + .07 * sin(T * .16) + uPointer.x * .05 - (1. - ENTER) * 1.3 + EXIT * 1.6 + uKey.y) * v;
  float r = length(v) + 1e-5;
  float th = atan(v.y, v.x) / (2. * PI);
  float s = log(r / .186) / log(G) - th;
  float turn = floor(s), f = s - turn;                         // f: 0 inner wall .. 1 outer wall
  float phi = turn + th;                                       // distance along the spiral, in turns
  float beyond = f;                                            // how far outside the outermost wall
  bool open = uKey.x > 0.;
  float whole = 1.;
  if (open) {
    vec3 h = unrolled(v, G);
    phi = h.x; f = clamp(h.y, 0., 1.); beyond = max(h.z, 0.);
    float soft = .004 + 2. * PX / r;
    whole = smoothstep(soft, -soft, h.z);
  }
  float end = mix(-2.2, .02, ENTER);                           // the shell grows as you arrive
  float lip = end - .055 * sin(f * PI) - .02;
  float age = lip - phi;
  float in_ = smoothstep(-.002, .022, age) * whole;                    // a thin, translucent lip

  // walls and rooms
  const float M = 15.;
  float room = (phi - end) * M - 1.35 * sin(f * 2.6);          // septa curve back towards the past
  float rooms = smoothstep(.34, .37, end - phi);               // the last room is the open one
  float cf = fract(room), id = floor(room);
  float fw = 1.6 * PX / r;
  float septum = exp(-min(cf, 1. - cf) / (.045 + fw * M * .16)) * rooms;
  float shimmer = T * .035 + uPointer.x * .10 + uPointer.y * .08;

  float tube = sin(PI * pow(f, .82));                          // round, lit towards the outer wall
  float lum = mix(.30 + .58 * tube, (.26 + .74 * smoothstep(.0, 1., cf)) * (.45 + .65 * tube), rooms);
  lum *= .84 + .22 * sin(id * 2.4 + T * .5) * rooms;           // rooms light up in turn
  vec3 nacre = pearl(phi * 1.35 + f * .42 + cf * .16 * rooms + shimmer);
  vec3 shell = nacre * lum * mix(vec3(1.), vec3(.80, .62, .60), (1. - lum) * .7);
  // growth lines across the open chamber
  shell *= 1. - .10 * (1. - rooms) * smoothstep(.4, .8, noise(vec2((phi - end) * 95. + f * 5., 2.)));
  shell += pearl(phi * 1.9 + shimmer + .3) * septum * .62;

  vec3 wall = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 6; i++) {
    float t = float(i) / 5.; vec3 w = spec(t);
    float o = 1. - f - .012 - (.45 - t) * .055;                // dispersion at the outer wall
    wall += w * (o > 0. ? exp(-o / .050) : gs(o, .030)); sum += w;
  }
  shell += wall / sum * .62 + vec3(1., .92, .84) * exp(-f / .018) * .34;
  col = mix(col, shell, in_);

  // light leaking off the shell into the water
  float was = open ? phi : phi - 1.;
  float prev = smoothstep(-.02, .02, end - was);
  col += (pearl(phi + shimmer) * .5 + vec3(.12, .06, .02)) * (1. - in_) * prev * exp(-beyond / .085) * .85 * smoothstep(-.02, .10, end - was);
  col += vec3(1., .90, .78) * gs(age, .010) * .50 * smoothstep(0., .1, f) * smoothstep(1., .9, f) * whole;

  // the first room, too small to see into
  float heart = exp(-r / .020);
  col = mix(col, vec3(1., .93, .85), sat(heart * 1.1));
  dust = .05 + .20 * (1. - in_) * prev * exp(-beyond / .25);
  vec2 sp = q - vec2(-.110, .045);
  return addStar(col, star(sp, .72 * mix(.5, 1., ENTER) * (1. + EXIT), .30 + .08 * sin(T * .1), vec3(1., .93, .86)));
}
`,
};

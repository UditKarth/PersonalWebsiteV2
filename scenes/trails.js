// Trails: one long exposure. Points of light become years.
export default {
  name: 'Trails',
  story: 'Leave the shutter open long enough and every small light draws the path it took.',
  alt: 'Star trails wheeling in circles around a bright pole star, above dark mountains with one warm cabin light',
  fallback: 'radial-gradient(circle at 50% 38%, #2f4a80 0%, #1b2748 35%, #12162a 65%), #0c0e18',
  start: 40,
  shader: /* glsl */ `
float ridge(float x, float f, float s) {
  float a = 1. - abs(2. * noise(vec2(x * f + s, s)) - 1.);
  float b = 1. - abs(2. * noise(vec2(x * f * 2.3 + s, s + 4.)) - 1.);
  return a * .62 + b * .26 + noise(vec2(x * f * 7., s)) * .12;
}
// key.x: 1 while the lights are still lanterns, warm and just let go
// key.y: 1 when we have looked up and the mountains are gone
// key.z: 0 rings round a pole .. 1 a tipped disc with its light gathered into two arms (Spiral's)
// key.w: extra turn, in radians
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .24) - uPointer * .006;
  vec2 pole = vec2(mix(.0, -.05, WIDE), mix(.24, .13, WIDE));
  vec2 v = q - pole;
  float disc = uKey.z, S = mix(.86, 1., WIDE), open = mix(1., .39, disc);
  vec2 d2 = rot(-.36 * disc) * v / mix(1., S, disc);
  d2.y /= open;
  float r = length(d2);
  float thin = length(vec2(d2.x, d2.y / open)) / max(r, 1e-4);   // rings are packed tighter where the disc tips
  float ang = (atan(d2.y, d2.x) + T * .012 - uKey.w) / (2. * PI);

  float ground = mix(-.36, -.29, WIDE) - .85 * uKey.y;
  float h = q.y - ground;
  float cloud = fbm(q * 1.5 + vec2(T * .012, 3.));
  vec3 col = mix(vec3(.105, .165, .300), vec3(.036, .046, .098), smoothstep(-.05, .75, h));
  col += vec3(.10, .16, .33) * exp(-r / .34) * (.5 + .8 * cloud);
  col += vec3(.62, .30, .20) * exp(-max(h, 0.) / .095) * (.45 + .5 * cloud);
  col += vec3(.16, .34, .34) * exp(-pow((h - .17) / .11, 2.)) * .45 * cloud;

  // Each thin ring of sky holds a few stars; each star has drawn an arc.
  float shutter = mix(.015, 1., ENTER * ENTER) * (1. + .5 * EXIT + 1.6 * disc);
  vec3 light = vec3(0.);
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float cell = .0056 + .0043 * fk;
    float id = floor(r / cell);
    vec4 a = hash4(vec2(id, 11.3 + fk * 37.));
    float n = 2. + floor(a.x * 3.);
    float u = ang * n + a.y;
    float sector = mod(floor(u), n), f = fract(u);
    vec4 b = hash4(vec2(id * 3.1 + sector * 17.7, 5.1 + fk * 9.));
    float len = min((.22 + .55 * b.x) * shutter, .97);
    float tip = PX / max(r, .01) * n * .3 + .004;
    float on = smoothstep(0., tip, f) * smoothstep(len + tip, len, f);
    float tail = mix(.18, 1., pow(sat(f / len), 1.4));       // brightest where the star is now
    float w = max(.00062 + .00055 * b.y, PX * .55 * thin);
    float line = gs(r - (id + .3 + .4 * a.z) * cell, w);
    float mag = step(b.z, .66 - .10 * fk) * (.16 + .95 * b.w * b.w * b.w);
    vec3 tint = b.y < .30 ? vec3(1., .74, .46) : b.y < .62 ? vec3(1., .95, .88) : vec3(.58, .76, 1.);
    tint = mix(tint, vec3(1., .56, .22), uKey.x * .85);
    light += tint * line * on * tail * mag;
  }
  light *= smoothstep(-.02, .22, h);
  if (disc > 0.) {                                             // sweep the light into the galaxy's arms
    vec2 w = rot(uKey.w + T * .022 - 2.75 * log(r + .035)) * d2;
    float arms = pow(.5 + .5 * cos(2. * atan(w.y, w.x)), 1.6), gather = smoothstep(.15, 1., disc);
    vec3 hue = mix(vec3(1.25, .92, .58), vec3(.55, .95, 1.15), smoothstep(.06, .30, r));
    light *= mix(vec3(1.), hue * (.12 + 2.6 * arms) * smoothstep(.75, .30, r), gather);
    col += hue * arms * exp(-r / .19) * .55 * gather;
    col += vec3(1., .72, .42) * exp(-r / .05) * .5 * gather;
  }
  col += light * (1.15 + 1.4 * uKey.x);
  dust = .025;

  col = addStar(col, star(v, 1.05, .12 + .05 * sin(T * .1), vec3(.92, .96, 1.)));

  // three ranges, each paler with distance
  for (int i = 0; i < 3; i++) {
    float z = float(i) / 2.;
    float x = p.x - uPointer.x * mix(.006, .026, z);
    float y = p.y + uScroll * mix(.17, -.04, z) + (1. - ENTER) * mix(.02, .10, z);
    float top = ground + mix(.020, -.155, z) + mix(.135, .110, z) * (ridge(x + 2., mix(2.6, 1.5, z), 3. + 9. * z) - .35);
    float d = top - y;
    vec3 stone = mix(vec3(.140, .150, .225), vec3(.018, .021, .036), pow(z, .7));
    stone += vec3(.24, .15, .15) * exp(-max(d, 0.) / .035) * (1. - z) * .55;
    float mist = fbm(vec2(x * 2.2 + T * .02, z * 5.)) * smoothstep(.03, .16, d) * (1. - z);
    stone = mix(stone, vec3(.150, .180, .270), mist * .8);
    float front = smoothstep(-PX, PX * 1.5, d);
    col = mix(col, stone, front);
    dust *= 1. - front;

    if (i == 2) {                                              // someone is home
      vec2 at = vec2(mix(.17, .37, WIDE), 0.);
      at.y = ground - .155 + .110 * (ridge(at.x + 2., 1.5, 12.) - .35) - .012;
      vec2 c = vec2(x, y) - at;
      float flick = 1. + .05 * sin(T * 5.1) * sin(T * 3.3);
      col += vec3(1., .54, .20) * (.42 * exp(-length(c * vec2(.8, 1.3)) / .030) + .12 * exp(-length(c) / .11)) * flick * ENTER;
      vec2 b = abs(c) - vec2(.0030, .0036);
      col = mix(col, vec3(1., .86, .56), smoothstep(PX, -PX, max(b.x, b.y)) * ENTER);
    }
  }
  return col;
}
`,
};

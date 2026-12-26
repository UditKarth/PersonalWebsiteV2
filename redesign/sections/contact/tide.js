// Tide: a star setting over dark water, its light broken into a moving path.
// The ring from the opening section returns here as a faint halo around it.
export default {
  name: 'Tide',
  story: 'The star comes down to the water and lays a path to your feet.',
  alt: 'A bright star low over a dark sea at dusk, ringed by a faint rainbow halo, its light shimmering on the water',
  fallback: 'linear-gradient(#12151c 0%, #1b2b38 30%, #7a5a5c 50%, #f0a681 56%, #2a4553 60%, #0f1519 100%)',
  start: 8,
  shader: /* glsl */ `
// v: position relative to the star, y up. up: height above the horizon.
vec3 sky(vec2 v, float up, float air) {
  vec3 c = vec3(.062, .070, .092);
  c += vec3(.035, .150, .205) * exp(-up / .30) * (.55 + .8 * air);
  c = mix(c, vec3(.62, .36, .36), .78 * exp(-pow(up / .125, 1.25)) * gs(v.x, .74) * (.65 + .6 * air));
  c = mix(c, vec3(.985, .665, .480), .90 * exp(-pow(up / .058, 1.2)) * gs(v.x, .50));
  c += vec3(.55, .34, .22) * exp(-length(v * vec2(.8, 1.)) / .10) * .85;
  // halo: a 22-degree ring, red on the inside
  float r = length(v) + .005 * sin(atan(v.y, v.x) * 3. + T * .3);
  vec3 ring = vec3(0.), sum = vec3(0.);
  float R = mix(.50, .345, ENTER) * (1. + .4 * EXIT);
  for (int i = 0; i < 7; i++) {
    float t = float(i) / 6., x = r - R - (t - .3) * .050; vec3 w = spec(t);
    ring += w * (x < 0. ? gs(x, .020) : exp(-x / .055)); sum += w;
  }
  float arc = .42 + .58 * noise(vec2(atan(v.y, v.x) * 1.4 + T * .06, 1.));
  ring = mix(vec3(luma(ring)), ring, .72);
  c += ring / sum * .21 * arc * smoothstep(-.02, .10, up + .04) * ENTER;
  return c + vec3(.035, .045, .07) * smoothstep(R, R + .05, r) * exp(-(r - R) / .20);
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p - uPointer * vec2(.012, .008);
  float hz = mix(-.17, -.13, WIDE) - uScroll * .14;
  vec2 starAt = vec2(.0, .085 - (1. - ENTER) * .13) + uPointer * .010;   // height above the horizon
  float up = q.y - hz;
  vec3 col;

  if (up > 0.) {
    float air = fbm(vec2(q.x * 1.6 - T * .025, up * 6. + 2.));
    col = sky(vec2(q.x, up) - starAt, up, air);
    dust = .11;
  } else {
    // water: mirror the sky, displaced by waves that shrink towards the horizon
    float dep = -up;
    vec3 sw = swell(q.x, dep);
    float n1 = sw.x, n = sw.y, amp = sw.z;
    float ru = dep * 1.05 + abs(n) * amp * .9;
    float rx = q.x + n1 * min(amp, .10) * .30;
    col = sky(vec2(rx, ru) - starAt, ru, .5 + n * .5);
    float fres = mix(.26, .92, exp(-dep / .16));
    col = mix(vec3(.026, .044, .056), col, fres * (.80 + .45 * n));

    // the light path, dispersed sideways like everything else here
    vec3 path = vec3(0.), sum = vec3(0.);
    float width = .010 + dep * .20;
    for (int i = 0; i < 5; i++) {
      float t = float(i) / 4.; vec3 c = spec(t);
      float x = q.x - starAt.x + n1 * amp * .55 - (t - .5) * dep * .13;
      path += c * gs(x, width); sum += c;
    }
    float glint = smoothstep(.02, .36, n + .10) * 1.25 + .16;
    col += path / sum * vec3(1., .86, .74) * glint * mix(1., .34, sat(dep / .55)) * mix(.3, 1., ENTER);
    dust = .03 + .10 * luma(path / sum) * glint;
  }
  // the horizon itself, a hair of light
  col += vec3(.95, .62, .46) * exp(-abs(up) / .0035) * gs(q.x, .42) * .42;
  vec4 s = star(vec2(q.x, up) - starAt, 1.12, .0 + .04 * sin(T * .12), vec3(1., .88, .76));
  return addStar(col, s * smoothstep(-.012, .012, up));
}
`,
};

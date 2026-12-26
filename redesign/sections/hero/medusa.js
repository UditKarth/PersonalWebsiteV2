// Medusa: something luminous rising from the deep, carrying its own star.
export default {
  name: 'Medusa',
  story: 'Far below the surface, something makes its own light and begins to rise.',
  alt: 'A glowing translucent jellyfish with long trailing tentacles rising through deep teal water, a star shining inside it',
  fallback: 'radial-gradient(30% 32% at 50% 36%, #b58be0 0%, #3f8fb4 45%, transparent 100%), linear-gradient(#0d4a5a, #05141d)',
  start: 5,
  shader: /* glsl */ `
// q in units of the bell radius. blur softens distant ones.
vec3 jelly(vec2 q, float ph, float blur, float detail, out float cover) {
  float beat = .5 + .5 * sin(T * 1.05 + ph + .5 * sin(T * 1.05 + ph));
  vec2 e = q / vec2(1. - .15 * beat, .84 + .17 * beat);
  float hem = smoothstep(.35, -.15, e.y);
  e.y += .050 * cos(e.x * 15.) * hem;                                 // scalloped hem
  vec2 c = vec2(e.x, e.y * (e.y < 0. ? 2.7 : 1.));
  float d = length(c) - 1.;
  cover = smoothstep(.03 + blur, -.03 - blur, d);

  vec3 rim = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float t = float(i) / 4., x = d - (t - .6) * .085; vec3 w = spec(t);
    rim += w * (x < 0. ? exp(x / (.10 + blur)) : gs(x, .030 + blur)); sum += w;
  }
  rim /= sum;

  // canals run over the dome like meridians
  float lon = asin(clamp(e.x / sqrt(max(1. - min(c.y * c.y, .97), .03)), -1., 1.));
  float canal = pow(.5 + .5 * cos(lon * 13.), 8.) * smoothstep(1., .1, e.y) * detail;
  vec3 skin = mix(vec3(.08, .46, .62), vec3(.52, .27, .80), smoothstep(-.3, .95, e.y));
  vec3 col = skin * cover * (.30 + .34 * canal + .62 * exp(min(d, 0.) / .40));
  col += rim * mix(vec3(.62, .95, 1.), vec3(.95, .78, 1.), sat(e.y)) * mix(.30, .95, hem) * (.72 + .28 * sin(e.x * 2.4 + T * .4));

  // four rosy organs glowing through the dome
  for (int i = 0; i < 4; i++) {
    float t = float(i) * PI * .5 + .55 + .12 * sin(T * .3);          // a clover seen from the side
    vec2 o = (e - vec2(.27 * cos(t), .33 + .12 * sin(t))) / vec2(.27, .17);
    float l = length(o);
    col += vec3(1., .38, .56) * (gs(l - .78, .34 + blur) * .20 + gs(l, .9) * .13) * cover;
  }

  // tentacles, each lagging the beat a little more the further down it is
  float dep = -q.y - .16;
  if (dep > 0.) {
    float grow = smoothstep(0., .16, dep);
    for (int i = 0; i < 10; i++) {
      float fi = float(i), h = hash(vec2(fi, ph + 2.3));
      float xi = (fi / 9. * 2. - 1.) * .90;
      float x = xi * (1. - .15 * beat) * (1. - .22 * sat(dep / 2.5));
      x += (.045 + .055 * dep) * sin(dep * 1.7 - T * .85 + ph + fi * .8) * sat(dep);
      x += .028 * dep * sin(dep * 4.3 - T * 1.3 + fi * 2.1);
      float fade = grow * smoothstep(2.1 + 1.9 * h, .3, dep);
      float dx = q.x - x;
      float bead = .55 + .75 * smoothstep(.45, .9, noise(vec2(dep * 13. + T * .5, fi)));
      col += mix(vec3(.55, .90, 1.), vec3(1., .62, .86), h) * fade
           * (gs(dx, .0085 + blur * .5) * .52 * bead * detail + gs(dx, .055 + blur) * .085);
    }
    for (int i = 0; i < 4; i++) {                                    // frilled oral arms
      float fi = float(i) - 1.5;
      float x = fi * .17 + (.03 + .05 * dep) * sin(dep * 2.3 - T * .9 + fi * 1.6 + ph);
      float w = (.050 + .060 * noise(vec2(dep * 5.5 - T * .45, fi * 7. + ph))) * (1. - .30 * dep) + blur * .4;
      float dx = abs(q.x - x) / max(w, .01);
      float f = grow * smoothstep(2.4, .2, dep);
      col += mix(vec3(1., .52, .68), vec3(.72, .52, 1.), sat(dep * .5)) * f * (gs(dx, 1.) * .15 + gs(dx - .8, .28) * .20);
    }
  }
  return col;
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .12);
  float up = (p.y + HALF.y) / (2. * HALF.y);
  float murk = fbm(q * 1.5 + vec2(T * .025, -T * .04));
  vec3 col = mix(vec3(.012, .034, .058), vec3(.022, .155, .205), up * up) * (.65 + .75 * murk);
  // light falling from a surface far above
  float sx = (p.x + .10 + uPointer.x * .02) / (1.9 - up);
  float shaft = noise(vec2(sx * 9. + T * .05, T * .06)) * noise(vec2(sx * 21. - T * .07, 5.));
  col += vec3(.11, .36, .38) * shaft * up * up * 1.0;

  float cv;
  float rise = -.34 * (1. - ENTER) + .30 * EXIT;
  vec2 far1 = q - vec2(mix(.31, .60, WIDE), .30 + .015 * sin(T * .3) + rise * .35) - uPointer * .006;
  col += jelly(rot(.22) * far1 / .050, 2.2, .16, .15, cv) * .32;
  vec2 far2 = q - vec2(mix(-.33, -.58, WIDE), -.12 + .02 * sin(T * .26 + 1.) + rise * .5) - uPointer * .010;
  col += jelly(rot(-.18) * far2 / .070, 4.4, .11, .3, cv) * .40;

  float beat = sin(T * 1.05 - .9);
  vec2 at = vec2(.012 * sin(T * .23), mix(.20, .165, WIDE) + .011 * beat + rise);
  vec2 g = rot(.10 * sin(T * .19) + uPointer.x * .06) * (q - at - uPointer * .020);
  float glow = length(g * vec2(1., .8));
  col += vec3(.17, .30, .56) * exp(-glow / .19) * (.75 + .1 * beat) * ENTER;
  float size = mix(.185, .180, WIDE);
  vec3 body = jelly(g / size, 0., .0, 1., cv);
  col *= 1. - cv * .45;
  col = 1. - (1. - min(col, 1.)) * exp(-1.30 * body);

  dust = .07 + .20 * exp(-glow / .22) + .08 * up;
  return addStar(col, star(g - vec2(0., size * .22), .80 * mix(.6, 1., ENTER), .08 * sin(T * .2), vec3(1., .92, .95)) * .95);
}
`,
};

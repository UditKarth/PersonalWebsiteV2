// Bloom: translucent petals turning around one star, colour gathering where they overlap.
// Arrives as a closed bud and opens; leaves by opening past the frame.
export default {
  name: 'Bloom',
  story: 'A bud opens around its star, one petal at a time.',
  alt: 'A flower of translucent violet petals with warm rainbow edges, opening around a four-point star',
  fallback: 'radial-gradient(45% 45% at 50% 50%, #f3c9d6 0%, #a86fc4 30%, #43337a 62%, #16141d 100%)',
  start: 12,
  shader: /* glsl */ `
const int N = 11;
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .20) - uPointer * .014;
  float r = length(q);
  float air = fbm(q * 1.8 + vec2(T * .03, T * .02));
  vec3 col = vec3(.070, .064, .086);
  col += vec3(.150, .085, .310) * gs(r, .62) * (.45 + 1.0 * air) * mix(.4, 1., ENTER);
  col += vec3(.020, .080, .170) * gs(length(q - vec2(.42, .20)), .50) * air;

  float open = mix(.16, 1., ENTER);
  float grow = mix(.62, 1., ENTER) * (1. + 1.1 * EXIT * EXIT);
  vec3 sum = vec3(0.);
  for (int j = 0; j < 6; j++) sum += spec(float(j) / 5.);
  float edge = 0.;

  // back to front: six broad outer petals, then five small inner ones
  for (int i = 0; i < N; i++) {
    float fi = float(i), h = hash(vec2(fi, 3.7));
    bool outer = i < 6;
    float a = outer ? fi / 6. : (fi - 6.) / 5. + .07;
    a = a * 2. * PI + T * (outer ? .040 : -.055) + .09 * sin(T * .27 + fi * 2.1) + uScroll * (outer ? .8 : -.6);
    a = mix(sin(a) * .42, a, smoothstep(.0, .9, ENTER));            // a bud leans upwards
    vec2 b = rot(-a) * (q + uPointer * (outer ? .004 : -.014));
    b.x += b.y * b.y * (outer ? .55 : -.9);                         // the two rings curl opposite ways

    float len = (outer ? .232 : .118) * (.92 + .16 * h + .03 * sin(T * .43 + fi * 1.7)) * grow;
    float wid = len * (outer ? .94 : .80) * (1. + .08 * sin(T * .31 + fi * 2.7)) * open;
    vec2 e = vec2(b.x / wid, (b.y - len * .96) / len);
    e.x *= 1. - .34 * e.y;                                          // broader at the tip
    float d = (length(e) - 1.) * wid;                               // < 0 inside

    float u = sat(.5 + .5 * e.y);
    float side = smoothstep(-1., .95, e.x + .25 * sin(T * .21 + fi * 1.3)); // lit from one side
    float blur = (outer ? 1.0 : .62) * mix(2.1, .8, side);          // the shaded side drops out of focus
    float body = smoothstep(.022 * blur, -.050 * blur, d);

    // blue bends inwards and melts into the petal, red escapes as a warm edge
    float dis = -.050 * blur * mix(.5, 1., u);
    vec3 rim = vec3(0.);
    for (int j = 0; j < 6; j++) {
      float t = float(j) / 5.;
      float x = d + .012 - (t - .35) * dis;
      rim += spec(t) * (x < 0. ? exp(x / (.052 * blur)) : gs(x, .019 * blur));
    }
    rim = rim / sum * mix(.10, .74, side * side) * mix(.22, 1., u);
    vec3 skin = mix(vec3(.93, .47, .50), vec3(.30, .27, .80), smoothstep(.0, .80, u + .18 * sin(fi * 2.4 + T * .1)));
    skin *= .16 + .30 * side;

    col *= 1. - body * mix(.62, .30, side);                         // petals shade what lies behind
    col = 1. - (1. - col) * (1. - min(rim + skin * body, vec3(.94)));
    edge = max(edge, gs(d, .05) * u);
  }

  // warm throat of the flower
  float heart = exp(-r / (.070 * grow));
  col = 1. - (1. - col) * (1. - vec3(.95, .66, .52) * heart * .62 * ENTER);

  dust = .05 + .34 * edge * smoothstep(.16, .42, r) + .20 * gs(r - .50 * grow, .12);
  vec2 sp = p + vec2(0., uScroll * .12) - uPointer * .032;
  return addStar(col, star(sp, .98 * mix(.6, 1., ENTER), -.14 + .10 * sin(T * .11), vec3(1., .95, .93)));
}
`,
};

// Ridge: green hills folding through blue mist under a warm star.
// Four planes, each moving at its own rate, so scrolling reads as real depth.
export default {
  name: 'Ridge',
  story: 'Hills behind hills in the mist, and one star to walk towards.',
  alt: 'Soft green hills rolling through pale blue mist at night beneath a warm four-point star',
  fallback: 'linear-gradient(#22251e 0%, #2c3a36 30%, #74a8bc 52%, #6ba25f 66%, #34472f 100%)',
  start: 20,
  shader: /* glsl */ `
vec3 skyRamp(float f) {
  vec3 c = mix(vec3(.118, .130, .108), vec3(.212, .286, .294), smoothstep(.08, .26, f));
  c = mix(c, vec3(.302, .439, .498), smoothstep(.24, .48, f));
  c = mix(c, vec3(.455, .659, .737), smoothstep(.46, .72, f));
  return mix(c, vec3(.760, .872, .908), smoothstep(.70, 1., f));
}
vec3 greenRamp(float f) {
  vec3 c = mix(vec3(.105, .128, .094), vec3(.204, .278, .184), smoothstep(.10, .29, f));
  c = mix(c, vec3(.302, .459, .282), smoothstep(.27, .47, f));
  c = mix(c, vec3(.435, .645, .372), smoothstep(.45, .66, f));
  c = mix(c, vec3(.690, .830, .600), smoothstep(.64, .84, f));
  return mix(c, vec3(.860, .915, .735), smoothstep(.82, 1., f));
}
// four crests, back to front; z slides them against each other
// key.x: phase of the swell rolling left through the hills, key.y: its height
float roll(int i, float x) {
  float z = float(i) / 3.;
  return uKey.y * mix(.022, .060, z) * (sin(x * mix(7., 3.6, z) + uKey.x * mix(1.6, 3., z) + z * 5.) + .4 * sin(x * mix(12., 6.5, z) + uKey.x * mix(2.4, 4.4, z)));
}
float crest(int i, float x) {
  float t = T * .11;
  float s = roll(i, x);
  if (i == 0) { x += .03 * sin(t);         return s + .070 + .100 * gs(x - .56, .27) - .07 * gs(x + .12, .34) + .012 * sin(x * 6. + t * 2.); }
  if (i == 1) { x += .04 * sin(t * .8 + 2.); return s - .100 + .180 * gs(x + .40, .27) - .06 * x + .012 * sin(x * 5. - t * 2.2); }
  if (i == 2) { x += .03 * sin(t * .7 + 4.); return s - .285 + .235 * gs(x - .24, .25) + .05 * gs(x - .80, .22) + .010 * sin(x * 4. + t * 1.7); }
  x += .05 * sin(t * .6 + 1.);             return s - .500 + .160 * gs(x + .66, .42) + .05 * sin(x * 2.2 + 1.1 + t);
}
vec3 scene(vec2 p, out float dust) {
  vec2 starAt = vec2(mix(.01, -.02, WIDE), .225);
  vec2 q = p;
  float flow = fbm(vec2(q.x * 1.5 - T * .045, q.y * 3.2 + T * .012));
  float flow2 = noise(vec2(q.x * 2.3 + T * .06, q.y * 7. - 4.));

  // mist pooled low, dark sky above, a faint curtain of aurora between
  float y = q.y + uScroll * .26;
  float pool = gs(y + .02, .185 + .05 * WIDE) * (.50 + .72 * flow);
  pool += .20 * gs(length(q - starAt + vec2(0., uScroll * .22)), .26);
  float curtain = noise(vec2(q.x * 5. + flow * 2. + T * .05, T * .05)) * noise(vec2(q.x * 13. - T * .08, 2.));
  curtain *= smoothstep(.06, .20, y) * exp(-max(y - .16, 0.) / .16);
  vec3 col = skyRamp(.10 + pool * mix(.55, 1., ENTER));
  col += vec3(.16, .36, .25) * curtain * .55 * ENTER;

  // the star belongs to the sky, so hills can pass in front of it
  vec2 sp = q - starAt + vec2(0., uScroll * .24 + (1. - ENTER) * .20) - uPointer * .008;
  vec4 s = star(sp, 1.35, .12 + .06 * sin(T * .12), vec3(1., .64, .38));
  col = mix(col, vec3(1., .62, .38), .75 * exp(-pow(length(sp) / .042, 1.35)) * (1. - uStarOff));
  col = addStar(col, s);
  dust = .10;

  for (int i = 0; i < 4; i++) {
    float z = float(i) / 3.;                        // 0 far .. 1 near
    float x = q.x * mix(1.08, 1., WIDE) - uPointer.x * mix(.004, .040, z);
    float lift = uScroll * mix(.22, -.10, z) + (1. - ENTER) * mix(.05, .34, z) + uPointer.y * mix(.002, .016, z);
    float h = crest(i, x);
    float d = h - (q.y + lift);                     // depth below the crest
    // read the slope from further along the hill the deeper we are, so the
    // boundary between light and shade curves around the form
    float sx = x + max(d, 0.) * .55;
    float slope = (crest(i, sx + .09) - crest(i, sx - .09)) / .18;

    // crests facing the star are bright and crisp; the rest dissolve into mist
    float lit = smoothstep(-.62, .50, slope * -sign(.0001 + .30 - z) - .10 + .22 * sin(float(i) * 1.7 + T * .08));
    float soft = mix(.060, .014, lit) * mix(1., 1.35, z) ;
    float cover = smoothstep(-soft, soft * .8, d);
    float reach = mix(.055, .125, z) * mix(.75, 1.5, lit) * (.8 + .5 * flow2);
    float glow = exp(-pow(max(d, 0.) / reach, 1.25));
    float fold = .5 + .5 * sin(x * 7. + d * 9. - T * .10 + float(i) * 2.1);
    float g = mix(.17 + .13 * lit, mix(.46, .97, lit) * mix(.80, 1., z), glow);
    g += .11 * fold * lit * exp(-max(d, 0.) / .22);
    vec3 hill = greenRamp(g);
    hill = mix(hill, skyRamp(.62), (1. - z) * .30);  // aerial perspective
    col = mix(col, hill, cover);

    // mist settling in the valley in front of this ridge
    float next = i < 3 ? crest(i + 1, x) : -2.;
    float v = q.y + lift - next;
    float mist = gs(v - .035, .075) * smoothstep(.0, .06, d) * (.25 + .95 * flow);
    col = mix(col, skyRamp(.50 + .38 * flow), sat(mist) * .78 * (1. - z * .3));
    dust = mix(dust, .10 + .28 * glow, cover);
  }
  return col;
}
`,
};

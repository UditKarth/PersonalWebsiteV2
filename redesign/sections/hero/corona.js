// Corona: totality. The moon slides across, the sky drops to night, one bead of sun holds on.
export default {
  name: 'Corona',
  story: 'The moon closes over the sun, and for a moment the whole sky holds its breath.',
  alt: 'A total solar eclipse: a black moon ringed by pearl-white streamers, with a single brilliant bead of sunlight',
  fallback: 'radial-gradient(circle at 50% 50%, #07080c 0 17%, #f4e6da 19%, #8f9fc0 24%, #2a3350 38%, #11131d 70%)',
  start: 30,
  shader: /* glsl */ `
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .20) - uPointer * .010;
  float R = mix(.180, .200, WIDE) * (1. + .30 * EXIT);
  vec2 way = normalize(vec2(.80, .50));
  // the bead shows on the side the moon has not quite covered
  vec2 off = way * (-.0065 - .30 * (1. - ENTER) + .13 * EXIT) + way.yx * vec2(-1., 1.) * .0015 * sin(T * .4);
  float bare = smoothstep(.0, .22, length(off) - .007);

  float r = length(q), h = max(r - R, 0.);
  vec2 dir = q / max(r, 1e-4);
  vec2 k = rot(h * .55 * sin(dir.x * 3. + 1.)) * dir;               // field lines bend as they leave

  // corona: long equatorial streamers, combed with fine filaments
  float axis = abs(dot(k, normalize(vec2(1., .42))));
  float reach = .034 + .165 * pow(axis, 4.) + .080 * noise(k * 2.6 + vec2(4., T * .025));
  float broad = fbm(k * 4.2 + vec2(T * .018, h * .7));
  float fine = noise(k * 25. + vec2(h * 3. - T * .05, 0.)) * .6 + noise(k * 61. + h * 2.) * .4;
  float I = exp(-h / reach) * (.22 + 1.25 * broad * broad + .55 * (fine - .4) * smoothstep(.0, .06, h));
  I = max(I, 0.) * .98 + .055 * exp(-h / .22);
  I *= mix(.55, 1., ENTER);

  // sky at totality: night overhead, a sunset on every horizon
  float low = (p.y + HALF.y) + uScroll * .10;
  vec3 col = vec3(.050, .056, .088) + vec3(.030, .050, .110) * exp(-r / .55);
  col += vec3(.36, .150, .110) * exp(-low / .15) * (.7 + .5 * fbm(vec2(p.x * 1.6 + T * .02, low * 6.)));
  col += vec3(.10, .085, .15) * exp(-low / .36);

  col = 1. - (1. - col) * exp(-vec3(.92, 1.04, 1.26) * I * 1.55);
  col += vec3(1., .74, .52) * exp(-h / .016) * .26;

  // chromosphere: a thread of rose with prominences lifting off it
  float prom = pow(noise(dir * 6.5 + T * .035), 4.);
  col += vec3(1., .20, .30) * exp(-h / (.0028 + .034 * prom)) * (.55 + 1.4 * prom) * .85;

  // the sun itself, then the moon across it
  col = mix(col, vec3(1.25, 1.12, .95), smoothstep(PX, -PX, r - R));
  vec2 m = q - off;
  float md = length(m) - R * 1.012;
  vec3 moon = vec3(.020, .022, .034) + vec3(.020, .024, .036) * fbm(m * 11. + 3.) * smoothstep(-.20, .0, md);
  moon *= 1. - uKey.x;                                              // key.x: fall to true black
  float hidden = smoothstep(PX * 1.5, -PX * 1.5, md);
  col = mix(col, moon, hidden);

  // uncovered sunlight floods the lens
  col += vec3(1., .80, .58) * bare * (.55 * exp(-r / .16) + .20 * exp(-r / .55)) * (1. - .72 * hidden);
  vec3 ring = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 6; i++) {
    float t = float(i) / 5.; vec3 w = spec(t);
    ring += w * gs(length(q - way * R * .35) - R * 2.15 - t * .035, .018); sum += w;
  }
  col += ring / sum * .085 * (.4 + .6 * sat(dot(dir, way))) * ENTER;

  dust = (.05 + .05 * smoothstep(.2, .5, r)) * (1. - hidden);
  float bead = mix(2.1, 1.75, ENTER) * (1. + .05 * sin(T * .9));
  vec4 s1 = star(q - way * R * 1.005, bead, .32 + .04 * sin(T * .1), vec3(1., .93, .84));
  col = addStar(col, s1 * (1. - smoothstep(.0, .35, EXIT)));
  vec4 s2 = star(q + way * R * 1.005, 1.7, .32, vec3(1., .93, .84));
  return addStar(col, s2 * smoothstep(.15, .6, EXIT));
}
`,
};

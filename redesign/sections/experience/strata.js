// Strata: walking a slot canyon. Every layer was laid down by a different season.
export default {
  name: 'Strata',
  story: 'A canyon cut by patience: each band of stone is a season of work, and the light is up ahead.',
  alt: 'Flowing layers of glowing terracotta sandstone in a narrow canyon, opening onto a sliver of pale sky with a star',
  fallback: 'linear-gradient(90deg, #2a1016 0%, #7a2f22 24%, #e08a4c 42%, #f6dcc0 50%, #e08a4c 58%, #7a2f22 78%, #2a1016 100%)',
  start: 15,
  shader: /* glsl */ `
vec3 rock(float f) {
  vec3 c = mix(vec3(.070, .036, .062), vec3(.270, .085, .092), smoothstep(.02, .24, f));
  c = mix(c, vec3(.610, .210, .125), smoothstep(.20, .46, f));
  c = mix(c, vec3(.915, .455, .215), smoothstep(.42, .68, f));
  c = mix(c, vec3(1., .730, .480), smoothstep(.66, .86, f));
  return mix(c, vec3(1., .910, .790), smoothstep(.84, 1.08, f));
}
vec3 scene(vec2 p, out float dust) {
  float up = p.y / HALF.y;
  // open sky at the end of the canyon
  vec3 col = mix(vec3(.98, .86, .74), vec3(.52, .70, .86), smoothstep(-.5, .9, up));
  vec2 sp = p - vec2(mix(.045, .072, WIDE), mix(.30, .17, WIDE)) + vec2(0., uScroll * .24) - uPointer * .004;
  col = mix(col, vec3(.20, .30, .50), smoothstep(-.1, 1.1, up) * .75);
  col = addStar(col, star(sp, 1.25 * mix(.3, 1., ENTER), .10 + .05 * sin(T * .12), vec3(1., .92, .82)));
  dust = .04;

  for (int i = 0; i < 8; i++) {
    float fi = float(i), z = fi / 7.;
    float x = p.x - uPointer.x * mix(.004, .060, z);
    float y = p.y + uScroll * mix(.16, -.30, z) - uPointer.y * mix(.0, .02, z);
    // the passage winds; near walls stand further apart
    float mid = .075 * sin(y * 2.3 + fi * .55 + T * .035) * mix(.6, 1.3, z);
    float gap = mix(.050, mix(.50, .86, WIDE), pow(z, 1.35));
    gap *= mix(.30, 1., ENTER) * (1. + 1.1 * EXIT * EXIT);
    float cl = .075 * sin(y * 3.9 + fi * 1.9) + .035 * sin(y * 8.3 - fi * 2.7);
    float cr = .075 * sin(y * 3.4 - fi * 2.3 + 1.) + .035 * sin(y * 7.6 + fi * 1.3);
    float amp = mix(.32, 1.25, z);
    float dl = (mid - gap + cl * amp) - x;
    float dr = x - (mid + gap + cr * amp);
    float side = dl > dr ? -1. : 1.;
    float d = max(dl, dr);                                  // depth into the wall

    col *= 1. - .42 * exp(-max(-d, 0.) / mix(.018, .075, z)) * (.3 + .7 * z);   // shade cast on what lies behind
    float soft = mix(.0016, .0110, z * z) + PX;
    float cover = smoothstep(-soft, soft, d);

    // sediment: bands that follow the carved surface, then dip away from the light
    float warp = fbm(vec2(d * 3.2 + fi * 3.7, y * 1.9 + side * 4.));
    float l = y * 1.15 + d * (1.15 + .3 * sin(fi)) + .26 * warp;
    float band = noise(vec2(l * 17., fi + side)) * .50 + noise(vec2(l * 43., fi * 2. + side)) * .32
               + noise(vec2(l * 118., fi * 3.)) * .18;
    float wave = .5 + .5 * sin(d / mix(.055, .150, z) - y * 5. + fi * 1.7 + 1.5 * warp);
    float lit = exp(-max(d, 0.) / mix(.075, .200, z));      // light wraps round the lip
    float tone = mix(.78, .10, pow(z, .72)) * (.34 + .52 * wave + .30 * up * .5) + lit * mix(.42, .30, z);
    tone += (band - .5) * mix(.34, .20, z) * (.35 + .65 * (lit + wave * .5));
    tone += .035 * sin(T * .25 + fi + y * 2.);              // the sun moves
    vec3 stone = rock(tone * mix(.55, 1., ENTER));
    stone = mix(stone, vec3(.36, .20, .42), .30 * (1. - lit) * (1. - z));     // violet bounce in the shade
    col = mix(col, stone, cover);
  }

  // dusty light leaning in from above
  float beam = p.x - .10 - .34 * (p.y + .1);
  float haze = fbm(vec2(beam * 5. + T * .04, p.y * 1.3 - T * .05));
  col += vec3(1., .72, .46) * gs(beam, .10) * smoothstep(-HALF.y, HALF.y, p.y) * haze * .34 * ENTER;
  dust = .05 + .55 * gs(beam, .13) * haze;
  return col;
}
`,
};

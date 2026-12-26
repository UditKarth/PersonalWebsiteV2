// Limb: dawn breaking over the edge of a dark planet.
// Arrives as a sunrise; the light keeps travelling along the horizon.
export default {
  name: 'Limb',
  story: 'Dawn seen from high enough up to watch it arrive.',
  alt: 'The curved edge of a dark planet lit by a rainbow band of dawn light, with pale blue haze and two four-point stars',
  fallback: 'radial-gradient(90% 90% at 22% 125%, #15140f 0%, #16161a 70%, #d9774f 78%, #9db8dc 84%, #2c4676 96%, #131315 120%)',
  start: 10,
  shader: /* glsl */ `
vec3 haze(float f) {
  vec3 c = vec3(.076, .076, .086);
  c = mix(c, vec3(.120, .200, .370), smoothstep(.02, .30, f));
  c = mix(c, vec3(.330, .520, .760), smoothstep(.24, .58, f));
  c = mix(c, vec3(.640, .755, .885), smoothstep(.52, .82, f));
  return mix(c, vec3(.875, .880, .895), smoothstep(.78, 1.15, f));
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .16) - uPointer * vec2(.020, .012);
  float R = mix(1.31, 1.42, WIDE);
  vec2 C = mix(vec2(-.72, -1.25), vec2(-.46, -1.40), WIDE);
  C.y -= (1. - ENTER) * .26 - EXIT * .10;
  vec2 d = q - C;
  float ang = atan(d.x, d.y);              // 0 at the top of the planet, + to the right
  float along = ang * R;
  float rd = length(d) - R;                // height above the limb
  float dawn = mix(.10, 1., ENTER);

  // where the sun sits behind the limb: slowly sweeps back and forth
  float sun = mix(.46, .50, WIDE) + .10 * sin(T * .10) + uPointer.x * .06 + uScroll * .35 + uKey.x;   // key.x: light moves along
  float seam = smoothstep(PI, 1.9, abs(ang));   // the far side, where the angle wraps (seen only from space)
  float ripple = (noise(vec2(along * 3.2 - T * .10, T * .06)) - .5) * seam;
  float spread = .025 + .085 * smoothstep(sun - .75, sun + .25, ang) * seam;
  float power = (.36 + .74 * exp(-pow((ang - sun) / .52, 2.))) * dawn * (1. + .22 * ripple);

  // pale column of light pouring down onto the limb
  float x0 = mix(-.44, -.70, WIDE) + .05 * sin(T * .09);
  float warp = fbm(q * 1.7 + vec2(T * .035, -T * .05)) - .45;
  float fallY = sat((rd + .05) / 1.1);
  float cx = x0 + .30 * exp(-fallY * 3.6) + warp * .16;
  float column = gs(q.x - cx, mix(.17, .25, exp(-fallY * 4.)) * mix(1., 1.25, WIDE)) * mix(.95, .60, fallY) * (1. - uKey.y);   // key.y: seen from space
  float blanket = exp(-max(rd, 0.) / (.115 + .10 * noise(vec2(along * 2. + T * .05, 3.)))) * power;
  float f = (column * .86 * mix(.4, 1., ENTER) + blanket * .82) * (1. + warp * .5);
  // thin filaments combed along the limb
  float comb = noise(vec2(along * 1.6 - T * .07, rd * 26.)) - .5;
  f *= 1. + .26 * comb * exp(-max(rd, 0.) / .22);
  vec3 col = haze(f);

  // the dispersed dawn: each wavelength bends by a different amount
  vec3 band = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 9; i++) {
    float t = float(i) / 8.; vec3 w = spec(t);
    float r = rd - mix(-1.05, .70, t) * spread - ripple * .014;
    float wIn = spread * .42 + .006, wOut = mix(.35, 1.5, t) * spread + .02;
    band += w * (r < 0. ? gs(r, wIn) : exp(-r / wOut)); sum += w;
  }
  band = band / sum * power * 1.12;
  float body = 1. - smoothstep(-.045 - spread * .9, .015, rd);

  // night side: near-black, with embers of strata just under the surface
  vec3 inner = vec3(.070, .067, .062);
  float strata = noise(vec2(along * 2.4 - T * .04, rd * 30.)) * .6 + noise(vec2(along * 5., rd * 75.)) * .4;
  inner += vec3(.115, .052, .032) * strata * exp(rd / .16) * power;
  inner += vec3(.030, .036, .052) * exp(rd / .45);
  col = mix(col, inner, body);
  col = 1. - (1. - min(col, 1.)) * (1. - min(band, vec3(.97)));

  dust = .10 - .02 * body + .24 * exp(-abs(rd) / .10) * power;

  // two stars riding just above the light
  float sa = mix(.52, .30, WIDE) + .02 * sin(T * .05);
  vec2 s1 = q - (C + (R + .050) * vec2(sin(sa), cos(sa))) - uPointer * .012;
  col = addStar(col, star(s1, .92 * dawn, .16 + .05 * sin(T * .13), vec3(.94, .97, 1.)));
  return addStar(col, star(s1 - vec2(.092, .090), .56 * dawn, .16 + .05 * sin(T * .13), vec3(1., .97, .94)));
}
`,
};

// Halo: an iridescent ring breathing around a star.
// Arrives by opening from a point of light; leaves by flying through the ring.
// The rim colours (rimA..rimD) are the fitted fields from the reference doodle.
export default {
  name: 'Halo',
  story: 'A point of light opens into a doorway, and you go through it.',
  alt: 'A glowing oval ring with a rainbow-dispersed rim and a four-point star at its centre, in deep blue night',
  fallback: 'radial-gradient(60% 50% at 50% 50%, #6f95d8 0%, #2f58a6 45%, #171c2e 80%, #14141a 100%)',
  start: 4,
  shader: /* glsl */ `
vec3 rimA(float a) { return (vec3(220.58,212.14,217.17)
  + vec3(-15.73,5.59,33.71)*cos(a) + vec3(8.02,-4.63,-7.05)*sin(a)
  + vec3(20.72,3.62,-18.50)*cos(2.*a) + vec3(-8.93,11.99,13.03)*sin(2.*a)
  + vec3(7.56,7.78,5.59)*cos(3.*a) + vec3(-5.69,-2.62,-4.68)*sin(3.*a)) / 255.; }
vec3 rimB(float a) { return (vec3(190.79,183.92,186.74)
  + vec3(-27.71,-1.32,35.82)*cos(a) + vec3(10.67,-5.67,-6.31)*sin(a)
  + vec3(47.34,4.18,-50.59)*cos(2.*a) + vec3(-23.86,17.98,15.02)*sin(2.*a)
  + vec3(24.34,12.84,-1.93)*cos(3.*a) + vec3(-11.39,-.79,.27)*sin(3.*a)
  + vec3(14.86,5.94,-.90)*cos(4.*a) + vec3(1.56,4.03,-.01)*sin(4.*a)) / 255.; }
vec3 rimC(float a) { return (vec3(152.59,151.46,170.33)
  + vec3(-51.07,-10.34,40.84)*cos(a) + vec3(14.32,-9.23,-6.49)*sin(a)
  + vec3(50.43,-6.33,-61.02)*cos(2.*a) + vec3(-28.40,19.71,11.88)*sin(2.*a)
  + vec3(16.94,11.67,2.34)*cos(3.*a) + vec3(-6.70,-2.51,2.38)*sin(3.*a)
  + vec3(25.76,9.33,1.05)*cos(4.*a) + vec3(-5.54,1.39,-3.43)*sin(4.*a)) / 255.; }
vec3 rimD(float a) { return (vec3(115.67,119.57,157.16)
  + vec3(-64.66,-10.76,31.71)*cos(a) + vec3(12.93,-13.05,-9.24)*sin(a)
  + vec3(42.42,-18.25,-63.29)*cos(2.*a) + vec3(-25.50,16.99,10.44)*sin(2.*a)
  + vec3(-1.73,9.33,3.25)*cos(3.*a) + vec3(6.65,-3.68,1.32)*sin(3.*a)
  + vec3(24.23,9.98,6.88)*cos(4.*a) + vec3(-6.56,.84,-5.87)*sin(4.*a)) / 255.; }

vec3 scene(vec2 p, out float dust) {
  // night, with a slow band of blue light behind the ring
  vec2 b = p + vec2(0., uScroll * .30);
  float haze = .82 + .36 * fbm(b * 1.6 + vec2(T * .03, -T * .02));
  float field = gs(b.y, .36) * mix(1., exp(-pow(abs(b.x) / .80, 2.4)), WIDE) * haze;
  vec3 night = vec3(.074, .072, .094) + vec3(.115, .315, .640) * field * mix(.35, 1., ENTER);

  // the ring, in its own tilted frame (y down, as the rim fields expect)
  vec2 q = p + vec2(0., uScroll * .20) - uPointer * .016;
  float size = mix(.30, .94, ENTER) * (1. + 1.5 * EXIT * EXIT) * (1. + .012 * sin(T * .55));
  float tilt = .30 + .09 * sin(T * .14) + uPointer.x * .10 + uScroll * .35 - (1. - ENTER) * .9;
  vec2 a = rot(tilt) * q / size;
  a.y = -a.y;
  vec2 e = a / vec2(.292, .400);
  float th0 = atan(e.x, -e.y);
  float re = length(e);
  re *= 1. + (.014 * sin(2. * th0 + T * .50) + .010 * sin(3. * th0 - T * .37)) * smoothstep(.2, .8, re);
  float th = th0 + T * .11 + uPointer.x * .25;

  // light inside: a blue pool above, a warm ember below, both wandering
  vec2 d1 = vec2(sin(T * .23), cos(T * .19)) * .025, d2 = vec2(cos(T * .17), sin(T * .21)) * .035;
  float pool = exp(-pow(length((a - vec2(-.005, -.19) - d1) / vec2(.16, .16)), 3.));
  float ember = exp(-dot((a - vec2(.04, .24) - d2) / vec2(.17, .12), (a - vec2(.04, .24) - d2) / vec2(.17, .12)));
  vec3 col = mix(vec3(.690, .776, .933), vec3(.259, .490, .831), pool);
  col = mix(col, mix(vec3(.957, .662, .671), vec3(.969, .745, .541), smoothstep(.22, .36, a.y)), ember * .95);

  // rim: four colour fields crossfading outwards
  float ct = cos(th), st = sin(th);
  col = mix(col, rimA(th), mix(smoothstep(.56, .84, re), smoothstep(.73, .92, re), ct * ct));
  col = mix(col, rimB(th), smoothstep(.88, .98, re));
  col = mix(col, rimC(th), smoothstep(.98, 1.05, re));
  col = mix(col, rimD(th), smoothstep(1.05, 1.13, re));
  float l = luma(col);
  col = mix(vec3(l), col, 1. + .24 * smoothstep(.84, .95, re) * (1. - smoothstep(1.08, 1.25, re)));
  float outside = smoothstep(1.10, 1.36 + .16 * st * st, re);
  col = mix(col, night, max(outside, 1. - smoothstep(.0, .55, ENTER)));

  // faint second ghost of the ring, thrown wide by the lens
  vec3 ghost = vec3(0.), sum = vec3(0.);
  float gr = length((rot(tilt * .6) * (q + uPointer * .05)) / size / vec2(.60, .72));
  for (int i = 0; i < 6; i++) {
    float t = float(i) / 5.; vec3 w = spec(t);
    ghost += w * gs(gr - 1. - .07 * t, .035); sum += w;
  }
  col += ghost / sum * .13 * (.35 + .65 * sat(sin(th0 * 1. + T * .09))) * ENTER;

  float swirl = .5 + .5 * sin(th0 * 3. - T * .2 + re * 2.);
  dust = .035 + (.34 + .30 * swirl) * gs(re - 1.32, .24) * ENTER;
  vec2 sp = p + vec2(0., uScroll * .12) - uPointer * .034;
  return addStar(col, star(sp, mix(1.5, .95, ENTER) * (1. + EXIT), .22 + .10 * sin(T * .11), vec3(1., .97, .93)));
}
`,
};

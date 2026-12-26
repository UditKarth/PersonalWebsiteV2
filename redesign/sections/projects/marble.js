// Marble: a small finished world in the dark. Inside, it is already morning.
export default {
  name: 'Marble',
  story: 'Hold one up and look inside: a whole small world, with its own weather and its own dawn.',
  alt: 'A glass sphere resting on dark water at night, containing a miniature sunrise over misty hills',
  fallback: 'radial-gradient(circle at 50% 46%, #ffd9b0 0%, #e59a86 12%, #5f8ea6 22%, #1c2740 28%, #0d0f18 60%)',
  start: 18,
  shader: /* glsl */ `
// the world in the glass; u is roughly the unit disc
vec3 world(vec2 u) {
  u.x += uPointer.x * .10; u.y -= uPointer.y * .04;
  float dawn = mix(-.42, .12, ENTER) + .025 * sin(T * .13);
  vec2 s = u - vec2(.10, dawn);
  float cloud = fbm(vec2(u.x * 1.7 + T * .05, u.y * 5.2));
  vec3 c = mix(vec3(1., .70, .46), vec3(.93, .56, .54), smoothstep(-.05, .28, u.y));
  c = mix(c, vec3(.42, .62, .76), smoothstep(.18, .66, u.y));
  c = mix(c, vec3(.13, .29, .50), smoothstep(.55, 1.10, u.y));
  c = mix(c, vec3(1., .86, .74), smoothstep(.50, .80, cloud) * smoothstep(.95, .1, u.y) * .75);
  c = mix(vec3(luma(c)) * .30, c, mix(.4, 1., ENTER));
  c += vec3(1., .72, .42) * (.75 * exp(-length(s) / .16) + .34 * exp(-length(s) / .55));
  for (int i = 0; i < 4; i++) {
    float z = float(i) / 3., x = u.x + T * .006 * (z + .3) + uPointer.x * .12 * z;
    float top = mix(.06, -.50, z) + mix(.13, .20, z) * (fbm(vec2(x * mix(2.7, 1.5, z) + z * 9., z * 3.)) * 1.8 - .75);
    float d = top - u.y;
    vec3 g = mix(vec3(.66, .52, .60), vec3(.055, .150, .165), pow(z, .75));
    g += vec3(1., .56, .28) * exp(-max(d, 0.) / .035) * (1. - z * .55) * exp(-abs(x - .1) / .7) * .8;
    float mist = fbm(vec2(x * 2.4 - T * .06, u.y * 6. + z * 5.));
    g = mix(g, vec3(1., .80, .66), smoothstep(.02, .24, d) * (1. - z) * mist * 1.05);
    c = mix(c, g, smoothstep(-.012, .014, d));
  }
  return c;
}
// glass sphere: rgb light, a coverage
vec4 orb(vec2 q, float R) {
  vec2 u = q / R;
  float r = length(u), a = smoothstep(PX / R, -PX / R, r - 1.);
  if (r > 1.02) return vec4(0.);
  float z = sqrt(max(1. - r * r, 0.)), edge = pow(min(r, 1.), 7.);
  float bend = .86 + .75 * edge;                                 // the rim squeezes in a wide view
  vec3 c;
  c.r = world(u * (bend - .115 * edge)).r;
  c.g = world(u * bend).g;
  c.b = world(u * (bend + .115 * edge)).b;
  c *= mix(1., .32, smoothstep(.78, .985, r));                   // dark meniscus
  float fres = pow(1. - z, 3.4);
  c += vec3(.44, .60, .95) * fres * (.30 + .60 * smoothstep(-.4, 1., dot(u, vec2(-.55, .83))));
  c += vec3(1., .66, .42) * fres * smoothstep(.1, 1., -u.y) * .75 * ENTER;
  // soft window reflections
  vec2 h = rot(.65) * (u - vec2(-.46, .56));
  c += vec3(.86, .93, 1.) * exp(-pow(abs(h.x) / .24, 2.6) - pow(abs(h.y) / .050, 2.)) * .50;
  c += vec3(1., .86, .76) * gs(length((u - vec2(.50, -.62)) * vec2(1., 1.6)), .10) * .26;
  return vec4(c, a);
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .18 * (1. - EXIT)) - uPointer * .010;
  float R = mix(.10, mix(.300, .285, WIDE), ENTER);
  R = mix(R, length(HALF) * 1.35, EXIT * EXIT * EXIT);            // leave by going in
  float floorY = mix(-.255, -.235, WIDE) - .6 * EXIT * EXIT;
  vec2 c = vec2(0., floorY + R * .985);
  float glowT = ENTER;

  float air = fbm(p * 1.4 + vec2(T * .02, T * .01));
  float dep = floorY - q.y;
  vec3 col;
  dust = .12;
  float r = length(q - c);
  vec3 night = vec3(.034, .040, .076) + vec3(.040, .048, .115) * air;
  if (dep < 0.) {
    col = night + vec3(.090, .070, .150) * exp(dep / .16) * (.4 + air);
    col += vec3(.95, .52, .36) * exp(-max(r - R, 0.) / .085) * .26 * glowT;
    col += vec3(.26, .30, .62) * exp(-max(r - R, 0.) / .26) * .28 * glowT;
  } else {
    // the floor is wet and black, and gives the world back upside down
    vec3 sw = swell(q.x * .8, dep);
    vec2 m = vec2(q.x + sw.x * sw.z * .16, floorY + dep * 1.04 + abs(sw.y) * sw.z * .34);
    vec4 o = orb(m - c, R);
    float mr = length(m - c);
    col = night * .55 + vec3(.95, .52, .36) * exp(-max(mr - R, 0.) / .075) * .20 * glowT;
    col = mix(col, o.rgb * .60, o.a) * mix(1., .30, sat(dep / .34)) ;
    // light focused through the glass onto the ground
    vec2 k = (q - vec2(.0, floorY - .030)) / vec2(R * .62, .020);
    col += vec3(1., .64, .36) * exp(-dot(k, k)) * (.55 + .5 * sw.y) * glowT;
    dust = .025;
  }
  vec3 rim = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float t = float(i) / 4., x = r - R - .004 - t * .014; vec3 w = spec(t);
    rim += w * (x < 0. ? gs(x, .006) : exp(-x / .016)); sum += w;
  }
  col += rim / sum * .22 * glowT * smoothstep(.05, -.12, dep - .02);

  vec4 o = orb(q - c, R);
  col = mix(col, o.rgb, o.a);
  dust = mix(dust, .025, o.a);
  // the star is the sun inside
  vec2 sun = c + vec2(.10 - uPointer.x * .10, mix(-.42, .12, ENTER) + .025 * sin(T * .13)) * R / .86;
  return addStar(col, star(q - sun, 1.0 * mix(.25, 1., ENTER) * R / .29, .12 + .05 * sin(T * .1), vec3(1., .84, .64)) * smoothstep(.74, .97, ENTER) * (1. - .5 * EXIT));
}
`,
};

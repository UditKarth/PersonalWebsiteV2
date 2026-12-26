// Beacon: a lamp sweeping the fog. Far out, a second light answers.
export default {
  name: 'Beacon',
  story: 'A light goes out across the water on the chance that someone is there. Watch the horizon: someone is.',
  alt: 'A lighthouse on a headland sweeping its beam through blue fog over the sea, with a small light answering on the horizon',
  fallback: 'radial-gradient(40% 40% at 62% 42%, #f3d9a4 0%, #7f93a8 22%, #33485e 60%, #131b27 100%)',
  start: 3,
  shader: /* glsl */ `
float headland(float x) {                                          // height above the waterline
  return .135 * smoothstep(-.34, .02, x) + .035 * smoothstep(.02, .5, x) - .020
       + .016 * noise(vec2(x * 9., 2.)) + .006 * noise(vec2(x * 34., 5.));
}
vec3 fogRamp(float f) {
  vec3 c = mix(vec3(.046, .066, .104), vec3(.120, .182, .258), smoothstep(.05, .38, f));
  c = mix(c, vec3(.285, .385, .470), smoothstep(.34, .70, f));
  return mix(c, vec3(.560, .640, .690), smoothstep(.68, 1.05, f));
}
vec3 scene(vec2 p, out float dust) {
  vec2 q = p + vec2(0., uScroll * .16) - uPointer * .006;
  float sea = mix(-.24, -.20, WIDE);
  float land = mix(.14, .36, WIDE);                                // where the tower stands
  float base = sea + headland(0.);
  vec2 lamp = vec2(land, base + .262);
  float up = q.y - sea;

  // the lamp turns: towards us, away, towards us
  float turn = T * .42 + uScroll * 1.6;
  float across = cos(turn), facing = sin(turn);
  float flash = pow(max(facing, 0.), 26.);
  float power = mix(.12, 1., ENTER);

  // mirror everything at the waterline, so the sea reflects the same light
  float dep = max(-up, 0.);
  vec3 sw = up < 0. ? swell(q.x - land * .5, dep) : vec3(0.);
  vec2 s = up < 0. ? vec2(q.x + sw.x * sw.z * .35, sea + dep * 1.05 + abs(sw.y) * sw.z * 1.1) : q;
  vec2 v = s - lamp;

  float drift = fbm(vec2(s.x * 1.5 - T * .045, s.y * 3.1 + T * .010));
  float wisps = fbm(vec2(s.x * 2.7 + T * .07, s.y * 8. - 3.));
  float bank = exp(-(s.y - sea) / .20);
  float f = .10 + .34 * bank * (.35 + 1.05 * drift) + .17 * drift;
  float l = length(v);
  f += (.30 * exp(-l / .20) + .80 * flash * exp(-l / .42)) * power * (.5 + .8 * drift);
  vec3 col = fogRamp(f);

  // two opposite beams, foreshortened as they swing round
  vec3 warm = vec3(1., .82, .52);
  for (int i = 0; i < 2; i++) {
    float sg = i == 0 ? 1. : -1.;
    float dirX = across * sg, near = facing * sg;                  // near > 0: pointing towards us
    float along = v.x * sign(dirX);
    float tilt = -.050 - .10 * near;
    float reach = 1.35 * abs(dirX) + .02;
    float wide = .0055 + max(along, 0.) * (.050 + .055 * max(near, 0.)) / max(abs(dirX), .22);
    float off = v.y - along * tilt / max(abs(dirX), .3);
    float core = exp(-pow(abs(off) / wide, 1.7));
    float I = core * smoothstep(-.004, .02, along) * exp(-max(along, 0.) / reach) * smoothstep(.02, .30, abs(dirX));
    I *= (.55 + .20 * near) * (.42 + .95 * wisps + .35 * drift);
    vec3 fringe = mix(vec3(1., .66, .40), vec3(.66, .84, 1.), smoothstep(-wide, wide, off));
    col += mix(fringe, warm, core) * I * power * 1.75;
  }
  // the answer: a small light far out, a beat after ours has passed
  vec2 ship = vec2(mix(-.30, -.52, WIDE), sea + .0065);
  float reply = pow(max(sin(turn - 1.05), 0.), 18.) * smoothstep(.5, 1., ENTER);
  float sd = length((s - ship) * vec2(1., up < 0. ? .45 : 1.));
  col += vec3(1., .60, .34) * (.24 + 1.25 * reply) * (gs(sd, .0042) * 1.2 + .30 * exp(-sd / .020) + .06 * exp(-sd / .085));

  if (up < 0.) {
    col *= mix(.92, .46, sat(dep / .28)) * (.82 + .50 * sw.y);
    col = mix(col, vec3(.030, .050, .078), .30);
    float gl = gs(q.x - land + sw.x * sw.z * .6, .012 + dep * .16) * smoothstep(-.02, .34, sw.y + .06);
    col += warm * gl * (.26 + 1.3 * flash) * power * mix(1., .4, sat(dep / .4));
    dust = .015;
  } else dust = .035 + .10 * smoothstep(.2, .6, up);

  // headland and tower
  float x = q.x - land - uPointer.x * .006, y = q.y - sea;
  float hill = headland(x) - y;
  vec3 dark = vec3(.022, .030, .046);
  float rock = smoothstep(-.0015, .0035, hill);
  // a dark reflection just below the rocks
  col = mix(col, dark * 1.4, smoothstep(.0, .02, headland(x + sw.x * .05) * .62 - dep * 1.05) * step(up, 0.) * .72);
  vec3 stone = dark + fogRamp(.42) * exp(-max(hill, 0.) / .018) * .30 + warm * exp(-max(hill, 0.) / .010) * exp(-abs(x) / .12) * .16 * power;
  col = mix(col, mix(stone, fogRamp(.34), exp(-y / .030) * .45 * drift), rock * step(0., up));
  dust *= 1. - rock;

  float ty = y - headland(0.) + .006;                              // height up the tower
  float hw = mix(.0225, .0130, sat(ty / .24));
  float body = smoothstep(PX, -PX, max(abs(x) - hw, max(-ty, ty - .238)));
  float round_ = x / hw;
  vec3 tower = mix(vec3(.50, .56, .62), vec3(.105, .135, .185), smoothstep(-.9, .55, round_));
  tower = mix(tower, vec3(.36, .110, .095) * mix(1.25, .35, smoothstep(-.9, .55, round_)), smoothstep(.006, .009, abs(ty - .130)) < .5 || abs(ty - .130) < .034 ? 1. : 0.);
  tower *= .55 + .45 * smoothstep(.0, .24, ty);
  col = mix(col, tower, body);
  // gallery, lantern room, dome
  float gal = smoothstep(PX, -PX, max(abs(x) - .0195, abs(ty - .240) - .0030));
  float room = smoothstep(PX, -PX, max(abs(x) - .0105, abs(ty - .2560) - .0135));
  float dome = smoothstep(PX, -PX, max(length(vec2(x, (ty - .2690) * 1.15)) - .0135, .2690 - ty));
  float mast = smoothstep(PX, -PX, max(abs(x) - .0010, abs(ty - .2880) - .0090));
  col = mix(col, vec3(.050, .062, .085), max(gal, max(dome, mast)));
  col = mix(col, vec3(1., .88, .62) * (.62 + .5 * power), room);

  col += warm * power * (.42 * exp(-length(q - lamp) / .022) + .55 * flash * exp(-length(q - lamp) / .13));
  return addStar(col, star(q - lamp, (.62 + 1.55 * flash) * power, .0, vec3(1., .88, .66)) * (.55 + .45 * flash));
}
`,
};

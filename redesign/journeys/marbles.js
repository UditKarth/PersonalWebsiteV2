// Marbles: one small world per job, coming close, opening up, rolling away.
// Built for version B from the Marble visual. The last world is not painted here:
// it is the next scene (Trails in B, Lanterns in C), seen through the glass, so entering it is seamless.
import { lerp, zoomTo, smooth, clamp01 } from '../engine/journey.js';

// Where the marbles are at scroll s. stops: [starts coming, is close, starts leaving, is gone]
// kinds: which world each holds. fromSide: the first one rolls in from the right edge. goIn: [from, to] while we pass into the last one.
export function roll(s, stops, kinds, goIn, { half, wide }, fromSide = false) {
  const R0 = lerp(.72, .40, wide), hz = lerp(-.42, -.24, wide), orbs = [];
  stops.forEach(([a, b, c, d], i) => {
    if (s <= a || s >= d) return;
    const near = smooth((s - a) / (b - a)), far = zoomTo(26, 1, near);              // distance
    const gone = i === stops.length - 1 ? 0 : Math.pow(clamp01((s - c) / (d - c)), 1.7);   // the last one stays: we go in
    let r = R0 / far, y = hz + (-R0 - hz) / far + r;                                 // resting on the floor
    const come = fromSide && i === 0 ? half[0] * 1.2 * (1 - near) ** 1.3 : lerp(half[0] * 1.5, 0, near) / far;
    const x = come - gone * (half[0] + R0 * 1.4);
    if (i === stops.length - 1) {
      const g = Math.pow(clamp01((s - goIn[0]) / (goIn[1] - goIn[0])), 1.6);
      r = zoomTo(r, 9, g); y = lerp(y, 0, smooth(g * 2));
    }
    orbs.unshift([x, y, r, kinds[i]]);                                               // far one first
  });
  while (orbs.length < 2) orbs.push([0, 0, 0, 0]);
  return { orbs: orbs.slice(0, 2), hz, R0 };
}

export default {
  name: 'Marbles',
  shader: /* glsl */ `
uniform vec4 uOrb[2];         // x, y, radius, which world (0 river, 1 mesa, 2 next scene, 3 dawn); far one first
uniform sampler2D uInside;
// key.x: night brightness, key.y: horizon height, key.z: 0 looking in .. 1 inside
// key.w: light the last glass throws, 0 rose violet .. 1 amber
vec3 tintOf(float w) {
  return w < .5 ? vec3(.36, .52, .95) : w < 1.5 ? vec3(.95, .52, .30) : w < 2.5 ? mix(vec3(.72, .54, .80), vec3(.95, .50, .34), uKey.w) : vec3(.98, .62, .42);
}

vec3 ground(vec3 c, vec2 u, int kind) {
  for (int i = 0; i < 4; i++) {
    float z = float(i) / 3., x = u.x + T * .006 * (z + .3) + uPointer.x * .12 * z;
    float n = fbm(vec2(x * mix(2.7, 1.5, z) + z * 9. + float(kind) * 5., z * 3.));
    float top;
    vec3 near, far, edge;
    if (kind == 0) {          // a night valley with a river of light running through it
      top = mix(.10, -.52, z) + mix(.13, .20, z) * (n * 1.8 - .75);
      far = vec3(.30, .36, .62); near = vec3(.030, .055, .120); edge = vec3(.30, .62, 1.);
    } else if (kind == 3) {   // misty hills at first light
      top = mix(.06, -.50, z) + mix(.13, .20, z) * (n * 1.8 - .75);
      far = vec3(.66, .52, .60); near = vec3(.055, .150, .165); edge = vec3(1., .56, .28);
    } else {                  // flat-topped mesas, surveyed parcel by parcel
      float m = smoothstep(.40, .47, n) * .55 + smoothstep(.54, .59, n) * .45;
      top = mix(-.02, -.56, z) + mix(.30, .24, z) * m + .02 * n;
      far = vec3(.78, .46, .38); near = vec3(.200, .062, .040); edge = vec3(1., .58, .26);
    }
    float d = top - u.y;
    vec3 g = mix(far, near, pow(z, .75));
    if (kind == 1) g *= .86 + .28 * noise(vec2(x * 2., (u.y - z) * 34.));            // strata
    g += edge * exp(-max(d, 0.) / .035) * (1. - z * .55) * exp(-abs(x - .1) / .7) * .7;
    float mist = fbm(vec2(x * 2.4 - T * .06, u.y * 6. + z * 5.));
    g = mix(g, kind == 0 ? vec3(.42, .52, .86) : kind == 3 ? vec3(1., .80, .66) : vec3(1., .72, .52), smoothstep(.02, .24, d) * (1. - z) * mist * .95);
    c = mix(c, g, smoothstep(-.012, .014, d));
  }
  return c;
}
vec3 world(vec2 u, int kind) {
  u.x += uPointer.x * .10; u.y -= uPointer.y * .04;
  float cloud = fbm(vec2(u.x * 1.7 + T * .05, u.y * 5.2 + float(kind) * 7.));
  vec3 c;
  if (kind == 0) {
    c = mix(vec3(.46, .50, .86), vec3(.15, .20, .48), smoothstep(-.05, .45, u.y));
    c = mix(c, vec3(.030, .045, .130), smoothstep(.30, 1., u.y));
    c += vec3(.25, .40, .75) * smoothstep(.45, .85, cloud) * smoothstep(1., .0, u.y) * .55;
    vec2 s = u - vec2(.10, .16);
    c += vec3(.55, .75, 1.) * (.75 * exp(-length(s) / .10) + .28 * exp(-length(s) / .45));
    c = ground(c, u, 0);
    // the stream: threads of light pouring towards you
    float deep = sat((.02 - u.y) / .95), mid = .10 + .24 * sin(deep * 5. + .6) * deep;
    float wide = .015 + .26 * deep * deep, x = (u.x - mid) / wide;
    float flow = noise(vec2(x * 3.2, 3. / (deep + .12) + T * .9)) * .6 + noise(vec2(x * 8., 6. / (deep + .12) + T * 1.6)) * .4;
    c = mix(c, mix(vec3(.16, .40, .85), vec3(.90, .97, 1.), smoothstep(.40, .78, flow)), exp(-pow(abs(x), 3.)) * step(u.y, .02) * .88);
  } else if (kind == 3) {
    c = mix(vec3(1., .70, .46), vec3(.93, .56, .54), smoothstep(-.05, .28, u.y));
    c = mix(c, vec3(.42, .62, .76), smoothstep(.18, .66, u.y));
    c = mix(c, vec3(.13, .29, .50), smoothstep(.55, 1.10, u.y));
    c = mix(c, vec3(1., .86, .74), smoothstep(.50, .80, cloud) * smoothstep(.95, .1, u.y) * .75);
    vec2 s = u - vec2(.10, .15);
    c += vec3(1., .72, .42) * (.75 * exp(-length(s) / .16) + .34 * exp(-length(s) / .55));
    c = ground(c, u, 3);
  } else {
    c = mix(vec3(1., .74, .46), vec3(.98, .52, .36), smoothstep(-.05, .30, u.y));
    c = mix(c, vec3(.62, .36, .46), smoothstep(.18, .66, u.y));
    c = mix(c, vec3(.20, .16, .34), smoothstep(.55, 1.10, u.y));
    c = mix(c, vec3(1., .82, .62), smoothstep(.50, .80, cloud) * smoothstep(.95, .1, u.y) * .6);
    vec2 s = u - vec2(.10, .15);
    c += vec3(1., .72, .42) * (.75 * exp(-length(s) / .16) + .34 * exp(-length(s) / .55));
    c = ground(c, u, 1);
  }
  return c;
}
vec3 within(vec2 q, vec4 o, float bend, vec2 u) {
  if (abs(o.w - 2.) > .5) return world(u * bend, int(o.w + .5));
  float R0 = mix(.72, .40, WIDE);                                  // full size: one to one with the real scene
  vec2 s = (q - o.xy) * mix(max(R0 / o.z, 1.), 1., uKey.z) * bend / .86;
  vec2 uv = .5 + s * min(uRes.x, uRes.y) / uRes;
  return texture(uInside, 1. - abs(1. - mod(uv, 2.))).rgb;         // past the picture's edge, mirror it
}
vec4 orb(vec2 q, vec4 o, out float dust) {
  vec2 u = (q - o.xy) / o.z;
  float r = length(u), a = smoothstep(PX / o.z, -PX / o.z, r - 1.);
  dust = .02;
  if (r > 1.02 || o.z < .001) return vec4(0.);
  float z = sqrt(max(1. - r * r, 0.)), edge = pow(min(r, 1.), 7.);
  float bend = .86 + .75 * edge;
  vec3 c;
  if (r > .55) {                                                   // colour only splits near the rim
    c.r = within(q, o, bend - .115 * edge, u).r;
    c.g = within(q, o, bend, u).g;
    c.b = within(q, o, bend + .115 * edge, u).b;
  } else c = within(q, o, bend, u);
  c *= mix(1., .32, smoothstep(.78, .985, r));
  float fres = pow(1. - z, 3.4), glass = 1. - uKey.z;
  vec3 tint = min(tintOf(o.w) * 1.25, 1.);
  c += vec3(.44, .60, .95) * fres * (.30 + .60 * smoothstep(-.4, 1., dot(u, vec2(-.55, .83))));
  c += tint * fres * smoothstep(.1, 1., -u.y) * .75;
  vec2 h = rot(.65) * (u - vec2(-.46, .56));
  c += vec3(.86, .93, 1.) * exp(-pow(abs(h.x) / .24, 2.6) - pow(abs(h.y) / .050, 2.)) * .50 * glass;
  c += vec3(1., .86, .76) * gs(length((u - vec2(.50, -.62)) * vec2(1., 1.6)), .10) * .26 * glass;
  float inner = abs(o.w - 2.) > .5 ? .12 : texelFetch(uInside, ivec2(gl_FragCoord.xy), 0).a;   // the next scene's own dust
  dust = mix(.02, inner, uKey.z);
  return vec4(c, a);
}
vec3 scene(vec2 p, out float dust) {
  float hz = uKey.y, dep = hz - p.y, d;
  float air = fbm(p * 1.4 + vec2(T * .02, T * .01));
  vec3 col = vec3(.034, .040, .076) + vec3(.040, .048, .115) * air;
  dust = .12;
  if (dep < 0.) col += vec3(.090, .070, .150) * exp(dep / .16) * (.4 + air);
  else { col *= mix(.75, .30, sat(dep / .3)); dust = .02; }

  for (int i = 0; i < 2; i++) {
    vec4 o = uOrb[i];
    if (o.z < .001) continue;
    vec3 tint = tintOf(o.w);
    float r = length(p - o.xy), touch = o.y - o.z, fd = touch - p.y;
    col += tint * exp(-max(r - o.z, 0.) / (.30 * o.z)) * .24;
    if (dep > 0. && fd > 0.) {                                     // wet black floor
      vec3 sw = swell(p.x * .8, dep);
      vec2 m = vec2(p.x + sw.x * sw.z * .16, touch + fd * 1.04 + abs(sw.y) * sw.z * .30);
      vec4 g = orb(m, o, d);
      col = mix(col, g.rgb * .55, g.a * mix(.95, .15, sat(fd / (o.z * 1.1))));
    }
    vec2 k = (p - vec2(o.x, touch - .02 * o.z)) / (o.z * vec2(.62, .06));
    if (dep > 0.) col += tint * exp(-dot(k, k)) * .7;              // light focused through the glass
  }
  for (int i = 0; i < 2; i++) {
    vec4 o = uOrb[i];
    if (o.z < .001) continue;
    vec4 g = orb(p, o, d);
    col = mix(col, g.rgb, g.a);
    dust = mix(dust, d, g.a);
  }
  return col * uKey.x;
}
`,
};

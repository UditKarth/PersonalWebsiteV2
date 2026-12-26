// Shared GLSL for every section visual: the family look lives here.
// A visual supplies `vec3 scene(vec2 p, out float dust)`; the epilogue adds
// dust and film grain so all six share exactly the same surface.
//
// Coordinates: p = 0 at the focus point, y up, the SHORT side of the canvas is 1.
// So 16:9 spans x ±.89, y ±.5 and a phone spans x ±.5, y ±1.

export const prelude = /* glsl */ `#version 300 es
precision highp float;

uniform vec2  uRes;      // drawing buffer size
uniform float uTime;     // seconds
uniform float uScroll;   // -1 below the viewport, 0 centred, 1 gone above
uniform float uIntro;    // 0..1, plays once when first seen
uniform vec2  uPointer;  // smoothed, -1..1, y up
uniform vec2  uFocus;    // moves the subject, in half-viewports
uniform float uSeed;
uniform float uDpr;      // drawing-buffer pixels per CSS pixel
// Set only by engine/journey.js; zero (no effect) when a visual stands alone.
uniform vec4  uKey;      // per-scene choreography, documented where it is read
uniform float uStarOff;  // 1 when the journey draws the star itself
out vec4 outColor;

#define PI 3.14159265
#define T uTime

float PX;     // one pixel, in p units
vec2  HALF;   // half extents of the canvas, in p units
float WIDE;   // 0 portrait .. 1 landscape
float ENTER;  // 0..1 while the section arrives
float EXIT;   // 0..1 while the section leaves

float sat(float x) { return clamp(x, 0., 1.); }
float gs(float x, float w) { x /= w; return exp(-x * x); }
mat2  rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

// sine-free hashes: stable across GPUs
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec4 hash4(vec2 p) {
  vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .55;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = rot(.6) * p * 2.03 + 7.1; a *= .48; }
  return s;
}

// hue rotation about the grey axis
vec3 spin(vec3 c, float a) {
  return c * cos(a) + vec3(.577) * dot(c, vec3(.577)) * (1. - cos(a))
       + vec3(c.z - c.y, c.x - c.z, c.y - c.x) * (.577 * sin(a));
}

// Visible spectrum, 0 = red .. 1 = violet. Dispersion everywhere is made the
// same way: evaluate a light profile once per wavelength with a small offset,
// weight by spec(), divide by the sum. In-focus light stays white, edges split.
vec3 spec(float t) {
  vec3 x = 3.1 * (vec3(t) - vec3(.17, .48, .80));
  return max(1. - x * x, 0.);
}

// four-point star; returns light in rgb, opacity of the white core in a
vec4 star(vec2 p, float size, float angle, vec3 tint) {
  float tw = 1. + .10 * sin(T * 1.7 + uSeed) + .06 * sin(T * 4.3);
  vec2 a = abs(rot(angle) * p) / size;
  float r = length(p) / size;
  float w = max(.0012, PX * .75 / size);
  float ray = exp(-a.y / w) * exp(-pow(a.x / (.062 * tw), 1.5))
            + exp(-a.x / w) * exp(-pow(a.y / (.062 * tw), 1.5));
  ray += .24 * (exp(-a.y / (w * 3.)) * exp(-pow(a.x / .03, 1.5))
              + exp(-a.x / (w * 3.)) * exp(-pow(a.y / .03, 1.5)));
  float core = sat(gs(r, .0095) + .45 * gs(r, .024));
  float halo = .16 * tw / (1. + pow(r / .026, 2.));
  halo *= smoothstep(.6, .0, r);
  return vec4(tint * (ray * .85 + halo), core) * (1. - uStarOff);
}
vec3 addStar(vec3 col, vec4 s) { return mix(col, vec3(1., .985, .955), s.a) + s.rgb; }

// Water seen from just above its surface. dep = distance below the horizon.
// x: sideways tilt, y: total tilt, z: how far a tilt throws the reflection
vec3 swell(float x, float dep) {
  float z = .10 / (dep + .006);
  vec2 w = vec2(x * (z * 5. + 3.), 9. * z - 16. * dep + T * .55);
  float n1 = noise(w * vec2(.55, 1.) + vec2(T * .12, 0.)) - .5;
  float n2 = noise(w * vec2(1.7, 2.6) + vec2(-T * .22, T * .3)) - .5;
  float n3 = noise(vec2(x * 9. + T * .2, dep * 62. - T * .9)) - .5;   // close chop
  return vec3(n1, n1 * .8 + .55 * n2 + .55 * n3 * smoothstep(.05, .22, dep), dep * 1.25 + .004);
}

float FALL = 0.;   // 1: every speck waits above the frame .. 0: all in place
vec3 addDust(vec3 col, vec2 p, float density) {
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float cell = .0095 * pow(1.85, fk);
    // near layers drift, and slide against the pointer and the scroll
    float depth = .25 + fk * .25;
    vec2 q = p - uPointer * .012 * depth + vec2(T * .0011, -T * .0007) * depth;
    q.y += uScroll * .10 * depth;
    float seen = 1.;
    if (FALL > 0.) {                                 // each column drops in its own time
      float late = hash(vec2(floor(q.x / cell), 3.7 + fk));
      float t = sat((1. - FALL) * 1.7 - .7 * late);
      float drop = (1. - t) * (1. - t) * (2.1 + .5 * depth) * HALF.y;
      seen = step(-HALF.y, p.y - drop) * step(.0001, t);
      q.y -= drop;
    }
    vec2 id = floor(q / cell);
    vec4 h = hash4(id + 17.3 + fk * 41.7 + uSeed);
    vec4 g = hash4(id + 91.1 + fk * 23.9 + uSeed);
    vec2 c = (id + .25 + .5 * h.xy) * cell;
    float r = (.62 + .30 * fk + h.z * h.z * (.55 + .3 * fk)) / 1080.;
    float thin = min(1., r / (PX * .55));            // sub-pixel specks dim instead of growing
    r = max(r, PX * .55);
    float on = step(h.w, density * (.72 - .05 * fk)) * thin * thin * seen;
    float m = sat((r - length(q - c)) / PX + .5) * on;
    float tw = .72 + .28 * sin(T * (.6 + 2.2 * g.x) + g.y * 6.28);
    vec3 dc = g.z < .34 ? vec3(1., .95, .88)
            : g.z < .56 ? vec3(1., .62, .28)
            : g.z < .68 ? vec3(1., .38, .20)
            : g.z < .86 ? vec3(.45, .68, 1.)
            : g.z < .94 ? vec3(.45, .90, .95) : vec3(.52, .90, .55);
    col = mix(col, dc * (.8 + .2 * g.w), m * tw * (.62 + .1 * fk));
  }
  return col;
}

// film grain: strongest in the midtones, re-exposed 12 times a second
vec3 addGrain(vec3 col) {
  vec2 f = gl_FragCoord.xy / max(uDpr, 1.);
  float frame = mod(floor(T * 12.), 64.);
  vec2 j = vec2(frame * 17.17, frame * 9.73);
  float n = hash(floor(gl_FragCoord.xy) + j) + hash(floor(gl_FragCoord.yx) + j + 53.) - 1.;
  float m = noise(f * .85 + j) - .5;
  float l = luma(col);
  float w = .050 + .105 * smoothstep(.04, .38, l) - .070 * smoothstep(.55, .95, l);
  vec3 chroma = vec3(hash(gl_FragCoord.xy + j + 7.), 0., hash(gl_FragCoord.xy + j + 29.)) - vec3(.5, 0., .5);
  return col + (n * .66 + m * .66) * w + chroma * w * .22;
}
`;

export const epilogue = /* glsl */ `
void main() {
  float S = min(uRes.x, uRes.y);
  PX = 1. / S;
  HALF = .5 * uRes / S;
  WIDE = smoothstep(.75, 1.35, uRes.x / uRes.y);
  ENTER = min(uIntro, smoothstep(-1., -.12, uScroll));
  EXIT = smoothstep(.10, 1., uScroll);
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / S - uFocus * HALF;
  float dust = .06;
  vec3 col = scene(p, dust);
  col = max(col, 0.);
  vec3 over = max(col - .82, 0.);                    // soft shoulder, always monotonic
  col = min(col, .82) + .18 * (1. - exp(-over / .18));
  col = addDust(col, p, dust);
  outColor = vec4(addGrain(col), 1.);
}
`;

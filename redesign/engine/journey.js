// Plays several visuals as one continuous scroll on a single canvas.
//
// A journey supplies frame(s, env) -> { layers, mix, ... }: which scenes to draw
// at scroll position s (in screens), where each camera is, and how they meet.
// Scenes are drawn to textures, then joined; dust, grain and the travelling star
// are added once on top, so they never cut.
//
// Camera: scene point `look` appears at screen point `at`, magnified by `zoom`.

import { prelude } from './glsl.js';
import { adaptiveQuality } from './quality.js';

const MAX_PIXELS = 2.2e6;
const MAX_DPR = 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const sceneMain = /* glsl */ `
uniform vec4 uCam;    // at.xy, look.xy
uniform float uZoom;
uniform float uExit;
void main() {
  float S = min(uRes.x, uRes.y);
  PX = 1. / (S * uZoom);
  HALF = .5 * uRes / S;
  WIDE = smoothstep(.75, 1.35, uRes.x / uRes.y);
  ENTER = uIntro;
  EXIT = uExit;
  vec2 p = ((gl_FragCoord.xy - .5 * uRes) / S - uCam.xy) / uZoom + uCam.zw;
  float dust = .06;
  vec3 col = scene(p, dust);
  outColor = vec4(clamp(col, 0., 8.), dust);
}`;

const joinShader = /* glsl */ `
uniform sampler2D uA, uB;
uniform float uMix;
uniform vec4  uRing;      // impact xy, front radius (water space), on
uniform vec4  uStar[2];   // x, y, size, angle
uniform vec4  uTint[2];   // rgb, brightness
uniform vec2  uGlow;      // warm glow behind star 0: amount, radius
uniform float uTrail;     // streak above star 0 while it falls
uniform vec4  uShadeBox;  // centre, half size of the text on screen
uniform float uShade;
uniform float uDark;
uniform float uFall;
vec2 ground(vec2 q) { float w = 1. / max(1.12 - .80 * q.y, .28); return vec2(q.x * w, q.y * 1.75 * w); }
void main() {
  float S = min(uRes.x, uRes.y);
  PX = 1. / S;
  HALF = .5 * uRes / S;
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / S;
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uA, at, 0);
  float m = uMix;
  vec3 crest = vec3(0.);
  if (uRing.w > 0.) {                       // the next scene opens inside a spreading ring
    float r = length(ground(p) - ground(uRing.xy)), x = r - uRing.z;
    m = smoothstep(.030, -.030, x);
    vec3 sum = vec3(0.);
    for (int i = 0; i < 5; i++) { float t = float(i) / 4.; vec3 w = spec(t); crest += w * gs(x - (t - .5) * .040, .022); sum += w; }
    crest = crest / sum * vec3(.85, 1., .93) * .55 * uRing.w;
  }
  if (m > 0.) c = mix(c, texelFetch(uB, at, 0), m);
  vec3 col = c.rgb + crest;

  // quiet the picture under the text: bright light is held down, dark areas keep their look
  vec2 b = max(abs(p - uShadeBox.xy) - uShadeBox.zw, 0.);
  float quiet = uShade * exp(-dot(b, b) / .016);
  float bar = 64. * uDpr / S;                                        // and under the menu
  quiet = max(quiet, .66 * smoothstep(HALF.y - bar * 3.4, HALF.y - bar * .3, p.y));
  float l = luma(max(col, 0.));
  col *= mix(1., min(1., (.13 + .06 * l) / max(l, .001)), quiet);

  for (int i = 0; i < 2; i++) {
    float on = uTint[i].a;
    if (on <= 0.) continue;
    vec2 v = p - uStar[i].xy;
    if (i == 0) {
      col = mix(col, vec3(1., .66, .42), uGlow.x * on * exp(-pow(length(v) / uGlow.y, 1.35)));
      col += uTint[0].rgb * uTrail * gs(v.x, .0022) * smoothstep(-.004, .01, v.y) * exp(-max(v.y, 0.) / .16);
    }
    vec4 st = star(v, uStar[i].z, uStar[i].w, uTint[i].rgb);
    col = addStar(col, st * on);
  }
  col *= 1. - uDark;
  col = max(col, 0.);
  vec3 over = max(col - .82, 0.);
  col = min(col, .82) + .18 * (1. - exp(-over / .18));
  FALL = uFall;
  col = addDust(col, p, c.a * (1. - uDark) * (1. - quiet));
  outColor = vec4(addGrain(col), 1.);
}`;

const vertex = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// ---- small helpers for writing choreography
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t;
export const zoomTo = (a, b, t) => a * (b / a) ** t;      // even-feeling zoom
export const bump = (x, a, b, c, d) => smooth((x - a) / (b - a)) * (1 - smooth((x - c) / (d - c)));
export const span = s => (a, b) => smooth((s - a) / (b - a));

export class Journey {
  constructor(canvas, def, { onFrame } = {}) {
    Object.assign(this, { canvas, def, onFrame, s: 0, target: 0, time: 8, intro: 0, pointer: [0, 0], aim: [0, 0], shade: null });
    this.quality = adaptiveQuality();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.wake(); });
    addEventListener('resize', () => { this.dirty = true; this.wake(); });
    reduced.addEventListener('change', () => { this.dirty = true; this.wake(); });
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch') this.aim = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
    }, { passive: true });
    this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (this.gl) this.setup(); else this.failed = true;
    this.wake();
  }

  get still() { return reduced.matches; }

  setup() {
    const { gl } = this;
    this.float = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.programs = {};
    this.targets = null;
    this.compile('join', prelude + joinShader);
    for (const [name, def] of Object.entries(this.def.scenes)) this.compile(name, prelude + def.shader + sceneMain);
  }

  compile(name, source) {
    const { gl } = this;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    const fs = make(gl.FRAGMENT_SHADER, source);
    gl.attachShader(program, make(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    this.programs[name] = { program, fs, ready: false };
  }

  // Never blocks where the browser can compile in the background.
  use(name) {
    const { gl, parallel } = this, entry = this.programs[name];
    if (entry.broken) return null;
    if (!entry.ready) {
      if (parallel && !gl.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR)) return null;
      if (!gl.getProgramParameter(entry.program, gl.LINK_STATUS)) {
        console.error(`[journey:${name}]`, gl.getShaderInfoLog(entry.fs) || gl.getProgramInfoLog(entry.program));
        entry.broken = true;
        return null;
      }
      entry.ready = true;
      entry.u = {};
      const count = gl.getProgramParameter(entry.program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const key = gl.getActiveUniform(entry.program, i).name;
        entry.u[key.replace('[0]', '')] = gl.getUniformLocation(entry.program, key);
      }
    }
    gl.useProgram(entry.program);
    return entry.u;
  }

  resize() {
    const { gl, canvas } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = this.dpr = Math.min(devicePixelRatio, MAX_DPR, Math.sqrt(MAX_PIXELS / (w * h))) * this.quality.value;
    const bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
    if (this.targets && canvas.width === bw && canvas.height === bh) return;
    canvas.width = bw; canvas.height = bh;
    this.targets?.forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); });
    this.targets = [0, 1].map(() => {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, bw, bh, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']])
        gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    });
  }

  common(u, pointer) {
    const { gl, canvas } = this;
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform2f(u.uPointer, ...pointer);
    gl.uniform1f(u.uDpr, this.dpr);
  }

  drawLayer(layer, into, inside) {
    const { gl } = this, u = this.use(layer.scene);
    if (!u) return false;
    const gain = layer.pointer ?? 1;
    const at = layer.at ?? [0, 0], look = layer.look ?? at;
    this.common(u, this.pointer.map(v => v * gain));
    gl.uniform4f(u.uCam, ...at, ...look);
    gl.uniform1f(u.uZoom, layer.zoom ?? 1);
    gl.uniform1f(u.uIntro, layer.enter ?? 1);
    gl.uniform1f(u.uExit, layer.exit ?? 0);
    gl.uniform1f(u.uScroll, layer.scroll ?? 0);
    gl.uniform1f(u.uStarOff, layer.star ? 0 : 1);
    gl.uniform4f(u.uKey, ...(layer.key ?? [0, 0, 0, 0]));
    if (u.uOrb) gl.uniform4fv(u.uOrb, (layer.orbs ?? [[0, 0, 0, 0], [0, 0, 0, 0]]).flat());
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, inside ?? null);
    if (u.uInside) gl.uniform1i(u.uInside, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.fbo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  env() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, S = Math.min(w, h);
    return { half: [w / S / 2, h / S / 2], wide: smooth((w / h - .75) / .6), pointer: this.pointer, time: this.time, intro: 1 - (1 - this.intro) ** 3 };
  }

  draw() {
    const { gl } = this;
    this.resize();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const f = this.def.frame(this.still ? this.rest(this.s) : this.s, this.env());
    const [A, B] = this.targets;
    const [first, second] = f.layers;
    // `inside`: the first layer is seen through the second (a scene in a marble)
    if (!this.drawLayer(first, A)) return false;
    if (second && !this.drawLayer(second, B, f.inside ? A.tex : null)) return false;

    const u = this.use('join');
    if (!u) return false;
    this.common(u, this.pointer);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1);
    gl.uniform1f(u.uMix, second ? (f.inside ? 1 : f.mix ?? 0) : 0);
    gl.uniform4f(u.uRing, ...(f.ring ?? [0, 0, 0, 0]));
    gl.uniform1f(u.uScroll, f.travel ?? 0);
    const stars = [0, 1].map(i => f.stars?.[i] ?? { at: [0, 0], size: 1, angle: 0, tint: [0, 0, 0], on: 0 });
    gl.uniform4fv(u.uStar, stars.flatMap(s => [...s.at, s.size, s.angle ?? 0]));
    gl.uniform4fv(u.uTint, stars.flatMap(s => [...s.tint, s.on]));
    gl.uniform2f(u.uGlow, f.glow?.[0] ?? 0, f.glow?.[1] ?? .03);
    gl.uniform1f(u.uTrail, f.trail ?? 0);
    gl.uniform1f(u.uDark, f.dark ?? 0);
    gl.uniform1f(u.uFall, f.fall ?? 0);
    gl.uniform4f(u.uShadeBox, ...(this.shade?.box ?? [0, 0, 0, 0]));
    gl.uniform1f(u.uShade, this.shade?.amount ?? 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  // Reduced motion: no travelling. Each stretch of scroll shows one settled picture.
  rest(s) {
    const rest = this.def.rests.findLast(([from]) => s >= from)[1];
    if (rest !== this.lastRest) {
      this.lastRest = rest;
      this.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease' });
    }
    return rest;
  }

  scrollTo(s, instant) { this.target = s; if (instant) this.s = s; this.wake(); }

  wake() { if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); }

  tick(now) {
    this.raf = 0;
    const raw = now - (this.last ?? now), dt = Math.min(raw, 50) / 1000;
    this.last = now;
    this.quality.sample(raw);
    const still = this.still;
    this.s = still ? this.target : this.s + (this.target - this.s) * (1 - Math.exp(-dt * 9));
    if (Math.abs(this.target - this.s) < 1e-4) this.s = this.target;
    if (still) { this.intro = 1; this.pointer = [0, 0]; }
    else {
      this.time += dt;
      if (this.drawn) this.intro = Math.min(1, this.intro + dt / 2.4);
      const ease = 1 - Math.exp(-dt * 3.2);
      this.pointer = this.pointer.map((v, i) => v + (this.aim[i] - v) * ease);
    }
    this.onFrame?.(this.s);
    if (!this.failed && !this.lost && this.draw()) { if (!this.drawn) { this.drawn = true; this.canvas.style.opacity = 1; } this.dirty = false; }
    else this.dirty = !this.failed;
    if (!still || this.dirty) this.wake();
  }
}

// Mounts a section visual on an element and keeps it cheap:
// one shared rAF loop, nothing drawn off screen, resolution capped and adaptive.
//
//   const v = mount(el, visual, { focus: [0.35, 0] });
//   v.scroll = 0.2   // take over from automatic scroll tracking (null = automatic)
//   v.destroy()

import { prelude, epilogue } from './glsl.js';
import { adaptiveQuality } from './quality.js';

const MAX_PIXELS = 2.2e6;
const MAX_DPR = 2;
const INTRO_SECONDS = 2.4;
const UNIFORMS = ['uRes', 'uTime', 'uScroll', 'uIntro', 'uPointer', 'uFocus', 'uSeed', 'uDpr'];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Set();
const target = { x: 0, y: 0 };
const pointer = { x: 0, y: 0 };
let raf = 0;
let last = 0;
const quality = adaptiveQuality();

addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  target.x = (e.clientX / innerWidth) * 2 - 1;
  target.y = 1 - (e.clientY / innerHeight) * 2;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { target.x = target.y = 0; });
reduced.addEventListener('change', wake);
addEventListener('scroll', wake, { passive: true });

function wake() {
  if (!raf && live.size) raf = requestAnimationFrame(tick);
}

function tick(now) {
  raf = 0;
  const raw = now - last;
  const dt = Math.min(raw, 50) / 1000;
  last = now;

  quality.sample(raw);

  const ease = 1 - Math.exp(-dt * 3.2);
  pointer.x += (target.x - pointer.x) * ease;
  pointer.y += (target.y - pointer.y) * ease;

  for (const v of live) v.frame(dt);
  // Under reduced motion, only scroll and resize redraw (they call wake).
  const pending = [...live].some(v => !v.drawn);
  if (live.size && (!reduced.matches || pending)) raf = requestAnimationFrame(tick);
}

class Visual {
  constructor(host, def, { focus = [0, 0], seed = 0 } = {}) {
    Object.assign(this, { host, def, focus, seed, scroll: null, time: def.start ?? 0, intro: 0, drawn: false });
    host.style.background = def.fallback;   // what shows before, or without, WebGL

    this.resizer = new ResizeObserver(() => { this.drawn = false; wake(); });
    this.resizer.observe(host);
    // Compile a little early, draw only when actually on screen, and give the
    // context back once far away: browsers allow about 16 of them per page.
    this.near = new IntersectionObserver(entries => {
      if (!entries.at(-1).isIntersecting) this.release();
      else if (!this.gl) this.init();
    }, { rootMargin: '60% 0px' });
    this.near.observe(host);
    this.seen = new IntersectionObserver(entries => {
      if (entries.at(-1).isIntersecting) { live.add(this); this.drawn = false; wake(); } else live.delete(this);
    });
    this.seen.observe(host);
  }

  init() {
    const canvas = this.canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', this.def.alt);
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .9s ease';
    this.host.prepend(canvas);
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (this.canvas !== canvas) return;   // released on purpose
      this.program = null; this.drawn = false; canvas.style.opacity = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (this.canvas === canvas) { this.compile(); wake(); }
    });
    this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!this.gl) { this.failed = true; return; }
    this.compile();
  }

  compile() {
    const { gl } = this;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');   // goes stale on context loss
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, `#version 300 es
      void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`);
    const fs = shader(gl.FRAGMENT_SHADER, prelude + this.def.shader + epilogue);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    this.building = { program, fs };
    this.program = null;
  }

  // Non-blocking where the browser supports it, so scrolling never hitches.
  ready() {
    if (this.program) return true;
    const { gl, building, parallel } = this;
    if (!building || gl.isContextLost()) return false;
    if (parallel && !gl.getProgramParameter(building.program, parallel.COMPLETION_STATUS_KHR)) return false;
    this.building = null;
    if (!gl.getProgramParameter(building.program, gl.LINK_STATUS)) {
      console.error(`[visual:${this.def.name}]`, gl.getShaderInfoLog(building.fs) || gl.getProgramInfoLog(building.program));
      this.failed = true;
      return false;
    }
    this.program = building.program;
    gl.useProgram(this.program);
    this.u = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(this.program, n)]));
    return true;
  }

  autoScroll() {
    const r = this.host.getBoundingClientRect();
    const reach = (innerHeight + this.host.offsetHeight) / 2;
    return Math.max(-1, Math.min(1, (innerHeight / 2 - (r.top + r.height / 2)) / reach));
  }

  frame(dt) {
    if (this.failed) { this.drawn = true; return; }
    if (!this.gl) this.init();
    if (this.failed || !this.ready()) return;
    const { gl, canvas, u } = this;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, MAX_DPR, Math.sqrt(MAX_PIXELS / (w * h))) * quality.value;
    const bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    gl.viewport(0, 0, bw, bh);

    const still = reduced.matches;
    if (!still) this.time += dt;
    this.intro = still ? 1 : Math.min(1, this.intro + dt / INTRO_SECONDS);

    gl.uniform2f(u.uRes, bw, bh);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uScroll, still ? 0 : this.scroll ?? this.autoScroll());
    gl.uniform1f(u.uIntro, 1 - (1 - this.intro) ** 3);
    gl.uniform2f(u.uPointer, still ? 0 : pointer.x, still ? 0 : pointer.y);
    gl.uniform2f(u.uFocus, this.focus[0], this.focus[1]);
    gl.uniform1f(u.uSeed, this.seed);
    gl.uniform1f(u.uDpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.drawn) { this.drawn = true; canvas.style.opacity = 1; }
  }

  release() {
    const { gl, canvas } = this;
    this.gl = this.canvas = this.program = this.building = null;
    this.drawn = false;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    canvas?.remove();
  }

  destroy() {
    live.delete(this);
    this.near.disconnect(); this.seen.disconnect(); this.resizer.disconnect();
    this.release();
  }
}

export const mount = (host, def, options) => new Visual(host, def, options);

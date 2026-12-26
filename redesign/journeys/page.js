// Puts the words on a journey. Panels are ordinary HTML in reading order; each
// has a window of scroll [in, out] (in screens) during which it is on stage.
import { Journey, clamp01, smooth } from '../engine/journey.js';
import { person, work, earlier, school, lead, count, skills } from './content.js';

const versions = { a: 'Halo to Tide', b: 'Corona to Tide', c: 'Tide to Trails' };
const asked = new URLSearchParams(location.search).get('v');
const id = asked in versions ? asked : 'a';
const journey = (await import(`./${id}.js`).catch(error => {
  document.querySelector('main').innerHTML = '<p style="position:fixed;inset:96px 24px auto;max-width:36em">This version could not load one of its files. A content blocker or a stopped local server can cause this. The browser console names the file.</p>';
  throw error;
})).default;
document.body.classList.add(id);
const $ = q => document.querySelector(q);

// ---- pieces of markup
const list = items => `<ul class="points">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const link = ([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const links = l => `<div class="links">${l.join('')}</div>`;
const read = (label, slug) => `<a href="read.html?v=${id}${slug ? '#' + slug : ''}">${label}</a>`;
const resume = link(['Résumé', person.resume]), github = link(['GitHub', person.github]), linkedin = link(['LinkedIn', person.linkedin]);
const hero = `<h1>${person.name}</h1><p class="target">${person.headline}</p>${links([github, linkedin, read('Quick read')])}`;
const job = (j, ...more) => `<h2>${j.title}</h2><p class="role">${j.role}</p><p class="when">${j.when}</p>${list(j.points)}${more.length ? links(more) : ''}`;
const jobs = [job(work[0], read('Case studies', 'experience')), job(work[1], read('Case study', 'oncall-agent')),
  earlier.map(j => `<div class="brief"><h2>${j.title}</h2><p class="role">${j.role}</p><p class="when">${j.when}</p><p class="gist">${j.short}</p></div>`).join('')];
const study = `<div><h2>${school.title}</h2><p class="role">${school.role}</p><p class="when">${school.when}</p></div>${list(school.points)}`;
const facts = p => `<p class="when">${p.badge} / ${p.when}</p>`;
const projectLinks = (p, ...more) => links([read('Case study', p.slug), ...p.links.map(link), ...more]);
const card = (p, ...more) => `<article class="card"><h3>${p.title}</h3>${facts(p)}<p>${p.text}</p>${projectLinks(p, ...more)}</article>`;
const everything = read(`All ${count} projects`, 'projects');
// one project with room to say how
const spotlight = (p, ...more) => `<h2>${p.title}</h2>${facts(p)}<p class="lede">${p.text}</p>${list(p.points)}${projectLinks(p, ...more)}`;
const skillList = `<h2>Skills</h2><dl>${skills.filter(g => g.lead).map(g => `<div><dt>${g.name}</dt><dd>${g.text}</dd></div>`).join('')}</dl>`;
const contact = `<h2>Let's talk</h2><p class="lede">The fastest way to reach me is ${linkedin}.</p>${links([resume, github, link(['Writing', person.writing]), read('All projects', 'projects')])}`;

// section, classes, [in, out], html. `flow` panels carry a long run past the window.
const stages = {
  a: [
    ['home', 'hero left', [-1, .75], hero],
    ['experience', 'lower-left', [2.3, 3.35], jobs[0]],
    ['experience', 'lower-left', [3.4, 4.45], jobs[1]],
    ['experience', 'lower-left', [4.5, 5.6], jobs[2]],
    ['education', 'lower-left', [8.7, 10.3], study],
    ['projects', 'stream', [10.9, 15.3], `<div class="run">${lead.map((p, i) => card(p, ...(i === 3 ? [everything] : []))).join('')}</div>`, 'y'],
    ['skills', 'skills center', [15.2, 16.9], skillList],
    ['contact', 'contact center', [17.9, 99], contact],
  ],
  b: [
    ['home', 'hero center', [-1, .62], hero],
    ['experience', 'orb center', [2.95, 4.35], jobs[0]],
    ['experience', 'orb center', [5.55, 6.95], jobs[1]],
    ['experience', 'orb center', [8.15, 9.6], jobs[2]],
    ['education', 'low school', [10.7, 12.35], study],
    ['projects', 'low', [13.9, 15.35], card(lead[0]) + card(lead[1])],
    ['projects', 'low', [15.4, 16.85], card(lead[2]) + card(lead[3], everything)],
    ['skills', 'skills center', [18.6, 20.4], skillList],
    ['contact', 'contact center', [22.1, 99], contact],
  ],
  c: [
    ['home', 'hero center', [-1, .75], hero],
    ['experience', 'plume', [4.75, 6.3], jobs[0]],
    ['experience', 'plume', [7.25, 8.8], jobs[1]],
    ['experience', 'plume', [9.75, 11.3], jobs[2]],
    ['education', 'left school', [11.8, 13.2], study],
    ['projects', 'orb center', [15.4, 16.95], spotlight(lead[0])],
    ['projects', 'orb center', [18, 19.35], spotlight(lead[1])],
    ['projects', 'orb center', [20.4, 21.75], spotlight(lead[2])],
    ['projects', 'orb center', [22.8, 24.15], spotlight(lead[3], everything)],
    ['skills', 'skills center', [25.6, 27.4], skillList],
    ['contact', 'contact lower-left', [29.4, 99], contact],
  ],
}[id];

const main = $('main');
const panels = stages.map(([section, cls, [from, to], html, flow]) => {
  const el = document.createElement('section');
  el.className = `panel ${cls}`;
  el.innerHTML = html;
  main.append(el);
  const parts = flow ? [] : [...el.children].flatMap(c => c.matches('ul, dl') ? [...c.children] : [c]);
  return { el, section, from, to, flow, parts, run: flow && el.firstElementChild };
});

// ---- scroll position
// Choreography is timed in units; PACE is how many screens of real scrolling one unit
// takes. Smaller = stronger scroll. Every position in between still draws, so scrolling
// slowly shows just as much. The long run of cards gets more room, to stay readable.
const PACE = .42, FLOW_PACE = .70;
const legs = (() => {
  const flow = panels.find(p => p.flow), cuts = flow ? [0, flow.from, flow.to, journey.length] : [0, journey.length];
  let y = 0;
  return cuts.slice(1).map((to, i) => {
    const from = cuts[i], pace = flow && i === 1 ? FLOW_PACE : PACE, leg = { from, to, y, pace };
    y += (to - from) * pace;
    return leg;
  });
})();
const toScroll = s => { const l = legs.findLast(l => s >= l.from) ?? legs[0]; return (l.y + (s - l.from) * l.pace) * screen; };
const fromScroll = px => { const y = px / screen, l = legs.findLast(l => y >= l.y) ?? legs[0]; return l.from + (y - l.y) / l.pace; };
let screen = 1;
function measure() {
  screen = $('#sky').offsetHeight;
  $('#track').style.height = `${toScroll(journey.length) + innerHeight}px`;
  for (const p of panels) if (p.flow) {
    p.size = p.flow === 'x' ? p.run.offsetWidth : p.run.offsetHeight;
    p.view = p.flow === 'x' ? innerWidth : screen;
  }
  findAnchors();
}
const goto = (s, instant) => { scrollTo({ top: toScroll(s), behavior: 'instant' }); if (instant) sky.scrollTo(s, true); };

// where in the scroll a piece of a long run is centred
function flowAt(p, el) {
  const a = p.run.getBoundingClientRect(), b = el.getBoundingClientRect();
  const mid = p.flow === 'x' ? b.left - a.left + b.width / 2 : b.top - a.top + b.height / 2;
  return p.from + (p.view * .86 + mid - p.view / 2) / (p.view * .74 + p.size) * (p.to - p.from);
}
// where each menu link lands, in page order
let anchors = {};
function findAnchors() {
  anchors = { home: 0 };
  for (const p of panels) {
    if (!p.flow) { anchors[p.section] ??= Math.min(p.from + .75, journey.length); continue; }
    const school = p.run.querySelector('.school');
    if (school) anchors.education = flowAt(p, school);
    anchors.projects = flowAt(p, p.run.querySelector('.card'));
  }
}

// ---- on stage
function place(s) {
  let best = null;
  for (const p of panels) {
    const on = s > p.from - .05 && s < p.to + .05;
    if (on !== p.on) { p.on = on; p.el.classList.toggle('on', on); }
    if (!on) continue;
    let amount;
    if (p.flow) {
      const k = (s - p.from) / (p.to - p.from), move = p.view * .86 - k * (p.view * .74 + p.size);
      p.run.style.transform = p.flow === 'x' ? `translateX(${move}px)` : `translateY(${move}px)`;
      amount = smooth((s - p.from) / .5) * smooth((p.to - s) / .5);
    } else {
      const fade = Math.min(.42, (p.to - p.from) * .3), n = p.parts.length;
      amount = 0;
      p.parts.forEach((el, i) => {
        const lag = (i / n) * .25;
        const a = smooth((s - p.from - lag) / fade), b = 1 - smooth((s - p.to + fade) / fade);
        el.style.opacity = a * b;
        el.style.transform = sky.still ? '' : `translateY(${(1 - a) * 12}px)`;
        amount = Math.max(amount, a * b);
      });
    }
    if (!best || amount > best.amount) best = { p, amount };
  }
  shade(best);
  // a section is current from a little before its stop, but never before halfway from the last one
  const names = Object.keys(anchors);
  const now = names.findLast((n, i) => i && s >= Math.max(anchors[n] - .8, (anchors[n] + anchors[names[i - 1]]) / 2)) ?? 'home';
  if (now !== place.now) {
    place.now = now;
    for (const a of document.querySelectorAll('nav a')) a.toggleAttribute('aria-current', a.dataset.section === now);
    $('.home').style.opacity = now === 'home' ? 0 : 1;
    for (const a of document.querySelectorAll('.versus a[data-v]')) a.href = `?v=${a.dataset.v}#${now}`;
  }
}

// Tell the picture where the words are so it can go quiet behind them.
function shade(best) {
  if (!best || best.amount <= 0) { sky.shade = null; return; }
  const { p } = best, S = Math.min(innerWidth, screen), r = p.el.getBoundingClientRect();
  let [l, t, rt, b] = [r.left, r.top, r.right, r.bottom];
  if (p.flow === 'y') { t += r.height * .16; b -= r.height * .18; }
  const inset = .02;
  sky.shade = {
    box: [((l + rt) / 2 - innerWidth / 2) / S, (screen / 2 - (t + b) / 2) / S, Math.max((rt - l) / 2 / S - inset, 0), Math.max((b - t) / 2 / S - inset, 0)],
    amount: best.amount * (p.el.matches('.b .hero') ? 0 : .9),
  };
}

const sky = new Journey($('#sky'), journey, { onFrame: place });
sky.canvas.addEventListener('webglcontextlost', () => { sky.canvas.style.opacity = 0; sky.drawn = false; });

// ---- navigation
$('nav').innerHTML = ['experience', 'projects', 'skills', 'contact'].map(n => `<a href="#${n}" data-section="${n}">${n[0].toUpperCase() + n.slice(1)}</a>`).join('');
$('.act').innerHTML = `${read('Quick read')}<a class="button" href="${person.resume}" target="_blank" rel="noopener">Résumé</a>`;
$('.versus').innerHTML = Object.entries(versions).map(([v, name]) => `<a data-v="${v}" aria-label="Version ${v.toUpperCase()}: ${name}"${v === id ? ' aria-current="true"' : ''}>${v.toUpperCase()}<span>: ${name}</span></a>`).join('');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const name = a.hash.slice(1);
  history.replaceState(null, '', location.search + a.hash);
  goto(anchors[name], true);
});
// Tabbing to a link brings its moment on stage.
main.addEventListener('focusin', e => {
  const p = panels.find(p => p.el.contains(e.target));
  if (!p || !e.target.matches(':focus-visible')) return;
  if (p.flow) {
    goto(flowAt(p, e.target.closest('.card, .school')), true);
  } else if (sky.s < p.from + .5 || sky.s > p.to - .4) goto(Math.min(p.from + .75, journey.length), true);
  p.el.scrollTop = p.el.scrollLeft = 0;
});

addEventListener('scroll', () => sky.scrollTo(fromScroll(scrollY)), { passive: true });
addEventListener('resize', () => { const s = sky.target; measure(); goto(s); });
history.scrollRestoration = 'manual';
measure();
document.fonts?.ready.then(measure);
// coming back from a case study returns to the same moment
const spot = `spot-${id}`, back = location.hash === '#back' || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
addEventListener('pagehide', () => { try { sessionStorage[spot] = sky.target; } catch {} });
let saved = null;
try { saved = back ? sessionStorage[spot] : null; } catch {}
goto(saved != null ? +saved : anchors[location.hash.slice(1)] ?? 0, true);
Object.assign(window, { sky, goto, stops: () => anchors });   // for trying things in the console

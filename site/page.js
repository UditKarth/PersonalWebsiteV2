// Puts the words on a journey. Panels are ordinary HTML in reading order; each
// has a window of scroll [in, out] (in screens) during which it is on stage.
import { Journey, smooth } from '../engine/journey.js';
import journey from './journey.js';
import { person, work, earlier, school, lead, count, skills } from './content.js';

const $ = q => document.querySelector(q);

// ---- pieces of markup
const list = items => `<ul class="points">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const link = ([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const links = l => `<div class="links">${l.join('')}</div>`;
const read = (label, slug) => `<a href="read.html${slug ? '#' + slug : ''}">${label}</a>`;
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
const skillList = `<h2>Skills</h2><dl>${skills.filter(g => g.lead).map(g => `<div><dt>${g.name}</dt><dd>${g.text}</dd></div>`).join('')}</dl>`;
const contact = `<h2>Let's talk</h2><p class="lede">The fastest way to reach me is ${linkedin}.</p>${links([resume, github, link(['Writing', person.writing]), read('All projects', 'projects')])}`;

// section, classes, [in, out], html
const stages = [
  ['home', 'hero center', [-1, .62], hero],
  ['experience', 'orb center', [2.95, 4.35], jobs[0]],
  ['experience', 'orb center', [5.55, 6.95], jobs[1]],
  ['experience', 'orb center', [8.15, 9.6], jobs[2]],
  ['education', 'low school', [10.7, 12.35], study],
  ['projects', 'low', [13.9, 15.35], card(lead[0]) + card(lead[1])],
  ['projects', 'low', [15.4, 16.85], card(lead[2]) + card(lead[3], everything)],
  ['skills', 'skills center', [18.6, 20.4], skillList],
  ['contact', 'contact center', [22.1, 99], contact],
];

const main = $('main');
const panels = stages.map(([section, cls, [from, to], html]) => {
  const el = document.createElement('section');
  el.className = `panel ${cls}`;
  el.innerHTML = html;
  main.append(el);
  const parts = [...el.children].flatMap(c => c.matches('ul, dl') ? [...c.children] : [c]);
  return { el, section, from, to, parts };
});

// ---- scroll position
// Choreography is timed in units; PACE is how many screens of real scrolling one unit
// takes. Smaller = stronger scroll. Every position in between still draws, so scrolling
// slowly shows just as much.
const PACE = .42;
const toScroll = s => s * PACE * screen, fromScroll = px => px / screen / PACE;
let screen = 1;
function measure() {
  screen = $('#sky').offsetHeight;
  $('#track').style.height = `${toScroll(journey.length) + innerHeight}px`;
}
const goto = (s, instant) => { scrollTo({ top: toScroll(s), behavior: 'instant' }); if (instant) sky.scrollTo(s, true); };

// where each menu link lands, in page order
const anchors = { home: 0 };
for (const p of panels) anchors[p.section] ??= Math.min(p.from + .75, journey.length);

// ---- on stage
function place(s) {
  let best = null;
  for (const p of panels) {
    const on = s > p.from - .05 && s < p.to + .05;
    if (on !== p.on) { p.on = on; p.el.classList.toggle('on', on); }
    if (!on) continue;
    const fade = Math.min(.42, (p.to - p.from) * .3), n = p.parts.length;
    let amount = 0;
    p.parts.forEach((el, i) => {
      const lag = (i / n) * .25;
      const a = smooth((s - p.from - lag) / fade), b = 1 - smooth((s - p.to + fade) / fade);
      el.style.opacity = a * b;
      el.style.transform = sky.still ? '' : `translateY(${(1 - a) * 12}px)`;
      amount = Math.max(amount, a * b);
    });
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
  }
}

// Tell the picture where the words are so it can go quiet behind them.
function shade(best) {
  if (!best || best.amount <= 0) { sky.shade = null; return; }
  const { p } = best, S = Math.min(innerWidth, screen), r = p.el.getBoundingClientRect();
  const { left: l, top: t, right: rt, bottom: b } = r;
  const inset = .02;
  sky.shade = {
    box: [((l + rt) / 2 - innerWidth / 2) / S, (screen / 2 - (t + b) / 2) / S, Math.max((rt - l) / 2 / S - inset, 0), Math.max((b - t) / 2 / S - inset, 0)],
    amount: best.amount * (p.el.matches('.hero') ? 0 : .9),
  };
}

const sky = new Journey($('#sky'), journey, { onFrame: place });
sky.canvas.addEventListener('webglcontextlost', () => { sky.canvas.style.opacity = 0; sky.drawn = false; });

// ---- navigation
$('nav').innerHTML = ['experience', 'projects', 'skills', 'contact'].map(n => `<a href="#${n}" data-section="${n}">${n[0].toUpperCase() + n.slice(1)}</a>`).join('');
$('.act').innerHTML = `${read('Quick read')}<a class="button" href="${person.resume}" target="_blank" rel="noopener">Résumé</a>`;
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
  if (sky.s < p.from + .5 || sky.s > p.to - .4) goto(Math.min(p.from + .75, journey.length), true);
  p.el.scrollTop = p.el.scrollLeft = 0;
});

addEventListener('scroll', () => sky.scrollTo(fromScroll(scrollY)), { passive: true });
addEventListener('resize', () => { const s = sky.target; measure(); goto(s); });
history.scrollRestoration = 'manual';
measure();
// coming back from a case study returns to the same moment
const spot = 'spot', back = location.hash === '#back' || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
addEventListener('pagehide', () => { try { sessionStorage[spot] = sky.target; } catch {} });
let saved = null;
try { saved = back ? sessionStorage[spot] : null; } catch {}
goto(saved != null ? +saved : anchors[location.hash.slice(1)] ?? 0, true);
Object.assign(window, { sky, goto });   // for trying things in the console

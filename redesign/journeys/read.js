// The quick read: the whole site on one plain page. No WebGL, nothing timed to scroll.
import { person, stats, awsJob, awsStudies, earlier, school, featured, more, skills, also, posts } from './content.js';
import { diagrams } from './diagrams.js';

const asked = new URLSearchParams(location.search).get('v');
const v = ['a', 'b', 'c'].includes(asked) ? asked : 'b';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- markup. Every piece of work is the same row: title, date, one line; most open.
const out = ([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const list = items => `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const links = l => l?.length ? `<p class="links">${l.map(out).join('')}</p>` : '';
const attrs = p => `class="work" id="${p.slug}" data-badge="${p.badge ?? ''}"`;
const meta = p => `<p class="meta">${[p.badge && `<span class="badge">${p.badge}</span>`, p.when].filter(Boolean).join(' / ')}</p>`;
const head = (p, line) => `<h3>${p.title}</h3>${meta(p)}<p class="line">${line}</p>`;
const part = (name, html) => html ? `<div><h4>${name}</h4>${html}</div>` : '';
const opens = (p, line, body, open) => `<details ${attrs(p)}${open ? ' open' : ''}><summary>${head(p, line)}</summary><div class="body">${body}
  <div class="foot"><p class="meta">${p.stack}</p>${links(p.links)}</div></div></details>`;
const study = (p, i) => opens(p, p.text, `<div class="split">${diagrams[p.slug] ?? ''}<div class="cols">${part('Problem', p.problem && `<p>${p.problem}</p>`)}${part('What I built', list(p.built))}${part('Result', `<p>${p.result}</p>`)}</div></div>`, i === 0);
const role = j => `<div class="work"><h3>${j.title}</h3><p class="meta">${j.when}</p><p class="line">${j.role}</p></div>`;

const all = [...featured, ...more], works = [...awsStudies, ...earlier, ...all];
const badges = [...new Set(all.map(p => p.badge).filter(Boolean))];
const uses = skill => works.filter(w => [...w.stack.split(', '), ...w.shows ?? []].some(s => s === skill || s === also[skill]));
const names = text => text.replace(/AWS \((.*?)\)/, '$1').split(', ');
const skill = n => uses(n).length ? `<button data-skill="${n}" aria-pressed="false">${n}</button>` : `<span>${n}</span>`;

$('main').innerHTML = `
<div class="still" style="background-image:url(still-${v}.jpg)" aria-hidden="true"></div>
<div class="bar"><a class="back" href="./?v=${v}#back">Full experience</a>
  <nav aria-label="Sections">${['experience', 'projects', 'skills', 'contact'].map(s => `<a href="#${s}">${s[0].toUpperCase() + s.slice(1)}</a>`).join('')}</nav>
  <div class="act"><a class="button" href="${person.resume}" target="_blank" rel="noopener">Résumé</a></div></div>
<header class="top">
  <h1>${person.name}</h1>
  <p class="target">${person.headline}</p>
  <p class="about">${person.about}</p>
  <p class="links">${[['GitHub', person.github], ['LinkedIn', person.linkedin], ['Writing', person.writing]].map(out).join('')}</p>
</header>
<dl class="stats">${stats.map(([n, label]) => `<div><dt>${n}</dt><dd>${label}</dd></div>`).join('')}</dl>
<section id="experience"><h2>Experience</h2>
  ${role(awsJob)}
  <div class="nest">${awsStudies.map(study).join('')}
    <div class="work"><h3>Also at AWS</h3>${list(awsJob.also)}</div></div>
  ${earlier.map(j => opens(j, `${j.role}. ${j.short}`, list(j.points))).join('')}
</section>
<section id="projects"><div class="title"><h2>Projects</h2>
  <div class="filter" role="group" aria-label="Filter projects">${['', ...badges].map(b => `<button data-filter="${b}" aria-pressed="${!b}">${b || 'All'}</button>`).join('')}</div></div>
  ${featured.map(study).join('')}
  ${more.map(p => `<article ${attrs(p)}>${head(p, p.text)}${links(p.links)}</article>`).join('')}
</section>
<section id="skills"><h2>Skills</h2><p class="hint">Pick an underlined skill to see where I used it.</p>
  <dl>${skills.map(g => `<div><dt>${g.name}</dt><dd>${names(g.text).map(skill).join('')}</dd></div>`).join('')}</dl></section>
<section id="education"><h2>Education</h2>${role(school)}<div class="work plain">${list(school.points)}</div></section>
<section id="writing"><h2>Writing</h2>${posts.map(([t, when, href]) => `<div class="work"><h3>${out([t, href])}</h3><p class="meta">${when}</p></div>`).join('')}</section>
<section id="contact"><h2>Let's talk</h2><p>The fastest way to reach me is ${out(['LinkedIn', person.linkedin])}.</p>${links([['GitHub', person.github], ['Writing', person.writing]])}</section>`;

// ---- links inside the page: open the study, and undo a filter that hides it
function show(hash, focus) {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  if (el.hidden) filter('');
  if (el.matches('details')) el.open = true;
  el.scrollIntoView();
  if (focus) el.querySelector('summary, a')?.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  history.replaceState(null, '', location.search + a.hash);
  show(a.hash, a.closest('.found'));
});

// ---- section menu
const sections = $$('section');
function mark() {
  const end = scrollY + innerHeight > document.documentElement.scrollHeight - 4;
  const now = end ? 'contact' : sections.findLast(s => s.getBoundingClientRect().top < innerHeight * .4)?.id;
  for (const a of $$('nav a')) a.toggleAttribute('aria-current', a.hash === `#${now}`);
  $('.bar').classList.toggle('stuck', scrollY > 40);
}
addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);

// ---- project filter
function filter(badge) {
  for (const b of $$('[data-filter]')) b.setAttribute('aria-pressed', b.dataset.filter === badge);
  for (const p of $$('#projects .work')) p.hidden = !!badge && p.dataset.badge !== badge;
  mark();
}
$('.filter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) filter(b.dataset.filter); });

// ---- skills: mark the work that used one, and link to it
$('#skills').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true', found = on ? uses(b.dataset.skill) : [];
  for (const o of $$('[data-skill]')) o.setAttribute('aria-pressed', on && o === b);
  for (const w of $$('.work')) w.classList.toggle('hit', found.some(f => f.slug === w.id));
  $('.found')?.remove();
  if (on) b.closest('dd').insertAdjacentHTML('beforeend', `<p class="found" role="status">Used in ${found.map(f => `<a href="#${f.slug}">${f.title}</a>`).join('')}</p>`);
});

// ---- diagrams: a light runs through once when one comes into view; pointing at a part lights it
const RUN = 2600;
const parts = d => [...d.querySelectorAll('.n')];
const lit = (d, test) => parts(d).forEach(g => g.classList.toggle('lit', test(g)));
function stop(d) { cancelAnimationFrame(d.frame); d.querySelector('.light').style.opacity = 0; }
function run(d) {
  if (calm.matches) return;
  const wire = d.querySelector('.wire'), light = d.querySelector('.light'), start = performance.now();
  const length = wire?.getTotalLength();
  const step = now => {
    const k = Math.min((now - start) / RUN, 1);
    if (wire) {
      const { x, y } = wire.getPointAtLength(length * k);
      light.setAttribute('cx', x); light.setAttribute('cy', y);
      light.style.opacity = Math.min(1, k * 12, (1 - k) * 12);
    }
    lit(d, g => Math.abs(g.dataset.at - k) < .14);
    if (k < 1) d.frame = requestAnimationFrame(step);
    else lit(d, () => false);
  };
  d.frame = requestAnimationFrame(step);
}
const seen = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) if (isIntersecting) { seen.unobserve(target); run(target); }
}, { threshold: .8 });
for (const d of $$('.diagram')) {
  seen.observe(d);
  d.closest('details').addEventListener('toggle', e => { if (!e.target.open) seen.observe(d); });
  const point = e => { const g = e.target.closest('.n'); if (g) { stop(d); lit(d, o => o === g); } };
  d.addEventListener('pointerover', point);
  d.addEventListener('click', point);
  d.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') lit(d, () => false); });
}

// ---- print everything, not just what is open
let shut = [];
addEventListener('beforeprint', () => { shut = $$('details:not([open])'); for (const d of shut) d.open = true; });
addEventListener('afterprint', () => { for (const d of shut) d.open = false; });

if (location.hash) show(location.hash);
mark();

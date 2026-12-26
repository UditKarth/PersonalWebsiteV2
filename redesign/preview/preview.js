// (default)        every option, one row per section; pick favourites
// ?view=picks      scroll through your picks as the page would
// ?only=tide       one full screen; arrow keys step through the rest
import { mount } from '../engine/visual.js';
import { sections } from '../sections/index.js';

const params = new URLSearchParams(location.search);
const key = v => v.name.toLowerCase();
const all = sections.flatMap(s => s.options.map(visual => ({ section: s.id, visual })));
const only = all.findIndex(o => key(o.visual) === params.get('only'));
const view = only >= 0 ? 'solo' : params.get('view') === 'picks' ? 'scroll' : 'compare';
document.body.dataset.view = view;

const STORE = 'redesign-picks';
let picks = {};
try { picks = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* start fresh */ }
const picked = s => s.options.find(v => key(v) === picks[s.id]) ?? s.options[0];

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const mounted = window.visuals = {};   // for poking at from the console
const slide = (visual, section, ...extra) => {
  const figure = el('figure', { className: 'slide' },
    el('figcaption', {}, el('strong', { textContent: `${visual.name} · ${section}` }), el('span', { textContent: visual.story })),
    ...extra);
  return figure;
};

const nav = document.querySelector('nav');
const main = document.querySelector('main');
const link = (text, href, current) => {
  const a = el('a', { textContent: text, href });
  if (current) a.setAttribute('aria-current', 'page');
  nav.append(a);
};
if (view === 'solo') {
  const step = d => `?only=${key(all[(only + d + all.length) % all.length].visual)}`;
  link('← Previous', step(-1));
  link('Next →', step(1));
  addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') location.search = step(-1);
    if (e.key === 'ArrowRight') location.search = step(1);
    if (e.key === 'Escape') location.search = '';
  });
}
link('Compare', './', view === 'compare');
link('Your picks', '?view=picks', view === 'scroll');

if (view === 'compare') {
  for (const s of sections) {
    const row = el('div', { className: 'options' });
    main.append(el('section', { className: 'section' }, el('h2', { textContent: s.id }), row));
    const buttons = new Map();
    const refresh = () => buttons.forEach((b, v) => {
      const on = v === picked(s);
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'Picked' : 'Pick';
    });
    for (const visual of s.options) {
      const open = el('a', { href: `?only=${key(visual)}` });
      open.setAttribute('aria-label', `Open ${visual.name} full screen`);
      const pick = el('button', { type: 'button', className: 'pick', onclick() {
        picks[s.id] = key(visual);
        localStorage.setItem(STORE, JSON.stringify(picks));
        refresh();
      } });
      buttons.set(visual, pick);
      const figure = slide(visual, s.id, open, pick);
      row.append(figure);
      mounted[key(visual)] = mount(figure, visual);
      mounted[key(visual)].scroll = 0;
    }
    refresh();
  }
} else {
  const shown = view === 'solo' ? [all[only]] : sections.map(s => ({ section: s.id, visual: picked(s) }));
  for (const { section, visual } of shown) {
    const figure = slide(visual, section);
    main.append(figure);
    mounted[key(visual)] = mount(figure, visual);
  }
}

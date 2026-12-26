// Page order. Each section holds candidate visuals; the first is the current pick.
import halo from './hero/halo.js';
import corona from './hero/corona.js';
import medusa from './hero/medusa.js';
import limb from './experience/limb.js';
import strata from './experience/strata.js';
import trails from './experience/trails.js';
import ridge from './education/ridge.js';
import spiral from './education/spiral.js';
import nautilus from './education/nautilus.js';
import prism from './projects/prism.js';
import seed from './projects/seed.js';
import marble from './projects/marble.js';
import bloom from './skills/bloom.js';
import echo from './skills/echo.js';
import tide from './contact/tide.js';
import beacon from './contact/lighthouse.js';
import lanterns from './contact/lanterns.js';

export const sections = [
  { id: 'hero', options: [halo, corona, medusa] },
  { id: 'experience', options: [limb, strata, trails] },
  { id: 'education', options: [spiral, ridge, nautilus] },
  { id: 'projects', options: [prism, seed, marble] },
  { id: 'skills', options: [bloom, echo] },
  { id: 'contact', options: [tide, beacon, lanterns] },
];

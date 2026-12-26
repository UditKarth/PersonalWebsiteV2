// One drawing per case study, keyed by slug. Units: 360 wide, so text stays readable on a phone.
//   .n     a part that lights when the light passes it (at data-at, 0 to 1) or when pointed at
//   .wire  the path the light follows, if the drawing has one
//   .gold  the finding, always lit
// Numbers are to scale and come from content.js; shapes without numbers are illustrations.
const t = (x, y, text, cls = '', anchor = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${text}</text>`;
const n = (at, ...parts) => `<g class="n" data-at="${at}">${parts.join('')}</g>`;
const line = (d, cls = '') => `<path d="${d}" class="${cls}"/>`;
const box = (x, y, w, h, cls = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" class="${cls}"/>`;
const dot = (x, y, r = 3, cls = 'fill') => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const hit = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="hit"/>`;
const range = k => [...Array(k).keys()];
const draw = (h, label, ...parts) => `<svg class="diagram" viewBox="0 0 360 ${h}" role="img" aria-label="${label}">${parts.join('')}<circle class="light" r="4"/></svg>`;

// three gates in the way of a delete
const gate = (x, at, a, b) => n(at, hit(x - 38, 40, 76, 120), line(`M${x} 46V84M${x} 108V146`, 'thick'), t(x, 26, a), t(x, 40, b));
const cleanup = draw(224, 'Every account event passes three checks before a stream is deleted. An unclear answer counts as an active account, so its stream is kept.',
  range(9).map(i => dot(8 + (i % 3) * 11, 85 + Math.floor(i / 3) * 11, 2.6)).join(''),
  line('M40 96H300', 'wire'),
  gate(92, .2, 'Verify', 'the event'), gate(172, .5, 'Probe', 'the account'), gate(252, .8, 'Back up', 'metadata'),
  n(1, hit(300, 60, 60, 80), dot(320, 96, 17, 'ring gold'), line('M313 89l14 14M327 89l-14 14', 'gold'), t(320, 134, 'Delete', 'strong')),
  line('M172 146V178H196', 'dash'), line('M191 173l5 5l-5 5'), t(204, 182, 'Unclear? Keep the stream.', '', 'start'),
  t(8, 214, '360,000+ events per region per day', 'small', 'start'));

// an agent with its tools, and what it did to accuracy
const spoke = (y, at, name) => n(at, box(268, y - 15, 88, 30), t(312, y + 4, name));
const agent = draw(262, 'The agent reads a paged ticket, investigates alarms, logs and runbooks through MCP tools, and posts its analysis on the ticket. Accuracy rose from about 65 to 70 percent to about 95 percent.',
  line('M84 78H142M206 78C240 78 236 27 268 27M206 78H268M206 78C240 78 236 129 268 129'),
  line('M84 78H142M206 78C240 78 236 27 268 27C236 27 240 78 206 78M206 78H268H206C240 78 236 129 268 129', 'wire off'),
  n(0, box(4, 48, 80, 60), t(44, 71, 'Paged', 'strong'), t(44, 87, 'ticket', 'strong')),
  n(.15, dot(174, 78, 32, 'ring'), t(174, 82, 'Agent', 'strong')),
  spoke(27, .4, 'Alarms'), spoke(78, .7, 'Logs'), spoke(129, 1, 'Runbooks'), t(234, 150, 'MCP tools', 'small'),
  line('M174 110V138H44V110', 'dash'), line('M39 115l5-5l5 5'), t(109, 154, 'posts its analysis', 'small'),
  t(4, 194, 'Root-cause accuracy', 'strong', 'start'),
  line('M4 216H356', 'thick faint'), `<rect x="${4 + 352 * .65}" y="210" width="${352 * .05}" height="12" class="fill"/>`, line(`M${4 + 352 * .7} 216H${4 + 352 * .95}`, 'gold'), dot(4 + 352 * .95, 216, 6, 'fill gold'),
  t(241, 242, 'about 65 to 70%', 'small'), t(360, 242, 'about 95%', 'strong small', 'end'));

// 25 to 1, to scale, and why one channel can no longer hurt the rest
const levels = [30, 22, 44, 18, 27, 35];
const ingestion = draw(252, 'Worst-case heap per channel, before and after, drawn to scale at 25 to 1. On a shared host, each delivery group now stays under a cap.',
  t(0, 14, 'Worst-case heap per channel', 'strong', 'start'),
  n(.1, box(0, 26, 350, 24, 'soft'), t(10, 43, 'Before', 'small', 'start')),
  n(.4, `<rect x="0" y="58" width="14" height="24" rx="3" class="fill gold"/>`, t(24, 75, 'After: 25x smaller', 'small', 'start')),
  t(0, 122, 'One shared host', 'strong', 'start'), box(0, 134, 350, 90),
  n(.8, line('M10 164H340', 'dash gold'), t(340, 156, 'cap per delivery group', 'small', 'end')),
  levels.map((h, i) => `<rect x="${22 + i * 54}" y="${216 - h}" width="36" height="${h}" rx="3" class="fill ${i === 2 ? 'gold' : 'faint'}"/>`).join(''),
  t(148, 242, 'noisy channel', 'small'));

// what the offline metric said, and what the robot did
const vla = draw(236, 'Two charts in LIBERO simulation. Offline action error rose only from 0.43 to 0.54, while unseen-task success fell from 86 percent to 8.7 percent.',
  n(.05, hit(0, 0, 165, 236), t(0, 14, 'Offline error', 'strong', 'start'), t(0, 30, 'looks fine', 'small', 'start'),
    line('M12 48V188M150 48V188', 'faint'), line(`M12 ${188 - 140 * .43}L150 ${188 - 140 * .54}`), dot(12, 188 - 140 * .43), dot(150, 188 - 140 * .54),
    t(20, 188 - 140 * .43 + 22, '0.43', '', 'start'), t(142, 188 - 140 * .54 - 12, '0.54', '', 'end')),
  n(.6, hit(195, 0, 165, 236), t(195, 14, 'Unseen-task success', 'strong', 'start'), t(195, 30, 'collapses', 'small', 'start'),
    line('M207 48V188M345 48V188', 'faint'), line(`M207 ${188 - 140 * .86}L345 ${188 - 140 * .087}`, 'wire gold'), dot(207, 188 - 140 * .86, 4, 'fill gold'), dot(345, 188 - 140 * .087, 4, 'fill gold'),
    t(217, 188 - 140 * .86 - 1, '86%', '', 'start'), t(335, 180, '8.7%', '', 'end')),
  [12, 207].map(x => t(x - 12, 206, 'before', 'small', 'start') + t(x + 150, 206, 'fine-tuned', 'small', 'end')).join(''),
  t(0, 230, 'LIBERO simulation', 'small', 'start'));

// many environments, one policy, round and round
const bar = (y, name, v, cls) => t(0, y + 11, name, 'small', 'start') + `<rect x="44" y="${y}" width="${260 * v / 100}" height="14" rx="3" class="fill ${cls}"/>` + t(44 + 260 * v / 100 + 8, y + 12, `${v}%`, 'small', 'start');
const ppo = draw(258, '2,048 parallel simulated environments send experience to a PPO update, which sends back a new policy. Mean success in simulation: 99.3 percent, against 93.5 percent for Brax.',
  n(0, hit(0, 0, 150, 150), range(128).map(i => dot(8 + (i % 16) * 8.4, 42 + Math.floor(i / 16) * 8.4, 2.2)).join(''), t(71, 124, '2,048 MJX', 'strong'), t(71, 140, 'environments')),
  line('M146 52C178 26 214 26 250 52M250 92C214 118 178 118 146 92'), line('M244 45l7 8l-11 0M152 99l-7-8l11 0'),
  line('M146 52C178 26 214 26 250 52V92C214 118 178 118 146 92', 'wire off'),
  t(198, 24, 'experience', 'small'), t(198, 130, 'new policy', 'small'),
  n(.45, box(250, 44, 104, 56), t(302, 69, 'PPO update', 'strong'), t(302, 86, 'in JAX')),
  t(0, 178, 'Mean success, 3 seeds, in simulation', 'strong', 'start'), bar(192, 'Mine', 99.3, 'gold'), bar(216, 'Brax', 93.5, 'faint'),
  t(0, 252, 'MJX PandaPickCube', 'small', 'start'));

// three datasets become one policy on one arm
const pouring = draw(226, 'Three demonstration datasets merge into one ACT policy, which runs a physical SO-101 arm pouring a bottle.',
  [[32, 'Egocentric', 'pouring'], [104, 'General', 'grasping'], [176, 'Full-sequence', 'teleoperation']].map(([y, a, b], i) =>
    n(i * .12, t(0, y, a, '', 'start'), t(0, y + 15, b, '', 'start'), line(`M88 ${y + 3}C122 ${y + 3} 116 107 146 107`))).join(''),
  line('M88 107H146H222', 'wire off'), line('M206 107H222'),
  n(.6, dot(176, 107, 30, 'ring gold'), t(176, 104, 'ACT', 'strong'), t(176, 119, 'policy', 'small')),
  n(1, hit(214, 20, 146, 190),
    line('M222 186H352', 'faint'), box(234, 170, 32, 16), line('M250 170L236 108L272 60L300 74', 'thick'), dot(250, 170, 4), dot(236, 108, 4), dot(272, 60, 4),
    `<g transform="translate(312 82) rotate(-52)">${line('M-7-24V8L-3 15V24H3V15L7 8V-24Z', 'gold solid')}</g>`,
    line('M300 74l5-9M300 74l-1 11M305 65l8 3M299 85l6 6', 'thick'),
    line('M326 95C329 108 329 124 329 152', 'dash gold'), line('M316 156L320 186H338L342 156')),
  t(290, 208, 'physical SO-101', 'small'));

// the page itself: code on one side, robot on the other
const gazebo = draw(232, 'One browser tab: C++ code on the left runs through an interpreter and drives a simulated rover with LiDAR on the right.',
  box(1, 1, 358, 196), line('M1 24H359M168 24V197', 'faint'), range(3).map(i => dot(14 + i * 11, 13, 3, 'fill faint')).join(''),
  n(0, hit(1, 24, 166, 172), t(16, 46, 'C++', 'strong', 'start'),
    [[16, 62], [28, 92], [28, 56], [40, 78], [40, 44], [28, 70], [16, 20]].map(([x, w], i) => line(`M${x} ${66 + i * 17}h${w}`, i === 3 ? 'thick gold' : 'thick faint')).join('')),
  line('M124 117H262', 'wire dash gold'),
  n(1, hit(169, 24, 190, 172), t(184, 46, 'Simulated robot', 'strong', 'start'),
    [30, 52, 74].map(r => dot(264, 122, r * .86, 'ring faint')).join(''),
    range(12).map(i => { const a = i * Math.PI / 6 + .26, r = [66, 50, 60, 68, 44, 62, 67, 52, 40, 64, 58, 67][i]; return dot(264 + Math.cos(a) * r * .94, 122 + Math.sin(a) * r * .94, 2.2); }).join(''),
    box(250, 112, 28, 20, 'solid gold'), line('M253 108h7M268 108h7M253 136h7M268 136h7', 'thick')),
  t(0, 220, 'C++ interpreter', 'small', 'start'), t(360, 220, '360-degree simulated LiDAR', 'small', 'end'));

// a loop with a way out
const around = (deg, r = 66) => [180 + r * Math.cos(deg * Math.PI / 180), 108 + r * Math.sin(deg * Math.PI / 180)].map(v => +v.toFixed(1)).join(' ');
const arc = (a, b) => `M${around(a)}A66 66 0 0 1 ${around(b)}`;
const agentic = draw(236, 'The agent plans, acts, then verifies. If a check fails it recovers by planning again; if it passes, the task is done. In MuJoCo simulation.',
  line(`${arc(-62, 8)}${arc(52, 128)}`), line(arc(172, 242), 'dash gold'),
  line(`${arc(-90, 30)}A66 66 0 0 1 ${around(150)}A66 66 0 0 1 ${around(-90)}`, 'wire off'),
  n(0, dot(180, 42, 27, 'ring solid'), t(180, 46, 'Plan', 'strong'), t(216, 32, 'local Qwen model', 'small', 'start')),
  n(.33, dot(237, 141, 27, 'ring solid'), t(237, 145, 'Act', 'strong'), t(272, 138, 'vision and', 'small', 'start'), t(272, 153, 'kinematics', 'small', 'start')),
  n(.67, dot(123, 141, 27, 'ring solid'), t(123, 145, 'Verify', 'strong')),
  t(98, 78, 'recover', 'small', 'end'),
  line('M96 141H52M58 135l-6 6l6 6'), t(44, 145, 'Done', 'strong', 'end'),
  t(180, 226, 'SO-101 in MuJoCo simulation', 'small'));

// all 120 trials, one dot each
const trials = (x, at, name, fell) => n(at, hit(x, 0, 160, 190), t(x, 14, name, 'strong', 'start'),
  range(60).map(i => dot(x + 7 + (i % 10) * 15.6, 34 + Math.floor(i / 10) * 19, 5, i < fell ? 'fill gold' : 'ring faint')).join(''),
  t(x, 160, `${fell} of 60 fell`, '', 'start'));
const slip = draw(190, 'Every trial on unanticipated ice in MuJoCo simulation. Without the reflex, 46 of 60 fell. With it, 34 of 60 fell.',
  trials(0, .1, 'Without reflex', 46), trials(196, .7, 'With reflex', 34), t(0, 184, 'Unanticipated ice, MuJoCo simulation', 'small', 'start'));

export const diagrams = { cleanup, 'oncall-agent': agent, ingestion, vla, ppo, pouring, gazebo, agentic, slip };

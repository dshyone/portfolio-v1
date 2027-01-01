// Edits the values in ../tokens.css live, per breakpoint, and draws guides over the preview.
// Changes stay in this browser until "Copy CSS" is pasted over tokens.css.
const WEIGHTS = { 300: 'Light', 400: 'Regular', 700: 'Bold' };
const px = (key, label, min, max, step = 1) => ({ key, label, min, max, step, unit: 'px', css: 'px' });
const bare = (key, label, min, max, step = 1, unit = '') => ({ key, label, min, max, step, unit, css: '' });
const em = (key, label, min, max, step) => ({ key, label, min, max, step, unit: 'em', css: 'em' });
const weight = key => ({ key, label: 'Weight', options: WEIGHTS });

const GROUPS = [
  ['Grid', [bare('columns', 'Columns', 1, 16), px('gutter', 'Gutter', 0, 64), px('edge', 'Page margin', 0, 120)]],
  ['Name and role', [
    { key: 'head-flow', label: 'Layout', options: { column: 'Side by side', row: 'Stacked' } },
    px('head-gap', 'Gap between', 0, 48), px('name-size', 'Name size', 10, 40, .5), { ...weight('name-weight'), label: 'Name weight' },
    { ...em('name-tracking', 'Name spacing', -.06, .1, .005) },
    px('role-size', 'Role size', 10, 32, .5), { ...weight('role-weight'), label: 'Role weight' }, px('head-clear', 'Room on the right', 0, 400)]],
  ['Page and menu', [
    { key: 'page-show', label: 'Page name', options: { block: 'Shown', none: 'Hidden' } },
    px('page-size', 'Page size', 10, 32, .5), { ...weight('page-weight'), label: 'Page weight' },
    px('menu-size', 'Menu size', 10, 40, .5), { ...weight('menu-weight'), label: 'Menu weight' }, em('menu-tracking', 'Menu spacing', -.06, .1, .005),
    { ...px('bar-height', 'Bar height', 40, 140), only: 'phone' }, { ...px('bar-top', 'Space in bar', 0, 60), only: 'phone' },
    { ...px('bar-curve', 'Bar curve', 0, 60), only: 'phone' }, { ...px('bar-blur', 'Bar blur', 0, 60), only: 'phone' },
    { ...px('bar-opacity', 'Bar opacity', 0, 100), unit: '%', css: '%', only: 'phone' }]],
  ['Quote', [
    bare('quote-col', 'Starts on column', 1, 12), bare('quote-top', 'Space above', 0, 240, 1, 'px'),
    bare('quote-size', 'Size', 16, 96, .5, 'px'), px('quote-min', 'Never below', 12, 64), px('quote-max', 'Never above', 24, 140),
    em('quote-measure', 'Line width', 8, 30, .1), weight('quote-weight'),
    bare('quote-leading', 'Line height', .9, 1.8, .01, '×'), em('quote-tracking', 'Letter spacing', -.06, .06, .005)]],
  ['Quote credit', [px('by-top', 'Space above', 0, 80), px('by-gap', 'Gap between', 0, 32), px('by-size', 'Size', 10, 32, .5), weight('by-weight')]],
  ['Intro', [
    bare('intro-col', 'Starts on column', 1, 12), 
    { key: 'intro-place', label: 'Position', options: { 'flex-start': 'Set space from quote', 'space-between': 'Bottom of screen' } },
    // Changing the gap only means something when the intro follows the quote, so it switches Position too.
    { ...px('intro-above', 'Space from quote', 0, 400), also: { 'intro-place': 'flex-start' } }, px('intro-width', 'Width', 180, 700),
    px('intro-size', 'Size', 12, 40, .5), weight('intro-weight'), bare('intro-leading', 'Line height', .9, 2, .01, '×'),
    bare('page-bottom', 'Space at bottom', 0, 200, 1, 'px')]],
  ['Buttons', [
    px('hi-top', 'Space above', 0, 120), px('hi-size', 'Size', 12, 60, .5), weight('hi-weight'), em('hi-tracking', 'Letter spacing', -.06, .1, .005),
    px('hi-between', 'Gap between', 0, 120),
    px('arrow-gap', 'Gap to arrow', 0, 40), px('arrow-size', 'Arrow size', 8, 48)]],
  ['Work heading', [
    bare('work-top', 'Space above', 0, 240, 1, 'px'), px('label-size', 'Label size', 10, 32, .5), { ...weight('label-weight'), label: 'Label weight' },
    bare('title-col', 'Starts on column', 1, 12), { key: 'title-align', label: 'Lines up', options: { start: 'Left', end: 'Right' } },
    bare('title-size', 'Title size', 24, 320, .1, 'px'), { ...weight('title-weight'), label: 'Title weight' }]],
  ['Project', [
    bare('lead-above', 'Space above lead', 0, 300, 1, 'px'), px('lead-width', 'Lead width', 100, 700), px('lead-size', 'Lead size', 12, 40, .5), { ...weight('lead-weight'), label: 'Lead weight' },
    bare('pic-col', 'Image column', 1, 12), bare('pic-span', 'Image columns wide', 1, 12), bare('pic-top', 'Space above image', 0, 300, 1, 'px'), bare('pic-ratio', 'Image shape', .5, 3, .01, 'w/h'),
    bare('copy-col', 'Text column', 1, 12), bare('copy-over', 'Overlap on image', -80, 400, 1, 'px'), bare('copy-size', 'Text size', 16, 96, .01, 'px'), px('copy-min', 'Never below', 12, 64),
    em('copy-measure', 'Line width', 6, 30, .0001), { ...weight('copy-weight'), label: 'Text weight' }, bare('copy-leading', 'Line height', .9, 1.8, .01, '×'),
    bare('work-bottom', 'Space at bottom', 0, 300, 1, 'px')]],
  ['Lantern', [px('lantern-right', 'From right edge', 20, 400), px('lantern-rope', 'Rope length', 0, 400), px('lantern-size', 'Size', 40, 400, .1), px('mount-width', 'Ceiling mount', 0, 60)]],
];
const SHARED = [
  ['Colours', [['paper-day', 'Light background'], ['ink-day', 'Light text'], ['paper-night', 'Dark background'], ['ink-night', 'Dark text'], ['bar-day', 'Light menu bar'], ['bar-night', 'Dark menu bar'], ['pic-day', 'Light image box'], ['pic-night', 'Dark image box']].map(([key, label]) => ({ key, label, color: true }))],
  ['Lantern light', [
    bare('light-reach', 'Reach', 60, 900, 5, 'px'), bare('light-falloff', 'Fade speed', .5, 4, .05), bare('light-floor', 'Text brightness', 0, 1, .01),
    bare('light-warmth', 'Glow', 0, 1, .01), bare('light-flicker', 'Flicker', 0, 1, .05)]],
];
// Why a guide can read differently from the number typed in
const NOTES = {
  Quote: 'Size follows the screen and space above shrinks on short screens, so the guides can show less than these numbers.',
  Project: 'Text and spaces here grow with the screen, so the guides can differ from these numbers. A minus overlap leaves a gap under the image.',
  Intro: 'Changing the space from quote moves the intro up to follow the quote. Choose Bottom of screen to pin it back down.',
};
const DEVICES = {
  phone: { name: 'Phone', range: 'Under 768px wide', media: '(max-width: 767.98px)', w: 375, h: 812 },
  tablet: { name: 'Tablet', range: '768 to 1199px wide', media: '(min-width: 768px) and (max-width: 1199.98px)', w: 1024, h: 768 },
  desktop: { name: 'Desktop', range: '1200px and wider', media: '(min-width: 1200px)', w: 1440, h: 864 },
};
const STORE = 'portfolio-v1-panel';
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const frame = $('iframe'), stage = $('.stage'), device = $('.device'), guides = $('.guides'), groups = $('#groups');

const base = {};                     // what tokens.css says
let edits = { all: {}, phone: {}, tablet: {}, desktop: {} };
try { Object.assign(edits, JSON.parse(localStorage.getItem(STORE))); } catch {}
let size = { w: 1440, h: 864 }, scale = 1, active = null, win, doc, style;
const layers = { columns: true, spacing: true, type: false };
const fits = (p, scope) => !p.only || p.only === scope;
const current = () => size.w < 768 ? 'phone' : size.w < 1200 ? 'tablet' : 'desktop';
const value = (scope, key) => edits[scope][key] ?? base[scope][key];
const now = key => parseFloat(value(current(), key));
const gapSize = n => Math.abs(n - Math.round(n)) < .15 ? String(Math.round(n)) : trim(n);
const trim = (n, d = 1) => String(+n.toFixed(d));

// ---- Values
const block = (values, pad) => Object.entries(values).map(([k, v]) => `${pad}--${k}: ${v};\n`).join('');
function apply(relight) {
  for (const s in edits) for (const k in edits[s]) if (edits[s][k] === base[s][k] || !(k in base[s])) delete edits[s][k];
  style.textContent = `:root {\n${block(edits.all, '')}}\n` + Object.entries(DEVICES).map(([id, d]) => `@media ${d.media} { :root {\n${block(edits[id], '')}} }\n`).join('');
  win.refreshLantern?.(relight);
  try { localStorage.setItem(STORE, JSON.stringify(edits)); } catch {}
  const n = Object.values(edits).reduce((a, e) => a + Object.keys(e).length, 0);
  $('#status').textContent = n ? `${n} ${n === 1 ? 'change' : 'changes'} saved in this browser, not on the site yet.` : 'No changes. This matches the site.';
  $('#reset').disabled = !n;
}
function css() {
  const section = (list, scope, pad) => list.map(([title, props]) => `${pad}/* ${title} */\n` + props.filter(p => fits(p, scope)).map(p => `${pad}--${p.key}: ${value(scope, p.key)};\n`).join('')).join('');
  return `/* Every size, space and colour on the site, per breakpoint.\n   Edit here, or open /panel/, adjust, press "Copy CSS" and paste over this whole file. */\n:root {\n${section(SHARED, 'all', '  ')}}\n`
    + Object.entries(DEVICES).map(([id, d]) => `\n/* ${d.name} */\n@media ${d.media} {\n  :root {\n${section(GROUPS, id, '    ')}  }\n}\n`).join('');
}

// ---- Controls
function row(p, scope) {
  const id = `p-${p.key}`, undo = el('button', { type: 'button', className: 'undo', title: 'Undo this change', ariaLabel: `Undo ${p.label}` });
  const r = el('div', { className: 'row' }, el('label', { htmlFor: id, textContent: p.label })); r.dataset.key = p.key;
  let show;
  const commit = v => {
    Object.assign(edits[scope], { [p.key]: v }, p.also); apply(scope === 'all'); r.sync();
    for (const k in p.also) { const other = groups.querySelector(`[data-key="${k}"]`); other.show(); other.sync(); }
  };
  r.sync = () => r.classList.toggle('changed', p.key in edits[scope]);
  if (p.options) {
    const s = el('select', { id }, ...Object.entries(p.options).map(([v, t]) => el('option', { value: v, textContent: t })));
    s.onchange = () => commit(s.value); show = () => { s.value = value(scope, p.key); }; r.append(s);
  } else if (p.color) {
    const c = el('input', { id, type: 'color' }), code = el('code');
    show = () => { c.value = code.textContent = value(scope, p.key); };
    c.oninput = () => { commit(c.value); code.textContent = c.value; }; r.append(c, code);
  } else {
    const range = el('input', { type: 'range', min: p.min, max: p.max, step: p.step, ariaLabel: `${p.label} slider`, tabIndex: -1 });
    const num = el('input', { id, type: 'number', step: p.step });
    show = () => { const v = parseFloat(value(scope, p.key)); range.value = v; num.value = trim(v, 4); };
    range.oninput = () => { num.value = trim(+range.value, 4); commit(num.value + p.css); };
    num.oninput = () => { if (num.value === '' || !num.validity.valid && num.validity.badInput) return; range.value = num.value; commit(+num.value + p.css); };
    num.onblur = show;
    r.append(range, num, el('span', { className: 'unit', textContent: p.unit }));
  }
  undo.onclick = () => { delete edits[scope][p.key]; apply(scope === 'all'); show(); r.classList.remove('changed'); };
  r.append(undo); r.show = show; show(); r.sync();
  r.onpointerenter = () => { active = p.key; }; r.onpointerleave = () => { active = null; };
  r.addEventListener('focusin', () => {
    active = p.key;  // and bring its section into the preview
    const first = groups.querySelector('[data-key="work-top"]')?.closest('details'), last = first?.nextElementSibling, mine = r.closest('details');
    const sec = doc.querySelector(mine === first || mine === last ? '.work' : '.hero'), b = sec.getBoundingClientRect();
    if (scope !== 'all' && (b.bottom < size.h * .4 || b.top > size.h * .6)) win.scrollTo({ top: sec === doc.querySelector('.hero') ? 0 : win.scrollY + b.top });
  }); r.addEventListener('focusout', () => { active = null; });
  return r;
}
const shut = new Set();
function build() {
  const scope = current(), make = (list, s) => list.map(([title, props]) => {
    const d = el('details', { open: !shut.has(title) }, el('summary', { textContent: title }), el('div', {}, ...props.filter(p => fits(p, s)).map(p => row(p, s)), ...(NOTES[title] ? [el('p', { className: 'note', textContent: NOTES[title] })] : [])));
    d.ontoggle = () => shut[d.open ? 'delete' : 'add'](title); return d;
  });
  const top = groups.scrollTop;
  groups.replaceChildren(...make(GROUPS, scope), el('p', { className: 'shared', textContent: 'Shared by every breakpoint' }), ...make(SHARED, 'all'));
  groups.scrollTop = top;
  for (const b of $('#devices').children) b.ariaPressed = b.dataset.id === scope;
  $('#range').textContent = DEVICES[scope].range;
}
function resize(w, h) {
  const was = current(); size = { w, h };
  $('#w').value = w; $('#h').value = h;
  if (was !== current() || !groups.children.length) build();
  fit();
}
function fit() {
  const pad = 24, cw = stage.clientWidth, ch = stage.clientHeight;
  scale = Math.min(1, (cw - pad * 2) / size.w, (ch - pad * 2) / size.h);
  frame.style.cssText = `width:${size.w}px;height:${size.h}px;transform:scale(${scale})`;
  const w = size.w * scale, h = size.h * scale;
  device.style.cssText = `width:${w}px;height:${h}px;left:${(cw - w) / 2}px;top:${(ch - h) / 2}px`;
}

// ---- Guides, measured from the real page so they show what is there, not what was asked for
function draw() {
  requestAnimationFrame(draw);
  if (!doc?.body || document.body.classList.contains('closed')) { if (guides.firstChild) guides.replaceChildren(); last = ''; return; }
  const W = doc.documentElement.clientWidth, s = scale, out = [];
  const q = sel => doc.querySelector(sel).getBoundingClientRect();
  const on = keys => keys.includes(active) ? ' on' : '', n = v => v.toFixed(1);
  const visible = (layer, keys) => layers[layer] || keys.includes(active);
  const tag = (x, y, text, keys, cls = '', align = 0) => {
    const w = text.length * 6.1 + 8, maxX = W * s - w - 1, maxY = size.h * s - 15;
    if (y > maxY + 10 || y < -14) return;
    out.push(`<span class="tag ${cls}${on(keys)}" data-key="${keys[0]}" style="left:${n(Math.max(1, Math.min(maxX, x - w * align)))}px;top:${n(Math.max(1, Math.min(maxY, y)))}px">${text}</span>`);
  };
  // side: where the label sits relative to the line
  const v = (x, y1, y2, keys, side = 'right', extFrom) => {
    if (!visible('spacing', keys) || y2 - y1 < .5) return;
    out.push(`<i class="gap v${on(keys)}" style="left:${n(x * s)}px;top:${n(y1 * s)}px;height:${n((y2 - y1) * s)}px"></i>`);
    if (extFrom != null) out.push(`<i class="ext${on(keys)}" style="left:${n(extFrom * s)}px;top:${n(y1 * s)}px;width:${n(Math.max(0, x - extFrom) * s)}px"></i>`);
    tag(x * s + (side === 'right' ? 6 : -6), (y1 + y2) / 2 * s - 7, gapSize(y2 - y1), keys, '', side === 'right' ? 0 : 1);
  };
  const h = (y, x1, x2, keys, side = 'below') => {
    if (!visible('spacing', keys) || x2 - x1 < .5) return;
    out.push(`<i class="gap h${on(keys)}" style="top:${n(y * s)}px;left:${n(x1 * s)}px;width:${n((x2 - x1) * s)}px"></i>`);
    tag((x1 + x2) / 2 * s, y * s + (side === 'below' ? 6 : side === 'on' ? -7 : -20), gapSize(x2 - x1), keys, '', .5);
  };
  const type = (sel, r, name, keys, where, rightOf = r) => {
    if (!visible('type', keys)) return;
    const c = win.getComputedStyle(doc.querySelector(sel)), f = parseFloat(c.fontSize), ls = parseFloat(c.letterSpacing) || 0;
    out.push(`<i class="box${on(keys)}" style="left:${n(r.left * s)}px;top:${n(r.top * s)}px;width:${n(r.width * s)}px;height:${n(r.height * s)}px"></i>`);
    const text = `${name} ${WEIGHTS[c.fontWeight] ?? c.fontWeight} ${trim(f)}/${trim(parseFloat(c.lineHeight))}${ls ? ` ${trim(ls / f * 100)}%` : ''}`;
    tag(where === 'right' ? rightOf.right * s + 6 : r.left * s, where === 'above' ? r.top * s - 15 : where === 'below' ? r.bottom * s + 1 : (r.top + r.height / 2) * s - 7, text, keys, 'type');
  };

  const cols = now('columns'), gut = now('gutter'), edge = now('edge'), cw = (W - 2 * edge - (cols - 1) * gut) / cols;
  if (visible('columns', ['columns', 'gutter', 'edge', 'quote-col', 'intro-col']) && cw > 0)
    for (let i = 0; i < cols; i++) out.push(`<i class="col" style="left:${n((edge + i * (cw + gut)) * s)}px;width:${n(cw * s)}px"></i>`);

  const name = q('.top__name'), role = q('.top__role'), quote = q('.quote__text'), by = q('.quote__by'), intro = q('.intro p'), hi = q('.action'), about = q('.action + .action'), word = q('.action + .action span'), arrow = q('.action + .action img');
  const [who, job] = [...doc.querySelectorAll('.quote__by span')].map(e => e.getBoundingClientRect()), y0 = -win.scrollY, page = q('.hero').bottom;
  const stacked = role.top >= name.bottom - 1, head = Math.max(name.bottom, role.bottom);

  type('.top__name', name, 'Name', ['name-size', 'name-weight'], 'above');
  type('.top__role', role, 'Role', ['role-size', 'role-weight'], stacked ? 'below' : 'right');
  const phone = current() === 'phone', label = q('.top__page'), menu = q('.top__menu');
  if (label.width) type('.top__page', label, 'Page', ['page-size', 'page-weight'], phone ? 'above' : 'below');
  type('.top__menu', menu, 'Menu', ['menu-size', 'menu-weight', 'menu-tracking'], 'above');
  h((menu.top + menu.bottom) / 2, menu.right, W, ['edge']);
  if (phone) {
    const bar = q('.top__bar');
    v(W * .5, bar.top, bar.bottom, ['bar-height']);
    v(W * .38, bar.top, menu.top, ['bar-top']);
  }
  type('.quote__text', quote, 'Quote', ['quote-size', 'quote-weight', 'quote-leading', 'quote-tracking', 'quote-min', 'quote-max'], 'above');
  type('.quote__by', new DOMRect(by.x, by.y, Math.max(who.width, job.width), by.height), 'Credit', ['by-size', 'by-weight'], 'below');
  type('.intro p', intro, 'Intro', ['intro-size', 'intro-weight', 'intro-leading'], 'above');
  type('.action span', q('.action span'), 'Button', ['hi-size', 'hi-weight', 'hi-tracking'], 'below');

  v(name.left + 135 / s, y0, name.top, ['edge']);
  h((name.top + name.bottom) / 2, 0, name.left, ['edge']);
  if (stacked) v(name.right + 8, name.bottom, role.top, ['head-gap']);
  else h((name.top + name.bottom) / 2, name.right, role.left, ['head-gap']);
  v(quote.left + quote.width * .62, head, quote.top, ['quote-top']);
  h(quote.top + quote.height / 2, 0, quote.left, ['quote-col', 'edge'], quote.left * s > 40 ? 'on' : 'below');
  h(quote.top - 5, quote.left, quote.right, ['quote-measure'], 'on');
  v(job.right + 10, quote.bottom, by.top, ['by-top']);
  v(job.right + 10, who.bottom, job.top, ['by-gap']);
  v(intro.left + intro.width * .85, by.bottom, intro.top, ['intro-above'], 'right', job.right + 8);
  h(intro.top - 5, intro.left, intro.right, ['intro-width'], 'on');
  h(intro.top + intro.height / 2, intro.right, W, ['intro-col', 'edge'], (W - intro.right) * s > 40 ? 'on' : 'below');
  v(intro.left + intro.width * .6, intro.bottom, hi.top, ['hi-top']);
  h(about.bottom + 5, word.right, arrow.left, ['arrow-gap']);
  if (about.top < hi.bottom) h((hi.top + hi.bottom) / 2, hi.right, about.left, ['hi-between'], 'on');
  v(intro.left + intro.width * .6, about.bottom, page, ['page-bottom']);
  const work = q('.work'), lab = q('.work__label'), title = q('.work__title'), lead = q('.work__lead'), pic = q('.work__pic'), copy = q('.work__copy');
  const range = doc.createRange(); range.selectNodeContents(doc.querySelector('.work__label')); const labText = range.getBoundingClientRect();
  type('.work__label', labText, 'Label', ['label-size', 'label-weight'], 'right');
  type('.work__title', title, 'Title', ['title-size', 'title-weight', 'title-col', 'title-align'], 'below');
  type('.work__lead', lead, 'Lead', ['lead-size', 'lead-weight', 'lead-width'], phone ? 'above' : 'below');
  type('.work__copy', copy, 'Text', ['copy-size', 'copy-weight', 'copy-leading', 'copy-measure', 'copy-min'], 'below');
  v(W * .35, work.top, lab.top, ['work-top']);
  v(lead.left + lead.width * (phone ? .8 : .3), title.bottom, lead.top, ['lead-above'], 'right');
  v(pic.left + pic.width * .5, phone ? lead.bottom : lab.top, pic.top, ['pic-top']);
  h(pic.top + pic.height * .3, pic.left, pic.right, ['pic-col', 'pic-span', 'pic-ratio'], 'on');
  if (copy.top < pic.bottom) v(copy.right + 12, copy.top, pic.bottom, ['copy-over']);
  else v(pic.left + pic.width * .5, pic.bottom, copy.top, ['copy-over']);
  v(copy.left + copy.width * .8, copy.bottom, work.bottom, ['work-bottom']);
  // The lantern swings, so these use its resting place.
  const lx = W - now('lantern-right'), rope = now('lantern-rope'), ls = now('lantern-size');
  v(lx, 0, rope, ['lantern-rope'], 'left');
  v(lx - ls * .36, rope, rope + ls, ['lantern-size'], 'left');
  h(rope + ls + 8, lx, W, ['lantern-right']);
  if (visible('spacing', ['head-clear']) && active === 'head-clear') h(name.bottom + 30, W - now('head-clear'), W, ['head-clear']);

  const html = out.join('');
  if (html !== last) { guides.innerHTML = last = html; }
  guides.classList.toggle('focus', !!guides.querySelector('.on'));
}
let last = '';
guides.addEventListener('click', e => {
  const key = e.target.dataset.key; if (!key) return;
  const r = groups.querySelector(`[data-key="${key}"]`); r.closest('details').open = true;
  r.scrollIntoView({ block: 'center' }); r.querySelector('input[type=number], select')?.focus();
});

// ---- Toolbar
for (const [id, d] of Object.entries(DEVICES)) {
  const b = el('button', { type: 'button', textContent: d.name, onclick: () => resize(d.w, d.h) }); b.dataset.id = id; $('#devices').append(b);
}
for (const k of ['w', 'h']) $('#' + k).onchange = e => {
  const i = e.target, n = Math.round(Math.min(+i.max, Math.max(+i.min, +i.value || size[k]))); resize(k === 'w' ? n : size.w, k === 'h' ? n : size.h);
};
$('#layers').onclick = e => { const k = e.target.dataset.layer; if (k) e.target.ariaPressed = layers[k] = !layers[k]; };
$('#night').onclick = e => { win.lantern.toggle(); };
$('#copy').onclick = async () => {
  try { await navigator.clipboard.writeText(css()); $('#status').textContent = 'Copied. Paste it over tokens.css, or send it to Claude.'; }
  catch { $('#status').textContent = 'The browser blocked copying. Click the page and try again.'; }
};
$('#reset').onclick = () => { if (!confirm('Reset every breakpoint to what is on the site?')) return; edits = { all: {}, phone: {}, tablet: {}, desktop: {} }; apply(true); build(); };
const toggle = () => { const c = document.body.classList.toggle('closed'); $('.reopen').hidden = !c; fit(); };
$('#hide').onclick = $('.reopen').onclick = toggle;
const keys = e => { if (e.key.toLowerCase() === 'p' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input, select')) toggle(); };
addEventListener('keydown', keys);
addEventListener('resize', fit);

// ---- Start once the preview is in
function start() {
  win = frame.contentWindow; doc = frame.contentDocument;
  const sheet = [...doc.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith('/tokens.css'));
  const read = rule => Object.fromEntries([...rule.style].map(k => [k.slice(2), rule.style.getPropertyValue(k).trim()]));
  const [all, ...media] = sheet.cssRules; base.all = read(all);
  Object.keys(DEVICES).forEach((id, i) => { base[id] = read(media[i].cssRules[0]); });
  style = doc.createElement('style'); doc.head.append(style);
  win.addEventListener('keydown', keys);
  new MutationObserver(() => { $('#night').ariaPressed = doc.documentElement.classList.contains('night'); }).observe(doc.documentElement, { attributeFilter: ['class'] });
  $('#night').ariaPressed = doc.documentElement.classList.contains('night');
  groups.replaceChildren(); apply(true); resize(size.w, size.h);
}
let drawing = false;
const begin = () => { start(); if (!drawing) { drawing = true; draw(); } };
if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow.location.href !== 'about:blank') begin();
frame.addEventListener('load', begin);

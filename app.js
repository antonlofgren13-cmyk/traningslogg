/* Grunden: lagring, ikoner, haptik, flikar, fönster och svep */
const APP_VERSION = '2.0.1', APP_URL = new URL('./', location.href).href;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const WDAYS = ['sön', 'mån', 'tis', 'ons', 'tor', 'fre', 'lör'], MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
// Eget prefix: alla sidor på samma github.io-adress delar localStorage. Byt aldrig prefix eller nycklar, då försvinner allas loggar.
const PFX = 'traningslogg.';
const store = {
  get(k, d) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); return true; } catch { toast('Kunde inte spara – är lagringen full?'); return false; } }
};
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const fmt = (v, d = 1) => num(v).toLocaleString('sv', { maximumFractionDigits: d });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isoDay = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoDay(d); };
const glDay = t => { const d = new Date(t), n = Math.round((new Date().setHours(12) - new Date(t).setHours(12)) / 864e5);
  return n === 0 ? 'idag' : n === 1 ? 'igår' : `${WDAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`; };
const plural = (n, en, fler) => `${fmt(n, 0)} ${n === 1 ? en : fler}`;
// Ikoner i samma stil som SF Symbols
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  gym: svg('<path d="M8 12h8" stroke-width="2.6"/><path d="M6.9 7.6v8.8M17.1 7.6v8.8" stroke-width="3.2"/><path d="M3.2 10.2v3.6M20.8 10.2v3.6" stroke-width="2.4"/>'),
  ovn: svg('<path d="M9 6.5h11M9 12h11M9 17.5h11" stroke-width="2.2"/><path d="M4.6 6.5h.01M4.6 12h.01M4.6 17.5h.01" stroke-width="3.2"/>'),
  stat: svg('<path d="M5.5 19v-6M12 19V5M18.5 19v-9.5" stroke-width="3.4"/>'),
  mat: svg('<path d="M12 8.2c-1.6-1.2-3-1.5-4.4-1.1C5.3 7.8 4.2 10 4.4 12.6c.3 3.8 2.6 7.4 5 7.4 1 0 1.6-.5 2.6-.5s1.6.5 2.6.5c2.4 0 4.7-3.6 5-7.4.2-2.6-.9-4.8-3.2-5.5-1.4-.4-2.8-.1-4.4 1.1z" fill="currentColor"/><path d="M12 7.6c0-2 1-3.6 3-4.2"/>'),
  jag: svg('<circle cx="12" cy="8" r="3.9" fill="currentColor"/><path d="M4.8 19.6c.5-3.7 3.4-5.6 7.2-5.6s6.7 1.9 7.2 5.6z" fill="currentColor"/>'),
  trophy: svg('<path d="M8 4.5h8V10a4 4 0 0 1-8 0z"/><path d="M8 6H4.8c0 3 1.2 4.6 3.4 5M16 6h3.2c0 3-1.2 4.6-3.4 5M12 14v3.4M8.8 20h6.4l-.8-2.6H9.6z"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3.2 2"/>'),
  back: svg('<path d="M15 5.5L8.5 12 15 18.5"/>'),
  cal: svg('<rect x="4" y="5.4" width="16" height="14.6" rx="3"/><path d="M4 10h16M8.2 3.4v3M15.8 3.4v3"/>'),
  target: svg('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><path d="M12 12h.01" stroke-width="3"/>'),
  doc: svg('<rect x="5.5" y="3.8" width="13" height="16.4" rx="2.6"/><path d="M9 8.6h6M9 12h6M9 15.4h3.6"/>'),
  calc: svg('<rect x="5.5" y="3.8" width="13" height="16.4" rx="2.6"/><path d="M9 8h6"/><path d="M9 12.2h.01M12 12.2h.01M15 12.2h.01M9 15.8h.01M12 15.8h.01M15 15.8h.01" stroke-width="2.4"/>'),
  book: svg('<path d="M12 6.4C10.3 5 7.6 4.8 4.8 5.2v12.6c2.8-.4 5.5-.2 7.2 1.2 1.7-1.4 4.4-1.6 7.2-1.2V5.2C16.4 4.8 13.7 5 12 6.4zM12 6.4V19"/>'),
  scan: svg('<path d="M4 8V5.6A1.6 1.6 0 0 1 5.600 4H8M16 4h2.400A1.600 1.600 0 0 1 20 5.600V8M20 16v2.400a1.600 1.600 0 0 1-1.600 1.600H16M8 20H5.600A1.600 1.600 0 0 1 4 18.400V16M8 8.500v7M11 8.500v7M13.500 8.500v7M16 8.500v7"/>'),
  scale: svg('<rect x="4" y="4.500" width="16" height="15" rx="3.600"/><path d="M8 10.500a5 5 0 0 1 8 0l-2.600 1.800h-2.800z"/>'),
  gear: svg('<path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9"/><circle cx="15.200" cy="7.500" r="2.200"/><circle cx="8.800" cy="16.500" r="2.200"/>'),
  star: svg('<path d="M12 4.200l2.400 4.900 5.400.8-3.900 3.800.9 5.400-4.800-2.600-4.800 2.600.9-5.400-3.900-3.800 5.400-.8z"/>')
};
function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- Haptik ----------
   iPhone ger bara en tick från riktiga reglage. Därför ligger en osynlig etikett ovanpå varje knapp
   som slår om ett dolt reglage utanför skärmen. Android vibrerar vanligt. */
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const HX_SEL = 'button, summary';
function addHaptics(root = document) {
  if (!IS_IOS) return;
  root.querySelectorAll(HX_SEL).forEach(el => {
    if (el.querySelector(':scope > .hx')) return;
    const lab = document.createElement('label');
    lab.className = 'hx'; lab.setAttribute('aria-hidden', 'true');
    const sw = document.createElement('input');
    sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1;
    // Etikettens andra klick (till reglaget) ska bara ge ticken. Stoppas här och inte på dokumentet:
    // knappar som ritas om vid trycket (Active) är redan lossade, och då når klicket bara den gamla knappen
    sw.addEventListener('click', e => e.stopPropagation());
    lab.appendChild(sw);
    if (getComputedStyle(el).position === 'static') el.classList.add('hx-rel');
    el.appendChild(lab);
  });
}
let hxQueued = false;
new MutationObserver(() => {
  if (hxQueued) return; hxQueued = true;
  requestAnimationFrame(() => { hxQueued = false; addHaptics(); });
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', () => addHaptics());
// Började fingret på en knapp och drogs iväg (= scroll) ska det inte räknas som ett tryck
let hxTouch = null;
document.addEventListener('touchstart', e => {
  const t = e.touches[0];
  hxTouch = e.target.classList?.contains('hx') ? { x: t.clientX, y: t.clientY, sy: scrollY, moved: false } : null;
}, { capture: true, passive: true });
document.addEventListener('touchmove', e => {
  if (!hxTouch) return;
  const t = e.touches[0];
  if (Math.hypot(t.clientX - hxTouch.x, t.clientY - hxTouch.y) > 8) hxTouch.moved = true;
}, { capture: true, passive: true });
// Etiketten "äter" knappens egen standardfunktion – gör den åt den: skicka formulär / fäll ut <details>.
document.addEventListener('click', e => {
  const sw = e.target; if (!sw.classList?.contains('hx')) return;
  const host = sw.parentElement;
  const scrolled = hxTouch && (hxTouch.moved || Math.abs(scrollY - hxTouch.sy) > 4);
  hxTouch = null;
  if (scrolled || host.disabled) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (host.tagName === 'SUMMARY') host.parentElement.open = !host.parentElement.open;
  else if (host.type === 'submit' && host.form) setTimeout(() => host.form.requestSubmit(host), 0);
}, true);
function haptic(ms = 10) { try { if (!IS_IOS && navigator.vibrate) navigator.vibrate(ms); } catch {} }
// Android: vibration vid tryck (iPhone sköts av reglagen ovan)
document.addEventListener('click', e => { if (e.target.closest?.(HX_SEL)) haptic(); }, true);

/* ---------- Flikar och fönster ----------
   Varje flik är en egen sida (.glpage) som scrollar för sig. Det man öppnar inifrån en flik (pass, övning, livsmedel …)
   läggs som ett fönster ovanpå, utan flikrad. Svep åt höger eller pilen går tillbaka.
   PAGE[flik] och VIEW[namn] = { title, html } där html är en funktion som ger innehållet. ACT = knappar (data-act),
   INP = fält (data-inp), FORM = formulär (data-form). */
const PAGE = {}, VIEW = {}, ACT = {}, INP = {}, FORM = {};
let tab = 'gym', stack = [];
const tabEl = id => $('#p-' + id), tabBtn = id => $(`#tabbar [data-tab=${id}]`);
const topWin = () => stack.at(-1), topEl = () => topWin()?.el || tabEl(tab), isView = v => topWin()?.v === v;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
function fill(el, def, p) {
  const y = el.scrollTop, t = def.title;
  $('h1', el).textContent = typeof t === 'function' ? t(p) : t;
  $('.pgbody', el).innerHTML = def.html(p);
  def.after?.($('.pgbody', el), p);
  el.scrollTop = y; addHaptics(el);
}
function draw() {                                         // ritar om det som ligger överst
  const w = topWin();
  w ? fill(w.el, VIEW[w.v], w.p) : fill(tabEl(tab), PAGE[tab]);
  tabBtn('gym').classList.toggle('live', !!gymCur);
}
function show() {
  const on = topEl();
  $$('.glpage').forEach(el => { el.classList.toggle('on', el === on); el.inert = el !== on; });
  document.body.classList.toggle('win', !!stack.length);
}
function open(v, p = {}, glid = true) {
  document.activeElement?.blur();
  const el = document.createElement('section');
  el.className = 'glpage window'; el.dataset.view = v;
  el.innerHTML = `<div class="tvhead"><button class="round glass" data-act="back" aria-label="Tillbaka">${I.back}</button><h1></h1></div><div class="pgbody"></div>`;
  $('#pages').append(el); stack.push({ v, p, el });
  draw(); show(); if (glid) slideIn([el], 1);
}
function drop() { const w = stack.pop(); VIEW[w.v].close?.(w.p); w.el.remove(); }
function back(glid = true) { if (!stack.length) return; document.activeElement?.blur(); drop(); draw(); show(); if (glid) slideIn([topEl()], -1); }
function openOnly(v, p) { while (stack.length) drop(); fill(tabEl(tab), PAGE[tab]); open(v, p); }
function closeAll() { while (stack.length) drop(); draw(); show(); slideIn([topEl()], -1); }
ACT.back = () => back();
ACT.open = b => open(b.dataset.v, { ...b.dataset });

// Den valda flikens kapsel. Läget ligger i translate, som räknas före scale (töjningen i setTab)
function placeTab(id = tab) {
  const b = tabBtn(id), sel = $('.tabsel');
  sel.style.width = b.offsetWidth + 'px'; sel.style.translate = b.offsetLeft + 'px';
}
const markTab = id => {
  $$('#tabbar button').forEach(b => b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  placeTab(id);
};
function setTab(id, svept) {
  const old = tab;
  if (old === id) return tabEl(id).scrollTo({ top: 0, behavior: 'smooth' });   // tryck på den valda fliken = till toppen
  document.activeElement?.blur();
  tab = id; draw(); tabEl(id).scrollTop = 0; show(); markTab(id);
  if (svept) return;                                      // efter ett svep är sidan redan på plats
  const order = $$('#tabbar button');
  slideIn([tabEl(id)], order.indexOf(tabBtn(id)) > order.indexOf(tabBtn(old)) ? 1 : -1);
  if (REDUCED.matches) return;
  // Kapseln töjs lite på vägen, alltid inåt raden
  const side = b => b.offsetLeft / Math.max(1, b.parentElement.offsetWidth - b.offsetWidth) * 100 + '% 50%', a = side(tabBtn(old)), z = side(tabBtn(id));
  $('.tabsel').animate?.([{ scale: '1 1', transformOrigin: a }, { scale: '1.14 .93', transformOrigin: z }, { scale: '1 1', transformOrigin: z }], { duration: 380, easing: 'ease-out' });
}
/* Sidbyten med tryck: kort för kort glider in från det håll man går, de övre strax före de nedre.
   Tonas hela sidan på en gång tappar glaset sin oskärpa. */
let slides = [], slideRaf = 0;
const stopSlides = () => { cancelAnimationFrame(slideRaf); slides.forEach(a => a.cancel()); slides = []; };
function slideParts(roots) {
  const parts = [], walk = el => !el.matches('.glass') && el.querySelector('.glass') ? [...el.children].forEach(walk) : parts.push(el);
  roots.forEach(walk);
  return parts.map(el => [el, el.getBoundingClientRect()]).filter(([, r]) => r.width && r.bottom > 0 && r.top < innerHeight);
}
function slideIn(roots, dir) {
  stopSlides();
  if (!document.body.animate || REDUCED.matches) return;
  slideRaf = requestAnimationFrame(() => {
    slides = slideParts(roots).map(([el, r]) => el.animate([{ opacity: 0, transform: `translateX(${dir * 32}px) scale(.985)` }, { opacity: 1, offset: .55 }, { transform: 'none' }],
      { duration: 440, delay: Math.max(0, r.top) / innerHeight * 90, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' }));
  });
}
/* Svep: sidan följer fingret med nästa sida bredvid, som mellan hemskärmarna på iPhone. Släpper man långt nog eller
   med fart glider den nya sidan hela vägen in, annars tillbaka. I ett fönster betyder svep åt höger tillbaka.
   Rör sig fingret mest uppåt eller nedåt scrollar sidan som vanligt. */
let swipeDone = null;                                     // gör klart ett svep som håller på att glida på plats
{
  let g = null, block = 0;
  const sideScroll = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.matches('.glpage')) return true; return false; };
  const begin = e => {
    if (g) finish(true);                                  // ett finger till: avbryt
    swipeDone?.();
    const t = e.touches[0], el = e.target;
    if (e.touches.length > 1 || el.closest('.tabbar,.glrest') || el === document.activeElement && el.matches('input,textarea,select') || sideScroll(el)) return;
    g = { x: t.clientX, y: t.clientY, dx: 0, on: false, pts: [[e.timeStamp, t.clientX]] };
    el.addEventListener('touchend', end, { once: true });   // ritas kortet om under fingret når slutet bara elementet självt
  };
  const grab = () => {
    const win = !!stack.length, i = PAGES.indexOf(tab);
    stopSlides();
    Object.assign(g, { on: true, win, cur: topEl(), prev: win ? (stack.at(-2)?.el || tabEl(tab)) : PAGES[i - 1] && tabEl(PAGES[i - 1]), next: win ? null : PAGES[i + 1] && tabEl(PAGES[i + 1]), sides: {} });
    $('.tabsel').style.transition = 'none';
  };
  // Sidan bredvid ritas först när man drar åt dess håll
  const side = (dir, el) => {
    if (g.sides[dir]) return;
    g.sides[dir] = el; el.classList.add('side');
    if (!g.win) { const id = el.id.slice(2); fill(el, PAGE[id]); el.scrollTop = 0; }
    else if (stack.length > 1) { const w = stack.at(-2); fill(el, VIEW[w.v], w.p); }
    else { fill(el, PAGE[tab]); document.body.classList.add('winback'); }
  };
  const bar = x => [$('#tabbar'), $('.barfade')].forEach(el => el.style.translate = x == null ? '' : x + 'px');
  const place = (q, x) => {
    q.cur.style.translate = x + 'px';
    for (const [d, el] of Object.entries(q.sides)) el.style.translate = d * innerWidth + x + 'px';
    if (q.win && stack.length === 1) bar(x - innerWidth);
  };
  const move = e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) {
      if (Math.hypot(dx, dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) return void (g = null);
      grab(); g.x += Math.sign(dx) * 10;                  // börja från noll så att korten inte hoppar till
    }
    g.dx = t.clientX - g.x; g.pts.push([e.timeStamp, t.clientX]); if (g.pts.length > 6) g.pts.shift();
    const to = g.dx < 0 ? g.next : g.prev, x = to ? g.dx : g.dx * .25, k = Math.min(1, Math.abs(x) / innerWidth);   // sista fliken: trögt
    g.shown = x;
    if (to) side(g.dx < 0 ? 1 : -1, to);
    place(g, x);
    if (to && !g.win) { const a = tabBtn(tab), b = tabBtn(to.id.slice(2)); $('.tabsel').style.translate = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * k + 'px'; }
    else if (!g.win) placeTab();
  };
  const finish = cancel => {
    const q = g; g = null; if (!q?.on) return;
    block = Date.now() + 150;
    const [a, b] = [q.pts[0], q.pts.at(-1)], v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]), to = q.dx < 0 ? q.next : q.prev, shown = q.shown || 0;
    const go = !cancel && to && (Math.abs(q.dx) > innerWidth * .28 || Math.abs(q.dx) > 20 && Math.abs(v) > .35 && v * q.dx > 0);
    const mot = go ? Math.sign(q.dx) * innerWidth : 0, kvar = Math.abs(mot - shown);
    // Resten av vägen: snabbare om fingret hade fart
    const o = { duration: REDUCED.matches ? 1 : Math.round(clamp(kvar / Math.max(.9, Math.abs(v)), 200, 380)), easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'forwards' };
    const glid = (el, fr, till) => el.animate([{ translate: fr + 'px' }, { translate: till + 'px' }], o);
    const anims = [glid(q.cur, shown, mot), ...Object.entries(q.sides).map(([d, el]) => glid(el, d * innerWidth + shown, d * innerWidth + mot))];
    if (q.win && stack.length === 1) anims.push(...[$('#tabbar'), $('.barfade')].map(el => glid(el, shown - innerWidth, mot - innerWidth)));
    $('.tabsel').style.transition = '';
    if (!q.win) go ? markTab(to.id.slice(2)) : placeTab();
    const t = setTimeout(() => swipeDone?.(), o.duration);
    swipeDone = () => {                                   // framme: byt sida i samma bildruta
      clearTimeout(t); swipeDone = null;
      if (go) q.win ? back(false) : setTab(to.id.slice(2), true);
      anims.forEach(a => a.cancel());
      [q.cur, ...Object.values(q.sides)].forEach(el => { el.style.translate = ''; el.classList.remove('side'); });
      bar(null); document.body.classList.remove('winback'); show();
    };
  };
  const end = () => finish(false);
  document.addEventListener('touchstart', begin, { passive: true });
  document.addEventListener('touchmove', move, { passive: true });
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', () => finish(true), { passive: true });
  // Ett svep är aldrig ett tryck
  addEventListener('click', e => { if (e.isTrusted && Date.now() < block) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
addEventListener('resize', () => placeTab());
// När tangentbordet stängs kan iPhone lämna sidan lite förskjuten – lägg den rätt igen
document.addEventListener('focusout', () => setTimeout(() => !document.activeElement?.matches('input,textarea,select') && window.scrollTo(0, 0), 60));

document.addEventListener('click', e => {
  const t = e.target.closest?.('#tabbar button'); if (t) return setTab(t.dataset.tab);
  const b = e.target.closest?.('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b, e);
});
for (const n of ['input', 'change']) document.addEventListener(n, e => { const i = e.target; if (i.dataset?.inp) INP[i.dataset.inp]?.(i, n); });
document.addEventListener('submit', e => { e.preventDefault(); FORM[e.target.dataset.form]?.(e.target); });

/* ---------- Byggstenar ---------- */
const rowCard = (attr, icon, b, sub, end = '<span class="chev">❯</span>') => `<button class="card glass tventry" ${attr}><span class="art">${I[icon]}</span>
  <span class="tvsum"><span class="name">${b}</span><span class="meta">${sub}</span></span>${end}</button>`;
const tiles = list => `<div class="gstats tiles">${list.map(([v, l, x]) => `<span><b>${v}</b><small>${l}</small>${x || ''}</span>`).join('')}</div>`;
const seg = (act, list, val) => `<div class="seg" role="group">${list.map(([id, n]) => `<button data-act="${act}" data-id="${id}" aria-pressed="${String(id) === String(val)}">${n}</button>`).join('')}</div>`;
const meter = (v, max, cls = '') => `<span class="meter ${cls}"><i style="width:${clamp(max ? v / max * 100 : 0, 0, 100).toFixed(1)}%"></i></span>`;
const empty = t => `<div class="shopempty">${t}</div>`;
const field = (lab, attr, unit = '') => `<label class="fld"><span>${lab}</span><input autocomplete="off" ${attr}>${unit ? `<em>${unit}</em>` : ''}</label>`;
const choice = (lab, attr, list, val) => `<label class="fld"><span>${lab}</span><select ${attr}>${list.map(([v, n]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;

/* Diagram: en serie åt gången, så inget behöver förklaras med färg. Tryck eller peka visar värdet. Punkter: { l: etikett, v: värde } */
function chart(pts, { unit = '', kind = 'line', dec = 1, label = 'Diagram' } = {}) {
  if (!pts.length || pts.every(p => !p.v)) return '<div class="chart none">Inget att visa än</div>';
  const W = 320, H = 132, L = 34, B = 18, T = 10, vs = pts.map(p => p.v), bar = kind === 'bar';
  const hi = Math.max(...vs), lo = bar ? 0 : Math.min(...vs), raw = (hi - lo || hi || 1) / 3, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(k => k * mag >= raw) * mag;
  const y0 = bar ? 0 : Math.max(0, Math.floor(lo / step) * step), y1 = Math.max(y0 + step, Math.ceil(hi / step) * step);
  const n = pts.length, bw = (W - L) / n, X = i => bar ? L + bw * (i + .5) : n === 1 ? L + (W - L) / 2 : L + 8 + (W - L - 16) * i / (n - 1), Y = v => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
  let g = ''; for (let v = y0; v <= y1 + step / 2; v += step) g += `<line class="gr" x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">${v >= 1e4 ? fmt(v / 1e3) + 't' : fmt(v, 2)}</text>`;
  const every = Math.ceil(n / 6), xs = pts.map((p, i) => (n - 1 - i) % every ? '' : `<text x="${clamp(X(i), L + 8, W - 10)}" y="${H - 4}" text-anchor="middle">${esc(p.l)}</text>`).join('');
  const w = Math.min(22, bw - 2), marks = bar ? pts.map((p, i) => { const h = Math.max(0, Y(0) - Y(p.v)), r = Math.min(4, h, w / 2), x = X(i) - w / 2, y = Y(p.v);
    return p.v ? `<path class="bar" data-i="${i}" d="M${x},${Y(0)}V${y + r}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}V${Y(0)}z"/>` : ''; }).join('')
    : `<polyline class="ln" points="${pts.map((p, i) => `${X(i)},${Y(p.v)}`).join(' ')}"/><circle class="pt" cx="${X(n - 1)}" cy="${Y(vs[n - 1])}" r="4.5"/>`;
  return `<div class="chart" tabindex="0" role="img" aria-label="${esc(label)}: senast ${fmt(vs[n - 1], dec)} ${unit}, högst ${fmt(hi, dec)} ${unit}" data-kind="${kind}" data-x="${pts.map((p, i) => X(i).toFixed(1)).join()}" data-y="${pts.map(p => Y(p.v).toFixed(1)).join()}"
    data-t="${esc(JSON.stringify(pts.map(p => [`${fmt(p.v, dec)} ${unit}`.trim(), p.tip || p.l])))}"><svg viewBox="0 0 ${W} ${H}">${g}${xs}${marks}<line class="cross" y1="${T}" y2="${H - B}"/><circle class="pt hit" r="5"/></svg><div class="tip" hidden><b></b><span></span></div></div>`;
}
{
  const pick = (c, i) => {
    const xs = c.dataset.x.split(',').map(Number), ys = c.dataset.y.split(',').map(Number), t = JSON.parse(c.dataset.t), tip = $('.tip', c), k = $('svg', c).clientWidth / 320;
    i = clamp(i, 0, xs.length - 1); c.dataset.at = i; tip.hidden = false; $('b', tip).textContent = t[i][0]; $('span', tip).textContent = t[i][1];
    tip.style.left = clamp(xs[i] * k, tip.offsetWidth / 2, c.clientWidth - tip.offsetWidth / 2) + 'px';
    const line = c.dataset.kind === 'line'; c.classList.toggle('pk', line);
    if (line) { const x = $('.cross', c), h = $('.hit', c); x.setAttribute('x1', xs[i]); x.setAttribute('x2', xs[i]); h.setAttribute('cx', xs[i]); h.setAttribute('cy', ys[i]); }
    $$('.bar', c).forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  };
  const clear = c => { $('.tip', c).hidden = true; c.classList.remove('pk'); $$('.bar.on', c).forEach(b => b.classList.remove('on')); };
  const at = e => { const c = e.target.closest?.('.chart[data-x]'); if (!c) return; const r = $('svg', c).getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 320, xs = c.dataset.x.split(',').map(Number);
    pick(c, xs.reduce((b, v, i) => Math.abs(v - x) < Math.abs(xs[b] - x) ? i : b, 0)); };
  document.addEventListener('click', at);
  document.addEventListener('pointermove', e => e.pointerType === 'mouse' && at(e));
  document.addEventListener('pointerout', e => { const c = e.target.closest?.('.chart[data-x]'); if (c && e.pointerType === 'mouse' && !c.contains(e.relatedTarget)) clear(c); });
  document.addEventListener('focusout', e => e.target.matches?.('.chart[data-x]') && clear(e.target));
  document.addEventListener('keydown', e => { const c = e.target; if (!c.matches?.('.chart[data-x]') || !/^Arrow(Left|Right)$/.test(e.key)) return; pick(c, (c.dataset.at == null ? c.dataset.x.split(',').length : +c.dataset.at) + (e.key === 'ArrowLeft' ? -1 : 1)); });
}

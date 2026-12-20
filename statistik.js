/* Fliken Statistik (perioder, muskelkarta, mål, rapporter) och träningsräknarna.
   Lagring: setMal (set per muskel och vecka), malPass (pass per vecka), malLyft ([{n, kg}]) */
let stPer = 30, rapMan = 0, rapTyp = 'm';
const DAY = 864e5;
const monIso = (t = Date.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return isoDay(d); };
// Set per muskel: huvudmuskeln räknas som 1 set och medhjälparna som ett halvt
function muscleSets(passes) {
  const c = {};
  passes.forEach(p => p.ex.forEach(x => { const n = work(x.sets).length; exMuscles(x.n).forEach((m, i) => c[m] = (c[m] || 0) + (i ? n / 2 : n)); }));
  return c;
}
const setGoal = m => store.get('setMal', {})[m] ?? (['underarm', 'landrygg', 'framaxel', 'bakaxel', 'vader', 'mage'].includes(m) ? 6 : 10);
const sumUp = ps => ({ pass: ps.length, set: ps.reduce((a, p) => a + p.ex.reduce((b, x) => b + work(x.sets).length, 0), 0), vol: ps.reduce((a, p) => a + p.ex.reduce((b, x) => b + volume(x.sets), 0), 0), min: ps.reduce((a, p) => a + passMin(p), 0), pr: ps.reduce((a, p) => a + passPrs(p).length, 0) });
// Förändring mot perioden innan, alltid med pil och siffra
const diff = (a, b) => !b ? '' : `<small class="${a >= b ? 'upp' : 'ner'}">${a === b ? '±0' : `${a > b ? '▲' : '▼'} ${fmt(Math.abs(a - b) / b * 100, 0)} %`}</small>`;
const weeksBack = (n, f) => Array.from({ length: n }, (_, i) => { const a = addDays(monIso(), -7 * (n - 1 - i)), b = addDays(a, 7), ps = gymPasses().filter(p => isoDay(p.t) >= a && isoDay(p.t) < b), d = new Date(a + 'T12:00');
  return { l: `${d.getDate()}/${d.getMonth() + 1}`, v: f(ps), tip: `veckan från ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` }; });
// Veckor i rad som passmålet nåtts. Den här veckan räknas med först när målet är nått, men bryter inte
function weekStreak(goal) {
  const per = {}; gymPasses().forEach(p => { const k = monIso(p.t); (per[k] ||= new Set()).add(isoDay(p.t)); });
  let w = monIso(), n = 0; if ((per[w]?.size || 0) >= goal) n++;
  for (w = addDays(w, -7); (per[w]?.size || 0) >= goal; w = addDays(w, -7)) n++;
  return n;
}
PAGE.stat = { title: 'Statistik', html() {
  const all = gymPasses(); if (!all.length) return empty('Här visas din utveckling när du har loggat ditt första pass.') + calcLink();
  const now = Date.now(), from = stPer ? now - stPer * DAY : 0, ps = all.filter(p => p.t >= from), prev = stPer ? all.filter(p => p.t >= from - stPer * DAY && p.t < from) : [], a = sumUp(ps), b = sumUp(prev);
  const weeks = Math.max(1, (stPer || Math.ceil((now - Math.min(...all.map(p => p.t))) / DAY)) / 7), sets = muscleSets(ps), cnt = {};
  Object.keys(MUSCLES).forEach(m => { const v = (sets[m] || 0) / weeks; cnt[m] = v >= setGoal(m) ? 2 : v > 0 ? 1 : 0; });
  const wk = muscleSets(all.filter(p => isoDay(p.t) >= monIso())), goal = store.get('malPass', 3), done = new Set(all.filter(p => isoDay(p.t) >= monIso()).map(p => isoDay(p.t))).size, streak = weekStreak(goal);
  const lyft = exUsed().map(n => { const h = exHist(n), f = s => Math.max(0, ...work(s.sets).map(e1rm)), inn = h.filter(s => s.t >= from), v = Math.max(0, ...inn.map(f)), w = inn.length ? f(inn[0]) : 0; return { n, k: inn.length, v, d: v && w ? v - w : 0 }; }).filter(x => x.k && x.v).sort((x, y) => y.k - x.k || y.v - x.v).slice(0, 6);
  return `${seg('per', [[7, '7 d'], [30, '30 d'], [90, '90 d'], [365, '1 år'], [0, 'Allt']], stPer)}
    <div class="card glass pad">${tiles([[fmt(a.pass, 0), 'pass', diff(a.pass, b.pass)], [fmt(a.set, 0), 'set', diff(a.set, b.set)], [a.vol >= 1e4 ? `${fmt(a.vol / 1e3)} t` : `${fmt(a.vol, 0)} kg`, 'volym', diff(a.vol, b.vol)], [fmt(a.pr, 0), 'PR', diff(a.pr, b.pr)]])}
      ${prev.length ? '<p class="fin">Jämfört med lika lång tid innan.</p>' : ''}</div>
    <div class="card glass pad"><div class="glhead"><b>Muskler du tränat</b><span>Snitt per vecka mot ditt setmål</span></div>${glBodies(cnt)}
      <div class="glkey"><span><i class="k2"></i>nått målet</span><span><i class="k1"></i>under målet</span><span><i class="k0"></i>ingen träning</span></div></div>
    <div class="card glass pad"><div class="glhead rad"><b>Set den här veckan</b><button class="glpill" data-act="open" data-v="setmal">Ändra mål</button></div>
      <div class="mlist">${Object.keys(MUSCLES).map(m => `<div><span>${MUSCLES[m]}</span>${meter(wk[m] || 0, setGoal(m), (wk[m] || 0) >= setGoal(m) ? 'klar' : '')}<em>${fmt(wk[m] || 0)} / ${setGoal(m)}</em></div>`).join('')}</div>
      <p class="fin">Övningens huvudmuskel räknas som ett set, övriga som ett halvt.</p></div>
    ${rowCard('data-act="open" data-v="mal"', 'target', `${done} av ${goal} pass den här veckan`, streak ? `${plural(streak, 'vecka', 'veckor')} i rad på målet` : 'Mål och streak')}
    <div class="card glass pad"><div class="glhead"><b>Volym per vecka</b><span>kg × reps, senaste 12 veckorna</span></div>${chart(weeksBack(12, q => Math.round(sumUp(q).vol)), { unit: 'kg', kind: 'bar', dec: 0, label: 'Volym per vecka' })}</div>
    <div class="card glass pad"><div class="glhead"><b>Pass per vecka</b><span>Senaste 12 veckorna</span></div>${chart(weeksBack(12, q => q.length), { unit: 'pass', kind: 'bar', dec: 0, label: 'Pass per vecka' })}</div>
    ${lyft.length ? `<div class="shophead">Dina vanligaste lyft</div><div class="card glass glrec">${lyft.map(x => `<button class="glrr" data-act="ovning" data-n="${esc(x.n)}"><span><b>${esc(x.n)}</b><small>${x.k} gånger · uppskattat 1RM${Math.abs(x.d) >= .1 ? ` · ${x.d > 0 ? '▲' : '▼'} ${fmt(Math.abs(x.d))} kg` : ''}</small></span><em>${fmt(x.v)} kg</em><span class="chev">❯</span></button>`).join('')}</div>` : ''}
    ${rowCard('data-act="open" data-v="rapport"', 'doc', 'Rapporter', 'Månad för månad och år för år')}${calcLink()}`;
} };
const calcLink = () => rowCard('data-act="open" data-v="rakna"', 'calc', 'Räknare', '1RM, viktskivor och RPE');
ACT.per = b => { stPer = +b.dataset.id; draw(); };

VIEW.setmal = { title: 'Set per vecka', html: () => `<p class="glinfo">Hur många set vill du göra per muskel och vecka?</p><div class="card glass form">${Object.keys(MUSCLES).map(m => field(MUSCLES[m], `data-inp="setmal" data-m="${m}" inputmode="numeric" value="${setGoal(m)}"`, 'set')).join('')}</div>` };
INP.setmal = i => { const v = Math.round(num(i.value)); if (v > 0 && v < 60) store.set('setMal', { ...store.get('setMal', {}), [i.dataset.m]: v }); };

VIEW.mal = { title: 'Mål', html() {
  const goal = store.get('malPass', 3), rec = gymRecords(), l = store.get('malLyft', []);
  return `<div class="card glass form">${choice('Pass per vecka', 'data-inp="malpass"', [1, 2, 3, 4, 5, 6, 7].map(n => [n, n]), goal)}<div class="fld"><span>Veckor i rad</span><b>${weekStreak(goal)}</b></div></div>
    <div class="shophead">Styrkemål</div>
    ${l.map((g, i) => { const v = rec[g.n]?.kg || 0; return `<div class="card glass pad"><div class="glhead rad"><b>${esc(g.n)}</b><button class="glx" data-act="delmal" data-i="${i}" aria-label="Ta bort målet">×</button></div>${meter(v, g.kg, v >= g.kg ? 'klar' : '')}<p class="fin">${v >= g.kg ? '✓ Målet är nått: ' : ''}${fmt(v, 2)} av ${fmt(g.kg, 2)} kg</p></div>`; }).join('')}
    <form class="card glass form" data-form="nyttmal">${choice('Övning', 'name="n"', exNames().sort((a, b) => !rec[a] - !rec[b] || a.localeCompare(b, 'sv')).map(n => [n, n]), '')}${field('Vikt', 'name="kg" inputmode="decimal" placeholder="100"', 'kg')}<button class="glbtn bred">Lägg till mål</button></form>`;
} };
INP.malpass = (i, ev) => { if (ev === 'change') { store.set('malPass', +i.value); draw(); } };
FORM.nyttmal = f => { const kg = num(f.kg.value); if (!(kg > 0)) return toast('Skriv en vikt'); store.set('malLyft', [...store.get('malLyft', []), { n: f.n.value, kg }]); draw(); };
ACT.delmal = b => { store.set('malLyft', store.get('malLyft', []).filter((_, i) => i !== +b.dataset.i)); draw(); };

/* Rapport för en månad eller ett år */
VIEW.rapport = { title: 'Rapporter', html() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); if (rapTyp === 'm') d.setMonth(d.getMonth() - rapMan); else { d.setMonth(0); d.setFullYear(d.getFullYear() - rapMan); }
  const e = new Date(d); rapTyp === 'm' ? e.setMonth(e.getMonth() + 1) : e.setFullYear(e.getFullYear() + 1);
  const f = new Date(d); rapTyp === 'm' ? f.setMonth(f.getMonth() - 1) : f.setFullYear(f.getFullYear() - 1);
  const ps = gymPasses().filter(p => p.t >= +d && p.t < +e), s = sumUp(ps), q = sumUp(gymPasses().filter(p => p.t >= +f && p.t < +d)), cnt = {}, sets = muscleSets(ps), max = Math.max(0, ...Object.values(sets));
  Object.keys(MUSCLES).forEach(m => cnt[m] = !sets[m] ? 0 : sets[m] >= max / 2 ? 2 : 1);
  const ant = {}; ps.forEach(p => p.ex.forEach(x => ant[x.n] = (ant[x.n] || 0) + work(x.sets).length));
  const best = ps.flatMap(passPrs).sort((a, b) => e1rm(b) - e1rm(a)), seen = new Set(), prs = best.filter(x => !seen.has(x.n) && seen.add(x.n)).slice(0, 8);
  const pts = rapTyp === 'm' ? Array.from({ length: Math.round((e - d) / DAY) }, (_, i) => { const k = isoDay(+d + i * DAY + DAY / 2); return { l: i + 1, v: ps.filter(p => isoDay(p.t) === k).reduce((a, p) => a + sumUp([p]).set, 0), tip: `${i + 1} ${MONTHS[d.getMonth()]}` }; })
    : MONTHS.map((m, i) => ({ l: m.slice(0, 3), v: ps.filter(p => new Date(p.t).getMonth() === i).length, tip: m }));
  return `${seg('raptyp', [['m', 'Månad'], ['y', 'År']], rapTyp)}<div class="bladdra"><button class="round glass" data-act="rap" data-d="1" aria-label="Föregående">‹</button><b>${rapTyp === 'm' ? MONTHS[d.getMonth()] + ' ' : ''}${d.getFullYear()}</b><button class="round glass" data-act="rap" data-d="-1" aria-label="Nästa" ${rapMan ? '' : 'disabled'}>›</button></div>
    ${ps.length ? `<div class="card glass pad">${tiles([[s.pass, 'pass', diff(s.pass, q.pass)], [fmt(s.set, 0), 'set', diff(s.set, q.set)], [`${fmt(s.vol / 1e3)} t`, 'volym', diff(s.vol, q.vol)], [hm(s.min), 'tid', diff(s.min, q.min)]])}${q.pass ? `<p class="fin">Jämfört med hela ${rapTyp === 'm' ? 'månaden' : 'året'} innan.</p>` : ''}</div>
    <div class="card glass pad"><div class="glhead"><b>${rapTyp === 'm' ? 'Set per dag' : 'Pass per månad'}</b></div>${chart(pts, { unit: rapTyp === 'm' ? 'set' : 'pass', kind: 'bar', dec: 0, label: 'Rapport' })}</div>
    <div class="card glass pad"><div class="glhead"><b>Muskler</b></div>${glBodies(cnt)}<div class="glkey"><span><i class="k2"></i>mest</span><span><i class="k1"></i>mindre</span><span><i class="k0"></i>ingen</span></div></div>
    ${prs.length ? `<div class="card glass pad guld"><div class="glhead"><b>Rekord</b><span>${s.pr} totalt</span></div>${prs.map(x => `<div class="glrr"><span><b>${esc(x.n)}</b><small>${x.pr}</small></span><em>${x.kg ? `${fmt(x.kg, 2)} kg × ` : ''}${fmt(x.reps)}${x.kg ? '' : ' reps'}</em></div>`).join('')}</div>` : ''}
    <div class="card glass pad"><div class="glhead"><b>Mest körda övningar</b></div>${Object.entries(ant).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, k]) => `<button class="glrr" data-act="ovning" data-n="${esc(n)}"><span><b>${esc(n)}</b></span><em>${k} set</em><span class="chev">❯</span></button>`).join('')}</div>` : empty('Inga pass den här perioden.')}`;
}, close: () => { rapMan = 0; } };
ACT.raptyp = b => { rapTyp = b.dataset.id; rapMan = 0; draw(); };
ACT.rap = b => { rapMan = Math.max(0, rapMan + +b.dataset.d); draw(); };

/* Räknare */
const RK = { kg: '100', reps: '5', mal: '100', stang: '20', rkg: '100', rreps: '5', rpe: '8' };
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25], PLATE_H = { 25: 62, 20: 62, 15: 54, 10: 46, 5: 36, 2.5: 28, 1.25: 22 };
function plates(total, bar) { let left = (total - bar) / 2; const out = []; for (const p of PLATES) while (left >= p - 1e-9) { out.push(p); left -= p; } return { out, rest: Math.round(left * 200) / 100 }; }
const raknaOut = {
  rm() { const one = num(RK.reps) === 1 ? num(RK.kg) : num(RK.kg) * (1 + num(RK.reps) / 30); if (!(one > 0)) return ''; return `<div class="stor">${fmt(one)} kg</div><div class="rmgrid">${[1, 2, 3, 5, 8, 10, 12].map(r => { const v = r === 1 ? one : one / (1 + r / 30); return `<span><small>${r} ${r === 1 ? 'rep' : 'reps'}</small><b>${fmt(v)} kg</b><small>${fmt(v / one * 100, 0)} %</small></span>`; }).join('')}</div>`; },
  skiv() { const t = num(RK.mal), b = num(RK.stang); if (t < b) return '<p class="fin">Vikten är lägre än stången.</p>'; const { out, rest } = plates(t, b);
    return `<div class="stang"><i class="st"></i>${out.map(p => `<i class="sk" style="height:${PLATE_H[p]}px"><b>${fmt(p, 2)}</b></i>`).join('')}<i class="st kort"></i></div><p class="fin">${out.length ? `Per sida: ${out.map(p => fmt(p, 2)).join(' + ')} kg` : 'Bara stången'}${rest ? ` · ${fmt(rest, 2)} kg går inte att lägga på` : ''}</p>`; },
  rpe() { const rir = 10 - num(RK.rpe), r = num(RK.rreps) + rir, one = num(RK.rkg) * (r <= 1 ? 1 : 1 + r / 30); if (!(one > 0) || rir < 0 || rir > 9) return '<p class="fin">RPE går från 1 till 10.</p>'; return `<div class="stor">${fmt(one)} kg</div><p class="fin">Uppskattat 1RM. RPE ${fmt(RK.rpe)} betyder att du hade ungefär ${plural(Math.round(rir), 'rep', 'reps')} kvar.</p>`; }
};
VIEW.rakna = { title: 'Räknare', html: () => `
  <div class="card glass pad"><div class="glhead"><b>1RM</b><span>Vad du borde klara en gång</span></div><div class="form tva">${field('Vikt', `data-inp="rk" data-k="kg" data-o="rm" inputmode="decimal" value="${RK.kg}"`, 'kg')}${field('Reps', `data-inp="rk" data-k="reps" data-o="rm" inputmode="numeric" value="${RK.reps}"`)}</div><div id="rk-rm">${raknaOut.rm()}</div></div>
  <div class="card glass pad"><div class="glhead"><b>Viktskivor</b><span>Vad du lägger på varje sida</span></div><div class="form tva">${field('Totalt', `data-inp="rk" data-k="mal" data-o="skiv" inputmode="decimal" value="${RK.mal}"`, 'kg')}${field('Stång', `data-inp="rk" data-k="stang" data-o="skiv" inputmode="decimal" value="${RK.stang}"`, 'kg')}</div><div id="rk-skiv">${raknaOut.skiv()}</div></div>
  <div class="card glass pad"><div class="glhead"><b>RPE</b><span>1RM utan att köra till stopp</span></div><div class="form tva">${field('Vikt', `data-inp="rk" data-k="rkg" data-o="rpe" inputmode="decimal" value="${RK.rkg}"`, 'kg')}${field('Reps', `data-inp="rk" data-k="rreps" data-o="rpe" inputmode="numeric" value="${RK.rreps}"`)}${field('RPE', `data-inp="rk" data-k="rpe" data-o="rpe" inputmode="decimal" value="${RK.rpe}"`)}</div><div id="rk-rpe">${raknaOut.rpe()}</div></div>` };
INP.rk = i => { RK[i.dataset.k] = i.value; $('#rk-' + i.dataset.o).innerHTML = raknaOut[i.dataset.o](); };

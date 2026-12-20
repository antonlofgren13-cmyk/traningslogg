/* Träning: pass, mallar, historik, rekord och sidan för varje övning.
   Lagring: gymPass (avslutade pass), gymCur (pågående), gymTpl (mallar), gymEx (egna övningar), exNote (anteckningar).
   Ett set = { kg, reps, ok } och frivilligt w (uppvärmning) och rpe. Äldre pass saknar de frivilliga fälten. */
let gymCur = store.get('gymCur', null), gymEdit = null, glMusE = -1, glAddSel = [];
const gymTpls = () => store.get('gymTpl', null) || GYM_TPL;
const gymPasses = () => store.get('gymPass', []);
const savePasses = ps => store.set('gymPass', ps);
const saveCur = () => store.set('gymCur', gymCur);
const INST = () => ({ vila: 120, rpe: false, ...store.get('inst', {}) });
const glKg = v => v === '' || v == null ? '' : esc(String(v).replace('.', ','));
const work = sets => sets.filter(s => !s.w);
const volume = sets => work(sets).reduce((a, s) => a + num(s.kg) * num(s.reps), 0);
// Uppskattat 1RM (Epley). Över 12 reps blir det för osäkert och räknas inte
const e1rm = s => !(num(s.kg) > 0) || !(num(s.reps) > 0) || num(s.reps) > 12 ? 0 : num(s.reps) === 1 ? num(s.kg) : num(s.kg) * (1 + num(s.reps) / 30);
const passMin = p => { const m = Math.round((p.end - p.t) / 6e4); return m > 0 && m < 300 ? m : 0; };

/* PR: inget tidigare set har både minst samma vikt och minst lika många reps, och setet är dessutom antingen
   tyngst någonsin, flest reps på en vikt man kört förut, bästa vikten för så många reps eller högst uppskattat 1RM. Första passet med en övning ger inga PR.
   prev = alla tidigare set. Räknas alltid fram ur historiken, så det stämmer även om ett pass tas bort. */
function prKind(prev, s) {
  const kg = num(s.kg), r = num(s.reps);
  if (s.w || !r || !prev.length || prev.some(p => p.kg >= kg && p.reps >= r)) return '';
  if (prev.every(p => p.kg < kg)) return 'Tyngsta setet';
  if (prev.some(p => p.kg === kg)) return 'Flest reps';
  if (kg && prev.some(p => p.reps >= r)) return `Bäst för ${r} reps`;
  const e = e1rm(s); return e && prev.every(p => e1rm(p) < e) ? 'Högsta 1RM' : '';
}
// Historiken per övning, äldst först: namn → [{ id, t, pass, sets: [{ kg, reps, w, rpe, pr }] }]
let exIdx = null, exRaw;
function exHist(n) {
  const raw = localStorage.getItem(PFX + 'gymPass');
  if (!exIdx || raw !== exRaw) {
    exRaw = raw; exIdx = new Map(); const all = new Map();
    [...gymPasses()].sort((a, b) => a.t - b.t).forEach(p => p.ex.forEach(x => {
      if (!exIdx.has(x.n)) { exIdx.set(x.n, []); all.set(x.n, []); }
      const h = exIdx.get(x.n), prev = all.get(x.n);
      if (h.at(-1)?.id !== p.id) h.push({ id: p.id, t: p.t, pass: p.name, sets: [] });
      const s = h.at(-1), first = h.length === 1;
      x.sets.forEach(q => { const z = { ...q, kg: num(q.kg), reps: num(q.reps) }; z.pr = first ? '' : prKind(prev, z); s.sets.push(z); if (!z.w) prev.push(z); });
    }));
  }
  return exIdx.get(n) || [];
}
const exUsed = () => { exHist(''); return [...exIdx.keys()]; };
const lastSets = n => work(exHist(n).at(-1)?.sets || []);
// PR i det pågående passet: ett svar per set i övning ei
function curPr(ei) {
  const n = gymCur.ex[ei].n, hist = exHist(n), prev = hist.flatMap(h => work(h.sets)); let out = [];
  gymCur.ex.forEach((x, i) => { if (x.n !== n || i > ei) return;
    const r = x.sets.map(s => { if (!s.ok || s.w) return ''; const z = { kg: num(s.kg), reps: num(s.reps) }, pr = hist.length ? prKind(prev, z) : ''; prev.push(z); return pr; });
    if (i === ei) out = r; });
  return out;
}
const prBadge = pr => pr ? `<span class="pr" title="${pr}" aria-label="Personligt rekord: ${pr}">PR</span>` : '';
const passPrs = p => p.ex.flatMap(x => (exHist(x.n).find(h => h.id === p.id)?.sets || []).filter(s => s.pr).map(s => ({ n: x.n, ...s })));

/* Muskelkartan: varje loggad övning räknas en gång per muskel och pass, idag och de 6 dagarna innan. 1 = orange, 2+ = grönt */
function muscleCounts(passes, now = Date.now()) {
  const from = new Date(now); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - 6);
  const c = {};
  passes.filter(p => p && p.t >= +from && p.t <= now).forEach(p => p.ex.forEach(x => {
    if (x.sets.some(s => s.ok && !s.w)) x.m.forEach(m => c[m] = (c[m] || 0) + 1);
  }));
  return c;
}
// Nya set får förra passets vikt ifyllda (reps visas som förslag och fylls i när setet bockas av)
const glNewSets = (n, k) => { const pv = lastSets(n); return Array.from({ length: k }, (_, i) => ({ kg: String((pv[i] || pv.at(-1))?.kg ?? '').replace('.', ','), reps: '', ok: false })); };
function startPass(tpl) {
  gymCur = { t: Date.now(), name: tpl ? tpl.name : 'Pass', tpl: tpl?.id || '',
    ex: (tpl?.ex || []).map(e => ({ n: e.n, r: e.r, note: e.note || '', m: exMuscles(e.n), sets: glNewSets(e.n, +e.s || 1) })) };
  saveCur();
}
// Det som är avbockat i det pågående passet
const glDone = () => gymCur ? gymCur.ex.map(x => ({ n: x.n, m: x.m, sets: x.sets.filter(s => s.ok).map(s => ({ kg: num(s.kg), reps: num(s.reps), ok: true, ...(s.w && { w: true }), ...(num(s.rpe) && { rpe: num(s.rpe) }) })) })).filter(x => x.sets.length) : [];
function finishPass() {
  const ex = glDone(), c = gymCur;
  if (!ex.length && !confirm('Inga set är avbockade. Avsluta utan att spara?')) return;
  if (ex.length && !savePasses([...gymPasses(), { id: c.t, t: c.t, end: Date.now(), name: c.name, tpl: c.tpl, ex }])) return;   // gick det inte att spara är passet kvar
  const tpl = gymTpls().find(t => t.id === c.tpl);
  // Ändrade övningar jämfört med mallen: fråga om mallen ska följa med
  if (ex.length && tpl && tpl.ex.map(e => e.n).join('|') !== c.ex.map(e => e.n).join('|') && confirm(`Uppdatera mallen ${tpl.name} med dagens övningar?`))
    store.set('gymTpl', gymTpls().map(t => t !== tpl ? t : { ...t, ex: c.ex.map(x => ({ n: x.n, s: work(x.sets).length || 1, r: x.r || '', note: x.note || '' })) }));
  gymCur = null; saveCur(); stopRest();
  if (!ex.length) { closeAll(); return toast('Passet slängdes'); }
  openOnly('loggat', { id: c.t, nytt: true });
}

/* ---------- Lägga till övningar (i pass och mallar) ---------- */
const glChips = (sel, act) => Object.keys(MUSCLES).map(m => `<button type="button" class="glchip ${sel.includes(m) ? 'on' : ''}" data-act="${act}" data-m="${m}">${MUSCLES[m]}</button>`).join('');
const glAddForm = () => `<form class="shopadd glass" id="glAdd" data-form="addex"><input id="glAddName" data-inp="addex" placeholder="Lägg till övning …" aria-label="Lägg till övning" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button type="submit" aria-label="Lägg till">+</button></form>
  <div class="card glass glsug" id="glSug" hidden></div>
  <div class="glchips" id="glAddChips" hidden></div>`;
function glSuggest(text) {
  $('#glSug').hidden = false;
  $('#glSug').innerHTML = exSearch(text).map(n => `<button type="button" data-act="sugg" data-n="${esc(n)}"><b>${esc(n)}</b><small>${exLabel(n)}</small></button>`).join('')
    + `<button type="button" data-act="own"><b>+ Egen övning</b><small>”${esc(text)}” – välj muskler själv</small></button>`;
  $('#glSug').scrollTop = 0;
  $('#glAdd').scrollIntoView({ block: 'start' });        // annars hamnar förslagen bakom tangentbordet
}
function glShowChips(n) {
  glAddSel = exMuscles(n).slice(); $('#glSug').hidden = true;
  $('#glAddChips').hidden = false; $('#glAddChips').innerHTML = '<small>Muskler som övningen tränar:</small>' + glChips(glAddSel, 'addm');
}
function glAddEx(n) {
  if (isView('mall')) gymEdit.ex.push({ n, s: 3, r: '8–12', note: '' });
  else { gymCur.ex.push({ n, r: '', note: '', m: exMuscles(n).slice(), sets: glNewSets(n, 3) }); saveCur(); }
}
INP.addex = (i, ev) => {
  if (ev !== 'input') return;
  const n = i.value.trim();
  $('#glSug').hidden = $('#glAddChips').hidden = true; glAddSel = [];
  if (n && exSearch(n).length) glSuggest(n); else if (n) glShowChips(n);
};
FORM.addex = () => {
  const typed = $('#glAddName').value.trim().slice(0, 60), known = exFind(typed), n = known || typed; if (!n) return;
  if (!known && $('#glAddChips').hidden) return glShowChips(n);   // egen övning: fråga efter musklerna först
  if (!known || !$('#glAddChips').hidden) { const ex = store.get('gymEx', {}); ex[n] = glAddSel; store.set('gymEx', ex); }
  glAddEx(n); draw();
};
ACT.own = () => glShowChips($('#glAddName').value.trim());
ACT.sugg = b => { glAddEx(b.dataset.n); draw(); };
ACT.addm = b => { const m = b.dataset.m; glAddSel = glAddSel.includes(m) ? glAddSel.filter(x => x !== m) : [...glAddSel, m]; b.classList.toggle('on', glAddSel.includes(m)); };

/* ---------- Fliken Träning ---------- */
PAGE.gym = { title: 'Träning', html() {
  const last = gymPasses().at(-1), cnt = muscleCounts([...gymPasses(), gymCur]), all = Object.keys(MUSCLES), recs = Object.keys(gymRecords()).length, plan = gymTpls().find(t => t.id === store.get('schema', {})[new Date().getDay()]);
  return `<div class="card glass glcard"><div class="glhead"><b>Muskler</b><span>${all.filter(m => cnt[m]).length} av ${all.length} tränade senaste 7 dagarna</span></div>${glBodies(cnt)}${GL_KEY}</div>
    ${gymCur ? rowCard('data-act="pass"', 'gym', `${esc(gymCur.name)} pågår`, `${glProg().done} av ${glProg().all} set klara`, '<em class="glgo">Fortsätt</em>')
      : rowCard('data-act="open" data-v="starta"', 'gym', 'Starta pass', plan ? `Idag: ${esc(plan.name)}` : last ? `Senast ${esc(last.name)} ${glDay(last.t)}` : 'Välj Push, Pull eller Legs')}
    ${glCalHtml()}
    ${rowCard('data-act="open" data-v="rekord"', 'trophy', 'Rekordbok', recs ? `${plural(recs, 'övning', 'övningar')} med rekord` : 'Fylls på när du loggar pass')}
    ${rowCard('data-act="open" data-v="historik"', 'clock', 'Historik', gymPasses().length ? plural(gymPasses().length, 'loggat pass', 'loggade pass') : 'Alla dina pass samlas här')}`;
} };
ACT.pass = () => open('pass');
ACT.cal = () => { calOpen = !calOpen; draw(); };

VIEW.starta = { title: 'Starta pass', html() {
  const ps = gymPasses(), last = id => ps.slice().reverse().find(p => p.tpl === id), idag = store.get('schema', {})[new Date().getDay()];
  return `${gymTpls().map(t => { const l = last(t.id); return `<div class="card glass glitem"><button class="gltb" data-act="start" data-id="${esc(t.id)}"><b>${esc(t.name)}${t.id === idag ? ' <em class="tagg">Idag</em>' : ''}</b>
      <small>${plural(t.ex.length, 'övning', 'övningar')}${l ? ` · senast ${glDay(l.t)}` : ''}</small><small class="gl2">${t.ex.map(x => esc(x.n)).join(' · ') || 'Inga övningar'}</small></button>
      <button class="glpill" data-act="edittpl" data-id="${esc(t.id)}">Ändra</button></div>`; }).join('')}
    <div class="glrow glfoot"><button class="shopclear glass" data-act="newtpl">+ Ny mall</button><button class="shopclear glass" data-act="start" data-id="">Tomt pass</button></div>
    <div class="shophead">Planera</div>
    ${rowCard('data-act="open" data-v="program"', 'book', 'Färdiga pass', 'Helkropp, överkropp, 5×5 och fler')}
    ${rowCard('data-act="open" data-v="schema"', 'cal', 'Veckoschema', Object.values(store.get('schema', {})).filter(id => gymTpls().some(t => t.id === id)).length ? 'Dina träningsdagar' : 'Välj vilka dagar du kör vad')}`;
} };
ACT.start = b => {
  if (gymCur && !confirm(`Du har ett pågående pass (${gymCur.name}). Släng det och starta ett nytt?`)) return;
  startPass(gymTpls().find(t => t.id === b.dataset.id)); openOnly('pass');
};
ACT.igen = b => {
  const p = gymPasses().find(x => String(x.id) === b.dataset.id); if (!p) return;
  if (gymCur && !confirm(`Du har ett pågående pass (${gymCur.name}). Släng det och starta ett nytt?`)) return;
  startPass({ id: p.tpl, name: p.name, ex: p.ex.map(x => ({ n: x.n, s: work(x.sets).length || 1, r: '' })) }); openOnly('pass');
};

// Färdiga pass att lägga till bland sina mallar (egna sammansättningar, inga köpta program)
const PROGRAM = [
  ['Helkropp A', 'Tre dagar i veckan, varva med B', [['Squat', 3, '6–8'], ['Bench Press', 3, '6–8'], ['Barbell Row', 3, '8–10'], ['Dumbbell Lateral Raise', 2, '12–15'], ['Plank', 3, '45 s']]],
  ['Helkropp B', 'Tre dagar i veckan, varva med A', [['Deadlift', 3, '5'], ['Overhead Press', 3, '6–8'], ['Lat Pulldown', 3, '8–12'], ['Leg Press', 3, '10–12'], ['Cable Crunch', 3, '12–15']]],
  ['5×5 A', 'Öka 2,5 kg när alla reps sitter', [['Squat', 5, '5'], ['Bench Press', 5, '5'], ['Barbell Row', 5, '5']]],
  ['5×5 B', 'Öka 2,5 kg när alla reps sitter', [['Squat', 5, '5'], ['Overhead Press', 5, '5'], ['Deadlift', 1, '5']]],
  ['Överkropp', 'Passar ihop med Underkropp, fyra dagar i veckan', [['Incline Dumbbell Press', 3, '8–10'], ['Seated Cable Row', 3, '8–12'], ['Dumbbell Shoulder Press', 3, '8–10'], ['Lat Pulldown', 3, '10–12'], ['Triceps Pushdown', 3, '10–15'], ['Dumbbell Curl', 3, '10–12']]],
  ['Underkropp', 'Passar ihop med Överkropp, fyra dagar i veckan', [['Squat', 4, '6–8'], ['Romanian Deadlift', 3, '8–10'], ['Bulgarian Split Squat', 3, '10'], ['Lying Leg Curl', 3, '10–12'], ['Standing Calf Raise', 4, '10–15']]],
  ['Armar', 'Kort extrapass', [['EZ-Bar Curl', 3, '8–10'], ['Skullcrusher', 3, '8–10'], ['Hammer Curl', 3, '10–12'], ['Rope Pushdown', 3, '12–15'], ['Wrist Curl', 2, '15–20']]],
  ['Hemma utan vikter', 'Bara kroppen', [['Push-Up', 4, '8–20'], ['Bodyweight Squat', 4, '15–25'], ['Inverted Row', 3, '8–15'], ['Glute Bridge', 3, '15–20'], ['Pike Push-Up', 3, '6–12'], ['Plank', 3, '45 s']]]
];
VIEW.program = { title: 'Färdiga pass', html: () => PROGRAM.map(([n, d, ex], i) => `<div class="card glass glitem"><span class="gltb"><b>${n}</b><small>${d}</small><small class="gl2">${ex.map(x => `${x[1]} × ${x[0]}`).join(' · ')}</small></span>
  <button class="glpill" data-act="addprog" data-i="${i}">${gymTpls().some(t => t.id === 'prog' + i) ? 'Tillagd' : 'Lägg till'}</button></div>`).join('') };
ACT.addprog = b => {
  const i = +b.dataset.i, [name, , ex] = PROGRAM[i], id = 'prog' + i;
  if (gymTpls().some(t => t.id === id)) return toast('Passet finns redan bland dina mallar');
  store.set('gymTpl', [...gymTpls(), { id, name, ex: ex.map(([n, s, r]) => ({ n, s, r, note: '' })) }]); toast(`${name} ligger under Starta pass`); draw();
};
VIEW.schema = { title: 'Veckoschema', html: () => `<div class="card glass form">${[1, 2, 3, 4, 5, 6, 0].map(d => choice(['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'][d], `data-inp="schema" data-d="${d}"`, [['', 'Vila'], ...gymTpls().map(t => [t.id, t.name])], store.get('schema', {})[d] || '')).join('')}</div>
  <p class="glinfo">Dagens pass visas på Starta pass-knappen.</p>` };
INP.schema = (i, ev) => { if (ev === 'change') store.set('schema', { ...store.get('schema', {}), [i.dataset.d]: i.value }); };

/* ---------- Passet ---------- */
const glProg = () => { const ss = gymCur ? gymCur.ex.flatMap(x => x.sets) : []; return { done: ss.filter(s => s.ok).length, all: ss.length }; };
const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
const glDur = () => hm(Math.max(0, Math.floor((Date.now() - gymCur.t) / 6e4)));
// Passets klocka och stapel uppdateras på plats (ingen omritning av korten)
function glProgUpd() {
  if (!isView('pass') || !gymCur || !$('#glDur')) return;
  const g = glProg(); $('#glDur').textContent = glDur();
  $('#glProgBar').style.width = (g.all ? g.done / g.all * 100 : 0) + '%'; $('#glProgTxt').textContent = `${g.done} av ${g.all} set klara`;
}
setInterval(glProgUpd, 20e3);
// Dubbel progression: klarade man målets högsta reps i alla set förra gången är det dags att öka
function nextKg(x) {
  const top = /\d\s*s/.test(x.r || '') ? 0 : +(String(x.r || '').match(/\d+/g) || []).at(-1) || 0, pv = lastSets(x.n), kg = Math.max(0, ...pv.map(s => s.kg));
  if (!top || !kg || pv.length < work(x.sets).length || pv.some(s => s.kg < kg || s.reps < top)) return 0;
  return kg + (['framlar', 'baklar', 'sate'].includes(x.m[0]) && kg >= 60 ? 5 : 2.5);
}
// Snabbstatistik för det senast avbockade setet
function quick(ei) {
  const x = gymCur.ex[ei], s = x.sets.filter(s => s.ok && !s.w).at(-1), e = s && e1rm(s); if (!e) return '';
  const best = Math.max(0, ...exHist(x.n).flatMap(h => work(h.sets).map(e1rm)));
  return `Uppskattat 1RM ${fmt(e)} kg${best ? ` · ${fmt(num(s.kg) / best * 100, 0)} % av ditt bästa` : ''} · volym ${fmt(volume(x.sets.filter(s => s.ok)), 0)} kg`;
}
VIEW.pass = { title: 'Pass', html() {
  if (!gymCur) return empty('Inget pass pågår.');
  const c = gymCur, g = glProg(), rpe = INST().rpe, notes = store.get('exNote', {});
  return `<div class="glbar"><input class="glname" data-inp="passnamn" value="${esc(c.name)}" aria-label="Passets namn"><span class="gldur" id="glDur">${glDur()}</span>
    <button class="glbtn" data-act="finish">Avsluta</button></div>
    <div class="glprog"><i id="glProgBar" style="width:${g.all ? g.done / g.all * 100 : 0}%"></i></div><div class="glprogt" id="glProgTxt">${g.done} av ${g.all} set klara</div>
    ${c.ex.map((x, e) => { const pv = lastSets(x.n), prs = curPr(e), up = nextKg(x), varm = x.sets.some(s => s.w); let w = 0;
      return `<div class="card glass glex ${rpe ? 'rpe' : ''}" data-e="${e}">
      <div class="glexh"><button class="exlink" data-act="ovning" data-n="${esc(x.n)}"><b>${esc(x.n)} <i>❯</i></b><small>${x.m.map(m => MUSCLES[m]).join(' · ') || 'Inga muskler valda'}${x.r ? ` · mål ${work(x.sets).length} × ${esc(x.r)}` : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></button>
        ${e ? '<button class="glx" data-act="exup" aria-label="Flytta upp">↑</button>' : ''}<button class="glx" data-act="delex" aria-label="Ta bort övningen">×</button></div>
      ${notes[x.n] ? `<div class="glnote">${esc(notes[x.n])}</div>` : ''}
      ${up && work(x.sets).every(s => !s.ok) && work(x.sets).some(s => num(s.kg) < up) ? `<button class="tips" data-act="bump" data-kg="${up}">Alla reps satt förra gången. <b>Öka till ${fmt(up)} kg</b></button>` : ''}
      <div class="glset glth"><span>Set</span><span>Förra</span><span>kg</span><span>Reps</span>${rpe ? '<span>RPE</span>' : ''}<span></span></div>
      ${x.sets.map((s, i) => { const k = s.w ? -1 : w++, p = s.w ? null : pv[k], upp = f => s.w ? null : x.sets.slice(0, i).reverse().find(t => t.ok && !t.w && t[f] !== '' && t[f] != null)?.[f], kgP = upp('kg') ?? p?.kg, repP = upp('reps') ?? p?.reps;
        return `<div class="glset ${s.ok ? 'ok' : ''} ${s.w ? 'varm' : ''}"><button class="glsn" data-act="wset" data-s="${i}" aria-label="${s.w ? 'Uppvärmningsset, tryck för vanligt set' : `Set ${k + 1}, tryck för uppvärmning`}">${s.w ? 'U' : k + 1}</button><span class="pv"><span>${p ? `${glKg(p.kg)} × ${fmt(p.reps)}` : '–'}</span>${prBadge(prs[i])}</span>
        <input data-inp="set" data-f="kg" data-s="${i}" inputmode="decimal" autocomplete="off" value="${esc(s.kg)}" placeholder="${kgP != null ? glKg(kgP) : 'kg'}" aria-label="Vikt set ${i + 1}">
        <input data-inp="set" data-f="reps" data-s="${i}" inputmode="numeric" autocomplete="off" value="${esc(s.reps)}" placeholder="${repP != null ? esc(repP) : esc(parseInt(x.r) || '')}" aria-label="Reps set ${i + 1}">
        ${rpe ? `<input data-inp="set" data-f="rpe" data-s="${i}" inputmode="decimal" autocomplete="off" value="${esc(s.rpe || '')}" placeholder="–" aria-label="RPE set ${i + 1}">` : ''}
        <button class="glok" data-act="ok" data-s="${i}" aria-label="Set klart" aria-pressed="${!!s.ok}">✓</button></div>`; }).join('')}
      <div class="glqs">${quick(e)}</div>
      <div class="glrow"><button data-act="addset">+ Set</button>${x.sets.length > 1 ? '<button data-act="rmset">− Set</button>' : ''}${varm ? '' : '<button data-act="varm">Uppvärmning</button>'}</div></div>`; }).join('')}
    ${glAddForm()}
    <div class="glrow glfoot"><button class="shopclear glass" data-act="tplsave">Spara som ny mall</button><button class="shopclear glass gldanger" data-act="cancel">Släng passet</button></div>`;
} };
const eiOf = b => +b.closest('[data-e]').dataset.e;
// PR-märken och snabbstatistik på plats. Nytt PR = guldglans över övningen, stämpel på setet och lite konfetti
function paintPr(card, ei, fira) {
  const prs = curPr(ei), rows = $$('.glset:not(.glth)', card);
  rows.forEach((r, i) => { const old = $('.pr', r); if (!prs[i]) return old?.remove(); if (old) return;
    $('.pv', r).insertAdjacentHTML('beforeend', prBadge(prs[i])); if (i !== fira) return;
    const pr = $('.pr', r); pr.classList.add('ny'); card.classList.remove('prglow'); void card.offsetWidth; card.classList.add('prglow');
    toast(`🏆 Nytt PR: ${fmt(gymCur.ex[ei].sets[i].kg, 2)} kg × ${fmt(gymCur.ex[ei].sets[i].reps)}`); konfetti(pr); haptic(40); });
  $('.glqs', card).innerHTML = quick(ei);
}
function konfetti(el) {
  if (REDUCED.matches || !el.animate) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    const c = document.createElement('i'), v = i / 18 * Math.PI * 2, l = 46 + i % 4 * 18; c.className = 'konf'; c.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${['#ffe9a3', '#ffc93c', '#f59e0b', '#fff'][i % 4]}`;
    document.body.append(c);
    c.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(v) * l}px,${Math.sin(v) * l}px) rotate(${i * 50}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(v) * l * 1.15}px,${Math.sin(v) * l + 70}px) rotate(${i * 90}deg)`, opacity: 0 }],
      { duration: 1000, easing: 'cubic-bezier(.15,.8,.4,1)' }).onfinish = () => c.remove();
  }
}
ACT.ok = b => {                                           // bocka av ett set: uppdateras på plats (inget omritande)
  const ei = eiOf(b), x = gymCur.ex[ei], si = +b.dataset.s, s = x.sets[si], row = b.closest('.glset'), card = b.closest('.glex');
  s.ok = !s.ok;
  $$('input', row).forEach(i => { if (s.ok && !i.value && /^\d/.test(i.placeholder)) { i.value = i.placeholder; s[i.dataset.f] = i.value; } });
  // Vikt och reps följer med som förslag till de tomma seten under
  if (s.ok && !s.w) $$('.glset input', card).forEach(i => { if (+i.dataset.s > si && !x.sets[i.dataset.s].w && i.dataset.f !== 'rpe' && !i.value && s[i.dataset.f]) i.placeholder = String(s[i.dataset.f]).replace('.', ','); });
  row.classList.toggle('ok', s.ok); b.setAttribute('aria-pressed', s.ok); saveCur(); glProgUpd(); paintPr(card, ei, s.ok ? si : -1);
  if (s.ok) { try { glAudio ||= new (window.AudioContext || window.webkitAudioContext)(); glAudio.resume?.(); } catch {} startRest(); }
};
INP.set = (i, ev) => {
  const ei = eiOf(i), s = gymCur.ex[ei].sets[+i.dataset.s];
  if (ev === 'input') { s[i.dataset.f] = i.value.replace(/[^\d.,]/g, ''); saveCur(); }
  else if (s.ok) paintPr(i.closest('.glex'), ei, +i.dataset.s);   // ändrat i efterhand på ett avbockat set
};
INP.passnamn = i => { gymCur.name = i.value; saveCur(); };
const passAct = f => b => { f(gymCur.ex[eiOf(b)], b); saveCur(); draw(); };
ACT.addset = passAct(x => x.sets.push({ kg: x.sets.at(-1)?.w ? '' : x.sets.at(-1)?.kg || '', reps: '', ok: false }));
ACT.rmset = passAct(x => x.sets.pop());
ACT.wset = passAct((x, b) => { const s = x.sets[+b.dataset.s]; s.w = !s.w; });
ACT.bump = passAct((x, b) => x.sets.forEach(s => { if (!s.ok && !s.w) s.kg = b.dataset.kg.replace('.', ','); }));
ACT.varm = passAct(x => {
  const kg = Math.max(0, ...x.sets.map(s => num(s.kg))); if (kg < 30) return toast('Fyll i vikten på första setet först (minst 30 kg)');
  x.sets.unshift(...[[.4, 8], [.6, 5], [.8, 3]].map(([k, r]) => ({ kg: String(Math.round(kg * k / 2.5) * 2.5).replace('.', ','), reps: String(r), ok: false, w: true })));
});
ACT.exup = b => { const i = eiOf(b), l = isView('mall') ? gymEdit.ex : gymCur.ex; [l[i - 1], l[i]] = [l[i], l[i - 1]]; glMusE = -1; if (!isView('mall')) saveCur(); draw(); };
ACT.delex = b => {
  const i = eiOf(b), mall = isView('mall'), l = mall ? gymEdit.ex : gymCur.ex;
  if (!mall && l[i].sets.some(s => s.ok) && !confirm(`Ta bort ${l[i].n} med avbockade set?`)) return;
  l.splice(i, 1); glMusE = -1; if (!mall) saveCur(); draw();
};
ACT.finish = () => finishPass();
ACT.cancel = () => { if (!confirm('Släng passet? Inget sparas.')) return; gymCur = null; saveCur(); stopRest(); closeAll(); };

/* ---------- Mallar ---------- */
VIEW.mall = { title: 'Mall', html() {
  const t = gymEdit;
  return `<div class="glbar"><input class="glname" data-inp="mallnamn" value="${esc(t.name)}" placeholder="Mallens namn" aria-label="Mallens namn"></div>
    ${t.ex.map((x, e) => { const ms = exMuscles(x.n); return `<div class="card glass glex" data-e="${e}">
      <div class="glexh"><span><b>${esc(x.n)}</b><small>${exLabel(x.n)}</small></span>
        ${e ? '<button class="glx" data-act="exup" aria-label="Flytta upp">↑</button>' : ''}<button class="glx" data-act="delex" aria-label="Ta bort övningen">×</button></div>
      <div class="glrow glin"><label>Set <input data-inp="mall" data-tf="s" inputmode="numeric" value="${esc(x.s)}"></label><label>Reps <input data-inp="mall" data-tf="r" value="${esc(x.r)}"></label>
        <button data-act="emus">${glMusE === e ? 'Klar' : 'Muskler'}</button></div>
      ${glMusE === e ? `<div class="glchips">${glChips(ms, 'emtog')}</div>` : ''}</div>`; }).join('')}
    ${glAddForm()}
    <div class="glrow glfoot"><button class="shopclear glass" data-act="tplok">Spara mallen</button>${gymTpls().some(x => x.id === t.id) ? '<button class="shopclear glass gldanger" data-act="tpldel">Ta bort</button>' : ''}<button class="shopclear glass" data-act="back">Avbryt</button></div>`;
} };
const editTpl = t => { gymEdit = t; glMusE = -1; open('mall'); };
ACT.newtpl = () => editTpl({ id: 't' + Date.now(), name: '', ex: [] });
ACT.edittpl = b => editTpl(structuredClone(gymTpls().find(t => t.id === b.dataset.id)));
ACT.tplsave = () => editTpl({ id: 't' + Date.now(), name: gymCur.name + ' (ny)', ex: gymCur.ex.map(x => ({ n: x.n, s: work(x.sets).length || 1, r: x.r || '', note: x.note || '' })) });
ACT.tplok = () => {
  if (!gymEdit.name.trim()) return toast('Ge mallen ett namn');
  const tp = gymTpls(), i = tp.findIndex(t => t.id === gymEdit.id);
  store.set('gymTpl', i < 0 ? [...tp, gymEdit] : tp.map((t, n) => n === i ? gymEdit : t)); toast('Mallen är sparad'); back();
};
ACT.tpldel = () => { if (!confirm(`Ta bort mallen ${gymEdit.name}?`)) return; store.set('gymTpl', gymTpls().filter(t => t.id !== gymEdit.id)); back(); };
ACT.emus = b => { const i = eiOf(b); glMusE = glMusE === i ? -1 : i; draw(); };
ACT.emtog = b => {                                        // musklerna sparas per övning och gäller överallt
  const n = gymEdit.ex[eiOf(b)].n, ex = store.get('gymEx', {}), ms = exMuscles(n), m = b.dataset.m;
  ex[n] = ms.includes(m) ? ms.filter(x => x !== m) : [...ms, m]; store.set('gymEx', ex); draw();
};
INP.mallnamn = i => { gymEdit.name = i.value; };
INP.mall = i => { gymEdit.ex[eiOf(i)][i.dataset.tf] = i.dataset.tf === 's' ? clamp(parseInt(i.value) || 1, 1, 10) : i.value; };

/* ---------- Historik och ett loggat pass ---------- */
let histN = 30;
const passRow = p => { const sets = p.ex.reduce((a, x) => a + work(x.sets).length, 0), vol = p.ex.reduce((a, x) => a + volume(x.sets), 0), d = new Date(p.t), min = passMin(p), pr = passPrs(p).length;
  return `<button class="card glass glitem bk" data-act="open" data-v="loggat" data-id="${esc(p.id)}"><span class="day"><small>${WDAYS[d.getDay()]}</small><b>${d.getDate()}/${d.getMonth() + 1}</b></span><span class="gltb"><b>${esc(p.name)}${pr ? ` <span class="pr liten">${pr} PR</span>` : ''}</b>
    <small>${sets} set · ${fmt(vol, 0)} kg${min > 4 ? ` · ${hm(min)}` : ''}</small><small class="gl2">${p.ex.map(x => `${work(x.sets).length} × ${esc(x.n)}`).join(', ')}</small></span><span class="chev">❯</span></button>`; };
VIEW.historik = { title: 'Historik', html() {
  const ps = [...gymPasses()].sort((a, b) => b.t - a.t); let m = '';
  return ps.length ? ps.slice(0, histN).map(p => { const d = new Date(p.t), k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, h = k !== m ? `<div class="shophead">${k}</div>` : ''; m = k; return h + passRow(p); }).join('')
    + (ps.length > histN ? '<button class="shopclear glass" data-act="histmer">Visa fler</button>' : '') : empty('Inga pass loggade än.');
}, close: () => { histN = 30; } };
ACT.histmer = () => { histN += 60; draw(); };
VIEW.loggat = { title: p => p.nytt ? 'Bra jobbat!' : 'Pass', html({ id, nytt }) {
  const p = gymPasses().find(x => String(x.id) === String(id)); if (!p) return empty('Passet finns inte längre.');
  const prs = passPrs(p), cnt = muscleCounts([p], p.t), d = new Date(p.t);
  return `<div class="card glass pad"><div class="glhead"><b>${esc(p.name)}</b><span>${WDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}</span></div>
    ${tiles([[passMin(p) ? hm(passMin(p)) : '–', 'tid'], [p.ex.reduce((a, x) => a + work(x.sets).length, 0), 'set'], [fmt(p.ex.reduce((a, x) => a + volume(x.sets), 0), 0), 'kg totalt']])}</div>
    ${prs.length ? `<div class="card glass pad guld"><div class="glhead"><b>${plural(prs.length, 'nytt rekord', 'nya rekord')}</b></div>${prs.map(s => `<div class="glrr"><span><b>${esc(s.n)}</b><small>${s.pr}</small></span><em>${s.kg ? `${fmt(s.kg, 2)} kg × ` : ''}${fmt(s.reps)}${s.kg ? '' : ' reps'}</em>${prBadge(s.pr)}</div>`).join('')}</div>` : ''}
    <div class="card glass pad">${glBodies(cnt)}${GL_KEY}</div>
    ${p.ex.map(x => `<div class="card glass pad"><button class="exlink" data-act="ovning" data-n="${esc(x.n)}"><b>${esc(x.n)} <i>❯</i></b></button>${setList((exHist(x.n).find(h => h.id === p.id) || x).sets)}</div>`).join('')}
    <div class="glrow glfoot">${nytt ? '<button class="shopclear glass" data-act="stang">Klar</button>' : `<button class="shopclear glass" data-act="igen" data-id="${esc(p.id)}">Kör igen</button><button class="shopclear glass gldanger" data-act="delpass" data-id="${esc(p.id)}">Ta bort passet</button>`}</div>`;
} };
const setList = sets => { let n = 0; return `<div class="sets">${sets.map(s => `<div class="${s.w ? 'varm' : ''}"><i>${s.w ? 'U' : ++n}</i><span>${s.kg ? `<b>${fmt(s.kg, 2)}</b> kg × ` : ''}<b>${fmt(s.reps)}</b>${s.kg ? '' : ' reps'}${s.rpe ? ` <small>RPE ${fmt(s.rpe)}</small>` : ''}</span>${prBadge(s.pr)}</div>`).join('')}</div>`; };
ACT.stang = () => closeAll();
ACT.delpass = b => { if (!confirm('Ta bort passet ur historiken?')) return; savePasses(gymPasses().filter(p => String(p.id) !== b.dataset.id)); back(); };

/* ---------- Rekordbok ----------
   Tyngsta setet per övning (lika vikt → flest reps). Kategorin = övningens första muskel. Kroppsvikt räknas på reps. */
const REC_CATS = [['Bröst', ['brost']], ['Rygg', ['lats', 'ovrerygg', 'landrygg']], ['Biceps', ['biceps', 'underarm']], ['Triceps', ['triceps']],
  ['Ben', ['framlar', 'baklar', 'sate', 'vader']], ['Axlar', ['framaxel', 'sidoaxel', 'bakaxel']], ['Mage', ['mage']], ['Övrigt', []]];
const catOf = n => { const m = exMuscles(n)[0], i = REC_CATS.findIndex(c => c[1].includes(m)); return i < 0 ? REC_CATS.length - 1 : i; };
const glBest = sets => work(sets).reduce((b, s) => s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps) ? s : b, { kg: -1, reps: 0 });
// Avbockade set i det pågående passet räknas direkt, precis som i muskelkartan
function gymRecords(passes = [...gymPasses(), { t: gymCur?.t, ex: glDone() }]) {
  const r = {};
  passes.forEach(p => p.ex.forEach(x => { const b = glBest(x.sets), o = r[x.n];
    if (b.kg >= 0 && (!o || b.kg > o.kg || (b.kg === o.kg && b.reps > o.reps))) r[x.n] = { kg: b.kg, reps: b.reps, t: p.t }; }));
  return r;
}
const recRow = (n, r) => `<button class="glrr ${r ? '' : 'no'}" data-act="ovning" data-n="${esc(n)}"><span><b>${esc(n)}</b><small>${r ? `${r.kg ? `${fmt(r.reps)} reps · ` : ''}${glDay(r.t)}` : 'Inte loggad än'}</small></span>
  <em>${!r ? '–' : r.kg ? `${fmt(r.kg, 2)} kg` : `${fmt(r.reps)} reps`}</em><span class="chev">❯</span></button>`;
let glRecShut = store.get('gymRecShut', []);
VIEW.rekord = { title: 'Rekordbok', html() {
  const rec = gymRecords(), n1 = Object.keys(rec).length;
  // Bara övningar som används (mallar, egna, loggade). Alla övningar finns i fliken Övningar
  const names = [...new Set([...Object.keys(store.get('gymEx', {})), ...gymTpls().flatMap(t => t.ex.map(x => x.n)), ...Object.keys(rec)])];
  return `<div class="glrecsum">${n1 ? `${plural(n1, 'övning', 'övningar')} med rekord. Tryck på en övning för att se alla set.` : 'Inga rekord än – de fylls på när du loggar pass'}</div>`
    + REC_CATS.map(([c], i) => {
      const list = names.filter(n => catOf(n) === i).sort((a, b) => !rec[a] - !rec[b] || a.localeCompare(b, 'sv')); if (!list.length) return '';
      const shut = glRecShut.includes(c);
      return `<div class="card glass glrec ${shut ? 'shut' : ''}"><button class="glrh" data-act="cat" data-c="${c}" aria-expanded="${!shut}"><b>${c}</b>
        <small>${list.filter(n => rec[n]).length} av ${list.length}</small><span class="chev ${shut ? '' : 'up'}">❯</span></button><div class="glrl">${list.map(n => recRow(n, rec[n])).join('')}</div></div>`; }).join('');
} };
ACT.cat = b => {                                          // fäll ihop/ut en kategori (sparas)
  const c = b.dataset.c, card = b.closest('.glrec'), shut = !card.classList.contains('shut');
  glRecShut = shut ? [...glRecShut, c] : glRecShut.filter(x => x !== c); store.set('gymRecShut', glRecShut);
  card.classList.toggle('shut', shut); b.setAttribute('aria-expanded', !shut); $('.chev', b).classList.toggle('up', !shut);
};

/* ---------- Fliken Övningar ---------- */
let ovnQ = '', ovnC = -1;
const ovnList = () => {
  const rec = gymRecords(), used = Object.keys(rec);
  const hit = ovnQ ? exSearch(ovnQ) : [...new Set([...used, ...exNames()])].sort((a, b) => a.localeCompare(b, 'sv')), list = hit.filter(n => ovnC < 0 || catOf(n) === ovnC);
  if (!list.length) return empty('Ingen övning hittades. Egna övningar lägger du till i ett pass eller en mall.');
  const block = (h, l) => l.length ? `<div class="shophead">${h} <i>${l.length}</i></div><div class="card glass glrec">${l.map(n => rec[n] ? recRow(n, rec[n]) : `<button class="glrr" data-act="ovning" data-n="${esc(n)}"><span><b>${esc(n)}</b><small>${exLabel(n)}</small></span><span class="chev">❯</span></button>`).join('')}</div>` : '';
  return ovnQ ? block('Träffar', list) : block('Dina övningar', list.filter(n => rec[n])) + block('Alla övningar', list.filter(n => !rec[n]));
};
PAGE.ovn = { title: 'Övningar', html: () => `<form class="shopadd glass" data-form="stang"><input type="search" data-inp="ovnq" value="${esc(ovnQ)}" placeholder="Sök övning eller muskel …" aria-label="Sök övning" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></form>
  <div class="hscroll">${[['Alla', -1], ...REC_CATS.slice(0, 7).map((c, i) => [c[0], i])].map(([n, i]) => `<button class="glchip ${ovnC === i ? 'on' : ''}" data-act="ovnc" data-i="${i}">${n}</button>`).join('')}</div><div id="ovnList">${ovnList()}</div>` };
INP.ovnq = (i, ev) => { if (ev !== 'input') return; ovnQ = i.value.trim(); $('#ovnList').innerHTML = ovnList(); };
ACT.ovnc = b => { ovnC = +b.dataset.i; $$('.glchip', b.parentElement).forEach(x => x.classList.toggle('on', x === b)); $('#ovnList').innerHTML = ovnList(); };
FORM.stang = f => $('input', f).blur();

/* ---------- En övning: alla set man gjort, rekord per antal reps och utveckling ---------- */
let exMatt = '1rm', exN = 20;
ACT.ovning = b => open('ovning', { n: b.dataset.n });
ACT.exmatt = b => { exMatt = b.dataset.id; draw(); };
ACT.exmer = () => { exN += 50; draw(); };
VIEW.ovning = { title: p => p.n, html({ n }) {
  const h = exHist(n), all = h.flatMap(s => work(s.sets).map(x => ({ ...x, t: s.t }))), best = all.length ? glBest(all) : null, kropp = best && !best.kg, top = all.reduce((a, s) => e1rm(s) > e1rm(a) ? s : a, {});
  const cnt = {}; exMuscles(n).forEach((m, i) => cnt[m] = i ? 1 : 2);
  const matt = { '1rm': ['Uppskattat 1RM', 'kg', s => Math.max(0, ...work(s.sets).map(e1rm))], tung: ['Tyngsta set', 'kg', s => Math.max(0, ...work(s.sets).map(x => x.kg))], reps: ['Flest reps', 'reps', s => Math.max(0, ...work(s.sets).map(x => x.reps))], vol: ['Volym', 'kg', s => volume(s.sets)] };
  const k = kropp ? 'reps' : exMatt, [lab, unit, f] = matt[k], pts = h.map(s => ({ l: `${new Date(s.t).getDate()}/${new Date(s.t).getMonth() + 1}`, v: Math.round(f(s) * 10) / 10, tip: glDay(s.t) })).filter(p => p.v).slice(-40);
  // Bästa vikt för minst så många reps
  const rm = [1, 2, 3, 5, 6, 8, 10, 12, 15].map(r => [r, all.filter(s => s.kg && s.reps >= r).reduce((a, s) => !a || s.kg > a.kg ? s : a, null)]).filter(x => x[1]);
  const prs = all.filter(s => s.pr).length;
  return `<div class="card glass pad exhead">${glBodies(cnt)}<div class="exm"><b>${MUSCLES[exMuscles(n)[0]] || 'Inga muskler valda'}</b>${exMuscles(n).slice(1).map(m => `<span>${MUSCLES[m]}</span>`).join('')}</div></div>
    ${best ? `<div class="card glass pad">${tiles([[kropp ? `${fmt(best.reps)} reps` : `${fmt(best.kg, 2)} × ${fmt(best.reps)}`, 'bästa set'], ...(kropp ? [] : [[top.kg ? fmt(e1rm(top)) : '–', 'uppsk. 1RM']]), [all.length, 'set totalt'], [prs, 'PR']])}
      ${kropp ? '' : seg('exmatt', [['1rm', '1RM'], ['tung', 'Tyngst'], ['reps', 'Reps'], ['vol', 'Volym']], exMatt)}<div class="chh">${lab} per pass</div>${chart(pts, { unit, label: `${lab}, ${n}` })}</div>
    ${rm.length ? `<div class="card glass pad"><div class="glhead"><b>Rekord per antal reps</b></div><div class="rmgrid">${rm.map(([r, s]) => `<span><small>${r} ${r === 1 ? 'rep' : 'reps'}</small><b>${fmt(s.kg, 2)} kg</b><small>${glDay(s.t)}</small></span>`).join('')}</div></div>` : ''}
    <div class="shophead">Alla gånger <i>${h.length}</i></div>
    ${h.slice().reverse().slice(0, exN).map(s => `<div class="card glass pad"><button class="exlink" data-act="open" data-v="loggat" data-id="${esc(s.id)}"><b>${glDay(s.t).replace(/^./, c => c.toUpperCase())} <i>❯</i></b><small>${esc(s.pass)} · ${fmt(volume(s.sets), 0)} kg totalt</small></button>${setList(s.sets)}</div>`).join('')}
    ${h.length > exN ? '<button class="shopclear glass" data-act="exmer">Visa fler</button>' : ''}` : empty('Du har inte loggat den här övningen än. När du gör det visas varje set här, med vikt och reps.')}
    <div class="shophead">Egen anteckning</div><textarea class="glass note" rows="3" maxlength="400" data-inp="exnote" data-n="${esc(n)}" placeholder="Till exempel bänkens läge eller grepp. Visas i passet.">${esc(store.get('exNote', {})[n] || '')}</textarea>`;
}, close: () => { exN = 20; } };
INP.exnote = i => { const a = store.get('exNote', {}); if (i.value.trim()) a[i.dataset.n] = i.value; else delete a[i.dataset.n]; store.set('exNote', a); };

/* Träningskalendern: 10 veckor × 7 veckodagar, räknas fram ur de loggade passen */
let calOpen = false;
// Streak: varje länk = 3 pass där det tredje kommer senast 7 dagar efter det första. Länkarna räknas i
// följd (dag 1, 2, 3 och sedan 5, 6, 7 = 2). En påbörjad länk som fortfarande kan hinna klart bryter inte.
const gymStreak = (dates, todayIso) => {
  const ds = [...new Set(dates)].sort(), dayN = k => Math.round(new Date(k + 'T12:00') / 864e5);
  let streak = 0, i = 0;
  while (i + 2 < ds.length) {
    if (dayN(ds[i + 2]) - dayN(ds[i]) <= 6) { streak++; i += 3; }
    else { streak = 0; i++; }
  }
  if (i < ds.length && dayN(todayIso) - dayN(ds[i]) > 6) streak = 0;            // länken hann inte klart
  if (i === ds.length && ds.length && dayN(todayIso) - dayN(ds[ds.length - 1]) > 6) streak = 0;  // inget pass på över en vecka
  return streak;
};
function glCalHtml() {
  const WEEKS = 10, visits = {};
  // Glömt att avsluta passet? Över 5 timmar räknas som okänd längd (minst 1 min, så att dagen syns)
  gymPasses().forEach(p => { const m = Math.round((p.end - p.t) / 6e4), k = isoDay(p.t); visits[k] = (visits[k] || 0) + (m < 300 ? Math.max(1, m) : 1); });
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const mondayOf = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const start = mondayOf(today); start.setDate(start.getDate() - 7 * (WEEKS - 1));
  const lvl = m => !m ? 0 : m < 40 ? 1 : m < 50 ? 2 : m < 60 ? 3 : 4;
  let cells = '', mins = 0;
  for (let day = 0; day < 7; day++) {
    cells += `<span class="gl">${WDAYS[(day + 1) % 7]}</span>`;
    for (let w = 0; w < WEEKS; w++) {
      const d = new Date(start); d.setDate(d.getDate() + 7 * w + day);
      const m = visits[isoDay(d)] || 0; mins += m;
      cells += d > today ? '<i class="fut"></i>'
        : `<i class="g${lvl(m)}${isoDay(d) === isoDay(today) ? ' now' : ''}" title="${d.getDate()}/${d.getMonth() + 1}${m ? ` · ${m} min` : ''}"></i>`;
    }
  }
  const days = Object.keys(visits), monday = isoDay(mondayOf(today)), month = isoDay(today).slice(0, 7);
  const stats = [[days.filter(k => k >= monday).length, 'denna vecka'], [days.filter(k => k.startsWith(month)).length, 'denna månad'], [gymStreak(days, isoDay(today)), 'streak']];
  return `<div class="card glass gymcard"><button class="gymhead" data-act="cal" aria-expanded="${calOpen}" aria-label="Visa träningskalendern">
    <span class="gstats">${stats.map(([v, l]) => `<span><b>${v}</b><small>${l}</small></span>`).join('')}</span><span class="chev ${calOpen ? 'up' : ''}">❯</span></button>
    ${calOpen ? `<div class="roominner"><div class="ggrid">${cells}</div><div class="glegend"><span>${days.length ? `${Math.round(mins / 60)} h tränat på 10 veckor` : 'Fylls på när du loggar pass'}</span>
      <span class="gkey">mindre <i class="g0"></i><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i> mer</span></div></div>` : ''}</div>`;
}
/* Vilotimern startar av sig själv när ett set bockas av. Sluttiden sparas, så den räknar rätt
   även om appen legat i bakgrunden. Pip via Web Audio (låses upp av trycket på ✓). */
let glRest = store.get('gymRest', null), glRestT = 0, glAudio = null;
function startRest() { if (!INST().vila) return; glRest = { end: Date.now() + INST().vila * 1000, dur: INST().vila }; store.set('gymRest', glRest); restTick(); }
function stopRest() { glRest = null; store.set('gymRest', null); clearInterval(glRestT); glRestT = 0; $('#glRest').classList.remove('on', 'done'); }
function restBeep() {
  navigator.vibrate?.([180, 90, 180]);
  const c = glAudio; if (!c) return;
  [0, .28].forEach(d => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d;
    o.frequency.value = 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .22); });
}
function restTick() {
  if (!glRest) return;
  const el = $('#glRest'), left = Math.max(0, Math.ceil((glRest.end - Date.now()) / 1000));
  el.classList.add('on'); el.classList.toggle('done', !left);
  el.querySelector('b').textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Kör!';
  el.querySelector('small').textContent = left ? 'Vila' : 'Vilan är slut';
  el.querySelector('.rg').style.strokeDashoffset = 100 - left / glRest.dur * 100;
  if (left) { if (!glRestT) glRestT = setInterval(restTick, 250); return; }
  clearInterval(glRestT); glRestT = 0;
  if (Date.now() - glRest.end < 3000) restBeep();         // inget pip för en vila som tog slut medan appen var stängd
  const r = glRest; setTimeout(() => glRest === r && stopRest(), 4000);
}
$('#glRest').onclick = e => {
  const b = e.target.closest('[data-rest]'); if (!b || !glRest) return;
  const d = +b.dataset.rest;
  if (!d) return stopRest();
  glRest.end = Math.max(Date.now(), glRest.end + d * 1000);
  glRest.dur = Math.max(glRest.dur, Math.ceil((glRest.end - Date.now()) / 1000));
  store.set('gymRest', glRest); restTick();
};
if (glRest) glRest.end > Date.now() ? restTick() : stopRest();
addHaptics($('#glRest'));

/* Fliken Mat: dagbok, sökning, streckkod, recept, veckomeny, fasta och poäng.
   Näringsvärden är alltid [kcal, protein, kolhydrater, fett, fibrer, socker, mättat fett, salt], per 100 g i livsmedel.
   Livsmedel = { n, b?: märke, p: [8], u?: gram per styck/portion }. Dagbok matDag[dag] = { m: { f, l, d, s }, vatten, gront, fisk, akt }.
   Rad i dagboken = { n, b?, g, p } eller { n, t: [8] } (snabbkalorier och recept). Övrigt: matProfil, matFav, matEgna, matRatter, matMeny, matInkop, matFasta. */
const NUTR = ['Kalorier', 'Protein', 'Kolhydrater', 'Fett', 'Fibrer', 'Sockerarter', 'Mättat fett', 'Salt'];
const MEALS = { f: 'Frukost', l: 'Lunch', d: 'Middag', s: 'Mellanmål' };
let FOODS = [], matD = isoDay(Date.now()), hits = [], food = null, laggTab = 'senaste', laggQ = '', offList = null, offState = '';
const matLoad = (window.MAT_DATA ? Promise.resolve(window.MAT_DATA) : fetch('mat.json').then(r => r.json())).then(l => { FOODS = l.map(([n, ...p]) => ({ n, p, k: foodNorm(n) })); }).catch(() => {});
const foodNorm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const foodBy = n => FOODS.find(f => f.n === n);

/* Vanliga ord → rätt livsmedel, vikt per styck och vikt per dl */
const ALIAS = { agg: 'Ägg kokt', havregryn: 'Havregryn fullkorn', havregrynsgrot: 'Havregrynsgröt fullkorn', grot: 'Havregrynsgröt fullkorn', mjolk: 'Mellanmjölk fett 1,5% berikad', mellanmjolk: 'Mellanmjölk fett 1,5% berikad', lattmjolk: 'Lättmjölk fett 0,5% berikad', ris: 'Ris långkornigt kokt m. salt', pasta: 'Pasta kokt m. salt', makaroner: 'Pasta kokt m. salt', spagetti: 'Pasta kokt m. salt',
  kyckling: 'Kyckling bröstfilé färsk stekt u. skinn', kycklingfile: 'Kyckling bröstfilé färsk stekt u. skinn', potatis: 'Potatis höst kokt m. salt', ost: 'Ost hårdost fett 28%', smor: 'Smör fett 80%', kvarg: 'Kvarg naturell fett 0,2%', yoghurt: 'Yoghurt naturell fett 3% berikad', fil: 'Filmjölk fett 3% berikad', filmjolk: 'Filmjölk fett 3% berikad', banan: 'Banan', apple: 'Äpple m. skal', apelsin: 'Apelsin', paron: 'Päron',
  kaffe: 'Kaffe bryggt', te: 'Te bryggt', lask: 'Läsk cola', cola: 'Läsk cola', juice: 'Apelsinjuice drickf.', brod: 'Bröd fullkorn vete råg fibrer ca 6%', rostbrod: 'Bröd fullkorn vete råg fibrer ca 6%', knackebrod: 'Hårt bröd fullkorn råg fibrer ca 14% typ rutknäcke', tortilla: 'Bröd vitt vetetortilla', lax: 'Lax stekt m. salt', torsk: 'Torsk filé kokt m. salt', tonfisk: 'Tonfisk i vatten konserv. avrunnen', rakor: 'Räka kokt',
  olivolja: 'Olivolja', rapsolja: 'Rapsolja', keso: 'Färskost cottage cheese naturell fett 4%', 'cottage cheese': 'Färskost cottage cheese naturell fett 4%', halloumi: 'Ost halloumi stekt eller grillad', fetaost: 'Salladsost fett 22%', kottbullar: 'Köttbullar stekta frysvara', kottfars: 'Nöt färs rå fett 10%', notfars: 'Nöt färs rå fett 10%', blandfars: 'Blandfärs stekt m. salt', korv: 'Korv varmkorv kokt', bacon: 'Gris bacon stekt', tomat: 'Tomat', gurka: 'Gurka', sallad: 'Isbergssallat', morot: 'Morot', broccoli: 'Broccoli kokt u. salt frysvara', avokado: 'Avokado',
  jordnotssmor: 'Jordnötssmör', jordnotter: 'Jordnötter rostade saltade', cashewnotter: 'Cashewnötter rostade m. salt', valnotter: 'Valnötter', havredryck: 'Havredryck fett 1,5% berikad', havremjolk: 'Havredryck fett 1,5% berikad', majonnas: 'Majonnäs fett 80%', ketchup: 'Ketchup', musli: 'Frukostflingor müsli fullkorn m. frukt', tofu: 'Tofu fast', choklad: 'Mjölkchoklad', chips: 'Chips potatis naturell', glass: 'Glass fett 12%', pommes: 'Pommes frites friterad potatis värmd i ugn fett ca 7% frysvara', pannkaka: 'Pannkaka tunn hemlagad', socker: 'Socker', honung: 'Honung', hummus: 'Hummus kikärtsröra' };
const PORT = [[/^ägg(?! ?sås|akaka|röra)/i, 55], [/^banan( |$)/i, 110], [/^(äpple|apelsin|päron)/i, 150], [/^kiwi/i, 75], [/^tomat$/i, 80], [/^morot$/i, 75], [/^avokado/i, 140], [/^gurka$/i, 60], [/^potatis .*kokt/i, 70], [/^(köttbull)/i, 15], [/^korv/i, 60], [/hårt bröd/i, 14], [/vetetortilla/i, 62], [/hamburgerbröd/i, 55], [/^hamburgare/i, 90], [/^pannkaka/i, 70], [/^bröd/i, 35], [/^ost hårdost/i, 10], [/(olja|smör|margarin|majonnäs)/i, 10], [/^(kaffe|te) /i, 200], [/(mjölk|dryck|juice|läsk)/i, 200], [/^(öl) /i, 330], [/^vin /i, 150], [/^(havregryn|.*müsli)/i, 40], [/(yoghurt|filmjölk|kvarg|cottage)/i, 200], [/(pasta|ris|bulgur|couscous|quinoa).*(kokt|tillagad)/i, 180], [/(nöt|frö)(ter|er)?( |$)/i, 25], [/(choklad|chips|godis)/i, 30], [/^(kyckling|lax|torsk|nöt |gris |kalkon)/i, 125]];
const DL = [[/havregryn|müsli/i, 35], [/vetemjöl|grahamsmjöl/i, 60], [/^(ris|bulgur|quinoa|couscous).*okokt|^(bulgur|couscous)$|linser torkade/i, 85], [/^pasta okokt/i, 40], [/kokt/i, 70], [/bär|hallon/i, 60], [/spenat|sallat|grönkål/i, 20], [/socker$/i, 85], [/nötter|frö/i, 60], [/ost /i, 45], [/olja/i, 90]];
const portOf = f => f.u || PORT.find(([r]) => r.test(f.n))?.[1] || 100;
const dlOf = f => DL.find(([r]) => r.test(f.n))?.[1] || 100;
const UNITS = { g: () => 1, gram: () => 1, hg: () => 100, kg: () => 1000, ml: f => dlOf(f) / 100, cl: f => dlOf(f) / 10, dl: dlOf, l: f => dlOf(f) * 10, liter: f => dlOf(f) * 10, msk: f => dlOf(f) * .15, tsk: f => dlOf(f) * .05, glas: f => dlOf(f) * 2, kopp: f => dlOf(f) * 2, koppar: f => dlOf(f) * 2, st: portOf, skiva: portOf, skivor: portOf, portion: portOf, portioner: portOf };
const WORDN = { en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, halv: .5, halvt: .5 };
const aliasOf = q => { const k = foodNorm(q); for (const s of [k, k.replace(/(er|or|ar)$/, ''), k.replace(/(or)$/, 'a'), k.replace(/(ar|er|r|n)$/, ''), k.replace(/otter$/, 'ot')]) if (ALIAS[s]) return foodBy(ALIAS[s]); };
function foodSearch(q, n = 40) {
  const k = foodNorm(q); if (!k) return [];
  const ws = k.split(' '), egna = store.get('matEgna', []).map(f => ({ ...f, k: foodNorm(f.n + ' ' + (f.b || '')) })), al = aliasOf(q);
  const hit = [...egna, ...FOODS].map(f => { if (!ws.every(w => f.k.includes(w))) return null;
    const first = f.k.split(' ')[0], s = (f.k === k ? 0 : first === ws[0] ? 1 : f.k.startsWith(k) ? 2 : ws.every(w => (' ' + f.k).includes(' ' + w)) ? 3 : 5) + f.n.length / 60 - (f.id ? 3 : 0);
    return [f === al ? -9 : s, f]; }).filter(Boolean).sort((a, b) => a[0] - b[0]).map(h => h[1]);
  return (al && !hit.includes(al) ? [al, ...hit] : hit).slice(0, n);
}
// "2 ägg, 100 g havregryn och 2 dl mjölk" → rader i dagboken. Det som inte hittas lämnas i fel
function parseFoods(text) {
  const rows = [], miss = [];
  text.split(/\n|;|\+|,(?!\d)|\s+och\s+|\s+med\s+/i).map(s => s.trim()).filter(Boolean).forEach(s => {
    const m = s.match(/^(?:(\d+(?:[.,]\d+)?|en|ett|två|tre|fyra|fem|sex|halvt?)\s*)?(?:(kg|hg|gram|g|dl|cl|ml|liter|l|msk|tsk|st|skivor|skiva|portioner|portion|glas|koppar|kopp)\.?\s+)?(.+)$/i);
    const word = m[1] && !/^\d/.test(m[1]), [, a, u, namn] = word && !/^\S+\s/.test(s) ? [0, '', '', s] : m, f = foodSearch(namn, 1)[0] || aliasOf(namn);
    if (!f) return miss.push(s);
    const antal = a ? WORDN[a.toLowerCase()] ?? num(a) : 1, g = Math.round(antal * (u ? UNITS[u.toLowerCase()](f) : portOf(f)));
    if (g > 0) rows.push(toItem(f, Math.min(g, 5000)));
  });
  return { rows, miss };
}
const toItem = (f, g) => ({ n: f.n, ...(f.b && { b: f.b }), ...(f.u && { u: f.u }), g, p: f.p });
const itemV = it => it.t || it.p.map(v => v * it.g / 100);
const addV = list => list.reduce((a, it) => itemV(it).map((v, i) => v + a[i]), Array(8).fill(0));

/* Enkelt betyg 1–5 ur värdena per 100 g: energi, socker, mättat fett och salt drar ner, fibrer, protein, frukt och grönt drar upp */
const GRONT = /^(äpple|banan|apelsin|päron|kiwi|mango|tomat|gurka|morot|paprika|broccoli|blomkål|vitkål|spenat|isbergs|.*bär|.*bönor|.*linser|hallon|jordgubb|vindruv|ärtor|citron|lime|squash|lök|champinjon|avokado|melon|grönkål|clementin|ananas)/i;
const BETYG = ['', 'Då och då', 'Lagom', 'Okej', 'Bra', 'Mycket bra'];
function betyg(p, n = '') {
  const pts = (v, steg, max) => Math.min(max, Math.floor(Math.max(0, v) / steg)), gr = GRONT.test(n) && p[0] < 200;
  const s = pts(p[0], 80, 10) + (gr ? 0 : pts(p[5], 4.5, 10)) + (gr ? 0 : pts(p[6], 1, 10)) + pts(p[7], .225, 10) - pts(p[4], .9, 5) - pts(p[1], 1.6, 5) - (gr ? 5 : 0);
  return s <= -1 ? 5 : s <= 2 ? 4 : s <= 9 ? 3 : s <= 17 ? 2 : 1;
}
const betygHtml = (p, n) => { const b = betyg(p, n); return `<span class="bety" aria-label="Betyg ${b} av 5: ${BETYG[b]}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span>`; };

/* Mål ur profilen: Mifflin–St Jeor × aktivitet. Aldrig under 1 200/1 500 kcal, och ingen viktnedgång under 18 år eller vid undervikt */
const DIETS = { balans: ['Balanserad', 20, 50, 30], protein: ['Proteinrik', 30, 40, 30], medelhav: ['Medelhavskost', 20, 45, 35], lagkolh: ['Lågkolhydrat', 25, 25, 50], keto: ['Keto', 20, 5, 75], egen: ['Egen fördelning', 0, 0, 0] };
const AKT = [[1.2, 'Stillasittande'], [1.375, 'Lite rörelse'], [1.55, 'Rör mig mycket'], [1.725, 'Fysiskt jobb']];
const prof = () => ({ kon: 'k', ar: '', langd: '', akt: 1.375, mal: 'hall', takt: .25, diet: 'balans', kcal: '', pr: 20, ko: 50, fe: 30, vatten: 2000, traning: true, ...store.get('matProfil', {}) });
const vikt = () => { const k = store.get('kropp', {}), d = Object.keys(k).filter(d => k[d].vikt).sort().at(-1); return d ? k[d].vikt : 0; };
function matMal() {
  const p = prof(), kg = vikt(), ar = new Date().getFullYear() - num(p.ar), klar = kg > 0 && num(p.langd) > 0 && num(p.ar) > 1900, bmi = klar ? kg / (p.langd / 100) ** 2 : 0, barn = klar && ar < 18;
  let kcal = 2000, mal = p.mal, varn = '';
  if (klar) {
    if (mal === 'ner' && (barn || bmi < 18.5)) { mal = 'hall'; varn = barn ? 'Under 18 år räknas inget mål för viktnedgång. Prata med skolhälsovården eller vårdcentralen om du funderar på din vikt.' : 'Din vikt ligger redan under normalvikt, så målet räknas som att hålla vikten.'; }
    const bmr = 10 * kg + 6.25 * p.langd - 5 * ar + (p.kon === 'm' ? 5 : -161), golv = p.kon === 'm' ? 1500 : 1200;
    kcal = Math.max(golv, bmr * p.akt + (mal === 'hall' ? 0 : (mal === 'ner' ? -1 : 1) * p.takt * 1100));
  }
  if (num(p.kcal) && !barn) kcal = clamp(num(p.kcal), p.kon === 'm' ? 1500 : 1200, 6000);
  kcal = Math.round(kcal / 10) * 10;
  const [, a, b, c] = p.diet === 'egen' ? [0, num(p.pr), num(p.ko), num(p.fe)] : DIETS[p.diet];
  return { klar, varn, barn, bmi, kcal, v: [kcal, kcal * a / 400, kcal * b / 400, kcal * c / 900, 25 + (p.kon === 'm' ? 10 : 0), kcal * .1 / 4, kcal * .1 / 9, 6], vatten: num(p.vatten) || 2000 };
}
const day = d => ({ vatten: 0, gront: 0, fisk: 0, akt: [], ...store.get('matDag', {})[d], m: { f: [], l: [], d: [], s: [], ...store.get('matDag', {})[d]?.m } });
const setDay = (d, o) => store.set('matDag', { ...store.get('matDag', {}), [d]: o });
const dayItems = o => Object.values(o.m).flat();
// Träning: pass ur loggen (cirka 4 kcal per kilo och timme utöver vila) och det man lägger till själv
const passKcal = d => Math.round(gymPasses().filter(p => isoDay(p.t) === d).reduce((a, p) => a + passMin(p) / 60 * 4 * (vikt() || 75), 0));
const burned = d => passKcal(d) + day(d).akt.reduce((a, x) => a + x.kcal, 0);
const dayGoal = d => matMal().kcal + (prof().traning ? burned(d) : 0);
const dayName = d => { const t = isoDay(Date.now()); return d === t ? 'Idag' : d === addDays(t, -1) ? 'Igår' : d === addDays(t, 1) ? 'Imorgon' : glDay(new Date(d + 'T12:00')).replace(/^./, c => c.toUpperCase()); };

/* ---------- Dagboken ---------- */
const ring = (v, max) => { const k = clamp(max ? v / max * 100 : 0, 0, 100); return `<svg class="ring ${v > max * 1.1 ? 'over' : ''}" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" pathLength="100"/><circle class="rg" cx="60" cy="60" r="52" pathLength="100" style="stroke-dashoffset:${100 - k}"/></svg>`; };
const step = (k, v, max, icon, lab, enh) => `<div class="stegr"><span><b>${lab}</b><small>${enh}</small></span><div class="prickar">${Array.from({ length: max }, (_, i) => `<i class="${i < v ? 'on' : ''}">${icon}</i>`).join('')}</div><button class="glx" data-act="steg" data-k="${k}" data-d="-1" aria-label="Minska ${lab}">−</button><button class="glx" data-act="steg" data-k="${k}" data-d="1" aria-label="Öka ${lab}">+</button></div>`;
const itemTxt = it => it.t ? it.info || '' : `${fmt(it.g, 0)} g${it.b ? ' · ' + esc(it.b) : ''}`;
PAGE.mat = { title: 'Mat', html() {
  const o = day(matD), M = matMal(), goal = dayGoal(matD), v = addV(dayItems(o)), left = Math.round(goal - v[0]), br = burned(matD), fa = store.get('matFasta', null);
  return `<div class="bladdra"><button class="round glass" data-act="matd" data-d="-1" aria-label="Dagen innan">‹</button><b>${dayName(matD)}</b><button class="round glass" data-act="matd" data-d="1" aria-label="Dagen efter">›</button></div>
    <div class="card glass pad"><div class="kal"><span><b>${fmt(v[0], 0)}</b><small>ätit</small></span><div class="ringw">${ring(v[0], goal)}<div><b>${fmt(Math.abs(left), 0)}</b><small>${left < 0 ? 'kcal över' : 'kcal kvar'}</small></div></div><button data-act="open" data-v="aktivitet"><b>${fmt(br, 0)}</b><small>tränat ›</small></button></div>
      <div class="makro">${[2, 1, 3].map(i => `<span><small>${NUTR[i]}</small>${meter(v[i], M.v[i])}<b>${fmt(v[i], 0)} / ${fmt(M.v[i], 0)} g</b></span>`).join('')}</div>
      <button class="lank" data-act="open" data-v="naring">All näring för dagen ›</button></div>
    ${M.klar ? '' : rowCard('data-act="open" data-v="matmal"', 'target', 'Ställ in ditt mål', 'Nu visas ett schablonmål på 2 000 kcal')}
    ${Object.entries(MEALS).map(([m, n]) => { const l = o.m[m], y = day(addDays(matD, -1)).m[m]; return `<div class="card glass pad maltid"><div class="glhead rad"><b>${n}</b><small>${l.length ? `${fmt(addV(l)[0], 0)} kcal` : ''}</small><button class="plus" data-act="open" data-v="lagg" data-m="${m}" aria-label="Lägg till ${n.toLowerCase()}">+</button></div>
      ${l.map((it, i) => `<button class="glrr" data-act="rad" data-m="${m}" data-i="${i}"><span><b>${esc(it.n)}</b><small>${itemTxt(it)}</small></span><em>${fmt(itemV(it)[0], 0)}</em><span class="chev">❯</span></button>`).join('')}
      ${l.length > 1 ? `<button class="lank" data-act="sparam" data-m="${m}">Spara som måltid</button>` : ''}${!l.length && y.length ? `<button class="lank" data-act="somigar" data-m="${m}">Samma som dagen innan (${fmt(addV(y)[0], 0)} kcal)</button>` : ''}</div>`; }).join('')}
    <div class="card glass pad"><div class="stegr"><span><b>Vatten</b><small>${fmt(o.vatten / 1000, 2)} av ${fmt(M.vatten / 1000, 2)} liter</small></span>${meter(o.vatten, M.vatten, 'vatten')}<button class="glx" data-act="steg" data-k="vatten" data-d="-250" aria-label="Ta bort ett glas">−</button><button class="glx" data-act="steg" data-k="vatten" data-d="250" aria-label="Lägg till ett glas, 2,5 dl">+</button></div>
      ${step('gront', o.gront, 5, '🥦', 'Frukt & grönt', 'cirka 100 g per portion')}${step('fisk', o.fisk, 1, '🐟', 'Fisk', '2–3 gånger i veckan')}</div>
    ${rowCard('data-act="open" data-v="poang"', 'star', 'Matpoäng', (s => s ? `${s.tot} av 100 senaste 7 dagarna` : 'Logga en dag för att få poäng')(score()))}
    ${rowCard('data-act="open" data-v="recept"', 'book', 'Recept', `${RECEPT.length} recept med uträknad näring`)}
    ${rowCard('data-act="open" data-v="meny"', 'cal', 'Veckomeny', 'Matplan och inköpslista')}
    ${rowCard('data-act="open" data-v="fasta"', 'clock', 'Fasta', fa ? `Pågår sedan ${hm(Math.floor((Date.now() - fa.start) / 6e4))}` : 'Timer för ätfönster')}
    ${rowCard('data-act="open" data-v="matmal"', 'target', 'Mål och kost', `${fmt(M.kcal, 0)} kcal · ${DIETS[prof().diet][0]}`)}`;
} };
ACT.matd = b => { matD = addDays(matD, +b.dataset.d); draw(); };
ACT.steg = b => { const o = day(matD), k = b.dataset.k; o[k] = clamp(o[k] + +b.dataset.d, 0, k === 'vatten' ? 8000 : 15); setDay(matD, o); draw(); };
ACT.somigar = b => { const o = day(matD); o.m[b.dataset.m] = structuredClone(day(addDays(matD, -1)).m[b.dataset.m]); setDay(matD, o); draw(); };
ACT.sparam = b => { const n = prompt('Vad ska måltiden heta?', MEALS[b.dataset.m]); if (!n?.trim()) return; store.set('matRatter', [...store.get('matRatter', []), { id: 'r' + Date.now(), n: n.trim().slice(0, 60), items: day(matD).m[b.dataset.m] }]); toast('Sparad under Egna'); };
ACT.rad = b => { const it = day(matD).m[b.dataset.m][+b.dataset.i]; food = it; open('livs', { m: b.dataset.m, i: +b.dataset.i, g: it.g }); };
const naringHtml = (v, mal) => `<div class="nar">${[0, 1, 2, 5, 4, 3, 6, 7].map(i => `<div class="${i === 5 || i === 6 ? 'in' : ''}"><span>${i === 5 ? 'varav sockerarter' : i === 6 ? 'varav mättat fett' : NUTR[i]}</span><b>${fmt(v[i], i === 7 ? 2 : i ? 1 : 0)} ${i ? 'g' : 'kcal'}</b>${mal ? `<small>${i > 4 ? 'högst' : 'mål'} ${fmt(mal[i], 0)}</small>` : ''}</div>`).join('')}</div>`;
VIEW.naring = { title: 'Dagens näring', html() { const o = day(matD), v = addV(dayItems(o)), M = matMal(), e = v[1] * 4 + v[2] * 4 + v[3] * 9;
  return `<div class="card glass pad">${tiles([[2, 'kolhydrater', 4], [1, 'protein', 4], [3, 'fett', 9]].map(([i, n, k]) => [`${e ? fmt(v[i] * k / e * 100, 0) : 0} %`, n]))}</div><div class="card glass pad">${naringHtml(v, M.v)}</div>`; } };

/* Träning och annan aktivitet. MET minus vilan */
const AKTS = [['Promenad', 2.5], ['Löpning', 8.5], ['Cykling', 5.5], ['Simning', 5], ['Fotboll', 6], ['Innebandy', 6], ['Padel', 5], ['Yoga', 1.8], ['Längdskidor', 7.5], ['Annat', 3.5]];
VIEW.aktivitet = { title: 'Träning', html() { const o = day(matD), pk = passKcal(matD);
  return `${pk ? `<div class="card glass pad"><div class="glrr"><span><b>Gympass</b><small>Ur din logg, uppskattat</small></span><em>${fmt(pk, 0)} kcal</em></div></div>` : ''}
    ${o.akt.length ? `<div class="card glass pad">${o.akt.map((x, i) => `<div class="glrr"><span><b>${esc(x.n)}</b><small>${x.min} min</small></span><em>${fmt(x.kcal, 0)} kcal</em><button class="glx" data-act="delakt" data-i="${i}" aria-label="Ta bort">×</button></div>`).join('')}</div>` : ''}
    <form class="card glass form" data-form="akt">${choice('Aktivitet', 'name="a"', AKTS.map(([n], i) => [i, n]), 0)}${field('Tid', 'name="min" inputmode="numeric" placeholder="30"', 'min')}<button class="glbtn bred">Lägg till</button></form>
    <div class="card glass form">${choice('Räkna med träning i dagens mål', 'data-inp="prof" data-k="traning"', [['1', 'Ja'], ['', 'Nej']], prof().traning ? '1' : '')}</div><p class="glinfo">Förbränningen är en grov uppskattning.</p>`; } };
FORM.akt = f => { const min = clamp(Math.round(num(f.min.value)), 0, 600), [n, met] = AKTS[+f.a.value]; if (!min) return toast('Skriv hur länge'); const o = day(matD); o.akt = [...o.akt, { n, min, kcal: Math.round(met * (vikt() || 75) * min / 60) }]; setDay(matD, o); draw(); };
ACT.delakt = b => { const o = day(matD); o.akt.splice(+b.dataset.i, 1); setDay(matD, o); draw(); };

/* ---------- Lägga till ---------- */
const foodRow = (f, i) => `<div class="frad"><button class="glrr" data-act="visa" data-i="${i}"><span><b>${esc(f.n)}</b><small>${f.b ? esc(f.b) + ' · ' : ''}${fmt(f.p[0] * portOf(f) / 100, 0)} kcal · ${fmt(portOf(f), 0)} g</small></span>${betygHtml(f.p, f.n)}</button><button class="plus" data-act="snabbadd" data-i="${i}" aria-label="Lägg till ${esc(f.n)}">+</button></div>`;
const foodKey = f => f.n + '|' + (f.b || '');
const recent = () => { const D = store.get('matDag', {}), out = new Map(); Object.keys(D).sort().reverse().slice(0, 60).forEach(d => Object.values(D[d].m || {}).flat().reverse().forEach(f => f.p && !out.has(foodKey(f)) && out.set(foodKey(f), { n: f.n, b: f.b, p: f.p, u: f.g }))); return [...out.values()].slice(0, 40); };
function laggList() {
  if (laggQ) {
    const l = foodSearch(laggQ); hits = [...l, ...(offList || [])];
    return `${l.length ? `<div class="card glass pad">${l.map(foodRow).join('')}</div>` : empty('Inget i databasen. Prova att söka bland varor i affären.')}
      ${offList ? `<div class="shophead">Varor i affären</div>${offList.length ? `<div class="card glass pad">${offList.map((f, i) => foodRow(f, l.length + i)).join('')}</div>` : empty('Inga varor hittades.')}` : `<button class="shopclear glass" data-act="offsok" ${offState ? 'disabled' : ''}>${offState || 'Sök bland varor i affären'}</button>`}`;
  }
  const r = store.get('matRatter', []);
  hits = laggTab === 'senaste' ? recent() : laggTab === 'fav' ? store.get('matFav', []) : store.get('matEgna', []);
  return `${seg('laggtab', [['senaste', 'Senaste'], ['fav', 'Favoriter'], ['egna', 'Egna']], laggTab)}
    ${laggTab === 'egna' && r.length ? `<div class="card glass pad">${r.map((x, i) => `<div class="frad"><button class="glrr" data-act="addratt" data-i="${i}"><span><b>${esc(x.n)}</b><small>${fmt(addV(x.items)[0], 0)} kcal · ${x.items.map(y => esc(y.n)).join(', ')}</small></span></button><button class="glx" data-act="delratt" data-i="${i}" aria-label="Ta bort ${esc(x.n)}">×</button></div>`).join('')}</div>` : ''}
    ${hits.length ? `<div class="card glass pad">${hits.map(foodRow).join('')}</div>` : laggTab === 'egna' && r.length ? '' : empty({ senaste: 'Det du loggar hamnar här.', fav: 'Tryck på stjärnan på ett livsmedel för att spara det här.', egna: 'Egna livsmedel och sparade måltider hamnar här.' }[laggTab])}`;
}
VIEW.lagg = { title: p => MEALS[p.m], html: () => `<form class="shopadd glass" data-form="stang"><input type="search" data-inp="matq" value="${esc(laggQ)}" placeholder="Sök livsmedel …" aria-label="Sök livsmedel" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></form>
  <div class="snabb"><button class="card glass" data-act="open" data-v="skanna">${I.scan}<span>Streckkod</span></button><button class="card glass" data-act="open" data-v="skriv">${I.doc}<span>Skriv/prata</span></button><button class="card glass" data-act="open" data-v="kcal">${I.calc}<span>Kalorier</span></button><button class="card glass" data-act="open" data-v="egen">${I.gear}<span>Eget</span></button></div>
  <div id="laggList">${laggList()}</div>`, after() { if (!FOODS.length) matLoad.then(() => $('#laggList') && ($('#laggList').innerHTML = laggList())); }, close: () => { laggQ = ''; offList = null; offState = ''; } };
const laggRe = () => { if ($('#laggList')) $('#laggList').innerHTML = laggList(); };
INP.matq = (i, ev) => { if (ev !== 'input') return; laggQ = i.value.trim(); offList = null; offState = ''; laggRe(); };
ACT.laggtab = b => { laggTab = b.dataset.id; laggRe(); };
const curMeal = () => stack.find(w => w.v === 'lagg')?.p.m || MEALS[topWin()?.p.m] && topWin().p.m || 's';
function addItems(m, items, msg) { const o = day(matD); o.m[m] = [...o.m[m], ...items]; if (!setDay(matD, o)) return; toast(msg || `${items.length === 1 ? items[0].n.slice(0, 30) : plural(items.length, 'sak', 'saker')} i ${MEALS[m].toLowerCase()}`); }
ACT.snabbadd = b => { const f = hits[+b.dataset.i]; addItems(curMeal(), [toItem(f, portOf(f))]); };
ACT.visa = b => { food = hits[+b.dataset.i]; open('livs', { m: curMeal(), g: portOf(food) }); };
ACT.addratt = b => { const r = store.get('matRatter', [])[+b.dataset.i]; addItems(curMeal(), structuredClone(r.items), `${r.n} tillagd`); };
ACT.delratt = b => { if (!confirm('Ta bort måltiden?')) return; store.set('matRatter', store.get('matRatter', []).filter((_, i) => i !== +b.dataset.i)); laggRe(); };

/* Open Food Facts: bara det man själv söker på eller skannar skickas dit */
const offFood = x => { const u = x.nutriments || {}, g = k => num(u[k + '_100g']), kc = num(u['energy-kcal_100g']) || num(u.energy_100g) / 4.184, n = x.product_name_sv || x.product_name; if (!n || !(kc > 0 || 'proteins_100g' in u)) return null;
  const b = [].concat(x.brands || []).join(', ').replace(/\b[a-z]{2}:/g, ''), s = num(x.serving_quantity); return { n: String(n).slice(0, 80), b: b.split(',')[0].trim().slice(0, 40), p: [Math.round(kc), g('proteins'), g('carbohydrates'), g('fat'), g('fiber'), g('sugars'), g('saturated-fat'), g('salt')].map(v => Math.round(v * 100) / 100), ...(s > 0 && s < 1000 && { u: Math.round(s) }) }; };
const OFF_F = 'product_name,product_name_sv,brands,nutriments,serving_quantity,code';
const getJson = (url, ms = 12e3) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, { signal: c.signal, referrerPolicy: 'no-referrer' }).then(r => r.ok || r.status === 404 ? r.json() : Promise.reject(r.status)).finally(() => clearTimeout(t)); };
ACT.offsok = async () => {
  const q = laggQ; offState = 'Söker …'; laggRe();
  try { const r = await getJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=30&langs=sv,en&fields=${OFF_F}`); if (q !== laggQ) return; offList = (r.hits || []).map(offFood).filter(Boolean).slice(0, 25); offState = ''; }
  catch { if (q !== laggQ) return; offState = ''; toast(navigator.onLine === false ? 'Kräver internet' : 'Sökningen svarade inte, prova igen'); }
  laggRe();
};
async function offCode(code) {
  const own = store.get('matEgna', []).find(f => f.kod === code); if (own) return own;
  const r = await getJson(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=${OFF_F}`); return r.product ? offFood(r.product) : null;
}

/* Ett livsmedel: mängd, betyg och näring. p.i finns när man ändrar en rad i dagboken */
const livsOut = p => { const f = food, v = f.t || f.p.map(x => x * num(p.g) / 100); return `<div class="stor">${fmt(v[0], 0)} kcal</div>${naringHtml(v)}`; };
VIEW.livs = { title: () => food.n, html(p) {
  const f = food, edit = p.i != null, fav = store.get('matFav', []).some(x => foodKey(x) === foodKey(f)), u = portOf(f);
  return `<div class="card glass pad">${f.b ? `<p class="fin">${esc(f.b)}</p>` : ''}${f.t ? '' : `<div class="glhead rad"><span>${betygHtml(f.p, f.n)} ${BETYG[betyg(f.p, f.n)]}</span><button class="glpill ${fav ? 'on' : ''}" data-act="fav">${fav ? '★ Favorit' : '☆ Favorit'}</button></div>
      <div class="form">${field('Mängd', `id="livsG" data-inp="livsg" inputmode="decimal" value="${fmt(p.g, 1).replace(/\s/g, '')}"`, 'g')}</div><div class="hscroll">${[...new Set([u, u * 2, 50, 100, 150, 200, Math.round(dlOf(f))])].map(g => `<button class="glchip" data-act="setg" data-g="${g}">${g} g${g === u ? ' · 1 st/portion' : g === Math.round(dlOf(f)) && g !== 100 ? ' · 1 dl' : ''}</button>`).join('')}</div>`}
      <div id="livsOut">${livsOut(p)}</div></div>
    <div class="card glass form">${choice('Måltid', 'id="livsM"', Object.entries(MEALS), p.m)}</div>
    <div class="glrow glfoot"><button class="shopclear glass gron" data-act="livsok">${edit ? 'Spara' : 'Lägg till'}</button>${edit ? '<button class="shopclear glass gldanger" data-act="livsdel">Ta bort</button>' : ''}</div>`;
} };
INP.livsg = i => { topWin().p.g = num(i.value); $('#livsOut').innerHTML = livsOut(topWin().p); };
ACT.setg = b => { $('#livsG').value = b.dataset.g; INP.livsg($('#livsG')); };
ACT.fav = b => { const l = store.get('matFav', []), k = foodKey(food), on = l.some(x => foodKey(x) === k); store.set('matFav', on ? l.filter(x => foodKey(x) !== k) : [...l, { n: food.n, b: food.b, p: food.p, u: portOf(food) }]); b.classList.toggle('on', !on); b.textContent = on ? '☆ Favorit' : '★ Favorit'; };
ACT.livsok = () => {
  const p = topWin().p, m = $('#livsM').value, it = food.t ? food : toItem(food, num(p.g)); if (!food.t && !(it.g > 0 && it.g <= 5000)) return toast('Skriv en mängd mellan 1 och 5 000 g');
  if (p.i == null) addItems(m, [it]);
  else { const o = day(matD); if (m === p.m) o.m[m][p.i] = it; else { o.m[p.m].splice(p.i, 1); o.m[m].push(it); } setDay(matD, o); }
  back();
};
ACT.livsdel = () => { const p = topWin().p, o = day(matD); o.m[p.m].splice(p.i, 1); setDay(matD, o); back(); };

/* Skriv eller diktera en hel måltid */
VIEW.skriv = { title: 'Skriv eller prata', html: () => `<textarea class="glass note" id="skrivT" rows="3" data-inp="skriv" placeholder="2 ägg, 100 g havregryn och 2 dl mjölk"></textarea><p class="glinfo">Tryck på mikrofonen på tangentbordet för att prata in.</p><div id="skrivUt"></div>` };
let skrivR = [];
INP.skriv = i => { const { rows, miss } = parseFoods(i.value); skrivR = rows;
  $('#skrivUt').innerHTML = (rows.length ? `<div class="card glass pad">${rows.map(r => `<div class="glrr"><span><b>${esc(r.n)}</b><small>${fmt(r.g, 0)} g</small></span><em>${fmt(itemV(r)[0], 0)} kcal</em></div>`).join('')}</div><button class="shopclear glass gron" data-act="skrivok">Lägg till ${fmt(addV(rows)[0], 0)} kcal</button>` : '') + (miss.length ? `<p class="glinfo">Hittade inte: ${miss.map(esc).join(', ')}</p>` : ''); };
ACT.skrivok = () => { addItems(curMeal(), skrivR); back(); };

VIEW.kcal = { title: 'Snabba kalorier', html: () => `<form class="card glass form" data-form="kcal">${field('Namn', 'name="n" placeholder="Lunch ute"')}${field('Kalorier', 'name="k" inputmode="numeric"', 'kcal')}${field('Protein', 'name="p" inputmode="decimal"', 'g')}${field('Kolhydrater', 'name="c" inputmode="decimal"', 'g')}${field('Fett', 'name="f" inputmode="decimal"', 'g')}<button class="glbtn bred">Lägg till</button></form><p class="glinfo">Bara kalorier behövs.</p>` };
FORM.kcal = f => { const k = num(f.k.value); if (!(k > 0 && k < 10000)) return toast('Skriv hur många kalorier'); addItems(curMeal(), [{ n: f.n.value.trim().slice(0, 60) || 'Snabba kalorier', t: [k, num(f.p.value), num(f.c.value), num(f.f.value), 0, 0, 0, 0], info: 'Egen siffra' }]); back(); };
VIEW.egen = { title: 'Eget livsmedel', html: p => `<form class="card glass form" data-form="egen">${field('Namn', 'name="n"')}${field('Märke', 'name="b"')}${field('En portion', 'name="u" inputmode="decimal" placeholder="100"', 'g')}${NUTR.map((n, i) => field(n, `name="v${i}" inputmode="decimal"`, i ? 'g' : 'kcal')).join('')}<input type="hidden" name="kod" value="${esc(p.kod || '')}"><button class="glbtn bred">Spara</button></form><p class="glinfo">Skriv värdena per 100 g, de står på förpackningen.</p>` };
FORM.egen = f => { const n = f.n.value.trim().slice(0, 60); if (!n || !f.v0.value) return toast('Namn och kalorier behövs'); food = { id: 'e' + Date.now(), n, b: f.b.value.trim().slice(0, 40), u: num(f.u.value) || 100, p: NUTR.map((_, i) => num(f['v' + i].value)), ...(f.kod.value && { kod: f.kod.value }) }; store.set('matEgna', [...store.get('matEgna', []), food]); const m = curMeal(); back(false); if (isView('skanna')) back(false); laggTab = 'egna'; open('livs', { m, g: food.u }); };

/* ---------- Streckkod ----------
   Androids inbyggda läsare används där den finns. iPhone saknar den, så där läses EAN-13, EAN-8 och UPC-A ur kamerabilden här. */
const EANW = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map(s => [...s].map(Number));
const EANP = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const eanOk = c => /^(\d{8}|\d{13})$/.test(c) && [...c].reverse().reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
function eanRow(gray) {                                   // en rad gråskala → koden eller ''
  const n = gray.length, W = Math.max(8, n >> 4), runs = []; let last = -1;
  const pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + gray[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - W), b = Math.min(n, i + W), bl = gray[i] < (pre[b] - pre[a]) / (b - a) - 4 ? 1 : 0; if (bl === last) runs[runs.length - 1][1]++; else { runs.push([bl, 1]); last = bl; } }
  const digit = (r, i, g) => { const w = [r[i][1], r[i + 1][1], r[i + 2][1], r[i + 3][1]], s = w[0] + w[1] + w[2] + w[3]; let best = [1.9, -1, ''];
    EANW.forEach((p, d) => { for (const k of g ? 'LG' : 'L') { let e = 0; for (let j = 0; j < 4; j++) e += Math.abs(w[j] * 7 / s - (k === 'L' ? p[j] : p[3 - j])); if (e < best[0]) best = [e, d, k]; } }); return best; };
  const scan = r => { for (const [half, mods] of [[6, 95], [4, 67]]) { const len = half * 8 + 11;
    for (let i = 0; i + len <= r.length; i++) {
      if (!r[i][0]) continue; let tot = 0; for (let j = 0; j < len; j++) tot += r[i + j][1]; const m = tot / mods;
      if ([0, 1, 2, len - 3, len - 2, len - 1].some(j => Math.abs(r[i + j][1] / m - 1) > .75) || i && r[i - 1][1] < m * 4) continue;
      let code = '', par = '', ok = true;
      for (let d = 0; d < half * 2 && ok; d++) { const [, v, k] = digit(r, i + 3 + d * 4 + (d >= half ? 5 : 0), half === 6 && d < half); if (v < 0) ok = false; else { code += v; if (d < half) par += k; } }
      if (!ok) continue; if (half === 6) { const f = EANP.indexOf(par); if (f < 0) continue; code = f + code; }
      if (eanOk(code)) return code;
    } } return ''; };
  return scan(runs) || scan(runs.slice().reverse());
}
function eanImage(ctx, w, h) { for (let k = 1; k < 16; k++) { const y = Math.floor(h * (.5 + (k % 2 ? 1 : -1) * Math.floor(k / 2) * .055)), d = ctx.getImageData(0, y, w, 1).data, g = new Float64Array(w); for (let x = 0; x < w; x++) g[x] = d[x * 4] * .3 + d[x * 4 + 1] * .6 + d[x * 4 + 2] * .1; const c = eanRow(g); if (c) return c; } return ''; }
let cam = null;
const camStop = () => { const c = cam; cam = null; c?.s?.getTracks().forEach(t => t.stop()); };
VIEW.skanna = { title: 'Streckkod', html: () => `<div class="kamera glass"><video id="camV" playsinline muted></video><i></i><span id="camT">Startar kameran …</span></div><form class="shopadd glass" data-form="kod"><input name="k" inputmode="numeric" placeholder="Eller skriv siffrorna" aria-label="Streckkodens siffror" autocomplete="off"><button aria-label="Sök">›</button></form><p class="glinfo">Koden slås upp hos Open Food Facts. Kamerabilden lämnar aldrig telefonen.</p>`,
  after() { if (!cam) camStart(); }, close: camStop };
document.addEventListener('visibilitychange', () => { if (document.hidden) camStop(); else if (isView('skanna') && !cam) camStart(); });
async function camStart() {
  const me = cam = {}, say = t => $('#camT') && ($('#camT').textContent = t);
  if (!navigator.mediaDevices?.getUserMedia) return say('Kameran går inte att använda här. Skriv siffrorna i stället.');
  try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); if (cam !== me) return s.getTracks().forEach(t => t.stop()); me.s = s; }
  catch { return say('Ingen åtkomst till kameran. Tillåt den i telefonens inställningar eller skriv siffrorna.'); }
  const v = $('#camV'); if (!v) return camStop(); v.srcObject = me.s; await v.play().catch(() => {}); say('Håll streckkoden i rutan');
  let det = null; try { if ((await window.BarcodeDetector?.getSupportedFormats?.())?.includes('ean_13')) det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }); } catch {}
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true }); let prev = '';
  while (cam === me) {
    await new Promise(r => setTimeout(r, 120)); if (cam !== me || !v.videoWidth) continue;
    let c = ''; try { c = det ? (await det.detect(v))[0]?.rawValue || '' : (cv.width = v.videoWidth, cv.height = v.videoHeight, ctx.drawImage(v, 0, 0), eanImage(ctx, cv.width, cv.height)); } catch { det = null; }
    if (c.length === 12) c = '0' + c;
    if (cam === me && c && c === prev && eanOk(c)) { haptic(30); say('Söker ' + c); return findCode(c); }
    if (c) prev = c;                                      // samma svar två gånger i rad krävs
  }
}
async function findCode(c) {
  const w = topWin(), m = curMeal(); let f;
  try { f = await offCode(c); } catch { if (topWin() === w) { toast(navigator.onLine === false ? 'Kräver internet' : 'Fick inget svar, prova igen'); camStop(); camStart(); } return; }
  if (topWin() !== w) return; camStop();
  if (f) { food = f; back(false); return open('livs', { m, g: portOf(f) }); }
  if (confirm(`Varan ${c} finns inte i databasen. Vill du lägga in den själv?`)) open('egen', { kod: c }); else camStart();
}
FORM.kod = f => { let c = f.k.value.replace(/\D/g, ''); if (c.length === 12) c = '0' + c; if (!eanOk(c)) return toast('Koden ska ha 8 eller 13 siffror och stämma'); f.k.blur(); findCode(c); };

/* ---------- Mål ---------- */
VIEW.matmal = { title: 'Mål och kost', html() { const p = prof(), M = matMal();
  return `<div class="card glass pad"><div class="stor">${fmt(M.kcal, 0)} kcal</div>${tiles([[`${fmt(M.v[2], 0)} g`, 'kolhydrater'], [`${fmt(M.v[1], 0)} g`, 'protein'], [`${fmt(M.v[3], 0)} g`, 'fett']])}${M.varn ? `<p class="fin varn">${M.varn}</p>` : ''}${M.klar ? '' : '<p class="fin">Fyll i vikt, längd och födelseår så räknas målet ut åt dig.</p>'}</div>
    <div class="card glass form">${choice('Kön (för formeln)', 'data-inp="prof" data-k="kon"', [['k', 'Kvinna'], ['m', 'Man']], p.kon)}${field('Född år', `data-inp="prof" data-k="ar" inputmode="numeric" value="${esc(p.ar)}" placeholder="2000"`)}${field('Längd', `data-inp="prof" data-k="langd" inputmode="decimal" value="${esc(p.langd)}"`, 'cm')}${field('Vikt idag', `data-inp="viktidag" inputmode="decimal" value="${vikt() ? fmt(vikt()) : ''}"`, 'kg')}
      ${choice('Vardag, utan träning', 'data-inp="prof" data-k="akt"', AKT, p.akt)}${choice('Jag vill', 'data-inp="prof" data-k="mal"', [['ner', 'Gå ner i vikt'], ['hall', 'Hålla vikten'], ['upp', 'Gå upp i vikt']], p.mal)}${p.mal === 'hall' ? '' : choice('Takt', 'data-inp="prof" data-k="takt"', [[.25, '0,25 kg i veckan'], [.5, '0,5 kg i veckan']], p.takt)}</div>
    <div class="card glass form">${choice('Kost', 'data-inp="prof" data-k="diet"', Object.entries(DIETS).map(([k, d]) => [k, d[1] ? `${d[0]} (${d[2]}/${d[1]}/${d[3]})` : d[0]]), p.diet)}${p.diet === 'egen' ? `${field('Kolhydrater', `data-inp="prof" data-k="ko" inputmode="numeric" value="${p.ko}"`, '%')}${field('Protein', `data-inp="prof" data-k="pr" inputmode="numeric" value="${p.pr}"`, '%')}${field('Fett', `data-inp="prof" data-k="fe" inputmode="numeric" value="${p.fe}"`, '%')}${num(p.pr) + num(p.ko) + num(p.fe) === 100 ? '' : '<p class="fin varn">Procenten ska bli 100 tillsammans.</p>'}` : ''}
      ${field('Eget kalorimål', `data-inp="prof" data-k="kcal" inputmode="numeric" value="${esc(p.kcal)}" placeholder="Räknas ut"`, 'kcal')}${field('Vatten per dag', `data-inp="prof" data-k="vatten" inputmode="numeric" value="${p.vatten}"`, 'ml')}${choice('Räkna med träning i målet', 'data-inp="prof" data-k="traning"', [['1', 'Ja'], ['', 'Nej']], p.traning ? '1' : '')}</div>
    <p class="glinfo">Kosten visas som kolhydrater/protein/fett i procent. Målet är en uppskattning och ersätter inte råd från vården. Är du gravid, ammar eller har haft en ätstörning passar kaloriräkning inte, prata med vården i stället.</p>`; } };
INP.prof = (i, ev) => { if (ev !== 'change') return; const k = i.dataset.k, v = k === 'traning' ? !!i.value : ['kon', 'mal', 'diet'].includes(k) ? i.value : i.value.trim() ? num(i.value) : ''; store.set('matProfil', { ...store.get('matProfil', {}), [k]: v }); draw(); };
const setKropp = (d, k, v) => { const a = store.get('kropp', {}), o = { ...a[d] }; if (v > 0) o[k] = v; else delete o[k]; if (Object.keys(o).length) a[d] = o; else delete a[d]; store.set('kropp', a); };
INP.viktidag = (i, ev) => { if (ev !== 'change') return; const v = num(i.value); if (v && (v < 25 || v > 350)) return toast('Stämmer vikten?'); setKropp(isoDay(Date.now()), 'vikt', v); draw(); };

/* ---------- Matpoäng: de 7 dagarna före idag, bara dagar man loggat mat. Idag är inte slut än och räknas först om inget annat finns ---------- */
function score() {
  const t = isoDay(Date.now()), log = d => dayItems(day(d)).length, v7 = Array.from({ length: 7 }, (_, i) => addDays(t, -i - 1)).filter(log), ds = v7.length ? v7 : [t].filter(log); if (!ds.length) return null;
  const M = matMal(), snitt = f => ds.reduce((a, d) => a + f(day(d), addV(dayItems(day(d))), d), 0) / ds.length, upp = (v, m) => clamp(v / m, 0, 1);
  const delar = [['Kalorier nära målet', 25, snitt((o, v, d) => clamp(1 - Math.max(0, Math.abs(v[0] / dayGoal(d) - 1) - .1) * 3, 0, 1))], ['Protein', 20, snitt((o, v) => upp(v[1], M.v[1]))], ['Fibrer', 15, snitt((o, v) => upp(v[4], M.v[4]))], ['Frukt och grönt', 15, snitt(o => upp(o.gront, 5))], ['Lite mättat fett', 10, snitt((o, v) => clamp(2 - v[6] / M.v[6], 0, 1))], ['Vatten', 10, snitt(o => upp(o.vatten, M.vatten))], ['Fisk', 5, upp(ds.reduce((a, d) => a + day(d).fisk, 0), 2)]];
  return { ds, delar, tot: Math.round(delar.reduce((a, [, w, v]) => a + w * v, 0)) };
}
VIEW.poang = { title: 'Matpoäng', html() { const s = score(), t = isoDay(Date.now()); if (!s) return empty('Logga mat en dag så räknas poängen ut.');
  const pts = Array.from({ length: 14 }, (_, i) => { const d = addDays(t, i - 13); return { l: `${+d.slice(8)}/${+d.slice(5, 7)}`, v: Math.round(addV(dayItems(day(d)))[0]), tip: glDay(new Date(d + 'T12:00')) }; }), low = s.delar.slice().sort((a, b) => a[2] * 1 - b[2] * 1)[0];
  return `<div class="card glass pad"><div class="kal en"><div class="ringw">${ring(s.tot, 100)}<div><b>${s.tot}</b><small>av 100</small></div></div></div><p class="fin mitt">${plural(s.ds.length, 'loggad dag', 'loggade dagar')}.${low[2] < .7 ? ` Mest att vinna på: ${low[0].toLowerCase()}.` : ' Bra jobbat!'}</p></div>
    <div class="card glass pad mlist bredl">${s.delar.map(([n, w, v]) => `<div><span>${n}</span>${meter(v, 1, v >= .9 ? 'klar' : '')}<em>${Math.round(w * v)} / ${w}</em></div>`).join('')}</div>
    <div class="card glass pad"><div class="glhead"><b>Kalorier per dag</b><span>Senaste 14 dagarna, mål ${fmt(matMal().kcal, 0)} kcal</span></div>${chart(pts, { unit: 'kcal', kind: 'bar', dec: 0, label: 'Kalorier per dag' })}</div>`; } };

/* ---------- Fasta ---------- */
VIEW.fasta = { title: 'Fasta', html() { const f = store.get('matFasta', null), h = store.get('matFastaH', []); if (matMal().barn) return empty('Fastetimern är till för vuxna. Regelbundna mål är bäst när man växer.');
  if (f) { const g = (Date.now() - f.start) / 36e5, kvar = Math.max(0, f.tim * 60 - g * 60); return `<div class="card glass pad"><div class="kal en"><div class="ringw">${ring(g, f.tim)}<div><b>${hm(Math.floor(g * 60))}</b><small>${kvar ? `${hm(Math.ceil(kvar))} kvar` : 'Klart!'}</small></div></div></div><p class="fin mitt">Mål ${f.tim} timmar, klart ${glDay(f.start + f.tim * 36e5)} ${new Date(f.start + f.tim * 36e5).toTimeString().slice(0, 5)}</p></div><button class="shopclear glass" data-act="fastslut">Avsluta fastan</button>`; }
  return `<div class="card glass form">${choice('Fasta', 'id="fastT"', [[12, '12 timmar, ät under 12'], [14, '14 timmar, ät under 10'], [16, '16 timmar, ät under 8']], 14)}</div><button class="shopclear glass gron" data-act="faststart">Starta nu</button>${h.length ? `<div class="shophead">Tidigare</div><div class="card glass pad">${h.slice(-10).reverse().map(x => `<div class="glrr"><span><b>${hm(Math.round((x.slut - x.start) / 6e4))}</b><small>${glDay(x.start)}</small></span><em>${x.slut - x.start >= x.tim * 36e5 ? '✓' : ''}</em></div>`).join('')}</div>` : ''}<p class="glinfo">Fasta passar inte alla. Hoppa över det om du är gravid, har diabetes eller har haft en ätstörning.</p>`; } };
ACT.faststart = () => { store.set('matFasta', { start: Date.now(), tim: +$('#fastT').value }); draw(); };
ACT.fastslut = () => { const f = store.get('matFasta', null); store.set('matFastaH', [...store.get('matFastaH', []), { ...f, slut: Date.now() }].slice(-200)); store.set('matFasta', null); draw(); };
setInterval(() => isView('fasta') && draw(), 30e3);

/* ---------- Recept ----------
   [id, namn, typ (f frukost, m huvudrätt, s mellanmål), minuter, portioner, taggar, [[livsmedel, gram, kort namn]], steg]. Näringen räknas ur livsmedlen. */
const TAGG = { vego: 'Vegetariskt', protein: 'Proteinrikt', snabb: 'Snabbt', lagkolh: 'Lågkolhydrat', medelhav: 'Medelhav' };
const RECEPT = [
  ['ovn', 'Overnight oats med blåbär', 'f', 5, 1, 'vego snabb medelhav', [['Havregryn fullkorn', 50, 'Havregryn'], ['Mellanmjölk fett 1,5% berikad', 150, 'Mellanmjölk'], ['Kvarg naturell fett 0,2%', 100, 'Kvarg'], ['Blåbär', 80], ['Chiafrö', 10]], 'Rör ihop allt utom bären i en burk. Ställ i kylen över natten. Toppa med blåbär.'],
  ['prot', 'Bananpannkakor', 'f', 15, 1, 'vego protein', [['Ägg rått', 110, 'Ägg'], ['Banan', 110], ['Havregryn fullkorn', 30, 'Havregryn'], ['Kvarg naturell fett 0,2%', 100, 'Kvarg'], ['Rapsolja', 5]], 'Mosa bananen och vispa ihop med ägg och havregryn. Stek små pannkakor i olja på medelvärme. Servera med kvargen.'],
  ['rora', 'Äggröra på grovt bröd', 'f', 10, 1, 'vego snabb protein', [['Ägg rått', 165, 'Ägg'], ['Bröd fullkorn vete råg fibrer ca 6%', 70, 'Grovt bröd'], ['Tomat', 80], ['Smör fett 80%', 5, 'Smör']], 'Vispa äggen med en nypa salt. Rör dem krämiga i smöret på låg värme. Lägg på brödet med skivad tomat.'],
  ['yogh', 'Yoghurt med nötter och hallon', 'f', 3, 1, 'vego snabb lagkolh medelhav', [['Yoghurt naturell fett 10%', 200, 'Yoghurt 10 %'], ['Hallon', 80], ['Valnötter', 20], ['Pumpafrö', 10]], 'Häll upp yoghurten. Toppa med hallon, nötter och frön.'],
  ['avoagg', 'Avokado med ägg', 'f', 10, 1, 'vego lagkolh snabb', [['Avokado', 100], ['Ägg kokt', 110], ['Tomat', 80], ['Olivolja', 5]], 'Koka äggen i 8 minuter. Dela avokado, ägg och tomat. Ringla över olja och krydda.'],
  ['kycris', 'Kyckling med ris och broccoli', 'm', 25, 2, 'protein', [['Kyckling bröstfilé rå u. skinn', 300, 'Kycklingfilé'], ['Ris jasmin okokt', 140, 'Jasminris'], ['Broccoli', 250], ['Rapsolja', 15], ['Sojasås', 20]], 'Koka riset. Strimla och stek kycklingen i oljan i 6–8 minuter tills den är genomstekt. Koka broccolin i 3 minuter. Servera med soja.'],
  ['lax', 'Ugnslax med potatis och yoghurtsås', 'm', 35, 2, 'protein medelhav', [['Lax odlad Norge fjordlax rå', 250, 'Laxfilé'], ['Potatis höst rå', 450, 'Potatis'], ['Yoghurt naturell fett 3% berikad', 150, 'Yoghurt'], ['Citron', 30], ['Gurka', 150]], 'Koka potatisen. Salta laxen och baka den i 175 grader i cirka 15 minuter. Rör ihop yoghurt, riven gurka och citron.'],
  ['bolo', 'Köttfärssås med spagetti', 'm', 35, 4, 'protein', [['Nöt färs rå fett 10%', 500, 'Nötfärs'], ['Pasta okokt', 320, 'Spagetti'], ['Tomat krossad konserv. m. lag', 500, 'Krossade tomater'], ['Lök gul', 120, 'Gul lök'], ['Morot', 150], ['Olivolja', 15]], 'Fräs lök och riven morot i oljan. Bryn färsen. Häll i tomaterna och låt puttra i 20 minuter. Koka pastan och servera.'],
  ['linsgryta', 'Röd linsgryta med kokos', 'm', 30, 4, 'vego', [['Linser torkade', 280, 'Röda linser'], ['Kokosmjölk fett ca 18%', 400, 'Kokosmjölk'], ['Tomat krossad konserv. m. lag', 400, 'Krossade tomater'], ['Lök gul', 120, 'Gul lök'], ['Spenat färsk', 100, 'Spenat'], ['Rapsolja', 15]], 'Fräs lök och curry i oljan. Häll i linser, kokosmjölk, tomater och 4 dl vatten. Koka i 15–20 minuter. Vänd ner spenaten.'],
  ['halloumi', 'Halloumibowl med bulgur', 'm', 25, 2, 'vego medelhav', [['Ost halloumi rå fett 22%', 200, 'Halloumi'], ['Bulgur', 140], ['Kikärtor konserv. u. lag', 200, 'Kikärtor'], ['Paprika röd', 150, 'Röd paprika'], ['Gurka', 150], ['Hummus kikärtsröra', 60, 'Hummus']], 'Koka bulgurn. Skär grönsakerna och skölj kikärtorna. Stek halloumin gyllene. Lägg upp med hummus.'],
  ['chili', 'Chili med bönor', 'm', 35, 4, 'vego', [['Kidneybönor röda bönor konserv. u. lag', 480, 'Kidneybönor'], ['Svarta bönor konserv. u. lag', 240, 'Svarta bönor'], ['Tomat krossad konserv. m. lag', 800, 'Krossade tomater'], ['Paprika röd', 300, 'Röd paprika'], ['Lök gul', 150, 'Gul lök'], ['Ris långkornigt okokt', 240, 'Ris'], ['Olivolja', 20]], 'Fräs lök, paprika, chili och spiskummin. Häll i tomater och bönor och låt puttra i 20 minuter. Servera med kokt ris.'],
  ['tofu', 'Tofuwok med nudlar', 'm', 20, 2, 'vego snabb', [['Tofu fast', 270, 'Tofu'], ['Nudlar äggnudlar okokta', 140, 'Äggnudlar'], ['Broccoli', 200], ['Morot', 120], ['Sojasås', 30], ['Rapsolja', 20]], 'Stek tofun i tärningar tills den får färg. Woka grönsakerna i 4 minuter. Blanda i kokta nudlar och soja.'],
  ['wrap', 'Kycklingwrap', 'm', 15, 2, 'protein snabb', [['Bröd vitt vetetortilla', 124, 'Tortillabröd'], ['Kyckling bröstfilé rå u. skinn', 250, 'Kycklingfilé'], ['Isbergssallat', 100, 'Sallad'], ['Tomat', 120], ['Yoghurt naturell fett 3% berikad', 100, 'Yoghurt'], ['Rapsolja', 10]], 'Strimla, krydda och genomstek kycklingen. Krydda yoghurten. Fyll bröden och rulla ihop.'],
  ['tonsall', 'Tonfisksallad med vita bönor', 'm', 10, 2, 'protein snabb medelhav', [['Tonfisk i vatten konserv. avrunnen', 240, 'Tonfisk'], ['Stora vita bönor konserv. u. lag', 250, 'Vita bönor'], ['Tomat', 200], ['Gurka', 150], ['Lök röd', 50, 'Rödlök'], ['Olivolja', 25], ['Citron', 30]], 'Skär grönsakerna och skölj bönorna. Vänd ihop med tonfisken. Smaka av med olja, citron och svartpeppar.'],
  ['omelett', 'Omelett med ost och svamp', 'm', 15, 1, 'vego lagkolh snabb protein', [['Ägg rått', 165, 'Ägg'], ['Champinjon', 120, 'Champinjoner'], ['Ost hårdost fett 28%', 40, 'Ost'], ['Spenat färsk', 50, 'Spenat'], ['Smör fett 80%', 10, 'Smör']], 'Stek svampen. Vispa äggen och häll i pannan med smör. Lägg på ost, svamp och spenat och vik ihop.'],
  ['laxsall', 'Laxsallad med avokado', 'm', 20, 2, 'lagkolh protein medelhav', [['Lax odlad Norge fjordlax rå', 260, 'Laxfilé'], ['Avokado', 160], ['Spenat färsk', 120, 'Spenat'], ['Gurka', 150], ['Olivolja', 20], ['Citron', 30]], 'Stek eller ugnsbaka laxen. Blanda spenat, gurka och avokado. Lägg på laxen och ringla över olja och citron.'],
  ['blomk', 'Kyckling med blomkålsmos', 'm', 30, 2, 'lagkolh protein', [['Kyckling lår rå u. skinn', 350, 'Kycklinglårfilé'], ['Blomkål', 500], ['Crème fraiche fett 34%', 80, 'Crème fraiche'], ['Smör fett 80%', 20, 'Smör'], ['Spenat färsk', 100, 'Spenat']], 'Stek kycklingen i smör tills den är genomstekt. Koka blomkålen mjuk och mixa med crème fraiche. Servera med spenat.'],
  ['feta', 'Pasta med fetaost och tomat', 'm', 30, 4, 'vego medelhav', [['Pasta okokt', 340, 'Pasta'], ['Salladsost fett 22%', 200, 'Salladsost'], ['Tomat körsbärstomat röd', 500, 'Körsbärstomater'], ['Spenat färsk', 100, 'Spenat'], ['Olivolja', 30]], 'Baka ost och tomater med olja i 200 grader i 25 minuter. Koka pastan. Mosa ihop allt med spenaten.'],
  ['smooth', 'Smoothie med jordgubb', 's', 5, 1, 'vego snabb protein', [['Jordgubbar frysvara', 150, 'Frysta jordgubbar'], ['Banan', 60], ['Kvarg naturell fett 0,2%', 150, 'Kvarg'], ['Mellanmjölk fett 1,5% berikad', 150, 'Mellanmjölk']], 'Mixa allt slätt.'],
  ['appelj', 'Äpple med jordnötssmör', 's', 2, 1, 'vego snabb', [['Äpple m. skal', 150, 'Äpple'], ['Jordnötssmör', 25]], 'Klyfta äpplet och doppa i jordnötssmöret.'],
  ['hummus', 'Morötter med hummus', 's', 5, 1, 'vego snabb medelhav', [['Morot', 150], ['Hummus kikärtsröra', 60, 'Hummus']], 'Skär morötterna i stavar och doppa i hummusen.'],
  ['keso', 'Keso med gurka och frön', 's', 3, 1, 'vego snabb lagkolh protein', [['Färskost cottage cheese naturell fett 4%', 150, 'Keso'], ['Gurka', 80], ['Solrosfrö', 10]], 'Lägg upp keson och toppa med gurka, frön och svartpeppar.']
].map(([id, n, typ, tid, port, tagg, ing, gor]) => ({ id, n, typ, tid, port, tagg: tagg.split(' '), ing: ing.map(([f, g, k]) => ({ f, g, k: k || f })), gor }));
const recV = r => { const v = Array(8).fill(0); r.ing.forEach(x => foodBy(x.f)?.p.forEach((p, i) => v[i] += p * x.g / 100 / r.port)); return v; };
const recItem = (r, ant = 1) => ({ n: r.n, t: recV(r).map(v => Math.round(v * ant * 100) / 100), info: plural2(ant) });
const plural2 = a => `${fmt(a)} ${a === 1 ? 'portion' : 'portioner'}`;
let recF = '';
const recRow1 = (r, attr) => `<button class="glrr" ${attr}><span><b>${r.n}</b><small>${r.tid} min · ${fmt(recV(r)[1], 0)} g protein · ${r.tagg.map(t => TAGG[t]).join(', ')}</small></span><em>${fmt(recV(r)[0], 0)} kcal</em><span class="chev">❯</span></button>`;
const recL = (lista, attr) => ['f', 'm', 's'].map(t => { const l = lista.filter(r => r.typ === t && (!recF || r.tagg.includes(recF))); return l.length ? `<div class="shophead">${{ f: 'Frukost', m: 'Lunch och middag', s: 'Mellanmål' }[t]}</div><div class="card glass pad">${l.map(r => recRow1(r, attr(r))).join('')}</div>` : ''; }).join('');
VIEW.recept = { title: p => p.byt ? 'Välj recept' : 'Recept', html: p => `<div class="hscroll">${[['', 'Alla'], ...Object.entries(TAGG)].map(([k, n]) => `<button class="glchip ${recF === k ? 'on' : ''}" data-act="recf" data-id="${k}">${n}</button>`).join('')}</div>${recL(RECEPT, r => p.byt ? `data-act="bytok" data-id="${r.id}"` : `data-act="open" data-v="receptet" data-id="${r.id}"`)}`, after: waitFoods };
function waitFoods() { if (!FOODS.length) matLoad.then(() => FOODS.length && draw()); }
ACT.recf = b => { recF = b.dataset.id; draw(); };
VIEW.receptet = { title: p => RECEPT.find(r => r.id === p.id).n, html(p) { const r = RECEPT.find(x => x.id === p.id), n = p.n ||= r.port;
  return `<div class="card glass pad">${tiles([[fmt(recV(r)[0], 0), 'kcal/portion'], [`${fmt(recV(r)[1], 0)} g`, 'protein'], [`${r.tid}`, 'minuter']])}</div>
    <div class="card glass pad"><div class="glhead rad"><b>Ingredienser</b><button class="glx" data-act="recn" data-d="-1" aria-label="Färre portioner">−</button><small>${plural2(n)}</small><button class="glx" data-act="recn" data-d="1" aria-label="Fler portioner">+</button></div>${r.ing.map(x => `<div class="ingr"><span>${x.k}</span><b>${fmt(x.g * n / r.port, 0)} g</b></div>`).join('')}</div>
    <div class="card glass pad"><div class="glhead"><b>Gör så här</b></div><ol class="steg">${r.gor.split(/(?<=\.)\s+/).map(s => `<li>${s}</li>`).join('')}</ol></div>
    <div class="card glass pad"><div class="glhead"><b>Näring per portion</b></div>${naringHtml(recV(r))}</div>
    <div class="card glass form">${choice('Måltid', 'id="recM"', Object.entries(MEALS), { f: 'f', s: 's' }[r.typ] || (new Date().getHours() < 15 ? 'l' : 'd'))}</div><button class="shopclear glass gron" data-act="recadd">Lägg till en portion i dagboken</button>`; }, after: waitFoods };
ACT.recn = b => { const p = topWin().p; p.n = clamp(p.n + +b.dataset.d, 1, 12); draw(); };
ACT.recadd = () => { if (!FOODS.length) return toast('Vänta, livsmedlen laddas'); addItems($('#recM').value, [recItem(RECEPT.find(r => r.id === topWin().p.id))]); };

/* ---------- Veckomeny och inköpslista ---------- */
// Lördag och söndag utan meny: börja på nästa vecka
const menStart = () => +([0, 6].includes(new Date().getDay()) && !store.get('matMeny', {})[monIso()]);
let menV = menStart();
const menKey = () => addDays(monIso(), menV * 7), meny = () => store.get('matMeny', {})[menKey()];
const setMeny = v => { const a = store.get('matMeny', {}); Object.keys(a).forEach(k => k < addDays(monIso(), -21) && delete a[k]); if (v) a[menKey()] = v; else delete a[menKey()]; store.set('matMeny', a); };
function buildMeny(tagg, pers) {
  const pick = typ => { const l = RECEPT.filter(r => r.typ === typ && (!tagg || r.tagg.includes(tagg))), s = l.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }, f = pick('f'), m = pick('m');
  // Middagen blir lunch dagen efter, så att man lagar mat en gång om dagen
  return { pers, d: Array.from({ length: 7 }, (_, i) => ({ f: f[i % f.length].id, l: m[(i + m.length - 1) % m.length].id, d: m[i % m.length].id })) };
}
VIEW.meny = { title: 'Veckomeny', html() { const M = meny(), mon = menKey(), nu = isoDay(Date.now());
  return `<div class="bladdra"><button class="round glass" data-act="menv" data-d="-1" aria-label="Veckan innan" ${menV ? '' : 'disabled'}>‹</button><b>${menV ? 'Nästa vecka' : 'Den här veckan'}</b><button class="round glass" data-act="menv" data-d="1" aria-label="Nästa vecka" ${menV ? 'disabled' : ''}>›</button></div>
    ${M ? `${rowCard('data-act="open" data-v="inkop"', 'doc', 'Inköpslista', `Det som är kvar av veckan, för ${plural(M.pers, 'person', 'personer')}`)}${M.d.map((x, i) => { const d = addDays(mon, i), r = ['f', 'l', 'd'].map(k => [k, RECEPT.find(y => y.id === x[k])]); return `<div class="card glass pad ${d < nu ? 'forbi' : ''}"><div class="glhead rad"><b>${dayName(d)}</b><small>${fmt(r.reduce((a, [, y]) => a + (y ? recV(y)[0] : 0), 0), 0)} kcal</small></div>
      ${r.map(([k, y]) => y ? `<div class="frad"><button class="glrr" data-act="open" data-v="receptet" data-id="${y.id}"><span><small>${MEALS[k]}</small><b>${y.n}</b></span></button><button class="glpill" data-act="byt" data-i="${i}" data-k="${k}">Byt</button><button class="plus" data-act="menadd" data-d="${d}" data-k="${k}" data-id="${y.id}" aria-label="Lägg ${y.n} i dagboken">+</button></div>` : '').join('')}</div>`; }).join('')}<button class="shopclear glass gldanger" data-act="mendel">Ta bort menyn</button>`
    : `<div class="card glass form">${choice('Kost', 'id="menT"', [['', 'Blandat'], ...Object.entries(TAGG).filter(([k]) => k !== 'snabb')], { protein: 'protein', medelhav: 'medelhav', lagkolh: 'lagkolh', keto: 'lagkolh' }[prof().diet] || '')}${choice('Antal personer', 'id="menP"', [1, 2, 3, 4, 5, 6].map(n => [n, n]), 1)}</div><button class="shopclear glass gron" data-act="menny">Skapa veckans meny</button><p class="glinfo">Du får frukost, lunch och middag för sju dagar. Middagen räcker till lunch dagen efter, och allt går att byta.</p>`}`; }, after: waitFoods, close: () => { menV = menStart(); } };
ACT.menv = b => { menV = clamp(menV + +b.dataset.d, 0, 1); draw(); };
ACT.menny = () => { setMeny(buildMeny($('#menT').value, +$('#menP').value)); draw(); };
ACT.mendel = () => { if (confirm('Ta bort veckans meny?')) { setMeny(null); draw(); } };
ACT.byt = b => open('recept', { byt: true, i: b.dataset.i, k: b.dataset.k });
ACT.bytok = b => { const p = topWin().p, M = meny(); M.d[p.i][p.k] = b.dataset.id; setMeny(M); back(); };
ACT.menadd = b => { if (!FOODS.length) return; const d = b.dataset.d, o = day(d), r = RECEPT.find(x => x.id === b.dataset.id); o.m[b.dataset.k].push(recItem(r)); setDay(d, o); toast(`Ligger i dagboken, ${dayName(d).toLowerCase()}`); };
const inkop = () => { const M = meny(), s = {}; M?.d.forEach((x, i) => addDays(menKey(), i) >= isoDay(Date.now()) && ['f', 'l', 'd'].forEach(k => { const r = RECEPT.find(y => y.id === x[k]); r?.ing.forEach(y => s[y.k] = (s[y.k] || 0) + y.g / r.port * M.pers); })); return Object.entries(s).sort((a, b) => a[0].localeCompare(b[0], 'sv')); };
const inkS = () => { const s = store.get('matInkop', {}); return s.v === menKey() ? s : { v: menKey(), klar: [], egna: s.egna || [] }; };
VIEW.inkop = { title: 'Inköpslista', html() { const s = inkS(), rad = (id, n, x) => `<button class="ink ${s.klar.includes(id) ? 'klar' : ''}" data-act="ink" data-id="${esc(id)}" aria-pressed="${s.klar.includes(id)}"><i>✓</i><span>${esc(n)}</span><em>${x}</em></button>`;
  return `<form class="shopadd glass" data-form="ink"><input name="n" placeholder="Lägg till egen vara …" aria-label="Egen vara" autocomplete="off" enterkeyhint="done"><button aria-label="Lägg till">+</button></form><div class="card glass pad">${s.egna.map(n => rad('egen:' + n, n, '')).join('')}${inkop().map(([n, g]) => rad(n, n, g >= 1000 ? `${fmt(g / 1000)} kg` : `${fmt(Math.ceil(g / 5) * 5, 0)} g`)).join('')}</div><div class="glrow glfoot"><button class="shopclear glass" data-act="inkdela">Dela listan</button><button class="shopclear glass" data-act="inkrens">Rensa avbockade</button></div>`; } };
ACT.ink = b => { const s = inkS(), id = b.dataset.id; s.klar = s.klar.includes(id) ? s.klar.filter(x => x !== id) : [...s.klar, id]; store.set('matInkop', s); b.classList.toggle('klar'); b.setAttribute('aria-pressed', s.klar.includes(id)); };
FORM.ink = f => { const n = f.n.value.trim().slice(0, 60), s = inkS(); if (!n || s.egna.includes(n)) return; s.egna = [...s.egna, n]; store.set('matInkop', s); draw(); };
ACT.inkrens = () => { const s = inkS(); s.egna = s.egna.filter(n => !s.klar.includes('egen:' + n)); s.klar = s.klar.filter(x => !x.startsWith('egen:')); store.set('matInkop', s); draw(); };
ACT.inkdela = () => { const s = inkS(); share('Inköpslista', [...s.egna.filter(n => !s.klar.includes('egen:' + n)), ...inkop().filter(([n]) => !s.klar.includes(n)).map(([n, g]) => `${n} ${fmt(Math.ceil(g / 5) * 5, 0)} g`)].join('\n')); };

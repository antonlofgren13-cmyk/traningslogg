/* Fliken Jag: vikt och mått, inställningar, säkerhetskopia och dela. Lagring: kropp[dag] = { vikt, midja, … }, inst = { vila, rpe } */
const MATT = { vikt: ['Vikt', 'kg'], midja: ['Midja', 'cm'], brost: ['Bröst', 'cm'], arm: ['Överarm', 'cm'], lar: ['Lår', 'cm'], hoft: ['Höft', 'cm'], fett: ['Kroppsfett', '%'] };
let krM = 'vikt';
const krSer = k => { const a = store.get('kropp', {}); return Object.keys(a).filter(d => a[d][k]).sort().map(d => ({ d, v: a[d][k] })); };
PAGE.jag = { title: 'Jag', html() {
  const s = krSer('vikt'), n = s.at(-1), M = matMal(), inst = INST();
  return `<div class="card glass pad"><div class="glhead rad"><b>Vikt</b><button class="glpill" data-act="open" data-v="kropp">Logga</button></div>${n ? `${tiles([[`${fmt(n.v)} kg`, glDay(new Date(n.d + 'T12:00'))], ...(s.length > 1 ? [[`${n.v - s[0].v > 0 ? '+' : ''}${fmt(n.v - s[0].v)} kg`, 'sedan start']] : []), ...(M.bmi && !M.barn ? [[fmt(M.bmi), 'BMI']] : [])])}${s.length > 1 ? chart(krPts(s), { unit: 'kg', label: 'Vikt' }) : ''}` : '<p class="fin">Logga din vikt så visas en kurva här. Den används också för kalorimålet.</p>'}</div>
    ${rowCard('data-act="open" data-v="kropp"', 'scale', 'Mått', 'Midja, armar, kroppsfett och fler')}
    ${rowCard('data-act="open" data-v="mal"', 'target', 'Träningsmål', `${plural(store.get('malPass', 3), 'pass', 'pass')} i veckan`)}
    ${rowCard('data-act="open" data-v="matmal"', 'mat', 'Kalorimål och kost', `${fmt(M.kcal, 0)} kcal`)}
    ${calcLink()}
    <div class="shophead">Inställningar</div>
    <div class="card glass form">${choice('Vila mellan set', 'data-inp="inst" data-k="vila"', [[0, 'Av'], [60, '1 min'], [90, '1,5 min'], [120, '2 min'], [150, '2,5 min'], [180, '3 min'], [240, '4 min'], [300, '5 min']], inst.vila)}${choice('RPE i passen', 'data-inp="inst" data-k="rpe"', [['', 'Av'], [1, 'På']], inst.rpe ? 1 : '')}</div>
    <div class="shophead">Dina data</div>
    ${rowCard('data-act="export"', 'doc', 'Säkerhetskopiera', kopiaTxt())}
    ${rowCard('data-act="import"', 'clock', 'Återställ från kopia', 'Byter telefon eller har rensat')}
    <input type="file" id="impF" accept=".json,application/json" data-inp="impf" hidden>
    <div class="glrow glfoot"><button class="shopclear glass" data-act="feedback">Tyck till</button><button class="shopclear glass" data-act="share">Dela appen</button></div>
    <p class="glinfo">${INSTALLED ? '' : 'Lägg appen på hemskärmen innan du börjar logga: Dela → Lägg till på hemskärmen (Android: menyn ⋮). Annars kan telefonen rensa dina pass.<br>'}Allt du loggar sparas bara i den här telefonen. Söker du bland varor eller skannar en streckkod skickas sökordet eller koden till Open Food Facts.<br>
      Livsmedelsdata: <a href="https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/" target="_blank" rel="noopener">Livsmedelsverket</a> (CC BY 4.0, bearbetad) och <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL). Version ${APP_VERSION}</p>`;
} };
const krPts = s => s.slice(-60).map(x => ({ l: `${+x.d.slice(8)}/${+x.d.slice(5, 7)}`, v: x.v, tip: glDay(new Date(x.d + 'T12:00')) }));
const INSTALLED = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
INP.inst = (i, ev) => { if (ev === 'change') store.set('inst', { ...INST(), [i.dataset.k]: i.dataset.k === 'rpe' ? !!i.value : +i.value }); };

VIEW.kropp = { title: 'Vikt och mått', html() { const t = isoDay(Date.now()), a = store.get('kropp', {}), s = krSer(krM), [n, u] = MATT[krM];
  return `<form class="card glass form" data-form="kropp">${field('Datum', `name="d" type="date" max="${t}" value="${t}"`)}${Object.entries(MATT).map(([k, [m, e]]) => field(m, `name="${k}" inputmode="decimal" value="${a[t]?.[k] ? fmt(a[t][k]) : ''}" placeholder="${krSer(k).at(-1) ? fmt(krSer(k).at(-1).v) : '–'}"`, e)).join('')}<button class="glbtn bred">Spara</button></form>
    <div class="hscroll">${Object.entries(MATT).map(([k, [m]]) => `<button class="glchip ${krM === k ? 'on' : ''}" data-act="krm" data-id="${k}">${m}</button>`).join('')}</div>
    <div class="card glass pad"><div class="glhead"><b>${n}</b></div>${chart(krPts(s), { unit: u, label: n })}${s.slice(-30).reverse().map(x => `<div class="glrr"><span><b>${fmt(x.v)} ${u}</b><small>${glDay(new Date(x.d + 'T12:00'))}</small></span><button class="glx" data-act="krdel" data-d="${esc(x.d)}" aria-label="Ta bort">×</button></div>`).join('')}</div>`; } };
ACT.krm = b => { krM = b.dataset.id; draw(); };
ACT.krdel = b => { if (confirm('Ta bort värdet?')) { setKropp(b.dataset.d, krM, 0); draw(); } };
FORM.kropp = f => { const ny = Object.keys(MATT).filter(k => f[k].value.trim()), d = f.d.value; if (!ny.length || !d) return toast('Fyll i minst ett värde'); if (ny.some(k => !(num(f[k].value) > 0 && num(f[k].value) < 400))) return toast('Något värde ser fel ut'); ny.forEach(k => setKropp(d, k, num(f[k].value))); toast('Sparat'); draw(); };

/* Säkerhetskopia: en fil med allt, som man sparar var man vill */
const kopiaTxt = () => { const t = store.get('kopia', 0); return t ? `Senast ${glDay(t)}` : 'Spara allt i en fil, bra att göra ibland'; };
ACT.export = async () => {
  const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PFX)) data[k.slice(PFX.length)] = store.get(k.slice(PFX.length), null); }
  const f = new File([JSON.stringify({ app: 'traningslogg', version: APP_VERSION, data })], `traningslogg-${isoDay(Date.now())}.json`, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
    store.set('kopia', Date.now()); draw();
  } catch (e) { if (e.name !== 'AbortError') toast('Det gick inte att spara kopian'); }
};
ACT.import = () => $('#impF').click();
function restore(text) {
  let o; try { o = JSON.parse(text); } catch {}
  const d = o?.data; if (o?.app !== 'traningslogg' || !d || typeof d !== 'object') return toast('Det är ingen kopia från Träningsloggen');
  const ps = d.gymPass || []; if (!Array.isArray(ps) || ps.some(p => !(p?.t > 0) || !Array.isArray(p.ex) || p.ex.some(x => typeof x?.n !== 'string' || !Array.isArray(x.sets)))) return toast('Kopian är trasig, inget har ändrats');
  if (!confirm(`Kopian har ${plural(ps.length, 'pass', 'pass')}. Den ersätter allt som finns i appen nu. Fortsätta?`)) return;
  const old = {}; Object.keys(localStorage).filter(k => k.startsWith(PFX)).forEach(k => { old[k] = localStorage.getItem(k); localStorage.removeItem(k); });
  try { Object.entries(d).forEach(([k, v]) => v !== null && localStorage.setItem(PFX + k, JSON.stringify(v))); }
  catch { Object.keys(localStorage).filter(k => k.startsWith(PFX)).forEach(k => localStorage.removeItem(k)); Object.entries(old).forEach(([k, v]) => localStorage.setItem(k, v)); return toast('Kopian fick inte plats, inget har ändrats'); }
  location.reload();
}
INP.impf = (i, ev) => { const f = i.files[0]; if (ev !== 'change' || !f) return; i.value = ''; f.text().then(restore); };

// Delningsrutan i telefonen (mottagaren väljs där). Saknas den kopieras texten i stället.
async function share(title, text, url) {
  try {
    if (navigator.share) await navigator.share(url ? { title, text, url } : { title, text });
    else { await navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast('Kopierat – klistra in i ett meddelande'); }
  } catch (e) { if (e.name !== 'AbortError') toast('Det gick inte att dela'); }
}
ACT.share = () => share('Träningslogg', 'Testa min träningslogg!', APP_URL);
ACT.feedback = () => share('Feedback', `Feedback på Träningslogg ${APP_VERSION}\n\nBra: \nMindre bra: \nSaknas: `);

/* ---------- Start ---------- */
const PAGES = [['gym', 'Träning'], ['ovn', 'Övningar'], ['stat', 'Statistik'], ['mat', 'Mat'], ['jag', 'Jag']].map(([id, n]) => {
  $('#pages').insertAdjacentHTML('beforeend', `<section class="glpage" id="p-${id}"><div class="tvhead"><h1>${PAGE[id].title}</h1></div><div class="pgbody"></div></section>`);
  $('#tabbar').insertAdjacentHTML('beforeend', `<button data-tab="${id}"><span>${I[id]}</span>${n}</button>`);
  return id;
});
draw(); show(); markTab(tab);
navigator.storage?.persist?.().catch(() => {});           // be telefonen att inte rensa loggen
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
// Midnatt passerad medan appen låg i bakgrunden: visa rätt dag
let dagNu = isoDay(Date.now());
document.addEventListener('visibilitychange', () => { const d = isoDay(Date.now()); if (document.hidden || d === dagNu) return; if (matD === dagNu) matD = d; dagNu = d; if (!stack.length) draw(); });

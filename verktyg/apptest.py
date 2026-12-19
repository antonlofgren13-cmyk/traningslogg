"""Kör appen i Edge (headless) och testar att den inte är trasig. Inget behöver installeras.
   python verktyg/apptest.py [--ios]     avslutar med 0 om allt är ok"""
import http.server, pathlib, subprocess, sys, tempfile, time
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
SRC = pathlib.Path(__file__).parent.parent / "index.html"
FANGA = "<script>window.__fel=[];addEventListener('error',e=>__fel.push(e.message+' rad '+e.lineno));addEventListener('unhandledrejection',e=>__fel.push('promise: '+e.reason));</script>"
TESTER = r"""<script>setTimeout(()=>{
  const ut=[]; const t=(namn,f)=>{try{const r=f();ut.push((r===true?'OK   ':'FEL  ')+namn+(r===true?'':' -> '+JSON.stringify(r)));}catch(e){ut.push('FEL  '+namn+' -> '+e);}};
  t('inga JavaScript-fel', ()=>__fel.length?__fel:true);
  t('första starten: karta, starta pass, kalender och rekord i den ordningen', ()=>{const y=['.glcard','[data-act=tpl]','.gymcard','[data-act=rec]'].map(q=>document.querySelector('#gymBody '+q));
    return y.every((e,i)=>e&&(!i||y[i-1].compareDocumentPosition(e)&4))&&document.querySelectorAll('#gymBody svg.gm').length===2&&$('#closeGym').hidden||y.map(Boolean);});
  t('Starta pass leder till valet, valet startar passet, och passet går att fortsätta', ()=>{const g=gymCur;const k=q=>document.querySelector('#gymBody '+q).click();k('[data-act=tpl]');const a=['Push','Pull','Legs'].every(n=>$('#gymBody').innerText.includes(n))&&$('#gymTitle').textContent==='Starta pass';
    k('[data-act=start][data-id=pull]');const b=gymCur?.name==='Pull'&&$('#gymTitle').textContent==='Pass';$('#closeGym').click();const c=/Pull pågår/.test($('#gymBody').innerText);k('[data-act=pass]');const d=$('#gymTitle').textContent==='Pass';gymCur=g;saveCur();gymView='home';renderGymMode();return a&&b&&c&&d||[a,b,c,d];});
  t('ändra en mall och gå tillbaka till valet', ()=>{const k=q=>document.querySelector('#gymBody '+q).click();k('[data-act=tpl]');k('[data-act=edittpl]');const a=$('#gymTitle').textContent;k('[data-act=home]');const b=$('#gymTitle').textContent;$('#closeGym').click();return a==='Mall'&&b==='Starta pass'&&$('#closeGym').hidden||[a,b];});
  t('streak: 3 pass på 7 dagar = 1, sex pass = 2, för långsamt = 0', ()=>{const d=a=>a.map(n=>'2026-03-'+String(n).padStart(2,'0'));const r=[gymStreak(d([1,3,5]),'2026-03-06'),gymStreak(d([1,2,3,5,6,7]),'2026-03-08'),gymStreak(d([1,6,12]),'2026-03-12'),gymStreak([], '2026-03-01')];return r.join()==='1,2,0,0'||r;});
  t('sparat pass syns i historik, kalender och statistik', ()=>{startPass(GYM_TPL[0]);renderGymMode();document.querySelector('#gymBody [data-f=kg]').value='60';gymCur.ex[0].sets[0].kg='60';document.querySelector('#gymBody [data-act=ok]').click();
    window.confirm=()=>true;document.querySelector('#gymBody [data-act=finish]').click();document.querySelector('[data-act=cal]').click();
    const r=[gymPasses().length,document.querySelectorAll('.gstats b')[0].textContent,!!document.querySelector('.ggrid i.now.g1')];document.querySelector('[data-act=tpl]').click();document.querySelector('[data-act=hist]').click();r.push(/1 × Bench Press/.test($('#gymBody').innerText));$('#closeGym').click();$('#closeGym').click();localStorage.removeItem('traningslogg.gymPass');calOpen=false;renderGymMode();
    return r.join()==='1,1,true,true'||r;});
  t('tillbaka från rekordboken', ()=>{document.querySelector('[data-act=rec]').click();const a=!$('#closeGym').hidden&&$('#gymTitle').textContent==='Rekordbok';$('#closeGym').click();return a&&$('#closeGym').hidden;});
  // Träningslogg: muskelkartan färgas efter antal övningar senaste 7 dagarna, mallen startar ett pass
  const ex=(n,m,ok=true)=>({n,m,sets:[{kg:50,reps:8,ok}]}), nu7=Date.now();
  const mc=muscleCounts([{t:nu7-864e5,ex:[ex('Bench Press',['brost','triceps']),ex('Cable Crossover',['brost']),ex('Dips',['triceps'],false)]},
    {t:nu7-8*864e5,ex:[ex('Squat',['framlar'])]}],nu7);
  t('träningslogg: 2 övningar = grönt, 1 = orange, gammalt räknas inte', ()=>mc.brost===2&&mc.triceps===1&&!mc.framlar||mc);
  t('träningslogg: Push-mallen startar ett pass', ()=>{const g=gymCur;startPass(GYM_TPL[0]);const ok=gymCur.ex.length===6&&gymCur.ex[0].m.includes('brost');gymCur=g;saveCur();return ok||gymCur;});
  t('träningslogg: avbockat set startar 2 min vila', ()=>{const g=gymCur;startPass(GYM_TPL[1]);renderGymMode();document.querySelector('#gymBody [data-act=ok]').click();
    const ok=glRest&&Math.round((glRest.end-Date.now())/1000)===120&&$('#glRest').classList.contains('on');stopRest();gymCur=g;saveCur();gymView='home';return ok||glRest;});
  t('träningslogg: förra passets vikt ligger inne och rekordboken sorterar rätt', ()=>{const gp=localStorage.getItem('traningslogg.gymPass');
    store.set('gymPass',[{id:1,t:Date.now()-864e5,name:'Push',tpl:'push',ex:[{n:'Bench Press',m:['brost'],sets:[{kg:80,reps:8,ok:true},{kg:82.5,reps:5,ok:true}]},{n:'Dips',m:['brost','triceps'],sets:[{kg:0,reps:12,ok:true}]}]}]);
    const ns=glNewSets('Bench Press',3), r=gymRecords(), h=glRecHtml(), cats=[...h.matchAll(/data-c="([^"]+)"/g)].map(x=>x[1]);
    if(gp==null)localStorage.removeItem('traningslogg.gymPass');else localStorage.setItem('traningslogg.gymPass',gp);
    return ns.map(s=>s.kg).join('|')==='80|82,5|82,5'&&r['Bench Press'].kg===82.5&&r.Dips.reps===12&&cats.slice(0,5).join()==='Bröst,Rygg,Biceps,Triceps,Ben'||[ns,r,cats];});
  t('övningslistan: 300+ övningar, 1-3 giltiga muskler, inga dubletter', ()=>{const n=Object.keys(GYM_EX),k=n.map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,''));
    return n.length>=300&&n.every(x=>GYM_EX[x].length>=1&&GYM_EX[x].length<=3&&GYM_EX[x].every(m=>MUSCLES[m]))&&new Set(k).size===k.length||n.length;});
  t('övningslistan: alla mallars övningar finns', ()=>{const f=GYM_TPL.flatMap(x=>x.ex).filter(x=>!GYM_EX[x.n]);return !f.length||f;});
  t('övningssökning på namn, svenska och muskel', ()=>{const s=exSearch;const r=[s('bänkpress')[0],s('bänkpress med hantlar')[0],s('pullup').includes('Pull-Up'),s('marklyft').includes('Deadlift'),s('vader').includes('Seated Calf Raise'),s('bröst').includes('Pec Deck'),s('rygg').includes('Lat Pulldown'),s('zzz').length];
    return JSON.stringify(r)===JSON.stringify(['Bench Press','Dumbbell Bench Press',true,true,true,true,true,0])||r;});
  t('övning läggs till från förslag, och egen övning frågar efter muskler', ()=>{const g=gymCur,ge=localStorage.getItem('traningslogg.'+'gymEx');startPass(null);renderGymMode();
    const skriv=v=>{const i=$('#glAddName');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));};
    skriv('hammer curl');$('#glSug [data-n="Hammer Curl"]').click();const a=JSON.stringify(gymCur.ex[0].m);
    skriv('Curl');$('#glAdd').requestSubmit();const fragar=gymCur.ex.length===1&&!$('#glAddChips').hidden;
    $('#glAddChips [data-m=biceps]').click();$('#glAdd').requestSubmit();const b=gymCur.ex[1]?.n+gymCur.ex[1]?.m;
    skriv('bench press');$('#glAdd').requestSubmit();const c=gymCur.ex[2]?.n;
    if(ge==null)localStorage.removeItem('traningslogg.'+'gymEx');else localStorage.setItem('traningslogg.'+'gymEx',ge);gymCur=g;saveCur();gymView='home';renderGymMode();
    return a==='["biceps","underarm"]'&&fragar&&b==='Curlbiceps'&&c==='Bench Press'||[a,fragar,b,c];});
  t('rekordboken fylls på med övningar man gör: ur listan, egna, direkt och efter avslut', ()=>{const K=['gymPass','gymEx','gymTpl'],old=K.map(k=>store.get(k,null)),g=gymCur,cf=window.confirm;window.confirm=()=>false;
    store.set('gymPass',[]);store.set('gymEx',{'Min egen press':['brost']});startPass(null);const inn=n=>{const r=[...document.querySelectorAll('#gymBody .glrr:not(.no)')].find(e=>e.querySelector('b').textContent===n);return r?r.querySelector('em').textContent:'';};
    const visa=()=>{gymView='rec';$('#gymBody').innerHTML=glRecHtml();return [inn('Zercher Squat'),inn('Min egen press')].join('/');};
    glAddEx('Zercher Squat');glAddEx('Min egen press');const a=visa();Object.assign(gymCur.ex[0].sets[0],{kg:'82,5',reps:'5',ok:true});Object.assign(gymCur.ex[1].sets[0],{kg:'40',reps:'8',ok:true});const b=visa();
    finishPass();const c=visa();startPass(null);glAddEx('Zercher Squat');Object.assign(gymCur.ex[0].sets[0],{kg:'90',reps:'3',ok:true});finishPass();const d=visa(),e=/Nytt rekord: Zercher Squat/.test($('#toast').textContent);
    K.forEach((k,i)=>old[i]===null?localStorage.removeItem('traningslogg.'+k):store.set(k,old[i]));window.confirm=cf;gymCur=g;saveCur();gymView='home';renderGymMode();
    return [a,b,c,d,e].join()==='/,82,5 kg/40 kg,82,5 kg/40 kg,90 kg/40 kg,true'||[a,b,c,d,e];});
  t('rekordboken visar bara övningar som används', ()=>{const n=(glRecHtml().match(/class="glrr/g)||[]).length;return n>0&&n<60||n;});

  t('vilotimern står still när man scrollar i ett pass', ()=>{const g=gymCur;startPass(GYM_TPL[0]);renderGymMode();startRest();const el=$('#glRest'),sc=$('#gymmode');el.style.transition='none';
    const y=()=>Math.round(el.getBoundingClientRect().bottom);const a=y();sc.scrollTop=9999;const ner=sc.scrollTop,b=y();sc.scrollTop=0;const c=y();stopRest();el.style.transition='';gymCur=g;saveCur();gymView='home';renderGymMode();
    return ner>100&&a===b&&b===c&&!sc.contains(el)&&innerHeight-a<60&&innerHeight-a>0||[ner,a,b,c,innerHeight];});
  // iPhone: den osynliga haptiketiketten ovanpå knapparna får inte svälja trycken
  t('iPhone: förslag går att trycka på', ()=>{ if(!IS_IOS) return true;
    startPass(null);renderGymMode();const i=$('#glAddName');i.value='Deadlift';addHaptics();const lab=document.querySelector('#glAdd .hx');if(!lab)return 'ingen etikett';
    $('#glAdd').requestSubmit=()=>{window.__plus=(window.__plus||0)+1;};lab.click();
    i.value='dips';i.dispatchEvent(new Event('input',{bubbles:true}));addHaptics();document.querySelector('#glSug .hx').click();const n=gymCur.ex.length;gymCur=null;saveCur();gymView='home';renderGymMode();return n===1||n;});
  setTimeout(()=>{ t('iPhone: plusknappen skickar formuläret en gång', ()=>!IS_IOS||window.__plus===1||String(window.__plus));
  fetch('http://127.0.0.1:%PORT%/',{method:'POST',mode:'no-cors',body:ut.join('\n')}); }, 50);
},1500);</script>"""
s = SRC.read_text(encoding="utf-8")
if "--ios" in sys.argv:
    s = s.replace("const IS_IOS = ", "const IS_IOS = true || ", 1)
s = s.replace("<head>", "<head>" + FANGA, 1).replace("</body>", TESTER + "</body>") 
svar = []
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        svar.append(self.rfile.read(int(self.headers["Content-Length"])).decode("utf-8")); self.send_response(204); self.end_headers()
    def log_message(self, *a): pass
srv = http.server.HTTPServer(("127.0.0.1", 0), H); srv.timeout = 1
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:   # Edge på Windows skriver inget till stdout -> sidan rapporterar hit
    f = pathlib.Path(tmp) / "app.html"; f.write_text(s.replace("%PORT%", str(srv.server_port)), encoding="utf-8")
    subprocess.Popen([EDGE, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={tmp}\\profil",
                      "--timeout=15000", f"--screenshot={tmp}\\s.png", "--virtual-time-budget=8000", f.as_uri()])
    slut = time.time() + 40
    while not svar and time.time() < slut: srv.handle_request()
res = svar[0] if svar else "FEL  appen startade inte (inget svar)"
sys.stdout.reconfigure(encoding="utf-8"); print(res)
sys.exit(1 if "FEL  " in res else 0)

/* Forma 45 — logica dell'app */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get(){try{return JSON.parse(localStorage.getItem('forma45'))}catch(e){return null}},set(v){try{localStorage.setItem('forma45',JSON.stringify(v))}catch(e){}}};
const todayISO=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fmtD=iso=>new Date(iso+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'});
const num=v=>Number(v).toLocaleString('it-IT',{maximumFractionDigits:1});

/* ---------- DATI ---------- */
const EX=EX_RAW.split('\n').map(l=>{const[n,g,e,w,v,m,s,x,f]=l.split('|');return{n,g,e,w,v:+v,m,s:s.split(' / '),x,f}});
const mob=raw=>raw.split('\n').map(l=>{const[n,s]=l.split('|');return{n,s:s.split(' / '),m:'Mobilità'}});
const WARM=mob(WARM_RAW),COOL=mob(COOL_RAW);
const INFO=Object.fromEntries([...EX,...WARM,...COOL].map(x=>[x.n,x]));
const MEALS=MEALS_RAW.split('\n').map((l,id)=>{const[s,n,k,p,c,f,t,q,i]=l.split('|');return{id,s,n,k:+k,p:+p,c:+c,f:+f,t:t?t.split(','):[],q:q||'',i:i.split(';'),txt:(n+' '+i).toLowerCase()}});

/* ---------- STATO ---------- */
const DEF={p:{sx:'M',age:35,wt:75,ht:175,act:1.375,goal:'tono',lvl:1,eq:[]},
  n:{diet:'omni',meals:4,ex:[],dis:[],fav:[],train:[],quick:false,out:false,kcal:'',pkg:'',note:''},
  w:{loc:'c',T:30,focus:'total'},hist:[],meas:[],recent:[],plan:null,day:(new Date().getDay()+6)%7,tab:'w',voice:true,sess:null,mkey:'wt',instHide:false,shopDays:null,shopChk:{}};
const saved=store.get()||{};
const S=Object.assign({},DEF,saved);
S.p=Object.assign({},DEF.p,saved.p);S.n=Object.assign({},DEF.n,saved.n);S.w=Object.assign({},DEF.w,saved.w);
if(saved.p&&saved.p.diet&&!saved.n){S.n.diet=saved.p.diet;S.n.meals=saved.p.meals||4;S.n.ex=saved.p.ex||[]}
['hist','meas','recent'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});
const save=()=>store.set(S);
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2000)};
const copy=t=>{try{navigator.clipboard.writeText(t).then(()=>toast('Copiato'),()=>toast('Copia non riuscita'))}catch(e){toast('Copia non riuscita')}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ---------- NAVIGAZIONE ---------- */
const TITLES={w:'Allenamento',d:'Dieta',s:'Lista della spesa',m:'Peso e misure',h:'Storico',p:'Profilo'};
function tab(t){S.tab=t;save();$('#ttl').textContent=TITLES[t];
  $$('.tab').forEach(x=>x.hidden=x.id!=='t-'+t);$$('.nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  window.scrollTo(0,0);({w:renderW,d:renderDiet,s:renderShop,m:renderMeas,h:renderHist,p:renderProf})[t]()}
$$('.nav button').forEach(b=>b.onclick=()=>tab(b.dataset.t));
function seg(el,opts,val,on){el.innerHTML=opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)===String(val)}">${l}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(b)on(b.dataset.v)}}
const chk=(arr,name,sel)=>arr.map(([v,l])=>`<label><input type="checkbox" name="${name}" value="${v}" ${sel.includes(v)?'checked':''}> ${l}</label>`).join('');

/* ---------- SCHEDA ESERCIZIO ---------- */
const GRP={up:'Parte alta',low:'Gambe e glutei',core:'Addome',cardio:'Cardio'};
const EQN={'-':'Corpo libero',m:'Manubri',e:'Elastico',s:'Sbarra',k:'Kettlebell'};
const LVN={1:'Facile',2:'Medio',3:'Difficile'};
function exHTML(n,full){const x=INFO[n];if(!x)return'';
  return`${full?`<h3 style="font-size:26px;line-height:1.1;margin:4px 0 10px">${esc(n)}</h3>`:''}
  <div class="row" style="gap:6px;margin-bottom:12px"><span class="tag">${esc(x.m)}</span>${x.g?`<span class="tag">${EQN[x.e]}</span><span class="tag">${LVN[x.v]}</span>`:''}</div>
  <b>Come si fa</b><ol class="steps">${x.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
  ${x.x?`<p style="margin:0 0 8px"><b>Errore da evitare:</b> ${esc(x.x)}</p>`:''}${x.f?`<p style="margin:0 0 12px"><b>Se è troppo difficile:</b> ${esc(x.f)}</p>`:''}
  ${full?`<p><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(n+' esercizio esecuzione corretta')}" target="_blank" rel="noopener">Guarda un video dimostrativo su YouTube</a></p>`:''}`}
function showEx(n){$('#exBody').innerHTML=`<button class="btn sm alt x" data-close>Chiudi</button>${exHTML(n,true)}`;openDlg($('#exDlg'))}
function openDlg(d){try{d.showModal()}catch(e){d.setAttribute('open','')}}
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()}));
document.addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)showEx(b.dataset.ex)});
function renderLib(){const q=$('#libQ').value.trim().toLowerCase();
  const list=Object.keys(GRP).map(g=>{const xs=EX.filter(x=>x.g===g&&(!q||(x.n+' '+x.m).toLowerCase().includes(q)));
    return xs.length?`<h3 style="margin:16px 0 4px">${GRP[g]} <span class="mut small">(${xs.length})</span></h3>${xs.map(x=>`<button class="libitem" data-ex="${esc(x.n)}"><b>${esc(x.n)}</b><span class="mut small">${esc(x.m)} · ${EQN[x.e]} · ${LVN[x.v]}</span></button>`).join('')}`:''}).join('');
  $('#libList').innerHTML=list||'<p class="mut">Nessun esercizio trovato.</p>'}
$('#libBtn').onclick=()=>{$('#libQ').value='';renderLib();openDlg($('#libDlg'))};$('#libQ').oninput=renderLib;
$('#libList').addEventListener('click',e=>{if(e.target.closest('[data-ex]'))$('#libDlg').close()});

/* ---------- ALLENAMENTO ---------- */
const LV={1:{w:30,r:30,rr:60,n:5,l:'Principiante'},2:{w:40,r:20,rr:60,n:6,l:'Intermedio'},3:{w:45,r:15,rr:45,n:6,l:'Avanzato'}};
const FOCUS=[['total','Total body'],['upper','Parte alta'],['lower','Gambe e glutei'],['core','Addome'],['hiit','Cardio HIIT'],['mob','Mobilità']];
const RECIPE={total:['up','low','core','cardio','up','low','core','cardio'],upper:['up','up','core','up','core','up','up','core'],lower:['low','low','core','low','cardio','low','low','core'],core:['core','cardio','core','core','cardio','core','core','low'],hiit:['cardio','low','cardio','core','cardio','up','cardio','low']};
const LOC={c:'Casa',a:'All\'aperto'};
let AVOID=[];
function avail(g,used){const{lvl,eq}=S.p,loc=S.w.loc;
  let a=EX.filter(x=>x.g===g&&x.v<=lvl&&(x.e==='-'||eq.includes(x.e))&&(x.w==='b'||x.w===loc)&&!used.includes(x.n));
  const hard=a.filter(x=>x.v>=lvl-1);if(hard.length>=2)a=hard;
  const fresh=a.filter(x=>!AVOID.includes(x.n));return fresh.length?fresh:a}
function pick(g,used){let a=avail(g,used);if(!a.length)a=['core','low','up','cardio'].flatMap(h=>avail(h,used));if(!a.length)return null;
  const pref=a.filter(x=>x.w===S.w.loc||x.e!=='-');const src=pref.length&&Math.random()<.5?pref:a;return src[Math.random()*src.length|0]}
function gen(){const{T,focus,loc}=S.w,L=LV[S.p.lvl];
  AVOID=[...S.recent,...(S.sess&&S.sess.ex?S.sess.ex:[])];
  if(focus==='mob'){const all=[...WARM,...COOL].map(x=>x.n);const n=Math.floor(T*60/50);const items=[];let b=shuf(all);while(items.length<n){if(!b.length)b=shuf(all);items.push(b.pop())}
    S.sess={mob:true,T,focus,loc,items,d:50};save();return renderW()}
  const wu=T>=30?5:3,cd=T>=30?4:2,used=[],ex=[];
  const rec=RECIPE[focus];for(let i=0;i<8;i++){const x=pick(rec[i],used);if(x){ex.push(x.n);used.push(x.n)}}
  const M=(T-wu-cd)*60;let best={n:Math.min(ex.length,L.n),rounds:1,t:0};
  for(let n=Math.min(4,ex.length);n<=ex.length;n++)for(let r=1;r<=6;r++){const t=r*(n*L.w+(n-1)*L.r)+(r-1)*L.rr;if(t<=M&&(t>best.t||(t===best.t&&Math.abs(n-L.n)<Math.abs(best.n-L.n))))best={n,rounds:r,t}}
  ex.length=best.n;
  S.sess={T,focus,loc,lvl:S.p.lvl,ex,rounds:best.rounds,w:L.w,r:L.r,rr:L.rr,warm:shuf(WARM).slice(0,wu*2).map(x=>x.n),cool:shuf(COOL).slice(0,cd*2).map(x=>x.n)};
  save();renderW()}
function swap(i){const s=S.sess,g=(INFO[s.ex[i]]||{}).g||'core';AVOID=[...S.recent];const x=pick(g,s.ex);if(!x)return toast('Nessuna alternativa con questi attrezzi');s.ex[i]=x.n;save();renderW()}
function steps(s){const st=[];if(s.mob){s.items.forEach(n=>st.push({n,t:'warm',d:s.d}));return st}
  s.warm.forEach(n=>st.push({n,t:'warm',d:30}));
  for(let r=0;r<s.rounds;r++)s.ex.forEach((n,i)=>{st.push({n,t:'work',d:s.w,r:r+1});if(i<s.ex.length-1)st.push({n:'Recupero',t:'rest',d:s.r,r:r+1});else if(r<s.rounds-1)st.push({n:'Recupero tra i giri',t:'rest',d:s.rr,r:r+1})});
  s.cool.forEach(n=>st.push({n,t:'cool',d:30}));return st}
const total=s=>steps(s).reduce((a,x)=>a+x.d,0);
const mmss=x=>`${Math.floor(x/60)}:${String(x%60).padStart(2,'0')}`;
const title=s=>`${FOCUS.find(f=>f[0]===s.focus)[1]} · ${LOC[s.loc]}`;
const COL={work:'var(--coral)',rest:'var(--sun)',warm:'var(--blue)',cool:'var(--blue)'};
const R=88,CIRC=2*Math.PI*R;
const ring=(frac,col,inner)=>`<div class="ringbox"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-bg" cx="100" cy="100" r="${R}" fill="none" stroke-width="14"/><circle class="ring" id="rg" cx="100" cy="100" r="${R}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC*(1-frac)}"/></svg><div class="mid">${inner}</div></div>`;
const exBtn=(n,extra='')=>`<button class="exname" data-ex="${esc(n)}"><b>${esc(n)}</b><span class="c">${esc((INFO[n]||{}).m||'')}</span> <span class="how">Come si fa ›</span>${extra}</button>`;
const EQL=[['m','Manubri'],['e','Elastici'],['s','Sbarra per trazioni (anche al parco)'],['k','Kettlebell']];

function renderW(){
  $('#w-sub').textContent=`Livello ${LV[S.p.lvl].l.toLowerCase()} · attrezzi: ${S.p.eq.length?S.p.eq.map(e=>EQN[e].toLowerCase()).join(', '):'nessuno'}. Ogni volta esercizi diversi dalle ultime sessioni.`;
  seg($('#s-loc'),[['c','Casa'],['a','All\'aperto']],S.w.loc,v=>{S.w.loc=v;gen()});
  seg($('#s-T'),[[15,'15 min'],[20,'20 min'],[30,'30 min'],[45,'45 min']],S.w.T,v=>{S.w.T=+v;gen()});
  seg($('#s-focus'),FOCUS,S.w.focus,v=>{S.w.focus=v;gen()});
  if(P)return renderPlayer();
  const s=S.sess;if(!s||(!s.mob&&s.lvl!==S.p.lvl))return gen();
  const tot=total(s);let list;
  if(s.mob)list=`<div class="block"><h3>Mobilità e allungamento <span>${s.items.length} × ${s.d}s</span></h3><ul class="exl">${s.items.map(n=>`<li>${exBtn(n)}</li>`).join('')}</ul></div>`;
  else list=`<div class="block"><h3>Riscaldamento <span>${mmss(s.warm.length*30)}</span></h3><ul class="exl">${s.warm.map(n=>`<li>${exBtn(n)}<span class="tag">30s</span></li>`).join('')}</ul></div>
    <div class="block"><h3>Circuito × ${s.rounds} giri <span>${s.w}s lavoro · ${s.r}s recupero · ${s.rr}s tra i giri</span></h3><ul class="exl">${s.ex.map((n,i)=>`<li>${exBtn(n)}<button class="btn sm alt" data-sw="${i}">Cambia</button></li>`).join('')}</ul></div>
    <div class="block"><h3>Defaticamento <span>${mmss(s.cool.length*30)}</span></h3><ul class="exl">${s.cool.map(n=>`<li>${exBtn(n)}<span class="tag">30s</span></li>`).join('')}</ul></div>`;
  $('#stage').innerHTML=`<div>${ring(tot/(s.T*60),'var(--coral)',`<div class="big">${Math.round(tot/60)}</div><div class="mut">minuti su ${s.T}</div>`)}
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn" id="go">Inizia</button><button class="btn alt" id="regen">Altri esercizi</button></div>
    <label class="switch small" style="justify-content:center"><input type="checkbox" id="voice" ${S.voice?'checked':''}> Annuncia gli esercizi a voce</label></div>
    <div><h3 style="font-size:22px;margin-bottom:4px">${title(s)}</h3><p class="mut small" style="margin:0 0 10px">Tocca un esercizio per vedere come si esegue.</p>${list}</div>`;
  $('#go').onclick=start;$('#regen').onclick=gen;$('#voice').onchange=e=>{S.voice=e.target.checked;save()};
  $$('[data-sw]').forEach(b=>b.onclick=()=>swap(+b.dataset.sw))}

/* timer */
let P=null,ac=null;
function beep(f,d){if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function say(t){if(!S.voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='it-IT';speechSynthesis.speak(u)}catch(e){}}
function lock(){try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{if(P)P.wl=w}).catch(()=>{})}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(P&&document.visibilityState==='visible')lock()});
function start(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  const st=steps(S.sess);P={st,i:0,left:0,paused:false,end:0,tot:st.reduce((a,x)=>a+x.d,0)};lock();go(0)}
function go(i){clearInterval(P.tm);if(i>=P.st.length)return finish();P.i=i;const s=P.st[i];P.left=s.d;P.end=Date.now()+s.d*1000;P.paused=false;
  const nx=P.st[i+1];say(s.t==='rest'?`Recupero. Poi: ${nx?nx.n:'fine'}`:s.n);P.tm=setInterval(tick,250);renderPlayer()}
function tick(){if(P.paused)return;const l=Math.ceil((P.end-Date.now())/1000);
  if(l!==P.left){P.left=l;if(l<=3&&l>0)beep(660,.12);upd()}if(l<=0){beep(990,.35);go(P.i+1)}}
function upd(){const s=P.st[P.i];const e=$('#cd');if(!e)return;e.textContent=mmss(Math.max(0,P.left));
  $('#rg').style.strokeDashoffset=CIRC*(1-Math.max(0,P.left)/s.d);
  const done=P.st.slice(0,P.i).reduce((a,x)=>a+x.d,0)+(s.d-P.left);$('#pb').style.width=(100*done/P.tot)+'%';$('#rem').textContent=mmss(Math.max(0,P.tot-done))}
function renderPlayer(){const s=P.st[P.i],nx=P.st[P.i+1];
  const lab={work:'Esercizio',rest:'Recupero',warm:'Riscaldamento',cool:'Defaticamento'}[s.t]+(s.r?` · giro ${s.r} di ${S.sess.rounds}`:'');
  const how=s.t==='rest'?(nx&&INFO[nx.n]?`<p style="margin:0 0 8px">Preparati per <b>${esc(nx.n)}</b>:</p><ol class="steps">${INFO[nx.n].s.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p>Respira e bevi un sorso.</p>')
    :`<ol class="steps">${(INFO[s.n]||{s:[]}).s.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${INFO[s.n]&&INFO[s.n].x?`<p class="small" style="margin:0 0 10px"><b>Attenzione:</b> ${esc(INFO[s.n].x)}</p>`:''}`;
  $('#stage').innerHTML=`<div>${ring(P.left/s.d,COL[s.t],`<div class="big" id="cd">${mmss(P.left)}</div><div class="mut">${P.paused?'In pausa':'rimanenti'}</div>`)}
    <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" id="pp">${P.paused?'Riprendi':'Pausa'}</button><button class="btn alt" id="pv" aria-label="Indietro">‹</button><button class="btn alt" id="sk" aria-label="Salta">›</button><button class="btn alt" id="st">Termina</button></div></div>
    <div><span class="tag ${s.t==='work'?'hot':''}">${lab}</span><div class="now">${esc(s.n)}</div>${how}
    <p style="margin:0 0 14px"><span class="mut">Dopo:</span> <b>${nx?esc(nx.n):'Fine allenamento'}</b></p>
    <div class="bar"><i id="pb"></i></div><p class="small mut">Tempo rimanente <span id="rem"></span> · passo ${P.i+1} di ${P.st.length}</p></div>`;
  $('#pp').onclick=()=>{P.paused=!P.paused;if(!P.paused)P.end=Date.now()+P.left*1000;renderPlayer()};
  $('#pv').onclick=()=>go(Math.max(0,P.i-1));$('#sk').onclick=()=>go(P.i+1);$('#st').onclick=stop;upd()}
function release(){clearInterval(P.tm);try{P.wl&&P.wl.release()}catch(e){}}
function stop(){release();try{speechSynthesis.cancel()}catch(e){}P=null;renderW()}
function finish(){const s=S.sess;S.hist.unshift({d:new Date().toISOString(),t:title(s),m:Math.round(P.tot/60),ex:s.ex||[]});S.hist=S.hist.slice(0,300);
  if(s.ex)S.recent=[...s.ex,...S.recent].slice(0,16);release();P=null;S.sess=null;save();say('Allenamento completato. Ottimo lavoro!');
  $('#stage').innerHTML=`<div>${ring(1,'var(--ok)','<div class="big">✓</div><div class="mut">completato</div>')}</div>
    <div><h3 style="font-size:26px">Ottimo lavoro!</h3><p>Hai completato <b>${Math.round(total(s)/60)} minuti</b> di ${esc(title(s).toLowerCase())}. La sessione è nello storico e la prossima volta troverai esercizi diversi.</p>
    <p class="mut">Bevi acqua e, se puoi, fai un pasto con proteine nelle prossime 2 ore.</p>
    <div class="row"><button class="btn" id="nw">Nuovo allenamento</button><button class="btn alt" id="sh">Vedi storico</button></div></div>`;
  $('#nw').onclick=gen;$('#sh').onclick=()=>tab('h')}

/* ---------- DIETA ---------- */
const SLOT={c:'Colazione',s:'Spuntino',p:'Pranzo',d:'Cena'};
const SPLIT={3:[['c',.25],['p',.40],['d',.35]],4:[['c',.25],['s',.10],['p',.35],['d',.30]],5:[['c',.20],['s',.10],['p',.35],['s',.10],['d',.25]]};
const DAYS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'],DAYL=['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'];
const EXC=[['L','Lattosio'],['G','Glutine'],['U','Uova'],['P','Pesce e crostacei'],['N','Frutta secca e arachidi']];
const FOODS=[['pollo','Pollo','pollo'],['tacchino','Tacchino','tacchino'],['manzo','Manzo','manzo'],['salumi','Bresaola','bresaola'],['salmone','Salmone','salmone'],['tonno','Tonno','tonno'],['pesce','Merluzzo, orata, sgombro','merluzzo|orata|sgombro'],['gamberi','Gamberi','gamberi'],['uova','Uova','uov|albume'],['tofu','Tofu e tempeh','tofu|tempeh'],['ceci','Ceci e hummus','ceci|hummus'],['lenticchie','Lenticchie','lenticchie'],['fagioli','Fagioli e piselli','fagioli|piselli|edamame|legumi'],['yogurt','Yogurt e skyr','yogurt|skyr'],['formaggi','Formaggi','ricotta|mozzarella|feta|parmigiano|grana|scamorza'],['latte','Latte','latte parz'],['pasta','Pasta','pasta|noodles'],['riso','Riso','riso'],['pane','Pane e piadina','pane|piadina|fette|cracker|biscott'],['avena','Avena','avena'],['patate','Patate','patate(?! dolci)'],['pdolci','Patate dolci','patate dolci'],['cereali','Quinoa, couscous, farro, orzo','quinoa|couscous|farro|orzo'],['avocado','Avocado','avocado'],['funghi','Funghi','funghi'],['peperoni','Peperoni','peperoni'],['broccoli','Broccoli','broccoli'],['spinaci','Spinaci','spinaci'],['zucchine','Zucchine','zucchine'],['banana','Banana','banana'],['frutti','Frutti di bosco','frutti di bosco|fragole'],['olive','Olive','olive']];
const FRE=Object.fromEntries(FOODS.map(([k,,r])=>[k,new RegExp(r)]));
const FORB={omni:[],pesc:['C'],veg:['C','P'],vegan:['C','P','L','U']};
const ok=m=>{const f=FORB[S.n.diet].concat(S.n.ex);return!m.t.some(x=>f.includes(x))};
const dis=m=>S.n.dis.some(k=>FRE[k]&&FRE[k].test(m.txt));
const fav=m=>S.n.fav.some(k=>FRE[k]&&FRE[k].test(m.txt));
function tgt(d){const p=S.p,n=S.n;const bmr=10*p.wt+6.25*p.ht-5*p.age+(p.sx==='M'?5:-161);const tdee=bmr*p.act;
  const adj={cut:-450,tono:-200,mant:0,massa:300}[p.goal];
  const base=+n.kcal>=1000?+n.kcal:Math.round(Math.max(tdee+adj,p.sx==='M'?1500:1200,bmr)/10)*10;
  const train=d!=null&&n.train.includes(String(d));const kcal=base+(train?150:0);
  const prot=Math.round(p.wt*(+n.pkg||(p.goal==='mant'?1.6:1.8))),fat=Math.round(base*.32/9),carb=Math.max(0,Math.round((kcal-prot*4-fat*9)/4));
  return{bmr:Math.round(bmr),tdee:Math.round(tdee),base,kcal,prot,fat,carb,train,manual:+n.kcal>=1000}}
const sig=()=>JSON.stringify([S.n.meals,S.n.diet,S.n.ex,S.n.dis,S.n.fav,S.n.quick,S.n.out]);
function cands(k){let a=MEALS.filter(m=>m.s===k&&ok(m)&&!dis(m));
  if(S.n.quick){const q=a.filter(m=>m.q.includes('Q'));if(q.length>=2)a=q}
  if(S.n.out&&k==='p'){const t=a.filter(m=>m.q.includes('T'));if(t.length>=2)a=t}return a}
function wpick(a){const w=a.map(m=>fav(m)?4:1),tot=w.reduce((x,y)=>x+y,0);let r=Math.random()*tot;for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i]}return a[a.length-1]}
function ensurePlan(){if(!S.plan||S.plan.sig!==sig()||S.plan.days[0].length!==SPLIT[S.n.meals].length)genPlan()}
function genPlan(){const sp=SPLIT[S.n.meals];const days=[];
  for(let d=0;d<7;d++){const day=[];sp.forEach(([k],j)=>{const all=cands(k);
    const recent=new Set([...day,...(days[d-1]||[]),...(days[d-2]||[])]);let a=all.filter(m=>!recent.has(m.id));if(!a.length)a=all.filter(m=>!day.includes(m.id));if(!a.length)a=all;
    day.push(a.length?wpick(a).id:null)});days.push(day)}
  S.plan={sig:sig(),days};save()}
function scale(m,kc){const f=Math.min(2.2,Math.max(.5,kc/m.k));
  return{n:m.n,k:Math.round(m.k*f),p:Math.round(m.p*f),c:Math.round(m.c*f),f:Math.round(m.f*f),q:m.q,fav:fav(m),
    i:m.i.map(x=>{const r=x.match(/^(\d+)(g|ml) (.+)$/);return r?{q:Math.max(5,Math.round(+r[1]*f/5)*5),u:r[2],n:r[3]}:{q:null,n:x}})}}
function dayMeals(d){const T=tgt(d),sp=SPLIT[S.n.meals];return sp.map(([k,pc],j)=>{const id=S.plan.days[d][j];return{k,m:id==null?null:scale(MEALS[id],T.kcal*pc)}})}
/* se i piatti del giorno non bastano per le proteine, propone un alimento proteico compatibile */
const BOOST=[{n:'Yogurt greco 0%',u:'g',p:10,c:4,f:0,k:57,no:['L','vegan'],re:'yogurt'},{n:'Fiocchi di latte',u:'g',p:12,c:3,f:4,k:95,no:['L','vegan'],re:'formaggi'},
  {n:'Albume',u:'ml',p:11,c:0.7,f:0.2,k:48,no:['U','vegan'],re:'uova'},{n:'Petto di pollo',u:'g',p:23,c:0,f:1.5,k:110,no:['C','pesc','veg','vegan'],re:'pollo'},
  {n:'Tonno al naturale',u:'g',p:25,c:0,f:1,k:105,no:['P','veg','vegan'],re:'tonno'},{n:'Tofu',u:'g',p:13,c:2,f:7,k:125,no:[],re:'tofu'},{n:'Edamame',u:'g',p:11,c:9,f:5,k:120,no:[],re:'fagioli'}];
function protBoost(d){const T=tgt(d),ms=dayMeals(d),got=ms.reduce((a,{m})=>a+(m?m.p:0),0),gap=T.prot-got;if(gap<12)return null;
  const F=FORB[S.n.diet].concat(S.n.ex);const b=BOOST.find(x=>!x.no.some(t=>F.includes(t)||t===S.n.diet)&&!S.n.dis.includes(x.re));
  if(!b)return null;const q=Math.min(250,Math.max(50,Math.round(gap/b.p*100/25)*25)),f=q/100;
  return{n:b.n,k:Math.round(b.k*f),p:Math.round(b.p*f),c:Math.round(b.c*f),f:Math.round(b.f*f),i:[{q,u:b.u,n:b.n.toLowerCase()}]}}
function swapMeal(d,j){const k=SPLIT[S.n.meals][j][0],cur=S.plan.days[d][j];const a=cands(k).filter(m=>m.id!==cur);if(!a.length)return toast('Nessuna alternativa compatibile');
  S.plan.days[d][j]=wpick(a).id;save();renderDiet()}
const ingTxt=x=>x.q==null?x.n:`${x.q} ${x.u} ${x.n}`;
function renderNeeds(){const n=S.n,f=$('#needsF');f.elements.diet.value=n.diet;f.elements.meals.value=n.meals;f.elements.kcal.value=n.kcal;f.elements.pkg.value=n.pkg;
  f.elements.quick.checked=n.quick;f.elements.out.checked=n.out;f.elements.note.value=n.note;
  $('#n-ex').innerHTML=chk(EXC,'ex',n.ex);$('#n-dis').innerHTML=chk(FOODS,'dis',n.dis);$('#n-fav').innerHTML=chk(FOODS,'fav',n.fav);$('#n-train').innerHTML=chk(DAYL.map((l,i)=>[String(i),l]),'train',n.train)}
$('#needsF').addEventListener('change',e=>{const f=$('#needsF'),n=S.n,vals=k=>$$(`#needsF input[name=${k}]:checked`).map(x=>x.value);
  n.diet=f.elements.diet.value;n.meals=+f.elements.meals.value;const kc=parseFloat(f.elements.kcal.value);n.kcal=isFinite(kc)&&kc>=1000&&kc<=5000?kc:'';n.pkg=f.elements.pkg.value;
  n.quick=f.elements.quick.checked;n.out=f.elements.out.checked;n.ex=vals('ex');n.train=vals('train');
  let d=vals('dis'),fv=vals('fav');if(e.target.name==='dis'&&e.target.checked)fv=fv.filter(x=>x!==e.target.value);if(e.target.name==='fav'&&e.target.checked)d=d.filter(x=>x!==e.target.value);
  n.dis=d;n.fav=fv;save();if(e.target.name==='dis'||e.target.name==='fav')renderNeeds();renderDiet(false);toast('Esigenze salvate')});
$('#needsF').addEventListener('input',e=>{if(e.target.name==='note'){S.n.note=e.target.value;save()}});
function renderDiet(withNeeds=true){if(withNeeds)renderNeeds();
  ensurePlan();
  if(!S.n.dis.length&&!S.n.fav.length&&!S.n.ex.length&&!S.n.train.length)$('#needs').open=true;
  const d=S.day,T=tgt(d),ms=dayMeals(d),boost=protBoost(d),sum=[...ms.map(x=>x.m),boost].reduce((a,m)=>m?{k:a.k+m.k,p:a.p+m.p,c:a.c+m.c,f:a.f+m.f}:a,{k:0,p:0,c:0,f:0});
  const goal={cut:'dimagrimento',tono:'tonificazione',mant:'mantenimento',massa:'aumento di massa'}[S.p.goal];
  const mbar=(l,v,t,col)=>`<div><div class="lab"><span>${l}</span><span>${v} / ${t} g</span></div><div class="bar"><i style="width:${t?Math.min(100,100*v/t):0}%;background:${col}"></i></div></div>`;
  $('#kcal').innerHTML=`<div><div class="mut small">${DAYL[d]}${T.train?' · giorno di allenamento':''}</div><div class="big">${T.kcal}</div><div class="mut small">kcal obiettivo · nel piano ${sum.k}</div></div>
    <div><div class="macros">${mbar('Proteine',sum.p,T.prot,'var(--coral)')}${mbar('Carboidrati',sum.c,T.carb,'var(--blue)')}${mbar('Grassi',sum.f,T.fat,'var(--sun)')}</div>
    <p class="small mut" style="margin:12px 0 0">${T.manual?'Calorie impostate da te.':`Metabolismo basale ${T.bmr} kcal, fabbisogno stimato ${T.tdee} kcal, obiettivo ${goal}.`} Peso usato: ${num(S.p.wt)} kg. Dosi a crudo.</p></div>`;
  seg($('#days'),DAYS.map((x,i)=>[i,S.n.train.includes(String(i))?x+' ●':x]),d,v=>{S.day=+v;save();renderDiet(false)});
  $('#meals').innerHTML=ms.map(({k,m},j)=>m?`<article class="meal"><div class="hd"><span class="tag">${SLOT[k]}</span><b class="num">${m.k} kcal</b></div><h3>${esc(m.n)}</h3>
    <div class="row" style="gap:6px">${m.q.includes('Q')?'<span class="tag">Veloce</span>':''}${m.q.includes('T')?'<span class="tag">Da portare</span>':''}${m.fav?'<span class="tag">Tra i preferiti</span>':''}</div>
    <ul>${m.i.map(x=>`<li>${esc(ingTxt(x))}</li>`).join('')}</ul><div class="mac">Proteine ${m.p} g · Carboidrati ${m.c} g · Grassi ${m.f} g</div>
    <div class="bt"><button class="btn sm alt" data-j="${j}">Cambia piatto</button></div></article>`
    :`<article class="meal"><span class="tag">${SLOT[k]}</span><p class="mut">Nessun piatto compatibile con le tue esigenze. Togli qualche esclusione qui sopra.</p></article>`).join('')
    +(boost?`<article class="meal" style="border-style:dashed"><div class="hd"><span class="tag hot">Integrazione proteica</span><b class="num">${boost.k} kcal</b></div><h3>${esc(boost.n)}</h3>
    <ul><li>${esc(ingTxt(boost.i[0]))}</li></ul><div class="mac">Proteine ${boost.p} g · Carboidrati ${boost.c} g · Grassi ${boost.f} g</div><p class="small mut" style="margin:0">Da aggiungere a un pasto o come spuntino per raggiungere le proteine del giorno.</p></article>`:'');
  $$('[data-j]').forEach(b=>b.onclick=()=>swapMeal(d,+b.dataset.j));
}
$('#newPlan').onclick=()=>{genPlan();renderDiet(false);toast('Nuova settimana pronta')};
$('#copyDay').onclick=()=>copy(`${DAYL[S.day]} – ${tgt(S.day).kcal} kcal\n\n`+dayMeals(S.day).map(({k,m})=>m?`${SLOT[k]} (${m.k} kcal): ${m.n}\n`+m.i.map(x=>'  - '+ingTxt(x)).join('\n'):'').join('\n\n'));
$('#goShop').onclick=()=>tab('s');

/* ---------- SPESA ---------- */
const AISLES=[['Frutta e verdura',/fagiolini|minestrone|patate dolci/],['Tofu, soia e simili',/soia|tofu|tempeh|burger di lenticchie|polpette di lenticchie|hummus|edamame/],
  ['Dispensa',/olio|miele|marmellata|cacao|chia|noci|mandorle|burro d|pesto|cocco|tamari|curry|ceci tostati|olive/],['Legumi e scatolame',/passata|tonno|sgombro|zuppa di legumi|ceci|lenticchie|fagioli|piselli/],
  ['Carne e pesce',/pollo|tacchino|manzo|hamburger|bresaola|salmone|merluzzo|orata|gamberi/],['Latticini e uova',/yogurt|skyr|ricotta|mozzarella|feta|parmigiano|grana|scamorza|latte parz|uova|albume|fiocchi di latte/],
  ['Pane, colazione e cracker',/pane|piadina|fette|cracker|biscotti|gallette|avena|corn flakes|fiocchi di riso|crema di riso|impasto/],['Pasta, riso e cereali',/pasta|riso|farro|orzo|quinoa|couscous|noodles|farina di mais/],
  ['Frutta e verdura',/./]];
const AORDER=['Frutta e verdura','Carne e pesce','Latticini e uova','Tofu, soia e simili','Pane, colazione e cracker','Pasta, riso e cereali','Legumi e scatolame','Dispensa'];
const aisle=n=>AISLES.find(([,r])=>r.test(n))[0];
const PCS=[[/^uova$/,50,'uova','uovo',true],[/^banana$/,120,'banane','banana'],[/^mela$/,180,'mele','mela'],[/^pera$/,170,'pere','pera'],[/^kiwi$/,75,'kiwi','kiwi'],[/^avocado$/,200,'avocado','avocado'],[/^mango$/,300,'manghi','mango']];
const today=()=>(new Date().getDay()+6)%7;
function shopDays(){if(!Array.isArray(S.shopDays)){S.shopDays=[];for(let i=today();i<7;i++)S.shopDays.push(i)}return S.shopDays}
function shopItems(days){const acc={},qb=new Set();
  days.forEach(i=>{const ms=dayMeals(i).map(x=>x.m).filter(Boolean),b=protBoost(i);if(b)ms.push(b);
    ms.forEach(m=>m.i.forEach(x=>{if(x.q==null){qb.add(x.n.replace(/^q\.b\.\s*/,''));return}const n=x.n.replace(/\s*\(\d+\)$/,''),k=n+'|'+x.u;acc[k]=(acc[k]||0)+x.q}))});
  const items=Object.entries(acc).map(([k,q])=>{const[n,u]=k.split('|');return{n,u,q,a:aisle(n),key:k}});
  return{items,qb:[...qb]}}
function qtyTxt(it){const g=Math.ceil(it.q/10)*10,base=g>=1000?(g/1000).toFixed(1).replace('.',',')+(it.u==='g'?' kg':' l'):g+' '+it.u;
  const pc=PCS.find(([r])=>r.test(it.n));if(pc){const k=Math.max(1,pc[4]?Math.ceil(it.q/pc[1]):Math.round(it.q/pc[1]));return{main:(pc[4]?'':'circa ')+k+' '+(k>1?pc[2]:pc[3]),sub:base}}return{main:base,sub:''}}
function renderShop(){ensurePlan();const days=shopDays();
  $('#sh-days').innerHTML=DAYL.map((l,i)=>`<label><input type="checkbox" value="${i}" ${days.includes(i)?'checked':''}> ${l}${i===today()?' (oggi)':''}</label>`).join('');
  const pre=[['Tutta la settimana',[0,1,2,3,4,5,6]],['Da oggi a domenica',[...Array(7).keys()].filter(i=>i>=today())],['Lunedì–mercoledì',[0,1,2]],['Giovedì–domenica',[3,4,5,6]],['Nessuno',[]]];
  $('#sh-pre').innerHTML=pre.map(([l],i)=>`<button class="btn sm alt" data-pre="${i}">${l}</button>`).join('');
  $$('[data-pre]').forEach(b=>b.onclick=()=>{S.shopDays=[...pre[+b.dataset.pre][1]];save();renderShop()});
  const{items,qb}=shopItems(days),left=items.filter(x=>!S.shopChk[x.key]).length;
  $('#sh-sum').textContent=days.length?`${items.length} prodotti per ${days.length} ${days.length>1?'giorni':'giorno'}`:'Nessun giorno scelto';
  $('#sh-sub').textContent=days.length?`${DAYS.filter((_,i)=>days.includes(i)).join(', ')} · ${left?`ne mancano ${left}`:'tutto nel carrello'} · quantità arrotondate per eccesso ai 10 g`:'Segna almeno un giorno qui sopra.';
  $('#sh-list').innerHTML=!days.length?'':AORDER.map(a=>{const xs=items.filter(x=>x.a===a).sort((x,y)=>x.n.localeCompare(y.n,'it'));if(!xs.length)return'';
    return`<div class="aisle"><h3>${a} <span>${xs.filter(x=>!S.shopChk[x.key]).length} da prendere</span></h3>${xs.map(x=>{const t=qtyTxt(x),done=!!S.shopChk[x.key];
      return`<label class="shi ${done?'done':''}"><input type="checkbox" data-k="${esc(x.key)}" ${done?'checked':''}><span class="n">${esc(x.n[0].toUpperCase()+x.n.slice(1))}</span><span class="q">${esc(t.main)}${t.sub?`<small>${esc(t.sub)}</small>`:''}</span></label>`}).join('')}</div>`}).join('')
    +(qb.length&&days.length?`<div class="aisle"><h3>Controlla di averli in casa</h3><p class="mut" style="margin:4px 0">${qb.map(esc).join(', ')} (quanto basta).</p></div>`:'')
    +(days.length?`<p class="small mut" style="margin-top:18px">Se cambi un piatto nella sezione Dieta, questa lista si aggiorna da sola. Spunta quello che metti nel carrello o che hai già in casa.</p>`:'');
  $$('#sh-list input[data-k]').forEach(c=>c.onchange=()=>{if(c.checked)S.shopChk[c.dataset.k]=1;else delete S.shopChk[c.dataset.k];save();renderShop()})}
$('#sh-days').addEventListener('change',()=>{S.shopDays=$$('#sh-days input:checked').map(x=>+x.value);save();renderShop()});
$('#sh-reset').onclick=()=>{S.shopChk={};save();renderShop();toast('Spunte tolte')};
$('#sh-share').onclick=async()=>{const days=shopDays();if(!days.length)return toast('Scegli prima i giorni');const{items,qb}=shopItems(days);
  const txt=`Spesa per ${DAYS.filter((_,i)=>days.includes(i)).join(', ')}\n`+AORDER.map(a=>{const xs=items.filter(x=>x.a===a&&!S.shopChk[x.key]);return xs.length?`\n${a.toUpperCase()}\n`+xs.map(x=>{const t=qtyTxt(x);return`- ${x.n}: ${t.main}${t.sub?' ('+t.sub+')':''}`}).join('\n'):''}).join('')+(qb.length?`\n\nCONTROLLA DI AVERE\n- ${qb.join(', ')}`:'');
  try{if(navigator.share){await navigator.share({title:'Lista della spesa',text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}copy(txt)};


/* ---------- MISURE ---------- */
const MK=[['wt','Peso','kg'],['waist','Vita','cm'],['hip','Fianchi','cm'],['chest','Petto','cm'],['arm','Braccio','cm'],['thigh','Coscia','cm'],['bf','Massa grassa','%']];
const MKN=Object.fromEntries(MK.map(([k,l,u])=>[k,{l,u}]));
$('#mform').addEventListener('submit',e=>{e.preventDefault();const f=e.target,d=f.elements.d.value||todayISO(),rec={d};let any=false;
  MK.forEach(([k])=>{const v=parseFloat(String(f.elements[k].value).replace(',','.'));if(isFinite(v)&&v>0){rec[k]=v;any=true}});
  if(!any)return toast('Inserisci almeno una misura');
  const old=S.meas.find(x=>x.d===d);if(old)Object.assign(old,rec);else S.meas.push(rec);S.meas.sort((a,b)=>a.d.localeCompare(b.d));
  const lastW=[...S.meas].reverse().find(x=>x.wt);if(lastW)S.p.wt=lastW.wt;
  save();MK.forEach(([k])=>f.elements[k].value='');toast(old?'Misurazione aggiornata':'Misurazione salvata');renderMeas()});
function delta(k){const xs=S.meas.filter(x=>x[k]!=null);if(!xs.length)return null;const last=xs[xs.length-1][k],first=xs[0][k];return{last,diff:last-first,n:xs.length}}
function renderMeas(){$('#m-d').value=$('#m-d').value||todayISO();
  const w=delta('wt'),wa=delta('waist'),ht=S.p.ht/100,wt=w?w.last:S.p.wt,bmi=wt/(ht*ht);
  const bmiL=bmi<18.5?'sottopeso':bmi<25?'normopeso':bmi<30?'sovrappeso':'obesità';
  const dl=(x,u)=>x&&x.n>1?`<div class="d ${x.diff>0?'up':x.diff<0?'down':''}">${x.diff>0?'+':''}${num(x.diff)} ${u} dall'inizio</div>`:'<div class="d mut">prima misura</div>';
  const st=[[w?num(w.last)+' kg':'–','Peso',w?dl(w,'kg'):'<div class="d mut">non ancora registrato</div>'],[num(bmi),'Indice di massa corporea',`<div class="d mut">${bmiL}</div>`],
    [wa?num(wa.last)+' cm':'–','Vita',wa?dl(wa,'cm'):'<div class="d mut">non ancora registrata</div>'],[wa?(wa.last/S.p.ht).toFixed(2).replace('.',','):'–','Rapporto vita/altezza',wa?`<div class="d ${wa.last/S.p.ht<.5?'down':'up'}">${wa.last/S.p.ht<.5?'sotto 0,5: bene':'sopra 0,5: da ridurre'}</div>`:'<div class="d mut">serve la vita</div>']];
  $('#mstats').innerHTML=st.map(([n,l,d])=>`<div class="stat"><div class="mut small">${l}</div><div class="num">${n}</div>${d}</div>`).join('');
  seg($('#mkey'),MK.map(([k,l])=>[k,l]),S.mkey,v=>{S.mkey=v;save();renderMeas()});
  drawChart();
  $('#mtable').innerHTML=S.meas.length?`<thead><tr><th>Data</th>${MK.map(([,l,u])=>`<th class="r">${l} (${u})</th>`).join('')}<th></th></tr></thead><tbody>${[...S.meas].reverse().map(x=>`<tr><td>${fmtD(x.d)}</td>${MK.map(([k])=>`<td class="r">${x[k]!=null?num(x[k]):''}</td>`).join('')}<td class="r"><button class="btn sm alt" data-del="${x.d}">Elimina</button></td></tr>`).join('')}</tbody>`
    :'<tbody><tr><td class="mut">Nessuna misurazione. Registra la prima qui sopra: da lì vedrai i tuoi progressi.</td></tr></tbody>';
  $$('[data-del]').forEach(b=>b.onclick=()=>{if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Conferma';return}S.meas=S.meas.filter(x=>x.d!==b.dataset.del);save();renderMeas();toast('Misurazione eliminata')})}
function drawChart(){const s=$('#mchart');if(!s||s.closest('[hidden]'))return;const W=s.clientWidth,H=s.clientHeight;if(!W)return;
  const k=S.mkey,{l,u}=MKN[k],xs=S.meas.filter(x=>x[k]!=null);
  if(xs.length<2){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="var(--mut)" font-size="15">${xs.length?'Serve almeno un\'altra misura per il grafico':'Nessun dato per '+l.toLowerCase()}</text>`;return}
  const pl=W<420?40:52,pr=14,pt=16,pb=28,t0=+new Date(xs[0].d),t1=+new Date(xs[xs.length-1].d),vs=xs.map(x=>x[k]);
  let lo=Math.min(...vs),hi=Math.max(...vs);const pad=Math.max((hi-lo)*.15,k==='wt'?1:.5);lo-=pad;hi+=pad;
  const X=t=>pl+(W-pl-pr)*(t1===t0?.5:(t-t0)/(t1-t0)),Y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
  const pts=xs.map(x=>[X(+new Date(x.d)),Y(x[k])]);const ticks=[lo+pad,(lo+hi)/2,hi-pad];
  s.innerHTML=ticks.map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="var(--mut)">${num(v)}</text>`).join('')
    +`<path d="M${pts.map(p=>p.join(',')).join('L')}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
    +pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5" fill="var(--bg)" stroke="var(--blue)" stroke-width="2.5"/>`).join('')
    +`<text x="${pl}" y="${H-6}" font-size="12" fill="var(--mut)">${fmtD(xs[0].d)}</text><text x="${W-pr}" y="${H-6}" font-size="12" fill="var(--mut)" text-anchor="end">${fmtD(xs[xs.length-1].d)}</text>`
}
const chartRO=new ResizeObserver(drawChart);chartRO.observe($('#mchart').parentElement);

/* ---------- STORICO ---------- */
function renderHist(){const now=new Date(),mon=new Date(now);mon.setHours(0,0,0,0);mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const loc=h=>{const d=new Date(h.d);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
  const wk=S.hist.filter(h=>new Date(h.d)>=mon),days=new Set(S.hist.map(loc));
  let streak=0;const c=new Date(todayISO()+'T12:00:00');const iso=x=>x.toISOString().slice(0,10);if(!days.has(iso(c)))c.setDate(c.getDate()-1);while(days.has(iso(c))){streak++;c.setDate(c.getDate()-1)}
  $('#stats').innerHTML=[[wk.reduce((a,h)=>a+h.m,0),'minuti questa settimana'],[wk.length,'sessioni questa settimana'],[streak,'giorni di fila'],[S.hist.length,'sessioni totali']].map(([n,l])=>`<div class="stat"><div class="num">${n}</div><div class="mut small">${l}</div></div>`).join('');
  $('#hist').innerHTML=S.hist.length?`<thead><tr><th>Data</th><th>Allenamento</th><th class="r">Durata</th></tr></thead><tbody>${S.hist.map(h=>`<tr><td>${new Date(h.d).toLocaleString('it-IT',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${esc(h.t)}</td><td class="r">${h.m} min</td></tr>`).join('')}</tbody>`
    :'<tbody><tr><td class="mut">Nessun allenamento ancora. Completa la prima sessione e la troverai qui.</td></tr></tbody>';
  const b=$('#clearH');b.hidden=!S.hist.length;b.textContent='Cancella storico';b.dataset.arm=''}
$('#clearH').onclick=e=>{const b=e.target;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Conferma: cancella tutto';return}S.hist=[];S.recent=[];save();renderHist();toast('Storico cancellato')};

/* ---------- PROFILO ---------- */
function renderProf(){const p=S.p,f=$('#prof');['sx','age','wt','ht','act','goal','lvl'].forEach(k=>f.elements[k].value=p[k]);$('#f-eq').innerHTML=chk(EQL,'eq',p.eq)}
$('#prof').addEventListener('change',()=>{const f=$('#prof'),p=S.p,rd=(k,lo,hi)=>{const v=parseFloat(String(f.elements[k].value).replace(',','.'));return isFinite(v)?Math.min(hi,Math.max(lo,v)):p[k]};
  p.sx=f.elements.sx.value;p.age=rd('age',14,90);p.wt=rd('wt',35,250);p.ht=rd('ht',130,220);p.act=+f.elements.act.value;p.goal=f.elements.goal.value;
  const lv=+f.elements.lvl.value,eqOld=p.eq.join();p.eq=$$('#f-eq input:checked').map(x=>x.value);if(lv!==p.lvl||eqOld!==p.eq.join())S.sess=null;p.lvl=lv;save();toast('Profilo salvato')});
$('#expB').onclick=async()=>{const data=JSON.stringify({app:'forma45',v:2,saved:new Date().toISOString(),data:S},null,1);const name=`forma45-backup-${todayISO()}.json`;
  try{const file=new File([data],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Backup Forma 45'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
$('#impB').onchange=e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(j.app!=='forma45'||!j.data)throw 0;
  store.set(j.data);toast('Backup ripristinato');setTimeout(()=>location.reload(),600)}catch(err){toast('File di backup non valido')}};r.readAsText(file)};

/* ---------- INSTALLAZIONE ---------- */
const standalone=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;
if(!standalone&&!S.instHide){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);const box=$('#inst');box.hidden=false;
  box.innerHTML=`<b>Installa Forma 45 come app.</b> ${ios?'In Safari tocca il pulsante Condividi (il quadrato con la freccia), poi «Aggiungi alla schermata Home».':'Apri questa pagina con Safari sul tuo iPhone, tocca Condividi e poi «Aggiungi alla schermata Home».'} <button class="btn sm alt" id="instX" style="margin-left:6px">Ho capito</button>`;
  $('#instX').onclick=()=>{S.instHide=true;save();box.hidden=true}}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

tab(S.tab||'w');
}

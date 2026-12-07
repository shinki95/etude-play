/* 2026-12-07 워밍업 · 잼 연습 · 기록 탭 + 어디서나 메트로놈
   index.html 의 전역(S, save, $, today, ctx, ensureAudio, ensureMic, micAn, tone, click, detect, FING, RUN, wake, logTime, renderHome, isSongPiece)을 씀.
   데이터는 전부 S.pr 한 키(메트로놈·워밍업·잼 설정, 날짜별 기록). */
'use strict';
(function(){
// sync.js 가 S.pr 을 통째로 바꿀 수 있어서 PR 은 늘 지금의 S.pr 을 가리키게(Proxy)
const PR_DEF={met:{bpm:60,beats:4,sub:1},warm:{bpm:60,ltNotes:[67,64,60,62,61],ltLen:8,ltListen:true,lsPat:'0',lsReps:10,lsBeats:2,lsDown:false,click:true},jam:{level:1,bpm:66,key:0,feel:'straight',auto:true,click:false,max:1,rounds:0}};
function prNorm(){const p=S.pr=S.pr&&typeof S.pr==='object'?S.pr:{};if(!p.log||typeof p.log!=='object')p.log={};for(const k in PR_DEF)p[k]=Object.assign({},PR_DEF[k],p[k]||{});p._ok=true;return p}
prNorm();
const PR=new Proxy({},{get:(_,k)=>(S.pr&&S.pr._ok?S.pr:prNorm())[k],set:(_,k,v)=>{(S.pr&&S.pr._ok?S.pr:prNorm())[k]=v;return true}});
const DAY=d=>{const k=d||today();return PR.log[k]||(PR.log[k]={warm:[],jam:[],play:[],note:'',lip:null})};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ---------- 공통 ---------- */
const PCN=['도','도♯','레','미♭','미','파','파♯','솔','라♭','라','시♭','시'];
function nm(m){const pc=((m%12)+12)%12;return (m>=72?'높은 ':m<60?'낮은 ':'')+PCN[pc]}
function fg(m){const f=FING[m];return f==null?'':f==='0'?'개방':f.split('').join('·')}
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function toast(msg,undo){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.innerHTML=`<span>${esc(msg)}</span>`;if(undo){const b=document.createElement('button');b.textContent='되돌리기';b.onclick=()=>{undo();t.remove()};t.appendChild(b)}document.body.appendChild(t);setTimeout(()=>t.remove(),5000)}
function pitch(thr){ // 쓰인 음(트럼펫 악보) 기준
  if(!micAn||!ctx)return null;const fr=detect();
  if(fr.f>130&&fr.f<1400&&fr.cl>0.82&&fr.rms>thr){const mf=69+12*Math.log2(fr.f/440)+2;const m=Math.round(mf);return {m,mf,c:Math.round((mf-m)*100),rms:fr.rms}}
  return {m:null,rms:fr.rms};
}
function noiseThr(arr){if(!arr.length)return 0.008;const a=[...arr].sort((x,y)=>x-y);return Math.max(0.006,a[a.length>>1]*3)}
function anyBusy(){return !!(RUN||WR||JR)}
function stopAll(){if(WR)warmStop();if(JR)jamStop();metStop()}

/* ---------- 메트로놈 (헤더 ♩, 어느 화면에서나) ---------- */
let MT=null;
function metStart(){ensureAudio().then(()=>{if(MT)return;const out=ctx.createGain();out.connect(ctx.destination);MT={out,next:ctx.currentTime+0.1,i:0,timer:setInterval(metTick,25)};paintMet()})}
function metStop(){if(!MT)return;clearInterval(MT.timer);try{MT.out.gain.setTargetAtTime(0,ctx.currentTime,0.01);const o=MT.out;setTimeout(()=>o.disconnect(),200)}catch(e){}MT=null;paintMet()}
function metTick(){const m=PR.met,sub=m.sub,step=60/m.bpm/sub;
  while(MT.next<ctx.currentTime+0.12){const i=MT.i,beat=Math.floor(i/sub)%m.beats,s=i%sub;
    if(!RUN&&!WR&&!JR){if(s===0)click(MT.next,beat===0,MT.out);else softClick(MT.next,MT.out)}
    const when=MT.next;setTimeout(()=>flashMet(beat,s),Math.max(0,(when-ctx.currentTime)*1000));
    MT.next+=step;MT.i++}}
function softClick(t,dest){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=800;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.12,t+0.002);g.gain.exponentialRampToValueAtTime(0.0001,t+0.03);o.connect(g);g.connect(dest);o.start(t);o.stop(t+0.04)}
function flashMet(beat,s){const f=document.querySelector('#metSheet .flash');if(!f||s!==0)return;f.classList.add('on');f.classList.toggle('acc',beat===0);setTimeout(()=>f.classList.remove('on'),110)}
let TAPS=[];
function metSheet(open){let el=$('#metSheet');if(!open){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='metSheet';document.body.appendChild(el)}
  const m=PR.met;
  el.innerHTML=`<div class="row" style="justify-content:space-between"><b>메트로놈</b><span class="mute">연습하는 동안 계속 켜 둘 수 있어요</span><button class="ghost" data-m="close">닫기</button></div>
  <div class="row" style="justify-content:center;gap:12px"><div class="stepper"><button data-m="-5">−5</button><button data-m="-1">−</button></div><span class="bigbpm">${m.bpm}</span><div class="stepper"><button data-m="+1">+</button><button data-m="+5">+5</button></div><span class="flash"></span></div>
  <div class="row"><span class="mute">박자</span>${[2,3,4,6].map(b=>`<button class="chip ${m.beats===b?'on':''}" data-b="${b}">${b}</button>`).join('')}<span class="mute" style="margin-left:6px">쪼개기</span>${[[1,'♩'],[2,'♪♪'],[3,'셋잇단']].map(([s,l])=>`<button class="chip ${m.sub===s?'on':''}" data-s="${s}">${l}</button>`).join('')}</div>
  <div class="row"><button data-m="tap" style="flex:1">탭해서 템포 맞추기</button><button class="pri" data-m="go" style="flex:1;padding:12px">${MT?'■ 끄기':'▶ 켜기'}</button></div>`;
}
function paintMet(){const b=$('#metBtn');if(b){b.classList.toggle('on',!!MT);b.textContent=MT?`♩ ${PR.met.bpm} 켜짐`:'♩ 메트로놈'}if($('#metSheet'))metSheet(true)}
document.addEventListener('click',e=>{const el=e.target.closest('#metSheet [data-m],#metSheet [data-b],#metSheet [data-s]');if(!el)return;const m=PR.met,k=el.dataset.m;
  if(el.dataset.b){m.beats=+el.dataset.b}else if(el.dataset.s){m.sub=+el.dataset.s}
  else if(k==='close'){metSheet(false);return}
  else if(k==='go'){if(MT)metStop();else{if(WR)warmStop();if(JR)jamStop();metStart()}return}
  else if(k==='tap'){const t=performance.now();TAPS=TAPS.filter(x=>t-x<3000);TAPS.push(t);if(TAPS.length>=3){const d=(TAPS[TAPS.length-1]-TAPS[0])/(TAPS.length-1);m.bpm=Math.max(30,Math.min(240,Math.round(60000/d)))}}
  else m.bpm=Math.max(30,Math.min(240,m.bpm+(+k)));
  save();paintMet();metSheet(true)});

/* ---------- 워밍업: 롱톤 · 립 슬러 ---------- */
const LS_PATS={'0':[60,67,60],'2':[59,66,59],'1':[58,65,58],'12':[57,64,57],'23':[56,63,56],'13':[55,62,55],'123':[54,61,54]};
const LS_ORDER=['0','2','1','12','23','13','123'];
const LT_CHOICES=[60,62,64,65,67,69,72,61,66];
let WR=null;
async function warmStart(kind){
  stopAll();await ensureAudio();const mic=await ensureMic();
  const w=PR.warm,bpm=w.bpm,bs=60/bpm,out=ctx.createGain();out.connect(ctx.destination);
  const segs=[];let b=0; // b = 박 위치
  const add=(o)=>{segs.push(Object.assign({b0:b,b1:b+o.len},o));b+=o.len};
  if(kind==='lt'){
    const notes=w.ltNotes.length?w.ltNotes:[60];
    notes.forEach((m,i)=>{
      if(w.ltListen)add({ph:'듣기',m,len:4,ref:true});else add({ph:'준비',m,len:i?2:0});
      add({ph:'불기',m,len:w.ltLen,judge:true,ja:1,jb:w.ltLen-0.25,rep:i});
      add({ph:'쉬기',m,len:i===notes.length-1?0:2});
    });
  }else{
    const pats=w.lsDown?LS_ORDER:[w.lsPat],L=w.lsBeats,reps=w.lsDown?2:w.lsReps;
    let k=0;
    pats.forEach((p,pi)=>{const ns=LS_PATS[p];
      ns.forEach((m,j)=>add({ph:'듣기',m,len:L,ref:true,pat:p,j}));add({ph:'쉬기',m:ns[0],len:L,pat:p});
      for(let r=0;r<reps;r++){ns.forEach((m,j)=>add({ph:'불기',m,len:L,judge:true,ja:L*0.3,jb:L*0.85,pat:p,j,rep:k}));k++;add({ph:'쉬기',m:ns[0],len:L,pat:p})}
    });
  }
  const cin=4,t0=ctx.currentTime+0.25,start=t0+cin*bs;
  for(let i=0;i<cin;i++)click(t0+i*bs,i===0,out);
  const total=b;
  if(w.click)for(let i=0;i<total;i++)click(start+i*bs,i%4===0,out);
  for(const s of segs)if(s.ref&&s.len>0)tone(s.m,2,start+s.b0*bs,s.len*bs*0.95,0.25,[out]);
  segs.forEach(s=>{s.frames=[]});
  WR={kind,segs,start,bs,out,total,mic,t0,thr:0.008,noise:[]};
  wake(true);renderWarm();requestAnimationFrame(warmTick);
}
function warmStop(done){const r=WR;if(!r)return;WR=null;try{r.out.gain.setTargetAtTime(0,ctx.currentTime,0.01);setTimeout(()=>r.out.disconnect(),200)}catch(e){}
  if(done!==false){const sec=Math.max(0,Math.min(ctx.currentTime,r.start+r.total*r.bs)-r.t0);if(sec>5)logTime(sec);const res=warmResult(r);if(res){DAY().warm.push(res);save()}}
  if($('#play').classList.contains('hide'))wake(false);renderWarm()}
function warmTick(){const r=WR;if(!r)return;
  const now=ctx.currentTime,tb=(now-S.calib-r.start)/r.bs,tv=(now-r.start)/r.bs;
  if(now<r.start){const p=pitch(9);if(p)r.noise.push(p.rms);r.thr=noiseThr(r.noise)}
  const p=r.mic?pitch(r.thr):null;
  const sj=r.segs.find(s=>s.judge&&tb>=s.b0+s.ja&&tb<s.b0+s.jb);
  if(sj&&p)sj.frames.push(p.m==null?null:{m:p.m,c:p.c});
  const sv=r.segs.find(s=>tv>=s.b0&&tv<s.b1)||null;
  paintWarmLive(sv,p,tv,now<r.start?Math.ceil((r.start-now)/r.bs):0);
  if(tv>r.total+0.3){warmStop();return}
  requestAnimationFrame(warmTick);
}
function stats(frames,m){const v=frames.filter(Boolean);const on=v.filter(f=>f.m===m);const green=on.filter(f=>Math.abs(f.c)<=15).length;
  const cs=on.map(f=>f.c).sort((a,b)=>a-b);
  const cnt={};v.forEach(f=>cnt[f.m]=(cnt[f.m]||0)+1);const mode=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  return {voiced:frames.length?v.length/frames.length:0,onRatio:v.length?on.length/v.length:0,green:v.length?green/v.length:0,med:cs.length?cs[cs.length>>1]:null,mode:mode!=null?+mode:null}}
function warmResult(r){
  if(!r.mic)return null;
  const js=r.segs.filter(s=>s.judge&&s.frames.length>5);if(!js.length)return null;
  if(r.kind==='lt'){
    const notes=js.map(s=>{const st=stats(s.frames,s.m);return {m:s.m,green:Math.round(st.green*100),voiced:Math.round(st.voiced*100),med:st.med}});
    return {t:Date.now(),kind:'lt',bpm:PR.warm.bpm,notes,green:Math.round(notes.reduce((a,n)=>a+n.green,0)/notes.length)};
  }
  const reps={};js.forEach(s=>{(reps[s.rep]=reps[s.rep]||{pat:s.pat,n:[]}).n[s.j]=s});
  let top=0,back=0,n=0;const per=[];
  for(const k in reps){const R=reps[k];if(!R.n[1]||!R.n[2])continue;n++;
    const s1=stats(R.n[1].frames,R.n[1].m),s2=stats(R.n[2].frames,R.n[2].m);
    const up=s1.mode===R.n[1].m,bk=s2.mode===R.n[2].m&&s2.med!=null&&Math.abs(s2.med)<=15;
    if(up)top++;if(bk)back++;per.push({pat:R.pat,up,bk,med:s2.med,got:s1.mode})}
  if(!n)return null;
  return {t:Date.now(),kind:'ls',bpm:PR.warm.bpm,beats:PR.warm.lsBeats,pat:PR.warm.lsDown?'all':PR.warm.lsPat,n,top,back,per};
}
function meterHTML(){return `<div class="meter"><div class="zone"></div><div class="mid"></div><div class="needle" id="wNeedle"></div></div><div class="meterlab"><span>낮게</span><span>초록 = ±15센트</span><span>높게</span></div>`}
function paintWarmLive(s,p,tv,cin){
  const el=$('#wNow');if(!el)return;
  if(cin){el.textContent=String(cin);$('#wSub').textContent='준비';return}
  if(!s){el.textContent='끝';return}
  el.innerHTML=`${nm(s.m)} <span style="font-size:18px;color:var(--mute)">${fg(s.m)}</span>`;
  const inSeg=Math.floor(tv-s.b0)+1;
  let sub=s.ph==='불기'?`불기 · ${Math.min(inSeg,s.len)}/${s.len}박`:s.ph==='듣기'?'듣기 · 소리를 기억해요':s.ph==='쉬기'?'숨 쉬기':'준비';
  if(WR.kind==='ls'&&s.rep!=null)sub+=` · ${s.rep+1}번째`;
  if(s.m===61||s.m===54)sub+=' · 3번 슬라이드 빼기';
  $('#wSub').textContent=sub;
  const nd=$('#wNeedle'),lv=$('#wLive');
  if(p&&p.m!=null){const d=(p.m-s.m)*100+p.c;const x=Math.max(2,Math.min(98,50+d));nd.style.left=x+'%';nd.className='needle '+(Math.abs(d)<=15?'ok':d>0?'hi':'lo');lv.textContent=p.m===s.m?`${d>0?'+':''}${d}센트`:`지금 ${nm(p.m)} (다른 음)`}
  else{nd.className='needle';nd.style.left='50%';lv.textContent=WR.mic?'—':'마이크 꺼짐: 소리만 들려줘요'}
  const bt=$('#wBeats');if(bt){const k=Math.floor(tv)%4;bt.querySelectorAll('i').forEach((x,i)=>{x.classList.toggle('on',i===k);x.classList.toggle('acc',i===0)})}
}
function lastOf(kind){for(const d of Object.keys(PR.log).sort().reverse()){const a=(PR.log[d].warm||[]).filter(x=>x.kind===kind);if(a.length)return Object.assign({d},a[a.length-1])}return null}
function ltLine(x){return x.notes.map(n=>`${nm(n.m)} <b>${n.green}%</b>${n.med!=null&&Math.abs(n.med)>10?` <span class="mute">(${n.med>0?'높게':'낮게'} ${Math.abs(n.med)})</span>`:''}`).join(' · ')}
function lsLine(x){return `올라간 음 ${x.top}/${x.n} · 돌아온 음 초록 <b>${x.back}/${x.n}</b>`}
function renderWarm(){
  const el=$('#paneWarm');if(!el||el.classList.contains('hide'))return;const w=PR.warm,run=!!WR;
  const lt=lastOf('lt'),ls=lastOf('ls');
  const td=DAY().warm;
  el.innerHTML=`
  ${run?`<div class="stage2"><div class="now" id="wNow"></div><div class="sub" id="wSub"></div><div class="beats" id="wBeats"><i></i><i></i><i></i><i></i></div>${meterHTML()}<div class="sub" id="wLive" style="font-size:16px;font-weight:600;color:var(--ink)"></div><button class="pri big3" id="wStop" style="margin-top:10px;background:#1d1d1b;border-color:#1d1d1b">■ 멈춤</button></div>`:''}
  <div class="card"><h2>워밍업 <span class="mute" style="font-weight:400">5분이면 충분해요</span></h2>
    <div class="row"><span class="mute">템포</span><div class="stepper"><button data-w="bpm-">−</button><b>${w.bpm}</b><button data-w="bpm+">+</button></div>
    <button class="chip ${w.click?'on':''}" data-w="click">메트로놈 ${w.click?'켬':'끔'}</button></div>
    ${td.length?`<div class="hint">오늘 한 것: ${td.map(x=>x.kind==='lt'?`롱톤 초록 ${x.green}%`:`립 슬러 ${x.back}/${x.n}`).join(' · ')}</div>`:''}
  </div>
  <div class="card"><h2>1. 롱톤</h2>
    <div class="hint">한 음을 ${w.ltLen}박 동안 곧게. 바늘이 초록 칸 안에 오래 머물수록 좋아요. 도♯은 3번 슬라이드를 빼서 맞춰요.</div>
    <div class="opts">${LT_CHOICES.map(m=>`<button class="chip ${w.ltNotes.includes(m)?'on':''}" data-lt="${m}">${nm(m)}</button>`).join('')}</div>
    <div class="opts"><button class="chip ${w.ltLen===8?'on':''}" data-w="len8">8박</button><button class="chip ${w.ltLen===12?'on':''}" data-w="len12">12박</button><button class="chip ${w.ltListen?'on':''}" data-w="listen">먼저 듣기 ${w.ltListen?'켬':'끔'}</button></div>
    <button class="pri big3" data-w="lt" ${run?'disabled':''}>▶ 롱톤 시작 (${w.ltNotes.length}음)</button>
    ${lt?`<div class="hint" style="margin-top:8px">지난번(${lt.d.slice(5)}): ${ltLine(lt)}</div>`:''}
  </div>
  <div class="card"><h2>2. 립 슬러</h2>
    <div class="hint">운지는 그대로, 입술만으로 아래→위→아래. 올라갈 때 힘을 빼고, 올라간 만큼 정확히 돌아와요. 돌아온 음이 초록이면 성공.</div>
    <div class="opts">${LS_ORDER.map(p=>{const ns=LS_PATS[p];return `<button class="chip ${!w.lsDown&&w.lsPat===p?'on':''}" data-ls="${p}">${ns.map(m=>PCN[((m%12)+12)%12]).join('-')} <span class="mute">(${p==='0'?'개방':p.split('').join('·')})</span></button>`}).join('')}</div>
    <div class="opts"><button class="chip ${w.lsDown?'on':''}" data-w="down">7개 운지 차례로 내려가기 (각 2번)</button></div>
    <div class="opts"><span class="mute">횟수</span><button class="chip ${w.lsReps===5?'on':''}" data-w="r5">5번</button><button class="chip ${w.lsReps===10?'on':''}" data-w="r10">10번</button>
      <span class="mute" style="margin-left:6px">한 음</span><button class="chip ${w.lsBeats===2?'on':''}" data-w="b2">2박 (천천히)</button><button class="chip ${w.lsBeats===1?'on':''}" data-w="b1">1박 (빠르게)</button></div>
    <button class="pri big3" data-w="ls" ${run?'disabled':''}>▶ 립 슬러 시작</button>
    ${ls?`<div class="hint" style="margin-top:8px">지난번(${ls.d.slice(5)}): ${lsLine(ls)}</div>`:''}
  </div>
  <p class="mute">처음 한 번은 바로 듣고 따라 불어요. 마이크를 허용하면 음정을 재서 기록 탭에 남겨요. 이어폰을 끼면 더 정확해요.</p>`;
}
document.addEventListener('click',e=>{const el=e.target.closest('#paneWarm [data-w],#paneWarm [data-lt],#paneWarm [data-ls]');if(!el)return;const w=PR.warm,k=el.dataset.w;
  if(el.dataset.lt){const m=+el.dataset.lt;w.ltNotes=w.ltNotes.includes(m)?w.ltNotes.filter(x=>x!==m):[...w.ltNotes,m]}
  else if(el.dataset.ls){w.lsPat=el.dataset.ls;w.lsDown=false}
  else if(k==='lt'||k==='ls'){warmStart(k);return}
  else if(k==='bpm-')w.bpm=Math.max(40,w.bpm-4);else if(k==='bpm+')w.bpm=Math.min(140,w.bpm+4);
  else if(k==='click')w.click=!w.click;else if(k==='len8')w.ltLen=8;else if(k==='len12')w.ltLen=12;else if(k==='listen')w.ltListen=!w.ltListen;
  else if(k==='down')w.lsDown=!w.lsDown;else if(k==='r5')w.lsReps=5;else if(k==='r10')w.lsReps=10;else if(k==='b2')w.lsBeats=2;else if(k==='b1')w.lsBeats=1;
  save();renderWarm()});
document.addEventListener('click',e=>{if(e.target.id==='wStop')warmStop()});

/* ---------- 잼 연습 ---------- */
const PENTA=[0,2,4,7,9];
const LV=[
  {name:'한 음',notes:[0],type:'free',form:'vamp',how:'이 음 하나만. 리듬만 바꿔 가며 반주 위에 얹어요. 쉬는 것도 연주예요.'},
  {name:'두 음',notes:[0,2],type:'free',form:'vamp',how:'두 음만 써요. 같은 리듬을 두 번 하고 세 번째에 살짝 바꿔 보세요.'},
  {name:'세 음',notes:[0,2,4],type:'free',form:'vamp',how:'세 음으로 짧게 말하듯. 2마디 불고 2마디 쉬기를 반복해도 좋아요.'},
  {name:'메아리',notes:[0,2,4],type:'echo',form:'vamp',how:'앱이 2마디 부르면, 다음 2마디에 똑같이 따라 불어요. 악보 없이 귀로.'},
  {name:'다섯 음',notes:PENTA,type:'free',form:'vamp',how:'다섯 음 아무거나. 끝은 도로 돌아오면 자연스러워요.'},
  {name:'질문-대답',notes:PENTA,type:'qa',form:'vamp',how:'앱이 2마디 질문 → 내가 2마디 대답. 앱의 마지막 음에서 시작해 보세요.'},
  {name:'블루스 12마디',notes:PENTA,type:'free',form:'blues',how:'코드가 바뀌어요. 도 마디는 다섯 음, 파 마디는 파, 솔 마디는 솔 하나만.'},
  {name:'블루스 주고받기',notes:PENTA,type:'trade',form:'blues',how:'앱 4마디 → 나 4마디. 앱이 끝낸 느낌을 이어받아요.'},
];
const BLUES=[0,5,0,0,5,5,0,0,7,5,0,7]; // I IV I I | IV IV I I | V IV I V (쓰인 음 기준 근음 거리)
const CELLS=[[[0,2],[2,2],[4,4]],[[0,2],[2,2],[4,2]],[[0,1],[1,1],[2,2],[4,4]],[[0,3],[3,1],[4,4]],[[0,2],[2,1],[3,1],[4,4]],[[1,1],[2,2],[4,2]],[[0,4],[4,2]],[[0,2],[4,4]]];
const ENDS=[[[0,6]],[[0,2],[2,6]],[[0,4]],[[0,1],[1,1],[2,6]],[[0,2],[2,2],[4,4]]];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function chordOf(lv,bar){return LV[lv].form==='blues'?BLUES[bar%12]:0}
function allowed(lv,bar){const K=PR.jam.key,ch=chordOf(lv,bar);if(LV[lv].type==='free'&&LV[lv].form==='blues'&&ch!==0)return [60+K+ch];return LV[lv].notes.map(n=>60+K+n)}
function makeCall(lv,bars){ // bars: 2 또는 4
  const K=PR.jam.key,ns=LV[lv].notes.map(n=>60+K+n),maxN=lv<=3?4:7,out=[];
  let cur=rnd(ns.slice(0,Math.min(3,ns.length)));
  for(let b=0;b<bars;b++){const last=b===bars-1;const cell=last?rnd(ENDS):rnd(lv<=3?CELLS.slice(0,5):CELLS);
    for(let i=0;i<cell.length;i++){if(out.length>=maxN&&!last)break;
      if(last&&i===cell.length-1)cur=Math.random()<0.6?ns[0]:rnd(ns);else{const j=ns.indexOf(cur);const step=rnd([-1,1,1,0,-1,2]);cur=ns[Math.max(0,Math.min(ns.length-1,j+step))]}
      out.push({bar:b,s:cell[i][0],d:cell[i][1],m:cur})}}
  return out;
}
function roundPlan(lv,ri){
  const L=LV[lv],n=L.form==='blues'?12:8,turns=[],calls={};
  for(let b=0;b<n;b++){
    if(L.type==='free')turns.push('me');
    else if(L.type==='echo'||L.type==='qa')turns.push(b%4<2?'app':'me');
    else turns.push((Math.floor(b/4)+ri)%2===0?'app':'me');
  }
  for(let b=0;b<n;b++)if(turns[b]==='app'&&(b===0||turns[b-1]!=='app')){let len=0;while(b+len<n&&turns[b+len]==='app')len++;
    if(len===4){calls[b]=makeCall(lv,2);calls[b+2]=makeCall(lv,2)}else calls[b]=makeCall(lv,len)}
  return {lv,n,turns,calls,frames:[],bars:{},ri};
}
let JR=null,NOISEBUF=null;
function noiseBuf(){if(NOISEBUF)return NOISEBUF;const n=ctx.sampleRate*0.5,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return NOISEBUF=b}
function drum(kind,t,dest,vel=1){
  if(kind==='kick'){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(45,t+0.12);g.gain.setValueAtTime(0.55*vel,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);o.connect(g);g.connect(dest);o.start(t);o.stop(t+0.3);return}
  const s=ctx.createBufferSource();s.buffer=noiseBuf();const f=ctx.createBiquadFilter(),g=ctx.createGain();
  if(kind==='hat'){f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(0.10*vel,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.05)}
  else{f.type='bandpass';f.frequency.value=1800;f.Q.value=0.8;g.gain.setValueAtTime(0.22*vel,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.14)}
  s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+0.2)}
function bass(mc,t,dur,dest){const f=440*Math.pow(2,(mc-69)/12),o=ctx.createOscillator(),fl=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.22,t+0.01);g.gain.exponentialRampToValueAtTime(0.06,t+dur*0.9);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(fl);fl.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+0.02)}
function comp(ms,t,dur,dest){ms.forEach(mc=>{const f=440*Math.pow(2,(mc-69)/12),o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.05,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+0.02)})}
async function jamStart(){
  stopAll();await ensureAudio();const mic=await ensureMic();
  const out=ctx.createGain();out.connect(ctx.destination);
  const bs=60/PR.jam.bpm,t0=ctx.currentTime+0.25;
  for(let i=0;i<4;i++)click(t0+i*bs,i===0,out);
  JR={out,mic,t0,next:t0+4*bs,bar:0,round:null,rounds:[],ri:0,barT:[],timer:null,noise:[],thr:0.008,msg:'',goodRun:0,badRun:0,startedAt:t0,last:null};
  JR.round=roundPlan(PR.jam.level-1,0);JR.rb=0;
  JR.timer=setInterval(jamSched,40);jamSched();wake(true);renderJam();requestAnimationFrame(jamTick);
}
function jamStop(){const r=JR;if(!r)return;JR=null;clearInterval(r.timer);try{r.out.gain.setTargetAtTime(0,ctx.currentTime,0.02);setTimeout(()=>r.out.disconnect(),300)}catch(e){}
  const sec=Math.max(0,ctx.currentTime-r.startedAt);if(sec>10)logTime(sec);
  if(r.rounds.length){const g=r.rounds.filter(x=>x.good).length;DAY().jam.push({t:Date.now(),min:Math.round(sec/60*10)/10,level:PR.jam.level,bpm:PR.jam.bpm,rounds:r.rounds.length,good:g,maxLv:Math.max(...r.rounds.map(x=>x.lv+1))});PR.jam.rounds+=r.rounds.length;save()}
  if($('#play').classList.contains('hide'))wake(false);renderJam()}
function jamSched(){const r=JR;if(!r)return;
  while(r.next<ctx.currentTime+0.3){
    if(r.rb>=r.round.n){ // 한 판 끝 → 평가·난이도 조절 → 다음 판
      evalRound(r.round);r.rounds.push(r.round);adapt();r.ri++;r.round=roundPlan(PR.jam.level-1,r.ri);r.rb=0;if(r.msg)renderJam();else renderJamResults();
    }
    const bs=60/PR.jam.bpm,T=r.next,rd=r.round,lv=rd.lv,b=r.rb,K=PR.jam.key;
    r.barT.push({T,bs,round:rd,b});if(r.barT.length>40)r.barT.shift();
    const swing=PR.jam.feel==='swing',off=swing?bs*2/3:bs/2;
    const rootC=34+K+chordOf(lv,b); // 콘서트 근음(베이스 옥타브) = 쓰인 음 −2 −24
    const up=[0,4,7,9],dn=[10,9,7,4],pat=(r.bar%2===0)?up:dn;
    for(let q=0;q<4;q++){const t=T+q*bs;
      bass(rootC+pat[q],t,bs*0.9,r.out);
      drum('hat',t,r.out,q%2?0.9:0.7);drum('hat',t+off,r.out,0.5);
      if(q===0||q===2)drum('kick',t,r.out,q===0?1:0.7);
      if(q===1||q===3){drum('snare',t,r.out,0.8);comp([rootC+24+4,rootC+24+10,rootC+24+14],t,bs*0.5,r.out)}
      if(PR.jam.click)click(t,q===0,r.out);
    }
    if(swing&&r.bar%2===1)comp([rootC+24+4,rootC+24+10,rootC+24+14],T+3*bs+off,bs*0.4,r.out);
    const call=rd.calls[b];
    if(call){const sp=swing?null:bs/2;call.forEach(n=>{const t=T+n.bar*4*bs+(swing?Math.floor(n.s/2)*bs+(n.s%2?off:0):n.s*sp);tone(n.m,2,t,n.d*bs/2*0.9,0.3,[r.out])})}
    r.next+=4*bs;r.bar++;r.rb++;
  }
}
function evalRound(rd){
  const meBars=[];rd.turns.forEach((t,b)=>{if(t==='me')meBars.push(b)});
  let played=0,inSet=0,voiced=0;
  for(const b of meBars){const fr=rd.bars[b]||[];const v=fr.filter(x=>x!=null);if(fr.length&&v.length/fr.length>0.12)played++;
    const al=allowed(rd.lv,b).map(m=>((m%12)+12)%12);voiced+=v.length;inSet+=v.filter(m=>al.includes(((m%12)+12)%12)).length}
  rd.activity=meBars.length?played/meBars.length:0;rd.inSet=voiced?inSet/voiced:0;
  const T=LV[rd.lv].type;
  if(T==='echo'){ // 따라 부른 음 순서 비교(옥타브 무시)
    let sc=0,k=0;for(const b in rd.calls){const call=rd.calls[b].map(n=>n.m%12);const mb=+b+2;const seq=notesOf([...(rd.bars[mb]||[]),...(rd.bars[mb+1]||[])]).map(m=>m%12);sc+=lcs(call,seq)/call.length;k++}
    rd.echo=k?sc/k:0;rd.auto=JR&&JR.mic?(rd.echo>=0.6):null;
  }else rd.auto=JR&&JR.mic?(rd.activity>=0.5&&rd.inSet>=0.7):null;
  rd.good=rd.auto!=null?rd.auto:true;rd.manual=null;
}
function notesOf(fr){const out=[];let cur=null,n=0,gap=0;for(const m of fr){if(m==null){gap++;if(gap>=2){cur=null;n=0}continue}gap=0;if(m===cur){n++;if(n===3)out.push(m)}else{cur=m;n=1}}return out}
function lcs(a,b){const d=Array(b.length+1).fill(0);for(let i=1;i<=a.length;i++){let prev=0;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=a[i-1]===b[j-1]?prev+1:Math.max(d[j],d[j-1]);prev=t}}return d[b.length]}
function adapt(){const r=JR,j=PR.jam;const rd=r.rounds[r.rounds.length-1];
  if(rd.good){r.goodRun++;r.badRun=0}else{r.badRun++;r.goodRun=0}
  r.msg='';if(!j.auto)return;
  if(r.goodRun>=3){r.goodRun=0;if(j.bpm<90){j.bpm+=6;r.msg=`자연스러운 판 3번 → 템포 ${j.bpm}`}else if(j.level<LV.length){j.level++;j.bpm=Math.max(60,j.bpm-18);j.max=Math.max(j.max,j.level);r.msg=`다음 단계: ${j.level}. ${LV[j.level-1].name} (템포 ${j.bpm})`}}
  else if(r.badRun>=2){r.badRun=0;if(j.bpm>60){j.bpm=Math.max(54,j.bpm-6);r.msg=`끊긴 판 2번 → 템포 ${j.bpm}로 천천히`}else if(j.level>1){j.level--;r.msg=`한 단계 쉬운 걸로: ${j.level}. ${LV[j.level-1].name}`}}
  save();
}
function jamTick(){const r=JR;if(!r)return;const now=ctx.currentTime;
  if(now<r.next-0.3&&r.barT.length===0){const p=pitch(9);if(p)r.noise.push(p.rms);r.thr=noiseThr(r.noise)}
  const p=r.mic?pitch(r.thr):null;
  const te=now-S.calib;let cur=null,cv=null;
  for(const x of r.barT){if(te>=x.T&&te<x.T+4*x.bs)cur=x;if(now>=x.T&&now<x.T+4*x.bs)cv=x}
  if(cur&&p&&cur.round.turns[cur.b]==='me'){(cur.round.bars[cur.b]=cur.round.bars[cur.b]||[]).push(p.m)}
  if(now<r.t0+4*(60/PR.jam.bpm)){paintJamLive(null,p,Math.ceil((r.t0+4*60/PR.jam.bpm-now)/(60/PR.jam.bpm)))}
  else paintJamLive(cv,p,0,cv?Math.floor((now-cv.T)/cv.bs):0);
  requestAnimationFrame(jamTick)}
function paintJamLive(x,p,cin,beat){
  const tn=$('#jTurn');if(!tn)return;
  if(cin||!x){tn.className='turn both';tn.textContent=cin?`${cin}`:'준비';return}
  const rd=x.round,lv=rd.lv,t=rd.turns[x.b],T=LV[lv].type;
  tn.className='turn '+(T==='free'?'me':t);
  tn.textContent=t==='app'?(T==='echo'?'듣기 · 다음에 똑같이':T==='qa'?'앱이 질문해요':'앱 차례'):T==='free'?'불어요 · 반주는 안 멈춰요':T==='echo'?'따라 불기':T==='qa'?'대답하기':'내 차례';
  const ch=chordOf(lv,x.b),K=PR.jam.key;
  $('#jBar').textContent=`${x.b+1}/${rd.n}마디 · 코드 ${PCN[(60+K+ch)%12]}7 · ${lv+1}. ${LV[lv].name} · 템포 ${Math.round(60/x.bs)}`;
  const al=allowed(lv,x.b);const live=p&&p.m!=null?p.m:null;
  $('#jNotes').innerHTML=al.map(m=>`<span class="${live!=null&&live%12===m%12?'hit':''}">${nm(m).replace('높은 ','')}<small>${fg(m)}</small></span>`).join('');
  $('#jLive').textContent=live!=null?`지금 ${nm(live)}`:'';
  $('#jBeats').querySelectorAll('i').forEach((el,i)=>{el.classList.toggle('on',i===beat);el.classList.toggle('acc',i===0)});
  if(JR&&JR.msg)$('#jMsg').textContent=JR.msg;
}
function renderJamResults(){const el=$('#jRes');if(!el||!JR)return;
  const rs=JR.rounds.slice(-6).reverse();
  el.innerHTML=rs.length?rs.map((rd,i)=>{const T=LV[rd.lv].type;const k=JR.rounds.indexOf(rd);
    const detail=rd.auto==null?'마이크 없음':T==='echo'?`따라 맞힌 음 ${Math.round(rd.echo*100)}%`:`분 마디 ${Math.round(rd.activity*100)}% · 고른 음 안 ${Math.round(rd.inSet*100)}%`;
    return `<div class="res">${rd.ri+1}판 · ${rd.lv+1}. ${LV[rd.lv].name} · <span class="${rd.good?'good':'bad'}">${rd.good?'자연스러움':'끊김'}</span> <span class="mute">${detail}</span>${i===0?` <button class="chip" data-flip="${k}">${rd.good?'아니, 끊겼어':'아니, 괜찮았어'}</button>`:''}</div>`}).join(''):'<p class="mute">한 판(8마디, 블루스는 12마디)이 끝나면 여기 결과가 나와요.</p>';
}
function renderJam(){
  const el=$('#paneJam');if(!el||el.classList.contains('hide'))return;const j=PR.jam,run=!!JR,L=LV[j.level-1],K=j.key;
  el.innerHTML=`
  <div class="stage2">
    <div class="turn both" id="jTurn">${run?'준비':`${j.level}. ${L.name}`}</div>
    <div class="sub" id="jBar">${run?'':esc(L.how)}</div>
    <div class="beats" id="jBeats"><i></i><i></i><i></i><i></i></div>
    <div class="chipsN" id="jNotes">${run?'':(L.form==='blues'&&L.type==='free'?[...L.notes.map(n=>60+K+n)]:L.notes.map(n=>60+K+n)).map(m=>`<span>${nm(m).replace('높은 ','')}<small>${fg(m)}</small></span>`).join('')}</div>
    <div class="sub" id="jLive" style="font-weight:600;color:var(--ink)"></div>
    <div class="sub" id="jMsg" style="color:var(--acc);font-weight:600">${run&&JR.msg?esc(JR.msg):''}</div>
    <div class="row" style="margin-top:8px">
      <div class="stepper"><button data-j="bpm-">−</button><b>${j.bpm}</b><button data-j="bpm+">+</button></div>
      <button class="pri" data-j="${run?'stop':'go'}" style="flex:1;padding:13px;font-size:16px;border-radius:14px${run?';background:#1d1d1b;border-color:#1d1d1b':''}">${run?'■ 멈춤':'▶ 반주 시작'}</button>
    </div>
    <div class="opts">
      <button class="chip ${j.auto?'on':''}" data-j="auto">자동 난이도 ${j.auto?'켬':'끔'}</button>
      <button class="chip ${j.click?'on':''}" data-j="click">메트로놈 ${j.click?'켬':'끔'}</button>
      <button class="chip ${j.feel==='swing'?'on':''}" data-j="feel">${j.feel==='swing'?'스윙':'스트레이트'}</button>
      <button class="chip" data-j="key">${K===0?'트럼펫 도 (Bb 블루스)':'트럼펫 레 (피아노 도 = 서영이 흰건반)'}</button>
    </div>
    <div class="hint">${j.auto?'자연스러운 판 3번이면 템포 +6, 90이 넘으면 다음 단계. 끊긴 판 2번이면 천천히 → 쉬운 단계. 반주는 멈추지 않아요.':'단계와 템포를 직접 골라요.'}</div>
  </div>
  <div class="card"><h2>이번 연습</h2><div id="jRes"></div></div>
  <div class="card"><h2>단계 <span class="mute" style="font-weight:400">지금 ${j.level} · 최고 ${j.max}</span></h2>
    ${LV.map((l,i)=>`<div class="lvl ${i+1===j.level?'on':''} ${i+1<j.max&&i+1!==j.level?'done':''}"><span class="n">${i+1}</span><div class="t"><b>${l.name}</b><span class="mute">${esc(l.how)}</span></div><button class="chip" data-lv="${i+1}">${i+1===j.level?'지금':'이걸로'}</button></div>`).join('')}
  </div>
  <p class="mute">이어폰을 끼면 반주 소리를 내 소리로 잘못 듣는 일이 줄어요. 판정이 틀리면 결과 옆 버튼으로 고쳐 주세요.</p>`;
  if(run)renderJamResults();else{const e=$('#jRes');const last=DAY().jam.slice(-1)[0];e.innerHTML=last?`<p class="mute">오늘 마지막: ${last.rounds}판 중 자연스러움 ${last.good}판 · ${last.level}단계 · 템포 ${last.bpm}</p>`:'<p class="mute">▶ 반주 시작을 누르면 4박 세고 시작해요.</p>'}
}
document.addEventListener('click',e=>{const el=e.target.closest('#paneJam [data-j],#paneJam [data-lv],#paneJam [data-flip]');if(!el)return;const j=PR.jam,k=el.dataset.j;
  if(el.dataset.lv){const prev=j.level;j.level=+el.dataset.lv;j.max=Math.max(j.max,j.level);if(JR){JR.msg=`다음 판부터 ${j.level}. ${LV[j.level-1].name}`;JR.goodRun=JR.badRun=0}save();renderJam();toast(`${j.level}단계로 바꿨어요`,()=>{j.level=prev;save();renderJam()});return}
  if(el.dataset.flip){const rd=JR&&JR.rounds[+el.dataset.flip];if(rd){rd.good=!rd.good;rd.manual=rd.good;if(rd.good){JR.goodRun++;JR.badRun=0}else{JR.badRun++;JR.goodRun=Math.max(0,JR.goodRun-1)}renderJamResults()}return}
  if(k==='go'){jamStart();return}if(k==='stop'){jamStop();return}
  if(k==='bpm-')j.bpm=Math.max(40,j.bpm-6);else if(k==='bpm+')j.bpm=Math.min(180,j.bpm+6);
  else if(k==='auto')j.auto=!j.auto;else if(k==='click')j.click=!j.click;else if(k==='feel')j.feel=j.feel==='swing'?'straight':'swing';else if(k==='key')j.key=j.key?0:2;
  save();if(JR&&(k==='bpm-'||k==='bpm+')){JR.msg=`템포 ${j.bpm}`;}renderJam()});

/* ---------- 기록 · 진도 ---------- */
let LOGD=today();
function dayDone(d){const x=PR.log[d]||{};const play=x.play||[];return {warm:(x.warm||[]).length>0,book:play.some(p=>!p.song),song:play.some(p=>p.song),jam:(x.jam||[]).length>0,note:!!(x.note||'').trim(),min:Math.round(((S.days[d]||{}).sec||0)/60)}}
function fmtD(d){const dt=new Date(d+'T12:00:00');return `${dt.getMonth()+1}/${dt.getDate()} (${'일월화수목금토'[dt.getDay()]})`}
function shiftD(d,n){const dt=new Date(d+'T12:00:00');dt.setDate(dt.getDate()+n);return today(dt)}
function daySummary(d){const x=PR.log[d]||{};const out=[];
  (x.warm||[]).forEach(w=>out.push(w.kind==='lt'?`롱톤 (템포 ${w.bpm}): ${ltLine(w)}`:`립 슬러 ${w.pat==='all'?'7개 운지':LS_PATS[w.pat].map(m=>PCN[((m%12)+12)%12]).join('-')} ${w.beats===1?'1박':'2박'}: ${lsLine(w)}`));
  const pl={};(x.play||[]).forEach(p=>{const k=p.title;(pl[k]=pl[k]||{n:0,best:0,bpm:0,song:p.song,test:null}).n++;pl[k].best=Math.max(pl[k].best,p.acc);pl[k].bpm=Math.max(pl[k].bpm,p.bpm);if(p.test)pl[k].test=p.acc});
  for(const k in pl){const p=pl[k];out.push(`${p.song?'곡':'교재'} ${esc(k)}: ${p.n}번, 최고 ${p.best}% (템포 ${p.bpm}까지)${p.test!=null?` · 테스트 ${p.test}%`:''}`)}
  (x.jam||[]).forEach(j=>out.push(`잼 ${j.min}분: ${j.rounds}판 중 자연스러움 ${j.good} · ${j.level}단계 템포 ${j.bpm}`));
  return out}
function renderLog(){
  const el=$('#paneLog');if(!el||el.classList.contains('hide'))return;
  const d=LOGD,x=PR.log[d]||{},dd=dayDone(d),isT=d===today();
  const sum=daySummary(d);
  // 8주 달력
  const end=new Date();const start=new Date();start.setDate(end.getDate()-55-((end.getDay()+6)%7)+0);
  const st=new Date(end);st.setDate(end.getDate()-((end.getDay()+6)%7)-49);
  let cal='';for(let i=0;i<56;i++){const dt=new Date(st);dt.setDate(st.getDate()+i);const k=today(dt);const m=Math.round(((S.days[k]||{}).sec||0)/60);const fut=dt>end;
    cal+=`<span class="${fut?'':m>=20?'l3':m>=8?'l2':m>0||(PR.log[k]&&(PR.log[k].note||'').trim())?'l1':''} ${k===today()?'today':''}" title="${k} ${m}분" data-d="${fut?'':k}">${dt.getDate()}</span>`}
  // 워밍업 추이
  const ws=[];Object.keys(PR.log).sort().forEach(k=>(PR.log[k].warm||[]).forEach(w=>ws.push(Object.assign({d:k},w))));
  const lts=ws.filter(w=>w.kind==='lt').slice(-6),lss=ws.filter(w=>w.kind==='ls').slice(-6);
  // 교재·곡 진도
  const ids=S.order.filter(id=>id!=='builtin:scale');
  const lessons={};ids.forEach(id=>{const s=S.songs[id];const song=isSongPiece(id);const key=song?'곡':'L'+s.lesson;(lessons[key]=lessons[key]||{song,ls:s.lesson,items:[]}).items.push(s)});
  const lkeys=Object.keys(lessons).sort((a,b)=>(lessons[a].song-lessons[b].song)||((lessons[a].ls||0)-(lessons[b].ls||0)));
  const bestT=s=>(s.tests||[]).length?Math.max(...s.tests.map(t=>t.acc)):null;
  const prog=lkeys.map(k=>{const L=lessons[k];const n=L.items.length,done=L.items.filter(s=>(bestT(s)||0)>=90||s.best).length,tried=L.items.filter(s=>s.last).length;
    return `<div class="prow"><div class="t"><b>${L.song?'곡 연습':'Lesson '+L.ls}</b> <span class="mute">${n}곡 · 해 봄 ${tried} · 90%↑ ${done}</span><div class="mute">${L.items.map(s=>`${esc(short(s.title).replace(/^Lesson \d+ · /,''))} ${bestT(s)!=null?bestT(s)+'%':s.last?'연습함':'—'}`).join(' · ')}</div></div><div class="bar"><i style="width:${n?Math.round(done/n*100):0}%"></i></div></div>`}).join('');
  const j=PR.jam;
  el.innerHTML=`
  <div class="card"><h2>오늘 순서</h2><div class="checks">${[['warm','워밍업'],['book','교재'],['song','곡'],['jam','잼'],['note','일기']].map(([k,l])=>`<span class="${dayDone(today())[k]?'ok':''}">${dayDone(today())[k]?'✓ ':''}${l}</span>`).join('')}</div>
    <div class="hint" style="margin-top:6px">오늘 ${dayDone(today()).min}분 · 연속 ${streak()}일</div></div>
  <div class="card"><div class="row"><button data-lg="prev">‹</button><h2 style="margin:0;flex:1;text-align:center">${fmtD(d)}${isT?' · 오늘':''}</h2><button data-lg="next" ${isT?'disabled':''}>›</button></div>
    <div class="row" style="margin-top:8px"><span class="mute">입술 상태</span>${[1,2,3,4,5].map(n=>`<button class="chip ${x.lip===n?'on':''}" data-lip="${n}">${['','지침','뻐근','보통','좋음','최고'][n]}</button>`).join('')}</div>
    <textarea class="diary" id="diary" placeholder="오늘 연습 일기\n잘 된 것 / 막힌 것 / 다음에 해 볼 것\n(선생님이 한 말, 느낀 것 아무거나)">${esc(x.note||'')}</textarea>
    <div class="mute" id="dSaved" style="text-align:right;min-height:18px"></div>
    <div style="margin-top:4px"><b style="font-size:14px">이날 한 것</b> <span class="mute">${dd.min}분</span>${sum.length?sum.map(s=>`<div class="res">${s}</div>`).join(''):'<p class="mute">아직 기록이 없어요.</p>'}</div>
  </div>
  <div class="card"><h2>진도</h2>
    <div class="mute">최근 8주 (진할수록 오래 연습, 날짜를 누르면 그날 일기)</div>
    <div class="cal">${[...'월화수목금토일'].map(x=>`<b>${x}</b>`).join('')}${cal}</div>
    <div class="prow"><div class="t"><b>립 슬러</b> <span class="mute">돌아온 음 초록</span><div class="mute">${lss.length?lss.map(w=>`${w.d.slice(5)} ${w.back}/${w.n}`).join(' → '):'아직 없음'}</div></div></div>
    <div class="prow"><div class="t"><b>롱톤</b> <span class="mute">초록에 머문 비율</span><div class="mute">${lts.length?lts.map(w=>`${w.d.slice(5)} ${w.green}%`).join(' → '):'아직 없음'}</div></div></div>
    <div class="prow"><div class="t"><b>잼</b> <span class="mute">지금 ${j.level}. ${LV[j.level-1].name} · 템포 ${j.bpm} · 최고 ${j.max}단계 · 지금까지 ${j.rounds}판</span></div><div class="bar"><i style="width:${Math.round(j.max/LV.length*100)}%"></i></div></div>
    ${prog||'<p class="mute">교재·곡을 연습하면 여기 쌓여요.</p>'}
  </div>`;
}
let DT=null;
document.addEventListener('input',e=>{if(e.target.id!=='diary')return;const d=LOGD;clearTimeout(DT);$('#dSaved').textContent='…';DT=setTimeout(()=>{DAY(d).note=e.target.value;save();const s=$('#dSaved');if(s)s.textContent='저장됨'},400)});
document.addEventListener('click',e=>{const el=e.target.closest('#paneLog [data-lg],#paneLog [data-lip],#paneLog [data-d]');if(!el)return;
  if(el.dataset.lg){LOGD=shiftD(LOGD,el.dataset.lg==='prev'?-1:1);if(LOGD>today())LOGD=today()}
  else if(el.dataset.lip){const x=DAY(LOGD),n=+el.dataset.lip;x.lip=x.lip===n?null:n;save()}
  else if(el.dataset.d){LOGD=el.dataset.d}
  renderLog();if(el.dataset.d)$('#diary')?.scrollIntoView({behavior:'smooth',block:'center'})});

/* ---------- 연습 기록 잇기 (교재·곡 채점이 끝날 때마다) ---------- */
const _record=window.record;
window.record=function(r,res){_record(r,res);try{const id=Object.keys(S.songs).find(k=>S.songs[k]===r.sg.meta)||S.cur;
  DAY().play.push({t:Date.now(),id,title:short(r.sg.title),song:isSongPiece(id),from:r.from,to:r.to,bpm:r.bpm,acc:Math.round(res.acc*100),test:r.label==='테스트'});
  if(DAY().play.length>200)DAY().play.shift();save()}catch(e){console.error(e)}};

/* ---------- 탭 연결 ---------- */
const home=$('#home');
home.querySelectorAll(':scope > .card').forEach(c=>c.classList.add('bookcard'));
const tabs=$('#homeTabs');
const mk=(id)=>{const d=document.createElement('div');d.id=id;d.className='pane hide';home.appendChild(d);return d};
mk('paneWarm');mk('paneJam');mk('paneLog');
const EXT={warm:'#paneWarm',jam:'#paneJam',log:'#paneLog'};
const _renderHome=window.renderHome;
window.renderHome=function(){
  _renderHome();
  const t=S.tab||'book',ext=!!EXT[t];
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  home.querySelectorAll('.bookcard').forEach(c=>c.classList.toggle('hide',ext));
  for(const k in EXT)$(EXT[k]).classList.toggle('hide',k!==t);
  if(t!=='warm'&&WR)warmStop();if(t!=='jam'&&JR)jamStop();
  if(t==='warm')renderWarm();else if(t==='jam')renderJam();else if(t==='log')renderLog();
};
// 헤더 메트로놈 버튼
$('#metBtn').onclick=()=>{if($('#metSheet'))metSheet(false);else metSheet(true)};
// 악보 연습 화면 아래 바의 메트로놈 칩 = 설정의 '메트로놈'과 같은 값
const _renderOpts=window.renderOpts;
window.renderOpts=function(){_renderOpts();const c=$('#oClick2');if(c){c.classList.toggle('on',!!S.opts.click);c.textContent=S.opts.click?'메트로놈 켬':'메트로놈 끔'}};
const c2=$('#oClick2');if(c2)c2.onclick=()=>{S.opts.click=!S.opts.click;save();window.renderOpts()};
// 곡을 열면 워밍업·잼은 멈춤
const _showPage=window.showPage;
window.showPage=function(p,c){if(p==='play'){if(WR)warmStop(false);if(JR)jamStop()}_showPage(p,c)};
const hdr=document.querySelector('header');const setH=()=>document.documentElement.style.setProperty('--hdrH',hdr.offsetHeight+'px');setH();addEventListener('resize',setH);
paintMet();
window.__pr={PR,LV,warmStart,warmStop,jamStart,jamStop,metStart,metStop,get WR(){return WR},get JR(){return JR},roundPlan,evalRound,notesOf,lcs,renderLog};
if(EXT[S.tab])window.renderHome();
})();

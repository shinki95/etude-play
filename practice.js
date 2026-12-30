/* 2026-12-07 워밍업 · 잼 연습 · 기록 탭 + 어디서나 메트로놈
   index.html 의 전역(S, save, $, today, ctx, ensureAudio, ensureMic, micAn, tone, click, detect, FING, RUN, wake, logTime, renderHome, isSongPiece)을 씀.
   데이터는 전부 S.pr 한 키(메트로놈·워밍업·잼 설정, 날짜별 기록). */
'use strict';
(function(){
// sync.js 가 S.pr 을 통째로 바꿀 수 있어서 PR 은 늘 지금의 S.pr 을 가리키게(Proxy)
const PR_DEF={met:{bpm:60,beats:4,sub:1},warm:{bpm:60,ltNotes:[67,64,60,62,61],ltLen:8,ltListen:true,lsPat:'0',lsReps:10,lsBeats:2,lsDown:false,click:true},jam:{mode:'level',level:1,bpm:66,key:0,feel:'straight',auto:true,click:false,max:1,rounds:0,ear:{n:3,kind:'echo',backing:true,peek:false,hist:[]},trade:{len:4,form:'vamp'},duo:{form:'blues',turn:'both',sax:'alto',first:'tp',phr:'seq',vp:{},guide:false,shuf:false}}};
const NORMED=new WeakSet();
function prNorm(){const p=S.pr=S.pr&&typeof S.pr==='object'?S.pr:{};if(!p.log||typeof p.log!=='object')p.log={};
  for(const k in PR_DEF){p[k]=Object.assign(JSON.parse(JSON.stringify(PR_DEF[k])),p[k]||{})}
  for(const s of ['ear','trade','duo'])p.jam[s]=Object.assign(JSON.parse(JSON.stringify(PR_DEF.jam[s])),p.jam[s]||{});
  delete p._ok;NORMED.add(p);return p}
prNorm();
// sync.js 가 S.pr 을 새 객체로 바꾸면(옛 기기 데이터라 새 설정 키가 없을 수 있음) 처음 읽을 때 다시 채움
const curPR=()=>(S.pr&&NORMED.has(S.pr))?S.pr:prNorm();
const PR=new Proxy({},{get:(_,k)=>curPR()[k],set:(_,k,v)=>{curPR()[k]=v;return true}});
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
  stopAll();await ensureAudio();const mic=await ensureMic(true);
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

/* ---------- 잼 연습 (모드 3개: 단계 연습 · 듣고 따라하기 · 주고받기) ---------- */
const PENTA=[0,2,4,7,9];
const LV=[
  {name:'한 음',notes:[0],type:'free',form:'vamp',simple:true,how:'이 음 하나만. 리듬만 바꿔 가며 반주 위에 얹어요. 쉬는 것도 연주예요.'},
  {name:'두 음',notes:[0,2],type:'free',form:'vamp',simple:true,how:'두 음만 써요. 같은 리듬을 두 번 하고 세 번째에 살짝 바꿔 보세요.'},
  {name:'세 음',notes:[0,2,4],type:'free',form:'vamp',simple:true,how:'세 음으로 짧게 말하듯. 2마디 불고 2마디 쉬기를 반복해도 좋아요.'},
  {name:'메아리',notes:[0,2,4],type:'echo',form:'vamp',simple:true,how:'앱이 2마디 부르면, 다음 2마디에 똑같이 따라 불어요. 악보 없이 귀로.'},
  {name:'다섯 음',notes:PENTA,type:'free',form:'vamp',how:'다섯 음 아무거나. 끝은 도로 돌아오면 자연스러워요.'},
  {name:'질문-대답',notes:PENTA,type:'qa',form:'vamp',how:'앱이 2마디 질문 → 내가 2마디 대답. 앱의 마지막 음에서 시작해 보세요.'},
  {name:'블루스 12마디',notes:PENTA,type:'free',form:'blues',how:'코드가 바뀌어요. 도 마디는 다섯 음, 파 마디는 파, 솔 마디는 솔 하나만.'},
  {name:'블루스 주고받기',notes:PENTA,type:'trade',form:'blues',tradeLen:4,how:'앱 4마디 → 나 4마디. 앱이 끝낸 느낌을 이어받아요.'},
];
const EAR_N=[1,2,3,5,6],EAR_POOL={1:[0],2:[0,2],3:[0,2,4],5:PENTA,6:[...PENTA,12]};
const TRADE_L=[4,2,1];
const MODES=[['level','단계 연습'],['ear','듣고 따라하기'],['trade','주고받기'],['duo','합주'],['yt','유튜브 반주']];
/* 합주: 반주만 계속, 마이크·채점 없음. 같은 소리 기준 알토(Eb)는 트럼펫(Bb) 쓰인 음 +7, 테너(Bb)는 같은 음 이름 */
const BLUESSC=[0,3,5,7,10];
const SAXN={alto:'알토 색소폰',tenor:'테너 색소폰'},saxOff=()=>PR.jam.duo.sax==='tenor'?0:7;
const DUO_T={both:'같이 불기',t4:'4마디씩 번갈아',t2:'2마디씩 번갈아'};
const who=t=>t==='tp'?'트럼펫':SAXN[PR.jam.duo.sax];
/* 2026-12-16 프레이즈(트럼펫 쓰인 음, 0 = 도(C4), 12 = 높은 도). 마디 = [[음|null(쉼), 박]...] 4박 */
const R=null;
const PHR=[
  {id:'seq',name:'받은 안내 (시퀀스)',how:'같은 세 음 모양을 한 칸씩 옮겨요.',sc:[7,9,12,14],bars:[[[7,1],[9,1],[12,1],[R,1]],[[9,1],[12,1],[14,1],[R,1]],[[12,1],[9,1],[7,1],[R,1]],[[7,4]],[[9,1],[12,1],[14,1],[R,1]],[[12,1],[9,3]]]},
  {id:'down',name:'1. 시퀀스 거꾸로',how:'위에서 한 칸씩 내려와 솔에서 쉬어요.',sc:[7,9,12,14],bars:[[[14,1],[12,1],[9,1],[R,1]],[[12,1],[9,1],[7,1],[R,1]],[[9,1],[7,1],[R,2]],[[7,4]]]},
  {id:'aab',name:'2. 같은 시작, 끝만 바꾸기',how:'두 번 똑같이, 세 번째에 살짝 바꿔요. 블루스 가사 구조.',sc:[7,9,12,14],bars:[[[7,1],[9,1],[12,1],[R,1]],[[7,1],[9,1],[12,1],[R,1]],[[7,1],[9,1],[14,1],[12,1]],[[12,4]]]},
  {id:'qa',name:'3. 질문-대답',how:'앞 2마디는 높은 레에서 멈추고(질문), 뒤 2마디는 도로 돌아와요(대답).',sc:[7,9,12,14],bars:[[[7,1],[9,1],[12,1],[14,1]],[[14,3],[R,1]],[[14,1],[12,1],[9,1],[7,1]],[[12,4]]]},
  {id:'rhy',name:'4. 리듬 고정, 음만 바꾸기',how:'한 음을 세 번 짧게 "투투투". 혀치기·박자 연습.',sc:[7,9,12,14],bars:[[[12,1],[12,1],[12,1],[R,1]],[[9,1],[9,1],[9,1],[R,1]],[[7,1],[7,1],[7,1],[R,1]],[[12,4]]]},
  {id:'riff',name:'5. 블루스 리프',how:'이 2마디를 계속 반복. 코드가 바뀌어도 그대로.',sc:[0,3,5,7],bars:[[[0,1],[3,1],[5,1],[3,1]],[[0,2],[R,2]]]},
  {id:'long',name:'6. 긴 음 (받쳐 주기)',how:'상대가 움직일 때 길게 받쳐 줘요. 소리 길게 내기 연습도 돼요.',sc:[7,9,12,14],bars:[[[12,4]],[[9,4]],[[7,4]],[[12,4]]]},
];
const phrNow=()=>PHR.find(p=>p.id===PR.jam.duo.phr)||PHR[0];
function nb(sc,n,dir){const i=sc.indexOf(n);if(i<0)return n+dir*2;const j=i+dir;return j>=0&&j<sc.length?sc[j]:sc[i-dir]}
function splitBeats(k,total){if(k===1)return [total];if(k===2)return total===3?[1,2]:[total/2,total/2];if(k===3)return total===3?[1,1,1]:[total-2,1,1];return total===3?[.5,.5,1,1]:[1.5,.5,1,1]}
function vars(bar,sc){const ns=bar.filter(e=>e[0]!=null).map(e=>e[0]),out=[],k=ns.length;
  if(k===1){const n=ns[0],up=nb(sc,n,1),dn=nb(sc,n,-1);
    out.push({l:'위 음에서 꾸며 내려오기',ev:[[up,.5],[n,3.5]]},{l:'두 번 끊어 불기',ev:[[n,1.5],[R,.5],[n,2]]},{l:'아래 음 갔다 오기',ev:[[n,2],[dn,1],[n,1]]},{l:'짧게 끊고 쉬기',ev:[[n,1],[R,3]]})}
  else if(k>1){
    const lb=splitBeats(k,4);out.push({l:'첫 음 길게',ev:ns.map((n,i)=>[n,k===2?2:lb[i]])});
    out.push({l:'쉬고 들어가기',ev:[[R,1],...ns.map((n,i)=>[n,splitBeats(k,3)[i]])]});
    out.push({l:'반 박씩 빠르게',ev:[...ns.slice(0,-1).map(n=>[n,.5]),[ns[k-1],4-.5*(k-1)]]});
    let ri=k-1;out.push({l:'거꾸로',ev:bar.map(e=>e[0]==null?e:[ns[ri--],e[1]])});
    const last=ns[k-1],prev=ns[k-2],i0=sc.indexOf(last),cand=[i0+1,i0-1,i0+2,i0-2].filter(j=>j>=0&&j<sc.length).map(j=>sc[j]).filter(m=>m!==prev&&m!==last);const alt=cand.length?cand[0]:nb(sc,last,1);let seen=0;out.push({l:'끝 음 바꾸기',ev:bar.map(e=>e[0]==null?e:(++seen===k?[alt,e[1]]:e))});
  }
  const key=JSON.stringify(bar),uniq=[];for(const v of out){const s=JSON.stringify(v.ev);if(s!==key&&!uniq.some(u=>JSON.stringify(u.ev)===s))uniq.push(v)}return uniq}
function phrPick(P){const vp=PR.jam.duo.vp||(PR.jam.duo.vp={});const a=vp[P.id]||[];return P.bars.map((_,i)=>a[i]==null?-1:a[i])}
function phrBar(P,i){const bar=P.bars[i],pk=phrPick(P)[i];if(pk<0)return bar;const v=vars(bar,P.sc)[pk];return v?v.ev:bar}
function phrShuffle(P){const vp=PR.jam.duo.vp||(PR.jam.duo.vp={});vp[P.id]=P.bars.map(b=>{const n=vars(b,P.sc).length;return Math.random()<0.35?-1:Math.floor(Math.random()*n)})}
const pnm=m=>nm(m).replace('높은 ','').replace('낮은 ','');
function blocks(ev,big){const K=PR.jam.key;return `<div class="pb${big?' big':''}">${ev.map(([o,d])=>o==null?`<span class="r" style="flex:${d}">쉼</span>`:`<span class="${60+K+o>=72?'hi':''}" style="flex:${d}">${pnm(60+K+o)}<small>${fg(60+K+o)}</small></span>`).join('')}</div>`}
function saxLine(ev){const K=PR.jam.key,so=saxOff();return ev.filter(e=>e[0]!=null).map(e=>pnm(60+K+e[0]+so)).join(' ')}
function phrIdx(x){const d=PR.jam.duo,L=x.round.cfg.tradeLen,P=phrNow();return (L?x.b%L:x.g)%P.bars.length}
function previewBar(ev){if(JR)return;ensureAudio().then(()=>{const bs=60/PR.jam.bpm,out=ctx.createGain();out.connect(ctx.destination);let t=ctx.currentTime+0.1;
  for(let q=0;q<4;q++)softClick(t+q*bs,out);for(const [o,d] of ev){if(o!=null)tone(60+PR.jam.key+o,2,t,d*bs*0.9,0.28,[out]);t+=d*bs}setTimeout(()=>out.disconnect(),(4*bs+1)*1000)})}
function renderPhr(){const d=PR.jam.duo,P=phrNow(),pk=phrPick(P);
  return `<div class="card" id="phrCard"><h2>프레이즈 · 마디별 변형</h2>
  <div class="opts">${PHR.map(p=>`<button class="chip ${p.id===P.id?'on':''}" data-ph="${p.id}">${esc(p.name)}</button>`).join('')}</div>
  <div class="hint">${esc(P.how)} 트럼펫 기준, 점 찍힌 음 = 높은 음, 작은 숫자 = 운지. 변형을 누르면 그 마디가 그걸로 바뀌고 한 번 들려줘요.</div>
  <div class="opts"><button class="chip" data-pshuf="1">섞기</button><button class="chip" data-preset="1">기본으로</button>
    <button class="chip ${d.shuf?'on':''}" data-pauto="1">판마다 섞기 ${d.shuf?'켬':'끔'}</button><button class="chip ${d.guide?'on':''}" data-pguide="1">앱이 같이 불기 ${d.guide?'켬':'끔'}</button></div>
  ${P.bars.map((bar,i)=>{const vs=vars(bar,P.sc);return `<div class="pbar"><div class="ph"><b>${i+1}마디</b> <span class="mute">알토: ${esc(saxLine(phrBar(P,i)))}</span></div>
    <button class="pv ${pk[i]<0?'on':''}" data-pv="${i}:-1"><em>기본</em>${blocks(bar)}</button>
    ${vs.map((v,j)=>`<button class="pv ${pk[i]===j?'on':''}" data-pv="${i}:${j}"><em>${esc(v.l)}</em>${blocks(v.ev)}</button>`).join('')}</div>`}).join('')}
  </div>`}
function cfgNow(){const j=PR.jam;
  if(j.mode==='ear'){const e=j.ear,echo=e.kind!=='qa';return {key:'ear',label:`듣고 따라하기 · ${e.n}음 · ${echo?'똑같이':'질문-대답'}`,notes:EAR_POOL[e.n],type:echo?'echo':'qa',form:'vamp',simple:e.n<=3,noBacking:!e.backing,round:4,
    how:echo?'앱이 2마디 부르면, 다음 2마디에 똑같이. 내 차례가 끝나면 앱이 분 음과 내가 분 음을 나란히 보여 줘요.':'앱이 2마디 질문 → 내가 2마디 대답. 앱의 마지막 음에서 시작하면 자연스러워요.'}}
  if(j.mode==='duo'){const d=j.duo,bl=d.form==='blues';return {key:'duo',label:`합주 · ${bl?'블루스 12마디':'한 코드'} · ${DUO_T[d.turn]}`,notes:bl?BLUESSC:PENTA,type:'duo',form:d.form,tradeLen:d.turn==='t4'?4:d.turn==='t2'?2:0,
    how:`반주만 계속 나오고 채점은 안 해요. 블루투스 스피커로 같이 들으면서 ${DUO_T[d.turn]}.`}}
  if(j.mode==='trade'){const t=j.trade;return {key:'trade',label:`주고받기 · ${t.len}마디씩 · ${t.form==='blues'?'블루스':'한 코드'}`,notes:PENTA,type:'trade',form:t.form,tradeLen:t.len,
    how:`앱 ${t.len}마디 → 나 ${t.len}마디. 반주는 안 멈춰요. 내 차례엔 남은 마디를 세 줘요.`}}
  const L=LV[j.level-1];return Object.assign({key:'level',lv:j.level-1,label:`${j.level}. ${L.name}`},L)}
const BLUES=[0,5,0,0,5,5,0,0,7,5,0,7]; // I IV I I | IV IV I I | V IV I V (쓰인 음 기준 근음 거리)
const CELLS=[[[0,2],[2,2],[4,4]],[[0,2],[2,2],[4,2]],[[0,1],[1,1],[2,2],[4,4]],[[0,3],[3,1],[4,4]],[[0,2],[2,1],[3,1],[4,4]],[[1,1],[2,2],[4,2]],[[0,4],[4,2]],[[0,2],[4,4]]];
const ENDS=[[[0,6]],[[0,2],[2,6]],[[0,4]],[[0,1],[1,1],[2,6]],[[0,2],[2,2],[4,4]]];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function chordOf(cfg,bar){return cfg.form==='blues'?BLUES[bar%12]:0}
function allowed(cfg,bar){const K=PR.jam.key,ch=chordOf(cfg,bar);if(cfg.type==='free'&&cfg.form==='blues'&&ch!==0)return [60+K+ch];return cfg.notes.map(n=>60+K+n)}
function makeCall(cfg,bars){
  const K=PR.jam.key,ns=cfg.notes.map(n=>60+K+n),maxN=ns.length<=1?3:cfg.simple?4:7,out=[];
  let cur=rnd(ns.slice(0,Math.min(3,ns.length)));
  for(let b=0;b<bars;b++){const last=b===bars-1;const cell=last?rnd(bars===1?CELLS.slice(0,5):ENDS):rnd(cfg.simple?CELLS.slice(0,5):CELLS);
    for(let i=0;i<cell.length;i++){if(out.length>=maxN&&!last)break;
      if(last&&i===cell.length-1)cur=Math.random()<0.6?ns[0]:rnd(ns);else{const j=ns.indexOf(cur);const step=rnd([-1,1,1,0,-1,2]);cur=ns[Math.max(0,Math.min(ns.length-1,j+step))]}
      out.push({bar:b,s:cell[i][0],d:cell[i][1],m:cur})}}
  return out;
}
function roundPlan(cfg,ri){
  const n=cfg.round||(cfg.form==='blues'?12:8),turns=[],calls={};
  for(let b=0;b<n;b++){
    if(cfg.type==='duo'){const L=cfg.tradeLen;if(!L){turns.push('both');continue}const chunks=Math.ceil(n/L),f=PR.jam.duo.first==='sx'?1:0;turns.push((Math.floor(b/L)+f+(chunks%2?ri:0))%2===0?'tp':'sx')}
    else if(cfg.type==='free')turns.push('me');
    else if(cfg.type==='echo'||cfg.type==='qa')turns.push(b%4<2?'app':'me');
    else{const L=cfg.tradeLen||4,chunks=Math.ceil(n/L);turns.push((Math.floor(b/L)+(chunks%2?ri:0))%2===0?'app':'me')}
  }
  for(let b=0;b<n;b++)if(turns[b]==='app'&&(b===0||turns[b-1]!=='app')){let len=0;while(b+len<n&&turns[b+len]==='app')len++;
    if(len>=4){for(let k=0;k<len;k+=2)calls[b+k]=makeCall(cfg,Math.min(2,len-k))}else calls[b]=makeCall(cfg,len)}
  return {cfg,lv:cfg.lv,n,turns,calls,bars:{},ri};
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
  stopAll();if(PR.jam.mode==='duo'&&micStream)releaseMic(true);await ensureAudio();const mic=PR.jam.mode==='duo'?false:await ensureMic(true);
  const out=ctx.createGain();out.connect(ctx.destination);
  const bs=60/PR.jam.bpm,t0=ctx.currentTime+0.25;
  for(let i=0;i<4;i++)click(t0+i*bs,i===0,out);
  JR={out,mic,t0,next:t0+4*bs,bar:0,round:null,rounds:[],ri:0,barT:[],timer:null,noise:[],thr:0.008,msg:'',goodRun:0,badRun:0,startedAt:t0,mode:PR.jam.mode};
  JR.round=roundPlan(cfgNow(),0);JR.rb=0;
  JR.timer=setInterval(jamSched,40);jamSched();wake(true);renderJam();requestAnimationFrame(jamTick);
}
function jamStop(){const r=JR;if(!r)return;JR=null;clearInterval(r.timer);try{r.out.gain.setTargetAtTime(0,ctx.currentTime,0.02);setTimeout(()=>r.out.disconnect(),300)}catch(e){}
  const sec=Math.max(0,ctx.currentTime-r.startedAt);if(sec>10)logTime(sec);
  if(r.rounds.length){const g=r.rounds.filter(x=>x.good).length,j=PR.jam;
    DAY().jam.push({t:Date.now(),mode:r.mode,label:cfgNow().label,min:Math.round(sec/60*10)/10,level:j.level,bpm:j.bpm,rounds:r.rounds.length,good:g});j.rounds+=r.rounds.length;save()}
  if($('#play').classList.contains('hide'))wake(false);renderJam()}
function jamSched(){const r=JR;if(!r)return;
  while(r.next<ctx.currentTime+0.3){
    if(r.rb>=r.round.n){ // 한 판 끝 → 평가·난이도 조절 → 다음 판
      if(r.round.cfg.type==='duo'&&PR.jam.duo.shuf){phrShuffle(phrNow());save();const pc=$('#phrCard');if(pc)pc.outerHTML=renderPhr()}
      evalRound(r.round);r.rounds.push(r.round);adapt();r.ri++;r.round=roundPlan(cfgNow(),r.ri);r.rb=0;if(r.msg)renderJam();else renderJamResults();
    }
    const bs=60/PR.jam.bpm,T=r.next,rd=r.round,cfg=rd.cfg,b=r.rb;
    r.barT.push({T,bs,round:rd,b,g:r.bar});if(r.barT.length>40)r.barT.shift();
    const swing=PR.jam.feel==='swing',off=swing?bs*2/3:bs/2;
    const rootC=34+PR.jam.key+chordOf(cfg,b); // 콘서트 근음(베이스 옥타브) = 쓰인 음 −2 −24
    const pat=(r.bar%2===0)?[0,4,7,9]:[10,9,7,4];
    for(let q=0;q<4;q++){const t=T+q*bs;
      if(!cfg.noBacking){
        bass(rootC+pat[q],t,bs*0.9,r.out);
        drum('hat',t,r.out,q%2?0.9:0.7);drum('hat',t+off,r.out,0.5);
        if(q===0||q===2)drum('kick',t,r.out,q===0?1:0.7);
        if(q===1||q===3){drum('snare',t,r.out,0.8);comp([rootC+28,rootC+34,rootC+38],t,bs*0.5,r.out)}
      }
      if(PR.jam.click||cfg.noBacking)click(t,q===0,r.out);
    }
    if(!cfg.noBacking&&swing&&r.bar%2===1)comp([rootC+28,rootC+34,rootC+38],T+3*bs+off,bs*0.4,r.out);
    if(cfg.type==='duo'&&PR.jam.duo.guide&&rd.turns[b]!=='sx'){const P=phrNow(),i=phrIdx({round:rd,b,g:r.bar});let t=T;for(const [o,d] of phrBar(P,i)){if(o!=null)tone(60+PR.jam.key+o,2,t,d*bs*0.9,0.22,[r.out]);t+=d*bs}}
    const call=rd.calls[b];
    if(call)call.forEach(n=>{const t=T+n.bar*4*bs+(swing?Math.floor(n.s/2)*bs+(n.s%2?off:0):n.s*bs/2);tone(n.m,2,t,n.d*bs/2*0.9,0.3,[r.out])});
    r.next+=4*bs;r.bar++;r.rb++;
  }
}
function meSpans(rd){const out=[];let s=null;rd.turns.forEach((t,b)=>{if(t==='me'){if(s==null)s=b}else if(s!=null){out.push([s,b-1]);s=null}});if(s!=null)out.push([s,rd.n-1]);return out}
function evalRound(rd){
  if(rd.cfg.type==='duo'){rd.duo=true;rd.auto=null;rd.good=true;return}
  const cfg=rd.cfg,meBars=[];rd.turns.forEach((t,b)=>{if(t==='me')meBars.push(b)});
  let played=0,inSet=0,voiced=0;
  for(const b of meBars){const fr=rd.bars[b]||[];const v=fr.filter(x=>x!=null);if(fr.length&&v.length/fr.length>0.12)played++;
    const al=allowed(cfg,b).map(m=>((m%12)+12)%12);voiced+=v.length;inSet+=v.filter(m=>al.includes(((m%12)+12)%12)).length}
  rd.activity=meBars.length?played/meBars.length:0;rd.inSet=voiced?inSet/voiced:0;
  // 내 차례마다 내가 분 음 순서(옥타브 무시)
  rd.mine=meSpans(rd).map(([a,b])=>{let fr=[];for(let k=a;k<=b;k++)fr=fr.concat(rd.bars[k]||[]);return notesOf(fr)});
  rd.callNotes=Object.keys(rd.calls).sort((a,b)=>a-b).map(k=>rd.calls[k].map(n=>n.m));
  const mic=JR&&JR.mic;
  if(cfg.type==='echo'){let sc=0,k=0;for(const b in rd.calls){const call=rd.calls[b].map(n=>n.m%12);const mb=+b+2;const seq=notesOf([...(rd.bars[mb]||[]),...(rd.bars[mb+1]||[])]).map(m=>m%12);sc+=lcs(call,seq)/call.length;k++}
    rd.echo=k?sc/k:0;rd.auto=mic?(rd.echo>=0.6):null}
  else if(cfg.type==='trade'){const sp=meSpans(rd);let ok=0;for(const [a,b] of sp){let f=0,n=0;for(let k=a;k<=b;k++){const fr=rd.bars[k]||[];n+=fr.length;f+=fr.filter(x=>x!=null).length}if(n&&f/n>0.1)ok++}
    rd.turnsOk=sp.length?ok/sp.length:0;rd.auto=mic?(rd.turnsOk>=0.75&&rd.inSet>=0.6):null}
  else rd.auto=mic?(rd.activity>=0.5&&rd.inSet>=0.7):null;
  const frames=meBars.reduce((s,b)=>s+((rd.bars[b]||[]).length),0);
  if(mic&&frames===0){rd.auto=null;rd.skip=true} // 화면이 꺼졌거나 다른 앱으로 가서 못 들음: 판정·난이도에 안 셈
  rd.good=rd.auto!=null?rd.auto:true;
  if(cfg.key==='ear'&&!rd.skip){const e=PR.jam.ear;e.hist=(e.hist||[]).concat(rd.good?1:0).slice(-20)}
}
function notesOf(fr){const out=[];let cur=null,n=0,gap=0;for(const m of fr){if(m==null){gap++;if(gap>=2){cur=null;n=0}continue}gap=0;if(m===cur){n++;if(n===3)out.push(m)}else{cur=m;n=1}}return out}
function lcs(a,b){const d=Array(b.length+1).fill(0);for(let i=1;i<=a.length;i++){let prev=0;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=a[i-1]===b[j-1]?prev+1:Math.max(d[j],d[j-1]);prev=t}}return d[b.length]}
function adapt(){const r=JR,j=PR.jam;const rd=r.rounds[r.rounds.length-1];
  if(rd.skip||rd.duo||!r.mic){r.msg='';return} // 측정이 없으면 난이도를 안 바꿈
  if(rd.good){r.goodRun++;r.badRun=0}else{r.badRun++;r.goodRun=0}
  r.msg='';if(!j.auto)return;
  const up=rd.cfg.key==='ear'?3:3,down=2;
  if(r.goodRun>=up){r.goodRun=0;
    if(j.mode==='ear'){const i=EAR_N.indexOf(j.ear.n);if(i<EAR_N.length-1){j.ear.n=EAR_N[i+1];r.msg=`잘 따라 해요 → 음 ${j.ear.n}개로`}else if(j.bpm<100){j.bpm+=6;r.msg=`음 6개도 잘 돼요 → 템포 ${j.bpm}`}}
    else if(j.mode==='trade'){if(j.bpm<90){j.bpm+=6;r.msg=`자연스러운 판 3번 → 템포 ${j.bpm}`}else{const i=TRADE_L.indexOf(j.trade.len);if(i<TRADE_L.length-1){j.trade.len=TRADE_L[i+1];j.bpm=Math.max(60,j.bpm-12);r.msg=`이제 ${j.trade.len}마디씩 (템포 ${j.bpm})`}}}
    else{if(j.bpm<90){j.bpm+=6;r.msg=`자연스러운 판 3번 → 템포 ${j.bpm}`}else if(j.level<LV.length){j.level++;j.bpm=Math.max(60,j.bpm-18);j.max=Math.max(j.max,j.level);r.msg=`다음 단계: ${j.level}. ${LV[j.level-1].name} (템포 ${j.bpm})`}}
  }else if(r.badRun>=down){r.badRun=0;
    if(j.mode==='ear'){const i=EAR_N.indexOf(j.ear.n);if(i>0){j.ear.n=EAR_N[i-1];r.msg=`음 ${j.ear.n}개로 줄여서 다시`}else if(j.bpm>54){j.bpm-=6;r.msg=`템포 ${j.bpm}로 천천히`}}
    else if(j.mode==='trade'){const i=TRADE_L.indexOf(j.trade.len);if(j.bpm>60){j.bpm=Math.max(54,j.bpm-6);r.msg=`끊긴 판 2번 → 템포 ${j.bpm}로 천천히`}else if(i>0){j.trade.len=TRADE_L[i-1];r.msg=`${j.trade.len}마디씩으로 길게`}}
    else{if(j.bpm>60){j.bpm=Math.max(54,j.bpm-6);r.msg=`끊긴 판 2번 → 템포 ${j.bpm}로 천천히`}else if(j.level>1){j.level--;r.msg=`한 단계 쉬운 걸로: ${j.level}. ${LV[j.level-1].name}`}}
  }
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
function turnLeft(rd,b){let k=0;const t=rd.turns[b];while(b+k<rd.n&&rd.turns[b+k]===t)k++;return k}
function paintJamLive(x,p,cin,beat){
  const tn=$('#jTurn');if(!tn)return;
  if(cin||!x){tn.className='turn both';tn.textContent=cin?`${cin}`:'준비';return}
  const rd=x.round,cfg=rd.cfg,t=rd.turns[x.b],T=cfg.type;
  if(T==='duo'){paintDuoLive(x,rd,cfg,t,beat);return}
  tn.className='turn '+(T==='free'?'me':t);
  const left=turnLeft(rd,x.b);
  tn.textContent=t==='app'?(T==='echo'?'듣기 · 다음에 똑같이':T==='qa'?'앱이 질문해요':`앱 차례 · ${left}마디`):T==='free'?'불어요 · 반주는 안 멈춰요':T==='echo'?'따라 불기':T==='qa'?'대답하기':`내 차례 · ${left}마디 남음`;
  const ch=chordOf(cfg,x.b),K=PR.jam.key;
  $('#jBar').textContent=`${x.b+1}/${rd.n}마디 · 코드 ${PCN[(60+K+ch)%12]}7 · ${cfg.label} · 템포 ${Math.round(60/x.bs)}`;
  const al=allowed(cfg,x.b);const live=p&&p.m!=null?p.m:null;
  let chips=al.map(m=>`<span class="${live!=null&&live%12===m%12?'hit':''}">${nm(m).replace('높은 ','')}<small>${fg(m)}</small></span>`).join('');
  if(PR.jam.mode==='ear'&&PR.jam.ear.peek&&t==='me'){const cb=Object.keys(rd.calls).map(Number).filter(k=>k<=x.b).pop();if(cb!=null)chips+=`<div class="mute" style="width:100%;text-align:center">앱: ${rd.calls[cb].map(n=>nm(n.m)).join(' ')}</div>`}
  $('#jNotes').innerHTML=chips;
  $('#jLive').textContent=live!=null?`지금 ${nm(live)}`:'';
  $('#jBeats').querySelectorAll('i').forEach((el,i)=>{el.classList.toggle('on',i===beat);el.classList.toggle('acc',i===0)});
  if(JR&&JR.msg)$('#jMsg').textContent=JR.msg;
}
function duoChips(cfg,bar,off,fing){const K=PR.jam.key;return cfg.notes.map(n=>60+K+n+off).map(m=>`<span>${nm(m).replace('높은 ','').replace('낮은 ','')}${fing?`<small>${fg(m-off)}</small>`:''}</span>`).join('')}
function duoBoard(cfg,bar){const K=PR.jam.key,ch=chordOf(cfg,bar),so=saxOff(),sn=SAXN[PR.jam.duo.sax];
  const fl=window.JAMH?window.JAMH.line((60+K+ch)%12,'7'):'';
  return `<div class="duo"><div class="dl"><b>트럼펫</b> <span class="mute">코드 ${PCN[(60+K+ch)%12]}7</span></div><div class="chipsN">${duoChips(cfg,bar,0,true)}</div>${fl}
  <div class="dl"><b>${sn}</b> <span class="mute">코드 ${PCN[(60+K+ch+so)%12]}7</span></div><div class="chipsN sx">${duoChips(cfg,bar,so,false)}</div></div>`}
function paintDuoLive(x,rd,cfg,t,beat){const tn=$('#jTurn');
  tn.className='turn '+(t==='both'?'both':t==='tp'?'me':'app');
  const left=turnLeft(rd,x.b),nx=x.b+left<rd.n?rd.turns[x.b+left]:rd.turns[0];
  tn.textContent=t==='both'?'같이 불어요 · 반주는 안 멈춰요':`${who(t)} 차례 · ${left}마디${left===1&&nx!==t?` → 다음 ${who(nx)}`:''}`;
  $('#jBar').textContent=`${x.b+1}/${rd.n}마디 · ${cfg.label} · 템포 ${Math.round(60/x.bs)}`;
  const k=`${cfg.form}:${chordOf(cfg,x.b)}:${PR.jam.duo.sax}`,el=$('#jNotes');if(el.dataset.k!==k){el.dataset.k=k;el.innerHTML=duoBoard(cfg,x.b)}
  const P=phrNow(),pi=phrIdx(x),pe=$('#jPhr');
  if(pe&&pe.dataset.k!==`${x.g}:${P.id}`){pe.dataset.k=`${x.g}:${P.id}`;const ni=(pi+1)%P.bars.length,ev=phrBar(P,pi);
    pe.innerHTML=`<div class="ph"><b>프레이즈 ${pi+1}/${P.bars.length}마디</b> <span class="mute">${esc(P.name)}</span></div>${blocks(ev,true)}<div class="mute" style="text-align:center">알토: ${esc(saxLine(ev))}</div><div class="ph mute" style="margin-top:4px">다음</div>${blocks(phrBar(P,ni))}`}
  $('#jLive').textContent='';
  $('#jBeats').querySelectorAll('i').forEach((el,i)=>{el.classList.toggle('on',i===beat);el.classList.toggle('acc',i===0)});
}
const seqTxt=a=>a&&a.length?a.map(m=>nm(m).replace('높은 ','^')).join(' '):'(소리 없음)';
function renderJamResults(){const el=$('#jRes');if(!el||!JR)return;
  const rs=JR.rounds.slice(-6).reverse();
  el.innerHTML=rs.length?rs.map((rd,i)=>{const cfg=rd.cfg,T=cfg.type;const k=JR.rounds.indexOf(rd);
    if(rd.duo)return `<div class="res">${rd.ri+1}판 · ${esc(cfg.label)} · <span class="good">끝까지 함</span></div>`;
    const detail=rd.skip?'못 들었어요 (화면 꺼짐?) · 난이도엔 안 셈':rd.auto==null?'마이크 없음':T==='echo'?`따라 맞힌 음 ${Math.round(rd.echo*100)}%`:T==='trade'?`내 차례에 분 비율 ${Math.round(rd.turnsOk*100)}% · 고른 음 안 ${Math.round(rd.inSet*100)}%`:`분 마디 ${Math.round(rd.activity*100)}% · 고른 음 안 ${Math.round(rd.inSet*100)}%`;
    let cmp='';if((T==='echo'||T==='qa')&&rd.callNotes)cmp=rd.callNotes.map((c,q)=>`<div class="mute" style="font-size:13px">앱 ${seqTxt(c)} → 나 ${rd.auto==null?'-':seqTxt(rd.mine[q])}</div>`).join('');
    return `<div class="res">${rd.ri+1}판 · ${esc(cfg.label)} · ${rd.skip?'<span class="mute">측정 안 됨</span>':`<span class="${rd.good?'good':'bad'}">${T==='echo'?(rd.good?'맞췄어요':'놓쳤어요'):(rd.good?'자연스러움':'끊김')}</span>`} <span class="mute">${detail}</span>${i===0&&!rd.skip?` <button class="chip" data-flip="${k}">${rd.good?(T==='echo'?'아니, 놓쳤어':'아니, 끊겼어'):(T==='echo'?'아니, 맞췄어':'아니, 괜찮았어')}</button>`:''}${cmp}</div>`}).join(''):'<p class="mute">한 판이 끝나면 여기 결과가 나와요.</p>';
}
function earRate(){const h=(PR.jam.ear.hist||[]).slice(-10);return h.length?{n:h.length,ok:h.reduce((a,b)=>a+b,0)}:null}
function renderJam(){
  const el=$('#paneJam');if(!el||el.classList.contains('hide'))return;const j=PR.jam,run=!!JR,cfg=cfgNow(),K=j.key;
  if(j.mode!=='yt'){j.mode='yt';save()} // 2026-12-29 잼 탭은 유튜브 반주 따라 불기 하나만 (사장님: 버튼·단계 정리)
  const modeSeg=`<div class="seg" style="grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:10px">${MODES.map(([k,l])=>`<button class="${j.mode===k?'on':''}" data-mode="${k}">${l}</button>`).join('')}</div>`;
  if(j.mode==='yt'){if(window.renderJamYT)window.renderJamYT(el,modeSeg);else el.innerHTML=modeSeg+'<p class="mute">불러오는 중…</p>';return}
  if(window.ytPause)window.ytPause();
  let modeCard='';
  if(j.mode==='level')modeCard=`<div class="card"><h2>단계 <span class="mute" style="font-weight:400">지금 ${j.level} · 최고 ${j.max}</span></h2>
    ${LV.map((l,i)=>`<div class="lvl ${i+1===j.level?'on':''} ${i+1<j.max&&i+1!==j.level?'done':''}"><span class="n">${i+1}</span><div class="t"><b>${l.name}</b><span class="mute">${esc(l.how)}</span></div><button class="chip" data-lv="${i+1}">${i+1===j.level?'지금':'이걸로'}</button></div>`).join('')}</div>`;
  else if(j.mode==='ear'){const e=j.ear,rt=earRate();modeCard=`<div class="card"><h2>듣고 따라하기 설정</h2>
    <div class="opts"><span class="mute">쓰는 음</span>${EAR_N.map(n=>`<button class="chip ${e.n===n?'on':''}" data-en="${n}">${n}개</button>`).join('')}</div>
    <div class="hint">${EAR_POOL[e.n].map(x=>nm(60+K+x)).join(' · ')}</div>
    <div class="opts"><button class="chip ${e.kind!=='qa'?'on':''}" data-ek="echo">똑같이 따라</button><button class="chip ${e.kind==='qa'?'on':''}" data-ek="qa">질문-대답</button>
      <button class="chip ${e.backing?'on':''}" data-eb="1">반주 ${e.backing?'켬':'끔 (메트로놈만)'}</button><button class="chip ${e.peek?'on':''}" data-ep="1">앱 음 이름 ${e.peek?'보여 줌':'숨김'}</button></div>
    <div class="hint">최근 10번 맞춘 비율: <b>${rt?`${rt.ok}/${rt.n} (${Math.round(rt.ok/rt.n*100)}%)`:'아직 없음'}</b> · 60~80%가 딱 좋은 난이도예요. 자동 난이도를 켜 두면 3번 연속 맞추면 음 하나 더, 2번 연속 놓치면 하나 덜.</div></div>`}
  else if(j.mode==='duo'){const d=j.duo,so=saxOff(),sn=SAXN[d.sax];modeCard=`<div class="card"><h2>합주 설정</h2>
    <div class="opts"><button class="chip ${d.form!=='blues'?'on':''}" data-df="vamp">한 코드 반복</button><button class="chip ${d.form==='blues'?'on':''}" data-df="blues">블루스 12마디</button></div>
    <div class="opts">${Object.entries(DUO_T).map(([k,l])=>`<button class="chip ${d.turn===k?'on':''}" data-dt="${k}">${l}</button>`).join('')}</div>
    <div class="opts"><span class="mute">먼저</span><button class="chip ${d.first!=='sx'?'on':''}" data-d1="tp">트럼펫</button><button class="chip ${d.first==='sx'?'on':''}" data-d1="sx">색소폰</button>
      <span class="mute">색소폰</span><button class="chip ${d.sax!=='tenor'?'on':''}" data-ds="alto">알토</button><button class="chip ${d.sax==='tenor'?'on':''}" data-ds="tenor">테너</button></div>
    <div class="hint">같은 소리 = 트럼펫 ${PCN[(60+K)%12]} · ${sn} ${PCN[(60+K+so)%12]}. 블루스는 블루스 음계 5음이라 코드가 바뀌어도 그대로 써도 돼요. 번갈아 할 땐 화면이 누구 차례인지, 몇 마디 남았는지 보여 줘요.</div>
    <div class="hint">순서 예시: ① 같이 불기로 음 맞추기(2판) ② 4마디씩 번갈아(상대가 끝낸 음에서 시작) ③ 2마디씩 ④ 다시 같이로 끝내기.</div></div>`}
  else{const t=j.trade;modeCard=`<div class="card"><h2>주고받기 설정</h2>
    <div class="opts"><span class="mute">한 번에</span>${TRADE_L.map(n=>`<button class="chip ${t.len===n?'on':''}" data-tl="${n}">${n}마디</button>`).join('')}</div>
    <div class="opts"><button class="chip ${t.form!=='blues'?'on':''}" data-tf="vamp">한 코드 반복</button><button class="chip ${t.form==='blues'?'on':''}" data-tf="blues">블루스 12마디</button></div>
    <div class="hint">4마디 → 2마디 → 1마디로 갈수록 빨리 받아쳐야 해요. 자동 난이도: 자연스러운 판 3번 → 템포 +6, 90 넘으면 더 짧게 / 끊긴 판 2번 → 천천히 → 더 길게.</div></div>`}
  el.innerHTML=`${modeSeg}
  <div class="stage2">
    <div class="turn both" id="jTurn">${run?'준비':esc(cfg.label)}</div>
    <div class="sub" id="jBar">${run?'':esc(cfg.how)}</div>
    <div class="beats" id="jBeats"><i></i><i></i><i></i><i></i></div>
    <div class="chipsN" id="jNotes">${run?'':cfg.type==='duo'?duoBoard(cfg,0):cfg.notes.map(n=>60+K+n).map(m=>`<span>${nm(m).replace('높은 ','')}<small>${fg(m)}</small></span>`).join('')}</div>
    ${cfg.type==='duo'?`<div id="jPhr">${run?'':`<div class="ph"><b>프레이즈</b> <span class="mute">${esc(phrNow().name)}</span></div>${blocks(phrBar(phrNow(),0),true)}`}</div>`:''}
    <div class="sub" id="jLive" style="font-weight:600;color:var(--ink)"></div>
    <div class="sub" id="jMsg" style="color:var(--acc);font-weight:600">${run&&JR.msg?esc(JR.msg):''}</div>
    <div class="row" style="margin-top:8px">
      <div class="stepper"><button data-j="bpm-">−</button><b>${j.bpm}</b><button data-j="bpm+">+</button></div>
      <button class="pri" data-j="${run?'stop':'go'}" style="flex:1;padding:13px;font-size:16px;border-radius:14px${run?';background:#1d1d1b;border-color:#1d1d1b':''}">${run?'■ 멈춤':'▶ 시작'}</button>
    </div>
    <div class="opts">
      <button class="chip btLbl ${BT.on?'on':''}" data-bt="1">${btLabel()}</button>
      ${j.mode==='duo'?'':`<button class="chip ${j.auto?'on':''}" data-j="auto">자동 난이도 ${j.auto?'켬':'끔'}</button>`}
      <button class="chip ${j.click?'on':''}" data-j="click">메트로놈 ${j.click?'켬':'끔'}</button>
      <button class="chip ${j.feel==='swing'?'on':''}" data-j="feel">${j.feel==='swing'?'스윙':'스트레이트'}</button>
      <button class="chip" data-j="key">${K===0?'트럼펫 도 (Bb 블루스)':'트럼펫 레 (피아노 도 = 서영이 흰건반)'}</button>
    </div>
  </div>
  <div class="card"><h2>이번 연습</h2><div id="jRes"></div></div>
  ${j.mode==='duo'?renderPhr():''}
  ${modeCard}
  <p class="mute">${j.mode==='duo'?'합주는 마이크를 안 써요. 블루투스 스피커에 연결하면 둘이 같이 들을 수 있어요.':BT.on?'블루투스 모드: 반주는 블루투스로 나오고, 마이크 측정·자동 난이도는 쉬어요. 측정하려면 블루투스를 끄고 유선 이어폰이나 폰 스피커로.':'유선 이어폰을 끼면 반주 소리를 내 소리로 잘못 듣는 일이 줄어요. 블루투스 이어폰·스피커로 들으려면 \'블루투스\'를 켜 주세요(마이크를 켜 두면 아이폰이 소리를 블루투스로 안 보내요). 판정이 틀리면 결과 옆 버튼으로 고쳐 주세요.'}</p>`;
  if(run)renderJamResults();else{const e=$('#jRes');const last=DAY().jam.slice(-1)[0];e.innerHTML=last?`<p class="mute">오늘 마지막: ${esc(last.label||`${last.level}단계`)} · ${last.rounds}판 중 ${last.good}판 좋음 · 템포 ${last.bpm}</p>`:'<p class="mute">▶ 시작을 누르면 4박 세고 시작해요.</p>'}
}
document.addEventListener('click',e=>{const el=e.target.closest('#paneJam button');if(!el||!el.closest('#paneJam'))return;const j=PR.jam,d=el.dataset,k=d.j;
  const nextRound=(msg)=>{if(JR){JR.msg=`다음 판부터: ${msg}`;JR.goodRun=JR.badRun=0}};
  if(d.mode){if(d.mode===j.mode)return;const prev=j.mode;j.mode=d.mode;nextRound(MODES.find(m=>m[0]===d.mode)[1]);save();renderJam();toast(`${MODES.find(m=>m[0]===d.mode)[1]}로 바꿨어요`,()=>{j.mode=prev;save();renderJam()});return}
  if(d.lv){const prev=j.level;j.level=+d.lv;j.max=Math.max(j.max,j.level);nextRound(`${j.level}. ${LV[j.level-1].name}`);save();renderJam();toast(`${j.level}단계로 바꿨어요`,()=>{j.level=prev;save();renderJam()});return}
  if(d.flip){const rd=JR&&JR.rounds[+d.flip];if(rd){rd.good=!rd.good;if(rd.good){JR.goodRun++;JR.badRun=0}else{JR.badRun++;JR.goodRun=Math.max(0,JR.goodRun-1)}
    if(rd.cfg.key==='ear'){const h=j.ear.hist||[];if(h.length)h[h.length-1]=rd.good?1:0}save();renderJamResults()}return}
  if(d.en){j.ear.n=+d.en;nextRound(`음 ${j.ear.n}개`)}else if(d.ek){j.ear.kind=d.ek;nextRound(d.ek==='qa'?'질문-대답':'똑같이 따라')}else if(d.eb){j.ear.backing=!j.ear.backing;nextRound(j.ear.backing?'반주 켬':'반주 끔')}else if(d.ep){j.ear.peek=!j.ear.peek}
  else if(d.df){j.duo.form=d.df;nextRound(d.df==='blues'?'블루스 12마디':'한 코드 반복')}else if(d.dt){j.duo.turn=d.dt;nextRound(DUO_T[d.dt])}else if(d.d1){j.duo.first=d.d1;nextRound(`${d.d1==='sx'?'색소폰':'트럼펫'} 먼저`)}else if(d.ds){j.duo.sax=d.ds;if(JR){const e=$('#jNotes');if(e)e.dataset.k=''}}
  else if(d.ph){j.duo.phr=d.ph;const pe=$('#jPhr');if(pe)pe.dataset.k=''}
  else if(d.pv){const [bi,vi]=d.pv.split(':').map(Number),P=phrNow(),a=phrPick(P);a[bi]=vi;j.duo.vp[P.id]=a;const pe=$('#jPhr');if(pe)pe.dataset.k='';previewBar(phrBar(P,bi))}
  else if(d.pshuf){phrShuffle(phrNow());const pe=$('#jPhr');if(pe)pe.dataset.k=''}else if(d.preset){delete j.duo.vp[phrNow().id];const pe=$('#jPhr');if(pe)pe.dataset.k=''}
  else if(d.pauto){j.duo.shuf=!j.duo.shuf}else if(d.pguide){j.duo.guide=!j.duo.guide}
  else if(d.tl){j.trade.len=+d.tl;nextRound(`${j.trade.len}마디씩`)}else if(d.tf){j.trade.form=d.tf;nextRound(d.tf==='blues'?'블루스 12마디':'한 코드 반복')}
  else if(k==='go'){jamStart();return}else if(k==='stop'){jamStop();return}
  else if(k==='bpm-')j.bpm=Math.max(40,j.bpm-6);else if(k==='bpm+')j.bpm=Math.min(180,j.bpm+6);
  else if(k==='auto')j.auto=!j.auto;else if(k==='click')j.click=!j.click;else if(k==='feel')j.feel=j.feel==='swing'?'straight':'swing';else if(k==='key')j.key=j.key?0:2;
  else return;
  save();if(JR&&(k==='bpm-'||k==='bpm+'))JR.msg=`템포 ${j.bpm}`;renderJam()});

/* ---------- 기록 · 진도 ---------- */
let LOGD=today();
function dayDone(d){const x=PR.log[d]||{};const play=x.play||[];return {warm:(x.warm||[]).length>0,book:play.some(p=>!p.song),song:play.some(p=>p.song),jam:(x.jam||[]).length>0,note:!!(x.note||'').trim(),min:Math.round(((S.days[d]||{}).sec||0)/60)}}
function fmtD(d){const dt=new Date(d+'T12:00:00');return `${dt.getMonth()+1}/${dt.getDate()} (${'일월화수목금토'[dt.getDay()]})`}
function shiftD(d,n){const dt=new Date(d+'T12:00:00');dt.setDate(dt.getDate()+n);return today(dt)}
function daySummary(d){const x=PR.log[d]||{};const out=[];
  (x.warm||[]).forEach(w=>out.push(w.kind==='lt'?`롱톤 (템포 ${w.bpm}): ${ltLine(w)}`:`립 슬러 ${w.pat==='all'?'7개 운지':LS_PATS[w.pat].map(m=>PCN[((m%12)+12)%12]).join('-')} ${w.beats===1?'1박':'2박'}: ${lsLine(w)}`));
  const pl={};(x.play||[]).forEach(p=>{const k=p.title;(pl[k]=pl[k]||{n:0,best:0,bpm:0,song:p.song,test:null}).n++;pl[k].best=Math.max(pl[k].best,p.acc);pl[k].bpm=Math.max(pl[k].bpm,p.bpm);if(p.test)pl[k].test=p.acc});
  for(const k in pl){const p=pl[k];out.push(`${p.song?'곡':'교재'} ${esc(k)}: ${p.n}번, 최고 ${p.best}% (템포 ${p.bpm}까지)${p.test!=null?` · 테스트 ${p.test}%`:''}`)}
  (x.jam||[]).forEach(j=>out.push(j.yt?`잼 ${esc(j.label)} ${j.min}분: ${j.rounds}바퀴${j.ph?` · 프레이즈 ${j.ph}개(모양 ${j.uniq}가지)`:''}${j.pass?' · 통과한 단계':''} · 템포 ${j.bpm}`:`잼 ${esc(j.label||j.level+'단계')} ${j.min}분: ${j.rounds}판 중 ${j.good}판 좋음 · 템포 ${j.bpm}`));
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
    <div class="prow"><div class="t"><b>듣고 따라하기</b> <span class="mute">음 ${j.ear.n}개 · 최근 10번 ${(()=>{const r=earRate();return r?`${r.ok}/${r.n} 맞춤`:'아직 없음'})()} · 주고받기 ${j.trade.len}마디씩</span></div></div>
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
  try{if(t==='warm')renderWarm();else if(t==='jam')renderJam();else if(t==='log')renderLog()}catch(e){console.error(e);const pn=$(EXT[t]);if(pn)pn.innerHTML='<div class="card"><p>화면을 그리다 문제가 났어요. 새로고침해 주세요.</p></div>'}
};
// 헤더 메트로놈 버튼
$('#metBtn').onclick=()=>{if($('#metSheet'))metSheet(false);else metSheet(true)};
// 악보 연습 화면 아래 바의 메트로놈 칩 = 설정의 '메트로놈'과 같은 값
const _renderOpts=window.renderOpts;
window.renderOpts=function(){_renderOpts();const c=$('#oClick2');if(c){c.classList.toggle('on',!!S.opts.click);c.textContent=S.opts.click?(innerWidth<=420?'메트로놈':'메트로놈 켬'):'메트로놈 끔'}};
const c2=$('#oClick2');if(c2)c2.onclick=()=>{S.opts.click=!S.opts.click;save();window.renderOpts()};
// 곡을 열면 워밍업·잼은 멈춤
const _showPage=window.showPage;
window.showPage=function(p,c){if(p==='play'){if(WR)warmStop(false);if(JR)jamStop()}_showPage(p,c)};
const hdr=document.querySelector('header');const setH=()=>document.documentElement.style.setProperty('--hdrH',hdr.offsetHeight+'px');setH();addEventListener('resize',setH);
paintMet();
window.__pr={PR,LV,stopAll,renderJam,PHR,vars,warmStart,warmStop,jamStart,jamStop,metStart,metStop,get WR(){return WR},get JR(){return JR},roundPlan,evalRound,notesOf,lcs,renderLog};
if(EXT[S.tab])window.renderHome();
})();

/* 2026-12-23 잼 탭 '유튜브 반주': 유튜브 반주를 앱 안에서 틀고, 마디·코드를 따라가며
   (1) 코드마다 첫 음·닿을 음을 찾아 주고 (2) 단계마다 불기/쉬기 마디를 늘려 가는 잼 사다리.
   음 이름은 전부 트럼펫 쓰인 음(실음 + 장2도). 영상 코드는 실음(콘서트) 표기 그대로 저장.
   반주 시작점(t0)·템포는 2026-12-23 Aside가 오디오를 받아 베이스·코드로 맞춘 값(ok: high = 코드 진행까지 들어서 확인, mid = 일부 추정).
   index.html 전역(S, save, $, today, ctx, ensureAudio, tone, FING, BT)과 practice.js 의 window.__pr 을 씀. */
'use strict';
(function(){
const P=()=>window.__pr&&window.__pr.PR;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(msg,undo){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.innerHTML=`<span>${esc(msg)}</span>`;if(undo){const b=document.createElement('button');b.textContent='되돌리기';b.onclick=()=>{undo();t.remove()};t.appendChild(b)}document.body.appendChild(t);setTimeout(()=>t.remove(),5000)}

/* ---------- 코드 → 트럼펫 음 ---------- */
const LETTERS='CDEFGAB',NAT=[0,2,4,5,7,9,11],KOL=['도','레','미','파','솔','라','시'];
const Q={
  '':{iv:[[0,1],[4,3],[7,5]],sc:[[0,1],[2,2],[4,3],[7,5],[9,6]],k:'메이저'},
  'maj7':{iv:[[0,1],[4,3],[7,5],[11,7]],sc:[[0,1],[2,2],[4,3],[7,5],[9,6]],k:'메이저7'},
  '6':{iv:[[0,1],[4,3],[7,5],[9,6]],sc:[[0,1],[2,2],[4,3],[7,5],[9,6]],k:'6'},
  'm':{iv:[[0,1],[3,3],[7,5]],sc:[[0,1],[3,3],[5,4],[7,5],[10,7]],k:'마이너'},
  'm7':{iv:[[0,1],[3,3],[7,5],[10,7]],sc:[[0,1],[3,3],[5,4],[7,5],[10,7]],k:'마이너7'},
  'm6':{iv:[[0,1],[3,3],[7,5],[9,6]],sc:[[0,1],[2,2],[3,3],[5,4],[7,5],[9,6]],k:'마이너6'},
  '7':{iv:[[0,1],[4,3],[7,5],[10,7]],sc:[[0,1],[2,2],[4,3],[7,5],[10,7]],k:'7'},
  'm7b5':{iv:[[0,1],[3,3],[6,5],[10,7]],sc:[[0,1],[3,3],[5,4],[6,5],[10,7]],k:'m7♭5'},
  'dim7':{iv:[[0,1],[3,3],[6,5],[9,7]],sc:[[0,1],[3,3],[6,5],[9,7]],k:'dim7'},
  'sus':{iv:[[0,1],[5,4],[7,5],[10,7]],sc:[[0,1],[2,2],[5,4],[7,5],[10,7]],k:'sus'},
};
const QSUF={'':'','maj7':'maj7','6':'6','m':'m','m7':'m7','m6':'m6','7':'7','m7b5':'m7♭5','dim7':'dim7','sus':'7sus'};
const ROLE={1:'근음',3:'3음',5:'5음',7:'7음',6:'6음',4:'4음',2:'2음'};
function normQ(q){q=(q||'').replace(/\s/g,'');
  if(/^(m7b5|m7-5|ø|ø7|min7b5|-7b5)$/.test(q))return 'm7b5';
  if(/^(dim7?|o7?|º7?|°7?)$/.test(q))return 'dim7';
  if(/^(maj7|M7|Δ7?|ma7|maj9|M9)$/.test(q))return 'maj7';
  if(/^(m6|min6|-6)$/.test(q))return 'm6';
  if(/^(m7|min7|-7|m9|m11|min9|-9)$/.test(q))return 'm7';
  if(/^(m|min|-)$/.test(q))return 'm';
  if(/^(6|69|6\/9|M6)$/.test(q))return '6';
  if(/sus/.test(q))return 'sus';
  if(/^(7|9|11|13|7b9|7#9|7#11|7b13|7alt|alt|7#5|7b5|13b9)$/.test(q))return '7';
  if(/^(|M|maj|add9|5)$/.test(q))return '';
  if(/^m/.test(q))return 'm7';if(/7|9|13/.test(q))return '7';return ''}
/* 영상 표기(실음) → 트럼펫 쓰인 음 코드 {li 글자, pc, q} */
function chord(sym){const m=/^([A-G])([b#♭♯]?)(.*)$/.exec(String(sym).trim());if(!m)return null;
  const li=LETTERS.indexOf(m[1]),acc=m[2]==='b'||m[2]==='♭'?-1:m[2]?1:0,q=normQ(m[3].split('/')[0]);
  const wl=(li+1)%7,wpc=((NAT[li]+acc+2)%12+12)%12;return {li:wl,pc:wpc,q,sym:String(sym).trim()}}
function spellPc(li,pc){let a=pc-NAT[li];a=((a+6)%12+12)%12-6;return KOL[li]+(a>0?'♯'.repeat(a):a<0?'♭'.repeat(-a):'')}
function rootName(c){return spellPc(c.li,c.pc)}
function chordName(c){return rootName(c)+QSUF[c.q]}
/* 음 하나: {pc, deg, name, role} → 트럼펫 음역(낮은 솔~높은 레 근처)에 맞는 midi 고르기 */
function tonesOf(c,list){return list.map(([iv,deg])=>({pc:(c.pc+iv)%12,deg,name:spellPc((c.li+deg-1)%7,(c.pc+iv)%12),role:ROLE[deg]||''}))}
function ct(c){return tonesOf(c,Q[c.q].iv)}
function sc(c){return tonesOf(c,Q[c.q].sc)}
function place(pc,near){near=near??67;let best=null;for(let m=55;m<=79;m++){if(((m%12)+12)%12!==pc)continue;const d=Math.abs(m-near)+(m>76?3:0)+(m<58?2:0);if(best==null||d<best.d)best={m,d}}return best.m}
function fg(m){const f=FING[m];return f==null?'':f==='0'?'개방':f.split('').join('·')}
function hiLo(m,nm){return (m>=72?'높은 ':m<60?'낮은 ':'')+nm}
/* 첫 음: 3음(코드 색깔). 근음 단계면 근음 */
function firstNote(c,pool,near){const t=ct(c);const pick=pool==='root'?t[0]:(t.find(x=>x.deg===3)||t[0]);return Object.assign({},pick,{m:place(pick.pc,near)})}
/* 닿을 음: 다음 코드의 3음·7음 중 지금 코드 3음·7음에서 가장 가까운 것(반음·온음 이동) */
function guide(c,n,near){if(!n)return null;const a=ct(c).filter(x=>x.deg===3||x.deg===7),b=ct(n).filter(x=>x.deg===3||x.deg===7||x.deg===6);
  let best=null;for(const x of a)for(const y of b){const mx=place(x.pc,near);let my=place(y.pc,mx);const d=Math.abs(my-mx),sc=d+(y.deg===3?0:0.3);if(best==null||sc<best.sc)best={d,sc,from:Object.assign({},x,{m:mx}),to:Object.assign({},y,{m:my})}}return best}
window.JAMH={chord,chordName,rootName,ct,sc,firstNote,guide,place,fg,
  /* practice.js 합주·잼 화면용: 트럼펫 쓰인 음 근음 pc + 종류('7' 등) → 첫 음 줄 */
  line(rootPc,q){const LI={0:0,1:1,2:1,3:2,4:2,5:3,6:3,7:4,8:5,9:5,10:6,11:6};const c={li:LI[rootPc],pc:rootPc,q:q||'7'};
    const t=ct(c),f=firstNote(c,'third');return `<div class="fnl">첫 음 추천 <b>${esc(hiLo(f.m,f.name))}</b> <small>${esc(f.role)} · ${fg(f.m)}</small> <span class="mute">코드음 ${t.map(x=>esc(x.name)).join(' ')}</span></div>`}};

/* ---------- 반주 목록 (유튜브, 실음 코드) ---------- */
const G={vamp:'한 코드',pop:'4코드',blues:'블루스',minor:'마이너',iivi:'투파이브',tune:'곡',mine:'내 반주'};
const BL=['Bb7','Eb7','Bb7','Bb7','Eb7','Eb7','Bb7','Bb7','F7','Eb7','Bb7','F7']; // 2마디째 파7(퀵 체인지)
const TR=[
  {id:'chicken',s:'Bb7 치킨 펑크',vid:'S7MD5aCiwJs',g:'vamp',ttl:'Bb7 한 코드 · 펑크 (The Chicken 리듬)',by:'Guitare Improvisation',bpm:90,t0:7.28,form:['Bb7'],tonic:'Bb',ok:'high',note:'코드가 안 바뀌어서 첫 단계에 제일 좋아요.'},
  {id:'bbone',s:'Bb 한 코드 느리게',vid:'s5-vfCfUW4Q',g:'vamp',ttl:'Bb 한 코드 · 느리게 (60)',by:"Vivek's Guitar Lessons",bpm:60,t0:5.85,form:['Bb'],tonic:'Bb',ok:'high',note:'제일 쉬워요. 트럼펫으로는 도 장조: 도 미 솔이 제일 잘 맞고, 흰 음은 다 괜찮아요.'},
  {id:'cm7',s:'Cm7 So What',vid:'EDdMioSetKI',g:'vamp',ttl:'Cm7 한 코드 · So What 느낌',by:'TK JAM TRACKS',bpm:68,t0:5.09,form:['Cm7'],tonic:'Cm',ok:'mid',note:'트럼펫으로는 레m7: 흰 음(레 미 파 솔 라 시 도)만 써도 다 맞아요.'},
  {id:'funk',s:'Bb7 펑크 퓨전',vid:'PEGX9pyxNTI',g:'vamp',ttl:'Bb7 한 코드 · 펑크 퓨전',by:'Sunil Mungur',bpm:100,t0:4.72,form:['Bb7'],tonic:'Bb',ok:'mid',note:'조금 빨라요. 한 음 리듬 연습용.'},
  {id:'popbb',s:'팝 Bb',vid:'i4vK-x69AJ8',g:'pop',ttl:'팝 4코드 Bb (Bb F Gm Eb)',by:'TGuitar',bpm:70,t0:4.26,form:['Bb','F','Gm','Eb'],tonic:'Bb',ok:'high',note:'펜타토닉(도 레 미 솔 라)이 어느 코드에서도 안 부딪혀요.'},
  {id:'popc',s:'팝 C',vid:'BNVbWDIT4eo',g:'pop',ttl:'팝 4코드 C (C G Am F)',by:'TGuitar',bpm:70,t0:3.62,form:['C','G','Am','F'],tonic:'C',ok:'high',note:'트럼펫으로는 레 장조(파♯·도♯). 서영이 피아노 흰건반 도와 같은 키.'},
  {id:'cliffbb',s:'느린 블루스 Bb',vid:'cGoKUFdeyG4',g:'blues',ttl:'느린 블루스 Bb (60)',by:'Cliff Smith',bpm:60,t0:3.98,form:BL.map((x,i)=>i===1?'Bb7':x),tonic:'Bb',ok:'high',note:'아주 느려요. 2마디째도 도7 그대로(첫 4마디 같은 코드).'},
  {id:'tcdg',s:'느린 블루스 Bb 23분',vid:'yRPdmAKye6o',g:'blues',ttl:'느린 블루스 Bb · 23분',by:'Tus Clases De Guitarra',bpm:60,t0:5.5,form:BL,tonic:'Bb',ok:'high',note:'2마디째에 파7로 한 번 갔다 와요. 길게 틀어 두기 좋아요.'},
  {id:'fslow',s:'느린 블루스 F',vid:'PXSqSZYh-0U',g:'blues',ttl:'느린 블루스 F (60)',by:'Cliff Smith',bpm:60,t0:3.94,form:['F7','F7','F7','F7','Bb7','Bb7','F7','F7','C7','Bb7','F7','C7'],tonic:'F',ok:'high',note:'느린 블루스 Bb와 같은 반주자·같은 템포, 키만 달라요. 트럼펫으로는 솔 블루스.'},
  {id:'ebslow',s:'느린 블루스 Eb',vid:'5HJZObTrByU',g:'blues',ttl:'느린 블루스 Eb (60)',by:'Cliff Smith',bpm:60,t0:2.94,form:['Eb7','Eb7','Eb7','Eb7','Ab7','Ab7','Eb7','Eb7','Bb7','Ab7','Eb7','Bb7'],tonic:'Eb',ok:'high',note:'같은 반주자·같은 템포. 트럼펫으로는 파 블루스.'},
  {id:'quist',s:'재즈 블루스 Bb',vid:'I_fmfmivDZo',g:'blues',ttl:'재즈 블루스 Bb (75)',by:'Quist',bpm:75,t0:18.51,form:['Bb7','Eb7','Bb7','Fm7|Bb7','Eb7','Edim7','Bb7','G7','Cm7','F7','Bb7|G7','Cm7|F7'],tonic:'Bb',ok:'high',note:'1:05까지는 기타 솔로가 같이 나와요. 코드가 많아도 블루스 음계로 불면 돼요.'},
  {id:'fblues',s:'재즈 블루스 F',vid:'9L4MEoE1tmc',g:'blues',ttl:'재즈 블루스 F (65)',by:'Cliff Smith',bpm:65,t0:3.6,form:['F7','Bb7','F7','Cm7|F7','Bb7','Bdim7','F7','Am7b5|D7','Gm7','C7','F7|D7','Gm7|C7'],tonic:'F',ok:'high',note:'트럼펫으로는 솔 블루스. Bb 블루스가 되면 키 하나 더.'},
  {id:'gmin',s:'마이너 블루스 Gm',vid:'DGP6c5ZXUN4',g:'minor',ttl:'느린 마이너 블루스 Gm',by:"MJ's Backing Tracks",bpm:43.333,t0:6.82,form:['Gm7','Gm7','Gm7','Gm7','Cm7','Cm7','Gm7','Gm7','Ebmaj7','D7','Gm7','Gm7|D7'],tonic:'Gm',ok:'high',note:'트럼펫으로는 라 마이너: 흰 음 위주라 쉬워요. 한 마디가 길어요(5.5초).'},
  {id:'cmin',s:'마이너 블루스 Cm',vid:'73_sNlLmGRQ',g:'minor',ttl:'느린 마이너 블루스 Cm',by:'Quist',bpm:46,t0:3.33,form:['Cm','Fm','Cm','Cm7','Fm7','Fm7','Cm','Cm7','Abmaj7','G7','Cm7|Fm7','Cm7|G7'],tonic:'Cm',ok:'high',note:'1:08까지 기타 인트로 솔로. 트럼펫으로는 레 마이너.'},
  {id:'iivi',s:'투파이브 Bb',vid:'jBR6rTBZqUg',g:'iivi',ttl:'투파이브원 Bb (60)',by:'Cliff Smith',bpm:60,t0:3.9,form:['Cm7','F7','Bbmaj7','Bbmaj7'],tonic:'Bb',ok:'high',note:'재즈 곡 대부분이 이 4마디 조각으로 돼 있어요. 트럼펫 레m7 → 솔7 → 도maj7.'},
  {id:'iivibos',s:'투파이브 보사',vid:'RTiO7XCWl7U',g:'iivi',ttl:'투파이브원 Bb · 보사노바 (100)',by:'Talent Progression',bpm:100,t0:6.06,form:['Cm7','F7','Bbmaj7','Bbmaj7'],tonic:'Bb',ok:'high',note:'같은 4마디를 보사노바로. 스트레이트 8분음표.'},
  {id:'bluebossa',s:'Blue Bossa',vid:'ax61jjq_nG4',g:'tune',ttl:'Blue Bossa (90)',by:'Andi Sagmeister',bpm:90,t0:6.55,form:['Cm7','Cm7','Fm7','Fm7','Dm7b5','G7','Cm7','Cm7','Ebm7','Ab7','Dbmaj7','Dbmaj7','Dm7b5','G7','Cm7','Dm7b5|G7'],tonic:'Cm',ok:'high',note:'16마디. 9~12마디에서 키가 잠깐 바뀌어요(트럼펫 파m7 → 시♭7 → 미♭maj7).'},
  {id:'autumn',s:'Autumn Leaves',vid:'3mbPhRtxdYg',g:'tune',ttl:'Autumn Leaves (90)',by:'Andi Sagmeister',bpm:90,t0:6.55,form:['Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm7|C7','Fm7|Bb7','Ebmaj7','Am7b5|D7','Gm6','Gm6'],tonic:'Gm',ok:'high',note:'요즘 듣는 곡. 32마디, 투파이브가 계속 나와요. 트럼펫으로는 라 마이너.'},
  {id:'autumn60',s:'Autumn Leaves 느리게',vid:'nFDVbxj_OxA',g:'tune',ttl:'Autumn Leaves · 발라드 (60)',by:'PRACTICE JAZZ',bpm:60,t0:7.327,form:['Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Bbmaj7','Am7b5','D7','Gm7','Bb7','Ebmaj7','D7','Gm6','Gm6'],tonic:'Gm',ok:'mid',note:'요즘 듣는 곡을 반 속도 발라드로. 앞 24마디는 베이스로 확인, 끝 8마디 코드는 일부 추정.'},
  {id:'canta',s:'Cantaloupe Island',vid:'zuoM8OgGcXw',g:'tune',ttl:'Cantaloupe Island (114, 펑크)',by:'Guitare Improvisation',bpm:114,t0:13.61,form:['Fm7','Fm7','Fm7','Fm7','Db7','Db7','Db7','Db7','Dm7','Dm7','Dm7','Dm7','Fm7','Fm7','Fm7','Fm7'],tonic:'Fm',ok:'high',note:'코드 3개가 4마디씩 오래 머물러요. 트럼펫으로는 솔m7 → 미♭7 → 미m7. 조금 빨라요.'},
  {id:'summer',s:'Summertime',vid:'T9VEzfPc-RU',g:'tune',ttl:'Summertime Dm (90, 느린 스윙)',by:'Andi Sagmeister',bpm:90.872,t0:5.66,form:['Dm7|G7','Em7b5|A7','Dm7','Dm6','Gm7','Gm7','Em7b5|Bb7','A7','Dm7|G7','Em7b5|A7','Dm7','Gm7|C7','Fmaj7','Em7b5|A7','Dm7','Em7b5|A7'],tonic:'Dm',ok:'mid',note:'16마디. 코드는 베이스로 읽은 값이라 일부 추정. 트럼펫으로는 미 마이너.'},
  {id:'flyme',s:'Fly Me to the Moon',vid:'hst2N9sxY0Q',g:'tune',ttl:'Fly Me to the Moon (120, 스윙)',by:'BBsound',bpm:119.862,t0:3.74,form:['Am7','Dm7','G7','Cmaj7|C7','Fmaj7','Bm7b5','E7','Am7|A7','Dm7','G7','Cmaj7','Em7|A7','Dm7','G7','Cmaj7','Bm7b5|E7','Am7','Dm7','G7','Cmaj7|C7','Fmaj7','Bm7b5','E7','Am7|A7','Dm7','G7','Em7','A7','Dm7','G7','Cmaj7','Bm7b5|E7'],tonic:'C',ok:'mid',note:'내 연습곡. 트럼펫으로는 레 장조(곡 탭의 D장조 악보와 같은 키). 빠르니 맨 나중에. 사람이 친 반주라 템포가 조금 흔들리면 "지금 1마디"로 다시 맞춰요.'},
];
const Y=()=>{const j=P().jam;if(!j.yt||typeof j.yt!=='object')j.yt={};const y=j.yt;if(!y.v2){y.v2=1;if(!y.tr||y.tr==='chicken')y.tr='cliffbb'}y.tr=y.tr||'cliffbb';y.step=y.step||1;y.pass=y.pass||{};y.adj=y.adj||{};y.custom=y.custom||[];if(y.cue==null)y.cue=true;if(y.duo==null)y.duo=false;y.max=Math.max(y.max||1,y.step);return y};
const allTr=()=>TR.concat(Y().custom||[]);
const trNow=()=>allTr().find(t=>t.id===Y().tr)||TR[0];
const bars=tr=>tr.form.map(b=>String(b).split('|').map(chord).filter(Boolean));
const barSec=tr=>60/tr.bpm*(tr.beats||4);
const t0Of=tr=>tr.t0+(Y().adj[tr.id]||0);
function tonicW(tr){const c=chord(tr.tonic||tr.form[0]);if(!c)return {pc:0,minor:false};const minor=/m/.test(tr.tonic||'')&&!/maj/.test(tr.tonic||'');return {pc:c.pc,minor,li:c.li}}

/* ---------- 유튜브 플레이어 ---------- */
let YP=null,YREADY=false,YAPI=null,RAF=0,ANC=null,CUE={done:new Set()},RUNLOG=null;
function loadAPI(){if(YAPI)return YAPI;YAPI=new Promise(res=>{if(window.YT&&window.YT.Player)return res();const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res()};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{YAPI=null};document.head.appendChild(s)});return YAPI}
function makePlayer(){const box=$('#ytPlayer');if(!box)return;if(YP&&document.contains(YP.getIframe&&YP.getIframe()))return;YP=null;YREADY=false;
  loadAPI().then(()=>{const b=$('#ytPlayer');if(!b||YP)return;const tr=trNow();
    YP=new YT.Player(b,{videoId:tr.vid,width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,modestbranding:1,start:Math.max(0,Math.floor(t0Of(tr)-barSec(tr)-1))},
      events:{onReady:()=>{YREADY=true;paintLive(true)},onStateChange:e=>{if(e.data===1){ANC=null;audioOn();if(Y().mic&&!BT.on&&!MIC.on)micStart();startLoop();if(!RUNLOG)RUNLOG={t:Date.now(),tr:trNow().id,st:Y().step,bars:new Set()}}else if(e.data===2||e.data===0){logRun()}paintBtns()},
        onError:()=>{const m=$('#ytMsg');if(m)m.innerHTML=`이 영상은 앱 안에서 못 틀어요. <a href="https://www.youtube.com/watch?v=${esc(trNow().vid)}" target="_blank" rel="noopener">유튜브에서 열기</a>`}}})})}
function audioOn(){try{ensureAudio()}catch(e){}}
async function micStart(){try{await ensureAudio();const ok=await ensureMic(true);MIC.on=!!ok;MIC.noise=[];if(!ok){Y().mic=false;save()}}catch(e){MIC.on=false}paintOpts()}
function playing(){try{return YP&&YREADY&&YP.getPlayerState()===1}catch(e){return false}}
/* 유튜브 시간은 폰에서 띄엄띄엄 바뀌어서 마지막 값 + 흐른 시간으로 부드럽게 */
function vtime(){if(!YP||!YREADY)return null;let ct;try{ct=YP.getCurrentTime()}catch(e){return null}const now=performance.now();
  if(!playing()){ANC=null;return ct}
  if(!ANC){ANC={ct,at:now};return ct}
  const pred=ANC.ct+(now-ANC.at)/1000;if(ct!==ANC.last){ANC.last=ct;if(Math.abs(ct-pred)>0.25)ANC={ct,at:now,last:ct};else ANC.at+= (ct-pred)*120}
  return ANC.ct+(now-ANC.at)/1000}
const BTLAG=0.2;
function posAt(tr,vt){const bs=barSec(tr),bpb=tr.beats||4,t=vt-(BT.on?BTLAG:0)-t0Of(tr);const fb=Math.floor(t/bs);const beat=Math.floor((t-fb*bs)/(bs/bpb));return {abs:fb,beat,frac:(t-fb*bs)/bs,t}}
function startLoop(){if(RAF)return;paintBtns();RAF=setInterval(()=>{if(!document.contains($('#ytRoot'))||!playing()){clearInterval(RAF);RAF=0;if(MIC.notes.length)phraseEnd(trNow());paintLive();paintBtns();return}paintLive();const vt=vtime();if(vt!=null)micFeed(trNow(),vt)},40)}
function logRun(){const r=RUNLOG;RUNLOG=null;if(!r)return;const sec=(Date.now()-r.t)/1000;if(sec<20)return;const tr=TR.concat(Y().custom).find(t=>t.id===r.tr)||trNow();const L=tr.form.length;
  const k=today();const PRx=P();const d=PRx.log[k]||(PRx.log[k]={warm:[],jam:[],play:[],note:'',lip:null});d.jam=d.jam||[];
  d.jam.push({t:Date.now(),mode:'yt',yt:true,label:`따라 불기 · ${tr.ttl}`,min:Math.round(sec/60*10)/10,bpm:Math.round(tr.bpm),rounds:Math.floor(r.bars.size/L),good:0,step:0,pass:false,ph:r.ph||0,uniq:r.sigs?r.sigs.size:0});save()}


/* ---------- 따라 불기 악보 (2026-12-29 사장님 "프레이즈 뭘 해야 할지 헷갈림, 마디별 음·박자를 그냥 제시"):
   2마디 불고 2마디 쉬기. 질문 = 3·5·7 올라감 / 5·3 내려옴, 같은 모양을 코드 따라 옮김.
   대답 = 1·3·5 올라감 / 5·3·1·7 내려옴 → 다음 코드 3음에 4박 앉기. 반주가 8마디보다 짧으면 질문+대답 8마디로 돌림. ---------- */
const PAT={
  qa:[[3,'near',1],[5,'up',1],[7,'up',2]],
  qb:[[5,'near',1],[3,'down',2],[0,'',1]],
  aa:[[1,'near',1],[3,'up',1],[5,'up',2]],
  ab:[[5,'near',1],[3,'down',1],[1,'down',1],[7,'down',1]],
  ac:[[3,'near',4]],
  rest:[[0,'',4]]};
function degTone(c,deg,dir){const t=ct(c);let x=t.find(z=>z.deg===deg);if(!x&&deg===7)x=dir==='down'?t.find(z=>z.deg===5):(t.find(z=>z.deg===6)||t[0]);return x||t[0]}
function pickM(pc,prev,dir){let best=null;for(let m=55;m<=79;m++){if(((m%12)+12)%12!==pc)continue;if(dir==='up'&&m<=prev)continue;if(dir==='down'&&m>=prev)continue;const d=Math.abs(m-prev)+(m>76?2:0);if(!best||d<best.d)best={m,d}}return best?best.m:place(pc,prev)}
const chordAt=(bar,b)=>bar.length>1&&b>=2?bar[1]:bar[0];
const SHC={};
function sheetOf(tr){const key=tr.id+':'+tr.form.join(',');if(SHC[key])return SHC[key];
  const B=bars(tr),L=B.length,S=L<8?L*Math.ceil(8/L):L,nb=Math.ceil(S/4);let prev=67;const out=[];
  for(let i=0;i<S;i++){const bar=B[i%L],blk=Math.floor(i/4),pos=i%4,ans=blk===nb-1||(S!==12&&blk%2===1);
    const kind=ans?(['aa','ab','ac','rest'][pos]):(['qa','qb','rest','rest'][pos]);
    let beat=0;const notes=PAT[kind].map(([deg,dir,len])=>{const n={b:beat,len};beat+=len;if(!deg){n.rest=true;return n}
      const x=degTone(chordAt(bar,n.b),deg,dir);const m=pickM(x.pc,prev,dir);prev=m;return Object.assign(n,{m,name:x.name,role:x.role})});
    out.push({i,bar,play:kind!=='rest',kind,notes,tag:kind==='qa'?'질문':kind==='aa'?'대답':''})}
  return SHC[key]=out}
const sIdx=(tr,abs)=>{const S=sheetOf(tr).length;return ((abs%S)+S)%S};
function barInfo(tr,abs){const B=bars(tr),L=B.length,fi=((abs%L)+L)%L,sh=sheetOf(tr),si=sIdx(tr,abs);return {fi,L,B,cur:B[fi],next:B[(fi+1)%L],play:sh[si].play,sb:sh[si],si,S:sh.length}}
function halfChord(cur,frac){return cur.length>1&&frac>=0.5?cur[1]:cur[0]}
const noteNm=n=>hiLo(n.m,n.name);
function notesHTML(sb,beat,big){return `<div class="jn${big?' big':''}">${sb.notes.map(n=>{const on=beat!=null&&beat>=n.b&&beat<n.b+n.len;
  return n.rest?`<span class="r${on?' on':''}" style="flex:${n.len}">쉼</span>`:`<span class="${on?'on':''}" style="flex:${n.len}"><b>${esc(noteNm(n))}</b><small>${fg(n.m)}${n.len>1?` · ${n.len}박`:''}</small></span>`}).join('')}</div>`}
const chordsTxt=sb=>sb.bar.map(c=>esc(chordName(c))).join(' · ');
const firstOf=sb=>sb.notes.find(n=>!n.rest);
const dots=tr=>`<div class="beats" id="ytBeats">${'<i></i>'.repeat(tr.beats||4)}</div>`;

let LASTK='';
function paintLive(force){const root=$('#ytRoot');if(!root)return;const tr=trNow(),vt=vtime();const live=$('#ytLive');if(!live)return;const sh=sheetOf(tr);
  if(vt==null||(!playing()&&posAt(tr,vt).abs<0)){if(force||LASTK!=='idle'){LASTK='idle';live.innerHTML=idleHTML(tr);markRow(-1)}return}
  const p=posAt(tr,vt),bs=barSec(tr);
  if(p.abs<0){const left=Math.ceil(-p.t/(bs/(tr.beats||4)));const k='pre'+left;
    if(k!==LASTK||force){LASTK=k;const sb=sh[0];live.innerHTML=`<div class="jl-head"><span class="jl-state wait">곧 시작 · ${left}박</span><span class="jl-chord">${chordsTxt(sb)}</span><span class="jl-bar">1/${sh.length}</span></div>${notesHTML(sb,null,true)}<div class="jl-next">1마디부터 이대로 불어요</div>${dots(tr)}`;markRow(0)}
    paintBeats(-1);return}
  if(RUNLOG)RUNLOG.bars.add(p.abs);
  const bi=barInfo(tr,p.abs),sb=bi.sb,nx=sh[(bi.si+1)%sh.length];
  const k=`${p.abs}:${p.beat}`;
  if(k!==LASTK||force){LASTK=k;const f=firstOf(nx);
    const next=nx.play?`다음 마디 <b>${chordsTxt(nx)}</b> · ${nx.notes.filter(n=>!n.rest).map(n=>esc(noteNm(n))).join(' ')}`:`다음 마디 쉬기`;
    live.innerHTML=`<div class="jl-head"><span class="jl-state ${sb.play?'play':'rest'}">${sb.play?'불기':'쉬기'}</span><span class="jl-chord">${chordsTxt(sb)}</span><span class="jl-bar">${bi.si+1}/${bi.S}</span></div>`+
      (sb.play?notesHTML(sb,p.beat,true):`<div class="jl-rest">숨 쉬고 들어요${nx.play&&f?` · 다음 첫 음 <b>${esc(noteNm(f))}</b> <small>${fg(f.m)}</small>`:''}</div>`)+
      `<div class="jl-next">${next}</div>${dots(tr)}`;
    markRow(bi.si)}
  paintBeats(p.beat);cue(tr,p,vt)}
function markRow(si){document.querySelectorAll('#ytSheet .jrow').forEach(r=>r.classList.toggle('on',+r.dataset.si===si))}
function paintBeats(b){const el=$('#ytBeats');if(!el)return;el.querySelectorAll('i').forEach((x,i)=>{x.classList.toggle('on',i===b);x.classList.toggle('acc',i===0)})}
/* 첫 음 미리 듣기: 쉬는 마디 마지막 박에, 다음 불기 마디 첫 음을 작게 */
function cue(tr,p,vt){if(!Y().cue||!ctx||!playing())return;const bpb=tr.beats||4;if(p.beat!==bpb-1)return;
  const key=p.abs+':'+tr.id;if(CUE.done.has(key))return;CUE.done.add(key);if(CUE.done.size>200)CUE.done=new Set([key]);
  const bi=barInfo(tr,p.abs),nb=barInfo(tr,p.abs+1);if(bi.play||!nb.play)return;const f=firstOf(nb.sb);if(!f)return;
  const bs=barSec(tr)/bpb,start=ctx.currentTime+0.02;
  try{const out=ctx.createGain();out.gain.value=0.6;out.connect(ctx.destination);tone(f.m,2,start,Math.min(0.5,bs*0.6),0.16,[out]);setTimeout(()=>out.disconnect(),2000)}catch(e){}}
function idleHTML(tr){const sb=sheetOf(tr)[0];
  return `<div class="jl-head"><span class="jl-state wait">준비</span><span class="jl-chord">${chordsTxt(sb)}</span><span class="jl-bar">1/${sheetOf(tr).length}</span></div>${notesHTML(sb,null,true)}<div class="jl-next">▶ 재생하면 4박 세고 1마디부터 시작해요. 2마디 불고 2마디 쉬어요.</div>${dots(tr)}`}
function paintBtns(){const b=$('#ytPlay');if(b){const on=playing();b.textContent=on?'■ 멈춤':'▶ 재생';b.classList.toggle('stop',on)}}

/* ---------- 내 연주 기록 (마이크): 분 음을 잡아 쉼으로 끊고, 그 마디 악보 음과 몇 개 같은지 ---------- */
const DIM={
  start:{o:['근음','3음','5음','7음','음계 음']},
  pos:{o:['첫 박','쉬고 들어감','엇박']},
  contour:{o:['올라감','내려감','산','골짜기','같은 음 반복','지그재그','긴 음 하나']},
  rhythm:{o:['긴 음','4분음표','8분음표','섞음']},
  len:{o:['1~2음','3~4음','5~7음','8음 이상']},
  rel:{o:['새 모양','반복','옮김','리듬 같고 음 바꿈']},
};
const MIC={on:false,noise:[],thr:0.012,pend:null,last:null,gap:0,notes:[],lastV:-1,res:null};
const phList=()=>{const y=Y();y.ph=Array.isArray(y.ph)?y.ph:[];return y.ph};
function micPitch(){if(!micAn||!ctx)return null;const fr=detect();if(fr.f>130&&fr.f<1400&&fr.cl>0.82&&fr.rms>MIC.thr){const mf=69+12*Math.log2(fr.f/440)+2;return {m:Math.round(mf),rms:fr.rms}}return {m:null,rms:fr.rms}}
function micFeed(tr,vt){if(!MIC.on||!micAn||BT.on)return;const p=micPitch();if(!p)return;const pos=posAt(tr,vt);if(pos.abs<0)return;const bi=barInfo(tr,pos.abs);
  MIC.noise.push(p.rms);if(MIC.noise.length>400)MIC.noise.shift();if(MIC.noise.length>40){const a=[...MIC.noise].sort((x,y)=>x-y);MIC.thr=Math.max(0.008,a[Math.floor(a.length*0.3)]*3)}
  const t=pos.t,bsb=barSec(tr)/(tr.beats||4);
  if(p.m!=null){if(MIC.pend&&MIC.pend.m===p.m){MIC.pend.n++;if(MIC.pend.n===2){const L=MIC.last;if(L&&L.m===p.m&&MIC.gap<2&&t-L.end<0.12)L.end=t;else{const n={m:p.m,t:MIC.pend.t,end:t};MIC.notes.push(n);MIC.last=n}}else if(MIC.last&&MIC.last.m===p.m)MIC.last.end=t}
    else MIC.pend={m:p.m,t,n:1};MIC.gap=0;MIC.lastV=t}
  else{MIC.gap++;MIC.pend=null}
  if(MIC.notes.length&&t-MIC.lastV>Math.max(0.9*bsb,bi.play?0.9*bsb:0.35))phraseEnd(tr)}
function roleOf(tr,m,t){const bs=barSec(tr),abs=Math.floor(t/bs),bi=barInfo(tr,abs),c=halfChord(bi.cur,(t-abs*bs)/bs),pc=((m%12)+12)%12;const x=ct(c).find(z=>z.pc===pc);if(x)return {r:x.deg===1?'근음':x.deg===3?'3음':x.deg===5?'5음':'7음',c,name:x.name};const s=sc(c).find(z=>z.pc===pc);return {r:s?'음계 음':'밖',c,name:s?s.name:spellPc((c.li+1)%7,pc)}}
function lcs(a,b){const d=Array(b.length+1).fill(0);for(const x of a){let prev=0;for(let j=1;j<=b.length;j++){const tmp=d[j];d[j]=x===b[j-1]?prev+1:Math.max(d[j],d[j-1]);prev=tmp}}return d[b.length]}
/* 이 프레이즈가 걸친 마디들의 악보 음 */
function expectedFor(tr,t0,t1){const bs=barSec(tr),a=Math.floor(t0/bs),b=Math.floor(t1/bs);const out=[];for(let i=a;i<=b&&i<a+8;i++){const bi=barInfo(tr,i);if(bi.play)bi.sb.notes.forEach(n=>{if(!n.rest)out.push(n)})}return out}
function phraseEnd(tr){const ns=MIC.notes;MIC.notes=[];MIC.last=null;MIC.pend=null;if(!ns.length)return;
  if(ns.length===1&&ns[0].end-ns[0].t<0.15)return; // 잡음
  const bs=barSec(tr),bpb=tr.beats||4,beat=bs/bpb;const ms=ns.map(n=>n.m),st=roleOf(tr,ms[0],ns[0].t);
  const b0=(ns[0].t/beat)-Math.floor(ns[0].t/bs)*bpb,fb=b0-Math.floor(b0);
  const pos=b0<0.3||b0>bpb-0.25?'첫 박':(fb>0.3&&fb<0.7)?'엇박':'쉬고 들어감';
  const d=[];for(let i=1;i<ms.length;i++)d.push(ms[i]-ms[i-1]);const up=d.filter(x=>x>0).length,dn=d.filter(x=>x<0).length;
  let contour;if(ms.length===1)contour='긴 음 하나';else if(!up&&!dn)contour='같은 음 반복';else if(!dn)contour='올라감';else if(!up)contour='내려감';else{const hi=ms.indexOf(Math.max(...ms)),lo=ms.indexOf(Math.min(...ms));contour=hi>0&&hi<ms.length-1&&up+dn<=4?'산':lo>0&&lo<ms.length-1&&up+dn<=4?'골짜기':'지그재그'}
  const ioi=[];for(let i=1;i<ns.length;i++)ioi.push((ns[i].t-ns[i-1].t)/beat);const med=ioi.length?[...ioi].sort((a,b)=>a-b)[ioi.length>>1]:(ns[0].end-ns[0].t)/beat;
  const rhythm=ns.length===1||med>=1.6?'긴 음':ioi.every(x=>x>0.75&&x<1.3)?'4분음표':med<=0.65&&ioi.every(x=>x<1.1)?'8분음표':'섞음';
  const len=ms.length<=2?'1~2음':ms.length<=4?'3~4음':ms.length<=7?'5~7음':'8음 이상';
  const last=ns[ns.length-1],er=roleOf(tr,last.m,last.t);
  const prev=phList().slice(-1)[0];const sig=d.join(','),rq=ioi.map(x=>Math.round(x*2)/2).join(',');
  let rel='새 모양';if(prev&&prev.sig===sig&&d.length){rel=prev.m0===ms[0]?'반복':'옮김'}else if(prev&&prev.rq===rq&&ioi.length>=2)rel='리듬 같고 음 바꿈';
  const ex=expectedFor(tr,ns[0].t,last.end);const pcs=a=>a.map(m=>((m%12)+12)%12);const hit=ex.length?lcs(pcs(ms),pcs(ex.map(n=>n.m))):0;
  const rec={d:today(),t:Date.now(),tr:tr.id,st:0,names:ns.map(n=>roleOf(tr,n.m,n.t).name),want:ex.map(n=>n.name),hit,of:ex.length,m0:ms[0],sig,rq,start:st.r==='밖'?null:st.r,pos,contour,rhythm,len,rel,end:er.r};
  const list=phList();list.push(rec);if(list.length>400)list.splice(0,list.length-400);
  MIC.res={rec};if(RUNLOG){RUNLOG.ph=(RUNLOG.ph||0)+1;RUNLOG.sigs=RUNLOG.sigs||new Set();RUNLOG.sigs.add(rec.contour+'|'+rec.rhythm+'|'+rec.start+'|'+rec.pos)}
  save();paintPh();const card=$('#ytPhCard');if(card){const open=card.open;card.outerHTML=phCardHTML();if(open)$('#ytPhCard').open=true}}
const scoreTxt=p=>p.of?`악보 음 ${p.of}개 중 ${p.hit}개`:'쉬는 마디에서 불었어요';
function paintPh(){const el=$('#ytPh');if(!el)return;const y=Y();if(!y.mic||BT.on){el.innerHTML='';return}const r=MIC.res;
  el.innerHTML=!MIC.on?'<div class="jl-rec mute">기록 켬 · ▶ 재생하면 마이크가 켜져요</div>':r?`<div class="jl-rec">방금 분 음 <b>${esc(r.rec.names.join(' '))}</b><span class="${r.rec.of&&r.rec.hit===r.rec.of?'good':'mute'}"> · ${esc(scoreTxt(r.rec))}</span></div>`:'<div class="jl-rec mute">듣는 중 · 불기 마디에 불면 쉴 때마다 여기 나와요</div>'}
function phCardHTML(){const all=phList(),td=all.filter(p=>p.d===today()),sc2=td.filter(p=>p.of);const pct=sc2.length?Math.round(100*sc2.reduce((a,p)=>a+p.hit,0)/sc2.reduce((a,p)=>a+p.of,0)):null;
  return `<details class="card jcard" id="ytPhCard"><summary><b>내 연주 기록</b><span class="mute">오늘 ${td.length}개${pct!=null?` · 악보 음 ${pct}% 맞음`:''}</span><span class="jmore">⌄</span></summary>
  <ol class="jhow"><li>위 <b>내 연주 기록</b> 버튼을 켜요(처음 한 번 마이크 허용).</li><li><b>▶ 재생</b>을 누르면 마이크가 같이 켜져요.</li><li>불기 마디에 불고 1박쯤 쉬면, 그 덩어리가 기록돼요: 분 음과 악보 음이 몇 개 같은지.</li></ol>
  <div class="hint">블루투스 이어폰으로 들으면 마이크를 못 써요. 유선 이어폰이 제일 정확하고, 폰 스피커면 반주 소리를 내 소리로 잘못 듣기도 해요.</div>
  ${all.length?all.slice(-6).reverse().map(p=>`<div class="jlog"><b>${esc(p.names.join(' '))}</b><span class="mute">${p.want?esc(scoreTxt(p)):''}</span></div>`).join('')+`<button class="ghost" data-yphclr="1">기록 지우기</button>`:''}</details>`}

/* ---------- 화면 ---------- */
function sheetHTML(tr){const sh=sheetOf(tr),L=bars(tr).length;
  return `<div class="card jcard"><h2>따라 불기 악보<span class="mute">${sh.length}마디 · 2마디 불고 2마디 쉬기</span></h2>
  <div class="hint">큰 글씨는 트럼펫 음, 작은 글씨는 운지. 질문(올라갔다 내려옴) → 코드가 바뀌면 같은 모양 그대로 옮기기 → 대답(내려와서 앉기).</div>
  <div id="ytSheet">${sh.map(sb=>`<div class="jrow${sb.play?'':' rest'}" data-si="${sb.i}"><span class="jn-i">${sb.i+1}</span><span class="jn-c">${chordsTxt(sb)}${sb.tag?`<em>${sb.tag}</em>`:''}</span>${sb.play?notesHTML(sb,null,false):'<span class="jn-r">쉬기</span>'}</div>`).join('')}</div>
  ${sh.length>L?`<div class="hint">반주는 ${L}마디 반복이라, 질문 한 번 + 대답 한 번으로 ${sh.length}마디씩 돌아요.</div>`:''}</div>`}
const short=t=>t.replace(/\s*\(.*?\)\s*/g,' ').replace(/\s+·.*$/,'').trim();
const lab=t=>t.s||short(t.ttl);
function trListHTML(){const cur=trNow();const groups={};for(const t of allTr())(groups[t.g]=groups[t.g]||[]).push(t);
  return `<details class="card jcard"><summary><b>반주 바꾸기</b><span class="mute">지금 ${esc(lab(cur))} · 템포 ${Math.round(cur.bpm)}</span><span class="jmore">⌄</span></summary>
  ${Object.keys(G).filter(g=>groups[g]).map(g=>`<div class="jgrp"><span class="mute">${G[g]}</span><div class="opts">${groups[g].map(t=>`<button class="chip ${t.id===cur.id?'on':''}" data-ytr="${t.id}">${esc(lab(t))}</button>`).join('')}</div></div>`).join('')}
  <div class="hint">${esc(cur.ttl)} · ${cur.form.length}마디 반복 · 트럼펫 키 ${esc(keyName(cur))}${cur.ok==='mid'?' · 코드 일부 추정':''}${cur.note?`<br>${esc(cur.note)}`:''}</div>
  <div class="opts"><a class="chip" href="https://www.youtube.com/watch?v=${esc(cur.vid)}" target="_blank" rel="noopener">유튜브에서 열기</a>${cur.g==='mine'?`<button class="chip" data-ydel="${cur.id}">이 반주 지우기</button>`:''}</div>
  ${addHTML()}</details>`}
function keyName(tr){const t=tonicW(tr);return spellPc(t.li??0,t.pc)+(t.minor?' 마이너':'')}
function addHTML(){return `<div class="jadd"><b>내 반주 넣기</b>
  <div class="hint">영상 설명의 코드를 그대로(실음) 넣으면 트럼펫 음 악보로 바꿔 줘요. 마디는 | 로, 한 마디에 코드 두 개면 공백으로.</div>
  <input id="yaUrl" placeholder="유튜브 주소"><input id="yaTtl" placeholder="이름 (예: 느린 블루스 Eb)">
  <textarea id="yaForm" rows="3" placeholder="Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Eb7 | Bb7 | Bb7 | F7 | Eb7 | Bb7 | F7"></textarea>
  <div class="row"><input id="yaBpm" type="number" inputmode="decimal" placeholder="템포 (예: 70)" style="flex:1"><button class="pri" data-yadd="1">넣기</button></div></div>`}
function shell(){return `<div id="ytRoot">
  <div class="stage2 jl"><div class="ytbox"><div id="ytPlayer"></div></div><div id="ytMsg" class="hint"></div><div id="ytLive"></div><div id="ytPh"></div>
    <button class="pri jl-play" id="ytPlay" data-yplay="1">▶ 재생</button>
    <div class="jl-row"><button class="chip" data-yfrom="1">처음부터</button><button class="chip" data-ymic="1" id="ytMic"></button></div>
    <details class="jl-more"><summary>박이 화면과 안 맞으면 · 소리 설정 <span class="jmore">⌄</span></summary>
      <div class="hint" id="ytSyncTxt"></div>
      <div class="opts"><button class="chip" data-ysync="1">지금 1마디</button><button class="chip" data-ynud="-1">화면이 늦어요</button><button class="chip" data-ynud="1">화면이 빨라요</button></div>
      <div class="opts"><button class="chip" data-ycue="1" id="ytCue"></button><button class="chip btLbl ${BT.on?'on':''}" data-bt="1">${btLabel()}</button></div></details></div>
  <div id="ytCards"></div></div>`}
function cardsHTML(){const tr=trNow();return sheetHTML(tr)+phCardHTML()+trListHTML()}
function paintCards(){const keep=[...document.querySelectorAll('#ytCards details')].map(d=>d.open);$('#ytCards').innerHTML=cardsHTML();document.querySelectorAll('#ytCards details').forEach((d,i)=>{if(keep[i])d.open=true});LASTK=''}
function paintOpts(){const y=Y(),tr=trNow();const c=$('#ytCue');if(c){c.classList.toggle('on',y.cue);c.textContent=`첫 음 미리 듣기 ${y.cue?'켬':'끔'}`}
  const mc=$('#ytMic');if(mc){const on=y.mic&&!BT.on;mc.classList.toggle('on',on);mc.textContent=BT.on?'내 연주 기록 · 블루투스 끄면 됨':on?'● 내 연주 기록 켬':'내 연주 기록 끔'}paintPh();
  const s=$('#ytSyncTxt');if(s){const a=y.adj[tr.id]||0;s.textContent=`반주 1마디가 시작될 때 "지금 1마디"를 한 번 누르면 맞춰져요. 조금씩 밀리면 늦어요/빨라요(반 박씩).${a?` 지금 ${a>0?'+':''}${a.toFixed(2)}초 맞춤.`:''}${BT.on?' 블루투스라 화면을 0.2초 늦춰 보여 줘요.':''}`}}
window.ytPause=function(){try{if(playing())YP.pauseVideo()}catch(e){}};
window.renderJamYT=function(el){const pr=window.__pr;if(pr&&pr.JR)pr.jamStop();
  if(!el.querySelector('#ytRoot')){el.innerHTML=shell();LASTK=''}
  paintCards();paintOpts();makePlayer();paintLive(true);paintBtns()};

function selectTrack(id){const y=Y();if(y.tr===id)return;const prev=y.tr;y.tr=id;save();const tr=trNow();LASTK='';
  if(YP&&YREADY){try{YP.cueVideoById({videoId:tr.vid,startSeconds:Math.max(0,t0Of(tr)-barSec(tr)-1)})}catch(e){}}
  paintCards();paintOpts();paintLive(true);toast(`반주: ${lab(tr)}`,()=>selectTrack(prev))}
document.addEventListener('click',e=>{const el=e.target.closest('#ytRoot [data-yplay],#ytRoot [data-yfrom],#ytRoot [data-ysync],#ytRoot [data-ynud],#ytRoot [data-ycue],#ytRoot [data-ytr],#ytRoot [data-yadd],#ytRoot [data-ydel],#ytRoot [data-ymic],#ytRoot [data-yphclr]');if(!el)return;
  const d=el.dataset,y=Y(),tr=trNow();if(el.tagName==='A')e.preventDefault();
  if(d.yplay){audioOn();if(!YP||!YREADY){toast('영상 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.');makePlayer();return}if(playing())YP.pauseVideo();else{if((YP.getCurrentTime()||0)<1)YP.seekTo(Math.max(0,t0Of(tr)-barSec(tr)),true);YP.playVideo()}return}
  if(d.yfrom){audioOn();if(!YP||!YREADY)return;const vt=vtime()||0,p=posAt(tr,vt),S=sheetOf(tr).length;const k=Math.max(0,Math.floor(p.abs/S))*S;YP.seekTo(Math.max(0,t0Of(tr)+k*barSec(tr)-barSec(tr)),true);YP.playVideo();CUE.done=new Set();return}
  if(d.ysync){const vt=vtime();if(vt==null){toast('재생 중에 눌러 주세요.');return}const prev=y.adj[tr.id]||0;const bs=barSec(tr),L=sheetOf(tr).length,ref=vt-(BT.on?BTLAG:0);
    const k=Math.round((ref-tr.t0-prev)/(bs*L));y.adj[tr.id]=ref-tr.t0-k*bs*L;
    save();LASTK='';paintOpts();toast('여기를 1마디로 맞췄어요',()=>{y.adj[tr.id]=prev;save();paintOpts()});return}
  if(d.ynud){const bs=barSec(tr)/(tr.beats||4);y.adj[tr.id]=(y.adj[tr.id]||0)+(+d.ynud)*bs/2;save();LASTK='';paintOpts();return}
  if(d.ymic){if(BT.on){toast('블루투스 모드라 마이크를 안 써요. 블루투스를 끄고 유선 이어폰이나 폰 스피커로 해 주세요.');return}y.mic=!y.mic;save();if(y.mic)micStart();else{MIC.on=false;releaseMic(false)}paintOpts();toast(y.mic?'기록 켬 · ▶ 재생하면 마이크가 켜져요':'기록 끔');return}
  if(d.yphclr){const bak=phList().slice();y.ph=[];MIC.res=null;save();paintCards();paintOpts();toast('기록을 지웠어요',()=>{y.ph=bak;save();paintCards();paintOpts()});return}
  if(d.ycue){y.cue=!y.cue;save();paintOpts();return}
  if(d.ytr){selectTrack(d.ytr);return}
  if(d.yadd){const url=($('#yaUrl').value||'').trim(),m=/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url)||/^([\w-]{11})$/.exec(url);const bpm=parseFloat($('#yaBpm').value);
    const form=($('#yaForm').value||'').split('|').map(s=>s.trim()).filter(Boolean).map(s=>s.split(/\s+/).filter(Boolean).join('|'));
    if(!m){toast('유튜브 주소를 확인해 주세요.');return}if(!(bpm>20&&bpm<260)){toast('템포를 숫자로 넣어 주세요.');return}if(!form.length||form.some(b=>b.split('|').some(s=>!chord(s)))){toast('코드를 읽을 수 없어요. 예: Bb7 | Eb7 | F7');return}
    const id='c'+Date.now().toString(36);y.custom.push({id,vid:m[1],g:'mine',ttl:($('#yaTtl').value||'').trim()||'내 반주',by:'',bpm,t0:0,form,tonic:form[0].split('|')[0],ok:'user'});save();selectTrack(id);return}
  if(d.ydel){const i=y.custom.findIndex(t=>t.id===d.ydel);if(i<0)return;const [x]=y.custom.splice(i,1);y.tr='cliffbb';save();paintCards();toast('지웠어요',()=>{y.custom.splice(i,0,x);y.tr=x.id;save();paintCards()});return}
});

/* 탭·곡 화면으로 가면 영상 멈춤 */
const _rh=window.renderHome;window.renderHome=function(){_rh();if(S.tab!=='jam'||P().jam.mode!=='yt'){try{if(playing())YP.pauseVideo()}catch(e){}}};
const _sp=window.showPage;window.showPage=function(p,c){if(p==='play'){try{if(playing())YP.pauseVideo()}catch(e){}}_sp(p,c)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)logRun()});
/* 스타일 · 잼 화면 디자인 기준 (2026-12-29): 간격 4px 단위, 글자 12/14/16/20/28, 모서리 8/12/16, 색은 4가지 뜻만
   초록 = 지금 불 것, 모래 = 쉬기, 회색 = 준비·지난 것, 진한 먹 = 멈춤 */
const css=document.createElement('style');css.textContent=`
#ytRoot{--s1:4px;--s2:8px;--s3:12px;--s4:16px;--r1:8px;--r2:12px;--r3:16px;--t1:12px;--t2:14px;--t3:16px;--t4:20px;--t5:28px;--play:var(--acc);--playBg:var(--acc2);--rest:#8a6a1f;--restBg:#f6efdf;--soft:#f3f2ee}
#ytRoot .card{border-radius:var(--r3);padding:var(--s3) var(--s4);margin-bottom:var(--s3)}
#ytRoot .card h2{display:flex;align-items:baseline;gap:var(--s2);font-size:var(--t3);margin:0 0 var(--s1)}
#ytRoot .card h2 .mute,#ytRoot summary .mute{font-weight:400;font-size:var(--t1)}
#ytRoot .hint{font-size:var(--t1);line-height:1.5;margin:var(--s1) 0 var(--s2)}
#ytRoot details>summary{color:var(--ink);cursor:pointer;list-style:none;display:flex;align-items:baseline;gap:var(--s2);min-height:28px}
#ytRoot details>summary::-webkit-details-marker{display:none}
#ytRoot details>summary b{font-size:var(--t3)}
#ytRoot .jmore{margin-left:auto;color:var(--mute);transition:transform .15s}
#ytRoot details[open]>summary .jmore{transform:rotate(180deg)}
#ytRoot .chip{min-height:36px;padding:var(--s1) var(--s3);font-size:var(--t2)}
#ytRoot .ghost{padding:var(--s2) 0;font-size:var(--t1);text-decoration:underline}
/* 무대 */
.jl{border:0;box-shadow:0 1px 0 var(--line),0 6px 20px rgba(0,0,0,.05);border-radius:var(--r3);padding:var(--s3)}
.ytbox{position:relative;width:100%;aspect-ratio:16/9;background:#111;border-radius:var(--r2);overflow:hidden;margin-bottom:var(--s3)}
.ytbox iframe,#ytPlayer{position:absolute;inset:0;width:100%;height:100%}
.jl-head{display:flex;align-items:center;gap:var(--s2);margin-bottom:var(--s2)}
.jl-state{font-size:var(--t2);font-weight:700;border-radius:999px;padding:var(--s1) var(--s3);white-space:nowrap}
.jl-state.play{background:var(--play);color:#fff}.jl-state.rest{background:var(--restBg);color:var(--rest)}.jl-state.wait{background:var(--soft);color:var(--mute)}
.jl-chord{flex:1;font-size:var(--t4);font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jl-bar{font-size:var(--t2);color:var(--mute);font-variant-numeric:tabular-nums}
.jl-rest{min-height:76px;display:flex;align-items:center;justify-content:center;gap:var(--s1);flex-wrap:wrap;background:var(--restBg);color:var(--rest);border-radius:var(--r2);font-size:var(--t3);padding:var(--s2)}
.jl-rest b{font-size:var(--t4)}.jl-rest small{color:var(--rest);opacity:.8}
.jl-next{font-size:var(--t2);color:var(--mute);text-align:center;margin-top:var(--s2);min-height:20px}.jl-next b{color:var(--ink)}
.jl .beats{margin:var(--s2) 0 var(--s1)}
.jl-play{width:100%;min-height:52px;font-size:var(--t3);border-radius:var(--r2);margin-top:var(--s2)}
.jl-play.stop{background:var(--ink);border-color:var(--ink)}
.jl-row{display:flex;gap:var(--s2);margin-top:var(--s2)}.jl-row .chip{flex:1}
.jl-rec{text-align:center;font-size:var(--t2);background:var(--soft);border-radius:var(--r1);padding:var(--s2);margin-top:var(--s2)}
.jl-more{margin-top:var(--s2);border-top:1px solid var(--line);padding-top:var(--s2)}
.jl-more>summary{font-size:var(--t1);color:var(--mute)}
.jl-more .opts{margin:var(--s2) 0}
/* 음 블록: 칸 너비 = 박 길이 */
.jn{display:flex;gap:var(--s1);flex:1;min-width:0}
.jn span{min-width:0;border-radius:var(--r1);background:var(--soft);text-align:center;padding:var(--s1) 0;line-height:1.2}
.jn span b{display:block;font-size:var(--t3);white-space:nowrap}
.jn span small{display:block;font-size:11px;color:var(--mute);white-space:nowrap}
.jn span.r{background:transparent;border:1px dashed var(--line);color:var(--mute);font-size:var(--t1);display:flex;align-items:center;justify-content:center}
.jn.big span{padding:var(--s3) 0;border-radius:var(--r2);background:var(--playBg)}
.jn.big span b{font-size:var(--t5)}.jn.big span small{font-size:var(--t1)}
.jn.big span.on{background:var(--play);color:#fff}.jn.big span.on small{color:#e8f2ee}
.jn.big span.r{background:transparent}.jn.big span.r.on{border-color:var(--play);color:var(--play)}
/* 악보 줄 */
.jrow{display:flex;align-items:center;gap:var(--s2);padding:var(--s2) var(--s1);border-top:1px solid var(--line);border-radius:var(--r1)}
.jrow:first-child{border-top:0}
.jrow.on{background:var(--playBg);border-color:transparent}.jrow.on+.jrow{border-color:transparent}
.jrow.rest.on{background:var(--restBg)}
.jn-i{flex:0 0 22px;font-size:var(--t1);color:var(--mute);text-align:right;font-variant-numeric:tabular-nums}
.jn-c{flex:0 0 64px;font-size:var(--t2);font-weight:700;line-height:1.25}
.jn-c em{display:block;font-style:normal;font-weight:400;font-size:11px;color:var(--play)}
.jn-r{flex:1;font-size:var(--t1);color:var(--mute)}
.jrow.rest .jn-c{color:var(--mute);font-weight:400}
/* 기록·반주 카드 */
.jhow{padding-left:20px;margin:var(--s2) 0;font-size:var(--t2)}.jhow li{margin:var(--s1) 0}
.jlog{display:flex;justify-content:space-between;gap:var(--s2);font-size:var(--t2);padding:var(--s1) 0;border-top:1px solid var(--line)}
.jgrp{margin-top:var(--s2)}.jgrp>.mute{font-size:var(--t1)}.jgrp .opts{margin:var(--s1) 0 0}
.jadd{border-top:1px solid var(--line);margin-top:var(--s3);padding-top:var(--s3)}
#ytRoot input,#ytRoot textarea{display:block;width:100%;border:1px solid var(--line);border-radius:var(--r2);padding:10px;font-size:16px;font-family:inherit;margin:var(--s1) 0}
#ytRoot .row input{display:inline-block;margin:0}
.good{color:#16a34a}
`;document.head.appendChild(css);
window.__yt={MIC,phraseEnd,phList,TR,chord,chordName,ct,firstNote,guide,bars,posAt,trNow,barInfo,sheetOf,get YP(){return YP},vtime};
if(S.tab==='jam'&&P()&&P().jam.mode==='yt'){const pr=window.__pr;if(pr&&pr.renderJam)pr.renderJam()}
})();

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
  {id:'cm7',s:'Cm7 So What',vid:'EDdMioSetKI',g:'vamp',ttl:'Cm7 한 코드 · So What 느낌',by:'TK JAM TRACKS',bpm:68,t0:5.09,form:['Cm7'],tonic:'Cm',ok:'mid',note:'트럼펫으로는 레m7: 흰 음(레 미 파 솔 라 시 도)만 써도 다 맞아요.'},
  {id:'funk',s:'Bb7 펑크 퓨전',vid:'PEGX9pyxNTI',g:'vamp',ttl:'Bb7 한 코드 · 펑크 퓨전',by:'Sunil Mungur',bpm:100,t0:4.72,form:['Bb7'],tonic:'Bb',ok:'mid',note:'조금 빨라요. 한 음 리듬 연습용.'},
  {id:'popbb',s:'팝 Bb',vid:'i4vK-x69AJ8',g:'pop',ttl:'팝 4코드 Bb (Bb F Gm Eb)',by:'TGuitar',bpm:70,t0:4.26,form:['Bb','F','Gm','Eb'],tonic:'Bb',ok:'high',note:'펜타토닉(도 레 미 솔 라)이 어느 코드에서도 안 부딪혀요.'},
  {id:'popc',s:'팝 C',vid:'BNVbWDIT4eo',g:'pop',ttl:'팝 4코드 C (C G Am F)',by:'TGuitar',bpm:70,t0:3.62,form:['C','G','Am','F'],tonic:'C',ok:'high',note:'트럼펫으로는 레 장조(파♯·도♯). 서영이 피아노 흰건반 도와 같은 키.'},
  {id:'cliffbb',s:'느린 블루스 Bb',vid:'cGoKUFdeyG4',g:'blues',ttl:'느린 블루스 Bb (60)',by:'Cliff Smith',bpm:60,t0:3.98,form:BL.map((x,i)=>i===1?'Bb7':x),tonic:'Bb',ok:'high',note:'아주 느려요. 2마디째도 도7 그대로(첫 4마디 같은 코드).'},
  {id:'tcdg',s:'느린 블루스 Bb 23분',vid:'yRPdmAKye6o',g:'blues',ttl:'느린 블루스 Bb · 23분',by:'Tus Clases De Guitarra',bpm:60,t0:5.5,form:BL,tonic:'Bb',ok:'high',note:'2마디째에 파7로 한 번 갔다 와요. 길게 틀어 두기 좋아요.'},
  {id:'quist',s:'재즈 블루스 Bb',vid:'I_fmfmivDZo',g:'blues',ttl:'재즈 블루스 Bb (75)',by:'Quist',bpm:75,t0:18.51,form:['Bb7','Eb7','Bb7','Fm7|Bb7','Eb7','Edim7','Bb7','G7','Cm7','F7','Bb7|G7','Cm7|F7'],tonic:'Bb',ok:'high',note:'1:05까지는 기타 솔로가 같이 나와요. 코드가 많아도 블루스 음계로 불면 돼요.'},
  {id:'fblues',s:'재즈 블루스 F',vid:'9L4MEoE1tmc',g:'blues',ttl:'재즈 블루스 F (65)',by:'Cliff Smith',bpm:65,t0:3.6,form:['F7','Bb7','F7','Cm7|F7','Bb7','Bdim7','F7','Am7b5|D7','Gm7','C7','F7|D7','Gm7|C7'],tonic:'F',ok:'high',note:'트럼펫으로는 솔 블루스. Bb 블루스가 되면 키 하나 더.'},
  {id:'gmin',s:'마이너 블루스 Gm',vid:'DGP6c5ZXUN4',g:'minor',ttl:'느린 마이너 블루스 Gm',by:"MJ's Backing Tracks",bpm:43.333,t0:6.82,form:['Gm7','Gm7','Gm7','Gm7','Cm7','Cm7','Gm7','Gm7','Ebmaj7','D7','Gm7','Gm7|D7'],tonic:'Gm',ok:'high',note:'트럼펫으로는 라 마이너: 흰 음 위주라 쉬워요. 한 마디가 길어요(5.5초).'},
  {id:'cmin',s:'마이너 블루스 Cm',vid:'73_sNlLmGRQ',g:'minor',ttl:'느린 마이너 블루스 Cm',by:'Quist',bpm:46,t0:3.33,form:['Cm','Fm','Cm','Cm7','Fm7','Fm7','Cm','Cm7','Abmaj7','G7','Cm7|Fm7','Cm7|G7'],tonic:'Cm',ok:'high',note:'1:08까지 기타 인트로 솔로. 트럼펫으로는 레 마이너.'},
  {id:'iivi',s:'투파이브 Bb',vid:'jBR6rTBZqUg',g:'iivi',ttl:'투파이브원 Bb (60)',by:'Cliff Smith',bpm:60,t0:3.9,form:['Cm7','F7','Bbmaj7','Bbmaj7'],tonic:'Bb',ok:'high',note:'재즈 곡 대부분이 이 4마디 조각으로 돼 있어요. 트럼펫 레m7 → 솔7 → 도maj7.'},
  {id:'iivibos',s:'투파이브 보사',vid:'RTiO7XCWl7U',g:'iivi',ttl:'투파이브원 Bb · 보사노바 (100)',by:'Talent Progression',bpm:100,t0:6.06,form:['Cm7','F7','Bbmaj7','Bbmaj7'],tonic:'Bb',ok:'high',note:'같은 4마디를 보사노바로. 스트레이트 8분음표.'},
  {id:'bluebossa',s:'Blue Bossa',vid:'ax61jjq_nG4',g:'tune',ttl:'Blue Bossa (90)',by:'Andi Sagmeister',bpm:90,t0:6.55,form:['Cm7','Cm7','Fm7','Fm7','Dm7b5','G7','Cm7','Cm7','Ebm7','Ab7','Dbmaj7','Dbmaj7','Dm7b5','G7','Cm7','Dm7b5|G7'],tonic:'Cm',ok:'high',note:'16마디. 9~12마디에서 키가 잠깐 바뀌어요(트럼펫 파m7 → 시♭7 → 미♭maj7).'},
  {id:'autumn',s:'Autumn Leaves',vid:'3mbPhRtxdYg',g:'tune',ttl:'Autumn Leaves (90)',by:'Andi Sagmeister',bpm:90,t0:6.55,form:['Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm7|C7','Fm7|Bb7','Ebmaj7','Am7b5|D7','Gm6','Gm6'],tonic:'Gm',ok:'high',note:'요즘 듣는 곡. 32마디, 투파이브가 계속 나와요. 트럼펫으로는 라 마이너.'},
  {id:'summer',s:'Summertime',vid:'T9VEzfPc-RU',g:'tune',ttl:'Summertime Dm (90, 느린 스윙)',by:'Andi Sagmeister',bpm:90.872,t0:5.66,form:['Dm7|G7','Em7b5|A7','Dm7','Dm6','Gm7','Gm7','Em7b5|Bb7','A7','Dm7|G7','Em7b5|A7','Dm7','Gm7|C7','Fmaj7','Em7b5|A7','Dm7','Em7b5|A7'],tonic:'Dm',ok:'mid',note:'16마디. 코드는 베이스로 읽은 값이라 일부 추정. 트럼펫으로는 미 마이너.'},
  {id:'flyme',s:'Fly Me to the Moon',vid:'hst2N9sxY0Q',g:'tune',ttl:'Fly Me to the Moon (120, 스윙)',by:'BBsound',bpm:119.862,t0:3.74,form:['Am7','Dm7','G7','Cmaj7|C7','Fmaj7','Bm7b5','E7','Am7|A7','Dm7','G7','Cmaj7','Em7|A7','Dm7','G7','Cmaj7','Bm7b5|E7','Am7','Dm7','G7','Cmaj7|C7','Fmaj7','Bm7b5','E7','Am7|A7','Dm7','G7','Em7','A7','Dm7','G7','Cmaj7','Bm7b5|E7'],tonic:'C',ok:'mid',note:'내 연습곡. 트럼펫으로는 레 장조(곡 탭의 D장조 악보와 같은 키). 빠르니 맨 나중에. 사람이 친 반주라 템포가 조금 흔들리면 "지금 1마디"로 다시 맞춰요.'},
];
/* 단계 사다리: pat = 마디마다 1 불기 / 0 쉬기 (폼 1마디부터 반복), pool = 첫 음 고르는 법 */
const ST=[
  {n:1,name:'듣기 · 코드 바뀌는 곳',pat:[0],pool:'none',how:'불지 말고 한 바퀴 들어요. 화면 코드가 바뀌는 마디 첫 박에 고개를 끄덕여요.',pass:'눈 감고도 코드 바뀌는 곳을 다 맞히면',tr:['chicken','popbb','cliffbb']},
  {n:2,name:'근음 하나 · 4박 길게',pat:[1,0],pool:'root',how:'불기 마디 첫 박에 화면의 근음을 4박 길게. 쉬는 마디엔 숨 쉬고 다음 음 운지 준비.',pass:'두 바퀴 연속 첫 박에 맞춰 들어가면',tr:['chicken','popbb','cliffbb']},
  {n:3,name:'3음 하나 · 코드 색깔',pat:[1,0],pool:'third',how:'근음 대신 3음. 같은 반주가 밝게(장조)·어둡게(단조) 들리는 음이에요.',pass:'두 바퀴 연속, 3음이 반주랑 안 부딪히면',tr:['popbb','popc','cliffbb']},
  {n:4,name:'코드음 2~3개',pat:[1,0],pool:'chord',how:'첫 음은 3음이나 근음, 나머지는 화면의 코드음(1·3·5·7) 아무거나 2~3개.',pass:'두 바퀴 연속 코드음만으로 말이 되면',tr:['popbb','cliffbb','gmin']},
  {n:5,name:'1마디 말하고 3마디 듣기',pat:[1,0,0,0],pool:'chord',how:'3~4음짜리 한 마디. 첫 음은 코드음, 사이 음은 음계 음. 3마디는 듣기만.',pass:'두 바퀴 연속 첫 음이 코드음에 닿으면',tr:['cliffbb','tcdg','gmin']},
  {n:6,name:'2마디 말하고 2마디 듣기',pat:[1,1,0,0],pool:'chord',how:'두 마디로 늘려요. 둘째 마디 끝 음은 다음 코드의 닿을 음(→ 표시)으로.',pass:'두 바퀴 연속, 끝 음이 다음 코드에 닿으면',tr:['tcdg','cmin','iivi']},
  {n:7,name:'프레이즈 얹기 (합주 탭 7개)',pat:[1,1,0,0],pool:'phr',how:'합주 탭에서 고른 프레이즈(받은 안내·질문-대답 등)를 이 반주 키로 옮겨 보여 줘요.',pass:'고른 프레이즈를 두 바퀴 끊지 않고',tr:['popbb','tcdg','iivi']},
  {n:8,name:'4마디 말하고 4마디 듣기',pat:[1,1,1,1,0,0,0,0],pool:'chord',how:'4마디 질문 → 4마디 쉬기. 색소폰이랑 하면 쉬는 4마디가 색소폰 차례.',pass:'두 바퀴 연속 4마디를 끝까지 이으면',tr:['tcdg','quist','iivibos']},
  {n:9,name:'3마디 불고 1마디 숨',pat:[1,1,1,0],pool:'chord',how:'쉬는 곳을 줄여요. 4마디째는 숨 쉬고 다음 첫 음 준비.',pass:'두 바퀴 연속 숨 마디에서만 쉬면',tr:['quist','fblues','bluebossa']},
  {n:10,name:'한 바퀴 다 · 내가 정하기',pat:[1],pool:'chord',how:'쉬는 곳은 내가 정해요. 한 바퀴(12·16·32마디) 끊지 않고, 끝은 으뜸음으로.',pass:'곡 한 바퀴를 끊지 않고 끝내면',tr:['bluebossa','autumn','summer']},
];
const MAP=[
  ['귀 열기','1','코드 바뀌는 곳 듣기','한 코드 → 4코드 → 블루스'],
  ['한 음으로 들어가기','2–3','근음 → 3음, 첫 박에 정확히','한 코드 · 4코드 · 느린 블루스'],
  ['코드음으로 말하기','4–5','코드음 2~3개, 1마디 말하고 3마디 듣기','4코드 · 블루스 · 마이너'],
  ['프레이즈 늘리기','6–8','2마디 → 프레이즈 7개 → 4마디, 끝 음은 다음 코드에','블루스 · 투파이브'],
  ['한 바퀴 이어 가기','9–10','쉬는 곳 줄이기 → 곡 한 바퀴','재즈 블루스 · Blue Bossa · Autumn Leaves · Summertime'],
];
const Y=()=>{const j=P().jam;if(!j.yt||typeof j.yt!=='object')j.yt={};const y=j.yt;y.tr=y.tr||'chicken';y.step=y.step||1;y.pass=y.pass||{};y.adj=y.adj||{};y.custom=y.custom||[];if(y.cue==null)y.cue=true;if(y.duo==null)y.duo=false;y.max=Math.max(y.max||1,y.step);return y};
const allTr=()=>TR.concat(Y().custom||[]);
const trNow=()=>allTr().find(t=>t.id===Y().tr)||TR[0];
const stNow=()=>ST[Math.min(ST.length,Math.max(1,Y().step))-1];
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
  d.jam.push({t:Date.now(),mode:'yt',yt:true,label:`유튜브 반주 ${r.st}단계 · ${tr.ttl}`,min:Math.round(sec/60*10)/10,bpm:Math.round(tr.bpm),rounds:Math.floor(r.bars.size/L),good:0,step:r.st,pass:!!Y().pass[r.st],ph:r.ph||0,uniq:r.sigs?r.sigs.size:0});save()}

/* ---------- 지금 마디 정보 ---------- */
function barInfo(tr,abs){const B=bars(tr),L=B.length,fi=((abs%L)+L)%L,st=stNow(),pat=st.pat,play=pat[((abs%pat.length)+pat.length)%pat.length]===1;
  return {fi,L,B,cur:B[fi],next:B[(fi+1)%L],play,st}}
function halfChord(cur,frac){return cur.length>1&&frac>=0.5?cur[1]:cur[0]}
function chipsHTML(c,hit,showScale){const t=ct(c);return `<div class="chipsN">${t.map(x=>{const m=place(x.pc,hit?hit.m:67);return `<span class="${hit&&x.pc===hit.pc?'hit':''}">${esc(x.name)}<small>${esc(x.role)} · ${fg(m)}</small></span>`}).join('')}</div>${showScale?`<div class="hint" style="text-align:center">사이 음(음계): ${sc(c).map(x=>esc(x.name)).join(' ')}</div>`:''}`}
/* 프레이즈(합주 탭) 를 이 반주 으뜸음으로 옮김: 장조·도미넌트 = 으뜸음, 단조 = 나란한조(단3도 위) */
function phrShift(tr){const t=tonicW(tr);const base=t.minor?(t.pc+3)%12:t.pc;let s=base>6?base-12:base;return s}
function phrHTML(tr,abs){const pr=window.__pr;if(!pr||!pr.PHR)return '';const PHR=pr.PHR,d=P().jam.duo,Pp=PHR.find(p=>p.id===d.phr)||PHR[0];
  const st=stNow(),pat=st.pat;let k=0,i=abs;while(k<64&&pat[((i-1)%pat.length+pat.length)%pat.length]===1){i--;k++} // 이번 불기 덩어리 안에서 몇 번째 마디
  const pi=k%Pp.bars.length,bar=Pp.bars[pi];let sh=phrShift(tr);const ns=Pp.bars.flat().filter(e=>e[0]!=null).map(e=>60+e[0]);if(Math.max(...ns)+sh>77&&Math.min(...ns)+sh-12>=55)sh-=12;else if(Math.min(...ns)+sh<55)sh+=12;
  return `<div class="ph" style="font-size:14px"><b>프레이즈 ${pi+1}/${Pp.bars.length}마디</b> <span class="mute">${esc(Pp.name)}</span></div><div class="pb big">${bar.map(([o,du])=>o==null?`<span class="r" style="flex:${du}">쉼</span>`:`<span class="${60+o+sh>=72?'hi':''}" style="flex:${du}">${esc(pnm(60+o+sh))}<small>${fg(60+o+sh)}</small></span>`).join('')}</div>`}
const PCN=['도','도♯','레','미♭','미','파','파♯','솔','라♭','라','시♭','시'];
const pnm=m=>PCN[((m%12)+12)%12];

let LASTK='';
function paintLive(force){const root=$('#ytRoot');if(!root)return;const tr=trNow(),vt=vtime();const live=$('#ytLive');if(!live)return;
  if(vt==null){if(force||LASTK!=='idle'){LASTK='idle';live.innerHTML=idleHTML(tr)}return}
  const p=posAt(tr,vt),bs=barSec(tr);
  if(p.abs<0){const beatsLeft=Math.ceil(-p.t/(bs/(tr.beats||4)));const k='pre'+beatsLeft;if(k!==LASTK){LASTK=k;const bi=barInfo(tr,0),c=bi.cur[0],f=firstNote(c,poolFor(bi.st));
      live.innerHTML=`<div class="turn both">곧 1마디 · ${beatsLeft}박 남음</div><div class="sub">첫 코드 <b>${esc(chordName(c))}</b> <span class="mute">(영상 ${esc(c.sym)})</span>${bi.play&&bi.st.pool!=='none'?` · 첫 음 <b>${esc(hiLo(f.m,f.name))}</b> ${fg(f.m)}`:''}</div>`}
    paintBeats(-1);return}
  if(RUNLOG)RUNLOG.bars.add(p.abs);
  const bi=barInfo(tr,p.abs),c=halfChord(bi.cur,p.frac),st=bi.st,pool=poolFor(st);
  const nextAbs=p.abs+1,nb=barInfo(tr,nextAbs),nc=nb.cur[0];
  const k=`${p.abs}:${c.sym}:${st.n}:${Y().duo}:${P().jam.duo.phr}`;
  if(k!==LASTK||force){LASTK=k;
    const f=firstNote(c,pool),gd=guide(bi.cur[bi.cur.length-1],nc,f.m);
    const left=(()=>{let n=0;const pt=st.pat;for(let i=p.abs;n<64;i++){if((pt[((i%pt.length)+pt.length)%pt.length]===1)!==bi.play)break;n++}return n})();
    const rest=Y().duo?'색소폰 차례':'쉬기 · 듣기';
    const turn=st.pool==='none'?`<div class="turn both">듣기 · 코드 바뀌는 곳에 끄덕</div>`:bi.play?`<div class="turn me">불기 · ${left}마디${left===1?' (마지막)':''}</div>`:`<div class="turn app">${rest} · ${left}마디</div>`;
    let body='';
    if(st.pool==='none')body=`<div class="ychord">${esc(chordName(c))}</div><div class="sub">다음 ${esc(chordName(nc))}${nc.pc!==c.pc||nc.q!==c.q?' · 바뀜':' · 그대로'}</div>`;
    else if(bi.play){
      body=`<div class="ychord">${esc(chordName(c))} <small class="mute">영상 ${esc(c.sym)}</small></div>`+
        (pool==='phr'?phrHTML(tr,p.abs):`<div class="yfirst">${p.beat<=1?'첫 음':'코드음'} <b>${esc(hiLo(f.m,f.name))}</b> <small>${esc(f.role)} · ${fg(f.m)}</small></div>${pool==='root'||pool==='third'?'':chipsHTML(c,f,false)}`)+
        (gd&&(left===1||nc.pc!==c.pc)?`<div class="sub">끝 음 → 다음 <b>${esc(chordName(nc))}</b>: ${esc(gd.from.name)} → <b>${esc(gd.to.name)}</b> (${gd.to.role}${gd.d===0?', 그대로':gd.d<=2?`, ${gd.d===1?'반음':'온음'} 이동`:''})</div>`:'');
    } else {
      const nf=nb.play?firstNote(nc,pool):null;
      body=`<div class="ychord dim">${esc(chordName(c))}</div><div class="sub">${nb.play?`다음 불기: <b>${esc(chordName(nc))}</b> 첫 음 <b>${esc(hiLo(nf.m,nf.name))}</b> ${fg(nf.m)}`:'들으면서 코드 바뀌는 곳 세기'}</div>`;
    }
    live.innerHTML=`${turn}<div class="sub">${bi.fi+1}/${bi.L}마디 · ${esc(st.n+'. '+st.name)}</div>${body}<div class="beats" id="ytBeats">${'<i></i>'.repeat(tr.beats||4)}</div>`;
  }
  paintBeats(p.beat);cue(tr,p,vt);
}
function poolFor(st){return st.pool}
function paintBeats(b){const el=$('#ytBeats');if(!el)return;el.querySelectorAll('i').forEach((x,i)=>{x.classList.toggle('on',i===b);x.classList.toggle('acc',i===0)})}
/* 첫 음 미리 듣기: 쉬는 마디 마지막 박에, 다음 불기 마디 첫 음을 작게 */
function cue(tr,p,vt){if(!Y().cue||!ctx||!playing())return;const st=stNow();if(st.pool==='none'||st.pool==='phr')return;const bpb=tr.beats||4;if(p.beat!==bpb-1)return;
  const key=p.abs+':'+tr.id;if(CUE.done.has(key))return;CUE.done.add(key);if(CUE.done.size>200)CUE.done=new Set([key]);
  const bi=barInfo(tr,p.abs),nb=barInfo(tr,p.abs+1);if(!nb.play||(bi.play&&st.pat.length>1))return;
  const c=nb.cur[0],f=firstNote(c,st.pool),bs=barSec(tr)/bpb,start=ctx.currentTime+0.02;
  try{const out=ctx.createGain();out.gain.value=0.6;out.connect(ctx.destination);tone(f.m,2,start,Math.min(0.5,bs*0.6),0.16,[out]);setTimeout(()=>out.disconnect(),2000)}catch(e){}}
function idleHTML(tr){const B=bars(tr),c=B[0][0],st=stNow(),f=firstNote(c,st.pool);
  return `<div class="turn both">${esc(st.n+'. '+st.name)}</div><div class="sub">${esc(st.how)}</div><div class="ychord">${esc(chordName(c))} <small class="mute">영상 ${esc(c.sym)}</small></div>${st.pool==='none'?'':`<div class="yfirst">첫 음 <b>${esc(hiLo(f.m,f.name))}</b> <small>${esc(f.role)} · ${fg(f.m)}</small></div>`}<div class="beats" id="ytBeats">${'<i></i>'.repeat(tr.beats||4)}</div>`}
function paintBtns(){const b=$('#ytPlay');if(b){const on=playing();b.textContent=on?'■ 멈춤':'▶ 재생';b.style.background=on?'#1d1d1b':'';b.style.borderColor=on?'#1d1d1b':''}}

/* ---------- 내 프레이즈 기록 (마이크): 분 음을 잡아 프레이즈마다 모양을 나누고, 덜 써 본 모양을 다음 도전으로 ---------- */
const DIM={
  start:{l:'시작 음',o:['근음','3음','5음','7음','음계 음']},
  pos:{l:'들어가는 곳',o:['첫 박','쉬고 들어감','엇박']},
  contour:{l:'모양',o:['올라감','내려감','산','골짜기','같은 음 반복','지그재그','긴 음 하나']},
  rhythm:{l:'리듬',o:['긴 음','4분음표','8분음표','섞음']},
  len:{l:'길이',o:['1~2음','3~4음','5~7음','8음 이상']},
  rel:{l:'앞 프레이즈와',o:['새 모양','반복','옮김','리듬 같고 음 바꿈']},
};
const TIP={'근음':'근음에서 시작','3음':'3음에서 시작','5음':'5음에서 시작','7음':'7음에서 시작','음계 음':'코드음 말고 음계 음에서 시작해 코드음으로 내려앉기',
  '첫 박':'첫 박에 바로 들어가기','쉬고 들어감':'1박 쉬고 2박째에 들어가기','엇박':'박 사이(엇박, "그리고")에서 들어가기',
  '올라감':'올라가는 모양','내려감':'위에서 내려오는 모양','산':'올라갔다 내려오기','골짜기':'내려갔다 올라오기','같은 음 반복':'한 음을 리듬만 바꿔 반복','지그재그':'위아래로 번갈아(지그재그)','긴 음 하나':'긴 음 하나로만 말하기',
  '긴 음':'긴 음 위주로 천천히','4분음표':'한 박에 한 음씩','8분음표':'8분음표(따다 따다)로','섞음':'긴 음 + 짧은 음 섞기',
  '1~2음':'딱 1~2음으로 짧게','3~4음':'3~4음짜리 한 마디','5~7음':'5~7음으로 조금 길게','8음 이상':'8음 이상 길게 이어 가기',
  '새 모양':'처음 해 보는 모양','반복':'방금 프레이즈를 똑같이 한 번 더(반복)','옮김':'같은 모양을 한 칸 위·아래로 옮기기','리듬 같고 음 바꿈':'리듬은 그대로, 음만 바꾸기'};
/* 단계별로 도전에 쓸 수 있는 칸 */
const ALLOW={2:{pos:1,rhythm:['긴 음','4분음표']},3:{pos:1,rhythm:['긴 음','4분음표']},4:{start:['근음','3음','5음','7음'],pos:1,contour:['올라감','내려감','산','같은 음 반복'],len:['1~2음','3~4음'],rhythm:['긴 음','4분음표','섞음']}};
function allowOpts(dim){const n=stNow().n;if(n<=1)return [];const a=ALLOW[n];if(!a)return DIM[dim].o;const v=a[dim];if(!v)return [];return v===1?DIM[dim].o:v}
const MIC={on:false,noise:[],thr:0.012,pend:null,last:null,gap:0,notes:[],lastV:-1,res:null};
const phList=()=>{const y=Y();y.ph=Array.isArray(y.ph)?y.ph:[];return y.ph};
function counts(list){const c={};for(const k in DIM){c[k]={};for(const o of DIM[k].o)c[k][o]=0}for(const p of list)for(const k in DIM)if(p[k]!=null&&c[k][p[k]]!=null)c[k][p[k]]++;return c}
function challenge(){const c=counts(phList().slice(-60));let best=null;let i=0;for(const k in DIM){for(const o of allowOpts(k)){if(k==='rel'&&o==='새 모양')continue;const v=c[k][o]+Math.random()*0.9;i++;if(best==null||v<best.v)best={k,o,v}}}
  return best?{dim:best.k,opt:best.o,txt:TIP[best.o]||best.o}:null}
let CH=null;
function micPitch(){if(!micAn||!ctx)return null;const fr=detect();if(fr.f>130&&fr.f<1400&&fr.cl>0.82&&fr.rms>MIC.thr){const mf=69+12*Math.log2(fr.f/440)+2;return {m:Math.round(mf),rms:fr.rms}}return {m:null,rms:fr.rms}}
function micFeed(tr,vt){if(!MIC.on||!micAn||BT.on)return;const p=micPitch();if(!p)return;const pos=posAt(tr,vt);if(pos.abs<0)return;const bi=barInfo(tr,pos.abs);
  MIC.noise.push(p.rms);if(MIC.noise.length>400)MIC.noise.shift();if(MIC.noise.length>40){const a=[...MIC.noise].sort((x,y)=>x-y);MIC.thr=Math.max(0.008,a[Math.floor(a.length*0.3)]*3)}
  const t=pos.t,bsb=barSec(tr)/(tr.beats||4);
  if(p.m!=null){if(MIC.pend&&MIC.pend.m===p.m){MIC.pend.n++;if(MIC.pend.n===2){const L=MIC.last;if(L&&L.m===p.m&&MIC.gap<2&&t-L.end<0.12)L.end=t;else{const n={m:p.m,t:MIC.pend.t,end:t};MIC.notes.push(n);MIC.last=n}}else if(MIC.last&&MIC.last.m===p.m)MIC.last.end=t}
    else MIC.pend={m:p.m,t,n:1};MIC.gap=0;MIC.lastV=t}
  else{MIC.gap++;MIC.pend=null}
  if(MIC.notes.length&&t-MIC.lastV>Math.max(0.9*bsb,bi.play?0.9*bsb:0.35))phraseEnd(tr)}
function roleOf(tr,m,t){const bs=barSec(tr),abs=Math.floor(t/bs),bi=barInfo(tr,abs),c=halfChord(bi.cur,(t-abs*bs)/bs),pc=((m%12)+12)%12;const x=ct(c).find(z=>z.pc===pc);if(x)return {r:x.deg===1?'근음':x.deg===3?'3음':x.deg===5?'5음':'7음',c,name:x.name};const s=sc(c).find(z=>z.pc===pc);return {r:s?'음계 음':'밖',c,name:s?s.name:spellPc((c.li+1)%7,pc)}}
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
  const rec={d:today(),t:Date.now(),tr:tr.id,st:stNow().n,names:ns.map(n=>roleOf(tr,n.m,n.t).name),m0:ms[0],sig,rq,start:st.r==='밖'?null:st.r,pos,contour,rhythm,len,rel,end:er.r};
  const list=phList();list.push(rec);if(list.length>400)list.splice(0,list.length-400);
  const hitCh=CH&&rec[CH.dim]===CH.opt;MIC.res={rec,hit:hitCh,was:CH};if(RUNLOG){RUNLOG.ph=(RUNLOG.ph||0)+1;RUNLOG.sigs=RUNLOG.sigs||new Set();RUNLOG.sigs.add(rec.contour+'|'+rec.rhythm+'|'+rec.start+'|'+rec.pos)}
  CH=challenge();save();paintPh();const card=$('#ytPhCard');if(card)card.outerHTML=phCardHTML()}
function phTags(p){return [p.start&&`${p.start} 시작`,p.pos,p.contour,p.rhythm,p.rel].filter(Boolean)}
function paintPh(){const el=$('#ytPh');if(!el)return;if(!MIC.on||BT.on){el.innerHTML='';return}if(!CH)CH=challenge();const r=MIC.res;
  el.innerHTML=`${r?`<div class="yres">방금: <b>${esc(r.rec.names.join(' '))}</b><br><span class="mute">${phTags(r.rec).map(esc).join(' · ')}${r.rec.end&&r.rec.end!=='밖'?` · 끝 ${esc(r.rec.end)}`:''}</span>${r.was?` ${r.hit?'<b class="good">도전 성공</b>':'<span class="mute">(도전과 다름)</span>'}`:''}</div>`:'<div class="yres mute">불기 마디에 불면 프레이즈마다 여기에 기록돼요.</div>'}
  ${CH?`<div class="ych">다음 도전: <b>${esc(CH.txt)}</b></div>`:''}`}
function phCardHTML(){const all=phList(),td=all.filter(p=>p.d===today()),c=counts(all.slice(-60)),shapes=new Set(all.slice(-60).map(p=>p.contour+'|'+p.rhythm+'|'+p.start+'|'+p.pos));
  return `<div class="card" id="ytPhCard"><h2>내 프레이즈 기록 <span class="mute" style="font-weight:400">오늘 ${td.length}개 · 최근 60개 중 모양 ${shapes.size}가지</span></h2>
  <div class="hint">마이크로 분 음을 잡아 프레이즈(쉼으로 나뉜 한 덩어리)마다 시작 음·들어가는 곳·모양·리듬·길이를 나눠요. 숫자가 0인 칸이 다음 도전으로 나와요. 유선 이어폰이면 반주 소리를 내 소리로 잘못 듣는 일이 줄어요.</div>
  ${Object.keys(DIM).map(k=>`<div class="ydim"><span class="mute">${DIM[k].l}</span>${DIM[k].o.map(o=>`<span class="ytag ${c[k][o]?'':'zero'}">${esc(o)} <b>${c[k][o]}</b></span>`).join('')}</div>`).join('')}
  ${all.length?`<div class="hint" style="margin-top:8px">최근</div>${all.slice(-6).reverse().map(p=>`<div class="yrow"><b>${esc(p.names.join(' '))}</b> <span class="mute">${phTags(p).map(esc).join(' · ')}</span></div>`).join('')}`:''}
  ${all.length?`<div class="opts"><button class="chip" data-yphclr="1">기록 지우기</button></div>`:''}</div>`}
function formulaHTML(){return `<details class="card"><summary><b>프레이즈 공식</b> <span class="mute">동기 → 반복 → 바꾸기 → 내려앉기</span></summary>
  <ol class="ymapl">
  <li><b>동기 하나</b>: 3~4음짜리 짧은 말. 첫 음은 코드음(3음이 제일 무난).</li>
  <li><b>반복</b>: 똑같이 한 번 더. 듣는 사람이 "아, 이게 주제구나" 하고 알아들어요.</li>
  <li><b>한 가지만 바꾸기</b>: 음 / 리듬 / 들어가는 곳 / 방향 / 길이 중 딱 하나. (리듬 같고 음 바꿈, 한 칸 옮김, 거꾸로, 끝 음만 바꿈)</li>
  <li><b>내려앉기</b>: 끝 음은 코드음. 코드가 바뀌는 곳이면 다음 코드의 닿을 음(→)으로, 반음·온음 이동.</li>
  <li><b>쉼도 프레이즈</b>: 분 만큼 쉬어요(2마디 불면 2마디 쉼). 쉬는 동안 다음 첫 음을 들어요.</li>
  <li><b>질문과 대답</b>: 질문은 5음·7음처럼 열린 음에서 멈추고, 대답은 근음·3음으로 닫아요.</li></ol>
  <div class="hint">예 (도7 두 마디): 미 솔 시♭ (쉼) | 미 솔 시♭ <b>라</b> → 반복하고 끝 음만 바꿈. 파7로 넘어가면 시♭ → 라(파7의 3음), 반음 이동.</div></details>`}

/* ---------- 화면 ---------- */
function chartHTML(tr){const B=bars(tr),st=stNow();let prevM=67;
  const cells=B.map((bar,i)=>{const nx=B[(i+1)%B.length][0];const f=firstNote(bar[0],st.pool==='root'?'root':'third',prevM);const gd=guide(bar[bar.length-1],nx,f.m);prevM=f.m;
    return `<button class="ycell" data-ybar="${i}"><span class="mute">${i+1}</span><b>${bar.map(c=>esc(chordName(c))).join(' · ')}</b><span>첫 ${esc(f.name)}${gd&&(nx.pc!==bar[bar.length-1].pc||nx.q!==bar[bar.length-1].q)?` → ${esc(gd.to.name)}`:''}</span></button>`}).join('');
  return `<div class="card"><h2>코드표 · 마디마다 첫 음</h2><div class="hint">트럼펫 음 이름. "첫"은 그 마디 첫 박에 넣기 좋은 음(3음), "→"는 코드가 바뀔 때 끝 음으로 닿을 음(다음 코드 3음·7음 중 가장 가까운 것). 칸을 누르면 그 코드음을 들려줘요.</div><div class="ygrid">${cells}</div></div>`}
function ladderHTML(){const y=Y();return `<div class="card"><h2>잼 단계 <span class="mute" style="font-weight:400">지금 ${y.step} · 통과 ${Object.keys(y.pass).length}/10</span></h2>
  ${ST.map(s=>`<div class="lvl ${s.n===y.step?'on':''} ${y.pass[s.n]&&s.n!==y.step?'done':''}"><span class="n">${s.n}</span><div class="t"><b>${esc(s.name)}</b><span class="mute">${esc(s.how)}</span><span class="mute" style="display:block">통과: ${esc(s.pass)}${y.pass[s.n]?` · ✓ ${esc(y.pass[s.n])}`:''}</span><span class="mute" style="display:block">반주: ${s.tr.map(id=>{const t=TR.find(x=>x.id===id);return t?`<a href="#" data-ytr="${id}">${esc(lab(t))}</a>`:''}).join(' · ')}</span></div><button class="chip" data-yst="${s.n}">${s.n===y.step?'지금':'이걸로'}</button></div>`).join('')}</div>`}
const short=t=>t.replace(/\s*\(.*?\)\s*/g,' ').replace(/\s+·.*$/,'').trim();
const lab=t=>t.s||short(t.ttl);
function mapHTML(){return `<details class="card ymap"><summary><b>잼 학습 지도</b> <span class="mute">5구간 · 10단계</span></summary>
  <div class="hint">하루 15분: 2분 듣기(1단계) → 10분 지금 단계 → 3분 한 단계 아래로 편하게 끝내기. 통과하면 다음 날 다음 단계, 하루 한 단계까지.</div>
  <ol class="ymapl">${MAP.map(m=>`<li><b>${esc(m[0])}</b> <span class="mute">${m[1]}단계</span><br>${esc(m[2])}<br><span class="mute">반주: ${esc(m[3])}</span></li>`).join('')}</ol>
  <div class="hint">화성악은 세 가지만: ① 코드음(근음·3음·5음·7음) ② 첫 음은 코드음(특히 3음) ③ 코드가 바뀌면 끝 음을 다음 코드의 가까운 코드음으로. 앱이 코드표마다 계산해 보여 줘요. 텐션·대리코드는 10단계 뒤에.</div></details>`}
function trListHTML(){const y=Y(),cur=trNow();const groups={};for(const t of allTr())(groups[t.g]=groups[t.g]||[]).push(t);
  return `<div class="card"><h2>반주 고르기 <span class="mute" style="font-weight:400">${allTr().length}개</span></h2>
  ${Object.keys(G).filter(g=>groups[g]).map(g=>`<div class="ytg"><div class="mute" style="font-size:13px;margin-top:6px">${G[g]}</div><div class="opts">${groups[g].map(t=>`<button class="chip ${t.id===cur.id?'on':''}" data-ytr="${t.id}">${esc(lab(t))} <span class="mute">${Math.round(t.bpm)}</span></button>`).join('')}</div></div>`).join('')}
  <div class="hint">${esc(cur.ttl)} · ${esc(cur.by||'')} · 템포 ${Math.round(cur.bpm)} · ${cur.form.length}마디 한 바퀴 · 트럼펫 키 ${esc(keyName(cur))} · ${cur.ok==='high'?'시작점·코드 들어서 확인함':cur.ok==='mid'?'시작점 확인, 코드 일부 추정':'직접 넣은 반주'}</div>
  ${cur.note?`<div class="hint">${esc(cur.note)}</div>`:''}
  <div class="opts"><a class="chip" href="https://www.youtube.com/watch?v=${esc(cur.vid)}" target="_blank" rel="noopener">유튜브에서 열기</a>${cur.g==='mine'?`<button class="chip" data-ydel="${cur.id}">이 반주 지우기</button>`:''}</div></div>`}
function keyName(tr){const t=tonicW(tr);return spellPc(t.li??0,t.pc)+(t.minor?' 마이너':'')}
function addHTML(){return `<details class="card"><summary><b>내 반주 넣기</b> <span class="mute">유튜브 주소 + 코드</span></summary>
  <div class="hint">영상 설명에 적힌 코드를 그대로(실음) 넣으면, 트럼펫 음으로 바꿔서 마디마다 첫 음을 찾아 줘요. 마디는 | 로 나누고, 한 마디에 코드 두 개면 공백으로.</div>
  <input id="yaUrl" placeholder="유튜브 주소" style="width:100%;margin:4px 0">
  <input id="yaTtl" placeholder="이름 (예: 느린 블루스 Eb)" style="width:100%;margin:4px 0">
  <textarea id="yaForm" rows="3" placeholder="Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Eb7 | Bb7 | Bb7 | F7 | Eb7 | Bb7 | F7" style="width:100%;margin:4px 0"></textarea>
  <div class="row"><input id="yaBpm" type="number" inputmode="decimal" placeholder="템포 (예: 70)" style="flex:1"><button class="pri" data-yadd="1">넣기</button></div>
  <div class="hint">넣은 뒤 재생하고, 반주 1마디가 시작될 때 "지금 1마디"를 한 번 누르면 맞춰져요.</div></details>`}
function shell(modeSeg){return `${modeSeg}<div id="ytRoot">
  <div class="stage2"><div class="ytbox"><div id="ytPlayer"></div></div><div id="ytMsg" class="hint"></div><div id="ytLive"></div><div id="ytPh"></div>
    <div class="row" style="margin-top:8px"><button class="pri" id="ytPlay" data-yplay="1" style="flex:1;padding:13px;font-size:16px;border-radius:14px">▶ 재생</button><button class="chip" data-yfrom="1">1마디 전부터</button></div>
    <div class="opts"><button class="chip" data-ysync="1">지금 1마디</button><button class="chip" data-ynud="-1">화면이 늦어요</button><button class="chip" data-ynud="1">화면이 빨라요</button>
      <button class="chip" data-ycue="1" id="ytCue"></button><button class="chip" data-yduo="1" id="ytDuo"></button><button class="chip" data-ymic="1" id="ytMic"></button><button class="chip btLbl ${BT.on?'on':''}" data-bt="1">${btLabel()}</button></div>
    <div class="row" style="margin-top:4px"><button class="chip" data-ypass="1" id="ytPass" style="flex:1"></button></div><div class="hint" id="ytSyncTxt"></div></div>
  <div id="ytCards"></div></div>`}
function cardsHTML(){const tr=trNow();return phCardHTML()+trListHTML()+ladderHTML()+chartHTML(tr)+formulaHTML()+mapHTML()+addHTML()}
function paintOpts(){const y=Y(),tr=trNow();const ps=$('#ytPass');if(ps){const st=stNow();ps.textContent=y.pass[st.n]?`✓ ${st.n}단계 통과함 (${y.pass[st.n]}) · 다시 통과로 다음 단계`:`✓ ${st.n}단계 통과: ${st.pass} → 다음 단계`}const c=$('#ytCue');if(c){c.classList.toggle('on',y.cue);c.textContent=`첫 음 미리 듣기 ${y.cue?'켬':'끔'}`}const mc=$('#ytMic');if(mc){const on=Y().mic&&!BT.on;mc.classList.toggle('on',on);mc.textContent=BT.on?'프레이즈 기록: 블루투스 끄면 됨':on?(MIC.on?'프레이즈 기록 켬 (마이크)':'프레이즈 기록 켬 · 재생하면 시작'):'프레이즈 기록 끔'}paintPh();const d=$('#ytDuo');if(d){d.classList.toggle('on',y.duo);d.textContent=y.duo?'쉬는 마디 = 색소폰 차례':'혼자 연습'}
  const s=$('#ytSyncTxt');if(s){const a=y.adj[tr.id]||0;s.textContent=`마디가 소리와 어긋나면: 반주 1마디가 시작될 때 "지금 1마디"를 한 번. 조금씩 밀리면 "화면이 늦어요/빨라요"(반 박씩).${a?` (지금 ${a>0?'+':''}${a.toFixed(2)}초 맞춤)`:''}${BT.on?' 블루투스라 화면을 0.2초 늦춰 보여 줘요.':''}`}}
window.ytPause=function(){try{if(playing())YP.pauseVideo()}catch(e){}};
window.renderJamYT=function(el,modeSeg){const pr=window.__pr;if(pr&&pr.JR)pr.jamStop();
  if(!el.querySelector('#ytRoot')){el.innerHTML=shell(modeSeg);LASTK=''}
  else{const seg=el.querySelector('.seg');if(seg){const t=document.createElement('div');t.innerHTML=modeSeg;seg.replaceWith(t.firstElementChild)}}
  $('#ytCards').innerHTML=cardsHTML();paintOpts();makePlayer();paintLive(true);paintBtns()};

function rerender(){const el=$('#paneJam');if(!el)return;const pr=window.__pr;if(pr&&pr.renderJam)pr.renderJam()}
function selectTrack(id){const y=Y();if(y.tr===id)return;const prev=y.tr;y.tr=id;save();const tr=trNow();LASTK='';
  if(YP&&YREADY){try{YP.cueVideoById({videoId:tr.vid,startSeconds:Math.max(0,t0Of(tr)-barSec(tr)-1)})}catch(e){}}
  $('#ytCards').innerHTML=cardsHTML();paintOpts();paintLive(true);toast(`반주: ${lab(tr)}`,()=>selectTrack(prev))}
function previewChord(c){audioOn();setTimeout(()=>{if(!ctx)return;const out=ctx.createGain();out.connect(ctx.destination);let t=ctx.currentTime+0.05;const ts=ct(c);let near=62;
  ts.forEach(x=>{const m=place(x.pc,near);near=m+2;tone(m,2,t,0.32,0.22,[out]);t+=0.36});setTimeout(()=>out.disconnect(),3000)},60)}
document.addEventListener('click',e=>{const el=e.target.closest('#ytRoot [data-yplay],#ytRoot [data-yfrom],#ytRoot [data-ysync],#ytRoot [data-ynud],#ytRoot [data-ycue],#ytRoot [data-yduo],#ytRoot [data-ytr],#ytRoot [data-yst],#ytRoot [data-ybar],#ytRoot [data-yadd],#ytRoot [data-ydel],#ytRoot [data-ypass],#ytRoot [data-ymic],#ytRoot [data-yphclr]');if(!el)return;
  const d=el.dataset,y=Y(),tr=trNow();if(el.tagName==='A')e.preventDefault();
  if(d.yplay){audioOn();if(!YP||!YREADY){toast('영상 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.');makePlayer();return}if(playing())YP.pauseVideo();else{if((YP.getCurrentTime()||0)<1)YP.seekTo(Math.max(0,t0Of(tr)-barSec(tr)),true);YP.playVideo()}return}
  if(d.yfrom){audioOn();if(!YP||!YREADY)return;const vt=vtime()||0,p=posAt(tr,vt),L=tr.form.length;const k=Math.max(0,Math.floor(p.abs/L))*L;YP.seekTo(Math.max(0,t0Of(tr)+k*barSec(tr)-barSec(tr)),true);YP.playVideo();CUE.done=new Set();return}
  if(d.ysync){const vt=vtime();if(vt==null){toast('재생 중에 눌러 주세요.');return}const prev=y.adj[tr.id]||0;const bs=barSec(tr),L=tr.form.length,ref=vt-(BT.on?BTLAG:0);
    // 누른 순간 = 폼 1마디 시작. 이미 맞던 바퀴 중 가장 가까운 것으로.
    const k=Math.round((ref-tr.t0-prev)/(bs*L));y.adj[tr.id]=ref-tr.t0-k*bs*L;
    save();LASTK='';paintOpts();toast('여기를 1마디로 맞췄어요',()=>{y.adj[tr.id]=prev;save();paintOpts()});return}
  if(d.ynud){const bs=barSec(tr)/(tr.beats||4);y.adj[tr.id]=(y.adj[tr.id]||0)+(+d.ynud)*bs/2;save();LASTK='';paintOpts();return}
  if(d.ymic){if(BT.on){toast('블루투스 모드라 마이크를 안 써요. 블루투스를 끄고 유선 이어폰이나 폰 스피커로 해 주세요.');return}y.mic=!y.mic;save();if(y.mic)micStart();else{MIC.on=false;releaseMic(false)}paintOpts();return}
  if(d.yphclr){const bak=phList().slice();y.ph=[];MIC.res=null;CH=null;save();$('#ytCards').innerHTML=cardsHTML();paintOpts();toast('프레이즈 기록을 지웠어요',()=>{y.ph=bak;save();$('#ytCards').innerHTML=cardsHTML();paintOpts()});return}
  if(d.ycue){y.cue=!y.cue;save();paintOpts();return}
  if(d.yduo){y.duo=!y.duo;save();paintOpts();LASTK='';paintLive(true);return}
  if(d.ytr){selectTrack(d.ytr);return}
  if(d.yst){const prev=y.step;y.step=+d.yst;CH=null;y.max=Math.max(y.max||1,y.step);save();$('#ytCards').innerHTML=cardsHTML();paintOpts();LASTK='';paintLive(true);toast(`${y.step}단계: ${stNow().name}`,()=>{y.step=prev;save();$('#ytCards').innerHTML=cardsHTML();paintLive(true)});return}
  if(d.ypass){const n=y.step,prev=y.step;y.pass[n]=today().slice(5).replace('-','/');if(n<ST.length)y.step=n+1;y.max=Math.max(y.max||1,y.step);save();$('#ytCards').innerHTML=cardsHTML();paintOpts();LASTK='';paintLive(true);
    toast(n<ST.length?`${n}단계 통과! 다음: ${stNow().name}`:'10단계까지 통과!',()=>{delete y.pass[n];y.step=prev;save();$('#ytCards').innerHTML=cardsHTML();paintLive(true)});return}
  if(d.ybar){const b=bars(tr)[+d.ybar];if(b)previewChord(b[0]);return}
  if(d.yadd){const url=($('#yaUrl').value||'').trim(),m=/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url)||/^([\w-]{11})$/.exec(url);const bpm=parseFloat($('#yaBpm').value);
    const form=($('#yaForm').value||'').split('|').map(s=>s.trim()).filter(Boolean).map(s=>s.split(/\s+/).filter(Boolean).join('|'));
    if(!m){toast('유튜브 주소를 확인해 주세요.');return}if(!(bpm>20&&bpm<260)){toast('템포를 숫자로 넣어 주세요.');return}if(!form.length||form.some(b=>b.split('|').some(s=>!chord(s)))){toast('코드를 읽을 수 없어요. 예: Bb7 | Eb7 | F7');return}
    const id='c'+Date.now().toString(36);y.custom.push({id,vid:m[1],g:'mine',ttl:($('#yaTtl').value||'').trim()||'내 반주',by:'',bpm,t0:0,form,tonic:form[0].split('|')[0],ok:'user'});save();selectTrack(id);return}
  if(d.ydel){const i=y.custom.findIndex(t=>t.id===d.ydel);if(i<0)return;const [x]=y.custom.splice(i,1);y.tr='chicken';save();$('#ytCards').innerHTML=cardsHTML();toast('지웠어요',()=>{y.custom.splice(i,0,x);y.tr=x.id;save();$('#ytCards').innerHTML=cardsHTML()});return}
});
/* 탭·곡 화면으로 가면 영상 멈춤 */
const _rh=window.renderHome;window.renderHome=function(){_rh();if(S.tab!=='jam'||P().jam.mode!=='yt'){try{if(playing())YP.pauseVideo()}catch(e){}}};
const _sp=window.showPage;window.showPage=function(p,c){if(p==='play'){try{if(playing())YP.pauseVideo()}catch(e){}}_sp(p,c)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)logRun()});
/* 스타일 */
const css=document.createElement('style');css.textContent=`
.yres{text-align:center;font-size:15px;margin:6px 0 2px}.ych{text-align:center;font-size:15px;background:#fff6dc;border-radius:10px;padding:6px;margin:4px 0}.ych b{color:#8a5a00}
.ydim{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:5px 0;font-size:13px}.ydim>.mute{min-width:64px}
.ytag{border:1px solid var(--line);border-radius:10px;padding:2px 7px;background:#fff}.ytag.zero{background:#fff6dc;border-color:#f0d58a}.yrow{font-size:14px;margin:3px 0}
.good{color:#16a34a}
.ytbox{position:relative;width:100%;aspect-ratio:16/9;background:#111;border-radius:10px;overflow:hidden;margin-bottom:8px}
.ytbox iframe,#ytPlayer{position:absolute;inset:0;width:100%;height:100%}
.ychord{font-size:30px;font-weight:800;text-align:center;line-height:1.2;margin:4px 0}.ychord small{font-size:13px;font-weight:400}.ychord.dim{color:var(--mute)}
.yfirst{text-align:center;font-size:20px;margin:2px 0}.yfirst b{font-size:28px;color:var(--acc)}.yfirst small{display:block;color:var(--mute);font-size:13px}
.fnl{text-align:center;font-size:14px;margin:2px 0 6px}.fnl b{color:var(--acc);font-size:17px}.fnl small{color:var(--mute)}
.ygrid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.ycell{display:flex;flex-direction:column;align-items:flex-start;gap:1px;border:1px solid var(--line);border-radius:8px;background:#fff;padding:5px 6px;font-size:12px;min-width:0;text-align:left}
.ycell b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.ycell span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ymapl{padding-left:20px;margin:6px 0}.ymapl li{margin:6px 0;font-size:14px}
details.card summary{cursor:pointer;list-style:none}details.card summary::-webkit-details-marker{display:none}
#ytRoot input,#ytRoot textarea{border:1px solid var(--line);border-radius:10px;padding:9px;font-size:15px;font-family:inherit;box-sizing:border-box}
`;document.head.appendChild(css);
window.__yt={MIC,phraseEnd,phList,challenge,TR,ST,chord,chordName,ct,firstNote,guide,bars,posAt,trNow,stNow,barInfo,get YP(){return YP},vtime};
if(S.tab==='jam'&&P()&&P().jam.mode==='yt'){const pr=window.__pr;if(pr&&pr.renderJam)pr.renderJam()}
})();

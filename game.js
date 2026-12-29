// 게임: 주행 물리, 상대 차, 조작, 소리, 화면 표시
{
const T3=THREE,T=TRACK,W=WORLD,F=GFX,{P,G,L,N,HW}=T,$=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('fogforest.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('fogforest.'+k,JSON.stringify(v))}catch{}}};
// 기울기가 안 켜진 채 온라인 경기가 시작되면 그 경기만 터치로 달린다. 저장된 설정은 그대로 둔다
let flat=false,own=null;const save=()=>store.set('set',{...S,...own,...(flat?{steer:'tilt'}:{})}),unflat=()=>{if(flat){flat=false;S.steer='tilt';ui()}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={steer:'tilt',sens:'1',gear:'auto',help:'1',sa:'2',nm:'ai',nick:'',ai:'1',laps:'3',snd:'1',cam:0,team:0,dmg:'1',ba:'1',gfx:'a',g:null,cg:'0',fps:'0',dc:'0',...store.get('set',{})};
if(S.help==='2')S.help='1';S.trk=T.id;
const BK='best2'+T.key,SK='sec2'+T.key,RF='ref2'+T.key;let best=store.get(BK,0),toastT;
const toast=(t,ms=3600)=>{const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms)};
const fmt=t=>!t?'--':Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0');
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch{}};
// ---------- 화면 ----------
const cv=$('c'),rd=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
rd.shadowMap.enabled=true;rd.shadowMap.type=T3.PCFShadowMap;rd.toneMapping=T3.ACESFilmicToneMapping;rd.toneMappingExposure=.95;rd.info.autoReset=false;rd.shadowMap.autoUpdate=false;
const cam=new T3.PerspectiveCamera(60,2,.09,3000);let Q=1,prk=1,pr=1,post=null,mir=null,vw=2,vh=1,rot=false;
// 그래픽 항목: res 선명도, sh 그림자, rf 반사, lt 빛 효과, ao 입체감, mb 속도감, sc 풍경. 전체 화질은 이 묶음을 한꺼번에 고르는 것이다
const TIER=[{res:0,sh:0,rf:0,lt:0,ao:0,mb:0,sc:0},{res:1,sh:1,rf:1,lt:0,ao:0,mb:0,sc:1},{res:2,sh:2,rf:1,lt:1,ao:1,mb:1,sc:2},{res:3,sh:3,rf:2,lt:1,ao:1,mb:1,sc:3}],MAXV={res:3,sh:3,rf:2,lt:2,ao:1,mb:2,sc:3};
let gq={...TIER[1]};const CAPS=[1,1.4,1.9,2.6],PIX=[.75e6,1.35e6,2.5e6,4.6e6],SHAD=[[1024,13],[1024,13],[2048,19],[3072,25]];
// 홈 화면에 추가해 앱처럼 연 경우: 화면 끝까지 쓴다
const APP=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,probe=document.createElement('div');probe.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none';document.body.append(probe);
function size(){let w=innerWidth,h=innerHeight;if(APP){w=Math.max(w,probe.offsetWidth);h=Math.max(h,probe.offsetHeight)}rot=h>w;vw=rot?h:w;vh=rot?w:h;const a=$('app').style;a.width=vw+'px';a.height=vh+'px';a.transform=rot?'rotate(90deg) translateY(-100%)':'';const u=cl(Math.min(vh/390,vw/600),.66,1.7);document.documentElement.style.fontSize=(10*u).toFixed(2)+'px';$('app').classList.toggle('rot',rot);const uw=vw-$('notch').offsetWidth;/* 카메라 구멍과 둥근 모서리를 뺀 폭 */for(const[k,v]of[['narrow',uw/u<840],['tiny',uw/u<640],['short',vh/u<350]])$('app').classList.toggle(k,v);pr=Math.max(.5,Math.min(devicePixelRatio||1,CAPS[gq.res],Math.sqrt(PIX[gq.res]/(vw*vh)))*prk);rd.setPixelRatio(pr);rd.setSize(vw,vh,false);if(post)post.size(Math.floor(vw*pr),Math.floor(vh*pr));cam.aspect=vw/vh;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();if(APP)for(const t of[300,1200])setTimeout(size,t);
const loc=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
// ---------- 팀 꾸미기: 바꾼 이름과 색을 이 휴대폰에 저장한다 ----------
const TEAM0=TEAMS.map(t=>({n:t.n,c:[...t.c],d:t.d.map(d=>[...d])})),custom=(c=>c&&typeof c==='object'&&!Array.isArray(c)?c:{})(store.get('teams',{})),HAN=/[ㄱ-ㆎ가-힣]/,tidy=(t,n)=>typeof t==='string'?t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g,'').slice(0,n):'';
const codeOf=n=>HAN.test(n)?n.replace(/\s/g,'').slice(0,3):n.trim().split(/\s+/).pop().slice(0,3).toUpperCase();
let lent=null,worn='';const kitOf=i=>(lent||custom)[i]||{};
function dress(i){const o=kitOf(i),b=TEAM0[i],t=TEAMS[i];t.n=tidy(o.n,12).trim()||b.n;t.c=b.c.map((c,k)=>/^#[0-9a-f]{6}$/i.test(o.c?.[k])?o.c[k]:c);t.d.forEach((d,j)=>{const v=tidy(o.d?.[j],12).trim();d[0]=v||b.d[j][0];d[1]=v?codeOf(v):b.d[j][1]})}
// 차에는 영문만 적는다. 한글 이름이면 이름표를 비운다
function plates(i){TEAMS[i].d.forEach((d,j)=>{const v=tidy(kitOf(i).d?.[j],12).trim();F.plate(i*2+j,v?HAN.test(v)?'':v.toUpperCase():null)})}
TEAMS.forEach((_,i)=>dress(i));
const lum=h=>{const[r,g,b]=[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);return .2126*r+.7152*g+.0722*b};
const mark=(i,light)=>{const[a,b,c]=TEAMS[i].c;return light?[a,b,c].find(h=>lum(h)<.7)||'#1b1730':[a,c,b].find(h=>lum(h)>.06)||'#9a93ad'};
// ---------- 자동차 ----------
const pcar=F.player(),me={car:pcar,me:true};W.scene.add(pcar.o);
// 상대 차 21대: 팀마다 두 명, 내 팀에서는 한 명만 나온다
const bots=[];TEAMS.forEach((t,q)=>t.d.forEach((d,j)=>{const b={car:F.ghost(),team:q,no:j,name:d[0],code:d[1],k:d[2]};F.paint(b.car,q,j);W.scene.add(b.car.o);b.car.o.visible=false;b.idx=bots.length;b.home={team:q,name:d[0],code:d[1]};bots.push(b)}));
const fleet=F.fleet(W.scene),pads=F.contact(W.scene);
// 셰이더를 다시 만들지 않고 바로 바뀌는 것들: 해상도, 마무리 효과, 실시간 반사
const wantPost=()=>gq.lt||gq.ao||gq.mb||S.cg!=='0';
function light(){if(wantPost()&&!post)post=F.post(rd)||false;if(post){const o=post.o;o.lt=gq.lt;o.ao=gq.ao?gq.res>2?2:1:0;o.cg=+S.cg;o.dof=gq.lt>0;o.sharp=[.5,.45,.38,.30][gq.res]}
 const n=gq.rf?gq.rf>1&&gq.sc>2?192:128:0;if(mir&&mir.n!==n){mir.dispose();mir=null;F.u.uLive.value=null;F.u.uLk.value=0}if(n&&!mir)mir=F.mirror(rd,W.scene,n);size()}
// 고른 항목을 모두 적용한다
let a2c=null;function look(o){gq={...TIER[1],...o};const c=gq.sc,on=gq.sh>0,[m,ex]=SHAD[gq.sh],sh=W.sun.shadow,k=sh.camera;if(a2c!==gq.res>0)W.treeOpt(a2c=gq.res>0);W.sun.castShadow=on;W.reach=ex-9;if(k.right!==ex){k.left=k.bottom=-ex;k.right=k.top=ex;k.updateProjectionMatrix();sh.normalBias=.0004*ex}sh.radius=gq.sh>1?2:1;if(sh.mapSize.x!==m){sh.mapSize.set(m,m);sh.map?.dispose();sh.map=null}
 fleet.near=c;fleet.mid=[18,30,46,70][c];fleet.many=[3,7,14,21][c];fleet.shadow=on;fleet.reach=ex*2+8;W.view=[.65,.9,1,1.35][c];for(const e of W.far)if(W.tufts.includes(e[0]))e[2]=c<1;for(const o of[...W.flocks,...W.bushes])o.geometry.instanceCount=Math.ceil(o.userData.n*[.5,.8,1,1][c]);for(const x of pcar.mats)if(x.isMeshPhysicalMaterial&&x.clearcoat!==+(gq.rf>0)){x.clearcoat=+(gq.rf>0);x.needsUpdate=true}light()}
function gfx(q){Q=q;prk=1;look(TIER[q])}
let autoQ=1;const tierOf=g=>TIER.findIndex(t=>Object.keys(t).every(k=>t[k]===g[k])),custG=()=>{const o={...TIER[1]},g=S.g&&typeof S.g==='object'?S.g:{};for(const k in o)if(Number.isInteger(g[k]))o[k]=cl(g[k],0,MAXV[k]);return o};
// 설정에 적힌 대로 그래픽을 맞춘다
function setGfx(){prk=1;Object.assign(tune,{n:0,miss:0,off:false});if(S.gfx==='c'){Q=1;look(custG())}else gfx(S.gfx==='a'?autoQ:cl(+S.gfx||0,0,3))}
const tune={n:0,ft:0,miss:0,off:false,g:null,p:1};const V0=new T3.Vector3(),HID=[];
function draw(){rd.info.reset();rd.toneMappingExposure=.95*W.expo;rd.shadowMap.needsUpdate=true;const menu=st==='menu';
 if(post&&wantPost()){const sp=calm||menu||me.wreck||!gq.mb?0:cl((me.v-22)/75)**1.4*(S.cam?.040:.048)*(gq.mb>1?1.7:1);post.render(W.scene,cam,{speed:sp,dof:menu?1:0,focus:menu?cam.position.distanceTo(pcar.o.position)+2:6,sun:pcar.u.vY.value.x*(1-pcar.u.vY.value.w)})}else{rd.setRenderTarget(null);rd.render(W.scene,cam)}
 // 차에 비칠 주변 풍경. '실시간'은 계속 다시 그리고, '보통'은 시작 화면에서 한 번만 그린다. 차와 풀은 빼고 가볍게 그린다
 if(mir){const at=pcar.o.position,far=!mir.p||mir.p.distanceToSquared(at)>900,on=gq.rf>1||menu;if(gq.rf>1||menu&&far){for(const o of[pcar.o,guide,pads,...fleet.casts,...fleet.L.flatMap(Object.values),...W.tufts])if(o.visible){o.visible=false;HID.push(o)}(mir.p??=new T3.Vector3()).copy(at);mir.draw(V0.copy(at).setY(at.y+.75),F.u.uAx.value.x,F.u.uAx.value.y,far);for(const o of HID)o.visible=true;HID.length=0}F.u.uLk.value=on?1:0}}
function pick(){const t=TEAMS[S.team];me.team=S.team;me.name='나';me.code='나';F.paint(pcar,S.team,1);$('tn').textContent=t.n;$('chip').style.background=`linear-gradient(115deg,${t.c[0]} 50%,${t.c[1]} 50% 76%,${t.c[2]} 76%)`}
// 레이싱 라인 표시
const LN=52,lg=new T3.BufferGeometry(),lp=new Float32Array(LN*6),lc=new Float32Array(LN*8);lg.setAttribute('position',new T3.BufferAttribute(lp,3));lg.setAttribute('color',new T3.BufferAttribute(lc,4));{const I=[];for(let i=0;i<LN-1;i++)if(i%2)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);lg.setIndex(I)}
const guide=new T3.Mesh(lg,new T3.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:T3.DoubleSide,fog:false,toneMapped:false}));guide.frustumCulled=false;guide.renderOrder=2;W.scene.add(guide);
// ---------- 조작 ----------
const inp={gas:0,brk:0,boost:false,steer:0,raw:0,pad:0,key:{}},hold={};
let roll=0,zero=0,tiltAt=0,perms=null;
addEventListener('deviceorientation',e=>{if(e.beta==null||e.gamma==null)return;tiltAt=performance.now();const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,ux=-Math.cos(b)*Math.sin(g),uy=Math.sin(b),a=((screen.orientation?.angle??window.orientation??0)+(rot?90:0))*Math.PI/180;roll=Math.asin(cl(-(ux*Math.cos(a)-uy*Math.sin(a)),-1,1))});
(async()=>{try{perms=await window.claude?.use?.('permissions')}catch{}if(perms){try{if(sessionStorage.getItem('ff.tilt')){sessionStorage.removeItem('ff.tilt');if($('online').hidden)toast('기울기를 쓸 수 있어요. 시작을 눌러 주세요.')}}catch{}}})();
async function tilt(){if(performance.now()-tiltAt<800)return true;
 try{if(perms){const cut=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]),s=await cut(perms.state('motion'),2500),v=s?.state??s;if(v==='prompt'){try{sessionStorage.setItem('ff.tilt','1')}catch{}await cut(perms.request(['motion']),20000)}}}catch{}
 for(const E of[window.DeviceOrientationEvent,window.DeviceMotionEvent])if(E&&E.requestPermission)try{await E.requestPermission()}catch{}
 const t=performance.now();while(performance.now()-t<1400){if(tiltAt>t)return true;await new Promise(r=>setTimeout(r,60))}return false}
const calib=()=>{zero=Math.abs(roll)<.5?roll:0};
function press(id,dn,up,mv){const e=$(id);e.addEventListener('pointerdown',v=>{v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch{}hold[id]=v.pointerId;dn(v)});if(mv)e.addEventListener('pointermove',v=>hold[id]===v.pointerId&&mv(v));const u=v=>{if(hold[id]===v.pointerId){hold[id]=null;up&&up(v)}};e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u);e.addEventListener('lostpointercapture',u)}
const ped={gas:0,brk:0};
for(const id of['gas','brk']){const f=v=>{const h=$(id).offsetHeight,y=(loc(v)[1]-$(id).offsetTop)/h;ped[id]=cl(y<.6?1:1-(y-.6)*1.5,.35,1)};press(id,f,()=>ped[id]=0,f)}
press('boost',()=>boost(!inp.boost));press('up',()=>shift(1));press('dn',()=>shift(-1));
{const k=$('pad').firstElementChild,f=v=>{const e=$('pad'),w=e.offsetWidth/2,m=w-k.offsetWidth/2-8;inp.pad=cl((loc(v)[0]-e.offsetLeft-w)/m,-1,1);k.style.transform=`translateX(${inp.pad*m}px)`};press('pad',f,()=>{inp.pad=0;k.style.transform=''},f)}
addEventListener('keydown',e=>{if(e.repeat||/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.code;inp.key[k]=1;if(k==='Space'&&st!=='menu')boost(!inp.boost);if(k==='KeyC'&&st!=='menu'){next('cam');msg(OPT.cam[1+S.cam][1],1.1)}if(k==='KeyX')shift(1);if(k==='KeyZ')shift(-1);if(k==='Escape'&&(st==='race'||st==='grid'))pause();if(/Arrow|Space/.test(k)&&st!=='menu')e.preventDefault()});
addEventListener('keyup',e=>inp.key[e.code]=0);addEventListener('blur',()=>{inp.key={};ped.gas=ped.brk=0});addEventListener('contextmenu',e=>e.preventDefault());
// ---------- 상태 ----------
let half=false,st='menu',mode='race',clock=0,go=0,lightN=0,msgT=0,laps=3,auto=false;
const TOP=[95,140,185,225,262,298,332,372].map(v=>v/3.6);
function boost(on){if(on&&me.E<1.2e5){msg('배터리가 부족해요');return}inp.boost=on;buzz(15)}
// 뒷날개는 자동: 직선 구간에서 액셀을 밟으면 열리고, 브레이크나 코너에서 닫힌다
function autoWing(dt,g){me.wt=Math.max(0,(me.wt||0)-dt);const z=T.straight[me.i]&&!me.off&&!me.noRw&&me.brk<.05;if(me.wing){if(!z||me.v<28||me.thr<.3||g>36){me.wing=false;me.wt=.5}}else if(z&&!me.wt&&me.v>36&&me.thr>.6&&g<24)me.wing=true}
function shift(d){if(S.gear!=='manual'||st==='menu')return;const g=cl(me.gear+d,0,7);if(d<0&&me.v>TOP[g]*1.04)return;if(g!==me.gear){me.gear=g;me.cut=.05;snd.click()}}
const msg=(t,s=1.6)=>{$('msg').textContent=t;msgT=s};
function setPos(c){const p=W.at(c.s,c.lat);c.x=p.x;c.z=p.z;c.y=p.y;c.psi=p.h;c.sl=p.sl;c.i=p.i}
// 온라인에서 다른 사람이 탄 차 위에 이름을 띄운다
function tag(b,t){if(b.tag){b.car.o.remove(b.tag);b.tag.material.map.dispose();b.tag=null}if(!t)return;const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='900 34px "Gothic A1",sans-serif';g.textAlign='center';g.textBaseline='middle';const w=Math.min(250,g.measureText(t).width+36);g.fillStyle='#ffffff';g.beginPath();g.roundRect(128-w/2,8,w,48,16);g.fill();g.fillStyle='#1b1730';g.fillText(t,128,34);const x=new T3.CanvasTexture(c);x.colorSpace=T3.SRGBColorSpace;b.tag=new T3.Sprite(new T3.SpriteMaterial({map:x,depthWrite:false,transparent:true,sizeAttenuation:false,fog:false}));b.tag.scale.set(.24,.06,1);b.tag.position.y=1.55;b.car.o.add(b.tag)}
function seat(b,net,o){b.net=net;b.pid=o?.pid||null;b.tgt=null;b.yaw=0;Object.assign(b,b.home);if(o){b.team=o.team;b.name=b.code=o.name}const t=net==='human'?o.name:'';if(b.tagT!==t){b.tagT=t;tag(b,t)}if(b.paint!==b.team&&(b.paint!==undefined||b.team!==b.home.team)){b.paint=b.team;F.paint(b.car,b.team,b.no)}}
function reset(md,gd){mode=md;laps=md==='ta'?1e9:gd?gd.laps:+S.laps;for(const c of[me,...bots])c.ts=null;for(const b of bots)seat(b,null);if(gd)for(const h of gd.hs)if(h.pid!==gd.id)seat(bots[h.idx],'human',h);const mine=gd&&gd.hs.find(h=>h.pid===gd.id).idx;if(gd&&!gd.host)for(const i of gd.order)if(!gd.hs.some(h=>h.idx===i))bots[i].net='bot';const run=gd?gd.order.filter(i=>i!==mine).map(i=>bots[i]):md==='ta'?[]:bots.filter(b=>!(b.team===S.team&&b.no===1)).map(b=>[b,b.k+Math.random()*.012]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]),slot=gd?gd.order.indexOf(mine):md==='ta'?0:11;
 Object.assign(me,{s:md==='ta'?-60:-8-slot*8,lat:md==='ta'?0:slot%2?T.grid:-T.grid,v:0,st:0,yaw:0,E:P.batt,gear:0,wing:false,fl:0,brk:0,thr:0,cut:0,slip:0,off:0,lap:0,last:0,lapT:0,done:0,roll:0,pitch:0,stuck:0,spin:0,sk:false,om:0,va:0,dir:1,rt:0,boost:false,bump:0,tow:0,dam:0,wreck:0,safe:0});FX.clear();fixMe();setPos(me);me.tot=me.s;
 bots.forEach(b=>{b.on=b.run=b.car.o.visible=run.includes(b);b.out=b.wreck=b.dam=0;b.noFw=b.noRw=b.ghost=b.left=false;b.rel=b.yaw=b.hop=0;b.born=performance.now();W.fix(b.car)});run.forEach((b,i)=>{if(i>=slot)i++;Object.assign(b,{s:-8-i*8,lat:i%2?T.grid:-T.grid,v:0,tot:-8-i*8,done:0,wait:.1+Math.random()*.22,spin:0,E:P.batt,side:0,form:0,nl:0,tow:0,mv:0});setPos(b)});
 best=store.get(BK,0);clockNew();go=gd?gd.go:0;lightN=0;st='grid';clock=-1.2;$('lights').hidden=false;[...$('lights').children].forEach(e=>e.className='');W.lamps.forEach(l=>l.material.color.set(0x331111));$('msg').textContent='';cs=null;inp.boost=false}
// ---------- 파손과 폭발 ----------
const fixMe=()=>{W.fix(me.car);me.noFw=me.noRw=false;me.dam=0;me.hop=me.hv=0;me.tw=0;me.yaw=0};
const vel=c=>{if(c.me&&c.sk)return[c.sx,c.sz];const h=c.psi;return[Math.sin(h)*c.v,-Math.cos(h)*c.v]},cols=c=>[...TEAMS[c.team].c,'#2b2d33','#2b2d33'];
function drop(c,k,vy=4){const m=c.car[k];if(!m||!m.visible)return;const[vx,vz]=vel(c);FX.throw(m,vx*.6+(Math.random()-.5)*8,vy+Math.random()*3,vz*.6+(Math.random()-.5)*8,c.y,.12);if(k==='fw'&&c.car.ff)c.car.ff.visible=false;if(k==='rw'&&c.car.rf)drop(c,'rf',vy+2)}
// amt: 피해량(100이면 폭발), lx·lz: 차 기준 부딪힌 자리
function damage(c,amt,lx,lz){if(S.dmg==='0'||c.wreck||c.done||c.safe>0)return;const[vx,vz]=vel(c),h=c.psi,x=c.x+Math.cos(h)*lx-Math.sin(h)*lz,z=c.z+Math.sin(h)*lx+Math.cos(h)*lz;
 FX.spark(x,c.y,z,vx,vz,Math.min(40,8+amt|0));if(amt<4){c.dam=Math.max(c.dam,Math.min(92,c.dam+amt*.5));return}c.dam+=amt;FX.shards(x,c.y,z,vx,vz,Math.min(26,amt*.5|0),cols(c));
 if(c.me){const n=Math.hypot(lx,lz)||1;W.dent(c.car,lx,.4,lz,-lx/n,-lz/n,cl(amt/110,.06,.5),.9+amt/120)}
 if(c.dam>=100){if(S.dmg==='1'){explode(c);return}c.dam=92}
 if(c.dam>38&&lz<.5||c.dam>62){if(c.me&&!c.noFw)msg('앞날개 파손!');drop(c,'fw');c.noFw=true}if(c.dam>55&&lz>.8||c.dam>80){if(c.me&&!c.noRw)msg('뒷날개 파손!');drop(c,'rw');c.noRw=true;if(c.me)me.wing=false}}
function explode(c){if(c.me){me.wd=me.va<0?-1:1;me.v=Math.abs(me.va);me.sk=false}c.wreck=c.me?3.4:6;c.tw=(Math.random()<.5?-1:1)*(2.5+Math.random()*2);c.hop=0;c.hv=3.4;const[vx,vz]=vel(c);FX.boom(c.x,c.y,c.z,vx,vz,cols(c),c.me);drop(c,'fw',6);drop(c,'rw',7);
 c.car.w.forEach((w,i)=>{if(i===3&&Math.random()<.5)return;const a=Math.random()*6.3;FX.throw(w.sp,vx*.55+Math.cos(a)*7,4+Math.random()*6,vz*.55+Math.sin(a)*7,c.y,.34)});W.burn(c.car);
 const d=Math.hypot(c.x-me.x,c.z-me.z);snd.boom(c.me?1:cl(1-d/220));if(c.me){me.bump=1.6;me.wing=me.boost=false;me.dam=100;buzz([120,60,260]);msg('차가 터졌어요!',2.6)}else if(c.net==='human'){msg(c.name+' 폭발!',2)}else{c.out=clock||.01;if(d<400)msg(c.name+' 리타이어',2)}}
// 부서진 차가 미끄러지고 도는 동안
function wreck(c,dt){c.wreck-=dt;c.v*=Math.exp(-dt*1.5);c.tw*=Math.exp(-dt*.9);c.hv-=9.8*dt;c.hop=Math.max(0,c.hop+c.hv*dt);if(!c.hop&&c.hv<0)c.hv*=-.3;c.yaw=(c.yaw||0)+c.tw*dt;
 if(Math.random()<dt*45)FX.smoke(c.x,c.y+.6,c.z,true,1.2);{const[vx,vz]=vel(c);if(Math.random()<dt*60)FX.flame(c.x,c.y+.5,c.z,vx,vz)}if(Math.random()<dt*14)FX.spark(c.x,c.y,c.z,0,0,2)}
// ---------- 주행 ----------
function pilot(){const la=6+me.v*.42,q=W.at(me.s+la,W.line(me.s+la)),a=Math.atan2(q.x-me.x,-(q.z-me.z));let d=a-me.psi;d=Math.atan2(Math.sin(d),Math.cos(d));return 2*Math.sin(d)/Math.hypot(q.x-me.x,q.z-me.z)}
// 벽이나 차에 세게 부딪히면 미끄러지고 돈다(sk): 속도 방향(sx,sz)과 차 방향이 따로 논다. om: 도는 빠르기
const spin=(ux,uz,om)=>{me.sk=true;me.cr=clock;me.kt=0;me.sx=ux;me.sz=uz;me.om=cl(om,-2.6,2.6);me.wing=me.boost=inp.boost=false};
function skid(dt,brk){me.kt+=dt;const f=[Math.sin(me.psi),-Math.cos(me.psi)],r=[Math.cos(me.psi),Math.sin(me.psi)];let a=me.sx*f[0]+me.sz*f[1],b=me.sx*r[0]+me.sz*r[1];const sp=Math.hypot(a,b)||1e-6,mu=me.off?9:13;
 a-=Math.sign(a)*Math.min(Math.abs(a),(2.5+brk*9+mu*.35*Math.abs(b)/sp)*dt);b-=Math.sign(b)*Math.min(Math.abs(b),mu*dt);me.sx=f[0]*a+r[0]*b;me.sz=f[1]*a+r[1]*b;
 me.om=(me.om+Math.sin(2*Math.atan2(b,a))*1.3*cl(sp/18)*dt)*Math.exp(-dt*1.9);me.psi+=me.om*dt;me.x+=me.sx*dt;me.z+=me.sz*dt;me.v=Math.hypot(a,b);me.kc=0;me.ax=-mu;me.slip=1;me.thr*=.8;me.gear=0;me.rpm=mix(me.rpm,.3,dt*6);
 if(me.v>7&&Math.random()<dt*28)FX.smoke(me.x-f[0]*1.4,me.y+.25,me.z-f[1]*1.4);
 if(me.v<1.4||me.kt>.25&&Math.abs(b)<Math.abs(a)*.22&&Math.abs(me.om)<1.1){me.sk=false;me.v=Math.abs(a)<1.4?0:a;me.slip=0;me.st=0}}
// 벽: 살짝 닿으면 긁고 지나가고, 세게 박으면 튕기고 돌거나 그 자리에 멈춘다. 저절로 길 쪽으로 돌려 주지 않는다
function strike(q,dt){const sd=Math.sign(me.lat),ox=Math.cos(q.h)*sd,oz=Math.sin(q.h)*sd,fx=Math.sin(me.psi),fz=-Math.cos(me.psi),rx=-fz,rz=fx,fo=fx*ox+fz*oz,ro=rx*ox+rz*oz,ux=me.sk?me.sx:fx*me.v,uz=me.sk?me.sz:fz*me.v,hit=ux*ox+uz*oz;
 if(hit<=0){if(me.sk)me.om*=1-dt*4;return}const as=Math.abs(fo),hurt=k=>{me.sc=clock;damage(me,k,(ro>0?1:-1)*.85,-2.3*(fo>=0?1:-1)*cl(as*3,.4))};
 if(!me.sk&&(as<.3&&hit<11||hit<2.2)){if(as<.3){const back=Math.cos(me.psi-q.h)<0?Math.PI:0;let r=me.psi-q.h-back;me.psi-=Math.atan2(Math.sin(r),Math.cos(r));me.v*=1-.4*as-Math.min(.2,hit*.018)-dt*.8;if(hit>3){hurt((hit-2)*2.2);if(me.wreck)return;me.bump=.7;buzz(70);snd.thud(hit/30)}else if(Math.abs(me.v)>4&&clock-(me.sc||0)>.12)hurt(.8)}else me.v=0;return}
 if(hit>3||clock-(me.sc||0)>.2){hurt(hit>3?(hit-2)*2.9:.8);if(me.wreck)return}
 if(hit>3){me.bump=1;buzz(90);snd.thud(hit/30)}
 // 도는 중에 꽁무니가 다시 닿는 것은 튕기기만 한다. 처음 박을 때는 닿은 쪽 끝이 밀려나며 돈다
 const tx=-oz,tz=ox,vt=(ux*tx+uz*tz)*(1-Math.min(.55,hit*.02)),bk=-hit*(.2+.1*Math.random()),nx=ox*bk+tx*vt,nz=oz*bk+tz*vt;
 if(Math.hypot(nx,nz)<1.6){me.sk=false;me.v=0;me.slip=0;return}const again=me.sk&&me.kt<1.2;spin(nx,nz,again?me.om:-(Math.sign(ro)||1)*(Math.sign(fo)||1)*Math.min(2.6,.2+hit*.1)*cl((1.02-as)*2.2,.12)*(.85+Math.random()*.3))}
// 거꾸로 달릴 때의 알맞은 속도
const spR=(()=>{const o=T.lk.map?Array.from(T.lk,k=>{const q=Math.abs(k)/.93-G*.0003;return q<=0?96:Math.min(96,Math.sqrt(G*1.75/q))}):[];for(let r=0;r<2;r++)for(let i=0;i<N;i++){const v=o[T.m(i-1)],a=.8*P.brk(v)+P.cd*v*v/P.m*.8;o[i]=Math.min(o[i],Math.sqrt(v*v+2*a*T.ds))}return o})();
// 스티어링 어시스트: 지금 달리는 자리를 지키면서 길을 따라가는 데 필요한 굽힘
function laneK(){const la=6+Math.abs(me.v)*.36,s=me.s+la*me.dir,q=W.at(s,mix(cl(me.lat,1.6-HW,HW-1.6),me.dir<0?me.lat:W.line(s),.22)),a=Math.atan2(q.x-me.x,-(q.z-me.z));let d=a-me.psi;d=Math.atan2(Math.sin(d),Math.cos(d));return 2*Math.sin(d)/Math.hypot(q.x-me.x,q.z-me.z)}
const spAt=s=>T.sp[T.m(Math.round(s/T.ds))],spMe=t=>me.dir<0?spR[T.m(Math.round((me.s-me.v*t)/T.ds))]:spAt(me.s+me.v*t);
const GRIP=1.32; // 내 차 접지력 배율: 클수록 앞이 덜 밀린다
function drive(dt){me.safe=Math.max(0,(me.safe||0)-dt);
 if(me.wreck){inp.boost=false;wreck(me,dt);me.va=me.wd*me.v;const d=me.va*dt;me.tot+=d;me.s+=d;me.lat=cl(me.lat,-HW-6,HW+6);const t=me.tot,sp=me.psi;setPos(me);me.tot=t;me.h0=me.psi;me.thr=me.brk=0;me.boost=false;me.kc=me.ax=0;me.fl=0;me.rpm=.28;me.off=me.curb=false;me.slip=cl(me.v/40);
  if(me.wreck<=0){me.wreck=0;me.yaw=0;fixMe();me.lat=0;me.v=12;me.dir=1;me.gear=0;me.safe=3;setPos(me);cs=null;msg('새 차로 다시 출발!')}return}
 if(me.dam>58&&Math.random()<dt*(me.dam-45)*.6)FX.smoke(me.x-Math.sin(me.psi)*1.2,me.y+.8,me.z+Math.cos(me.psi)*1.2,me.dam>80);const hp=auto||me.done,help=hp?3:+S.help;let k=inp.key,ks=(k.ArrowRight||k.KeyD?1:0)-(k.ArrowLeft||k.KeyA?1:0);
 let raw=S.steer==='tilt'&&tiltAt?(()=>{let r=(roll-zero)*180/Math.PI,a=Math.abs(r);return a<.7?0:Math.sign(r)*cl((a-.7)/(27/+S.sens))})():inp.pad*(+S.sens>1?1:.6+.4*+S.sens);if(ks)raw=ks*.85;raw=Math.sign(raw)*Math.abs(raw)**1.15;
 let gas=Math.max(ped.gas,k.ArrowUp||k.KeyW?1:0),brk=Math.max(ped.brk,k.ArrowDown||k.KeyS?1:0),bo=inp.boost;const ub=brk;
 const v=me.v,surf=me.off?W.surf(me.i,me.lat)===2?.93:.78:1,lat=P.lat(v)*GRIP*surf*(1-.2*me.fl)*(me.noFw?.88:1)*(me.noRw?.88:1),kmax=Math.min(.11,1.04*lat/Math.max(v*v,1));
 const kp=pilot();
 if(hp){raw=0;const t=spAt(me.s+v*.12)*.93;gas=v<t?1:0;brk=v>t+1?cl((v-t)/5):0;bo=auto&&me.E>1e6&&T.run[me.i]&&v>45;if(me.done)gas*=.5}
 me.as=false;if((hp||S.ba==='1')&&me.dir>0&&!me.sk)for(const o of field){if(o===me||me.safe)continue;const g=o.tot-me.tot-5.4,dv=v-o.v;if(g>-1&&g<70&&dv>.8&&Math.abs(o.lat-me.lat)<1.75&&g<dv*dv/44+dv*.22+.6){brk=Math.max(brk,cl(dv/7+.25));gas=0;me.as=!hp}}
 if(!hp&&S.ba==='1'&&!me.off){const t=spMe(.16)*(me.noFw||me.noRw?.94:1.09);if(v>t+.6){brk=Math.max(brk,cl((v-t)/5));gas=0;me.as=true}else if(v>t-1.5)gas=Math.min(gas,.45)}
 me.st+=(raw-me.st)*Math.min(1,dt*17);let kc=me.st*kmax;if(hp)kc=cl(kp,-kmax,kmax);else if(+S.sa&&v>6){const w=(S.sa==='2'?.95:.5)*cl((Math.abs(Math.cos(me.psi-me.h0||0))-.72)/.18)*cl((v-5)/6)*cl((clock-(me.cr??-9)-2)/1.5),k0=cl(laneK(),-kmax,kmax)*w,over=Math.sign(k0)===Math.sign(kc)?Math.min(Math.abs(k0),Math.abs(kc))*.85*Math.sign(k0):0;kc=cl(kc+k0-over,-kmax,kmax)}
 me.thr+=(gas-me.thr)*Math.min(1,dt*12);me.brk+=(brk-me.brk)*Math.min(1,dt*14);autoWing(dt,Math.abs(kc)*v*v);me.fl+=((me.wing?1:0)-me.fl)*Math.min(1,dt*9);
 if(me.sk)skid(dt,me.brk);else{
 // 멈춘 채 브레이크를 누르고 있으면 후진한다
 me.rt=v<.1&&v>-.1&&ub>.3&&gas<.1&&st==='race'&&!hp?me.rt+dt:0;if(v<0||me.rt>.3){me.boost=false;const k=me.st*Math.min(.1,14/Math.max(v*v,1));let n=v;if(gas>.1)n+=gas*15*dt;else if(ub>.1)n=n<-13?Math.min(-13,n+ub*20*dt):n-ub*6.5*dt;else n=Math.min(0,n+3*dt);if(n<-13)n+=5*dt;me.v=n;me.kc=k;me.slip=0;me.ax=0;me.gear=0;me.rpm=.3+cl(-n/22)*.5;me.psi+=k*n*dt;me.x+=Math.sin(me.psi)*n*dt;me.z-=Math.cos(me.psi)*n*dt}else{
 // 변속
 if(S.gear==='auto'||hp){if(me.gear<7&&v>TOP[me.gear]*.965){me.gear++;me.cut=.045;snd.click()}else if(me.gear>0&&v<TOP[me.gear-1]*.8){me.gear--;snd.click()}}
 const r=v/TOP[me.gear],pow=r>1.02?0:cl(.5+.62*r,.5,1);me.rpm=cl(.28+.72*r,.28,1.03);me.cut=Math.max(0,me.cut-dt);
 // 힘
 let pw=me.cut?0:P.ice*me.thr*pow*(1-.22*cl(me.dam/100));me.boost=!!bo&&me.E>0&&me.thr>.1;if(me.boost){pw+=P.ers;me.E=Math.max(0,me.E-P.ers*dt);if(!me.E&&inp.boost){inp.boost=false;msg('배터리를 다 썼어요')}}
 let a=Math.min(pw/Math.max(v,9)/P.m,P.tr(v)*surf);const drag=P.cd*v*v*mix(1,P.low,me.fl)*(1-(me.tow||0))/P.m+.25;a-=drag;if(!me.boost&&v>5)me.E=Math.min(P.batt,me.E+9e4*dt);if(me.thr<.05&&v>3){a-=1.4;me.E=Math.min(P.batt,me.E+9e4*dt)}
 const bf=me.brk*P.brk(v)*surf;if(bf>0&&v>4)me.E=Math.min(P.batt,me.E+Math.min(3.2e5,bf*P.m*v)*dt);a-=bf+G*me.sl*Math.cos(me.psi-me.h0||0);
 // 코너 한계를 넘으면 앞이 밀린다
 const need=Math.abs(kc)*v*v;me.slip+=((need>lat?cl((need/lat-1)*4):0)-me.slip)*Math.min(1,dt*8);if(need>lat){kc*=lat/need;a-=me.slip*1.5}
 if(me.off)a-=W.surf(me.i,me.lat)===2?.7+v*.022:1+v*.09;
 me.v=Math.max(0,v+a*dt);if(me.brk>.05&&me.v<.3)me.v=0;me.kc=kc;me.psi+=kc*Math.max(me.v,me.thr>.1?6:0)*dt;me.x+=Math.sin(me.psi)*me.v*dt;me.z-=Math.cos(me.psi)*me.v*dt;me.ax=a}}
 // 코스 위 위치
 const i=T.near(me.x,me.z,me.i),dx=me.x-T.x[i],dz=me.z-T.z[i],along=dx*T.tx[i]+dz*T.tz[i];me.i=i;let s=i*T.ds+along,d=s-me.s;d-=Math.round(d/L)*L;me.tot+=d;me.s=s;const q=W.at(s,0);me.lat=(me.x-q.x)*Math.cos(q.h)+(me.z-q.z)*Math.sin(q.h);me.y=q.y;me.sl=q.sl;me.h0=q.h;
 const rs=Math.abs(Math.sin(me.psi-q.h)),rc=Math.abs(Math.cos(me.psi-q.h)),w=T.wall[me.lat>0?1:0][i]-.35-Math.max(0,2.55*rs+.95*rc-1);if(Math.abs(me.lat)>w){const e=(Math.abs(me.lat)-w)*Math.sign(me.lat);me.x-=Math.cos(q.h)*e;me.z-=Math.sin(q.h)*e;me.lat-=e;strike(q,dt);if(me.wreck)return}
 const al=Math.abs(me.lat);me.curb=al>HW-.7&&al<HW+1.3&&W.curb(i);me.off=al>HW+(W.curb(i)?1.6:.5);if((me.curb||me.off)&&me.v>8&&clock-(me.bz||0)>.12){me.bz=clock;buzz(me.off?22:12)}
 // 거꾸로 섰거나 멈췄을 때
 const rr=Math.cos(me.psi-q.h);me.va=me.sk?me.sx*Math.sin(q.h)-me.sz*Math.cos(q.h):me.v*rr;if(!me.sk){if(me.dir>0&&rr<-.35){me.dir=-1;if(!hp)msg('역주행 중이에요',1.6)}else if(me.dir<0&&rr>.35)me.dir=1}
 me.stuck=st==='race'&&!me.sk&&(hp?rr<.1||me.v<2&&me.off:Math.abs(me.v)<.6&&gas>.3)?me.stuck+dt:0;
 if(hp&&me.stuck>2.2){me.stuck=0;me.lat=0;me.v=0;me.dir=1;const t=me.tot;setPos(me);me.tot=t;msg('코스로 돌아왔어요')}else if(!hp&&me.stuck>.8&&clock-(me.rm??-9)>5){me.rm=clock;msg('브레이크를 누르고 있으면 후진해요',2.2)}}
const all=()=>[me,...bots.filter(b=>b.on)];
// 앞차 뒤에 붙으면 공기 저항이 줄어든다
function tow(c){let k=0;for(const o of field){if(o===c)continue;const g=o.tot-c.tot;if(g>5&&g<48&&Math.abs(o.lat-c.lat)<1.8)k=Math.max(k,1-g/60)}return c.v>45?k*.26:0}
let field=[];
// 상대 운전: 레이싱 라인을 타고, 앞차 옆으로 빠져 추월하고, 직선에서 부스트를 쓰고, 뒤차를 막는다
function bot(b,dt){if(b.wreck){wreck(b,dt);b.s+=b.v*dt;b.tot+=b.v*dt;setPos(b);b.mv=0;if(b.wreck<=0){b.wreck=0;b.on=false;b.car.o.visible=false}return}const v=b.v;if(b.tot>b.nl){b.nl=b.tot+700+Math.random()*500;b.form=(Math.random()-.5)*.016}
 let A=({'0.93':.88,'1':.97,'1.05':1.07}[S.ai]||.97)*b.k*(1+b.form);if(+S.ai<1)A*=1+cl((me.tot-b.tot)/3000,-.03,.02);
 let tg=spAt(b.s+v*.08)*Math.sqrt(A);if(b.done)tg*=.7;const line=W.line(b.s);let lane=line,near=null,ng=1e9,chase=1e9,ch=null;
 for(const o of field){if(o===b)continue;const g=o.tot-b.tot;if(g>0&&o.wreck&&g<110&&Math.abs(o.lat-b.lat)<3){tg=Math.min(tg,Math.max(16,g*.75))}if(g>0&&g<ng&&Math.abs(o.lat-b.lat)<2.7){ng=g;near=o}if(g<0&&-g<chase){chase=-g;ch=o}}
 const reach=8+v*.32;for(const o of field){const g=o.tot-b.tot;if(o!==b&&g>0&&g<90&&!((o.va??0)<-2)&&Math.abs(o.lat-b.lat)<2)tg=Math.min(tg,o.v+Math.sqrt(36*Math.max(0,g-6)))}
 if(near&&ng<reach&&(v>near.v-2.5||ng<12)){if(!b.side||Math.abs(near.lat+b.side*2.9)>HW-.9){let t=0;for(let q=4;q<34;q+=5)t+=T.cu[T.m(b.i+q)];const free=near.lat>1.2?-1:near.lat<-1.2?1:Math.abs(t)>.012?Math.sign(t):b.lat>=near.lat?1:-1;b.side=free}
  if(ng>1)lane=cl(near.lat+b.side*3,-HW+1.1,HW-1.1);if(ng<6.6&&Math.abs(near.lat-b.lat)<1.95)tg=Math.min(tg,near.v*.985)}
 else{b.side=0;if(ch&&!ch.me&&chase<13&&chase>5.5&&T.run[b.i]&&ch.v>v+.5&&+S.ai>=1)lane=cl(line+Math.sign(ch.lat-line||1)*1.6,-HW+1.5,HW-1.5)}
 for(const o of field)if(o!==b&&Math.abs(o.tot-b.tot)<5.8&&Math.abs(o.lat-b.lat)<2.8){const s=Math.sign(b.lat-o.lat)||(b.no?1:-1);lane=s>0?Math.max(lane,o.lat+2.7):Math.min(lane,o.lat-2.7)}
 lane=cl(lane,-HW-.4,HW+.4);
 // 내가 뒤에 붙거나 옆에 서면 길을 막지 않고 내 쪽에 한 대가 지나갈 자리를 비운다
 let hu=null;for(const h of field)if((h.me||h.net==='human')&&!h.wreck&&!h.done){const g=h.tot-b.tot;if(g>-26&&g<7&&(h.v>v-3||g>-9)&&(!hu||Math.abs(g)<Math.abs(hu.tot-b.tot)))hu=h}
 {if(hu){const g=hu.tot-b.tot,d=hu.lat-b.lat;
  if(!b.give){let t=0;for(let q=6;q<40;q+=6)t+=T.cu[T.m(b.i+q)];b.give=Math.abs(d)>.7?Math.sign(d):Math.abs(t)>.01?Math.sign(t):b.lat>0?-1:1}
  if(Math.abs(d)>1.1)b.give=Math.sign(d);const room=Math.abs(g)<8?Math.max(4.3,Math.min(5.4,HW-hu.lat*b.give+1.9)):4.3;lane=b.give>0?Math.min(lane,HW-room):Math.max(lane,-HW+room);
  if(Math.abs(g)<8&&Math.abs(d)<3)lane=d>0?Math.min(lane,hu.lat-2.9):Math.max(lane,hu.lat+2.9);lane=cl(lane,-HW+.6,HW-.6);if(g>-3)tg*=.965}else b.give=0}
 const off=Math.abs(b.lat-line);if(v>30)tg*=1-Math.min(.05,off*.007);
 // 마주 오는 차는 옆으로 피한다
 let dg=0;for(const o of field)if(o!==b&&(o.va??0)<-2){const g=o.tot-b.tot;if(g>-4&&g<(v-o.va)*1.5+10&&Math.abs(o.lat-lane)<3.2){dg=1;const d=o.lat>b.lat?-1:1,l=o.lat+d*3.3;lane=Math.abs(l)<HW-.6?l:o.lat-d*3.3;tg*=.9}}
 const mv=cl((lane-b.lat)*2,dg?-6.5:-4.2,dg?6.5:4.2)*cl(v/15);b.mv=mix(b.mv,mv,Math.min(1,dt*7));b.lat+=b.mv*dt;
 const want=T.run[b.i]&&v>42&&(ng<60||chase<22||b.E>2.6e6),bo=want&&b.E>2e5&&v<tg-2;if(bo)b.E-=P.ers*dt;else b.E=Math.min(P.batt,b.E+5e4*dt);
 b.tow+=(tow(b)-b.tow)*Math.min(1,dt*3);
 let a=Math.min(P.tr(v),(P.ice*1.02+(bo?P.ers:0))*A/P.m/Math.max(v,9))-P.cd*v*v/P.m*(T.straight[b.i]?P.low+.04:1)*(1-b.tow)-.25-G*b.sl;
 if(v>tg){a=-Math.min(P.brk(v),(v-tg)*7);b.E=Math.min(P.batt,b.E+3e5*dt)}
 b.v=Math.max(0,v+a*dt);
 // 서로 겹치지 않게 벌린다
 for(const o of field)if(o!==b){const g=o.tot-b.tot,d=b.lat-o.lat;if(Math.abs(g)<5.2&&Math.abs(d)<1.95){if(Math.abs(d)>.8||Math.abs(g)<2)b.lat+=(Math.sign(d)||(b.no?1:-1))*Math.min(.06,1.95-Math.abs(d));if(g>0)b.v=Math.min(b.v,Math.max(0,o.v-1.5))}}
 b.lat=cl(b.lat,-HW-2,HW+2);b.s+=b.v*dt;b.tot+=b.v*dt;setPos(b);if(!b.done&&b.tot>=laps*L)b.done=clock}
// 다른 휴대폰에서 온 차: 받은 자리와 속도로 이어서 움직인다
const num=(x,a,b,d=0)=>Number.isFinite(x)?cl(x,a,b):d;
function netCar(b,dt){const t=b.tgt;if(!t)return;const age=cl((performance.now()-t.at)/1000+.05,0,1.2),want=t.tot+t.v*age,e=want-b.tot;if(Math.abs(e)>45)b.tot=want;else b.tot+=t.v*dt+e*Math.min(1,dt*7);b.v=mix(b.v,t.v,Math.min(1,dt*9));b.lat+=(t.lat-b.lat)*Math.min(1,dt*9);b.s=b.tot;b.mv=0;setPos(b);b.rel=mix(b.rel||0,t.rel,Math.min(1,dt*9));b.psi+=b.rel;b.kc=t.kc;b.i=T.m(Math.floor(b.s/T.ds));
 if(t.f&1&&!b.wreck&&!b.gone){b.dam=100;explode(b);b.wreck=9}if(b.wreck){const v=b.v;wreck(b,dt);b.v=v;if(!(t.f&1)){b.wreck=b.yaw=b.hop=b.dam=0;W.fix(b.car);b.noFw=b.noRw=false}else b.wreck=9}
 if(t.f&2&&!b.noFw&&!b.wreck){b.noFw=true;drop(b,'fw')}if(t.f&4&&!b.noRw&&!b.wreck){b.noRw=true;drop(b,'rw')}b.ghost=!!(t.f&8)||performance.now()-t.at>1500;
 if(t.f&16&&b.net==='bot'){b.out=b.out||clock;b.on=false;b.car.o.visible=false}if(t.done&&!b.done)b.done=t.done}
function hits(){if(me.wreck||me.safe>0)return;for(const b of bots){if(!b.on||b.ghost||b.net&&b.wreck)continue;if(me.wreck)return;const g=b.tot-me.tot,d=b.lat-me.lat;if(Math.abs(g)<5&&Math.abs(d)<1.92){const side=Math.sign(d||1),ov=1.92-Math.abs(d),dv=Math.abs(me.va-b.v);if(clock-(me.hd||-9)>.35||dv>9){me.hd=clock;const am=dv>3?(dv-2)*2:1,lz=-cl(g/2.1,-1,1)*2.3;damage(me,am,side*(Math.abs(g)>3.6?.35:.85),lz);if(!b.net)damage(b,am*.9,-side*.8,-lz)}if(!me.wreck&&(me.dir<0||me.sk||me.v<0)&&dv>4&&(g>0?me.va>b.v:b.v>me.va)){const m=(me.va+b.v)/2,k=(me.va-b.v)*.12,u=m-k,n=m+k;spin(Math.sin(me.h0)*u-Math.cos(me.h0)*side*2,-Math.cos(me.h0)*u-Math.sin(me.h0)*side*2,(me.sk?me.om:0)+(Math.random()-.5)*Math.min(1.6,dv*.04)-side*cl(dv/40)*.9);if(!b.net)b.v=Math.max(0,n)}else if(Math.abs(d)>1.15||Math.abs(g)<2.6){me.x-=Math.cos(me.h0)*side*ov*.2;me.z-=Math.sin(me.h0)*side*ov*.2;if(b.net==='human'){me.x-=Math.cos(me.h0)*side*ov*.3;me.z-=Math.sin(me.h0)*side*ov*.3}else b.lat=cl(b.lat+side*ov*.8,-HW-3,HW+3)}else if(g>0&&me.v>b.v){const r=me.v-b.v;me.v=b.v-r*.2;b.v+=r*.4}else if(g<0&&b.v>me.v){const r=b.v-me.v;b.v=me.v-r*.3;me.v+=r*.25}if(clock-(me.ht||-9)>.4){me.ht=clock;me.bump=.6;buzz(45);snd.thud(.35)}}}}
function step(dt){if(st==='grid'){clock+=dt;const n=clock<0?0:Math.min(5,1+Math.floor(clock/.8));if(n!==lightN){lightN=n;[...$('lights').children].forEach((e,i)=>e.className=i<n?'on':'');W.lamps.forEach((l,i)=>l.material.color.set(i<n?0xff2a1a:0x331111));if(n)snd.beep(440,.12)}if(!go&&n===5)go=clock+.8+Math.random()*1.4;me.thr=Math.max(ped.gas,inp.key.ArrowUp||inp.key.KeyW?1:0);me.rpm=mix(me.rpm||.3,.3+.5*me.thr,dt*6);if(go&&clock>=go){st='race';clock=0;me.hd=me.ht=me.sc=me.cr=me.rm=-9;$('lights').hidden=true;W.lamps.forEach(l=>l.material.color.set(0x331111));msg('출발!');snd.beep(880,.4)}return}
 if(st!=='race'&&st!=='end')return;clock+=dt;drive(dt);if(half=!half){field=all();for(const b of bots)if(b.on){if(b.net)netCar(b,dt*2);else if(clock>b.wait)bot(b,dt*2)}me.tow+=(tow(me)-me.tow)*Math.min(1,dt*6)}hits();
 sector(me);for(const b of field)if(!b.me)sector(b);
 const lp=Math.floor(me.tot/L);if(lp>=me.lap&&!me.done){if(me.tot>=0&&lp>=1&&lp>me.lap){const t=clock-me.lapT;me.last=t;me.lapT=clock;const nb=!best||t<best;lapDone(t,nb);me.laps.push(t);if(nb&&!auto){best=t;store.set(BK,t)}me.lap=lp;if(lp>=laps)finish();else msg((nb?'최고 기록 ':'')+fmt(t)+(lp===laps-1?' · 마지막 바퀴':''),2.6)}else if(lp===0&&mode==='ta'&&!me.t0){me.t0=1;me.lapT=clock}}trace()}
// ---------- 구간 기록과 최고 기록과의 차이 ----------
const RK=350,cur=new Float32Array(RK+1),SE=[T.sec[0],T.sec[1]];let curI=0,fast=[0,0,0],mine=store.get(SK,[0,0,0]),ref=store.get(RF,null);if(!Array.isArray(ref)||ref.length!==RK+1)ref=null;if(!Array.isArray(mine)||mine.length!==3)mine=[0,0,0];
// 아직 달린 기록이 없을 때 쓰는 어림 기준: 코스의 목표 속도로 한 바퀴 돈 시간
const prof=(()=>{const a=[];let v=40,t=0;for(let q=0;q<2;q++){t=0;for(let i=0;i<N;i++){if(q){const k=Math.floor(i/N*RK);a[k]??=t}v=Math.min(T.sp[i],Math.sqrt(v*v+2*T.ds*Math.max(.2,Math.min(P.tr(v),5e5/P.m/v)-.8*v*v/P.m-G*T.sl[i])));t+=T.ds/v}}a[RK]=t;return a})();
function clockNew(){curI=0;fast=[0,0,0];me.laps=[];me.qs=[null,null,null];me.qc=0;for(const c of[me,...bots]){c.q=-1;c.qt=0}}
function sector(c){if(c.tot<0||c.done||c.out||c.wreck&&!c.me)return;const p=c.tot%L,q=p<SE[0]?0:p<SE[1]?1:2;if(c.q<0){c.q=q;c.qt=mode==='ta'?clock:0;return}if(q!==(c.q+1)%3)return;const k=c.q,d=clock-c.qt;c.q=q;c.qt=clock;if(d<5)return;const top=!fast[k]||d<=fast[k];if(top)fast[k]=d;if(!c.me)return;const own=!mine[k]||d<=mine[k];me.qs[k]=[d,top&&mode!=='ta'?'f':own?'g':'y'];if(own&&!auto){mine[k]=d;store.set(SK,mine)}if(k===2)me.qc=clock+7}
function lapDone(t,nb){while(curI<=RK)cur[curI++]=t;if(nb||!ref){ref=Array.from(cur,v=>Math.round(v*100)/100);if(!auto)store.set(RF,ref)}curI=0}
function trace(){if(me.tot<0||me.done)return;const k=Math.floor((me.tot%L)/L*RK);while(curI<=k)cur[curI++]=clock-me.lapT}
function delta(){const x=(me.tot%L)/L*RK,i=Math.floor(x);if(!best||me.tot<0||i<6||i>=RK)return null;const a=ref||prof;return clock-me.lapT-(a[i]+(a[i+1]-a[i])*(x-i))*best/a[RK]}
// 갭: 20m마다 지나간 때를 적어 두고, 앞차가 지금 내 자리를 지난 때와 비교한다
const MK=20,M0=400;function stamp(){if(st!=='race'&&st!=='end'||mode==='ta')return;for(const c of[me,...bots]){if(!c.me&&!c.run)continue;if(!c.ts){c.ts=new Float32Array(Math.ceil((laps*L+M0+4000)/MK)).fill(NaN);c.pt=c.tot;c.pc=clock;continue}const d=c.tot-c.pt;if(d<=0)continue;for(let k=Math.floor((c.pt+M0)/MK)+1,e=Math.min(c.ts.length-1,Math.floor((c.tot+M0)/MK));k<=e;k++)c.ts[k]=c.pc+(k*MK-M0-c.pt)/d*(clock-c.pc);c.pt=c.tot;c.pc=clock}}
function when(c,x){const f=(x+M0)/MK,i=Math.floor(f),a=c.ts?.[i],b=c.ts?.[i+1];return b>=0?a+(b-a)*(f-i):a+(clock-a)*(x-(i*MK-M0))/Math.max(1,c.tot-(i*MK-M0))}
function apart(c){const d=c.tot-me.tot,n=Math.abs(d);if(n>=L)return Math.floor(n/L)+'바퀴';const g=d>0?clock-when(c,me.tot):clock-when(me,c.tot);return(g>=0&&g<900?g:n/Math.max(me.v,c.v,20)).toFixed(1)}
function rank(){return[me,...bots.filter(b=>b.run)].sort((a,b)=>a.out||b.out?(a.out&&b.out?b.tot-a.tot:a.out?1:-1):a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.tot-a.tot)}
function finish(){me.done=clock;st='end';show();if(ON?.host)ON.set({h:{...ON.mine.h,x:0}});$('again').textContent=ON&&!ON.host?'대기실로':'다시 달리기';setTimeout(()=>{if(st!=='end')return;show('over');results();middle('res')},1500)}
// 순위 한 줄: 순위, 팀 색, 이름, 기록
const item=(n,t,name,v,me_)=>{const l=document.createElement('li');if(me_)l.className='me';for(const[k,x]of[['i',n],['u',''],['b',name],['span',v]]){if(k==='u'?!t:x==='')continue;const e=document.createElement(k);if(k==='u')e.style.setProperty('--t',t);else e.textContent=x;l.append(e)}return l};
const middle=id=>{const o=$(id),m=o.querySelector('.me'),b=id==='res'?o:o.parentElement;if(m)b.scrollTop=m.offsetTop-b.clientHeight/2};
function results(){const r=rank(),p=r.indexOf(me)+1,w=r[0].done;$('oh').textContent=p===1?'우승!':p+'위';$('ot').textContent=fmt(me.done);$('res').replaceChildren(...r.map((c,i)=>item(i+1,mark(c.team,!c.me),c.me?'나':c.name,c.out?(c.left?'나감':'리타이어'):!c.done?'달리는 중':i?'+'+(c.done-w).toFixed(3):fmt(c.done),c.me)))}
function board(){let l;if(mode==='ta'){const top=Math.min(...me.laps);l=me.laps.map((t,i)=>item(i+1,'',fmt(t),t===top?'최고':'')).reverse();if(!l.length)l=[item('','','아직 기록이 없어요','')]}
 else l=rank().map((c,i)=>{return item(i+1,mark(c.team,!c.me),c.me?'나':c.name,c.me?'':c.out?(c.left?'나감':'리타이어'):(c.tot>me.tot?'−':'+')+apart(c),c.me)});$('board').replaceChildren(...l);middle('board')}
// ---------- 카메라와 그리기 ----------
let cs=null,sh=0;const V=(x,y,z)=>new T3.Vector3(x,y,z);
function pose(c,dt){const o=c.car;o.o.position.set(c.x,c.y+(c.wreck?c.hop:0),c.z);if(c.me)o.o.visible=!(c.safe>0&&!calm&&Math.floor(c.safe*6)%2);o.o.rotation.set(0,-(c.psi+(c.me?0:Math.atan2(c.mv||0,Math.max(c.v,8)))),0,'YXZ');o.o.rotation.x=Math.atan(c.sl)*(c.me?Math.cos(c.psi-(c.h0??c.psi)):1);
 c.spin=(c.spin-c.v*dt/.355)%6.2832;if(c.wreck){o.o.rotation.y-=c.yaw||0;o.o.rotation.z=Math.sin((c.yaw||0)*.8)*Math.min(.5,c.hop*.5)}const cv_=c.me?c.kc||0:T.cu[c.i??0]*cl(c.v/12),sa=c.me?-cl(Math.atan(cv_*3.4)*1.25+c.st*.08,-.3,.3):-cl(Math.atan(cv_*3.4)*1.2,-.3,.3);for(const w of o.w){if(w.front)w.st.rotation.y=sa;w.sp.rotation.x=c.spin*w.side}
 if(c.me){const k=Math.min(1,dt*7);c.roll+=(cl((c.kc||0)*c.v*c.v/40,-1,1)*.028-c.roll)*k;c.pitch+=(cl((c.ax||0)/40,-1,1)*.016-c.pitch)*k;const j=c.off&&c.v>5||c.curb&&c.v>5?.012:0;o.tilt.rotation.set(c.pitch+(Math.random()-.5)*j*.5,0,c.roll+(Math.random()-.5)*j);o.tilt.position.y=(Math.random()-.5)*j;sw(c,dt)}else{c.fl=(c.fl||0)+((T.straight[c.i]&&c.v>38&&!c.done&&!c.wreck?1:0)-(c.fl||0))*Math.min(1,dt*8);o.tilt.rotation.z=cl(cv_*c.v*c.v/40,-1,1)*.022}o.rf.rotation.x=c.fl*215*Math.PI/180;o.ff.rotation.x=c.fl*22*Math.PI/180;{const y=o.u.vY.value,k=Math.min(1,dt*14+(st==='menu'?1:0));y.x=mix(y.x,W.shade(c.s,c.lat),k);y.y=mix(y.y,1-W.amb(c.s,c.lat),k);y.w=W.tun(c.s)}}
const AX=new T3.Vector3(0,.2764,.9611);let ang=0,dispT=0;
// 핸들과 계기 화면
const dc=document.createElement('canvas');dc.width=256;dc.height=176;const dg=dc.getContext('2d'),dt_=new T3.CanvasTexture(dc);dt_.colorSpace=T3.SRGBColorSpace;{const q=new T3.Group(),mt=new T3.MeshBasicMaterial({map:dt_,fog:false}),pl=(w,h,y,v0,v1)=>{const g=new T3.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setY(i,u.getY(i)?v1:v0);const x=new T3.Mesh(g,mt);x.position.set(0,y,.0178);q.add(x)};pl(.099,.055,.012,0,.80);pl(.122,.0072,.056,.86,1);q.rotation.x=-.28;pcar.sw.add(q)}
function sw(c,dt){ang=mix(ang,-cl((c.kc||0)*26+c.st*.35,-1.15,1.15),Math.min(1,dt*14));c.car.sw.quaternion.setFromAxisAngle(AX,ang);pcar.glow.value=mix(pcar.glow.value,cl(c.brk*c.v/55)*1.1,Math.min(1,dt*(c.brk>.1?2.4:1.1)));if(S.cam!==3||(dispT-=dt)>0)return;dispT=.06;const g=dg,n=Math.round(cl(((c.rpm||.3)-.5)/.5)*15);g.fillStyle='#000';g.fillRect(0,0,256,176);for(let i=0;i<15;i++){g.fillStyle=i<n?(i<5?'#31e08a':i<10?'#ff4a3a':'#5a7bff'):'#15161a';g.beginPath();g.arc(12+i*16.6,12,6.4,0,7);g.fill()}g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font='800 104px "Saira Condensed",sans-serif';g.fillText(c.gear+1,128,112);g.font='800 46px "Saira Condensed",sans-serif';g.fillText(Math.round(c.v*3.6),46,82);const e=c.E/P.batt;g.fillStyle=e<.15?'#ff5147':'#2fd6a8';g.fillText(Math.round(e*100),210,82);g.fillStyle='#8f93a0';g.font='700 21px "Saira Condensed",sans-serif';g.fillText('KM/H',46,114);g.fillText('ERS %',210,114);g.fillStyle='#24262e';g.fillRect(12,152,232,12);g.fillStyle=e<.15?'#ff5147':'#2fd6a8';g.fillRect(12,152,232*cl(e),12);dt_.needsUpdate=true}
let orbit=0,slide=0,panel=.47;
function view(dt){const c=me.car.o,q=c.quaternion,b=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(c.position);let pos,look,fov;{const a=+(dressing||looking);slide=calm?a:mix(slide,a,Math.min(1,dt*7));panel=cl(42*parseFloat(document.documentElement.style.fontSize)/vw,0,.7)}
 if(st==='menu'){orbit+=dt*(calm?0:.12);const a=.72+Math.sin(orbit)*.42;/* 꾸미는 동안에는 남은 자리 한가운데에 차가 다 들어오게 물러난다 */const z=1+slide*(cl(1.57*vh/vw/(1-panel),1,3.2)-1),tg=b(-.72,.50,.1);pos=b(Math.sin(a)*5.2*z-.4,1.02+.28*Math.sin(orbit*.7)+(z-1)*.9,-Math.cos(a)*5.2*z);look=tg;fov=44;cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(look)}
 else{const sp=me.v/95;if(me.wreck){const a=me.psi+.7+(3.4-me.wreck)*.25;pos=V(me.x-Math.sin(a)*9,me.y+3.1,me.z+Math.cos(a)*9);look=V(me.x,me.y+.8,me.z);fov=56;cs=me.psi;if(T.id==='monaco'){const i=T.near(pos.x,pos.z,me.i,9),l=(pos.z-T.z[i])*T.tx[i]-(pos.x-T.x[i])*T.tz[i],w=T.wall[l>0?1:0][i]+.2,e=Math.abs(l)-w;if(e>0){const g=Math.sign(l)*e;pos.x+=T.tz[i]*g;pos.z-=T.tx[i]*g}pos.y=Math.max(T.y[i]+2.4,Math.min(pos.y,T.y[i]+4.2))}}else if(S.cam===1){pos=b(0,1.17,.28);look=b(me.st*1.2,.75,-14);fov=66+sp*12}else if(S.cam===2){pos=b(0,.50,-2.62);look=b(me.st*1.4,.5,-20);fov=70+sp*14}else if(S.cam===3){pos=b(0,.800,-.215);look=b(me.st*.9,.70,-9);fov=68+sp*8}
  else{const h=mix(cs??me.psi,0,0);if(cs==null)cs=me.psi;const mt=me.sk&&me.v>5?Math.atan2(me.sx,-me.sz):me.psi;let d=mt-cs;d=Math.atan2(Math.sin(d),Math.cos(d));cs+=d*Math.min(1,dt*(me.sk?3:6.5));const D=5.7+sp*1.1;pos=V(me.x-Math.sin(cs)*D,0,me.z+Math.cos(cs)*D);pos.y=me.y-me.sl*D+1.95;{const e=me.psi-cs,lk=cs+cl(Math.atan2(Math.sin(e),Math.cos(e)),-.4,.4);/* 카메라가 벽 밖으로 나가지 않게 한다 */if(Math.abs(Math.sin(cs-me.h0||0))>.2){const i=T.near(pos.x,pos.z,me.i,9),l=(pos.z-T.z[i])*T.tx[i]-(pos.x-T.x[i])*T.tz[i],w=T.wall[l>0?1:0][i]+.3,o=Math.abs(l)-w;if(o>0){const g=Math.sign(l)*o;pos.x+=T.tz[i]*g;pos.z-=T.tx[i]*g;pos.y+=Math.min(1.2,o*.25)}}look=V(me.x+Math.sin(lk)*7,me.y+me.sl*7+.75,me.z-Math.cos(lk)*7)}fov=56+sp*17+(me.boost?3:0)}
  me.bump=Math.max(0,(me.bump||0)-dt*3);const k=calm?0:me.bump*.12+Math.max(0,me.v-60)*.00022;pos.x+=(Math.random()-.5)*k;pos.y+=(Math.random()-.5)*k;cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(look);if(S.cam&&!calm)cam.rotateZ(-me.st*.02)}
 if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*5+(st==='menu'?1:0));cam.updateProjectionMatrix()}
 const off=st==='menu'?Math.round((1-slide)*90)/1000:S.cam===0?-.05:0,ox=slide>.002?-Math.round(slide*panel*500)/1000:0;if(cam.userOff!==off||cam.userX!==ox||cam.userW!==vw+vh){cam.userOff=off;cam.userX=ox;cam.userW=vw+vh;off||ox?cam.setViewOffset(vw,vh,vw*ox,vh*off,vw,vh):cam.clearViewOffset()}W.sky.position.copy(cam.position);const ct=b(0,0,st==='menu'?0:-W.reach);W.sun.position.copy(ct).addScaledVector(W.sunDir,45);W.sun.target.position.copy(ct);pcar.hel.visible=S.cam!==3||st==='menu'||!!me.wreck}
function drawGuide(){const on=st==='race'&&+S.help>0&&!me.done&&me.dir>0;guide.visible=on;if(!on)return;const i0=me.i+3;for(let j=0;j<LN;j++){const i=T.m(i0+j),l=T.line[i],v=T.sp[i],a=Math.min(1,(LN-j)/14)*.8,need=me.v-v,c=need<-1?[.12,.8,.6]:need<5?[1,.78,.2]:[1,.22,.16];for(const s of[0,1]){const o=l+(s?.24:-.24),k=(j*2+s);lp[k*3]=T.x[i]-T.tz[i]*o;lp[k*3+1]=T.y[i]+.05;lp[k*3+2]=T.z[i]+T.tx[i]*o;lc.set([...c,a],k*4)}}lg.attributes.position.needsUpdate=lg.attributes.color.needsUpdate=true}
// ---------- 달리는 화면 ----------
const rev=$('rev');for(let i=0;i<10;i++)rev.append(document.createElement('i'));const mc=$('map').getContext('2d');let mx0=Math.min(...T.x),mz0=Math.min(...T.z),mk=Math.min(204/(Math.max(...T.x)-mx0),132/(Math.max(...T.z)-mz0));const mdx=212-(Math.max(...T.x)-mx0)*mk,mp=(x,z)=>[mdx+(x-mx0)*mk,10+(z-mz0)*mk],path=new Path2D();for(let i=0;i<=N;i+=3){const[a,b]=mp(T.x[T.m(i)],T.z[T.m(i)]);i?path.lineTo(a,b):path.moveTo(a,b)}path.closePath();
let hudT=0,cache={};const set=(id,t)=>{if(cache[id]!==t){cache[id]=t;$(id).textContent=t}};
const fill=(id,v)=>{const e=$(id),q=Math.round((1-cl(v))*100);if(e.q!==q){e.q=q;e.firstElementChild.style.clipPath=`inset(${q}% 0 0 0)`;e.classList.toggle('lit',q<50)}};
// 바로 앞차와 뒤차: 성과 갭
function near(id,c){const e=$(id),on=c&&!c.out&&st==='race',k=on?c.name.trim().split(/\s+/).pop().replace(/\|/g,'')+'|'+mark(c.team)+'|'+apart(c):'';if(cache[id]===k)return;cache[id]=k;e.style.display=on?'':'none';if(!on)return;const a=k.split('|');e.children[1].style.setProperty('--t',a[1]);e.children[2].textContent=a[0];e.children[3].textContent=a[2]}
function hud(dt){fill('gas',me.thr);fill('brk',me.brk);if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';
 if((hudT-=dt)>0)return;hudT=.06;set('spd',Math.round(Math.abs(me.v)*3.6));
 if(S.gear==='manual'){set('gear',me.v<0?'R':me.gear+1);const n=Math.round(cl(((me.rpm||.3)-.55)/.45)*10);if(cache.n!==n){cache.n=n;[...rev.children].forEach((e,i)=>e.className=i<n?(i<8?'a':'b'):'')}}
 const hp=Math.round(cl(1-me.dam/100)*100);$('hp').hidden=hp>60;set('hp','차체 '+hp+'%');$('hp').className=hp<35?'bad':'';
 const en=Math.round(me.E/P.batt*50)*2,bc='bx'+(inp.boost?' on':me.E<2e5?' low':'');if(cache.en!==en){cache.en=en;$('boost').style.setProperty('--c',en+'%')}if(cache.bc!==bc){cache.bc=bc;$('boost').className=bc;$('boost').setAttribute('aria-pressed',inp.boost)}
 if(mode==='race'){const r=rank(),p=r.indexOf(me)+1;near('ga',r[p-2]);near('gb',r[p]);$('gaps').style.visibility=st==='race'?'':'hidden';if(p!==me.pp){if(me.pp&&st==='race'){const e=$('pos');e.className=p<me.pp?'up':'dn';setTimeout(()=>e.className='',400)}me.pp=p}set('pos',p);set('lapt',cl(me.lap+1,1,laps)+'/'+laps+'바퀴')}
 else{const t=me.tot<0?0:clock-me.lapT,d=st==='race'?delta():null;set('pos',Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0'));set('lapt',best?'최고 '+fmt(best):'첫 기록에 도전하세요');set('dl',d===null?'':(d<0?'−':'+')+Math.min(99,Math.abs(d)).toFixed(2));$('dl').className=d>0?'slow':''}
 mc.clearRect(0,0,224,152);mc.lineJoin='round';mc.lineWidth=9;mc.strokeStyle='#0d0a1f73';mc.stroke(path);mc.lineWidth=4.5;mc.strokeStyle='#fff';mc.stroke(path);for(const c of all().reverse()){const[a,b]=mp(c.x,c.z);mc.beginPath();mc.arc(a,b,c.me?9:c.net==='human'?7:4,0,7);mc.fillStyle=c.me?'#2fd6a8':c.net==='human'?'#ffc24a':'#1b1730';mc.fill();if(c.me||c.net==='human'){mc.lineWidth=3;mc.strokeStyle='#fff';mc.stroke()}}}
// ---------- 소리 ----------
const snd=(()=>{let A,o1,o2,o3,eg,lp,ng,nf,wg,mg,ev;const noise=()=>{const b=A.createBuffer(1,A.sampleRate,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=A.createBufferSource();s.buffer=b;s.loop=true;s.start();return s};
 return{start(){if(!A){try{A=new(window.AudioContext||webkitAudioContext)()}catch{return}mg=A.createGain();mg.gain.value=0;const cp=A.createDynamicsCompressor();mg.connect(cp);cp.connect(A.destination);eg=A.createGain();lp=A.createBiquadFilter();lp.type='lowpass';lp.Q.value=2;const ws=A.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;c[i]=Math.tanh(x*2.6)}ws.curve=c;const mk=(t,g)=>{const o=A.createOscillator(),q=A.createGain();o.type=t;q.gain.value=g;o.connect(q);q.connect(ws);o.start();return o};o1=mk('sawtooth',.34);o2=mk('sawtooth',.26);o3=mk('square',.16);ws.connect(lp);lp.connect(eg);eg.connect(mg);const n=noise();nf=A.createBiquadFilter();nf.type='bandpass';nf.Q.value=5;nf.frequency.value=950;ng=A.createGain();ng.gain.value=0;n.connect(nf);nf.connect(ng);ng.connect(mg);const wf=A.createBiquadFilter();wf.type='lowpass';wf.frequency.value=700;wg=A.createGain();wg.gain.value=0;n.connect(wf);wf.connect(wg);wg.connect(mg);const w=A.createOscillator();w.type='sine';ev=A.createGain();ev.gain.value=0;w.connect(ev);ev.connect(mg);w.start();ev.o=w}A.resume()},
 tick(on){if(!A)return;const t=A.currentTime,s=(p,v,k=.03)=>p.setTargetAtTime(v,t,k);s(mg.gain,on&&S.snd==='1'?.55:0,.08);const f=60+430*(me.rpm||.3);s(o1.frequency,f);s(o2.frequency,f*.5);s(o3.frequency,f*1.505);s(lp.frequency,500+3800*(me.thr*.7+.3)*(me.rpm||.3));s(eg.gain,(me.cut?.1:.16+.2*me.thr));s(ng.gain,me.off?cl(me.v/50)*.3:cl(me.slip)*.4+(me.brk>.7&&me.v>20?.04:0));s(nf.frequency,me.off?260:1050);s(wg.gain,cl(me.v/95)**2*.35);s(ev.o.frequency,500+me.v*16);s(ev.gain,me.boost?.05:0)},
 beep(f,d){if(!A||S.snd!=='1')return;const o=A.createOscillator(),g=A.createGain();o.frequency.value=f;g.gain.setValueAtTime(.16,A.currentTime);g.gain.exponentialRampToValueAtTime(.001,A.currentTime+d);o.connect(g);g.connect(A.destination);o.start();o.stop(A.currentTime+d)},
 thud(v){if(!A||S.snd!=='1')return;const o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.setValueAtTime(130,A.currentTime);o.frequency.exponentialRampToValueAtTime(35,A.currentTime+.22);g.gain.setValueAtTime(cl(.2+v)*.7,A.currentTime);g.gain.exponentialRampToValueAtTime(.001,A.currentTime+.28);o.connect(g);g.connect(A.destination);o.start();o.stop(A.currentTime+.3)},boom(v){if(!A||S.snd!=='1'||v<=0)return;const t=A.currentTime,n=noise(),f=A.createBiquadFilter(),g=A.createGain();f.type='lowpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(70,t+1.5);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+1.9);n.connect(f);f.connect(g);g.connect(A.destination);n.stop(t+2);this.thud(v)},click(){}}})();
// ---------- 메뉴 ----------
const SWATCH=['#d3171e','#7c1020','#f0730f','#f2cd1a','#9ad02b','#0f6b45','#17a6a2','#3fa9e6','#1f5fd0','#12264f','#6b3fd0','#e85a97','#f3dcae','#f3f3ef','#b9c0c6','#4a5058','#15161a'];
let dressing=false,looking=false;
// 그래픽 화면: 위에서 전체 화질을 고르거나 아래에서 하나씩 바꾼다. 바꾸면 옆의 화면에 바로 나온다
const GOPT=[['res','선명도',['낮음','보통','높음','최고']],['sh','그림자',['꺼짐','보통','높음','최고']],['rf','반사',['꺼짐','보통','실시간']],['lt','빛 효과',['꺼짐','보통','강하게']],['ao','입체감',['꺼짐','켜짐']],['mb','속도감',['꺼짐','보통','강하게']],['sc','풍경',['적게','보통','많이','최고']],['cg','색감',['자연스럽게','선명하게','영화처럼']],['fps','프레임 표시',['꺼짐','켜짐']]];
const nowG=()=>S.gfx==='c'?custG():TIER[S.gfx==='a'?autoQ:cl(+S.gfx||0,0,3)];
function lookUi(){const g=nowG();document.querySelectorAll('#gq button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q===S.gfx));[...$('gopts').children].forEach((e,i)=>{const[k,,v]=GOPT[i];e.lastElementChild.textContent=v[k in g?g[k]:+S[k]||0]});$('fps').textContent=S.fps==='1'?$('fps').textContent||'–':''}
$('gopts').append(...GOPT.map(([k,l,v])=>{const e=document.createElement('button');e.className='row';e.append(Object.assign(document.createElement('span'),{textContent:l}),document.createElement('b'));e.onclick=()=>{const g={...nowG()};if(k in g){g[k]=(g[k]+1)%v.length;const t=tierOf(g);S.g=g;S.gfx=t<0?'c':String(t);setGfx()}else{S[k]=String(((+S[k]||0)+1)%v.length);light()}save();lookUi()};return e}));
document.querySelectorAll('#gq button').forEach(b=>b.onclick=()=>{S.gfx=b.dataset.q;save();setGfx();lookUi()});$('lok').onclick=()=>{undress();ui();show('sheet')};
function dressUi(full=true){if(!dressing)return;const t=TEAMS[S.team],b=TEAM0[S.team],o=custom[S.team]||{},k=+S.dc;if(full){$('en').value=tidy(o.n,12);$('en').placeholder=b.n;[0,1].forEach(j=>{$('e'+j).value=tidy(o.d?.[j],12);$('e'+j).placeholder=b.d[j][0]})}
 [...$('esw').children].forEach((e,i)=>{const sw=i<SWATCH.length,on=sw?SWATCH[i].toLowerCase()===t.c[k].toLowerCase():!SWATCH.some(c=>c.toLowerCase()===t.c[k].toLowerCase());e.setAttribute(sw?'aria-pressed':'data-on',on)});$('epick').value=t.c[k];$('esw').lastElementChild.style.setProperty('--c',t.c[k]);document.querySelectorAll('.seg[data-k=dc] i').forEach((e,i)=>e.style.background=t.c[i]);$('ere').disabled=!custom[S.team]}
function redress(i,plate){if(custom[i]&&!Object.keys(custom[i]).length)delete custom[i];store.set('teams',custom);dress(i);if(plate)plates(i);for(const b of bots)if(b.home.team===i){b.home={team:i,name:TEAMS[i].d[b.no][0],code:TEAMS[i].d[b.no][1]};if(!b.net)Object.assign(b,b.home);F.paint(b.car,i,b.no)}pick()}
// 방장이 꾸민 팀은 같은 방 친구들 화면에도 똑같이 나온다. 방에서 나오면 내 설정으로 돌아온다
const kit=()=>Object.keys(custom).filter(i=>TEAM0[i]).map(i=>{const o=custom[i]||{};return[+i,tidy(o.n,12),tidy(o.d?.[0],12),tidy(o.d?.[1],12),Array.isArray(o.c)?TEAMS[i].c.map(c=>c.slice(1)).join(''):'']});
function wear(w){const k=w?JSON.stringify(w):'';if(k===worn)return;worn=k;lent=null;if(Array.isArray(w)){lent={};for(const a of w.slice(0,TEAMS.length))if(Array.isArray(a)&&TEAM0[a[0]])lent[a[0]]={n:a[1],d:[a[2],a[3]],c:/^[0-9a-f]{18}$/i.test(a[4])?a[4].match(/.{6}/g).map(h=>'#'+h):null}}
 TEAMS.forEach((_,i)=>{dress(i);plates(i)});for(const b of bots){const q=b.home.team,[name,code]=TEAMS[q].d[b.no];b.home={team:q,name,code};if(b.net!=='human'){b.name=name;b.code=code}F.paint(b.car,b.team,b.no)}pick()}
// 이름 목록: 한 줄이 한 팀. '팀, 선수, 선수' 순서로 적고 색(#rrggbb)을 덧붙이면 색도 바꾼다
function fillAll(text){const l=text.split(/[\r\n]+/).map(t=>t.trim()).filter(Boolean);if(l.length>1&&/팀/.test(l[0])&&/선수|드라이버/.test(l[0]))l.shift();if(l.length<2)return 0;l.length=Math.min(l.length,TEAMS.length);
 l.forEach((t,i)=>{const c=t.match(/#[0-9a-f]{6}(?![0-9a-z])/gi)||[],r=t.replace(/#[0-9a-f]{6}(?![0-9a-z])/gi,' ').replace(/^\s*(?:[-*•▪]+|\d{1,2}\s*[.)])\s*/,'').trim();let p=r.split(/\s*[,\t|;:\/，、·]\s*|\s+[-–—~]\s+/).filter(Boolean);if(p.length===1&&r.split(/\s+/).length===3)p=r.split(/\s+/);p=p.map(x=>tidy(x,12).trim());
  const o=custom[i]=custom[i]&&typeof custom[i]==='object'?custom[i]:{};if(p[0])o.n=p[0];if(p[1]||p[2])o.d=[0,1].map(j=>p[j+1]||tidy(o.d?.[j],12));if(c.length)o.c=TEAMS[i].c.map((v,k)=>c[k]||v);redress(i,true)});return l.length}
const setC=c=>{const o=custom[S.team]??={};o.c??=[...TEAMS[S.team].c];o.c[+S.dc]=c;redress(S.team);dressUi(false)};
// 화면 하나만 보인다
const show=(...v)=>{if(!v.includes('dress')&&!v.includes('look'))undress();for(const i of['menu','dress','look','hud','stop','sheet','online','over'])$(i).hidden=!v.includes(i)};
// 설정: 줄을 누를 때마다 다음 값으로 바뀐다
const OPT={steer:['조향',['tilt','기울기'],['touch','터치']],sens:['핸들 감도',['0.75','낮게'],['1','보통'],['1.35','높게']],gear:['변속',['auto','자동'],['manual','수동']],ba:['브레이크 도움',['1','켜짐'],['0','꺼짐']],sa:['핸들 도움',['2','강하게'],['1','약하게'],['0','꺼짐']],help:['주행선',['1','켜짐'],['0','꺼짐']],ai:['상대 실력',['0.93','느긋'],['1','잘함'],['1.05','최고']],laps:['바퀴 수',['1','1바퀴'],['3','3바퀴'],['5','5바퀴']],dmg:['파손',['1','폭발까지'],['2','폭발 없이'],['0','꺼짐']],cam:['시점',[0,'뒤에서'],[1,'지붕'],[2,'노즈'],[3,'운전석']],snd:['소리',['1','켜짐'],['0','꺼짐']],gfx:['그래픽',['a','자동'],['0','낮음'],['1','보통'],['2','높음'],['3','최고'],['c','직접']],nm:['방식',['ai','AI와 함께'],['1','1:1 대결']]};
for(const[id,l]of[['opts',['steer','ai','sens','laps','gear','dmg','sa','cam','ba','snd','help','gfx']],['popts',['cam']],['oopts',['nm']]])$(id).append(...l.map(k=>{const e=document.createElement('button');e.className='row';e.dataset.k=k;e.append(Object.assign(document.createElement('span'),{textContent:OPT[k][0]}),document.createElement('b'));e.onclick=()=>next(k);return e}));
// 온라인에서는 방장이 정한 규칙을 모두가 쓴다. 친구는 시점, 조향, 감도, 소리, 그래픽만 바꾼다. 내 설정(own)은 나올 때 돌려놓는다
const RULE=['ai','laps','gear','dmg','sa','ba','help'],cfg=()=>Object.fromEntries(RULE.map(k=>[k,S[k]])),guest=()=>!!ON&&!ON.host;
function rules(c){if(!c||typeof c!=='object')return;own??=cfg();let ch=false;for(const k of RULE){const o=OPT[k].slice(1).find(v=>String(v[0])===String(c[k]));if(o&&String(S[k])!==String(o[0])){S[k]=o[0];ch=true}}if(ch){ui();if(!$('hud').hidden||!$('stop').hidden)toast('방장이 설정을 바꿨어요.',2000)}}
function unrule(){if(own){Object.assign(S,own);own=null;ui()}}
async function next(k){if(guest()&&(RULE.includes(k)||k==='nm'))return;if(k==='gfx'){looking=true;$('app').classList.add('dressing');show('look');lookUi();return}const o=OPT[k].slice(1),i=o.findIndex(v=>String(v[0])===String(S[k]));S[k]=o[(i+1)%o.length][0];if(k==='steer')flat=false;save();if(k==='cam')cs=null;if(ON?.host&&RULE.includes(k))ON.set({h:{...ON.mine.h,c:cfg()}});if(k==='nm'&&ON?.host){ON.set({h:{...ON.mine.h,m:S.nm}});lobby()}ui();if(k==='steer'&&S.steer==='tilt'&&was)await wantTilt()}
function ui(){dressUi();document.querySelectorAll('.row[data-k]').forEach(e=>{const o=OPT[e.dataset.k];e.lastElementChild.textContent=(o.find((v,i)=>i&&String(v[0])===String(S[e.dataset.k]))||o[1])[1]+(e.dataset.k==='gfx'?' ›':'')});document.querySelectorAll('#opts .row').forEach(e=>e.hidden=guest()&&RULE.includes(e.dataset.k));$('osh').hidden=!guest();document.querySelectorAll('.seg[data-k=dc] button').forEach(b=>b.setAttribute('aria-pressed',S.dc===b.dataset.v));const t=S.steer==='touch';$('app').classList.toggle('touch',t);$('app').classList.toggle('man',S.gear==='manual');$('pad').hidden=!t;$('cal').hidden=t}
// 서킷 바꾸기: 고른 서킷을 기억해 두고 화면을 다시 불러온다. 방 번호가 있으면 이어서 들어갈 수 있게 남긴다
function swap(id,code){clearTimeout(swapT);S.trk=id;save();try{sessionStorage.setItem('ff.trk',id)}catch{}if(code)keep(code);const l=$('load');l.hidden=false;l.classList.remove('off');LB(.04);setTimeout(()=>{try{location.hash=id}catch{}try{location.reload()}catch{}},120);setTimeout(()=>{l.hidden=true;toast('화면을 새로고침하면 고른 서킷이 나와요.',6000)},9000)}
// 이름과 모양을 먼저 바꿔 보여 주고, 손을 떼면 그 서킷을 불러온다
let goal=T.id,swapT;function track(){const t=TRACKS.find(t=>t[0]===goal),X=t[2].map(p=>p[0]),Z=t[2].map(p=>p[1]),x=Math.min(...X),z=Math.min(...Z),w=Math.max(...X)-x,h=Math.max(...Z)-z,k=Math.min(52/w,30/h),m=$('tmap');$('tname').textContent=t[1];m.setAttribute('viewBox','0 0 56 34');m.firstElementChild.setAttribute('d','M'+t[2].map(p=>((p[0]-x-w/2)*k+28).toFixed(1)+' '+((p[1]-z-h/2)*k+17).toFixed(1)).join('L')+'Z')}
const hop=d=>{goal=TRACKS[(TRACKS.findIndex(t=>t[0]===goal)+d+TRACKS.length)%TRACKS.length][0];track();clearTimeout(swapT);if(goal!==T.id)swapT=setTimeout(()=>swap(goal),800)},settle=()=>{if(goal===T.id)return true;swap(goal);return false};
document.querySelectorAll('.seg[data-k=dc] button').forEach(b=>b.onclick=()=>{S.dc=b.dataset.v;save();ui()});
async function wantTilt(){if(await tilt()){calib();return}const touch=matchMedia('(pointer:coarse)').matches;S.steer='touch';ui();toast(touch?'여기서는 기울기를 쓸 수 없어 터치로 바꿨어요. 크롬이나 사파리로 열면 기울기로 달릴 수 있어요.':'방향키로 달리세요. Space 부스트, C 시점.',6000)}
let busy=false;async function ready(){if(busy)return false;busy=true;snd.start();try{const e=document.documentElement;if(matchMedia('(pointer:coarse)').matches&&!document.fullscreenElement&&e.requestFullscreen){e.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}}catch{}if(S.steer==='tilt')await wantTilt();busy=false;return true}
function launch(md,gd){undress();show('hud');cache={};was=null;me.t0=me.pp=0;$('app').classList.toggle('lapmode',md==='ta');$('dl').textContent='';reset(md,gd);if(!store.get('hint',0)){store.set('hint',1);toast(S.steer==='touch'?'왼쪽 손잡이를 좌우로 밀면 방향이 바뀌어요.':'휴대폰을 핸들처럼 기울이면 방향이 바뀌어요.',5000)}}
async function begin(md){if(settle()&&await ready()){leave();launch(md)}}
let was=null,back='menu';const pause=()=>{if(st!=='race'&&st!=='grid')return;for(const k in hold)hold[k]=null;ped.gas=ped.brk=inp.pad=0;$('pad').firstElementChild.style.transform='';if(!ON){was=st;st='pause'}$('restart').hidden=!!ON;show('stop');board()};
const undress=()=>{dressing=looking=false;$('app').classList.remove('dressing')};
const home=()=>{settleQ();leave();unflat();wear(null);st='menu';was=null;undress();show('menu');for(const b of bots){b.car.o.visible=b.on=b.run=false;seat(b,null)}FX.clear();fixMe();me.wreck=me.safe=0;me.car.o.visible=true;Object.assign(me,{s:-14,lat:0,v:0,fl:0,st:0,kc:0,wing:false,off:0,curb:0,boost:false,thr:0,brk:0,rpm:.3,slip:0,ax:0,sk:false,va:0,dir:1});setPos(me);me.h0=me.psi};
track();
$('esw').prepend(...SWATCH.map((c,i)=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',['빨강','와인','주황','노랑','연두','초록','청록','하늘','파랑','남색','보라','분홍','크림','흰색','은색','회색','검정'][i]);b.onclick=()=>setC(c);return b}));$('epick').oninput=e=>setC(e.target.value);
$('tedit').onclick=()=>{dressing=true;$('app').classList.add('dressing');show('dress');ui()};$('eok').onclick=()=>{undress();show('menu')};
{const names=()=>{const o=custom[S.team]??={},n=tidy($('en').value,12).trim(),d=[0,1].map(j=>tidy($('e'+j).value,12).trim());if(n)o.n=n;else delete o.n;if(d[0]||d[1])o.d=d;else delete o.d};const all=t=>{const n=fillAll(t);if(n){dressUi();document.activeElement?.blur();toast(n+'팀을 한 번에 바꿨어요.')}return n};for(const i of['en','e0','e1']){$(i).onpaste=e=>{if(all(e.clipboardData?.getData('text')||''))e.preventDefault()};$(i).oninput=()=>{if(/\n/.test($(i).value)){if(all($(i).value))return;$(i).value=$(i).value.replace(/\s*\n\s*/g,' ').trim();$(i).blur()}names();redress(S.team);$('ere').disabled=!custom[S.team]};$(i).onchange=()=>{names();redress(S.team,true);dressUi()};$(i).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};$(i).onfocus=e=>{const t=e.target;setTimeout(()=>t.setSelectionRange(t.value.length,t.value.length))};$(i).onblur=()=>scrollTo(0,0)}}
$('ere').onclick=()=>{delete custom[S.team];redress(S.team,true);dressUi()};
$('race').onclick=()=>begin('race');$('ta').onclick=()=>begin('ta');$('pause').onclick=$('tower').onclick=pause;for(const i of['pause','tower'])press(i,()=>{},()=>setTimeout(()=>{if(!$('hud').hidden)pause()},90));/* 액셀을 밟은 채로 누르면 click 이 오지 않는다 */$('resume').onclick=()=>{show('hud');if(was){st=was;was=null}};$('restart').onclick=()=>begin(mode);$('quit').onclick=$('omenu').onclick=home;
$('opt').onclick=()=>{back='menu';ui();show('sheet')};$('popt').onclick=()=>{back='stop';show('sheet')};$('close').onclick=()=>back==='online'?lobby():show(back);$('oset').onclick=()=>{back='online';ui();show('sheet')};$('kp').onclick=()=>hop(-1);$('kx').onclick=()=>hop(1);
$('again').onclick=()=>{if(!ON)begin(mode);else if(ON.host)hostStart();else lobby()};$('cal').onclick=()=>{calib();toast('지금 각도를 가운데로 맞췄어요.',2200)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!ON)pause();snd.tick(false)}awake()});
Object.assign(me,{roll:0,pitch:0,spin:0,E:P.batt,gear:0,tot:0});pick();home();ui();for(const[id,d]of[['tp',-1],['tx',1],['ep',-1],['ex',1]])$(id).onclick=()=>{S.team=(S.team+d+TEAMS.length)%TEAMS.length;save();pick();dressUi()};
// ---------- 온라인 ----------
var ON=null,raceNo=0,sendT=0,resT=0,typed='',oview='home',linking=false;
const clean=t=>String(t??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g,'').trim().slice(0,8);
function leave(){if(ON){const n=ON;ON=null;n.close();keep('');awake();unrule();ui()}raceNo=0}
const hub=Net.hub,HUB=()=>Net.inClaude(),NO='이 휴대폰은 아직 연결되지 않았어요. 지금 이 브라우저에서 claude.ai에 로그인한 뒤, 이 페이지를 닫았다가 다시 열어 주세요. 이 페이지를 만든 계정으로 로그인해야 해요.';
const why={no1:NO+' (1)',no2:NO+' (2)',no3:'연결이 끊어졌어요. 다시 연결해 주세요. (3)',slow:'연결이 오래 걸려요. 인터넷을 확인하고 다시 눌러 주세요.',none:HUB()?'방금 그 방이 닫혔어요.':'그 번호의 방이 없어요. 번호를 다시 확인해 주세요.',net:'연결이 안 돼요. 인터넷 연결을 확인하고 다시 해 주세요.',full:'방을 만들지 못했어요. 다시 눌러 주세요.'};
function people(){const o=[];if(ON)for(const[id,p]of ON.peers)if(p&&typeof p==='object'&&typeof p.n==='string')o.push({pid:id,name:clean(p.n)||'손님',team:Math.round(num(p.t,0,TEAMS.length-1)),host:!!p.h,p});return o.sort((a,b)=>b.host-a.host||(a.pid<b.pid?-1:1)).slice(0,8)}
const cap=()=>{const h=ON?.hostEntry;return h&&h[1].h.m==='1'?2:8};
function lobby(){show('online');if(st==='end')st='menu';unflat();const v=ON?'room':oview;$('ohome').hidden=v!=='home';$('ocodes').hidden=v!=='code';$('oroom').hidden=v!=='room';$('ohead').textContent={home:'온라인',code:'방 번호로 들어가기',room:'대기실'}[v];$('oset').hidden=v!=='room';$('oback').textContent={home:'닫기',code:'뒤로',room:'나가기'}[v];$('online').classList.toggle('hub',HUB());if(!ON){if(HUB())open_();return}
 const l=people(),n=cap(),he=ON.hostEntry,seen=performance.now();if(he)ON.hs=seen;if(ON.closed){leave();toast('방장이 방을 닫았어요.');visit('home');return}digits('ocode',ON.code);if(HUB())$('olab').textContent=ON.host?l.length>1?'모두 모이면 시작하세요.':'친구도 이 페이지에서 온라인을 누르면 이 방이 보여요.':he?(clean(he[1].n)||'손님')+'의 방':'';$('oopts').hidden=!ON.host;$('olist').classList.toggle('many',l.length>4);$('olist').replaceChildren(...l.map((c,i)=>item('',mark(c.team,c.pid!==ON.id),c.name,i>=n?'구경':c.host?'방장':'',c.pid===ON.id)));
 $('ostart').hidden=!ON.host;$('ostart').disabled=l.length<2;$('otilt').hidden=S.steer!=='tilt'||live()||!matchMedia('(pointer:coarse)').matches;const R=HUB()&&ON.host&&l.length<2?hub.rooms()[0]:null;$('owait').textContent=HUB()&&!hub.ok?'연결이 잠깐 끊겼어요. 다시 잇고 있어요.':ON.host?(l.length>1?HUB()?'':'모두 모이면 시작하세요.':R?'‘'+(clean(R.n)||'손님')+'의 방’도 열려 있어요. 나가기를 누르면 그 방에 들어갈 수 있어요.':HUB()&&hub.all.length>1?'지금 '+hub.all.length+'곳에서 열려 있어요. 기다리는 동안 화면을 켜 두세요.':HUB()&&Date.now()-hub.at>6000?'아직 이 페이지를 연 곳은 여기뿐이에요. 기다리는 동안 화면을 켜 두세요.':'친구가 들어오면 시작해요.'):!he&&seen-(ON.hs||0)>4000?'방장이 자리를 비웠어요. 돌아오면 이어져요.':he?.[1].h.x?'지금 경기 중이에요. 다음 경기부터 함께해요.':'방장이 시작하면 바로 출발해요.'}
const live=()=>performance.now()-tiltAt<800,tiltOn=async()=>{if(await tilt())calib();else{S.steer='touch';ui();toast('여기서는 기울기를 쓸 수 없어 터치로 달려요.')}if(ON&&!$('online').hidden)lobby()};
// 방에 있는 동안에는 화면이 저절로 꺼지지 않게 한다. 꺼지면 연결도 끊긴다
let lock=null;function awake(){const w=navigator.wakeLock,f=document.featurePolicy;if(!w||f&&!f.allowsFeature('screen-wake-lock'))return;if(ON&&!document.hidden)lock??=w.request('screen').then(l=>{l.onrelease=()=>{lock=null};return l}).catch(()=>null);else if(lock){const p=lock;lock=null;p.then(l=>l?.release().catch(()=>{}))}}
// Claude 페이지 안의 온라인 첫 화면: 지금 열린 방이 저절로 뜨고, 누르면 들어간다
let shown='';function open_(){const ok=hub.ok,R=ok?hub.rooms().slice(0,6):[],n=hub.all.length,w=hub.st,key=JSON.stringify([R,linking]);
 $('olive').textContent=w==='no'?why['no'+hub.why]:!ok?hub.t&&Date.now()-hub.t>12000?'연결이 오래 걸려요. 인터넷을 확인해 주세요.':'연결하는 중이에요…':n>1?'연결됐어요. 지금 '+n+'곳에서 열려 있어요.':Date.now()-hub.at<6000?'연결됐어요.':'연결됐어요. 아직 이 페이지를 연 곳은 여기뿐이에요.';$('oretry').hidden=ok||w!=='no'&&Date.now()-hub.t<12000;$('omake').disabled=w==='no'||linking;$('onone').hidden=!!R.length;$('onone').textContent=ok?'아직 열린 방이 없어요. 한 명이 방을 만들면 여기에 바로 떠요.':w==='no'?'연결되면 친구가 만든 방이 여기에 떠요.':'방을 찾고 있어요…';if(key===shown)return;shown=key;
 $('orooms').replaceChildren(...R.map(o=>{const e=document.createElement('button'),u=document.createElement('u'),t=document.createElement('span'),k=TRACKS.find(t=>t[0]===o.k);e.style.setProperty('--t',mark(Math.round(num(o.team,0,TEAMS.length-1)),true));t.textContent=(clean(o.n)||'손님')+'의 방';t.append(Object.assign(document.createElement('small'),{textContent:(k?k[1]+', ':'')+o.c+'명'+(o.x?', 경기 중':'')}));e.disabled=linking;e.append(u,t,Object.assign(document.createElement('b'),{textContent:'들어가기'}));e.onclick=()=>connect(false,o.g);return e}))}
hub.on(()=>{const n=ON||!hub.ok?0:hub.rooms().length;if(+($('on').dataset.n||0)!==n){if(n)$('on').dataset.n=n;else delete $('on').dataset.n}if(!ON&&!$('online').hidden&&oview==='home')open_()});
const digits=(id,t)=>$(id).replaceChildren(...[0,1,2,3].map(i=>Object.assign(document.createElement('span'),{textContent:t[i]||''})));
function hostStart(){const l=people().slice(0,cap());if(l.length<2){lobby();return}const duel=S.nm==='1',used=new Set(),hs=l.map(c=>{let i=[c.team*2+1,c.team*2].find(k=>!used.has(k));if(i===undefined)i=bots.findIndex((_,k)=>!used.has(k));used.add(i);return[c.pid,i,c.team,c.name]});for(let i=hs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[hs[i],hs[j]]=[hs[j],hs[i]]}
 let order=hs.map(h=>h[1]);if(!duel){const r=bots.filter(b=>!used.has(b.idx)).map(b=>[b.idx,b.k+Math.random()*.012]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]).slice(0,22-hs.length),at=Math.max(0,11-(hs.length>>1));order=[...r.slice(0,at),...order,...r.slice(at)]}
 const h={...ON.mine.h,c:cfg(),m:S.nm,l:+S.laps,r:Math.floor(Date.now()/1000)%1e5+1,x:1,go:+(4+Math.random()*1.2).toFixed(2),o:order,hs};lend(4);ON.set({h,b:0,s:0});netRace(h)}
// 새 친구가 들어올 때와 경기를 시작할 때만 잠깐 실어 보낸다
function lend(t=2.5){const w=ON?.host?kit():[];if(w.length){ON.set({w});ON.wT=t}}
function netRace(h){if(!ON||h.r===raceNo)return;const hs=(Array.isArray(h.hs)?h.hs:[]).slice(0,8).map(a=>({pid:String(a[0]),idx:Math.round(num(a[1],0,bots.length-1)),team:Math.round(num(a[2],0,TEAMS.length-1)),name:clean(a[3])||'손님'}));if(!hs.some(a=>a.pid===ON.id))return;raceNo=h.r;if(S.steer==='tilt'){if(live())calib();else{flat=true;S.steer='touch';ui()}}const order=[...new Set((Array.isArray(h.o)?h.o:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<bots.length))];for(const a of hs)if(!order.includes(a.idx))order.push(a.idx);
 ON.set({s:0});launch('race',{id:ON.id,host:ON.host,hs,order,laps:Math.round(num(h.l,1,9,3)),go:num(h.go,3.3,8,4.5)})}
function feed(b,a){if(!Array.isArray(a)||a[6]!==raceNo)return;const q=a[7];if(b.tgt&&q===b.tgt.q)return;b.tgt={q,at:performance.now(),tot:num(a[0]/10,-400,1e6),lat:num(a[1]/100,-20,20),v:num(a[2]/10,-60,120),rel:num(a[3]/1000,-3.2,3.2),kc:num(a[4]/1e4,-.2,.2),f:a[5]|0,done:num(a[8]/1000,0,1e5)}}
function onNet(){if(!ON)return;const h=ON.hostEntry;if(ON.host){const n=ON.peers.size,more=n>(ON.np||1);ON.np=n;if(more)lend()}else if(h){rules(h[1].h.c);if(Array.isArray(h[1].w)&&h[1].w.length)wear(h[1].w)}if(!ON.host&&h&&h[1].h.r)netRace(h[1].h);
 if(raceNo&&st!=='menu'){for(const b of bots)if(b.net==='human'&&b.run){feed(b,ON.peers.get(b.pid)?.s)}
  const B=!ON.host&&h&&h[1].b;if(Array.isArray(B)&&B[0]===raceNo)for(let i=2;i+4<B.length+0;i+=5){const b=bots[B[i]|0];if(b&&b.net==='bot'&&!(b.tgt&&b.tgt.q===B[1])){const c=B[i+4]|0;b.tgt={q:B[1],at:performance.now(),tot:num(B[i+1]/10,-400,1e6),lat:num(B[i+2]/100,-20,20),v:num(B[i+3]/10,0,120),rel:0,kc:0,f:c&31,done:c>31?(c>>5)/50:0}}}}
 if(!$('online').hidden)lobby()}
function lostNet(){if(!ON)return;const r=st==='race'||st==='grid';leave();for(const b of bots)if(b.net==='bot')b.net=null;else if(b.net==='human'&&b.on){b.left=true;b.out=clock||.01;b.on=b.car.o.visible=false}if(r)msg('연결이 끊겨 혼자 달려요',3);else{toast('방 연결이 끊어졌어요.');if(!$('online').hidden)lobby()}}
// 기울기를 허락하면 화면이 새로 열리고, 서킷이 다르면 다시 불러온다. 돌아와서 저절로 이어 들어가도록 적어 둔다
const keep=v=>{try{v?sessionStorage.setItem('ff.join',v+' '+Date.now()):sessionStorage.removeItem('ff.join')}catch{}};
async function connect(host,c=typed,auto){if(linking)return;linking=true;S.nick=clean($('nick').value)||S.nick||'레이서'+(10+Math.floor(Math.random()*90));$('nick').value=S.nick;save();if(!auto){keep(host?'make':c);if(!await ready()){keep('');linking=false;return}}
 wear(null);const n=new Net();$('ostat').textContent=host?'방을 만들고 있어요…':'방에 들어가고 있어요…';if(HUB()&&!ON)open_();
 try{await n.open(host,c,host?{n:S.nick,t:S.team,h:{m:S.nm,r:0,t:Date.now(),k:T.id,c:cfg()}}:{n:S.nick,t:S.team});const k=n.hostEntry?.[1].h.k||'forest';if($('online').hidden){n.close();keep('')}else if(!host&&k!==T.id&&TRACKS.some(t=>t[0]===k)){n.close();$('ostat').textContent='방장이 고른 '+TRACKS.find(t=>t[0]===k)[1]+' 서킷을 불러오고 있어요…';swap(k,c);setTimeout(()=>linking=false,9000);return}else{ON=n;awake();if(!host)rules(n.hostEntry?.[1].h.c);ui();keep((host?'make':'')+n.code);raceNo=!host&&n.hostEntry?.[1].h.r||0;n.onchange=onNet;n.onlost=lostNet;$('ostat').textContent=''}}catch(e){n.close();keep('');typed='';$('ostat').textContent=why[e.message]||why.net}linking=false;keyed();if(!$('online').hidden)lobby()}
function keyed(){digits('otyped',typed);$('oenter').disabled=typed.length<4}
// 내 상태를 초당 15번쯤 보낸다. 방장은 AI 차들의 자리도 함께 보낸다
let seq=0;function netTick(dt){if(!ON)return;if(ON.wT>0&&(ON.wT-=dt)<=0)ON.set({w:0});if((ON.kt=(ON.kt||0)+dt)>15){ON.kt=0;keep((ON.host?'make':'')+ON.code)}
 // 소식이 끊긴 친구 차는 치우고, 다시 오면 되살린다. 내 화면이 멈췄다 돌아온 때는 처음부터 다시 잰다
 const now=performance.now();if(now-(ON.nt||now)>1500)for(const b of bots){b.born=now;if(b.tgt)b.tgt.at=now}ON.nt=now;
 for(const b of bots)if(b.net==='human'&&b.run){const a=now-(b.tgt?b.tgt.at:b.born);if(a<1500){if(!b.on)b.on=b.car.o.visible=true;if(b.left){b.left=false;b.out=0}}else if(b.on&&a>(ON.peers.has(b.pid)?12000:4000)){b.on=b.car.o.visible=false;if(!b.done){b.left=true;b.out=clock||.01;msg(b.name+' 님이 나갔어요',2.5)}}}
 if(!ON.host&&raceNo&&(st==='race'||st==='end')){const h=ON.hostEntry;ON.hl=h&&h[1].h.r===raceNo?0:(ON.hl||0)+dt;if(ON.hl>5)for(const b of bots)if(b.net==='bot'){b.net=null;b.nl=0;b.E=P.batt}}
 if(!raceNo||st==='menu'||(sendT+=dt)<.066)return;sendT=0;seq=(seq+1)%1e6;const r=me.h0===undefined?0:me.psi-me.h0,rel=Math.atan2(Math.sin(r),Math.cos(r))+(me.wreck?0:0),R=Math.round,f=(me.wreck?1:0)|(me.noFw?2:0)|(me.noRw?4:0)|(me.safe>0?8:0),o={s:[R(me.tot*10),R(me.lat*100),R(me.va*10),R(rel*1000),R((me.kc||0)*1e4),f,raceNo,seq,R(me.done*1000)]};
 if(ON.host&&S.nm!=='1'){const B=[raceNo,seq];for(const b of bots)if(b.run&&!b.net)B.push(b.idx,R(b.tot*10),R(b.lat*100),R(b.v*10),((b.on?0:16)|(b.wreck?1:0)|(b.noFw&&!b.wreck?2:0)|(b.noRw&&!b.wreck?4:0))+(b.done?R(b.done*50)*32:0));o.b=B}ON.set(o)}
const visit=v=>{oview=v;typed='';keyed();$('ostat').textContent='';lobby()};$('on').onclick=()=>{if(goal!==T.id){swap(goal,'home');return}$('nick').value=S.nick;visit('home')};$('ojoin').onclick=()=>visit('code');$('omake').onclick=()=>connect(true);$('oenter').onclick=()=>connect(false);$('oretry').onclick=()=>{keep('home');location.reload()};$('otilt').onclick=tiltOn;$('ostart').onclick=async()=>{if(!$('otilt').hidden)await tiltOn();if(ON?.host)hostStart()};$('oback').onclick=()=>{if(!ON&&oview==='code')visit('home');else home()};
$('okeys').append(...'123456789 0⌫'.split('').map(k=>{const b=document.createElement('button');b.textContent=k;if(k==='⌫')b.setAttribute('aria-label','지우기');b.onclick=()=>{typed=k==='⌫'?typed.slice(0,-1):(typed+k.trim()).slice(0,4);keyed()};return b}));
// 서킷을 바꾸고 돌아왔으면 방 번호를 채워 둔다
addEventListener('click',()=>snd.start(),{once:true,capture:true});
{let j='';try{j=sessionStorage.getItem('ff.join')||''}catch{}keep('');const m=j.match(/^(home|make)?(\d{4})? (\d+)$/);if(m&&Date.now()-m[3]<9e5){$('nick').value=S.nick;visit('home');if(m[1]==='make')connect(true,m[2]||'',true);else if(m[2])connect(false,m[2],true)}}
// ---------- 반복 ----------
let last=performance.now(),acc=0,ft=16,slow=0;
// 자동: 버벅이면 무거운 것부터 하나씩 뺀다. 세 번 빼도 그대로면 화면 자체가 느린 것(절전 모드 등)이라 되돌린다
const LESS=[()=>gq.rf>1&&(gq.rf=1),()=>gq.ao>0&&!(gq.ao=0),()=>prk>.82&&(prk=.80),()=>gq.lt>1&&(gq.lt=1),()=>prk>.66&&(prk=.64)];
function ease(){const back=()=>{gq={...tune.g};prk=tune.p;tune.off=true;tune.n=0;light()};if(tune.n){if(ft<=tune.ft*.95)tune.miss=0;else if(++tune.miss>2)return back()}if(!tune.miss){tune.g={...gq};tune.p=prk;tune.ft=ft}if(LESS.some(f=>f())){tune.n++;light()}else if(tune.miss)back();else tune.off=true}
// 한 경기 동안 많이 뺐으면 다음부터는 한 단계 낮춰 시작한다
function settleQ(){if(S.gfx!=='a'||tune.n<3||autoQ<1)return;autoQ--;store.set('aq',autoQ);setGfx()}
let fn=0,ff=0;function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;tick(dt);fn++;if(now-ff>500){const n=Math.round(fn*1000/(now-ff))+' 프레임';fn=0;ff=now;if(S.fps==='1')$('fps').textContent=n;if(looking)$('gfps').textContent=n}
 if(!document.hidden&&dt<.09&&S.gfx==='a'&&!tune.off&&!looking){ft=mix(ft,dt*1000,.05);if(ft>21.5){if((slow+=dt)>1.5){slow=0;ease()}}else slow=Math.max(0,slow-dt*.5)}requestAnimationFrame(frame)}
const MP=new T3.Matrix4();
function tick(dt,draw_=true){netTick(dt);if(st==='end'&&!$('over').hidden&&(resT+=dt)>1){resT=0;results()}if(ON&&!$('stop').hidden&&(resT+=dt)>1){resT=0;board()}if(!$('online').hidden&&(resT+=dt)>1){resT=0;lobby()}if(st!=='pause'){acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120}stamp()}if(!draw_)return;const pd=st==='pause'?0:dt;pose(me,pd);F.spinLook(pcar,me.v);let n=0;const pad=c=>{if(c.wreck||!c.car.o.visible)return;c.car.o.updateMatrixWorld();pads.setMatrixAt(n++,c.car.o.matrixWorld)};pad(me);for(const b of bots)if(b.on){pose(b,pd);if(Math.abs(b.x-me.x)+Math.abs(b.z-me.z)<130)pad(b);if(b.tag)b.tag.visible=!b.wreck&&Math.hypot(b.x-me.x,b.z-me.z)<180}pads.count=n;pads.instanceMatrix.needsUpdate=true;
 view(dt);cam.updateMatrixWorld();F.u.uS.value=me.tot;F.u.uAx.value.set(Math.sin(me.h0??me.psi),-Math.cos(me.h0??me.psi));W.s=me.s;W.tick(pd,cam);fleet.update(bots,cam);trail(pd);drawGuide();if(!$('hud').hidden)hud(dt);snd.tick(st==='race'||st==='grid'||st==='end');FX.tick(pd,vh*pr/(2*Math.tan(cam.fov*Math.PI/360)));draw()}
// 달리면서 생기는 것: 바닥 불꽃, 타이어 연기, 흙먼지
const HPI=Math.PI/2;function trail(dt){if(!dt||st==='menu'||Q<0)return;for(const c of field){if(c.wreck||c.done&&!c.me)continue;const d=c.me?0:Math.hypot(c.x-me.x,c.z-me.z);if(d>90)continue;const[vx,vz]=vel(c),sx=Math.sin(c.psi),cz=Math.cos(c.psi),at=(l,z)=>[c.x+cz*l-sx*z,c.z+sx*l+cz*z];
  if(c.v>70&&!c.off&&Math.random()<dt*(c.me?3.2:2)*cl((c.v-66)/20)){const[x,z]=at((Math.random()-.5)*.8,1.6);FX.under(x,c.y+.05,z,vx,vz,c.me?16:9)}
  const sf=c.me&&c.off?W.surf(c.i,c.lat):0;if(c.me&&c.off&&sf<2&&c.v>9&&Math.random()<dt*55){const l=Math.random()<.5?-.8:.8,[x,z]=at(l,1.9),g=sf===1;FX.dust(x,c.y+.1,z,vx,vz,g)}
  if(c.me&&!c.off&&c.v>18&&(c.slip>.45||c.brk>.93&&c.v>45&&Math.random()<.25)&&Math.random()<dt*40){const l=Math.random()<.5?-.79:.79,[x,z]=at(l,c.slip>.45?1.7:-1.7);FX.tyre(x,c.y+.12,z,vx,vz)}}}
window.GAME={gfx,setGfx,tune,ease,look,get gq(){return gq},get mir(){return mir},set ft(v){ft=v},F,cam,fleet,get Q(){return Q},get post(){return post},get fast(){return fast},get net(){return ON},get raceNo(){return raceNo},rank,apart,pilot,GRIP,boost,damage,explode,me,bots,S,ped,inp,step,tick,reset,begin,rd,get st(){return st},get clock(){return clock},set auto(v){auto=v},set orbit(v){orbit=v}};
// 그림을 다 읽은 뒤 주변 반사를 만들고, 이 기기에 맞는 화질을 재서 고른다
async function boot(){const dr=Object.keys(custom).filter(i=>TEAMS[i]);if(dr.some(i=>custom[i]?.d)){try{await Promise.race([document.fonts?.load?.('800 52px "Saira Condensed"'),new Promise(r=>setTimeout(r,1500))])}catch{}for(const i of dr)plates(+i)}const p=new T3.PMREMGenerator(rd),t=p.fromScene(W.envScene(),0,.1,200).texture;p.dispose();F.setEnv(t);W.setEnv(t);for(const x of[W.kit])if(x)x.envMap=null;const L_=$('load');
 if(window.NOLOOP){window.FQ===undefined?setGfx():gfx(window.FQ);L_.hidden=true;GAME.ready=true;return}
 const px=new Uint8Array(4),gl=rd.getContext(),run=n=>{const t=performance.now();for(let i=0;i<n;i++)tick(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return(performance.now()-t)/n},nap=()=>new Promise(r=>setTimeout(r,30));
 if(S.gfx!=='a')setGfx();else{const cap=cl(+store.get('aq',3),0,3),time=async q=>{gfx(q);await nap();run(2);await nap();return run(4)};autoQ=Math.min(1,cap);const a=await time(autoQ);if(a>24&&autoQ)autoQ=0;else if(a<11&&cap>1){const b=await time(2);if(b<13)autoQ=2;if(b<9&&cap>2&&await time(3)<12)autoQ=3}if(Q!==autoQ)gfx(autoQ)}
 await nap();run(1);if($('nick'))L_.classList.add('off');setTimeout(()=>{if(L_.classList.contains('off'))L_.hidden=true},700);if(navigator.standalone===false&&!window.claude&&top===window&&!store.get('home',0)){store.set('home',1);setTimeout(()=>toast('공유 단추에서 \'홈 화면에 추가\'를 누르면 꽉 찬 화면으로 달릴 수 있어요.',9000),1500)}last=performance.now();GAME.ready=true;requestAnimationFrame(frame)}
const tell=()=>{const b=$('lb');if(b)b.style.transform=`scaleX(${.55+.4*(1-F.left/F.all)})`;if(!F.left)setTimeout(boot,20)};if(F.left){F.onload=tell}else boot();
}

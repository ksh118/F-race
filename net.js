// 온라인 연결. 각자 자기 상태(작은 객체 하나)를 올리면 같은 방에 있는 모두가 받아 본다.
// Claude 페이지 안에서는 지금 이 페이지를 연 사람들이 모두 모이는 자리 하나를 같이 쓰고, 방은 상태에 적은 번호(g)로 나눈다.
// 직접 올린 사이트에서는 휴대폰끼리 바로 잇는다.
(function(){
const wait=ms=>new Promise(r=>setTimeout(r,ms)),limit=(p,ms,e)=>Promise.race([p,wait(ms).then(()=>{throw Error(e)})]);
const inClaude=()=>!!(window.claude&&window.claude.use),code=()=>String(1000+Math.floor(Math.random()*9000)),obj=o=>o&&typeof o==='object';
// ---- 모두가 모이는 자리. st: off 시작 전, wait 잇는 중, on 연결됨, no 여기서는 안 됨(why: 1 기능 없음, 2 허용 안 됨, 3 끊김)
const hub={st:'off',why:'',t:0,was:false,id:null,all:[],r:null,subs:new Set(),
 get ok(){return this.st==='on'||this.st==='wait'&&this.was&&Date.now()-this.t<2500},
 on(f){this.subs.add(f);return()=>this.subs.delete(f)},tell(){for(const f of[...this.subs])f()},
 async start(){if(this.st!=='off')return;this.st='wait';this.t=Date.now();let r=null;try{r=await window.claude.use('room')}catch{}
  const end=e=>{if(this.st==='no')return;this.st='no';this.why=!e?1:e.code==='not_granted'?2:3;this.tell()};if(!r)return end();this.r=r;
  r.onPeers(c=>{this.all=c.peers.filter(p=>p.kind==='viewer');const m=this.all.find(p=>p.sameTab);if(m)this.id=m.peer;this.tell()},end);
  r.onConnection(c=>{if(this.st!=='no'){this.st=c?'on':'wait';if(c&&!this.was){this.was=true;this.at=Date.now()}this.t=Date.now();this.tell()}},end)},
 async ready(ms){this.start();const t=Date.now();while(Date.now()-t<ms){if(this.st==='no')return false;if(this.st==='on'&&this.id)return true;await wait(80)}return false},
 host(g){return this.all.find(p=>!p.sameTab&&obj(p.presence)&&p.presence.g===g&&obj(p.presence.h))},
 // 지금 열려 있는 방
 rooms(){const m=new Map();for(const p of this.all){const s=p.presence;if(p.sameTab||!obj(s)||!obj(s.h)||typeof s.n!=='string'||!/^\d{4}$/.test(s.g))continue;const t=+s.h.t||0,o=m.get(s.g);if(!o||t>o.t)m.set(s.g,{g:s.g,n:s.n,team:s.t,t,k:String(s.h.k||''),x:!!s.h.x})}
  return[...m.values()].map(o=>({...o,c:this.all.filter(p=>obj(p.presence)&&p.presence.g===o.g).length})).sort((a,b)=>a.t-b.t)}};
class Net{constructor(){this.peers=new Map();this.id=null;this.mine={};this.host=false;this.code='';this.onchange=()=>{};this.onlost=()=>{}}
 async open(host,c,first){this.host=host;this.mine=first;const k=inClaude()?'room':'p2p';for(let i=0;i<(host?5:1);i++){this.code=host?(i||!c?code():c):c;const r=await this[k](host,!!c&&!i);if(r)return}throw Error(host?'full':'none')}
 // ---- Claude 페이지 안
 async room(host,back){if(!await hub.ready(15000))throw Error(hub.st==='no'?'no'+hub.why:'slow');
  if(host){while(!back&&hub.host(this.code))this.code=code()}else for(const t=Date.now();!hub.host(this.code);await wait(100))if(Date.now()-t>8000)return false;
  this.id=hub.id;const pull=()=>{if(hub.st==='no'){this.onlost();return}const m=new Map();for(const p of hub.all)if(!p.sameTab&&obj(p.presence)&&p.presence.g===this.code)m.set(p.peer,p.presence);m.set(this.id,this.mine);this.peers=m;this.onchange()},off=hub.on(pull);
  // 한 번에 보낼 수 있는 크기를 넘으면 팀 꾸민 내용을 빼고 다시 보낸다
  this._send=()=>{const o={...this.mine,g:this.code};hub.r.presence(o).catch(e=>{if(e&&e.code==='invalid_argument'&&o.w)hub.r.presence({...o,w:0}).catch(()=>{})})};
  this._close=()=>{off();hub.r.presence({n:null,t:null,g:null,h:null,s:null,b:null,w:null,z:host?this.code:null}).catch(()=>{})};pull();this._send();return true}
 // ---- 직접 올린 사이트: 휴대폰끼리 바로 잇고, 그 길이 막힌 통신망이면 중계 서버를 거친다
 async p2p(host){const load=(src,k)=>window[k]?0:new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('net'));document.head.append(s)});
  const pre='fogforest-gp-',opt=window.PEER_OPTS||{},obj2=(d,n)=>obj(d)&&JSON.stringify(d).length<n,done=[];let dead=false;const end=()=>{dead=true;for(const f of done)try{f()}catch{}};
  // 중계 서버 여러 곳에 모두 붙는다. 방장과 친구가 같은 곳에서 만나면 된다
  const base='f-race/v1/'+this.code,relay=async(sub,got)=>{await limit(load(window.MQTT_SRC||'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js','mqtt'),10000,'net');return(window.RELAYS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt']).map(u=>{const m=mqtt.connect(u,{clientId:'fr'+Math.random().toString(36).slice(2,14),connectTimeout:8000,reconnectPeriod:2500,keepalive:20});done.push(()=>m.end(true));m.on('error',()=>{});m.on('connect',()=>m.subscribe(sub));m.on('message',(t,b)=>{if(dead||b.length>60000)return;let d;try{d=JSON.parse(b.toString())}catch{return}got(m,t,d)});return m})};
  const put=(m,t,d)=>{if(m.connected&&m.stream?.socket?.bufferedAmount!==undefined&&m.stream.socket.bufferedAmount>60000)return;if(m.connected)m.publish(t,JSON.stringify(d),{qos:0})};
  const rtc=async()=>{await limit(load(window.PEER_SRC||'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','Peer'),10000,'net');const P=host?new Peer(pre+this.code,opt):new Peer(opt);done.push(()=>P.destroy());await limit(new Promise((ok,no)=>{P.on('open',ok);P.on('error',e=>no(Error(e.type==='unavailable-id'?'taken':'net')))}),10000,'net');return P};
  if(host){const links=new Map(),gone=(id,c)=>{const l=links.get(id);if(l&&(!c||l.c===c)){links.delete(id);if(this.peers.delete(id))this.onchange()}},hear=(id,d,how)=>{if(dead||!obj2(d,6000))return;let l=links.get(id);if(!l){if(links.size>=7)return;l={};links.set(id,l)}Object.assign(l,how,{t:Date.now()});if(d.h)delete d.h;if(d.bye){gone(id);return}this.peers.set(id,d);this.onchange()};
   this.id='h'+Math.random().toString(36).slice(2,10);this.peers=new Map([[this.id,this.mine]]);let M=[];
   const viaRelay=relay(base+'/g/+',(m,t,d)=>hear(t.split('/').pop().slice(0,24),d,{m})).then(l=>{M=l;return limit(new Promise(ok=>l.forEach(m=>m.on('connect',ok))),9000,'net')}),direct=rtc().then(P=>{P.on('connection',c=>{c.on('data',d=>hear(c.peer,d,{c}));const bye=()=>gone(c.peer,c);c.on('close',bye);c.on('error',bye)});P.on('disconnected',()=>{if(!dead)try{P.reconnect()}catch{}})});
   try{await direct}catch(e){if(e.message==='taken'){end();viaRelay.catch(()=>{});return false}try{await viaRelay}catch{end();throw Error('net')}}viaRelay.catch(()=>{});
   let k=0;const iv=setInterval(()=>{k++;this.peers.set(this.id,this.mine);const now=Date.now();for(const[id,l]of links)if(now-l.t>9000){l.c?.close();gone(id)}const all=Object.fromEntries(this.peers);let far=false;for(const l of links.values())if(l.m)far=true;else if(l.c?.open&&(l.c.dataChannel?.bufferedAmount||0)<60000)l.c.send(all);if(far?k%2===0:k%12===0)for(const m of M)put(m,base+'/h',all)},66);done.push(()=>clearInterval(iv));
   this._send=()=>{};this._close=()=>{for(const m of M)put(m,base+'/h',{bye:1});setTimeout(end,250);dead=true;clearInterval(iv)};return true}
  // 친구: 두 길을 함께 두드린다. 바로 이어지면 그쪽을, 5초 안에 안 되면 중계를 쓴다
  let t=0,use=null,seen=null,none=false;const rid='g'+Math.random().toString(36).slice(2,12),lost=()=>{if(!dead){end();this.onlost()}},hear=d=>{if(dead||!obj2(d,40000))return;t=Date.now();const m=new Map(Object.entries(d).filter(([,p])=>obj(p)).slice(0,12));m.set(this.id,this.mine);this.peers=m;this.onchange()};let first=null;
  const viaRelay=relay(base+'/h',(m,tp,d)=>{if(d&&d.bye){if(use==='m')lost();return}if(!seen){seen=m;first=d}if(use==='m'&&m===seen)hear(d)}).catch(()=>{});
  const direct=rtc().then(P=>new Promise((ok,no)=>{const c=P.connect(pre+this.code,{reliable:false,serialization:'json'});let q=null;c.on('open',()=>ok({P,c,last:()=>q}));c.on('data',d=>{q=d;if(use==='c')hear(d)});c.on('close',()=>{if(use==='c')lost()});P.on('error',e=>{if(e.type==='peer-unavailable')none=true;no(Error('x'))})}));let D=null;direct.then(d=>{D=d},()=>{});
  const at=Date.now();while(!D){const w=Date.now()-at;if(seen&&(none||w>5000))break;if(w>(none?6000:15000)){end();if(none)return false;throw Error('net')}await wait(60)}
  if(D){use='c';this.id=D.P.id;done.push(()=>D.c.close())}else{use='m';this.id=rid;this.far=true}t=Date.now();this.peers=new Map([[this.id,this.mine]]);const send=()=>{if(use==='c'){if(D.c.open)D.c.send(this.mine)}else put(seen,base+'/g/'+rid,this.mine)};
  let k=0;const iv=setInterval(()=>{k++;if(Date.now()-t>9000)lost();else if(use==='c'||k%2===0)send()},66);done.push(()=>clearInterval(iv));this._send=()=>{};this._close=()=>{if(use==='m')put(seen,base+'/g/'+rid,{bye:1});dead=true;clearInterval(iv);setTimeout(end,250)};send();if(use==='m'&&first)hear(first);else if(D.last())hear(D.last());
  for(let i=0;i<40&&![...this.peers.values()].some(p=>p&&p.h);i++)await wait(100);return true}
 // 방장이 나가기를 눌러 방을 닫았는지. 잠깐 자리를 비우거나 화면이 새로 열리는 것과 가르려고 닫은 번호(z)를 남긴다
 get closed(){return!this.host&&!this.hostEntry&&hub.all.some(p=>obj(p.presence)&&p.presence.z===this.code)}
 set(patch){this.mine={...this.mine,...patch};if(this.id)this.peers.set(this.id,this.mine);this._send&&this._send()}
 get hostEntry(){let b=null;for(const[i,p]of this.peers)if(p&&p.h&&typeof p.h==='object'&&(!b||(p.h.t||0)>(b[1].h.t||0)))b=[i,p];return b}
 close(){try{this._close&&this._close()}catch{}this._send=null;this.peers=new Map();this.onchange=this.onlost=()=>{}}}
window.Net=Net;Net.inClaude=inClaude;Net.hub=hub;if(inClaude())hub.start();
})();

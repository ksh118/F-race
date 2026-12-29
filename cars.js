// 자동차 조립: 내 차는 부품마다 따로, 상대 차는 같은 부품끼리 모아 한 번에 그린다
(function(){
const T3=THREE,F=GFX,PV=p=>CAR.lod[0][p].v,WH={f:PV('uf'),r:PV('ur')};
F.pattern=i=>TEAMS[i].p??[0,3,1,4,2,5,7,6,1,3,0][i%11];
F.paint=(c,team,no)=>{c.team=team;c.no=no;const u=c.u;F.teamColors(team).forEach((q,i)=>u['v'+(i+1)].value.copy(q));u.vX.value.set(F.pattern(team),team,team*2+no,0)};
// 내 차
F.player=()=>{const g=F.geo[0],o=new T3.Group(),tilt=new T3.Group(),car={o,tilt,w:[],mesh:[],parts:{},mats:[]};o.add(tilt);
 const u=car.u={v1:{value:new T3.Color()},v2:{value:new T3.Color()},v3:{value:new T3.Color()},vX:{value:new T3.Vector4()},vY:{value:new T3.Vector4(1,0,0,0)}};car.glow={value:0};
 const mk=(k,par,wheel)=>{const m=F.carMat({piv:g[k].userData.v,share:u,coat:!wheel,wheel,own:1,glow:car.glow}),x=new T3.Mesh(wheel?g[k]:g[k].clone(),m);x.castShadow=x.receiveShadow=true;car.mats.push(m);car.mesh.push([x,k]);car.parts[k]=x;(par||tilt).add(x);if(!par)x.position.set(...g[k].userData.v);return x};
 for(const k of['body','hel','sw','fw','ff','rw','rf'])car[k]=mk(k);
 for(const[k,side]of[['f',1],['f',-1],['r',1],['r',-1]]){const st=new T3.Group(),f=new T3.Group(),sp=new T3.Group(),v=WH[k];st.position.set(v[0]*side,v[1],v[2]);if(side<0)f.rotation.y=Math.PI;st.add(f);f.add(sp);const u0=mk('u'+k,st);u0.position.set(0,0,0);if(side<0){u0.scale.x=-1}const a=mk('w'+k,sp,true),b=mk('s'+k,sp,true),c=mk('b'+k,sp,true);for(const x of[a,b,c])x.position.set(0,0,0);c.castShadow=b.castShadow=false;o.add(st);car.w.push({st,sp,side,front:k==='f',spokes:b,disc:c,up:u0})}
 return car};
F.spinLook=(car,v)=>{const fast=Math.abs(v)>11;for(const w of car.w){w.spokes.visible=!fast;w.disc.visible=fast}};
// 상대 차: 자리만 가진 가벼운 뼈대
F.ghost=()=>{const o=new T3.Group(),tilt=new T3.Group(),car={o,tilt,w:[],mesh:[],nodes:[]};o.add(tilt);car.u={v1:{value:new T3.Color()},v2:{value:new T3.Color()},v3:{value:new T3.Color()},vX:{value:new T3.Vector4()},vY:{value:new T3.Vector4(1,0,0,0)}};
 const mk=(k,par,wheel)=>{const n=new T3.Object3D();n.part=k;n.wheel=wheel;Object.defineProperty(n,'geometry',{get:()=>F.geo[1][k]});Object.defineProperty(n,'material',{get:()=>n.mt??=F.carMat({lod:1,wheel,piv:F.geo[1][k].userData.v,share:car.u})});if(!wheel)n.position.set(...F.geo[1][k].userData.v);(par||tilt).add(n);car.nodes.push(n);car.mesh.push([n,k]);return n};
 for(const k of['body','fw','ff','rw','rf'])car[k]=mk(k);
 for(const[k,side]of[['f',1],['f',-1],['r',1],['r',-1]]){const st=new T3.Group(),f=new T3.Group(),v=WH[k];st.position.set(v[0]*side,v[1],v[2]);if(side<0)f.rotation.y=Math.PI;st.add(f);const sp=mk('w'+k,f,true);sp.fr=k;sp.side=side;sp.st=st;o.add(st);car.w.push({st,sp,side,front:k==='f'})}
 return car};
const ct=F.img(CARTEX.contact,{one:1}),cg=new T3.PlaneGeometry(2.7,6.6);cg.rotateX(-Math.PI/2);cg.translate(0,.028,.1);{const u=cg.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i))}
const cm=new T3.MeshBasicMaterial({color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:false,alphaMap:ct,toneMapped:false,opacity:.88});F.hook(cm,s=>{s.fragmentShader=s.fragmentShader.replace('texture2D( alphaMap, vAlphaMapUv ).g','texture2D( alphaMap, vAlphaMapUv ).r')},'contact');
F.contact=scene=>{const m=new T3.InstancedMesh(cg,cm,22);m.frustumCulled=false;m.count=0;m.renderOrder=1;scene.add(m);return m};
const CAP=[3,21,21];
F.fleet=scene=>{const L=[0,1,2].map(l=>{const m={},add=(k,cap,wheel,src)=>{const s=F.geo[l][k],g=new T3.BufferGeometry();for(const n in s.attributes)g.setAttribute(n,s.attributes[n]);g.setIndex(s.index);const at={};for(const[n,z]of[['i1',3],['i2',3],['i3',3],['iX',4],['iY',4]]){at[n]=new T3.InstancedBufferAttribute(new Float32Array(cap*z),z);at[n].setUsage(T3.DynamicDrawUsage);g.setAttribute(n,at[n])}const x=new T3.InstancedMesh(g,F.carMat({lod:l,wheel,inst:1,own:1,piv:s.userData.v,det:l===0}),cap);x.instanceMatrix.setUsage(T3.DynamicDrawUsage);x.frustumCulled=false;x.count=0;x.receiveShadow=l<2;x.at=at;scene.add(x);m[k]=x};
  const c=CAP[l];for(const k of['body','fw','ff','rw','rf'])add(k,c);if(l===0){add('hel',c);add('sw',c);for(const k of'fr'){add('u'+k,c*2);add('w'+k,c*2,true);add('b'+k,c*2,true)}}else for(const k of'fr')add('w'+k,c*2,true);return m});
 // 그림자만 드리우는 가벼운 모델
 const sg=F.geo[2].body,sm=new T3.InstancedMesh(sg,new T3.MeshBasicMaterial({colorWrite:false,depthWrite:false}),21);sm.frustumCulled=false;sm.castShadow=true;sm.count=0;scene.add(sm);const swm=['f','r'].map(k=>{const x=new T3.InstancedMesh(F.geo[2]['w'+k],sm.material,42);x.frustumCulled=false;x.castShadow=true;x.count=0;scene.add(x);return x});
 const fr=new T3.Frustum(),pm=new T3.Matrix4(),sp=new T3.Sphere(new T3.Vector3(),3.2),flip=new T3.Matrix4().makeScale(-1,1,1),M=new T3.Matrix4();
 const put=(x,mw,car,blur)=>{const i=x.count++;x.setMatrixAt(i,mw);const u=car.u,a=x.at;a.i1.setXYZ(i,u.v1.value.r,u.v1.value.g,u.v1.value.b);a.i2.setXYZ(i,u.v2.value.r,u.v2.value.g,u.v2.value.b);a.i3.setXYZ(i,u.v3.value.r,u.v3.value.g,u.v3.value.b);a.iX.setXYZW(i,u.vX.value.x,u.vX.value.y,u.vX.value.z,u.vX.value.w);a.iY.setXYZW(i,u.vY.value.x,u.vY.value.y,blur,u.vY.value.w)};
 return{L,casts:[sm,...swm],near:2,many:14,shadow:true,reach:34,update(cars,cam,hero){for(const m of L)for(const k in m)m[k].count=0;sm.count=0;for(const x of swm)x.count=0;fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const vis=[];for(const c of cars){if(!c.car.o.visible)continue;sp.center.copy(c.car.o.position);sp.center.y+=.6;const d=c.car.o.position.distanceTo(cam.position),inn=fr.intersectsSphere(sp);if(!inn&&d>26+(this.reach-34)*.5)continue;c.car.o.updateMatrixWorld(true);vis.push([d,c,inn])}vis.sort((a,b)=>a[0]-b[0]);let n0=0,n1=0;
  for(const[d,c,inn]of vis){const car=c.car,blur=Math.abs(c.v)>9?1:0;if(this.shadow&&d<this.reach){if(car.body.visible)sm.setMatrixAt(sm.count++,car.body.matrixWorld);for(const w of car.w)if(w.sp.visible){const x=swm[w.front?0:1];x.setMatrixAt(x.count++,w.sp.matrixWorld)}}if(!inn)continue;
   const l=d<8.5&&n0<this.near?(n0++,0):d<this.mid&&n1<this.many?(n1++,1):2,m=L[l];
   for(const n of car.nodes){if(!n.visible)continue;if(!n.wheel){put(m[n.part],n.matrixWorld,car,0);if(!l&&n.part==='body'){put(m.hel,n.matrixWorld,car,0);M.multiplyMatrices(n.matrixWorld,pm.makeTranslation(...PV('sw')));put(m.sw,M,car,0)}}
    else if(l)put(m[n.part],n.matrixWorld,car,blur);else{put(m[n.part],n.matrixWorld,car,blur);put(m['b'+n.fr],n.matrixWorld,car,blur);M.copy(n.st.matrixWorld);if(n.side<0)M.multiply(flip);put(m['u'+n.fr],M,car,0)}}}
  for(const m of L)for(const k in m){const x=m[k];x.visible=x.count>0;if(x.count){x.instanceMatrix.needsUpdate=true;for(const n in x.at)x.at[n].needsUpdate=true}}sm.visible=sm.count>0;if(sm.count)sm.instanceMatrix.needsUpdate=true;for(const x of swm){x.visible=x.count>0;if(x.count)x.instanceMatrix.needsUpdate=true}},mid:40}};
})();


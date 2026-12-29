// 그래픽: 안개와 빛, 자동차 재질과 도색, 상대 차 한꺼번에 그리기
(function(){
const T3=THREE,F=window.GFX={},C=T3.ShaderChunk;
// 서킷마다 다른 해 방향, 안개, 빛, 연석 색
const TH=F.th={forest:{sun:[-.60,.50,.62],fa:[.545,.620,.650],fb:[1.0,.80,.56],fog:.00125,hz:11,sc:[1,.855,.665],si:8.4,hs:[.78,.96,1.10],hg:[.20,.23,.12],hi:1.45,glow:[1,.80,.54],cs:[1,.875,.70],ca:[.50,.60,.76],kerb:[[.095,.026,.36],[.70,.67,.60]],grove:[.050,.066,.040],floor:[.105,.105,.095]},
 monaco:{sun:[-.38,.66,.65],fa:[.60,.76,.93],fb:[1.0,.93,.80],fog:.00036,hz:15,sc:[1,.925,.80],si:9.0,hs:[.74,.95,1.22],hg:[.40,.36,.29],hi:1.55,glow:[1,.90,.72],cs:[1,.94,.84],ca:[.52,.64,.82],kerb:[[.60,.028,.022],[.74,.73,.70]],grove:[.30,.265,.21],floor:[.15,.145,.135]},
 silver:{sun:[.46,.62,-.64],fa:[.60,.72,.84],fb:[1.0,.92,.80],fog:.00052,hz:14,sc:[1,.935,.82],si:8.8,hs:[.78,.97,1.16],hg:[.33,.35,.25],hi:1.55,glow:[1,.90,.74],cs:[1,.95,.87],ca:[.52,.62,.76],kerb:[[.60,.030,.024],[.74,.73,.70]],grove:[.060,.082,.040],floor:[.13,.135,.11]}}[TRACK.id];
F.sun=new T3.Vector3(...TH.sun).normalize();const V3=v=>`vec3(${v.map(x=>(+x).toFixed(4)).join(',')})`;
F.fogA=TH.fa;F.fogB=TH.fb; // 안개 색: 그늘 쪽, 해 쪽 (선형)
// 높이에 따라 옅어지고 해 쪽에서 밝아지는 안개. 색 보정 전에 계산한다
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFw;\n#endif';
C.fog_vertex='#ifdef USE_FOG\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvFw=(modelMatrix*q).xyz-cameraPosition;}\n#endif';
F.fogFn=`uniform float fogDensity;vec3 fogTint(vec3 r){float s=max(dot(r,${V3(F.sun.toArray())}),0.);return mix(${V3(F.fogA)},${V3(F.fogB)},.16*s+.50*pow(s,5.)+.34*pow(s,40.));}
vec3 fogged(vec3 c,vec3 w){float d=length(w);vec3 r=w/max(d,.001);float k=.012,h=cameraPosition.y-6.,e=r.y*d*k;float t=fogDensity*d*exp(-max(h,-20.)*k)*(abs(e)<.001?1.:(1.-exp(-e))/e);return mix(fogTint(r),c,exp(-t*(.55+.45*min(t,1.6))));}`;
C.fog_pars_fragment=`#ifdef USE_FOG\nvarying vec3 vFw;\n${F.fogFn}\n#endif`;C.fog_fragment='';
C.opaque_fragment+='\n#ifdef USE_FOG\ngl_FragColor.rgb=fogged(gl_FragColor.rgb,vFw);\n#endif\n#if defined( OPAQUE ) && ! defined( TONE_MAPPING )\ngl_FragColor.a=1./gl_FragCoord.w;if(gl_FragColor.a<1.03)gl_FragColor.a=-gl_FragColor.a;\n#endif\n';
// 해가 드는 정도(나무 그늘)를 직사광에 곱한다. 재질마다 SUNK 를 정의한다
C.lights_fragment_begin=C.lights_fragment_begin.replace(/getDirectionalLightInfo\( directionalLight, directLight \);/g,'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef SUNK\ndirectLight.color*=SUNK;\n#endif');
// 그림자 가장자리: 픽셀마다 돌린 6점으로 부드럽게 (휴대폰에서 가볍다)
{const s=C.shadowmap_pars_fragment,a=s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',a);if(a>0&&b>a)C.shadowmap_pars_fragment=s.slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
vec2 texelSize=vec2(1.)/shadowMapSize;float spk_=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 q=shadowCoord.xyz;
if(shadowRadius<1.5){vec2 r0=vec2(cos(spk_),sin(spk_))*texelSize*1.7,r1=vec2(-r0.y,r0.x);
shadow=(texture2DCompare(shadowMap,q.xy,q.z)+texture2DCompare(shadowMap,q.xy+r0,q.z)+texture2DCompare(shadowMap,q.xy-r0*.7,q.z)+texture2DCompare(shadowMap,q.xy+r1*.85,q.z)+texture2DCompare(shadowMap,q.xy-r1,q.z)+texture2DCompare(shadowMap,q.xy+(r0+r1)*.35,q.z))/6.;}
else{float bz=0.,bn=0.;for(int i=0;i<7;i++){float a_=spk_+float(i)*2.39996;vec2 o_=vec2(cos(a_),sin(a_))*sqrt((float(i)+.3)/7.)*5.*texelSize;float d_=unpackRGBAToDepth(texture2D(shadowMap,q.xy+o_));float h_=step(d_,q.z-.0001);bz+=d_*h_;bn+=h_;}
if(bn<.5)shadow=1.;else{float w_=clamp((q.z-bz/bn)*94.*.034/(shadowMapSize.x>2500.?.0163:.0186),1.3,4.6);shadow=0.;for(int i=0;i<16;i++){float a_=spk_+float(i)*2.39996;vec2 o_=vec2(cos(a_),sin(a_))*sqrt((float(i)+.5)/16.)*w_*texelSize;shadow+=texture2DCompare(shadowMap,q.xy+o_,q.z);}shadow/=16.;}}
`+s.slice(b)}
F.hook=(m,fn,key)=>{m.onBeforeCompile=fn;m.customProgramCacheKey=()=>key;return m};
const b64=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
F.img=(src,o={})=>{const t=new T3.Texture(),im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;F.left--;F.onload&&F.onload()};im.onerror=()=>{F.left--;F.onload&&F.onload()};F.left=(F.left||0)+1;F.all=(F.all||0)+1;im.src=src;t.anisotropy=o.an||4;t.colorSpace=o.srgb?T3.SRGBColorSpace:T3.NoColorSpace;if(o.rep)t.wrapS=t.wrapT=T3.RepeatWrapping;if(o.one)t.format=T3.RedFormat;return t};
// ---------- 자동차 모델 풀기 ----------
const mat=CAR.mat.map(([c,r,m,k])=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255,k,Math.round(r*255),Math.round(m*255)]});
function unpack(c){const p=b64(c.p,Int16Array),n=b64(c.n,Int16Array),u=b64(c.u,Uint16Array),m=b64(c.m,Uint8Array),ix=b64(c.i,Uint16Array),k=m.length,d=c.h?2:1,P=new Float32Array(k*d*3),N=new Float32Array(k*d*3),U=new Float32Array(k*d*2),A=new Uint8Array(k*d*4),R=new Uint8Array(k*d*4),I=new Uint16Array(ix.length*d);
 for(let j=0;j<k;j++){P[j*3]=p[j*3]*c.s;P[j*3+1]=p[j*3+1]*c.s;P[j*3+2]=p[j*3+2]*c.s;let x=n[j*2]/32767,y=n[j*2+1]/32767,z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b}const l=1/Math.hypot(x,y,z);N[j*3]=x*l;N[j*3+1]=y*l;N[j*3+2]=z*l;U[j*2]=u[j*2]/65535;U[j*2+1]=u[j*2+1]/65535;const q=mat[m[j]];A.set(q.slice(0,4),j*4);R[j*4]=q[4];R[j*4+1]=q[5]}
 I.set(ix);if(d>1){for(let j=0;j<k;j++){const a=j*3,b=(j+k)*3;P[b]=-P[a];P[b+1]=P[a+1];P[b+2]=P[a+2];N[b]=-N[a];N[b+1]=N[a+1];N[b+2]=N[a+2]}U.copyWithin(k*2,0,k*2);A.copyWithin(k*4,0,k*4);R.copyWithin(k*4,0,k*4);for(let j=0;j<ix.length;j+=3){I[ix.length+j]=ix[j]+k;I[ix.length+j+1]=ix[j+2]+k;I[ix.length+j+2]=ix[j+1]+k}}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('normal',new T3.BufferAttribute(N,3));g.setAttribute('uv',new T3.BufferAttribute(U,2));g.setAttribute('aC',new T3.BufferAttribute(A,4,true));g.setAttribute('aR',new T3.BufferAttribute(R,4,true));g.setIndex(new T3.BufferAttribute(I,1));g.userData.v=c.v;return g}
function join(a,b){const o=new T3.BufferGeometry(),k=a.attributes.position.count;for(const n in a.attributes){const x=a.attributes[n],y=b.attributes[n],A=new x.array.constructor(x.array.length+y.array.length);A.set(x.array);A.set(y.array,x.array.length);o.setAttribute(n,new T3.BufferAttribute(A,x.itemSize,x.normalized))}const I=new Uint16Array(a.index.count+b.index.count);I.set(a.index.array);for(let i=0;i<b.index.count;i++)I[a.index.count+i]=b.index.array[i]+k;o.setIndex(new T3.BufferAttribute(I,1));o.userData=a.userData;return o}
F.geo=CAR.lod.map(l=>{const o={};for(const k in l)o[k]=unpack(l[k]);if(o.bodyx){o.body=join(o.body,o.bodyx);delete o.bodyx}return o});
F.tex={decal:F.img(CARTEX.decal,{an:8,one:1}),det:F.img(CARTEX.det0),ao:[F.img(CARTEX.ao0),F.img(CARTEX.ao1),F.img(CARTEX.ao2)],wheel:F.img(CARTEX.wheel,{srgb:true,an:8})};F.tex.wheel.wrapS=T3.RepeatWrapping;
// ---------- 자동차 셰이더 ----------
F.u={envMap:{value:null},uS:{value:0},uAx:{value:new T3.Vector2(0,-1)},uGlow:{value:0},uRain:{value:1},uLive:{value:null},uLk:{value:0},uDecal:{value:F.tex.decal}};
const VP=`attribute vec4 aC,aR;varying vec3 vP,vNo;varying vec4 vC;varying vec4 vR;uniform vec3 uPiv;
#ifdef INST
attribute vec3 i1,i2,i3;attribute vec4 iX,iY;varying vec3 v1,v2,v3;varying vec4 vX;varying vec4 vY;
#endif`,VM=`vP=position+uPiv;vNo=normal;vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a*255.);vR=vec4(aR.xy,uv);
#ifdef INST
v1=i1;v2=i2;v3=i3;vX=iX;vY=iY;
#endif`;
const LIV=`
#ifdef INST
varying vec3 v1,v2,v3;varying vec4 vX,vY;
#else
uniform vec3 v1,v2,v3;uniform vec4 vX,vY;
#endif
varying vec3 vP,vNo;varying vec4 vC,vR;
#define vUv2 vR.zw
#if defined( OWN ) && ! defined( INST )
#define LIVE
uniform highp samplerCube uLive;uniform float uLk;
#endif
uniform sampler2D uAo,uDecal;uniform float uGlow,uRain,uS;uniform vec2 uAx;
#define SUNK vY.x
float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
// 팀 무늬: 0보다 크면 보조색, 경계에는 강조색 줄. q = (|옆|, 위, 뒤)
float liv(vec3 q,float k){
 if(k<.5)return .27+.13*sst(-2.3,-.2,q.z)+.36*sst(.2,1.9,q.z)-q.y;
 if(k<1.5)return max(.62*q.z+.78*q.y-1.02,-.92*q.z-.39*q.y-2.02);
 if(k<2.5)return q.y-(.345+.235*sst(-2.7,-.8,q.z)-.27*sst(.5,2.1,q.z));
 if(k<3.5){float d=.78*q.z+.62*q.y;return max(.15-abs(d-.42),.055-abs(d-.76));}
 if(k<4.5)return .72*(q.z-.10)+.9*abs(q.y-.47)-.10;
 if(k<5.5)return .10*sin(q.z*3.7+.6)+.05*sin(q.z*8.1)+q.y-.50+.10*q.z;
 if(k<6.5)return max(-.8*q.z-.6*q.y-.55,.8*q.z+.6*q.y-1.42);
 return max(.075-abs(q.y-.40-.08*q.z),max(q.y-.80,-q.z-2.40));}
vec4 cellN(float i){return vec4(mod(i,11.)*186.,floor(i/11.)*168.,186.,168.);}vec4 cellD(float i){return vec4(mod(i,8.)*256.,336.+floor(i/8.)*60.,256.,60.);}vec4 cellT(float i){return vec4(mod(i,3.)*682.,516.+floor(i/3.)*120.,682.,120.);}vec4 cellS(float i){i=mod(i+.01,24.);return vec4(floor(mod(i,6.))*341.,996.+floor(i/6.)*96.,341.,96.);}
// 스폰서, 번호, 이름: 자리마다 네모 하나. 글자가 있는 정도를 돌려주고 m 에 바탕색을 볼 자리를 적는다
float decals(vec3 p,vec3 n,out vec3 m){m=vec3(0.);
#ifdef FAR
 return 0.;
#else
 vec3 px=dFdx(p),py=dFdy(p),q=vec3(abs(p.x),p.yz);vec2 a=vec2(-1.),z=vec2(1.);vec4 r=vec4(0.);float t=vX.y,k=t*5.,sd=n.x>0.?-1.:1.,ty=0.;vec2 e=q.zy;
#define BOX(c,s) (abs(e.x-c.x)<s.x*.5&&abs(e.y-c.y)<s.y*.5)
#define PUT(c,s,R,M) {z=s;a=vec2(.5+sd*(e.x-c.x)/s.x,.5+(e.y-c.y)/s.y);r=R;m=M;}
 if(abs(n.x)>.42){
  if(q.x>.86){if(BOX(vec2(-2.46,.168),vec2(.26,.073)))PUT(vec2(-2.46,.168),vec2(.26,.073),cellS(k+3.),vec3(.9,.17,-2.46))}
  else if(q.z>2.&&q.x>.45){if(BOX(vec2(2.33,.640),vec2(.43,.121)))PUT(vec2(2.33,.640),vec2(.43,.121),cellS(k),vec3(.55,.64,2.33))else if(BOX(vec2(2.44,.875),vec2(.23,.065)))PUT(vec2(2.44,.875),vec2(.23,.065),cellS(k+9.),vec3(.55,.87,2.44))else if(BOX(vec2(2.33,.775),vec2(.25,.070)))PUT(vec2(2.33,.775),vec2(.25,.070),cellS(k+7.),vec3(.55,.77,2.33))}
  else if(q.x>.36&&q.z>-.6){vec2 c=vec2(.26,.488-.10*(e.x-.26));if(BOX(c,vec2(.94,.165)))PUT(c,vec2(.94,.165),cellT(t),vec3(.6,.49,.26))else{c=vec2(1.06,.318-.18*(e.x-1.06));if(BOX(c,vec2(.36,.101)))PUT(c,vec2(.36,.101),cellS(k+1.),vec3(.45,.32,1.06))}}
  else if(q.z>.3){vec2 c=vec2(.70,.852-.05*(e.x-.70));if(BOX(c,vec2(.35,.0985)))PUT(c,vec2(.35,.0985),cellS(k+4.),vec3(.1,.85,.70))else if(BOX(vec2(1.75,.742),vec2(.23,.158))&&q.x<.05)PUT(vec2(1.75,.742),vec2(.23,.158),cellN(vX.z),vec3(.01,.74,1.75))else{c=vec2(1.30,.590-.20*(e.x-1.30));if(BOX(c,vec2(.33,.093)))PUT(c,vec2(.33,.093),cellS(k+6.),vec3(.2,.59,1.3))}}
  else if(q.z<-.6&&q.z>-2.5){vec2 c=vec2(-1.60,.352+.10*(e.x+1.6));if(BOX(vec2(-.955,.398),vec2(.25,.0586)))PUT(vec2(-.955,.398),vec2(.25,.0586),cellD(vX.z),vec3(.2,.4,-.95))else if(BOX(c,vec2(.36,.101)))PUT(c,vec2(.36,.101),cellS(k+2.),vec3(.15,.35,-1.6))else{c=vec2(-2.22,.276+.10*(e.x+2.22));if(BOX(c,vec2(.23,.065)))PUT(c,vec2(.23,.065),cellS(k+8.),vec3(.1,.28,-2.22))}}
  else if(q.y>.83&&BOX(vec2(-.16,.874),vec2(.150,.0425)))PUT(vec2(-.16,.874),vec2(.150,.0425),cellS(k+5.),vec3(.27,.87,-.16))}
 else if(q.z>2.36&&q.y>.84){float w=q.z>2.47?2.515:2.432;z=w>2.5?vec2(.46,.080):vec2(.26,.073);a=vec2(.5+(n.z>0.?1.:-1.)*p.x/z.x,.5+(q.z-w)/z.y);r=w>2.5?cellT(t):cellS(k+4.);m=vec3(.2,.95,w);ty=1.;}
 else if(q.z<-2.34&&n.y>.2&&q.x>.2&&q.y>.2){float g=(q.x-.135)/.737;z=vec2(.28,.079);a=vec2(.5-sign(p.x)*(q.x-.50)/z.x,.5+(q.z+2.475-.135*g*g)/z.y);r=cellS(k+6.);m=vec3(.48,.24,-2.45);ty=1.;}
 else if(n.y>.3&&q.y<.70){ty=1.;if(q.x>.36){z=vec2(.40,.1126);a=vec2(.5+(p.x>0.?-1.:1.)*(p.z-.02)/z.x,.5-(q.x-.475)/z.y);r=cellS(k+5.);m=vec3(.47,.6,.02);ty=2.;}
  else if(q.z<-1.7){z=vec2(.185,.167);a=vec2(.5-p.x/z.x,.5+(p.z+1.88)/z.y);r=cellN(vX.z);m=vec3(0.,.45,-1.88);}else if(q.z<-.9){z=vec2(.23,.065);a=vec2(.5-p.x/z.x,.5+(p.z+1.02)/z.y);r=cellS(k+2.);m=vec3(0.,.59,-1.02);}}
 if(r.z<1.||a.x<=0.||a.x>=1.||a.y<=0.||a.y>=1.)return 0.;
 vec2 g1=ty<.5?px.zy:ty<1.5?px.xz:px.zx,g2=ty<.5?py.zy:ty<1.5?py.xz:py.zx,K=r.zw/z/vec2(2048.,1408.);vec2 uv=(r.xy+vec2(a.x,1.-a.y)*r.zw)/vec2(2048.,1408.);uv.y=1.-uv.y;return smoothstep(.22,.72,textureGrad(uDecal,uv,g1*K*.8,g2*K*.8).r);
#endif
}
vec3 pat(vec3 q){float S=liv(q,vX.x),f=fwidth(S)*.75+1e-4;return mix(mix(v1,v2,smoothstep(-f,f,S)),v3,1.-smoothstep(.013-f,.013+f,abs(S)));}
vec3 inkOn(vec3 b){return dot(b,vec3(.25,.65,.10))>.20?vec3(.012,.012,.020):vec3(.86,.84,.78);}
float visor(vec3 p){vec3 d=p-vec3(0.,.735,-.115);float a=atan(abs(d.x),-d.z),e=d.y/.137+.02*cos(a);vec2 b=abs(vec2(a,e-.06+.10*a*a*.5))-vec2(1.16,.235)+.10;return (length(max(b,0.))+min(max(b.x,b.y),0.)-.10)*.13;}`;
const COL=`
float code=floor(vC.a+.5),coat=0.,ink=0.,weave=0.;vec3 cc=vC.rgb;roughA=vR.x;metalA=vR.y;
#ifdef WHEEL
{vec3 t=texture2D(uAo,vec2(vUv2.x*2.+vY.z*.25*step(.499,1.-vUv2.y)*step(.24,vUv2.x)*step(vUv2.x,.2505),vUv2.y)).rgb;float g=t.r,a=max(t.g-max(t.r,.0),0.),b=max(t.b-t.r,0.);cc=vec3(g*mix(.62,.92,smoothstep(.10,.35,g)))+v3*a*1.1+vec3(1.,.42,.05)*b*.9;if(code>8.5)cc*=.8;}
#else
float ao=texture2D(uAo,vUv2).r;aoA=ao;
vec3 mk;if(code>.5&&code<4.5&&(code<2.5||code>3.5&&!(abs(vP.x)>.5&&abs(vP.z)>1.2)))ink=decals(vP,vNo,mk);
if(code>.5&&code<1.5){cc=pat(vec3(abs(vP.x),vP.yz));if(ink>0.)cc=mix(cc,inkOn(liv(mk,vX.x)>0.?v2:v1),ink);coat=1.;}else if(code<2.5&&code>1.5){cc=mix(v2,inkOn(v2),ink);coat=1.;}else if(code>2.5&&code<3.5){cc=v3;coat=.6;}
else if(code>3.5&&code<4.5){weave=1.-ink;coat=.12;roughA+=.06;cc=mix(cc,vec3(.80,.78,.72),ink);}
else if(code>4.5&&code<5.5){float d=visor(vP),f=fwidth(d)+1e-4;vec3 e=vP-vec3(0.,.735,-.115);float s1=.018-abs(abs(e.x)-.045+.25*max(e.z,0.)),s2=-.035-e.y+.25*e.z;vec3 h=mix(v3,v1,smoothstep(-f,f,abs(s1)-.0));h=mix(v1,v3,smoothstep(-f,f,s1));h=mix(h,v2,smoothstep(-f,f,s2));h=mix(h,v3,1.-smoothstep(.006-f,.006+f,abs(s2)));float k=smoothstep(f,-f,d);cc=mix(h,vec3(.008,.009,.014),k);cc=mix(cc,vec3(.02),(1.-smoothstep(.004-f,.004+f,abs(d-.004))));roughA=mix(.14,.05,k);coat=1.;}
else if(code>5.5&&code<6.5){float s=.05-abs(abs(vP.x)-.12);cc=mix(v1,v2,smoothstep(0.,.004,s))*.72;}
if(code>3.5&&code<4.5&&vX.w<.5){}
if(vX.w>.5){float ch=.5+.5*sin(vP.x*23.+sin(vP.z*17.)*2.)*sin(vP.y*29.+vP.z*11.);cc=mix(cc*.10+vec3(.008),vec3(.045,.042,.038),ch*.35);roughA=.95;coat=0.;metalA=0.;}
#endif
diffuseColor.rgb=cc;`;
F.carFrag=(sh,o)=>{const f=sh.fragmentShader;sh.fragmentShader=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\n#if defined( OWN ) && ! defined( TONE_MAPPING )\ngl_FragColor.a=-1./gl_FragCoord.w;\n#endif').replace('#include <common>',`#include <common>\nfloat roughA,metalA,aoA=1.;\n${LIV}${o.det?'uniform sampler2D uDet;':''}`)
 .replace('#include <color_fragment>',COL+(o.det?`vec3 dt=texture2D(uDet,vUv2).rgb;float gw=0.;if(code<1.5&&code>.5||code>1.5&&code<4.5){gw=smoothstep(.70,.80,dt.r)*(1.-vX.w);diffuseColor.rgb*=1.-.86*gw;float bo=smoothstep(.35,.65,dt.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.20,.21),bo*.8);coat*=1.-gw;roughA=mix(roughA,.4,bo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55+vec3(.030,.026,.020),dt.b*.62);roughA=mix(roughA,.8,dt.b*.45);coat*=1.-dt.b*.6;}`:''))
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughA;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalA;')
 .replace('#include <normal_fragment_maps>',(o.det?`if(gw>.0||dt.r>.45){vec2 g=vec2(dFdx(dt.r),dFdy(dt.r));vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);float l=max(length(X),length(Y));normal=normalize(normal+(X/l*g.x+Y/l*g.y)*-.9*(1.-gw));}
if(weave>.5){vec3 a=abs(vNo);vec2 w=(a.x>a.y&&a.x>a.z?vP.zy:a.y>a.z?vP.xz:vP.xy)/.0046;vec2 i=floor(w);float fw=length(fwidth(w)),k=mod(i.x+i.y,4.)<1.5?1.:0.;float am=1.-smoothstep(.35,1.1,fw);vec2 l=fract(w)-.5;normal=normalize(normal+(k>.5?dFdx(vViewPosition)*0.+vec3(l.x,0.,0.):vec3(0.,l.y,0.))*.34*am);roughA=roughnessFactor+(k-.5)*.10*am;roughnessFactor=roughA;diffuseColor.rgb*=1.+(k-.5)*.7*am;}`:''))
 .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>\nif(weave>.4){material.specularColor*=.42;material.specularF90=.38;}\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=coat;material.clearcoatF0=vec3(.065);\n#endif`)
 .replace('#include <aomap_fragment>',`float ae=mix(.10,1.,aoA);reflectedLight.indirectDiffuse*=ae*(1.-vY.y);if(vY.w>.01){float up_=inverseTransformDirection(normal,viewMatrix).y;reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,material.diffuseColor*vec3(1.,.84,.62)*(.09+.46*max(up_,0.)*(.55+.45*cos(.8976*(uS-vP.z)))+.05*abs(up_-1.))*ae,vY.w);}reflectedLight.directDiffuse*=mix(.55,1.,aoA);reflectedLight.indirectSpecular*=clamp(pow(clamp(dot(normal,normalize(vViewPosition)),0.,1.)+aoA,exp2(-16.*roughnessFactor-1.))-1.+aoA,0.,1.);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=smoothstep(.15,.8,aoA);\n#endif`)
 .replace('#include <emissivemap_fragment>','if(code>6.5&&code<7.5)totalEmissiveRadiance+=vec3(3.2,.06,.03)*uRain*(1.-vX.w);\n#ifdef WHEEL\nif(code<.5&&vR.x>.45&&vR.x<.55&&vR.y>.2&&vR.y<.4)totalEmissiveRadiance+=vec3(3.4,.55,.06)*uGlow;\n#endif');
 // 차체에 비치는 숲: 달린 거리만큼 흘러간다
 sh.fragmentShader=sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>',C.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );',`vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );{float el=reflectVec.y,z=(dot(reflectVec.xz,vY.zw*0.+vec2(1.,0.))*6.+atan(reflectVec.x,reflectVec.z)*7.+uS*.055);float h=.13+.09*sin(z)+.055*sin(z*2.7+1.)+.035*sin(z*6.1);float w=.03+roughness*.5;envMapColor.rgb*=mix(1.,smoothstep(h-w,h+w,el)*.80+.20,step(-.02,el)*(1.-smoothstep(.3,.55,el)));envMapColor.rgb*=1.-vY.y*.88;if(vY.w>.01){float t_=4.4/max(el,.03),x_=dot(reflectVec.xz,vec2(-uAx.y,uAx.x))*t_,z_=uS-vP.z+dot(reflectVec.xz,uAx)*t_,q_=(fract(z_/7.)-.5)*7.,w_=.22+roughness*2.6;vec3 e_=vec3(.050,.046,.042)+vec3(8.5,7.,4.9)*exp(-pow((abs(x_)-4.6)/w_,2.))*smoothstep(1.3+w_,1.3-w_*.6,abs(q_))*step(.03,el)*smoothstep(46.,14.,t_)/(1.+roughness*5.);envMapColor.rgb=mix(envMapColor.rgb,e_,vY.w);}\n#ifdef LIVE\nif(uLk>0.)envMapColor.rgb=mix(envMapColor.rgb,min(textureLod(uLive,reflectVec,roughness*7.).rgb,vec3(6.)),uLk*(1.-smoothstep(.30,.60,roughness)));\n#endif\n}`))};
F.carMat=(o={})=>{const phys=o.coat,m=phys?new T3.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.04}):new T3.MeshStandardMaterial();const u={uPiv:{value:new T3.Vector3(...(o.piv||[0,0,0]))},uAo:{value:o.wheel?F.tex.wheel:F.tex.ao[o.lod||0]},uDet:{value:F.tex.det},v1:{value:new T3.Color()},v2:{value:new T3.Color()},v3:{value:new T3.Color()},vX:{value:new T3.Vector4()},vY:{value:new T3.Vector4(1,0,0,0)}};if(o.share)for(const k of['v1','v2','v3','vX','vY'])u[k]=o.share[k];m.userData.u=u;m.defines={...(o.wheel?{WHEEL:1}:{}),...(o.lod===2?{FAR:1}:{}),...(o.inst?{INST:1}:{}),...(o.own?{OWN:1}:{}),...m.defines};
 F.hook(m,sh=>{Object.assign(sh.uniforms,u,{uS:F.u.uS,uAx:F.u.uAx,uGlow:o.glow||F.u.uGlow,uRain:F.u.uRain,uLive:F.u.uLive,uLk:F.u.uLk,uDecal:F.u.uDecal});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VP).replace('#include <begin_vertex>','#include <begin_vertex>\n'+VM);F.carFrag(sh,{det:!o.wheel&&!o.lod&&o.det!==false})},'car'+(o.wheel?'w':'')+(o.lod||0)+(phys?'c':'')+(o.inst?'i':'')+(o.own?'o':'')+(o.det===false?'n':''));m.envMap=F.env||null;m.envMapIntensity=o.env||1;(F.mats??=[]).push(m);return m};
F.setEnv=t=>{F.env=t;for(const m of F.mats||[]){m.envMap=t;m.needsUpdate=true}};
// 차 옆 이름표를 새로 쓴다. t: 영문 이름, 빈 글자 = 비움, null = 처음 그림
F.plate=(i,t)=>{const x=F.tex.decal;if(!F.p0){if(!x.image?.width||t===null)return;F.p0=x.image;const c=document.createElement('canvas');c.width=F.p0.width;c.height=F.p0.height;c.getContext('2d').drawImage(F.p0,0,0);x.image=c}
 const g=x.image.getContext('2d'),X=(i%8)*256,Y=336+Math.floor(i/8)*60;g.save();g.beginPath();g.rect(X,Y,256,60);g.clip();if(t===null)g.drawImage(F.p0,X,Y,256,60,X,Y,256,60);else{g.fillStyle='#000';g.fillRect(X,Y,256,60);if(t){g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';const f=s=>g.font=`800 ${s}px "Saira Condensed",sans-serif`;f(52);const w=g.measureText(t).width;if(w>226)f(52*226/w);g.setTransform(1,0,-.13,1,X+128,Y+32);g.fillText(t,0,0)}}g.restore();x.needsUpdate=true};
// 차체에 비치는 진짜 주변 풍경: 여섯 방향을 돌아가며 한 장면에 한 쪽씩 다시 그린다. 달리는 쪽을 더 자주 그린다
F.mirror=(rd,scene,n)=>{if(!(rd.getContext() instanceof WebGL2RenderingContext&&(rd.extensions.has('EXT_color_buffer_float')||rd.extensions.has('EXT_color_buffer_half_float'))))return null;const rt=new T3.WebGLCubeRenderTarget(n,{type:T3.HalfFloatType,generateMipmaps:true,minFilter:T3.LinearMipmapLinearFilter}),cc=new T3.CubeCamera(.3,420,rt);cc.coordinateSystem=rd.coordinateSystem;cc.updateCoordinateSystem();const age=[5,5,5,5,5,5],fd=[[1,0],[-1,0],0,0,[0,1],[0,-1]];
 return{n,rt,dispose(){rt.dispose()},draw(p,fx,fz,all){cc.position.copy(p);cc.updateMatrixWorld(true);let l=[0,1,2,3,4,5];if(!all){let b=-1,k=0;for(let i=0;i<6;i++){const w=++age[i]*(fd[i]?1+1.8*Math.max(0,fd[i][0]*fx+fd[i][1]*fz):i===2?.7:.2);if(w>b){b=w;k=i}}l=[k]}
  const au=scene.matrixWorldAutoUpdate;scene.matrixWorldAutoUpdate=false;F.u.uLive.value=null;F.u.uLk.value=0;for(const i of l){age[i]=0;rd.setRenderTarget(rt,i);rd.render(scene,cc.children[i])}rd.setRenderTarget(null);scene.matrixWorldAutoUpdate=au;F.u.uLive.value=rt.texture;F.u.uLk.value=1}}};
const lin=c=>new T3.Color(c);
F.teamColors=i=>TEAMS[i].c.map(lin);
})();

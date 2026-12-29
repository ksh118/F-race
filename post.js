// 화면 마무리: 틈새 그늘(입체감), 빛 번짐과 햇살, 속도감, 또렷하게, 색감. 설정에서 하나씩 켜고 끈다
// 장면 그림의 알파에는 거리(m)가 적혀 있다. 음수: 차, 1 이하: 나무와 물(거리 모름), 60000: 하늘
(function(){
const T3=THREE,F=GFX;
F.post=rd=>{const gl=rd.getContext();if(!(gl instanceof WebGL2RenderingContext)||!(rd.extensions.has('EXT_color_buffer_float')||rd.extensions.has('EXT_color_buffer_half_float')))return null;
 // 섞어 그리는 것(연기, 철망)은 알파에 적어 둔 거리를 건드리지 않는다
 if(!gl.keepA){gl.keepA=1;const f=gl.blendFuncSeparate.bind(gl);gl.blendFuncSeparate=(a,b)=>f(a,b,gl.ZERO,gl.ONE);gl.blendFunc=(a,b)=>f(a,b,gl.ZERO,gl.ONE)}
 const V2=T3.Vector2,cam=new T3.OrthographicCamera(-1,1,1,-1,0,1),g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T3.Float32BufferAttribute([0,0,2,0,0,2],2));const q=new T3.Mesh(g),sc=new T3.Scene();q.frustumCulled=false;sc.add(q);
 const o={type:T3.HalfFloatType,format:T3.RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:false},rt=(x={})=>new T3.WebGLRenderTarget(4,4,{...o,...x}),A=rt({depthBuffer:true,samples:4}),B=[0,1,2,3].map(()=>[rt(),rt()]),D=[rt(),rt()],R=[rt(),rt()],E=[rt(),rt()];
 const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(f,un)=>new T3.ShaderMaterial({vertexShader:vs,fragmentShader:'precision highp sampler2D;varying vec2 u;uniform sampler2D t;'+f,uniforms:{t:{value:null},...un},depthTest:false,depthWrite:false}),v2=()=>({value:new V2()}),v4=()=>({value:new T3.Vector4()}),nm=(v=0)=>({value:v});
 const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}float dec(float a){return a<0.?-a:a<1.02?4e3:a;}';
 // 밝은 빛 번짐
 const dn=mk('uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(t,u+d*p).rgb,vec3(14.));float l=max(s.r,max(s.g,s.b));s*=k>0.?max(l-1.05,0.)/max(l,.001):1.;c+=s/(1.+l*.06*step(.5,k));}gl_FragColor=vec4(c*.25,1.);}',{p:v2(),k:nm()});
 const bl=mk('uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{p:v2()});
 // 틈새 그늘: 반 크기에서 둘레 점들의 거리를 보고 얼마나 막혀 있는지 잰다
 const ao=n=>mk(IGN+`uniform vec2 px;uniform vec4 k;uniform float as;float dz(vec2 v){return dec(texture2D(t,(floor(v/px)+.5)*px).a);}vec3 at(vec2 v,float z){return vec3((v*2.-1.+k.zw)*k.xy,-1.)*z;}
void main(){vec2 c=(floor(gl_FragCoord.xy)*2.+.5)*px;float z=dec(texture2D(t,c).a);if(z>240.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec3 P=at(c,z);vec2 e=vec2(px.x*2.,0.),f=vec2(0.,px.y*2.);float a=dz(c-e),b=dz(c+e),d=dz(c-f),h=dz(c+f);
vec3 X=abs(a-z)<abs(b-z)?P-at(c-e,a):at(c+e,b)-P,Y=abs(d-z)<abs(h-z)?P-at(c-f,d):at(c+f,h)-P,N=normalize(cross(X,Y));float r=.80+z*.024,s=clamp(r/(z*k.y*2.),px.y*3.,.16),j=ign(gl_FragCoord.xy),w=0.;
for(int i=0;i<${n};i++){float m=(float(i)+.35+.6*j)/${n}.,g=(float(i)*2.39996+j*6.28318);vec2 v=c+vec2(cos(g)/as,sin(g))*s*m;float l=dz(v);vec3 Q=at(v,l)-P;float qq=dot(Q,Q)+1e-5,vn=dot(Q,N)/sqrt(qq);w+=max(vn-.10-z*.0012,0.)*max(0.,1.-qq/(r*r));}
gl_FragColor=vec4(clamp(1.-w*${(4.6/n).toFixed(4)},0.,1.),z,0.,1.);}`,{px:v2(),k:v4(),as:nm(2)}),AO=[null,ao(8),ao(14)];
 const ab=mk('uniform vec2 p;void main(){vec2 c=texture2D(t,u).rg;float s=c.r*.26,w=.26;for(int i=1;i<4;i++){float g=.25-.05*float(i);for(int j=-1;j<2;j+=2){vec2 q=texture2D(t,u+p*float(i*j)).rg;float k=g*max(0.,1.-abs(q.g-c.g)/(c.g*.035+.06));s+=q.r*k;w+=k;}}gl_FragColor=vec4(s/w,c.g,0.,1.);}',{p:v2()});
 // 햇살: 하늘이 보이는 틈의 빛을 해 쪽에서부터 길게 늘인다
 const rm=mk('uniform vec4 k;uniform vec2 p;uniform vec3 sv;void main(){vec4 c=vec4(0.);for(int i=0;i<4;i++){vec4 s=texture2D(t,u+(vec2(float(i%2),float(i/2))*2.-1.)*p);c+=vec4(min(s.rgb,vec3(3.)),smoothstep(.1,.95,abs(s.a)/6e4))*.25;}float d=max(dot(normalize(vec3((u*2.-1.+k.zw)*k.xy,-1.)),sv),0.);gl_FragColor=vec4(vec3(c.a*(.35+dot(c.rgb,vec3(.3,.6,.1)))*(pow(d,5.)*.40+pow(d,24.)*1.1)),1.);}',{k:v4(),p:v2(),sv:{value:new T3.Vector3()}});
 const rb=mk(IGN+'uniform vec2 sp;uniform float st;void main(){vec2 d=sp-u;float l=length(d);d*=min(1.,.85/max(l,.001))*st/12.;float s=0.,w=1.,W=0.;vec2 q=u+d*(st>.5?ign(gl_FragCoord.xy):.5);for(int i=0;i<12;i++){s+=texture2D(t,clamp(q,vec2(.002),vec2(.998))).r*w;W+=w;w*=st>.5?.90:1.;q+=d;}gl_FragColor=vec4(vec3(s/W),1.);}',{sp:v2(),st:nm(1)});
 // 배경 흐림(시작 화면)
 const df=mk('uniform float fz;uniform vec2 p;void main(){vec4 c=texture2D(t,u);float z=0.,y=0.,o=0.;for(int i=0;i<9;i++){float a=texture2D(t,u+vec2(float(i%3)-1.,float(i/3)-1.)*p*1.5).a;if(a<0.)o+=1.;else if(a<1.02)y+=1.;else z=max(z,a);}if(o<.5&&y>4.5)z=max(z,70.);gl_FragColor=vec4(min(c.rgb,vec3(9.)),c.a<0.||o>4.5?0.:smoothstep(fz+1.5,fz+20.,z));}',{fz:nm(6),p:v2()});
 const dg=mk('uniform vec2 p;void main(){vec4 c=texture2D(t,u);const float R=9.;vec3 s=c.rgb*.5;float w=.5,k0=c.a;for(int i=0;i<34;i++){float r=sqrt((float(i)+.5)/34.)*R,a=float(i)*2.39996;vec4 q=texture2D(t,u+vec2(cos(a),sin(a))*r*p);float k=smoothstep(r-1.5,r+1.5,min(q.a,c.a+.25)*R+.6)*(1.+min(dot(q.rgb,vec3(.3)),2.5));s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}',{p:v2()});
 const ds=mk('uniform vec2 p;void main(){vec4 s=texture2D(t,u)*.2;for(int i=0;i<4;i++){vec2 d=vec2(float(i%2),float(i/2))*2.-1.;s+=(texture2D(t,u+d*p*.8)*.13+texture2D(t,u+vec2(d.x+d.y,d.y-d.x)*p*.9)*.07);}gl_FragColor=s;}',{p:v2()});
 const fin=mk(IGN+`uniform sampler2D b0,b1,b2,b3,ta,ts,td;uniform float sp,as,kb,ka,ks,kd,kc,kh,kg;uniform vec2 c0,px,hp;uniform vec3 gc,sv;uniform vec4 k;
vec3 tn(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 film(vec3 v,float pw,float st){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);v=m*v;v=(clamp(log2(max(v,1e-10)),-12.47393,4.026069)+12.47393)/16.5;vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;v=pow(max(v,0.),vec3(pw));float l=dot(v,vec3(.2126,.7152,.0722));return clamp(n*(l+st*(v-l)),0.,1.);}
float aoAt(float z){vec2 e=u/hp-.5,f=fract(e),b=(floor(e)+.5)*hp;float s=0.,w=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i%2),float(i/2));vec2 q=texture2D(ta,b+o*hp).rg,m=mix(1.-f,f,o);float g=(m.x*m.y+.02)/(.03+abs(q.g-z)/z);s+=q.r*g;w+=g;}return s/w;}
void main(){vec2 d=u-c0;float r=length(d*vec2(as,1.)/max(as,1.));float m=sp*smoothstep(.16,.62,r);vec4 c4=texture2D(t,u),q0=texture2D(t,u+vec2(px.x,0.)),q1=texture2D(t,u-vec2(px.x,0.)),q2=texture2D(t,u+vec2(0.,px.y)),q3=texture2D(t,u-vec2(0.,px.y));vec3 c=c4.rgb;float z=dec(c4.a);if(abs(c4.a)<1.02){float a=min(min(q0.a,q1.a),min(q2.a,q3.a));if(a<-1.02)z=-a;}
if(m>.002&&c4.a>0.){float w=1.,n=ign(gl_FragCoord.xy);for(int i=1;i<7;i++){vec4 q=texture2D(t,u-d*m*(float(i)-n)*.1667);float g=step(0.,q.a);c+=q.rgb*g;w+=g;}c/=w;}
else if(kh>0.){vec3 a=tn(c),i0=tn(q0.rgb),i1=tn(q1.rgb),i2=tn(q2.rgb),i3=tn(q3.rgb),lo=min(min(i0,i1),min(i2,i3)),hi=max(max(i0,i1),max(i2,i3));float g=clamp(1.15-2.6*(max(hi.g,a.g)-min(lo.g,a.g)),0.,1.);a=clamp(a+(a-(i0+i1+i2+i3)*.25)*kh*g,min(lo,a)*.92,min(max(hi,a)*1.06,.985));c=a/(1.-max(a.r,max(a.g,a.b)));}
if(ka>0.&&z<260.){float l=dot(c,vec3(.3,.59,.11)),a=mix(1.,aoAt(z),ka*(1.-.5*smoothstep(.25,1.5,l))*exp(-z*.0065));c*=mix(vec3(a),vec3(1.),vec3(.0,.02,.05)*(1.-a));}
if(kd>0.){vec4 q=texture2D(td,u);float f=c4.a<0.?0.:q.a;c=mix(c,q.rgb,smoothstep(.03,.22,f)*kd);}
if(kb>0.)c+=(texture2D(b0,u).rgb*.085+texture2D(b1,u).rgb*.085+texture2D(b2,u).rgb*.08+texture2D(b3,u).rgb*.07)*kb;
if(kg>0.){float e=max(dot(normalize(vec3((u*2.-1.+k.zw)*k.xy,-1.)),sv),0.);c+=gc*(pow(e,10.)*.060+pow(e,40.)*.28)*kg;}
if(ks>0.)c+=gc*texture2D(ts,u).r*ks;
c*=1.-(kc>1.5?.42:.30)*smoothstep(.35,.95,length((u-.5)*vec2(1.25,1.05)));vec3 h=c*toneMappingExposure;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
vec3 e=gl_FragColor.rgb;float l=dot(e,vec3(.3,.59,.11));
if(kc<.5){e=mix(vec3(l),e,1.08);e=mix(e,e*e*(3.-2.*e),.18);e=mix(e,film(h*2.6,1.95,1.30),.52);}
else if(kc<1.5){e=mix(vec3(l),e,1.26);e=mix(e,e*e*(3.-2.*e),.34);e=min(e*1.02,1.);}
else{e=film(h*2.3,1.95,1.12);l=dot(e,vec3(.3,.59,.11));e*=mix(vec3(.84,1.,1.10),vec3(1.08,1.,.87),smoothstep(.05,.70,l));e+=(1.-smoothstep(0.,.45,l))*vec3(.002,.012,.024);}
gl_FragColor.rgb=e+(ign(gl_FragCoord.xy)-.5)/255.;}`,{b0:nm(B[0][0].texture),b1:nm(B[1][0].texture),b2:nm(B[2][0].texture),b3:nm(B[3][0].texture),ta:nm(D[0].texture),ts:nm(R[0].texture),td:nm(E[0].texture),sp:nm(),as:nm(2),kb:nm(),ka:nm(),ks:nm(),kd:nm(),kc:nm(),kh:nm(),kg:nm(),c0:{value:new V2(.5,.56)},px:v2(),hp:v2(),k:v4(),gc:{value:new T3.Color(...F.th.glow)},sv:{value:new T3.Vector3()}});
 fin.uniforms.t.value=A.texture;
 const run=(m,t)=>{q.material=m;rd.setRenderTarget(t);rd.render(sc,cam)};let w=0,h=0,vis=1;const sv=new T3.Vector3(),P=new T3.Vector3(),pass=(m,a,b,f)=>{m.uniforms.t.value=a.texture;f&&f(m.uniforms);run(m,b)};
 // o: lt 빛, ao 입체감, cg 색감, sharp 또렷하게
 const X={fin,o:{lt:1,ao:1,cg:0,sharp:.35},size(W,H){w=W;h=H;const z=(t,k,on)=>t.setSize(on?Math.max(2,W/k|0):2,on?Math.max(2,H/k|0):2),O=X.o;A.setSize(W,H);B.forEach((b,i)=>b.forEach(t=>z(t,4<<i,O.lt)));D.forEach(t=>z(t,2,O.ao));R.forEach(t=>z(t,4,O.lt));E.forEach(t=>z(t,2,O.dof));fin.uniforms.as.value=W/H;fin.uniforms.px.value.set(1/W,1/H);fin.uniforms.hp.value.set(1/D[0].width,1/D[0].height)},
 render(s,c,{speed=0,dof=0,focus=6,sun=1}={}){const ac=rd.autoClear,O=X.o,U=fin.uniforms;rd.setRenderTarget(A);rd.render(s,c);X.info={...rd.info.render};const e=c.projectionMatrix.elements,K=U.k.value.set(1/e[0],1/e[5],e[8],e[9]);sv.copy(F.sun).transformDirection(c.matrixWorldInverse);U.sv.value.copy(sv);vis+=(sun-vis)*.08;
  U.ka.value=O.ao?.95:0;if(O.ao){const m=AO[O.ao];pass(m,A,D[0],v=>{v.px.value.set(1/w,1/h);v.k.value.copy(K);v.as.value=w/h});for(let i=0;i<2;i++)pass(ab,D[i],D[1-i],v=>v.p.value.set(i?0:1/D[0].width,i?1/D[0].height:0))}
  U.kb.value=O.lt?O.lt>1?1.35:1:0;U.ks.value=0;U.kg.value=O.lt?vis*(O.lt>1?1:.8):0;if(O.lt){let a=A,sw=w,sh=h;for(let i=0;i<4;i++){const b=B[i];pass(dn,a,b[0],v=>{v.p.value.set((i?.5:1)/sw,(i?.5:1)/sh);v.k.value=i?0:1});const x=1/b[0].width,y=1/b[0].height;for(let j=0;j<(i?2:1);j++){pass(bl,b[0],b[1],v=>v.p.value.set(x,0));pass(bl,b[1],b[0],v=>v.p.value.set(0,y))}a=b[0];sw=a.width;sh=a.height}
   if(sv.z<-.05){let k=Math.min(1,(-sv.z-.05)*4);const x=(sv.x/-sv.z*e[0]-e[8])*.5+.5,y=(sv.y/-sv.z*e[5]-e[9])*.5+.5;k*=1-.6*Math.min(1,Math.max(0,Math.max(Math.abs(x-.5),Math.abs(y-.5))-.6)/.8);pass(rm,A,R[0],v=>{v.k.value.copy(K);v.p.value.set(1/w,1/h);v.sv.value.copy(sv)});for(let i=0;i<2;i++)pass(rb,R[i],R[1-i],v=>{v.sp.value.set(x,y);v.st.value=i?1/12:1});for(let i=0;i<4;i++)pass(bl,R[i%2],R[1-i%2],v=>v.p.value.set(i%2?0:(i<2?1:2.4)/R[0].width,i%2?(i<2?1:2.4)/R[0].height:0));U.ks.value=k*(O.lt>1?.38:.28)}}
  U.kd.value=O.dof?dof:0;if(O.dof&&dof>0){pass(df,A,E[0],v=>{v.fz.value=focus;v.p.value.set(1/w,1/h)});for(let i=0;i<2;i++)pass(i?ds:dg,E[i],E[1-i],v=>v.p.value.set(1/E[0].width,1/E[0].height))}
  U.sp.value=speed;U.kc.value=O.cg;U.kh.value=O.sharp;run(fin,null);rd.autoClear=ac}};return X};
})();

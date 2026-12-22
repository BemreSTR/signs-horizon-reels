export const VERT = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const NOISE = `
#define PI 3.14159265359
float h11(float n){return fract(sin(n*127.1)*43758.5453);} float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n3(p);p=p*2.07+3.1;a*=.5;}return v;}
`;
const RAY = `uniform mat3 uCam; uniform vec3 uRo; uniform vec2 uTan; uniform vec2 uJit; varying vec2 v;
vec3 ray(){ vec2 p=(v*2.-1.)+uJit; return normalize(uCam*vec3(p*uTan,-1.)); }
vec2 sph(vec3 ro,vec3 rd,float r){float b=dot(ro,rd),c=dot(ro,ro)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec4 eq(sampler2D t,float lon,float lat){vec2 uv=vec2(lon/(2.*PI)+.5,lat/PI+.5);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);return textureGrad(t,uv,dx*.7,dy*.7);}
`;
/** Earth, Moon and Saturn in one ray shader: analytic bodies, NASA maps, ray-marched atmosphere, ring and planet shadows. */
export const SOLAR = NOISE + RAY + `
uniform sampler2D tDay,tNight,tCloud,tMoon,tMoonN,tMoonS,tSat,tRing,tSky; uniform vec3 uSun,uSunS,uMoonP,uSatP; uniform float uDisc; uniform mat3 uEarth,uMoon,uSat,uL2G; uniform float uSky,uSpin;
const float AT=1.022; const vec3 BR=vec3(5.8,13.5,33.1)*.30; const float BM=2.6;
vec2 dens(float h){return vec2(exp(-h/.0042),exp(-h/.0016));}
vec3 atmo(vec3 ro,vec3 rd,float t0,float t1,vec3 L,out vec3 tr){ const int N=16; float dt=(t1-t0)/float(N); vec2 od=vec2(0.); vec3 sR=vec3(0.),sM=vec3(0.);
  for(int i=0;i<N;i++){ vec3 p=ro+rd*(t0+dt*(float(i)+.5)); float h=length(p)-1.; vec2 d=dens(max(h,0.))*dt; od+=d; vec2 a=sph(p,L,AT); vec2 g=sph(p,L,.9985); if(g.x>0.&&g.x<1e8)continue; float lt=a.y/6.; vec2 ol=vec2(0.);
    for(int j=0;j<6;j++)ol+=dens(max(length(p+L*lt*(float(j)+.5))-1.,0.))*lt; vec3 T=exp(-(BR*(od.x+ol.x)+BM*1.1*(od.y+ol.y))*38.); sR+=d.x*T; sM+=d.y*T; }
  float m=dot(rd,L),g=.80; float pR=.0597*(1.+m*m),pM=.1193*((1.-g*g)*(1.+m*m))/((2.+g*g)*pow(max(1.+g*g-2.*g*m,1e-3),1.5)); tr=exp(-(BR*od.x+BM*1.1*od.y)*38.); return (sR*BR*pR+sM*BM*pM)*38.*24.; }
vec3 earth(vec3 ro,vec3 rd,float t){ vec3 n=normalize(ro+rd*t),e=uEarth*n; float lat=asin(clamp(e.z,-1.,1.)),lon=atan(e.y,e.x); vec3 d=pow(eq(tDay,lon,lat).rgb,vec3(2.2)); float c=eq(tCloud,lon+uSpin,lat).r; c=pow(smoothstep(.10,.95,c),1.15);
  float mu=dot(n,uSun); vec3 east=normalize(cross(vec3(0,0,1),e)); float cs=eq(tCloud,lon+uSpin+dot(uEarth*uSun,east)*.004,lat).r; float day=smoothstep(-.02,.16,mu)*max(mu*.92+.08,0.); vec3 sunc=mix(vec3(1.35,.52,.20),vec3(1.,.96,.90),smoothstep(0.,.28,mu));
  float w=smoothstep(.012,.05,d.b-d.r*1.05)*smoothstep(.20,.05,d.g); vec3 hv=normalize(uSun-rd); float sp=pow(max(dot(n,hv),0.),190.)*7.+pow(max(dot(n,hv),0.),24.)*.32; vec3 col=d*1.35*day*(1.-.55*smoothstep(.2,.9,cs)*(1.-c)); col+=w*sp*sunc*smoothstep(-.02,.1,mu); col=mix(col,vec3(1.)*day*1.15,c*.92); col*=sunc;
  vec3 li=pow(eq(tNight,lon,lat).rgb,vec3(2.2)); float lum=dot(li,vec3(.5,.35,.15)); float nt=1.-smoothstep(-.10,.06,mu); vec3 city=vec3(1.,.60,.26)*smoothstep(.006,.40,lum)*6.5+vec3(1.,.85,.62)*pow(lum,1.6)*9.; col+=nt*(city*(1.-.62*c)+li*vec3(.30,.48,1.)*.30+c*vec3(.055,.085,.165)*(.6+n3(e*90.)*.6)+d*vec3(.13,.21,.40)+vec3(.0022,.0050,.0125)*w); return col; }
float crater(vec2 p,out vec2 g){ vec2 i=floor(p),f=fract(p); g=vec2(0.); float h=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);float r=h21(i+o+7.);if(r<.35)continue;vec2 q=o+vec2(h21(i+o),h21(i+o+19.7))-f;float R=.12+.30*r*h21(i+o+3.),l=length(q),u=l/R;if(u>1.7)continue;float dh=u<1.?2.*u*.9:-1.8*exp(-(u-1.)*4.);g+=-q/max(l,1e-3)*dh*.55;} return h; }
vec3 moon(vec3 ro,vec3 rd,float t){ vec3 P=ro+rd*t,n=normalize(P-uMoonP),e=uMoon*n; float lat=asin(clamp(e.z,-1.,1.)),lon=atan(e.y,e.x); float al=pow(eq(tMoon,lon,lat).r,2.0); vec3 k=eq(tMoonN,lon,lat).rgb; vec2 sl=(k.rg-.5)*255./200.; 
  vec2 q=vec2(lon*cos(lat),lat),g1,g2,g3; crater(q*95.,g1);crater(q*230.+3.,g2);crater(q*560.+9.,g3); float px=clamp(1.-length(fwidth(q))*300.,0.,1.); sl+=(g1*.10+g2*.09*px+g3*.08*px)*(.55+.45*n2(q*20.)); sl+=(vec2(n2(q*900.),n2(q*900.+33.))-.5)*.10*px;
  vec3 E=normalize(cross(vec3(0,0,1),e)),N=cross(e,E),s=uMoon*uSun; vec3 m=normalize(e-(E*sl.x+N*sl.y)*1.35); float mu0=dot(m,s),geo=dot(e,s),mu=max(dot(m,-(uMoon*rd)),.05); float sh=eq(tMoonS,lon,lat).r; sh=mix(sh,1.,smoothstep(.45,.6,geo)); sh*=smoothstep(-.03,.02,geo);
  float li=max(mu0,0.)/(max(mu0,0.)+mu*.55+.12)*1.25; return vec3(1.02,.985,.93)*al*li*sh*2.9*(.85+.3*n2(q*1500.))+vec3(.10,.17,.34)*al*.040*max(dot(e,-(uMoon*rd)),0.); }
vec4 ring(float r,float fine){ float x=(r-1.137)/1.214; if(x<0.||x>1.)return vec4(0.); vec4 c=textureLod(tRing,vec2(x,.5),0.); c.rgb=pow(c.rgb,vec3(1.8)); float f=(n2(vec2(r*420.,1.))-.5)*.5+(n2(vec2(r*1900.,7.))-.5)*.45*fine+(n2(vec2(r*9000.,3.))-.5)*.4*fine*fine; c.a=clamp(c.a*(1.+f*.55),0.,1.); c.rgb*=1.+f*.8; return c; }
vec4 saturn(vec3 ro,vec3 rd,out float tHit){ tHit=1e9; vec3 o=uSat*(ro-uSatP)/9.45,d=uSat*rd,s=uSat*uSunS; vec3 K=vec3(1.,1.,1./.902); vec3 oo=o*K,dd=d*K; float A=dot(dd,dd),B=dot(oo,dd),C=dot(oo,oo)-1.,h=B*B-A*C; vec4 col=vec4(0.); float tp=1e9;
  if(h>0.){ float t=(-B-sqrt(h))/A; if(t>0.){ tp=t; vec3 p=o+d*t,n=normalize(p*K*K); float mu=dot(n,s); float la=asin(clamp(p.z*K.z,-1.,1.)),lo=atan(p.y,p.x); vec3 c=pow(eq(tSat,lo,la+.004*n2(vec2(lo*9.,la*40.))).rgb,vec3(3.1))*vec3(1.12,.94,.70); c*=.95+.10*n2(vec2(lo*3.+la*20.,la*110.)); float lam=smoothstep(-.10,.25,mu)*max(mu*.95+.05,0.);
      float sh=1.; if(s.z*p.z<0.){ float tt=-p.z/s.z; vec3 q=p+s*tt; sh=1.-ring(length(q.xy),0.).a*.88; } float rim=pow(1.-max(dot(n,-d),0.),3.); c*=lam*sh*2.5; c+=vec3(1.,.72,.42)*rim*smoothstep(-.05,.4,mu)*.35; float rs=ring(1.75,0.).a; c+=vec3(.55,.45,.32)*.030*(.4+.6*max(dot(n,vec3(0.,0.,sign(s.z))),0.)); col=vec4(c,1.); } }
  float tr=-o.z/d.z; if(tr>0.){ vec3 p=o+d*tr; float r=length(p.xy); if(r>1.13&&r<2.36){ float fine=smoothstep(1.6,.08,tr); vec4 g=ring(r,fine); vec3 ps=p*K,sd=s*K; float a=dot(sd,sd),b=dot(ps,sd),c=dot(ps,ps)-1.,hh=b*b-a*c; float shp=1.; if(hh>0.&&(-b+sqrt(hh))>0.)shp=smoothstep(.12,.0,sqrt(hh)*.4)*.6+.02;
      float lit=(sign(-d.z)==sign(s.z))?1.:0.; float near=smoothstep(.10,.0,abs(o.z)); lit=mix(lit,.5,near); float ph=.75+.55*pow(max(dot(d,s),0.),6.); vec3 rc=mix(mix(g.rgb*g.rgb*2.4,g.rgb*3.4,1.-g.a)*vec3(1.,.90,.76)*(.42+2.4*pow(max(dot(d,s),0.),4.)),g.rgb*2.5*ph,lit); float gz=clamp(g.a*(.65+.35/max(abs(d.z),.12)*.4),0.,1.); vec4 R=vec4(rc*shp,gz); if(tr<tp){ col=vec4(mix(col.rgb,R.rgb,R.a),1.-(1.-col.a)*(1.-R.a)); } else { col=vec4(col.rgb+(1.-col.a)*R.rgb*R.a,1.-(1.-col.a)*(1.-R.a)); } } }
  return col; }
void main(){ vec3 rd=ray(),ro=uRo; vec3 g=uL2G*rd; vec3 col=vec3(0.); { float b=asin(clamp(g.z,-1.,1.)),l=atan(g.y,g.x); vec3 sk=pow(eq(tSky,-l,b).rgb*2.6,vec3(1.6)); col+=sk*uSky*vec3(1.,.93,.88)*.55; } float cov=0.;
  float sd=dot(rd,uSun); vec3 sunCol=vec3(0.);  float ds=acos(clamp(sd,-1.,1.)); sunCol+=vec3(1.,.93,.80)*(smoothstep(.0062,.0046,ds)*85.+exp(-ds*120.)*4.2+exp(-ds*22.)*.34+exp(-ds*7.)*.045)*uDisc; { vec3 rx=normalize(cross(uSun,uCam[1])); float a=dot(rd,rx),b=dot(rd,cross(rx,uSun)); sunCol+=vec3(1.,.86,.62)*step(0.,sd)*(exp(-abs(b)*620.)*exp(-abs(a)*9.)*.55+exp(-abs(a+b*.35)*900.)*exp(-abs(b)*26.)*.35)*uDisc; }
  float dE=length(ro); if(dE<40.){ vec2 s=sph(ro,rd,1.),a=sph(ro,rd,AT); bool hit=s.x>0.&&s.x<1e8; if(a.y>0.&&a.x<1e8){ vec3 tr; float t1=hit?s.x:a.y; vec3 at=atmo(ro,rd,max(a.x,0.),t1,uSun,tr); vec3 b=hit?earth(ro,rd,s.x):col+sunCol; float hg=length(ro+rd*max(-dot(ro,rd),0.))-1.; at+=vec3(.10,.34,.30)*exp(-pow((hg-.0150)/.0028,2.))*.10+vec3(.06,.16,.42)*exp(-max(hg,0.)/.006)*.05*(hit?exp(-(length(ro+rd*s.x-ro)-sqrt(max(dot(ro,ro)-1.,0.)))*-3.):1.); col=b*tr+at; cov=hit?1.:1.-min(tr.g,1.); sunCol*=0.; } }
  vec3 om=ro-uMoonP; if(dot(om,om)<900.){ vec2 s=sph(om,rd,.2725); if(s.x>0.&&s.x<1e8&&cov<.5){ float px=1.; col=moon(ro,rd,s.x); cov=1.; sunCol*=0.; } }
  if(distance(ro,uSatP)<700.){ float th; vec4 s=saturn(ro,rd,th); if(cov<.5){ col=col*(1.-s.a)+s.rgb; sunCol*=1.-s.a; cov=max(cov,s.a);} }
  gl_FragColor=vec4(max(col+sunCol,0.),cov); }`;

/** The Galaxy as a thin emitting and absorbing slab, marched through the baked map (kpc, Galactic centre at 0). */
export const GALAXY = NOISE + RAY + `
uniform sampler2D tGal,tDust; uniform float uGain,uSeed;
void main(){ vec3 rd=ray(),ro=uRo; const float Z=1.5,Rm=18.; float t0=0.,t1=1e9; float ta=(-Z-ro.z)/rd.z,tb=(Z-ro.z)/rd.z; t0=max(t0,min(ta,tb)); t1=min(t1,max(ta,tb)); float A=dot(rd.xy,rd.xy),B=dot(ro.xy,rd.xy),C=dot(ro.xy,ro.xy)-Rm*Rm,h=B*B-A*C; if(h<0.||t1<=t0){gl_FragColor=vec4(0.);return;} h=sqrt(h); t0=max(t0,(-B-h)/A); t1=min(t1,(-B+h)/A); if(t1<=t0){gl_FragColor=vec4(0.);return;}
  vec3 L=vec3(0.),T=vec3(1.); const int N=40; float tz=clamp(-ro.z/rd.z,t0,t1); float j=h21(gl_FragCoord.xy+uSeed); float pr=t0;
  for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N); float k=u*2.-1.; k=k*abs(k)*.55+k*.45; float t=k<0.?mix(tz,t0,-k):mix(tz,t1,k); float dt=max(t-pr,0.); pr=t; vec3 p=ro+rd*t; float r=length(p.xy); vec2 uv=p.xy/36.+.5; float az=abs(p.z); vec3 m=textureLod(tGal,uv,0.).rgb; float d=textureLod(tDust,uv,0.).r/.62;
    float bul=1.6*exp(-dot(p*vec3(1.,1.,1.35),p*vec3(1.,1.,1.35))/(2.*.55*.55))+.30*exp(-length(p*vec3(.72,.95,1.5))*1.15); float o=m.r*m.r*exp(-az/.26)*1.9+bul+.05*exp(-r/4.5)*exp(-az/.3); float y=mix(m.g*m.g,m.g*.42,.45)*exp(-az*az/(2.*.11*.11)); float hi=m.b*exp(-az*az/(2.*.09*.09));
    vec3 j3=vec3(1.,.70,.40)*o*1.25+vec3(.34,.56,1.)*y*4.4+vec3(1.,.16,.32)*hi*12.; float ka=d*exp(-az*az/(2.*.14*.14))*7.5+.006; vec3 a=exp(-vec3(.80,1.25,1.85)*ka*dt); L+=T*j3*dt*1.15; T*=a; }
  gl_FragColor=vec4(L*uGain,1.-T.g); }`;

/** The eye: a baked stroma lit in relief under a wet cornea. The pupil is a window: whatever is behind it shows through (alpha = 0). */
export const EYE = NOISE + `
uniform sampler2D tIris,tN,tSky,tGal; uniform vec2 uC,uJit; uniform float uR,uP,uT,uTex,uGk,uTired,uRef; varying vec2 v; const float RP=.30;
void main(){ vec2 p=((v+uJit*.5)*vec2(1080.,1920.)-uC)/uR; float r=length(p),th=atan(p.y,p.x); vec2 dir=p/max(r,1e-4); float wob=.0035*sin(th*3.+uT*.7)+.0022*sin(th*7.-uT*.5)+.0012*sin(th*17.+1.); float P=uP*(1.+wob);
  float rr=r<P?r/P*RP:RP+(r-P)/(1.-P)*(1.-RP); rr=r>1.?r:rr; float to=.012*sin(uT*.9)+.02*uTired*sin(uT*2.3); dir=mat2(cos(to),sin(to),-sin(to),cos(to))*dir; vec2 q=dir*rr; vec2 uv=q/(2.*1.10)+.5; float mip=log2(uTex/(2.2*uR))-.5;
  vec3 c=textureLod(tIris,vec2(uv.x,1.-uv.y),max(mip,0.)).rgb; c=pow(c,vec3(2.2)); vec3 n=textureLod(tN,vec2(uv.x,1.-uv.y),max(mip-.6,0.)).rgb; vec2 g=(n.rg-.5)*2.; g.y=-g.y; float H=n.b;
  vec2 lp=vec2(-.42+.06*sin(uT*.37),.62+.04*cos(uT*.31)); vec2 l2=normalize(lp-p*.5); float rel=dot(g,l2); vec3 N3=normalize(vec3(-g*1.1,1.)),Ld=normalize(vec3(lp-p*.35,.85)); float dif=max(dot(N3,Ld),0.); 
  c=pow(c,vec3(1.22))*1.5; float lum=dot(c,vec3(.3,.55,.15)); c=mix(vec3(lum),c,1.22); vec3 col=c*(.30+1.25*dif)*(1.+rel*.75); col*=mix(.55,1.18,smoothstep(.10,.75,H)); float sp=pow(max(dot(N3,normalize(Ld+vec3(-p*.18,1.))),0.),42.); col+=vec3(1.,.95,.86)*sp*.16*smoothstep(.2,.8,H);
  col+=c*pow(max(0.,1.-length(p-vec2(.40,-.48))*1.15),2.)*.85; // caustic: light focused by the cornea on the far side
  col*=mix(1.,.30,smoothstep(.72,1.02,r)); col*=.80+.20*smoothstep(P,P+.09,r);
  vec3 scl=vec3(.36,.33,.32)*(.55+.45*n2(p*4.))*.40; float ve=smoothstep(.05,.0,abs(n2(p*5.+n2(p*11.))-.5))*.3; scl=mix(scl,vec3(.28,.06,.04)*.4,ve); col=mix(col,scl,smoothstep(.985,1.05,r));
  float a=smoothstep(P-1.6/uR-.002,P+1.2/uR+.002,r);
  // reflections on the cornea lie over iris and pupil alike: a soft arched window of night sky, plus two crisp catchlights
  float z=sqrt(max(1.-r*r*.62,0.)); vec3 nn=vec3(p*.79,z),R=reflect(vec3(0,0,-1),nn); float fr=.030+.30*pow(1.-z,3.); vec3 ref=vec3(0.); vec2 w=R.xy/(1.+R.z); 
  float arc=smoothstep(.20,.24,length(w-vec2(-.02,.10)))*0.; vec2 b1=(w-vec2(-.300,.455))*mat2(.86,.50,-.50,.86); float box=smoothstep(.010,.0,abs(b1.x)-.048)*smoothstep(.012,.0,abs(b1.y)-.080); box*=.55+.45*smoothstep(-.15,.15,b1.y); float bar=1.-smoothstep(.003,.0065,abs(b1.x)); float bar2=1.-smoothstep(.003,.0065,abs(b1.y-.02)); ref+=vec3(.80,.90,1.)*box*(1.-.9*max(bar,bar2))*.30;
  float d2=length((w-vec2(.300,-.330))*vec2(1.,1.4)); ref+=vec3(1.,.80,.52)*exp(-d2*d2*900.)*.30; float glow=exp(-pow(length(w-vec2(-.20,.34))*1.7,2.)*3.)*.055; ref+=vec3(.55,.70,1.)*glow; ref+=vec3(.35,.50,.80)*fr*.16*(.6+.6*n2(w*7.+uT*.05));
  if(uGk>.002){ vec2 g0=vec2(.235-.030*(uT+8.),.430+.012*(uT+8.)); vec2 gq=(w-g0); float ca=cos(.6+uT*.10),sa=sin(.6+uT*.10); gq=mat2(.80,.60,-.60,.80)*gq; gq.y*=1.75; gq=mat2(ca,sa,-sa,ca)*gq; vec2 gu=gq/.30+.5; if(max(abs(gu.x-.5),abs(gu.y-.5))<.5){ vec3 m=textureLod(tGal,gu,2.5).rgb; float e=smoothstep(.5,.36,length(gu-.5)); ref+=(vec3(1.,.74,.45)*(m.r*m.r*1.3+exp(-dot(gu-.5,gu-.5)*160.)*1.6)+vec3(.45,.65,1.)*m.g*m.g*1.5)*uGk*.62*e; } }
  ref*=uRef; // the wet sheen fades before we are through, or it would pop off when the eye is gone
  float g2=dot(col,vec3(.3,.55,.15)); col=mix(col,vec3(g2)*vec3(1.06,.97,.92),uTired*.38)*(1.-.20*uTired);
  float sw=exp(-pow((dot(p,vec2(.80,.60))-mod(uT*.42+4.2,4.2)+2.1)*3.2,2.)); col*=1.+.55*sw; // a slow band of light slides over the wet surface
  gl_FragColor=vec4(col*a+ref,1.-(1.-a)); }`;

export const DOWN = `uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=texture2D(t,v+px*vec2(1,1)).rgb+texture2D(t,v+px*vec2(-1,1)).rgb+texture2D(t,v+px*vec2(1,-1)).rgb+texture2D(t,v+px*vec2(-1,-1)).rgb; c/=8.; if(th>0.){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.4,th*1.6,l);} gl_FragColor=vec4(c,1.); }`;
export const UP = `uniform sampler2D t,lo; uniform vec2 px; uniform float k; varying vec2 v; void main(){ vec3 c=vec3(0.); c+=texture2D(lo,v+px*vec2(-2,0)).rgb+texture2D(lo,v+px*vec2(2,0)).rgb+texture2D(lo,v+px*vec2(0,2)).rgb+texture2D(lo,v+px*vec2(0,-2)).rgb; c+=2.*(texture2D(lo,v+px*vec2(1,1)).rgb+texture2D(lo,v+px*vec2(-1,1)).rgb+texture2D(lo,v+px*vec2(1,-1)).rgb+texture2D(lo,v+px*vec2(-1,-1)).rgb); gl_FragColor=vec4(texture2D(t,v).rgb+c/12.*k,1.); }`;
export const FINAL = NOISE + `uniform sampler2D t,b; uniform float uBloom,uExp,uAb,uVig,uSeed; uniform vec3 uTint; varying vec2 v;
vec3 aces(vec3 x){ x*=.62; mat3 m1=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=m1*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(m2*x,0.,1.); }
void main(){ vec2 d=v-.5; vec3 c; if(uAb>.0005){ c=vec3(texture2D(t,.5+d*(1.+uAb)).r,texture2D(t,v).g,texture2D(t,.5+d*(1.-uAb)).b);} else c=texture2D(t,v).rgb; c+=texture2D(b,v).rgb*uBloom; c*=uExp*uTint; c*=1.-uVig*smoothstep(.25,.95,length(d*vec2(1.,1.25))*1.35); c+=vec3(.0010,.0014,.0026); c=aces(c); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(vec3(h21(gl_FragCoord.xy+uSeed),h21(gl_FragCoord.xy+uSeed+11.),h21(gl_FragCoord.xy+uSeed+23.))-.5)/255.*1.6; gl_FragColor=vec4(c,1.); }`;
export const COPY = `uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor=texture2D(t,v)*k; }`;
/** The edge of the visible universe: a faint mottled shell. */
export const SHELL = NOISE + RAY + `uniform float uRad,uK; void main(){ vec3 rd=ray(); vec2 s=sph(uRo,rd,uRad); if(s.y<0.||s.x>1e8){gl_FragColor=vec4(0.);return;} float o=max(-dot(uRo,rd),0.); float b=length(uRo+rd*o)/uRad; vec3 p=normalize(uRo+rd*max(s.x,0.)); float m=fbm3(p*7.)*.6+fbm3(p*22.)*.4; vec3 c=mix(vec3(.10,.20,.62),vec3(1.,.52,.20),smoothstep(.36,.62,m)); float rim=pow(clamp(b,0.,1.),9.)*(1.-smoothstep(.985,1.,b)); gl_FragColor=vec4(c*(rim*.20+.004)*uK,1.); }`;

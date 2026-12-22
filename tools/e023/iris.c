// E023 iris baker: ~70k individual stroma fibres painted back to front (cylinder shading + contact shadows), crypts, collarette, ruff.
// gcc -O3 -march=native -ffast-math iris.c -o iris -lm && ./iris 6144 out_rgb.raw out_h.raw     (rgb u8 linear-ish sRGB, height u16)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
typedef struct {float r,g,b;} C3;
static int N; static float *R_,*G_,*B_,*H_;
static const float EXT=1.10f, RP=0.30f;      // half-extent of the picture in iris radii; reference pupil radius
static uint64_t S=88172645463325252ull; static float rnd(){S^=S<<13;S^=S>>7;S^=S<<17;return (float)((S>>11)*(1.0/9007199254740992.0));}
static float gauss(){float s=0;for(int i=0;i<6;i++)s+=rnd();return (s-3.0f)*1.414f;}
static float hsh(int n){unsigned x=(unsigned)n*374761393u+668265263u;x=(x^(x>>13))*1274126177u;return ((x^(x>>16))&0xffffff)/16777216.0f;}
static float n1(float x,int s){int i=(int)floorf(x);float f=x-i;f=f*f*(3-2*f);return (hsh(i+s*7919)*(1-f)+hsh(i+1+s*7919)*f)*2-1;}
static float n2(float x,float y,int s){int i=(int)floorf(x),j=(int)floorf(y);float f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
  #define HH(a,b) hsh((a)*73856093^(b)*19349663^(s*83492791))
  return ((HH(i,j)*(1-f)+HH(i+1,j)*f)*(1-g)+(HH(i,j+1)*(1-f)+HH(i+1,j+1)*f)*g)*2-1;}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static C3 mixc(C3 a,C3 b,float t){C3 c={a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t};return c;}
typedef struct {float th,r,a,l,d;} Crypt; static Crypt cr[64]; static int nc=0;
static float wrap(float a){while(a>M_PI)a-=2*M_PI;while(a<-M_PI)a+=2*M_PI;return a;}
// periodic noise on the circle
static float cn(float th,float f,int s){return n2(cosf(th)*f+31.7f,sinf(th)*f+17.3f,s);}
static float colr(float th){return 0.445f+0.018f*cn(th,2.2f,3)+0.010f*cn(th,9.f,4)+0.005f*cn(th,26.f,5);}
static float part(float th,float r,float k,float ts){ // fibres open like a lens around each crypt
  float o=0; for(int i=0;i<nc;i++){float dr=(r-cr[i].r)/cr[i].l; if(fabsf(dr)>=1)continue; float x=wrap(th-cr[i].th); float a=cr[i].a*sqrtf(1-dr*dr);
    if(fabsf(x)<4*a){o+=(wrap(ts-cr[i].th)>=0?1:-1)*a*expf(-(x*x)/(2.2f*a*a))*cr[i].d*k;}} return o;}
static C3 pal(float th,float r,float v){
  C3 gold={0.74f,0.33f,0.045f}, amber={1.00f,0.62f,0.17f}, brown={0.26f,0.095f,0.018f}, green={0.30f,0.36f,0.16f}, teal={0.055f,0.22f,0.29f}, steel={0.36f,0.63f,0.72f}, deep={0.012f,0.055f,0.095f};
  float c=colr(th)+0.05f*cn(th,5.f,11)+0.03f*cn(th,18.f,12); float in=1-ss(c-0.02f,c+0.17f,r);
  C3 a=mixc(gold,amber,cl(v,0,1)); a=mixc(brown,a,cl(v*1.5f,0,1)); C3 b=mixc(teal,steel,cl(v,0,1)); b=mixc(deep,b,cl(v*1.4f+.1f,0,1));
  C3 o=mixc(b,green,0.55f*(1-ss(c+0.05f,c+0.32f,r))); o=mixc(o,a,in);
  float fl=ss(0.62f,0.95f,n2(cosf(th)*r*15+5,sinf(th)*r*15+9,21)+0.25f*n2(cosf(th)*r*60,sinf(th)*r*60,22)); return mixc(o,gold,0.20f*fl*(r<0.93f));}
static void fibre(float th0,float r0,float r1,float w0,float z,float v,float wan,float open,int sd,float sh){
  float px=N/(2*EXT); int n=(int)((r1-r0)*px*1.5f); if(n<2)return; float f1=3+4*rnd(),f2=11+9*rnd();
  for(int i=0;i<n;i++){ float u=i/(float)(n-1), r=r0+(r1-r0)*u; float th=th0+wan*(n1(r*f1+sd,sd%97)+0.35f*n1(r*f2+sd*2,sd%89))/(0.35f+r)*0.55f;
    th+=0.030f*n2(cosf(th0)*4+r*6,sinf(th0)*4-r*4,31)*(r-0.25f)*1.6f; th+=part(th,r,open,th0);
    float w=w0*(0.55f+0.45f*sinf(M_PI*cl(u*0.94f+0.03f,0,1)))*(0.8f+0.35f*n1(r*17+sd*3,7)); float wp=w*px; if(wp<0.6f)wp=0.6f;
    float al=ss(0,0.05f,u)*ss(0,0.10f,1-u); float ct=cosf(th),st=sinf(th); float cx=(r*ct+EXT)*px,cy=(r*st+EXT)*px; float bun=0.5f+0.5f*(0.6f*cn(th,7.f,101)+0.5f*cn(th,21.f,102)+0.35f*n2(cosf(th)*13,sinf(th)*13+r*7,103)); float vv=v*(0.30f+0.95f*cl(bun,0,1)); C3 c=pal(th,r,vv);
    int m=(int)(wp*2.4f+2); for(int k=-m;k<=m;k++){ float x=cx-st*k*0.85f, y=cy+ct*k*0.85f; int ix=(int)x,iy=(int)y; if(ix<0||iy<0||ix>=N||iy>=N)continue; size_t q=(size_t)iy*N+ix; float d=k*0.85f/wp;
      float ad=fabsf(d);
      if(ad>1){ float s=sh*al*expf(-(ad-1)*2.1f)*0.16f; R_[q]*=1-s;G_[q]*=1-s;B_[q]*=1-s; }
      else { float p=sqrtf(1-d*d), e=al*ss(0,0.45f,1-ad)*0.62f; float l=0.30f+0.62f*p+0.20f*p*p*p-0.16f*d; float g=l*(0.22f+1.05f*vv);
        R_[q]+=(c.r*g-R_[q])*e;G_[q]+=(c.g*g-G_[q])*e;B_[q]+=(c.b*g-B_[q])*e; H_[q]+=(z+w*7*p-H_[q])*e; } } } }
int main(int ac,char**av){ N=atoi(av[1]); size_t M=(size_t)N*N; R_=malloc(M*4);G_=malloc(M*4);B_=malloc(M*4);H_=malloc(M*4);
  for(int i=0;i<30;i++){Crypt c; float big=rnd()*rnd(); c.th=(i+1.3f*rnd())*2*M_PI/30; c.r=0.52f+0.05f*rnd()+0.16f*rnd()*rnd(); c.l=0.030f+0.085f*big+0.02f*rnd(); c.a=0.010f+0.060f*big; c.d=0.55f+0.4f*rnd(); cr[nc++]=c;}
  for(int i=0;i<22;i++){Crypt c; c.th=rnd()*2*M_PI; c.r=0.37f+0.03f*rnd(); c.l=0.022f+0.02f*rnd(); c.a=0.006f+0.010f*rnd(); c.d=0.6f; cr[nc++]=c;}
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i+.5f)/N*2*EXT-EXT,y=(j+.5f)/N*2*EXT-EXT,r=sqrtf(x*x+y*y),t=atan2f(y,x);size_t q=(size_t)j*N+i;
    float k=0.5f+0.5f*n2(cosf(t)*60,sinf(t)*60+r*5,41); C3 c=pal(t,r,0.10f+0.15f*k); R_[q]=c.r*0.16f;G_[q]=c.g*0.16f;B_[q]=c.b*0.18f;H_[q]=0.0f;}
  // deep mesh, then body, then pale surface trabeculae
  for(int i=0;i<26000;i++){float r0=RP+0.02f*rnd(); fibre(rnd()*2*M_PI,r0,0.90f+0.09f*rnd(),0.0016f+0.0016f*rnd(),0.10f+0.05f*rnd(),0.18f+0.25f*rnd(),0.05f,0.25f,i,0.8f);}
  for(int i=0;i<24000;i++){int in=rnd()<0.42f; float th=rnd()*2*M_PI,c=colr(th); float r0=in?RP+0.01f*rnd():c-0.03f+0.05f*rnd(), r1=in?c+0.02f+0.06f*rnd():0.86f+0.12f*rnd();
    fibre(th,r0,r1,0.0014f+0.0022f*rnd(),0.22f+0.12f*rnd(),0.34f+0.38f*rnd()*rnd()+0.1f,0.045f,1.0f,i+30000,1);}
  for(int i=0;i<9000;i++){float th=rnd()*2*M_PI,c=colr(th); float r0=rnd()<0.3f?RP+0.01f:c-0.01f+0.03f*rnd(); fibre(th,r0,0.60f+0.36f*rnd(),0.0014f+0.0030f*rnd()*rnd(),0.40f+0.15f*rnd(),0.62f+0.45f*rnd(),0.060f,1.15f,i+70000,1.2f);}
  // collarette: knotted garland
  float px=N/(2*EXT);
  for(int i=0;i<4200;i++){ float th=rnd()*2*M_PI, len=0.02f+0.06f*rnd()*rnd(), off=(0.010f+0.016f*cl(0.5f+0.8f*cn(th,5.f,120),0,1))*gauss()+0.006f, w=(0.0014f+0.0024f*rnd())*px, v=(0.18f+0.62f*rnd())*(0.45f+0.75f*cl(0.5f+0.7f*cn(th,8.f,121),0,1)), sl=0.6f*gauss(); int n=(int)(len*0.45f*px*1.6f);
    for(int s=0;s<n;s++){float u=s/(float)n; float t=th+len*u; float r=colr(t)+off+sl*(u-0.5f)*len+0.004f*n1(t*60+i,9); float al=sinf(M_PI*u); C3 c=pal(t,r-0.03f,v);
      for(int k=-(int)(w*2.2f+1);k<=(int)(w*2.2f+1);k++){float rr=r+k*0.85f/px,d=k*0.85f/w; int ix=(int)((rr*cosf(t)+EXT)*px),iy=(int)((rr*sinf(t)+EXT)*px); if(ix<0||iy<0||ix>=N||iy>=N)continue; size_t q=(size_t)iy*N+ix; float ad=fabsf(d);
        if(ad>1){float e=0.10f*al*expf(-(ad-1)*2);R_[q]*=1-e;G_[q]*=1-e;B_[q]*=1-e;} else {float p=sqrtf(1-d*d),e=al*0.40f*ss(0,.5f,1-ad),g=(0.35f+0.75f*p)*(0.5f+0.7f*v);R_[q]+=(c.r*g-R_[q])*e;G_[q]+=(c.g*g-G_[q])*e;B_[q]+=(c.b*g-B_[q])*e;H_[q]+=(0.62f+0.1f*p-H_[q])*e;}}}}
  // global shaping: furrows, limbus, ruff
  FILE*f=fopen(av[2],"wb"),*g=fopen(av[3],"wb"); unsigned char*o=malloc(N*3); uint16_t*hh=malloc(N*2);
  for(int j=0;j<N;j++){for(int i=0;i<N;i++){float x=(i+.5f)/N*2*EXT-EXT,y=(j+.5f)/N*2*EXT-EXT,r=sqrtf(x*x+y*y),t=atan2f(y,x);size_t q=(size_t)j*N+i;
    float m=1,h=H_[q]; for(int k=0;k<4;k++){float rf=0.66f+0.072f*k+0.012f*cn(t,1.6f,50+k)+0.004f*cn(t,12.f,60+k); float on=ss(-0.05f,0.45f,cn(t,3.4f,70+k)); rf+=0.010f*cn(t,4.5f,75+k); float d=(r-rf)/0.0085f; float e=expf(-d*d)*on; m*=1-0.26f*e; h-=0.12f*e; float d2=(r-rf-0.013f)/0.009f; m*=1+0.10f*expf(-d2*d2)*on;}
    m*=1-0.90f*ss(0.86f,0.985f,r+0.012f*cn(t,7.f,80)+0.006f*cn(t,30.f,81)); m*=0.72f+0.28f*ss(RP,RP+0.05f,r); m*=1.0f+0.10f*expf(-powf((r-colr(t))/0.03f,2));
    float R=R_[q]*m,G=G_[q]*m,B=B_[q]*m; // ruff: beaded brown frill at the pupil edge
    float rr=(r-RP)/0.020f; float bead=0.5f+0.28f*sinf(t*97+5*cn(t,9.f,90))+0.40f*cn(t,38.f,91); float ru=1-ss(0.35f+0.45f*bead,0.9f+0.45f*bead,rr); C3 bc={0.115f,0.045f,0.015f}; float bl=0.30f+0.9f*bead*ss(0,0.7f,rr); R+=(bc.r*bl-R)*ru;G+=(bc.g*bl-G)*ru;B+=(bc.b*bl-B)*ru; h+=(0.45f*bead-h)*ru*0.6f;
    float v[3]={R,G,B}; for(int c=0;c<3;c++){float z=v[c]*1.55f; z=z/(1+0.42f*z); z=powf(cl(z,0,1),1/2.2f);o[i*3+c]=(unsigned char)(z*255+rnd()*0.99f>255?255:z*254+rnd());} hh[i]=(uint16_t)(cl(h*0.8f+0.1f,0,1)*65535);} fwrite(o,1,N*3,f);fwrite(hh,2,N,g);} fclose(f);fclose(g); return 0;}

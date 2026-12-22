// E023 galaxy map: a barred four-arm spiral seen face on, +-18 kpc. R = old stars, G = young arms, B = HII knots; second file = dust.
// gcc -O3 -march=native -ffast-math galaxy.c -o galaxy -lm && ./galaxy 3072 a.raw d.raw
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float h2(int a,int b,int s){unsigned x=(unsigned)a*73856093u^(unsigned)b*19349663u^(unsigned)s*83492791u;x=(x^(x>>13))*1274126177u;x^=x>>16;return (x&0xffffff)/16777216.f;}
static float n2(float x,float y,int s){int i=floorf(x),j=floorf(y);float f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);return ((h2(i,j,s)*(1-f)+h2(i+1,j,s)*f)*(1-g)+(h2(i,j+1,s)*(1-f)+h2(i+1,j+1,s)*f)*g)*2-1;}
static float fbm(float x,float y,int o,int s){float a=.5f,v=0;for(int i=0;i<o;i++){v+=a*n2(x,y,s+i);float X=.8f*x-.6f*y;y=(.6f*x+.8f*y)*2.03f+3.1f;x=X*2.03f+1.7f;a*=.52f;}return v;}
static float ridge(float x,float y,int o,int s){float a=.5f,v=0,p=1;for(int i=0;i<o;i++){float r=1-fabsf(n2(x,y,s+i))*1.6f;r=r<0?0:r;r*=r;v+=a*r*p;p=r;float X=.8f*x-.6f*y;y=(.6f*x+.8f*y)*2.1f+3.1f;x=X*2.1f+1.7f;a*=.55f;}return v;}
static float knots(float x,float y,float f,int s,float dens){x*=f;y*=f;int i=floorf(x),j=floorf(y);float v=0;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){if(h2(i+a,j+b,s)>dens)continue;float px=i+a+h2(i+a,j+b,s+1),py=j+b+h2(i+a,j+b,s+2),q=.10f+.22f*h2(i+a,j+b,s+3)*h2(i+a,j+b,s+4);float d=((x-px)*(x-px)+(y-py)*(y-py))/(q*q);v+=(.4f+.6f*h2(i+a,j+b,s+5))*expf(-d);}return v;}
static float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);} static float cl(float x){return x<0?0:x>1?1:x;}
int main(int c,char**v){int N=atoi(v[1]);unsigned char*A=malloc((size_t)N*N*3),*D=malloc((size_t)N*N);const float P=12.8f*M_PI/180,k=1/tanf(P);
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=((i+.5f)/N*2-1)*18,y=((j+.5f)/N*2-1)*18;
  float wx=x+1.1f*fbm(x*.22f,y*.22f,4,1)+.28f*fbm(x*1.1f,y*1.1f,4,7),wy=y+1.1f*fbm(x*.22f+9,y*.22f+5,4,2)+.28f*fbm(x*1.1f+4,y*1.1f,4,8);
  float r=sqrtf(wx*wx+wy*wy)+1e-4f,t=atan2f(wy,wx),r0=sqrtf(x*x+y*y);
  float ph=t+k*logf(r/3.6f); // arms at ph = 0, pi (strong), pi/2, 3pi/2 (weak)
  float arm=0,lane=0;for(int a=0;a<4;a++){float d=ph-a*M_PI/2;d-=2*M_PI*roundf(d/(2*M_PI));float dk=d*r*sinf(P);float w=(.42f+.045f*r)*(a%2?.8f:1.f),g=a%2?.55f:1.f;arm+=g*expf(-dk*dk/(2*w*w));float dl=dk+w*.95f;lane+=g*expf(-dl*dl/(2*.16f*.16f+.0016f*r*r));}
  float in=ss(2.6f,4.4f,r),out=1-ss(13.f,17.f,r);
  // spiral coordinates for sheared filaments (feathers)
  float u=logf(r)*k*1.15f+t,s1=ridge(u*2.6f+cosf(t)*.7f,(logf(r)*7.f-t*1.25f)+sinf(t)*.7f+x*.12f,6,20),s2=ridge(x*.55f+fbm(x,y,3,40),y*.55f+fbm(x+3,y,3,41),6,30);
  float cl1=fbm(x*1.3f,y*1.3f,6,50),cl2=fbm(x*3.7f,y*3.7f,5,60);
  float ba=27*M_PI/180,bx=x*cosf(ba)+y*sinf(ba),by=-x*sinf(ba)+y*cosf(ba);float br=sqrtf(bx*bx/(3.1f*3.1f)+by*by/(1.05f*1.05f));
  float old=1.15f*expf(-r0*r0/(2*.75f*.75f))+.62f*expf(-powf(br,2.6f))+.52f*expf(-r0/3.3f)*(.50f+.75f*arm);old*=1+.15f*cl1;
  float yo=arm*in*out*expf(-r/7.0f)*(.35f+1.25f*powf(cl(.5f+1.0f*cl1),1.8f)+.8f*powf(cl(.45f+1.1f*cl2),3))*1.15f+.045f*in*out*expf(-r/6.f)*(.6f+cl1);
  float kx=x+.12f*fbm(x*4,y*4,3,90),ky=y+.12f*fbm(x*4+7,y*4,3,91);float h=powf(cl(arm),1.6f)*in*out*(knots(kx,ky,1.5f,70,.34f)+.8f*knots(kx,ky,3.6f,80,.30f))*(.7f+.6f*cl2)*expf(-r/14.f)*1.2f;h=h<0?0:h;
  float du=(lane*.95f*(.55f+.9f*s1)+.55f*s1*arm+.42f*s2*(.30f+arm)+.30f*cl(.5f+fbm(x*.9f+3,y*.9f,5,95)*1.4f)*(1-.6f*cl(arm)))*in*(1-ss(12.f,16.5f,r))*1.15f;du+=.38f*expf(-powf((fabsf(by+.18f*fbm(x*1.6f,y*1.6f,4,99))-.34f-.10f*fabsf(bx))/.22f,2))*ss(.5f,1.f,fabsf(bx))*(1-ss(2.9f,3.7f,fabsf(bx)))*(.5f+s2);du*=ss(.25f,1.2f,r0);
  size_t q=(size_t)j*N+i;A[q*3]=255*cl(sqrtf(cl(old*.62f)));A[q*3+1]=255*cl(sqrtf(cl(yo*.95f)));A[q*3+2]=255*cl(h);D[q]=255*cl(du*.62f);}
 FILE*f=fopen(v[2],"wb");fwrite(A,3,(size_t)N*N,f);fclose(f);f=fopen(v[3],"wb");fwrite(D,1,(size_t)N*N,f);fclose(f);return 0;}

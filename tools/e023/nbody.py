"""E023 cosmic web: our own particle-mesh N-body run (flat LCDM, Zel'dovich start at z = 24, 256^3 particles, 384^3 force mesh, box 300 Mpc/h).
Writes public/ep/e023/web.bin: n x (u16 x, u16 y, u16 z, u16 density) of a biased subsample. Run: python3 tools/e023/nbody.py <out.bin> [np] [ng]"""
import ctypes, os, subprocess, sys, tempfile, time
import numpy as np, scipy.fft as sf
out = sys.argv[1]; NP = int(sys.argv[2]) if len(sys.argv) > 2 else 256; NG = int(sys.argv[3]) if len(sys.argv) > 3 else 384
L = 300.0; OM = 0.31; OL = 0.69; ns = 0.965; h = 0.68; s8 = 0.82
C = r'''
#include <math.h>
#include <string.h>
void cic(const float*p,long n,float*g,int N){memset(g,0,sizeof(float)*(size_t)N*N*N);for(long i=0;i<n;i++){float x=p[3*i],y=p[3*i+1],z=p[3*i+2];int a=(int)x,b=(int)y,c=(int)z;float f=x-a,e=y-b,d=z-c;a%=N;b%=N;c%=N;int a1=(a+1)%N,b1=(b+1)%N,c1=(c+1)%N;
 #define G(i,j,k) g[((size_t)(i)*N+(j))*N+(k)]
 G(a,b,c)+=(1-f)*(1-e)*(1-d);G(a1,b,c)+=f*(1-e)*(1-d);G(a,b1,c)+=(1-f)*e*(1-d);G(a,b,c1)+=(1-f)*(1-e)*d;G(a1,b1,c)+=f*e*(1-d);G(a1,b,c1)+=f*(1-e)*d;G(a,b1,c1)+=(1-f)*e*d;G(a1,b1,c1)+=f*e*d;}}
void rd(const float*p,long n,const float*g,int N,float*o,int st,float k){for(long i=0;i<n;i++){float x=p[3*i],y=p[3*i+1],z=p[3*i+2];int a=(int)x,b=(int)y,c=(int)z;float f=x-a,e=y-b,d=z-c;a%=N;b%=N;c%=N;int a1=(a+1)%N,b1=(b+1)%N,c1=(c+1)%N;
 o[st*i]+=k*(G(a,b,c)*(1-f)*(1-e)*(1-d)+G(a1,b,c)*f*(1-e)*(1-d)+G(a,b1,c)*(1-f)*e*(1-d)+G(a,b,c1)*(1-f)*(1-e)*d+G(a1,b1,c)*f*e*(1-d)+G(a1,b,c1)*f*(1-e)*d+G(a,b1,c1)*(1-f)*e*d+G(a1,b1,c1)*f*e*d);}}
void drift(float*p,const float*v,long n,float k,float N){for(long i=0;i<3*n;i++){float x=p[i]+k*v[i];if(x<0)x+=N;if(x>=N)x-=N;if(x>=N)x=0;p[i]=x;}}
'''
d = tempfile.mkdtemp(); open(d + '/a.c', 'w').write(C); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', d + '/a.c', '-o', d + '/a.so', '-lm'])
lib = ctypes.CDLL(d + '/a.so'); fp = np.ctypeslib.ndpointer(np.float32, flags='C')
lib.cic.argtypes = [fp, ctypes.c_long, fp, ctypes.c_int]; lib.rd.argtypes = [fp, ctypes.c_long, fp, ctypes.c_int, ctypes.c_void_p, ctypes.c_int, ctypes.c_float]; lib.drift.argtypes = [fp, fp, ctypes.c_long, ctypes.c_float, ctypes.c_float]
W = os.cpu_count(); E = lambda a: np.sqrt(OM / a**3 + OL)
def growth(a):
    x = np.linspace(1e-4, a, 4000); return E(a) * np.trapezoid(1 / (x * E(x))**3, x)
D0 = growth(1.0); D = lambda a: growth(a) / D0
def Tk(k):  # BBKS
    q = k / (OM * h * np.exp(-0.049 * (1 + np.sqrt(2 * h) / OM))); return np.log(1 + 2.34 * q) / (2.34 * q) * (1 + 3.89 * q + (16.1 * q)**2 + (5.46 * q)**3 + (6.71 * q)**4)**-0.25
kk = np.logspace(-4, 2, 6000); P = kk**ns * Tk(kk)**2; x = kk * 8; w = 3 * (np.sin(x) - x * np.cos(x)) / x**3
A = s8**2 / np.trapezoid(P * w * w * kk**2 / (2 * np.pi**2), kk)
rng = np.random.default_rng(6703)
f1 = 2 * np.pi / L * np.fft.fftfreq(NP, 1 / NP).astype(np.float32); f1r = 2 * np.pi / L * np.arange(NP // 2 + 1, dtype=np.float32)
noise = sf.rfftn(rng.standard_normal((NP,) * 3, dtype=np.float32), workers=W)
k2 = f1[:, None, None]**2 + f1[None, :, None]**2 + f1r[None, None, :]**2; k2[0, 0, 0] = 1; kabs = np.sqrt(k2)
amp = np.sqrt(A * kabs**ns * np.interp(kabs, kk, Tk(kk)).astype(np.float32)**2 * (NP / L)**3).astype(np.float32); dk = noise * amp; dk[0, 0, 0] = 0; del noise, amp, kabs
a0 = 1 / 25; Da = D(a0); fl = (OM / a0**3 / E(a0)**2)**0.55; g = NG / NP
pos = np.empty((NP, NP, NP, 3), np.float32); vel = np.empty_like(pos); idx = np.arange(NP, dtype=np.float32)
for i, kv in enumerate((f1[:, None, None], f1[None, :, None], f1r[None, None, :])):
    psi = sf.irfftn(1j * dk * kv / k2, s=(NP,) * 3, workers=W).astype(np.float32); sh = [1, 1, 1]; sh[i] = NP
    pos[..., i] = (idx.reshape(sh) * g + 0.25 + Da * psi * NG / L) % NG
    vel[..., i] = a0**2 * E(a0) * fl * Da * psi * NG / L     # p = a^2 dx/dt (H0 = 1, grid units)
del dk, k2, psi; n = NP**3; pos = np.ascontiguousarray(pos.reshape(-1, 3)); vel = np.ascontiguousarray(vel.reshape(-1, 3)); pos[pos >= NG] = 0
c1 = 2 * np.sin(np.pi * np.fft.fftfreq(NG)).astype(np.float32); c1r = 2 * np.sin(np.pi * np.arange(NG // 2 + 1) / NG).astype(np.float32)
G2 = c1[:, None, None]**2 + c1[None, :, None]**2 + c1r[None, None, :]**2; G2[0, 0, 0] = 1; rho = np.empty((NG,) * 3, np.float32)
steps = 34; aa = np.exp(np.linspace(np.log(a0), 0, steps + 1)) ; t0 = time.time()
def kick(a, da):
    lib.cic(pos, n, rho, NG); dl = rho * (NG**3 / n) - 1
    ph = sf.irfftn(-sf.rfftn(dl, workers=W) / G2 * (1.5 * OM / a), s=(NG,) * 3, workers=W).astype(np.float32); del dl
    for i in range(3):
        f = (np.roll(ph, 1, i) - np.roll(ph, -1, i)) * 0.5
        lib.rd(pos, n, np.ascontiguousarray(f), NG, vel.ctypes.data + 4 * i, 3, da / (a * E(a)))
for s in range(steps):
    a, b = aa[s], aa[s + 1]; m = np.sqrt(a * b)
    lib.drift(pos, vel, n, (m - a) / (((a + m) / 2)**3 * E((a + m) / 2)), NG); kick(m, b - a); lib.drift(pos, vel, n, (b - m) / (((b + m) / 2)**3 * E((b + m) / 2)), NG)
    print(s, round(b, 3), round(time.time() - t0), flush=True)
lib.cic(pos, n, rho, NG); r = sf.irfftn(sf.rfftn(rho, workers=W) * np.exp(-0.5 * G2 * 0.8**2), s=(NG,) * 3, workers=W).astype(np.float32)
den = np.zeros(n, np.float32); lib.rd(pos, n, np.ascontiguousarray(r), NG, den.ctypes.data, 1, NG**3 / n)
print('density pct', np.percentile(den, [1, 10, 50, 90, 99, 99.9]))
if os.environ.get('STATE'): np.savez(os.environ['STATE'], pos=pos, den=den)   # keep the full state to resample without rerunning
want = 2_000_000; p = np.clip(den, 0.25, 400)**-0.30; p *= want / p.sum(); keep = rng.random(n) < p     # thin the clusters, keep walls and filaments
o = np.empty((keep.sum(), 4), np.uint16); o[:, :3] = (pos[keep] / NG * 65535).astype(np.uint16); o[:, 3] = np.clip(np.log1p(np.maximum(den[keep], 0)) / np.log(400) * 65535, 0, 65535).astype(np.uint16)
o.tofile(out); print('saved', len(o))
sl = rho[:, :, :24].sum(2); import cv2; cv2.imwrite(out + '.jpg', np.clip(255 * (np.log1p(sl) / np.log1p(sl).max())**1.5, 0, 255).astype(np.uint8))

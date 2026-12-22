"""E023 asset prep: turns the downloaded source maps (see episodes/e023-*.md for the list and licences) into the textures used by the film.
Usage: python3 tools/e023/prep.py <downloads dir> <bake dir> public/ep/e023"""
import sys, csv, subprocess, tempfile, numpy as np, cv2, ctypes
D, K, O = sys.argv[1:4]
J = lambda n, a, q: cv2.imwrite(f'{O}/{n}', a, [cv2.IMWRITE_JPEG_QUALITY, q])
A = cv2.INTER_AREA
# iris
a = np.fromfile(f'{K}/rgb.raw', np.uint8); n = int((a.size / 3)**0.5); J('iris.jpg', a.reshape(n, n, 3)[..., ::-1], 90)
h = np.fromfile(f'{K}/h.raw', np.uint16).reshape(n, n); h = cv2.GaussianBlur(cv2.resize(h.astype(np.float32), (4096, 4096), interpolation=A), (0, 0), 1.0) / 65535
gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=1 / 8) * 26; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=1 / 8) * 26
J('iris_n.jpg', np.clip(np.dstack([h, gy * .5 + .5, gx * .5 + .5]) * 255, 0, 255).astype(np.uint8), 90)   # R = dh/dx, G = dh/dy, B = height
# earth
J('earth_day.jpg', cv2.imread(f'{D}/tex/earth_day_8k.jpg'), 86); J('earth_night.jpg', cv2.imread(f'{D}/tex/earth_night_8k.jpg'), 86)
J('earth_clouds.jpg', cv2.imread(f'{D}/tex/earth_clouds_8k.jpg', 0), 78)
# moon: albedo + normals + baked cast shadows for a fixed sun
J('moon.jpg', cv2.resize(cv2.imread(f'{D}/tex/moon_8k.jpg', 0), (6144, 3072), interpolation=A), 88)
z = cv2.imread(f'{D}/tex/ldem16.tif', cv2.IMREAD_UNCHANGED).astype(np.float32); print('ldem', z.shape, z.min(), z.max(), z.mean())
H, W = z.shape; z = (z - 20000) * 0.5 if z.min() >= 0 else z * 0.5      # LDEM uint: half-metres + 20000
print('height m', z.min(), z.max()); R = 1737400.0
lat = (np.pi / 2 - (np.arange(H) + .5) / H * np.pi).astype(np.float32)[:, None]; px = np.pi * R / H
dn = (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / (2 * px); de = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * px * np.maximum(np.cos(lat), .05))
J('moon_n.jpg', np.clip(np.dstack([(z + 9200) / 20000 * 255, 127.5 - dn * 200, 127.5 + de * 200]), 0, 255).astype(np.uint8), 93)  # R = slope east, G = slope north, B = height
SL, SB = np.radians(float(sys.argv[4]) if len(sys.argv) > 4 else 72.0), np.radians(-1.5)          # sub-solar longitude / latitude
c = r'''#include <math.h>
void sh(const float*z,int W,int H,float sl,float sb,float*o){const float R=1737400.f;for(int j=0;j<H;j++){float la=M_PI/2-(j+.5f)/H*M_PI;for(int i=0;i<W;i++){float lo=(i+.5f)/W*2*M_PI-M_PI;
 float n[3]={cosf(la)*cosf(lo),cosf(la)*sinf(lo),sinf(la)},s[3]={cosf(sb)*cosf(sl),cosf(sb)*sinf(sl),sinf(sb)};float mu=n[0]*s[0]+n[1]*s[1]+n[2]*s[2];if(mu>0.55f){o[j*W+i]=1;continue;}if(mu<-0.12f){o[j*W+i]=0;continue;}
 float r=R+z[j*W+i]+30,p[3]={n[0]*r,n[1]*r,n[2]*r},m=1;float d=1500;for(int k=0;k<110;k++){float q[3]={p[0]+s[0]*d,p[1]+s[1]*d,p[2]+s[2]*d};float l=sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);if(l>R+11000)break;float a=asinf(q[2]/l),b=atan2f(q[1],q[0]);
  float fx=(b+M_PI)/(2*M_PI)*W-.5f,fy=(M_PI/2-a)/M_PI*H-.5f;int x=(int)floorf(fx),y=(int)fy;fx-=x;fy-=y;x=(x+W)%W;int x1=(x+1)%W,y1=y+1<H?y+1:y;float g=(z[y*W+x]*(1-fx)+z[y*W+x1]*fx)*(1-fy)+(z[y1*W+x]*(1-fx)+z[y1*W+x1]*fx)*fy;
  float e=(l-R-g)/(d*0.010f)+0.5f;if(e<m)m=e;if(m<=0){m=0;break;}d*=1.055f;if(d-d/1.055f<900)d+=900-(d-d/1.055f);}o[j*W+i]=m;}}}'''
t = tempfile.mkdtemp(); open(t + '/s.c', 'w').write(c); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', t + '/s.c', '-o', t + '/s.so', '-lm'])
o = np.zeros_like(z); z2 = np.ascontiguousarray(z); P = ctypes.c_void_p; lib = ctypes.CDLL(t + '/s.so')
lib.sh(z2.ctypes.data_as(P), W, H, ctypes.c_float(SL), ctypes.c_float(SB), o.ctypes.data_as(P)); J('moon_sh.jpg', (o * 255).astype(np.uint8), 90)
# saturn
J('saturn.jpg', cv2.resize(cv2.imread(f'{D}/tex/saturn_8k.jpg'), (2048, 1024), interpolation=A), 92)
r = cv2.imread(f'{D}/tex/ring_8k.png', cv2.IMREAD_UNCHANGED).astype(np.float32).mean(0, keepdims=True); cv2.imwrite(f'{O}/ring.png', cv2.resize(r, (4096, 1), interpolation=A).astype(np.uint8))
# sky: diffuse Milky Way (stars removed), galactic coordinates; the stars themselves come from the HYG catalogue
s = cv2.imread(f'{D}/tex/milky_8k.jpg'); s = cv2.resize(s, (4096, 2048), interpolation=A); s = cv2.medianBlur(s, 31); J('sky.jpg', cv2.GaussianBlur(cv2.resize(s, (2048, 1024), interpolation=A), (0, 0), 1.5), 92)
M = np.array([[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]])
rows = [];
for q in csv.DictReader(open(f'{D}/hyg.csv')):
    if q['proper'] == 'Sol' or float(q['dist']) >= 99999: continue
    rows.append((float(q['x']), float(q['y']), float(q['z']), float(q['absmag']), float(q['ci'] or 0.6)))
v = np.array(rows); v[:, :3] = v[:, :3] @ M.T; v.astype('<f4').tofile(f'{O}/stars.bin'); print('stars', len(v))

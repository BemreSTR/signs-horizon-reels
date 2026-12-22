// E023: renders the Three.js world to a video plate (no text), frame by frame, in headless Chrome.
//   node tools/e023/plate.mjs stills <outDir> <t...> [--scale=0.5]      node tools/e023/plate.mjs film [from=0] [to=1200] [--segment=120]
// Output: out/e023/plate.mp4 (joined from out/e023/seg/*.mp4; finished segments are reused, delete the folder after changing the world).
import puppeteer from 'puppeteer-core';
import {build} from 'esbuild';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {globSync} from 'node:fs'; import {spawn, execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), FPS = 30;
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), pos = args.filter((a) => !a.startsWith('--')), mode = pos[0];
const js = (await build({entryPoints: [path.join(HERE, 'world/main.js')], bundle: true, format: 'esm', write: false, nodePaths: [path.join(ROOT, 'node_modules')]})).outputFiles[0].contents;
const MIME = {'.jpg': 'image/jpeg', '.png': 'image/png', '.bin': 'application/octet-stream', '.html': 'text/html'};
const srv = http.createServer((q, s) => { const u = new URL(q.url, 'http://x').pathname; if (u === '/bundle.js') { s.writeHead(200, {'content-type': 'text/javascript'}); return s.end(js); } const f = u.startsWith('/assets/') ? path.join(ROOT, 'public/ep/e023', path.basename(u)) : path.join(HERE, 'world/index.html'); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, {'content-type': MIME[path.extname(f)] || 'text/plain'}); fs.createReadStream(f).pipe(s); });
await new Promise((r) => srv.listen(0, r)); const port = srv.address().port;
const exe = process.env.CHROME || ['/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell', `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`].flatMap((g) => globSync(g))[0];
if (!exe) throw new Error('Chrome not found: export CHROME=/path/to/chrome');
const browser = await puppeteer.launch({executablePath: exe, args: ['--no-sandbox', '--use-gl=angle', `--use-angle=${process.env.ANGLE || 'swiftshader'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 900000});
const page = await browser.newPage(); page.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver Message/.test(t)) console.log('[page]', t); }); page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(`http://localhost:${port}/?scale=${opt.scale || 1}`); await page.waitForFunction('window.ready||window.failed', {timeout: 600000}); if (await page.evaluate('window.failed')) process.exit(1);
const grab = async (t, n) => Buffer.from(await page.evaluate((t, n) => { window.renderAt(t, n); if (window.failed) throw new Error(window.failed); return document.getElementById('c').toDataURL('image/jpeg', .96).slice(23); }, t, n), 'base64');
if (mode === 'stills') { fs.mkdirSync(pos[1], {recursive: true}); for (const a of pos.slice(2)) { const c = Date.now(); fs.writeFileSync(path.join(pos[1], `t${a.replace('.', '_')}.jpg`), await grab(parseFloat(a), opt.sub ? +opt.sub : undefined)); console.log(a, Date.now() - c, 'ms'); } }
else { const from = +(pos[1] || 0), to = +(pos[2] || 1200), S = +(opt.segment || 120), dir = path.join(ROOT, opt.dir || 'out/e023/seg'); fs.mkdirSync(dir, {recursive: true}); const c0 = Date.now(); let done = 0;
  for (let a = Math.floor(from / S) * S; a < to; a += S) { const b = Math.min(a + S, 1200), out = path.join(dir, `${String(a).padStart(5, '0')}.mp4`), tmp = out.replace('.mp4', '.tmp.mp4'); if (fs.existsSync(out)) continue;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-crf', '11', '-preset', 'veryfast', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmp], {stdio: ['pipe', 'inherit', 'inherit']}); const end = new Promise((r) => ff.on('exit', r));
    for (let f = a; f < b; f++) { const j = await grab(f / FPS, opt.sub ? +opt.sub : undefined); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); done++; if (f % 20 === 0) console.log(`frame ${f}  ${((Date.now() - c0) / done / 1000).toFixed(2)} s/frame`); }
    ff.stdin.end(); if (await end) throw new Error('ffmpeg failed'); fs.renameSync(tmp, out); console.log('segment', a, 'done'); }
  const segs = fs.readdirSync(dir).filter((f) => /^\d+\.mp4$/.test(f)).sort(); if (segs.length === Math.ceil(1200 / S)) { fs.writeFileSync(path.join(dir, 'list.txt'), segs.map((f) => `file '${f}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', path.join(dir, '../plate.mp4')]); console.log('PLATE DONE'); } }
await browser.close(); srv.close();

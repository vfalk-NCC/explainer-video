// Deterministic frame-by-frame render -> MP4 (H.264 + AAC), ready for Reels / Shorts / TikTok / YouTube.
//
//   node tools/render.mjs <slug> [--aspect 9x16|16x9|1x1|all] [--fps 30] [--crf 17] [--from 0 --to 10]
//   node tools/render.mjs <slug> --height 720           (short side in pixels, default 1080; same layout, about twice as fast)
//   node tools/render.mjs <slug> --stills 3,12.5,40      (PNG snapshots for review, no video)
//   node tools/render.mjs <slug> --check                  (only the z-fighting + collision checks; they also run before every render)
//   node tools/render.mjs <slug> --workers 3              (parallel browser pages, then lossless concat)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const argv = process.argv.slice(2);
const slug = argv[0];
if (!slug) { console.error('usage: node tools/render.mjs <slug> [--aspect 9x16|16x9|1x1|all] [--fps 30] [--stills t1,t2]'); process.exit(1); }
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i > -1 ? argv[i + 1] : d; };
const fps = +opt('fps', 30);
const crf = opt('crf', '17');
const aspects = opt('aspect', '9x16') === 'all' ? ['9x16', '16x9'] : opt('aspect', '9x16').split(',');
const stills = opt('stills');
const scale = +opt('height', 1080) / 1080;
const workers = +opt('workers', Math.max(1, Math.min(4, os.cpus().length)));
const outDir = path.join(ROOT, 'out', slug);
fs.mkdirSync(outDir, { recursive: true });

const { server, port } = await startServer(0);
const launch = () => chromium.launch({ // software WebGL uses one core per browser: every worker needs its own browser
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-web-security'],
});
const browser = await launch();

async function openPage(aspect, extra = '', from = browser) {
  const page = await from.newPage({ viewport: { width: 100, height: 100 }, deviceScaleFactor: scale });
  page.on('console', m => { if (!m.text().includes('GL Driver') && (m.type() === 'error' || m.type() === 'warning')) console.log('  [page]', m.text()); });
  const failed = new Promise((_, rej) => page.on('pageerror', e => { console.log('  [page error]', e.message); rej(new Error('scene failed to load: ' + e.message)); })); failed.catch(() => {});
  await page.goto(`http://127.0.0.1:${port}/engine/player.html?v=${slug}&render=1&aspect=${aspect}&scale=${scale}${extra}`);
  await Promise.race([page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }), failed]); // a scene error stops at once
  const [w, h] = await page.evaluate(() => window.__size);
  await page.setViewportSize({ width: w, height: h });
  const duration = await page.evaluate(() => window.__duration);
  return { page, w, h, duration };
}

async function grab(page, t) {
  await page.evaluate(t => window.__seek(t), t);
  return page.screenshot({ type: 'png', clip: undefined, animations: 'disabled', caret: 'hide' });
}

async function renderSegment(aspect, f0, f1, file) {
  const own = await launch(), { page } = await openPage(aspect, '', own);
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => p.on('exit', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  for (let f = f0; f < f1; f++) {
    const buf = await grab(page, f / fps);
    if (!p.stdin.write(buf)) await new Promise(r => p.stdin.once('drain', r));
    progress.done++;
  }
  p.stdin.end();
  await done;
  await own.close();
}

const progress = { done: 0, total: 0, t0: Date.now() };
const ticker = setInterval(() => {
  if (!progress.total) return;
  const el = (Date.now() - progress.t0) / 1000, rate = progress.done / el;
  process.stdout.write(`\r  frames ${progress.done}/${progress.total}  ${rate.toFixed(1)} fps  eta ${((progress.total - progress.done) / Math.max(rate, 0.01) / 60).toFixed(1)} min   `);
}, 2000);

try {
  { // z-fighting check: coplanar faces that would flicker in the video
    const { page } = await openPage(aspects[0], '&zcheck=1');
    const z = await page.evaluate(() => window.__zfight || []), mo = await page.evaluate(() => window.__motion || []);
    await page.close();
    console.log(z.length ? `  !! ${z.length} z-fighting risk(s) - fix before rendering:\n` + z.map(l => '     ' + l).join('\n') : '  z-check: no coplanar faces');
    console.log(mo.length ? `  !! ${mo.length} collision(s) - fix before rendering:\n` + mo.map(l => '     ' + l).join('\n') : '  motion-check: no collisions');
    if (argv.includes('--zcheck') || argv.includes('--check')) { clearInterval(ticker); await browser.close(); server.close(); process.exit(z.length || mo.length ? 2 : 0); }
  }
  if (stills) {
    for (const aspect of aspects) {
      const { page } = await openPage(aspect);
      for (const t of stills.split(',').map(Number)) {
        const file = path.join(outDir, `still_${aspect}_${+t.toFixed(3)}.png`);
        fs.writeFileSync(file, await grab(page, t));
        console.log('  ' + file);
      }
      await page.close();
    }
  } else {
    for (const aspect of aspects) {
      const probe = await openPage(aspect);
      const duration = probe.duration; await probe.page.close();
      const tFrom = +opt('from', 0), tTo = Math.min(+opt('to', duration), duration);
      const F0 = Math.round(tFrom * fps), F1 = Math.round(tTo * fps);
      progress.done = 0; progress.total = F1 - F0; progress.t0 = Date.now();
      console.log(`\n${slug} ${aspect}: ${(tTo - tFrom).toFixed(1)}s @ ${fps}fps = ${F1 - F0} frames, ${workers} workers`);

      const tmp = fs.mkdtempSync(path.join(outDir, 'seg-'));
      const per = Math.ceil((F1 - F0) / workers);
      const segs = [];
      for (let i = 0; i < workers; i++) {
        const a = F0 + i * per, b = Math.min(F1, a + per);
        if (a < b) segs.push({ a, b, file: path.join(tmp, `seg${i}.mp4`) });
      }
      await Promise.all(segs.map(s => renderSegment(aspect, s.a, s.b, s.file)));
      fs.writeFileSync(path.join(tmp, 'list.txt'), segs.map(s => `file '${s.file}'`).join('\n'));

      const audio = path.join(outDir, 'narration.wav');
      const music = fs.existsSync(path.join(ROOT, 'videos', slug, 'music.mp3')) ? path.join(ROOT, 'videos', slug, 'music.mp3') : null;
      const out = path.join(outDir, `${slug}_${aspect}.mp4`);
      const args = ['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt')];
      if (fs.existsSync(audio)) {
        args.push('-ss', String(tFrom), '-t', String(tTo - tFrom), '-i', audio);
        const bed = path.join(outDir, 'soundbed.wav'); // optional: generated music/SFX bed, mixed at unity
        if (fs.existsSync(bed)) {
          args.push('-ss', String(tFrom), '-t', String(tTo - tFrom), '-i', bed, '-filter_complex',
            '[1:a][2:a]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]', '-map', '0:v', '-map', '[a]');
        } else if (music) {
          args.push('-stream_loop', '-1', '-i', music, '-filter_complex',
            `[2:a]volume=0.12,afade=t=out:st=${Math.max(0, tTo - tFrom - 2)}:d=2[m];[1:a][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
            '-map', '0:v', '-map', '[a]');
        } else {
          args.push('-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]', '-map', '0:v', '-map', '[a]');
        }
        args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
      }
      args.push('-c:v', 'copy', '-movflags', '+faststart', '-shortest', out);
      await new Promise((res, rej) => {
        const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
        p.on('exit', c => (c === 0 ? res() : rej(new Error('ffmpeg mux ' + c))));
      });
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(`\n  -> ${out}  (${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${((Date.now() - progress.t0) / 60000).toFixed(1)} min)`);
    }
  }
} finally {
  clearInterval(ticker);
  await browser.close();
  server.close();
}

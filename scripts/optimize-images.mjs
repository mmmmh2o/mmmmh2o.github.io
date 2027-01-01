import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

const jobs = [
  {
    src: 'assets/images/avatar.png',
    outDir: 'assets/images',
    base: 'avatar',
    ratio: 1,
    widths: [48, 96, 144, 192],
    formats: ['avif', 'webp'],
    copyTo: ['blog/static'],
  },
  {
    src: 'assets/images/projects/bead-gallery.jpg',
    outDir: 'assets/images/projects',
    base: 'bead-gallery',
    ratio: 1.6,
    widths: [480, 800, 1280],
    jpgWidths: [480, 800],
    formats: ['avif', 'webp', 'jpg'],
  },
  {
    src: 'assets/images/projects/fakerclaw-clone.jpg',
    outDir: 'assets/images/projects',
    base: 'fakerclaw-clone',
    ratio: 1.6,
    widths: [480, 800, 1280],
    jpgWidths: [480, 800],
    formats: ['avif', 'webp', 'jpg'],
  },
  {
    src: 'assets/images/og-cover.png',
    outDir: 'assets/images',
    base: 'og-cover',
    ratio: 1200 / 630,
    widths: [1200],
    formats: ['jpg'],
    copyTo: [],
  },
];

function encode(src, out, width, height, format) {
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vf', `scale=${width}:${height}:flags=lanczos,setsar=1`];
  if (format === 'avif') args.push('-c:v', 'libsvtav1', '-crf', '32', '-preset', '6', '-still-picture', '1');
  else if (format === 'webp') args.push('-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', '-preset', 'picture');
  else if (format === 'jpg') args.push('-c:v', 'mjpeg', '-q:v', '3');
  else throw new Error(`Unsupported format: ${format}`);
  args.push(out);
  const res = spawnSync(ffmpeg, args, { stdio: 'ignore' });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`ffmpeg failed (${res.status}) for ${out}`);
}

let generated = 0;
for (const job of jobs) {
  const src = resolve(root, job.src);
  if (!existsSync(src)) throw new Error(`Missing source image: ${job.src}`);
  const outDir = resolve(root, job.outDir);
  mkdirSync(outDir, { recursive: true });
  for (const format of job.formats) {
    const widths = format === 'jpg' && job.jpgWidths ? job.jpgWidths : job.widths;
    for (const width of widths) {
      const height = Math.round(width / job.ratio);
      const name = format === 'jpg' && job.formats.length === 1 && job.base === 'og-cover'
        ? `${job.base}.jpg`
        : `${job.base}-${width}.${format}`;
      const out = resolve(outDir, name);
      encode(src, out, width, height, format);
      generated++;
      for (const copyDir of job.copyTo || []) {
        const destDir = resolve(root, copyDir);
        mkdirSync(destDir, { recursive: true });
        copyFileSync(out, resolve(destDir, name));
      }
    }
  }
}
function runFfmpeg(args) {
  const res = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: 'ignore' });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error('ffmpeg failed (' + res.status + ') for ' + args[args.length - 1]);
}

const avatarSource = resolve(root, 'assets/images/avatar.png');
const pwaOutputs = [
  ['assets/images/pwa-192.png', ['-i', avatarSource, '-vf', 'scale=192:192:flags=neighbor', '-frames:v', '1', '-c:v', 'png']],
  ['assets/images/pwa-512.png', ['-i', avatarSource, '-vf', 'scale=512:512:flags=neighbor', '-frames:v', '1', '-c:v', 'png']],
  ['assets/images/pwa-maskable-512.png', ['-f', 'lavfi', '-i', 'color=c=0x121212:s=512x512', '-i', avatarSource, '-filter_complex', '[1:v]scale=384:384:flags=neighbor[a];[0:v][a]overlay=(W-w)/2:(H-h)/2', '-frames:v', '1', '-c:v', 'png']],
];
for (const [rel, args] of pwaOutputs) {
  const out = resolve(root, rel);
  runFfmpeg([...args, out]);
  generated++;
}

const changed = [...jobs.flatMap((job) => {
  const outDir = resolve(root, job.outDir);
  return job.formats.flatMap((format) => {
    const widths = format === 'jpg' && job.jpgWidths ? job.jpgWidths : job.widths;
    return widths.map((width) => {
      const name = format === 'jpg' && job.formats.length === 1 && job.base === 'og-cover' ? `${job.base}.jpg` : `${job.base}-${width}.${format}`;
      const p = resolve(outDir, name);
      return `${job.outDir}/${name} ${(statSync(p).size / 1024).toFixed(1)}K`;
    });
  });
}), ...pwaOutputs.map(([rel]) => `${rel} ${(statSync(resolve(root, rel)).size / 1024).toFixed(1)}K`)];
console.log(`Generated ${generated} optimized image variants`);
for (const line of changed) console.log(line);

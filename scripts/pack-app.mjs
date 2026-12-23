/* dist-app: only what the phone app uses, found by following links from its pages. */
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), from = path.join(root, 'dist'), to = path.join(root, 'dist-app');
const seen = new Set(), queue = ['learn.html', 'problem-map.html', 'play.html', 'privacy.html', 'version.json', 'vz/music.mp3', 'vz/face.png'];
fs.rmSync(to, { recursive: true, force: true });
while (queue.length) {
  const f = queue.pop(); if (seen.has(f)) continue; const src = path.join(from, f); if (!src.startsWith(from) || !fs.existsSync(src) || !fs.statSync(src).isFile()) continue;
  seen.add(f); fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(src, path.join(to, f));
  if (!/\.(html|css)$/.test(f)) continue; const t = fs.readFileSync(src, 'utf8');
  for (const m of t.matchAll(/(?:src|href)="([^"#?:]+)[^"]*"|url\(["']?([^"')?#:]+)/g)) { const u = m[1] || m[2]; if (u && !/^(index|manifest|skill-lab|classroom-practice)\b/.test(u)) queue.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), u))); }
}
for (const p of fs.readdirSync(path.join(from, 'vz/photos'))) { fs.mkdirSync(path.join(to, 'vz/photos'), { recursive: true }); fs.copyFileSync(path.join(from, 'vz/photos', p), path.join(to, 'vz/photos', p)); }
fs.writeFileSync(path.join(to, 'index.html'), '<!doctype html><meta charset="utf-8"><title>ויזי</title><script>location.replace("learn.html"+location.hash)</script>');
console.log(`[pack-app] ${seen.size} files`);

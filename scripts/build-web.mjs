// Builds the app for the browser as one self-contained page: web-preview/index.html
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

execFileSync('npx', ['expo', 'export', '-p', 'web', '--clear'], { stdio: 'inherit', shell: process.platform === 'win32' });

const TYPES = { '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.ttf': 'font/ttf' };
const files = readdirSync('dist/assets', { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
const jsDir = 'dist/_expo/static/js/web';
let js = readdirSync(jsDir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(jsDir, f), 'utf8')).join('\n;');
for (const f of files) {
  const path = join(f.parentPath, f.name);
  const url = '/' + path.replaceAll('\\', '/').replace(/^dist\//, '');
  if (!js.includes(url)) throw new Error(`${url} is not used in the bundle, so it cannot be inlined`);
  js = js.replaceAll(url, `data:${TYPES[extname(f.name)]};base64,${readFileSync(path).toString('base64')}`);
}
const search = 'Fitmaxxing is a gym app preview in a dark, glowing blue game style. You accept a summons, enter your stats, pick the Scholar Warrior, Lightning Hunter or Precision Soldier physique, tick off daily missions, and follow a 4 or 3 day workout split with sets, rest timer, muscle maps and form clips. Also known as a leveling or quest fitness app.';
// Lets scripts/discord.mjs know the desktop window is open. Does nothing anywhere else.
const discord = `<script>{const m=/^#discord=(\\d+\\/\\w+)$/.exec(location.hash);if(m)new EventSource('http://127.0.0.1:'+m[1])}</script>`;
const html = readFileSync('dist/index.html', 'utf8')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/png;base64,${readFileSync('assets/favicon.png').toString('base64')}">`)
  .replace('</title>', `</title>\n    <meta name="claude:search" content="${search}">`)
  .replace('<head>', '<head>\n    <style>html,body{background:#03060D;margin:0}</style>' + discord.replaceAll('$', '$$$$'))
  .replace(/<script src="[^"]*" defer><\/script>/, () => `<script>${js.replaceAll('</script', '<\\/script')}</script>`);
mkdirSync('web-preview', { recursive: true });
writeFileSync('web-preview/index.html', html);
console.log(`web-preview/index.html, ${(html.length / 1e6).toFixed(1)} MB`);

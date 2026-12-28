// Opens the browser build in its own window. With --build it rebuilds the page first.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DISCORD_APP_ID } from './discord.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const page = join(root, 'web-preview', 'index.html');
if (process.argv.includes('--build') || !existsSync(page)) {
  execFileSync(process.execPath, [join(root, 'scripts', 'build-web.mjs')], { cwd: root, stdio: 'inherit' });
}

const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
  .filter(Boolean)
  .map((dir) => join(dir, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))
  .find((path) => existsSync(path));
const background = { detached: true, stdio: 'ignore', windowsHide: true };
if (edge && DISCORD_APP_ID) spawn(process.execPath, [join(root, 'scripts', 'discord.mjs'), edge, pathToFileURL(page).href], background).unref();
else if (edge) spawn(edge, [`--app=${pathToFileURL(page).href}`, '--window-size=1440,900'], { detached: true, stdio: 'ignore' }).unref();
else console.log(`Microsoft Edge wasn't found. Open this file in a browser: ${page}`);

// Shows "Playing Fitmaxxing" with the logo on Discord while the desktop window is open.
// desktop.mjs starts this in the background: node discord.mjs <edge path> <page url>
// The page keeps a connection open to this script, so closing the window ends the status.
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';

// Application ID from discord.com/developers/applications. It is public, not a secret.
// The logo is that application's App Icon. Leave this empty to turn the status off.
export const DISCORD_APP_ID = '1587151106117738720';

const PIPE = '\\\\?\\pipe\\discord-ipc-';
const HANDSHAKE = 0, FRAME = 1, PING = 3, PONG = 4;
const RETRY_MS = 15_000; // Discord may be opened after the game
const OPEN_MS = 60_000; // give up if the page never connects
const CLOSE_MS = 5_000; // a page reload disconnects for a moment

function send(socket, op, data) {
  const body = Buffer.from(JSON.stringify(data));
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(body.length, 4);
  socket.write(Buffer.concat([head, body]));
}

function showStatus(start, slot = 0) {
  const socket = connect(PIPE + slot);
  let connected = false;
  let buffer = Buffer.alloc(0);
  socket.on('connect', () => {
    connected = true;
    send(socket, HANDSHAKE, { v: 1, client_id: DISCORD_APP_ID });
  });
  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 8 && buffer.length >= 8 + buffer.readInt32LE(4)) {
      const op = buffer.readInt32LE(0);
      const end = 8 + buffer.readInt32LE(4);
      const message = JSON.parse(buffer.toString('utf8', 8, end));
      buffer = buffer.subarray(end);
      if (op === PING) send(socket, PONG, message);
      if (message.evt === 'READY') {
        send(socket, FRAME, {
          cmd: 'SET_ACTIVITY',
          args: { pid: process.pid, activity: { timestamps: { start } } },
          nonce: randomUUID(),
        });
      }
    }
  });
  socket.on('error', () => {}); // 'close' always follows
  socket.on('close', () => {
    if (!connected && slot < 9) showStatus(start, slot + 1);
    else setTimeout(showStatus, RETRY_MS, start);
  });
}

function main(edge, page) {
  const token = randomBytes(16).toString('hex');
  let open = 0;
  let started = false;
  let timer = setTimeout(() => process.exit(), OPEN_MS);
  const server = createServer((req, res) => {
    if (req.url !== `/${token}`) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    res.write(':\n\n');
    clearTimeout(timer);
    open += 1;
    if (!started) showStatus(Date.now());
    started = true;
    res.on('close', () => {
      open -= 1;
      if (open === 0) timer = setTimeout(() => process.exit(), CLOSE_MS);
    });
  });
  server.listen(0, '127.0.0.1', () => {
    const url = `${page}#discord=${server.address().port}/${token}`;
    spawn(edge, [`--app=${url}`, '--window-size=1440,900'], { detached: true, stdio: 'ignore' }).unref();
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv[2], process.argv[3]);

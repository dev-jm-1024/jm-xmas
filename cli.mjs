#!/usr/bin/env node
// jm-xmas [snow|tree|fire|serve] [--no-intro] [--port 3000]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const HELP = `jm-xmas - Christmas scenes for your terminal

  jm-xmas              snowy street with a twinkling tree
  jm-xmas tree         family dinner by the fireplace (needs 78x22)
  jm-xmas fire         ASCII fireplace for iPad, opens in your browser
  jm-xmas serve        ASCII fireplace at http://localhost:3000/

  --no-intro           skip the pretend install and the logo
  --safe               plain color blocks, for consoles that draw blocks too wide
  --port <number>      port for serve (default 3000)
  q or Ctrl+C          quit, any other key skips the intro
`;
const FIRE = fileURLToPath(new URL('./fireplace.html', import.meta.url));

function openFire() {
  const cmd = { darwin: 'open', win32: 'explorer.exe' }[process.platform] ?? 'xdg-open';
  const child = spawn(cmd, [FIRE], { stdio: 'ignore', detached: true });
  child.on('error', () => console.log('Open this file in your browser:\n' + FIRE));
  child.unref();
}

// 이 컴퓨터에서만 접속할 수 있다 (같은 와이파이의 다른 기기에는 열지 않는다)
async function serve(port) {
  const answer = (req, res) => {
    if (req.url.split('?')[0] !== '/') return res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }).end(readFileSync(FIRE));
  };
  // localhost 는 환경에 따라 127.0.0.1 또는 ::1 로 풀리므로 둘 다 연다
  const listen = (host) =>
    new Promise((resolve, reject) => {
      const server = createServer(answer);
      server.once('error', reject);
      server.listen(port, host, resolve);
    });
  try {
    await listen('127.0.0.1');
    await listen('::1').catch((err) => {
      if (err.code === 'EADDRINUSE') throw err; // IPv6 가 꺼진 컴퓨터에서는 그냥 넘어간다
    });
    console.log('Fireplace: http://localhost:' + port + '/  (Ctrl+C to stop)');
  } catch (err) {
    console.error(err.code === 'EADDRINUSE' ? 'Port ' + port + ' is in use. Try: --port ' + (port + 1) : err.message);
    process.exit(1);
  }
}

const args = process.argv.slice(2);
const scene = args[0] && !args[0].startsWith('-') ? args[0] : 'snow';
if (args.includes('--help') || args.includes('-h')) console.log(HELP);
else if (scene === 'snow') await import('./christmas.mjs');
else if (scene === 'tree') await import('./xmas-tree.mjs');
else if (scene === 'fire') openFire();
else if (scene === 'serve') {
  const port = args.includes('--port') ? Number(args[args.indexOf('--port') + 1]) : 3000;
  if (Number.isInteger(port) && port > 0 && port < 65535) await serve(port);
  else {
    console.error('--port needs a number from 1 to 65534');
    process.exitCode = 1;
  }
} else {
  console.error('Unknown scene: ' + scene + '\n\n' + HELP);
  process.exitCode = 1;
}

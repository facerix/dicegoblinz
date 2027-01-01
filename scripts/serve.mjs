import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist');
const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 8020);
const dev = process.argv.includes('--dev');
const phpHost = dev ? '127.0.0.1' : host;
const phpPort = dev ? Number(process.env.DICE_PHP_PORT ?? 8085) : port;
const phpAddress = phpHost.includes(':') ? `[${phpHost}]:${phpPort}` : `${phpHost}:${phpPort}`;
const liveServer = dev ? (await import('live-server')).default : null;

if (dev) await mkdir(dist, { recursive: true });

const separateProcessGroup = process.platform !== 'win32';
const php = spawn(
  'php',
  [
    '-d',
    'display_errors=0',
    '-S',
    phpAddress,
    '-t',
    dist,
    resolve(root, 'scripts/route-rooms.php'),
  ],
  { detached: separateProcessGroup, stdio: 'inherit' }
);
let stopping = false;

function stop() {
  stopping = true;
  if (!php.pid) return;
  try {
    process.kill(separateProcessGroup ? -php.pid : php.pid);
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);
php.once('error', error => {
  console.error('Could not start PHP:', error.message);
  process.exit(1);
});
php.once('exit', code => process.exit(stopping ? (process.exitCode ?? 0) : code || 1));

function serveRoomApi(req, res, next) {
  let path;
  try {
    path = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400).end();
    return;
  }

  if (!/^\/api(?:\/|$)/i.test(path)) {
    // Keep live-server from serving PHP source through a static alias.
    if (/\.php/i.test(path)) res.writeHead(404).end();
    else next();
    return;
  }

  const upstream = request(
    { hostname: phpHost, port: phpPort, path: req.url, method: req.method, headers: req.headers },
    response => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    }
  );
  upstream.on('error', error => {
    if (res.destroyed) return;
    console.error('Could not reach the local PHP room API:', error.message);
    if (res.headersSent) {
      res.destroy(error);
      return;
    }
    res
      .writeHead(502, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      .end(JSON.stringify({ error: 'The shared dice service is unavailable.' }));
  });
  res.once('close', () => upstream.destroy());
  req.pipe(upstream);
}

if (liveServer) {
  const server = liveServer.start({
    root: dist,
    host,
    port,
    open: false,
    middleware: [serveRoomApi],
  });
  server.on('listening', () => {
    if (port && server.address().port !== port) {
      console.error(`Port ${port} is already in use. Set PORT to choose a different dev port.`);
      process.exitCode = 1;
      stop();
    }
  });
}

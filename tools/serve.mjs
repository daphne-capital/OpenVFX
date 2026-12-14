#!/usr/bin/env node
// Serve the built gallery (dist/site/) on this machine, to look at it or to test the fetch tool against it.
//   node tools/site.mjs && node tools/serve.mjs            http://127.0.0.1:4173/
//   node tools/serve.mjs --port 8080 --dir dist/site
//   node vfx.mjs add impact.hit-spark --to . --from http://127.0.0.1:4173/registry/
// Static files only, bound to 127.0.0.1, read-only. It prints the address and opens nothing.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.ico': 'image/x-icon',
};

/** The file a request path names under `root`, or null when it is missing or points outside `root`. */
export function fileFor(root, urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    return null;
  }
  if (path.includes('\0')) return null;
  const base = resolve(root);
  let file = resolve(join(base, normalize(path)));
  if (file !== base && !file.startsWith(base + sep)) return null;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

export function serve(root, port = 4173) {
  const server = createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD' }).end();
      return;
    }
    const file = fileFor(root, req.url ?? '/');
    if (!file) {
      const notFound = join(resolve(root), '404.html');
      if (existsSync(notFound) && statSync(notFound).isFile()) {
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', 'content-length': statSync(notFound).size, 'cache-control': 'no-store' });
        if (req.method === 'HEAD') res.end();
        else createReadStream(notFound).pipe(res);
      } else {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found\n');
      }
      return;
    }
    res.writeHead(200, {
      'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': statSync(file).size,
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  });
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => done(server));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(join(ROOT, 'tools', 'serve.mjs'))) {
  const args = parseArgs(process.argv.slice(2));
  const root = resolve(ROOT, String(args.dir ?? 'dist/site'));
  const port = Number(args.port ?? 4173);
  if (!existsSync(join(root, 'index.html'))) {
    console.error(`No ${join(root, 'index.html')}. Build the site first: node tools/site.mjs`);
    process.exit(2);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('--port must be a whole number from 1 to 65535.');
    process.exit(2);
  }
  try {
    await serve(root, port);
    console.log(`Serving ${root}\n  http://127.0.0.1:${port}/\n  registry for the fetch tool: http://127.0.0.1:${port}/registry/\nStop with Ctrl+C.`);
  } catch (e) {
    console.error(`Could not listen on port ${port}: ${e.message}`);
    process.exit(1);
  }
}

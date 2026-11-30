#!/usr/bin/env node
/*
 * Local preview server that mimics Vercel with {"cleanUrls": true, "trailingSlash": false}.
 *   /slug            -> 200 (serves slug.html)
 *   /slug/  /slug.html  /index.html  -> 308 to the clean URL
 *   unknown          -> 404 with 404.html
 * Usage: node dev-server.js [port]   (default 3000). No dependencies.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT || 3000);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.eot': 'application/vnd.ms-fontobject',
};
const HIDDEN = new Set(['dev-server.js', 'README.md', 'vercel.json', '.vercelignore']);

function isFile(p) { try { return fs.statSync(p).isFile(); } catch (e) { return false; } }
function inside(p) { const r = path.relative(ROOT, p); return r && !r.startsWith('..') && !path.isAbsolute(r); }

function send(res, status, file, method) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const stat = fs.statSync(file);
  res.writeHead(status, { 'Content-Type': type, 'Content-Length': stat.size, 'Cache-Control': 'no-cache' });
  if (method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}
function redirect(res, to) { res.writeHead(308, { Location: to }); res.end(); }
function notFound(res, method) {
  const f = path.join(ROOT, '404.html');
  if (isFile(f)) return send(res, 404, f, method);
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404');
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  const url = new URL(req.url, 'http://localhost');
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { return notFound(res, req.method); }
  if (p.includes('\0')) return notFound(res, req.method);
  const q = url.search;

  // trailing slash -> no slash
  if (p.length > 1 && p.endsWith('/')) return redirect(res, p.replace(/\/+$/, '') + q);
  // .html -> clean url
  if (p.endsWith('.html')) {
    let clean = p.slice(0, -5);
    if (clean.endsWith('/index')) clean = clean.slice(0, -6) || '/';
    return redirect(res, (clean || '/') + q);
  }
  if (p === '/index' || p.endsWith('/index')) return redirect(res, (p.slice(0, -6) || '/') + q);
  if (p === '/') return send(res, 200, path.join(ROOT, 'index.html'), req.method);

  const target = path.resolve(ROOT, '.' + p);
  if (!inside(target) || HIDDEN.has(path.relative(ROOT, target))) return notFound(res, req.method);
  if (path.basename(target).startsWith('.')) return notFound(res, req.method);
  if (isFile(target)) return send(res, 200, target, req.method);
  if (isFile(target + '.html')) return send(res, 200, target + '.html', req.method);
  return notFound(res, req.method);
}).listen(PORT, () => console.log(`Dream Tears static preview: http://localhost:${PORT}`));

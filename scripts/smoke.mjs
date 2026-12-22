import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/sub\//, '');
  try {
    const body = await readFile(join('dist', normalize(path || 'index.html')));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/sub/`;
const problems = [];

const html = await (await fetch(base)).text();
for (const id of ['id="game"', 'id="screens"']) if (!html.includes(id)) problems.push(`missing ${id}`);
const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('data:'));
if (refs.length === 0) problems.push('no assets in index.html');
for (const ref of refs) {
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('/')) problems.push(`not relative: ${ref}`);
  const r = await fetch(new URL(ref, base));
  if (!r.ok) problems.push(`${r.status} ${ref}`);
}
let bytes = 0;
for (const f of await readdir('dist', { recursive: true })) {
  if (!/\.(js|css)$/.test(f)) continue;
  const text = await readFile(join('dist', f), 'utf8');
  bytes += gzipSync(text).length;
  for (const bad of ['XMLHttpRequest', 'WebSocket', 'sendBeacon']) if (text.includes(bad)) problems.push(`${bad} in ${f}`);
}
if (bytes > 150 * 1024) problems.push(`JS + CSS ${bytes} bytes gzipped, budget 150 KB`);
server.close();
console.log(problems.length ? problems.join('\n') : `smoke ok, ${refs.length} assets, ${bytes} bytes gzipped`);
process.exitCode = problems.length ? 1 : 0;

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const distRoot = path.join(repoRoot, 'dist');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4174);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gz': 'application/gzip',
  '.sha256': 'text/plain; charset=utf-8',
};

function esc(s) {
  return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function inlineMd(s) {
  return s
    .replace(/`([^`]+)`/g, (_, c) => `<code>${esc(c)}</code>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      if (href === 'README.md') return `<a href="/readme">${label}</a>`;
      if (href === 'README.en.md') return `<a href="/readme-en">${label}</a>`;
      return `<a href="/repo/${href}">${label}</a>`;
    });
}

// Lightweight zero-dep GitHub-flavored Markdown preview renderer for local README inspection
function renderMarkdown(md) {
  // Rewrite relative asset/doc links inside embedded HTML tags for /repo/ preview
  const rewritten = md
    .replace(/src="(docs\/assets\/|web\/assets\/)/g, 'src="/repo/$1')
    .replace(/href="README\.en\.md"/g, 'href="/readme-en"')
    .replace(/href="README\.md"/g, 'href="/readme"')
    .replace(/href="(DATA_CARD\.md|LICENSE-DATA|LICENSE|package\.json)"/g, 'href="/repo/$1"');

  const lines = rewritten.split(/\r?\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // Pass through raw HTML blocks (<p ...>, <table>)
    if (/^<(p|table|div)\b/i.test(line.trim())) {
      const tag = line.trim().match(/^<([a-z]+)/i)[1].toLowerCase();
      const closeRe = new RegExp(`</${tag}>`, 'i');
      const buf = [line];
      while (!closeRe.test(lines[i]) && i + 1 < lines.length) {
        buf.push(lines[++i]);
      }
      out.push(buf.join('\n'));
      i++;
      continue;
    }

    // Fenced code blocks
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      out.push(`<pre><code class="lang-${esc(lang)}">${esc(buf.join('\n'))}</code></pre>`);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      out.push('<hr>');
      i++;
      continue;
    }

    // Headings
    const hm = line.match(/^(#{1,4})\s+(.*)$/);
    if (hm) {
      const lvl = hm[1].length;
      out.push(`<h${lvl}>${inlineMd(hm[2])}</h${lvl}>`);
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('> ')) buf.push(inlineMd(lines[i++].slice(2)));
      out.push(`<blockquote>${buf.join('<br>')}</blockquote>`);
      continue;
    }

    // GFM Table
    if (line.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]+$/.test(lines[i + 1].trim())) {
      const splitRow = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i++]));
      }
      out.push(`<table><thead><tr>${headers.map(h => `<th>${inlineMd(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }

    // Lists (ordered or unordered)
    if (/^(\d+\.\s+|-\s+)/.test(line)) {
      const ordered = /^\d+\./.test(line);
      const tag = ordered ? 'ol' : 'ul';
      const items = [];
      while (i < lines.length && (ordered ? /^\d+\.\s+/.test(lines[i]) : /^-\s+/.test(lines[i]))) {
        items.push(`<li>${inlineMd(lines[i++].replace(/^(\d+\.\s+|-\s+)/, ''))}</li>`);
      }
      out.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    // Paragraph
    const pbuf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|---+$|>\s|<\w+|-\s|\d+\.\s)/.test(lines[i])) {
      pbuf.push(inlineMd(lines[i++]));
    }
    out.push(`<p>${pbuf.join(' ')}</p>`);
  }
  return out.join('\n');
}

function readmePage(title, bodyHtml, isZh) {
  return `<!doctype html>
<html lang="${isZh ? 'zh-CN' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · HigherEduGraph</title>
<style>
  body{margin:0;background:#f6f8fa;color:#1f2328;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans","Noto Sans CJK SC",Helvetica,Arial,sans-serif;line-height:1.65}
  .topbar{background:#fff;border-bottom:1px solid #d0d7de;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10}
  .topbar a{color:#286b62;font-weight:600;text-decoration:none;font-size:13.5px}
  .topbar a:hover{text-decoration:underline}
  .tabs{display:flex;gap:14px;align-items:center}
  .tabs a.active{background:#e7f3ef;color:#1d5951;padding:4px 10px;border-radius:6px}
  .wrap{max-width:1012px;margin:24px auto 64px;background:#fff;border:1px solid #d0d7de;border-radius:10px;padding:34px 42px;box-shadow:0 2px 12px rgba(27,31,36,.04)}
  h1,h2,h3{margin:24px 0 12px;font-weight:650;line-height:1.3;color:#17252b}
  h2{padding-bottom:.3em;border-bottom:1px solid #d8dee4;font-size:1.45em}
  h3{font-size:1.15em}
  p{margin:0 0 14px}
  hr{border:0;height:1px;background:#d8dee4;margin:24px 0}
  img{max-width:100%;height:auto;border-radius:6px}
  table{border-collapse:collapse;width:100%;margin:14px 0 18px}
  th,td{border:1px solid #d0d7de;padding:9px 12px;vertical-align:top;font-size:13.5px}
  thead th{background:#f6f8fa;font-weight:650;text-align:left}
  pre{background:#f6f8fa;border:1px solid #e1e4e8;border-radius:8px;padding:14px 16px;overflow-x:auto;font-size:13px;line-height:1.5}
  code{background:#eff1f3;padding:.15em .4em;border-radius:5px;font-family:ui-monospace,SFMono-Regular,"DejaVu Sans Mono",monospace;font-size:.88em}
  pre code{background:none;padding:0}
  blockquote{margin:12px 0;padding:8px 16px;border-left:4px solid #286b62;background:#f5faf8;color:#2c4843;border-radius:0 6px 6px 0}
  ul,ol{padding-left:24px;margin:0 0 14px}
  li{margin:5px 0}
  a{color:#286b62}
</style></head><body>
<div class="topbar">
  <div class="tabs">
    <strong>HigherEduGraph README 预览</strong>
    <a href="/readme" class="${isZh ? 'active' : ''}">README.md (简体中文)</a>
    <a href="/readme-en" class="${!isZh ? 'active' : ''}">README.en.md (English)</a>
  </div>
  <a href="/HigherEduGraph/#/overview">打开交互式知识全景 ↗</a>
</div>
<article class="wrap">${bodyHtml}</article>
</body></html>`;
}

http.createServer(async (req, res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

    if (pathname === '/readme' || pathname === '/readme-zh' || pathname === '/readme-en') {
      const isEn = pathname === '/readme-en';
      const mdPath = path.join(repoRoot, isEn ? 'README.en.md' : 'README.md');
      const md = await readFile(mdPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(readmePage(isEn ? 'README.en.md' : 'README.md', renderMarkdown(md), !isEn));
    }

    if (pathname.startsWith('/repo/')) {
      const rel = pathname.slice('/repo/'.length);
      const target = path.resolve(repoRoot, rel);
      const allowedPrefixes = [
        path.join(repoRoot, 'docs') + path.sep,
        path.join(repoRoot, 'web', 'assets') + path.sep,
        path.join(repoRoot, 'skills') + path.sep,
      ];
      const allowedFiles = new Set([
        path.join(repoRoot, 'DATA_CARD.md'),
        path.join(repoRoot, 'LICENSE'),
        path.join(repoRoot, 'LICENSE-DATA'),
        path.join(repoRoot, 'CONTRIBUTING.md'),
        path.join(repoRoot, 'AGENTS.md'),
        path.join(repoRoot, 'CITATION.cff'),
        path.join(repoRoot, 'package.json'),
      ]);
      if (!allowedFiles.has(target) && !allowedPrefixes.some(p => target.startsWith(p))) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      const info = await stat(target);
      if (!info.isFile()) throw new Error('Not file');
      res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(await readFile(target));
    }

    if (pathname === '/HigherEduGraph') {
      res.writeHead(302, { Location: '/HigherEduGraph/' });
      return res.end();
    }
    if (pathname.startsWith('/HigherEduGraph/')) {
      pathname = pathname.slice('/HigherEduGraph'.length);
    }
    const target = path.resolve(distRoot, `.${pathname.endsWith('/') ? pathname + 'index.html' : pathname}`);
    if (!target.startsWith(distRoot + path.sep) && target !== distRoot) {
      res.writeHead(403);
      return res.end();
    }
    const info = await stat(target);
    if (!info.isFile()) throw new Error('Not file');
    res.writeHead(200, {
      'Content-Type': mime[path.extname(target)] || 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    res.end(await readFile(target));
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, host, () => {
  console.log(`HigherEduGraph Explorer preview: http://${host}:${port}/HigherEduGraph/`);
  console.log(`README preview (ZH / EN):        http://${host}:${port}/readme-zh  |  http://${host}:${port}/readme`);
});

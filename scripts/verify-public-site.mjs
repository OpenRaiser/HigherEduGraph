import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const FORBIDDEN_PATTERN = /richman|tclaude|aihub|taiji|woa\.com|21\.130\.252|flicktan|apdcephfs|held_r10/i;

export function verifyReleaseArchive(archive, version = '1.2.0') {
  const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  const types = execFileSync('tar', ['-tvzf', archive], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  if (types.some(line => !['-', 'd'].includes(line[0]))) {
    throw new Error('Release archive must contain only ordinary files and directories.');
  }
  const root = `v${version}`;
  const allowedTopFiles = new Set(['manifest.json', 'concepts.jsonl', 'topics.jsonl', 'prerequisites.jsonl', 'textbooks_registry.json', 'alias_map.json', 'syllabus_anchors.json', 'catalog_alignment.json']);
  const allowedDirs = new Set(['views', 'keypoints']);

  for (const raw of listing) {
    const name = raw.replace(/\/$/, '');
    if (name === 'LICENSE-DATA' || name === 'DATA_CARD.md') continue;
    if (name === root) continue;
    const parts = name.split('/');
    if (parts.some(p => p === '..' || p === '' || p === '.') || parts[0] !== root) {
      throw new Error(`Unexpected path in public archive: ${raw}`);
    }
    if (parts.length === 2) {
      if (!allowedTopFiles.has(parts[1]) && !allowedDirs.has(parts[1])) {
        throw new Error(`Unexpected top-level entry in archive: ${raw}`);
      }
    } else if (parts.length === 3) {
      if (!allowedDirs.has(parts[1]) || !/^[a-z-]+\.jsonl$/.test(parts[2])) {
        throw new Error(`Unexpected nested file in archive: ${raw}`);
      }
    } else {
      throw new Error(`Unexpected path depth in archive: ${raw}`);
    }
  }
  if (!listing.includes('LICENSE-DATA') || !listing.includes('DATA_CARD.md')) {
    throw new Error('Public archive is missing LICENSE-DATA or DATA_CARD.md.');
  }
  return listing.length;
}

async function listFiles(root, folder = root) {
  const found = [];
  for (const e of await readdir(folder, { withFileTypes: true })) {
    const p = path.join(folder, e.name);
    const info = await lstat(p);
    if (info.isSymbolicLink()) throw new Error(`Symbolic link not allowed in public artifact: ${p}`);
    if (info.isDirectory()) found.push(...await listFiles(root, p));
    else if (info.isFile()) found.push(path.relative(root, p).split(path.sep).join('/'));
  }
  return found;
}

export async function verifyPublicSite(root = fileURLToPath(new URL('../dist/', import.meta.url))) {
  const manifest = JSON.parse(await readFile(path.join(root, 'data/manifest.json'), 'utf8'));
  const version = manifest.graph_version;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Invalid release version: ${version}`);

  const allowed = new Set([
    'index.html', '404.html', 'styles.css', 'app.mjs', 'model.mjs', 'network.mjs', 'overview.mjs', 'hero.mjs', 'viz.mjs',
    '.nojekyll', 'LICENSE', 'LICENSE-DATA', 'DATA_CARD.md',
    'assets/favicon.svg', 'assets/figure-architecture.webp', 'assets/figure-landscape.webp',
    'core/bm25.mjs', 'core/tokenize.mjs', 'core/math-format.mjs',
    'data/graph.json', 'data/search.json', 'data/textbooks.json', 'data/anchors.json', 'data/alignment.json', 'data/manifest.json', 'data/download.json',
    `downloads/higher-edugraph-v${version}.tar.gz`,
    `downloads/higher-edugraph-v${version}.tar.gz.sha256`,
  ]);
  for (const d of manifest.disciplines) {
    if (!/^[a-z-]+$/.test(d)) throw new Error(`Invalid discipline slug: ${d}`);
    allowed.add(`data/resources/${d}.json`);
  }

  const files = await listFiles(root);
  const unexpected = files.filter(f => !allowed.has(f));
  const missing = [...allowed].filter(f => !files.includes(f));
  if (unexpected.length) throw new Error(`Files outside public allowlist: ${unexpected.join(', ')}`);
  if (missing.length) throw new Error(`Missing public-site files: ${missing.join(', ')}`);

  // Text leak scan across all text assets in dist/
  for (const rel of files) {
    if (/\.(html|css|mjs|js|json|md|txt|svg)$/.test(rel)) {
      const txt = await readFile(path.join(root, rel), 'utf8');
      const m = txt.match(FORBIDDEN_PATTERN);
      if (m) throw new Error(`Forbidden internal token "${m[0]}" found in ${rel}`);
    }
  }

  const archiveEntries = verifyReleaseArchive(path.join(root, `downloads/higher-edugraph-v${version}.tar.gz`), version);
  return {
    ok: true,
    version,
    files: files.length,
    archiveEntries,
    scope: `Clean public HigherEduGraph explorer runtime, approved figures, and sanitized v${version} data only`,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await verifyPublicSite(), null, 2));
}

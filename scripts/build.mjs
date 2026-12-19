import { readFile, writeFile, mkdir, cp, stat, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { InvertedIndex } from '../web/core/bm25.mjs';
import { verifyPublicSite, verifyReleaseArchive } from './verify-public-site.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = '1.2.0';
const source = path.join(root, `data/open/v${version}`);
const out = path.join(root, 'dist');

// Auto-verify & unpack compressed archive if data/open/v1.2.0 is absent (e.g. fresh clone)
try {
  await stat(path.join(source, 'manifest.json'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const archive = path.join(root, `data/higher-edugraph-v${version}.tar.gz`);
  const expected = (await readFile(`${archive}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  const actual = createHash('sha256').update(await readFile(archive)).digest('hex');
  if (!/^[0-9a-f]{64}$/.test(expected) || actual !== expected) {
    throw new Error('Source release archive SHA-256 checksum mismatch');
  }
  verifyReleaseArchive(archive, version);
  await mkdir(path.dirname(source), { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', path.dirname(source), `v${version}`], { stdio: 'pipe' });
}

const readJson = async p => JSON.parse(await readFile(p, 'utf8'));
const readLines = async p => (await readFile(p, 'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse);
async function writeJson(rel, data) {
  const p = path.join(out, rel);
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(data));
}

const manifest = await readJson(path.join(source, 'manifest.json'));
const textbooksReg = await readJson(path.join(source, 'textbooks_registry.json'));
const syllabusAnchors = await readJson(path.join(source, 'syllabus_anchors.json'));
const catalogAlignment = await readJson(path.join(source, 'catalog_alignment.json'));
const edgesRaw = await readLines(path.join(source, 'prerequisites.jsonl'));

const allViews = [];
const viewsByDiscipline = new Map();
for (const d of manifest.disciplines) {
  const rows = await readLines(path.join(source, 'views', `${d}.jsonl`));
  viewsByDiscipline.set(d, rows);
  allViews.push(...rows);
}

const idByView = new Map(allViews.map((v, i) => [v.view_id, i]));
if (idByView.size !== allViews.length) throw new Error('Duplicate view_id detected');
if (allViews.length !== manifest.counts.views_total) throw new Error('views_total mismatch with manifest');

// Validate edges & verify 0 cycles in hard DAG
const hardAdj = new Map(allViews.map((_, i) => [i, []]));
const hardIn = new Int32Array(allViews.length);
const compactEdges = [];
let hardCount = 0, recCount = 0;

for (const e of edgesRaw) {
  const u = idByView.get(e.source_view);
  const v = idByView.get(e.target_view);
  if (u === undefined || v === undefined) throw new Error(`Dangling edge ${e.source_view} -> ${e.target_view}`);
  const sCode = e.strength === 'hard' ? 0 : 1;
  const scCode = e.edge_scope === 'cross_discipline_bridge' ? 1 : 0;
  compactEdges.push([u, v, sCode, scCode, e.rationale || e.required_for_step || '']);
  if (sCode === 0) {
    hardCount++;
    hardAdj.get(u).push(v);
    hardIn[v]++;
  } else {
    recCount++;
  }
}

// Kahn's algorithm cycle check
const queue = [];
for (let i = 0; i < allViews.length; i++) if (hardIn[i] === 0) queue.push(i);
let visited = 0;
while (queue.length) {
  const u = queue.shift();
  visited++;
  for (const v of hardAdj.get(u)) {
    if (--hardIn[v] === 0) queue.push(v);
  }
}
if (visited !== allViews.length) throw new Error(`Cycle detected in hard prerequisite DAG (${visited}/${allViews.length})`);
if (hardCount !== manifest.counts.hard_prerequisite_edges) throw new Error('hard_prerequisite_edges count mismatch');

// Clean & prepare dist/
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(path.join(root, 'web'), out, { recursive: true });
await cp(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));
await cp(path.join(root, 'LICENSE-DATA'), path.join(out, 'LICENSE-DATA'));
await cp(path.join(root, 'DATA_CARD.md'), path.join(out, 'DATA_CARD.md'));
await writeFile(path.join(out, '.nojekyll'), '');

// Build per-discipline resource shards
let kpTotal = 0;
const textbookIds = new Set(textbooksReg.works.map(w => w.work_id));
for (const d of manifest.disciplines) {
  const kps = await readLines(path.join(source, 'keypoints', `${d}.jsonl`));
  kpTotal += kps.length;
  const kpByView = new Map();
  const bookConcepts = Object.create(null);

  for (const kp of kps) {
    const vid = idByView.get(kp.view_id);
    if (vid === undefined) throw new Error(`Unknown view_id in keypoint: ${kp.view_id}`);
    if (!kpByView.has(vid)) kpByView.set(vid, []);
    kpByView.get(vid).push({
      key: kp.key,
      kind: kp.kind,
      title: kp.title,
      body: kp.body,
      applicability_conditions: kp.applicability_conditions || [],
      boundary_assumptions: kp.boundary_assumptions || [],
      pitfall: kp.pitfall || '',
      counterexample_or_nonexample: kp.counterexample_or_nonexample || '',
      diagnostic_question: kp.diagnostic_question || '',
      references: kp.references || [],
    });
    for (const r of (kp.references || [])) {
      if (r.work_id) {
        if (!textbookIds.has(r.work_id)) throw new Error(`Unknown textbook work_id: ${r.work_id}`);
        const arr = (bookConcepts[r.work_id] ??= []);
        if (!arr.includes(vid)) arr.push(vid);
      }
    }
  }

  const shardViews = Object.create(null);
  for (const v of viewsByDiscipline.get(d)) {
    const vid = idByView.get(v.view_id);
    shardViews[vid] = {
      learning_objectives: v.learning_objectives || [],
      scope_distinction: v.scope_distinction || '',
      taxonomy_refs: v.taxonomy_refs || [],
      merged_from_names_zh: v.merged_from_names_zh || [],
      keypoints: kpByView.get(vid) || [],
    };
  }
  await writeJson(`data/resources/${d}.json`, { discipline: d, views: shardViews, bookConcepts });
}

if (kpTotal !== manifest.counts.keypoints_total) throw new Error('keypoints_total mismatch');

// Compact graph + BM25 search index + textbooks + manifest
const disciplines = manifest.disciplines;
const discIndex = new Map(disciplines.map((d, i) => [d, i]));
const tiers = ['undergrad_intro', 'undergrad_core', 'grad_foundational', 'research_bridge'];
const tierIndex = new Map(tiers.map((t, i) => [t, i]));
const branches = [...new Set(allViews.map(v => v.canonical_branch))];
const branchIndex = new Map(branches.map((b, i) => [b, i]));

const lightNodes = allViews.map(v => ({
  key: v.view_id,
  concept_key: v.concept_key,
  name: v.local_name_zh,
  name_en: v.local_name_en || '',
  discipline: v.discipline,
  branch: v.canonical_branch,
  tier: v.tier,
  aliases: v.merged_from_names_zh || [],
  hard_in: v.hard_in_degree || 0,
  hard_out: v.hard_out_degree || 0,
}));
const packedNodes = lightNodes.map(n => {
  const row = [
    n.key,
    n.concept_key,
    n.name,
    n.name_en,
    discIndex.get(n.discipline),
    branchIndex.get(n.branch),
    tierIndex.get(n.tier),
    n.hard_in,
    n.hard_out,
  ];
  if (n.aliases.length) row.push(n.aliases);
  return row;
});
await writeJson('data/graph.json', {
  v: 2,
  disciplines,
  branches,
  tiers,
  nodes: packedNodes,
  edges: compactEdges,
});

const index = new InvertedIndex();
for (const n of lightNodes) {
  index.addDoc({ key: n.key, name: `${n.name} ${n.name_en}`, aliases: n.aliases, levelPath: [n.discipline, n.branch] });
}
await writeJson('data/search.json', index.serialize());
await writeJson('data/textbooks.json', textbooksReg.works);
await writeJson('data/anchors.json', syllabusAnchors.anchors || []);
await writeJson('data/alignment.json', catalogAlignment);

// Pick a rich, cross-discipline-connected default concept (e.g. Fourier Transform / Gradient Descent / Bayes Theorem)
const defaultView =
  lightNodes.find(n => n.key === 'view.mathematics.fourier-transform') ||
  lightNodes.find(n => n.key === 'view.mathematics.bayes-theorem') ||
  lightNodes.find(n => n.hard_in >= 2 && n.hard_out >= 3) ||
  lightNodes[0];

await writeJson('data/manifest.json', {
  ...manifest,
  defaultKey: defaultView.key,
  generatedAt: new Date().toISOString(),
});

// Copy verified public archive into dist/downloads/
const dlDir = path.join(out, 'downloads');
await mkdir(dlDir, { recursive: true });
const archiveName = `higher-edugraph-v${version}.tar.gz`;
const srcArchive = path.join(root, 'data', archiveName);
const dstArchive = path.join(dlDir, archiveName);
await cp(srcArchive, dstArchive);
const digest = createHash('sha256').update(await readFile(dstArchive)).digest('hex');
await writeFile(`${dstArchive}.sha256`, `${digest}  ${archiveName}\n`);
await writeJson('data/download.json', {
  file: `downloads/${archiveName}`,
  sha256: digest,
  bytes: (await stat(dstArchive)).size,
});

await writeFile(path.join(out, '404.html'), await readFile(path.join(out, 'index.html'), 'utf8'));

const audit = await verifyPublicSite(out);
console.log(JSON.stringify(audit, null, 2));
console.log(JSON.stringify({
  version,
  views: allViews.length,
  keypoints: kpTotal,
  hard_edges: hardCount,
  recommended_edges: recCount,
  textbooks: textbooksReg.works.length,
  download_bytes: (await stat(dstArchive)).size,
  output: out,
}, null, 2));

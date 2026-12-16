import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HigherEduGraphModel } from '../web/model.mjs';

const distDir = fileURLToPath(new URL('../dist/', import.meta.url));
const readDistJson = async rel => JSON.parse(await readFile(path.join(distDir, rel), 'utf8'));

let model;
test.before(async () => {
  const [manifest, graph, searchJson, textbooks, download] = await Promise.all([
    readDistJson('data/manifest.json'),
    readDistJson('data/graph.json'),
    readDistJson('data/search.json'),
    readDistJson('data/textbooks.json'),
    readDistJson('data/download.json'),
  ]);
  model = new HigherEduGraphModel(manifest, graph, searchJson, textbooks, download);
});

test('loads all 10 disciplines, 123 branches, 3,673 concept views, and 327 textbooks', () => {
  assert.equal(model.manifest.disciplines.length, 10);
  assert.equal(model.branches.size, 123);
  assert.equal(model.nodes.length, 3673);
  assert.equal(model.textbooks.length, 327);
  assert.equal(model.edges.length, 4578);
});

test('BM25 and bilingual search find expected concepts across disciplines', () => {
  const mathHits = model.search('傅里叶变换', { discipline: 'mathematics' });
  assert.ok(mathHits.length > 0, 'Expected hits for 傅里叶变换');
  assert.equal(mathHits[0].discipline, 'mathematics');

  const enHits = model.search('Fourier', { limit: 20 });
  assert.ok(enHits.some(n => (n.name_en || '').toLowerCase().includes('fourier')));

  const lawHits = model.search('抵押', { discipline: 'law' });
  assert.ok(lawHits.length > 0 && lawHits.every(n => n.discipline === 'law'));
});

test('neighborhood expansion respects direction, depth, and hard-only strength filter', () => {
  const focus = model.manifest.defaultKey;
  const subAll = model.neighborhood(focus, { direction: 'both', depth: 2, strength: 'all' });
  assert.ok(subAll.nodes.some(n => n.key === focus && n.role === 'focus'));
  assert.ok(subAll.edges.length > 0);

  const subHard = model.neighborhood(focus, { direction: 'prerequisites', depth: 2, strength: 'hard' });
  assert.ok(subHard.edges.every(e => e.strength === 'hard'));
});

test('learningPath produces a valid topological ordering and prunes known prerequisites', () => {
  // Pick a concept with at least 2 hard prerequisites
  const target = model.nodes.find(n => (model.prereqsOf.get(n.id) || []).filter(e => e.strength === 'hard').length >= 2);
  assert.ok(target, 'Expected a concept with >= 2 hard prerequisites');

  const fullPlan = model.learningPath(target.key);
  assert.equal(fullPlan.steps.at(-1).key, target.key);
  const pos = new Map(fullPlan.steps.map((n, i) => [n.id, i]));
  for (const n of fullPlan.steps) {
    for (const e of (model.prereqsOf.get(n.id) || [])) {
      if (e.strength === 'hard' && pos.has(e.from)) {
        assert.ok(pos.get(e.from) < pos.get(n.id), `Topological order violated: ${e.from} -> ${n.id}`);
      }
    }
  }

  // Mark the first prerequisite as mastered and ensure plan shrinks
  const firstPre = fullPlan.steps[0].key;
  assert.notEqual(firstPre, target.key);
  const prunedPlan = model.learningPath(target.key, new Set([firstPre]));
  assert.ok(prunedPlan.steps.length < fullPlan.steps.length);
  assert.ok(prunedPlan.skippedCount >= 1);
});

test('every discipline shard loads and matches view counts and closed textbook registry', async () => {
  let kpSum = 0;
  for (const d of model.manifest.disciplines) {
    const shard = await model.loadDisciplineShard(d, readDistJson);
    const viewCount = Object.keys(shard.views).length;
    assert.equal(viewCount, model.manifest.counts.views_by_discipline[d]);
    for (const vObj of Object.values(shard.views)) {
      kpSum += vObj.keypoints.length;
      for (const kp of vObj.keypoints) {
        for (const r of kp.references) {
          if (r.work_id) assert.ok(model.textbookById.has(r.work_id), `Unknown textbook ${r.work_id}`);
        }
      }
    }
  }
  assert.equal(kpSum, model.manifest.counts.keypoints_total);
});

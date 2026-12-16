import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HigherEduGraphEngine } from '../scripts/engine.mjs';
import { HigherEduGraphModel } from '../web/model.mjs';
import { runSelfCheck } from '../evaluators/run.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('CLI search, boundaries, path, and gaps return valid JSON with honest governance', () => {
  const s = JSON.parse(execFileSync('node', ['scripts/query.mjs', 'search', 'Fourier Transform', '--json'], { cwd: root, encoding: 'utf8' }));
  assert.equal(s.human_verified, 0);
  assert.ok(s.results.length >= 1);

  const b = JSON.parse(execFileSync('node', ['scripts/query.mjs', 'boundaries', '中心极限定理', '--json'], { cwd: root, encoding: 'utf8' }));
  assert.equal(b.found, true);
  assert.equal(b.human_verified, 0);
  assert.ok(b.boundary_cards.some(c => c.counterexample_or_nonexample));

  const p = JSON.parse(execFileSync('node', ['scripts/query.mjs', 'path', 'view.mathematics.fourier-transform', '--json'], { cwd: root, encoding: 'utf8' }));
  assert.equal(p.found, true);
  assert.equal(p.total_hard_ancestors, 10);
  assert.equal(p.hard_path_steps.at(-1).view_id, 'view.mathematics.fourier-transform');

  const g = JSON.parse(execFileSync('node', ['scripts/query.mjs', 'gaps', 'view.mathematics.heat-equation', 'view.mathematics.wave-equation', '--json'], { cwd: root, encoding: 'utf8' }));
  assert.equal(g.found, true);
  assert.equal(g.targets.length, 2);
  assert.ok(g.candidate_gaps.some(x => x.targets_covered === 2));
});

test('stdio MCP server supports initialize, tools/list (5 tools), and tools/call', async () => {
  const child = spawn('node', ['scripts/mcp.mjs'], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  let buf = '';
  child.stdout.on('data', chunk => {
    buf += chunk.toString('utf8');
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (line) lines.push(JSON.parse(line));
    }
  });

  const send = obj => child.stdin.write(JSON.stringify(obj) + '\n');
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'heg_check_boundaries', arguments: { concept: '中心极限定理' } } });
  send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'heg_check_boundaries', arguments: { concept: 'zzz_unknown_gibberish_999' } } });
  child.stdin.end();

  await new Promise((resolve, reject) => {
    child.on('exit', code => (code === 0 ? resolve() : reject(new Error(`MCP exited ${code}`))));
    child.on('error', reject);
  });

  const byId = new Map(lines.map(m => [m.id, m]));
  assert.equal(byId.get(1).result.serverInfo.name, 'higher-edugraph');
  const toolNames = byId.get(2).result.tools.map(t => t.name);
  assert.deepEqual(toolNames, ['heg_search', 'heg_get_concept', 'heg_check_boundaries', 'heg_learning_path', 'heg_diagnose_gaps']);

  const okPayload = JSON.parse(byId.get(3).result.content[0].text);
  assert.equal(okPayload.found, true);
  assert.equal(okPayload.human_verified, 0);

  const missPayload = JSON.parse(byId.get(4).result.content[0].text);
  assert.equal(missPayload.found, false);
});

test('cross-end parity: Web Model, Node Engine, and Python SDK agree on Hard-DAG ancestors', async () => {
  const target = 'view.mathematics.fourier-transform';
  const known = ['view.mathematics.functions', 'view.mathematics.elementary-functions'];

  // 1. Node engine
  const eng = await HigherEduGraphEngine.load();
  const nodePlan = eng.learningPath(target, known);
  const nodeSet = new Set(nodePlan.hard_path_steps.map(s => s.view_id));

  // 2. Web model (loaded from built dist/ JSONs)
  const readDistJson = async rel => JSON.parse(await readFile(path.join(root, 'dist', rel), 'utf8'));
  const webModel = new HigherEduGraphModel(
    await readDistJson('data/manifest.json'),
    await readDistJson('data/graph.json'),
    await readDistJson('data/search.json'),
    await readDistJson('data/textbooks.json'),
    await readDistJson('data/download.json'),
  );
  const webPlan = webModel.learningPath(target, new Set(known));
  const webSet = new Set(webPlan.steps.map(s => s.key));

  // 3. Python SDK
  const pyOut = execFileSync('python3', [
    '-c',
    `import json; from python.higher_edugraph import HigherEduGraph; g = HigherEduGraph.load(); p = g.learning_path(${JSON.stringify(target)}, known=${JSON.stringify(known)}); print(json.dumps({"steps": [s["view_id"] for s in p]}))`,
  ], { cwd: root, encoding: 'utf8' });
  const pyPlan = JSON.parse(pyOut);
  const pySet = new Set(pyPlan.steps);

  assert.equal(nodePlan.total_hard_ancestors, webPlan.totalAncestors);
  assert.deepEqual([...nodeSet].sort(), [...webSet].sort());
  assert.deepEqual([...nodeSet].sort(), [...pySet].sort());
  assert.equal(nodePlan.hard_path_steps.at(-1).view_id, target);
  assert.equal(webPlan.steps.at(-1).key, target);
  assert.equal(pyPlan.steps.at(-1), target);
});

test('contract self-check passes all 10 deterministic schema, provenance, and regression checks', async () => {
  const report = await runSelfCheck();
  assert.equal(report.ok, true);
  assert.equal(report.passed, 10);
  assert.equal(report.total, 10);
});

#!/usr/bin/env node
/**
 * Minimal Node ESM example (zero external dependencies).
 * Run: node examples/query.mjs
 */
import { HigherEduGraphEngine } from '../scripts/engine.mjs';

const eng = await HigherEduGraphEngine.load();
console.log('1) Search "傅里叶变换":');
const s = eng.search('傅里叶变换', { discipline: 'mathematics', limit: 3 });
console.log(s.results.map(r => `${r.view_id} (${r.local_name_zh})`));

const target = s.results[0].view_id;
console.log(`\n2) Boundary & Counterexample Audit for ${target}:`);
const b = eng.checkBoundaries(target);
for (const card of b.boundary_cards.slice(0, 2)) {
  console.log(`  - ${card.title}`);
  console.log(`    Conditions: ${card.applicability_conditions.join(' ; ')}`);
  console.log(`    Pitfall:    ${card.pitfall}`);
}

console.log(`\n3) Hard-DAG Learning Path to ${target}:`);
const p = eng.learningPath(target);
for (const step of p.hard_path_steps) {
  console.log(`  ${step.step}. [${step.discipline}] ${step.local_name_zh} (${step.tier})`);
}

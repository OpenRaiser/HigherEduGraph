#!/usr/bin/env node
/**
 * HigherEduGraph Zero-Dependency Contract & Governance Evaluator.
 * Verifies deterministic graph invariants, alias resolution, hard-vs-recommended separation,
 * known-node pruning, citation-level honesty, and unknown-input abstention.
 */
import assert from 'node:assert/strict';
import { HigherEduGraphEngine } from '../scripts/engine.mjs';

export async function runSelfCheck() {
  const eng = await HigherEduGraphEngine.load();
  const checks = [];

  function check(name, fn) {
    fn();
    checks.push({ name, passed: true });
  }

  // 1. Alias resolution contract
  check('alias_resolution', () => {
    const sampleAlias = Object.keys(eng.aliasMap)[0];
    assert.ok(sampleAlias, 'Expected at least 1 merged alias in alias_map.json');
    const canonical = eng.aliasMap[sampleAlias];
    const res = eng.getConcept(sampleAlias);
    assert.equal(res.found, true);
    assert.equal(res.resolved_via_alias, true);
    assert.equal(res.view.view_id, canonical);
  });

  // 2. Hard-vs-Recommended separation in learningPath
  check('hard_recommended_separation', () => {
    // Pick a view that has at least 1 recommended prerequisite
    const recEdge = eng.edges.find(e => e.strength === 'recommended');
    assert.ok(recEdge);
    const plan = eng.learningPath(recEdge.target_view);
    assert.equal(plan.found, true);
    assert.ok(plan.recommended_prerequisites_separate.some(r => r.view_id === recEdge.source_view));
    // Verify every consecutive step obeys hard DAG ordering (no cycle, no inversion)
    const pos = new Map(plan.hard_path_steps.map((s, i) => [s.view_id, i]));
    for (const step of plan.hard_path_steps) {
      for (const e of (eng.prereqsOf.get(step.view_id) || [])) {
        if (e.strength === 'hard' && pos.has(e.source_view)) {
          assert.ok(pos.get(e.source_view) < pos.get(step.view_id), `Order violation ${e.source_view} -> ${step.view_id}`);
        }
      }
    }
  });

  // 3. Known pruning monotonicity
  check('known_pruning_monotonicity', () => {
    const tgt = eng.views.find(v => (eng.prereqsOf.get(v.view_id) || []).filter(e => e.strength === 'hard').length >= 2);
    assert.ok(tgt);
    const full = eng.learningPath(tgt.view_id, []);
    const firstStep = full.hard_path_steps[0].view_id;
    assert.notEqual(firstStep, tgt.view_id);
    const pruned = eng.learningPath(tgt.view_id, [firstStep]);
    assert.ok(pruned.hard_path_steps.length < full.hard_path_steps.length);
    assert.ok(pruned.skipped_via_known >= 1);
  });

  // 4. Honest governance & canonical_reference preservation
  check('governance_and_citation_honesty', () => {
    const b = eng.checkBoundaries('view.mathematics.fourier-transform');
    assert.equal(b.found, true);
    assert.equal(b.human_verified, 0);
    assert.equal(b.citation_level, 'canonical_reference');
    assert.ok(b.boundary_cards.length >= 1);
    for (const card of b.boundary_cards) {
      for (const r of card.references) {
        assert.equal(r.citation_level, 'canonical_reference');
      }
    }
  });

  // 5. Unknown/missing concept abstention (never fabricates)
  check('unknown_concept_abstention', () => {
    const r1 = eng.getConcept('view.nonexistent.fake-concept-999');
    assert.equal(r1.found, false);
    const r2 = eng.checkBoundaries('zzz_nonexistent_gibberish_xyz_999');
    assert.equal(r2.found, false);
    assert.equal(r2.status, 'unknown');
    const r3 = eng.diagnoseGaps(['view.nonexistent.fake-concept-999']);
    assert.equal(r3.found, false);
  });

  // 6. Cross-discipline bridge exact count invariant (14 hard + 171 recommended = 185)
  check('cross_discipline_bridge_split', () => {
    const cb = eng.edges.filter(e => e.edge_scope === 'cross_discipline_bridge');
    const cbHard = cb.filter(e => e.strength === 'hard').length;
    const cbRec = cb.filter(e => e.strength === 'recommended').length;
    assert.equal(cb.length, 185);
    assert.equal(cbHard, 14);
    assert.equal(cbRec, 171);
  });

  // 7. Syllabus anchors, OER license separation, and diagnostic_question coverage
  check('syllabus_anchors_and_oer_integrity', () => {
    assert.ok(eng.anchors.length >= 20);
    for (const a of eng.anchors) {
      assert.ok(eng.viewById.has(a.view_id), `Anchor view missing: ${a.view_id}`);
      assert.ok(eng.textbooks.has(a.work_id), `Anchor work missing: ${a.work_id}`);
      assert.ok(/^https:\/\//.test(a.url), `Anchor URL must be HTTPS: ${a.url}`);
    }
    const oer = [...eng.textbooks.values()].filter(w => w.license_type === 'open_oer');
    assert.ok(oer.length >= 15);
    for (const w of oer) {
      assert.ok(w.oer_url && /^https:\/\//.test(w.oer_url), `OER work missing URL: ${w.work_id}`);
      assert.ok(/CC BY/i.test(w.license || ''), `OER work missing CC BY license: ${w.work_id}`);
    }
    const ft = eng.checkBoundaries('view.mathematics.fourier-transform');
    assert.ok(ft.boundary_cards.some(c => c.diagnostic_question), 'Expected diagnostic_question on Fourier Transform');
  });

  return {
    ok: true,
    graph_version: eng.manifest.graph_version,
    passed: checks.length,
    total: checks.length,
    checks,
    note: 'Deterministic contract self-check passed. Programmatic contract checks verify structural invariants and abstention behavior, not human domain-expert accuracy (human_verified = 0).',
  };
}

if (process.argv.includes('--self-check')) {
  const res = await runSelfCheck();
  console.log(JSON.stringify(res, null, 2));
}

#!/usr/bin/env node
/**
 * HigherEduGraph Zero-Dependency Contract, Schema & Governance Evaluator (v1.2.0).
 * Verifies full JSON Schema conformance across every released record, cross-file
 * referential integrity, 0-cycle DAG invariants, exact license separation,
 * anchor provenance, zero mechanical diagnostic templates, and domain regressions.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HigherEduGraphEngine } from '../scripts/engine.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function validateAgainstSchema(record, schema, label) {
  assert.equal(typeof record, 'object', `${label}: expected object`);
  assert.notEqual(record, null, `${label}: unexpected null`);
  for (const req of (schema.required || [])) {
    assert.ok(Object.prototype.hasOwnProperty.call(record, req) && record[req] !== undefined, `${label}: missing required field "${req}"`);
  }
  for (const [field, rule] of Object.entries(schema.properties || {})) {
    if (!Object.prototype.hasOwnProperty.call(record, field) || record[field] === undefined) continue;
    const val = record[field];
    if (rule.const !== undefined) assert.equal(val, rule.const, `${label}.${field}: expected const ${JSON.stringify(rule.const)}, got ${JSON.stringify(val)}`);
    if (rule.enum !== undefined) assert.ok(rule.enum.includes(val), `${label}.${field}: value ${JSON.stringify(val)} not in enum`);
    if (rule.type === 'string') {
      assert.equal(typeof val, 'string', `${label}.${field}: expected string`);
      if (rule.minLength !== undefined) assert.ok(val.length >= rule.minLength, `${label}.${field}: minLength ${rule.minLength}`);
      if (rule.pattern !== undefined) assert.ok(new RegExp(rule.pattern).test(val), `${label}.${field}: failed pattern ${rule.pattern} on "${val}"`);
    } else if (rule.type === 'boolean') {
      assert.equal(typeof val, 'boolean', `${label}.${field}: expected boolean`);
    } else if (rule.type === 'integer') {
      assert.ok(Number.isInteger(val), `${label}.${field}: expected integer`);
      if (rule.minimum !== undefined) assert.ok(val >= rule.minimum, `${label}.${field}: minimum ${rule.minimum}`);
    } else if (rule.type === 'array') {
      assert.ok(Array.isArray(val), `${label}.${field}: expected array`);
      if (rule.minItems !== undefined) assert.ok(val.length >= rule.minItems, `${label}.${field}: minItems ${rule.minItems}`);
      if (rule.items) {
        val.forEach((item, idx) => {
          if (rule.items.type === 'string') {
            assert.equal(typeof item, 'string', `${label}.${field}[${idx}]: expected string`);
            if (rule.items.minLength !== undefined) assert.ok(item.length >= rule.items.minLength, `${label}.${field}[${idx}]: minLength`);
          } else if (rule.items.type === 'object') {
            validateAgainstSchema(item, rule.items, `${label}.${field}[${idx}]`);
          }
        });
      }
    }
  }
}

export async function runSelfCheck() {
  const eng = await HigherEduGraphEngine.load();
  const version = eng.manifest.graph_version;
  const dataDir = path.join(ROOT, `data/open/v${version}`);
  const readJson = async p => JSON.parse(await readFile(p, 'utf8'));
  const readJsonl = async p => (await readFile(p, 'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse);

  const [viewSchema, kpSchema, edgeSchema, concepts, topics, aliasRaw, tbRaw, ancRaw, alignRaw] = await Promise.all([
    readJson(path.join(ROOT, 'schema/concept_view.schema.json')),
    readJson(path.join(ROOT, 'schema/keypoint.schema.json')),
    readJson(path.join(ROOT, 'schema/prerequisite_edge.schema.json')),
    readJsonl(path.join(dataDir, 'concepts.jsonl')),
    readJsonl(path.join(dataDir, 'topics.jsonl')),
    readJson(path.join(dataDir, 'alias_map.json')),
    readJson(path.join(dataDir, 'textbooks_registry.json')),
    readJson(path.join(dataDir, 'syllabus_anchors.json')),
    readJson(path.join(dataDir, 'catalog_alignment.json')),
  ]);

  const checks = [];
  function check(name, fn) {
    fn();
    checks.push({ name, passed: true });
  }

  // 1. Full alias resolution contract (all aliases)
  check('alias_resolution', () => {
    const entries = Object.entries(eng.aliasMap);
    assert.ok(entries.length >= 100, 'Expected merged aliases in alias_map.json');
    for (const [legacy, canonical] of entries) {
      assert.ok(eng.viewById.has(canonical), `Alias destination missing: ${legacy} -> ${canonical}`);
      if (legacy !== canonical) {
        assert.ok(!eng.viewById.has(legacy), `Non-identity alias shadows live view: ${legacy}`);
      }
    }
    const sample = entries.find(([k, v]) => k !== v);
    assert.ok(sample);
    const res = eng.getConcept(sample[0]);
    assert.equal(res.found, true);
    assert.equal(res.resolved_via_alias, true);
    assert.equal(res.view.view_id, sample[1]);
  });

  // 2. Full JSON Schema & release-version consistency across ALL released records
  check('full_schema_and_version_consistency', () => {
    assert.equal(aliasRaw.graph_version, version);
    assert.equal(tbRaw.graph_version, version);
    assert.equal(ancRaw.graph_version, version);
    assert.equal(alignRaw.graph_version, version);
    for (const c of concepts) assert.equal(c.graph_version, version, `Stale concept version: ${c.key}`);
    for (const t of topics) assert.equal(t.graph_version, version, `Stale topic version: ${t.key}`);

    for (const v of eng.views) {
      validateAgainstSchema(v, viewSchema, v.view_id);
      for (const kp of (eng.keypointsByView.get(v.view_id) || [])) {
        validateAgainstSchema(kp, kpSchema, kp.key);
      }
    }
    for (const e of eng.edges) {
      validateAgainstSchema(e, edgeSchema, `${e.source_view}->${e.target_view}`);
    }
  });

  // 3. Cross-file referential integrity, cached degrees, active concepts, zero isolates
  check('cross_file_referential_integrity', () => {
    const conceptMap = new Map(concepts.map(c => [c.key, c]));
    assert.equal(conceptMap.size, concepts.length, 'Duplicate concept keys');
    const liveDiscs = new Map();

    for (const v of eng.views) {
      const c = conceptMap.get(v.concept_key);
      assert.ok(c, `Missing canonical concept for view ${v.view_id}: ${v.concept_key}`);
      assert.equal(v.concept_uid, c.uid, `UID mismatch on ${v.view_id}`);
      if (!liveDiscs.has(v.concept_key)) liveDiscs.set(v.concept_key, new Set());
      liveDiscs.get(v.concept_key).add(v.discipline);
      for (const kp of (eng.keypointsByView.get(v.view_id) || [])) {
        assert.equal(kp.concept_key, v.concept_key, `KP concept_key mismatch on ${kp.key}`);
        assert.equal(kp.concept_uid, v.concept_uid, `KP concept_uid mismatch on ${kp.key}`);
      }
    }

    for (const c of concepts) {
      assert.equal(c.status, 'active', `Unmarked inactive concept in concepts.jsonl: ${c.key}`);
      const live = [...(liveDiscs.get(c.key) || [])].sort();
      assert.ok(live.length > 0, `Retired concept left in concepts.jsonl: ${c.key}`);
      assert.deepEqual([...c.disciplines].sort(), live, `Discipline set mismatch on concept ${c.key}`);
    }

    const hi = new Map(), ho = new Map(), ti = new Map(), to = new Map();
    const hardPrereqConcepts = new Map();
    for (const e of eng.edges) {
      const sv = eng.viewById.get(e.source_view);
      const tv = eng.viewById.get(e.target_view);
      assert.ok(sv && tv, `Dangling edge ${e.source_view} -> ${e.target_view}`);
      assert.equal(e.from, sv.concept_key, `Edge 'from' mismatch on ${e.source_view} -> ${e.target_view}`);
      assert.equal(e.to, tv.concept_key, `Edge 'to' mismatch on ${e.source_view} -> ${e.target_view}`);
      to.set(e.source_view, (to.get(e.source_view) || 0) + 1);
      ti.set(e.target_view, (ti.get(e.target_view) || 0) + 1);
      if (e.strength === 'hard') {
        ho.set(e.source_view, (ho.get(e.source_view) || 0) + 1);
        hi.set(e.target_view, (hi.get(e.target_view) || 0) + 1);
        const set = hardPrereqConcepts.get(e.target_view) || new Set();
        assert.ok(!set.has(sv.concept_key), `Duplicate mandatory canonical concept ${sv.concept_key} on ${e.target_view}`);
        set.add(sv.concept_key);
        hardPrereqConcepts.set(e.target_view, set);
      }
    }

    for (const v of eng.views) {
      const id = v.view_id;
      assert.equal(v.hard_in_degree, hi.get(id) || 0, `hard_in_degree mismatch on ${id}`);
      assert.equal(v.hard_out_degree, ho.get(id) || 0, `hard_out_degree mismatch on ${id}`);
      assert.equal(v.total_in_degree, ti.get(id) || 0, `total_in_degree mismatch on ${id}`);
      assert.equal(v.total_out_degree, to.get(id) || 0, `total_out_degree mismatch on ${id}`);
      assert.equal(v.entry_root, (hi.get(id) || 0) === 0, `entry_root mismatch on ${id}`);
      assert.ok((ti.get(id) || 0) + (to.get(id) || 0) > 0, `Completely isolated view detected: ${id}`);
    }
  });

  // 4. Hard-vs-Recommended separation & 0 cycles in BOTH hard DAG and combined graph
  check('hard_recommended_separation_and_acyclicity', () => {
    const checkAcyclic = subset => {
      const adj = new Map(eng.views.map(v => [v.view_id, []]));
      const indeg = new Map(eng.views.map(v => [v.view_id, 0]));
      for (const e of subset) {
        adj.get(e.source_view).push(e.target_view);
        indeg.set(e.target_view, indeg.get(e.target_view) + 1);
      }
      const q = [];
      for (const [k, d] of indeg) if (d === 0) q.push(k);
      let seen = 0;
      while (q.length) {
        const u = q.shift();
        seen++;
        for (const v of adj.get(u)) {
          indeg.set(v, indeg.get(v) - 1);
          if (indeg.get(v) === 0) q.push(v);
        }
      }
      assert.equal(seen, eng.views.length, `Cycle detected (${seen}/${eng.views.length})`);
    };
    checkAcyclic(eng.edges.filter(e => e.strength === 'hard'));
    checkAcyclic(eng.edges);

    const recEdge = eng.edges.find(e => e.strength === 'recommended');
    assert.ok(recEdge);
    const plan = eng.learningPath(recEdge.target_view);
    assert.equal(plan.found, true);
    assert.ok(plan.recommended_prerequisites_separate.some(r => r.view_id === recEdge.source_view));
  });

  // 5. Known pruning monotonicity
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

  // 6. Full-corpus governance & citation honesty (ALL keypoints, not a single sample)
  check('governance_and_citation_honesty', () => {
    assert.equal(eng.manifest.governance.human_verified, 0);
    let totalKps = 0;
    let totalRefs = 0;
    for (const v of eng.views) {
      const kps = eng.keypointsByView.get(v.view_id) || [];
      assert.ok(kps.length >= 1, `View without keypoints: ${v.view_id}`);
      for (const kp of kps) {
        totalKps++;
        assert.equal(kp.review_status, 'automated_reviewed');
        assert.ok(kp.applicability_conditions?.length >= 1, `Empty applicability on ${kp.key}`);
        assert.ok(kp.boundary_assumptions?.length >= 1, `Empty boundary on ${kp.key}`);
        assert.ok(kp.pitfall?.trim().length > 0, `Empty pitfall on ${kp.key}`);
        assert.ok(kp.counterexample_or_nonexample?.trim().length > 0, `Empty counterexample on ${kp.key}`);
        assert.ok(kp.references?.length >= 1, `Empty references on ${kp.key}`);
        for (const r of kp.references) {
          totalRefs++;
          assert.equal(r.citation_level, 'canonical_reference', `Missing/invalid citation_level on ${kp.key}`);
          assert.ok(eng.textbooks.has(r.work_id), `Unknown work_id ${r.work_id} on ${kp.key}`);
        }
      }
    }
    assert.equal(totalKps, eng.manifest.counts.keypoints_total);
    assert.ok(totalRefs >= totalKps);
  });

  // 7. Unknown/missing concept abstention (never fabricates)
  check('unknown_concept_abstention', () => {
    assert.equal(eng.getConcept('view.nonexistent.fake-concept-999').found, false);
    const r2 = eng.checkBoundaries('zzz_nonexistent_gibberish_xyz_999');
    assert.equal(r2.found, false);
    assert.equal(r2.status, 'unknown');
    assert.equal(eng.diagnoseGaps(['view.nonexistent.fake-concept-999']).found, false);
  });

  // 8. Cross-discipline bridge exact count invariant matching manifest
  check('cross_discipline_bridge_split', () => {
    const cb = eng.edges.filter(e => e.edge_scope === 'cross_discipline_bridge');
    const cbHard = cb.filter(e => e.strength === 'hard').length;
    const cbRec = cb.filter(e => e.strength === 'recommended').length;
    assert.equal(cb.length, eng.manifest.counts.cross_discipline_bridge_edges);
    assert.equal(cbHard, eng.manifest.counts.cross_discipline_hard_bridges);
    assert.equal(cbRec, eng.manifest.counts.cross_discipline_recommended_bridges);
  });

  // 9. Strict rights separation, textbook deduplication, and anchor provenance
  check('rights_separation_and_anchor_provenance', () => {
    const permittedCcBySa = new Set(['CC BY 4.0', 'CC BY-SA 4.0']);
    const seenTitleEdition = new Set();
    let ccBySaCount = 0, oerNcCount = 0, statuteCount = 0;

    for (const w of eng.textbooks.values()) {
      assert.ok(w.language && ['zh', 'en', 'de'].includes(w.language), `Missing/invalid language on ${w.work_id}`);
      const sig = `${w.discipline}|${w.title}|${w.edition || ''}`.toLowerCase();
      assert.ok(!seenTitleEdition.has(sig), `Duplicate textbook entry detected: ${w.work_id} (${sig})`);
      seenTitleEdition.add(sig);

      if (w.license_type === 'open_cc_by_sa') {
        ccBySaCount++;
        assert.ok(permittedCcBySa.has(w.license), `open_cc_by_sa work has non-commercial/restricted license: ${w.work_id} -> ${w.license}`);
        assert.equal(w.commercial_reuse, true, `open_cc_by_sa must allow commercial reuse: ${w.work_id}`);
        assert.ok(w.oer_url && /^https:\/\//.test(w.oer_url));
      } else if (w.license_type === 'open_oer_nc') {
        oerNcCount++;
        assert.equal(w.license, 'CC BY-NC-SA 4.0', `Unexpected NC license on ${w.work_id}: ${w.license}`);
        assert.equal(w.commercial_reuse, false, `open_oer_nc must set commercial_reuse=false: ${w.work_id}`);
        assert.ok(w.oer_url && /^https:\/\//.test(w.oer_url));
      } else if (w.license_type === 'public_statute') {
        statuteCount++;
        assert.ok(w.oer_url && /^https:\/\//.test(w.oer_url));
      } else {
        assert.equal(w.license_type, 'copyright_metadata_only', `Unknown license_type on ${w.work_id}: ${w.license_type}`);
      }
    }
    assert.equal(ccBySaCount, eng.manifest.counts.textbooks_open_cc_by_sa);
    assert.equal(oerNcCount, eng.manifest.counts.textbooks_open_oer_nc);
    assert.equal(statuteCount, eng.manifest.counts.textbooks_public_statute);

    const anchorIds = new Set();
    assert.equal(eng.anchors.length, eng.manifest.counts.syllabus_anchors);
    for (const a of eng.anchors) {
      assert.ok(!anchorIds.has(a.anchor_id), `Duplicate anchor_id: ${a.anchor_id}`);
      anchorIds.add(a.anchor_id);
      assert.ok(eng.viewById.has(a.view_id), `Anchor view missing: ${a.view_id}`);
      assert.ok(eng.textbooks.has(a.source_work_id), `Anchor source_work_id missing: ${a.source_work_id}`);
      assert.equal(a.work_id, a.source_work_id, `Anchor work_id != source_work_id on ${a.anchor_id}`);
      for (const sw of (a.supplementary_work_ids || [])) {
        assert.ok(eng.textbooks.has(sw), `Anchor supplementary work missing: ${sw}`);
      }
      const parsed = new URL(a.url);
      assert.equal(parsed.protocol, 'https:');
      assert.ok(parsed.pathname.length > 1, `Anchor URL cannot be a bare homepage: ${a.anchor_id} -> ${a.url}`);
      assert.ok(a.license && a.claim_scope && a.verified_at, `Missing provenance metadata on ${a.anchor_id}`);
      if (/stanford/i.test(a.anchor_id)) assert.ok(/stanford/i.test(a.url), `ID/URL mismatch on ${a.anchor_id}`);
      if (/wikibooks/i.test(a.anchor_id)) assert.ok(/wikibooks/i.test(a.url), `ID/URL mismatch on ${a.anchor_id}`);
      assert.ok(!/\(CC BY 4\.0\)/.test(a.course), `Unstructured license string in course title: ${a.anchor_id}`);
    }
  });

  // 10. Zero mechanical diagnostic templates + domain factual regression checks
  check('diagnostics_and_domain_regressions', () => {
    const diagKps = [];
    const diagViews = new Set();
    const diagConcepts = new Set();
    for (const v of eng.views) {
      for (const kp of (eng.keypointsByView.get(v.view_id) || [])) {
        if (kp.diagnostic_question) {
          assert.ok(!kp.diagnostic_question.startsWith('自检：在应用'), `Mechanical template diagnostic found on ${kp.key}`);
          diagKps.push(kp);
          diagViews.add(kp.view_id);
          diagConcepts.add(kp.concept_key);
        }
      }
    }
    assert.equal(diagKps.length, eng.manifest.counts.diagnostic_questions_keypoints);
    assert.equal(diagViews.size, eng.manifest.counts.diagnostic_questions_views);
    assert.equal(diagConcepts.size, eng.manifest.counts.diagnostic_questions_concepts);
    assert.equal(eng.manifest.counts.diagnostic_questions_template_count, 0);

    // Domain regression checks from adversarial audit (w001 + w002)
    const proj = eng.keypointsByView.get('view.mathematics.orthogonal-projection-subspace');
    assert.ok(proj[0].body.includes('A^T W A') && proj[0].body.includes('P_W^T W = W P_W'), 'Weighted projection regression failed');
    const pw = eng.keypointsByView.get('view.physics.plane-waves-nonconducting-medium');
    assert.ok(pw[1].counterexample_or_nonexample.includes('η_1 cosθ_t') && !pw[1].diagnostic_question.includes('哪两个发生变化'), 'Plane wave impedance/Fresnel regression failed');
    const lawScope = eng.keypointsByView.get('view.law.statute-temporal-and-jurisdictional-scope');
    assert.ok(!lawScope[1].applicability_conditions[0].includes('或同位阶'), 'PRC Legislation Law equal-rank disjunction regression failed');
    assert.ok(!lawScope[0].counterexample_or_nonexample.includes('溯及外规则'), 'Law typo regression failed');
    const af = eng.keypointsByView.get('view.medicine.atrial-fibrillation-stroke-risk-anticoagulation').find(k => k.key.endsWith('#medicine-method-1'));
    assert.ok(af.body.includes('肥厚型心肌病') && af.body.includes('心肌淀粉样变'), 'ESC AF score-independent indication regression failed');
    const sharpe = eng.keypointsByView.get('view.economics-finance.sharpe-ratio').find(k => k.key.endsWith('#economics-finance-formula-2'));
    assert.ok(sharpe.body.includes('即可') && !sharpe.body.includes('才可'), 'Sharpe ratio sufficiency regression failed');
    const conv = eng.keypointsByView.get('view.computer-science.image-convolution').find(k => k.key.endsWith('#computer-science-method-1'));
    assert.ok(conv.body.includes('(m−1)(n−1) > 1'), 'Separable convolution regression failed');
    const expBio = eng.keypointsByView.get('view.biology.exponential-population-growth')[0];
    assert.ok(expBio.body.includes('e^{rΔt}'), 'Exponential growth time-interval regression failed');
  });

  return {
    ok: true,
    graph_version: version,
    passed: checks.length,
    total: checks.length,
    checks,
    note: 'Deterministic schema, referential-integrity, acyclicity, rights-separation, anchor-provenance, and domain-regression self-check passed (human_verified = 0).',
  };
}

if (process.argv.includes('--self-check')) {
  const res = await runSelfCheck();
  console.log(JSON.stringify(res, null, 2));
}

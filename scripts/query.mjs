#!/usr/bin/env node
import { HigherEduGraphEngine, DISCIPLINE_NAMES } from './engine.mjs';

function usage() {
  console.log(`HigherEduGraph CLI (v1.0.0 — zero-dependency local query tool)

Usage:
  npm run query -- search <query> [--discipline <slug>] [--tier <tier>] [--limit <n>] [--json]
  npm run query -- show <view_id> [--json]
  npm run query -- boundaries <view_id_or_query> [--json]
  npm run query -- path <view_id> [--known <id1,id2,...>] [--json]
  npm run query -- gaps <id1,id2,...> [--known <id1,id2,...>] [--limit <n>] [--json]

Disciplines:
  mathematics, physics, computer-science, electrical-engineering, mechanical-engineering,
  chemistry, biology, medicine, economics-finance, law

Tiers:
  undergrad_intro, undergrad_core, grad_foundational, research_bridge
`);
}

function parseArgs(argv) {
  const pos = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('--')) {
      const k = a.slice(2);
      opts[k] = argv[++i] ?? '';
    } else {
      pos.push(a);
    }
  }
  return { pos, opts };
}

const { pos, opts } = parseArgs(process.argv.slice(2));
const cmd = pos[0];
if (!cmd || opts.help) {
  usage();
  process.exit(0);
}

const eng = await HigherEduGraphEngine.load();
const known = opts.known ? opts.known.split(',').map(s => s.trim()).filter(Boolean) : [];

if (cmd === 'search') {
  const q = pos.slice(1).join(' ');
  const res = eng.search(q, { discipline: opts.discipline || '', tier: opts.tier || '', limit: opts.limit || 10 });
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`HigherEduGraph v${res.graph_version} · search "${q}" (${res.total_returned} hits · human_verified=${res.human_verified})`);
    for (const r of res.results) {
      console.log(`  [${r.discipline} · ${r.tier}] ${r.local_name_zh} (${r.local_name_en})  ->  ${r.view_id}`);
    }
  }
} else if (cmd === 'show') {
  const vid = pos[1];
  if (!vid) { console.error('Missing <view_id>'); process.exit(2); }
  const res = eng.getConcept(vid);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else if (!res.found) {
    console.error(res.error);
    process.exit(1);
  } else {
    const v = res.view;
    console.log(`${v.local_name_zh} (${v.local_name_en}) [${v.view_id}]`);
    console.log(`  Discipline: ${DISCIPLINE_NAMES[v.discipline] || v.discipline} / ${v.canonical_branch} · Tier: ${v.tier}`);
    console.log(`  Governance: review_status=${res.review_status}, human_verified=${res.human_verified}, citation_level=${res.citation_level}`);
    console.log(`  Hard prereqs (${res.hard_prerequisites.length}): ${res.hard_prerequisites.map(x => x.local_name_zh).join(', ') || 'None (entry root)'}`);
    console.log(`  Recommended prereqs (${res.recommended_prerequisites.length}): ${res.recommended_prerequisites.map(x => `${x.local_name_zh}[${x.discipline}]`).join(', ') || 'None'}`);
    for (const kp of res.keypoints) {
      console.log(`\n  • [${kp.kind}] ${kp.title}\n    ${kp.body}`);
      if (kp.pitfall) console.log(`    Pitfall: ${kp.pitfall}`);
      if (kp.counterexample_or_nonexample) console.log(`    Counterexample: ${kp.counterexample_or_nonexample}`);
    }
  }
} else if (cmd === 'boundaries') {
  const arg = pos.slice(1).join(' ');
  if (!arg) { console.error('Missing <view_id_or_query>'); process.exit(2); }
  const res = eng.checkBoundaries(arg);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else if (!res.found) {
    console.error(res.error);
    process.exit(1);
  } else {
    console.log(`Applicability & Boundary Audit: ${res.concept.local_name_zh} (${res.concept.view_id}) · human_verified=${res.human_verified}`);
    for (const b of res.boundary_cards) {
      console.log(`\n  [${b.kind}] ${b.title}`);
      for (const c of b.applicability_conditions) console.log(`    ✓ Condition: ${c}`);
      for (const a of b.boundary_assumptions) console.log(`    ! Boundary:  ${a}`);
      if (b.pitfall) console.log(`    ✗ Pitfall:   ${b.pitfall}`);
      if (b.counterexample_or_nonexample) console.log(`    ⊘ Counterex: ${b.counterexample_or_nonexample}`);
      if (b.diagnostic_question) console.log(`    ? Self-Check: ${b.diagnostic_question}`);
    }
    if ((res.syllabus_anchors || []).length) {
      console.log('\n  Verified Syllabus Anchors (syllabus_anchored):');
      for (const a of res.syllabus_anchors) {
        console.log(`    • ${a.institution} · ${a.course} — ${a.section} (${a.url})`);
      }
    }
  }
} else if (cmd === 'path') {
  const vid = pos[1];
  if (!vid) { console.error('Missing <view_id>'); process.exit(2); }
  const res = eng.learningPath(vid, known);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else if (!res.found) {
    console.error(res.error);
    process.exit(1);
  } else {
    console.log(`Hard-DAG Learning Path -> ${res.target.local_name_zh} (${res.target.view_id}) [ancestors=${res.total_hard_ancestors}, skipped=${res.skipped_via_known}]`);
    for (const s of res.hard_path_steps) {
      console.log(`  ${String(s.step).padStart(2, ' ')}. [${s.discipline} · ${s.tier}] ${s.local_name_zh} (${s.view_id})${s.is_target ? '  <-- TARGET' : ''}`);
    }
    if (res.recommended_prerequisites_separate.length) {
      console.log(`\n  Recommended (separate from hard DAG):`);
      for (const r of res.recommended_prerequisites_separate) {
        console.log(`    - [${r.discipline}${r.edge_scope === 'cross_discipline_bridge' ? ' · cross-bridge' : ''}] ${r.local_name_zh} (${r.view_id})`);
      }
    }
  }
} else if (cmd === 'gaps') {
  const targets = pos.slice(1).flatMap(a => a.split(',')).map(s => s.trim()).filter(Boolean);
  if (!targets.length) { console.error('Missing <id1,id2,...>'); process.exit(2); }
  const res = eng.diagnoseGaps(targets, known, opts.limit || 8);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else if (!res.found) {
    console.error(res.error);
    process.exit(1);
  } else {
    console.log(`Candidate Prerequisite Gaps for [${res.targets.join(', ')}] (known=${res.known_count}):`);
    for (const g of res.candidate_gaps) {
      console.log(`  • [${g.discipline} · ${g.tier}] ${g.local_name_zh} (${g.view_id}) — covers ${g.targets_covered}/${res.targets.length} targets, min_hops=${g.min_hops_to_target}${g.is_unmet_root ? ' [UNMET ROOT]' : ''}`);
    }
  }
} else {
  console.error(`Unknown subcommand: ${cmd}`);
  usage();
  process.exit(2);
}

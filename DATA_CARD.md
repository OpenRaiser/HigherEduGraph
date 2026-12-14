# HigherEduGraph Public Dataset — v1.0.0

This archive contains the public `v1.0.0` JSONL release of **HigherEduGraph**, a ten-discipline university- and graduate-level knowledge graph with textbook-grade conceptual keypoints, explicit applicability/boundary conditions, misconception counterexamples, a globally acyclic hard-prerequisite DAG, and a closed registry of classic reference textbooks.

## Resource Summary

| Resource | Count |
|---|---:|
| Disciplines | 10 |
| Canonical branches | 123 |
| Concept views (`views/*.jsonl`) | 3,675 |
| Canonical concept entities (`concepts.jsonl`) | 3,763 |
| Topics (`topics.jsonl`) | 550 |
| Textbook-grade keypoints (`keypoints/*.jsonl`) | 11,092 |
| Prerequisite edges (`prerequisites.jsonl`) | 4,590 |
| — Hard prerequisites (0 cycles) | 4,288 |
| — Recommended prerequisites | 302 |
| — Intra-discipline edges | 4,406 |
| — Cross-discipline bridge edges (13 hard + 171 recommended) | 184 |
| Classic reference textbooks (`textbooks_registry.json`) | 286 |
| Lossless concept merge groups (`alias_map.json`) | 116 |

### Discipline Breakdown

| Discipline | Branches | Concept Views | KeyPoints |
|---|---:|---:|---:|
| Mathematics (`mathematics`) | 15 | 479 | 1,484 |
| Physics (`physics`) | 12 | 364 | 1,098 |
| Computer Science (`computer-science`) | 12 | 349 | 1,050 |
| Electrical Engineering (`electrical-engineering`) | 12 | 352 | 1,059 |
| Mechanical Engineering (`mechanical-engineering`) | 12 | 357 | 1,075 |
| Chemistry (`chemistry`) | 12 | 337 | 1,011 |
| Biology (`biology`) | 12 | 369 | 1,108 |
| Medicine (`medicine`) | 12 | 366 | 1,101 |
| Economics & Finance (`economics-finance`) | 12 | 343 | 1,029 |
| Law (`law`) | 12 | 359 | 1,077 |

### Academic Tier Distribution (`views_by_tier`)

| Tier | Description | Count |
|---|---|---:|
| `undergrad_intro` | Foundational lower-division university concepts | 573 |
| `undergrad_core` | Core upper-division major concepts | 2,029 |
| `grad_foundational` | First-year graduate / advanced methods | 811 |
| `research_bridge` | Frontier & cross-disciplinary bridge concepts | 262 |

## Directory & File Format

Each nonempty line in a `.jsonl` file is a UTF-8 JSON object. `v1.0.0/manifest.json` records exact counts and release metadata.

- `v1.0.0/manifest.json`: Release version, discipline list, exact resource counts, and governance metadata.
- `v1.0.0/views/<discipline>.jsonl`: Discipline-scoped `ConceptView` nodes (`view_id`, `concept_key`, `canonical_branch`, `tier`, `local_name_zh`, `local_name_en`, `learning_objectives`, `scope_distinction`, `keypoint_keys`, `taxonomy_refs`).
- `v1.0.0/keypoints/<discipline>.jsonl`: Structured `KeyPoint` explanations (`kind`, `title`, `body`, `applicability_conditions`, `boundary_assumptions`, `pitfall`, `counterexample_or_nonexample`, `references`).
- `v1.0.0/prerequisites.jsonl`: Directed `PrerequisiteEdge` records (`source_view` → `target_view`, `strength`: `hard` or `recommended`, `edge_scope`: `intra_discipline` or `cross_discipline_bridge`, `required_for_step`, `rationale`).
- `v1.0.0/textbooks_registry.json`: Closed registry of 286 classic reference textbooks (`work_id`, `discipline`, `branch`, `authors`, `title`, `edition`, `language`).
- `v1.0.0/concepts.jsonl` & `v1.0.0/topics.jsonl`: Shared concept identities and hierarchical topic descriptors.
- `v1.0.0/alias_map.json`: Lossless redirect map from 116 merged synonym/duplicate views to their canonical `view_id`.

## Honest Scope & Interpretation

- **Automated review status**: All 3,675 concept views and 11,092 keypoints passed automated schema, acyclicity, closed-registry textbook, and multi-model consistency checks. Independent human domain-expert sign-off has **not** been performed (`human_verified = 0`).
- **Textbook citation granularity**: All `references` use `citation_level = "canonical_reference"` — topic-level study pointers into classic textbooks without fabricated page numbers, theorem numbers, or statutory article numbers.
- **Learning paths**: Prerequisite chains encode conceptually feasible dependency orderings on the hard DAG (`0` cycles); they do not guarantee course-specific syllabus alignment or causal learning outcomes.
- **No private or production data**: This release contains zero student records, zero institutional crawl logs, zero model evaluation traces, and zero proprietary textbook excerpts.

## License

- **Dataset (`v1.0.0/`)**: Creative Commons Attribution-ShareAlike 4.0 International (`LICENSE-DATA`).
- **Explorer & tooling code**: Apache License 2.0 (`LICENSE`).

# HigherEduGraph v1.2.0 — Data Card

## Summary
HigherEduGraph `v1.2.0` is an open, zero-external-dependency ten-discipline university and graduate knowledge graph curated for higher-education instruction, knowledge retrieval, and grounded scientific reasoning agents.

| Field | Value |
|---|---|
| Release Version | `1.2.0` (`2026-12-17`) |
| Disciplines | `10` (aligned with China MOE 14-Category & UNESCO ISCED-F in `catalog_alignment.json`) |
| Canonical Branches | `123` |
| Active Canonical Concepts | `3,560` (`211` retired historical keys tracked in `alias_map.json`; `0` unmarked inactive concepts) |
| Concept Views | `3,673` (`undergrad_intro`: 575 · `undergrad_core`: 2,028 · `grad_foundational`: 810 · `research_bridge`: 260; `0` completely isolated views) |
| Structured KeyPoints | `11,088` (all with `applicability_conditions`, `boundary_assumptions`, `pitfall`, `counterexample_or_nonexample`; `36` authored AI Tutor `diagnostic_question` items across `24` views / `24` canonical concepts; `0` mechanical templates) |
| Prerequisite Edges | `4,578` total = **`4,275` transitively reduced hard prerequisites (`0` cycles)** + **`303` recommended edges** (`0` cycles even when combined; strictly separated) |
| Cross-Discipline Bridges | `184` directed bridges = **`4` non-duplicated hard bridges** + **`180` recommended bridges** |
| Textbooks, OER & Legislation Registry | `327` closed-set works (`295` cited by keypoints · `8` anchor-only · `24` supplementary; `49` Chinese classics; `3` CC BY / CC BY-SA `open_cc_by_sa` · `12` CC BY-NC-SA `open_oer_nc` · `2` `public_statute` · `310` `copyright_metadata_only`) |
| Public Syllabus / OER / Statute Anchors | `24` audited anchors (`syllabus_anchors.json`) with separated `source_work_id`, `supplementary_work_ids`, `license`, `claim_scope`, and `verified_at` |
| Review & Verification Status | `automated_reviewed` (`human_verified = 0`) |
| Licenses | Data: **CC BY-SA 4.0** (`LICENSE-DATA`) · Code: **Apache-2.0** (`LICENSE`) · Third-party works retain their own licenses |

## Evidence & Rights Separation Layers
1. **`canonical_reference` (All 327 closed-set works)**: Thematic reading guides pointing only to works registered in `textbooks_registry.json` (`295` directly cited across `11,088` keypoints, `8` anchor-only primary courseware/statutes, `24` supplementary bibliography). Every reference item carries explicit `citation_level: "canonical_reference"`. Zero fabricated page numbers, equation numbers, theorem numbers, or statutory article numbers.
2. **Explicit Four-Class Rights Separation**: Every registry entry declares structured `license_type`, `language`, and rights metadata:
   - `open_cc_by_sa` (`3` works): Commercially reusable **CC BY 4.0 / CC BY-SA 4.0** open resources (Bridgeman–Chubb tensor-network notes `arXiv:1603.03039`, Wikibooks Signals & Control).
   - `open_oer_nc` (`12` works): **CC BY-NC-SA 4.0** open textbooks & MIT OCW courseware (OpenStax 2e/3e volumes and MIT OCW 18.03/18.05/8.02/6.002/6.013/2.001) — explicitly flagged `commercial_reuse: false`.
   - `public_statute` (`2` works): Official full-text PRC primary legislation (2020 Civil Code, 2023 amended Legislation Law).
   - `copyright_metadata_only` (`310` works): Bibliographic topic guides for classic commercial textbooks; zero verbatim textbook text is redistributed.
3. **`syllabus_anchored` (`syllabus_anchors.json`, 24 audited entries)**: Public MIT OCW syllabi, OpenStax section URLs, and official PRC legislation links with verified lecture/section locators, separated from `canonical_reference`.

## Known Limitations & Honest Governance
- **No independent human expert sign-off yet (`human_verified = 0`)**: Every released record (`3,673` views, `11,088` keypoints, `4,578` edges, `3,560` active concepts, `550` topics) passes full JSON Schema validation, cross-file foreign-key checks, 0-cycle DAG verification, and multi-model adversarial content audits (`npm run eval -- --self-check` · 10/10 checks), but independent human domain-expert sign-off has not been completed. Use the Explorer's browser-local **Expert Review Queue (`复核清单`)** or GitHub Issues to submit verified reviews.
- **Explicit discipline scope**: Ten core university disciplines are deeply curated; remaining MOE top-level categories (Philosophy `01`, Education `04`, Literature `05`, History `06`, Agriculture `09`, Military `11`, Management `12`, Arts `13`, Interdisciplinary `14`) and Science subfields Geography (`0705`) and Geophysics/Geology (`0708/0709`) are intentionally excluded rather than populated with empty placeholder stubs.
- **Public hygiene**: Contains zero internal crawls, private benchmark logs, or third-party proprietary text dumps — verified automatically via `npm run audit:site`.

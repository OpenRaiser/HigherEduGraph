# HigherEduGraph v1.1.0 — Data Card

## Summary
HigherEduGraph `v1.1.0` is an open, zero-external-dependency ten-discipline university and graduate knowledge graph curated for higher-education instruction, knowledge retrieval, and grounded scientific reasoning agents.

| Field | Value |
|---|---|
| Release Version | `1.1.0` (`2026-12-15`) |
| Disciplines | `10` (aligned with China MOE 14-Category & UNESCO ISCED-F in `catalog_alignment.json`) |
| Canonical Branches | `123` |
| Concept Views | `3,681` (`undergrad_intro`: 577 · `undergrad_core`: 2,031 · `grad_foundational`: 811 · `research_bridge`: 262) |
| Structured KeyPoints | `11,110` (all with `applicability_conditions`, `boundary_assumptions`, `pitfall`, `counterexample_or_nonexample`; `140` concepts / `152` keypoints also include AI Tutor `diagnostic_question`) |
| Prerequisite Edges | `4,599` total = **`4,297` hard prerequisites (0 cycles verified)** + **`302` recommended edges** (strictly separated) |
| Cross-Discipline Bridges | `185` directed bridges = **`14` hard bridges** + **`171` recommended bridges** |
| Textbooks & OER Registry | `327` closed-set works (`50` Chinese classics · `16` CC BY / CC BY-SA `open_oer` works · `311` `copyright_metadata_only` thematic guides) |
| Public Syllabus Anchors | `24` verified public course & OER section anchors (`syllabus_anchors.json`, separated from `canonical_reference`) |
| Review & Verification Status | `automated_reviewed` (`human_verified = 0`) |
| Licenses | Data: **CC BY-SA 4.0** (`LICENSE-DATA`) · Code: **Apache-2.0** (`LICENSE`) |

## Evidence & Citation Layers
1. **`canonical_reference` (All 327 closed-set works)**: Thematic reading guides pointing only to works registered in `textbooks_registry.json`. Zero fabricated page numbers, equation numbers, theorem numbers, or statutory article numbers.
2. **`open_oer` vs. `copyright_metadata_only`**: Every work explicitly declares `license_type`, `license`, and `ai_usage_note`. Only the `16` works marked `open_oer` carry CC BY / CC BY-SA open redistribution licenses (OpenStax, Wikibooks, MIT OCW, arXiv graduate lecture notes); commercial classics are metadata-only references.
3. **`syllabus_anchored` (`syllabus_anchors.json`, 24 verified entries)**: Public university syllabi and CC BY open-textbook sections (MIT OCW, OpenStax, Peking University, PRC Civil Code framework) with public HTTPS URLs, kept explicitly separate from `canonical_reference`.

## Known Limitations & Honest Governance
- **No independent human expert sign-off yet (`human_verified = 0`)**: Every record passed automated JSON schema checks, 0-cycle hard-DAG verification, and multi-model consistency checks, but independent human domain-expert sign-off has not been completed. Use the Explorer's browser-local **Expert Review Queue (`复核清单`)** or GitHub Issues to submit verified reviews.
- **Explicit discipline scope**: Ten core university disciplines are deeply curated; remaining MOE categories (Philosophy, Education, Literature, History, Geography/Earth Sciences, Agriculture, Military, Management, Arts) are intentionally excluded rather than populated with empty placeholder stubs.
- **Public hygiene**: Contains zero internal crawls, private benchmark logs, or third-party proprietary text dumps — verified automatically via `npm run audit:site`.

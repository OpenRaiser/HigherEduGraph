---
name: higher-edugraph
description: Router and shared contract for HigherEduGraph v1.0.0 MCP tools (3,675 university/graduate concepts across 10 disciplines, 11,092 structured keypoints, 4,288 acyclic hard prerequisites, 286 classic textbook topic guides). Use when querying higher-education concepts, checking method applicability/counterexamples, or planning cross-discipline learning paths.
---

# HigherEduGraph MCP Contract

Use the `higher-edugraph` MCP server (`scripts/mcp.mjs`) whenever a task involves university/graduate conceptual grounding, method boundary verification, or prerequisite planning.

## Tools
1. `heg_search(query, discipline?, tier?, limit?)` — locate canonical `view_id` anchors across 10 disciplines and 4 academic tiers (`undergrad_intro`, `undergrad_core`, `grad_foundational`, `research_bridge`).
2. `heg_get_concept(view_id)` — fetch full `ConceptView`, all structured `KeyPoints`, hard vs recommended prerequisites, successors, and `canonical_reference` textbook topic guides (automatically resolves 116 merged alias groups).
3. `heg_check_boundaries(concept)` — return applicability conditions, boundary assumptions, common pitfalls, and concrete counterexamples for a method/theorem/rule.
4. `heg_learning_path(target_view_id, known_view_ids?)` — generate a feasible topological ordering on the hard-prerequisite DAG, pruning mastered prerequisites while keeping recommended edges separate.
5. `heg_diagnose_gaps(target_view_ids, known_view_ids?, limit?)` — rank shared unmet candidate prerequisite gaps across one or more target concepts.

## Non-Negotiable Governance Rules
- Always preserve `citation_level: "canonical_reference"` — **never** invent page numbers, theorem numbers, or statutory article numbers not present in tool output.
- Never conflate `recommended` edges with `hard` prerequisites; report them in separate sections.
- Preserve honest provenance (`review_status: "automated_reviewed"`, `human_verified: 0`).
- If a concept is absent or conditions are underspecified in the user's question, return `unknown` / list the missing preconditions instead of guessing.

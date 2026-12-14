---
name: higher-ed-prereq-planner
description: Generate a feasible cross-discipline catch-up study plan and diagnose shared unmet hard prerequisites for university/graduate learners transitioning across fields using HigherEduGraph's acyclic hard-prerequisite DAG.
---

# Cross-Discipline Prerequisite & Catch-Up Planner

Use this skill when a learner or researcher wants to understand a graduate/cross-disciplinary concept, build a course syllabus, or identify foundational prerequisites blocking multiple advanced topics.

## Procedure
1. Resolve target concept(s) and any user-declared background concepts via `heg_search` into exact `view_id`s.
2. For a single target concept, call `heg_learning_path(target_view_id, known_view_ids)`.
3. For multiple target or missed concepts, call `heg_diagnose_gaps(target_view_ids, known_view_ids)` to rank shared unmet hard prerequisites.
4. Present the plan in two strictly separated sections:
   - **Hard Prerequisite Sequence** (feasible topological order on the 0-cycle hard DAG, highlighting any `cross_discipline_bridge` rationale).
   - **Recommended / Enrichment Connections** (listed separately, never labeled as mandatory blockers).
5. Clearly state that topological orderings represent conceptual dependencies (`automated_reviewed`, `human_verified: 0`), not institutional degree requirements or guaranteed learning gains.

---
name: higher-ed-boundary-audit
description: Audit whether a university/graduate mathematical, scientific, engineering, medical, economic, or legal method applies to a given problem by checking applicability conditions, boundary assumptions, pitfalls, and concrete counterexamples in HigherEduGraph.
---

# Higher-Education Method Applicability & Boundary Audit

Use this skill when a user asks whether a theorem, formula, algorithm, physiological rule, financial model, or legal doctrine applies to a specific case — or wants to debug why a standard textbook method failed.

## Procedure
1. Call `heg_search` to identify the exact `view_id`(s) involved in the problem (do not assume cross-discipline homonyms share identical assumptions; check `discipline` and `scope_distinction`).
2. Call `heg_check_boundaries` on each candidate `view_id`.
3. Cross-check every `applicability_conditions` and `boundary_assumptions` entry against the facts explicitly stated by the user:
   - **Verified satisfied**: quote which premise matches.
   - **Violated**: cite the corresponding `pitfall` and `counterexample_or_nonexample` to explain why the method breaks.
   - **Missing / Unstated**: return `status: "insufficient_premises"` and list the exact missing conditions the user must verify before applying the method.
4. Include `references` strictly as `canonical_reference` topic guides (never fabricate page or theorem numbers).

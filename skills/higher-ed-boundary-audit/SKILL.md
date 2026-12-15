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
4. **AI Tutor Diagnostic Follow-up**: When tutoring a learner who got stuck or misapplied a method, (a) ask which specific step broke down, (b) step back one layer along `hard_prerequisites` if a foundation is missing, and (c) pose the concept's `diagnostic_question` (when present) as a discriminative self-check.
5. **Evidence & Citation Discipline**:
   - Distinguish verified `syllabus_anchors` (`evidence_type: public_syllabus | open_textbook_section | statute_framework` with public URLs) from `canonical_reference` topic guides.
   - Respect `license_type`: only `open_oer` works carry CC BY / CC BY-SA full-text reuse licenses; `copyright_metadata_only` works are metadata guides only — never fabricate page, equation, or statutory article numbers.

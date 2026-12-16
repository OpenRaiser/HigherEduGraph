# Contributing to HigherEduGraph

Thank you for helping improve **HigherEduGraph**! Because HigherEduGraph is designed as a clean, honest, zero-dependency higher-education knowledge graph, every contribution must preserve strict graph hygiene, schema conformance, and citation honesty.

## High-Value Contributions

1. **Human Expert Verification (`human_verified`)**:
   - HigherEduGraph `v1.2.0` currently has `human_verified = 0` across all `3,673` concept views (`3,560` active canonical concepts).
   - Reviewing individual concepts, checking applicability conditions, validating counterexamples, and verifying prerequisite directionality are our highest-priority community contributions.
2. **Boundary & Counterexample Improvements**:
   - Sharpening `applicability_conditions`, `boundary_assumptions`, `pitfall`, `counterexample_or_nonexample`, and hand-authored `diagnostic_question` fields with mathematically, physically, or legally sound edge cases.
3. **Cross-Discipline Bridge Refinements**:
   - Adding or tightening directed edges between disciplines (distinguishing `hard` vs. `recommended` edges explicitly without duplicating local mandatory concepts).
4. **Explorer, CLI, MCP & SDK Improvements**:
   - Keeping runtime code **zero external dependencies** (Node.js `>= 20.11` standard library + Python 3.10+ standard library).

## Non-Negotiable Data & Engineering Rules

1. **Zero Cycles & Clean Hard DAG**:
   - `strength = "hard"` edges must always form a strict 0-cycle DAG without duplicate mandatory canonical-concept prerequisites.
   - Never collapse `recommended` edges into the hard prerequisite DAG.
2. **Strict `canonical_reference` & Rights Separation Policy**:
   - Textbook references must only cite works present in `textbooks_registry.json` (`327` closed-set works) and must include `citation_level: "canonical_reference"`.
   - **Never fabricate** page numbers, equation numbers, theorem numbers, arXiv IDs, open licenses, or statutory article numbers unless verified directly from an authoritative primary edition.
   - Strictly separate `open_cc_by_sa` (`CC BY` / `CC BY-SA`), `open_oer_nc` (`CC BY-NC-SA`), `public_statute`, and `copyright_metadata_only`.
3. **Zero Mechanical Templates**:
   - Do not bulk-generate `diagnostic_question` strings by wrapping `pitfall` fields in templates.
4. **Zero Production / Private Data**:
   - Do not commit crawl artifacts, internal benchmark logs, API keys, or internal URLs/hostnames.
   - `scripts/verify-public-site.mjs` enforces a strict public allowlist and forbidden-token scan on `dist/` and the release tarball.
5. **Honest Metrics**:
   - Never inflate `human_verified`, never conflate `184` cross-discipline bridges (`4 hard + 180 recommended`) as all hard prerequisites, and never present deterministic contract checks (`npm run eval -- --self-check`) as human-expert accuracy.

## Local Verification Checklist

Before opening a pull request, run the full verification suite:

```bash
npm run verify
```

This runs:
- `npm run build` — rebuilds `dist/` and verifies the public allowlist
- `npm test` — runs unit, publication, CLI, MCP, and Node/Web/Python cross-end parity tests
- `npm run eval -- --self-check` — verifies all 10 deterministic full-corpus schema, referential-integrity, acyclicity, rights-separation, anchor-provenance, and domain-regression contracts
- `npm run audit:site` — validates `dist/` allowlist, tarball SHA-256, and zero-leak scan

## Licensing

- Code is licensed under **Apache-2.0** (`LICENSE`).
- Curated graph data is licensed under **CC BY-SA 4.0** (`LICENSE-DATA`).
By submitting a contribution, you agree that your changes may be distributed under these respective licenses.

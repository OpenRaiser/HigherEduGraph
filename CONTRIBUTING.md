# Contributing to HigherEduGraph

Thank you for helping improve **HigherEduGraph**! Because HigherEduGraph is designed as a clean, honest, zero-dependency higher-education knowledge graph, every contribution must preserve strict graph hygiene and citation honesty.

## High-Value Contributions

1. **Human Expert Verification (`human_verified`)**:
   - HigherEduGraph v1.0.0 currently has `human_verified = 0` across all 3,675 concept views.
   - Reviewing individual concepts, checking applicability conditions, validating counterexamples, and verifying prerequisite directionality are our highest-priority community contributions.
2. **Boundary & Counterexample Improvements**:
   - Sharpening `applicability_conditions`, `boundary_assumptions`, `pitfall`, and `counterexample_or_nonexample` fields with mathematically, physically, or legally sound edge cases.
3. **Cross-Discipline Bridge Refinements**:
   - Adding or tightening directed edges between disciplines (distinguishing `hard` vs. `recommended` edges explicitly).
4. **Explorer, CLI, MCP & SDK Improvements**:
   - Keeping runtime code **zero external dependencies** (Node.js `>= 20.11` standard library + Python 3.10+ standard library).

## Non-Negotiable Data & Engineering Rules

1. **Zero Cycles in Hard Prerequisites**:
   - `strength = "hard"` edges must always form a strict DAG (`0` cycles).
   - Never collapse `recommended` edges into the hard prerequisite DAG.
2. **Strict `canonical_reference` Policy**:
   - Textbook references must only cite works present in `textbooks_registry.json` (`286` closed-set classic works).
   - **Never fabricate** page numbers, equation numbers, theorem numbers, or statutory article numbers unless verified directly from an open-licensed primary edition.
3. **Zero Production / Private Data**:
   - Do not commit crawl artifacts, internal benchmark logs, API keys, or internal URLs/hostnames.
   - `scripts/verify-public-site.mjs` enforces a strict public allowlist and forbidden-token scan on `dist/` and the release tarball.
4. **Honest Metrics**:
   - Never inflate `human_verified`, never conflate `184` cross-discipline bridges (`13 hard + 171 recommended`) as all hard prerequisites, and never present deterministic contract checks (`npm run eval -- --self-check`) as human-expert accuracy.

## Local Verification Checklist

Before opening a pull request, run the full verification suite:

```bash
npm run verify
```

This runs:
- `npm run build` — rebuilds `dist/` and verifies the public allowlist
- `npm test` — runs unit, publication, CLI, MCP, and Node/Web/Python cross-end parity tests
- `npm run eval -- --self-check` — verifies all 6 deterministic engine contracts
- `npm run audit:site` — validates `dist/` allowlist, tarball SHA-256, and zero-leak scan

## Licensing

- Code is licensed under **Apache-2.0** (`LICENSE`).
- Curated graph data is licensed under **CC BY-SA 4.0** (`LICENSE-DATA`).
By submitting a contribution, you agree that your changes may be distributed under these respective licenses.

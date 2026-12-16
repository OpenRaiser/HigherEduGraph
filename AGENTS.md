# Repository Guide for Coding Agents (`AGENTS.md`)

> **Note**: This file guides coding agents modifying **this repository**. For end-user AI agent skills that teach Claude Code / Codex how to query HigherEduGraph as a knowledge base, see [`skills/`](skills/README.md).

## Architecture Overview

HigherEduGraph is a **zero-external-dependency** monorepo containing:
- **Sanitized Public Data**: `data/open/v1.2.0/` + verified archive `data/higher-edugraph-v1.2.0.tar.gz` (`.sha256`).
- **Published JSON Schemas**: `schema/concept_view.schema.json`, `schema/keypoint.schema.json`, `schema/prerequisite_edge.schema.json`.
- **Shared Query & Reasoning Engine**: `scripts/engine.mjs` (used by CLI, stdio MCP server, contract evaluator, and Node examples).
- **CLI**: `scripts/query.mjs` (`npm run query -- search|show|boundaries|path|gaps ...`).
- **Stdio MCP Server**: `scripts/mcp.mjs` (`npm run mcp`, JSON-RPC 2.0 over stdin/stdout, 5 tools).
- **Agent Setup Helper**: `scripts/setup-agent.mjs` (`npm run setup:agent`, dry-run by default; requires `--write` to modify user files).
- **Static Web Atlas**: `web/` (`index.html`, `app.mjs`, `model.mjs`, `network.mjs`, `overview.mjs`, `hero.mjs`, `viz.mjs`, `styles.css`, `core/`), built into `dist/` by `scripts/build.mjs`.
- **Python SDK**: `python/higher_edugraph.py` (Python 3.10+ stdlib only).
- **Contract, Schema & Governance Evaluator**: `evaluators/run.mjs` (`npm run eval -- --self-check`, 10/10 full-corpus checks).

## Strict Invariants

1. **Zero External Dependencies**: Do not add third-party `dependencies` to `package.json` or non-stdlib imports to `python/higher_edugraph.py`.
2. **Public Allowlist (`scripts/verify-public-site.mjs`)**:
   - Any new file emitted into `dist/` must be explicitly added to the `allowed` set in `scripts/verify-public-site.mjs` and reflected in `tests/publication.test.mjs`.
   - `verify-public-site.mjs` also checks for symlinks, tarball integrity, and forbidden internal tokens.
3. **Full Schema & Referential Integrity (`v1.2.0`)**:
   - Every view (`3,673`), keypoint (`11,088`), and prerequisite edge (`4,578`) must pass `schema/*.schema.json` with matching `graph_version`.
   - Every view/keypoint must resolve to an active concept in `concepts.jsonl` (`3,560` active; retired keys tracked in `alias_map.json`).
   - Every edge's `from`/`to` must equal its endpoint views' canonical `concept_key`; zero completely isolated views; zero duplicate mandatory canonical-concept prerequisites on any target.
4. **Hard vs. Recommended Separation**:
   - Hard prerequisites (`4,275` transitively reduced edges) form a strict 0-cycle DAG.
   - Recommended edges (`303` edges) remain separate in learning paths and gap diagnosis (`0` cycles even combined).
   - Cross-discipline bridges (`184` total) consist of `4` hard + `180` recommended edges.
5. **Rights & Governance Transparency**:
   - Keep `review_status: "automated_reviewed"`, `human_verified: 0`, and `citation_level: "canonical_reference"` accurate everywhere.
   - Never classify `CC BY-NC-SA` or `CC BY-NC-ND` works as `open_cc_by_sa`; never add mechanical template `diagnostic_question` strings.
6. **Cross-End Parity**:
   - Web (`web/model.mjs`), Node (`scripts/engine.mjs`), and Python (`python/higher_edugraph.py`) must agree on hard-DAG ancestor sets and valid topological learning paths.

## Verification Commands

```bash
npm run verify            # build + tests + 10/10 eval self-check + public site allowlist audit
npm run serve             # local preview server at http://127.0.0.1:4174/HigherEduGraph/
node examples/query.mjs   # Node SDK smoke check
python3 examples/query.py # Python SDK smoke check
```

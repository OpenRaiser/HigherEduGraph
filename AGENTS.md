# Repository Guide for Coding Agents (`AGENTS.md`)

> **Note**: This file guides coding agents modifying **this repository**. For end-user AI agent skills that teach Claude Code / Codex how to query HigherEduGraph as a knowledge base, see [`skills/`](skills/README.md).

## Architecture Overview

HigherEduGraph is a **zero-external-dependency** monorepo containing:
- **Sanitized Public Data**: `data/open/v1.0.0/` + verified archive `data/higher-edugraph-v1.0.0.tar.gz` (`.sha256`).
- **Shared Query & Reasoning Engine**: `scripts/engine.mjs` (used by CLI, stdio MCP server, contract evaluator, and Node examples).
- **CLI**: `scripts/query.mjs` (`npm run query -- search|show|boundaries|path|gaps ...`).
- **Stdio MCP Server**: `scripts/mcp.mjs` (`npm run mcp`, JSON-RPC 2.0 over stdin/stdout, 5 tools).
- **Agent Setup Helper**: `scripts/setup-agent.mjs` (`npm run setup:agent`, dry-run by default; requires `--write` to modify user files).
- **Static Web Atlas**: `web/` (`index.html`, `app.mjs`, `model.mjs`, `network.mjs`, `overview.mjs`, `hero.mjs`, `styles.css`, `core/`), built into `dist/` by `scripts/build.mjs`.
- **Python SDK**: `python/higher_edugraph.py` (Python 3.10+ stdlib only).
- **Contract Evaluator**: `evaluators/run.mjs` (`npm run eval -- --self-check`).

## Strict Invariants

1. **Zero External Dependencies**: Do not add third-party `dependencies` to `package.json` or non-stdlib imports to `python/higher_edugraph.py`.
2. **Public Allowlist (`scripts/verify-public-site.mjs`)**:
   - Any new file emitted into `dist/` must be explicitly added to the `allowed` set in `scripts/verify-public-site.mjs` and reflected in `tests/publication.test.mjs`.
   - `verify-public-site.mjs` also checks for symlinks, tarball integrity, and forbidden internal tokens.
3. **Hard vs. Recommended Separation**:
   - Hard prerequisites (`4,288` edges) are a strict 0-cycle DAG.
   - Recommended edges (`302` edges) are kept separate in learning paths and gap diagnosis.
   - Cross-discipline bridges (`184` total) consist of `13` hard + `171` recommended edges.
4. **Governance Transparency**:
   - Keep `review_status: "automated_reviewed"`, `human_verified: 0`, and `citation_level: "canonical_reference"` accurate across `manifest.json`, CLI/MCP JSON outputs, and the web UI.
5. **Cross-End Parity**:
   - Web (`web/model.mjs`), Node (`scripts/engine.mjs`), and Python (`python/higher_edugraph.py`) must agree on hard-DAG ancestor sets and valid topological learning paths.

## Verification Commands

```bash
npm run verify            # build + tests + eval self-check + public site allowlist audit
npm run serve             # local preview server at http://127.0.0.1:4174/HigherEduGraph/
node examples/query.mjs   # Node SDK smoke check
python3 examples/query.py # Python SDK smoke check
```

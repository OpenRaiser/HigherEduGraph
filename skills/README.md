# HigherEduGraph Agent Skills

Bundled Agent Skills compatible with **Claude Code**, **Codex**, and any MCP-capable coding/research agent. All skills operate strictly on the local SHA-256-verified HigherEduGraph `v1.0.0` graph via the zero-dependency stdio MCP server (`scripts/mcp.mjs`).

| Skill | Purpose |
|---|---|
| [`higher-edugraph`](higher-edugraph/SKILL.md) | Entry router and shared contract for all 5 MCP tools, `view_id` identifiers, and honest governance labels (`human_verified: 0`, `canonical_reference`) |
| [`higher-ed-boundary-audit`](higher-ed-boundary-audit/SKILL.md) | Audit whether a mathematical, scientific, engineering, medical, economic, or legal method applies — citing applicability conditions, boundary assumptions, pitfalls, and concrete counterexamples |
| [`higher-ed-prereq-planner`](higher-ed-prereq-planner/SKILL.md) | Plan feasible cross-discipline catch-up orders along the acyclic hard-prerequisite DAG (`0` cycles) and diagnose shared unmet candidate prerequisite gaps |

## Install

```bash
# Preview exact MCP JSON/TOML configuration without touching local files
npm run setup:agent -- --print-config

# Explicitly install skills + project .mcp.json (idempotent)
npm run setup:agent -- --project --claude --codex --write
```

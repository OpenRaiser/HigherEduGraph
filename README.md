<p align="center">
  <img src="docs/assets/higher-edugraph-banner.svg" alt="HigherEduGraph — Open Ten-Discipline Higher Education Knowledge Atlas" width="100%" />
</p>

<p align="center">
  <strong>Open ten-discipline university &amp; graduate knowledge graph with an acyclic prerequisite DAG, explicit method applicability boundaries, pitfalls &amp; counterexamples, interactive web atlas, zero-dep CLI/MCP server, and Python/Node SDKs.</strong>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="https://img.shields.io/badge/Live_Atlas-openraiser.github.io/HigherEduGraph-286b62?style=flat-square" alt="Live Interactive Atlas" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/release-v1.1.0-1f554e?style=flat-square" alt="Release v1.1.0" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/dependencies-0_external-286b62?style=flat-square" alt="Zero External Dependencies" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-Apache_2.0-315f80?style=flat-square" alt="Code Apache 2.0" /></a>
  <a href="LICENSE-DATA"><img src="https://img.shields.io/badge/data-CC_BY--SA_4.0-a85a23?style=flat-square" alt="Data CC BY-SA 4.0" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/human__verified-0_(automated__reviewed)-6c7f7a?style=flat-square" alt="Governance Status" /></a>
</p>

---

## Interactive Web Atlas Preview

Explore the live **[HigherEduGraph Unified Atlas](https://openraiser.github.io/HigherEduGraph/#/overview)** online — or run `npm run serve` locally (Node.js `>= 20.11`, zero install) — to navigate from the 10-discipline cross-bridge constellation down to 123 canonical branches, 3,681 concept views, layered card-flow prerequisite DAGs, typeset formulas, method boundary/counterexample cards, AI Tutor self-check prompts, and a browser-local Expert Review Queue.

<table>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="docs/assets/preview-atlas-overview.png" alt="Unified Ten-Discipline Atlas Overview" width="100%" /></a><br />
      <strong>1. <a href="https://openraiser.github.io/HigherEduGraph/#/overview">Interactive Cross-Discipline Constellation</a> (<code>#/overview</code>)</strong><br />
      <sub>10-discipline chord constellation for all 184 cross-discipline bridges (13 hard + 171 recommended), persistent 123-branch Spine, and 4-tier color bars.</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics"><img src="docs/assets/preview-discipline-branch.png" alt="Discipline and Canonical Branch Drill-Down" width="100%" /></a><br />
      <strong>2. <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics">Discipline Branch Curriculum Map</a> (<code>#/discipline/mathematics</code>)</strong><br />
      <sub>Interactive 3-stage branch dependency flow SVG (hover to spotlight upstream/downstream branches), tier filtering, and one-click drill-down.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform"><img src="docs/assets/preview-concept-boundaries.png" alt="Interactive Prerequisite DAG and Boundary/Counterexample Cards" width="100%" /></a><br />
      <strong>3. <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform">Layered Card-Flow DAG &amp; Typeset Formulas</a> (<code>#/concept/...</code>)</strong><br />
      <sub>Collision-free layered prerequisite flow (hard vs. recommended, cross-discipline badges, Focus Mode <code>F</code>) + built-in math typography &amp; boundary/counterexample cards.</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/about"><img src="docs/assets/preview-about-hero.png" alt="Live Interactive Hero Network and Verified Download" width="100%" /></a><br />
      <strong>4. <a href="https://openraiser.github.io/HigherEduGraph/#/about">Card-Flow Hero &amp; Verified Release</a> (<code>#/about</code>)</strong><br />
      <sub>Interactive Fourier-Transform neighborhood SVG, award-paper style architecture &amp; landscape figures, SHA-256 verified archive download, and governance disclosures.</sub>
    </td>
  </tr>
</table>

---

## Why HigherEduGraph?

Most university course graphs stop at topic titles. When teaching, solving advanced problems, or grounding scientific AI agents, mistakes rarely happen because an agent does not know the name of a theorem — they happen because it **applies a method outside its validity conditions** or **skips a hidden mathematical prerequisite**.

<p align="center">
  <img src="web/assets/figure-architecture.png" alt="Flat topic list vs. HigherEduGraph v1.0.0 architecture" width="96%" />
  <br />
  <sub><em>Figure 1. Grounded prerequisite DAGs and first-class method boundaries prevent silent misapplication across Web Atlas, CLI, MCP, and SDKs (v1.1.0; automated_reviewed, human_verified = 0; includes bundled penguin illustrations).</em></sub>
</p>

HigherEduGraph v1.1.0 addresses this with five core design choices:

1. **Method Boundaries, Counterexamples & AI Tutor Self-Checks**: Every one of the `11,110` structured keypoints carries `applicability_conditions`, `boundary_assumptions`, `pitfall`, and `counterexample_or_nonexample`, plus `140` flagship hub concepts with discriminative `diagnostic_question` prompts for AI tutoring.
2. **Strict Separation of Hard DAG vs. Recommended Edges**: `4,297` hard prerequisites form a verified **0-cycle DAG** for topological study planning and root-gap diagnosis; `302` recommended edges remain separate so learning paths never loop or conflate mandatory foundations with optional links.
3. **Explicit Cross-Discipline Bridges**: `185` directed cross-discipline bridges (**`14` hard + `171` recommended**) trace how foundational math and physics underpin engineering, life sciences, medicine, economics/finance, and law.
4. **Tiered Evidence & Open License Separation**: `327` curated works explicitly distinguish `16` CC BY / CC BY-SA open textbooks & arXiv graduate lecture notes (`open_oer`) from commercial classics (`copyright_metadata_only` · `canonical_reference`, including `50` Chinese university classics), paired with `24` verified public course/OER section anchors (`syllabus_anchored`) and China MOE / ISCED-F catalog alignment.
5. **Browser-Local Expert Review Queue & Zero External Dependencies**: Built-in local review queue lets domain experts audit concepts and export pre-filled GitHub Issues to advance `human_verified` cleanly. The entire runtime needs **zero npm/pip installs** and ships with strict Content-Security-Policy (CSP).

---

## Quickstart (30 Seconds, Zero Install)

Requires **Node.js `>= 20.11`** (and optionally Python `>= 3.10` for the Python SDK).

### 1. Run your first query right away
```bash
# Audit validity conditions, boundary assumptions, pitfalls & counterexamples
npm run --silent query -- boundaries "中心极限定理"

# Bilingual BM25 + exact/alias concept search
npm run --silent query -- search "Fourier Transform"

# Generate an acyclic Hard-DAG learning path
npm run --silent query -- path "view.mathematics.fourier-transform"

# Diagnose shared unmet prerequisite roots across multiple target concepts
npm run --silent query -- gaps view.mathematics.heat-equation view.mathematics.wave-equation
```

### 2. Launch the Interactive Web Atlas locally
```bash
npm run build   # builds dist/ and runs strict public allowlist & zero-leak check
npm run serve   # serves http://127.0.0.1:4174/HigherEduGraph/
```

### 3. Use via Node.js or Python SDK (stdlib only)
```bash
node examples/query.mjs
python3 examples/query.py
```

```python
from python.higher_edugraph import HigherEduGraph

g = HigherEduGraph.load()
hits = g.search("Fourier Transform", limit=3)
steps = g.learning_path("view.mathematics.fourier-transform")
print(len(steps), [s["local_name_zh"] for s in steps[-3:]])
```

---

## Connect to Claude Code & Codex (MCP + Agent Skills)

HigherEduGraph ships with a **zero-dependency JSON-RPC 2.0 stdio MCP server** (`scripts/mcp.mjs`) and **3 ready-to-use Agent Skills** (`skills/`).

### Preview or Apply Configuration Safely
`setup:agent` is **dry-run by default** and never modifies your environment unless you explicitly pass `--write`:

```bash
# Print ready-to-copy JSON (.mcp.json) and TOML (~/.codex/config.toml)
npm run setup:agent -- --print-config

# Or write project .mcp.json / install bundled skills explicitly:
npm run setup:agent -- --project --write
npm run setup:agent -- --claude --write
npm run setup:agent -- --codex --write
```

### 5 MCP Tools Exposed by `scripts/mcp.mjs`

| MCP Tool | Purpose |
|---|---|
| `heg_search` | Bilingual BM25 + alias search across 3,675 concepts (filterable by discipline & tier) |
| `heg_get_concept` | Fetch full concept metadata, keypoints, hard/recommended prereqs, successors & textbook guides |
| `heg_check_boundaries` | Extract applicability conditions, boundary assumptions, pitfalls & counterexamples (abstains on unknown concepts) |
| `heg_learning_path` | Compute deterministic acyclic topological study sequence on the 4,288 hard-DAG edges |
| `heg_diagnose_gaps` | Rank shared unmet prerequisite roots across multiple struggling target concepts |

### 3 Bundled Agent Skills (`skills/`)
- [`skills/higher-edugraph/SKILL.md`](skills/higher-edugraph/SKILL.md) — General HigherEduGraph workflow, hard vs. recommended discipline, and citation/verification honesty rules.
- [`skills/higher-ed-boundary-audit/SKILL.md`](skills/higher-ed-boundary-audit/SKILL.md) — Audit derivations, proofs, and claims against method validity conditions and counterexamples.
- [`skills/higher-ed-prereq-planner/SKILL.md`](skills/higher-ed-prereq-planner/SKILL.md) — Plan personalized multi-week study sequences and diagnose shared foundational gaps.

### Example Prompts Once Connected
> *"Before I apply the Central Limit Theorem to a Binomial(30, 0.001) tail probability, call `heg_check_boundaries` to verify the validity conditions and check whether n=30 is sufficient."*

> *"I'm struggling with both the Heat Equation and Wave Equation even though I know single-variable derivatives. Use `heg_diagnose_gaps` and `heg_learning_path` to identify my shared unmet roots and build a topological catch-up order."*

---

## Reproducible Higher-Ed Use Cases & Contract Self-Check

See [`docs/USE_CASES.md`](docs/USE_CASES.md) for **3 fully reproducible higher-education workflows** with exact CLI commands and real captured outputs (no LLM API keys required):
1. **Method Applicability & Counterexample Audit** — disproving the *"n ≥ 30 always guarantees CLT accuracy"* misconception with an explicit Binomial(30, 0.001) failure case.
2. **Acyclic Hard-DAG Prerequisite Path** — 10-step mandatory path into `view.mathematics.fourier-transform` plus cross-discipline downstream reach into Economics/Finance, Mechanical Engineering, Medicine, and Physics.
3. **Multi-Target Shared Root-Gap Diagnosis** — pruning 6 mastered calculus concepts to isolate the 3 shared `[UNMET ROOT]` prerequisites blocking both Heat and Wave Equations.

Run the built-in deterministic contract self-check (verifies structure, hard/recommended separation, cross-discipline bridge accounting, unknown-concept abstention, and governance metadata):
```bash
npm run eval -- --self-check   # 7/7 deterministic contract checks passed
npm run verify                 # build + unit/MCP/parity tests + eval + allowlist audit
```

---

## Dataset Scale & Discipline Coverage (`v1.1.0`)

<p align="center">
  <img src="web/assets/figure-landscape.png" alt="Ten-discipline academic tier distribution and 185 cross-discipline prerequisite bridges" width="96%" />
  <br />
  <sub><em>Figure 2. Ten university disciplines span four academic tiers and connect through 185 directed cross-discipline bridges (14 hard + 171 recommended; Mathematics supplies 137 of 185).</em></sub>
</p>

| Metric | Value | Notes |
|---|---:|---|
| Disciplines | **10** | Aligned with China MOE 14-Category & UNESCO ISCED-F (`catalog_alignment.json`) |
| Canonical Branches | **123** | Normalized university/graduate subfields |
| Concept Views | **3,681** | 4 tiers: `undergrad_intro` (577), `undergrad_core` (2,031), `grad_foundational` (811), `research_bridge` (262) |
| Structured KeyPoints | **11,110** | All carry conditions, boundary assumptions, pitfalls & counterexamples; **140** concepts include AI Tutor `diagnostic_question` |
| Prerequisite Edges | **4,599** | **`4,297` hard prerequisites (verified 0 cycles)** + **`302` recommended edges** (kept strictly separate) |
| Cross-Discipline Bridges | **185** | **`14` hard bridges** + **`171` recommended bridges** |
| Textbooks & OER Guides | **327** | **50** Chinese classics + **16** CC BY/CC BY-SA `open_oer` works (OpenStax / arXiv / Wikibooks) + **24** `syllabus_anchored` public course links |

| Discipline | Branches | Concepts | KeyPoints | Textbooks |
|---|---:|---:|---:|---:|
| Mathematics (`mathematics`) | 15 | 480 | 1,487 | 57 |
| Biology (`biology`) | 12 | 370 | 1,111 | 29 |
| Medicine (`medicine`) | 12 | 366 | 1,101 | 28 |
| Physics (`physics`) | 12 | 366 | 1,104 | 33 |
| Law (`law`) | 12 | 361 | 1,083 | 27 |
| Mechanical Engineering (`mechanical-engineering`) | 12 | 357 | 1,075 | 31 |
| Electrical Engineering (`electrical-engineering`) | 12 | 352 | 1,059 | 33 |
| Computer Science (`computer-science`) | 12 | 349 | 1,050 | 32 |
| Economics & Finance (`economics-finance`) | 12 | 343 | 1,029 | 28 |
| Chemistry (`chemistry`) | 12 | 337 | 1,011 | 29 |

---

## Honest Governance & Public Hygiene

- **Automated Review (`human_verified = 0`)**: Every concept view and keypoint passed automated schema validation, 0-cycle hard-DAG verification, and multi-model consistency audits, but **independent human subject-matter expert sign-off has not yet been performed**. This status is disclosed explicitly in `DATA_CARD.md`, every CLI/MCP JSON response, and every concept card in the web explorer.
- **No Fabricated Citations**: All textbook links are thematic guides (`canonical_reference`) pointing only to the 286 curated works in `textbooks_registry.json`.
- **Clean Public Release Only**: Contains only the sanitized v1.0.0 graph (`data/open/v1.0.0/` and SHA-256 verified `data/higher-edugraph-v1.0.0.tar.gz`) and zero-dep explorer/CLI/MCP/SDK code. No internal crawls, private benchmarks, or operational logs are included — verified automatically by `npm run audit:site`.

See [`DATA_CARD.md`](DATA_CARD.md) for full provenance, schema details, and known limitations.

---

## Contributing, License & Citation

- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md) (especially human expert verification and boundary/counterexample refinement). Coding agents modifying this repository should read [`AGENTS.md`](AGENTS.md).
- **Code License**: [Apache License 2.0](LICENSE)
- **Data License**: [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](LICENSE-DATA)
- **Citation**: See [`CITATION.cff`](CITATION.cff).

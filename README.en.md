<p align="center">
  <img src="docs/assets/higher-edugraph-banner.svg" alt="HigherEduGraph — Open Ten-Discipline Higher Education Knowledge Atlas" width="100%" />
</p>

<p align="center">
  <strong>Open ten-discipline university &amp; graduate knowledge graph with an acyclic prerequisite DAG, explicit method applicability boundaries, pitfalls &amp; counterexamples, interactive web atlas, zero-dep CLI/MCP server, and Python/Node SDKs.</strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="https://img.shields.io/badge/Live_Atlas-openraiser.github.io/HigherEduGraph-286b62?style=flat-square" alt="Live Interactive Atlas" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/release-v1.2.0-1f554e?style=flat-square" alt="Release v1.2.0" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/dependencies-0_external-286b62?style=flat-square" alt="Zero External Dependencies" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-Apache_2.0-315f80?style=flat-square" alt="Code Apache 2.0" /></a>
  <a href="LICENSE-DATA"><img src="https://img.shields.io/badge/data-CC_BY--SA_4.0-a85a23?style=flat-square" alt="Data CC BY-SA 4.0" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/human__verified-0_(automated__reviewed)-6c7f7a?style=flat-square" alt="Governance Status" /></a>
</p>

---

## Interactive Web Atlas Preview

Explore the live **[HigherEduGraph Unified Atlas](https://openraiser.github.io/HigherEduGraph/#/overview)** online — or run `npm run serve` locally (Node.js `>= 20.11`, zero install) — to navigate from the 10-discipline cross-bridge constellation down to 123 canonical branches, 3,673 concept views (3,560 active canonical concepts), layered card-flow prerequisite DAGs, typeset formulas, method boundary/counterexample cards, authored AI Tutor self-check prompts, and a browser-local Expert Review Queue.

<table>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="docs/assets/preview-atlas-overview.webp" alt="Unified Ten-Discipline Atlas Overview" width="100%" /></a><br />
      <strong>1. <a href="https://openraiser.github.io/HigherEduGraph/#/overview">Interactive Cross-Discipline Constellation</a> (<code>#/overview</code>)</strong><br />
      <sub>10-discipline chord constellation for all 184 cross-discipline bridges (4 non-duplicated hard + 180 recommended), persistent 123-branch Spine, and 4-tier color bars.</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics"><img src="docs/assets/preview-discipline-branch.webp" alt="Discipline and Canonical Branch Drill-Down" width="100%" /></a><br />
      <strong>2. <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics">Discipline Branch Curriculum Map</a> (<code>#/discipline/mathematics</code>)</strong><br />
      <sub>Interactive 3-stage branch dependency flow SVG (hover to spotlight upstream/downstream branches), tier filtering, and one-click drill-down.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform"><img src="docs/assets/preview-concept-boundaries.webp" alt="Interactive Prerequisite DAG and Boundary/Counterexample Cards" width="100%" /></a><br />
      <strong>3. <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform">Layered Card-Flow DAG &amp; Typeset Formulas</a> (<code>#/concept/...</code>)</strong><br />
      <sub>Collision-free layered prerequisite flow (hard vs. recommended, cross-discipline badges, Focus Mode <code>F</code>) + built-in math typography &amp; boundary/counterexample cards.</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/about"><img src="docs/assets/preview-about-hero.webp" alt="Live Interactive Hero Network and Verified Download" width="100%" /></a><br />
      <strong>4. <a href="https://openraiser.github.io/HigherEduGraph/#/about">Card-Flow Hero &amp; Verified Release</a> (<code>#/about</code>)</strong><br />
      <sub>Interactive Fourier-Transform neighborhood SVG, award-paper style architecture &amp; landscape figures, SHA-256 verified archive download, and governance disclosures.</sub>
    </td>
  </tr>
</table>

---

## Use in Your AI Agent

<p>
  <img src="docs/assets/icons/claudecode-color.svg" width="18" height="18" alt="Claude Code" /> <b>Claude Code</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/codex-color.svg" width="18" height="18" alt="Codex" /> <b>Codex</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/deepseek-color.svg" width="18" height="18" alt="DSH" /> <b>DSH</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/antigravity-color.svg" width="18" height="18" alt="AGY" /> <b>AGY</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/workbuddy-color.svg" width="18" height="18" alt="WorkBuddy" /> <b>WorkBuddy</b>
</p>

Just send this prompt to your agent (requires Node.js `≥ 20.11`, no `npm install` or API key):

> Clone `https://github.com/OpenRaiser/HigherEduGraph`, set up its MCP server and skills following the repo instructions, and verify it works.

Or install manually via CLI (dry-run by default; pass `--write` to apply, or `--print-config` to print JSON/TOML):

```bash
git clone --depth 1 https://github.com/OpenRaiser/HigherEduGraph.git
npm --prefix HigherEduGraph run setup:agent -- --all --write
```

Also supports `npx skills add OpenRaiser/HigherEduGraph`, or scoped flags `--claude --write` / `--codex --write` / `--project --write`.

**5 Built-in MCP Tools**: `heg_search` · `heg_get_concept` · `heg_check_boundaries` · `heg_learning_path` · `heg_diagnose_gaps` (plus 3 bundled skills: `higher-edugraph` / `higher-ed-boundary-audit` / `higher-ed-prereq-planner`; see [MCP tools & skills](#connect-to-claude-code--codex-mcp--agent-skills) below).

**Example Prompts**:
- **Audit theorem validity conditions & counterexamples**: *"Before I apply the Central Limit Theorem to a `Binomial(30, 0.001)` tail probability, check its validity conditions, boundary assumptions, and counterexamples — explain why `n = 30` fails here and what to use instead."*
- **Diagnose shared unmet roots & plan catch-up**: *"I know single-variable calculus but am stuck on both the Heat Equation and Wave Equation. Identify the shared unmet hard prerequisite roots and generate an acyclic two-week catch-up order."*

---

## Why HigherEduGraph?

Most university course graphs stop at topic titles. When teaching, solving advanced problems, or grounding scientific AI agents, mistakes rarely happen because an agent does not know the name of a theorem — they happen because it **applies a method outside its validity conditions** or **skips a hidden mathematical prerequisite**.

<p align="center">
  <img src="web/assets/figure-architecture.webp" alt="Flat topic list vs. HigherEduGraph v1.2.0 architecture" width="96%" />
  <br />
  <sub><em>Figure 1. Grounded prerequisite DAGs and first-class method boundaries prevent silent misapplication across Web Atlas, CLI, MCP, and SDKs (v1.2.0; automated_reviewed, human_verified = 0; includes bundled penguin illustrations).</em></sub>
</p>

HigherEduGraph `v1.2.0` addresses this with five core design choices:

1. **Method Boundaries, Counterexamples & Authored AI Tutor Self-Checks**: Every one of the `11,088` structured keypoints carries `applicability_conditions`, `boundary_assumptions`, `pitfall`, and `counterexample_or_nonexample`, plus `36` hand-authored discriminative `diagnostic_question` prompts across `24` flagship concept views (`0` mechanical templates).
2. **Transitively Reduced Hard DAG vs. Recommended Edges**: `4,275` hard prerequisites form a verified **0-cycle, transitively reduced DAG** (`0` completely isolated views, `0` duplicate mandatory canonical concepts) for topological study planning and root-gap diagnosis; `303` recommended edges remain strictly separate (`0` cycles even when combined).
3. **Non-Duplicated Cross-Discipline Bridges**: `184` directed cross-discipline bridges (**`4` hard + `180` recommended**) trace how foundational math and sciences underpin engineering, life sciences, medicine, economics/finance, and law without forcing redundant external ancestors when a local treatment already exists.
4. **Tiered Evidence & Explicit Four-Class Rights Separation**: `327` closed-registry works (`295` directly cited by keypoints, `8` anchor-only primary courseware/statutes, `24` supplementary bibliography; including `49` Chinese classics) explicitly separate `3` commercially reusable `CC BY / CC BY-SA` OER works (`open_cc_by_sa`), `12` `CC BY-NC-SA` OpenStax & MIT OCW resources (`open_oer_nc`), `2` official PRC primary legislative texts (`public_statute`), and `310` `copyright_metadata_only` topic guides — paired with `24` audited public syllabus/OER/statute anchors (`syllabus_anchored`) and China MOE / ISCED-F catalog alignment.
5. **Full-Corpus Schema Gate & Zero External Dependencies**: Built-in `evaluators/run.mjs` validates every released view, keypoint, and edge against published `schema/*.schema.json` plus cross-file foreign keys, rights separation, anchor provenance, and domain regressions (`10/10` deterministic checks). Browser-local Expert Review Queue helps advance `human_verified` cleanly with **zero npm/pip installs** and strict CSP.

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
| `heg_search` | Bilingual BM25 + alias search across 3,673 concept views (filterable by discipline & tier) |
| `heg_get_concept` | Fetch full concept metadata, keypoints, hard/recommended prereqs, successors, syllabus anchors & textbook guides |
| `heg_check_boundaries` | Extract applicability conditions, boundary assumptions, pitfalls & counterexamples (abstains on unknown concepts) |
| `heg_learning_path` | Compute deterministic acyclic topological study sequence on the 4,275 hard-DAG edges |
| `heg_diagnose_gaps` | Rank shared unmet prerequisite roots across multiple struggling target concepts |

### 3 Bundled Agent Skills (`skills/`)
- [`skills/higher-edugraph/SKILL.md`](skills/higher-edugraph/SKILL.md) — General HigherEduGraph workflow, hard vs. recommended discipline, and citation/verification honesty rules.
- [`skills/higher-ed-boundary-audit/SKILL.md`](skills/higher-ed-boundary-audit/SKILL.md) — Audit derivations, proofs, and claims against method validity conditions and counterexamples.
- [`skills/higher-ed-prereq-planner/SKILL.md`](skills/higher-ed-prereq-planner/SKILL.md) — Plan personalized multi-week study sequences and diagnose shared foundational gaps.

### Example Prompts Once Connected
> *"Before I apply the Central Limit Theorem to a Binomial(30, 0.001) tail probability, call `heg_check_boundaries` to verify the validity conditions and check whether n=30 is sufficient."*

> *"I'm struggling with both the Heat Equation and Wave Equation even though I know single-variable derivatives. Use `heg_diagnose_gaps` and `heg_learning_path` to identify my shared unmet roots and build a topological catch-up order."*

---

## Reproducible Higher-Ed Use Cases & Full-Corpus Contract Self-Check

See [`docs/USE_CASES.md`](docs/USE_CASES.md) for **3 fully reproducible higher-education workflows** with exact CLI commands and real captured outputs (no LLM API keys required):
1. **Method Applicability & Counterexample Audit** — disproving the *"n ≥ 30 always guarantees CLT accuracy"* misconception with an explicit Binomial(30, 0.001) failure case.
2. **Acyclic Hard-DAG Prerequisite Path** — 10-step mandatory path into `view.mathematics.fourier-transform` plus cross-discipline downstream reach into Engineering and Physics.
3. **Multi-Target Shared Root-Gap Diagnosis** — pruning 6 mastered calculus concepts to isolate the 3 shared `[UNMET ROOT]` prerequisites blocking both Heat and Wave Equations.

Run the built-in deterministic contract, schema, and provenance self-check:
```bash
npm run eval -- --self-check   # 10/10 full-corpus schema, FK, DAG, license & regression checks passed
npm run verify                 # build + unit/MCP/parity tests + 10/10 eval + allowlist audit
```

---

## Dataset Scale & Discipline Coverage (`v1.2.0`)

<p align="center">
  <img src="web/assets/figure-landscape.webp" alt="Ten-discipline academic tier distribution and cross-discipline prerequisite bridges" width="96%" />
  <br />
  <sub><em>Figure 2. Ten university disciplines span four academic tiers and connect through 184 directed cross-discipline bridges (4 non-duplicated hard + 180 recommended).</em></sub>
</p>

| Metric | Value | Notes |
|---|---:|---|
| Disciplines | **10** | Aligned with China MOE 14-Category & UNESCO ISCED-F (`catalog_alignment.json`) |
| Canonical Branches | **123** | Normalized university/graduate subfields |
| Active Canonical Concepts | **3,560** | `211` retired historical concept keys preserved in `alias_map.json` (`0` unmarked inactive records) |
| Concept Views | **3,673** | 4 tiers: `undergrad_intro` (575), `undergrad_core` (2,028), `grad_foundational` (810), `research_bridge` (260); `0` full isolates |
| Structured KeyPoints | **11,088** | 100% carry conditions, boundaries, pitfalls & counterexamples; **36** authored AI Tutor `diagnostic_question` items across **24** views (`0` templates) |
| Prerequisite Edges | **4,578** | **`4,275` transitively reduced hard prerequisites (`0` cycles)** + **`303` recommended edges** (`0` cycles combined) |
| Cross-Discipline Bridges | **184** | **`4` non-duplicated hard bridges** + **`180` recommended bridges** |
| Textbooks, OER & Legislation | **327** | **295** cited by keypoints · **8** anchor-only · **24** supplementary (**49** Chinese classics · **3** CC BY/BY-SA · **12** CC BY-NC-SA OpenStax/MIT OCW · **2** PRC statutes) + **24** audited `syllabus_anchored` links |

| Discipline | Branches | Concept Views | KeyPoints | Registry Works |
|---|---:|---:|---:|---:|
| Mathematics (`mathematics`) | 15 | 480 | 1,487 | 56 |
| Biology (`biology`) | 12 | 369 | 1,108 | 28 |
| Physics (`physics`) | 12 | 365 | 1,101 | 33 |
| Medicine (`medicine`) | 12 | 365 | 1,098 | 29 |
| Law (`law`) | 12 | 360 | 1,082 | 27 |
| Mechanical Engineering (`mechanical-engineering`) | 12 | 357 | 1,075 | 32 |
| Electrical Engineering (`electrical-engineering`) | 12 | 350 | 1,053 | 35 |
| Computer Science (`computer-science`) | 12 | 348 | 1,047 | 30 |
| Economics & Finance (`economics-finance`) | 12 | 343 | 1,029 | 28 |
| Chemistry (`chemistry`) | 12 | 336 | 1,008 | 29 |

---

## Honest Governance & Public Hygiene

- **Automated Review (`human_verified = 0`)**: Every one of the `3,673` concept views, `11,088` keypoints, `3,560` active concepts, and `4,578` prerequisite edges passed full JSON Schema validation (`schema/*.schema.json`), cross-file foreign-key checks, 0-cycle DAG verification, and multi-model adversarial audits, but **independent human subject-matter expert sign-off has not yet been performed**. This status is disclosed explicitly in `DATA_CARD.md`, every CLI/MCP JSON response, and every concept card in the web explorer.
- **No Fabricated Citations or Misattributed Licenses**: All keypoint references carry explicit `citation_level: "canonical_reference"` pointing strictly to the `327` closed-registry works (`295` cited directly); open resources distinguish `CC BY / CC BY-SA` (`3`) from `CC BY-NC-SA` (`12`) and primary PRC legislation (`2`).
- **Clean Public Release Only**: Contains only the sanitized `v1.2.0` graph (`data/open/v1.2.0/` and SHA-256 verified `data/higher-edugraph-v1.2.0.tar.gz`) and zero-dep explorer/CLI/MCP/SDK code. No internal crawls, private benchmarks, or operational logs are included — verified automatically by `npm run audit:site`.

See [`DATA_CARD.md`](DATA_CARD.md) for full provenance, schema details, and known limitations.

---

## Contributing, License & Citation

- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md) (especially human expert verification and boundary/counterexample refinement). Coding agents modifying this repository should read [`AGENTS.md`](AGENTS.md).
- **Code License**: [Apache License 2.0](LICENSE)
- **Data License**: [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](LICENSE-DATA)
- **Citation**: See [`CITATION.cff`](CITATION.cff).

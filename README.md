# HigherEduGraph

**HigherEduGraph** is an open, ten-discipline higher education knowledge graph and zero-dependency static explorer designed for curriculum planning, retrieval-augmented teaching agents, and structured scientific reasoning.

![HigherEduGraph Four-Layer Architecture](web/assets/figure-architecture.png)

## Highlights (`v1.0.0`)

| Metric | Value | Notes |
|---|---:|---|
| **Disciplines** | **10** | Mathematics, Physics, CS, EE, ME, Chemistry, Biology, Medicine, Econ-Finance, Law |
| **Canonical Branches** | **123** | 15 in Mathematics + 12 in each of the other 9 disciplines |
| **Concept Views** | **3,675** | 4 academic tiers (`undergrad_intro` 573 · `undergrad_core` 2,029 · `grad_foundational` 811 · `research_bridge` 262) |
| **Structured KeyPoints** | **11,092** | Textbook-grade definitions/formulas/mechanisms with applicability conditions, boundary assumptions, pitfalls & counterexamples |
| **Prerequisite Edges** | **4,590** | **4,288** hard prerequisites (**0 cycles** verified) + **302** recommended edges, including **184** cross-discipline bridges |
| **Classic Textbooks** | **286** | Closed reference registry (`canonical_reference` topic guides; zero fabricated page/theorem numbers) |
| **Lossless Merges** | **116** | Synonymous/fragment views redirected via `alias_map.json` |

![Ten-Discipline Landscape & Cross-Discipline Prerequisite Bridges](web/assets/figure-landscape.png)

## Quickstart: Static Web Explorer

Requires **Node.js >= 20.11** and `tar`. **Zero npm dependencies** need to be installed.

```sh
npm run build
npm test
npm run dev
```

Then open <http://127.0.0.1:4174/HigherEduGraph/>. (Serve over HTTP rather than double-clicking `index.html` so the browser can fetch JSON shards.)

### Explorer Features
- **Instant BM25 Bilingual Search** (`/` shortcut): search all 3,675 concepts by Chinese name, English name, canonical branch, or merged aliases, filtered across 10 disciplines and 4 academic tiers.
- **123-Branch Hierarchical Directory**: browse concepts grouped by discipline and canonical sub-branch.
- **Interactive SVG Prerequisite Network**: expand 1–3 hops of prerequisites/successors, toggle `强先修 + 推荐` vs `仅强先修 DAG`, highlight **184 cross-discipline bridges**, drag nodes, zoom/pan, and inspect edge rationales.
- **286 Classic Textbooks Directory**: explore closed-registry reference works by discipline & branch and jump directly to linked concepts.
- **Topological Learning Path Planner**: generate a feasible dependency ordering along the hard-prerequisite DAG for any target concept; mastered checkboxes persist locally in `localStorage` and automatically prune upstream prerequisites.
- **Permanent Hash Links, JSON Export & Verified Downloads**: copy deep links (`#/explore?node=...`), export any single concept with keypoints and neighbors as JSON, or download `higher-edugraph-v1.0.0.tar.gz` with its SHA-256 checksum.

## Quickstart: Python Reader (Stdlib Only)

```python
from python.higher_edugraph import HigherEduGraph

# Load directly from the unpacked directory or the compressed .tar.gz release
g = HigherEduGraph.load("data/higher-edugraph-v1.0.0.tar.gz")
print(g.summary())

# Search concepts
hits = g.search("傅里叶变换", discipline="mathematics")
view = hits[0]
print(view["view_id"], view["local_name_zh"], view["tier"])

# Inspect textbook-grade keypoints (with applicability conditions, pitfalls & counterexamples)
for kp in g.get_keypoints(view["view_id"]):
    print("-", kp["title"], "| Pitfall:", kp.get("pitfall", ""))

# Compute topological hard-prerequisite learning path
for step in g.learning_path(view["view_id"]):
    print(f"  [{step['discipline']}] {step['local_name_zh']} ({step['tier']})")
```

## Repository Structure

```text
data/
  higher-edugraph-v1.0.0.tar.gz         # Verified public release archive (6.4 MB)
  higher-edugraph-v1.0.0.tar.gz.sha256  # SHA-256 integrity checksum
  open/v1.0.0/                          # Auto-unpacked on build (gitignored)
web/                                    # Static Explorer HTML/CSS/ESM + core BM25 & figures
python/                                 # Zero-dependency Python reader
schema/                                 # JSON Schema contracts for public records
scripts/                                # Build, strict allowlist site audit, local preview
tests/                                  # Real-data search, DAG, learning-path & audit tests
.github/workflows/pages.yml             # Ready-to-enable GitHub Pages deployment workflow
DATA_CARD.md                            # Complete dataset counts, schema & governance notes
LICENSE / LICENSE-DATA                  # Apache 2.0 (code) / CC BY-SA 4.0 (data)
```

## Deploying to GitHub Pages (When Ready)

This repository is prepared locally without any remote configured yet. When you are ready to publish:

1. Push `main` to your GitHub repository.
2. Under **Settings → Pages → Source**, choose **GitHub Actions**.
3. Run the **Build & Deploy HigherEduGraph Explorer** workflow (`.github/workflows/pages.yml`). It verifies checksums, runs `npm run build`, `npm test`, and `npm run audit:site` before publishing `dist/`.

All web asset links use relative paths and hash routing (`#/explore`, `#/about`), so the site works seamlessly at both root domains and GitHub Pages project subpaths.

## Honest Scope & Data Governance

- **No private or production artifacts**: Internal pipeline logs, crawl traces, model evaluation caches, and downstream synthetic benchmarks are excluded from this open release.
- **Review status (`human_verified = 0`)**: Every concept view, keypoint, and prerequisite edge passed automated schema validation, global hard-DAG acyclicity checks (`0` cycles), closed-registry textbook checks, and multi-model consistency checks. Independent human domain-expert sign-off has **not** been conducted.
- **Textbook citation boundary**: All references use `citation_level = "canonical_reference"` — topic-level pointers to 286 classic textbooks with zero fabricated page numbers, theorem numbers, or statutory article numbers.
- **Learning paths**: Prerequisite orderings reflect conceptual dependency structure on the hard DAG and do not guarantee institutional course equivalence or causal learning gains.

See [`DATA_CARD.md`](DATA_CARD.md) for detailed counts and field definitions.

## License

- **Code** (`web/`, `scripts/`, `python/`, `tests/`, `schema/`): [Apache License 2.0](LICENSE)
- **Public Dataset** (`data/higher-edugraph-v1.0.0.tar.gz`): [CC BY-SA 4.0](LICENSE-DATA)

## Citation

```bibtex
@misc{higheredugraph2026,
  title  = {HigherEduGraph: A Ten-Discipline Higher Education Knowledge Graph and Prerequisite DAG},
  year   = {2026},
  note   = {Public Dataset Release v1.0.0 (CC BY-SA 4.0) and Static Explorer (Apache 2.0)}
}
```

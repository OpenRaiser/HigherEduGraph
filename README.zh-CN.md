<p align="center">
  <img src="docs/assets/higher-edugraph-banner-zh.svg" alt="HigherEduGraph — 开源十学科高等教育知识图谱底座" width="100%" />
</p>

<p align="center">
  <strong>面向高校与研究生教学、知识检索及科学推理 Agent 的开源十学科知识图谱：零环强先修 DAG、显式方法适用边界与反例、交互式网页全景、零依赖 CLI / MCP 服务与 Python / Node SDK。</strong>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="https://img.shields.io/badge/在线知识全景-openraiser.github.io/HigherEduGraph-286b62?style=flat-square" alt="在线知识全景" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/版本-v1.1.0-1f554e?style=flat-square" alt="版本 v1.1.0" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/外部依赖-0_依赖-286b62?style=flat-square" alt="零外部依赖" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/代码许可-Apache_2.0-315f80?style=flat-square" alt="代码许可 Apache 2.0" /></a>
  <a href="LICENSE-DATA"><img src="https://img.shields.io/badge/数据许可-CC_BY--SA_4.0-a85a23?style=flat-square" alt="数据许可 CC BY-SA 4.0" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/human__verified-0_(自动审计)-6c7f7a?style=flat-square" alt="治理口径" /></a>
</p>

---

## 交互式全层级知识全景预览

直接在线体验 **[HigherEduGraph 全层级知识全景](https://openraiser.github.io/HigherEduGraph/#/overview)**，或本机运行 `npm run serve`（仅需 Node.js `>= 20.11`，无需 `npm install`），即可从十学科跨科先修星图一路下钻至 123 个规范分支、3,681 个概念视图、分层卡片流 DAG、数学公式排版、方法适用边界 / 反例卡片、AI Tutor 自检提问与本地专家复核清单。

<table>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="docs/assets/preview-atlas-overview.png" alt="全十科知识全景视图" width="100%" /></a><br />
      <strong>1. <a href="https://openraiser.github.io/HigherEduGraph/#/overview">十学科跨科先修星图</a>（<code>#/overview</code>）</strong><br />
      <sub>交互式十学科跨科流向星图（184 条桥：13 强 + 171 推荐）、右侧实时桥边检视面板、左侧 123 分支大纲与四层级比例彩条。</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics"><img src="docs/assets/preview-discipline-branch.png" alt="学科与规范分支下钻视图" width="100%" /></a><br />
      <strong>2. <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics">学科内分支先修脉络图</a>（<code>#/discipline/mathematics</code>）</strong><br />
      <sub>三阶段分支课程先修流向 SVG（悬停高亮上下游分支）、四学术层级筛选与一键下钻。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform"><img src="docs/assets/preview-concept-boundaries.png" alt="交互式先修 DAG 与方法适用边界反例面板" width="100%" /></a><br />
      <strong>3. <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform">分层卡片流 DAG 与公式排版</a>（<code>#/concept/...</code>）</strong><br />
      <sub>零重叠分层卡片流 DAG（实线强先修 / 虚线推荐 / 跨科桥学科徽章 / 快捷键 <code>F</code> 专注）+ 内置数学公式排版与边界反例卡片。</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/about"><img src="docs/assets/preview-about-hero.png" alt="真实子图 Hero 与可校验下载页" width="100%" /></a><br />
      <strong>4. <a href="https://openraiser.github.io/HigherEduGraph/#/about">卡片流 Hero 与治理下载页</a>（<code>#/about</code>）</strong><br />
      <sub>以傅里叶变换为中心的交互式卡片流邻域 SVG、论文级架构与分布配图、SHA-256 校验数据包下载与透明治理说明。</sub>
    </td>
  </tr>
</table>

---

## 为什么做 HigherEduGraph？

传统高校课程图谱往往只停留在“概念名称 + 章节目录”。但在大学教学、科研推导与大模型推理中，真正的错误很少源于“没听过某个定理的名字”，而往往源于**越过方法的适用条件盲目套用**，或**漏掉了底层的隐性先修依赖**。

<p align="center">
  <img src="web/assets/figure-architecture.png" alt="平铺大纲与 HigherEduGraph v1.0.0 四层架构对比图" width="96%" />
  <br />
  <sub><em>Figure 1. 零环强先修 DAG 与一级方法适用边界防止静默误用：对比传统平铺大纲与 HigherEduGraph v1.1.0 跨 Web Atlas / CLI / MCP / SDK 的结构化运行时（automated_reviewed，human_verified = 0；含企鹅示意插画）。</em></sub>
</p>

HigherEduGraph v1.1.0 围绕五个核心设计展开：

1. **一级方法边界、反例与 AI Tutor 区分性自检提问**：全部 `11,110` 条结构化要点均显式附带 `applicability_conditions`、`boundary_assumptions`、`pitfall` 与 `counterexample_or_nonexample`，并在 `140` 个核心枢纽概念上补充区分性自检一问（`diagnostic_question`）。
2. **严格分离“零环强先修 DAG”与“推荐关联”**：`4,297` 条强先修边经验证**严格 0 环**，用于拓扑学习路径规划与根因诊断；`302` 条推荐边单独存放，绝不污染必学先修顺序。
3. **显式刻画跨学科先修桥**：`185` 条跨学科定向桥（**`14` 条强先修桥 + `171` 条推荐跨科桥**），清晰呈现基础科学向工程、生命医学、经济金融与法学的支撑脉络。
4. **证据分层与开放版权细分**：`327` 本闭集书目严格区分 **`16` 份 CC BY / CC BY-SA 开放教材与 arXiv 研究生前沿讲义（`open_oer`）**与**经典商业书目元数据（`copyright_metadata_only` · `canonical_reference`，含 `50` 本中文高校经典教材）**，并与 **`24` 条公开高校大纲/OER 实证章节锚点（`syllabus_anchored`）**及教育部/ISCED-F 目录映射独立维护。
5. **网页端本地「复核清单」+ 严格 CSP + 零外部依赖**：学者浏览任意概念均可一键加入本地复核队列并导出 JSON 或预填 GitHub Issue，推动 `human_verified` 透明演进；全栈零第三方依赖。

---

## 30 秒快速上手（零安装）

仅需 **Node.js `>= 20.11`**（使用 Python SDK 时需 Python `>= 3.10`）。

### 1. 第一条命令直接拿到真实结果
```bash
# 审查“中心极限定理”的适用条件、边界假设、常见误区与反例
npm run --silent query -- boundaries "中心极限定理"

# 中英双语 BM25 + 别名概念检索
npm run --silent query -- search "傅里叶变换"

# 沿 4,288 条零环强先修 DAG 生成可行补学路径
npm run --silent query -- path "view.mathematics.fourier-transform"

# 多目标卡点共享根因诊断（同时卡在热传导方程与波动方程）
npm run --silent query -- gaps view.mathematics.heat-equation view.mathematics.wave-equation
```

### 2. 本地启动交互式全层级知识全景
```bash
npm run build   # 构建 dist/ 并自动执行公开白名单与零泄漏审计
npm run serve   # 启动预览：http://127.0.0.1:4174/HigherEduGraph/
```

### 3. Node.js / Python SDK 直接调用（纯标准库）
```bash
node examples/query.mjs
python3 examples/query.py
```

```python
from python.higher_edugraph import HigherEduGraph

g = HigherEduGraph.load()
hits = g.search("傅里叶变换", limit=3)
steps = g.learning_path("view.mathematics.fourier-transform")
print(len(steps), [s["local_name_zh"] for s in steps[-3:]])
```

---

## 接入 Claude Code 与 Codex（MCP + Agent Skills）

本仓内置**零依赖 JSON-RPC 2.0 stdio MCP 服务**（`scripts/mcp.mjs`）与 **3 个开箱即用的 Agent Skills**（`skills/`）。

### 安全预览与写入配置
`setup:agent` 默认处于 **dry-run 只读预览模式**，仅在显式传入 `--write` 时才会写入配置文件：

```bash
# 打印可直接复制的 .mcp.json（Claude Code）与 ~/.codex/config.toml（Codex）配置
npm run setup:agent -- --print-config

# 或显式一键写入项目配置 / 安装内置技能：
npm run setup:agent -- --project --write
npm run setup:agent -- --claude --write
npm run setup:agent -- --codex --write
```

### `scripts/mcp.mjs` 暴露的 5 个 MCP 工具

| MCP 工具 | 能力说明 |
|---|---|
| `heg_search` | 3,675 概念中英双语 BM25 + 别名检索（支持按学科与学术层级过滤） |
| `heg_get_concept` | 读取完整概念详情、要点、强先修 / 推荐前置、后继延伸与闭集教材导读 |
| `heg_check_boundaries` | 提取方法适用条件、边界假设、常见误区与反例（对未知概念明确拒答，不编造） |
| `heg_learning_path` | 基于 4,288 条零环强先修 DAG 生成确定性拓扑学习序列（推荐边独立展示） |
| `heg_diagnose_gaps` | 跨多个卡点概念溯源共享未掌握根前置，按覆盖率与跳数排序 |

### 3 个内置 Agent Skills（`skills/`）
- [`skills/higher-edugraph/SKILL.md`](skills/higher-edugraph/SKILL.md) — HigherEduGraph 通用工作流、强先修/推荐边区分规范与 `human_verified = 0` 诚实披露要求。
- [`skills/higher-ed-boundary-audit/SKILL.md`](skills/higher-ed-boundary-audit/SKILL.md) — 面向公式推导、证明与解题步骤的方法适用条件与反例审计流程。
- [`skills/higher-ed-prereq-planner/SKILL.md`](skills/higher-ed-prereq-planner/SKILL.md) — 面向高校课程与科研入门的个性化先修路径规划与共享薄弱点诊断。

### 接入后的典型提问示例
> *“我想用中心极限定理近似 Binomial(30, 0.001) 的尾部概率，请先调用 `heg_check_boundaries` 核对适用条件，看看 n=30 是否真的足够。”*

> *“我已经掌握一元函数求导，但同时卡在热传导方程和波动方程上。请用 `heg_diagnose_gaps` 和 `heg_learning_path` 找出我共同缺失的根前置，并给出无环补学顺序。”*

---

## 3 个可复现高校任务与契约自检

详见 [`docs/USE_CASES.md`](docs/USE_CASES.md)，全部任务**无需任何大模型 API Key**，可直接在本机复现并核对真实输出：
1. **方法边界与反例审计** — 以 Binomial(30, 0.001) 具体失效情形（真实概率 ≈ 0.970 vs 正态近似 ≈ 0.431）戳破“$n \ge 30$ 必然精准”的常见误区。
2. **零环强先修路径与跨科映射** — 从微积分基础到 `view.mathematics.fourier-transform` 的 10 步严格拓扑补学序，并展示其通向经济金融、机械工程、医学与物理的跨学科延伸。
3. **多目标共享根因诊断** — 剔除 6 个已掌握微积分前置后，精准定位同时阻塞热传导方程与波动方程的 3 个共享 `[UNMET ROOT]` 根概念。

一键运行内置确定性契约自检与全量验证：
```bash
npm run eval -- --self-check   # 7/7 确定性结构、OER/锚点、拒答与治理契约通过
npm run verify                 # 构建 + 单元/MCP/跨端一致测试 + 自检 + 白名单审计
```

---

## 数据规模与十学科分布（`v1.1.0`）

<p align="center">
  <img src="web/assets/figure-landscape.png" alt="十学科四层级分布与 185 条跨学科先修桥气泡矩阵" width="96%" />
  <br />
  <sub><em>Figure 2. 十个高校学科在四个学术层级的分布与 185 条跨学科定向先修桥（14 条含强先修桥 + 171 条推荐桥，数学对外支撑 137 条）。</em></sub>
</p>

| 指标 | 数值 | 说明 |
|---|---:|---|
| 覆盖学科 | **10** | 已对齐中国教育部 14 门类与 UNESCO ISCED-F（`catalog_alignment.json`） |
| 规范二级分支 | **123** | 标准化高校学科分支 |
| 精修概念视图 | **3,681** | 四级学术层级：本科入门（577）、本科核心（2,031）、研究生基础（811）、研究衔接（262） |
| 结构化要点 | **11,110** | 全量包含适用条件、边界假设、误区与反例；**140** 个枢纽概念附 AI Tutor 区分性自检提问 |
| 先修关系边 | **4,599** | **`4,297` 条强先修边（严格 0 环）** + **`302` 条推荐边**（独立区分） |
| 跨学科先修桥 | **185** | **`14` 条强先修桥** + **`171` 条推荐跨科桥** |
| 经典与开放教材 | **327** | 含 **50** 本中文经典教材、**16** 份 CC BY / CC BY-SA 开放教材与 arXiv 讲义（`open_oer`）及 **24** 条公开大纲实证锚点（`syllabus_anchored`） |

| 学科 | 规范分支 | 概念视图 | 结构化要点 | 教材与 OER |
|---|---:|---:|---:|---:|
| 数学（`mathematics`） | 15 | 480 | 1,487 | 57 |
| 生物学（`biology`） | 12 | 370 | 1,111 | 29 |
| 医学（`medicine`） | 12 | 366 | 1,101 | 28 |
| 物理（`physics`） | 12 | 366 | 1,104 | 33 |
| 法学（`law`） | 12 | 361 | 1,083 | 27 |
| 机械工程（`mechanical-engineering`） | 12 | 357 | 1,075 | 31 |
| 电气工程（`electrical-engineering`） | 12 | 352 | 1,059 | 33 |
| 计算机（`computer-science`） | 12 | 349 | 1,050 | 32 |
| 经济金融（`economics-finance`） | 12 | 343 | 1,029 | 28 |
| 化学（`chemistry`） | 12 | 337 | 1,011 | 29 |

---

## 诚实治理与公开包纯净度保证

- **自动审计阶段（`human_verified = 0`）**：全部 3,675 个概念与 11,092 条要点均已通过结构 Schema 校验、0 环强先修检查与多模型一致性审计，但**尚未开展独立学科专家人工签审**。该口径在 `DATA_CARD.md`、CLI/MCP 返回字段及网页每个概念卡片中均显式呈现。
- **严禁伪造精细引用**：所有教材引用仅来自 286 本闭集书目并限定为 `canonical_reference` 主题导读，不编造页码、定理号或法条编号。
- **严格零生产数据泄漏**：本仓仅包含清洗后的 v1.0.0 公开图谱（`data/open/v1.0.0/` 与 SHA-256 校验归档 `data/higher-edugraph-v1.0.0.tar.gz`）及零依赖工具源码，不含任何内部爬取数据、私有评测集或生产日志，并由 `npm run audit:site` 持续把关。

完整字段定义、来源说明与已知边界请查阅 [`DATA_CARD.md`](DATA_CARD.md)。

---

## 参与贡献、许可协议与引用

- **贡献指南**：见 [`CONTRIBUTING.md`](CONTRIBUTING.md)（尤其欢迎学科专家参与 `human_verified` 审校与反例完善）；参与本仓开发的编程 Agent 请参阅 [`AGENTS.md`](AGENTS.md)。
- **代码许可**：[Apache License 2.0](LICENSE)
- **数据许可**：[知识共享署名-相同方式共享 4.0 国际许可协议（CC BY-SA 4.0）](LICENSE-DATA)
- **学术引用**：见 [`CITATION.cff`](CITATION.cff)。

<p align="center">
  <img src="docs/assets/higher-edugraph-banner-zh.svg" alt="HigherEduGraph — 开源十学科高等教育知识图谱底座" width="100%" />
</p>

<p align="center">
  <strong>面向高校与研究生教学、知识检索及科学推理 Agent 的开源十学科知识图谱：零环传递约简强先修 DAG、显式方法适用边界与反例、交互式网页全景、零依赖 CLI / MCP 服务与 Python / Node SDK。</strong>
</p>

<p align="center">
  <strong>简体中文</strong> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="https://img.shields.io/badge/在线知识全景-openraiser.github.io/HigherEduGraph-286b62?style=flat-square" alt="在线知识全景" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/版本-v1.2.0-1f554e?style=flat-square" alt="版本 v1.2.0" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/外部依赖-0_依赖-286b62?style=flat-square" alt="零外部依赖" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/代码许可-Apache_2.0-315f80?style=flat-square" alt="代码许可 Apache 2.0" /></a>
  <a href="LICENSE-DATA"><img src="https://img.shields.io/badge/数据许可-CC_BY--SA_4.0-a85a23?style=flat-square" alt="数据许可 CC BY-SA 4.0" /></a>
  <a href="DATA_CARD.md"><img src="https://img.shields.io/badge/human__verified-0_(自动审计)-6c7f7a?style=flat-square" alt="治理口径" /></a>
</p>

---

## 交互式全层级知识全景预览

直接在线体验 **[HigherEduGraph 全层级知识全景](https://openraiser.github.io/HigherEduGraph/#/overview)**，或本机运行 `npm run serve`（仅需 Node.js `>= 20.11`，无需 `npm install`），即可从十学科跨科先修星图一路下钻至 123 个规范分支、3,673 个概念视图（3,560 个活跃规范概念）、分层卡片流 DAG、数学公式排版、方法适用边界 / 反例卡片、人工精校自检提问与本地专家复核清单。

<table>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/overview"><img src="docs/assets/preview-atlas-overview.webp" alt="全十科知识全景视图" width="100%" /></a><br />
      <strong>1. <a href="https://openraiser.github.io/HigherEduGraph/#/overview">十学科跨科先修星图</a>（<code>#/overview</code>）</strong><br />
      <sub>交互式十学科跨科流向星图（184 条桥：4 强 + 180 推荐）、右侧实时桥边检视面板、左侧 123 分支大纲与四层级比例彩条。</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics"><img src="docs/assets/preview-discipline-branch.webp" alt="学科与规范分支下钻视图" width="100%" /></a><br />
      <strong>2. <a href="https://openraiser.github.io/HigherEduGraph/#/discipline/mathematics">学科内分支先修脉络图</a>（<code>#/discipline/mathematics</code>）</strong><br />
      <sub>三阶段分支课程先修流向 SVG（悬停高亮上下游分支）、四学术层级筛选与一键下钻。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform"><img src="docs/assets/preview-concept-boundaries.webp" alt="交互式先修 DAG 与方法适用边界反例面板" width="100%" /></a><br />
      <strong>3. <a href="https://openraiser.github.io/HigherEduGraph/#/concept/view.mathematics.fourier-transform">分层卡片流 DAG 与公式排版</a>（<code>#/concept/...</code>）</strong><br />
      <sub>零重叠分层卡片流 DAG（实线强先修 / 虚线推荐 / 跨科桥学科徽章 / 快捷键 <code>F</code> 专注）+ 内置数学公式排版与边界反例卡片。</sub>
    </td>
    <td width="50%">
      <a href="https://openraiser.github.io/HigherEduGraph/#/about"><img src="docs/assets/preview-about-hero.webp" alt="真实子图 Hero 与可校验下载页" width="100%" /></a><br />
      <strong>4. <a href="https://openraiser.github.io/HigherEduGraph/#/about">卡片流 Hero 与治理下载页</a>（<code>#/about</code>）</strong><br />
      <sub>以傅里叶变换为中心的交互式卡片流邻域 SVG、论文级架构与分布配图、SHA-256 校验数据包下载与透明治理说明。</sub>
    </td>
  </tr>
</table>

---

## 在你的 AI 助手中使用

<p>
  <img src="docs/assets/icons/claudecode-color.svg" width="18" height="18" alt="Claude Code" /> <b>Claude Code</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/codex-color.svg" width="18" height="18" alt="Codex" /> <b>Codex</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/deepseek-color.svg" width="18" height="18" alt="DSH" /> <b>DSH</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/antigravity-color.svg" width="18" height="18" alt="AGY" /> <b>AGY</b> &nbsp;·&nbsp;
  <img src="docs/assets/icons/workbuddy-color.svg" width="18" height="18" alt="WorkBuddy" /> <b>WorkBuddy</b>
</p>

直接把下面这句话发给你的 Agent 即可自动接入（仅需 Node.js `≥ 20.11`，无需 `npm install`、免 API Key）：

> 帮我把 `https://github.com/OpenRaiser/HigherEduGraph` 克隆到本地，按仓库说明配好 MCP 和 Skills，测通后告诉我。

也可以手动命令行安装（默认 dry-run 预览，加 `--write` 写入配置，或 `--print-config` 打印 JSON/TOML）：

```bash
git clone --depth 1 https://github.com/OpenRaiser/HigherEduGraph.git
npm --prefix HigherEduGraph run setup:agent -- --all --write
```

也支持 `npx skills add OpenRaiser/HigherEduGraph`，或按需传 `--claude --write` / `--codex --write` / `--project --write`。

**内置 5 个 MCP 工具**：`heg_search` · `heg_get_concept` · `heg_check_boundaries` · `heg_learning_path` · `heg_diagnose_gaps`（另附 3 个内置技能：`higher-edugraph` / `higher-ed-boundary-audit` / `higher-ed-prereq-planner`，详见下方 [MCP 工具与技能详情](#接入-claude-code-与-codexmcp--agent-skills)）。

**示例提示词**：
- **核查定理适用边界与反例防误用**：*「我想用中心极限定理近似 `Binomial(30, 0.001)` 的尾部概率，先查一下中心极限定理的适用条件、边界假设和典型反例，告诉我 `n = 30` 在这里为什么会失效以及该换什么方法。」*
- **多目标共享根前置诊断与补学规划**：*「我已经学过一元微积分，但同时卡在热传导方程和波动方程上。帮我找出它们共同缺失的底层强先修根概念，并按零环强先修 DAG 排一份两周补学顺序。」*

---

## 为什么做 HigherEduGraph？

传统高校课程图谱往往只停留在“概念名称 + 章节目录”。但在大学教学、科研推导与大模型推理中，真正的错误很少源于“没听过某个定理的名字”，而往往源于**越过方法的适用条件盲目套用**，或**漏掉了底层的隐性先修依赖**。

<p align="center">
  <img src="web/assets/figure-architecture.webp" alt="平铺大纲与 HigherEduGraph v1.2.0 四层架构对比图" width="96%" />
  <br />
  <sub><em>Figure 1. 零环强先修 DAG 与一级方法适用边界防止静默误用：对比传统平铺大纲与 HigherEduGraph v1.2.0 跨 Web Atlas / CLI / MCP / SDK 的结构化运行时（automated_reviewed，human_verified = 0；含企鹅示意插画）。</em></sub>
</p>

HigherEduGraph `v1.2.0` 围绕五个核心设计展开：

1. **一级方法边界、反例与零模板人工精校自检提问**：全部 `11,088` 条结构化要点均显式附带 `applicability_conditions`、`boundary_assumptions`、`pitfall` 与 `counterexample_or_nonexample`，并在 `24` 个核心枢纽概念视图上提供 `36` 道人工逐条精校的区分性自检一问（`diagnostic_question`，`0` 条机械模板生成题）。
2. **传递约简零环强先修 DAG 与推荐关联严格分离**：`4,275` 条强先修边经验证**严格 0 环且完成传递约简**（`0` 个全孤立节点、`0` 个重复必学规范概念），用于拓扑学习路径规划与根因诊断；`303` 条推荐边单独存放（合并全图同样严格 0 环）。
3. **去冗余的跨学科先修桥**：`184` 条跨学科定向桥（**`4` 条无重复强先修桥 + `180` 条推荐跨科桥**），清晰呈现基础科学向工程、生命医学、经济金融与法学的支撑脉络，避免在目标学科已有本地教材视图时强塞外部冗余祖先。
4. **证据分层与四级版权许可精准拆分**：`327` 本闭集文献（`295` 本被要点直接引用、`8` 本仅作大纲/法条锚点、`24` 本补充书目；含 `49` 本中文经典教材）严格区分 **`3` 份可商用 CC BY / CC BY-SA 开放资源（`open_cc_by_sa`）**、**`12` 份 CC BY-NC-SA 的 OpenStax 教材与 MIT OCW 课程材料（`open_oer_nc`）**、**`2` 部中国官方正式法律文本（`public_statute`）**与**`310` 本经典商业书目元数据（`copyright_metadata_only` · `canonical_reference`）**，并配 **`24` 条经核实的公开大纲/OER/法条锚点（`syllabus_anchored`）**与教育部/ISCED-F 目录映射。
5. **全量 Schema 硬门禁 + 本地「复核清单」+ 零外部依赖**：内置 `evaluators/run.mjs` 对全量视图、要点、先修边逐条执行 `schema/*.schema.json` 校验、跨表外键校验、许可校验、大纲溯源校验与学科回归断言（`10/10` 门禁）；网页端内置本地复核队列并支持预填 GitHub Issue；全栈零第三方依赖。

---

## 30 秒快速上手（零安装）

仅需 **Node.js `>= 20.11`**（使用 Python SDK 时需 Python `>= 3.10`）。

### 1. 第一条命令直接拿到真实结果
```bash
# 审查“中心极限定理”的适用条件、边界假设、常见误区与反例
npm run --silent query -- boundaries "中心极限定理"

# 中英双语 BM25 + 别名概念检索
npm run --silent query -- search "傅里叶变换"

# 沿 4,275 条零环强先修 DAG 生成可行补学路径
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
| `heg_search` | 3,673 概念视图中英双语 BM25 + 别名检索（支持按学科与学术层级过滤） |
| `heg_get_concept` | 读取完整概念详情、要点、强先修 / 推荐前置、后继延伸、大纲锚点与闭集教材导读 |
| `heg_check_boundaries` | 提取方法适用条件、边界假设、常见误区与反例（对未知概念明确拒答，不编造） |
| `heg_learning_path` | 基于 4,275 条零环强先修 DAG 生成确定性拓扑学习序列（推荐边独立展示） |
| `heg_diagnose_gaps` | 跨多个卡点概念溯源共享未掌握根前置，按覆盖率与跳数排序 |

### 3 个内置 Agent Skills（`skills/`）
- [`skills/higher-edugraph/SKILL.md`](skills/higher-edugraph/SKILL.md) — HigherEduGraph 通用工作流、强先修/推荐边区分规范与 `human_verified = 0` 诚实披露要求。
- [`skills/higher-ed-boundary-audit/SKILL.md`](skills/higher-ed-boundary-audit/SKILL.md) — 面向公式推导、证明与解题步骤的方法适用条件与反例审计流程。
- [`skills/higher-ed-prereq-planner/SKILL.md`](skills/higher-ed-prereq-planner/SKILL.md) — 面向高校课程与科研入门的个性化先修路径规划与共享薄弱点诊断。

### 接入后的典型提问示例
> *“我想用中心极限定理近似 Binomial(30, 0.001) 的尾部概率，请先调用 `heg_check_boundaries` 核对适用条件，看看 n=30 是否真的足够。”*

> *“我已经掌握一元函数求导，但同时卡在热传导方程和波动方程上。请用 `heg_diagnose_gaps` 和 `heg_learning_path` 找出我共同缺失的根前置，并给出无环补学顺序。”*

---

## 3 个可复现高校任务与全量契约自检

详见 [`docs/USE_CASES.md`](docs/USE_CASES.md)，全部任务**无需任何大模型 API Key**，可直接在本机复现并核对真实输出：
1. **方法边界与反例审计** — 以 Binomial(30, 0.001) 具体失效情形（真实概率 ≈ 0.970 vs 无连续性校正正态近似 ≈ 0.431）戳破“$n \ge 30$ 必然精准”的常见误区。
2. **零环强先修路径与跨科映射** — 从微积分基础到 `view.mathematics.fourier-transform` 的 10 步严格拓扑补学序，并展示其通向工科与物理的跨学科延伸。
3. **多目标共享根因诊断** — 剔除 6 个已掌握微积分前置后，精准定位同时阻塞热传导方程与波动方程的 3 个共享 `[UNMET ROOT]` 根概念。

一键运行内置全量 Schema、外键、许可、溯源与学科回归契约自检：
```bash
npm run eval -- --self-check   # 10/10 全量 Schema、外键、零环、版权分级、大纲溯源与学科回归通过
npm run verify                 # 构建 + 单元/MCP/跨端一致测试 + 10/10 自检 + 白名单审计
```

---

## 数据规模与十学科分布（`v1.2.0`）

<p align="center">
  <img src="web/assets/figure-landscape.webp" alt="十学科四层级分布与跨学科先修桥气泡矩阵" width="96%" />
  <br />
  <sub><em>Figure 2. 十个高校学科在四个学术层级的分布与 184 条跨学科定向先修桥（4 条去冗余强先修桥 + 180 条推荐桥）。</em></sub>
</p>

| 指标 | 数值 | 说明 |
|---|---:|---|
| 覆盖学科 | **10** | 已对齐中国教育部 14 门类与 UNESCO ISCED-F（`catalog_alignment.json`） |
| 规范二级分支 | **123** | 标准化高校学科分支 |
| 活跃规范概念 | **3,560** | 另有 `211` 个历史退役概念键记录在 `alias_map.json` 中，`0` 个未标退役条目 |
| 精修概念视图 | **3,673** | 四级学术层级：本科入门（575）、本科核心（2,028）、研究生基础（810）、研究衔接（260）；`0` 个全孤立节点 |
| 结构化要点 | **11,088** | 100% 包含适用条件、边界假设、误区与反例；**24** 个枢纽概念视图附 **36** 道人工精校自检提问（`0` 模板题） |
| 先修关系边 | **4,578** | **`4,275` 条传递约简强先修边（严格 0 环）** + **`303` 条推荐边**（合并全图同样 0 环） |
| 跨学科先修桥 | **184** | **`4` 条去冗余强先修桥** + **`180` 条推荐跨科桥** |
| 经典与开放文献 | **327** | **295** 本被要点引用 · **8** 本锚点专用 · **24** 本补充书目（含 **49** 本中文经典、**3** 份 CC BY/BY-SA、**12** 份 CC BY-NC-SA OpenStax/MIT OCW、**2** 部中国官方正式法律文本）+ **24** 条核验锚点（`syllabus_anchored`） |

| 学科 | 规范分支 | 概念视图 | 结构化要点 | 登记文献 |
|---|---:|---:|---:|---:|
| 数学（`mathematics`） | 15 | 480 | 1,487 | 56 |
| 生物学（`biology`） | 12 | 369 | 1,108 | 28 |
| 物理（`physics`） | 12 | 365 | 1,101 | 33 |
| 医学（`medicine`） | 12 | 365 | 1,098 | 29 |
| 法学（`law`） | 12 | 360 | 1,082 | 27 |
| 机械工程（`mechanical-engineering`） | 12 | 357 | 1,075 | 32 |
| 电气工程（`electrical-engineering`） | 12 | 350 | 1,053 | 35 |
| 计算机（`computer-science`） | 12 | 348 | 1,047 | 30 |
| 经济金融（`economics-finance`） | 12 | 343 | 1,029 | 28 |
| 化学（`chemistry`） | 12 | 336 | 1,008 | 29 |

---

## 诚实治理与公开包纯净度保证

- **自动审计阶段（`human_verified = 0`）**：全部 3,673 个概念视图、3,560 个活跃规范概念、11,088 条要点与 4,578 条先修边均已通过全量 JSON Schema 校验（`schema/*.schema.json`）、跨表外键检查、0 环与传递约简校验以及多模型对抗式审计，但**尚未开展独立学科专家人工签审**。该口径在 `DATA_CARD.md`、CLI/MCP 返回字段及网页每个概念卡片中均显式呈现。
- **严禁伪造精细引用与误标许可**：所有要点引用均显式标注 `citation_level: "canonical_reference"` 并指向 327 本闭集登记文献（295 本被要点直接引用）；开放资源明确拆分可商用 `CC BY / CC BY-SA`（3 份）、非商用 `CC BY-NC-SA`（12 份）与官方正式法律文本（2 部）。
- **严格零生产数据泄漏**：本仓仅包含清洗后的 `v1.2.0` 公开图谱（`data/open/v1.2.0/` 与 SHA-256 校验归档 `data/higher-edugraph-v1.2.0.tar.gz`）及零依赖工具源码，不含任何内部爬取数据、私有评测集或生产日志，并由 `npm run audit:site` 持续把关。

完整字段定义、来源说明与已知边界请查阅 [`DATA_CARD.md`](DATA_CARD.md)。

---

## 参与贡献、许可协议与引用

- **贡献指南**：见 [`CONTRIBUTING.md`](CONTRIBUTING.md)（尤其欢迎学科专家参与 `human_verified` 审校与反例完善）；参与本仓开发的编程 Agent 请参阅 [`AGENTS.md`](AGENTS.md)。
- **代码许可**：[Apache License 2.0](LICENSE)
- **数据许可**：[知识共享署名-相同方式共享 4.0 国际许可协议（CC BY-SA 4.0）](LICENSE-DATA)
- **学术引用**：见 [`CITATION.cff`](CITATION.cff)。

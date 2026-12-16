# Reproducible Higher-Education Use Cases (No LLM Key Required)

All three workflows below run **100% locally** on HigherEduGraph v1.2.0 with Node.js `>= 20.11` and **zero external packages or API keys**. Every output shown is deterministic and directly reproducible via the CLI (`npm run query`) or the stdio MCP server (`scripts/mcp.mjs`).

> **Scope & Governance Notice**: HigherEduGraph v1.2.0 is an automated-reviewed release (`review_status = "automated_reviewed"`, `human_verified = 0`). Textbook links are thematic guides (`citation_level = "canonical_reference"`) with zero fabricated page or theorem numbers.

---

## Use Case 1 — Method Applicability, Pitfall & Counterexample Audit

**University Task**: A student claims *"Once sample size $n \ge 30$, the Central Limit Theorem guarantees an accurate normal approximation for any population and any tail threshold."* Audit the exact validity conditions, boundary assumptions, common pitfalls, and a concrete counterexample.

### Command
```bash
npm run --silent query -- boundaries "中心极限定理"
```

### Real Output (Excerpt)
```text
Applicability & Boundary Audit: 中心极限定理 (view.mathematics.central-limit-theorem) · human_verified=0

  [formula] 独立同分布和的标准化极限
    ✓ Condition: 整列变量相互独立且具有同一分布。
    ✓ Condition: 共同二阶矩有限，共同方差严格为正。
    ! Boundary:  σ是单个变量的标准差，σ√n才是Sₙ的标准差。
    ✗ Pitfall:   把依分布收敛写成有限n下的分布相等，或在标准化时以nσ代替σ√n。
    ⊘ Counterex: 反例：令每个Xᵢ都等于同一个公平的±1随机变量Y。各项同分布且方差为1，但不独立；Zₙ=√nY，对n>1有P(Zₙ≤1)=1/2，不趋于Φ(1)。

  [pitfall] 样本量本身不能保证正态近似精度
    ✓ Condition: 所估计的是标准化和的分布函数与标准正态分布函数之间的最大绝对误差。
    ✓ Condition: 使用所列误差界须有有限三阶绝对中心矩。
    ! Boundary:  有限三阶绝对矩是此误差界的条件，不是经典中心极限定理的必要条件。
    ! Boundary:  分布函数的绝对误差界不直接保证小尾概率的相对误差很小。
    ✗ Pitfall:   把“n≥30”当作足以保证任意总体、任意阈值下近似精度的定理。
    ⊘ Counterex: 失效情形：若S∼B(30,0.001)，则P(S≤0)=0.999³⁰≈0.970；直接对标准化和作正态近似得到Φ((0−0.03)/√0.02997)≈0.431，两者相差约0.54。
```

**MCP Equivalent**: `heg_check_boundaries({ concept: "中心极限定理" })`

---

## Use Case 2 — Acyclic Hard-DAG Prerequisite Path & Cross-Discipline Context

**University Task**: Generate a strict, cycle-free study sequence leading to **Fourier Transform (Mathematical Analysis)** (`view.mathematics.fourier-transform`) using only the `4,288` hard prerequisite edges (keeping recommended edges separate so the path never loops or blurs mandatory foundations with optional cross-links).

### Command
```bash
npm run --silent query -- path "view.mathematics.fourier-transform"
```

### Real Output
```text
Hard-DAG Learning Path -> 傅里叶变换（数学分析） (view.mathematics.fourier-transform) [ancestors=10, skipped=0]
   1. [mathematics · undergrad_intro] 函数概念、表示法与基本性质 (view.mathematics.functions)
   2. [mathematics · undergrad_intro] 初等函数、复合函数与反函数 (view.mathematics.elementary-functions)
   3. [mathematics · undergrad_intro] 数列极限 (view.mathematics.sequence-limit)
   4. [mathematics · undergrad_intro] 函数极限、单侧极限与运算法则 (view.mathematics.function-limit)
   5. [mathematics · undergrad_intro] 函数连续性、单侧连续与初等函数连续性 (view.mathematics.continuity)
   6. [mathematics · undergrad_intro] 导数定义、可导与连续关系及基本求导公式 (view.mathematics.derivative)
   7. [mathematics · undergrad_intro] 黎曼定积分、性质与函数平均值 (view.mathematics.riemann-integral)
   8. [mathematics · undergrad_intro] 原函数与不定积分性质及基本公式 (view.mathematics.antiderivative)
   9. [mathematics · undergrad_intro] 微积分基本定理（变上限积分与牛顿—莱布尼茨公式） (view.mathematics.fundamental-theorem-of-calculus)
  10. [mathematics · undergrad_intro] 反常积分 (view.mathematics.improper-integral)
  11. [mathematics · undergrad_core] 傅里叶变换（数学分析） (view.mathematics.fourier-transform)  <-- TARGET
```

To inspect its cross-discipline downstream reach (e.g., Economics/Finance `平稳序列谱密度`, Mechanical Engineering `振动频响函数` & `傅里叶模态稳定性分析`, Medicine `T1与T2加权辨识`, Physics `物镜选频与衍射级次重构`), run:
```bash
npm run --silent query -- show "view.mathematics.fourier-transform" --json
```

**MCP Equivalent**: `heg_learning_path({ target_view_id: "view.mathematics.fourier-transform", known_view_ids: [] })`

---

## Use Case 3 — Multi-Target Shared Prerequisite Gap Diagnosis

**University Task**: A student struggles simultaneously with **Heat Equation** (`view.mathematics.heat-equation`) and **Wave Equation** (`view.mathematics.wave-equation`), and has already mastered basic single-variable limits, continuity, and differentiation. Identify the shared unmet foundational roots to remediate first.

### Command
```bash
npm run --silent query -- gaps \
  view.mathematics.heat-equation \
  view.mathematics.wave-equation \
  --known view.mathematics.functions,view.mathematics.elementary-functions,view.mathematics.sequence-limit,view.mathematics.function-limit,view.mathematics.continuity,view.mathematics.derivative
```

### Real Output
```text
Candidate Prerequisite Gaps for [view.mathematics.heat-equation, view.mathematics.wave-equation] (known=6):
  • [mathematics · undergrad_intro] 原函数与不定积分性质及基本公式 (view.mathematics.antiderivative) — covers 2/2 targets, min_hops=4 [UNMET ROOT]
  • [mathematics · undergrad_intro] 黎曼定积分、性质与函数平均值 (view.mathematics.riemann-integral) — covers 2/2 targets, min_hops=4 [UNMET ROOT]
  • [mathematics · undergrad_core] 常微分方程 (view.mathematics.ordinary-differential-equation) — covers 2/2 targets, min_hops=2 [UNMET ROOT]
  • [mathematics · undergrad_intro] 反常积分 (view.mathematics.improper-integral) — covers 2/2 targets, min_hops=2
  • [mathematics · undergrad_intro] 微积分基本定理（变上限积分与牛顿—莱布尼茨公式） (view.mathematics.fundamental-theorem-of-calculus) — covers 2/2 targets, min_hops=3
  • [mathematics · undergrad_core] 傅里叶变换（数学分析） (view.mathematics.fourier-transform) — covers 2/2 targets, min_hops=1
  • [mathematics · undergrad_core] 偏微分方程 (view.mathematics.partial-differential-equation) — covers 2/2 targets, min_hops=1
```

Notice how the engine prunes the 6 already-known concepts and immediately surfaces the **3 shared `[UNMET ROOT]` concepts** (`antiderivative`, `riemann-integral`, `ordinary-differential-equation`) that block both PDEs before `fourier-transform` and `partial-differential-equation`.

**MCP Equivalent**: `heg_diagnose_gaps({ target_view_ids: ["view.mathematics.heat-equation", "view.mathematics.wave-equation"], known_view_ids: [...] })`

---

## Automated Contract Verification

Verify all deterministic structural, abstention, governance, and cross-discipline bridge contracts in one command:
```bash
npm run eval -- --self-check
```
Expected result: **6/6 contract checks passed** (note: this verifies graph/tool contracts deterministically, not human-expert factual sign-off).

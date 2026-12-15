import { DISCIPLINES, TIERS, TIER_ORDER } from './model.mjs';
import { renderDisciplineConstellation, renderBranchMap, TIER_COLORS } from './viz.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');

const CLUSTERS = [
  { id: 'foundations', title: '基础科学', sub: 'Foundational Sciences', accent: '#286b62', bg: '#eef6f3', discs: ['mathematics', 'physics', 'chemistry'] },
  { id: 'engineering', title: '信息与工程', sub: 'Computing & Engineering', accent: '#315f80', bg: '#eef3f7', discs: ['computer-science', 'electrical-engineering', 'mechanical-engineering'] },
  { id: 'life', title: '生命与医学', sub: 'Life & Medical Sciences', accent: '#2f7a57', bg: '#eff6f1', discs: ['biology', 'medicine'] },
  { id: 'society', title: '经济金融与法学', sub: 'Economics, Finance & Law', accent: '#a85a23', bg: '#faf2ec', discs: ['economics-finance', 'law'] },
];

const TIER_KEYS = ['undergrad_intro', 'undergrad_core', 'grad_foundational', 'research_bridge'];
const TIER_LABELS = {
  undergrad_intro: '本科入门',
  undergrad_core: '本科核心',
  grad_foundational: '研究生基础',
  research_bridge: '研究衔接',
};

export function renderSpine(container, model, route, onNavigate) {
  const counts = model.manifest.counts;
  const activeDisc = route.discipline || (route.concept ? model.byKey.get(route.concept)?.discipline : '');
  const activeBranch = route.branch || (route.concept ? model.byKey.get(route.concept)?.branch : '');

  const html = `
    <div class="spine-head">
      <button class="spine-home${route.view === 'overview' ? ' active' : ''}" data-nav="#/overview">
        <strong>全十科知识全景</strong>
        <span>${fmt(counts.views_total)} 概念 · ${counts.canonical_branches} 分支</span>
      </button>
    </div>
    <div class="spine-scroll">
      ${model.manifest.disciplines.map(d => {
        const isOpen = d === activeDisc;
        const branches = [...model.branches.values()]
          .filter(b => b.discipline === d)
          .sort((a, b) => b.nodes.length - a.nodes.length || a.branch.localeCompare(b.branch, 'zh-CN'));
        return `<details class="spine-disc" ${isOpen ? 'open' : ''}>
          <summary class="spine-disc-row${route.view === 'discipline' && activeDisc === d ? ' active' : ''}">
            <a href="#/discipline/${encodeURIComponent(d)}" class="spine-disc-link" data-nav="#/discipline/${encodeURIComponent(d)}">${esc(DISCIPLINES[d] || d)}</a>
            <span class="spine-count">${counts.views_by_discipline[d]}</span>
          </summary>
          <div class="spine-branches">
            ${branches.map(b => `
              <a class="spine-branch-link${activeDisc === d && activeBranch === b.branch ? ' active' : ''}"
                 href="#/branch/${encodeURIComponent(d)}/${encodeURIComponent(b.branch)}"
                 data-nav="#/branch/${encodeURIComponent(d)}/${encodeURIComponent(b.branch)}">
                <span>${esc(b.branch)}</span><small>${b.nodes.length}</small>
              </a>`).join('')}
          </div>
        </details>`;
      }).join('')}
    </div>
    <div class="spine-foot">
      <span>automated_reviewed · human_verified = 0</span>
    </div>`;

  container.innerHTML = html;
  container.querySelectorAll('[data-nav]').forEach(el => {
    el.onclick = ev => {
      ev.preventDefault();
      onNavigate(el.dataset.nav);
    };
  });
}

function tierBarHtml(model, discipline) {
  const nodes = model.nodes.filter(n => n.discipline === discipline);
  const total = Math.max(nodes.length, 1);
  return `<div class="tier-mini-bar" title="四学术层级比例：本科入门 / 本科核心 / 研究生基础 / 研究衔接">
    ${TIER_KEYS.map(tk => {
      const cnt = nodes.filter(n => n.tier === tk).length;
      const pct = ((cnt / total) * 100).toFixed(1);
      return `<span style="width:${pct}%;background:${TIER_COLORS[tk]}" title="${TIER_LABELS[tk]}: ${cnt} (${pct}%)"></span>`;
    }).join('')}
  </div>`;
}

export function renderOverviewStage(container, model, tierFilter, onNavigate) {
  const c = model.manifest.counts;
  const hardBridges = model.edges.filter(e => e.scope === 'cross_discipline_bridge' && e.strength === 'hard');
  const recBridges = model.edges.filter(e => e.scope === 'cross_discipline_bridge' && e.strength !== 'hard');

  const countFor = d => model.nodes.filter(n => n.discipline === d && (!tierFilter || n.tier === tierFilter)).length;

  const clusterHtml = CLUSTERS.map(cl => {
    const totalCl = cl.discs.reduce((a, d) => a + countFor(d), 0);
    return `<section class="atlas-cluster" style="--cl-accent:${cl.accent};--cl-bg:${cl.bg}">
      <header class="cluster-head">
        <div><strong>${esc(cl.title)}</strong><span>${esc(cl.sub)}</span></div>
        <b>${fmt(totalCl)} 概念</b>
      </header>
      <div class="cluster-tiles">
        ${cl.discs.map(d => {
          const nCount = countFor(d);
          const kpCount = c.keypoints_by_discipline[d] || 0;
          const topBranches = [...model.branches.values()]
            .filter(b => b.discipline === d)
            .map(b => ({ branch: b.branch, cnt: b.nodes.filter(n => !tierFilter || n.tier === tierFilter).length }))
            .filter(b => b.cnt > 0)
            .sort((a, b) => b.cnt - a.cnt)
            .slice(0, 6);
          return `<div class="disc-tile" style="flex:${Math.max(1, nCount)} 1 210px">
            <div class="disc-tile-top">
              <a href="#/discipline/${encodeURIComponent(d)}" data-nav="#/discipline/${encodeURIComponent(d)}">
                <h3>${esc(DISCIPLINES[d])}</h3>
                <span class="disc-meta">${nCount} 概念 · ${c.canonical_branches_by_discipline[d]} 分支 · ${fmt(kpCount)} 要点</span>
              </a>
              <button class="tile-enter" data-nav="#/discipline/${encodeURIComponent(d)}">下钻 →</button>
            </div>
            ${tierBarHtml(model, d)}
            <div class="branch-chips">
              ${topBranches.map(b => `<button class="bchip" data-nav="#/branch/${encodeURIComponent(d)}/${encodeURIComponent(b.branch)}"><span>${esc(b.branch)}</span><small>${b.cnt}</small></button>`).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  }).join('');

  // 10 x 4 Academic Tier Progression Matrix
  const matrixRows = model.manifest.disciplines.map(d => {
    const cells = TIER_KEYS.map(tk => {
      const cnt = model.nodes.filter(n => n.discipline === d && n.tier === tk).length;
      return `<td><button class="mcell-btn${tierFilter === tk ? ' on' : ''}" data-disc-tier="${d}|${tk}">${cnt}</button></td>`;
    }).join('');
    return `<tr>
      <th><button class="mhead-btn" data-nav="#/discipline/${encodeURIComponent(d)}">${esc(DISCIPLINES[d])}</button></th>
      ${cells}
      <td class="mtot">${c.views_by_discipline[d]}</td>
    </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="atlas-canvas">
      <div class="atlas-hero-bar">
        <div>
          <div class="eyebrow">UNIFIED HIGHER EDUCATION ATLAS · v${esc(model.manifest.graph_version)}</div>
          <h1>全十学科知识全景与跨学科先修星图</h1>
          <p>悬停下方星图任意学科，实时追踪 <strong>${hardBridges.length + recBridges.length} 条跨科先修桥（${hardBridges.length} 强 + ${recBridges.length} 推荐）</strong>流向；点击进入学科分支脉络或概念工作台（<code>human_verified = 0</code>）。</p>
        </div>
        <div class="atlas-kpis">
          <div><strong>${fmt(c.views_total)}</strong><span>精修概念</span></div>
          <div><strong>${fmt(c.keypoints_total)}</strong><span>边界要点</span></div>
          <div><strong>${fmt(c.hard_prerequisite_edges)}</strong><span>零环强先修</span></div>
          <div><strong>${c.textbooks}</strong><span>教材与 OER</span></div>
        </div>
      </div>

      <!-- Interactive 10-Discipline Cross-Bridge Constellation -->
      <section class="constellation-panel">
        <div class="constellation-left">
          <div class="panel-head" style="margin-bottom:6px">
            <div><div class="eyebrow">INTERACTIVE CROSS-DISCIPLINE CONSTELLATION</div><h2>十学科跨科先修流向星图</h2></div>
            <div class="tier-legend-inline">
              <span><i style="background:#c46c3a"></i>强先修跨科桥 (${hardBridges.length})</span>
              <span><i style="background:#5b8a80"></i>推荐跨科桥 (${recBridges.length})</span>
            </div>
          </div>
          <div id="constellation-svg-host" class="constellation-svg-host"></div>
        </div>
        <aside id="constellation-readout" class="constellation-readout"></aside>
      </section>

      <div class="atlas-clusters">${clusterHtml}</div>

      <section class="atlas-panel">
        <div class="panel-head">
          <div><div class="eyebrow">ACADEMIC TIER MATRIX</div><h2>十学科 × 四学术层级分布</h2></div>
          <div class="tier-legend-inline">
            ${TIER_KEYS.map(tk => `<span><i style="background:${TIER_COLORS[tk]}"></i>${TIER_LABELS[tk]}</span>`).join('')}
          </div>
        </div>
        <div class="matrix-wrap">
          <table class="tier-matrix">
            <thead><tr><th>学科</th>${TIER_KEYS.map(t => `<th>${TIER_LABELS[t]}</th>`).join('')}<th>合计</th></tr></thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </section>
    </div>`;

  renderDisciplineConstellation(
    container.querySelector('#constellation-svg-host'),
    container.querySelector('#constellation-readout'),
    model,
    onNavigate,
  );

  container.querySelectorAll('[data-nav]').forEach(el => {
    el.onclick = ev => { ev.preventDefault(); onNavigate(el.dataset.nav); };
  });
  container.querySelectorAll('[data-disc-tier]').forEach(btn => {
    btn.onclick = () => {
      const [d, tk] = btn.dataset.discTier.split('|');
      onNavigate(`#/discipline/${encodeURIComponent(d)}`, { setTier: tk });
    };
  });
}

export function renderDisciplineStage(container, model, discipline, tierFilter, onNavigate) {
  const branches = [...model.branches.values()]
    .filter(b => b.discipline === discipline)
    .sort((a, b) => b.nodes.length - a.nodes.length || a.branch.localeCompare(b.branch, 'zh-CN'));
  const totalViews = branches.reduce((a, b) => a + b.nodes.filter(n => !tierFilter || n.tier === tierFilter).length, 0);
  const books = model.textbooks.filter(t => t.discipline === discipline);
  const align = model.alignment?.disciplines?.[discipline];
  const alignHtml = align
    ? `<div class="pill-row" style="margin-top:8px"><span class="pill blue">教育部目录：${esc(align.moe_category)} · ${esc((align.moe_first_level || []).join(' / '))}</span><span class="pill">ISCED-F: ${esc(align.isced_f)}</span></div>`
    : '';

  container.innerHTML = `
    <div class="atlas-canvas">
      <div class="atlas-hero-bar">
        <div>
          <div class="eyebrow">DISCIPLINE ATLAS · ${esc(discipline.toUpperCase())}</div>
          <h1>${esc(DISCIPLINES[discipline] || discipline)} · ${branches.length} 个规范分支</h1>
          <p>当前展示 ${totalViews} 个概念视图${tierFilter ? `（已按「${TIER_LABELS[tierFilter]}」筛选）` : ''}，关联 ${books.length} 本闭集经典与 OER 参考教材。</p>
          ${alignHtml}
        </div>
        <div class="hrow-inline">
          <button class="button secondary compact" data-nav="#/overview">← 返回全十科全景</button>
          <button class="button primary compact" data-open-first>进入概念工作台 ↗</button>
        </div>
      </div>

      <!-- Interactive Branch-to-Branch Curriculum Dependency Map -->
      <section class="atlas-panel">
        <div class="panel-head" style="margin-bottom:10px">
          <div><div class="eyebrow">BRANCH CURRICULUM FLOW</div><h2>学科内分支先修依赖脉络（悬停高亮上下游，点击下钻）</h2></div>
          <div class="tier-legend-inline">
            ${TIER_KEYS.map(tk => `<span><i style="background:${TIER_COLORS[tk]}"></i>${TIER_LABELS[tk]}</span>`).join('')}
          </div>
        </div>
        <div id="branch-map-host" class="branch-map-host"></div>
      </section>

      <div class="branch-cards-grid">
        ${branches.map(b => {
          const filtered = b.nodes.filter(n => !tierFilter || n.tier === tierFilter);
          if (!filtered.length) return '';
          return `<article class="branch-card">
            <header>
              <a href="#/branch/${encodeURIComponent(discipline)}/${encodeURIComponent(b.branch)}" data-nav="#/branch/${encodeURIComponent(discipline)}/${encodeURIComponent(b.branch)}">
                <h3>${esc(b.branch)}</h3>
              </a>
              <span class="pill teal">${filtered.length} 概念</span>
            </header>
            <div class="branch-sample-list">
              ${filtered.slice(0, 8).map(n => `<button class="concept-chip" data-nav="#/concept/${encodeURIComponent(n.key)}">${esc(n.name)}</button>`).join('')}
              ${filtered.length > 8 ? `<button class="concept-chip more" data-nav="#/branch/${encodeURIComponent(discipline)}/${encodeURIComponent(b.branch)}">查看全部 ${filtered.length} 个 →</button>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>
    </div>`;

  renderBranchMap(container.querySelector('#branch-map-host'), model, discipline, tierFilter, onNavigate);

  container.querySelectorAll('[data-nav]').forEach(el => {
    el.onclick = ev => { ev.preventDefault(); onNavigate(el.dataset.nav); };
  });
  const firstBtn = container.querySelector('[data-open-first]');
  if (firstBtn) {
    const firstNode = branches[0]?.nodes.find(n => !tierFilter || n.tier === tierFilter) || branches[0]?.nodes[0];
    if (firstNode) firstBtn.onclick = () => onNavigate(`#/concept/${encodeURIComponent(firstNode.key)}`);
  }
}

export function renderBranchStage(container, model, discipline, branch, tierFilter, onNavigate) {
  const b = model.branches.get(`${discipline}::${branch}`);
  if (!b) {
    renderDisciplineStage(container, model, discipline, tierFilter, onNavigate);
    return;
  }
  const nodes = b.nodes.filter(n => !tierFilter || n.tier === tierFilter)
    .sort((a, c) => (TIER_ORDER[a.tier] - TIER_ORDER[c.tier]) || a.name.localeCompare(c.name, 'zh-CN'));

  container.innerHTML = `
    <div class="atlas-canvas">
      <div class="atlas-hero-bar">
        <div>
          <div class="eyebrow">${esc(DISCIPLINES[discipline])} · CANONICAL BRANCH</div>
          <h1>${esc(branch)}</h1>
          <p>共 ${nodes.length} 个规范概念（按学术层级排列，点击任意概念卡片打开交互式先修 DAG、适用边界与反例）。</p>
        </div>
        <button class="button secondary compact" data-nav="#/discipline/${encodeURIComponent(discipline)}">← 返回${esc(DISCIPLINES[discipline])}分支</button>
      </div>

      <div class="concept-grid">
        ${nodes.map(n => `
          <button class="concept-tile" data-nav="#/concept/${encodeURIComponent(n.key)}">
            <div class="pill-row" style="margin:0 0 6px">
              <span class="pill teal">${esc(TIERS[n.tier] || n.tier)}</span>
              <span class="pill">强入 ${n.hard_in} / 强出 ${n.hard_out}</span>
            </div>
            <strong>${esc(n.name)}</strong>
            ${n.name_en ? `<small>${esc(n.name_en)}</small>` : ''}
            <code>${esc(n.key)}</code>
          </button>`).join('')}
      </div>
    </div>`;

  container.querySelectorAll('[data-nav]').forEach(el => {
    el.onclick = ev => { ev.preventDefault(); onNavigate(el.dataset.nav); };
  });
}

import { HigherEduGraphModel, DISCIPLINES, TIERS, KP_KINDS } from './model.mjs';
import { NetworkView } from './network.mjs';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');

const KNOWN_KEY = 'higher_edugraph_known_v1';
function loadKnown() {
  try { return new Set(JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]')); } catch { return new Set(); }
}
function saveKnown(set) {
  try { localStorage.setItem(KNOWN_KEY, JSON.stringify([...set])); } catch {}
}

async function fetchJson(rel) {
  const res = await fetch(rel);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${rel}`);
  return res.json();
}

const state = {
  model: null,
  network: null,
  page: 'explore',
  browseMode: 'results', // 'results' | 'tree'
  centerMode: 'network', // 'network' | 'textbooks'
  detailTab: 'keypoints', // 'keypoints' | 'prereqs' | 'textbooks'
  direction: 'both',
  strength: 'all',
  depth: 2,
  discipline: '',
  tier: '',
  query: '',
  selectedKey: '',
  known: loadKnown(),
  tbDisc: 'mathematics',
};

let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw || raw.startsWith('explore')) {
    const idx = raw.indexOf('?');
    const params = idx >= 0 ? new URLSearchParams(raw.slice(idx + 1)) : new URLSearchParams();
    return { page: 'explore', key: params.get('node') || '' };
  }
  if (raw.startsWith('about')) return { page: 'about', key: '' };
  return { page: 'explore', key: '' };
}

function setHash(page, key = '') {
  const target = page === 'about' ? '#/about' : (key ? `#/explore?node=${encodeURIComponent(key)}` : '#/explore');
  if (location.hash !== target) history.replaceState(null, '', target);
}

function renderSidebar() {
  const m = state.model;
  const listEl = $('result-list');
  if (state.browseMode === 'results') {
    const hits = m.search(state.query, { discipline: state.discipline, tier: state.tier, limit: 140 });
    $('result-count').textContent = `${hits.length} 条`;
    if (!hits.length) {
      listEl.innerHTML = `<div style="padding:24px 12px;color:var(--muted);text-align:center;font-size:12.5px">未找到匹配概念，请尝试调整关键词或筛选条件。</div>`;
      return;
    }
    listEl.innerHTML = hits.map(n => `
      <button class="result-item${n.key === state.selectedKey ? ' active' : ''}" data-select="${esc(n.key)}">
        <span class="result-arrow">→</span>
        <h3>${esc(n.name)}</h3>
        <div class="result-path">${esc(DISCIPLINES[n.discipline] || n.discipline)} · ${esc(n.branch)} · ${esc(TIERS[n.tier] || n.tier)}</div>
      </button>`).join('');
  } else {
    // Group by discipline -> canonical branch
    const discFilter = state.discipline;
    const branches = [...m.branches.values()]
      .filter(b => !discFilter || b.discipline === discFilter)
      .sort((a, b) => a.discipline.localeCompare(b.discipline) || a.branch.localeCompare(b.branch, 'zh-CN'));
    let totalShown = 0;
    const html = branches.map(b => {
      const nodes = b.nodes.filter(n => !state.tier || n.tier === state.tier);
      if (!nodes.length) return '';
      totalShown += nodes.length;
      const open = nodes.some(n => n.key === state.selectedKey) || branches.length <= 15;
      return `<details ${open ? 'open' : ''} style="margin:2px 0">
        <summary class="branch-hdr" style="cursor:pointer;list-style:none"><b>${esc(DISCIPLINES[b.discipline])} · ${esc(b.branch)}</b><span>${nodes.length}</span></summary>
        <div>${nodes.map(n => `
          <button class="result-item${n.key === state.selectedKey ? ' active' : ''}" data-select="${esc(n.key)}" style="padding:9px 10px">
            <h3 style="font-size:13px">${esc(n.name)}</h3>
            <div class="result-path">${esc(TIERS[n.tier] || n.tier)} · ${esc(n.name_en || '')}</div>
          </button>`).join('')}</div>
      </details>`;
    }).join('');
    $('result-count').textContent = `${branches.length} 分支 · ${totalShown} 概念`;
    listEl.innerHTML = html || `<div style="padding:24px 12px;color:var(--muted);text-align:center;font-size:12.5px">该筛选条件下无匹配分支。</div>`;
  }
  listEl.querySelectorAll('[data-select]').forEach(btn => {
    btn.onclick = () => selectNode(btn.dataset.select);
  });
}

function renderGraph() {
  const m = state.model;
  const focus = m.byKey.get(state.selectedKey);
  if (!focus) return;
  $('graph-title').textContent = `${focus.name} · 先修关系图谱`;
  const sub = m.neighborhood(focus.key, {
    direction: state.direction,
    depth: state.depth,
    strength: state.strength,
    maxNodes: 42,
  });
  const bridges = sub.edges.filter(e => e.scope === 'cross_discipline_bridge').length;
  $('graph-status').textContent = `${sub.nodes.length} 概念 · ${sub.edges.length} 条先修边${bridges ? `（含 ${bridges} 条跨科桥）` : ''}${sub.truncated ? ' · 已按近邻截断' : ''}`;
  state.network.render(sub);
}

async function renderTextbookDirectory() {
  const m = state.model;
  const stage = $('textbook-stage');
  const focus = m.byKey.get(state.selectedKey);
  const disc = state.discipline || (focus ? focus.discipline : state.tbDisc) || 'mathematics';
  state.tbDisc = disc;
  stage.innerHTML = `<div style="padding:20px;color:var(--muted)">正在加载 ${esc(DISCIPLINES[disc] || disc)} 经典教材与概念映射…</div>`;
  const shard = await m.loadDisciplineShard(disc, fetchJson);
  const books = m.textbooks.filter(t => t.discipline === disc);
  const byBranch = new Map();
  for (const b of books) {
    if (!byBranch.has(b.branch)) byBranch.set(b.branch, []);
    byBranch.get(b.branch).push(b);
  }
  const bookConcepts = shard.bookConcepts || {};
  const discOpts = Object.entries(DISCIPLINES).map(([k, v]) => `<option value="${k}" ${k === disc ? 'selected' : ''}>${v}</option>`).join('');
  stage.innerHTML = `
    <div style="padding:14px 18px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fafcfb">
      <div><strong>${esc(DISCIPLINES[disc])} · 闭集经典教材目录（${books.length} 本）</strong><div style="font-size:11.5px;color:var(--muted);margin-top:2px">仅作为主题导读（canonical_reference），不伪造原书页码或定理号</div></div>
      <select id="tb-disc-select" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px">${discOpts}</select>
    </div>
    <div style="padding:14px 18px;overflow-y:auto;height:calc(100% - 66px)">
      ${[...byBranch.entries()].map(([br, list]) => `
        <div class="tb-group">
          <h3>${esc(br)}（${list.length} 本）</h3>
          ${list.map(b => {
            const cIds = bookConcepts[b.work_id] || [];
            return `<div class="tb-item">
              <strong>${esc(b.title)}</strong>
              <div class="tb-sub">${esc((b.authors || []).join(', '))} · ${esc(b.edition || '')} · <code>${esc(b.work_id)}</code></div>
              ${cIds.length ? `<div class="tb-concepts">${cIds.slice(0, 18).map(id => {
                const cn = m.nodes[id];
                return cn ? `<button data-jump-node="${esc(cn.key)}">${esc(cn.name)}</button>` : '';
              }).join('')}${cIds.length > 18 ? `<span class="pill">+${cIds.length - 18} 个概念</span>` : ''}</div>` : ''}
            </div>`;
          }).join('')}
        </div>`).join('')}
    </div>`;
  $('tb-disc-select').onchange = e => {
    state.discipline = e.target.value;
    $('discipline').value = state.discipline;
    renderSidebar();
    renderTextbookDirectory();
  };
  stage.querySelectorAll('[data-jump-node]').forEach(btn => {
    btn.onclick = () => {
      switchCenterMode('network');
      selectNode(btn.dataset.jumpNode);
    };
  });
}

async function renderDetail() {
  const m = state.model;
  const n = m.byKey.get(state.selectedKey);
  if (!n) return;
  $('detail-heading').innerHTML = `
    <div class="eyebrow">${esc(DISCIPLINES[n.discipline] || n.discipline)} · ${esc(n.branch)}</div>
    <h2 style="font-size:19px;margin:5px 0 3px;line-height:1.35">${esc(n.name)}</h2>
    ${n.name_en ? `<div style="font-size:12px;color:var(--muted)">${esc(n.name_en)}</div>` : ''}
    <div class="pill-row">
      <span class="pill teal">${esc(TIERS[n.tier] || n.tier)}</span>
      <span class="pill">强先修入 ${n.hard_in} / 出 ${n.hard_out}</span>
      <span class="pill blue">${esc(n.key)}</span>
    </div>`;

  const content = $('detail-content');
  content.innerHTML = `<div style="padding:18px 0;color:var(--muted);font-size:12.5px">加载详情…</div>`;
  const shard = await m.loadDisciplineShard(n.discipline, fetchJson);
  const res = shard.views[n.id] || { keypoints: [], learning_objectives: [], scope_distinction: '', merged_from_names_zh: [], taxonomy_refs: [] };

  if (state.detailTab === 'keypoints') {
    const kps = res.keypoints || [];
    if (!kps.length) {
      content.innerHTML = `<div style="padding:16px 0;color:var(--muted)">暂无要点记录。</div>`;
      return;
    }
    content.innerHTML = kps.map(kp => `
      <article class="kp-card">
        <div class="pill-row" style="margin:0 0 4px">
          <span class="pill teal">${esc(KP_KINDS[kp.kind] || kp.kind || '核心要点')}</span>
          <span class="pill">automated_reviewed</span>
        </div>
        <h4>${esc(kp.title)}</h4>
        <div class="kp-body">${esc(kp.body)}</div>
        ${(kp.applicability_conditions || []).length ? `<div class="kp-meta-box cond"><b>适用条件与边界假设</b>${[...(kp.applicability_conditions || []), ...(kp.boundary_assumptions || [])].map(x => `• ${esc(x)}`).join('<br>')}</div>` : ''}
        ${kp.pitfall ? `<div class="kp-meta-box pitfall"><b>常见误区（Pitfall）</b>${esc(kp.pitfall)}</div>` : ''}
        ${kp.counterexample_or_nonexample ? `<div class="kp-meta-box cex"><b>反例 / 非例</b>${esc(kp.counterexample_or_nonexample)}</div>` : ''}
      </article>`).join('');
  } else if (state.detailTab === 'prereqs') {
    const pres = m.prereqsOf.get(n.id) || [];
    const succs = m.succsOf.get(n.id) || [];
    const objs = res.learning_objectives || [];
    const merged = res.merged_from_names_zh || [];
    content.innerHTML = `
      ${objs.length ? `<h3 style="font-size:13px;margin:4px 0 8px;color:var(--teal-dark)">学习目标（${objs.length}）</h3>
        <ul style="margin:0 0 14px;padding-left:18px;font-size:12.5px;line-height:1.65;color:#2c4843">${objs.map(o => `<li style="margin:4px 0">${esc(o)}</li>`).join('')}</ul>` : ''}
      ${res.scope_distinction ? `<div class="kp-meta-box cond" style="margin-bottom:14px"><b>跨学科视角区分</b>${esc(res.scope_distinction)}</div>` : ''}
      <h3 style="font-size:13px;margin:8px 0 6px;color:var(--teal-dark)">先修前置概念（${pres.length}）</h3>
      <div class="rel-list">${pres.length ? pres.map(e => {
        const src = m.nodes[e.from];
        return `<button class="rel-btn" data-jump="${esc(src.key)}">
          <strong>${esc(src.name)} <span class="pill ${e.scope === 'cross_discipline_bridge' ? 'bridge' : 'teal'}" style="margin-left:4px">${e.scope === 'cross_discipline_bridge' ? '跨科桥 · ' + DISCIPLINES[src.discipline] : (e.strength === 'hard' ? '强先修' : '推荐')}</span></strong>
          ${e.rationale ? `<small>${esc(e.rationale)}</small>` : ''}
        </button>`;
      }).join('') : `<div style="font-size:12px;color:var(--muted)">该概念为入门根节点，无前置强依赖。</div>`}</div>
      <h3 style="font-size:13px;margin:8px 0 6px;color:var(--teal-dark)">后继延伸概念（${succs.length}）</h3>
      <div class="rel-list">${succs.length ? succs.map(e => {
        const dst = m.nodes[e.to];
        return `<button class="rel-btn" data-jump="${esc(dst.key)}">
          <strong>${esc(dst.name)} <span class="pill ${e.scope === 'cross_discipline_bridge' ? 'bridge' : ''}" style="margin-left:4px">${e.scope === 'cross_discipline_bridge' ? '跨科桥 · ' + DISCIPLINES[dst.discipline] : (e.strength === 'hard' ? '强先修' : '推荐')}</span></strong>
          ${e.rationale ? `<small>${esc(e.rationale)}</small>` : ''}
        </button>`;
      }).join('') : `<div style="font-size:12px;color:var(--muted)">暂无后继延伸概念。</div>`}</div>
      ${merged.length ? `<div class="kp-meta-box cex"><b>已无损归并同义碎片</b>${merged.map(esc).join(' · ')}</div>` : ''}`;
    content.querySelectorAll('[data-jump]').forEach(btn => {
      btn.onclick = () => selectNode(btn.dataset.jump);
    });
  } else {
    // Classic textbooks cited across keypoints
    const refMap = new Map();
    for (const kp of (res.keypoints || [])) {
      for (const r of (kp.references || [])) {
        if (!r.work_id) continue;
        if (!refMap.has(r.work_id)) refMap.set(r.work_id, new Set());
        if (r.locator) refMap.get(r.work_id).add(r.locator);
      }
    }
    if (!refMap.size) {
      content.innerHTML = `<div style="padding:16px 0;color:var(--muted)">该概念暂未关联教材导读条目。</div>`;
      return;
    }
    content.innerHTML = `
      <div class="kp-meta-box cond" style="margin-bottom:12px"><b>引用口径声明（canonical_reference）</b>以下均为经典权威教材的主题导读指引，不伪造页码、定理编号或法条编号。</div>
      ${[...refMap.entries()].map(([wid, locs]) => {
        const b = m.textbookById.get(wid) || { title: wid, authors: [], edition: '', branch: '' };
        return `<div class="tb-item">
          <strong>${esc(b.title)}</strong>
          <div class="tb-sub">${esc((b.authors || []).join(', '))} · ${esc(b.edition || '')}</div>
          <div style="font-size:12px;color:var(--teal-dark);margin-top:6px"><b>导读主题：</b>${[...locs].map(esc).join('；')}</div>
        </div>`;
      }).join('')}`;
  }
}

async function selectNode(key, { syncHash = true } = {}) {
  if (!state.model.byKey.has(key)) return;
  state.selectedKey = key;
  if (syncHash) setHash('explore', key);
  renderSidebar();
  if (state.centerMode === 'network') renderGraph();
  await renderDetail();
}

function switchCenterMode(mode) {
  state.centerMode = mode;
  $('view-network').classList.toggle('active', mode === 'network');
  $('view-textbooks').classList.toggle('active', mode === 'textbooks');
  $('network-stage').hidden = mode !== 'network';
  $('graph-controls').hidden = mode !== 'network';
  $('graph-legend').hidden = mode !== 'network';
  $('textbook-stage').hidden = mode !== 'textbooks';
  if (mode === 'network') renderGraph();
  else renderTextbookDirectory();
}

function renderPathDialog() {
  const m = state.model;
  const plan = m.learningPath(state.selectedKey, state.known);
  if (!plan.target) return;
  $('path-title').textContent = `学习路径：${plan.target.name}`;
  $('path-description').textContent = `沿强先修无环 DAG 共溯源 ${plan.totalAncestors} 个前置概念；勾选“已掌握”后将自动收敛其下游前置。`;
  $('known-summary').textContent = `本地已标记掌握 ${state.known.size} 个概念 · 本路径已自动跳过 ${plan.skippedCount} 个前置`;
  $('path-content').innerHTML = plan.steps.map((n, idx) => {
    const isTarget = n.key === plan.target.key;
    const isKnown = state.known.has(n.key);
    return `<div style="display:flex;align-items:center;gap:10px;padding:9px 10px;border-bottom:1px solid var(--line)">
      <span class="pill ${isTarget ? 'teal' : ''}" style="min-width:28px;justify-content:center">${idx + 1}</span>
      <button style="flex:1;text-align:left" data-path-jump="${esc(n.key)}">
        <strong style="font-size:13px;color:${isTarget ? 'var(--teal-dark)' : 'var(--ink)'}">${esc(n.name)}</strong>
        <div style="font-size:11.5px;color:var(--muted)">${esc(DISCIPLINES[n.discipline])} · ${esc(n.branch)} · ${esc(TIERS[n.tier])}</div>
      </button>
      ${isTarget ? '<span class="pill teal">目标</span>' : `<label style="font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" data-toggle-known="${esc(n.key)}" ${isKnown ? 'checked' : ''}>已掌握</label>`}
    </div>`;
  }).join('');
  $('path-content').querySelectorAll('[data-toggle-known]').forEach(cb => {
    cb.onchange = () => {
      if (cb.checked) state.known.add(cb.dataset.toggleKnown);
      else state.known.delete(cb.dataset.toggleKnown);
      saveKnown(state.known);
      renderPathDialog();
    };
  });
  $('path-content').querySelectorAll('[data-path-jump]').forEach(btn => {
    btn.onclick = () => {
      $('path-dialog').close();
      selectNode(btn.dataset.pathJump);
    };
  });
}

function renderAbout() {
  const c = state.model.manifest.counts;
  const dl = state.model.download;
  $('about-stats').innerHTML = [
    [fmt(c.disciplines), '覆盖高校核心学科'],
    [fmt(c.canonical_branches), '规范二级学科分支'],
    [fmt(c.views_total), '教材级精修概念视图'],
    [fmt(c.keypoints_total), '结构化教学要点'],
    [fmt(c.hard_prerequisite_edges), '无环强先修边 (0 环)'],
    [fmt(c.textbooks), '闭集经典参考教材'],
  ].map(([num, lbl]) => `<div><strong>${num}</strong><span>${lbl}</span></div>`).join('');

  if (dl) {
    const mb = (dl.bytes / 1024 / 1024).toFixed(2);
    $('download-description').textContent = `v${state.model.manifest.graph_version} · ${mb} MB (tar.gz) · SHA-256 ${dl.sha256.slice(0, 12)}…`;
    for (const id of ['download-about', 'download-card']) {
      $(id).href = dl.file;
      $(id).setAttribute('download', dl.file.split('/').pop());
    }
    $('checksum-link').href = `${dl.file}.sha256`;
    $('checksum-link').setAttribute('download', `${dl.file.split('/').pop()}.sha256`);
  }
}

function showPage(page) {
  state.page = page;
  $('explorer').hidden = page !== 'explore';
  $('about').hidden = page !== 'about';
  $('nav-explore').classList.toggle('active', page === 'explore');
  $('nav-about').classList.toggle('active', page === 'about');
  if (page === 'explore' && state.centerMode === 'network') renderGraph();
}

function bindEvents() {
  $('search').addEventListener('input', e => {
    state.query = e.target.value;
    state.browseMode = 'results';
    $('browse-results').classList.add('active');
    $('browse-tree').classList.remove('active');
    renderSidebar();
  });
  $('discipline').addEventListener('change', e => {
    state.discipline = e.target.value;
    renderSidebar();
    if (state.centerMode === 'textbooks') renderTextbookDirectory();
  });
  $('tier').addEventListener('change', e => {
    state.tier = e.target.value;
    renderSidebar();
  });
  $('browse-results').onclick = () => {
    state.browseMode = 'results';
    $('browse-results').classList.add('active');
    $('browse-tree').classList.remove('active');
    renderSidebar();
  };
  $('browse-tree').onclick = () => {
    state.browseMode = 'tree';
    $('browse-tree').classList.add('active');
    $('browse-results').classList.remove('active');
    renderSidebar();
  };
  $('view-network').onclick = () => switchCenterMode('network');
  $('view-textbooks').onclick = () => switchCenterMode('textbooks');
  document.querySelectorAll('[data-direction]').forEach(btn => {
    btn.onclick = () => {
      state.direction = btn.dataset.direction;
      document.querySelectorAll('[data-direction]').forEach(b => b.classList.toggle('active', b === btn));
      renderGraph();
    };
  });
  $('strength').onchange = e => { state.strength = e.target.value; renderGraph(); };
  $('depth').onchange = e => { state.depth = Number(e.target.value); renderGraph(); };
  $('zoom-in').onclick = () => state.network.scale(1.2);
  $('zoom-out').onclick = () => state.network.scale(1 / 1.2);
  $('zoom-fit').onclick = () => state.network.fit();

  document.querySelectorAll('#detail-tabs button').forEach(btn => {
    btn.onclick = () => {
      state.detailTab = btn.dataset.tab;
      document.querySelectorAll('#detail-tabs button').forEach(b => b.classList.toggle('active', b === btn));
      renderDetail();
    };
  });

  $('open-path').onclick = () => {
    renderPathDialog();
    $('path-dialog').showModal();
  };
  $('close-path').onclick = () => $('path-dialog').close();
  $('clear-known').onclick = () => {
    state.known.clear();
    saveKnown(state.known);
    renderPathDialog();
    toast('已清空本地掌握标记');
  };

  $('copy-link').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast('已复制当前概念永久链接');
    } catch {
      toast('链接已更新至地址栏');
    }
  };
  $('export-node').onclick = async () => {
    const n = state.model.byKey.get(state.selectedKey);
    if (!n) return;
    const shard = await state.model.loadDisciplineShard(n.discipline, fetchJson);
    const out = {
      view: n,
      details: shard.views[n.id],
      prerequisites: (state.model.prereqsOf.get(n.id) || []).map(e => ({ from: state.model.nodes[e.from].key, strength: e.strength, scope: e.scope, rationale: e.rationale })),
      successors: (state.model.succsOf.get(n.id) || []).map(e => ({ to: state.model.nodes[e.to].key, strength: e.strength, scope: e.scope, rationale: e.rationale })),
    };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${n.key}.json`;
    a.click();
    toast(`已导出 ${n.key}.json`);
  };

  window.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== $('search')) {
      e.preventDefault();
      $('search').focus();
    }
  });
  window.addEventListener('hashchange', () => {
    const h = parseHash();
    showPage(h.page);
    if (h.page === 'explore' && h.key && h.key !== state.selectedKey) selectNode(h.key, { syncHash: false });
  });
}

async function boot() {
  try {
    const [manifest, graph, searchJson, textbooks, download] = await Promise.all([
      fetchJson('data/manifest.json'),
      fetchJson('data/graph.json'),
      fetchJson('data/search.json'),
      fetchJson('data/textbooks.json'),
      fetchJson('data/download.json'),
    ]);
    state.model = new HigherEduGraphModel(manifest, graph, searchJson, textbooks, download);
    state.network = new NetworkView($('network'), key => selectNode(key), $('graph-tooltip'));

    // Populate discipline select
    const discSel = $('discipline');
    for (const d of manifest.disciplines) {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = `${DISCIPLINES[d] || d} (${manifest.counts.views_by_discipline[d]})`;
      discSel.append(opt);
    }
    $('sidebar-stat').textContent = `${fmt(manifest.counts.views_total)} concepts · ${manifest.counts.disciplines} disciplines · ${fmt(manifest.counts.keypoints_total)} keypoints`;

    renderAbout();
    bindEvents();

    const h = parseHash();
    const initialKey = (h.key && state.model.byKey.has(h.key)) ? h.key : (manifest.defaultKey || state.model.nodes[0].key);
    $('loading').hidden = true;
    showPage(h.page);
    await selectNode(initialKey, { syncHash: h.page === 'explore' });
  } catch (err) {
    $('loading-text').textContent = `加载失败：${err.message}（请通过 HTTP 服务访问，勿直接双击 HTML）`;
  }
}

boot();

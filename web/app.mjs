import { HigherEduGraphModel, DISCIPLINES, TIERS, KP_KINDS } from './model.mjs';
import { NetworkView } from './network.mjs';
import { renderSpine, renderOverviewStage, renderDisciplineStage, renderBranchStage } from './overview.mjs';
import { renderHeroNetwork } from './hero.mjs';
import { formatMathText } from './core/math-format.mjs';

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
  route: { view: 'overview', discipline: '', branch: '', concept: '' },
  centerMode: 'network',
  detailTab: 'keypoints',
  direction: 'both',
  strength: 'all',
  depth: 2,
  tierFilter: '',
  focusMode: false,
  selectedKey: '',
  known: loadKnown(),
};

let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw || raw === 'overview') return { view: 'overview', discipline: '', branch: '', concept: '' };
  if (raw.startsWith('about')) return { view: 'about', discipline: '', branch: '', concept: '' };
  if (raw.startsWith('discipline/')) {
    const d = decodeURIComponent(raw.slice('discipline/'.length).split('?')[0]);
    return { view: 'discipline', discipline: d, branch: '', concept: '' };
  }
  if (raw.startsWith('branch/')) {
    const rest = raw.slice('branch/'.length).split('?')[0];
    const idx = rest.indexOf('/');
    const d = decodeURIComponent(idx >= 0 ? rest.slice(0, idx) : rest);
    const br = decodeURIComponent(idx >= 0 ? rest.slice(idx + 1) : '');
    return { view: 'branch', discipline: d, branch: br, concept: '' };
  }
  if (raw.startsWith('concept/')) {
    const k = decodeURIComponent(raw.slice('concept/'.length).split('?')[0]);
    return { view: 'concept', discipline: '', branch: '', concept: k };
  }
  if (raw.startsWith('explore')) {
    const idx = raw.indexOf('?');
    const params = idx >= 0 ? new URLSearchParams(raw.slice(idx + 1)) : new URLSearchParams();
    const k = params.get('node') || '';
    return k ? { view: 'concept', discipline: '', branch: '', concept: k } : { view: 'overview', discipline: '', branch: '', concept: '' };
  }
  return { view: 'overview', discipline: '', branch: '', concept: '' };
}

function navigate(hash, opts = {}) {
  if (opts.setTier !== undefined) {
    state.tierFilter = opts.setTier;
    $('tier-filter').value = state.tierFilter;
  }
  if (location.hash !== hash) location.hash = hash;
  else applyRoute();
}

function renderBreadcrumb() {
  const r = state.route;
  const m = state.model;
  const parts = [`<a href="#/overview" class="crumb-link">全十科全景</a>`];
  if (r.view === 'discipline' && r.discipline) {
    parts.push(`<span class="crumb-sep">›</span><span class="crumb-now">${esc(DISCIPLINES[r.discipline] || r.discipline)}</span>`);
  } else if (r.view === 'branch' && r.discipline) {
    parts.push(`<span class="crumb-sep">›</span><a href="#/discipline/${encodeURIComponent(r.discipline)}" class="crumb-link">${esc(DISCIPLINES[r.discipline] || r.discipline)}</a>`);
    parts.push(`<span class="crumb-sep">›</span><span class="crumb-now">${esc(r.branch)}</span>`);
  } else if (r.view === 'concept') {
    const n = m.byKey.get(state.selectedKey);
    if (n) {
      parts.push(`<span class="crumb-sep">›</span><a href="#/discipline/${encodeURIComponent(n.discipline)}" class="crumb-link">${esc(DISCIPLINES[n.discipline] || n.discipline)}</a>`);
      parts.push(`<span class="crumb-sep">›</span><a href="#/branch/${encodeURIComponent(n.discipline)}/${encodeURIComponent(n.branch)}" class="crumb-link">${esc(n.branch)}</a>`);
      parts.push(`<span class="crumb-sep">›</span><span class="crumb-now">${esc(n.name)}</span>`);
    }
  }
  $('zoom-crumb').innerHTML = parts.join('');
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
  const hardCnt = sub.edges.filter(e => e.strength === 'hard').length;
  const recCnt = sub.edges.length - hardCnt;
  const bridges = sub.edges.filter(e => e.scope === 'cross_discipline_bridge').length;
  $('graph-status').textContent = `${sub.nodes.length} 概念 · ${hardCnt} 强先修 + ${recCnt} 推荐${bridges ? `（含 ${bridges} 跨科桥）` : ''}`;
  state.network.render(sub);
}

async function renderTextbookDirectory() {
  const m = state.model;
  const stage = $('textbook-stage');
  const focus = m.byKey.get(state.selectedKey);
  const disc = focus ? focus.discipline : 'mathematics';
  stage.innerHTML = `<div style="padding:20px;color:var(--muted)">正在加载 ${esc(DISCIPLINES[disc] || disc)} 闭集经典教材目录…</div>`;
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
    <div style="padding:14px 18px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;background:#faf9f5">
      <div><strong>${esc(DISCIPLINES[disc])} · 闭集经典参考教材（${books.length} 本）</strong><div style="font-size:11.5px;color:var(--muted);margin-top:2px">仅作为主题导读（<code>canonical_reference</code>），零伪造页码或定理号</div></div>
      <select id="tb-disc-select" class="mini-select">${discOpts}</select>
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
              ${cIds.length ? `<div class="tb-concepts">${cIds.slice(0, 16).map(id => {
                const cn = m.nodes[id];
                return cn ? `<button data-jump-node="${esc(cn.key)}">${esc(cn.name)}</button>` : '';
              }).join('')}${cIds.length > 16 ? `<span class="pill">+${cIds.length - 16} 个概念</span>` : ''}</div>` : ''}
            </div>`;
          }).join('')}
        </div>`).join('')}
    </div>`;
  $('tb-disc-select').onchange = e => {
    const first = m.nodes.find(n => n.discipline === e.target.value);
    if (first) {
      state.selectedKey = first.key;
      renderTextbookDirectory();
    }
  };
  stage.querySelectorAll('[data-jump-node]').forEach(btn => {
    btn.onclick = () => {
      switchCenterMode('network');
      navigate(`#/concept/${encodeURIComponent(btn.dataset.jumpNode)}`);
    };
  });
}

async function renderDetail() {
  const m = state.model;
  const n = m.byKey.get(state.selectedKey);
  if (!n) return;
  const tierLabel = n.tier === 'research_bridge' ? '研究衔接' : (TIERS[n.tier] || n.tier);
  $('detail-heading').innerHTML = `
    <div class="eyebrow">${esc(DISCIPLINES[n.discipline] || n.discipline)} · ${esc(n.branch)}</div>
    <h2 style="font-size:19px;margin:5px 0 3px;line-height:1.35">${esc(n.name)}</h2>
    ${n.name_en ? `<div style="font-size:12px;color:var(--muted)">${esc(n.name_en)}</div>` : ''}
    <div class="pill-row">
      <span class="pill teal">${esc(tierLabel)}</span>
      <span class="pill">强先修 入 ${n.hard_in} / 出 ${n.hard_out}</span>
      <span class="pill blue" title="自动结构与多模型一致性校验，尚未进行人工专家签审">automated_reviewed · human_verified: 0</span>
    </div>`;

  const content = $('detail-content');
  content.innerHTML = `<div style="padding:18px 0;color:var(--muted);font-size:12.5px">加载要点与方法适用边界…</div>`;
  const shard = await m.loadDisciplineShard(n.discipline, fetchJson);
  const res = shard.views[n.id] || { keypoints: [], learning_objectives: [], scope_distinction: '', merged_from_names_zh: [], taxonomy_refs: [] };

  if (state.detailTab === 'keypoints') {
    const kps = res.keypoints || [];
    content.innerHTML = kps.length ? kps.map(kp => `
      <article class="kp-card">
        <div class="pill-row" style="margin:0 0 4px">
          <span class="pill teal">${esc(KP_KINDS[kp.kind] || kp.kind || '核心要点')}</span>
          <span class="pill">canonical_reference</span>
        </div>
        <h4 class="math-text">${formatMathText(kp.title)}</h4>
        <div class="kp-body math-text">${formatMathText(kp.body)}</div>
        ${(kp.applicability_conditions || []).length || (kp.boundary_assumptions || []).length ? `<div class="kp-meta-box cond math-text"><b>适用条件与边界假设（When It Applies）</b>${[...(kp.applicability_conditions || []), ...(kp.boundary_assumptions || [])].map(x => `• ${formatMathText(x)}`).join('<br>')}</div>` : ''}
        ${kp.pitfall ? `<div class="kp-meta-box pitfall math-text"><b>常见误区（Common Pitfall）</b>${formatMathText(kp.pitfall)}</div>` : ''}
        ${kp.counterexample_or_nonexample ? `<div class="kp-meta-box cex math-text"><b>具体反例 / 非例（Counterexample）</b>${formatMathText(kp.counterexample_or_nonexample)}</div>` : ''}
      </article>`).join('') : `<div style="padding:16px 0;color:var(--muted)">暂无要点记录。</div>`;
  } else if (state.detailTab === 'prereqs') {
    const pres = m.prereqsOf.get(n.id) || [];
    const hardPres = pres.filter(e => e.strength === 'hard');
    const recPres = pres.filter(e => e.strength !== 'hard');
    const succs = m.succsOf.get(n.id) || [];
    const objs = res.learning_objectives || [];
    const merged = res.merged_from_names_zh || [];
    const fmtBtn = (e, dir) => {
      const peer = m.nodes[dir === 'from' ? e.from : e.to];
      return `<button class="rel-btn" data-jump="${esc(peer.key)}">
        <strong>${esc(peer.name)} <span class="pill ${e.scope === 'cross_discipline_bridge' ? 'bridge' : (e.strength === 'hard' ? 'teal' : '')}" style="margin-left:4px">${e.scope === 'cross_discipline_bridge' ? `跨科桥 · ${DISCIPLINES[peer.discipline]}` : (e.strength === 'hard' ? '强先修' : '推荐')}</span></strong>
        ${e.rationale ? `<small>${esc(e.rationale)}</small>` : ''}
      </button>`;
    };
    content.innerHTML = `
      ${objs.length ? `<h3 style="font-size:13px;margin:4px 0 8px;color:var(--teal-dark)">学习目标（${objs.length}）</h3>
        <ul style="margin:0 0 14px;padding-left:18px;font-size:12.5px;line-height:1.65;color:#2c4843">${objs.map(o => `<li style="margin:4px 0">${esc(o)}</li>`).join('')}</ul>` : ''}
      ${res.scope_distinction ? `<div class="kp-meta-box cond" style="margin-bottom:14px"><b>跨学科视角区分</b>${esc(res.scope_distinction)}</div>` : ''}
      <h3 style="font-size:13px;margin:8px 0 6px;color:var(--teal-dark)">强先修依赖（Hard DAG · ${hardPres.length}）</h3>
      <div class="rel-list">${hardPres.length ? hardPres.map(e => fmtBtn(e, 'from')).join('') : `<div style="font-size:12px;color:var(--muted)">入门根节点，无强前置阻塞。</div>`}</div>
      ${recPres.length ? `<h3 style="font-size:13px;margin:8px 0 6px;color:#9d4e1f">推荐关联前置（非强阻塞 · ${recPres.length}）</h3><div class="rel-list">${recPres.map(e => fmtBtn(e, 'from')).join('')}</div>` : ''}
      <h3 style="font-size:13px;margin:8px 0 6px;color:var(--teal-dark)">后继延伸概念（${succs.length}）</h3>
      <div class="rel-list">${succs.length ? succs.map(e => fmtBtn(e, 'to')).join('') : `<div style="font-size:12px;color:var(--muted)">暂无后继延伸概念。</div>`}</div>
      ${merged.length ? `<div class="kp-meta-box cex"><b>已无损归并同义别名</b>${merged.map(esc).join(' · ')}</div>` : ''}`;
    content.querySelectorAll('[data-jump]').forEach(btn => {
      btn.onclick = () => navigate(`#/concept/${encodeURIComponent(btn.dataset.jump)}`);
    });
  } else {
    const refMap = new Map();
    for (const kp of (res.keypoints || [])) {
      for (const r of (kp.references || [])) {
        if (!r.work_id) continue;
        if (!refMap.has(r.work_id)) refMap.set(r.work_id, new Set());
        if (r.locator) refMap.get(r.work_id).add(r.locator);
      }
    }
    content.innerHTML = refMap.size ? `
      <div class="kp-meta-box cond" style="margin-bottom:12px"><b>引用口径声明（canonical_reference）</b>以下均为经典教材主题导读指引，不伪造页码、定理编号或法条编号；<code>human_verified = 0</code>。</div>
      ${[...refMap.entries()].map(([wid, locs]) => {
        const b = m.textbookById.get(wid) || { title: wid, authors: [], edition: '' };
        return `<div class="tb-item">
          <strong>${esc(b.title)}</strong>
          <div class="tb-sub">${esc((b.authors || []).join(', '))} · ${esc(b.edition || '')}</div>
          <div style="font-size:12px;color:var(--teal-dark);margin-top:6px"><b>导读主题：</b>${[...locs].map(esc).join('；')}</div>
        </div>`;
      }).join('')}` : `<div style="padding:16px 0;color:var(--muted)">该概念暂未关联教材导读条目。</div>`;
  }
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
  $('path-title').textContent = `补学路径：${plan.target.name}`;
  $('path-description').textContent = `沿强先修零环 DAG 共溯源 ${plan.totalAncestors} 个强前置概念；勾选“已掌握”将自动裁剪其上游依赖。`;
  $('known-summary').textContent = `本地已标记掌握 ${state.known.size} 个概念 · 本路径已跳过 ${plan.skippedCount} 个前置`;
  $('path-content').innerHTML = plan.steps.map((n, idx) => {
    const isTarget = n.key === plan.target.key;
    const isKnown = state.known.has(n.key);
    return `<div style="display:flex;align-items:center;gap:10px;padding:9px 10px;border-bottom:1px solid var(--line)">
      <span class="pill ${isTarget ? 'teal' : ''}" style="min-width:28px;justify-content:center">${idx + 1}</span>
      <button style="flex:1;text-align:left" data-path-jump="${esc(n.key)}">
        <strong style="font-size:13px;color:${isTarget ? 'var(--teal-dark)' : 'var(--ink)'}">${esc(n.name)}</strong>
        <div style="font-size:11.5px;color:var(--muted)">${esc(DISCIPLINES[n.discipline])} · ${esc(n.branch)} · ${esc(n.tier === 'research_bridge' ? '研究衔接' : (TIERS[n.tier] || n.tier))}</div>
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
      navigate(`#/concept/${encodeURIComponent(btn.dataset.pathJump)}`);
    };
  });
}

function renderAbout() {
  const c = state.model.manifest.counts;
  const dl = state.model.download;
  $('about-stats').innerHTML = [
    [fmt(c.disciplines), '覆盖高校核心学科'],
    [fmt(c.canonical_branches), '规范二级学科分支'],
    [fmt(c.views_total), '精修概念视图'],
    [fmt(c.keypoints_total), '含边界/反例要点'],
    [fmt(c.hard_prerequisite_edges), '零环强先修 (+302 推荐)'],
    [fmt(c.textbooks), '闭集经典教材导读'],
  ].map(([num, lbl]) => `<div><strong>${num}</strong><span>${lbl}</span></div>`).join('');

  renderHeroNetwork($('hero-network'), state.model, key => navigate(`#/concept/${encodeURIComponent(key)}`));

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

function toggleFocusMode(force) {
  state.focusMode = force !== undefined ? force : !state.focusMode;
  $('atlas-shell').classList.toggle('focus-mode', state.focusMode);
  $('toggle-focus').setAttribute('aria-pressed', String(state.focusMode));
  $('toggle-focus').classList.toggle('active', state.focusMode);
  if (state.route.view === 'concept' && state.centerMode === 'network') {
    setTimeout(() => state.network.fit(), 60);
  }
}

async function applyRoute() {
  const r = parseRoute();
  state.route = r;
  const isAbout = r.view === 'about';
  $('about').hidden = !isAbout;
  $('atlas-shell').hidden = isAbout;

  $('nav-overview').classList.toggle('active', ['overview', 'discipline', 'branch'].includes(r.view));
  $('nav-concept').classList.toggle('active', r.view === 'concept');
  $('nav-about').classList.toggle('active', isAbout);

  if (isAbout) return;

  if (r.view === 'concept') {
    const key = (r.concept && state.model.byKey.has(r.concept)) ? r.concept : (state.selectedKey || state.model.manifest.defaultKey);
    state.selectedKey = key;
    $('nav-concept').href = `#/concept/${encodeURIComponent(key)}`;
    $('atlas-stage').hidden = true;
    $('explorer').hidden = false;
    renderSpine($('atlas-spine'), state.model, { ...r, concept: key }, navigate);
    renderBreadcrumb();
    if (state.centerMode === 'network') renderGraph();
    else await renderTextbookDirectory();
    await renderDetail();
  } else {
    $('explorer').hidden = true;
    $('atlas-stage').hidden = false;
    renderSpine($('atlas-spine'), state.model, r, navigate);
    renderBreadcrumb();
    if (r.view === 'discipline' && r.discipline) {
      renderDisciplineStage($('atlas-stage'), state.model, r.discipline, state.tierFilter, navigate);
    } else if (r.view === 'branch' && r.discipline && r.branch) {
      renderBranchStage($('atlas-stage'), state.model, r.discipline, r.branch, state.tierFilter, navigate);
    } else {
      renderOverviewStage($('atlas-stage'), state.model, state.tierFilter, navigate);
    }
  }
}

function bindEvents() {
  const inp = $('global-search');
  const sug = $('global-suggest');
  const paintSuggest = () => {
    const q = inp.value.trim();
    if (!q) { sug.hidden = true; return; }
    const hits = state.model.search(q, { tier: state.tierFilter, limit: 10 });
    sug.hidden = false;
    sug.innerHTML = hits.length ? hits.map(n => `
      <button class="suggest-row" data-pick="${esc(n.key)}">
        <strong>${esc(n.name)}</strong>
        <span>${esc(DISCIPLINES[n.discipline])} · ${esc(n.branch)} · ${esc(n.tier === 'research_bridge' ? '研究衔接' : (TIERS[n.tier] || n.tier))}</span>
      </button>`).join('') : `<div class="suggest-empty">未找到匹配概念</div>`;
    sug.querySelectorAll('[data-pick]').forEach(btn => {
      btn.onclick = () => {
        sug.hidden = true;
        inp.value = '';
        navigate(`#/concept/${encodeURIComponent(btn.dataset.pick)}`);
      };
    });
  };
  inp.addEventListener('input', paintSuggest);
  inp.addEventListener('focus', paintSuggest);
  document.addEventListener('click', ev => {
    if (!ev.target.closest('.header-search-wrap')) sug.hidden = true;
  });

  $('tier-filter').onchange = e => {
    state.tierFilter = e.target.value;
    if (state.route.view !== 'concept' && state.route.view !== 'about') applyRoute();
  };
  $('toggle-focus').onclick = () => toggleFocusMode();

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

  $('open-path').onclick = () => { renderPathDialog(); $('path-dialog').showModal(); };
  $('close-path').onclick = () => $('path-dialog').close();
  $('clear-known').onclick = () => {
    state.known.clear(); saveKnown(state.known); renderPathDialog(); toast('已清空本地掌握标记');
  };

  $('copy-link').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); toast('已复制当前概念永久链接'); }
    catch { toast('链接已更新至地址栏'); }
  };
  $('export-node').onclick = async () => {
    const n = state.model.byKey.get(state.selectedKey);
    if (!n) return;
    const shard = await state.model.loadDisciplineShard(n.discipline, fetchJson);
    const out = {
      graph_version: state.model.manifest.graph_version,
      review_status: 'automated_reviewed',
      human_verified: state.model.manifest.governance.human_verified,
      citation_level: state.model.manifest.governance.citation_level,
      view: n,
      details: shard.views[n.id],
      hard_prerequisites: (state.model.prereqsOf.get(n.id) || []).filter(e => e.strength === 'hard').map(e => ({ from: state.model.nodes[e.from].key, scope: e.scope, rationale: e.rationale })),
      recommended_prerequisites: (state.model.prereqsOf.get(n.id) || []).filter(e => e.strength !== 'hard').map(e => ({ from: state.model.nodes[e.from].key, scope: e.scope, rationale: e.rationale })),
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
    if (e.key === '/' && document.activeElement !== inp) {
      e.preventDefault(); inp.focus();
    } else if ((e.key === 'f' || e.key === 'F') && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'SELECT') {
      toggleFocusMode();
    }
  });
  window.addEventListener('hashchange', () => applyRoute());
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
    state.network = new NetworkView($('network'), key => navigate(`#/concept/${encodeURIComponent(key)}`), $('graph-tooltip'));
    state.selectedKey = manifest.defaultKey || state.model.nodes[0].key;
    $('header-stat').textContent = `v${manifest.graph_version} · ${fmt(manifest.counts.views_total)} 概念`;

    renderAbout();
    bindEvents();
    $('loading').hidden = true;
    await applyRoute();
  } catch (err) {
    $('loading-text').textContent = `加载失败：${err.message}（请通过 HTTP 服务访问，勿直接双击 HTML）`;
  }
}

boot();

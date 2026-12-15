import { DISCIPLINES, TIER_ORDER } from './model.mjs';

const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function svgEl(tag, attrs = {}, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

export const DISC_COLORS = {
  mathematics: '#236b62',
  physics: '#2e8074',
  chemistry: '#3f9688',
  'computer-science': '#2b597d',
  'electrical-engineering': '#3c7199',
  'mechanical-engineering': '#5287ad',
  biology: '#2f7a57',
  medicine: '#45946d',
  'economics-finance': '#b56028',
  law: '#c97a42',
};

export const TIER_COLORS = {
  undergrad_intro: '#7ab8a8',
  undergrad_core: '#286b62',
  grad_foundational: '#315f80',
  research_bridge: '#c46c3a',
};

const RING_ORDER = [
  'mathematics', 'physics', 'chemistry',
  'computer-science', 'electrical-engineering', 'mechanical-engineering',
  'biology', 'medicine',
  'economics-finance', 'law',
];

function polar(cx, cy, r, rad) {
  return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
}

function arcPath(cx, cy, r, a0, a1) {
  const p0 = polar(cx, cy, r, a0);
  const p1 = polar(cx, cy, r, a1);
  const large = (a1 - a0) > Math.PI ? 1 : 0;
  return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
}

/**
 * Interactive 10-Discipline Cross-Bridge Constellation (Chord/Arc Flow SVG)
 * Visualizes all 184 directed cross-discipline bridges (13 hard + 171 recommended).
 */
export function renderDisciplineConstellation(svgHost, readoutHost, model, onNavigate) {
  const W = 640, H = 430, cx = 320, cy = 215, R = 148;
  const counts = model.manifest.counts.views_by_discipline;

  // Aggregate directed cross-discipline bridges
  const pairMap = new Map();
  const discOut = new Map(RING_ORDER.map(d => [d, []]));
  const discIn = new Map(RING_ORDER.map(d => [d, []]));

  for (const e of model.edges) {
    if (e.scope !== 'cross_discipline_bridge') continue;
    const src = model.nodes[e.from], dst = model.nodes[e.to];
    if (!src || !dst || src.discipline === dst.discipline) continue;
    const key = `${src.discipline}->${dst.discipline}`;
    if (!pairMap.has(key)) {
      pairMap.set(key, { from: src.discipline, to: dst.discipline, hard: 0, rec: 0, total: 0, samples: [] });
    }
    const rec = pairMap.get(key);
    rec.total++;
    if (e.strength === 'hard') rec.hard++;
    else rec.rec++;
    if (rec.samples.length < 4) rec.samples.push({ src, dst, strength: e.strength, rationale: e.rationale });
  }
  for (const p of pairMap.values()) {
    discOut.get(p.from)?.push(p);
    discIn.get(p.to)?.push(p);
  }

  // Compute angular slices with small cluster gaps
  const totalViews = RING_ORDER.reduce((a, d) => a + (counts[d] || 1), 0);
  const gapSmall = 0.045;
  const gapCluster = 0.11;
  const clusterBreaks = new Set([2, 5, 7, 9]);
  const totalGap = RING_ORDER.reduce((a, _, idx) => a + (clusterBreaks.has(idx) ? gapCluster : gapSmall), 0);
  const availAngle = Math.PI * 2 - totalGap;

  let curA = -Math.PI / 2 - 0.12;
  const slices = new Map();
  RING_ORDER.forEach((d, idx) => {
    const span = (counts[d] / totalViews) * availAngle;
    const a0 = curA;
    const a1 = curA + span;
    const mid = (a0 + a1) / 2;
    slices.set(d, { d, a0, a1, mid, count: counts[d], color: DISC_COLORS[d] || '#286b62' });
    curA = a1 + (clusterBreaks.has(idx) ? gapCluster : gapSmall);
  });

  const svg = svgEl('svg', { viewBox: `0 16 ${W} ${H - 32}`, class: 'constellation-svg', role: 'img', 'aria-label': '十学科 184 条跨学科先修桥星图' });

  // Subtle concentric guide rings
  svg.append(svgEl('circle', { cx, cy, r: R + 10, fill: 'none', stroke: '#e6ede8', 'stroke-width': 1, 'stroke-dasharray': '3 4' }));
  svg.append(svgEl('circle', { cx, cy, r: R - 34, fill: 'none', stroke: '#eef3ef', 'stroke-width': 1 }));

  // Defs for arrowheads
  const defs = svgEl('defs');
  const mkArrow = (id, color) => {
    const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5.5, markerHeight: 5.5, orient: 'auto-start-reverse' });
    m.append(svgEl('path', { d: 'M1 1.5L8.5 5L1 8.5z', fill: color }));
    defs.append(m);
  };
  mkArrow('c-arr-hard', '#c46c3a');
  mkArrow('c-arr-rec', '#5b8a80');
  svg.append(defs);

  // Draw ribbons (recommended first, hard on top)
  const ribbonGroup = svgEl('g', { class: 'constellation-ribbons' });
  const pairs = [...pairMap.values()].sort((a, b) => (a.hard - b.hard) || (a.total - b.total));
  const ribbonEls = [];

  for (const p of pairs) {
    const sa = slices.get(p.from);
    const sb = slices.get(p.to);
    if (!sa || !sb) continue;
    // Slight angular offset along arc so outgoing & incoming paths don't stack on one pixel
    const aOut = sa.mid + 0.04;
    const aIn = sb.mid - 0.04;
    const p0 = polar(cx, cy, R - 10, aOut);
    const p1 = polar(cx, cy, R - 13, aIn);
    // Pull control point softly toward center
    const ctrlX = cx + ((p0.x + p1.x) / 2 - cx) * 0.14;
    const ctrlY = cy + ((p0.y + p1.y) / 2 - cy) * 0.14;
    const hasHard = p.hard > 0;
    const width = Math.min(7.5, 1.3 + Math.sqrt(p.total) * 1.45);
    const path = svgEl('path', {
      d: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
      fill: 'none',
      stroke: hasHard ? '#c46c3a' : sa.color,
      'stroke-width': width.toFixed(2),
      'stroke-linecap': 'round',
      'stroke-opacity': hasHard ? '0.78' : '0.32',
      'marker-end': hasHard ? 'url(#c-arr-hard)' : '',
      class: `c-ribbon${hasHard ? ' has-hard' : ''}`,
      'data-from': p.from,
      'data-to': p.to,
    });
    path.append(svgEl('title', {}, `${DISCIPLINES[p.from]} → ${DISCIPLINES[p.to]}：${p.total} 条跨科桥（${p.hard} 强先修 + ${p.rec} 推荐）`));
    ribbonGroup.append(path);
    ribbonEls.push({ el: path, p });
  }
  svg.append(ribbonGroup);

  // Center frosted badge rendered cleanly above ribbons (dynamic counts from real edges!)
  const totalBridges = pairs.reduce((a, p) => a + p.total, 0);
  const totalHardB = pairs.reduce((a, p) => a + p.hard, 0);
  const totalRecB = totalBridges - totalHardB;
  const centerG = svgEl('g', { class: 'constellation-center', style: 'pointer-events:none' });
  centerG.append(svgEl('circle', { cx, cy, r: 46, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#e1ebe6', 'stroke-width': 1.2 }));
  centerG.append(svgEl('text', { x: cx, y: cy - 6, 'text-anchor': 'middle', class: 'cc-big' }, String(totalBridges)));
  centerG.append(svgEl('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', class: 'cc-sub' }, '跨学科先修桥'));
  centerG.append(svgEl('text', { x: cx, y: cy + 26, 'text-anchor': 'middle', class: 'cc-tiny' }, `${totalHardB} 强 · ${totalRecB} 推荐`));
  svg.append(centerG);

  // Draw outer arcs + labels
  const arcGroup = svgEl('g', { class: 'constellation-arcs' });
  const arcEls = new Map();

  for (const s of slices.values()) {
    const g = svgEl('g', { class: 'c-slice', tabindex: 0, role: 'button', 'aria-label': `${DISCIPLINES[s.d]} (${s.count} 概念)` });
    const arc = svgEl('path', {
      d: arcPath(cx, cy, R, s.a0, s.a1),
      fill: 'none',
      stroke: s.color,
      'stroke-width': 15,
      'stroke-linecap': 'round',
      class: 'c-arc-path',
    });
    g.append(arc);

    // Label placed outside the ring cleanly
    const lp = polar(cx, cy, R + 27, s.mid);
    const rightSide = Math.cos(s.mid) >= -0.05;
    const nearTopBottom = Math.abs(Math.cos(s.mid)) < 0.25;
    const anchor = nearTopBottom ? 'middle' : (rightSide ? 'start' : 'end');
    const lbl = svgEl('text', {
      x: lp.x.toFixed(1),
      y: (lp.y + (Math.sin(s.mid) > 0.8 ? 8 : (Math.sin(s.mid) < -0.8 ? -4 : 3))).toFixed(1),
      'text-anchor': anchor,
      class: 'c-label',
    }, DISCIPLINES[s.d]);
    const sub = svgEl('text', {
      x: lp.x.toFixed(1),
      y: (lp.y + (Math.sin(s.mid) > 0.8 ? 20 : (Math.sin(s.mid) < -0.8 ? 8 : 15))).toFixed(1),
      'text-anchor': anchor,
      class: 'c-label-sub',
    }, `${s.count} 概念`);
    g.append(lbl, sub);

    g.addEventListener('mouseenter', () => focusDiscipline(s.d));
    g.addEventListener('focus', () => focusDiscipline(s.d));
    g.addEventListener('click', () => onNavigate(`#/discipline/${encodeURIComponent(s.d)}`));
    g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onNavigate(`#/discipline/${encodeURIComponent(s.d)}`); } });

    arcGroup.append(g);
    arcEls.set(s.d, g);
  }
  svg.append(arcGroup);

  let activeDisc = 'mathematics';

  function renderReadout(disc) {
    const outList = (discOut.get(disc) || []).slice().sort((a, b) => b.total - a.total);
    const inList = (discIn.get(disc) || []).slice().sort((a, b) => b.total - a.total);
    const outTotal = outList.reduce((a, b) => a + b.total, 0);
    const outHard = outList.reduce((a, b) => a + b.hard, 0);
    const inTotal = inList.reduce((a, b) => a + b.total, 0);
    const inHard = inList.reduce((a, b) => a + b.hard, 0);
    const samples = [...outList, ...inList].flatMap(p => p.samples).slice(0, 5);

    readoutHost.innerHTML = `
      <div class="ro-head">
        <div>
          <span class="ro-dot" style="background:${DISC_COLORS[disc]}"></span>
          <strong>${esc(DISCIPLINES[disc])}</strong>
          <small>${counts[disc]} 概念</small>
        </div>
        <button class="button primary compact" data-ro-nav="#/discipline/${encodeURIComponent(disc)}">进入学科 →</button>
      </div>
      <div class="ro-metrics">
        <div><b>${outTotal}</b><span>对外支撑跨科桥（含 ${outHard} 强先修）</span></div>
        <div><b>${inTotal}</b><span>引入外部前置桥（含 ${inHard} 强先修）</span></div>
      </div>
      ${outList.length ? `<div class="ro-section">
        <div class="ro-label">主要输出流向</div>
        <div class="ro-flows">${outList.slice(0, 5).map(p => `<button class="ro-flow-pill" data-ro-focus="${p.to}"><span>→ ${esc(DISCIPLINES[p.to])}</span><b>${p.total}${p.hard ? ` (${p.hard}强)` : ''}</b></button>`).join('')}</div>
      </div>` : ''}
      ${inList.length ? `<div class="ro-section">
        <div class="ro-label">主要前置来源</div>
        <div class="ro-flows">${inList.slice(0, 5).map(p => `<button class="ro-flow-pill" data-ro-focus="${p.from}"><span>← ${esc(DISCIPLINES[p.from])}</span><b>${p.total}${p.hard ? ` (${p.hard}强)` : ''}</b></button>`).join('')}</div>
      </div>` : ''}
      <div class="ro-section">
        <div class="ro-label">真实跨科桥样例（点击直达概念工作台）</div>
        <div class="ro-samples">
          ${samples.map(s => `<button class="ro-sample-btn" data-ro-nav="#/concept/${encodeURIComponent(s.dst.key)}">
            <span class="pill ${s.strength === 'hard' ? 'teal' : 'bridge'}">${s.strength === 'hard' ? '强桥' : '推荐'}</span>
            <strong>${esc(s.src.name)} → ${esc(s.dst.name)}</strong>
            <small>${esc(DISCIPLINES[s.src.discipline])} → ${esc(DISCIPLINES[s.dst.discipline])}</small>
          </button>`).join('')}
        </div>
      </div>`;

    readoutHost.querySelectorAll('[data-ro-nav]').forEach(btn => {
      btn.onclick = () => onNavigate(btn.dataset.roNav);
    });
    readoutHost.querySelectorAll('[data-ro-focus]').forEach(btn => {
      btn.onclick = () => focusDiscipline(btn.dataset.roFocus);
    });
  }

  function focusDiscipline(disc) {
    activeDisc = disc;
    for (const [d, g] of arcEls.entries()) {
      g.classList.toggle('is-active', d === disc);
      g.classList.toggle('is-dim', d !== disc && !ribbonEls.some(r => (r.p.from === disc && r.p.to === d) || (r.p.to === disc && r.p.from === d)));
    }
    for (const { el, p } of ribbonEls) {
      const hit = p.from === disc || p.to === disc;
      el.setAttribute('stroke-opacity', hit ? (p.hard > 0 ? '0.95' : '0.78') : '0.06');
    }
    renderReadout(disc);
  }

  svgHost.replaceChildren(svg);
  focusDiscipline(activeDisc);
}

/**
 * Interactive Branch-to-Branch Curriculum Dependency Map for #/discipline/<d>
 */
export function renderBranchMap(container, model, discipline, tierFilter, onNavigate) {
  const branches = [...model.branches.values()]
    .filter(b => b.discipline === discipline)
    .map(b => {
      const filtered = b.nodes.filter(n => !tierFilter || n.tier === tierFilter);
      const tierCounts = { undergrad_intro: 0, undergrad_core: 0, grad_foundational: 0, research_bridge: 0 };
      let tierSum = 0;
      for (const n of b.nodes) {
        tierCounts[n.tier] = (tierCounts[n.tier] || 0) + 1;
        tierSum += TIER_ORDER[n.tier] ?? 1;
      }
      return {
        branch: b.branch,
        count: filtered.length,
        total: b.nodes.length,
        avgTier: b.nodes.length ? tierSum / b.nodes.length : 1,
        tierCounts,
      };
    })
    .filter(b => b.count > 0);

  if (!branches.length) {
    container.innerHTML = '';
    return;
  }

  // Aggregate intra-discipline branch-to-branch prerequisite edges
  const bSet = new Set(branches.map(b => b.branch));
  const edgeMap = new Map();
  for (const e of model.edges) {
    const src = model.nodes[e.from], dst = model.nodes[e.to];
    if (!src || !dst || src.discipline !== discipline || dst.discipline !== discipline) continue;
    if (src.branch === dst.branch || !bSet.has(src.branch) || !bSet.has(dst.branch)) continue;
    const k = `${src.branch}=>${dst.branch}`;
    if (!edgeMap.has(k)) edgeMap.set(k, { from: src.branch, to: dst.branch, hard: 0, total: 0 });
    const rec = edgeMap.get(k);
    rec.total++;
    if (e.strength === 'hard') rec.hard++;
  }
  const bEdges = [...edgeMap.values()];

  // Partition branches into 3 clean horizontal progression columns by avgTier (foundational -> core -> advanced)
  const sorted = branches.slice().sort((a, b) => a.avgTier - b.avgTier || b.count - a.count);
  const cols = [[], [], []];
  const perCol = Math.ceil(sorted.length / 3);
  sorted.forEach((b, idx) => {
    const cIdx = Math.min(2, Math.floor(idx / perCol));
    cols[cIdx].push(b);
  });

  const W = 980;
  const maxRows = Math.max(...cols.map(c => c.length), 1);
  const rowH = 60;
  const H = Math.max(270, maxRows * rowH + 64);
  const colX = [165, 490, 815];
  const cardW = 228, cardH = 44;

  const pos = new Map();
  cols.forEach((col, ci) => {
    const startY = (H - (col.length - 1) * rowH) / 2 + 12;
    col.forEach((b, ri) => {
      pos.set(b.branch, { x: colX[ci], y: startY + ri * rowH, col: ci, b });
    });
  });

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'branch-map-svg', role: 'img', 'aria-label': `${DISCIPLINES[discipline]} 分支先修课程脉络图` });

  // Column stage headers
  const stageNames = ['基础与核心前置分支', '主干专业分支', '进阶与研究衔接分支'];
  colX.forEach((x, i) => {
    svg.append(svgEl('text', { x, y: 20, 'text-anchor': 'middle', class: 'bm-col-hdr' }, stageNames[i]));
  });

  const defs = svgEl('defs');
  const mk = (id, fill) => {
    const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5.5, markerHeight: 5.5, orient: 'auto' });
    m.append(svgEl('path', { d: 'M1 1.5L9 5L1 8.5z', fill }));
    defs.append(m);
  };
  mk('bm-arr', '#7a9e95');
  mk('bm-arr-hi', '#c46c3a');
  svg.append(defs);

  const edgeLayer = svgEl('g');
  const edgeObjs = [];
  for (const e of bEdges) {
    const a = pos.get(e.from), b = pos.get(e.to);
    if (!a || !b) continue;
    let d;
    if (a.col < b.col) {
      const x1 = a.x + cardW / 2, y1 = a.y;
      const x2 = b.x - cardW / 2 - 4, y2 = b.y;
      const mx = (x1 + x2) / 2;
      d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
    } else if (a.col > b.col) {
      const x1 = a.x - cardW / 2, y1 = a.y;
      const x2 = b.x + cardW / 2 + 4, y2 = b.y;
      const mx = (x1 + x2) / 2;
      d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
    } else {
      // Same column: neat side arc
      const side = a.col === 2 ? 1 : -1;
      const x1 = a.x + side * (cardW / 2), y1 = a.y;
      const x2 = b.x + side * (cardW / 2), y2 = b.y;
      const bulge = x1 + side * 42;
      d = `M ${x1} ${y1} C ${bulge} ${y1}, ${bulge} ${y2}, ${x2} ${y2}`;
    }
    const p = svgEl('path', {
      d,
      fill: 'none',
      stroke: e.hard > 0 ? '#5b8a80' : '#b7c7c1',
      'stroke-width': Math.min(3.5, 1.1 + Math.log2(e.total + 1) * 0.75).toFixed(2),
      'stroke-opacity': '0.45',
      'stroke-dasharray': e.hard > 0 ? '' : '4 3',
      'marker-end': 'url(#bm-arr)',
      class: 'bm-edge',
    });
    p.append(svgEl('title', {}, `${e.from} → ${e.to}：${e.total} 条跨分支先修（${e.hard} 强先修）`));
    edgeLayer.append(p);
    edgeObjs.push({ el: p, e });
  }
  svg.append(edgeLayer);

  const nodeLayer = svgEl('g');
  const nodeMap = new Map();
  const accent = DISC_COLORS[discipline] || '#286b62';

  for (const [brName, info] of pos.entries()) {
    const g = svgEl('g', { transform: `translate(${info.x - cardW / 2} ${info.y - cardH / 2})`, class: 'bm-node', tabindex: 0, role: 'button' });
    g.append(svgEl('rect', { width: cardW, height: cardH, rx: 9, fill: '#fff', stroke: '#d6e2dc', 'stroke-width': 1.2, class: 'bm-rect' }));

    // Mini 4-tier proportional bar at the bottom of the branch card
    let bx = 8;
    const barW = cardW - 16;
    const tot = Math.max(info.b.total, 1);
    for (const tk of ['undergrad_intro', 'undergrad_core', 'grad_foundational', 'research_bridge']) {
      const w = (info.b.tierCounts[tk] / tot) * barW;
      if (w > 0.5) {
        g.append(svgEl('rect', { x: bx.toFixed(1), y: cardH - 6, width: w.toFixed(1), height: 3, rx: 1.5, fill: TIER_COLORS[tk] }));
        bx += w;
      }
    }

    const short = brName.length > 13 ? brName.slice(0, 12) + '…' : brName;
    g.append(svgEl('text', { x: 12, y: 24, class: 'bm-title' }, short));
    // Count badge
    g.append(svgEl('rect', { x: cardW - 42, y: 10, width: 32, height: 18, rx: 9, fill: '#eef5f2' }));
    g.append(svgEl('text', { x: cardW - 26, y: 22.5, 'text-anchor': 'middle', class: 'bm-cnt', fill: accent }, String(info.b.count)));

    g.append(svgEl('title', {}, `${brName}（${info.b.count} 概念）— 点击进入分支概念列表`));

    const highlight = on => {
      const related = new Set([brName]);
      for (const { el, e } of edgeObjs) {
        const hit = e.from === brName || e.to === brName;
        if (hit) { related.add(e.from); related.add(e.to); }
        el.setAttribute('stroke-opacity', on ? (hit ? '0.92' : '0.08') : '0.45');
        el.setAttribute('stroke', on && hit ? (e.from === brName ? '#286b62' : '#c46c3a') : (e.hard > 0 ? '#5b8a80' : '#b7c7c1'));
        el.setAttribute('marker-end', on && hit && e.to === brName ? 'url(#bm-arr-hi)' : 'url(#bm-arr)');
      }
      for (const [k, ng] of nodeMap.entries()) {
        ng.classList.toggle('is-dim', on && !related.has(k));
        ng.classList.toggle('is-active', on && k === brName);
      }
    };

    g.addEventListener('mouseenter', () => highlight(true));
    g.addEventListener('mouseleave', () => highlight(false));
    g.addEventListener('click', () => onNavigate(`#/branch/${encodeURIComponent(discipline)}/${encodeURIComponent(brName)}`));
    g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onNavigate(`#/branch/${encodeURIComponent(discipline)}/${encodeURIComponent(brName)}`); } });

    nodeLayer.append(g);
    nodeMap.set(brName, g);
  }
  svg.append(nodeLayer);
  container.replaceChildren(svg);
}

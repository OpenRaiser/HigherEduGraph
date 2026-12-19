import { InvertedIndex, search as bm25Search } from './core/bm25.mjs';

export const DISCIPLINES = {
  mathematics: '数学',
  physics: '物理',
  'computer-science': '计算机',
  'electrical-engineering': '电气工程',
  'mechanical-engineering': '机械工程',
  chemistry: '化学',
  biology: '生物学',
  medicine: '医学',
  'economics-finance': '经济金融',
  law: '法学',
};

export const TIERS = {
  undergrad_intro: '本科入门',
  undergrad_core: '本科核心',
  grad_foundational: '研究生基础',
  research_bridge: '研究衔接',
};

export const TIER_ORDER = {
  undergrad_intro: 0,
  undergrad_core: 1,
  grad_foundational: 2,
  research_bridge: 3,
};

export const KP_KINDS = {
  definition: '核心定义',
  theorem: '核心定理',
  formula: '关键公式',
  mechanism: '机理与原理',
  method: '方法与算法',
  example: '典型例证',
  principle: '基本原则',
  rule: '核心规则',
  concept: '核心要点',
};

const ZH_COLLATOR = new Intl.Collator('zh-CN');

export class HigherEduGraphModel {
  constructor(manifest, graph, searchJson = null, textbooks = [], download = null, anchors = [], alignment = null) {
    this.manifest = manifest;
    this.download = download;
    this.textbooks = [];
    this.textbookById = new Map();
    this.anchors = [];
    this.anchorsByKey = new Map();
    this.alignment = null;
    this.attachMeta({ textbooks, download, anchors, alignment });

    if (graph.v === 2 && Array.isArray(graph.disciplines)) {
      const { disciplines, branches, tiers } = graph;
      this.nodes = graph.nodes.map((r, id) => ({
        id,
        key: r[0],
        concept_key: r[1],
        name: r[2],
        name_en: r[3],
        discipline: disciplines[r[4]],
        branch: branches[r[5]],
        tier: tiers[r[6]],
        hard_in: r[7],
        hard_out: r[8],
        aliases: r[9] || [],
      }));
    } else {
      this.nodes = graph.nodes.map((n, id) => ({ ...n, id }));
    }
    this.byKey = new Map(this.nodes.map(n => [n.key, n]));
    this.searchIndex = searchJson ? InvertedIndex.deserialize(searchJson) : null;

    // Adjacency lists: edges = [fromId, toId, strengthCode (0=hard, 1=recommended), scopeCode (0=intra, 1=bridge), rationale]
    this.prereqsOf = new Map();
    this.succsOf = new Map();
    this.edges = graph.edges.map(([from, to, sCode, scCode, rationale]) => ({
      from,
      to,
      strength: sCode === 0 ? 'hard' : 'recommended',
      scope: scCode === 1 ? 'cross_discipline_bridge' : 'intra_discipline',
      rationale: rationale || '',
    }));

    for (const e of this.edges) {
      if (!this.prereqsOf.has(e.to)) this.prereqsOf.set(e.to, []);
      this.prereqsOf.get(e.to).push(e);
      if (!this.succsOf.has(e.from)) this.succsOf.set(e.from, []);
      this.succsOf.get(e.from).push(e);
    }

    // Group branches per discipline
    this.branches = new Map();
    for (const n of this.nodes) {
      const k = `${n.discipline}::${n.branch}`;
      if (!this.branches.has(k)) {
        this.branches.set(k, { discipline: n.discipline, branch: n.branch, nodes: [] });
      }
      this.branches.get(k).nodes.push(n);
    }
    for (const b of this.branches.values()) {
      b.nodes.sort((a, c) => (TIER_ORDER[a.tier] - TIER_ORDER[c.tier]) || ZH_COLLATOR.compare(a.name, c.name));
    }

    this.shardCache = new Map();
  }

  attachSearchIndex(searchJson) {
    if (searchJson && !this.searchIndex) {
      this.searchIndex = InvertedIndex.deserialize(searchJson);
    }
    return this.searchIndex;
  }

  attachMeta({ textbooks, download, anchors, alignment } = {}) {
    if (Array.isArray(textbooks)) {
      this.textbooks = textbooks;
      this.textbookById = new Map(textbooks.map(t => [t.work_id, t]));
    }
    if (download !== undefined && download !== null) this.download = download;
    if (Array.isArray(anchors)) {
      this.anchors = anchors;
      this.anchorsByKey = new Map();
      for (const a of anchors) {
        if (!this.anchorsByKey.has(a.view_id)) this.anchorsByKey.set(a.view_id, []);
        this.anchorsByKey.get(a.view_id).push(a);
      }
    }
    if (alignment !== undefined && alignment !== null) this.alignment = alignment;
  }

  async loadDisciplineShard(discipline, fetchJson) {
    if (this.shardCache.has(discipline)) return this.shardCache.get(discipline);
    const data = await fetchJson(`data/resources/${discipline}.json`);
    this.shardCache.set(discipline, data);
    return data;
  }

  search(query, { discipline = '', tier = '', limit = 120 } = {}) {
    const q = (query || '').trim();
    if (!q) {
      return this.nodes
        .filter(n => (!discipline || n.discipline === discipline) && (!tier || n.tier === tier))
        .slice(0, limit);
    }
    const qLow = q.toLowerCase();
    const bm25Hits = this.searchIndex ? (bm25Search(this.searchIndex, q, { limit: 300 }).items || []) : [];
    const scoreMap = new Map();
    for (const h of bm25Hits) {
      const node = this.byKey.get(h.key);
      if (!node) continue;
      if (discipline && node.discipline !== discipline) continue;
      if (tier && node.tier !== tier) continue;
      scoreMap.set(node.id, h.score);
    }
    // Also support exact/substring matches on English name, key, or branch
    for (const n of this.nodes) {
      if (discipline && n.discipline !== discipline) continue;
      if (tier && n.tier !== tier) continue;
      const hay = `${n.name} ${n.name_en || ''} ${n.branch} ${n.key} ${(n.aliases || []).join(' ')}`.toLowerCase();
      if (hay.includes(qLow)) {
        const boost = n.name.toLowerCase() === qLow || (n.name_en || '').toLowerCase() === qLow ? 100 : 12;
        scoreMap.set(n.id, (scoreMap.get(n.id) || 0) + boost);
      }
    }
    return [...scoreMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => this.nodes[id]);
  }

  neighborhood(focusKey, { direction = 'both', depth = 2, strength = 'all', maxNodes = 42 } = {}) {
    const focus = this.byKey.get(focusKey);
    if (!focus) return { nodes: [], edges: [], truncated: false };
    const allow = e => strength === 'all' || e.strength === 'hard';
    const picked = new Map([[focus.id, { ...focus, role: 'focus', depth: 0 }]]);
    let truncated = false;

    const bfs = (dir) => {
      const queue = [[focus.id, 0]];
      const seen = new Set([focus.id]);
      while (queue.length) {
        const [cur, d] = queue.shift();
        if (d >= depth) continue;
        const list = (dir === 'pre' ? this.prereqsOf.get(cur) : this.succsOf.get(cur)) || [];
        // Prefer hard edges & cross-discipline bridges first
        const ordered = [...list].filter(allow).sort((a, b) => {
          const sa = (a.strength === 'hard' ? 0 : 2) + (a.scope === 'cross_discipline_bridge' ? 0 : 1);
          const sb = (b.strength === 'hard' ? 0 : 2) + (b.scope === 'cross_discipline_bridge' ? 0 : 1);
          return sa - sb;
        });
        for (const e of ordered) {
          const nxt = dir === 'pre' ? e.from : e.to;
          if (seen.has(nxt)) continue;
          if (picked.size >= maxNodes) {
            truncated = true;
            continue;
          }
          seen.add(nxt);
          const nObj = this.nodes[nxt];
          const isBridge = nObj.discipline !== focus.discipline;
          if (!picked.has(nxt)) {
            picked.set(nxt, {
              ...nObj,
              role: isBridge ? 'bridge' : (dir === 'pre' ? 'prerequisite' : 'successor'),
              dir: dir === 'pre' ? 'prerequisite' : 'successor',
              depth: d + 1,
            });
          }
          queue.push([nxt, d + 1]);
        }
      }
    };

    if (direction === 'both' || direction === 'prerequisites') bfs('pre');
    if (direction === 'both' || direction === 'successors') bfs('succ');

    const subEdges = this.edges.filter(e => allow(e) && picked.has(e.from) && picked.has(e.to));
    return { nodes: [...picked.values()], edges: subEdges, truncated };
  }

  learningPath(targetKey, knownSet = new Set()) {
    const target = this.byKey.get(targetKey);
    if (!target) return { target: null, steps: [], skippedCount: 0, totalAncestors: 0 };

    // Collect all hard-prerequisite ancestors of target
    const ancestors = new Set([target.id]);
    const stack = [target.id];
    while (stack.length) {
      const cur = stack.pop();
      for (const e of (this.prereqsOf.get(cur) || [])) {
        if (e.strength !== 'hard') continue;
        if (!ancestors.has(e.from)) {
          ancestors.add(e.from);
          stack.push(e.from);
        }
      }
    }

    // Expand known set downward: if a node is mastered, its hard prerequisites are treated as satisfied
    const satisfied = new Set();
    const kStack = [...knownSet].map(k => this.byKey.get(k)?.id).filter(id => id !== undefined && ancestors.has(id));
    for (const id of kStack) satisfied.add(id);
    while (kStack.length) {
      const cur = kStack.pop();
      for (const e of (this.prereqsOf.get(cur) || [])) {
        if (e.strength !== 'hard') continue;
        if (ancestors.has(e.from) && !satisfied.has(e.from)) {
          satisfied.add(e.from);
          kStack.push(e.from);
        }
      }
    }

    // Kahn's topological sort on remaining ancestors
    const active = [...ancestors].filter(id => id === target.id || !satisfied.has(id));
    const activeSet = new Set(active);
    const indeg = new Map(active.map(id => [id, 0]));
    const adj = new Map(active.map(id => [id, []]));
    for (const id of active) {
      for (const e of (this.prereqsOf.get(id) || [])) {
        if (e.strength === 'hard' && activeSet.has(e.from)) {
          adj.get(e.from).push(id);
          indeg.set(id, indeg.get(id) + 1);
        }
      }
    }

    const ready = active.filter(id => indeg.get(id) === 0)
      .sort((a, b) => (TIER_ORDER[this.nodes[a].tier] - TIER_ORDER[this.nodes[b].tier]) || this.nodes[a].name.localeCompare(this.nodes[b].name, 'zh-CN'));

    const order = [];
    while (ready.length) {
      const cur = ready.shift();
      order.push(this.nodes[cur]);
      for (const nxt of adj.get(cur)) {
        indeg.set(nxt, indeg.get(nxt) - 1);
        if (indeg.get(nxt) === 0) {
          ready.push(nxt);
          ready.sort((a, b) => (TIER_ORDER[this.nodes[a].tier] - TIER_ORDER[this.nodes[b].tier]) || this.nodes[a].name.localeCompare(this.nodes[b].name, 'zh-CN'));
        }
      }
    }

    return {
      target,
      steps: order,
      skippedCount: ancestors.size - active.length,
      totalAncestors: ancestors.size - 1,
    };
  }
}

import { readFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { InvertedIndex, search as bm25Search } from '../web/core/bm25.mjs';
import { verifyReleaseArchive } from './verify-public-site.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const VERSION = '1.1.0';

export const TIER_ORDER = {
  undergrad_intro: 0,
  undergrad_core: 1,
  grad_foundational: 2,
  research_bridge: 3,
};

export const DISCIPLINE_NAMES = {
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

export async function ensureUnpacked(repoRoot = ROOT) {
  const source = path.join(repoRoot, `data/open/v${VERSION}`);
  try {
    await stat(path.join(source, 'manifest.json'));
    return source;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const archive = path.join(repoRoot, `data/higher-edugraph-v${VERSION}.tar.gz`);
  const expected = (await readFile(`${archive}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  const actual = createHash('sha256').update(await readFile(archive)).digest('hex');
  if (!/^[0-9a-f]{64}$/.test(expected) || actual !== expected) {
    throw new Error('Release archive SHA-256 checksum mismatch');
  }
  verifyReleaseArchive(archive, VERSION);
  await mkdir(path.dirname(source), { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', path.dirname(source), `v${VERSION}`], { stdio: 'pipe' });
  return source;
}

const readJson = async p => JSON.parse(await readFile(p, 'utf8'));
const readLines = async p => (await readFile(p, 'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse);

let _cachedEngine = null;

export class HigherEduGraphEngine {
  constructor({ manifest, views, keypointsByView, edges, textbooks, aliasMap, anchors, alignment }) {
    this.manifest = manifest;
    this.views = views;
    this.viewById = new Map(views.map(v => [v.view_id, v]));
    this.keypointsByView = keypointsByView;
    this.edges = edges;
    this.textbooks = new Map(textbooks.map(w => [w.work_id, w]));
    this.aliasMap = aliasMap || {};
    this.anchors = anchors || [];
    this.anchorsByView = new Map();
    for (const a of this.anchors) {
      if (!this.anchorsByView.has(a.view_id)) this.anchorsByView.set(a.view_id, []);
      this.anchorsByView.get(a.view_id).push(a);
    }
    this.alignment = alignment || null;
    this.prereqsOf = new Map();
    this.succsOf = new Map();
    for (const e of edges) {
      if (!this.prereqsOf.has(e.target_view)) this.prereqsOf.set(e.target_view, []);
      this.prereqsOf.get(e.target_view).push(e);
      if (!this.succsOf.has(e.source_view)) this.succsOf.set(e.source_view, []);
      this.succsOf.get(e.source_view).push(e);
    }

    this.index = new InvertedIndex();
    for (const v of views) {
      this.index.addDoc({
        key: v.view_id,
        name: `${v.local_name_zh} ${v.local_name_en || ''}`,
        aliases: v.merged_from_names_zh || [],
        levelPath: [v.discipline, v.canonical_branch],
      });
    }
  }

  static async load(repoRoot = ROOT) {
    if (repoRoot === ROOT && _cachedEngine) return _cachedEngine;
    const source = await ensureUnpacked(repoRoot);
    const manifest = await readJson(path.join(source, 'manifest.json'));
    const tb = await readJson(path.join(source, 'textbooks_registry.json'));
    const am = await readJson(path.join(source, 'alias_map.json'));
    const anc = await readJson(path.join(source, 'syllabus_anchors.json')).catch(() => ({ anchors: [] }));
    const align = await readJson(path.join(source, 'catalog_alignment.json')).catch(() => null);
    const edges = await readLines(path.join(source, 'prerequisites.jsonl'));
    const views = [];
    const keypointsByView = new Map();
    for (const d of manifest.disciplines) {
      const vs = await readLines(path.join(source, 'views', `${d}.jsonl`));
      views.push(...vs);
      const kps = await readLines(path.join(source, 'keypoints', `${d}.jsonl`));
      for (const kp of kps) {
        if (!keypointsByView.has(kp.view_id)) keypointsByView.set(kp.view_id, []);
        keypointsByView.get(kp.view_id).push(kp);
      }
    }
    const eng = new HigherEduGraphEngine({
      manifest,
      views,
      keypointsByView,
      edges,
      textbooks: tb.works,
      aliasMap: am.legacy_to_canonical || {},
      anchors: anc.anchors || [],
      alignment: align,
    });
    if (repoRoot === ROOT) _cachedEngine = eng;
    return eng;
  }

  resolveViewId(raw) {
    const id = String(raw || '').trim();
    if (this.viewById.has(id)) return { view_id: id, resolved_via_alias: false };
    if (this.aliasMap[id] && this.viewById.has(this.aliasMap[id])) {
      return { view_id: this.aliasMap[id], resolved_via_alias: true, original_id: id };
    }
    return { view_id: null, resolved_via_alias: false, original_id: id };
  }

  governanceMeta() {
    return {
      graph_version: this.manifest.graph_version,
      review_status: 'automated_reviewed',
      human_verified: this.manifest.governance.human_verified,
      citation_level: this.manifest.governance.citation_level,
    };
  }

  search(query, { discipline = '', tier = '', limit = 10 } = {}) {
    const q = String(query || '').trim();
    const maxN = Math.max(1, Math.min(Number(limit) || 10, 100));
    if (!q) {
      const rows = this.views
        .filter(v => (!discipline || v.discipline === discipline) && (!tier || v.tier === tier))
        .slice(0, maxN);
      return {
        ...this.governanceMeta(),
        query: q,
        total_returned: rows.length,
        results: rows.map(v => this._summaryView(v, 1.0)),
      };
    }

    const qLow = q.toLowerCase();
    const scoreMap = new Map();
    const bm25Hits = bm25Search(this.index, q, { limit: 300 }).items || [];
    for (const h of bm25Hits) {
      const v = this.viewById.get(h.key);
      if (!v) continue;
      if (discipline && v.discipline !== discipline) continue;
      if (tier && v.tier !== tier) continue;
      scoreMap.set(v.view_id, h.score);
    }
    for (const v of this.views) {
      if (discipline && v.discipline !== discipline) continue;
      if (tier && v.tier !== tier) continue;
      const hay = `${v.local_name_zh} ${v.local_name_en || ''} ${v.canonical_branch} ${v.view_id} ${(v.merged_from_names_zh || []).join(' ')}`.toLowerCase();
      if (hay.includes(qLow)) {
        const boost = v.local_name_zh.toLowerCase() === qLow || (v.local_name_en || '').toLowerCase() === qLow || v.view_id.toLowerCase() === qLow ? 100 : 12;
        scoreMap.set(v.view_id, (scoreMap.get(v.view_id) || 0) + boost);
      }
    }

    const ordered = [...scoreMap.entries()]
      .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
      .slice(0, maxN);
    return {
      ...this.governanceMeta(),
      query: q,
      total_returned: ordered.length,
      results: ordered.map(([vid, sc]) => this._summaryView(this.viewById.get(vid), Number(sc.toFixed(4)))),
    };
  }

  _summaryView(v, score) {
    return {
      view_id: v.view_id,
      discipline: v.discipline,
      canonical_branch: v.canonical_branch,
      tier: v.tier,
      local_name_zh: v.local_name_zh,
      local_name_en: v.local_name_en || '',
      hard_in_degree: v.hard_in_degree || 0,
      hard_out_degree: v.hard_out_degree || 0,
      score,
    };
  }

  getConcept(viewIdOrAlias) {
    const res = this.resolveViewId(viewIdOrAlias);
    if (!res.view_id) {
      return { ...this.governanceMeta(), found: false, error: `Unknown view_id or alias: ${viewIdOrAlias}` };
    }
    const v = this.viewById.get(res.view_id);
    const kps = this.keypointsByView.get(v.view_id) || [];
    const pres = this.prereqsOf.get(v.view_id) || [];
    const succs = this.succsOf.get(v.view_id) || [];

    const tbMap = new Map();
    for (const kp of kps) {
      for (const r of (kp.references || [])) {
        if (r.work_id && !tbMap.has(r.work_id)) {
          const w = this.textbooks.get(r.work_id);
          if (w) tbMap.set(r.work_id, { ...w, citation_level: 'canonical_reference' });
        }
      }
    }

    return {
      ...this.governanceMeta(),
      found: true,
      resolved_via_alias: res.resolved_via_alias,
      ...(res.resolved_via_alias ? { original_id: res.original_id } : {}),
      view: v,
      keypoints: kps,
      hard_prerequisites: pres.filter(e => e.strength === 'hard').map(e => this._fmtEdge(e, 'from')),
      recommended_prerequisites: pres.filter(e => e.strength !== 'hard').map(e => this._fmtEdge(e, 'from')),
      hard_successors: succs.filter(e => e.strength === 'hard').map(e => this._fmtEdge(e, 'to')),
      recommended_successors: succs.filter(e => e.strength !== 'hard').map(e => this._fmtEdge(e, 'to')),
      syllabus_anchors: this.anchorsByView.get(v.view_id) || [],
      textbooks: [...tbMap.values()],
    };
  }

  _fmtEdge(e, dir) {
    const peerId = dir === 'from' ? e.source_view : e.target_view;
    const peer = this.viewById.get(peerId);
    return {
      view_id: peerId,
      local_name_zh: peer?.local_name_zh || peerId,
      discipline: peer?.discipline || '',
      tier: peer?.tier || '',
      strength: e.strength,
      edge_scope: e.edge_scope,
      required_for_step: e.required_for_step || '',
      rationale: e.rationale || '',
    };
  }

  learningPath(targetViewId, knownViews = []) {
    const res = this.resolveViewId(targetViewId);
    if (!res.view_id) {
      return { ...this.governanceMeta(), found: false, error: `Unknown target view_id: ${targetViewId}` };
    }
    const target = res.view_id;
    const knownResolved = new Set(
      (knownViews || []).map(k => this.resolveViewId(k).view_id).filter(Boolean)
    );

    // Collect hard-DAG ancestors only (never mix recommended edges into hard path)
    const ancestors = new Set([target]);
    const stack = [target];
    while (stack.length) {
      const cur = stack.pop();
      for (const e of (this.prereqsOf.get(cur) || [])) {
        if (e.strength !== 'hard') continue;
        if (!ancestors.has(e.source_view)) {
          ancestors.add(e.source_view);
          stack.push(e.source_view);
        }
      }
    }

    // Prune known nodes & their hard prerequisites
    const satisfied = new Set([...knownResolved].filter(id => id !== target && ancestors.has(id)));
    const kStack = [...satisfied];
    while (kStack.length) {
      const cur = kStack.pop();
      for (const e of (this.prereqsOf.get(cur) || [])) {
        if (e.strength === 'hard' && ancestors.has(e.source_view) && !satisfied.has(e.source_view)) {
          satisfied.add(e.source_view);
          kStack.push(e.source_view);
        }
      }
    }

    const active = [...ancestors].filter(id => id === target || !satisfied.has(id));
    const activeSet = new Set(active);
    const indeg = new Map(active.map(id => [id, 0]));
    const adj = new Map(active.map(id => [id, []]));
    for (const id of active) {
      for (const e of (this.prereqsOf.get(id) || [])) {
        if (e.strength === 'hard' && activeSet.has(e.source_view)) {
          adj.get(e.source_view).push(id);
          indeg.set(id, indeg.get(id) + 1);
        }
      }
    }

    const cmp = (a, b) => {
      const va = this.viewById.get(a), vb = this.viewById.get(b);
      return (TIER_ORDER[va.tier] - TIER_ORDER[vb.tier]) || va.local_name_zh.localeCompare(vb.local_name_zh, 'zh-CN');
    };
    const ready = active.filter(id => indeg.get(id) === 0).sort(cmp);
    const steps = [];
    while (ready.length) {
      const cur = ready.shift();
      const v = this.viewById.get(cur);
      steps.push({
        step: steps.length + 1,
        view_id: v.view_id,
        discipline: v.discipline,
        canonical_branch: v.canonical_branch,
        tier: v.tier,
        local_name_zh: v.local_name_zh,
        local_name_en: v.local_name_en || '',
        is_target: cur === target,
      });
      for (const nxt of adj.get(cur)) {
        indeg.set(nxt, indeg.get(nxt) - 1);
        if (indeg.get(nxt) === 0) {
          ready.push(nxt);
          ready.sort(cmp);
        }
      }
    }

    // Separate recommended prerequisites & cross-discipline bridges touching the active path
    const recommendedDirect = (this.prereqsOf.get(target) || [])
      .filter(e => e.strength === 'recommended')
      .map(e => this._fmtEdge(e, 'from'));

    const hardBridgesInPath = [];
    for (const id of active) {
      for (const e of (this.prereqsOf.get(id) || [])) {
        if (e.strength === 'hard' && e.edge_scope === 'cross_discipline_bridge' && activeSet.has(e.source_view)) {
          hardBridgesInPath.push({
            from: e.source_view,
            to: e.target_view,
            source_discipline: e.source_discipline,
            target_discipline: e.target_discipline,
            rationale: e.rationale || e.required_for_step || '',
          });
        }
      }
    }

    return {
      ...this.governanceMeta(),
      found: true,
      resolved_via_alias: res.resolved_via_alias,
      target: this._summaryView(this.viewById.get(target), 1.0),
      total_hard_ancestors: ancestors.size - 1,
      skipped_via_known: ancestors.size - active.length,
      hard_path_steps: steps,
      hard_cross_discipline_bridges: hardBridgesInPath,
      recommended_prerequisites_separate: recommendedDirect,
      note: 'Hard path is a feasible topological ordering on the acyclic hard-prerequisite DAG; recommended edges are listed separately and not mixed into the hard path.',
    };
  }

  diagnoseGaps(targetViews = [], knownViews = [], limit = 8) {
    const resolvedTargets = [];
    const unresolved = [];
    for (const raw of (targetViews || [])) {
      const r = this.resolveViewId(raw);
      if (r.view_id) resolvedTargets.push(r.view_id);
      else unresolved.push(raw);
    }
    if (!resolvedTargets.length) {
      return { ...this.governanceMeta(), found: false, unresolved, error: 'No valid target view_ids provided' };
    }

    const knownSet = new Set((knownViews || []).map(k => this.resolveViewId(k).view_id).filter(Boolean));
    // Expand known downward along hard prereqs
    const satisfied = new Set(knownSet);
    const kStack = [...satisfied];
    while (kStack.length) {
      const cur = kStack.pop();
      for (const e of (this.prereqsOf.get(cur) || [])) {
        if (e.strength === 'hard' && !satisfied.has(e.source_view)) {
          satisfied.add(e.source_view);
          kStack.push(e.source_view);
        }
      }
    }

    // For each target, collect unmet hard ancestors and their distance
    const coverMap = new Map(); // ancestorId -> { targets: Set, minDepth, maxDepth }
    const targetSet = new Set(resolvedTargets);
    for (const tgt of resolvedTargets) {
      const dist = new Map([[tgt, 0]]);
      const q = [tgt];
      while (q.length) {
        const cur = q.shift();
        const d = dist.get(cur);
        for (const e of (this.prereqsOf.get(cur) || [])) {
          if (e.strength !== 'hard') continue;
          const src = e.source_view;
          if (satisfied.has(src)) continue;
          if (!dist.has(src)) {
            dist.set(src, d + 1);
            q.push(src);
          }
          if (!targetSet.has(src)) {
            let rec = coverMap.get(src);
            if (!rec) {
              rec = { targets: new Set(), minDepth: d + 1, maxDepth: d + 1 };
              coverMap.set(src, rec);
            }
            rec.targets.add(tgt);
            rec.minDepth = Math.min(rec.minDepth, d + 1);
            rec.maxDepth = Math.max(rec.maxDepth, d + 1);
          }
        }
      }
    }

    // Score candidate prerequisite gaps: cover more targets first, then deeper foundational nodes (lower hard_in_degree / earlier tier)
    const candidates = [...coverMap.entries()]
      .map(([vid, info]) => {
        const v = this.viewById.get(vid);
        const unmetHardIn = (this.prereqsOf.get(vid) || []).filter(e => e.strength === 'hard' && !satisfied.has(e.source_view)).length;
        return {
          view_id: vid,
          discipline: v.discipline,
          canonical_branch: v.canonical_branch,
          tier: v.tier,
          local_name_zh: v.local_name_zh,
          local_name_en: v.local_name_en || '',
          supports_targets: [...info.targets],
          targets_covered: info.targets.size,
          min_hops_to_target: info.minDepth,
          is_unmet_root: unmetHardIn === 0,
        };
      })
      .sort((a, b) =>
        (b.targets_covered - a.targets_covered) ||
        (Number(b.is_unmet_root) - Number(a.is_unmet_root)) ||
        (TIER_ORDER[a.tier] - TIER_ORDER[b.tier]) ||
        (a.min_hops_to_target - b.min_hops_to_target) ||
        a.view_id.localeCompare(b.view_id)
      )
      .slice(0, Math.max(1, Math.min(Number(limit) || 8, 50)));

    return {
      ...this.governanceMeta(),
      found: true,
      targets: resolvedTargets,
      unresolved,
      known_count: knownSet.size,
      candidate_gaps: candidates,
      note: 'Candidate prerequisite gaps ranked by shared coverage across target concepts on the hard DAG; does not claim single-item causal root diagnosis without learner evidence.',
    };
  }

  checkBoundaries(viewIdOrQuery) {
    const qLow = String(viewIdOrQuery || '').trim().toLowerCase();
    if (!qLow) {
      return { ...this.governanceMeta(), found: false, status: 'unknown', error: 'Empty concept query.' };
    }
    let resolved = this.resolveViewId(viewIdOrQuery);
    let matchedBySearch = false;
    if (!resolved.view_id) {
      const s = this.search(viewIdOrQuery, { limit: 3 });
      const top = s.results[0];
      const topV = top ? this.viewById.get(top.view_id) : null;
      const topHay = topV
        ? `${topV.local_name_zh} ${topV.local_name_en || ''} ${topV.view_id} ${(topV.merged_from_names_zh || []).join(' ')}`.toLowerCase()
        : '';
      const qWords = qLow.split(/[\s_.,-]+/).filter(w => w.length >= 2);
      const wordHits = qWords.length ? qWords.filter(w => topHay.includes(w)).length / qWords.length : 0;
      const strongHit = Boolean(topV && (topHay.includes(qLow) || wordHits >= 0.5));
      if (!strongHit) {
        return { ...this.governanceMeta(), found: false, status: 'unknown', error: `No matching concept for: ${viewIdOrQuery}` };
      }
      resolved = { view_id: top.view_id, resolved_via_alias: false };
      matchedBySearch = true;
    }
    const v = this.viewById.get(resolved.view_id);
    const kps = this.keypointsByView.get(v.view_id) || [];
    const items = kps.map(kp => ({
      key: kp.key,
      kind: kp.kind,
      title: kp.title,
      applicability_conditions: kp.applicability_conditions || [],
      boundary_assumptions: kp.boundary_assumptions || [],
      pitfall: kp.pitfall || '',
      counterexample_or_nonexample: kp.counterexample_or_nonexample || '',
      diagnostic_question: kp.diagnostic_question || '',
      references: (kp.references || []).map(r => {
        const w = this.textbooks.get(r.work_id);
        return {
          work_id: r.work_id,
          title: w?.title || r.work_id,
          locator: r.locator || '',
          citation_level: 'canonical_reference',
          license_type: w?.license_type || 'copyright_metadata_only',
          ...(w?.oer_url ? { oer_url: w.oer_url } : {}),
        };
      }),
    }));

    return {
      ...this.governanceMeta(),
      found: true,
      matched_by_search: matchedBySearch,
      resolved_via_alias: resolved.resolved_via_alias,
      concept: this._summaryView(v, 1.0),
      scope_distinction: v.scope_distinction || '',
      boundary_cards: items,
      syllabus_anchors: this.anchorsByView.get(v.view_id) || [],
      hard_prerequisites: (this.prereqsOf.get(v.view_id) || [])
        .filter(e => e.strength === 'hard')
        .map(e => this._fmtEdge(e, 'from')),
    };
  }
}

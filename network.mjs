import { DISCIPLINES, TIERS } from './model.mjs';

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function trunc(s, max) {
  const arr = Array.from(s || '');
  return arr.length > max ? arr.slice(0, max - 1).join('') + '…' : s;
}

export class NetworkView {
  constructor(svg, onSelect, tooltip) {
    this.svg = svg;
    this.onSelect = onSelect;
    this.tooltip = tooltip;
    this.t = { x: 0, y: 0, k: 1 };
    this.nodes = [];
    this.edges = [];
    this.w = 880;
    this.h = 620;
    this.setup();
  }

  setup() {
    this.svg.innerHTML = '';
    const defs = el('defs');

    // Soft drop shadow for cards
    const flt = el('filter', { id: 'card-shadow', x: '-12%', y: '-12%', width: '124%', height: '132%' });
    flt.append(el('feDropShadow', { dx: 0, dy: 2, stdDeviation: 3, 'flood-color': '#17252b', 'flood-opacity': '0.08' }));
    defs.append(flt);

    const fltFocus = el('filter', { id: 'focus-shadow', x: '-16%', y: '-18%', width: '132%', height: '140%' });
    fltFocus.append(el('feDropShadow', { dx: 0, dy: 5, stdDeviation: 6, 'flood-color': '#1f554e', 'flood-opacity': '0.24' }));
    defs.append(fltFocus);

    const mkMarker = (id, fill) => {
      const m = el('marker', { id, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto' });
      m.append(el('path', { d: 'M1 1.5L9 5L1 8.5z', fill }));
      return m;
    };
    defs.append(mkMarker('arrow-hard', '#4c8074'));
    defs.append(mkMarker('arrow-rec', '#95aaa2'));
    defs.append(mkMarker('arrow-bridge', '#c46c3a'));

    this.svg.append(defs);
    this.group = el('g', { class: 'dag-viewport' });
    this.svg.append(this.group);

    this.svg.addEventListener('wheel', e => {
      e.preventDefault();
      this.scale(e.deltaY < 0 ? 1.14 : 1 / 1.14, e);
    }, { passive: false });

    let pan = null;
    this.svg.addEventListener('pointerdown', e => {
      if (e.target.closest('.dag-node')) return;
      pan = { x: e.clientX - this.t.x, y: e.clientY - this.t.y };
      this.svg.setPointerCapture(e.pointerId);
    });
    this.svg.addEventListener('pointermove', e => {
      if (!pan) return;
      this.t.x = e.clientX - pan.x;
      this.t.y = e.clientY - pan.y;
      this.applyTransform();
    });
    this.svg.addEventListener('pointerup', () => { pan = null; });
    this.svg.addEventListener('pointercancel', () => { pan = null; });
  }

  render(sub) {
    this.group.innerHTML = '';
    const r = this.svg.getBoundingClientRect();
    this.w = Math.max(640, r.width || 880);
    this.h = Math.max(460, r.height || 620);

    // Build node layout metadata
    this.nodes = sub.nodes.map(n => {
      const isFocus = n.role === 'focus';
      const isBridge = n.role === 'bridge';
      const col = isFocus ? 0 : (n.dir === 'prerequisite' ? -(n.depth || 1) : (n.depth || 1));
      return {
        ...n,
        isFocus,
        isBridge,
        col,
        w: isFocus ? 216 : (isBridge ? 196 : 182),
        h: isFocus ? 64 : (isBridge ? 52 : 46),
        x: 0,
        y: 0,
      };
    });
    const byId = new Map(this.nodes.map(n => [n.id, n]));
    this.edges = sub.edges
      .map(e => ({ ...e, a: byId.get(e.from), b: byId.get(e.to) }))
      .filter(e => e.a && e.b);

    // Group into columns
    const colMap = new Map();
    for (const n of this.nodes) {
      if (!colMap.has(n.col)) colMap.set(n.col, []);
      colMap.get(n.col).push(n);
    }
    const colKeys = [...colMap.keys()].sort((a, b) => a - b);

    // Sort nodes within each column: intra-discipline first, cross-discipline bridges grouped neatly at bottom
    for (const c of colKeys) {
      colMap.get(c).sort((a, b) =>
        (Number(a.isBridge) - Number(b.isBridge)) ||
        a.discipline.localeCompare(b.discipline) ||
        a.name.localeCompare(b.name, 'zh-CN')
      );
    }

    // Assign clean collision-free coordinates per column
    const colGap = 258;
    const rowGap = 68;
    const focusIdx = colKeys.indexOf(0);
    const centerX = this.w / 2;
    const centerY = this.h / 2;

    // Subtle column stage backdrop bands
    const stageLayer = el('g', { class: 'dag-columns' });
    colKeys.forEach((ck, ci) => {
      const list = colMap.get(ck);
      const x = centerX + (ci - focusIdx) * colGap;
      const totalH = (list.length - 1) * rowGap;
      const startY = centerY - totalH / 2;

      const colTitle = ck === 0 ? '当前聚焦概念' : (ck < 0 ? `先修前置（${Math.abs(ck)} 跳）` : `后继与跨科延伸（${ck} 跳）`);
      stageLayer.append(el('text', {
        x,
        y: Math.min(startY - 52, centerY - 190),
        'text-anchor': 'middle',
        class: 'dag-col-label',
      }, colTitle));

      list.forEach((n, ri) => {
        n.x = x;
        n.y = startY + ri * rowGap;
      });
    });
    this.group.append(stageLayer);

    // Edge layer
    const edgeLayer = el('g', { class: 'dag-edges' });
    this.edgeEls = this.edges.map(e => {
      const isBridge = e.scope === 'cross_discipline_bridge';
      const isRec = e.strength !== 'hard';
      const cls = `dag-edge${isRec ? ' recommended' : ''}${isBridge ? ' bridge-edge' : ''}`;
      const marker = isBridge ? 'arrow-bridge' : (isRec ? 'arrow-rec' : 'arrow-hard');
      const path = el('path', { class: cls, 'marker-end': `url(#${marker})` });
      const hitPath = el('path', { class: 'dag-edge-hit' });

      const showEdgeTip = ev => {
        path.classList.add('is-hover');
        this.showTip(ev, `
          <strong>${esc(e.a.name)} → ${esc(e.b.name)}</strong><br>
          <small>${isRec ? '推荐关联' : '强先修 (Hard DAG)'}${isBridge ? ` · 跨科桥 (${esc(DISCIPLINES[e.a.discipline])} → ${esc(DISCIPLINES[e.b.discipline])})` : ''}</small>
          ${e.rationale ? `<div style="margin-top:4px;color:#3d5852">${esc(e.rationale)}</div>` : ''}
        `);
      };
      const hideEdgeTip = () => {
        path.classList.remove('is-hover');
        this.hideTip();
      };
      hitPath.addEventListener('pointerenter', showEdgeTip);
      hitPath.addEventListener('pointermove', showEdgeTip);
      hitPath.addEventListener('pointerleave', hideEdgeTip);

      edgeLayer.append(path, hitPath);
      return { path, hitPath, e };
    });
    this.group.append(edgeLayer);

    // Node card layer
    const nodeLayer = el('g', { class: 'dag-nodes' });
    this.nodeEls = this.nodes.map(n => {
      const g = el('g', {
        class: `dag-node ${n.role}`,
        'data-node': n.id,
        tabindex: 0,
        role: 'button',
        'aria-label': `${n.name} (${DISCIPLINES[n.discipline] || n.discipline})`,
      });

      const rx = n.isFocus ? 12 : 10;
      const fill = n.isFocus ? '#1d5951' : (n.isBridge ? '#fffaf6' : (n.role === 'prerequisite' ? '#fffdfa' : '#f9fcfb'));
      const stroke = n.isFocus ? '#14443e' : (n.isBridge ? '#e3b293' : (n.role === 'prerequisite' ? '#e5c6b0' : '#bfd8ce'));

      if (n.isFocus) {
        g.append(el('rect', {
          x: -n.w / 2 - 5, y: -n.h / 2 - 5, width: n.w + 10, height: n.h + 10, rx: 16,
          fill: 'none', stroke: '#7ec4b2', 'stroke-width': 2, opacity: 0.6,
        }));
      }

      g.append(el('rect', {
        x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx,
        fill, stroke, 'stroke-width': n.isFocus ? 1.8 : 1.25,
        filter: n.isFocus ? 'url(#focus-shadow)' : 'url(#card-shadow)',
        class: 'dag-card-bg',
      }));

      // Left accent stripe on non-focus cards
      if (!n.isFocus) {
        const stripe = n.isBridge ? '#c46c3a' : (n.role === 'prerequisite' ? '#d89c7e' : '#3a8274');
        g.append(el('rect', {
          x: -n.w / 2, y: -n.h / 2 + 5, width: 4, height: n.h - 10, rx: 2, fill: stripe,
        }));
      }

      // Title + subtitle/badge inside card
      if (n.isFocus) {
        g.append(el('text', { x: 0, y: -4, 'text-anchor': 'middle', class: 'dag-title-focus' }, trunc(n.name, 14)));
        g.append(el('text', { x: 0, y: 15, 'text-anchor': 'middle', class: 'dag-sub-focus' }, `${DISCIPLINES[n.discipline] || n.discipline} · ${trunc(n.branch, 11)}`));
      } else if (n.isBridge) {
        g.append(el('text', { x: -n.w / 2 + 12, y: -4, class: 'dag-title' }, trunc(n.name, 12)));
        // Crisp terracotta discipline badge pill
        const dName = DISCIPLINES[n.discipline] || n.discipline;
        const badgeW = Math.min(72, Math.max(44, Array.from(dName).length * 11 + 14));
        g.append(el('rect', { x: -n.w / 2 + 12, y: 4, width: badgeW, height: 15, rx: 7.5, fill: '#f8e6d9' }));
        g.append(el('text', { x: -n.w / 2 + 12 + badgeW / 2, y: 14.5, 'text-anchor': 'middle', class: 'dag-bridge-badge' }, dName));
        g.append(el('text', { x: -n.w / 2 + 18 + badgeW, y: 14.5, class: 'dag-sub' }, trunc(n.branch, 8)));
      } else {
        g.append(el('text', { x: -n.w / 2 + 12, y: -2, class: 'dag-title' }, trunc(n.name, 12)));
        g.append(el('text', { x: -n.w / 2 + 12, y: 14, class: 'dag-sub' }, `${trunc(n.branch, 9)} · ${TIERS[n.tier] || n.tier}`));
      }

      this.bindNode(g, n);
      nodeLayer.append(g);
      return g;
    });
    this.group.append(nodeLayer);

    this.paint();
    this.fit();
  }

  highlightNode(nodeId) {
    if (nodeId === null) {
      this.nodeEls.forEach(g => g.classList.remove('is-dim', 'is-hi'));
      this.edgeEls.forEach(({ path }) => path.classList.remove('is-dim', 'is-hi'));
      return;
    }
    const connected = new Set([nodeId]);
    this.edgeEls.forEach(({ path, e }) => {
      const hit = e.a.id === nodeId || e.b.id === nodeId;
      if (hit) { connected.add(e.a.id); connected.add(e.b.id); }
      path.classList.toggle('is-hi', hit);
      path.classList.toggle('is-dim', !hit);
    });
    this.nodeEls.forEach((g, idx) => {
      const id = this.nodes[idx].id;
      g.classList.toggle('is-hi', id === nodeId);
      g.classList.toggle('is-dim', !connected.has(id));
    });
  }

  bindNode(g, n) {
    let drag = null;
    g.addEventListener('pointerenter', ev => {
      this.highlightNode(n.id);
      this.showTip(ev, `<strong>${esc(n.name)}</strong>${n.name_en ? `<br><small>${esc(n.name_en)}</small>` : ''}<br><small>${esc(DISCIPLINES[n.discipline] || n.discipline)} · ${esc(n.branch)} · ${esc(TIERS[n.tier] || n.tier)}</small>`);
    });
    g.addEventListener('pointermove', ev => { if (!drag) this.moveTip(ev); });
    g.addEventListener('pointerleave', () => { this.highlightNode(null); this.hideTip(); });

    g.addEventListener('pointerdown', e => {
      e.stopPropagation();
      drag = { x: e.clientX, y: e.clientY, nx: n.x, ny: n.y, moved: false };
      g.setPointerCapture(e.pointerId);
    });
    g.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = (e.clientX - drag.x) / this.t.k, dy = (e.clientY - drag.y) / this.t.k;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      n.x = drag.nx + dx;
      n.y = drag.ny + dy;
      this.paint();
    });
    g.addEventListener('pointerup', () => {
      const moved = drag?.moved;
      drag = null;
      if (!moved) this.onSelect(n.key);
    });
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.onSelect(n.key);
      }
    });
  }

  paint() {
    this.edgeEls.forEach(({ path, hitPath, e }) => {
      const a = e.a, b = e.b;
      let d;
      if (Math.abs(b.x - a.x) > (a.w + b.w) * 0.42) {
        const dir = b.x >= a.x ? 1 : -1;
        const x1 = a.x + dir * (a.w / 2);
        const y1 = a.y;
        const x2 = b.x - dir * (b.w / 2 + 5);
        const y2 = b.y;
        const dx = Math.max(46, Math.abs(x2 - x1) * 0.48);
        d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dir * dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dir * dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      } else {
        // Same-column edge: clean arc on the right side
        const x1 = a.x + a.w / 2;
        const y1 = a.y;
        const x2 = b.x + b.w / 2 + 5;
        const y2 = b.y;
        const bulge = Math.max(x1, x2) + 48;
        d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${bulge.toFixed(1)} ${y1.toFixed(1)}, ${bulge.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }
      path.setAttribute('d', d);
      hitPath.setAttribute('d', d);
    });
    this.nodeEls.forEach((g, i) => {
      const n = this.nodes[i];
      g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
    });
  }

  scale(factor, ev) {
    const r = this.svg.getBoundingClientRect();
    const ox = ev ? ev.clientX - r.left : r.width / 2;
    const oy = ev ? ev.clientY - r.top : r.height / 2;
    const nk = Math.max(0.35, Math.min(2.6, this.t.k * factor));
    const ratio = nk / this.t.k;
    this.t.x = ox - (ox - this.t.x) * ratio;
    this.t.y = oy - (oy - this.t.y) * ratio;
    this.t.k = nk;
    this.applyTransform();
  }

  fit() {
    if (!this.nodes.length) return;
    const r = this.svg.getBoundingClientRect();
    const w = r.width || this.w, h = r.height || this.h;
    const xs0 = this.nodes.map(n => n.x - n.w / 2 - 16);
    const xs1 = this.nodes.map(n => n.x + n.w / 2 + 16);
    const ys0 = this.nodes.map(n => n.y - n.h / 2 - 42);
    const ys1 = this.nodes.map(n => n.y + n.h / 2 + 24);
    const minX = Math.min(...xs0), maxX = Math.max(...xs1);
    const minY = Math.min(...ys0), maxY = Math.max(...ys1);
    const bw = Math.max(maxX - minX, 240), bh = Math.max(maxY - minY, 200);
    const k = Math.min(1.06, Math.max(0.45, Math.min((w - 36) / bw, (h - 36) / bh)));
    this.t = { k, x: w / 2 - ((minX + maxX) / 2) * k, y: h / 2 - ((minY + maxY) / 2) * k };
    this.applyTransform();
  }

  applyTransform() {
    this.group.setAttribute('transform', `translate(${this.t.x.toFixed(1)} ${this.t.y.toFixed(1)}) scale(${this.t.k.toFixed(3)})`);
  }

  showTip(ev, html) {
    if (!this.tooltip) return;
    this.tooltip.innerHTML = html;
    this.tooltip.hidden = false;
    this.moveTip(ev);
  }
  moveTip(ev) {
    if (!this.tooltip || this.tooltip.hidden) return;
    const stage = this.svg.parentElement.getBoundingClientRect();
    const x = Math.min(stage.width - 275, Math.max(12, ev.clientX - stage.left + 14));
    const y = Math.min(stage.height - 95, Math.max(12, ev.clientY - stage.top + 14));
    this.tooltip.style.left = `${x}px`;
    this.tooltip.style.top = `${y}px`;
  }
  hideTip() {
    if (this.tooltip) this.tooltip.hidden = true;
  }
}

import { DISCIPLINES, TIERS } from './model.mjs';

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}
function hash(str) {
  let n = 2166136261;
  for (const c of str) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n >>> 0) / 4294967295;
}

export class NetworkView {
  constructor(svg, onSelect, tooltip) {
    this.svg = svg;
    this.onSelect = onSelect;
    this.tooltip = tooltip;
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
    svg.addEventListener('wheel', e => { e.preventDefault(); this.scale(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    svg.addEventListener('pointerdown', e => this.down(e));
    svg.addEventListener('pointermove', e => this.move(e));
    svg.addEventListener('pointerup', e => this.up(e));
    svg.addEventListener('pointercancel', () => { this.drag = null; });
    svg.addEventListener('keydown', e => {
      const id = e.target.closest('[data-node]')?.dataset.node;
      if (id && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.onSelect(this.nodeById.get(Number(id)).key);
      }
    });
  }

  render(data) {
    this.data = data;
    this.w = Math.max(this.svg.clientWidth, 340);
    this.h = Math.max(this.svg.clientHeight, 340);
    this.svg.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`);
    this.svg.replaceChildren();

    const defs = el('defs');
    for (const [id, color] of [['arrow-hard', '#6d9184'], ['arrow-rec', '#b9c6be'], ['arrow-bridge', '#c46c3a']]) {
      const marker = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 5.5, markerHeight: 5.5, orient: 'auto-start-reverse' });
      marker.append(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: color }));
      defs.append(marker);
    }
    this.svg.append(defs);
    this.group = el('g');
    this.svg.append(this.group);

    const usableH = this.h - 96;
    const hasPre = data.nodes.some(n => n.dir === 'prerequisite');
    const hasSucc = data.nodes.some(n => n.dir === 'successor');
    const bi = hasPre && hasSucc;

    this.nodes = data.nodes.map(n => {
      const side = n.role === 'focus' ? 0.5 : (bi ? (n.dir === 'prerequisite' ? 0.28 : 0.72) : (n.dir === 'prerequisite' ? 0.34 : 0.66));
      return {
        ...n,
        x: this.w * side + (hash(n.key) - 0.5) * this.w * 0.48,
        y: n.role === 'focus' ? this.h * 0.49 : 48 + hash(n.key + 'y') * usableH,
        vx: 0,
        vy: 0,
        r: n.role === 'focus' ? 21 : (n.depth === 1 ? 13 : 9.5),
      };
    });
    this.nodeById = new Map(this.nodes.map(n => [n.id, n]));
    this.edges = data.edges.map(e => ({ ...e, a: this.nodeById.get(e.from), b: this.nodeById.get(e.to) })).filter(e => e.a && e.b);

    // Deterministic bounded force layout
    for (let iter = 0; iter < 240; iter++) {
      const alpha = 1 - iter / 300;
      for (let i = 0; i < this.nodes.length; i++) {
        for (let j = i + 1; j < this.nodes.length; j++) {
          const a = this.nodes[i], b = this.nodes[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          if (Math.abs(dx) + Math.abs(dy) < 0.01) { dx = 0.1; dy = 0.1; }
          const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
          const f = Math.min(6, 2000 / Math.max(d2, 25)) * alpha;
          a.vx -= (dx / d) * f; b.vx += (dx / d) * f;
          a.vy -= (dy / d) * f; b.vy += (dy / d) * f;
          if (Math.abs(dx) < 110 && Math.abs(dy) < 56) {
            const sep = (56 - Math.abs(dy)) * 0.15 * alpha;
            const sign = dy >= 0 ? 1 : -1;
            a.vy -= sep * sign; b.vy += sep * sign;
          }
        }
      }
      for (const e of this.edges) {
        const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.max(Math.hypot(dx, dy), 1);
        const desired = e.scope === 'cross_discipline_bridge' ? 145 : 120;
        const force = (d - desired) * 0.009 * alpha;
        e.a.vx += (dx / d) * force; e.b.vx -= (dx / d) * force;
        e.a.vy += (dy / d) * force; e.b.vy -= (dy / d) * force;
      }
      for (const n of this.nodes) {
        const tx = this.w * (n.role === 'focus' ? 0.5 : (bi ? (n.dir === 'prerequisite' ? 0.26 : 0.74) : 0.52));
        n.vx += (tx - n.x) * 0.008 * alpha;
        n.vy += (this.h * 0.48 - n.y) * 0.004 * alpha;
        if (n.role === 'focus') {
          n.vx += (this.w * 0.5 - n.x) * 0.14;
          n.vy += (this.h * 0.48 - n.y) * 0.14;
        }
        n.x += (n.vx *= 0.65);
        n.y += (n.vy *= 0.65);
        n.x = Math.max(70, Math.min(this.w - 70, n.x));
        n.y = Math.max(55, Math.min(this.h - 65, n.y));
      }
    }

    // Label collision pass
    const box = n => {
      const max = n.role === 'focus' ? 12 : 10, len = Array.from(n.name).length;
      return { w: Math.min(max, len) * (n.role === 'focus' ? 14.5 : 12) + 14, h: n.r * 2 + 28 + (len > max ? 14 : 0), cy: n.y + 13 + (len > max ? 7 : 0) };
    };
    for (let pass = 0; pass < 60; pass++) {
      for (let i = 0; i < this.nodes.length; i++) {
        for (let j = i + 1; j < this.nodes.length; j++) {
          const a = this.nodes[i], b = this.nodes[j], ra = box(a), rb = box(b);
          const dx = b.x - a.x, dy = rb.cy - ra.cy;
          const ox = (ra.w + rb.w) / 2 - Math.abs(dx), oy = (ra.h + rb.h) / 2 - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          const aM = a.role === 'focus' ? 0 : b.role === 'focus' ? 1 : 0.5;
          const bM = b.role === 'focus' ? 0 : a.role === 'focus' ? 1 : 0.5;
          if (ox < oy) {
            const push = Math.min(ox + 1, 12) * 0.6 * (dx >= 0 ? 1 : -1);
            a.x -= push * aM; b.x += push * bM;
          } else {
            const push = Math.min(oy + 1, 12) * 0.6 * (dy >= 0 ? 1 : -1);
            a.y -= push * aM; b.y += push * bM;
          }
        }
      }
      for (const n of this.nodes) {
        n.x = Math.max(70, Math.min(this.w - 70, n.x));
        n.y = Math.max(50, Math.min(this.h - 70, n.y));
      }
    }

    this.lineEls = this.edges.map(e => {
      const isBridge = e.scope === 'cross_discipline_bridge';
      const isRec = e.strength !== 'hard';
      const cls = `graph-edge${isRec ? ' recommended' : ''}${isBridge ? ' bridge-edge' : ''}`;
      const marker = isBridge ? 'arrow-bridge' : (isRec ? 'arrow-rec' : 'arrow-hard');
      const line = el('path', { class: cls, 'marker-end': `url(#${marker})` });
      line.append(el('title', {}, `${e.a.name} → ${e.b.name}\n${isRec ? '推荐关联' : '强先修'}${isBridge ? '（跨学科桥）' : ''}${e.rationale ? '\n' + e.rationale : ''}`));
      this.group.append(line);
      return line;
    });

    this.nodeEls = this.nodes.map(n => {
      const g = el('g', { class: `graph-node ${n.role}`, 'data-node': n.id, tabindex: 0, role: 'button', 'aria-label': `${n.name} (${DISCIPLINES[n.discipline] || n.discipline})` });
      if (n.role === 'focus') g.append(el('circle', { class: 'focus-ring', r: n.r + 7 }));
      g.append(el('circle', { class: 'node-dot', r: n.r }));
      const label = el('text', { class: 'node-label', y: n.r + 15, 'text-anchor': 'middle' });
      const chars = Array.from(n.name);
      const max = n.role === 'focus' ? 12 : 10;
      if (chars.length <= max) {
        label.textContent = n.name;
      } else {
        label.append(el('tspan', { x: 0, dy: 0 }, chars.slice(0, max).join('')));
        const rest = chars.slice(max);
        label.append(el('tspan', { x: 0, dy: 14 }, rest.length > max ? rest.slice(0, max - 1).join('') + '…' : rest.join('')));
      }
      g.append(label);
      g.addEventListener('pointerenter', ev => this.showTip(n, ev));
      g.addEventListener('pointerleave', () => { this.tooltip.hidden = true; });
      this.group.append(g);
      return g;
    });

    this.fit();
    this.paint();
  }

  paint() {
    this.group.setAttribute('transform', `translate(${this.pan.x} ${this.pan.y}) scale(${this.zoom})`);
    this.edges.forEach((e, i) => {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.max(Math.hypot(dx, dy), 1);
      const sx = e.a.x + (dx / d) * (e.a.r + 3), sy = e.a.y + (dy / d) * (e.a.r + 3);
      const ex = e.b.x - (dx / d) * (e.b.r + 7), ey = e.b.y - (dy / d) * (e.b.r + 7);
      const mx = (sx + ex) / 2 - (dy / d) * 14, my = (sy + ey) / 2 + (dx / d) * 14;
      this.lineEls[i].setAttribute('d', `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`);
    });
    this.nodes.forEach((n, i) => this.nodeEls[i].setAttribute('transform', `translate(${n.x} ${n.y})`));
  }

  fit() {
    if (!this.nodes?.length) return;
    const xs = this.nodes.map(n => n.x), ys = this.nodes.map(n => n.y);
    const minX = Math.min(...xs) - 90, maxX = Math.max(...xs) + 90;
    const minY = Math.min(...ys) - 65, maxY = Math.max(...ys) + 85;
    const bw = Math.max(maxX - minX, 220), bh = Math.max(maxY - minY, 200);
    this.zoom = Math.min(1.18, Math.max(0.45, Math.min(this.w / bw, this.h / bh)));
    this.pan.x = (this.w - bw * this.zoom) / 2 - minX * this.zoom;
    this.pan.y = (this.h - bh * this.zoom) / 2 - minY * this.zoom;
    this.paint();
  }

  scale(factor) {
    const nz = Math.min(2.4, Math.max(0.35, this.zoom * factor));
    const cx = this.w / 2, cy = this.h / 2;
    this.pan.x = cx - ((cx - this.pan.x) / this.zoom) * nz;
    this.pan.y = cy - ((cy - this.pan.y) / this.zoom) * nz;
    this.zoom = nz;
    this.paint();
  }

  showTip(n, ev) {
    const rect = this.svg.getBoundingClientRect();
    this.tooltip.innerHTML = `<strong>${n.name}</strong><span>${DISCIPLINES[n.discipline] || n.discipline} · ${n.branch} · ${TIERS[n.tier] || n.tier}</span>`;
    this.tooltip.style.left = `${Math.min(rect.width - 210, Math.max(12, ev.clientX - rect.left + 12))}px`;
    this.tooltip.style.top = `${Math.max(12, ev.clientY - rect.top - 12)}px`;
    this.tooltip.hidden = false;
  }

  down(e) {
    const target = e.target.closest('[data-node]');
    this.svg.setPointerCapture(e.pointerId);
    if (target) {
      const node = this.nodeById.get(Number(target.dataset.node));
      this.drag = { type: 'node', node, x: e.clientX, y: e.clientY, moved: false };
    } else {
      this.drag = { type: 'pan', x: e.clientX, y: e.clientY, px: this.pan.x, py: this.pan.y, moved: false };
    }
  }

  move(e) {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    if (Math.hypot(dx, dy) > 4) this.drag.moved = true;
    if (this.drag.type === 'node') {
      this.drag.node.x += dx / this.zoom;
      this.drag.node.y += dy / this.zoom;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    } else {
      this.pan.x = this.drag.px + dx;
      this.pan.y = this.drag.py + dy;
    }
    this.paint();
  }

  up() {
    if (this.drag?.type === 'node' && !this.drag.moved) {
      this.onSelect(this.drag.node.key);
    }
    this.drag = null;
  }
}

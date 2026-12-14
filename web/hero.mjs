import { DISCIPLINES } from './model.mjs';

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}

export function renderHeroNetwork(container, model, onSelect) {
  const focusKey = model.byKey.has('view.mathematics.fourier-transform')
    ? 'view.mathematics.fourier-transform'
    : model.manifest.defaultKey;
  const sub = model.neighborhood(focusKey, { direction: 'both', depth: 1, strength: 'all', maxNodes: 11 });
  const focus = sub.nodes.find(n => n.role === 'focus');
  if (!focus) return;

  const others = sub.nodes.filter(n => n.id !== focus.id).slice(0, 9);
  const w = 440, h = 300, cx = 220, cy = 150;
  const pos = new Map([[focus.id, { x: cx, y: cy }]]);
  others.forEach((n, i) => {
    const ang = (i / Math.max(others.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const rx = n.role === 'bridge' ? 156 : 132;
    const ry = n.role === 'bridge' ? 112 : 96;
    pos.set(n.id, { x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
  });

  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': `${focus.name} 交互式邻域示例图` });
  const keptIds = new Set([focus.id, ...others.map(n => n.id)]);
  for (const e of sub.edges) {
    if (!keptIds.has(e.from) || !keptIds.has(e.to)) continue;
    const a = pos.get(e.from), b = pos.get(e.to);
    const isBridge = e.scope === 'cross_discipline_bridge';
    svg.append(svgEl('line', {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      stroke: isBridge ? '#c46c3a' : (e.strength === 'hard' ? '#7ea396' : '#c6d2cc'),
      'stroke-width': isBridge ? 1.8 : 1.4,
      'stroke-dasharray': e.strength === 'hard' ? '' : '4 3',
    }));
  }

  for (const n of [focus, ...others]) {
    const p = pos.get(n.id);
    const isFocus = n.id === focus.id;
    const isBridge = n.role === 'bridge';
    const g = svgEl('g', { transform: `translate(${p.x} ${p.y})`, style: 'cursor:pointer', tabindex: 0, role: 'button' });
    if (isFocus) g.append(svgEl('circle', { r: 24, fill: '#e5f1ef', stroke: '#286b62', 'stroke-width': 1.5, opacity: 0.7 }));
    g.append(svgEl('circle', {
      r: isFocus ? 16 : 9,
      fill: isFocus ? '#286b62' : (isBridge ? '#c46c3a' : (n.dir === 'prerequisite' ? '#4a8577' : '#315f80')),
      stroke: '#fff',
      'stroke-width': 2,
    }));
    const shortName = n.name.length > 9 ? n.name.slice(0, 8) + '…' : n.name;
    g.append(svgEl('text', {
      y: isFocus ? 32 : 22,
      'text-anchor': 'middle',
      fill: isFocus ? '#17252b' : '#39554f',
      'font-size': isFocus ? 11.5 : 10,
      'font-weight': isFocus ? 700 : 600,
    }, shortName));
    if (isBridge) {
      g.append(svgEl('text', { y: 33, 'text-anchor': 'middle', fill: '#a85a23', 'font-size': 8.5, 'font-weight': 700 }, DISCIPLINES[n.discipline] || n.discipline));
    }
    g.append(svgEl('title', {}, `${n.name} (${DISCIPLINES[n.discipline] || n.discipline}) — 点击进入概念工作台`));
    g.addEventListener('click', () => onSelect(n.key));
    g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(n.key); } });
    svg.append(g);
  }
  container.replaceChildren(svg);
}

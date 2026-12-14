import { DISCIPLINES } from './model.mjs';

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}
function trunc(s, m) {
  const arr = Array.from(s || '');
  return arr.length > m ? arr.slice(0, m - 1).join('') + '…' : s;
}

export function renderHeroNetwork(container, model, onSelect) {
  const focusKey = model.byKey.has('view.mathematics.fourier-transform')
    ? 'view.mathematics.fourier-transform'
    : model.manifest.defaultKey;
  const sub = model.neighborhood(focusKey, { direction: 'both', depth: 1, strength: 'all', maxNodes: 9 });
  const focus = sub.nodes.find(n => n.role === 'focus');
  if (!focus) return;

  const pres = sub.nodes.filter(n => n.id !== focus.id && n.dir === 'prerequisite').slice(0, 2);
  const succs = sub.nodes.filter(n => n.id !== focus.id && n.dir !== 'prerequisite').slice(0, 5);

  const w = 480, h = 310;
  const pos = new Map();
  pos.set(focus.id, { x: 205, y: 155, w: 124, h: 46, role: 'focus' });

  pres.forEach((n, i) => {
    const y = pres.length === 1 ? 155 : 102 + i * 106;
    pos.set(n.id, { x: 64, y, w: 108, h: 34, role: 'pre' });
  });
  succs.forEach((n, i) => {
    const gap = succs.length > 1 ? 222 / (succs.length - 1) : 0;
    const y = succs.length === 1 ? 158 : 50 + i * gap;
    pos.set(n.id, { x: 392, y, w: 146, h: 34, role: n.role === 'bridge' ? 'bridge' : 'succ' });
  });

  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': `${focus.name} 交互式邻域示例图` });
  const defs = svgEl('defs');
  const mk = (id, fill) => {
    const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto' });
    m.append(svgEl('path', { d: 'M1 1.5L9 5L1 8.5z', fill }));
    defs.append(m);
  };
  mk('ha-hard', '#4c8074');
  mk('ha-bridge', '#c46c3a');
  svg.append(defs);

  // Subtle column labels
  svg.append(svgEl('text', { x: 64, y: 18, 'text-anchor': 'middle', fill: '#889c94', 'font-size': 9.5, 'font-weight': 700 }, '先修前置'));
  svg.append(svgEl('text', { x: 205, y: 18, 'text-anchor': 'middle', fill: '#286b62', 'font-size': 9.5, 'font-weight': 700 }, '核心枢纽'));
  svg.append(svgEl('text', { x: 392, y: 18, 'text-anchor': 'middle', fill: '#a85a23', 'font-size': 9.5, 'font-weight': 700 }, '后继与跨科桥'));

  const kept = new Set([focus.id, ...pres.map(n => n.id), ...succs.map(n => n.id)]);
  for (const e of sub.edges) {
    if (!kept.has(e.from) || !kept.has(e.to)) continue;
    const a = pos.get(e.from), b = pos.get(e.to);
    const isBridge = e.scope === 'cross_discipline_bridge';
    const x1 = a.x + a.w / 2, y1 = a.y;
    const x2 = b.x - b.w / 2 - 4, y2 = b.y;
    const mx = (x1 + x2) / 2;
    svg.append(svgEl('path', {
      d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
      fill: 'none',
      stroke: isBridge ? '#c46c3a' : (e.strength === 'hard' ? '#4c8074' : '#9eb3aa'),
      'stroke-width': isBridge ? 1.8 : 1.5,
      'stroke-dasharray': e.strength === 'hard' ? '' : '4 3',
      'marker-end': `url(#${isBridge ? 'ha-bridge' : 'ha-hard'})`,
    }));
  }

  for (const n of [focus, ...pres, ...succs]) {
    const p = pos.get(n.id);
    const isFocus = n.id === focus.id;
    const isBridge = n.role === 'bridge';
    const g = svgEl('g', { transform: `translate(${p.x} ${p.y})`, style: 'cursor:pointer', tabindex: 0, role: 'button' });
    g.append(elCardRect(p, isFocus, isBridge, p.role === 'pre'));

    if (isFocus) {
      g.append(svgEl('text', { y: -3, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11.5, 'font-weight': 700 }, trunc(n.name, 9)));
      g.append(svgEl('text', { y: 12, 'text-anchor': 'middle', fill: '#bfe7dc', 'font-size': 8.8 }, '数学 · 实分析'));
    } else if (isBridge) {
      g.append(svgEl('text', { x: -p.w / 2 + 10, y: -2, fill: '#17252b', 'font-size': 10, 'font-weight': 650 }, trunc(n.name, 10)));
      g.append(svgEl('text', { x: -p.w / 2 + 10, y: 10.5, fill: '#b55b26', 'font-size': 8.5, 'font-weight': 700 }, `跨科桥 · ${DISCIPLINES[n.discipline] || n.discipline}`));
    } else {
      g.append(svgEl('text', { y: 3.5, 'text-anchor': 'middle', fill: '#17252b', 'font-size': 10, 'font-weight': 600 }, trunc(n.name, 9)));
    }
    g.append(svgEl('title', {}, `${n.name} (${DISCIPLINES[n.discipline] || n.discipline}) — 点击进入概念工作台`));
    g.addEventListener('click', () => onSelect(n.key));
    g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(n.key); } });
    svg.append(g);
  }
  container.replaceChildren(svg);
}

function elCardRect(p, isFocus, isBridge, isPre) {
  return svgEl('rect', {
    x: -p.w / 2,
    y: -p.h / 2,
    width: p.w,
    height: p.h,
    rx: isFocus ? 10 : 8,
    fill: isFocus ? '#1d5951' : (isBridge ? '#fff8f2' : (isPre ? '#fffcf8' : '#f7fbf9')),
    stroke: isFocus ? '#14443e' : (isBridge ? '#e2ae8c' : (isPre ? '#e2c2aa' : '#bfd8ce')),
    'stroke-width': isFocus ? 1.6 : 1.2,
  });
}

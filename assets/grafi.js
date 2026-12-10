/* Grafi iskalnika, narisani v SVG brez knjižnic: PM.grafi.
   Po zgledu parlacards _components/TimeChart.vue, TimeBarChart.vue in PieChart.vue (tam d3);
   izračuni sledijo d3 (scaleTime, scaleBand, axisBottom, line, pie, arc), da je izris enak izvirniku. */
(() => {
const NS = 'http://www.w3.org/2000/svg';
const SHORT = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];
const LONG = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
const W = 940, H = 420, M = {top: 35, right: 20, bottom: 25, left: 20};

const node = (tag, attrs = {}, parent = null, text = null) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  parent?.append(e);
  return e;
};
const r3 = n => Math.round(n * 1000) / 1000;                       /* d3-path zaokroža na 3 decimalke */
const lerp = (a, b, t) => a * (1 - t) + b * t;                     /* d3.interpolateNumber */
const monthShort = d => `${SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
const monthLong = d => `${LONG[d.getMonth()]} ${d.getFullYear()}`;
/* d3-axis premakne črtice za pol slikovne pike na zaslonih z običajno gostoto */
const axisOffset = () => window.devicePixelRatio > 1 ? 0 : 0.5;
const yScale = data => {
  const max = data.reduce((m, d) => Math.max(m, d.value), -Infinity);
  return v => Math.round(lerp(H - M.bottom, M.top, max > 0 ? v / max : 0.5));
};
function axis(svg, ticks) {
  const g = node('g', {class: 'axis-bottom', transform: `translate(0,${H - M.bottom})`, fill: 'none', 'font-size': 10, 'font-family': 'sans-serif', 'text-anchor': 'middle'}, svg);
  ticks.forEach(([x, label]) => {
    const t = node('g', {class: 'tick', opacity: 1, transform: `translate(${x},0)`}, g);
    node('line', {stroke: 'currentColor', y2: 6}, t);
    node('text', {fill: 'currentColor', y: 9, dy: '0.71em'}, t, label);
  });
}
/* položaj kazalca v koordinatah viewBox */
const pointer = (svg, e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };

/* ---------- črtni graf po mesecih (TimeChart.vue); data: [{date, value}] ---------- */
function timeChart(el, data) {
  el.textContent = '';
  const svg = node('svg', {viewBox: `0,0,${W},${H}`}, el);
  if (!data.length) return;
  /* največ 24 oznak na osi, prva in zadnja vedno */
  const factor = Math.ceil(data.length / 24);
  const tickDates = data.map(d => d.date).filter((d, i, a) => i === 0 || i === a.length - 1 || i % factor === 0);
  const t0 = +data[0].date, t1 = +data[data.length - 1].date;
  const x = d => lerp(M.left, W - M.right, t1 > t0 ? (+d - t0) / (t1 - t0) : 0.5);
  const y = yScale(data);
  axis(svg, tickDates.map(d => [x(d) + axisOffset(), monthShort(d)]));
  node('path', {fill: 'none', stroke: '#000', 'stroke-width': 2, d: data.map((d, i) => `${i ? 'L' : 'M'}${r3(x(d.date))},${r3(y(d.value))}`).join('')}, node('g', {}, svg));
  const line = node('line', {x1: -100, x2: -100, y1: M.top - 20, y2: H - M.bottom, style: 'stroke-width: 1; stroke: rgb(136, 136, 136); stroke-dasharray: 4, 4; fill: none;'}, svg);
  const dotsG = node('g', {}, svg);
  const dots = data.map(d => node('circle', {class: 'dot', r: 2, cx: x(d.date), cy: y(d.value)}, dotsG));
  const tip = node('g', {class: 'time-tooltip', style: 'pointer-events: none; user-select: none; display: none; opacity: 0; transition: opacity .15s;'}, svg);
  const rect = node('rect', {fill: '#000', rx: 3}, tip);
  const text = node('text', {fill: '#fff', 'font-size': 14, 'text-anchor': 'middle'}, tip);
  let last = -1, tipW = 0, hide;
  svg.addEventListener('mousemove', e => {
    const [px, py] = pointer(svg, e);
    if (px > x(data[data.length - 1].date)) return;              /* desno od zadnje točke se oblaček ne premika */
    let i = data.findIndex(d => x(d.date) >= px);
    if (i > 0 && Math.abs(px - x(data[i - 1].date)) < Math.abs(px - x(data[i].date))) i -= 1;
    if (i !== last) {
      last = i;
      text.textContent = `${monthLong(data[i].date)} | ${data[i].value}`;
      const b = text.getBBox();
      rect.setAttribute('x', b.x - 8); rect.setAttribute('y', b.y - 5); rect.setAttribute('width', b.width + 16); rect.setAttribute('height', b.height + 8);
      tipW = b.width + 16;
      line.setAttribute('x1', x(data[i].date)); line.setAttribute('x2', x(data[i].date));
      dots.forEach((c, j) => { c.setAttribute('r', j === i ? 4 : 2); c.classList.toggle('hovered', j === i); });
    }
    if (last < 0) return;
    const tx = Math.max(tipW / 2, Math.min(x(data[last].date), W - tipW / 2)), ty = Math.max(M.top, Math.min(H - M.bottom, py));
    tip.setAttribute('transform', `translate(${tx},${ty - 15})`);
  });
  svg.addEventListener('mouseenter', () => { clearTimeout(hide); tip.style.display = ''; tip.style.opacity = 1; line.style.display = ''; });
  svg.addEventListener('mouseleave', () => {
    tip.style.opacity = 0; hide = setTimeout(() => { tip.style.display = 'none'; }, 150);
    line.style.display = 'none';
    dots.forEach(c => { c.setAttribute('r', 2); c.classList.remove('hovered'); });
    last = -1;
  });
}

/* ---------- stolpčni graf po mesecih (TimeBarChart.vue) ---------- */
function timeBarChart(el, data) {
  el.textContent = '';
  const svg = node('svg', {viewBox: `0,0,${W},${H}`}, el);
  if (!data.length) return;
  /* d3.scaleBand().padding(0.1) */
  const n = data.length, pad = 0.1, span = W - M.right - M.left;
  const step = span / Math.max(1, n - pad + pad * 2), start = M.left + (span - step * (n - pad)) * 0.5, band = step * (1 - pad);
  const x = i => start + step * i, y = yScale(data), o = axisOffset();
  axis(svg, data.map((d, i) => [x(i) + Math.max(0, band - o * 2) / 2 + o, monthShort(d.date)]));
  const bars = node('g', {}, svg), values = node('g', {}, svg);
  data.forEach((d, i) => {
    node('rect', {class: 'bar', x: x(i), y: y(d.value), height: y(0) - y(d.value), width: band}, bars);
    node('text', {class: 'value', x: x(i) + band / 2, y: y(d.value) - 5, 'text-anchor': 'middle', fill: '#000', style: 'cursor: default;'}, values, d.value);
  });
}

/* ---------- krožni graf po skupinah (PieChart.vue); data: [{group, value}] ---------- */
function pieChart(el, data, otherLabel = 'Drugo') {
  el.textContent = '';
  const width = 435, height = 520, radius = Math.min(width, height) / 2, R = radius * 0.6;
  const sum = list => list.reduce((s, d) => s + d.value, 0);
  /* majhne skupine (skupaj pod 6 %) združimo v »Drugo« */
  const rest = data.filter(d => d.value > 0).sort((a, b) => b.value - a.value), total = sum(rest), sorted = [];
  while (rest.length) {
    sorted.push(rest.shift());
    if (sum(rest) / total < 0.06) break;
  }
  if (rest.length) sorted.push({value: sum(rest), group: {name: otherLabel, color: '#888'}});

  const k = total > 0 ? 2 * Math.PI / sum(sorted) : 0;
  let angle = 0;
  const arcs = sorted.map((d, index) => { const a = {data: d, index, startAngle: angle, endAngle: angle + d.value * k}; angle = a.endAngle; return a; });
  const key = a => a.data.group?.slug || `null-${a.index}`;
  const mid = a => a.startAngle + (a.endAngle - a.startAngle) / 2;
  const isBottom = a => { const m = mid(a) - Math.PI / 2; return m > 0 && m < Math.PI; };
  const centroid = (a, r) => { const m = mid(a) - Math.PI / 2; return [Math.cos(m) * r, Math.sin(m) * r]; };
  /* d3.arc z notranjim polmerom 0 */
  const arcPath = a => {
    const s = a.startAngle - Math.PI / 2, e = a.endAngle - Math.PI / 2, x0 = r3(R * Math.cos(s)), y0 = r3(R * Math.sin(s)), r = r3(R);
    if (a.endAngle - a.startAngle > 2 * Math.PI - 1e-12) return `M${x0},${y0}A${r},${r},0,1,1,${r3(-R * Math.cos(s))},${r3(-R * Math.sin(s))}A${r},${r},0,1,1,${x0},${y0}Z`;
    return `M${x0},${y0}A${r},${r},0,${+(a.endAngle - a.startAngle >= Math.PI)},1,${r3(R * Math.cos(e))},${r3(R * Math.sin(e))}L0,0Z`;
  };

  const svg = node('svg', {viewBox: `0,0,${width},${height}`}, el);
  const g = node('g', {transform: `translate(${width / 2},${height / 2})`}, svg);
  let restore;
  const hover = (elem, a) => {
    elem.addEventListener('mouseover', () => {
      clearTimeout(restore);
      g.querySelectorAll('.pie-segments path, .pie-lines polyline, .pie-labels text').forEach(x => { x.style.opacity = x.dataset.group === key(a) ? 1 : 0.33; });
    });
    elem.addEventListener('mouseout', () => {
      clearTimeout(restore);
      restore = setTimeout(() => g.querySelectorAll('.pie-segments path, .pie-lines polyline, .pie-labels text').forEach(x => { x.style.opacity = 1; }), 250);
    });
  };
  const segments = node('g', {class: 'pie-segments', stroke: 'white'}, g);
  arcs.forEach(a => hover(node('path', {'data-group': key(a), d: arcPath(a), fill: a.data.group?.color || '#000'}, segments), a));

  const labels = node('g', {class: 'pie-labels'}, g);
  const texts = arcs.map(a => {
    const t = node('text', {'data-group': key(a), 'text-anchor': 'middle', 'dominant-baseline': isBottom(a) ? 'auto' : 'hanging', fill: '#000'}, labels,
      a.data.group?.acronym || a.data.group?.name || 'N/A');
    /* oznaka ne sme čez rob grafa */
    let x = centroid(a, radius * 0.75)[0];
    const w = t.getComputedTextLength();
    if (x + w / 2 > width / 2) x = width / 2 - w / 2;
    else if (x - w / 2 < -(width / 2)) x = -(width / 2) + w / 2;
    const dir = isBottom(a) ? 1 : -1;
    t.setAttribute('x', x); t.setAttribute('y', R * dir + 2 * dir * 20); t.setAttribute('style', 'cursor: default;');
    hover(t, a);
    return t;
  });
  /* oznake, ki se prekrivajo, odmikamo navzven po 20 enot */
  const overlap = (a, b) => {
    if (a === b) return false;
    const p = a.getBBox(), q = b.getBBox();
    return !(p.x - 5 > q.x + q.width + 5 || q.x - 5 > p.x + p.width + 5 || p.y > q.y + q.height || q.y > p.y + p.height);
  };
  texts.forEach(t => {
    let guard = 0;
    while (texts.some(o => overlap(o, t)) && guard++ < 50) t.setAttribute('y', +t.getAttribute('y') + (t.getBBox().y < 0 ? -1 : 1) * 20);
  });

  const lines = node('g', {class: 'pie-lines'}, g);
  arcs.forEach((a, i) => {
    const box = texts[i].getBBox(), edge = centroid(a, R + 4), outer = centroid(a, radius * 0.75);
    const label = isBottom(a) ? [outer[0], box.y - 4] : [outer[0], box.y + 20];
    const points = Math.hypot(edge[0] - outer[0], edge[1] - outer[1]) > Math.hypot(edge[0] - label[0], edge[1] - label[1]) ? [edge, label] : [edge, outer, label];
    node('polyline', {'data-group': key(a), stroke: '#888', fill: 'none', points: points.join(',')}, lines);
  });
  /* graf z oznakami navpično na sredino */
  const box = g.getBBox();
  g.setAttribute('transform', `translate(${width / 2},${-box.y + (height - box.height) / 2})`);
}

PM.grafi = {timeChart, timeBarChart, pieChart};
})();

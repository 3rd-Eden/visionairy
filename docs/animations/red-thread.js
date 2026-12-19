const svg = document.querySelector('svg'),
  ink = '#071b36';
function make(tag, attrs, where = svg) {
  const e = document.createElementNS(svg.namespaceURI, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  where.appendChild(e);

  return e;
}

const lines = Array.from(svg.querySelectorAll('path[marker-end]'));
const first = svg.querySelector('defs').nextElementSibling;
const layer = make('g', {});
svg.insertBefore(layer, first);
const cords = [];

const transitions = [
  [0, 0.98, 1.24],
  [1, 1.24, 1.56],
  [3, 1.07, 1.65],
  [4, 1.55, 1.8],
  [2, 1.62, 1.93],
  [5, 1.86, 2.14],
  [10, 1.91, 2.16],
  [11, 2.17, 2.47],
  [8, 2.13, 2.38],
  [12, 2.32, 2.54],
  [9, 2.54, 2.72],
  [7, 2.54, 3.24],
  [6, 2.71, 3.24],
  [14, 3.42, 4.12],
  [7, 4.15, 4.75]
];

const strands = [
  ['M135 161 C217 151 218 115 274 116 C326 117 333 60 308 71 C272 85 308 156 433 115', 0, 0.45, true, false],
  ['M391 126 C345 136 301 139 301 184 Q302 212 302 248', 0.46, 0.96, true],
  ['M629 116 C671 111 713 122 698 178 C685 217 700 218 700 248', 0.46, 0.96, true],
  [
    'M530 138 C530 217 495 216 516 276 C534 336 513 369 530 404 C545 429 581 386 554 380 C521 374 519 433 530 465 C548 515 486 517 521 592 C545 643 522 690 530 748 C534 786 573 833 530 860 L530 871',
    0.52,
    3.23,
    true
  ],
  ...transitions.map(([index, start, end]) => [lines[index].getAttribute('d'), start, end])
];

strands.forEach(function layStrand([d, start, end, permanent = false, arrow = true]) {
  const container = make('g', {}, permanent ? layer : svg);
  const p = make('path', { d, stroke: ink, 'stroke-width': 12 }, container);
  const length = p.getTotalLength(),
    pos = l => p.getPointAtLength(Math.min(length, Math.max(0, l)));
  const mask = make(
    'mask',
    { id: 'mask' + cords.length, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1060, height: 1290 },
    svg.querySelector('defs')
  );
  const cut = make(
    'path',
    { d, stroke: 'white', 'stroke-width': 19, 'stroke-dasharray': length + ' ' + (length + 1) },
    mask
  );
  container.setAttribute('mask', 'url(#' + mask.id + ')');
  make('path', { d, stroke: '#b71f14', 'stroke-width': 8.6 }, container);
  make('path', { d, stroke: '#ff3618', 'stroke-width': 6.3 }, container);
  let detail = '',
    shadow = '';
  for (let i = 1; i < length - 3; i += 10) {
    const points = [];
    for (const [offset, radius] of [
      [0, 2.4],
      [1, -1.7],
      [5, -2.5],
      [4, 3.8],
      [5, -1.9],
      [9, -3.9]
    ]) {
      const before = pos(i + offset - 1);
      const after = pos(i + offset + 1);
      const point = pos(i + offset);
      const angle = Math.atan2(after.y - before.y, after.x - before.x);
      points.push(
        (point.x - Math.sin(angle) * radius).toFixed(2) +
          ' ' +
          (point.y + Math.cos(angle) * radius).toFixed(2)
      );
    }
    detail += 'M' + points[0] + ' Q' + points[1] + ' ' + points[2];
    shadow += 'M' + points[3] + ' Q' + points[4] + ' ' + points[5];
  }
  make('path', { d: shadow, stroke: '#8f1914', 'stroke-width': 1.4 }, container);
  make('path', { d: detail, stroke: '#ff9260', 'stroke-width': 1.65 }, container);
  const tip = make('g', {}, permanent ? layer : svg);
  make('circle', { r: 9, fill: '#ffb518', stroke: ink, 'stroke-width': 2 }, tip);
  make('circle', { r: 4, fill: '#fffbe5' }, tip);
  const head =
    permanent && arrow
      ? make(
          'path',
          {
            d: 'M-12 -10 L0 13 L12 -10 L0 -5 Z',
            stroke: ink,
            'stroke-width': 2,
            fill: '#f93a1b',
            transform: 'translate(' + pos(length).x + ' ' + pos(length).y + ')'
          },
          layer
        )
      : null;
  cords.push(function drawStrand(t) {
    const v = Math.min(1, Math.max(0, (t - start) / (end - start))),
      along = v * length;
    cut.setAttribute('stroke-dashoffset', length - along);
    if (head) head.style.opacity = v > 0.94 ? 1 : 0;
    const g = pos(along);
    tip.setAttribute('transform', 'translate(' + g.x + ' ' + g.y + ')');
    tip.style.display = v > 0 && v < 1 ? '' : 'none';
    container.style.opacity =
      v <= 0 ? '0' : permanent ? '1' : Math.min(1, Math.max(0, (end + 0.38 - t) / 0.25));
  });
});

const highlights = [
  ['VISION.md', 0.35],
  ['Project Naming', 0.94],
  ['Build or Reuse', 0.94],
  ['Use Subscriptions', 1.22],
  ['Build or Reuse', 1.53],
  ['Writing Code', 1.77],
  ['Project Marketing', 2.08],
  ['Adversarial', 2.12],
  ['Draft and Judge', 2.35],
  ['Writing Code', 2.46],
  ['Project Marketing', 2.68],
  ['Synthetic Developer Testing', 3.2],
  ['Writing Code', 4.11],
  ['Synthetic Developer Testing', 4.72]
];
const boxes = Array.from(document.querySelectorAll('.file,.node'));
window.draw = function draw(seconds) {
  const t = Math.round(seconds * 20) / 60;
  cords.forEach(fn => fn(t));
  boxes.forEach(function highlight(el) {
    const hot = highlights.some(([name, a]) => el.innerText.startsWith(name) && t >= a && t < a + 0.29);
    el.style.boxShadow = hot ? '0 0 0 5px #fff3cc,0 0 0 10px #f23416' : '';
    el.style.backgroundColor = hot && el.classList.contains('node') ? '#ffd053' : '';
  });
};
window.draw(18);

// Source rectangles [left, top, width, height] in the transparent WebP sheets.
const cells = {
  run: [
    [17, 21, 605, 513],
    [654, 50, 559, 523],
    [17, 664, 585, 533],
    [663, 647, 482, 575]
  ],
  vision: [
    [37, 24, 547, 555],
    [663, 21, 566, 557],
    [55, 650, 524, 579],
    [697, 651, 510, 577]
  ],
  plan: [
    [57, 26, 529, 573],
    [634, 33, 601, 566],
    [51, 692, 504, 545],
    [639, 638, 583, 586]
  ],
  build: [
    [40, 7, 537, 585],
    [665, 13, 539, 578],
    [38, 642, 539, 577],
    [630, 640, 599, 579]
  ],
  verify: [
    [30, 16, 543, 558],
    [610, 34, 635, 533],
    [33, 654, 539, 563],
    [663, 643, 566, 586]
  ],
  ship: [
    [29, 17, 574, 590],
    [730, 20, 495, 592],
    [29, 657, 584, 569],
    [655, 657, 571, 564]
  ],
  improve: [
    [110, 15, 440, 590],
    [733, 15, 442, 593],
    [71, 647, 516, 584],
    [662, 638, 514, 569]
  ]
};
// The drawings use a common baseline, so a change of pose keeps the feet on the set.
function cartoon(canvas, chapter, sheet, stride, chart) {
  const c = canvas.getContext('2d');
  const { sin, PI } = Math;
  // Each stop selects a drawing, a landing spot and the height of the pose.
  const scenes = {
    vision: { floor: 0.85, poses: [1, 2, 3], x: [0.25, 0.25, 0.315], height: [0.624, 0.63, 0.61] },
    plan: { floor: 0.824, poses: [0, 1, 3], x: [0.658, 0.7, 0.76], height: [0.54, 0.606, 0.54] },
    build: { floor: 0.802, poses: [0, 1, 3], x: [0.185, 0.25, 0.324], height: [0.578, 0.578, 0.578] },
    verify: { floor: 0.89, poses: [1, 2, 3], x: [0.245, 0.257, 0.325], height: [0.57, 0.635, 0.635] },
    ship: {
      floor: 0.842,
      poses: [0, 1, 2, 3],
      x: [0.177, 0.3, 0.414, 0.495],
      height: [0.48, 0.5, 0.5, 0.525]
    },
    improve: { floor: 0.875, poses: [1, 2, 3], x: [0.214, 0.268, 0.318], height: [0.51, 0.585, 0.606] }
  };
  const scene = scenes[chapter];

  const effects = {
    sparkle(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = '#fffaad';
      c.strokeStyle = '#37270f';
      c.lineWidth = 0.07;
      c.beginPath();
      c.moveTo(0, -1.3);
      for (let i = 0; i < 4; i++) {
        c.quadraticCurveTo(0.12, -0.14, 1.3, 0);
        c.rotate(PI / 2);
      }
      c.stroke();
      c.fill();
      c.restore();
    },
    lettering(text, x, y, size, tilt) {
      c.save();
      c.translate(x, y);
      c.rotate(tilt);
      c.font = size + 'px Bangers, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = size * 0.12;
      c.strokeStyle = '#09162b';
      c.strokeText(text, 2, 4);
      c.strokeText(text, 0, 0);
      c.fillStyle = '#ffd332';
      c.fillText(text, 0, 0);
      c.restore();
    },
    shadow(x, y, w, h, opacity) {
      c.save();
      c.globalAlpha = opacity;
      c.beginPath();
      c.fillStyle = '#170f1d';
      c.ellipse(x, y, w, h, 0, 0, 2 * PI);
      c.fill();
      c.restore();
    }
  };

  return function draw({ panel, from, age, time, still, width, height, portrait, exit = 0 }) {
    const first = from < 0;
    const movingCart = chapter === 'build';
    const duration = first ? (chapter === 'plan' ? 1.16 : 0.76) : 0.45;
    const travel = still ? 1 : Math.min(1, age / duration);
    const hold = still ? 2 : Math.max(0, age - duration);
    const t = still ? 0 : time;
    const destination = scene.x[panel];
    const start = first ? -0.16 : scene.x[from];
    const progress = travel * travel * (3 - 2 * travel);
    let x = start + (destination - start) * progress;
    if (portrait) {
      const position = chapter === 'ship' ? 0.18 + 0.28 * x : (chapter === 'plan' ? 0.03 : 0.305) + 0.62 * x;
      x = position - (first ? 0.39 * (1 - progress) : 0);
    }
    x = (x + (1.25 - x) * exit) * width;
    const floor = height * (scene.floor + (chapter === 'plan' && panel === 1 ? 0.027 : 0));
    let pose = scene.poses[panel];
    let base = height * scene.height[panel];
    let arc = 0;
    let tilt = 0;
    const isLeap = panel === 2 && (chapter === 'plan' || chapter === 'improve');
    const reverse = from > panel;
    const crossing = first || Math.abs(start - destination) > 0.13;
    let running = !movingCart && ((crossing && travel < 0.88) || exit > 0.045);
    if (!stride.naturalWidth) running = false;
    const impact = chapter === 'verify' && panel === 0;
    const hit = hold % 5;
    if (movingCart) {
      if (panel === 2 && !still && age % 4 < 0.65) pose = 2;
      if (panel === 1 && !still && hold % 4 > 3.32) pose = 2;
      arc = Math.abs(sin(t * 16)) * height * 0.009;
      tilt = 0.018 * sin(t * 16);
      x += width * 0.013 * sin(t * 3);
    }
    if (chapter === 'ship' && panel === 3 && !still && age < 0.23) pose = 2;
    if (chapter === 'improve' && panel === 0 && !still && hold < 0.95) pose = 0;
    if (impact) {
      if (!still && (hit < 0.32 || hit > 3.9)) pose = 0;
      if (pose === 1 && !still) {
        const recoil = Math.min(1, Math.max(0, (hit - 0.32) / 0.74));
        arc = height * 0.12 * sin(recoil * PI);
        x -= width * (portrait ? 0.03 : 0.062) * sin(recoil * PI);
        tilt = (portrait ? -0.08 : -0.16) * sin(recoil * PI);
      }
    }
    if (chapter === 'vision' && panel === 0 && !still && hold < 0.3) pose = 0;
    if (isLeap && !running) {
      const jump = chapter === 'plan' ? 0.43 : 0.77;
      if (chapter === 'plan' && !still && travel < 0.23) pose = 2;
      const phase = Math.min(1, Math.max(0, (travel - 0.23) / 0.77));
      arc = height * 0.18 * 4 * phase * (1 - phase);
      arc += height * (0.046 + jump * 0.04) * phase;
    }
    if (running) {
      const stridePhase = age * 2.9 + exit * 2;
      pose = Math.floor(stridePhase * 4) % 4;
      base = height * [0.447, 0.46, 0.463, 0.501][pose];
      arc = (height * 0.056 * (1 + Math.cos(stridePhase * 4 * PI - PI / 2))) / 2;
      tilt = 0.04 * sin(stridePhase * 2 * PI);
    }
    if (!first && !movingCart && !isLeap && !running && travel < 1) {
      // Shift weight for a short step between adjacent marks.
      if (travel < 0.37) pose = scene.poses[from];
      arc = height * 0.038 * sin(travel * PI);
      tilt += 0.1 * sin(travel * 2 * PI);
    }
    const source = running ? stride : sheet;
    const [sx, sy, sw, sh] = cells[running ? 'run' : chapter][pose];
    const maxWidth = portrait ? (chapter === 'ship' ? 0.486 : 0.855) : chapter === 'ship' ? 0.34 : 0.454;
    const h = Math.min(base, (width * maxWidth * sh) / sw);
    const w = (sw * h) / sh;
    if (!running && !movingCart && !still) tilt += 0.012 * sin(t * 3.4);
    if (!running && !exit && travel > 0.88 && portrait) x = Math.max(w * 0.52, Math.min(width - w * 0.52, x));
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    c.clearRect(0, 0, width, height);
    effects.shadow(x, floor - height * 0.006, w * 0.4, height * 0.021, 0.4 - arc / height);
    if (arc < height * 0.02) effects.shadow(x, floor - height * 0.007, w * 0.32, height * 0.009, 0.4);
    c.save();
    c.translate(x, floor - arc);
    if (reverse && running && !exit) c.scale(-1, 1);
    c.rotate(tilt);
    c.drawImage(source, sx, sy, sw, sh, -w / 2, -h, w, h);
    c.restore();
    if (running) return;
    if (chapter === 'ship' && pose === 3 && chart.naturalWidth) {
      const flight = still ? 1 : Math.min(1, Math.max(0, (age - 0.23) / 0.78));
      const release = x + w * 0.34;
      const end = width * (portrait ? 0.634 : 0.71);
      const radius = height * (portrait ? 0.066 : 0.072);
      c.save();
      c.translate(
        release + (end - release) * flight,
        floor - h * 0.64 + height * (0.085 * flight - 0.125 * 4 * flight * (1 - flight))
      );
      c.rotate(flight * PI * 2 - 0.25);
      c.drawImage(chart, -radius, -radius * 0.5, radius * 2, radius);
      c.restore();
    }
    if (chapter === 'vision' && pose === 1)
      effects.sparkle(x + w * 0.48, floor - h * 0.76, height * (0.026 + 0.011 * sin(t * 5)));
    if (movingCart && pose === 3)
      effects.lettering(
        'Brake?!',
        x + w * (portrait ? 0.255 : 0.37),
        floor - h * (portrait ? 1.08 : 0.92),
        h * (portrait ? 0.143 : 0.18),
        -0.2
      );
    if (impact && pose === 1)
      effects.lettering(
        'POW!',
        x + w * (portrait ? 0.28 : 0.35),
        floor - h * 0.97,
        h * (portrait ? 0.18 : 0.21),
        0.13
      );
    if (chapter === 'plan' && pose === 1)
      effects.sparkle(x + w * 0.16, floor - h * 0.22, height * (0.027 + 0.015 * sin(t * 5)));
    if (chapter === 'improve')
      effects.sparkle(width * 0.71, height * 0.14, height * (0.025 + 0.016 * sin(t * 3)));
  };
}

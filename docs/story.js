const index = document.querySelector('#directory');
const input = index.querySelector('input');
const list = index.querySelector('nav');
const beats = Array.from(document.querySelectorAll('.beat'));
const chapters = Array.from(document.querySelectorAll('.chapter'));
const bookmark = document.querySelector('.bookmark');

for (const skill of beats) {
  const name = skill.querySelector('summary').firstChild.textContent.trim();
  const link = document.createElement('a');
  const chapter = document.createElement('span');
  const image = new Image();
  image.loading = 'lazy';
  image.src = `art/${skill.id}.webp`;
  image.alt = '';
  chapter.textContent = skill.closest('section').id;
  link.href = `#${skill.id}`;
  link.append(image, name, chapter);
  link.addEventListener('click', function showSkill() {
    index.close();
    skill.querySelector('details').open = true;
    skill.querySelector('summary').focus({ preventScroll: true });
  });
  list.append(link);
}

for (const trigger of document.querySelectorAll('[data-index]')) {
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', function showIndex(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    input.value = '';
    input.dispatchEvent(new Event('input'));
    index.showModal();
    list.scrollTop = 0;
    input.select();
  });
}

input.addEventListener('input', function filterIndex() {
  const query = input.value.toLowerCase().trim();
  let matches = 0;
  for (const [i, skill] of beats.entries()) {
    const terms = [skill.id, skill.closest('section').id, skill.textContent].join(' ');
    list.children[i].hidden = !terms.toLowerCase().includes(query);
    if (!list.children[i].hidden) matches++;
  }
  index.querySelector('p').hidden = matches > 0;
});

for (const copy of document.querySelectorAll('.command button')) {
  copy.hidden = false;
  copy.setAttribute('aria-live', 'polite');
  copy.addEventListener('click', async function copyCommand() {
    const command = copy.previousElementSibling;
    let message = 'Copied!';
    try {
      await navigator.clipboard.writeText(command.textContent);
    } catch {
      window.getSelection().selectAllChildren(command);
      message = 'Selected';
    }
    copy.textContent = message;
    setTimeout(function resetButton() {
      copy.textContent = 'Copy';
    }, 2500);
  });
}

const cinema = document.querySelector('#cinema');
const film = cinema.querySelector('video');
const trailer = document.querySelector('[data-trailer]');
trailer.setAttribute('aria-haspopup', 'dialog');
trailer.addEventListener('click', function playTrailer(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  cinema.showModal();
  film.play().catch(function manualPlayback() {
    film.focus();
  });
});
cinema.querySelector('a').addEventListener('click', function installAfterTrailer() {
  cinema.close();
});
cinema.addEventListener('close', function stopTrailer() {
  film.pause();
});

const cover = document.querySelector('.cover');
const reader = document.querySelector('.reader');
const counter = reader.querySelector('span');
const motion = document.querySelector('.motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const beat of beats) {
  beat.addEventListener('focusin', function showKeyboardSelection(event) {
    if (event.target.matches(':focus-visible') && beat !== beats[current]) {
      beat.scrollIntoView();
    }
  });
}

const stride = new Image();
stride.src = 'cels/run.webp';
stride.addEventListener('load', requestFrame);
const chart = new Image();
chart.src = 'cels/chart.webp';
chart.addEventListener('load', requestFrame);
const stages = chapters.map(function makeStage(section) {
  const canvas = section.querySelector('canvas');
  const sheet = section.querySelector('.sheet');
  sheet.addEventListener('load', requestFrame);
  const background = section.querySelector('.scene');
  if (section.id === 'build') {
    // Alternating tiles let the cart travel as far as the reader wants.
    for (const mirror of [true, false]) {
      const tile = background.cloneNode();
      tile.alt = '';
      tile.classList.add(mirror ? 'mirror' : 'repeat');
      canvas.before(tile);
    }
  }

  return {
    canvas,
    sheet,
    section,
    draw: cartoon(canvas, section.id, sheet, stride, chart),
    panels: Array.from(section.querySelectorAll('.beat')),
    tiles: section.querySelectorAll('.scene'),
    panel: -1,
    from: -1,
    age: 0,
    position: 0
  };
});
let current = -1;
let paused = false;
let pending = false;
let wind = 0;

// The distant ship follows the pointer more slowly than the foreground.
cover.addEventListener('pointermove', function moveScene(event) {
  if (event.pointerType !== 'mouse' || paused || reduced.matches) return;
  wind = (event.clientX / window.innerWidth - 0.5) * 2;
  requestFrame();
});
cover.addEventListener('pointerleave', function centerScene() {
  wind = 0;
  requestFrame();
});

function updateMotion() {
  motion.hidden = reduced.matches;
  document.body.classList.toggle('paused', paused);
  motion.setAttribute('aria-label', paused ? 'Resume motion' : 'Pause motion');
  motion.textContent = paused ? '▶' : 'Ⅱ';
  requestFrame();
}
motion.addEventListener('click', function toggleMotion() {
  paused = !paused;
  updateMotion();
});
reduced.addEventListener('change', updateMotion);
updateMotion();

function turnPage(direction) {
  const target =
    beats[current + direction] || document.querySelector(direction > 0 ? '#finish' : '#chapters');
  target.scrollIntoView({ behavior: paused || reduced.matches ? 'instant' : 'smooth' });
}
reader.querySelector('.back').addEventListener('click', function previous() {
  turnPage(-1);
});
reader.querySelector('.next').addEventListener('click', function next() {
  turnPage(1);
});

// Measure the original page positions. Only the artwork and speech move.
function paint() {
  pending = false;
  const moving = !paused && !reduced.matches;
  const front = cover.getBoundingClientRect();

  const panels = beats.map(function measurePanel(panel) {
    return panel.getBoundingClientRect();
  });
  const height = chapters[0].firstElementChild.offsetHeight;
  const focus = height / 2;
  const active = panels.findIndex(function inView(rect) {
    return rect.top <= focus && rect.bottom > focus;
  });
  if (current !== active) {
    bookmark.querySelector('[aria-current]')?.removeAttribute('aria-current');
    current = active;
    reader.hidden = active < 0;
    if (active >= 0) {
      const section = beats[active].closest('section');
      bookmark.querySelector(`a[href="#${section.id}"]`).setAttribute('aria-current', 'location');
      counter.textContent = active + 1 + ' / ' + beats.length;
      bookmark.style.setProperty('--read', (active + 1) / beats.length);
    }
  }
  cover.style.setProperty('--wind', moving ? wind : 0);
  cover.style.setProperty('--depart', moving ? Math.max(0, Math.min(1, -front.top / front.height)) : 0);

  const stage = stages.find(function onStage(item) {
    return item.panels.includes(beats[active]);
  });
  if (stage) {
    const panel = stage.panels.indexOf(beats[active]);
    if (stage !== playing || panel !== stage.panel) {
      stage.sheet.loading = 'eager';
      for (const tile of stage.tiles) tile.loading = 'eager';
      stage.from = stage === playing ? stage.panel : -1;
      stage.panel = panel;
      stage.age = moving ? 0 : 2;
      stage.drawn = false;
    }
    const lastPanel = panel === stage.panels.length - 1;
    stage.exit =
      moving && lastPanel ? Math.max(0, Math.min(1, (-panels[active].top / height - 0.04) / 0.41)) : 0;
    const entering = stage.section.id === 'plan' && stage.from < 0 && stage.age < 0.96;
    stage.section.classList.toggle(
      'crossing',
      moving && entering && !stage.section.querySelector('details[open]')
    );
    stage.width = stage.canvas.clientWidth;
    stage.height = stage.canvas.clientHeight;
    stage.portrait = stage.height < height * 0.8;
    stage.tileWidth = stage.tiles[0].clientWidth;
    const ratio = Math.min(devicePixelRatio, 2, 2250 / stage.width);
    const w = Math.round(stage.width * ratio),
      h = Math.round(stage.height * ratio);
    if (stage.canvas.width !== w || stage.canvas.height !== h) {
      stage.drawn = false;
      stage.canvas.width = w;
      stage.canvas.height = h;
    }
  }
  playing = stage;
  if (!animation && stage) animation = requestAnimationFrame(perform);
  for (const [i, beat] of beats.entries()) {
    const y = panels[i].top;
    if (Math.abs(y) > height * 1.1) continue;
    // Keep one balloon readable even if the scroll stops at the handoff.
    const away = moving && (active !== i || stage?.exit > 0.48);
    const voice = beat.firstElementChild;
    const drift = Math.min(1, Math.abs(y) / height);
    voice.style.setProperty('--shift', moving ? -y * (0.98 - drift * drift * 0.52) + 'px' : '0px');
    voice.classList.toggle('away', away);
  }
}
let playing;
let lastFrame = 0;
let animation = 0;
let elapsed = 0;

function perform(now) {
  animation = 0;
  if (!playing || document.hidden) return;
  if (paused && playing.drawn) return;
  const still = paused || reduced.matches;
  if (!playing.sheet.naturalWidth) {
    playing.section.classList.remove('crossing');

    return;
  }
  const dt = still ? 0 : Math.min((now - lastFrame) / 1000, 0.06);
  lastFrame = now;
  elapsed += dt;
  playing.age += dt;
  if (playing.age >= 0.96 && playing.section.classList.contains('crossing')) {
    playing.section.classList.remove('crossing');
  }
  if (playing.tiles.length > 1) {
    const speed = [0.24, 0.39, 0.61][playing.panel];
    playing.position = (playing.position + dt * speed) % 2;
    for (const [index, tile] of playing.tiles.entries()) {
      tile.style.translate = Math.round((index - playing.position) * playing.tileWidth) + 'px 0';
    }
  }
  playing.draw({ ...playing, still, time: elapsed });
  playing.drawn = true;
  if (!still) animation = requestAnimationFrame(perform);
}
document.addEventListener('visibilitychange', requestFrame);

function requestFrame() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paint);
  }
}
window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', requestFrame);
new ResizeObserver(requestFrame).observe(document.body);

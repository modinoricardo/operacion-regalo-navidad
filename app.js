import { Game } from './game.js';
import { sound } from './audio.js';
import { element, scene, celebrate, preload, reduced } from './scenes.js';
import { showAlert } from './dialog.js';
import { album, montage } from './montage.js';

const root = document.querySelector('#game');
let game, manifest, photos, life, screen;
let blockedUntil = 0;

async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('No se pudo leer ' + path);
  return response.json();
}

function later(callback, ms) {
  const timer = setTimeout(callback, ms);
  life.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
}

function block(ms = 260) {
  blockedUntil = performance.now() + ms;
}

function blocked() {
  return performance.now() < blockedUntil || game.alert || game.phase === 'correct';
}

function focus(node) {
  node.tabIndex = -1;
  node.focus({ preventScroll: true });
}

function action(text, classes = '') {
  return element('button', 'primary ' + classes, text);
}

function cover(step) {
  const copy = element('div', 'copy');
  const title = element('h1', '', step.title);
  if (step.type === 'welcome') {
    const split = step.title.indexOf(game.characters.woman);
    if (split > 0) {
      title.replaceChildren(element('span', '', step.title.slice(0, split)),
        element('strong', '', step.title.slice(split)));
    }
  }
  if (step.chapter) copy.append(element('p', 'chapter-name', 'CAPÍTULO ' + step.chapter));
  copy.append(title, action(step.button, 'next'));
  screen.append(copy);
  if (step.type === 'celebration') celebrate(screen, true);
}

function panel(step) {
  const body = element('div', 'panel');
  if (step.type === 'challenge') {
    const slot = element('div', 'slot');
    slot.append(action(step.button));
    body.append(element('h1', '', step.title), element('p', 'lead', step.body),
      slot, element('p', 'warning', step.warning));
  } else if (step.type === 'narrative') {
    const story = element('div', 'story');
    for (const paragraph of step.paragraphs) story.append(element('p', '', paragraph));
    body.append(story, action(step.button, 'next'));
  } else {
    question(step, body);
  }
  screen.append(body);
}

function progress() {
  const bar = element('div', 'progress');
  const track = element('div', 'track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', 'Preguntas completadas');
  track.setAttribute('aria-valuemax', game.settings.questionCount);
  track.append(element('div', 'fill'));
  bar.append(element('i', 'heart'), track, element('i', 'heart'));
  screen.querySelector('.scene').append(bar);
  updateProgress();
}

function updateProgress() {
  const done = game.completed.size;
  const track = screen.querySelector('.track');
  track.setAttribute('aria-valuenow', done);
  track.firstElementChild.style.width = (100 * done / game.settings.questionCount) + '%';
}

function question(step, body) {
  progress();
  const answers = element('div', 'answers ' + step.mode);
  for (const choice of step.choices) {
    const button = element('button', 'answer');
    button.dataset.id = choice.id;
    if (step.mode !== 'proposal') {
      const mark = element('span', 'mark', choice.id.toUpperCase());
      mark.setAttribute('aria-hidden', 'true');
      button.append(mark);
    }
    button.append(element('span', 'label', choice.label));
    if (step.mode === 'multiple') button.setAttribute('aria-pressed', 'false');
    if (step.evadingChoiceIds?.includes(choice.id)) {
      button.classList.add('evasive');
      const options = { signal: life.signal };
      button.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary || game.phase !== 'playing') return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        evade(button);
      }, options);
      const keepVisible = () => placeNo(button, false);
      for (const target of [window, window.visualViewport]) {
        target?.addEventListener('resize', keepVisible, options);
        target?.addEventListener('scroll', keepVisible, options);
      }
    }
    answers.append(button);
  }
  if (step.mode === 'multiple') {
    const confirm = action('Confirmar', 'confirm');
    confirm.dataset.id = 'confirm';
    confirm.disabled = true;
    answers.append(confirm);
  }
  body.append(element('h1', '', step.prompt), answers);
}

// Desplazar el No respecto a su propia celda mantiene el Sí en su sitio.
function placeNo(button, jump) {
  const old = button.getBoundingClientRect();
  const yes = button.parentElement.querySelector('.answer:not(.evasive)').getBoundingClientRect();
  const frame = screen.getBoundingClientRect();
  const viewport = window.visualViewport;
  const vx = viewport?.offsetLeft ?? 0;
  const vy = viewport?.offsetTop ?? 0;
  const panel = getComputedStyle(button.closest('.panel'));
  const side = parseFloat(panel.paddingLeft);
  const inset = name => 10 + (parseFloat(panel.getPropertyValue(name)) || 0);
  const left = Math.max(frame.left, vx) + side;
  const right = Math.min(frame.right, vx + (viewport?.width ?? innerWidth)) - side - old.width;
  const top = Math.max(frame.top, vy) + inset('--top');
  const bottom = Math.min(frame.bottom, vy + (viewport?.height ?? innerHeight)) - inset('--bottom') - old.height;
  const clear = (x, y, box) => x + old.width + 8 <= box.left || x >= box.right + 8 ||
    y + old.height + 8 <= box.top || y >= box.bottom + 8;
  if (!jump && old.left >= left && old.left <= right && old.top >= top &&
      old.top <= bottom && clear(old.left, old.top, yes)) return;

  // El nuevo destino debe quedar también fuera del alcance del toque anterior.
  function move(x, y) {
    if (!clear(x, y, yes) || !clear(x, y, old)) return false;
    button.style.left = (parseFloat(button.style.left) || 0) + x - old.left + 'px';
    button.style.top = (parseFloat(button.style.top) || 0) + y - old.top + 'px';
    return true;
  }
  for (let i = 0; i < 24; i++) {
    if (move(left + Math.random() * (right - left), top + Math.random() * (bottom - top))) return;
  }
  for (const y of [top, bottom, (top + bottom) / 2]) {
    if (move(left, y) || move(right, y)) return;
  }
}

function evade(button) {
  placeNo(button, true);
  sound.effect('tap');
}

function answer(button) {
  const id = button.dataset.id;
  const result = game.answer(id);
  if (result === 'evade') {
    evade(button);
  } else if (result === 'selected') {
    button.setAttribute('aria-pressed', String(game.selected.has(id)));
    screen.querySelector('.confirm').disabled = !game.selected.size;
    sound.effect('tap');
  } else if (result === 'wrong') {
    sound.effect('wrong');
    button.classList.add('miss');
    showAlert(game, manifest.animations, () => {
      button.classList.remove('miss');
      block(210);
      const next = game.dismiss();
      if (next === 'advance') {
        updateProgress();
        transition();
      } else if (next === 'unlock' && !screen.querySelector('.unlock')) {
        const unlock = action(game.step.unlockedButton, 'unlock');
        unlock.dataset.id = 'unlock';
        screen.querySelector('.answers').append(unlock);
        unlock.focus({ preventScroll: true });
        unlock.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
      } else {
        button.focus({ preventScroll: true });
      }
    });
  } else if (result === 'correct') {
    const proposal = game.step.mode === 'proposal';
    updateProgress();
    button.classList.add('correct');
    screen.querySelectorAll('[aria-pressed="true"]').forEach(node => node.classList.add('correct'));
    sound.effect(proposal ? 'proposal' : 'correct');
    celebrate(screen, proposal);
    later(transition, game.settings.correctFeedbackMs);
  }
}

function onClick(event) {
  const button = event.target.closest('button');
  if (!button || blocked() || !screen.contains(button)) return;
  if (button.classList.contains('evasive') && event.detail !== 0) return;
  if (game.step.type === 'welcome') sound.start(photos.gameMusic);
  if (game.step.type === 'question') return answer(button);
  sound.effect('tap');
  if (game.phase === 'final') {
    sound.stop();
    transition(true);
  } else {
    transition();
  }
}

function gift() {
  showAlert(game, manifest.animations, images => {
    sound.effect('tap');
    game.dismiss();
    transition(false, images);
  }, album(photos));
}

// Un solo cambio de pantalla. La primera pulsación del reto conserva la escena y el foco.
function transition(restart = false, images = []) {
  if (restart) game.reset();
  else if (!game.advance()) {
    if (game.step.type === 'challenge' && game.dared) {
      const button = screen.querySelector('button');
      button.textContent = game.step.secondButton;
      button.classList.add('dared');
      block();
    }
    return;
  }
  if (life) {
    life.abort();
    block(220);
  }
  life = new AbortController();
  const step = game.step;
  if (step.id === game.settings.emotionalMusicFrom) sound.slow();
  screen = element('section', 'screen ' + step.type);
  screen.dataset.step = step.id;
  if (step.type !== 'montage') {
    screen.append(scene(step, manifest, life.signal));
    if (['welcome', 'chapter', 'celebration'].includes(step.type)) cover(step);
    else if (step.type !== 'gift') panel(step);
  }
  root.replaceChildren(screen);
  window.scrollTo(0, 0);
  if (step.type === 'gift') gift();
  else if (step.type === 'montage') {
    sound.memories();
    montage(screen, photos, images, later, heading => {
      game.phase = 'final';
      focus(heading);
    }, sound.photo);
  } else {
    focus(screen.querySelector('h1, .story'));
  }
  later(() => {
    for (const upcoming of game.steps.slice(game.index + 1, game.index + 3)) {
      preload(upcoming, manifest);
    }
  }, 250);
}

async function start() {
  const [content, inventory] = await Promise.all([
    read('data/game-content.json'), read('data/asset-manifest.json')
  ]);
  manifest = inventory;
  photos = await read(content.steps.find(step => step.type === 'montage').config);
  game = new Game(content);
  root.addEventListener('click', onClick);
  document.addEventListener('pointerdown', () => sound.resume(), { passive: true });
  document.addEventListener('keydown', event => {
    if (event.repeat && ['Enter', ' '].includes(event.key)) event.preventDefault();
    else sound.resume();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sound.resume();
  });
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (local && new URLSearchParams(location.search).get('vista') === 'final') {
    const preview = element('div', 'screen challenge');
    const panel = element('div', 'panel');
    const button = action('Probar el montaje');
    panel.append(button);
    preview.append(panel);
    root.replaceChildren(preview);
    button.addEventListener('click', () => {
      root.replaceChildren();
      sound.start(photos.gameMusic);
      sound.slow();
      game.index = game.steps.findIndex(step => step.type === 'gift') - 1;
      transition();
    }, { once: true });
    return;
  }
  transition(true);
}

start().catch(error => {
  console.error(error);
  root.replaceChildren(element('p', 'failure',
    'No se pudo abrir la aventura. Comprueba los archivos del juego y vuelve a cargar la página.'));
});

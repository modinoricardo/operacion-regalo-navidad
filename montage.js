import { element, picture, reduced } from './scenes.js';

const finalPhoto = 'assets/fotos/optimizadas/final.webp';

function photoOrder(paths) {
  const unique = new Set(paths);
  const original = 'assets/fotos/final.jpg';
  const closing = unique.has(finalPhoto) ? finalPhoto : unique.has(original) ? original : null;
  unique.delete(finalPhoto);
  unique.delete(original);
  const order = [...unique];

  if (closing) order.push(closing);
  return order;
}

async function loadPhoto(path) {
  const url = new URL(path.split('/').map(encodeURIComponent).join('/'), document.baseURI);
  if (!url.href.startsWith(new URL('assets/fotos/', document.baseURI).href)) return null;
  const image = picture(url.href, 'photo');
  let timeout;
  try {
    await Promise.race([
      image.decode(),
      new Promise((_, reject) => { timeout = setTimeout(reject, 15000); })
    ]);
    return image;
  } catch {
    console.warn('Se ha omitido una foto que no se pudo abrir.');
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function album(config) {
  const paths = photoOrder(config.photos);
  const pending = [];
  let cursor = 0;
  // Mantener solo las próximas fotos decodificadas, en el orden de la partida.
  function preload() {
    while (pending.length < 5 && cursor < paths.length) {
      pending.push(loadPhoto(paths[cursor++]));
    }
  }
  async function next() {
    while (pending.length) {
      const image = await pending.shift();
      preload();
      if (image) return image;
    }
    return null;
  }
  preload();
  return { first: await next(), next };
}

export function montage(screen, config, images, later, finish, music = () => {}) {
  const { frameDurationMs, transitionMs, lastPhotoHoldMs, messageFadeMs } = config;
  const highlights = new Set((config.highlights ?? []).map(path => new URL(path, document.baseURI).href));
  const burst = config.burstMs ?? frameDurationMs;
  const pause = config.highlightHoldMs ?? 2000;

  function dedicate() {
    music('final');
    const copy = element('div', 'dedication');
    copy.style.setProperty('--reveal', (reduced.matches ? 0 : messageFadeMs) + 'ms');
    const heading = element('h1', '', config.finalMessage);
    copy.append(heading, element('p', '', config.finalSubmessage),
      element('button', 'restart', 'Volver a jugar'));
    screen.append(copy);
    finish(heading);
  }

  if (!images.first) {
    console.info('Montaje sin fotos. Añádelas en assets/fotos/ y ejecuta node scripts/actualizar-fotos.mjs.');
    screen.classList.add('empty');
    dedicate();
    return;
  }

  // La foto anterior permanece opaca mientras aparece la siguiente.
  function show(current, next) {
    const still = reduced.matches;
    const highlighted = next && highlights.has(current.src);
    const duration = still ? Math.max(config.reducedFrameMs ?? 650, burst) : burst;
    const fade = still ? 0 : next && !highlighted
      ? Math.min(config.burstFadeMs ?? transitionMs, duration) : transitionMs;
    const previous = screen.querySelector('.photo');
    current.style.setProperty('--fade', fade + 'ms');
    if (highlighted && !still) {
      current.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.055)' }],
        { duration: pause, easing: 'ease-out', fill: 'forwards' });
    }
    screen.append(current);
    music(!next ? 'final' : highlighted ? 'highlight' : 'burst');
    if (previous) later(() => {
      previous.remove();
      previous.removeAttribute('src');
    }, fade);
    if (!next) return later(dedicate, fade + lastPhotoHoldMs);
    const following = images.next();
    later(async () => show(next, await following), highlighted ? pause : duration);
  }
  images.next().then(next => show(images.first, next));
}

import { element, picture, reduced } from './scenes.js';

const finalPhoto = 'assets/fotos/optimizadas/final.webp';
let previousOrder = [];

function photoOrder(paths) {
  const unique = new Set(paths);
  const original = 'assets/fotos/final.jpg';
  const closing = unique.has(finalPhoto) ? finalPhoto : unique.has(original) ? original : null;
  unique.delete(finalPhoto);
  unique.delete(original);
  const order = [...unique];

  // Fisher-Yates sobre una copia nueva en cada partida, sin incluir el cierre.
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.length > 1 && order.length === previousOrder.length &&
      order.every((path, i) => path === previousOrder[i])) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  previousOrder = order.slice();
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

export function montage(screen, config, images, later, finish) {
  const { frameDurationMs, transitionMs, lastPhotoHoldMs, messageFadeMs } = config;
  const duration = reduced.matches ? Math.max(1300, frameDurationMs) : frameDurationMs;
  const fade = Math.min(transitionMs, duration);
  screen.style.setProperty('--fade', fade + 'ms');
  screen.style.setProperty('--reveal', (reduced.matches ? 0 : messageFadeMs) + 'ms');

  function dedicate() {
    const copy = element('div', 'dedication');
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
  async function show(current) {
    const previous = screen.querySelector('.photo');
    screen.append(current);
    if (previous) later(() => {
      previous.remove();
      previous.removeAttribute('src');
    }, fade);
    const start = performance.now();
    const next = await images.next();
    const delay = next ? duration : fade + lastPhotoHoldMs;
    later(next ? () => show(next) : dedicate, Math.max(0, delay - (performance.now() - start)));
  }
  show(images.first);
}

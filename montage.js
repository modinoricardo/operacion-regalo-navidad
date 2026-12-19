import { element, picture, reduced } from './scenes.js';

async function loadPhoto(path) {
  const url = new URL(path, document.baseURI);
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
  const images = await Promise.all(config.photos.map(loadPhoto));
  return images.filter(Boolean);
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

  if (!images.length) {
    console.info('Montaje sin fotos. Puedes añadirlas en data/fotos.json.');
    screen.classList.add('empty');
    dedicate();
    return;
  }

  // La foto anterior permanece opaca mientras aparece la siguiente.
  function show(index) {
    const current = images[index];
    screen.append(current);
    if (index > 0) later(() => images[index - 1].remove(), fade);
    if (index + 1 < images.length) later(() => show(index + 1), duration);
    else later(dedicate, fade + lastPhotoHoldMs);
  }
  show(0);
}

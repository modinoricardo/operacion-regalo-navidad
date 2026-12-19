import { element, reduced, sprite } from './scenes.js';

const dialog = document.querySelector('#alert');

export function showAlert(game, animations, onDismiss, ready) {
  const life = new AbortController();
  const { signal } = life;
  const gift = game.alert.type === 'gift';
  const step = game.step;
  const art = element('div', 'portrait');
  art.setAttribute('aria-hidden', 'true');
  art.append(sprite(animations[gift ? step.animation : game.settings.wrongAlertAnimation], signal));
  const title = element('h2', '', gift ? step.title : game.alert.message);
  title.id = 'message';
  const button = element('button', gift ? 'primary' : 'swipe', gift ? step.button : 'Desliza para quitar');
  dialog.className = gift ? 'present' : 'wrong';
  dialog.replaceChildren(art, title);
  if (gift) {
    const message = element('p', '', step.message);
    message.id = 'permit';
    dialog.setAttribute('aria-describedby', 'permit');
    dialog.append(message);
  } else {
    dialog.removeAttribute('aria-describedby');
    button.setAttribute('aria-label', 'Desliza para quitar o pulsa aquí para cerrar');
  }
  dialog.append(button);
  dialog.showModal();
  button.focus({ preventScroll: true });

  let closing = false;
  async function dismiss(dx = 0, dy = 0) {
    if (closing) return;
    closing = true;
    let result;
    if (ready) {
      button.setAttribute('aria-busy', 'true');
      result = await ready;
      button.removeAttribute('aria-busy');
    }
    dialog.classList.remove('dragging');
    dialog.classList.add('closing');
    dialog.style.transform = `translate(${dx * 2}px, ${dy * 2}px) scale(.96)`;
    // El diálogo sigue capturando la interacción hasta que acaba el gesto.
    setTimeout(() => {
      life.abort();
      dialog.close();
      dialog.style.removeProperty('transform');
      dialog.replaceChildren();
      onDismiss(result);
    }, reduced.matches ? 0 : 160);
  }

  dialog.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      button.focus();
    }
  }, { signal });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (!gift) dismiss();
  }, { signal });
  let dragged = false;
  button.addEventListener('click', event => {
    if (!event.detail || !dragged) dismiss();
  }, { signal });
  if (gift) return;

  let start;
  dialog.addEventListener('pointerdown', event => {
    if (closing || !event.isPrimary || event.button !== 0) return;
    start = event;
    dragged = false;
    event.target.setPointerCapture(event.pointerId);
    dialog.classList.add('dragging');
  }, { signal });

  function distance(event) {
    return [event.clientX - start.clientX, event.clientY - start.clientY];
  }
  dialog.addEventListener('pointermove', event => {
    if (start?.pointerId !== event.pointerId) return;
    const [dx, dy] = distance(event);
    if (Math.hypot(dx, dy) > 8) dragged = true;
    dialog.style.transform = `translate(${dx}px, ${dy}px)`;
  }, { signal });

  function release(event) {
    if (start?.pointerId !== event.pointerId) return;
    const [dx, dy] = distance(event);
    start = null;
    dialog.classList.remove('dragging');
    if (event.type === 'pointerup' && Math.hypot(dx, dy) >= 65) dismiss(dx, dy);
    else dialog.style.removeProperty('transform');
  }
  dialog.addEventListener('pointerup', release, { signal });
  dialog.addEventListener('pointercancel', release, { signal });
}

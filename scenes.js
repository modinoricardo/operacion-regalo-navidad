export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function element(tag, classes, text) {
  const node = document.createElement(tag);
  node.className = classes;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function picture(path, classes) {
  const image = new Image();
  image.className = classes;
  image.alt = '';
  image.draggable = false;
  image.src = path;
  return image;
}

export function preload(step, manifest) {
  const paths = [];
  if (step.cover) paths.push(step.cover);
  if (step.scene) paths.push(manifest.scenes[step.scene].path);
  if (step.animation) paths.push(...manifest.animations[step.animation].frames);
  if (step.type === 'question') paths.push(...manifest.animations.error.frames);
  for (const path of paths) picture(path, '').decode().catch(() => {});
}

// Los fotogramas comparten plano y línea de suelo. Solo cambia cuál es visible.
export function sprite(animation, signal) {
  const actor = element('div', 'actor');
  actor.style.setProperty('--height', animation.placement.heightPct + '%');
  actor.style.setProperty('--foot', animation.placement.bottomPct + '%');
  const frames = animation.frames.map(path => picture(path, 'frame'));
  actor.append(...frames);
  let timer;
  function show(index) {
    clearTimeout(timer);
    frames.forEach((img, i) => { img.hidden = i !== index; });
    if (!reduced.matches && !signal.aborted && frames.length > 1) {
      timer = setTimeout(() => show((index + 1) % frames.length),
        animation.frameDurationsMs[index]);
    }
  }
  frames.forEach((img, i) => { img.hidden = i > 0; });
  Promise.all(frames.map(img => img.decode())).then(() => {
    if (signal.aborted) return;
    show(0);
    reduced.addEventListener('change', () => show(0), { signal });
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  }).catch(() => console.warn('Hay un fotograma que no se pudo cargar.'));
  return actor;
}

function atmosphere(type, full) {
  const snow = type === 'snow';
  const layer = element('div', 'atmosphere ' + type);
  const count = snow ? (full ? 58 : 25) : 14;
  for (let i = 0; i < count; i++) {
    const flake = element('i', '');
    const size = (i % 3) + 2;
    const x = (i * 37 + 3) % 99;
    const y = (i * 17 + 7) % (full ? 66 : 78);
    if (!snow && x > 26 && x < 74 && y > 14) continue;
    flake.style.cssText = `left:${x}%;top:${snow ? -2 : y}%;width:${size}px;
      animation-delay:-${i * .71}s;animation-duration:${(snow ? (full ? 8 : 4) : 2) + i%7 * .51}s`;
    layer.append(flake);
  }
  return layer;
}

export function scene(step, manifest, signal) {
  const full = ['welcome', 'chapter', 'celebration', 'gift'].includes(step.type);
  const stage = element('div', 'scene ' + (step.framing || ''));
  stage.setAttribute('aria-hidden', 'true');
  stage.dataset.scene = step.scene || step.chapter;
  const background = manifest.scenes[step.scene];
  stage.append(picture(step.cover || background.path, 'landscape'));
  // Las portadas ya incluyen a la pareja. El regalo se entrega dentro del diálogo.
  stage.append(atmosphere(background?.particleEffect || 'warm-lights', full));
  if (step.type === 'chapter' && step.chapter === 'III') stage.append(atmosphere('snow', true));
  if (step.animation && step.type !== 'gift') {
    const couple = sprite(manifest.animations[step.animation], signal);
    couple.classList.add(step.animation);
    stage.append(couple);
    if (step.type === 'welcome' || step.type === 'celebration') {
      couple.append(element('i', 'heart floating'));
    }
  }
  return stage;
}

export function celebrate(target, special) {
  const layer = element('div', 'confetti');
  layer.setAttribute('aria-hidden', 'true');
  const colors = ['#ff829f', '#ffed91', '#fff6ff', '#a8efdb', '#e1aeff'];
  const count = reduced.matches ? 5 : special ? 70 : 36;
  for (let i = 0; i < count; i++) {
    const heart = i % (special ? 4 : 7) === 0;
    const piece = element('i', heart ? 'heart' : 'ribbon');
    const side = (i + Math.floor(i / 4)) % 2 ? 1 : -1;
    const x = 50 + side * (26 + Math.random() * 21);
    piece.style.cssText = `left:${x}%;--dx:${side * (10 + Math.random() * 43)}px;
      --spin:${heart ? side * 18 : Math.random() * 390}deg;
      --color:${colors[i % colors.length]};animation-delay:${Math.random() * .23}s`;
    layer.append(piece);
  }
  target.append(layer);
  layer.addEventListener('animationend', event => {
    event.target.remove();
    if (!layer.childElementCount) layer.remove();
  });
}

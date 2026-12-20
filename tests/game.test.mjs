import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempDisposableSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { updatePhotos } from '../scripts/actualizar-fotos.mjs';
import { Game } from '../game.js';

const file = path => new URL('../' + path, import.meta.url);
const json = path => JSON.parse(readFileSync(file(path), 'utf8'));
const content = json('data/game-content.json');
const manifest = json('data/asset-manifest.json');
const steps = content.steps;
const questions = steps.filter(step => step.type === 'question');
const order = [
  'welcome', 'challenge', 'chapter-1', 'n01', 'n02', 'q01', 'n03', 'q02', 'q03',
  'n04', 'n05', 'n06', 'q04', 'n07', 'q05', 'chapter-2', 'n08', 'n09', 'q06',
  'n10', 'q07', 'q08', 'n11', 'q09', 'q10', 'n12', 'q11', 'chapter-3', 'n13',
  'q12', 'n14', 'n15', 'n16', 'q13', 'anniversary', 'gift', 'montage'
];

test('Guion completo y petición final', () => {
  assert.deepEqual(steps.map(step => step.id), order);
  assert.equal(questions.length, 13);
  assert.equal(questions.length, content.settings.questionCount);
  assert.equal(new Set(questions.map(q => q.scene)).size, 13);
  assert.equal(questions.at(-1).mode, 'proposal');
  assert.equal(questions.at(-1).onCorrect, steps.at(-3).id);
  assert.deepEqual(questions.at(-1).choices, [
    { id: 'a', label: 'Sí ❤️' }, { id: 'b', label: 'No' }
  ]);
  assert.deepEqual(questions.at(-1).correctChoiceIds, ['a']);
  assert.deepEqual(questions.at(-1).evadingChoiceIds, ['b']);
  for (const [i, q] of questions.entries()) {
    assert.equal(q.questionNumber, i + 1);
    assert.equal(new Set(q.choices.map(c => c.id)).size, q.id === 'q13' ? 2 : 4);
    for (const id of q.correctChoiceIds) assert.ok(q.choices.some(c => c.id === id));
  }
});

test('Todos los fondos, portadas, fotogramas, fuentes y fotos configuradas son locales', () => {
  function check(path) {
    assert.ok(file(path).href.startsWith(file('').href), path);
    assert.ok(statSync(file(path)).size > 0, path);
  }
  for (const step of steps) {
    if (step.scene) assert.ok(manifest.scenes[step.scene]);
    if (step.cover) assert.ok(manifest.covers.some(c => c.path === step.cover));
    if (step.animation) assert.ok(manifest.animations[step.animation]);
  }
  for (const asset of [...Object.values(manifest.scenes), ...manifest.covers]) check(asset.path);
  for (const animation of Object.values(manifest.animations)) {
    assert.equal(animation.frames.length, animation.frameDurationsMs.length);
    assert.ok(animation.frameDurationsMs.every(ms => ms > 0));
    animation.frames.forEach(check);
  }
  for (const name of ['PixelifySans', 'Nunito']) {
    check('fonts/' + name.toLowerCase() + '/' + name + '.ttf');
    check('fonts/' + name.toLowerCase() + '/OFL.txt');
  }
  for (const path of json(steps.at(-1).config).photos) {
    const url = path.split('/').map(encodeURIComponent).join('/');
    assert.ok(file(url).href.startsWith(file('assets/fotos/').href));
    check(url);
  }
});

test('El generador convierte y deduplica fotos sin tocar originales, tiempos ni dedicatoria', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'navidad-fotos-'));
  t.after(() => tmp.remove());
  const folder = join(tmp.path, 'assets', 'fotos');
  const config = join(tmp.path, 'data', 'fotos.json');
  mkdirSync(join(folder, 'Viaje'), { recursive: true });
  mkdirSync(join(tmp.path, 'data'));
  const original = { ...json('data/fotos.json'), photos: [], finalMessage: '¡Feliz Navidad!' };
  writeFileSync(config, JSON.stringify(original));
  for (const name of ['LEEME.txt', '.DS_Store', 'notas.json']) writeFileSync(join(folder, name), '');
  assert.deepEqual(await updatePhotos(tmp.path), []);
  const first = readFileSync(file('assets/escenas/01-quedate.webp'));
  const last = readFileSync(file('assets/escenas/02-indirectas.webp'));
  const sources = new Map([
    ['Viaje/Foto #1 50%.webp', first], ['Viaje/Otra.webp', last],
    ['a.webp', first], ['final.jpg', last], ['inválida.png', Buffer.from('Texto')]
  ]);
  for (const [name, bytes] of sources) writeFileSync(join(folder, name), bytes);
  const photos = await updatePhotos(tmp.path);
  assert.equal(photos.length, 2);
  assert.match(photos[0], /^assets\/fotos\/optimizadas\/foto-[0-9a-f]{24}\.webp$/);
  assert.equal(photos[1], 'assets/fotos/optimizadas/final.webp');
  for (const path of photos) {
    assert.equal(readFileSync(join(tmp.path, path)).toString('ascii', 8, 12), 'WEBP');
  }
  assert.deepEqual(await updatePhotos(tmp.path), photos);
  assert.deepEqual(JSON.parse(readFileSync(config, 'utf8')), { ...original, photos });
  for (const [name, bytes] of sources) {
    assert.deepEqual(readFileSync(join(folder, name)), bytes);
    unlinkSync(join(folder, name));
  }
  const AdmZip = createRequire(new URL('../scripts/package.json', import.meta.url))('adm-zip');
  const archive = new AdmZip();
  archive.addFile('WhatsApp/Foto 1.jpeg', first);
  archive.addFile('WhatsApp/Foto 2.jpeg', last);
  archive.addFile('final.jpg', last);
  archive.addFile('notas.txt', Buffer.from('Ignorar'));
  const zipPath = join(folder, 'originales.zip');
  archive.writeZip(zipPath);
  const saved = readFileSync(zipPath);
  assert.deepEqual(await updatePhotos(tmp.path), photos);
  writeFileSync(join(folder, 'Viaje', 'copia.jpeg'), first);
  assert.deepEqual(await updatePhotos(tmp.path), photos);
  assert.deepEqual(readFileSync(zipPath), saved);
  unlinkSync(join(folder, 'Viaje', 'copia.jpeg'));
  unlinkSync(zipPath);
  assert.deepEqual(await updatePhotos(tmp.path), []);
  assert.deepEqual(JSON.parse(readFileSync(config, 'utf8')), original);
});

function at(id) {
  const game = new Game(content);
  game.index = order.indexOf(id);
  return game;
}

test('Q10 acepta cualquiera de las cuatro trampas una sola vez al cerrar', () => {
  for (const { id } of questions[9].choices) {
    const game = at('q10');
    assert.equal(game.answer(id), 'wrong');
    assert.equal(game.alert.message, game.step.errorMessage);
    assert.equal(game.completed.size, 0);
    assert.equal(game.advance(), false);
    assert.equal(game.dismiss(), 'advance');
    assert.equal(game.dismiss(), undefined);
    assert.equal(game.completed.size, 1);
    assert.equal(game.answer(id), undefined);
    assert.ok(game.advance());
    assert.equal(game.step.id, 'n12');
  }
});

test('Q11 cuenta solo respuestas únicas y espera la confirmación', () => {
  const game = at('q11');
  for (const i of [2, 1, 0, 0, 2, 3]) {
    assert.equal(game.answer(game.step.choices[i].id), 'wrong');
    assert.equal(game.alert.message, game.step.errorMessages[i]);
    assert.equal(game.unlocked, false);
    assert.equal(game.answer('unlock'), undefined);
    assert.equal(game.dismiss(), i === 3 ? 'unlock' : 'retry');
    assert.equal(game.completed.size, 0);
    assert.equal(game.advance(), false);
    if (i !== 3) assert.equal(game.answer('unlock'), undefined);
  }
  assert.equal(game.answer('unlock'), 'correct');
  assert.equal(game.answer('unlock'), undefined);
  assert.equal(game.completed.size, 1);
});

test('Selección múltiple exige el conjunto exacto, con independencia del orden', () => {
  const game = new Game({ ...content, steps: [
    { ...questions[0], mode: 'multiple', correctChoiceIds: ['a', 'd'] }
  ] });
  assert.equal(game.answer('confirm'), undefined);
  game.answer('d');
  assert.equal(game.answer('confirm'), 'wrong');
  game.dismiss();
  game.answer('a');
  game.answer('b');
  assert.equal(game.answer('confirm'), 'wrong');
  game.dismiss();
  game.answer('b');
  assert.equal(game.answer('confirm'), 'correct');
});

test('Los 37 pasos, reintentos, progreso, regalo y reinicio sin estado residual', () => {
  const game = new Game(content);
  let count = 0;
  for (const id of order) {
    assert.equal(game.step.id, id);
    assert.equal(game.completed.size, count);
    assert.equal(count === 13, ['anniversary', 'gift', 'montage'].includes(id));
    const q = game.step;
    if (id === 'challenge') {
      assert.equal(game.advance(), false);
      assert.equal(game.dared, true);
    }
    if (q.type === 'question') {
      assert.equal(game.advance(), false);
      if (q.mode === 'single') {
        const bad = q.choices.find(c => !q.correctChoiceIds.includes(c.id));
        assert.equal(game.answer(bad.id), 'wrong');
        assert.equal(game.answer(q.correctChoiceIds[0]), undefined);
        assert.equal(game.dismiss(), 'retry');
      }
      if (q.mode === 'proposal') {
        for (const choice of q.evadingChoiceIds) assert.equal(game.answer(choice), 'evade');
        assert.equal(game.alert, null);
        assert.equal(game.completed.size, 12);
      }
      if (q.mode === 'allWrongAdvance') {
        game.answer('c');
        game.dismiss();
      } else if (q.mode === 'allWrongCollect') {
        for (const choice of q.choices) { game.answer(choice.id); game.dismiss(); }
        game.answer('unlock');
      } else {
        assert.equal(game.completed.size, count);
        game.answer(q.correctChoiceIds[0]);
      }
      assert.equal(game.completed.size, ++count);
      assert.equal(game.answer('a'), undefined);
    }
    if (id === 'gift') {
      assert.equal(game.alert.type, 'gift');
      assert.equal(game.advance(), false);
      game.dismiss();
    }
    assert.equal(game.advance(), id !== 'montage');
  }
  assert.equal(game.phase, 'montage');
  game.reset();
  assert.deepEqual(game, new Game(content));
});

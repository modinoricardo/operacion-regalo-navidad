import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, watch, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import AdmZip from 'adm-zip';
import sharp from 'sharp';

const root = resolve(import.meta.dirname, '..');
const sourceDir = 'assets/fotos';
const outputDir = sourceDir + '/optimizadas';
const image = /\.(?:jpe?g|jfif|png|apng|webp|avif|gif|bmp|heic|heif|tiff?)$/i;
const digest = data => createHash('sha256').update(data).digest('hex');
sharp.concurrency(2);

function listPhotos(base, folder = sourceDir) {
  const paths = [];
  for (const entry of readdirSync(join(base, folder), { withFileTypes: true })) {
    const relative = folder + '/' + entry.name;
    if (entry.name.startsWith('.') || relative === outputDir || entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) paths.push(...listPhotos(base, relative));
    else if (entry.isFile() && image.test(entry.name)) paths.push(relative);
  }
  return paths;
}

// Leer cada JPEG del ZIP en memoria sin extraerlo ni alterar el archivo original.
function sources(base) {
  const inputs = listPhotos(base).sort().map(path => ({
    path, read: () => readFileSync(join(base, path))
  }));
  const zipPath = join(base, sourceDir, 'originales.zip');
  if (existsSync(zipPath)) {
    const archive = new AdmZip(zipPath);
    for (const entry of archive.getEntries()) {
      if (entry.isDirectory || !image.test(entry.entryName)) continue;
      if (entry.entryName.startsWith('optimizadas/') ||
          entry.entryName.split('/').some(part => part.startsWith('.'))) continue;
      inputs.push({ path: sourceDir + '/' + entry.entryName, read: () => entry.getData() });
    }
  }
  return inputs;
}

function writeChanged(path, data) {
  if (existsSync(path) && readFileSync(path).equals(data)) return;
  const temporary = path + '.' + process.pid + '.tmp';
  writeFileSync(temporary, data);
  renameSync(temporary, path);
}

export async function updatePhotos(base = root, cache = new Map()) {
  const inputs = sources(base);
  const closing = inputs.find(item => item.path === sourceDir + '/final.jpg') ??
    inputs.find(item => basename(item.path).toLowerCase() === 'final.jpg');
  // La copia elegida para el cierre prevalece aunque aparezca también en WhatsApp.
  if (closing) inputs.unshift(...inputs.splice(inputs.indexOf(closing), 1));

  const converted = new Array(inputs.length);
  const seen = new Set();
  let cursor = 0;
  let invalid = 0;
  async function worker() {
    while (cursor < inputs.length) {
      const index = cursor++;
      const { path, read } = inputs[index];
      const data = read();
      const key = digest(data);
      if (seen.has(key)) continue;
      seen.add(key);
      let webp = cache.get(key);
      if (!webp) {
        try {
          webp = await sharp(data).autoOrient()
            .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 78, effort: 4, smartSubsample: true }).toBuffer();
        } catch {
          invalid++;
          console.warn('Se omite una imagen ilegible:', path);
          continue;
        }
        cache.set(key, webp);
      }
      converted[index] = webp;
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  for (const key of cache.keys()) if (!seen.has(key)) cache.delete(key);

  // Comparar también el resultado sin metadatos evita repetir copias con EXIF distinto.
  const outputs = new Map();
  let last;
  for (const [index, webp] of converted.entries()) {
    if (!webp) continue;
    const id = digest(webp);
    if (outputs.has(id)) continue;
    const name = inputs[index] === closing ? 'final.webp' : 'foto-' + id.slice(0, 24) + '.webp';
    const path = outputDir + '/' + name;
    if (inputs[index] === closing) last = path;
    outputs.set(id, { path, webp });
  }

  const file = join(base, 'data', 'fotos.json');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  const photos = [];
  const excluded = new Set(config.excludedPhotos ?? []);
  const generated = new Set();
  mkdirSync(join(base, outputDir), { recursive: true });
  for (const { path, webp } of outputs.values()) {
    writeChanged(join(base, path), webp);
    generated.add(path);
    if (path !== last && !excluded.has(path)) photos.push(path);
  }
  // Mantener la secuencia editorial al regenerar. Añadir nuevas fotos antes del cierre.
  const available = new Set(photos);
  const ordered = config.photos.filter(path => available.delete(path));
  photos.splice(0, photos.length, ...ordered, ...[...available].sort());
  if (last) photos.push(last);
  const previous = config.photos;
  if (JSON.stringify(previous) !== JSON.stringify(photos)) {
    config.photos = photos;
    writeChanged(file, Buffer.from(JSON.stringify(config, null, 2) + '\n'));
  }

  // Solo retirar derivados obsoletos que el propio generador había incluido.
  for (const path of previous) {
    if (!/^assets\/fotos\/optimizadas\/(?:foto-[a-f0-9]{24}|final)\.webp$/.test(path)) continue;
    if (!generated.has(path) && existsSync(join(base, path))) unlinkSync(join(base, path));
  }
  console.log(`${inputs.length} archivos candidatos, ${photos.length} fotos, ${invalid} ilegibles, ` +
    `${inputs.length - invalid - generated.size} duplicados, ${generated.size - photos.length} excluidas. ` +
    (last ? 'Cierre con final.jpg.' : 'Sin final.jpg.'));
  return photos;
}

if (import.meta.main) {
  const cache = new Map();
  if (process.argv.includes('--watch')) {
    let timer;
    let queue = Promise.resolve();
    function refresh() {
      queue = queue.then(() => updatePhotos(root, cache)).catch(error => console.error(error.message));
    }
    watch(join(root, sourceDir), { recursive: true }, (_, name) => {
      if (name?.split(sep)[0] === 'optimizadas') return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 400);
    });
    console.log('Vigilando assets/fotos/. Pulsa Ctrl+C para terminar.');
    refresh();
  } else {
    await updatePhotos(root, cache);
  }
}

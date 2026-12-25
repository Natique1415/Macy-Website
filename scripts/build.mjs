import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path/posix';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as css from 'css-tree';
import { init, parse as parseImports } from 'es-module-lexer';
import { parse, serialize } from 'parse5';
import { generateManifest } from './manifest.mjs';
import { renderPdfThumbnail } from './pdf-thumbnail.mjs';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const files = new Map();
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 12);

function add(path, data = readFileSync(path)) {
  const version = hash(data);
  files.set(path, { data, hash: version });
  return version;
}

function collect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) collect(path);
    else if (entry.isFile()) add(path);
    else throw new Error(`Unsupported asset: ${path}`);
  }
}

// Publish only site assets. Map lookups enforce exact case even on Windows.
add('index.html');
add('boot-up-video.mp4');
for (const dir of ['css', 'js', 'fonts', 'icons', 'images', 'mobile']) collect(dir);

// The portrait asset is generated only in dist, from the original desktop WebP.
const portrait = await sharp(files.get('images/bg.webp').data)
  .resize(1080, 1920, { fit: 'cover', position: 'centre' })
  .webp({ quality: 85 })
  .toBuffer();
add('mobile/wallpaper.webp', portrait);
console.log(`Portrait wallpaper: ${Math.round(portrait.length / 1024)} KiB`);

const html = parse(files.get('index.html').data.toString(), {
  onParseError(error) {
    throw new Error(`index.html:${error.startLine}: ${error.code}`);
  }
});
const styles = new Map();
const scripts = new Map();
await init;
for (const [path, { data }] of files) {
  if (!path.startsWith('desktop-files/') && path.endsWith('.js')) {
    execFileSync(process.execPath, ['--check', path], { stdio: 'inherit' });
    scripts.set(path, parseImports(data.toString())[0]);
  }
  if (!path.startsWith('desktop-files/') && path.endsWith('.css')) {
    const ast = css.parse(data.toString(), {
      positions: true,
      filename: path,
      onParseError(error) { throw error; }
    });
    css.walk(ast, {
      visit: 'Declaration',
      enter(node) {
        if (node.property.startsWith('-') || this.atrule?.name === 'font-face') return;
        const { error } = css.lexer.matchProperty(node.property, node.value);
        if (error) throw new Error(`${path}:${node.loc.start.line}: ${error.message}`);
      }
    });
    styles.set(path, ast);
  }
}
console.log(`Validated index.html, ${styles.size} stylesheets and ${scripts.size} scripts.`);

const manifest = generateManifest(add);
for (const entry of manifest) {
  if (entry.type !== 'file' || !/\.pdf$/i.test(entry.name)) continue;
  try {
    const thumbnail = await renderPdfThumbnail(files.get(entry.path).data);
    entry.thumbnail = `thumbnails/${hash(thumbnail)}.webp`;
    add(entry.thumbnail, thumbnail);
  } catch (error) {
    console.warn(`Using default icon for ${entry.path}: ${error.message}`);
  }
}
add('manifest.json', JSON.stringify(manifest, null, 2) + '\n');

// Version the entire module graph together, including imports of unchanged parents.
const release = process.env.GITHUB_SHA?.slice(0, 12) ||
  hash([...files.values()].map(file => file.hash).join(''));

function assetUrl(source, value) {
  if (/^(?:[a-z]+:|\/\/|#)/i.test(value)) return value;
  const url = new URL(value, `https://site.invalid/project/${source}`);
  const path = decodeURIComponent(url.pathname.slice('/project/'.length));
  if (!url.pathname.startsWith('/project/') || !files.has(path)) {
    throw new Error(`${source}: missing local asset or incorrect capitalization: ${value}`);
  }
  const version = scripts.has(path) || styles.has(path) ? release : files.get(path).hash;
  url.searchParams.set('v', version);
  return value.split(/[?#]/)[0] + url.search + url.hash;
}

function updateHtml(node) {
  for (const attr of node.attrs ?? []) {
    if (['src', 'href', 'data-manifest', 'data-src'].includes(attr.name) || (node.tagName === 'object' && attr.name === 'data')) {
      attr.value = assetUrl('index.html', attr.value);
    }
  }
  for (const child of node.childNodes ?? []) updateHtml(child);
  if (node.content) updateHtml(node.content);
}

updateHtml(html);
add('index.html', serialize(html));
for (const [path, ast] of styles) {
  css.walk(ast, {
    visit: 'Url',
    enter(node) { node.value = assetUrl(path, node.value); }
  });
  add(path, css.generate(ast));
}

for (const [path, imports] of scripts) {
  let code = files.get(path).data.toString();
  // Work backwards so edits don't shift the parser's offsets.
  for (const { type, start, end, specifier } of imports.reverse()) {
    if (!specifier) continue;
    const value = assetUrl(path, specifier);
    // Dynamic import offsets include the string delimiters.
    const replacement = type === 'dynamic' ? JSON.stringify(value) : value;
    code = code.slice(0, start) + replacement + code.slice(end);
  }
  add(path, code);
}

rmSync('dist', { recursive: true, force: true });
for (const [path, { data }] of files) {
  const target = join('dist', path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
}
console.log(`Built ${files.size} files in dist/ with ${manifest.length} desktop items.`);

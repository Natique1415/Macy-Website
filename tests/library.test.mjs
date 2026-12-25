import test from 'node:test';
import assert from 'node:assert/strict';
import { createLibrary } from '../js/library.js';
import { searchItems } from '../js/search.js';
import { generateManifest, pdfEntries } from '../scripts/manifest.mjs';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('Drive shortcuts preserve the sharing URL without publishing the configuration', t => {
  const dir = mkdtempSync(join(tmpdir(), 'macy-video-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const config = join(dir, 'Demo.mp4.json');
  const url = 'https://drive.google.com/file/d/example/view?usp=sharing';
  writeFileSync(config, JSON.stringify({ url }));
  const { roots, items } = createLibrary(generateManifest(assert.fail, dir));
  assert.equal(roots[0].name, 'Demo.mp4');
  assert.equal(roots[0].url, url);
  assert.equal(roots[0].external, true);
  assert.equal(roots[0].previewUrl, 'https://drive.google.com/file/d/example/preview');
  assert.equal(searchItems(items, 'demo')[0], roots[0]);
  writeFileSync(config, JSON.stringify({ url, thumbnail: 'images/demo.webp' }));
  const manifest = generateManifest(path => {
    assert.equal(path, 'images/demo.webp');
    return 'abc';
  }, dir);
  const video = createLibrary(manifest).roots[0];
  assert.equal(video.thumbnail, 'images/demo.webp?v=abc');
  assert.equal(video.url, url);
  writeFileSync(config, JSON.stringify({ url: 'https://drive.google.com/open?id=abc_1-2&resourcekey=key' }));
  assert.equal(generateManifest(assert.fail, dir)[0].previewUrl, 'https://drive.google.com/file/d/abc_1-2/preview?resourcekey=key');
  writeFileSync(config, JSON.stringify({ url: 'https://drive.google.com/drive/folders/example' }));
  assert.equal(generateManifest(assert.fail, dir)[0].previewUrl, undefined);
  writeFileSync(config, JSON.stringify({ url, thumbnail: '../private.webp' }));
  assert.throws(() => generateManifest(assert.fail, dir), /local WebP/);
  writeFileSync(config, JSON.stringify({ url: 'https://drive.google.com.example.org/' }));
  assert.throws(() => generateManifest(assert.fail, dir), /Google Drive/);
});

const folder = (name, path, children) => ({ type: 'folder', name, path, children });
const file = (name, path) => ({ type: 'file', name, path, version: '123' });

test('PDF previews follow files at every depth, including duplicate names', () => {
  const top = file('Notes.PDF', 'desktop-files/Notes.PDF');
  const nested = file('Notes.PDF', 'desktop-files/A/B/Notes.PDF');
  const manifest = [top, folder('A', 'desktop-files/A', [
    file('Notes.pdf.txt', 'desktop-files/A/Notes.pdf.txt'),
    folder('B', 'desktop-files/A/B', [nested])
  ])];
  const pdfs = [...pdfEntries(manifest)];
  assert.deepEqual(pdfs, [top, nested]);
  pdfs[1].thumbnail = 'thumbnails/nested.webp';
  const { roots } = createLibrary(manifest);
  assert.equal(roots[0].thumbnail, undefined);
  assert.equal(roots[1].children[1].children[0].thumbnail, pdfs[1].thumbnail);
});

test('desktop and mobile share original names, encoded paths and file types', () => {
  const { roots, items } = createLibrary([
    { ...file('My CV #1.PDF', 'desktop-files/My CV #1.PDF'), thumbnail: 'thumbnails/abc.webp' },
    file('Photo.JpEg', 'desktop-files/Photo.JpEg')
  ]);
  assert.equal(roots[0].url, 'desktop-files/My%20CV%20%231.PDF?v=123');
  assert.equal(roots[0].fileTypeClass, 'file-type-pdf');
  assert.equal(roots[0].thumbnail, 'thumbnails/abc.webp');
  assert.equal(roots[1].thumbnail, undefined);
  assert.equal(roots[1].fileTypeClass, 'file-type-image');
  assert.equal(searchItems(items, '  my cv ')[0], roots[0]);
});

test('nested items are searchable by path without becoming top-level icons', () => {
  const { roots, items } = createLibrary([
    folder('Work', 'desktop-files/Work', ['A', 'B'].map(name =>
      folder(name, `desktop-files/Work/${name}`, [
        file('Notes.pdf', `desktop-files/Work/${name}/Notes.pdf`)
      ])
    ))
  ]);
  assert.equal(roots.length, 1);
  assert.equal(items.length, 5);
  assert.equal(searchItems(items, 'notes').length, 2);
  const second = roots[0].children[1];
  assert.equal(second.parent, roots[0]);
  assert.equal(searchItems(items, 'work/b/notes')[0], second.children[0]);
  assert.equal(second.children[0].description, 'Work/B');
});

test('search handles accents, multiple terms, social aliases and folder ranking', () => {
  const cv = { name: 'Résumé.pdf', path: 'desktop-files/Work/Résumé.pdf' };
  const work = { name: 'Work' };
  const social = { name: 'Twitter', alias: 'X' };
  const items = [cv, work, social];
  assert.deepEqual(searchItems(items, 'resume'), [cv]);
  assert.deepEqual(searchItems(items, 'work   PDF'), [cv]);
  assert.deepEqual(searchItems(items, 'x'), [social]);
  assert.deepEqual(searchItems(items, 'work'), [work, cv]);
  assert.deepEqual(searchItems(items, 'missing'), []);
});

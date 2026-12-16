import test from 'node:test';
import assert from 'node:assert/strict';
import { createLibrary } from '../js/library.js';
import { searchItems } from '../js/search.js';

const folder = (name, path, children) => ({ type: 'folder', name, path, children });
const file = (name, path) => ({ type: 'file', name, path, version: '123' });

test('desktop and mobile share original names, encoded paths and file types', () => {
  const { roots, items } = createLibrary([
    file('My CV #1.PDF', 'desktop-files/My CV #1.PDF'),
    file('Photo.JpEg', 'desktop-files/Photo.JpEg')
  ]);
  assert.equal(roots[0].url, 'desktop-files/My%20CV%20%231.PDF?v=123');
  assert.equal(roots[0].fileTypeClass, 'file-type-pdf');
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

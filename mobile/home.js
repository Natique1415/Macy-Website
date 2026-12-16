import { createFileSvg, createFolderSvg } from '../js/file-icons.js';
import { searchItems } from '../js/search.js';

function createTile(item, openFolder) {
  const folder = item.iconType === 'folder';
  const tile = document.createElement(folder ? 'button' : 'a');
  tile.className = 'home-tile';
  if (folder) {
    tile.type = 'button';
    tile.addEventListener('click', () => openFolder(item));
  } else {
    tile.href = item.url;
    tile.target = '_blank';
    tile.rel = 'noopener';
  }

  const artwork = document.createElement('span');
  artwork.className = `tile-art tile-${item.iconType}`;
  artwork.append(folder ? createFolderSvg() : createFileSvg(item));

  const label = document.createElement('span');
  label.className = 'tile-label';
  label.textContent = item.name;
  tile.title = item.name;
  tile.append(artwork, label);
  return tile;
}

export function setupMobile({ roots, items }, mobile) {
  const home = document.querySelector('.mobile-home');
  const grid = home.querySelector('.mobile-files');
  const search = home.querySelector('.home-search');
  const panel = home.querySelector('.home-panel');
  const title = panel.querySelector('h2');
  const back = panel.querySelector('.panel-back');
  const done = panel.querySelector('.panel-done');
  const input = panel.querySelector('input');
  const list = panel.querySelector('.panel-items');
  const trail = [];

  function showItems(entries, emptyText) {
    list.replaceChildren(...entries.map(item => {
      const tile = createTile(item, openFolder);
      if (!input.hidden && input.value.trim() && item.description) {
        const path = document.createElement('small');
        path.textContent = item.description;
        tile.querySelector('.tile-label').append(path);
      }
      return tile;
    }));
    if (!entries.length) list.textContent = emptyText;
    list.scrollTop = 0;
  }

  function filter() {
    const query = input.value.trim();
    showItems(query ? searchItems(items, query) : roots, 'No matching files or folders');
  }

  function showPanel() {
    const folder = trail.at(-1);
    title.textContent = folder ? folder.name : 'Search';
    back.hidden = trail.length < 2;
    input.hidden = Boolean(folder);
    if (folder) showItems(folder.children, 'This folder is empty');
    else filter();
    if (!panel.open) panel.showModal();
    if (folder) done.focus();
    else input.focus();
  }

  function openFolder(folder) {
    trail.push(folder);
    showPanel();
  }

  grid.replaceChildren(...roots.map(item => createTile(item, openFolder)));
  search.disabled = false;
  search.addEventListener('click', () => {
    input.value = '';
    trail.push(null);
    showPanel();
  });
  input.addEventListener('input', filter);
  back.addEventListener('click', () => {
    trail.pop();
    showPanel();
  });
  done.addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => { trail.length = 0; });
  mobile.addEventListener('change', () => {
    if (!mobile.matches && panel.open) panel.close();
  });
}

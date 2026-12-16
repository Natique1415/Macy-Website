import { createFileSvg, createFolderSvg } from '../js/file-icons.js';
import { searchItems } from '../js/search.js';

function createTile(item, openFolder, preview = false) {
  const folder = item.iconType === 'folder';
  const tile = document.createElement(folder ? 'button' : 'a');
  tile.className = 'home-tile';
  if (folder) {
    tile.type = 'button';
    if (preview) tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', () => openFolder(item, tile));
  } else {
    tile.href = item.url;
    tile.target = '_blank';
    tile.rel = 'noopener';
  }

  const artwork = document.createElement('span');
  artwork.className = `tile-art tile-${item.iconType}`;
  if (preview && folder && item.children.length) {
    artwork.classList.add('tile-preview');
    for (const child of item.children.slice(0, 9)) {
      artwork.append(child.iconType === 'folder' ? createFolderSvg() : createFileSvg(child));
    }
  } else {
    artwork.append(folder ? createFolderSvg() : createFileSvg(item));
  }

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
  const location = panel.querySelector('.panel-location');
  const count = panel.querySelector('.panel-count');
  const folders = new Map(items.filter(item => item.children).map(item => [item.path, item]));
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let trail = [];

  function renderItems() {
    const folder = trail.at(-1).folder;
    const query = input.value.trim();
    const results = folder
      ? folder.children.filter(item => item.name.toLowerCase().includes(query.toLowerCase()))
      : query ? searchItems(items, query) : roots;
    list.replaceChildren(...results.map(item => {
      const tile = createTile(item, openFolder);
      if (!folder && query) {
        const path = document.createElement('small');
        path.textContent = item.description;
        tile.querySelector('.tile-label').append(path);
      }
      return tile;
    }));
    if (!results.length) {
      const empty = document.createElement('p');
      empty.textContent = query ? 'No matching files or folders' : 'This folder is empty';
      list.append(empty);
    }
    count.textContent = `${results.length} ${results.length === 1 ? 'item' : 'items'}`;
    list.scrollTop = 0;
  }

  function show(source) {
    const { folder, query, scroll } = trail.at(-1);
    const mode = !folder ? 'search' : folder.parent ? 'full' : 'grid';
    panel.dataset.mode = mode;
    title.textContent = folder?.name ?? 'Search';
    location.hidden = mode !== 'full';
    location.textContent = folder?.parent?.path.split('/').slice(1).join(' / ') ?? '';
    back.hidden = trail.length < 2;
    input.hidden = mode === 'grid';
    input.placeholder = folder ? 'Search this folder' : 'Search files and folders';
    input.setAttribute('aria-label', input.placeholder);
    input.value = query;
    renderItems();
    if (!panel.open) panel.showModal();
    if (folder) (back.hidden ? done : back).focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
    list.scrollTop = scroll;

    if (motion.matches && panel.animate) animateOpen(mode, source);
  }

  function animateOpen(mode, source) {
    if (mode === 'grid' && source?.width) {
      const box = panel.getBoundingClientRect();
      const x = source.left + source.width / 2 - box.left - box.width / 2;
      const y = source.top + source.height / 2 - box.top - box.height / 2;
      panel.animate([
        { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 0.3 },
        { transform: 'none', opacity: 1 }
      ], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } else {
      list.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 180, easing: 'ease-out' });
    }
  }

  // Only paths and view positions go into browser history, never the cyclic file tree.
  function state() {
    return { macyViews: trail.map(({ folder, query, scroll }) => ({
      path: folder?.path ?? null, query, scroll
    })) };
  }

  function openFolder(folder, tile) {
    const source = tile?.querySelector('.tile-art').getBoundingClientRect();
    if (trail.length) {
      const current = trail.at(-1);
      current.query = input.value;
      current.scroll = list.scrollTop;
      history.replaceState(state(), '');
    }
    trail.push({ folder, query: '', scroll: 0 });
    history.pushState(state(), '');
    show(source);
  }

  function restore(state) {
    const views = state?.macyViews ?? [];
    if (!mobile.matches || !views.length || views.some(view => view.path && !folders.has(view.path))) {
      trail = [];
      if (panel.open) panel.close();
      return;
    }
    trail = views.map(view => ({ ...view, folder: folders.get(view.path) }));
    show();
  }

  function dismiss() {
    if (!trail.length) return;
    const depth = trail.length;
    trail = [];
    panel.close();
    history.go(-depth);
  }

  grid.replaceChildren(...roots.map(item => createTile(item, openFolder, true)));
  search.disabled = false;
  search.addEventListener('click', () => openFolder(null));
  input.addEventListener('input', renderItems);
  back.addEventListener('click', () => history.back());
  done.addEventListener('click', dismiss);
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    history.back();
  });
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
  });
  window.addEventListener('popstate', event => restore(event.state));
  mobile.addEventListener('change', () => {
    if (!mobile.matches) dismiss();
  });
  if (history.state?.macyViews) restore(history.state);
}

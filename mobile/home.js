import { createFileSvg, createFolderSvg } from '../js/file-icons.js';
import { setupSpotlight } from './spotlight.js';
import { createDriveLink, createVideoFrame } from '../js/video-player.js';

function openVideo(item) {
  const player = document.createElement('dialog');
  player.className = 'mobile-player';
  player.setAttribute('aria-label', item.name);
  const bar = document.createElement('header');
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Done';
  done.addEventListener('click', () => player.close());
  const title = document.createElement('strong');
  title.textContent = item.name;
  const link = createDriveLink();
  link.href = item.url;
  bar.append(done, title, link);
  player.append(bar, createVideoFrame(item));
  player.addEventListener('close', () => player.remove());
  player.addEventListener('keydown', event => event.stopPropagation());
  document.body.append(player);
  player.showModal();
}

function createTile(item, openFolder, preview = false) {
  const folder = item.iconType === 'folder';
  const tile = document.createElement(folder || item.previewUrl ? 'button' : 'a');
  tile.className = 'home-tile';
  if (folder) {
    tile.type = 'button';
    if (preview) tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', () => openFolder(item, tile));
  } else if (item.previewUrl) {
    tile.type = 'button';
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', () => openVideo(item));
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
  const spotlight = setupSpotlight({
    home, grid, panel, input, list, roots, items, mobile,
    open: () => openFolder(null),
    createResult: item => createTile(item, openFolder)
  });

  function renderItems() {
    const folder = trail.at(-1)?.folder;
    if (!folder) {
      const total = spotlight.render();
      count.textContent = `${total} ${total === 1 ? 'result' : 'results'}`;
      return;
    }
    const query = input.value.trim().toLowerCase();
    const results = folder.children.filter(item => item.name.toLowerCase().includes(query));
    list.replaceChildren(...results.map(item => createTile(item, openFolder)));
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
    title.textContent = folder?.name ?? 'Spotlight';
    done.textContent = folder ? 'Done' : 'Cancel';
    location.hidden = mode !== 'full';
    location.textContent = folder?.parent?.path.split('/').slice(1).join(' / ') ?? '';
    back.hidden = trail.length < 2;
    input.hidden = mode === 'grid';
    input.placeholder = folder ? 'Search this folder' : 'Search files, folders and socials';
    input.setAttribute('aria-label', input.placeholder);
    input.value = query;
    renderItems();
    spotlight.fitKeyboard();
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
    if (!mobile.matches) {
      document.querySelector('.mobile-player[open]')?.close();
      dismiss();
    }
  });
  if (history.state?.macyViews) restore(history.state);
}

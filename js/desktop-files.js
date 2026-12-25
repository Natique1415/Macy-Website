import { setupMenuBar } from './menu-bar.js';
import { setupWindow, setupDesktopIcon } from './windows.js';
import { createFileSvg, createFolderSvg } from './file-icons.js';
import { setupDock } from './dock.js';
import { setupSpotlight } from './spotlight.js';

function createResizeHandle(direction) {
  const handle = document.createElement('div');
  handle.className = `resize-handle resize-handle-${direction}`;
  handle.dataset.resizeHandle = direction;

  return handle;
}

function loadFilePreview(item, container) {
  if (!item.thumbnail) return;
  const preview = new Image();
  preview.alt = '';
  preview.draggable = false;
  // Keep the fallback visible until the preview is ready.
  preview.addEventListener('load', () => {
    container.replaceChildren(preview);
    if (item.extension === 'MP4') container.classList.add('video-preview');
  }, { once: true });
  preview.src = item.thumbnail;
}

function createRow(item, navigate) {
  const isFolder = item.iconType === 'folder';
  const row = document.createElement(isFolder ? 'button' : 'a');
  row.className = 'folder-file-row';
  row.setAttribute('aria-label', `Open ${item.name}`);
  row.title = item.name;

  if (isFolder) {
    row.type = 'button';
    row.addEventListener('click', () => navigate(item));
    row.append(createFolderSvg());
  } else {
    row.href = item.url;
    row.target = '_blank';
    row.rel = 'noopener';
    const icon = document.createElement('span');
    icon.className = `folder-file-icon ${item.fileTypeClass}`;
    icon.textContent = item.extension;
    loadFilePreview(item, icon);
    row.append(icon);
  }

  const name = document.createElement('span');
  name.className = 'folder-file-name';
  name.textContent = item.name;
  const label = document.createElement('span');
  label.className = 'folder-file-open';
  label.textContent = 'Open';
  row.append(name, label);
  return row;
}

function getDesktopPosition(index) {
  const rowHeight = 116;
  const colWidth = 96;
  const topStart = 64;
  const leftStart = 32;
  const rows = Math.max(1, Math.floor((window.innerHeight - 180) / rowHeight));
  const row = index % rows;
  const col = Math.floor(index / rows);

  return {
    left: leftStart + col * colWidth,
    top: topStart + row * rowHeight
  };
}

function createDesktopIcon(item, index) {
  const icon = document.createElement('div');
  const iconImg = document.createElement('div');
  const label = document.createElement('div');
  const position = getDesktopPosition(index);

  icon.className = `desktop-icon desktop-${item.iconType}-icon positioned`;
  icon.setAttribute('aria-label', `Open ${item.name}`);
  icon.style.left = `${position.left}px`;
  icon.style.top = `${position.top}px`;
  icon.style.transform = 'none';

  iconImg.className = 'desktop-icon-img';
  iconImg.appendChild(item.iconType === 'folder' ? createFolderSvg() : createFileSvg(item));
  loadFilePreview(item, iconImg);

  label.className = 'desktop-icon-label';
  if (item.external) label.classList.add('shortcut-label');
  label.textContent = item.name;

  icon.append(iconImg, label);

  return icon;
}

function createFolderWindow() {
  const overlay = document.createElement('div');
  const windowEl = document.createElement('div');
  const titlebar = document.createElement('div');
  const title = document.createElement('span');
  const locationBar = document.createElement('div');
  const body = document.createElement('div');
  const list = document.createElement('div');

  overlay.className = 'window-overlay folder-overlay';
  overlay.setAttribute('aria-hidden', 'true');

  windowEl.className = 'desktop-window folder-window';

  ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].forEach(function (direction) {
    windowEl.appendChild(createResizeHandle(direction));
  });

  titlebar.className = 'window-titlebar';
  title.className = 'window-title';
  title.setAttribute('aria-live', 'polite');
  titlebar.append(title);

  locationBar.className = 'folder-location-bar';
  const back = navigationButton('‹', 'Back', () => show(history[--position]));
  const forward = navigationButton('›', 'Forward', () => show(history[++position]));
  const breadcrumbs = document.createElement('nav');
  breadcrumbs.className = 'folder-breadcrumbs';
  breadcrumbs.setAttribute('aria-label', 'Folder path');
  locationBar.append(back, forward, breadcrumbs);

  body.className = 'window-body folder-window-body';
  list.className = 'folder-file-list';
  list.tabIndex = -1;
  body.appendChild(list);
  windowEl.append(titlebar, locationBar, body);

  const { openWindow, closeBtn } = setupWindow({ overlay, windowEl });
  const history = [];
  let position = -1;

  function navigationButton(text, label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', action);
    return button;
  }

  function show(folder) {
    title.textContent = folder.name;
    closeBtn.setAttribute('aria-label', `Close ${folder.name}`);
    back.disabled = position === 0;
    forward.disabled = position === history.length - 1;

    const trail = [];
    for (let node = folder; node; node = node.parent) trail.unshift(node);
    breadcrumbs.replaceChildren(navigationButton('Desktop', 'Return to desktop', () => closeBtn.click()));
    for (const node of trail) {
      breadcrumbs.append(' / ');
      if (node === folder) breadcrumbs.append(node.name);
      else breadcrumbs.append(navigationButton(node.name, node.name, () => navigate(node)));
    }
    breadcrumbs.scrollLeft = breadcrumbs.scrollWidth;

    list.replaceChildren(...folder.children.map(item => createRow(item, navigate)));
    if (!folder.children.length) {
      const empty = document.createElement('div');
      empty.className = 'folder-empty-state';
      empty.textContent = 'This folder is empty';
      list.append(empty);
    }
    body.scrollTop = 0;
    list.focus({ preventScroll: true });
  }

  function navigate(folder) {
    history.splice(position + 1);
    position = history.push(folder) - 1;
    show(folder);
  }

  function open(folder) {
    const wasMinimized = openWindow();
    if (wasMinimized && !folder.parent) {
      list.focus({ preventScroll: true });
      return;
    }
    history.length = 0;
    position = -1;
    navigate(folder);
  }

  return { overlay, windowEl, open };
}

export function setupDesktop({ roots, items }, mobile) {
  const desktop = document.getElementById('mainContent');
  const windows = new Map();

  desktop.addEventListener('pointerdown', event => {
    if (event.target === desktop) desktop.querySelector('.desktop-icon.selected')?.classList.remove('selected');
  });

  function openItem(item) {
    if (item.iconType === 'file') {
      window.open(item.url, '_blank', 'noopener');
      return;
    }

    let root = item;
    while (root.parent) root = root.parent;
    if (!windows.has(root)) {
      const folder = createFolderWindow();
      desktop.append(folder.overlay, folder.windowEl);
      windows.set(root, folder);
    }
    windows.get(root).open(item);
  }

  setupMenuBar(mobile);
  setupDock(mobile);
  setupSpotlight(items, openItem, mobile);
  roots.forEach((item, index) => {
    const icon = createDesktopIcon(item, index);
    desktop.append(icon);
    setupDesktopIcon(icon, () => openItem(item), item.external);
  });
}

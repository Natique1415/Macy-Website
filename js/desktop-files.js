import { setupWindow, setupDesktopIcon } from './windows.js';

function createResizeHandle(direction) {
  const handle = document.createElement('div');
  handle.className = `resize-handle resize-handle-${direction}`;
  handle.dataset.resizeHandle = direction;

  return handle;
}

function createFolderSvg() {
  const wrapper = document.createElement('div');

  wrapper.innerHTML = `
    <svg class="desktop-folder-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 58" fill="none" aria-hidden="true">
      <path d="M5 13.5C5 10.7 7.2 8.5 10 8.5H25.6L31.2 14.5H58C60.8 14.5 63 16.7 63 19.5V47.5C63 50.3 60.8 52.5 58 52.5H10C7.2 52.5 5 50.3 5 47.5V13.5Z" fill="rgba(80,166,255,0.9)" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
      <path d="M5 22H63V47.5C63 50.3 60.8 52.5 58 52.5H10C7.2 52.5 5 50.3 5 47.5V22Z" fill="rgba(35,127,245,0.95)" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
      <path d="M10 19H58" stroke="rgba(255,255,255,0.35)" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
  `;

  return wrapper.firstElementChild;
}

function getFileExtension(fileName) {
  const extension = String(fileName)
    .split('/')
    .pop()
    .split('.')
    .pop()
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 4)
    .toUpperCase();

  return extension || 'FILE';
}

function getFileTypeClass(extension) {

  if (extension === 'PDF') {
    return 'file-type-pdf';
  }

  if (['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'SVG'].includes(extension)) {
    return 'file-type-image';
  }

  return 'file-type-other';
}

function createFileSvg(file) {
  const svg = document.getElementById('fileIconTemplate').content.firstElementChild.cloneNode(true);
  svg.classList.add('desktop-file-svg', file.fileTypeClass);
  svg.querySelector('text').textContent = file.extension;
  return svg;
}

function createFileItem({ name, path, version }, parent) {
  const extension = getFileExtension(name);
  const url = path.split('/').map(encodeURIComponent).join('/') +
    (version ? `?v=${version}` : '');
  return {
    name,
    path,
    url,
    description: parent?.path.slice('desktop-files/'.length) || 'Open file',
    iconType: 'file',
    extension,
    fileTypeClass: getFileTypeClass(extension),
    action: () => window.open(url, '_blank', 'noopener')
  };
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
  const rowHeight = 104;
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

  label.className = 'desktop-icon-label';
  label.textContent = item.name;

  icon.append(iconImg, label);

  return icon;
}

function createFolderWindow() {
  const overlay = document.createElement('div');
  const windowEl = document.createElement('div');
  const titlebar = document.createElement('div');
  const close = document.createElement('button');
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
  close.className = 'window-close';
  close.innerHTML = `
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="6" fill="#ff5f57"/>
      <path d="M4 4L8 8M8 4L4 8" stroke="rgba(0,0,0,0.58)" stroke-width="1.4" stroke-linecap="round"/>
    </svg>
  `;
  close.type = 'button';
  title.className = 'window-title';
  title.setAttribute('aria-live', 'polite');
  titlebar.append(close, title);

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

  const openWindow = setupWindow({ overlay, windowEl });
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
    close.setAttribute('aria-label', `Close ${folder.name}`);
    back.disabled = position === 0;
    forward.disabled = position === history.length - 1;

    const trail = [];
    for (let node = folder; node; node = node.parent) trail.unshift(node);
    breadcrumbs.replaceChildren(navigationButton('Desktop', 'Return to desktop', () => close.click()));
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
    history.length = 0;
    position = -1;
    openWindow();
    navigate(folder);
  }

  return { overlay, windowEl, open };
}

// The desktop, folder rows and Spotlight share the same items and file URLs.
function indexEntry(entry, parent, folderWindow, results) {
  if (entry.type !== 'folder') {
    const file = createFileItem(entry, parent);
    results.push(file);
    return file;
  }

  const folder = {
    name: entry.name,
    path: entry.path,
    parent,
    description: parent?.path.slice('desktop-files/'.length) || 'Open folder',
    iconType: 'folder',
    action: () => folderWindow.open(folder)
  };
  results.push(folder);
  folder.children = entry.children.map(child => indexEntry(child, folder, folderWindow, results));
  return folder;
}

export async function loadManifest() {
  const desktop = document.getElementById('mainContent');
  const response = await fetch(desktop.dataset.manifest);
  if (!response.ok) throw new Error(`Manifest request failed (${response.status})`);
  return response.json();
}

export function renderMobileFiles(manifest) {
  const container = document.querySelector('.mobile-files');
  for (const entry of manifest) {
    if (entry.type !== 'file') continue;
    const file = createFileItem(entry);
    const link = document.createElement('a');
    link.href = file.url;
    link.target = '_blank';
    link.rel = 'noopener';

    const label = document.createElement('span');
    label.textContent = file.name;
    link.append(createFileSvg(file), label);
    container.append(link);
  }
}

export function renderDesktop(manifest) {
  const desktop = document.getElementById('mainContent');
  const results = [];
  manifest.forEach((entry, index) => {
    const folderWindow = entry.type === 'folder' ? createFolderWindow() : null;
    if (folderWindow) desktop.append(folderWindow.overlay, folderWindow.windowEl);

    const item = indexEntry(entry, null, folderWindow, results);
    const icon = createDesktopIcon(item, index);
    desktop.append(icon);
    setupDesktopIcon(icon, item.action);
  });
  return results;
}

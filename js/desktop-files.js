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

function createFileItem(file, folderName) {
  const name = file.name || file.path.split('/').pop();
  const extension = getFileExtension(name);
  const path = file.path || ['desktop-files', folderName, name].filter(Boolean).join('/');
  const url = path.split('/').map(encodeURIComponent).join('/') +
    (file.version ? `?v=${file.version}` : '');
  return {
    name,
    url,
    description: folderName || 'Open file',
    iconType: 'file',
    extension,
    fileTypeClass: getFileTypeClass(extension),
    action: () => window.open(url, '_blank', 'noopener')
  };
}

function createFileRow(file) {
  const row = document.createElement('div');
  const fileIcon = document.createElement('span');
  const name = document.createElement('span');
  const openLink = document.createElement('a');

  row.className = 'folder-file-row';
  row.tabIndex = 0;
  row.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;

    file.action();
  });
  row.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;

    e.preventDefault();
    file.action();
  });

  fileIcon.className = `folder-file-icon ${file.fileTypeClass}`;
  fileIcon.textContent = file.extension;

  name.className = 'folder-file-name';
  name.textContent = file.name;

  openLink.className = 'folder-file-open';
  openLink.href = file.url;
  openLink.target = '_blank';
  openLink.rel = 'noopener';
  openLink.textContent = 'Open';
  openLink.setAttribute('aria-label', `Open ${file.name}`);

  row.append(fileIcon, name, openLink);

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

function getDisplayPath(pathValue, fallbackName) {
  const rawPath = pathValue || `Desktop/${fallbackName}`;

  return String(rawPath).split('/').filter(Boolean).join(' / ');
}

function createFolderWindow(folderName, files, folderPath) {
  const overlay = document.createElement('div');
  const windowEl = document.createElement('div');
  const titlebar = document.createElement('div');
  const trafficLights = document.createElement('div');
  const close = document.createElement('button');
  const minimize = document.createElement('span');
  const zoom = document.createElement('span');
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
  trafficLights.className = 'traffic-lights';
  close.className = 'tl tl-red';
  close.type = 'button';
  close.setAttribute('aria-label', `Close ${folderName}`);
  minimize.className = 'tl tl-yellow';
  zoom.className = 'tl tl-green';
  title.className = 'window-title';
  title.textContent = folderName;

  trafficLights.append(close, minimize, zoom);
  titlebar.append(trafficLights, title);

  locationBar.className = 'folder-location-bar';
  locationBar.textContent = getDisplayPath(folderPath, folderName);

  body.className = 'window-body folder-window-body';
  list.className = 'folder-file-list';

  if (files.length) {
    files.forEach(function (file) {
      list.appendChild(createFileRow(file));
    });
  } else {
    const empty = document.createElement('div');
    empty.className = 'folder-empty-state';
    empty.textContent = 'No files in this folder';
    list.appendChild(empty);
  }

  body.appendChild(list);
  windowEl.append(titlebar, locationBar, body);

  return { overlay, windowEl };
}


export async function loadDesktop() {
  const desktop = document.getElementById('mainContent');
  const response = await fetch(desktop.dataset.manifest);
  if (!response.ok) throw new Error(`Manifest request failed (${response.status})`);

  const manifest = await response.json();
  const results = [];

  manifest.forEach((entry, index) => {
    let item;
    if (entry.type === 'folder') {
      const files = entry.files.map(file => createFileItem(file, entry.name));
      const folder = createFolderWindow(entry.name, files, entry.path);
      desktop.append(folder.overlay, folder.windowEl);
      item = {
        name: entry.name,
        description: 'Open folder',
        iconType: 'folder',
        action: setupWindow(folder)
      };
      results.push(item, ...files);
    } else {
      item = createFileItem(entry);
      results.push(item);
    }

    const icon = createDesktopIcon(item, index);
    desktop.append(icon);
    setupDesktopIcon(icon, item.action);
  });

  return results;
}

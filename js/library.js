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

function createFileItem({ name, path, version, thumbnail, externalUrl, previewUrl }, parent) {
  const extension = getFileExtension(name);
  const url = path.split('/').map(encodeURIComponent).join('/') +
    (version ? `?v=${version}` : '');
  return {
    name,
    path,
    url: externalUrl || url,
    external: Boolean(externalUrl),
    previewUrl,
    thumbnail,
    description: parent?.path.slice('desktop-files/'.length) || 'Open file',
    iconType: 'file',
    extension,
    fileTypeClass: getFileTypeClass(extension)
  };
}

// Keep the tree and search index on the same objects, independent of the UI.
export function createLibrary(manifest) {
  const items = [];

  function visit(entry, parent) {
    if (entry.type !== 'folder') {
      const file = createFileItem(entry, parent);
      items.push(file);
      return file;
    }

    const folder = {
      name: entry.name,
      path: entry.path,
      parent,
      description: parent?.path.slice('desktop-files/'.length) || 'Open folder',
      iconType: 'folder'
    };
    items.push(folder);
    folder.children = entry.children.map(child => visit(child, folder));
    return folder;
  }

  const roots = manifest.map(entry => visit(entry, null));
  return { roots, items };
}

export async function loadLibrary(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Manifest request failed (${response.status})`);
  return createLibrary(await response.json());
}

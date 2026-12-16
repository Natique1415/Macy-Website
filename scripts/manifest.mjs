import { basename } from 'node:path/posix';

// Keep the desktop's top-level folders and flatten their nested files for Spotlight.
export function generateManifest(files) {
  const entries = [];
  const folders = new Map();
  for (const path of [...files.keys()].sort((a, b) => a.localeCompare(b, 'en'))) {
    if (!path.startsWith('desktop-files/')) continue;

    const file = { name: basename(path), path, version: files.get(path).hash };
    const parts = path.split('/');
    if (parts.length === 2) {
      entries.push({ type: 'file', ...file });
      continue;
    }

    const name = parts[1];
    if (!folders.has(name)) {
      const folder = { type: 'folder', name, path: `desktop-files/${name}`, files: [] };
      entries.push(folder);
      folders.set(name, folder);
    }
    folders.get(name).files.push(file);
  }
  return entries;
}

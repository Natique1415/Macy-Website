import { readdirSync } from 'node:fs';
import { join } from 'node:path/posix';

// Register each document in the build as we walk the same tree shown on the desktop.
export function generateManifest(addFile, directory = 'desktop-files') {
  return readdirSync(directory, { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(entry => {
      const name = entry.name;
      const path = join(directory, name);
      if (entry.isDirectory()) {
        return { type: 'folder', name, path, children: generateManifest(addFile, path) };
      }
      if (!entry.isFile()) throw new Error(`Unsupported desktop entry: ${path}`);
      return { type: 'file', name, path, version: addFile(path) };
    });
}

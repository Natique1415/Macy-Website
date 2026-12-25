import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path/posix';

export function* pdfEntries(entries) {
  for (const entry of entries) {
    if (entry.type === 'folder') yield* pdfEntries(entry.children);
    else if (/\.pdf$/i.test(entry.name)) yield entry;
  }
}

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
      if (/\.mp4\.json$/i.test(name)) {
        const { url, thumbnail } = JSON.parse(readFileSync(path, 'utf8'));
        const target = new URL(url);
        if (target.protocol !== 'https:' || target.hostname !== 'drive.google.com') {
          throw new Error(`Expected an HTTPS Google Drive link in ${path}`);
        }
        const shortcut = { type: 'file', name: name.slice(0, -5), path: path.slice(0, -5), externalUrl: target.href };
        if (thumbnail) {
          if (typeof thumbnail !== 'string' || !/^images\/[\w.-]+\.webp$/.test(thumbnail)) {
            throw new Error(`Expected a local WebP thumbnail under images/ in ${path}`);
          }
          shortcut.thumbnail = `${thumbnail}?v=${addFile(thumbnail)}`;
        }
        return shortcut;
      }
      return { type: 'file', name, path, version: addFile(path) };
    });
}

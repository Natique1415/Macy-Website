export function dockItems() {
  return Array.from(document.querySelectorAll('#mac-dock a'), link => {
    const image = link.querySelector('img');
    const name = image.dataset.searchName || image.alt;
    return {
      name,
      description: link.protocol === 'mailto:' ? 'Contact me · Compose email' : `Open ${name} profile`,
      icon: image.src,
      url: link.href,
      alias: link.protocol === 'mailto:' ? 'Gmail' : image.alt,
      action: () => link.click()
    };
  });
}

function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Prefer exact names and prefixes over matches in a containing folder's path.
export function searchItems(items, query) {
  const term = normalize(query.trim());
  if (!term) return items;

  const words = term.split(/\s+/);
  const groups = [[], [], [], []];
  for (const item of items) {
    const name = normalize(item.name);
    const alias = normalize(item.alias ?? '');
    const text = normalize([item.name, item.alias, item.description, item.path].join(' '));
    if (!words.every(word => text.includes(word))) continue;
    if (name === term || alias === term) groups[0].push(item);
    else if (name.startsWith(term) || alias.startsWith(term)) groups[1].push(item);
    else if (name.includes(term)) groups[2].push(item);
    else groups[3].push(item);
  }
  return groups.flat();
}

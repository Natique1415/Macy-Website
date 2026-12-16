export function dockItems() {
  return Array.from(document.querySelectorAll('#mac-dock a'), link => {
    const image = link.querySelector('img');
    const name = image.dataset.searchName || image.alt;
    return {
      name,
      description: link.protocol === 'mailto:' ? 'Compose email' : `Open ${name} profile`,
      icon: image.src,
      action: () => link.click()
    };
  });
}

export function searchItems(items, query) {
  const term = query.trim().toLowerCase();
  return items.filter(item =>
    item.name.toLowerCase().includes(term) ||
    item.description.toLowerCase().includes(term) ||
    item.path?.toLowerCase().includes(term)
  );
}

import { createFileSvg } from '../js/file-icons.js';

export function setupMobile({ roots }) {
  const container = document.querySelector('.mobile-files');
  for (const file of roots) {
    if (file.iconType !== 'file') continue;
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

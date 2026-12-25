export function createFolderSvg() {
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

export function createFileSvg(file) {
  const template = file.extension === 'MP4' ? 'videoIconTemplate' : 'fileIconTemplate';
  const svg = document.getElementById(template).content.firstElementChild.cloneNode(true);
  svg.classList.add('desktop-file-svg', file.fileTypeClass);
  svg.querySelector('text').textContent = file.extension;
  return svg;
}

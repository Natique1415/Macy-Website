export function createDriveLink() {
  const link = document.createElement('a');
  link.className = 'drive-link';
  link.target = '_blank';
  link.rel = 'noopener';
  link.title = 'Open in Google Drive';
  link.setAttribute('aria-label', link.title);
  link.textContent = 'Drive ↗';
  return link;
}

export function createVideoFrame(item) {
  const frame = document.createElement('iframe');
  frame.className = 'video-frame';
  frame.title = item.name;
  frame.allow = 'fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.src = item.previewUrl;
  return frame;
}

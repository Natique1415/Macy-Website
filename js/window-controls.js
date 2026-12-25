export function createWindowControls(panel, minimize) {
  const controls = document.getElementById('windowControlsTemplate').content.firstElementChild.cloneNode(true);
  const zoom = controls.querySelector('.window-zoom');
  zoom.addEventListener('click', () => {
    const zoomed = panel.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed', String(zoomed));
    zoom.setAttribute('aria-label', zoomed ? 'Restore size' : 'Zoom');
  });
  controls.querySelector('.window-minimize').addEventListener('click', minimize);
  return controls;
}

export function setupMenuBar(mobile) {
  const bar = document.querySelector('.status-bar');
  const network = bar.querySelector('.menu-network');
  const items = bar.querySelectorAll('.menu-item');

  function updateLayout() {
    bar.classList.toggle('desktop-menu', !mobile.matches);
    for (const item of items) {
      if (mobile.matches) item.removeAttribute('tabindex');
      else item.tabIndex = 0;
    }
  }

  function updateConnection() {
    network.setAttribute('aria-label', navigator.onLine ? 'Browser online' : 'Browser offline');
  }

  updateLayout();
  updateConnection();
  mobile.addEventListener('change', updateLayout);
  window.addEventListener('online', updateConnection);
  window.addEventListener('offline', updateConnection);

  // Let keyboard users dismiss the hint without moving focus.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') bar.classList.add('hide-hint');
  });
  for (const item of items) {
    const allowHint = () => bar.classList.remove('hide-hint');
    item.addEventListener('pointerenter', allowHint);
    item.addEventListener('focus', allowHint);
  }
}

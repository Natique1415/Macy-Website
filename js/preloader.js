const visitKey = 'hasSeenBootVideo';

function hasVisited() {
  try {
    return !!localStorage.getItem(visitKey);
  } catch {
    return false;
  }
}

function setupBoot() {
  const preloader = document.getElementById('preloader');
  const content = document.getElementById('mainContent');
  const video = document.getElementById('bootVideo');
  const dock = document.getElementById('mac-dock');

  // Repaint the backdrop filter after the parent finishes fading in.
  function repaintDock() {
    dock.style.display = 'none';
    void dock.offsetHeight;
    dock.style.display = '';
  }

  function reveal() {
    preloader.style.display = 'none';
    content.classList.add('show');
    repaintDock();
  }

  if (hasVisited() || navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }

  let finished = false;
  let fallback = setTimeout(finish, 4000);

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    video.pause();
    preloader.classList.add('fade-out');
    content.addEventListener('transitionend', function afterFade(event) {
      if (event.target !== content || event.propertyName !== 'opacity') return;
      content.removeEventListener('transitionend', afterFade);
      repaintDock();
    });
    setTimeout(reveal, 800);
    try {
      localStorage.setItem(visitKey, 'true');
    } catch {
      // Storage can be disabled. The desktop still works for this visit.
    }
  }

  preloader.addEventListener('click', finish);
  video.addEventListener('ended', finish);
  video.addEventListener('error', finish);
  // Allow the 3.51s clip to finish, but don't strand visitors if playback stalls.
  video.addEventListener('playing', () => {
    clearTimeout(fallback);
    fallback = setTimeout(finish, 6000);
  }, { once: true });
  video.play().catch(finish);
}

setupBoot();

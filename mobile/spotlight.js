import { dockItems, searchItems } from '../js/search.js';

function socialLink(item) {
  const link = document.createElement('a');
  link.href = item.url;
  if (!item.url.startsWith('mailto:')) {
    link.target = '_blank';
    link.rel = 'noopener';
  } else {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      event.preventDefault();
      link.closest('dialog').querySelector('.panel-done').click();
      item.action();
    });
  }
  link.className = 'home-tile social-result';
  const icon = document.createElement('img');
  icon.src = item.icon;
  icon.alt = '';
  const label = document.createElement('span');
  label.className = 'tile-label';
  label.textContent = item.alias === 'X' ? 'X (Twitter)' : item.name;
  link.append(icon, label);
  return link;
}

function setupSwipe(home, grid, panel, open) {
  let start;
  home.addEventListener('touchstart', event => {
    start = null;
    if (panel.open || event.touches.length !== 1 || grid.scrollTop > 0) return;
    const touch = event.touches[0];
    if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return;
    start = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  home.addEventListener('touchmove', event => {
    if (!start) return;
    const { clientX, clientY } = event.touches[0];
    const down = clientY - start.y;
    if (down < -8 || Math.abs(clientX - start.x) > Math.max(16, down * 0.65)) {
      start = null;
    } else if (down > 8 && event.cancelable) {
      event.preventDefault();
    }
  }, { passive: false });

  home.addEventListener('touchend', event => {
    if (!start) return;
    const { clientX, clientY } = event.changedTouches[0];
    const distance = clientY - start.y;
    const vertical = Math.abs(clientX - start.x) < distance * 0.65;
    start = null;
    if (!panel.open && distance >= 64 && vertical) {
      if (event.cancelable) event.preventDefault();
      open();
    }
  }, { passive: false });
  home.addEventListener('touchcancel', () => { start = null; });
}

export function setupSpotlight({ home, grid, panel, input, list, roots, items, mobile, open, createResult }) {
  const search = home.querySelector('.home-search');
  const socials = dockItems();
  const index = [...socials, ...items];
  const viewport = window.visualViewport;
  const active = () => panel.open && panel.dataset.mode === 'search';

  function addGroup(label, entries, shortcuts = false) {
    if (!entries.length) return;
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = label;
    section.append(heading);
    if (shortcuts) section.className = 'spotlight-shortcuts';

    for (const item of entries) {
      const tile = item.icon ? socialLink(item) : createResult(item);
      if (!shortcuts) {
        const detail = document.createElement('small');
        detail.textContent = item.description;
        tile.querySelector('.tile-label').append(detail);
      }
      section.append(tile);
    }
    list.append(section);
  }

  function render() {
    list.replaceChildren();
    list.scrollTop = 0;
    const query = input.value.trim();
    if (!query) {
      addGroup('Quick links', socials, true);
      addGroup('Home screen', roots);
      return socials.length + roots.length;
    }

    const matches = searchItems(index, query);
    addGroup('Results', matches);
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.textContent = `No matches for “${query}”`;
      list.append(empty);
    }
    return matches.length;
  }

  // The on-screen keyboard can shrink the visual viewport without changing 100dvh.
  function fitKeyboard() {
    if (viewport && panel.dataset.mode === 'search') {
      panel.style.maxHeight = `calc(${viewport.height}px - max(16px, env(safe-area-inset-top)) - 16px)`;
      panel.style.top = `calc(${viewport.offsetTop}px + max(16px, env(safe-area-inset-top)))`;
    } else {
      panel.style.removeProperty('max-height');
      panel.style.removeProperty('top');
    }
  }

  function updateViewport() {
    if (active()) fitKeyboard();
  }
  viewport?.addEventListener('resize', updateViewport);
  viewport?.addEventListener('scroll', updateViewport);

  search.disabled = false;
  search.addEventListener('click', open);
  setupSwipe(home, grid, panel, open);
  document.addEventListener('keydown', event => {
    if (!mobile.matches || event.isComposing) return;
    if (!panel.open && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
      return;
    }
    if (!active()) return;
    if (event.key === 'Enter' && event.target === input && input.value.trim()) {
      event.preventDefault();
      list.querySelector('.home-tile')?.click();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const results = [...list.querySelectorAll('.home-tile')];
    const current = results.indexOf(event.target);
    if (!results.length || (current < 0 && event.target !== input)) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? current + 1
      : current === -1 ? results.length - 1 : current - 1;
    (results[next] ?? input).focus();
  });
  return { render, fitKeyboard };
}

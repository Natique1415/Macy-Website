export function setupSpotlight() {
  const trigger = document.getElementById('spotlightTrigger');
  const overlay = document.getElementById('spotlightOverlay');
  const input = document.getElementById('spotlightInput');
  const resultsEl = document.getElementById('spotlightResults');

  const items = Array.from(document.querySelectorAll('#mac-dock a'), link => {
    const image = link.querySelector('img');
    const name = image.dataset.searchName || image.alt;
    return {
      name,
      description: link.protocol === 'mailto:' ? 'Compose email' : `Open ${name} profile`,
      icon: image.src,
      action: () => link.click()
    };
  });

  let filteredItems = items;
  let activeIndex = 0;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[char];
    });
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightMatch(text, query) {
    if (!query.trim()) {
      return escapeHtml(text);
    }

    const pattern = new RegExp(`(${escapeRegExp(query.trim())})`, 'ig');

    return text.split(pattern).map((part, index) => {
      const safe = escapeHtml(part);
      return index % 2 ? `<span class="spotlight-highlight">${safe}</span>` : safe;
    }).join('');
  }

  function selectResult(index) {
    const previous = resultsEl.children[activeIndex];
    previous?.classList.remove('active');
    previous?.setAttribute('aria-selected', 'false');

    activeIndex = index;
    const current = resultsEl.children[index];
    current.classList.add('active');
    current.setAttribute('aria-selected', 'true');
    return current;
  }

  function getIconMarkup(item) {
    if (item.icon) {
      return `<img src="${escapeHtml(item.icon)}" alt="" />`;
    }

    if (item.iconType === 'folder') {
      return `
        <span class="spotlight-folder-icon" aria-hidden="true">
          <svg viewBox="0 0 32 26" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 7.5C2 5.8 3.35 4.45 5.05 4.45H12.4L15.15 7.25H26.95C28.65 7.25 30 8.6 30 10.3V20.95C30 22.65 28.65 24 26.95 24H5.05C3.35 24 2 22.65 2 20.95V7.5Z" fill="#5CA8FF"/>
            <path d="M2 10.4H30V20.95C30 22.65 28.65 24 26.95 24H5.05C3.35 24 2 22.65 2 20.95V10.4Z" fill="#2F86F6"/>
            <path d="M4.4 9.15H27.6" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
          </svg>
        </span>
      `;
    }

    return `<span class="spotlight-file-icon ${item.fileTypeClass}" aria-hidden="true">${item.extension}</span>`;
  }

  function renderResults() {
    const query = input.value;

    resultsEl.innerHTML = filteredItems.map(function (item, index) {
      const activeClass = index === activeIndex ? ' active' : '';

      return `
        <button class="spotlight-result${activeClass}" type="button" data-index="${index}" role="option" aria-selected="${index === activeIndex}">
          <span class="spotlight-result-icon">${getIconMarkup(item)}</span>
          <span class="spotlight-result-text">
            <span class="spotlight-result-name">${highlightMatch(item.name, query)}</span>
            <span class="spotlight-result-description">${highlightMatch(item.description, query)}</span>
          </span>
        </button>
      `;
    }).join('');
    if (overlay.classList.contains('visible')) {
      resultsEl.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }

  function filterResults() {
    const query = input.value.trim().toLowerCase();

    filteredItems = items.filter(function (item) {
      return item.name.toLowerCase().includes(query)
        || item.description.toLowerCase().includes(query)
        || item.path?.toLowerCase().includes(query);
    });

    activeIndex = filteredItems.length
      ? Math.max(0, Math.min(activeIndex, filteredItems.length - 1))
      : -1;
    renderResults();
  }

  function openSpotlight() {
    overlay.classList.add('visible');
    overlay.setAttribute('aria-hidden', 'false');
    input.value = '';
    filteredItems = items;
    activeIndex = 0;
    renderResults();

    requestAnimationFrame(function () {
      input.focus();
    });
  }

  function closeSpotlight() {
    overlay.classList.remove('visible');
    overlay.setAttribute('aria-hidden', 'true');
  }

  function openResult(item) {
    if (!item) return;

    item.action();
    closeSpotlight();
  }

  trigger.addEventListener('click', openSpotlight);
  input.addEventListener('input', () => {
    activeIndex = 0;
    filterResults();
  });

  resultsEl.addEventListener('mousemove', function (e) {
    const result = e.target.closest('.spotlight-result');
    if (!result) return;

    const index = Number(result.dataset.index);
    if (index === activeIndex) return;
    selectResult(index);
  });

  resultsEl.addEventListener('click', function (e) {
    const result = e.target.closest('.spotlight-result');
    if (!result) return;

    openResult(filteredItems[Number(result.dataset.index)]);
  });

  overlay.addEventListener('mousedown', function (e) {
    if (e.target === overlay) {
      closeSpotlight();
    }
  });

  document.addEventListener('keydown', function (e) {
    const isShortcut = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    const isOpen = overlay.classList.contains('visible');

    if (isShortcut) {
      e.preventDefault();
      openSpotlight();
      return;
    }

    if (!isOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeSpotlight();
      return;
    }

    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && filteredItems.length) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const count = filteredItems.length;
      const next = (activeIndex + step + count) % count;
      selectResult(next).scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      openResult(filteredItems[activeIndex]);
    }
  });

  return function addItems(entries) {
    items.push(...entries);
    filterResults();
  };
}

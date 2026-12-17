import { setupDockLens } from './dock-lens.js';

const magnification = 0.65;
const radius = 2.6; // Icon widths on either side of the pointer.
const frequency = 30;

export function setupDock(mobile) {
  const dock = document.getElementById('mac-dock');
  const glass = dock.querySelector('.dock-glass');
  setupDockLens(glass);
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const icons = Array.from(dock.querySelectorAll('.icon-item'), element => {
    const label = document.createElement('span');
    label.className = 'dock-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = element.querySelector('img').alt;
    element.append(label);

    // Animate the artwork independently so the link's hit area stays put.
    const tile = element.querySelector('.dock-tile');
    let bounce;
    element.querySelector('a').addEventListener('click', event => {
      if (mobile.matches || !motion.matches || event.pointerType === 'touch') return;
      bounce?.cancel();
      bounce = tile.animate([
        { transform: 'scale(0.94)', easing: 'ease-out' },
        { transform: 'translateY(-4px)', offset: 0.34, easing: 'ease-in' },
        { transform: 'scale(1.02, 0.97)', offset: 0.68, easing: 'ease-out' },
        { transform: 'none' }
      ], 320);
    });
    return { element, label, cancelBounce: () => bounce?.cancel(), growth: 0, velocity: 0, target: 0 };
  });
  let iconWidth = 0;
  let dockWidth = 0;
  let pointerX = null;
  let targetsChanged = false;
  let frame = 0;
  let lastTime = 0;

  function animate(time) {
    if (targetsChanged) updateTargets();
    const dt = Math.max(0, (time - lastTime) / 1000);
    lastTime = time;
    const decay = Math.exp(-frequency * dt);
    let moving = false;
    let total = 0;

    // Exact critically damped spring step, independent of display refresh rate.
    for (const icon of icons) {
      const error = icon.growth - icon.target;
      const slope = icon.velocity + frequency * error;
      icon.growth = icon.target + (error + slope * dt) * decay;
      icon.velocity = (icon.velocity - frequency * slope * dt) * decay;
      if (Math.abs(icon.growth - icon.target) < 0.001 && Math.abs(icon.velocity) < 0.02) {
        icon.growth = icon.target;
        icon.velocity = 0;
      } else {
        moving = true;
      }
      total += icon.growth;
    }

    // Follow the outside edges without changing the dock's pointer coordinates.
    const extraLeft = iconWidth * (total + icons[0].growth) / 4;
    const extraRight = iconWidth * (total + icons.at(-1).growth) / 4;
    const shiftX = (extraRight - extraLeft) / 2;
    glass.style.transform = total
      ? `translateX(${shiftX}px) scaleX(${1 + (extraLeft + extraRight) / dockWidth})`
      : '';

    let left = 0;
    for (const { element, label, growth } of icons) {
      const right = total - left - growth;
      const shift = (left - right) * 25;
      element.style.transform = total
        ? `translateX(${shift}%) scale(${1 + growth})`
        : '';
      // Keep the text at its original size while its parent magnifies.
      label.style.transform = growth ? `scale(${1 / (1 + growth)}) translateY(-14px)` : '';
      left += growth;
    }
    frame = moving ? requestAnimationFrame(animate) : 0;
  }

  // Read resting positions once per layout, before any frame writes.
  function updateTargets() {
    targetsChanged = false;
    if (pointerX !== null && !dockWidth) {
      const rect = dock.getBoundingClientRect();
      dockWidth = rect.width;
      iconWidth = icons[0].element.offsetWidth;
      for (const icon of icons) {
        icon.center = rect.left + icon.element.offsetLeft + iconWidth / 2;
      }
    }
    for (const icon of icons) {
      const t = pointerX === null || !iconWidth ? 1
        : Math.min(1, Math.abs(pointerX - icon.center) / (radius * iconWidth));
      icon.target = magnification * (1 + Math.cos(Math.PI * t)) / 2;
    }
  }

  function aim(clientX = null) {
    if (clientX === pointerX) return;
    pointerX = clientX;
    targetsChanged = true;
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointerX = null;
    targetsChanged = false;
    dockWidth = 0;
    glass.style.transform = '';
    for (const icon of icons) {
      icon.cancelBounce();
      icon.growth = icon.velocity = icon.target = 0;
      icon.element.style.transform = '';
      icon.label.style.transform = '';
    }
  }

  dock.addEventListener('pointermove', event => {
    if (!mobile.matches && motion.matches && event.pointerType !== 'touch') aim(event.clientX);
  });
  dock.addEventListener('pointerleave', () => {
    if (!mobile.matches && motion.matches) aim();
  });
  mobile.addEventListener('change', reset);
  motion.addEventListener('change', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('blur', () => aim());
}

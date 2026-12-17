const magnification = 0.65;
const radius = 2.6; // Icon widths on either side of the pointer.
const frequency = 30;

export function setupDock(mobile) {
  const dock = document.getElementById('mac-dock');
  const glass = dock.querySelector('.dock-glass');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const icons = Array.from(dock.querySelectorAll('.icon-item'), element => {
    const label = document.createElement('span');
    label.className = 'dock-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = element.querySelector('img').alt;
    element.append(label);
    return { element, label, growth: 0, velocity: 0, target: 0 };
  });
  let iconWidth = 0;
  let frame = 0;
  let lastTime = 0;

  function animate(time) {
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
    const extension = icon => -iconWidth * (total + icon.growth) / 4;
    glass.style.left = extension(icons[0]) + 'px';
    glass.style.right = extension(icons.at(-1)) + 'px';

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

  function aim(clientX = null) {
    // Use untransformed positions so moving icons never feed back into the curve.
    iconWidth = icons[0].element.offsetWidth;
    const x = clientX === null ? null : clientX - dock.getBoundingClientRect().left - dock.clientLeft;
    for (const icon of icons) {
      const { offsetLeft, offsetWidth } = icon.element;
      const distance = Math.abs(x - offsetLeft - offsetWidth / 2);
      const t = x === null || !offsetWidth ? 1 : Math.min(1, distance / (radius * offsetWidth));
      icon.target = magnification * (1 + Math.cos(Math.PI * t)) / 2;
    }
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    glass.style.left = glass.style.right = '';
    for (const icon of icons) {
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
  window.addEventListener('blur', reset);
}

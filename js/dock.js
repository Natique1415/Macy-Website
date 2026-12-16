export function setupDock() {
  const dock = document.getElementById('mac-dock');
  const items = Array.from(dock.querySelectorAll('.icon-item'));

  const maxScale = 1.5;  // Main hover scale
  const minScale = 1;    // Base scale

  function calculateScale(distance, maxDistance) {
    if (distance > maxDistance) return minScale;
    const scale = maxScale - (distance / maxDistance) * (maxScale - minScale);
    return Math.max(minScale, Math.min(maxScale, scale));
  }

  dock.addEventListener('mousemove', function (e) {
    const dockRect = dock.getBoundingClientRect();
    const mouseX = e.clientX - dockRect.left;
    const maxDistance = 100; // Maximum distance for scale effect

    items.forEach((item) => {
      const itemRect = item.getBoundingClientRect();
      const itemCenter = itemRect.left - dockRect.left + itemRect.width / 2;
      const distance = Math.abs(mouseX - itemCenter);

      const scale = calculateScale(distance, maxDistance);
      item.style.transform = `scale(${scale})`;
    });
  });

  dock.addEventListener('mouseleave', function () {
    items.forEach(item => {
      item.style.transform = `scale(${minScale})`;
    });
  });
}

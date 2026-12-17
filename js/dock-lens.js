// Encode the inward normal of the rounded rim in red and green. Mid-gray
// leaves the center untouched. The SVG stretches this map with the glass.
function createLensMap(width, height, radius) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const pixels = context.createImageData(width, height);
  const rim = Math.min(13, radius);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) - width / 2 + radius);
      const ny = Math.sign(dy) * Math.max(0, Math.abs(dy) - height / 2 + radius);
      const length = Math.hypot(nx, ny);
      const depth = Math.max(0, radius - length);
      const strength = depth < rim ? 127 * (1 - depth / rim) ** 2 / length : 0;
      const i = (y * width + x) * 4;
      pixels.data[i] = 128 - nx * strength;
      pixels.data[i + 1] = 128 - ny * strength;
      pixels.data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export function setupDockLens(glass) {
  if (!window.SVGFEDisplacementMapElement || !CSS.supports('backdrop-filter', 'url(#dock-lens)')) return;
  const image = document.querySelector('#dock-lens feImage');
  const radius = parseFloat(getComputedStyle(glass).borderTopLeftRadius);
  const width = glass.offsetWidth;
  const height = glass.offsetHeight;
  if (!width || !height) return;
  const map = createLensMap(width, height, radius);
  if (!map) return;
  // Chromium needs an explicit primitive region to align the map with the backdrop.
  image.setAttribute('width', width);
  image.setAttribute('height', height);
  image.setAttribute('href', map);
  glass.classList.add('dock-refractive');
}

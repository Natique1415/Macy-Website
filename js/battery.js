function setBatteryLevel(level) {
  // Clamp level to [0,1]
  level = Math.max(0, Math.min(1, level));
  const minWidth = 2; // minimum width for visibility
  const maxWidth = 21; // full battery width from SVG
  const fillWidth = minWidth + (maxWidth - minWidth) * level;
  const fillRect = document.getElementById('battery-fill');
  if (fillRect) {
    fillRect.setAttribute('width', fillWidth);
    fillRect.setAttribute('fill', level < 0.2 ? '#ff4444' : 'white');
  }
}

export async function setupBattery() {
  if (!navigator.getBattery) return setBatteryLevel(0.75);

  try {
    const battery = await navigator.getBattery();
    const update = () => setBatteryLevel(battery.level);
    update();
    battery.addEventListener('levelchange', update);
  } catch {
    setBatteryLevel(0.75);
  }
}

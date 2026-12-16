import { setupClock } from './time.js';
import { setupBattery } from './battery.js';
import { setupDock } from './dock.js';
import { setupSpotlight } from './spotlight.js';
import { loadManifest, renderDesktop, renderMobileFiles } from './desktop-files.js';

setupClock();
setupBattery();

// Share one manifest request across layouts, including when the viewport changes.
const manifest = loadManifest().catch(error => {
  console.error('Could not load desktop files', error);
  return [];
});
const mobile = window.matchMedia('(max-width: 768px)');

function setupLayout() {
  if (mobile.matches) {
    manifest.then(renderMobileFiles);
    return;
  }

  setupDock();
  const addItems = setupSpotlight();
  manifest.then(renderDesktop).then(addItems);
}

// CSS toggles visibility after both layouts have been initialized.
mobile.addEventListener('change', setupLayout, { once: true });
setupLayout();

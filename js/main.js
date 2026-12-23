import { setupClock } from './time.js';
import { setupBattery } from './battery.js';
import { createLibrary, loadLibrary } from './library.js';
import { setupMail } from './mail.js';

setupClock();
setupBattery();

const mobile = window.matchMedia(document.getElementById('mobileStyles').media);
setupMail(mobile);
const library = loadLibrary(document.getElementById('mainContent').dataset.manifest)
  .catch(error => {
    console.error('Could not load desktop files', error);
    return createLibrary([]);
  });

// Start the layout download alongside the manifest. Each UI mounts at most once.
async function setupLayout() {
  if (mobile.matches) {
    const { setupMobile } = await import('../mobile/home.js');
    setupMobile(await library, mobile);
  } else {
    const { setupDesktop } = await import('./desktop-files.js');
    setupDesktop(await library, mobile);
  }
}

mobile.addEventListener('change', setupLayout, { once: true });
setupLayout();

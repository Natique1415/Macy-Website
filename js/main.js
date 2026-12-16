import { setupBoot } from './preloader.js';
import { setupClock } from './time.js';
import { setupBattery } from './battery.js';
import { setupDock } from './dock.js';
import { setupSpotlight } from './spotlight.js';
import { loadDesktop } from './desktop-files.js';

setupBoot();
setupClock();
setupBattery();

const fileIcon = document.getElementById('fileIconTemplate');
document.querySelector('.mobile-resume-icon').prepend(fileIcon.content.cloneNode(true));

// Initialize desktop features once, including when a narrow viewport grows.
const mobile = window.matchMedia('(max-width: 768px)');
function setupDesktop() {
  if (mobile.matches) return;
  mobile.removeEventListener('change', setupDesktop);
  setupDock();
  const addItems = setupSpotlight();
  loadDesktop().then(addItems).catch(error => console.error('Could not load desktop files', error));
}

mobile.addEventListener('change', setupDesktop);
setupDesktop();

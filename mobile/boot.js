// Draw Natique's initial, then light the small star beside it.
export async function playMobileIntro(container) {
  const mark = document.createElement('div');
  mark.className = 'boot-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = `
    <svg viewBox="0 0 120 120" fill="none">
      <path class="initial" d="M37 87V33L83 87V33" pathLength="1"
        stroke="white" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
      <path class="spark" fill="#9cc7ff"
        d="M101 10C102 20 103 21 113 22C103 23 102 24 101 34C100 24 99 23 89 22C99 21 100 20 101 10Z"/>
    </svg>`;
  container.prepend(mark);

  mark.querySelector('.initial').animate(
    [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }],
    { duration: 680, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'both' }
  );
  mark.querySelector('.spark').animate([
    { opacity: 0, transform: 'scale(0) rotate(-45deg)' },
    { opacity: 1, transform: 'scale(1.2) rotate(5deg)', offset: 0.7 },
    { opacity: 1, transform: 'scale(1) rotate(0)' }
  ], { delay: 490, duration: 330, fill: 'both' });

  await mark.animate([
    { opacity: 0, transform: 'scale(.86)' },
    { opacity: 1, transform: 'scale(1)', offset: 0.32 },
    { opacity: 1, transform: 'scale(1.04)' }
  ], { duration: 1000, easing: 'ease-out', fill: 'both' }).finished;
}

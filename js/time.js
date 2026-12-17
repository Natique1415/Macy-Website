function getPeriod(hour) {
  return hour < 12
    ? 'Morning'
    : hour < 17
      ? 'Afternoon'
      : 'Evening';
}

function getFormattedTime(now) {
  const hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;

  return `${hour12}:${minutes} ${period}`;
}

export function setupClock() {
  const greetings = document.querySelectorAll('.greeting-text');
  const icon = document.querySelector('.greeting-icon use');
  const clock = document.getElementById('menuClock');
  let currentPeriod;

  function update() {
    const now = new Date();
    const period = getPeriod(now.getHours());
    if (period !== currentPeriod) {
      currentPeriod = period;
      icon.setAttribute('href', `#greeting-${period}`);
      for (const greeting of greetings) greeting.textContent = `Good ${period}`;
    }
    clock.textContent = getFormattedTime(now);
    clock.setAttribute('aria-label', now.toLocaleDateString('en-US', { dateStyle: 'full' }));
    setTimeout(update, 60000 - (now.getTime() % 60000));
  }

  update();
}

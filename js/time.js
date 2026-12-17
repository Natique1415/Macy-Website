function getGreeting(hour) {
  return hour < 12
    ? 'Good Morning'
    : hour < 17
      ? 'Good Afternoon'
      : 'Good Evening';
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
  const clock = document.getElementById('menuClock');

  function update() {
    const now = new Date();
    const text = getGreeting(now.getHours());
    for (const greeting of greetings) greeting.textContent = text;
    clock.textContent = getFormattedTime(now);
    clock.setAttribute('aria-label', now.toLocaleDateString('en-US', { dateStyle: 'full' }));
    setTimeout(update, 60000 - (now.getTime() % 60000));
  }

  update();
}

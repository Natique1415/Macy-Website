import { submitMessage } from './mail-delivery.js';

// Unlock audio during the click, then play the rising tone only after acceptance.
function prepareSound() {
  try {
    const context = new AudioContext();
    context.resume().catch(() => {});
    return context;
  } catch {
    return null;
  }
}

function playSound(context) {
  if (!context) return;
  const tone = context.createOscillator();
  const volume = context.createGain();
  const now = context.currentTime;
  tone.frequency.setValueAtTime(390, now);
  tone.frequency.exponentialRampToValueAtTime(1140, now + 0.29);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.07, now + 0.09);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  tone.connect(volume).connect(context.destination);
  tone.start(now);
  tone.stop(now + 0.4);
  setTimeout(() => context.close(), 600);
}

function setupPosition(dialog, mobile) {
  const bar = dialog.querySelector('header');
  const zoom = document.getElementById('mailZoom');
  const viewport = window.visualViewport;

  function center() {
    dialog.style.removeProperty('margin');
    dialog.style.removeProperty('left');
    dialog.style.removeProperty('top');
  }

  function fit() {
    if (!dialog.open) return;
    center();
    dialog.classList.toggle('compact', mobile.matches);
    if (mobile.matches) {
      const height = viewport?.height ?? window.innerHeight;
      dialog.style.maxHeight = `${height - 12}px`;
      dialog.style.margin = `${(viewport?.offsetTop ?? 0) + 12}px auto 0`;
    } else {
      dialog.style.removeProperty('max-height');
    }
  }

  zoom.addEventListener('click', () => {
    center();
    zoom.setAttribute('aria-pressed', String(dialog.classList.toggle('zoomed')));
  });
  let drag;
  bar.addEventListener('pointerdown', event => {
    if (mobile.matches || event.button !== 0 || event.target.closest('button') ||
        dialog.classList.contains('zoomed')) return;
    const rect = dialog.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener('pointermove', event => {
    if (!drag) return;
    dialog.style.margin = '0';
    dialog.style.left = Math.max(0, Math.min(event.clientX - drag.x, innerWidth - dialog.offsetWidth)) + 'px';
    dialog.style.top = Math.max(0, Math.min(event.clientY - drag.y, innerHeight - bar.offsetHeight)) + 'px';
  });
  bar.addEventListener('lostpointercapture', () => { drag = null; });
  window.addEventListener('resize', fit);
  mobile.addEventListener('change', fit);
  viewport?.addEventListener('resize', fit);
  viewport?.addEventListener('scroll', () => { if (mobile.matches) fit(); });
  return fit;
}

export function setupMail(mobile) {
  const link = document.getElementById('contactMail');
  const recipient = link.pathname;
  const dialog = document.getElementById('composer');
  const fit = setupPosition(dialog, mobile);
  const form = dialog.querySelector('form');
  const address = dialog.querySelector('.mail-address');
  const discard = document.querySelector('.mail-discard');
  const send = document.getElementById('mailSend');
  const status = document.getElementById('mailStatus');
  const count = document.getElementById('mailCount');
  const error = document.getElementById('mailError');
  const { email, message } = form.elements;
  const fields = [...form.querySelectorAll('[required]')];
  const hint = 'Your message will be sent via Formspree.';
  const notice = document.querySelector('.mail-notice');
  const minimize = document.getElementById('mailMinimize');
  const closeButton = document.getElementById('mailClose');
  const copy = document.getElementById('mailCopy');
  let sending = false;
  let timer;
  address.textContent = recipient;
  notice.querySelector('button').addEventListener('click', () => { notice.hidden = true; });

  function notify() {
    notice.querySelector('strong').textContent = 'Message sent';
    notice.querySelector('p').textContent = 'Thanks for reaching out!';
    notice.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { notice.hidden = true; }, 5500);
  }

  function update() {
    const invalid = email.value && (!email.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value));
    error.textContent = invalid ? 'Enter a valid email, like name@example.com.' : '';
    email.setAttribute('aria-invalid', String(!!invalid));
    count.textContent = `${message.value.length} / ${message.maxLength}`;
    send.disabled = sending || !!invalid || fields.some(field => !field.value.trim() || !field.validity.valid);
  }

  function setSending(active) {
    sending = active;
    form.setAttribute('aria-busy', String(active));
    for (const field of fields) field.readOnly = active;
    closeButton.disabled = minimize.disabled = copy.disabled = active;
    update();
  }

  link.addEventListener('click', event => {
    event.preventDefault();
    notice.hidden = true;
    link.classList.remove('has-draft');
    status.textContent = hint;
    update();
    dialog.showModal();
    fit();
    if (!mobile.matches) (fields.find(field => !field.value) ?? message).focus();
  });
  form.addEventListener('input', () => {
    status.textContent = hint;
    update();
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(recipient);
      status.textContent = 'Email address copied.';
    } catch {
      window.getSelection().selectAllChildren(address);
      status.textContent = 'Select and copy the address above.';
    }
  });

  function close() {
    if (sending) return;
    if (fields.some(field => field.value)) {
      discard.returnValue = '';
      discard.showModal();
    } else {
      dialog.close();
    }
  }

  minimize.addEventListener('click', () => {
    link.classList.toggle('has-draft', fields.some(field => field.value));
    dialog.close();
  });
  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  discard.addEventListener('close', () => {
    if (discard.returnValue !== 'discard') return;
    form.reset();
    dialog.close();
  });
  // Keep Spotlight shortcuts from opening another window above the draft.
  for (const panel of [dialog, discard]) {
    panel.addEventListener('keydown', event => event.stopPropagation());
  }

  send.addEventListener('animationend', () => send.classList.remove('flying'));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    update();
    if (send.disabled) return;
    const data = new FormData(form);
    const sound = prepareSound();
    setSending(true);
    status.textContent = 'Sending…';
    send.classList.add('flying');
    const problem = await submitMessage(form.dataset.endpoint, data);
    setSending(false);
    if (problem) {
      sound?.close();
      status.textContent = problem;
      return;
    }
    form.reset();
    dialog.close();
    notify();
    playSound(sound);
  });
}

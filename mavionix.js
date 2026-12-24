'use strict';

// Keep mobile navigation usable with mouse, keyboard and touch.
const toggle = document.querySelector('#toggle');
const menu = document.querySelector('#menu');
const header = document.querySelector('.masthead');
const setMenu = open => {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
};
toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  if (open) menu.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus({ preventScroll: true });
  }
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
window.matchMedia('(max-width: 810px)').addEventListener('change', () => setMenu(false));

const sections = [...document.querySelectorAll('main > section')];
const navLinks = [...menu.querySelectorAll('a')];
let previousSection;
let frameRequested = false;
function updateSection() {
  const threshold = Math.min(window.innerHeight * .34, 310);
  let current = 'home';
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= threshold) current = section.id;
  }
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = 'contact';
  if (current !== previousSection) {
    navLinks.forEach(link => {
      if (link.hash === '#' + current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    previousSection = current;
  }
  frameRequested = false;
}
function scheduleUpdate() {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(updateSection);
}
window.addEventListener('scroll', scheduleUpdate, { passive:true });
window.addEventListener('resize', scheduleUpdate);
updateSection();

// Let the light follow the pointer without running a rendering loop.
const hero = document.querySelector('.hero');
const light = document.querySelector('.hero-light');
const allowMotion = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 961px) and (prefers-reduced-motion: no-preference)');
function moveLight(event) {
  const x = (event.clientX / window.innerWidth - 0.5) * 18;
  const y = (event.clientY / window.innerHeight - 0.5) * 12;
  light.style.transform = 'translate(' + x + 'px,' + y + 'px)';
}
function resetLight() { light.style.transform = ''; }
function setMotion() {
  hero.removeEventListener('pointermove', moveLight);
  resetLight();
  if (allowMotion.matches) hero.addEventListener('pointermove', moveLight, {passive:true});
}
hero.addEventListener('pointerleave', resetLight);
allowMotion.addEventListener('change', setMotion);
setMotion();

// Keep the studio clock in Indian Standard Time even for visitors overseas.
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});
const clock = document.querySelector('#clock');
function updateClock() {
  const time = localTime.format(new Date());
  clock.textContent = time;
  clock.dateTime = time;
}
updateClock();
clock.parentElement.hidden = false;
setInterval(updateClock, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateClock();
});
document.querySelector('#year').textContent = new Date().getFullYear();

// Project detail links support bookmarks, Back and Forward. Opening a dialog
// should leave the visitor's scroll position on the main page untouched.
const dialogs = [...document.querySelectorAll('dialog')];
const form = document.querySelector('#contactForm');
const serviceInput = form.elements.service;
let opener = null;
let prefill = '';
function showProject(dialog) {
  if (dialog.open) return;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function syncLocation() {
  const target = document.getElementById(location.hash.slice(1));
  for (const dialog of dialogs) {
    if (target === dialog) showProject(dialog);
    else if (dialog.open) dialog.close();
  }
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    const services = document.querySelector('#services');
    const headerHeight = header.offsetHeight;
    const targetBottom = target.getBoundingClientRect().bottom - services.getBoundingClientRect().top;
    // Keep the section title in view whenever the whole answer fits below it.
    const wholeSection = innerWidth > 810 && targetBottom + headerHeight + 24 < innerHeight;
    (wholeSection ? services : target).scrollIntoView({ block: 'start' });
  }
}
function dismiss(dialog) {
  dialog.close();
  if (history.state?.project === dialog.id) {
    history.back();
  } else {
    history.replaceState(null, '', '#work');
    document.querySelector('#work').scrollIntoView();
  }
  const focusTarget = opener?.offsetWidth ? opener : document.querySelector('.project-link[href="#' + dialog.id + '"]');
  focusTarget?.focus({ preventScroll:true });
  opener = null;
}
dialogs.forEach(dialog => {
  dialog.querySelector('.dismiss').addEventListener('click', () => dismiss(dialog));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss(dialog);
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss(dialog);
  });
});
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const target = document.getElementById(link.hash.slice(1));
    if (target instanceof HTMLDialogElement) {
      event.preventDefault();
      opener = link;
      history.pushState({ project: target.id }, '', link.hash);
      showProject(target);
    } else if (target instanceof HTMLDetailsElement) {
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      syncLocation();
      target.querySelector('summary').focus({ preventScroll:true });
    } else if (target?.id === 'contact') {
      const modal = link.closest('dialog');
      if (modal) {
        modal.close();
        history.replaceState(null, '', '#contact');
        opener = null;
        target.focus({ preventScroll:true });
        target.scrollIntoView();
        event.preventDefault();
      }
      if (link.dataset.service) {
        prefill = link.dataset.service;
        serviceInput.value = prefill;
      } else if (prefill && serviceInput.value === prefill && !form.elements.message.value.trim()) {
        serviceInput.value = '';
        prefill = '';
      }
    }
  });
});
serviceInput.addEventListener('change', () => { prefill = ''; });
window.addEventListener('hashchange', syncLocation);
syncLocation();

// Clipboard support is optional. The address remains selectable on file://.
const copyButton = document.querySelector('.copy');
const statusLine = document.querySelector('.copy-status');
const address = document.querySelector('address a[href^="mailto:"]');
let copyTimeout;
copyButton.addEventListener('click', async () => {
  clearTimeout(copyTimeout);
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    statusLine.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    statusLine.textContent = 'Email selected';
  }
  copyTimeout = setTimeout(() => { statusLine.textContent = ''; }, 2500);
});

// Keep the existing five-field API contract. Only reset after a confirmed
// response. If the endpoint cannot be reached, offer a user-initiated draft.
const feedback = form.querySelector('.feedback');
const submit = form.querySelector('[type="submit"]');
const message = form.elements.message;
function validateMessage() {
  message.setCustomValidity(message.value && !message.value.trim() ? 'Please enter your project details.' : '');
}
message.addEventListener('input', validateMessage);
form.addEventListener('input', () => {
  if (!submit.disabled) feedback.replaceChildren();
});
function emailFallback(data) {
  const body = [
    data.message, '', 'Name: ' + data.name, 'Email: ' + data.email,
    ...(data.company ? ['Company: ' + data.company] : []), 'Service: ' + data.service
  ].join('\n');
  const draft = document.createElement('a');
  draft.href = address.href + '?subject=' + encodeURIComponent('Project enquiry — ' + data.service)
    + '&body=' + encodeURIComponent(body);
  draft.textContent = 'Open an email draft';
  feedback.classList.add('error');
  feedback.replaceChildren('We couldn’t confirm delivery. ', draft, ' or try again.');
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  validateMessage();
  if (!form.reportValidity()) return;
  const data = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
  const controller = new AbortController();
  const cancelTimer = setTimeout(() => controller.abort(), 15000);
  submit.disabled = true;
  submit.textContent = 'Sending…';
  form.setAttribute('aria-busy','true');
  feedback.classList.remove('error');
  feedback.replaceChildren();
  const fields = [...form.querySelectorAll('input,select,textarea')];
  fields.forEach(field => { field.disabled = true; });
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: controller.signal
    });
    if (!response.ok || !(await response.json()).success) throw new Error('Unconfirmed enquiry');
    feedback.textContent = 'Enquiry sent. Thank you for getting in touch.';
    form.reset();
    prefill = '';
  } catch {
    emailFallback(data);
  } finally {
    clearTimeout(cancelTimer);
    fields.forEach(field => { field.disabled = false; });
    submit.disabled = false;
    submit.textContent = 'Send Enquiry';
    form.setAttribute('aria-busy','false');
  }
});


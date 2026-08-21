// Presentational wiring for the sign in / create account screens.
// Deliberately free of any Firebase import so these controls keep working
// even if the Firebase CDN is slow, blocked, or unreachable.

const EYE_OPEN =
  '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3.1" />';
const EYE_OFF =
  '<path d="M4 4.5 20 19.5" /><path d="M9.6 6.4A9.6 9.6 0 0 1 12 6.1c6 0 9.5 6.2 9.5 6.2a17.6 17.6 0 0 1-3.6 4.2" /><path d="M6.3 8.2A17.7 17.7 0 0 0 2.5 12.3s3.5 6.2 9.5 6.2a9.5 9.5 0 0 0 3.4-.6" /><path d="M10 10.4a3.1 3.1 0 0 0 4.2 4.3" />';

export function initAuthUI() {
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    const input = document.getElementById(btn.getAttribute('data-toggle-password'));
    const icon = btn.querySelector('svg');
    if (!input || !icon) return;
    btn.addEventListener('click', () => {
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      icon.innerHTML = reveal ? EYE_OFF : EYE_OPEN;
      btn.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      input.focus({ preventScroll: true });
    });
  });
}

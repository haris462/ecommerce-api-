import { login, isLoggedIn } from './api.js';

function setStatus(message, { kind = 'info' } = {}) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = message || '';
  el.dataset.kind = kind;
}

document.addEventListener('DOMContentLoaded', () => {
  if (isLoggedIn()) {
    window.location.href = 'index.html';
    return;
  }

  const form = document.getElementById('login-form');
  const emailEl = document.getElementById('email');
  const passwordEl = document.getElementById('password');
  if (!form || !emailEl || !passwordEl) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('Signing in...');
    try {
      await login({ email: emailEl.value.trim(), password: passwordEl.value });
      setStatus('Logged in.', { kind: 'success' });
      window.location.href = 'index.html';
    } catch (err) {
      console.error(err);
      setStatus(err?.message || 'Login failed.', { kind: 'error' });
    }
  });
});


import { register, login, isLoggedIn } from './api.js';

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

  const form = document.getElementById('register-form');
  const emailEl = document.getElementById('email');
  const usernameEl = document.getElementById('username');
  const passwordEl = document.getElementById('password');
  if (!form || !emailEl || !usernameEl || !passwordEl) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('Creating account...');

    try {
      const payload = {
        email: emailEl.value.trim(),
        username: usernameEl.value.trim(),
        password: passwordEl.value
      };

      await register(payload);
      setStatus('Account created. Logging in...', { kind: 'success' });
      await login({ email: payload.email, password: payload.password });
      window.location.href = 'index.html';
    } catch (err) {
      console.error(err);
      setStatus(err?.message || 'Registration failed.', { kind: 'error' });
    }
  });
});


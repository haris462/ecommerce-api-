import { isLoggedIn, logout, getAccessToken, addCartItem } from './api.js';
import { getCartIds, clearCart as clearGuestCart } from './cart.js';

function $(id) {
  return document.getElementById(id);
}

function setText(id, text) {
  const el = $(id);
  if (el) el.textContent = text;
}

async function syncGuestCartToBackend() {
  if (!isLoggedIn()) return;
  const ids = getCartIds();
  if (!ids.length) return;

  // Best-effort sync (quantity=1) then clear guest cart.
  await Promise.allSettled(ids.map((productId) => addCartItem({ product_id: productId, quantity: 1 })));
  clearGuestCart();
}

function onLogoutClick(e) {
  e.preventDefault();
  logout();
  window.location.href = 'index.html';
}

function renderNav() {
  const loggedIn = isLoggedIn();
  const token = getAccessToken();

  const authLinks = $('nav-auth-links');
  const authedLinks = $('nav-authed-links');
  const logoutLink = $('nav-logout');

  if (authLinks) authLinks.style.display = loggedIn ? 'none' : 'flex';
  if (authedLinks) authedLinks.style.display = loggedIn ? 'flex' : 'none';
  if (logoutLink) {
    logoutLink.style.display = loggedIn ? 'inline-flex' : 'none';
    logoutLink.addEventListener('click', onLogoutClick);
  }

  if (loggedIn && token) {
    setText('nav-user', 'Logged in');
  } else {
    setText('nav-user', '');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  renderNav();
  try {
    await syncGuestCartToBackend();
  } catch (err) {
    // Ignore sync errors; user can still browse.
    console.warn('Cart sync skipped:', err);
  }
});


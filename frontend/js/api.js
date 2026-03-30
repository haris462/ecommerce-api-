const API_BASE_URL = 'http://127.0.0.1:8000';
const TOKEN_KEY = 'ecommerce_access_token';

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token) {
  if (!token) localStorage.removeItem(TOKEN_KEY);
  else localStorage.setItem(TOKEN_KEY, token);
}

export function isLoggedIn() {
  return Boolean(getAccessToken());
}

async function apiFetch(path, options = {}) {
  const token = getAccessToken();
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {})
    },
    ...options
  });

  if (!res.ok) {
    let detail = '';
    try {
      const data = await res.json();
      detail = data?.detail ? `: ${data.detail}` : '';
    } catch {
      // Ignore JSON parse errors and fall back to status text
    }
    if (res.status === 401) {
      // Token is invalid/expired. Clear so the UI can recover cleanly.
      setAccessToken(null);
    }
    throw new Error(`Request failed (${res.status} ${res.statusText})${detail}`);
  }

  // FastAPI always returns JSON for these endpoints; keep it generic anyway.
  const text = await res.text();
  if (!text) return null;
  return JSON.parse(text);
}

export async function getProducts() {
  return apiFetch('/products');
}

export async function getProduct(id) {
  if (id === undefined || id === null) throw new Error('Product id is required');
  return apiFetch(`/products/${encodeURIComponent(id)}`);
}

// Auth
export async function register({ email, username, password }) {
  return apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, username, password })
  });
}

export async function login({ email, password }) {
  const token = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (token?.access_token) setAccessToken(token.access_token);
  return token;
}

export function logout() {
  setAccessToken(null);
}

// Categories
export async function getCategories() {
  return apiFetch('/products/categories');
}

export async function createCategory({ name }) {
  return apiFetch('/products/categories', {
    method: 'POST',
    body: JSON.stringify({ name })
  });
}

// Product admin endpoints
export async function createProduct({ name, description, price, stock, category_id }) {
  return apiFetch('/products/', {
    method: 'POST',
    body: JSON.stringify({ name, description, price, stock, category_id })
  });
}

export async function deleteProduct(productId) {
  return apiFetch(`/products/${encodeURIComponent(productId)}`, { method: 'DELETE' });
}

// Cart (authenticated)
export async function addCartItem({ product_id, quantity = 1 }) {
  return apiFetch('/cart/', {
    method: 'POST',
    body: JSON.stringify({ product_id, quantity })
  });
}

export async function getCart() {
  return apiFetch('/cart/');
}

export async function removeCartItem(itemId) {
  return apiFetch(`/cart/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
}

// Orders (authenticated)
export async function placeOrder() {
  return apiFetch('/orders/', { method: 'POST' });
}

export async function getOrders() {
  return apiFetch('/orders/');
}

export async function createPaymentIntent({ order_id }) {
  return apiFetch('/orders/payment', {
    method: 'POST',
    body: JSON.stringify({ order_id })
  });
}


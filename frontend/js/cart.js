import { getProduct, isLoggedIn, getCart, removeCartItem } from './api.js';

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(num);
}

function setStatus(message, { kind = 'info' } = {}) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = message || '';
  el.dataset.kind = kind;
}

function getEls() {
  return {
    itemsEl: document.getElementById('cart-items'),
    totalEl: document.getElementById('cart-total'),
  };
}

function renderEmptyState() {
  const { itemsEl } = getEls();
  if (!itemsEl) return;
  itemsEl.innerHTML = '';
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.innerHTML = '<p>Your cart is empty.</p>';
  itemsEl.appendChild(empty);
}

function createCartItemRow(product) {
  const row = document.createElement('article');
  row.className = 'cart-item';

  const left = document.createElement('div');
  left.className = 'cart-item-main';

  const name = document.createElement('h3');
  name.className = 'cart-item-name';
  name.textContent = product.name ?? 'Untitled';

  const price = document.createElement('p');
  price.className = 'cart-item-price';
  price.textContent = formatPrice(product.price);

  left.appendChild(name);
  left.appendChild(price);

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn btn-danger';
  removeBtn.type = 'button';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => {
    removeFromCart(product.id);
    // Re-render whole list for simplicity.
    void init();
  });

  row.appendChild(left);
  row.appendChild(removeBtn);
  return row;
}

function createBackendCartRow({ cartItem, product }) {
  const row = document.createElement('article');
  row.className = 'cart-item';

  const left = document.createElement('div');
  left.className = 'cart-item-main';

  const name = document.createElement('h3');
  name.className = 'cart-item-name';
  name.textContent = product?.name ?? `Product ${cartItem.product_id}`;

  const price = document.createElement('p');
  price.className = 'cart-item-price';
  const unit = Number(product?.price) || 0;
  const qty = Number(cartItem.quantity) || 0;
  price.textContent = `${formatPrice(unit)} × ${qty} = ${formatPrice(unit * qty)}`;

  left.appendChild(name);
  left.appendChild(price);

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn btn-danger';
  removeBtn.type = 'button';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', async () => {
    setStatus('Removing item...');
    try {
      await removeCartItem(cartItem.id);
      setStatus('Removed.', { kind: 'success' });
      await init();
    } catch (err) {
      console.error(err);
      setStatus(err?.message || 'Failed to remove item.', { kind: 'error' });
    }
  });

  row.appendChild(left);
  row.appendChild(removeBtn);
  return row;
}

async function init() {
  const { itemsEl, totalEl } = getEls();
  if (!itemsEl || !totalEl) return;
  setStatus('');

  try {
    setStatus('Loading cart items...');
    if (isLoggedIn()) {
      const cart = await getCart(); // List[CartOut] {id, product_id, quantity}
      const cartItems = Array.isArray(cart) ? cart : [];

      if (!cartItems.length) {
        renderEmptyState();
        totalEl.textContent = formatPrice(0);
        setStatus('');
        return;
      }

      const productResults = await Promise.all(
        cartItems.map(async (ci) => {
          try {
            const p = await getProduct(ci.product_id);
            return { cartItem: ci, product: p };
          } catch (err) {
            console.warn(`Failed to load product ${ci.product_id}`, err);
            return { cartItem: ci, product: null };
          }
        })
      );

      itemsEl.innerHTML = '';
      let total = 0;
      for (const { cartItem, product } of productResults) {
        const unit = Number(product?.price) || 0;
        const qty = Number(cartItem.quantity) || 0;
        total += unit * qty;
        itemsEl.appendChild(createBackendCartRow({ cartItem, product }));
      }
      totalEl.textContent = formatPrice(total);
      setStatus('');
      return;
    }

    // Guest cart (localStorage: product id array)
    const ids = getCartIds();
    if (!ids.length) {
      renderEmptyState();
      totalEl.textContent = formatPrice(0);
      setStatus('');
      return;
    }

    const products = await Promise.all(
      ids.map(async (id) => {
        try {
          return await getProduct(id);
        } catch (err) {
          console.warn(`Failed to load product ${id}`, err);
          return null;
        }
      })
    );

    const validProducts = products.filter(Boolean);
    itemsEl.innerHTML = '';

    if (validProducts.length === 0) {
      renderEmptyState();
      totalEl.textContent = formatPrice(0);
      setStatus('Some cart items could not be loaded.', { kind: 'info' });
      return;
    }

    let total = 0;
    for (const product of validProducts) {
      total += Number(product.price) || 0;
      itemsEl.appendChild(createCartItemRow(product));
    }

    totalEl.textContent = formatPrice(total);
    setStatus('');
  } catch (err) {
    console.error(err);
    renderEmptyState();
    totalEl.textContent = formatPrice(0);
    setStatus(err?.message || 'Failed to load cart.', { kind: 'error' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  void init();
});

const STORAGE_KEY = 'ecommerce_cart_product_ids';

function readCartIds() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((x) => Number(x)).filter((x) => Number.isFinite(x));
  } catch {
    return [];
  }
}

function writeCartIds(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

export function getCartIds() {
  // Always return a new array to avoid accidental external mutation.
  return [...readCartIds()];
}

export function isInCart(productId) {
  const id = Number(productId);
  if (!Number.isFinite(id)) return false;
  return readCartIds().includes(id);
}

export function addToCart(productId) {
  const id = Number(productId);
  if (!Number.isFinite(id)) return { ok: false, reason: 'Invalid product id' };

  const ids = readCartIds();
  if (ids.includes(id)) {
    return { ok: true, alreadyInCart: true };
  }

  ids.push(id);
  writeCartIds(ids);
  return { ok: true, alreadyInCart: false };
}

export function removeFromCart(productId) {
  const id = Number(productId);
  if (!Number.isFinite(id)) return { ok: false, reason: 'Invalid product id' };
  const ids = readCartIds().filter((x) => x !== id);
  writeCartIds(ids);
  return { ok: true };
}

export function clearCart() {
  localStorage.removeItem(STORAGE_KEY);
}


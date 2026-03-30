import { getProducts, isLoggedIn, addCartItem } from './api.js';
import { addToCart as addToGuestCart } from './cart.js';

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

function createProductCard(product) {
  const { id, name, price } = product;

  const card = document.createElement('article');
  card.className = 'product-card';

  const title = document.createElement('h3');
  title.className = 'product-name';
  title.textContent = name ?? 'Untitled';

  const priceEl = document.createElement('p');
  priceEl.className = 'product-price';
  priceEl.textContent = formatPrice(price);

  const actions = document.createElement('div');
  actions.className = 'product-actions';

  const viewBtn = document.createElement('a');
  viewBtn.className = 'btn btn-primary';
  viewBtn.href = `product.html?id=${encodeURIComponent(id)}`;
  viewBtn.textContent = 'View';

  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-secondary';
  addBtn.type = 'button';
  addBtn.textContent = 'Add to Cart';
  addBtn.addEventListener('click', async () => {
    try {
      if (isLoggedIn()) {
        await addCartItem({ product_id: id, quantity: 1 });
        setStatus('Added to backend cart.', { kind: 'success' });
        return;
      }

      const result = addToGuestCart(id);
      if (!result.ok) {
        setStatus(result.reason || 'Could not add to cart.', { kind: 'error' });
        return;
      }
      if (result.alreadyInCart) {
        setStatus('Already in cart.', { kind: 'info' });
      } else {
        setStatus('Added to cart.', { kind: 'success' });
      }
    } catch (err) {
      console.error(err);
      setStatus(err?.message || 'Could not add to cart.', { kind: 'error' });
    }
  });

  actions.appendChild(viewBtn);
  actions.appendChild(addBtn);

  card.appendChild(title);
  card.appendChild(priceEl);
  card.appendChild(actions);
  return card;
}

async function init() {
  setStatus('');
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  try {
    setStatus('Loading products...');
    const products = await getProducts();
    grid.innerHTML = '';

    if (!Array.isArray(products) || products.length === 0) {
      setStatus('No products found.', { kind: 'info' });
      return;
    }

    for (const product of products) {
      grid.appendChild(createProductCard(product));
    }
  } catch (err) {
    console.error(err);
    setStatus(err?.message || 'Failed to load products. Check the API.', { kind: 'error' });
  }
}

document.addEventListener('DOMContentLoaded', init);


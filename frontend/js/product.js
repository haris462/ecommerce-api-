import { getProduct, isLoggedIn, addCartItem } from './api.js';
import { addToCart as addToGuestCart, isInCart as isInGuestCart } from './cart.js';

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(num);
}

function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function setStatus(message, { kind = 'info' } = {}) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = message || '';
  el.dataset.kind = kind;
}

async function init() {
  const productId = getQueryParam('id');
  if (!productId) {
    setStatus('Product id is missing from the URL.', { kind: 'error' });
    return;
  }

  const nameEl = document.getElementById('product-name');
  const descEl = document.getElementById('product-description');
  const priceEl = document.getElementById('product-price');
  const addBtn = document.getElementById('add-to-cart');
  if (!nameEl || !descEl || !priceEl || !addBtn) return;

  setStatus('Loading product...');

  try {
    const product = await getProduct(productId);
    nameEl.textContent = product.name ?? 'Untitled';
    descEl.textContent = product.description ?? '';
    priceEl.textContent = formatPrice(product.price);

    const updateButtonState = () => {
      if (!isLoggedIn() && isInGuestCart(product.id)) {
        addBtn.disabled = true;
        addBtn.textContent = 'In Cart';
      } else {
        addBtn.disabled = false;
        addBtn.textContent = 'Add to Cart';
      }
    };

    addBtn.addEventListener('click', () => {
      (async () => {
        try {
          if (isLoggedIn()) {
            await addCartItem({ product_id: product.id, quantity: 1 });
            setStatus('Added to backend cart.', { kind: 'success' });
            return;
          }

          const result = addToGuestCart(product.id);
          if (!result.ok) {
            setStatus(result.reason || 'Could not add to cart.', { kind: 'error' });
            return;
          }
          setStatus('Added to cart.', { kind: 'success' });
          updateButtonState();
        } catch (err) {
          console.error(err);
          setStatus(err?.message || 'Could not add to cart.', { kind: 'error' });
        }
      })();
    });

    updateButtonState();
    setStatus('');
  } catch (err) {
    console.error(err);
    setStatus(err?.message || 'Failed to load product. Check the API.', { kind: 'error' });
  }
}

document.addEventListener('DOMContentLoaded', init);


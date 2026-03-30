import { isLoggedIn, getOrders, placeOrder, createPaymentIntent } from './api.js';

function setStatus(message, { kind = 'info' } = {}) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = message || '';
  el.dataset.kind = kind;
}

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(num);
}

function renderNeedLogin() {
  const list = document.getElementById('orders-list');
  if (!list) return;
  list.innerHTML = `
    <div class="empty-state">
      <p>You must be logged in to view orders.</p>
      <p><a class="link" href="login.html">Login</a> or <a class="link" href="register.html">Register</a>.</p>
    </div>
  `;
}

function orderCard(order) {
  const card = document.createElement('article');
  card.className = 'card';

  const header = document.createElement('div');
  header.className = 'card-header';
  header.innerHTML = `
    <div>
      <div class="card-title">Order #${order.id}</div>
      <div class="card-subtitle">Status: ${order.status}</div>
    </div>
    <div class="card-total">${formatPrice(order.total_price)}</div>
  `;

  const items = document.createElement('div');
  items.className = 'card-body';

  const list = document.createElement('ul');
  list.className = 'items';
  const orderItems = Array.isArray(order.items) ? order.items : [];
  for (const it of orderItems) {
    const li = document.createElement('li');
    li.textContent = `Product ${it.product_id} • Qty ${it.quantity} • ${formatPrice(it.price)}`;
    list.appendChild(li);
  }
  items.appendChild(list);

  const footer = document.createElement('div');
  footer.className = 'card-footer';

  const payBtn = document.createElement('button');
  payBtn.className = 'btn btn-secondary';
  payBtn.type = 'button';
  payBtn.textContent = 'Create Payment Intent';
  payBtn.addEventListener('click', async () => {
    setStatus('Creating payment intent...');
    try {
      const res = await createPaymentIntent({ order_id: order.id });
      setStatus(`Payment intent created. Amount: ${formatPrice(res.amount)}`, { kind: 'success' });
      const pre = document.createElement('pre');
      pre.className = 'code';
      pre.textContent = JSON.stringify(res, null, 2);
      footer.appendChild(pre);
    } catch (err) {
      console.error(err);
      setStatus(err?.message || 'Payment intent failed.', { kind: 'error' });
    }
  });

  footer.appendChild(payBtn);

  card.appendChild(header);
  card.appendChild(items);
  card.appendChild(footer);
  return card;
}

async function loadOrders() {
  const list = document.getElementById('orders-list');
  if (!list) return;

  setStatus('Loading orders...');
  try {
    const orders = await getOrders();
    list.innerHTML = '';

    if (!Array.isArray(orders) || orders.length === 0) {
      list.innerHTML = `<div class="empty-state"><p>No orders yet.</p></div>`;
      setStatus('');
      return;
    }

    for (const order of orders) {
      list.appendChild(orderCard(order));
    }
    setStatus('');
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="empty-state"><p>Could not load orders.</p></div>`;
    setStatus(err?.message || 'Failed to load orders.', { kind: 'error' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const placeBtn = document.getElementById('place-order');
  if (placeBtn) {
    placeBtn.addEventListener('click', async () => {
      if (!isLoggedIn()) {
        setStatus('Please login to place an order.', { kind: 'error' });
        return;
      }
      setStatus('Placing order...');
      try {
        await placeOrder();
        setStatus('Order placed.', { kind: 'success' });
        await loadOrders();
      } catch (err) {
        console.error(err);
        setStatus(err?.message || 'Failed to place order.', { kind: 'error' });
      }
    });
  }

  if (!isLoggedIn()) {
    renderNeedLogin();
    setStatus('');
    return;
  }

  void loadOrders();
});


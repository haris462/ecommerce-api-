import {
  isLoggedIn,
  getCategories,
  createCategory,
  getProducts,
  createProduct,
  deleteProduct
} from './api.js';

function setStatus(message, { kind = 'info' } = {}) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = message || '';
  el.dataset.kind = kind;
}

function showNeedLogin(show) {
  const el = document.getElementById('need-login');
  if (el) el.style.display = show ? 'block' : 'none';
}

function el(id) {
  return document.getElementById(id);
}

function renderList(listEl, items, render) {
  listEl.innerHTML = '';
  for (const item of items) {
    const li = document.createElement('li');
    li.appendChild(render(item));
    listEl.appendChild(li);
  }
}

async function loadCategories() {
  const list = el('categories');
  const select = el('p-category');
  if (!list || !select) return;

  const cats = await getCategories();
  const categories = Array.isArray(cats) ? cats : [];

  renderList(list, categories, (c) => {
    const wrap = document.createElement('div');
    wrap.className = 'item-row';
    wrap.textContent = `#${c.id} — ${c.name}`;
    return wrap;
  });

  select.innerHTML = '';
  for (const c of categories) {
    const opt = document.createElement('option');
    opt.value = String(c.id);
    opt.textContent = `#${c.id} — ${c.name}`;
    select.appendChild(opt);
  }
}

async function loadProducts() {
  const list = el('products');
  if (!list) return;

  const prods = await getProducts();
  const products = Array.isArray(prods) ? prods : [];

  renderList(list, products, (p) => {
    const wrap = document.createElement('div');
    wrap.className = 'item-row';
    wrap.textContent = `#${p.id} — ${p.name} — $${Number(p.price).toFixed(2)} — stock ${p.stock} — category ${p.category_id}`;
    return wrap;
  });
}

async function refreshAll() {
  setStatus('Loading admin data...');
  try {
    await Promise.all([loadCategories(), loadProducts()]);
    setStatus('');
  } catch (err) {
    console.error(err);
    setStatus(err?.message || 'Failed to load admin data.', { kind: 'error' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const loggedIn = isLoggedIn();
  showNeedLogin(!loggedIn);
  if (!loggedIn) {
    setStatus('');
    return;
  }

  const createCategoryForm = el('create-category');
  const categoryName = el('category-name');
  if (createCategoryForm && categoryName) {
    createCategoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setStatus('Creating category...');
      try {
        await createCategory({ name: categoryName.value.trim() });
        categoryName.value = '';
        setStatus('Category created.', { kind: 'success' });
        await loadCategories();
      } catch (err) {
        console.error(err);
        setStatus(err?.message || 'Failed to create category.', { kind: 'error' });
      }
    });
  }

  const createProductForm = el('create-product');
  if (createProductForm) {
    createProductForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setStatus('Creating product...');

      const payload = {
        name: el('p-name')?.value?.trim(),
        description: el('p-description')?.value?.trim(),
        price: Number(el('p-price')?.value),
        stock: Number(el('p-stock')?.value),
        category_id: Number(el('p-category')?.value)
      };

      try {
        await createProduct(payload);
        setStatus('Product created.', { kind: 'success' });
        createProductForm.reset();
        await loadProducts();
      } catch (err) {
        console.error(err);
        setStatus(err?.message || 'Failed to create product.', { kind: 'error' });
      }
    });
  }

  const deleteBtn = el('delete-btn');
  const deleteId = el('delete-id');
  if (deleteBtn && deleteId) {
    deleteBtn.addEventListener('click', async () => {
      const id = Number(deleteId.value);
      if (!Number.isFinite(id) || id <= 0) {
        setStatus('Enter a valid product id to delete.', { kind: 'error' });
        return;
      }
      setStatus(`Deleting product #${id}...`);
      try {
        await deleteProduct(id);
        setStatus('Product deleted.', { kind: 'success' });
        deleteId.value = '';
        await loadProducts();
      } catch (err) {
        console.error(err);
        setStatus(err?.message || 'Failed to delete product.', { kind: 'error' });
      }
    });
  }

  void refreshAll();
});


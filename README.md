# eCommerce API + Vanilla Frontend (FastAPI)

A beginner-friendly but production-minded eCommerce project:

- **Backend**: FastAPI + SQLAlchemy + JWT auth
- **Frontend**: HTML + CSS + **Vanilla JavaScript** (ES6 modules, no frameworks)

Backend runs at `http://127.0.0.1:8000` and the frontend consumes real API endpoints from this repo.

---

## Features

### Backend (FastAPI)
- **Products**
  - List products, get product by id
  - Admin actions (protected): create/delete products
- **Categories**
  - List categories
  - Admin action (protected): create category
- **Auth**
  - Register + login
  - JWT Bearer tokens
- **Cart** (protected)
  - Add items (with quantity), list cart, remove cart item
- **Orders** (protected)
  - Place order from cart, list orders
  - Create Stripe payment intent for an order
- **CORS configured** for common local dev ports (Live Server)

### Frontend (Vanilla)
- Product grid (home), product details page
- Login/Register + token stored in `localStorage`
- Cart:
  - **Logged out**: localStorage cart
  - **Logged in**: uses backend `/cart` endpoints with quantities
  - Auto-syncs guest cart → backend cart after login
- Orders page:
  - Place order from backend cart
  - Create payment intent
- Admin page:
  - Create category
  - Create product
  - Delete product by id

---

## Project structure

```text
app/                    # FastAPI backend
  main.py               # app + CORS + routers
  routes/               # auth/products/cart/orders
  models.py             # SQLAlchemy models
  schemas.py            # Pydantic schemas
  database.py           # DB setup
frontend/               # Static frontend (Live Server)
  index.html
  product.html
  cart.html
  login.html
  register.html
  orders.html
  admin.html
  css/style.css
  js/*.js               # ES modules (api/auth/cart/pages)
requirements.txt
.env                    # local environment variables (not for git)
```

---

## Requirements

- Windows 10+ (PowerShell)
- Python 3.10+ recommended

---

## Setup (Windows / PowerShell)

### 1) Create/activate virtual environment

If your `venv` already exists and activates correctly:

```powershell
.\venv\Scripts\Activate.ps1
```

If you need to create it:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 2) Install dependencies

Use `python -m pip` (more reliable than `pip` on Windows if paths changed):

```powershell
python -m pip install -r requirements.txt
```

---

## Environment variables

Create a `.env` file in the project root (same level as `requirements.txt`).

Common required settings used by this codebase:

```env
SECRET_KEY=change-me
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# For Stripe payment intent endpoint
STRIPE_SECRET_KEY=sk_test_change_me
```

Notes:
- `SECRET_KEY` should be a long random value in production.
- Stripe is only needed for `/orders/payment`.

---

## Run the backend

From the project root:

```powershell
python -m uvicorn app.main:app --reload
```

Open:
- API root: `http://127.0.0.1:8000/`
- Swagger docs: `http://127.0.0.1:8000/docs`

---

## Run the frontend

Use a static server (recommended: VS Code / Cursor **Live Server**) and open:

- `frontend/index.html`

The frontend expects the backend at:
- `http://127.0.0.1:8000`

---

## API endpoints (quick reference)

### Public
- `GET /` health message
- `GET /products`
- `GET /products/{product_id}`
- `GET /products/categories`
- `POST /auth/register`
- `POST /auth/login`

### Protected (Bearer token)
Add header:

```http
Authorization: Bearer <access_token>
```

- `POST /products/categories`
- `POST /products/`
- `DELETE /products/{product_id}`
- `POST /cart/`
- `GET /cart/`
- `DELETE /cart/{item_id}`
- `POST /orders/`
- `GET /orders/`
- `POST /orders/payment`

---

## Using the app (recommended flow)

1. Open `frontend/index.html` (Live Server)
2. Register → Login
3. Add products to cart
4. Visit Cart (logged in uses backend cart)
5. Place an order (Orders page)
6. Create a payment intent (Orders page)
7. Use Admin page to create categories/products (requires login)

---

## Production notes

This repo is set up primarily for local development. For production:

- **Do not** use `--reload`
- Use a real ASGI server setup (e.g. Uvicorn/Gunicorn behind Nginx)
- Restrict CORS origins to your real frontend domain(s)
- Store secrets securely (not in `.env` committed to git)
- Consider using HTTPS and secure cookie/token strategies (rotation, refresh tokens, etc.)

---

## License

Add a license file if you plan to distribute this project.


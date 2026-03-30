from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, auth
from ..database import get_db
from typing import List
import stripe
import os

router = APIRouter(prefix="/orders", tags=["Orders"])
stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

@router.post("/", response_model=schemas.OrderOut)
def place_order(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    cart_items = db.query(models.Cart).filter(models.Cart.user_id == current_user.id).all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    total = 0
    order_items = []
    for item in cart_items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product.stock < item.quantity:
            raise HTTPException(status_code=400, detail=f"Not enough stock for {product.name}")
        total += product.price * item.quantity
        order_items.append({"product": product, "quantity": item.quantity, "price": product.price})
    order = models.Order(user_id=current_user.id, total_price=total)
    db.add(order)
    db.commit()
    db.refresh(order)
    for item in order_items:
        order_item = models.OrderItem(
            order_id=order.id,
            product_id=item["product"].id,
            quantity=item["quantity"],
            price=item["price"]
        )
        item["product"].stock -= item["quantity"]
        db.add(order_item)
    for cart_item in cart_items:
        db.delete(cart_item)
    db.commit()
    db.refresh(order)
    return order

@router.get("/", response_model=List[schemas.OrderOut])
def get_orders(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Order).filter(models.Order.user_id == current_user.id).all()

@router.post("/payment")
def create_payment(payment: schemas.PaymentIntent, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    order = db.query(models.Order).filter(models.Order.id == payment.order_id, models.Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    intent = stripe.PaymentIntent.create(
        amount=int(order.total_price * 100),
        currency="usd",
        metadata={"order_id": order.id}
    )
    order.stripe_payment_id = intent.id
    db.commit()
    return {"client_secret": intent.client_secret, "amount": order.total_price}
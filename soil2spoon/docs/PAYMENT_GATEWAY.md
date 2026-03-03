# Payment gateway integration

## Current state

- **Checkout** shows: COD, Card, UPI, Net Banking. The selected value is sent as `paymentMethod` and stored on the order.
- **Backend** does **not** process any payment. Orders are created with status `PENDING`; cart is cleared. No charge, no redirect, no gateway call.
- So today only **Cash on Delivery (COD)** is “real”; Card/UPI/Net Banking are labels only.

## What to do: high-level

1. **Choose a provider** (see below).
2. **Backend:** Add a “create payment” step for online payment methods. Do **not** create the order first with real inventory deduction until payment is confirmed (or keep order PENDING and confirm later via webhook).
3. **Frontend:** For non-COD, call your backend → get gateway session/order ID → redirect user to gateway (or open SDK). After success/failure, gateway redirects back; your backend verifies via **webhook** and updates order status.
4. **Keep COD** as-is: place order → order created as PENDING → no gateway.

---

## Provider options (India-focused)

| Provider    | Pros                                      | Cons                    |
|------------|-------------------------------------------|-------------------------|
| **Razorpay** | UPI, cards, netbanking, wallets; good docs; Node/Java SDKs | —                       |
| **Paytm**    | UPI, wallets, familiar in India           | Integration can be heavier |
| **PayU**     | Cards, UPI, netbanking                    | Less common for new apps |
| **CCAvenue** | Long-standing, many methods               | Older APIs, more setup   |
| **Stripe**   | Global, cards; works in India             | UPI support different; not India-first |

**Recommendation:** **Razorpay** is a common choice for Indian e-commerce (single integration for UPI, cards, netbanking, wallets). Use [Razorpay APIs](https://razorpay.com/docs/api/) and keep API keys only on the backend.

---

## Typical flow (e.g. Razorpay)

1. **User selects “Pay by UPI/Card/Net Banking”**  
   Frontend calls your backend, e.g. `POST /api/orders/create-payment-session` with cart summary (amount, order metadata). User must be logged in.

2. **Backend**  
   - Creates an **order** in your DB with status `PENDING` (or “payment_initiated”) and stores `orderId`, `amount`, `paymentMethod`.  
   - Calls Razorpay to create an **Order** (Razorpay order ID).  
   - Returns `razorpay_order_id`, `razorpay_key` (public key), `order_id` (your DB order id) to the frontend.

3. **Frontend**  
   - Loads Razorpay checkout script.  
   - Opens Razorpay with `razorpay_order_id` and `key`; user pays.  
   - On success, Razorpay returns `razorpay_payment_id`, `razorpay_order_id`.  
   - Frontend calls your backend, e.g. `POST /api/orders/{orderId}/confirm-payment` with `razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature`.

4. **Backend (confirm)**  
   - Verifies signature using Razorpay secret.  
   - Marks order as PAID/CONFIRMED; clears cart if not already.  
   - Returns success so frontend can redirect to order confirmation.

5. **Webhook (important)**  
   - Razorpay sends `payment.captured` (and other events) to your URL.  
   - Backend must verify webhook signature and update order status (e.g. PAID). Webhook is the source of truth so you don’t rely only on the frontend.

6. **COD**  
   - No gateway. Frontend calls existing “place order” with `paymentMethod: 'COD'`; backend creates order as PENDING and clears cart. You can later add a status like “CONFIRMED” when you accept the COD order.

---

## Backend changes (summary)

- **Env:** Store `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (secret only on server).
- **New endpoints (example):**  
  - `POST /api/orders/create-payment-session` — create your order (PENDING) + Razorpay order; return ids + key.  
  - `POST /api/orders/{id}/confirm-payment` — verify signature, set order to PAID.  
  - `POST /api/webhooks/razorpay` — receive Razorpay webhooks, verify signature, update order status.
- **Order entity:** Ensure you have a status (e.g. PENDING, PAID, CONFIRMED, CANCELLED) and optional `paymentId` / `razorpayOrderId` for reconciliation.

---

## Frontend changes (summary)

- **COD:** Keep current flow (place order with COD → redirect to dashboard/order confirmation).
- **Online payment:**  
  - On “Place order” when method is Card/UPI/Net Banking: call create-payment-session → open Razorpay checkout with returned ids → on success call confirm-payment → redirect to success page.  
  - Optionally show “Payment pending” if user closes the gateway without paying; order stays PENDING and you can show it in order history.

---

## Security

- Never expose Razorpay **secret** to the frontend. Only the **key_id** (public) can be sent to the client for opening the checkout.
- Verify **webhook** payloads with Razorpay’s signature so only Razorpay can mark orders as paid.
- Use HTTPS and env-based config in production.

---

## Next steps

1. Sign up at [Razorpay](https://razorpay.com/) (or chosen provider) and get test keys.
2. Implement backend: create-payment-session, confirm-payment, webhook handler; add order status + payment ids.
3. Implement frontend: Razorpay checkout for non-COD; keep COD as current flow.
4. Test with gateway test mode; then switch to live keys and go live.

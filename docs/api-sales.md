# Sales API (B3) - draft for team agreement

All routes require a logged-in user. A business sees only its own sales.
Money is in GHS. Errors look like: { "error": "message" }

## Record a sale
POST /api/sales

Request:
{
  "customer_name": "Ama",
  "paid": false,
  "items": [{ "product_id": "uuid", "quantity": 2 }]
}

Response 201: the saved sale (shape below).
The price comes from the product record, not from the frontend.
400 invalid input, 404 product not found, 409 not enough stock.

## List sales
GET /api/sales
Response 200: array of sales, newest first.

## Get one sale
GET /api/sales/:id
Response 200: one sale. 404 if not found.

## Mark as paid
PATCH /api/sales/:id/paid
Response 200: the updated sale.
404 if not found. 409 if already paid or refunded.

## Refund a sale
POST /api/sales/:id/refund
Response 200: the updated sale, with stock restored.
404 if not found. 409 if already refunded.

## Sale shape
{
  "id": "uuid",
  "customer_name": "Ama",
  "paid": false,
  "refunded": false,
  "total": 50.00,
  "created_at": "2026-12-23T10:00:00Z",
  "items": [
    { "product_id": "uuid", "quantity": 2, "unit_price": 25.00 }
  ]
}

## Needed from D3
- A function that records a sale and reduces stock in one transaction.
- A function that refunds a sale and restores stock once only.

# Business rules

Decisions made by the shop owner and implemented as pure, tested functions.

## Money

- **Revenue** = product sales delivered in the period + approved final service charge.
- **Delivery fee** is shown for information. It is neither revenue nor cost.
- **Profit** = revenue − cost of goods − approved expenses.
- Revenue is credited to the day an order is **delivered**, not the day it was placed.

## Orders and stock

- Stock is deducted at **Delivered** only.
- Guests can check out and track an order with a token.
- Branch stock is separate per branch. Moving stock between branches is a transfer request that an admin approves.

## Repairs and installations

1. Customer books a repair or installation.
2. Admin or branch leader assigns an on-duty technician of the right branch.
3. Technician accepts, starts, records parts used and the final charge.
4. The final charge is approved before it counts as revenue.

## Loyalty and reviews

- 1 loyalty point per Rs 100, awarded when an order is delivered.
- One review per customer per delivered product.

## Permissions

- Branch leaders cannot create or edit products. Admin only.
- Branch leaders see only their own branch.

## Staff

- Designations are Technician and Branch Leader.
- Duty status is On Duty or Off Duty.

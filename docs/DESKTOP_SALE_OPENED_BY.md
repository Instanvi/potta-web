# Desktop: waiter vs cashier on sales (`openedBy`)

Potta now supports **two auth user refs** on a sale so a waiter can open an order on one device and a cashier can finalize it on another.

| Role | Field | Who |
|------|--------|-----|
| Cashier / finalizer | `createdBy` (web receipt) / `performed_by` + `performed_by_auth_id` (desktop sync) | User who **saves / posts** the sale |
| Waiter / order taker | **`openedBy`** (web) / **`opened_by`** (desktop sync payload) | User who **started** the order |

Do **not** put the waiter in `salePerson` — that field is a **Vendor**, not staff.

---

## Web POS receipts (`POST /sales-receipt/create`)

### Request (relevant fields)

```json
{
  "saleDate": "2026-12-01T15:00:00.000Z",
  "totalAmount": 5000,
  "paymentMethod": "CASH",
  "openedBy": "11111111-aaaa-4bbb-8ccc-ddddeeeeffff",
  "lineItems": [ ]
}
```

- `openedBy` (optional UUID): waiter / order-taker auth user id.
- If omitted, Potta sets `openedBy =` session user (cashier). Solo cashier flow unchanged.
- Session user is always stored as **`createdBy`** (cashier).

### Response includes

```json
{
  "uuid": "...",
  "createdBy": "22222222-bbbb-4ccc-8ddd-eeeeffff0000",
  "openedBy": "11111111-aaaa-4bbb-8ccc-ddddeeeeffff",
  "openedAt": "2026-12-01T14:55:00.000Z"
}
```

Migration: `SaleReceiptOpenedBy1732600000000` adds `openedBy` / `openedAt` on `sale_receipts-v2`.

---

## Desktop → Potta sync (sales → `TransactionCollect`)

When pushing a completed desktop sale, send the **opener** separately from the **cashier**.

### Preferred payload fields (any one is enough)

| Field | Meaning |
|--------|---------|
| `opened_by` or `openedBy` | Waiter auth UUID (preferred) |
| `server_id` | Ticket server / waiter id (UUID if available) |
| `additionalFields.opened_by` / `openedBy` / `server_id` | Same, nested |

Cashier remains:

| Field | Meaning |
|--------|---------|
| `performed_by` / `performed_by_auth_id` | Cashier auth UUID |
| `audit.createdBy` | Also treated as cashier if UUID |

### What Potta stores

On the synced transaction `additionalFields`:

```json
{
  "performed_by": "<cashier uuid or raw>",
  "opened_by": "<waiter uuid or raw>",
  "desktop_audit": { }
}
```

- `TransactionCollect.createdBy` = cashier UUID (fallback: sync session user).
- `additionalFields.opened_by` = waiter / server when provided.

### Fictitious sync sale record

```json
{
  "external_id": "desktop-sale-abc-123",
  "branchId": "loc-uuid",
  "performed_by": "22222222-bbbb-4ccc-8ddd-eeeeffff0000",
  "performed_by_auth_id": "22222222-bbbb-4ccc-8ddd-eeeeffff0000",
  "opened_by": "11111111-aaaa-4bbb-8ccc-ddddeeeeffff",
  "audit": {
    "createdBy": "22222222-bbbb-4ccc-8ddd-eeeeffff0000"
  },
  "items": [],
  "payments": [{ "paymentMethod": "CASH", "amount": 5000 }]
}
```

---

## Waiting / open tickets (desktop)

Open tickets already keep:

- `staffId` — local desktop staff int (not auth UUID)
- `createdBy` / `updatedBy` — auth UUIDs from desktop audit

When the ticket is later finalized as a sale, map:

- ticket opener auth UUID → sale `opened_by` / `openedBy`
- cashier who posts → `performed_by_auth_id` / receipt `createdBy`

---

## Checklist for desktop

1. Persist **who opened the ticket** as an Instanvi auth UUID when the waiter starts the order.
2. On finalize, send that id as `opened_by` (or `openedBy` / `server_id` UUID).
3. Send the cashier as `performed_by_auth_id` (or `audit.createdBy`).
4. Never overwrite waiter with cashier; never use Vendor `salePerson` for staff.

Questions: wire against Potta staging after this lands on `feat/pos-books-service`.

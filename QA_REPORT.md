# CircuitBay — Comprehensive QA Audit Report

**Date:** 2026-12-27  
**Auditor:** Senior QA Engineer (Adversarial Testing)  
**Scope:** Full-stack — .NET 9 Backend + Next.js 16 Frontend

---

## Executive Summary

CircuitBay is in early development. The backend has a complete API surface (auth, catalog, cart, checkout, PC builder, alerts, B2B quotes, financing, RMA) but **zero automated tests**. The frontend is a scaffold with dead code — only a hero landing page renders; no pages consume the API. This report focuses on the backend, where all business logic lives.

**Critical findings:** 5 | **High:** 7 | **Medium:** 10 | **Low:** 6

---

## 1. Test Strategy

### 1.1 Test Pyramid

| Layer | Coverage Target | Current State |
|-------|----------------|---------------|
| Unit Tests | Services, validators, domain logic | **0 tests** |
| Integration Tests | Controllers → DB round-trips, auth | **0 tests** |
| API Tests | HTTP contract, status codes, auth | **0 tests** |
| E2E Tests | Checkout flow, webhook pipeline | **0 tests** |

### 1.2 Priority Order for Test Implementation

1. **Checkout flow** (highest revenue risk)
2. **Auth & token lifecycle** (security gate)
3. **Inventory reservation & concurrency** (data integrity)
4. **Webhook signature verification** (payment security)
5. **Catalog search & facets** (user-facing)
6. **PC Builder validation** (feature differentiator)

### 1.3 Recommended Stack

- **xUnit** + **FluentAssertions** for unit/integration
- **Testcontainers** (PostgreSQL) for integration DB
- **WebApplicationFactory** for in-process API tests
- **Playwright** for E2E when frontend exists

---

## 2. Findings — Ranked by Severity

### CRITICAL

#### C-1: Checkout endpoint has no `[Authorize]`

- **File:** `Api/Controllers/OrdersController.cs:23`
- **Issue:** `Checkout` action has no `[Authorize]` attribute. Any anonymous user can place orders, reserving inventory and creating orders with arbitrary data.
- **Impact:** Inventory depletion attacks, fraudulent orders, PII exposure.
- **SRS Trace:** Authentication requirement for order placement.
- **Fix:** Add `[Authorize(Policy = "RequireCustomer")]` or at minimum `[Authorize]`.

#### C-2: Cart merge has no authentication or rate limiting

- **File:** `Api/Controllers/CartController.cs`
- **Issue:** `POST /api/cart/merge` is fully unauthenticated and performs DB reads for every variant. An attacker can enumerate all variant IDs and their stock levels.
- **Impact:** Inventory data leakage, potential DoS via large cart payloads.

#### C-3: Race condition in inventory reservation

- **File:** `Infrastructure/Services/OrderService.cs:84-118`
- **Issue:** The checkout reads `AvailableQty` and updates `ReservedQty` without row-level locking (`SELECT FOR UPDATE`). Two concurrent checkouts for the same item can both see sufficient stock and both succeed, overselling the product. The `RowVersion` column on `InventoryItem` could catch this via optimistic concurrency, but `DbUpdateConcurrencyException` is never caught or retried.
- **Impact:** Overselling, negative inventory, fulfillment failures.
- **Fix:** Either use `SET ReservedQty = ReservedQty + @qty WHERE AvailableQty >= @qty` with raw SQL, or catch `DbUpdateConcurrencyException` and retry.

#### C-4: Order number collision risk

- **File:** `Infrastructure/Services/OrderService.cs:337-342`
- **Issue:** `GenerateOrderNumber()` uses `Random.Shared.Next(100000, 999999)` — only 900,000 possible values per day. By the birthday paradox, a 50% collision probability is reached at ~1,100 orders/day. The `OrderNumber` column has a unique index, so collisions cause unhandled `DbUpdateException` during checkout.
- **Impact:** Checkout failures at scale; unhandled exception leaks stack traces.
- **Fix:** Use a database sequence or GUID-based order number.

#### C-5: Financing endpoint accepts PII without authentication

- **File:** `Api/Controllers/FinancingController.cs:17`
- **Issue:** `POST /api/financing/apply` has no `[Authorize]`. It accepts `NationalId`, `MonthlyIncomeJod`, `EmployerName` — highly sensitive PII — from anonymous users. No input validation exists for the financing request.
- **Impact:** PII harvesting vector, spam applications, compliance risk.

---

### HIGH

#### H-1: Login returns 404 for wrong credentials

- **File:** `Infrastructure/Services/AuthService.cs:67-70`
- **Issue:** Both "user not found" and "wrong password" throw `NotFoundException("Invalid email or password")`, which the `GlobalExceptionHandler` maps to HTTP 404. Standard practice is 401 Unauthorized.
- **Impact:** Confuses API consumers; some clients may retry 404s differently than 401s. The consistent message is good (doesn't leak email existence), but the status code is wrong.

#### H-2: Register doesn't set auth cookies

- **File:** `Api/Controllers/AuthController.cs` (Register action)
- **Issue:** Login sets both `access_token` and `refresh_token` as HttpOnly cookies. Register only returns the access token in the JSON response body, without setting cookies. The user must login separately after registering.
- **Impact:** Broken post-registration UX; access token leaked in response body.

#### H-3: Access token leaked in response body

- **File:** `Infrastructure/Services/AuthService.cs:61`, `AuthDtos.cs`
- **Issue:** `AuthResponse` includes `AccessToken` in the JSON body AND it's set as an HttpOnly cookie. The JSON body exposure defeats the purpose of HttpOnly cookies (XSS protection).
- **Fix:** Remove `AccessToken` from the response body; rely solely on the cookie.

#### H-4: LIKE pattern injection in search

- **File:** `Infrastructure/Services/CatalogService.cs` (search methods)
- **Issue:** `EF.Functions.ILike(p.Name, $"%{trimmed}%")` — while EF parameterizes the value preventing SQL injection, special LIKE characters (`%`, `_`) in user input aren't escaped. A search for `%` returns all products; `_` matches any single character.
- **Impact:** Information disclosure, unexpected search results, potential performance degradation with crafted patterns.

#### H-5: Webhook uses hardcoded default secret

- **File:** `Infrastructure/Services/OrderService.cs:35`
- **Issue:** `_webhookSecret = config["Payment:WebhookSecret"] ?? "default-dev-secret"` — if the config key is missing, the secret falls back to a known value. No IP allowlist exists on the webhook endpoint.
- **Impact:** Anyone can forge payment webhooks to mark orders as paid.

#### H-6: RMA number collision (same as order number)

- **File:** `Infrastructure/Services/AccountService.cs:46`
- **Issue:** `$"RMA-{DateTime.UtcNow:yyMMdd}-{Random.Shared.Next(100000, 999999)}"` — same birthday-paradox collision risk as order numbers, without a unique constraint.
- **Impact:** RMA tracking failures, data integrity issues.

#### H-7: Alert endpoints lack authentication for write operations

- **File:** `Api/Controllers/AlertsController.cs:17-32`
- **Issue:** `POST /api/alerts/restock` and `POST /api/alerts/price-drop` have no `[Authorize]`. They read `userId` from claims, which will be null for anonymous users. The alert is created with `userId = null`, meaning anonymous users can create alerts and potentially receive notifications.
- **Impact:** Spam alert creation, potential email/notification abuse.

---

### MEDIUM

#### M-1: Coupon validation silently ignores failures

- **File:** `Infrastructure/Services/OrderService.cs:132-139`
- **Issue:** If a coupon is exhausted or below minimum order, the discount is silently set to 0 — the user sees no error message, their coupon code appears accepted but no discount is applied.

#### M-2: No rate limiting on any endpoint

- **File:** `Api/Program.cs`
- **Issue:** No rate limiting middleware is configured despite `AspNetCoreRateLimit` being referenced. Auth endpoints (login, register, password change) are especially vulnerable to brute force.

#### M-3: PC Builder `SaveBuild` doesn't validate component existence

- **File:** `Infrastructure/Services/PcBuilderService.cs:170-189`
- **Issue:** `SaveBuild` saves components without verifying that the referenced `VariantId`s exist. Invalid variant IDs are saved, causing errors when loading the build later.

#### M-4: GetOrder doesn't verify user ownership when userId is null

- **File:** `Infrastructure/Services/OrderService.cs:221`
- **Issue:** `if (userId != null && order.UserId != userId)` — when `userId` is null (unauthenticated, since checkout has no auth), any order is accessible. Combined with C-1, this means anyone can read any order by ID.

#### M-5: Refresh token not hashed in database

- **File:** `Infrastructure/Services/AuthService.cs:177-193`
- **Issue:** Refresh tokens are stored in plaintext. A database breach exposes all active refresh tokens.
- **Fix:** Store `SHA256(token)` in the DB, compare on lookup.

#### M-6: No pagination on list endpoints

- **Files:** `GetUserBuilds`, `GetUserOrders`, `GetUserAlerts`, `GetUserDevices`, `GetUserRmas`, `GetUserQuotes`
- **Issue:** All list endpoints return all records without pagination. A user with many orders/builds/alerts will cause large DB queries and responses.

#### M-7: Webhook doesn't use a DB transaction

- **File:** `Infrastructure/Services/OrderService.cs:238-316`
- **Issue:** `ProcessPaymentWebhookAsync` modifies the order, reservations, and inventory items across multiple SaveChanges calls without a transaction. A failure midway leaves data in an inconsistent state.

#### M-8: ShareCode collision on PC builds

- **File:** `Infrastructure/Services/PcBuilderService.cs:172`
- **Issue:** `Convert.ToHexString(RandomNumberGenerator.GetBytes(6)).ToLower()` = 12 hex chars = ~281 trillion combinations. Low collision risk in practice, but no uniqueness check or retry.

#### M-9: B2B Quote doesn't validate product/variant existence

- **File:** `Infrastructure/Services/AccountService.cs:82-83`
- **Issue:** Products are loaded but variants aren't validated. A quote item with a non-existent `VariantId` is saved without error.

#### M-10: CORS allows all methods and headers

- **File:** `Api/Program.cs:90-91`
- **Issue:** `.AllowAnyHeader().AllowAnyMethod()` is overly permissive. Should restrict to the methods and headers actually used.

---

### LOW

#### L-1: Swagger exposed in development without auth

- **File:** `Api/Program.cs:133-137`
- **Issue:** Swagger UI has no authentication gate. If accidentally deployed with `ASPNETCORE_ENVIRONMENT=Development`, the full API is documented publicly.

#### L-2: Auto-migration in development startup

- **File:** `Api/Program.cs:122-128`
- **Issue:** `await db.Database.MigrateAsync()` runs at startup in development. If a bad migration is committed, it auto-applies and is hard to roll back.

#### L-3: `AvailableQty` is a computed property, not a column

- **File:** `Domain/Entities/InventoryItem.cs` (assumed)
- **Issue:** `AvailableQty = OnHandQty - ReservedQty` is computed in-memory. It can't be used in DB-level constraints to prevent overselling.

#### L-4: No request size limits

- **File:** `Api/Program.cs`
- **Issue:** No explicit request body size limit. Large payloads to checkout (thousands of items) or cart merge could cause memory pressure.

#### L-5: Empty test project

- **File:** `tests/CircuitBay.Tests/`
- **Issue:** Test project exists but contains zero test files — only auto-generated boilerplate.

#### L-6: Frontend dead code

- **Files:** `frontend/src/lib/api/`, `frontend/src/stores/`
- **Issue:** API client, Zustand stores (cart, compare), and form utilities are written but never imported by any page component. Maintenance burden with no value.

---

## 3. Test Cases

### Unit Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| UT-001 | Checkout calculates subtotal from server-side prices | Variants exist in DB | Call `CheckoutAsync` with 2 items | Items with quantities [2, 3] | Subtotal = sum of (server price × qty), ignoring any client-sent price | P0 |
| UT-002 | Checkout applies percentage coupon correctly | Active coupon with 10% discount exists | Checkout with coupon code | Subtotal = 100 JOD, coupon = 10% | DiscountJod = 10.000, TotalJod = 90.000 + shipping | P0 |
| UT-003 | Checkout caps discount at MaxDiscountJod | Coupon: 50%, max 20 JOD | Checkout with 100 JOD subtotal | CouponCode = "BIG50" | DiscountJod = 20.000 (capped) | P0 |
| UT-004 | Checkout rejects insufficient stock | Variant has 2 available | Request 5 units | VariantId, Quantity = 5 | Throws ConflictException with "Insufficient stock" | P0 |
| UT-005 | Idempotency key returns existing order | Order already exists for key | Call Checkout with same key | Same idempotency key | Returns existing order, no new order created | P0 |
| UT-006 | Free shipping above threshold | Subtotal >= 100 JOD | Calculate shipping for AmmanStandard | subtotal = 150 JOD | ShippingJod = 0 | P1 |
| UT-007 | Shipping fee below threshold | Subtotal < 100 JOD | Calculate shipping for AmmanStandard | subtotal = 50 JOD | ShippingJod = 3.500 | P1 |
| UT-008 | In-store pickup always free | Any subtotal | Calculate shipping for InStorePickup | subtotal = 10 JOD | ShippingJod = 0 | P1 |
| UT-009 | Coupon exhausted is silently ignored | Coupon with UsedCount >= MaxUsageCount | Checkout with exhausted coupon | CouponCode = "USED" | DiscountJod = 0, no error thrown | P1 |
| UT-010 | PC Builder: CPU-mobo socket mismatch | CPU with LGA1700, Mobo with AM5 | Validate build | Components with mismatched sockets | issues contains error for CPU slot | P1 |
| UT-011 | PC Builder: PSU insufficient wattage | CPU TDP 125W, GPU TDP 350W | Validate build | PSU = 500W | Error: recommended minimum 594W | P1 |
| UT-012 | PC Builder: RAM generation mismatch | DDR5 RAM, DDR4 motherboard | Validate build | Mixed generations | Error for RAM slot | P1 |
| UT-013 | Register with duplicate email | User with email already exists | Call RegisterAsync | Same email | Throws ConflictException | P0 |
| UT-014 | Login with wrong password | User exists | Call LoginAsync | Wrong password | Throws NotFoundException (should be 401) | P0 |
| UT-015 | Refresh token rotation | Valid refresh token exists | Call RefreshAsync | Valid refresh token | Old token revoked, new token returned | P0 |
| UT-016 | Expired refresh token rejected | Token with past ExpiresAt | Call RefreshAsync | Expired token | Throws ConflictException | P0 |
| UT-017 | Webhook signature verification | Valid HMAC secret | Process webhook with wrong sig | Tampered signature | Throws UnauthorizedAccessException | P0 |
| UT-018 | Webhook marks order as paid | Order exists, status Pending | Webhook with status "paid" | Valid signature, status = "paid" | Order.PaymentStatus = Paid, Status = Confirmed | P0 |
| UT-019 | Webhook idempotency on same PaymentReference | Order already paid | Webhook with same ref | Same PaymentReference | No state change, returns silently | P1 |
| UT-020 | RMA rejected for expired warranty | Device warranty expired | CreateRmaAsync | DeviceId with past WarrantyExpiresAt | Throws ConflictException | P1 |

### Integration Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| IT-001 | Full checkout round-trip | Seeded products/variants/inventory | POST /api/orders/checkout | Valid checkout request | 201, order in DB, inventory reserved | P0 |
| IT-002 | Checkout → Webhook → Inventory deducted | Order created | POST checkout, then POST webhook | Valid order, then paid webhook | Inventory.OnHandQty decreased, ReservedQty released | P0 |
| IT-003 | Register → Login → Access protected endpoint | None | POST register, POST login, GET /api/orders | Valid credentials | Register: 200, Login: 200 with cookies, Orders: 200 | P0 |
| IT-004 | Expired reservation cleaned up | Reservation with past ExpiresAt | Wait for cleanup job or trigger manually | Expired reservation | Reservation removed, ReservedQty restored | P1 |
| IT-005 | Category tree returns hierarchical data | Seeded categories with parent-child | GET /api/categories/tree | None | Nested tree structure with children | P1 |
| IT-006 | Search with facets returns correct counts | Seeded products with brands/categories | GET /api/products?search=ryzen | Search term | Products filtered, facets with accurate counts | P1 |

### API Tests (Contract/Status Code)

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| API-001 | Checkout without auth returns 401 | None (after C-1 fix) | POST /api/orders/checkout | No auth cookie | 401 Unauthorized | P0 |
| API-002 | GetMyOrders without auth returns 401 | None | GET /api/orders | No auth cookie | 401 Unauthorized | P0 |
| API-003 | Invalid checkout body returns 422 | Authenticated | POST /api/orders/checkout | Empty items array | 422 with validation errors | P0 |
| API-004 | Product not found returns 404 | None | GET /api/products/nonexistent-slug | Bad slug | 404 | P1 |
| API-005 | B2B quotes require B2B role | Customer role user | POST /api/quotes | Customer auth | 403 Forbidden | P1 |
| API-006 | Checkout with malformed idempotency key | None | POST /api/orders/checkout | Header: "not-a-guid" | 400 Bad Request | P1 |
| API-007 | Webhook with invalid signature returns 401 | None | POST /api/webhooks/payment | Bad signature | 401 Unauthorized | P0 |
| API-008 | Register with invalid email returns 422 | None | POST /api/auth/register | email = "notanemail" | Validation error | P1 |

### Negative / Edge-Case Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| NEG-001 | Checkout with 0 quantity item | Auth + valid variant | POST checkout | Quantity = 0 | Validation error | P0 |
| NEG-002 | Checkout with negative quantity | Auth + valid variant | POST checkout | Quantity = -1 | Validation error | P0 |
| NEG-003 | Checkout with nonexistent variant ID | Auth | POST checkout | VariantId = 999999 | 404 NotFoundException | P0 |
| NEG-004 | Search with LIKE wildcards | Products seeded | GET /api/search/suggest?q=% | q = "%" | Should NOT return all products | P1 |
| NEG-005 | PC Builder validate with empty components | None | POST /api/pc-builder/validate | Components = [] | 400 Bad Request | P1 |
| NEG-006 | Save build with nonexistent variant | None | POST /api/pc-builder/builds | VariantId = 999999 | Error (currently succeeds — bug) | P1 |
| NEG-007 | Concurrent checkouts for last item | 1 unit of variant available | 2 parallel POST /api/orders/checkout | Both request 1 unit | Exactly one succeeds, one fails (currently both may succeed — bug) | P0 |
| NEG-008 | Checkout with same idempotency key, different body | Existing order for key | POST with different items but same key | Same key, different items | Returns existing order (idempotent) | P1 |
| NEG-009 | Register with 1-char password | None | POST /api/auth/register | Password = "a" | Validation error from Identity | P1 |
| NEG-010 | Webhook replay attack | Order already paid | Same webhook payload sent twice | Identical payload | No state change on second call | P1 |
| NEG-011 | Cart merge with 10,000 items | None | POST /api/cart/merge | 10,000 line items | Should reject or limit (currently unbounded) | P2 |
| NEG-012 | Financing with negative income | None | POST /api/financing/apply | MonthlyIncomeJod = -1000 | Validation error (currently none) | P1 |

### E2E Tests (when frontend is complete)

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| E2E-001 | Guest browsing → Register → Checkout | Running full stack | Browse products, register, add to cart, checkout | Valid user data, product, payment | Order confirmation page | P0 |
| E2E-002 | Arabic locale RTL layout | Running frontend | Switch to /ar | None | RTL layout, Arabic text, correct font | P1 |
| E2E-003 | PC Builder → Validate → Save → Share | Running full stack | Select components, validate, save, copy share link | Compatible components | Shareable build URL works for anonymous users | P1 |
| E2E-004 | B2B quote request flow | B2B user logged in | Submit quote request | Company details, product list | Quote saved, visible in account | P2 |

### Regression Tests

| Test ID | Scenario | Covers Finding | Priority |
|---------|----------|---------------|----------|
| REG-001 | Checkout requires authentication | C-1 fix | P0 |
| REG-002 | Login returns 401 not 404 | H-1 fix | P0 |
| REG-003 | Concurrent checkouts don't oversell | C-3 fix | P0 |
| REG-004 | Webhook rejects invalid signatures | H-5 fix | P0 |
| REG-005 | Coupon failure returns error to user | M-1 fix | P1 |

### Acceptance Tests

| Test ID | Scenario | SRS Requirement | Acceptance Criteria | Priority |
|---------|----------|----------------|---------------------|----------|
| ACC-001 | Customer can place an order | Order placement | Order created, inventory reserved, confirmation returned | P0 |
| ACC-002 | Payment webhook updates order status | Payment integration | Order transitions to Confirmed on successful payment | P0 |
| ACC-003 | Expired reservations are released | Inventory management | After 15 min, reserved stock returns to available pool | P0 |
| ACC-004 | PC Builder validates compatibility | PC Builder feature | Socket mismatch, PSU insufficiency, RAM generation errors detected | P1 |
| ACC-005 | Coupon reduces order total | Promotional pricing | Valid coupon reduces total; expired/exhausted coupon is rejected | P1 |
| ACC-006 | B2B users can request quotes | B2B workflow | Quote saved with line items, visible in account | P2 |
| ACC-007 | RMA only for in-warranty devices | Post-purchase support | Expired warranty throws error; active warranty creates RMA | P1 |

---

## 4. Highest-Risk Areas — Fix Priority

### Fix Immediately (before any real traffic)

1. **C-1: Add `[Authorize]` to Checkout** — This is the most dangerous finding. Any anonymous user can place orders, deplete inventory, and access order data. One attribute addition.

2. **C-3: Fix inventory race condition** — Add `DbUpdateConcurrencyException` handling with retry, or use raw SQL for atomic inventory updates. Without this, overselling is guaranteed under concurrent load.

3. **C-5: Add `[Authorize]` to Financing** — Accepts national IDs and income data from anonymous users. Compliance and legal liability.

4. **H-5: Remove default webhook secret** — Change to `?? throw new InvalidOperationException("Payment:WebhookSecret is required")`. Add IP allowlist for the payment provider.

5. **C-4 + H-6: Fix order/RMA number generation** — Replace `Random.Shared.Next()` with a DB sequence or atomic counter.

### Fix Before Beta

6. **H-1: Return 401 from login, not 404** — Replace `NotFoundException` with a proper `UnauthorizedAccessException` or custom exception.

7. **H-3: Remove access token from response body** — The cookie-based approach is correct; the body exposure undoes it.

8. **M-1: Return error for invalid coupons** — Users must know their coupon wasn't applied.

9. **M-2: Add rate limiting** — At minimum on auth endpoints (login, register, password change).

10. **C-2: Secure cart merge** — Add rate limiting and optional auth. Validate payload size.

### Fix Before Production

11. **H-4: Escape LIKE wildcards** — Add `.Replace("%", "\\%").Replace("_", "\\_")` before the LIKE query.

12. **M-5: Hash refresh tokens** — Store SHA256 hash, compare on lookup.

13. **M-6: Add pagination** — All list endpoints need `skip`/`take` parameters.

14. **M-7: Wrap webhook processing in a transaction.**

15. **H-7: Add `[Authorize]` to alert creation endpoints.**

---

## 5. Architecture & Design Observations

- **Clean Architecture adherence** is good: Domain has no framework dependencies, Application defines interfaces, Infrastructure implements them.
- **No unit of work pattern** — services call `SaveChangesAsync` multiple times in a single operation (e.g., checkout saves order, then saves reservations in separate calls).
- **No CQRS or MediatR** — all logic is in service classes. Fine for current scale.
- **Missing: Admin endpoints** — no way to manage products, orders, inventory, users via API. Everything is seeded.
- **Missing: Email/notification service** — alerts are created but never sent.
- **Missing: Image upload pipeline** — MinIO is configured in Docker but no upload service exists.
- **Frontend-backend integration: 0%** — the Next.js app has API client code that's never called from any component.

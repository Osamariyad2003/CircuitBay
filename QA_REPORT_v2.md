# CircuitBay — Comprehensive QA Audit Report v2

**Date:** 2026-12-27
**Auditor:** Senior QA Engineer (Adversarial Testing)
**Scope:** Full-stack — .NET 9 Backend + Next.js Frontend
**Methodology:** Code review, adversarial analysis, boundary testing, architecture analysis

---

## Executive Summary

CircuitBay is a Jordanian e-commerce platform for electronics with a .NET 9 API backend and Next.js 16 frontend. The backend has a complete API surface (auth, catalog, cart, checkout, PC builder, alerts, B2B quotes, financing, RMA) but **zero automated tests**. The frontend has pages for all features but **the checkout page is a fake** — it generates a client-side order number via `Date.now()` and never calls the backend API. Several critical findings from the v1 audit have been partially fixed (checkout now has `[Authorize]`, financing now has `[Authorize]`, alert creation now requires auth, order number generation improved to hex-based) but significant issues remain.

**Critical findings:** 4 | **High:** 8 | **Medium:** 11 | **Low:** 7

---

## 1. Test Strategy

### 1.1 Test Pyramid

| Layer | Coverage Target | Current State |
|-------|----------------|---------------|
| Unit Tests | Services, validators, domain logic | **0 tests** |
| Integration Tests | Controllers → DB round-trips, auth | **0 tests** |
| API Tests | HTTP contract, status codes, auth | **0 tests** |
| E2E Tests | Checkout flow, webhook pipeline | **0 tests** |
| Frontend Tests | Component rendering, store logic | **0 tests** |

### 1.2 Priority Order for Test Implementation

1. **Checkout flow** (highest revenue risk — AND the frontend doesn't even call the API)
2. **Auth & token lifecycle** (security gate)
3. **Inventory reservation & concurrency** (data integrity)
4. **Webhook signature verification** (payment security)
5. **Frontend-Backend integration** (checkout, auth, cart — currently disconnected)
6. **PC Builder validation** (feature differentiator)

### 1.3 Recommended Stack

- **xUnit** + **FluentAssertions** for unit/integration
- **Testcontainers** (PostgreSQL) for integration DB
- **WebApplicationFactory** for in-process API tests
- **Playwright** for E2E when frontend is connected
- **Vitest** + **React Testing Library** for frontend stores/components

---

## 2. Findings — Ranked by Severity

### CRITICAL

#### C-1: Frontend checkout is completely fake — never calls backend API

| Field | Value |
|-------|-------|
| **Test ID** | C-1 |
| **File** | `frontend/src/app/[locale]/checkout/page.tsx:105-119` |
| **Scenario** | User completes checkout on frontend |
| **Preconditions** | Items in cart, user at checkout page |
| **Steps** | Fill shipping, select payment, click "Place Order" |
| **Input** | Any cart contents |
| **Expected Result** | Backend API called, real order created, inventory reserved |
| **Actual Result** | Frontend generates fake order number via `Date.now().toString(36)`, waits 1.5s via `setTimeout`, shows "success" — no API call, no order in database, cart cleared |
| **Impact** | Zero revenue. Users think they ordered; nothing happened. Inventory untouched. |
| **Priority** | P0 — BLOCKER |
| **SRS Trace** | Order placement, payment processing |

#### C-2: Race condition in inventory reservation still exploitable

| Field | Value |
|-------|-------|
| **Test ID** | C-2 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/OrderService.cs:54-67` |
| **Scenario** | Two concurrent checkouts for the last unit of a product |
| **Preconditions** | Variant with 1 unit available |
| **Steps** | Send 2 simultaneous POST /api/orders/checkout for the same variant, qty=1 |
| **Input** | Same variantId, quantity=1 from two requests |
| **Expected Result** | Exactly one succeeds, one fails with stock error |
| **Actual Result** | The retry-on-`DbUpdateConcurrencyException` was added (good), but inventory items use EF's `RowVersion` for concurrency. The variant's `InventoryItems` are loaded eagerly, modified in memory, and saved. If two requests read the same `RowVersion`, one gets a concurrency exception — BUT the retry clears the change tracker and re-executes the entire method, which re-reads from DB. This is better than before, but: (a) no `SELECT FOR UPDATE` / pessimistic lock, (b) if 3+ concurrent requests exceed MaxConcurrencyRetries=3, the user gets an opaque "concurrent inventory changes" error instead of a clear "out of stock", (c) the error doesn't tell them to retry |
| **Impact** | Under heavy concurrent load (flash sales), overselling can still occur if retries exhaust. |
| **Priority** | P0 |
| **SRS Trace** | Inventory management, stock accuracy |

#### C-3: Webhook uses hardcoded default secret in production fallback

| Field | Value |
|-------|-------|
| **Test ID** | C-3 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/OrderService.cs:35` |
| **Scenario** | Payment webhook forgery |
| **Preconditions** | `Payment:WebhookSecret` config key missing (common in misconfigured deploys) |
| **Steps** | Send POST /api/webhooks/payment with signature computed using "default-dev-secret" |
| **Input** | Forged webhook payload with HMAC using known default secret |
| **Expected Result** | Webhook rejected — secret should be required, not defaulted |
| **Actual Result** | Webhook accepted; order marked as paid without actual payment |
| **Impact** | Fraud — anyone can mark any order as paid. Goods shipped without payment. |
| **Priority** | P0 |
| **SRS Trace** | Payment security, webhook verification |

#### C-4: Login returns HTTP 404 for invalid credentials instead of 401

| Field | Value |
|-------|-------|
| **Test ID** | C-4 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/AuthService.cs:67-70` |
| **Scenario** | User enters wrong password |
| **Preconditions** | User account exists |
| **Steps** | POST /api/auth/login with wrong password |
| **Input** | Valid email, wrong password |
| **Expected Result** | HTTP 401 Unauthorized |
| **Actual Result** | `NotFoundException("Invalid email or password")` → mapped to HTTP 404 by GlobalExceptionHandler |
| **Impact** | Incorrect HTTP semantics. API consumers handle 404 differently from 401. Frontend `auth.store.ts` catches generic errors but can't distinguish auth failure from missing endpoint. Automated tools may retry 404s, not 401s. |
| **Priority** | P0 |
| **SRS Trace** | Authentication |

---

### HIGH

#### H-1: Register does not set auth cookies — broken post-registration flow

| Field | Value |
|-------|-------|
| **Test ID** | H-1 |
| **File** | `backend/src/CircuitBay.Api/Controllers/AuthController.cs:31-42` |
| **Scenario** | User registers and expects to be logged in |
| **Preconditions** | None |
| **Steps** | POST /api/auth/register with valid data |
| **Input** | Email, password, fullName |
| **Expected Result** | User registered AND logged in (cookies set), like Login does |
| **Actual Result** | User registered. AccessToken returned in JSON body but NO cookies set. User must login separately. |
| **Impact** | Broken UX. Frontend `auth.store.ts` register() doesn't even parse the token from the response — it just calls the API and returns void. User must manually navigate to login after register. |
| **Priority** | P1 |
| **SRS Trace** | User registration flow |

#### H-2: Access token leaked in response body alongside HttpOnly cookie

| Field | Value |
|-------|-------|
| **Test ID** | H-2 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/AuthService.cs:61`, `AuthController.cs:58` |
| **Scenario** | Login response body contains access token |
| **Preconditions** | None |
| **Steps** | POST /api/auth/login |
| **Input** | Valid credentials |
| **Expected Result** | Token in HttpOnly cookie only |
| **Actual Result** | `AuthResponse` includes `AccessToken` in JSON body AND cookie. The body exposure via XSS defeats HttpOnly purpose. |
| **Impact** | XSS can steal the access token from the response body even though the cookie is HttpOnly |
| **Priority** | P1 |
| **SRS Trace** | Authentication security |

#### H-3: LIKE pattern injection in search — `%` returns all products

| Field | Value |
|-------|-------|
| **Test ID** | H-3 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/CatalogService.cs:62-63, 119-122` |
| **Scenario** | User searches with SQL LIKE wildcards |
| **Preconditions** | Products in database |
| **Steps** | GET /api/search/suggest?q=% or GET /api/products?search=_ |
| **Input** | q=`%` or q=`_` |
| **Expected Result** | Treated as literal characters, minimal results |
| **Actual Result** | `%` matches everything (returns all products), `_` matches any single character. `EF.Functions.ILike(p.Name, $"%{trimmed}%")` does not escape LIKE metacharacters. |
| **Impact** | Information disclosure (enumerate entire catalog), performance degradation with crafted patterns |
| **Priority** | P1 |
| **SRS Trace** | Search functionality |

#### H-4: Refresh tokens stored in plaintext in database

| Field | Value |
|-------|-------|
| **Test ID** | H-4 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/AuthService.cs:177-193` |
| **Scenario** | Database breach |
| **Preconditions** | Attacker gains read access to RefreshTokens table |
| **Steps** | SELECT * FROM RefreshTokens WHERE RevokedAt IS NULL |
| **Input** | N/A |
| **Expected Result** | Tokens hashed, unusable even if stolen |
| **Actual Result** | Plaintext tokens. Attacker can impersonate any user by using their refresh token to get new access tokens. |
| **Impact** | Full account takeover for all users on DB breach |
| **Priority** | P1 |
| **SRS Trace** | Token security |

#### H-5: Cart merge exposes inventory levels and skips invalid variants silently

| Field | Value |
|-------|-------|
| **Test ID** | H-5 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/InventoryService.cs:21-57` |
| **Scenario** | Attacker probes stock levels via cart merge |
| **Preconditions** | None — endpoint is unauthenticated |
| **Steps** | POST /api/cart/merge with incrementing variantIds |
| **Input** | `{"items": [{"variantId": 1, "quantity": 99999}]}` |
| **Expected Result** | Stock levels hidden; invalid variants return error |
| **Actual Result** | Response includes `availableQty` for every valid variant. Invalid variantIds silently skipped (line 36). Line 39: when `totalAvailable <= 0`, the requested quantity is used as-is (`qty = item.Quantity`), meaning out-of-stock items get the full requested quantity — a misleading "in cart" state. |
| **Impact** | Competitor intelligence (stock levels), misleading UX for out-of-stock items |
| **Priority** | P1 |
| **SRS Trace** | Cart functionality, inventory privacy |

#### H-6: Coupon validation silently ignores failures — user thinks coupon applied

| Field | Value |
|-------|-------|
| **Test ID** | H-6 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/OrderService.cs:155-163` |
| **Scenario** | User applies exhausted or below-minimum coupon |
| **Preconditions** | Coupon with MaxUsageCount reached, or order below MinOrderJod |
| **Steps** | POST /api/orders/checkout with CouponCode |
| **Input** | Valid-looking but exhausted coupon code |
| **Expected Result** | Error message: "Coupon exhausted" or "Minimum order not met" |
| **Actual Result** | Discount silently set to 0. Response shows DiscountJod=0 but no error. User's coupon "accepted" with no discount. CouponCode appears in order. |
| **Impact** | Customer complaints, support tickets, trust erosion |
| **Priority** | P1 |
| **SRS Trace** | Coupon/promotional pricing |

#### H-7: Frontend-Backend API contract mismatch in checkout

| Field | Value |
|-------|-------|
| **Test ID** | H-7 |
| **File** | `frontend/src/lib/api/services.ts:73-78` vs `backend CheckoutRequest` |
| **Scenario** | Frontend attempts to call checkout API (when fixed) |
| **Preconditions** | Frontend checkout connected to backend |
| **Steps** | Compare frontend checkout payload with backend DTO |
| **Input** | Frontend sends `{shippingAddressId, paymentMethod, idempotencyKey}` |
| **Expected Result** | Payload matches backend CheckoutRequest |
| **Actual Result** | Backend expects: `Items[]`, `CustomerName`, `Email`, `Phone`, `Address`, `City`, `DeliveryZone`, `PaymentMethod`, `CouponCode`, `Notes`. Frontend sends: `shippingAddressId`, `paymentMethod`, `idempotencyKey`. Completely different schemas. |
| **Impact** | Even after connecting frontend checkout to API, it will fail with 422 validation errors. Frontend also uses `50 JOD` free shipping threshold (line 47 of checkout page) while backend uses `100 JOD` (OrderService.cs:21). |
| **Priority** | P1 |
| **SRS Trace** | Checkout integration |

#### H-8: No rate limiting on any endpoint

| Field | Value |
|-------|-------|
| **Test ID** | H-8 |
| **File** | `backend/src/CircuitBay.Api/Program.cs` |
| **Scenario** | Brute force login, DoS on checkout |
| **Preconditions** | None |
| **Steps** | Rapid-fire requests to POST /api/auth/login |
| **Input** | Thousands of login attempts |
| **Expected Result** | Rate limited after N attempts |
| **Actual Result** | Unlimited attempts. No `AspNetCoreRateLimit` or `System.Threading.RateLimiting` configured. |
| **Impact** | Credential brute-forcing, inventory reservation DoS, alert spam |
| **Priority** | P1 |
| **SRS Trace** | Security, availability |

---

### MEDIUM

#### M-1: PC Builder SaveBuild doesn't validate component existence

| Field | Value |
|-------|-------|
| **Test ID** | M-1 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/PcBuilderService.cs:170-189` |
| **Scenario** | Save build with nonexistent variant IDs |
| **Steps** | POST /api/pc-builder/builds with VariantId=999999 |
| **Expected Result** | Validation error |
| **Actual Result** | Saved to DB. FK constraint may catch it, or if FK is deferred, it succeeds silently. LoadBuildDtoAsync later throws NullReferenceException on `c.Variant.Sku` (line 231) because the Include'd Variant is null. |
| **Priority** | P2 |

#### M-2: B2B Quote doesn't validate variant existence

| Field | Value |
|-------|-------|
| **Test ID** | M-2 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/AccountService.cs:82-83` |
| **Scenario** | Create quote with invalid VariantId |
| **Steps** | POST /api/quotes with nonexistent VariantId |
| **Expected Result** | Validation error |
| **Actual Result** | Products loaded by ProductId but VariantId not checked. Quote saved with invalid variant references. |
| **Priority** | P2 |

#### M-3: Webhook processing not wrapped in a database transaction

| Field | Value |
|-------|-------|
| **Test ID** | M-3 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/OrderService.cs:263-341` |
| **Scenario** | Webhook processing fails midway |
| **Steps** | Send webhook; simulate DB failure after order status update but before reservation processing |
| **Expected Result** | All changes rolled back atomically |
| **Actual Result** | Single `SaveChangesAsync` at line 338 covers all changes in the DbContext, but: N+1 queries for each reservation's inventory item (lines 306-308 and 326-328), and if any individual `FirstOrDefaultAsync` fails, the exception propagates without rolling back changes already tracked. |
| **Priority** | P2 |

#### M-4: Reservation cleanup job has no transaction — partial failures corrupt inventory

| Field | Value |
|-------|-------|
| **Test ID** | M-4 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/InventoryService.cs:59-96` |
| **Scenario** | Cleanup job processes 50 expired reservations, fails on #25 |
| **Steps** | Multiple expired reservations exist. SaveChangesAsync fails partway. |
| **Expected Result** | All-or-nothing: either all reservations released or none |
| **Actual Result** | Single SaveChangesAsync at end, but all expired reservations loaded and modified in memory. If the save fails, the EF change tracker has 25 processed items; a retry would re-process them. No batching for large numbers of expired reservations. |
| **Priority** | P2 |

#### M-5: CORS allows all methods and headers

| Field | Value |
|-------|-------|
| **Test ID** | M-5 |
| **File** | `backend/src/CircuitBay.Api/Program.cs` |
| **Scenario** | Overly permissive CORS |
| **Steps** | Send OPTIONS preflight with unusual method (DELETE, PATCH) |
| **Expected Result** | Only GET, POST, PUT allowed |
| **Actual Result** | `.AllowAnyHeader().AllowAnyMethod()` — all methods and headers permitted |
| **Priority** | P2 |

#### M-6: No pagination on user list endpoints

| Field | Value |
|-------|-------|
| **Test ID** | M-6 |
| **Files** | GetUserBuilds, GetUserOrders, GetUserAlerts, GetUserDevices, GetUserRmas, GetUserQuotes |
| **Scenario** | User with 1000+ orders calls GET /api/orders |
| **Steps** | Accumulate many records, then list |
| **Expected Result** | Paginated response |
| **Actual Result** | All records returned. Memory pressure, slow responses, potential timeouts. |
| **Priority** | P2 |

#### M-7: Frontend auth store persists user in localStorage — stale auth state

| Field | Value |
|-------|-------|
| **Test ID** | M-7 |
| **File** | `frontend/src/store/auth.store.ts:67` |
| **Scenario** | User session expires server-side but frontend still shows logged in |
| **Steps** | Login, close browser, wait for token expiry, reopen |
| **Expected Result** | Frontend checks token validity on load |
| **Actual Result** | Zustand persist stores `{user}` in localStorage. On reload, user appears logged in. No token validation on hydration. `fetchProfile()` exists but nothing calls it on app init. First API call will fail with 401, confusing the user. |
| **Priority** | P2 |

#### M-8: Frontend cart uses client-side prices — price manipulation possible

| Field | Value |
|-------|-------|
| **Test ID** | M-8 |
| **File** | `frontend/src/store/cart.store.ts:9-13` |
| **Scenario** | User manipulates localStorage to change prices |
| **Steps** | Open DevTools → Application → localStorage → edit circuitbay-cart → change priceJod |
| **Expected Result** | Server-side prices used for checkout |
| **Actual Result** | Backend correctly ignores client prices at checkout (uses `variant.PriceJod`). BUT the frontend shows manipulated prices throughout cart/checkout UI, creating confusion. The cart merge API returns server prices (`UnitPriceJod: variant.PriceJod`), but the frontend cart store doesn't update from merge responses — it's a pure client-side store. |
| **Priority** | P2 |

#### M-9: Inquiry endpoint allows anonymous spam

| Field | Value |
|-------|-------|
| **Test ID** | M-9 |
| **File** | `backend/src/CircuitBay.Api/Controllers/InquiriesController.cs:17-24` |
| **Scenario** | Spam bot sends thousands of inquiries |
| **Steps** | POST /api/inquiries with no auth, repeatedly |
| **Expected Result** | Rate limited or requires auth |
| **Actual Result** | No `[Authorize]`, no rate limit, no CAPTCHA. userId from claims is null for anonymous users. |
| **Priority** | P2 |

#### M-10: Spec facet computation loads all variant specs into memory

| Field | Value |
|-------|-------|
| **Test ID** | M-10 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/CatalogService.cs:343-383` |
| **Scenario** | Product listing with many products |
| **Steps** | GET /api/products (large catalog) |
| **Expected Result** | Facets computed at DB level |
| **Actual Result** | `BuildSpecFacetsAsync` calls `.ToListAsync()` on all variant specs (line 350), loading them all into memory. For a catalog with 10K variants, each with 20 specs, this is 200K dictionary entries in memory per request. Should use raw SQL aggregation. |
| **Priority** | P2 |

#### M-11: PC Builder GetUserBuilds has N+1 query problem

| Field | Value |
|-------|-------|
| **Test ID** | M-11 |
| **File** | `backend/src/CircuitBay.Infrastructure/Services/PcBuilderService.cs:203-218` |
| **Scenario** | User with many saved builds |
| **Steps** | GET /api/pc-builder/builds (user has 20 builds) |
| **Expected Result** | Single query or batched |
| **Actual Result** | Gets list of IDs, then calls `LoadBuildDtoAsync` in a foreach loop — one query per build. 20 builds = 20 separate DB round-trips. |
| **Priority** | P2 |

---

### LOW

#### L-1: Swagger exposed in development without auth

| Field | Value |
|-------|-------|
| **Test ID** | L-1 |
| **File** | `backend/src/CircuitBay.Api/Program.cs` |
| **Impact** | Full API documentation publicly accessible if deployed with Development env |
| **Priority** | P3 |

#### L-2: Auto-migration at startup

| Field | Value |
|-------|-------|
| **Test ID** | L-2 |
| **File** | `backend/src/CircuitBay.Api/Program.cs` |
| **Impact** | Bad migration auto-applies and is hard to roll back |
| **Priority** | P3 |

#### L-3: JWT secret in appsettings.json (non-dev)

| Field | Value |
|-------|-------|
| **Test ID** | L-3 |
| **File** | `backend/src/CircuitBay.Api/appsettings.json:12` |
| **Impact** | `CircuitBayDev2024SuperSecretKeyThatIsAtLeast64CharsLongForHMACSHA512!` is in source control. If `appsettings.json` is used in production (should be overridden but might not be), all tokens can be forged. |
| **Priority** | P3 |

#### L-4: Docker-compose exposes database credentials in environment

| Field | Value |
|-------|-------|
| **Test ID** | L-4 |
| **File** | `docker-compose.yml:5-7, 59` |
| **Impact** | Default passwords (`circuitbay_dev_2024`, `circuitbay_minio_2024`) and JWT default `CHANGE_ME_TO_A_64_CHAR_RANDOM_STRING` in compose file. `.env` override exists but defaults are weak. |
| **Priority** | P3 |

#### L-5: Empty test project

| Field | Value |
|-------|-------|
| **Test ID** | L-5 |
| **File** | `backend/tests/CircuitBay.Tests/` |
| **Impact** | Zero test files. CI can't catch regressions. |
| **Priority** | P3 |

#### L-6: Frontend dead code and unused API client

| Field | Value |
|-------|-------|
| **Test ID** | L-6 |
| **Files** | `frontend/src/lib/api/services.ts`, cart/wishlist/compare stores |
| **Impact** | API client written but checkout page doesn't use it. `cartApi.get()` and `cartApi.clear()` point to nonexistent endpoints. |
| **Priority** | P3 |

#### L-7: No request body size limits

| Field | Value |
|-------|-------|
| **Test ID** | L-7 |
| **File** | `backend/src/CircuitBay.Api/Program.cs` |
| **Impact** | CartController limits to 50 items (good), but checkout has no explicit cap (FluentValidation has no Items count limit). A checkout with 50 items × 50 qty each = 2500 units processed in one request. |
| **Priority** | P3 |

---

## 3. Test Cases

### Unit Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| UT-001 | Checkout calculates subtotal from server-side prices | Variants exist in DB | Call `CheckoutAsync` with 2 items | Items with quantities [2, 3] | Subtotal = sum of (server price × qty), ignoring any client-sent price | P0 |
| UT-002 | Checkout applies percentage coupon correctly | Active coupon with 10% discount | Checkout with coupon code | Subtotal = 100 JOD, coupon = 10% | DiscountJod = 10.000, TotalJod = 90.000 + shipping | P0 |
| UT-003 | Checkout caps discount at MaxDiscountJod | Coupon: 50%, max 20 JOD | Checkout with 100 JOD subtotal | CouponCode = "BIG50" | DiscountJod = 20.000 (capped) | P0 |
| UT-004 | Checkout rejects insufficient stock | Variant has 2 available | Request 5 units | VariantId, Quantity = 5 | Throws ConflictException with "Insufficient stock" | P0 |
| UT-005 | Idempotency key returns existing order | Order already exists for key | Call Checkout with same key | Same idempotency key | Returns existing order, no new order created | P0 |
| UT-006 | Free shipping above threshold | Subtotal >= 100 JOD | Calculate shipping for AmmanStandard | subtotal = 150 JOD | ShippingJod = 0 | P1 |
| UT-007 | Shipping fee below threshold | Subtotal < 100 JOD | Calculate shipping for AmmanStandard | subtotal = 50 JOD | ShippingJod = 3.500 | P1 |
| UT-008 | In-store pickup always free | Any subtotal | Calculate shipping for InStorePickup | subtotal = 10 JOD | ShippingJod = 0 | P1 |
| UT-009 | Exhausted coupon should return error (not silently ignore) | Coupon with UsedCount >= MaxUsageCount | Checkout with exhausted coupon | CouponCode = "USED" | Throws or returns validation error (currently silently sets discount=0 — BUG) | P1 |
| UT-010 | PC Builder: CPU-mobo socket mismatch | CPU with LGA1700, Mobo with AM5 | Validate build | Components with mismatched sockets | issues contains error for CPU slot | P1 |
| UT-011 | PC Builder: PSU insufficient wattage | CPU TDP 125W, GPU TDP 350W | Validate build | PSU = 500W | Error: recommended minimum 594W | P1 |
| UT-012 | PC Builder: RAM generation mismatch | DDR5 RAM, DDR4 motherboard | Validate build | Mixed generations | Error for RAM slot | P1 |
| UT-013 | Register with duplicate email | User with email already exists | Call RegisterAsync | Same email | Throws ConflictException | P0 |
| UT-014 | Login with wrong password returns appropriate error | User exists | Call LoginAsync | Wrong password | Should throw auth-specific exception (currently throws NotFoundException — BUG) | P0 |
| UT-015 | Refresh token rotation | Valid refresh token exists | Call RefreshAsync | Valid refresh token | Old token revoked, new token returned | P0 |
| UT-016 | Expired refresh token rejected | Token with past ExpiresAt | Call RefreshAsync | Expired token | Throws ConflictException | P0 |
| UT-017 | Webhook signature verification | Valid HMAC secret | Process webhook with wrong sig | Tampered signature | Throws UnauthorizedAccessException | P0 |
| UT-018 | Webhook marks order as paid | Order exists, status Pending | Webhook with status "paid" | Valid signature | Order.PaymentStatus = Paid, Status = Confirmed | P0 |
| UT-019 | Webhook idempotency on same PaymentReference | Order already paid | Webhook with same ref | Same PaymentReference | No state change, returns silently | P1 |
| UT-020 | RMA rejected for expired warranty | Device warranty expired | CreateRmaAsync | DeviceId with past WarrantyExpiresAt | Throws ConflictException | P1 |
| UT-021 | Checkout with zero quantity item rejected | Valid variant | CheckoutAsync with qty=0 | Quantity = 0 | FluentValidation error: GreaterThan(0) | P0 |
| UT-022 | Checkout with negative quantity rejected | Valid variant | CheckoutAsync with qty=-1 | Quantity = -1 | FluentValidation error | P0 |
| UT-023 | Checkout with >50 quantity rejected | Valid variant | CheckoutAsync with qty=51 | Quantity = 51 | FluentValidation error: LessThanOrEqualTo(50) | P1 |
| UT-024 | Phone validation accepts Jordanian numbers | None | Validate "+96279XXXXXXX" and "079XXXXXXXX" | Jordanian phone patterns | Passes | P1 |
| UT-025 | Phone validation rejects non-Jordanian | None | Validate "+1234567890" | Non-Jordanian phone | Fails | P1 |

### Integration Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| IT-001 | Full checkout round-trip | Seeded products/variants/inventory | POST /api/orders/checkout (authenticated) | Valid checkout request | 201, order in DB, inventory reserved | P0 |
| IT-002 | Checkout → Webhook → Inventory deducted | Order created | POST checkout, then POST webhook | Valid order, then paid webhook | Inventory.OnHandQty decreased, ReservedQty released | P0 |
| IT-003 | Register → Login → Access protected endpoint | None | POST register, POST login, GET /api/orders | Valid credentials | Register: 201, Login: 200 with cookies, Orders: 200 | P0 |
| IT-004 | Expired reservation cleaned up | Reservation with past ExpiresAt | Trigger cleanup job | Expired reservation | Reservation removed, ReservedQty restored | P1 |
| IT-005 | Category tree returns hierarchical data | Seeded categories with parent-child | GET /api/categories/tree | None | Nested tree structure with children | P1 |
| IT-006 | Search with facets returns correct counts | Seeded products with brands/categories | GET /api/products?search=ryzen | Search term | Products filtered, facets with accurate counts | P1 |
| IT-007 | Concurrent checkout exhaustion | 1 unit of variant | 10 concurrent POST /api/orders/checkout for qty=1 | Same variant | Exactly 1 succeeds, 9 fail | P0 |
| IT-008 | PC Builder validate → save → load round-trip | Seeded compatible components | Validate, then save, then load by share code | Compatible build | Build accessible by share code with correct components | P1 |

### API Tests (Contract/Status Code)

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| API-001 | Checkout without auth returns 401 | None | POST /api/orders/checkout | No auth cookie | 401 Unauthorized | P0 |
| API-002 | GetMyOrders without auth returns 401 | None | GET /api/orders | No auth cookie | 401 Unauthorized | P0 |
| API-003 | Invalid checkout body returns 422 | Authenticated | POST /api/orders/checkout | Empty items array | 422 with validation errors | P0 |
| API-004 | Product not found returns 404 | None | GET /api/products/nonexistent-slug | Bad slug | 404 | P1 |
| API-005 | B2B quotes require B2B role | Customer role user | POST /api/quotes | Customer auth | 403 Forbidden | P1 |
| API-006 | Checkout with malformed idempotency key | Authenticated | POST /api/orders/checkout | Header: "not-a-guid" | 400 Bad Request | P1 |
| API-007 | Webhook with invalid signature returns 401 | None | POST /api/webhooks/payment | Bad signature | 401 Unauthorized | P0 |
| API-008 | Register with invalid email returns 422 | None | POST /api/auth/register | email = "notanemail" | Validation error | P1 |
| API-009 | Financing without auth returns 401 | None | POST /api/financing/apply | No auth | 401 Unauthorized | P0 |
| API-010 | Alerts without auth returns 401 | None | POST /api/alerts/restock | No auth | 401 Unauthorized | P0 |

### Negative / Edge-Case Tests

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| NEG-001 | Checkout with 0 quantity | Auth + valid variant | POST checkout | Quantity = 0 | Validation error | P0 |
| NEG-002 | Checkout with negative quantity | Auth + valid variant | POST checkout | Quantity = -1 | Validation error | P0 |
| NEG-003 | Checkout with nonexistent variant | Auth | POST checkout | VariantId = 999999 | 404 NotFoundException | P0 |
| NEG-004 | Search with LIKE wildcards | Products seeded | GET /api/search/suggest?q=% | q = "%" | Should NOT return all products (currently DOES — BUG) | P1 |
| NEG-005 | PC Builder validate with empty components | None | POST /api/pc-builder/validate | Components = [] | 400 or empty validation result | P1 |
| NEG-006 | Save build with nonexistent variant | Auth | POST /api/pc-builder/builds | VariantId = 999999 | Error (currently succeeds silently — BUG) | P1 |
| NEG-007 | Concurrent checkouts for last item | 1 unit of variant available | 2 parallel POST /api/orders/checkout | Both request 1 unit | Exactly one succeeds (may still fail under load — BUG) | P0 |
| NEG-008 | Checkout with same idempotency key, different body | Existing order for key | POST with different items but same key | Same key, different items | Returns existing order (idempotent) | P1 |
| NEG-009 | Register with weak password | None | POST /api/auth/register | Password = "abc" | Identity validation error (RequireDigit, RequiredLength=8, etc.) | P1 |
| NEG-010 | Webhook replay attack | Order already paid | Same webhook payload twice | Identical payload | No state change on second call | P1 |
| NEG-011 | Cart merge with 50+ items | None | POST /api/cart/merge | 51 items | 400 "Cart cannot exceed 50" | P2 |
| NEG-012 | Financing with negative income | Auth | POST /api/financing/apply | MonthlyIncomeJod = -1000 | Validation error (currently none — BUG) | P1 |
| NEG-013 | Compare with 5+ products | None | GET /api/products/compare?ids=1,2,3,4,5 | 5 IDs | Error: max 4 | P2 |
| NEG-014 | Compare with 0 products | None | GET /api/products/compare?ids= | Empty | Error: min 1 | P2 |
| NEG-015 | Checkout without required City field | Auth | POST checkout | City = "" | Validation error (no validator rule — potential BUG) | P1 |
| NEG-016 | Checkout with unknown DeliveryZone enum | Auth | POST checkout | DeliveryZone = 99 | Validation error from IsInEnum() | P1 |

### E2E Tests (when frontend is connected)

| Test ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---------|----------|---------------|-------|-------|-----------------|----------|
| E2E-001 | Guest browsing → Register → Login → Checkout | Running full stack | Browse products, register, login, add to cart, checkout | Valid data | Real order created in DB | P0 |
| E2E-002 | Arabic locale RTL layout | Running frontend | Switch to /ar | None | RTL layout, Arabic text, correct direction | P1 |
| E2E-003 | PC Builder → Validate → Save → Share | Running full stack | Select components, validate, save, share | Compatible components | Shareable build URL works for anonymous | P1 |
| E2E-004 | B2B quote request flow | B2B user logged in | Submit quote request | Company details, product list | Quote saved, visible in account | P2 |
| E2E-005 | Cart persistence across browser restart | Running frontend | Add items, close browser, reopen | Cart items | Items still in cart (localStorage) | P1 |
| E2E-006 | Search autocomplete + navigate to product | Running full stack | Type in search bar, click suggestion | Search term | Product detail page loads | P1 |

### Regression Tests

| Test ID | Scenario | Covers Finding | Priority |
|---------|----------|---------------|----------|
| REG-001 | Checkout requires authentication | Verified fixed (has [Authorize]) | P0 |
| REG-002 | Login returns 401 not 404 | C-4 fix (still broken) | P0 |
| REG-003 | Concurrent checkouts don't oversell | C-2 fix (partially fixed) | P0 |
| REG-004 | Webhook rejects invalid signatures | C-3 fix (default secret still present) | P0 |
| REG-005 | Coupon failure returns error to user | H-6 fix | P1 |
| REG-006 | Frontend checkout calls real API | C-1 fix | P0 |
| REG-007 | Register sets auth cookies | H-1 fix | P1 |
| REG-008 | Access token not in response body | H-2 fix | P1 |

### Acceptance Tests

| Test ID | Scenario | SRS Requirement | Acceptance Criteria | Priority |
|---------|----------|----------------|---------------------|----------|
| ACC-001 | Customer can place an order end-to-end | Order placement | Order created, inventory reserved, confirmation returned | P0 |
| ACC-002 | Payment webhook updates order status | Payment integration | Order transitions to Confirmed on successful payment | P0 |
| ACC-003 | Expired reservations are released | Inventory management | After 15 min, reserved stock returns to available pool | P0 |
| ACC-004 | PC Builder validates compatibility | PC Builder feature | Socket mismatch, PSU insufficiency, RAM generation errors detected | P1 |
| ACC-005 | Coupon reduces order total (or errors clearly) | Promotional pricing | Valid coupon reduces total; expired/exhausted coupon returns error | P1 |
| ACC-006 | B2B users can request quotes | B2B workflow | Quote saved with line items, visible in account | P2 |
| ACC-007 | RMA only for in-warranty devices | Post-purchase support | Expired warranty throws error; active warranty creates RMA | P1 |
| ACC-008 | Frontend and backend agree on all API contracts | Integration | Frontend requests match backend DTOs for every endpoint | P0 |
| ACC-009 | Bilingual (EN/AR) content renders correctly | i18n | Arabic text in RTL, English in LTR, no layout breakage | P1 |

---

## 4. Highest-Risk Areas — Fix Priority

### Fix Immediately (before any real traffic)

| # | Finding | Action | Effort |
|---|---------|--------|--------|
| 1 | **C-1: Frontend checkout is fake** | Connect checkout page to `POST /api/orders/checkout`. Rewrite `handlePlaceOrder` to call `ordersApi.checkout()` with the correct payload matching `CheckoutRequest`. Fix the API service to send the right schema. | Large |
| 2 | **C-3: Default webhook secret** | Change to `?? throw new InvalidOperationException("Payment:WebhookSecret is required")`. Fail fast on missing config. | Small |
| 3 | **C-4: Login returns 404** | Create `UnauthorizedException` or use `throw new UnauthorizedAccessException(...)` and map it to 401 in GlobalExceptionHandler. | Small |
| 4 | **C-2: Inventory race condition** | Add pessimistic locking via raw SQL: `UPDATE inventory_items SET reserved_qty = reserved_qty + @qty WHERE variant_id = @id AND on_hand_qty - reserved_qty >= @qty`. Check affected rows. | Medium |
| 5 | **H-7: Frontend-backend contract mismatch** | Align the frontend checkout API client with backend `CheckoutRequest` DTO. Fix shipping threshold (50 vs 100 JOD). | Medium |

### Fix Before Beta

| # | Finding | Action | Effort |
|---|---------|--------|--------|
| 6 | **H-1: Register doesn't set cookies** | Add `SetAccessTokenCookie` and `SetRefreshTokenCookie` calls in Register action, like Login does. | Small |
| 7 | **H-2: Access token in response body** | Remove `AccessToken` from `AuthResponse`. Return only non-sensitive fields. | Small |
| 8 | **H-6: Silent coupon failures** | Return error when coupon is exhausted/below-minimum instead of silently setting discount=0. | Small |
| 9 | **H-8: No rate limiting** | Add `System.Threading.RateLimiting` middleware. Priority: auth endpoints, then checkout, then alerts/inquiries. | Medium |
| 10 | **H-3: LIKE injection** | Escape `%` and `_` before LIKE queries. Add `.Replace("%", "\\%").Replace("_", "\\_")`. | Small |

### Fix Before Production

| # | Finding | Action | Effort |
|---|---------|--------|--------|
| 11 | **H-4: Hash refresh tokens** | Store `SHA256(token)` in DB, compare on lookup. | Medium |
| 12 | **H-5: Cart exposes inventory levels** | Remove `AvailableQty` from cart merge response (or add auth). | Small |
| 13 | **M-6: Add pagination** | All list endpoints need `skip`/`take` parameters. | Medium |
| 14 | **M-7: Auth store hydration** | Call `fetchProfile()` on app init to validate stored auth state. | Small |
| 15 | **M-9: Inquiry spam** | Add rate limiting and/or CAPTCHA for anonymous inquiry creation. | Medium |

---

## 5. Architecture & Design Observations

### Strengths
- **Clean Architecture** well-adhered: Domain → Application → Infrastructure → API layers
- **Server-side pricing** in checkout prevents price manipulation
- **Idempotency keys** on checkout prevent duplicate orders
- **Concurrency retry** mechanism added (3 retries on DbUpdateConcurrencyException)
- **FluentValidation** for structured input validation
- **HttpOnly cookies** for auth tokens (good intent, undermined by body leak)
- **Jordanian-specific** features (JOD currency, Jordanian phone regex, delivery zones)

### Weaknesses
- **Zero test coverage** — no unit, integration, or E2E tests exist
- **Frontend-backend integration: ~5%** — pages exist but checkout doesn't call API, auth flow is broken
- **No Unit of Work** — services call SaveChangesAsync multiple times
- **No email/notification service** — alerts created but never sent
- **No image upload pipeline** — MinIO configured but unused
- **No admin API endpoints** — admin pages exist in frontend but no corresponding backend CRUD
- **N+1 queries** in multiple places (PC Builder, webhook processing)
- **Missing: Input validation on financing, inquiries, alerts** — DTO validation not implemented beyond checkout and auth

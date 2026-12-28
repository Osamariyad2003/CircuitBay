# CircuitBay — Comprehensive QA Audit Report

**Date**: 2026-12-28  
**Auditor**: Senior QA Engineer / Test Architect  
**Scope**: Full-stack audit — backend (.NET 9), frontend (Next.js 16 + React 19), auth, checkout, payments, inventory, admin

---

## 1. TEST STRATEGY

### 1.1 Approach
- **Risk-based**: Focus on highest-impact areas first (auth, checkout, payment, inventory)
- **Adversarial**: Try to break the system, not confirm it works
- **Layer coverage**: Unit → Integration → API → E2E → Regression

### 1.2 Environments
| Environment | Stack |
|---|---|
| Backend | .NET 9, EF Core, PostgreSQL, ASP.NET Identity |
| Frontend | Next.js 16.5, React 19, Zustand, Tailwind CSS 4 |
| Auth | JWT HttpOnly cookies + refresh token rotation |
| Currency | JOD (3 decimal places) |

---

## 2. CRITICAL FINDINGS (Bugs & Vulnerabilities)

### FINDING-001: Cart Merge Silently Allows Out-of-Stock Items
**Severity**: CRITICAL  
**File**: `Infrastructure/Services/InventoryService.cs:39`  
**Bug**: When `totalAvailable <= 0`, the code falls back to `qty = item.Quantity` instead of rejecting the item:
```csharp
var qty = Math.Min(item.Quantity, Math.Max(totalAvailable, 0));
if (qty <= 0) qty = item.Quantity; // BUG: re-allows full quantity when out of stock
```
**Impact**: Users can add out-of-stock items to cart. Checkout will fail at the inventory reservation step, causing a confusing error after they filled in shipping/payment.  
**Fix**: Return `qty = 0` and flag the line as unavailable, or exclude it from the response.

---

### FINDING-002: Checkout Accepts Card Payment Method Without Integration
**Severity**: HIGH  
**File**: `Application/DTOs/Order/OrderDtos.cs`, `Domain/Enums/DomainEnums.cs`  
**Bug**: The `PaymentMethod` enum includes `Card` (value 1), and the `CheckoutRequestValidator` only validates `IsInEnum()`. The backend will happily create an order with `PaymentMethod.Card` even though no card processing exists. The order gets status `Pending` with no way to ever reach `Paid`.  
**Impact**: Orders stuck in perpetual "Pending" state; inventory reserved for 15 minutes then released; user thinks order placed but nothing happens.  
**Fix**: Backend should reject `PaymentMethod.Card` until integration is complete, or the validator should exclude it.

---

### FINDING-003: COD Fee Not Calculated Server-Side
**Severity**: HIGH  
**File**: `Infrastructure/Services/OrderService.cs:183-184`  
**Bug**: The shipping calculation is `CalculateShipping(request.DeliveryZone, afterDiscount)` which only accounts for zone-based fees. The COD fee (2 JOD) shown in the frontend is never added to the server-side total.  
**Frontend**: `checkout/page.tsx:57` — `const codFee = paymentMethod === "cod" ? 2 : 0`  
**Impact**: Price mismatch — customer sees total with COD fee on frontend, but the server charges less. Revenue loss on every COD order.  
**Fix**: Add COD fee calculation in `ExecuteCheckoutAsync` after line 184.

---

### FINDING-004: Duplicate ApiError Class Definition
**Severity**: MEDIUM  
**Files**: `frontend/src/lib/api/client.ts:9` and `frontend/src/lib/api/services.ts:28`  
**Bug**: Two different `ApiError` classes exist with incompatible constructors. If checkout code imports from `client.ts` while catching from `services.ts`, `instanceof` checks fail silently.  
**Impact**: Error handling may not catch API errors correctly, leading to generic "Failed to place order" messages instead of specific server error messages.  
**Fix**: Consolidate into one `ApiError` class and re-export from a single location.

---

### FINDING-005: Refresh Token Not Rotated Atomically
**Severity**: HIGH (Security)  
**File**: `Infrastructure/Services/AuthService.cs:85-108`  
**Bug**: In `RefreshAsync`, the old token is revoked (`stored.RevokedAt = DateTime.UtcNow`) and a new one is created, but `SaveChangesAsync` is called only once at line 106 — after both operations. If a concurrent request uses the same refresh token before the first `SaveChangesAsync` completes, two new refresh tokens are issued for the same old token (race condition).  
**Impact**: Token replay attack window. An attacker who intercepts a refresh token can race the legitimate client to get a parallel valid session.  
**Fix**: Use a database transaction with serializable isolation, or use optimistic concurrency on the refresh token row.

---

### FINDING-006: Webhook Endpoint Has No Rate Limiting or IP Allowlisting
**Severity**: HIGH (Security)  
**File**: `Api/Controllers/WebhooksController.cs`  
**Bug**: The payment webhook endpoint is publicly accessible with only HMAC signature validation. No rate limiting, no IP allowlisting, no replay protection (no nonce/timestamp check).  
**Impact**: An attacker who discovers the webhook secret can replay old webhook payloads. The `PaymentReference` check at line 281 only prevents duplicate references, not replays with modified amounts.  
**Fix**: Add timestamp-based replay protection, rate limiting, and IP allowlisting for the payment provider.

---

### FINDING-007: Order Access Control IDOR Vulnerability
**Severity**: HIGH (Security)  
**File**: `Infrastructure/Services/OrderService.cs:240-249`  
**Bug**: `GetOrderAsync` checks `if (userId != null && order.UserId != userId)`, but the checkout endpoint at `OrdersController.cs:37` extracts `userId` as `FindFirstValue(ClaimTypes.NameIdentifier)` which can be null for an authenticated user with a malformed token. If `userId` is null, the check passes for ANY order.  
**Impact**: Potential IDOR — ability to view any order's details including PII (name, email, phone, address).  
**Fix**: Change to `if (order.UserId != userId)` without the null check, or ensure userId is never null when this method is called by adding `!` assertion and proper validation.

---

### FINDING-008: Frontend Auth State Persisted in localStorage
**Severity**: MEDIUM (Security)  
**File**: `frontend/src/store/auth.store.ts:71`  
**Bug**: User data (id, email, fullName, role) is persisted to localStorage via Zustand's `persist` middleware. While the JWT is in HttpOnly cookies (good), the role is in localStorage.  
**Impact**: A user could modify `localStorage["circuitbay-auth"]` to change their `role` from "Customer" to "Admin", potentially showing admin UI elements (though backend would still reject unauthorized calls).  
**Fix**: Don't persist `role` in localStorage; always derive it from the server on page load via `fetchProfile()`.

---

### FINDING-009: Cart State Not Synced with Server Prices
**Severity**: HIGH (Business Logic)  
**File**: `frontend/src/store/cart.store.ts`  
**Bug**: Cart items store `priceJod` from when the item was added. If a product's price changes (sale ends, price increase), the cart still shows the old price. The `cart/merge` endpoint returns server-side prices, but the cart store doesn't call it on page load.  
**Impact**: Price discrepancy between what user sees in cart and what they're charged at checkout. Could be exploited by adding items during a sale, waiting for the sale to end, then checking out with old prices displayed (server charges correct price, but UX is misleading).  
**Fix**: Call `cartApi.merge()` on cart page load to sync prices with server.

---

### FINDING-010: No CSRF Protection on State-Changing Endpoints
**Severity**: MEDIUM (Security)  
**File**: `Api/Program.cs`  
**Bug**: The API uses `SameSite=Lax` cookies and CORS, but no anti-CSRF tokens. `Lax` allows cookies on top-level GET navigations. While POST endpoints won't auto-send cookies from cross-site forms (Lax blocks that), there's no double-submit cookie or anti-forgery token pattern.  
**Note**: `SameSite=Lax` does mitigate most CSRF for POST requests, but `Secure=false` in development means cookies are sent over HTTP, which could be intercepted.  
**Fix**: Consider `SameSite=Strict` for the refresh token, or add anti-CSRF tokens.

---

### FINDING-011: Frontend Shipping Cost Mismatch with Backend
**Severity**: MEDIUM  
**File**: `checkout/page.tsx:55-56` vs `OrderService.cs:23-29`  
**Bug**: Frontend uses a flat `3.5 JOD` shipping and `100 JOD` free threshold. Backend has 4 delivery zones with different rates (3.5, 5.0, 7.0, 0.0 JOD). The frontend hardcodes `AmmanStandard` rate regardless of city selection.  
**Impact**: User in governorates sees 3.5 JOD shipping estimate but gets charged 5.0 JOD at checkout.  
**Fix**: Call `/orders/shipping-rates` API endpoint and use server-provided rates.

---

### FINDING-012: Missing `lastName` Validation in Checkout
**Severity**: LOW  
**File**: `checkout/page.tsx:174`, `Validators/Order/CheckoutRequestValidator.cs:17`  
**Bug**: Backend validates `CustomerName.NotEmpty()`, but frontend sends `${firstName} ${lastName}` where lastName can be empty. If firstName is "A" and lastName is "", `customerName` becomes "A " (with trailing space).  
**Impact**: Minor data quality issue. The trailing space could cause display issues in admin order views.

---

## 3. TEST CASES

### 3.1 Authentication Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| AUTH-001 | Register with valid data | None | POST `/api/auth/register` | `{email:"test@test.com", password:"Test1234!", fullName:"Test User", preferredLocale:"en"}` | 201 Created, Set-Cookie: access_token & refresh_token, body has userId/email/fullName/role | P0 |
| AUTH-002 | Register with duplicate email | AUTH-001 completed | POST `/api/auth/register` with same email | Same as AUTH-001 | 409 Conflict: "A user with this email already exists." | P0 |
| AUTH-003 | Register with weak password | None | POST `/api/auth/register` | `{password:"123"}` | 400 Validation error: password min 8 chars | P0 |
| AUTH-004 | Register with invalid locale | None | POST `/api/auth/register` | `{preferredLocale:"fr"}` | 400 Validation error: "Locale must be 'en' or 'ar'." | P1 |
| AUTH-005 | Login with valid credentials | Registered user | POST `/api/auth/login` | `{email:"test@test.com", password:"Test1234!"}` | 200 OK, cookies set, body has user info | P0 |
| AUTH-006 | Login with wrong password | Registered user | POST `/api/auth/login` | `{password:"wrong"}` | 401 Unauthorized: "Invalid email or password." | P0 |
| AUTH-007 | Login with non-existent email | None | POST `/api/auth/login` | `{email:"nonexistent@test.com"}` | 401 Unauthorized (same message as wrong password — no enumeration) | P0 |
| AUTH-008 | Refresh token rotation | Logged in | POST `/api/auth/refresh` with valid refresh_token cookie | None | 200 OK, new access_token + new refresh_token, old refresh_token revoked | P0 |
| AUTH-009 | Refresh with expired token | Token > 7 days old | POST `/api/auth/refresh` | Expired cookie | 409 Conflict: "Refresh token is expired or revoked." | P0 |
| AUTH-010 | Refresh with revoked token | After logout | POST `/api/auth/refresh` with revoked token | Revoked cookie | 409 Conflict | P0 |
| AUTH-011 | Logout clears cookies | Logged in | POST `/api/auth/logout` | None | 204, both cookies deleted, refresh token revoked in DB | P0 |
| AUTH-012 | Access protected endpoint without auth | Not logged in | GET `/api/auth/profile` | None | 401 Unauthorized | P0 |
| AUTH-013 | Change password with wrong current | Logged in | POST `/api/auth/change-password` | `{currentPassword:"wrong", newPassword:"New1234!"}` | 500/400 (should be 400) | P1 |
| AUTH-014 | Forgot password — existing email | Registered user | POST `/api/auth/forgot-password` | `{email:"test@test.com"}` | 200 OK with reset token (dev mode) | P1 |
| AUTH-015 | Forgot password — non-existent email | None | POST `/api/auth/forgot-password` | `{email:"nonexistent@test.com"}` | 200 OK with same message (no enumeration in prod) | P1 |
| AUTH-016 | Reset password with valid token | Forgot password completed | POST `/api/auth/reset-password` | `{email, token, newPassword}` | 200 OK, password changed | P1 |
| AUTH-017 | Concurrent refresh token race | Two clients with same refresh token | Both POST `/api/auth/refresh` simultaneously | Same cookie | Only one succeeds; other gets 409 | P0 |
| AUTH-018 | SQL injection in email field | None | POST `/api/auth/login` | `{email:"'; DROP TABLE--", password:"x"}` | 400/401, no SQL execution | P0 |
| AUTH-019 | XSS in fullName field | None | POST `/api/auth/register` | `{fullName:"<script>alert(1)</script>"}` | Stored but HTML-encoded on output | P1 |
| AUTH-020 | Register with phone validation | None | POST `/api/auth/register` | `{phone:"1234567890"}` (non-Jordanian) | 400 Validation: "Phone must be a valid Jordanian number." | P1 |

### 3.2 Checkout & Order Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| ORD-001 | Checkout COD with valid data | Logged in, items in stock | POST `/api/orders/checkout` | Valid items, COD, Amman | 201 Created, order created, inventory reserved | P0 |
| ORD-002 | Checkout with empty cart | Logged in | POST `/api/orders/checkout` | `{items:[]}` | 400 Validation: "Cart must have at least one item." | P0 |
| ORD-003 | Checkout with out-of-stock item | Logged in, item qty=0 | POST `/api/orders/checkout` | VariantId with 0 stock | 409 Conflict: "Insufficient stock" | P0 |
| ORD-004 | Checkout with invalid variant | Logged in | POST | `{variantId: 999999}` | 404 Not Found | P0 |
| ORD-005 | Idempotent checkout | Logged in, completed ORD-001 | POST with same Idempotency-Key | Same payload | Returns existing order (same orderNumber), no duplicate | P0 |
| ORD-006 | Checkout with Card payment | Logged in | POST with `paymentMethod: 1` (Card) | Valid items | **BUG**: 201 Created — should be 400 (card not integrated) | P0 |
| ORD-007 | Checkout with valid coupon | Logged in, active coupon exists | POST with `couponCode: "SAVE10"` | Valid coupon | 201, discountJod applied correctly | P1 |
| ORD-008 | Checkout with expired coupon | Logged in | POST with expired coupon code | Expired coupon | 409 Conflict: "Invalid or expired coupon code." | P1 |
| ORD-009 | Checkout with max-usage coupon | Coupon at max usage | POST with maxed-out coupon | Maxed coupon | 409 Conflict: "Coupon has reached its maximum usage limit." | P1 |
| ORD-010 | Checkout with min-order coupon | Subtotal below min | POST with coupon requiring higher min | Low subtotal + coupon | 409 Conflict with min order message | P1 |
| ORD-011 | Concurrent checkout for last item | 2 users, 1 item in stock | Both checkout simultaneously | Same variant, qty=1 | One succeeds, other gets 409 "Insufficient stock" or concurrency retry | P0 |
| ORD-012 | Checkout without auth | Not logged in | POST `/api/orders/checkout` | Valid payload | 401 Unauthorized | P0 |
| ORD-013 | Get order belonging to another user | Logged in as User A | GET `/api/orders/{userB_orderId}` | | 401 Unauthorized (not 404 — to prevent enumeration) | P0 |
| ORD-014 | Get order with null userId | Malformed JWT with no sub claim | GET `/api/orders/1` | | **BUG**: May return order (IDOR — see FINDING-007) | P0 |
| ORD-015 | Checkout quantity > 50 per item | Logged in | POST | `{quantity: 51}` | 400: quantity must be <= 50 | P1 |
| ORD-016 | Checkout with negative quantity | Logged in | POST | `{quantity: -1}` | 400: quantity must be > 0 | P0 |
| ORD-017 | Free shipping threshold | Logged in, subtotal >= 100 JOD | POST | Standard zone, high subtotal | shippingJod = 0 | P1 |
| ORD-018 | COD fee not in server total | Logged in | POST with COD | | **BUG**: Server total doesn't include 2 JOD COD fee | P0 |
| ORD-019 | Shipping rate API | None | GET `/api/orders/shipping-rates?subtotalJod=50` | | Returns 4 zones with correct fees | P1 |
| ORD-020 | Shipping rate free threshold | None | GET `/api/orders/shipping-rates?subtotalJod=150` | | All zones return 0 fee (except pickup = always 0) | P1 |

### 3.3 Inventory & Cart Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| INV-001 | Cart merge with valid items | Products in stock | POST `/api/cart/merge` | `{items:[{variantId:1, quantity:2}]}` | 200, server prices, available qty | P0 |
| INV-002 | Cart merge > 50 items | None | POST `/api/cart/merge` | 51 distinct items | 400: "Cart cannot exceed 50 distinct items." | P1 |
| INV-003 | Cart merge with out-of-stock item | Variant with 0 stock | POST | `{variantId: OOS_ID, quantity:1}` | **BUG**: Returns item with original quantity instead of flagging unavailable | P0 |
| INV-004 | Cart merge with nonexistent variant | None | POST | `{variantId: 999999}` | Item silently dropped from response (no error) — acceptable? | P2 |
| INV-005 | Reservation expiry cleanup | Reservation > 15 min old | Run `ReleaseExpiredReservationsAsync` | | Reserved qty restored, reservation deleted, transaction logged | P1 |
| INV-006 | Cart price sync after price change | Item added at $10, price changed to $15 | Call merge | | Returns updated $15 price | P0 |
| INV-007 | Negative available qty | InventoryItem with negative AvailableQty | POST merge | | Handles gracefully (qty clamped to 0) | P2 |

### 3.4 Payment Webhook Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| PAY-001 | Valid paid webhook | Order exists, pending | POST `/api/webhooks/payment` | Valid signature, status="paid" | Order -> Confirmed, reservations consumed, inventory decremented | P0 |
| PAY-002 | Valid failed webhook | Order exists, pending | POST with status="failed" | | Order -> Cancelled, reservations released | P0 |
| PAY-003 | Invalid signature | Order exists | POST with wrong HMAC | | 401 Unauthorized | P0 |
| PAY-004 | Duplicate webhook (same ref) | Already processed | POST with same PaymentReference | | Idempotent — no-op return | P0 |
| PAY-005 | Webhook for non-existent order | None | POST with fake OrderNumber | | 404 Not Found | P1 |
| PAY-006 | Webhook replay attack | Old webhook | POST same payload again | | **BUG**: No timestamp-based replay protection | P0 |
| PAY-007 | Webhook for already-paid order | Order already paid | POST with status="paid" | | Idempotent — returns early | P1 |

### 3.5 Account & Address Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| ACC-001 | Create first address (auto-default) | Logged in, no addresses | POST `/api/account/addresses` | Valid address | 201, `isDefault: true` | P1 |
| ACC-002 | Create second address | Has 1 address | POST | Valid address | 201, `isDefault: false` | P1 |
| ACC-003 | Delete default address (auto-reassign) | Has 2+ addresses, delete default | DELETE `/api/account/addresses/{defaultId}` | | 204, next address becomes default | P1 |
| ACC-004 | Update another user's address | Logged in as User A | PUT `/api/account/addresses/{userB_addressId}` | | 404 Not Found (ownership check) | P0 |
| ACC-005 | RMA for expired warranty device | Device warranty expired | POST `/api/account/rma` | | 409 Conflict: "Warranty has expired" | P1 |
| ACC-006 | RMA for another user's device | Logged in as User A | POST with User B's deviceId | | 404 Not Found (ownership check) | P0 |

### 3.6 Frontend UI / E2E Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| UI-001 | Login flow — valid | Dev server running | Navigate to `/en/auth/login`, enter valid creds, submit | Email + password | Redirected to home, user avatar shows in header | P0 |
| UI-002 | Login flow — invalid | None | Enter wrong password, submit | | Error toast shown, stays on login page | P0 |
| UI-003 | Register flow — password strength | None | Navigate to `/en/auth/register`, type passwords | Various passwords | Strength meter updates (Weak/Fair/Good/Strong/Very Strong) | P1 |
| UI-004 | Register — password mismatch | None | Enter different passwords | | Red indicator, submit disabled/errored | P1 |
| UI-005 | Checkout — empty cart | Empty cart | Navigate to `/en/checkout` | | "Nothing to checkout" message with link to products | P0 |
| UI-006 | Checkout — shipping validation | Items in cart, no shipping info | Click "Continue to Payment" | Empty fields | Inline error messages on required fields | P0 |
| UI-007 | Checkout — card disabled | Items in cart | Select Card payment, go to Review | | "Place Order" button disabled with "Card payment not available yet" | P0 |
| UI-008 | Checkout — COD flow | Items in cart | Select COD, fill shipping, review, place order | | Order created, success screen with order number | P0 |
| UI-009 | Checkout — not logged in | Logged out, items in cart | Navigate to checkout | | Login banner shown, "Sign In" button links to login with redirect | P0 |
| UI-010 | Cart — quantity update | Items in cart | Change quantity | Various quantities | Subtotal updates, negative/0 quantities handled | P1 |
| UI-011 | Locale switch — Arabic | On English page | Click Arabic link | | Page renders RTL, all text in Arabic | P1 |
| UI-012 | Shipping page — FAQ toggle | On shipping page | Click FAQ question | | Answer expands/collapses with animation | P2 |
| UI-013 | Header — user dropdown | Logged in | Click user avatar | | Dropdown shows name, email, links to Account/Orders/Wishlist, Sign Out | P1 |
| UI-014 | Checkout — coupon code | Items in cart | Enter coupon in sidebar | Valid/invalid codes | Valid: discount applied. Invalid: error from server shown as toast | P1 |
| UI-015 | Mobile responsive — login | Mobile viewport | Load `/en/auth/login` | | Branding panel hidden, form fills viewport | P2 |
| UI-016 | Mobile responsive — header | Mobile viewport | Load any page | | Hamburger menu shown, desktop nav hidden | P2 |

### 3.7 Negative / Edge-Case Tests

| ID | Scenario | Preconditions | Steps | Input | Expected Result | Priority |
|---|---|---|---|---|---|---|
| NEG-001 | Register with 256+ char email | None | POST register | Very long email | 400 MaximumLength(256) | P2 |
| NEG-002 | Checkout with 0.001 JOD item | Product priced at 0.001 | POST checkout | | Rounding handled to 3 decimal places | P2 |
| NEG-003 | XSS via product name in cart | Malicious product name in DB | View cart page | `<img onerror=alert(1)>` as product name | HTML escaped in React (auto-safe) | P1 |
| NEG-004 | Unicode/RTL injection in address | None | POST address with RTL override chars | `\u202e` in address | Stored and displayed safely | P2 |
| NEG-005 | Concurrent address default set | Logged in | Rapidly set two addresses as default | | Only one ends up as default | P2 |
| NEG-006 | Checkout during price change | Item priced at X | Start checkout, admin changes price to Y, complete checkout | | Server uses latest price (Y), not cart price | P0 |
| NEG-007 | Large cart merge payload | None | POST merge with 50 items, each qty=50 | | Processes within timeout, returns correct data | P2 |
| NEG-008 | Coupon with 100% discount | 100% off coupon, no max | POST checkout | | Subtotal = 0, shipping still applies, total >= 0 | P1 |
| NEG-009 | Double-click place order | On review step | Click "Place Order" twice rapidly | | Idempotency key prevents duplicate; button shows spinner | P0 |
| NEG-010 | JWT with expired access token | Token expired | Make API call | | 401, frontend should auto-refresh | P0 |

---

## 4. ACCEPTANCE TESTS (Traced to Implied SRS Requirements)

| Requirement | Test | Status |
|---|---|---|
| Users can register and log in | AUTH-001, AUTH-005, UI-001 | Covered |
| Passwords are stored securely (Identity/bcrypt) | AUTH-003 | Covered (uses ASP.NET Identity) |
| JWT tokens are HttpOnly cookies | AUTH-001 (verify Set-Cookie flags) | Covered |
| Refresh token rotation on use | AUTH-008, AUTH-009, AUTH-010 | Covered |
| Products have server-side pricing | ORD-001, NEG-006 | Covered |
| Inventory is reserved at checkout | ORD-001, ORD-003, ORD-011 | Covered |
| Idempotent checkout | ORD-005, NEG-009 | Covered |
| Coupon validation and application | ORD-007 through ORD-010 | Covered |
| Free shipping over 100 JOD | ORD-017, ORD-020 | Covered |
| Multi-zone shipping rates | ORD-019 | Covered |
| Bilingual (EN/AR) support | UI-011 | Covered |
| Admin requires Admin role | Implicit in RequireAdmin policy | Needs admin-specific tests |
| Payment webhook processes correctly | PAY-001, PAY-002 | Covered |
| Order access is scoped to owner | ORD-013, ORD-014 | **FINDING-007 blocks** |
| Address CRUD with ownership check | ACC-001 through ACC-004 | Covered |
| Warranty/RMA system | ACC-005, ACC-006 | Covered |

---

## 5. HIGHEST-RISK AREAS (Prioritized Fix List)

### Tier 1 — Fix Immediately (Blocking / Security)

1. **FINDING-007 (IDOR on orders)** — Allows unauthenticated/malformed-token access to any order's PII. Fix: always require non-null userId.

2. **FINDING-002 (Card payment accepted by backend)** — Creates unprocessable orders, wastes inventory reservations. Fix: reject Card in validator until integrated.

3. **FINDING-003 (COD fee missing server-side)** — Every COD order undercharges by 2 JOD. Direct revenue loss. Fix: add COD fee in `ExecuteCheckoutAsync`.

4. **FINDING-005 (Refresh token race condition)** — Allows token replay in a narrow window. Fix: use a database transaction or optimistic concurrency.

5. **FINDING-001 (Out-of-stock items in cart)** — Leads to confusing UX where items appear available but fail at checkout. Fix: return `qty=0` or flag unavailable.

### Tier 2 — Fix Before Launch

6. **FINDING-006 (Webhook replay protection)** — Add timestamp validation and nonce tracking for payment webhooks.

7. **FINDING-011 (Shipping cost mismatch)** — Frontend shows wrong shipping for non-Amman cities. Fix: use the shipping rates API.

8. **FINDING-009 (Cart price staleness)** — Call merge on cart load to sync prices.

9. **FINDING-004 (Duplicate ApiError)** — Consolidate to prevent silent error-handling failures.

10. **FINDING-008 (Role in localStorage)** — Remove role from persisted state; derive from server.

### Tier 3 — Fix Post-Launch

11. **FINDING-010 (CSRF considerations)** — Low risk with Lax cookies, but should harden for production.

12. **FINDING-012 (Trailing space in name)** — Minor data quality, low impact.

---

## 6. MISSING TEST INFRASTRUCTURE

| Gap | Recommendation |
|---|---|
| **No backend tests exist** | `CircuitBay.Tests.csproj` exists but appears empty. Add xUnit + WebApplicationFactory integration tests for all controllers. |
| **No frontend tests** | No test runner configured. Add Vitest + React Testing Library for component and store tests. |
| **No E2E tests** | Add Playwright for critical user flows (register → add to cart → checkout → confirm). |
| **No load testing** | Checkout concurrency is critical. Add k6 or Artillery tests for concurrent checkout scenarios. |
| **No API contract tests** | Backend returns ProblemDetails — verify all error responses conform. |
| **No security scanning** | Add OWASP ZAP or Snyk for dependency and runtime security scanning. |

---

## 7. ADDITIONAL OBSERVATIONS

1. **`ZainCash` and `ArabiMobiCash` payment methods** exist in the enum but are not shown in the frontend — these should either be removed or integrated.
2. **`InstallmentInquiry`** payment method has no handling in the checkout flow.
3. **Email verification** is implemented in the backend but not enforced — unverified users can place orders.
4. **No rate limiting** on login endpoint — susceptible to brute force attacks. Should add `AspNetCoreRateLimit` or similar.
5. **Forgot password in dev mode** returns the actual reset token in the response — ensure this is disabled in production (it is, via `_secureCookies` check).
6. **Order number generation** uses timestamp + 4 random bytes = 8 hex chars. At high volume, there's a small collision risk. Consider adding a DB unique constraint (which exists via EF model, so this is acceptable).
7. **Frontend `apiFetch` in `client.ts`** and `request` in `services.ts` are two separate API client implementations — should consolidate to one.
8. **Admin routes** (`/admin/*`) are excluded from locale middleware but have no server-side auth guard in the middleware — relies entirely on backend `[Authorize]` attributes, which is correct but means unauthenticated users see the admin shell before getting 401s on data fetch.

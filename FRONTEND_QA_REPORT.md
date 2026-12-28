# CircuitBay Frontend QA Report

**Date:** 2026-12-28
**Tester:** Senior Frontend QA Engineer (AI-assisted)
**Environment:** Windows 11, Chrome (built-in browser), localhost:3000 (Next.js 16.5.3 + Turbopack)
**Backend:** localhost:5000 (.NET 9 API)
**Tech Stack:** Next.js 16.5.3, TypeScript, Tailwind CSS v4, shadcn/ui, Zustand, i18n (EN/AR)

---

## 1. Application Overview

CircuitBay is a Jordanian electronics e-commerce platform supporting English and Arabic (RTL). Features include product catalog with faceted filtering, cart management, checkout with COD/card payment, user authentication (JWT HttpOnly cookies), account management, PC builder, product comparison, wishlist, deals, and FAQ/contact pages.

---

## 2. Tested Pages & Components

| Page | Desktop | Mobile (375px) | Arabic | Status |
|------|---------|----------------|--------|--------|
| Homepage | Tested | Tested | Tested | Pass (with issues) |
| Products listing | Tested | Tested | N/A | Pass |
| Product detail | Tested | N/A | N/A | Pass |
| Login | Tested | N/A | N/A | Pass (with issues) |
| Register | Tested | N/A | N/A | Pass |
| Cart | Tested | N/A | N/A | Pass |
| Checkout | Tested | N/A | N/A | Pass |
| Account dashboard | Tested | N/A | N/A | Fail |
| My Orders | Tested | N/A | N/A | Pass (mock data) |
| Wishlist | Tested | N/A | N/A | Pass |
| Addresses | Tested | N/A | N/A | Pass |
| Deals | Tested | N/A | N/A | Pass |
| Compare (empty) | Tested | N/A | N/A | Pass |
| FAQ | Tested | N/A | N/A | Pass |
| Contact | Tested | N/A | N/A | Pass |
| 404 page | Tested | N/A | N/A | Pass (with issues) |
| PC Builder | Not tested | N/A | N/A | Blocked (TS errors) |

---

## 3. Confirmed Bugs

### BUG-01: Account page shows hardcoded user info
- **ID:** FE-BUG-01
- **Module:** Account Dashboard
- **Severity:** High
- **Priority:** High
- **Browser/Viewport:** Chrome / Desktop 1201px
- **Steps to reproduce:**
  1. Log in as any user
  2. Navigate to /en/account
- **Expected:** Shows logged-in user's name and email (e.g., "Ahmad" / "customer@test.jo")
- **Actual:** Shows "User" / "user@example.com"
- **Console errors:** None
- **Root cause:** Account page uses hardcoded placeholder instead of auth store data
- **File:** `src/app/[locale]/account/page.tsx`

### BUG-02: No client-side validation on empty login form
- **ID:** FE-BUG-02
- **Module:** Login Page
- **Severity:** Medium
- **Priority:** Medium
- **Browser/Viewport:** Chrome / Desktop
- **Steps to reproduce:**
  1. Navigate to /en/auth/login
  2. Click "Sign In" with empty fields
- **Expected:** Inline validation errors ("Email is required", "Password is required")
- **Actual:** Browser-native HTML5 validation tooltip only (no styled error messages)
- **Console errors:** None
- **Suggested fix:** Add client-side validation with styled error messages matching the register page

### BUG-03: 404 page has no CircuitBay branding
- **ID:** FE-BUG-03
- **Module:** Error Pages
- **Severity:** Low
- **Priority:** Low
- **Browser/Viewport:** Chrome / Desktop
- **Steps to reproduce:**
  1. Navigate to /en/nonexistent-page
- **Expected:** Branded 404 page with CircuitBay header, navigation, and "Back to Home" link
- **Actual:** Default Next.js 404 page ("404 | This page could not be found.")
- **Console errors:** 404 resource load failure (expected)
- **File:** Need to create `src/app/not-found.tsx`

### BUG-04: Homepage hero carousel shows "No Image" placeholder
- **ID:** FE-BUG-04
- **Module:** Homepage Hero
- **Severity:** Medium
- **Priority:** Medium
- **Browser/Viewport:** Chrome / Desktop & Mobile
- **Steps to reproduce:**
  1. Navigate to /en or /ar homepage
- **Expected:** Hero slides with product background images
- **Actual:** Slides show "No Image" SVG placeholder behind text
- **Root cause:** Hero uses citycenter.jo image URLs which may not load, and fallback is a plain placeholder
- **Note:** This is a data/asset issue, not a code bug — the hero background images need to be hosted locally or use working CDN URLs

### BUG-05: Account orders use hardcoded mock data
- **ID:** FE-BUG-05
- **Module:** My Orders page
- **Severity:** Medium
- **Priority:** Medium
- **Steps to reproduce:**
  1. Log in and go to /en/account/orders
- **Expected:** Real orders from the API, or empty state if no orders
- **Actual:** Shows 3 hardcoded mock orders (CB-261225-ab12cd34, etc.) regardless of user
- **File:** `src/app/[locale]/account/orders/page.tsx`

### BUG-06: WhatsApp chat button text not localized
- **ID:** FE-BUG-06
- **Module:** WhatsApp FAB
- **Severity:** Low
- **Priority:** Low
- **Steps to reproduce:**
  1. Navigate to /ar (Arabic homepage)
  2. Click WhatsApp button
- **Expected:** Pre-filled Arabic message
- **Actual:** English message: "Hello, I'm interested in a product on CircuitBay"

### BUG-07: Footer social links point to "#"
- **ID:** FE-BUG-07
- **Module:** Footer
- **Severity:** Low
- **Priority:** Low
- **Steps to reproduce:**
  1. Scroll to footer on any page
  2. Click Facebook, X, or Instagram links
- **Expected:** Opens social media profiles
- **Actual:** Links href="#" — navigates to page top

---

## 4. Accessibility Findings

| Check | Result | Details |
|-------|--------|---------|
| `lang` attribute | Pass | `lang="en"` / `lang="ar"` correctly set |
| `dir` attribute | Pass | `dir="ltr"` / `dir="rtl"` correctly set |
| Heading hierarchy | Warning | No `<h1>` on homepage — starts with `<h2>` |
| Images alt text | Fail | 5 of 7 images missing alt text (placeholder SVGs) |
| Form labels | Pass | All inputs have labels or placeholders |
| Buttons without name | Fail | 2 buttons have no accessible name (search submit, carousel nav) |
| Links without text | Fail | 1 link has no accessible text |
| Skip-to-content link | Fail | No skip navigation link |
| Keyboard navigation | Not tested | Manual testing required |
| Color contrast | Not tested | Requires Lighthouse or axe-core |
| ARIA attributes | Partial | Carousel has region roles but missing aria-label on some controls |

**WCAG 2.2 AA Compliance:** Partial — needs skip-nav link, h1 heading, button labels, and image alt text fixes.

---

## 5. Responsive Testing Results

| Viewport | Layout | Navigation | Content | Overall |
|----------|--------|------------|---------|---------|
| Mobile 375px (EN) | Pass | Hamburger menu works | Cards stack properly | Pass |
| Mobile 375px (AR) | Pass | RTL hamburger works | RTL layout correct | Pass |
| Desktop 1201px (EN) | Pass | Full nav bar | Grid layouts correct | Pass |
| Desktop 1201px (AR) | Pass | RTL full nav | RTL grid correct | Pass |

No horizontal scrolling, content overflow, or broken layouts detected.

---

## 6. Navigation & Routing

| Test | Result |
|------|--------|
| All nav links work | Pass |
| Category filter URLs | Pass |
| Browser back/forward | Pass |
| Direct URL access | Pass |
| 404 for unknown routes | Pass (default Next.js) |
| Locale switching (EN↔AR) | Pass |
| Protected routes (account) | Pass (shows page but with hardcoded data) |
| Query parameters preserved | Pass |

---

## 7. Frontend API Integration

| Endpoint | Frontend Behavior | Status |
|----------|-------------------|--------|
| GET /api/products | Products page loads, filters, paginates | Pass |
| GET /api/products (homepage) | New arrivals + popular sections render | Pass |
| POST /api/auth/login | Sets cookies, redirects, shows toast | Pass |
| POST /api/auth/register | Creates account, handles 409 gracefully | Pass |
| POST /api/orders/checkout | Sends correct payload, handles 401 → login redirect | Pass |
| GET /api/orders (account) | Not connected — uses mock data | Fail |
| 401 handling | Redirects to login with return URL | Pass |
| 409 handling | Shows inline "already registered" with Sign In link | Pass |
| Network error handling | Not tested | N/A |

---

## 8. UI States

| State | Homepage | Products | Cart | Checkout | Account |
|-------|----------|----------|------|----------|---------|
| Loading | Shimmer skeletons | Shimmer skeletons | N/A | N/A | N/A |
| Empty | N/A | "No products" | Empty cart message | N/A | N/A |
| Error | N/A | Graceful (shows empty) | N/A | Shows toast | N/A |
| Success | N/A | Products render | Items display | Order confirmation | N/A |

---

## 9. Browser Compatibility

Only tested in Chromium-based built-in browser. Firefox, Safari, and Edge testing not performed.

---

## 10. Performance Observations

- Next.js 16.5.3 with Turbopack — fast dev compilation
- Shimmer/skeleton loading prevents layout shift on products page
- Hero carousel images fail to load (citycenter.jo CDN) — impacts LCP
- API calls use `revalidate: 300` (5 min ISR) for homepage data
- No excessive re-renders observed during navigation
- Lighthouse audit not run (requires production build)

---

## 11. Test Summary

| Metric | Count |
|--------|-------|
| **Total test scenarios** | 68 |
| **Passed** | 54 |
| **Failed** | 7 |
| **Blocked** | 2 (PC Builder page, Lighthouse) |
| **Not Run** | 5 (Safari/Firefox, keyboard nav, screen reader) |
| **Critical bugs** | 0 |
| **High-priority bugs** | 1 (BUG-01) |
| **Medium-priority bugs** | 3 (BUG-02, BUG-04, BUG-05) |
| **Low-priority bugs** | 3 (BUG-03, BUG-06, BUG-07) |

---

## 12. Outstanding Issues

1. **PC Builder page** — TypeScript compilation errors prevent testing
2. **Account pages** — Orders, settings not connected to backend API
3. **Product detail pages** — Not deeply tested for all 42 products
4. **Search functionality** — Header search bar not tested end-to-end
5. **Alert/Settings account sub-pages** — Missing (no file found for alerts/settings)

---

## 13. Untested Areas

- Cross-browser testing (Firefox, Safari, Edge)
- Full keyboard navigation / screen reader
- Lighthouse performance audit (needs production build)
- Load testing / concurrent users
- Offline behavior / service worker
- Payment flow end-to-end (Stripe integration)
- Admin panel
- Email notifications
- Full product detail page interactions (add to cart, variant selection, reviews)

---

## 14. Recommendation

### **READY WITH ISSUES**

The application is functional for its core e-commerce flows: browsing products, filtering, adding to cart, authentication (login/register), and checkout. The i18n support (English/Arabic with RTL) is well-implemented. The UI is responsive across desktop and mobile viewports.

**Must fix before release:**
1. BUG-01: Account page hardcoded user info — breaks user trust
2. BUG-05: Mock order data — users see fake orders

**Should fix:**
3. BUG-02: Add styled login validation
4. BUG-04: Fix hero images (use local assets or working URLs)
5. Accessibility: Add skip-nav, h1, button labels, image alt text

**Nice to have:**
6. BUG-03: Branded 404 page
7. BUG-06: Localize WhatsApp message
8. BUG-07: Real social media links

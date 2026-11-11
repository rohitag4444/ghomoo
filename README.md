# Ghomoo — Travel Marketplace Platform

An immersive, full-stack travel platform connecting travellers with authentic local hosts and guides across India.

---

## Architecture & Technology Stack

- **Frontend**: Next.js 16 (App Router, Turbopack, React 19)
- **Backend**: Express 5 + TypeScript + Mongoose (MongoDB)
- **Authentication**: Firebase Authentication + MongoDB User Role Synchronization
- **State Management**: React 19 Context + Service layer (`apiFetch`)
- **Design System**: Warm editorial typography, custom SVG iconography, and refined responsive layouts

---

## Core Capabilities & Workflows

1. **Role-Based Authentication & Redirection**:
   - **Traveller**: Explores destinations, books experiences, submits custom guide requests (`/dashboard`).
   - **Guide (Applicant & Approved)**:
     - Applicants track pending status, inspect submitted details, and edit applications (`/guide-dashboard`).
     - Approved guides manage listings, review bookings, toggle availability, and accept traveller requests (`/guide-dashboard`).
   - **Administrator**: Reviews guide applications, reviews credentials, approves or rejects with audit trails (`/admin/guide-applications`).
2. **Direct Traveller Guide Requests**:
   - Travellers post trip requirements (destination, date, duration, travellers count, language, budget, interests).
   - Approved guides browse open requests and atomically accept them, protected against concurrent claim conflicts (`409 Conflict`).
3. **Hotel Listing & Booking Marketplace**:
   - **Host Onboarding**: Multi-step listing form (`/list-your-hotel`) with local draft persistence, photo gallery upload, pricing, and house rules.
   - **Host Portfolio & Dashboard**: Hospitality partner portal (`/hotel-dashboard`) tracking gross revenue, approved properties, and incoming reservation requests.
   - **Hotel Discovery & Filtering**: Search and filter engine (`/hotels`) with property type, city, price range, capacity, and amenities filters.
   - **Stay Details & Concurrency Booking**: Complete stay page (`/hotels/[id]`) with live night calculation, trusted server-side pricing, atomic calendar collision check, and booking voucher (`GH-P-XXXXXXXX`).
   - **Traveller Stay Management**: Traveller stays portal (`/dashboard/stays`) with voucher reference and cancellation support.
   - **Admin Review Portal**: Listing review workspace (`/admin/properties`) for verifying and approving partner properties.
4. **Robust Security & Data Integrity**:
   - Strict RBAC (`requireAuth`, `requireApprovedGuide`, `requireAdmin`, owner role promotion).
   - Comprehensive IDOR prevention on cancellations, listings, and updates.
   - Clean network error translation and zero mock bypasses.

---

## Documentation

- [SETUP.md](file:///d:/ghomoo/SETUP.md): Local environment setup, database configuration, and running instructions.
- [API_CONTRACTS.md](file:///d:/ghomoo/API_CONTRACTS.md): Full REST API endpoint contracts and payloads.
- [FRONTEND_ARCHITECTURE.md](file:///d:/ghomoo/FRONTEND_ARCHITECTURE.md): Frontend architectural patterns, route guards, and directory structure.
- [FRONTEND_HANDOVER.md](file:///d:/ghomoo/FRONTEND_HANDOVER.md): Verification matrix, test suites, and operational notes.

---

## Testing & Verification

```bash
# Backend unit test suites (93/93 passing)
npm --prefix backend run build
npx --prefix backend tsx backend/scripts/test-user-routes-unit.ts
npx --prefix backend tsx backend/scripts/test-guide-routes-unit.ts
npx --prefix backend tsx backend/scripts/test-admin-review-unit.ts
npx --prefix backend tsx backend/scripts/test-guide-dashboard-unit.ts
npx --prefix backend tsx backend/scripts/test-guide-requests-unit.ts
npx --prefix backend tsx backend/scripts/test-property-routes-unit.ts

# Frontend lint (0 errors) & production build (75/75 routes)
npm --prefix frontend run lint
npm --prefix frontend run build
```

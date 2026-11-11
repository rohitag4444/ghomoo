# Ghomoo Frontend Architecture

## 1. Technology Overview

- **Framework**: Next.js 16.4.2 (Turbopack, App Router)
- **UI Runtime**: React 19
- **Styling**: Vanilla CSS with platform tokens (`styles/main.css`, `styles/platform.css`, `styles/animations.css`)
- **Authentication**: Firebase Client SDK + Backend MongoDB profile synchronization
- **Communication**: Custom Typed HTTP API client (`client.ts`) with network exception mapping

---

## 2. Directory Structure

```
frontend/
├── app/
│   ├── (platform)/
│   │   ├── become-a-guide/page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx
│   │   │   ├── bookings/page.tsx
│   │   │   ├── stays/page.tsx       <-- Traveller hotel reservations & cancellation
│   │   │   ├── requests/page.tsx
│   │   │   ├── wishlist/page.tsx
│   │   │   ├── reviews/page.tsx
│   │   │   ├── profile/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── guide-dashboard/
│   │   │   ├── page.tsx
│   │   │   ├── experiences/page.tsx
│   │   │   ├── bookings/page.tsx
│   │   │   ├── requests/page.tsx
│   │   │   ├── availability/page.tsx
│   │   │   ├── reviews/page.tsx
│   │   │   ├── profile/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── hotel-dashboard/
│   │   │   ├── page.tsx             <-- Owner metrics & revenue overview
│   │   │   ├── properties/page.tsx  <-- Owner property portfolio
│   │   │   ├── bookings/page.tsx    <-- Guest reservation response portal
│   │   │   ├── profile/page.tsx     <-- Host credentials
│   │   │   └── settings/page.tsx    <-- Host notification preferences
│   │   ├── hotels/
│   │   │   ├── page.tsx             <-- Hotel discovery & filter engine
│   │   │   └── [id]/page.tsx        <-- Hotel details & booking widget
│   │   ├── list-your-hotel/page.tsx <-- 7-step owner property listing form
│   │   ├── booking/property/confirmation/[id]/page.tsx <-- Stay booking confirmation & reference
│   │   ├── admin/
│   │   │   ├── guide-applications/page.tsx
│   │   │   └── properties/page.tsx   <-- Admin hotel & stay listing review
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   └── page.tsx                     <-- Landing page with isolated HotelCtaSection
├── src/
│   ├── components/
│   │   ├── cards/
│   │   │   ├── DestinationCard.tsx
│   │   │   ├── ExperienceCard.tsx
│   │   │   ├── GuideCard.tsx
│   │   │   └── PropertyCard.tsx     <-- Verified stay cards with nightly rate & capacity
│   │   ├── home/
│   │   │   └── HotelCtaSection.tsx  <-- Scoped CTA banner between guide CTA and footer
│   │   ├── layout/
│   │   │   ├── PlatformHeader.tsx   <-- Navigation with Hotels and role-aware dashboard links
│   │   │   └── PlatformShell.tsx
│   │   └── dashboard/
│   │       ├── DashboardFrame.tsx   <-- Role guards (traveller, guide, owner, admin)
│   │       └── DashboardMetric.tsx
│   ├── context/
│   │   └── AuthContext.tsx          <-- Multi-role state & session management
│   ├── features/
│   │   ├── auth/
│   │   │   └── AuthCard.tsx         <-- Minimalist signin/signup with dual role selector
│   │   ├── dashboard/
│   │   │   ├── TravellerViews.tsx
│   │   │   ├── TravellerGuideRequestsView.tsx
│   │   │   ├── TravellerHotelBookingsView.tsx <-- Traveller hotel reservations & cancellation
│   │   │   ├── GuideViews.tsx
│   │   │   ├── GuideOpenRequestsView.tsx
│   │   │   ├── GuideExperienceManager.tsx
│   │   │   └── HotelOwnerViews.tsx  <-- Overview, Properties, and Guest Reservations views
│   │   ├── hotels/
│   │   │   ├── HotelExplorer.tsx    <-- Filterable hotel catalog
│   │   │   ├── HotelDetailsView.tsx <-- Image gallery, amenities, and booking widget
│   │   │   ├── HotelListingForm.tsx <-- Validated 7-step property submission with draft persistence
│   │   │   └── PropertyBookingConfirmation.tsx <-- Verified reservation voucher
│   │   ├── guides/
│   │   │   └── BecomeGuideForm.tsx  <-- Name validation & application
│   │   └── admin/
│   │       ├── AdminGuideApplicationsView.tsx <-- Guide applicant review
│   │       └── AdminPropertiesView.tsx        <-- Hotel & stay listing review
│   └── services/
│       ├── api/client.ts            <-- Robust network error handling & auth tokens
│       ├── firebase-auth.service.ts
│       ├── guide.service.ts
│       ├── guideRequest.service.ts
│       ├── property.service.ts      <-- Stay catalog, owner creation, stats, and admin review
│       ├── propertyBooking.service.ts <-- Stay reservations, cancellation, and owner response
│       └── admin.service.ts
```

---

## 3. Role-Based Navigation & Access Control

### Auth Flow & Redirection
1. **Traveller**:
   - Accesses `/dashboard`, `/dashboard/bookings` (experiences), `/dashboard/stays` (hotel reservations), `/dashboard/requests`.
   - Explores stays via `/hotels` and books properties via `/hotels/[id]`.
2. **Hotel Partner / Property Owner**:
   - Onboards via `/list-your-hotel`. Submitting a property automatically assigns `role: "owner"`.
   - Accesses `/hotel-dashboard` with dedicated sidebar navigation (`Overview`, `My properties`, `Reservations`, `Profile`, `Settings`).
   - Receives reservation inquiries and accepts (`confirmed`) or declines (`rejected`) bookings.
3. **Guide Applicant / Guide**:
   - On registration with "Guide" account type: Provisions safe `"traveller"` role in MongoDB with `guideStatus: "pending"`.
   - Redirects to `/guide-dashboard`.
   - Upon admin approval: Automatically promoted to `role: "guide"`, unlocking all privileged tabs.
4. **Admin**:
   - Signs in through standard `/login` page using configured admin email and password.
   - Accesses `/admin/guide-applications` and `/admin/properties`.
   - Switcher banner allows toggle between Guide Application Review and Hotel & Property Listing Review.

---

## 4. Error Handling & Resilience

- **Network Failures**: `client.ts` catches `TypeError: Failed to fetch` or `ECONNREFUSED` and maps them to a clear message: `"Unable to connect to Ghoomo server. Please check your network connection or verify the backend is running."`
- **Race Condition Prevention**: Guide request acceptance and stay reservations prevent concurrent double-booking with `409 Conflict` on overlapping dates or simultaneous acceptance.
- **IDOR Protection**: Route guards on frontend and backend guarantee users only view and cancel their own guide requests and property bookings.

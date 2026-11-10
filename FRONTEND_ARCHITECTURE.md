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
│   │   ├── admin/
│   │   │   └── guide-applications/page.tsx
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   └── page.tsx                     <-- Untouched landing page
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── PlatformHeader.tsx   <-- Cleaned nav on auth pages
│   │   │   └── PlatformShell.tsx
│   │   └── dashboard/
│   │       ├── DashboardFrame.tsx   <-- Role guards & sidebar nav
│   │       └── DashboardMetric.tsx
│   ├── context/
│   │   └── AuthContext.tsx          <-- Multi-role state & session management
│   ├── features/
│   │   ├── auth/
│   │   │   └── AuthCard.tsx         <-- Minimalist signin/signup with dual role selector
│   │   ├── dashboard/
│   │   │   ├── TravellerViews.tsx
│   │   │   ├── TravellerGuideRequestsView.tsx
│   │   │   ├── GuideViews.tsx       <-- Pending guide vs Approved guide experiences
│   │   │   ├── GuideOpenRequestsView.tsx
│   │   │   └── GuideExperienceManager.tsx
│   │   ├── guides/
│   │   │   └── BecomeGuideForm.tsx  <-- Name validation & application
│   │   └── admin/
│   │       └── AdminGuideApplicationsView.tsx <-- Status filtering & review controls
│   └── services/
│       ├── api/client.ts            <-- Robust network error handling & auth tokens
│       ├── firebase-auth.service.ts
│       ├── guide.service.ts
│       ├── guideRequest.service.ts
│       └── admin.service.ts
```

---

## 3. Role-Based Navigation & Access Control

### Auth Flow & Redirection
1. **Traveller**: Redirects to `/dashboard` upon login or registration.
2. **Guide Applicant / Guide**:
   - On registration with "Guide" account type: Provisions safe `"traveller"` role in MongoDB with `guideStatus: "pending"`.
   - Redirects to `/guide-dashboard`.
   - Before admin approval: Enters the **Pending Guide Experience**:
     - View application status, submitted location, languages, and bio.
     - Access `/guide-dashboard`, `/guide-dashboard/profile`, and `/guide-dashboard/settings`.
     - Direct edit button to `/become-a-guide` to adjust application details.
     - Privileged features (catalog experiences, bookings, availability toggle, reviews) are locked with an informative explanation.
   - Upon admin approval: Automatically promoted to `role: "guide"`, unlocking all privileged tabs.
3. **Admin**:
   - Signs in through standard `/login` page using configured admin email and password.
   - Redirects to `/admin/guide-applications`.
   - No public "Admin" link in public header.
   - Multi-tab application review view (Pending, Approved, Rejected, All).

---

## 4. Error Handling & Resilience

- **Network Failures**: `client.ts` catches `TypeError: Failed to fetch` or `ECONNREFUSED` and maps them to a clear message: `"Unable to connect to Ghoomo server. Please check your network connection or verify the backend is running."`
- **Race Condition Prevention**: Guide request acceptance sends `409 Conflict` to the client if another guide accepted concurrently, prompting an immediate UI notification and automatic feed refresh.
- **IDOR Protection**: Route guards on frontend and backend guarantee users only view and cancel their own guide requests.


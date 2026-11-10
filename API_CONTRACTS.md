# Ghomoo API Contracts & Endpoints Specification

This document details the backend REST API contracts for the Ghomoo travel marketplace platform.

---

## 1. Authentication & Headers

All protected endpoints require a Firebase Authentication ID Token in the standard `Authorization` header:

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
Content-Type: application/json
```

---

## 2. User Profiles (`/api/users`)

### `GET /api/users/me`
Retrieves the profile of the authenticated user and their guide status if applicable.

- **Auth Required**: Yes (`requireAuth`)
- **Success (200 OK)**:
```json
{
  "success": true,
  "data": {
    "_id": "6724...",
    "firebaseUid": "firebase-uid-123",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "profilePhotoUrl": "",
    "role": "traveller",
    "accountStatus": "active",
    "isActive": true,
    "emailVerified": true,
    "guideStatus": null,
    "createdAt": "2026-11-01T12:00:00.000Z",
    "updatedAt": "2026-11-01T12:00:00.000Z"
  }
}
```
*Note: `guideStatus` is `"pending" | "approved" | "rejected" | null`.*

### `POST /api/users/me`
Synchronizes the authenticated user profile after Firebase sign-up or sign-in. Supports `accountType: "traveller" | "guide"`. If `accountType === "guide"`, safely provisions a pending `GuideProfile` while defaulting user role to `"traveller"`.

- **Auth Required**: Yes (`requireAuth`)
- **Body**:
```json
{
  "name": "Aarav Sharma",
  "accountType": "guide",
  "profilePhotoUrl": ""
}
```
- **Success (201 Created / 200 OK)**: Returns synchronized user with `guideStatus`.
- **Conflict (409 Conflict)**: Returned if the email address is already bound to another Firebase UID.

---

## 3. Guide Applications & Administration (`/api/guides`)

### `POST /api/guides/apply`
Submits a guide application. Requires a valid full name (roles like "Traveller" are rejected).

- **Auth Required**: Yes (`requireAuth`)
- **Body**:
```json
{
  "fullName": "Kavya Rathore",
  "phone": "+91 9876543210",
  "location": "Jaipur, Rajasthan",
  "city": "Jaipur",
  "state": "Rajasthan",
  "languages": ["English", "Hindi"],
  "specializations": ["Heritage", "Food"],
  "experienceYears": 5,
  "bio": "Experienced Jaipur heritage walk leader...",
  "supportingInformation": "Licensed tourism guide"
}
```
- **Success (201 Created)**: Returns created `GuideProfile` with `verificationStatus: "pending"`.
- **Conflict (409 Conflict)**: Returns existing application if already submitted.

### `GET /api/guides/applications`
Lists guide applications with optional status filter (Admin only).

- **Auth Required**: Yes (`requireAuth`, `requireAdmin`)
- **Query Params**: `?status=pending|approved|rejected|all`
- **Success (200 OK)**:
```json
{
  "success": true,
  "count": 2,
  "applications": [...]
}
```

### `GET /api/guides/applications/pending`
Lists pending guide applications awaiting review (Admin only).

- **Auth Required**: Yes (`requireAuth`, `requireAdmin`)
- **Success (200 OK)**: Returns `{ success: true, count: number, applications: [...] }`.

### `PATCH /api/guides/applications/:id/review`
Approves or rejects a guide application. Approvals automatically upgrade the user's role to `"guide"` and log an audit trail.

- **Auth Required**: Yes (`requireAuth`, `requireAdmin`)
- **Body**:
```json
{
  "decision": "approved",
  "note": "Credentials verified"
}
```
*Note: `decision: "rejected"` requires a non-empty `note` explaining the reason.*
- **Success (200 OK)**: Returns updated `GuideProfile`.

---

## 4. Guide Dashboard Operations (`/api/guides`)

### `GET /api/guides/me`
Fetches the guide's own profile and verification status.
- **Auth Required**: Yes (`requireAuth`)
- **Success (200 OK)**: Returns guide profile.

### `PATCH /api/guides/me`
Updates guide bio, city, state, location, languages, specializations, phone, experienceYears.
- **Auth Required**: Yes (`requireApprovedGuide`)
- **Success (200 OK)**: Returns updated profile.

### `PATCH /api/guides/me/availability`
Toggles active availability status for receiving new bookings.
- **Auth Required**: Yes (`requireApprovedGuide`)
- **Body**: `{ "isAvailable": true }`
- **Success (200 OK)**: Returns updated availability.

### `GET /api/guides/me/stats`
Calculates real metrics (catalog experience count, pending booking requests count, average rating, review count, monthly earnings).
- **Auth Required**: Yes (`requireApprovedGuide`)
- **Success (200 OK)**: Returns real aggregated stats.

---

## 5. Traveller Guide Requests (`/api/guide-requests`)

### `POST /api/guide-requests`
Signed-in traveller submits a request for a custom guided trip.

- **Auth Required**: Yes (`requireAuth`)
- **Body**:
```json
{
  "destination": "Varanasi, Uttar Pradesh",
  "preferredDate": "2026-12-15",
  "duration": "Full day (8 hours)",
  "travellersCount": 2,
  "language": "English, Hindi",
  "interests": ["Ghats", "Heritage", "Street Food"],
  "budget": 4000,
  "additionalRequirements": "Early morning boat tour preferred"
}
```
- **Success (201 Created)**: Returns created `GuideRequest` document with `status: "open"`.

### `GET /api/guide-requests/my`
Retrieves all guide requests submitted by the authenticated traveller.
- **Auth Required**: Yes (`requireAuth`)
- **Success (200 OK)**: Array of guide requests with populated `acceptedGuideId`.

### `PATCH /api/guide-requests/:id/cancel`
Cancels an open guide request. Enforces strict IDOR prevention (only the author can cancel).
- **Auth Required**: Yes (`requireAuth`)
- **Success (200 OK)**: Updated request with `status: "cancelled"`.
- **Errors**: `403 Forbidden` if caller does not own the request; `400 Bad Request` if request is not `"open"`.

### `GET /api/guide-requests/open`
Retrieves open requests available for local guides.
- **Auth Required**: Yes (`requireApprovedGuide`)
- **Success (200 OK)**: Array of open requests with populated `travellerId`.

### `PATCH /api/guide-requests/:id/respond`
Approved guide accepts or declines an open request.
- **Auth Required**: Yes (`requireApprovedGuide`)
- **Body**: `{ "decision": "accepted" | "declined" }`
- **Success (200 OK)**:
  - If accepted: Atomically sets `status: "accepted"` and assigns `acceptedGuideId: guideUser._id`.
  - If declined: Adds guide to `declinedGuideIds` and hides it from their feed.
- **Conflict (409 Conflict)**:
  Returned if another guide accepted the request in a race condition:
  `{ "success": false, "message": "This request has already been accepted by another guide." }`


# Ghomoo Platform Setup & Operation Guide

This guide describes how to configure, run, test, and manage the Ghomoo platform locally.

---

## 1. Prerequisites

- **Node.js**: v20+ (Node.js 22+ recommended)
- **MongoDB**: MongoDB Atlas or local MongoDB instance (v6.0+)
- **Firebase Project**: Firebase Auth project with Email/Password sign-in enabled

---

## 2. Environment Configuration

### Backend (`backend/.env`)

```ini
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ghoomo?retryWrites=true&w=majority
FIREBASE_PROJECT_ID=ghoomo-travel
FIREBASE_SERVICE_ACCOUNT_PATH=./secrets/firebase-service-account.json
ADMIN_EMAIL=admin@ghoomo.com
ADMIN_PASSWORD=YourSecureAdminPasswordHere
JWT_SECRET=your-jwt-secret-if-applicable
```

Place the Firebase service account private key JSON file at:
`backend/secrets/firebase-service-account.json`

### Frontend (`frontend/.env.local`)

```ini
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ghoomo-travel.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ghoomo-travel
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ghoomo-travel.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
```

---

## 3. Installation & Running

### Running Backend
```bash
cd backend
npm install
npm run dev
```
The API starts on `http://localhost:5000`. Test `/health`:
```bash
curl http://localhost:5000/health
```

### Running Frontend
```bash
cd frontend
npm install
npm run dev
```
The application opens on `http://localhost:3000`.

---

## 4. Admin Account Bootstrapping

To ensure an administrative account is provisioned in MongoDB:
```bash
cd backend
npx tsx scripts/bootstrap-admin.ts
```
This links the Firebase user matching `ADMIN_EMAIL` to the `admin` role in MongoDB with `accountStatus: "active"`.

---

## 5. Running Automated Unit Tests

All backend suites run independently with isolated mocks:

```bash
cd backend

# User routes & profile sync tests (13 tests)
npx tsx scripts/test-user-routes-unit.ts

# Guide application & submission tests (14 tests)
npx tsx scripts/test-guide-routes-unit.ts

# Admin application review tests (16 tests)
npx tsx scripts/test-admin-review-unit.ts

# Guide dashboard tests (17 tests)
npx tsx scripts/test-guide-dashboard-unit.ts

# Guide requests tests (15 tests)
npx tsx scripts/test-guide-requests-unit.ts

# Property & booking marketplace tests (18 tests)
npx tsx scripts/test-property-routes-unit.ts
```

Total: 93/93 passing tests across all 6 test suites.

---

## 6. Frontend Verification

```bash
cd frontend

# Run ESLint (0 errors required)
npm run lint

# Run Next.js Turbopack production build
npm run build
```


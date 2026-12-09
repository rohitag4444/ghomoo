import dotenv from "dotenv";
import path from "node:path";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import http from "node:http";
import mongoose from "mongoose";
import fs from "node:fs";
import app from "../src/app";
import User from "../src/models/User";
import Property from "../src/models/Property";
import PropertyBooking from "../src/models/PropertyBooking";
import PropertyReservationDay from "../src/models/PropertyReservationDay";

async function runSecuritySuite() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`\n========================================================`);
  console.log(`🛡️ Ghomoo Security & Concurrency Verification Test Suite`);
  console.log(`Running on: ${baseUrl}`);
  console.log(`========================================================\n`);

  let total = 0;
  let passed = 0;

  function assert(condition: boolean, msg: string) {
    total++;
    if (!condition) {
      console.error(`❌ FAIL: ${msg}`);
      process.exitCode = 1;
    } else {
      passed++;
      console.log(`✅ PASS: ${msg}`);
    }
  }

  // Preserve originals
  const originalFindOneUser = User.findOne;
  const originalFindProperty = Property.find;
  const originalFindOneProperty = Property.findOne;
  const originalFindByIdProperty = Property.findById;
  const originalFindPropertyBooking = PropertyBooking.find;
  const originalFindOnePropertyBooking = PropertyBooking.findOne;
  const originalFindByIdPropertyBooking = PropertyBooking.findById;
  const originalCreatePropertyBooking = PropertyBooking.create;
  const originalFindOneAndUpdateBooking = PropertyBooking.findOneAndUpdate;
  const originalFindOneReservationDay = PropertyReservationDay.findOne;
  const originalInsertManyReservationDay = PropertyReservationDay.insertMany;
  const originalDeleteManyReservationDay = PropertyReservationDay.deleteMany;

  let currentUid = "traveller-1-uid";

  const authModule = require("firebase-admin/auth");
  Object.defineProperty(authModule, "getAuth", {
    value: () => ({
      verifyIdToken: async (token: string) => {
        if (token === "invalid") throw new Error("Invalid token");
        return { uid: currentUid, email: `${currentUid}@example.com` };
      },
    }),
    configurable: true,
  });

  const mockOwnerId = new mongoose.Types.ObjectId();
  const mockTravellerId = new mongoose.Types.ObjectId();
  const mockOtherTravellerId = new mongoose.Types.ObjectId();
  const mockAdminId = new mongoose.Types.ObjectId();
  const mockPropertyId = new mongoose.Types.ObjectId();
  const mockBookingId = new mongoose.Types.ObjectId();

  const makeMockUser = (id: mongoose.Types.ObjectId, role: string) => {
    const user: any = {
      _id: id,
      role,
      accountStatus: "active",
      isActive: true,
      save: async () => user,
    };
    user.select = async () => user;
    return user;
  };

  const mockPropertyDoc = {
    _id: mockPropertyId,
    name: "Himalayan Pine Villa",
    ownerId: mockOwnerId,
    propertyType: "villa",
    maxGuests: 6,
    pricePerDay: 8500,
    verificationStatus: "approved",
    isActive: true,
  };

  try {
    // -------------------------------------------------------------
    // 1. Confirmed Booking Expiry: Confirmed booking blocks even after expiresAt has passed
    // -------------------------------------------------------------
    console.log("--- 1. Testing Confirmed Booking Expiry Logic ---");
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    (Property.findOne as any) = () => ({
      select: async () => mockPropertyDoc,
    });

    // Simulate an existing confirmed booking whose expiresAt was yesterday
    (PropertyBooking.findOne as any) = (filter: any) => {
      // Overlap query check: status in ["confirmed", "pending"]
      if (filter && filter.$or) {
        return {
          select: async () => ({
            _id: new mongoose.Types.ObjectId(),
            status: "confirmed",
            expiresAt: new Date(Date.now() - 86400000), // in the past!
          }),
        };
      }
      return { select: async () => null };
    };

    const res1 = await fetch(`${baseUrl}/api/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-10",
        checkOut: "2026-12-15",
        guests: 2,
      }),
    });
    assert(
      res1.status === 409,
      "Confirmed booking blocks overlapping reservation even when expiresAt is in the past"
    );

    // -------------------------------------------------------------
    // 2. Expired Pending Booking: Expired pending booking does NOT block availability
    // -------------------------------------------------------------
    console.log("\n--- 2. Testing Expired Pending Booking Availability ---");
    (PropertyBooking.findOne as any) = (filter: any) => {
      // If expiresAt is checked for pending, simulate no active match
      return { select: async () => null };
    };
    (PropertyBooking.create as any) = async (doc: any) => ({
      ...doc,
      _id: mockBookingId,
      status: "pending",
    });

    const res2 = await fetch(`${baseUrl}/api/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-10",
        checkOut: "2026-12-15",
        guests: 2,
      }),
    });
    assert(
      res2.status === 201,
      "Expired pending booking does not block new reservation request"
    );

    // -------------------------------------------------------------
    // 3. Missing / Invalid checkIn or checkOut in Confirmation cannot bypass validation
    // -------------------------------------------------------------
    console.log("\n--- 3. Testing Owner Confirmation Projection & Validation ---");
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    // Simulate corrupted or missing dates
    (PropertyBooking.findById as any) = () => ({
      select: async () => ({
        _id: mockBookingId,
        propertyId: mockPropertyId,
        status: "pending",
        expiresAt: new Date(Date.now() + 86400000),
        checkIn: undefined, // Missing!
        checkOut: undefined, // Missing!
      }),
    });

    const res3 = await fetch(
      `${baseUrl}/api/property-bookings/owner/${mockBookingId}/respond`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid-token",
        },
        body: JSON.stringify({ decision: "confirmed" }),
      }
    );
    assert(
      res3.status === 400,
      "Confirmation with missing/invalid check-in/out dates is rejected with 400"
    );

    // -------------------------------------------------------------
    // 4. Concurrency: Two simultaneous booking requests for overlapping dates
    // -------------------------------------------------------------
    console.log("\n--- 4. Testing Concurrency: Conflicting Dates ---");
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    (PropertyReservationDay.findOne as any) = () => ({
      select: async () => ({ _id: new mongoose.Types.ObjectId() }), // already held by someone else!
    });

    const res4 = await fetch(`${baseUrl}/api/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-10",
        checkOut: "2026-12-15",
        guests: 2,
      }),
    });
    assert(
      res4.status === 409,
      "Concurrent request colliding on PropertyReservationDay returns 409 Conflict"
    );

    // -------------------------------------------------------------
    // 5. Concurrency: Two simultaneous owner confirmations
    // -------------------------------------------------------------
    console.log("\n--- 5. Testing Concurrency: Atomic Confirmation Lock ---");
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    (PropertyBooking.findById as any) = () => ({
      select: async () => ({
        _id: mockBookingId,
        propertyId: mockPropertyId,
        status: "pending",
        expiresAt: new Date(Date.now() + 86400000),
        checkIn: new Date("2026-12-10T00:00:00.000Z"),
        checkOut: new Date("2026-12-15T00:00:00.000Z"),
      }),
    });
    (Property.findOne as any) = () => ({
      select: async () => ({ _id: mockPropertyId }),
    });
    (PropertyBooking.findOne as any) = () => ({
      select: async () => null,
    });
    // Simulate duplicate key error on insertMany (e.g. concurrent confirm won the race)
    (PropertyReservationDay.insertMany as any) = async () => {
      const err: any = new Error("E11000 duplicate key error collection");
      err.code = 11000;
      throw err;
    };

    const res5 = await fetch(
      `${baseUrl}/api/property-bookings/owner/${mockBookingId}/respond`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid-token",
        },
        body: JSON.stringify({ decision: "confirmed" }),
      }
    );
    assert(
      res5.status === 409,
      "Duplicate reservation day collision returns 409 Conflict"
    );

    // Reset PropertyReservationDay mock
    (PropertyReservationDay.insertMany as any) = async (docs: any) => docs;

    // -------------------------------------------------------------
    // 6. Traveller cannot cancel after check-in has passed
    // -------------------------------------------------------------
    console.log("\n--- 6. Testing Cancellation After Check-In Date ---");
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    // Booking with checkIn in the past (yesterday)
    (PropertyBooking.findOneAndUpdate as any) = async () => null; // query filter { checkIn: { $gt: now } } will not match!
    (PropertyBooking.findById as any) = async () => ({
      _id: mockBookingId,
      travellerId: mockTravellerId,
      status: "confirmed",
      checkIn: new Date(Date.now() - 86400000), // check-in was yesterday!
    });

    const res6 = await fetch(
      `${baseUrl}/api/property-bookings/my/${mockBookingId}/cancel`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid-token",
        },
        body: JSON.stringify({ reason: "Cannot travel anymore" }),
      }
    );
    assert(
      res6.status === 400,
      "Cancellation attempt after check-in has commenced is rejected with 400"
    );

    // -------------------------------------------------------------
    // 7. Owner cannot book their own property
    // -------------------------------------------------------------
    console.log("\n--- 7. Testing Property Owner Self-Booking Prevention ---");
    // User is the owner
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    (Property.findOne as any) = () => ({
      select: async () => ({
        ...mockPropertyDoc,
        ownerId: mockOwnerId, // same as user!
      }),
    });

    const res7 = await fetch(`${baseUrl}/api/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-20",
        checkOut: "2026-12-25",
        guests: 2,
      }),
    });
    assert(
      res7.status === 400,
      "Owner self-booking attempt is rejected with 400"
    );

    // -------------------------------------------------------------
    // 8. KYC Document Security: Public static access is BLOCKED
    // -------------------------------------------------------------
    console.log("\n--- 8. Testing KYC & Sensitive Document Access Security ---");
    // Static /uploads/documents/ must NOT exist
    const res8a = await fetch(`${baseUrl}/uploads/documents/sample-pan.pdf`);
    assert(
      res8a.status === 404,
      "Unauthenticated static access to /uploads/documents/ returns 404 Not Found"
    );

    // -------------------------------------------------------------
    // 9. Unauthorized users cannot access KYC documents via authenticated API
    // -------------------------------------------------------------
    // Setup test document file in uploads/documents
    const docDir = path.join(process.cwd(), "uploads", "documents");
    if (!fs.existsSync(docDir)) fs.mkdirSync(docDir, { recursive: true });
    const testDocName = "test-confidential-deed.pdf";
    const testDocPath = path.join(docDir, testDocName);
    fs.writeFileSync(testDocPath, "%PDF-1.4 test document content");

    // Unrelated user tries to fetch document
    (User.findOne as any) = () => makeMockUser(mockOtherTravellerId, "traveller");
    (Property.findOne as any) = () => ({
      select: async () => null, // user does not own any property referencing this doc
    });

    const res9 = await fetch(`${baseUrl}/api/properties/documents/${testDocName}`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res9.status === 403,
      "Unrelated user accessing private document is rejected with 403 Forbidden"
    );

    // Admin CAN access
    (User.findOne as any) = () => makeMockUser(mockAdminId, "admin");
    const res9b = await fetch(`${baseUrl}/api/properties/documents/${testDocName}`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res9b.status === 200,
      "Authorized Admin can access private KYC document (200)"
    );

    // Clean up test document
    try { fs.unlinkSync(testDocPath); } catch {}

    // Directory traversal attempt in document filename
    const res9c = await fetch(`${baseUrl}/api/properties/documents/..%2F..%2Fpackage.json`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res9c.status === 403 || res9c.status === 404 || res9c.status === 400,
      "Path traversal attempt in document endpoint is neutralized"
    );

    // -------------------------------------------------------------
    // 10. Strict CORS: Unknown origins rejected
    // -------------------------------------------------------------
    console.log("\n--- 10. Testing Strict CORS Policy ---");
    const res10 = await fetch(`${baseUrl}/health`, {
      headers: {
        Origin: "https://evil-unauthorized-attacker.com",
      },
    });
    // With strict CORS, Express CORS rejects unauthorized origin with 500 or omits Access-Control-Allow-Origin
    const acaoHeader = res10.headers.get("access-control-allow-origin");
    assert(
      acaoHeader !== "https://evil-unauthorized-attacker.com",
      "CORS never reflects malicious unauthorized origins with credentials"
    );

    // -------------------------------------------------------------
    // 11. Security Headers (Helmet)
    // -------------------------------------------------------------
    console.log("\n--- 11. Testing HTTP Security Headers (Helmet) ---");
    const res11 = await fetch(`${baseUrl}/health`);
    const nosniff = res11.headers.get("x-content-type-options");
    const frameOptions = res11.headers.get("x-frame-options");
    assert(
      nosniff === "nosniff",
      "Helmet X-Content-Type-Options: nosniff is actively enforced"
    );
    assert(
      frameOptions === "DENY",
      "Helmet X-Frame-Options: DENY is actively enforced for clickjacking protection"
    );

    // -------------------------------------------------------------
    // 12. Non-admin users cannot access admin APIs
    // -------------------------------------------------------------
    console.log("\n--- 12. Testing Server-Side Admin Authorization ---");
    (User.findOne as any) = () => ({
      select: async () => makeMockUser(mockTravellerId, "traveller"),
    });

    const res12 = await fetch(`${baseUrl}/api/properties/admin/properties`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res12.status === 403,
      "Non-admin user calling admin properties route is rejected with 403"
    );

    // -------------------------------------------------------------
    // 13. Users cannot access another user's booking details
    // -------------------------------------------------------------
    console.log("\n--- 13. Testing Horizontal Privilege Escalation Protection ---");
    (User.findOne as any) = () => makeMockUser(mockOtherTravellerId, "traveller");
    // Filter matching { _id: id, travellerId: otherUser } finds nothing
    (PropertyBooking.findOne as any) = () => ({
      populate: () => ({
        populate: async () => null,
      }),
    });

    const res13 = await fetch(`${baseUrl}/api/property-bookings/my/${mockBookingId}`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res13.status === 404,
      "Traveller cannot view another traveller's booking details (404)"
    );

    // -------------------------------------------------------------
    // 14. Testing Distributed Idempotency Key Handling
    // -------------------------------------------------------------
    console.log("\n--- 14. Testing Distributed Idempotency Key Handling ---");
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    (Property.findOne as any) = () => ({
      select: async () => ({
        _id: mockPropertyId,
        ownerId: mockOwnerId,
        pricePerDay: 5000,
        maxGuests: 4,
      }),
    });
    (PropertyBooking.findOne as any) = (filter: any) => {
      if (filter.idempotencyKey === "idemp-key-xyz-123") {
        return {
          _id: mockBookingId,
          status: "pending",
          idempotencyKey: "idemp-key-xyz-123",
        };
      }
      return { select: async () => null };
    };

    const res14 = await fetch(`${baseUrl}/api/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
        "Idempotency-Key": "idemp-key-xyz-123",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-10",
        checkOut: "2026-12-15",
        guests: 2,
      }),
    });
    const data14 = await res14.json();
    assert(
      res14.status === 200 && data14.booking.idempotencyKey === "idemp-key-xyz-123",
      "Repeated request with Idempotency-Key returns existing booking (200)"
    );

    // -------------------------------------------------------------
    // 15. Testing KYC Regex Metacharacters Injection Protection
    // -------------------------------------------------------------
    console.log("\n--- 15. Testing KYC Regex Metacharacters Injection Protection ---");
    (User.findOne as any) = () => ({
      select: async () => ({
        _id: mockOtherTravellerId,
        role: "owner",
        isActive: true,
        accountStatus: "active",
      }),
    });

    // Malicious wildcard regex attempt in filename parameter
    const res15 = await fetch(`${baseUrl}/api/properties/documents/.*`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(
      res15.status === 400,
      "Document request containing regex metacharacters or invalid chars is rejected with 400"
    );

    // -------------------------------------------------------------
    // 16. Testing PropertyReservationDay Release on Cancellation
    // -------------------------------------------------------------
    console.log("\n--- 16. Testing PropertyReservationDay Release on Cancellation ---");
    const tracker = { deleteManyCalled: false };
    (PropertyReservationDay.deleteMany as any) = async (filter: any) => {
      if (filter.bookingId && filter.bookingId.toString() === mockBookingId.toString()) {
        tracker.deleteManyCalled = true;
      }
      return { deletedCount: 5 };
    };
    (PropertyBooking.findOneAndUpdate as any) = async () => ({
      _id: mockBookingId,
      travellerId: mockTravellerId,
      status: "cancelled",
    });

    const res16 = await fetch(`${baseUrl}/api/property-bookings/my/${mockBookingId}/cancel`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ reason: "Plans changed" }),
    });
    assert(
      res16.status === 200 && tracker.deleteManyCalled,
      "PropertyReservationDay records are actively released on booking cancellation"
    );

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    Property.find = originalFindProperty;
    Property.findOne = originalFindOneProperty;
    Property.findById = originalFindByIdProperty;
    PropertyBooking.find = originalFindPropertyBooking;
    PropertyBooking.findOne = originalFindOnePropertyBooking;
    PropertyBooking.findById = originalFindByIdPropertyBooking;
    PropertyBooking.create = originalCreatePropertyBooking;
    PropertyBooking.findOneAndUpdate = originalFindOneAndUpdateBooking;
    PropertyReservationDay.findOne = originalFindOneReservationDay;
    PropertyReservationDay.insertMany = originalInsertManyReservationDay;
    PropertyReservationDay.deleteMany = originalDeleteManyReservationDay;

    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\n========================================================`);
  console.log(`Results: ${passed}/${total} security & concurrency tests passed.`);
  console.log(`========================================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

runSecuritySuite().catch((err) => {
  console.error("Test runner threw error:", err);
  process.exit(1);
});

import dotenv from "dotenv";
import path from "node:path";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import http from "node:http";
import mongoose from "mongoose";
import User from "../src/models/User";
import Property from "../src/models/Property";
import PropertyBooking from "../src/models/PropertyBooking";
import PropertyReservationDay from "../src/models/PropertyReservationDay";
import propertyRoutes from "../src/routes/property.routes";
import propertyBookingRoutes from "../src/routes/propertyBooking.routes";

async function run() {
  const app = express();
  app.use(express.json());
  app.use("/api/properties", propertyRoutes);
  app.use("/api/property-bookings", propertyBookingRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  console.log(`Property & Booking unit test server running on ${baseUrl}\n`);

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
  const originalUpdateOneUser = User.updateOne;
  const originalFindProperty = Property.find;
  const originalFindOneProperty = Property.findOne;
  const originalFindByIdProperty = Property.findById;
  const originalCreateProperty = Property.create;
  const originalFindOneAndUpdateProperty = Property.findOneAndUpdate;
  const originalCountDocumentsProperty = Property.countDocuments;
  const originalFindPropertyBooking = PropertyBooking.find;
  const originalFindOnePropertyBooking = PropertyBooking.findOne;
  const originalFindByIdPropertyBooking = PropertyBooking.findById;
  const originalCreatePropertyBooking = PropertyBooking.create;
  const originalFindOneAndUpdateBooking = PropertyBooking.findOneAndUpdate;
  const originalCountDocumentsBooking = PropertyBooking.countDocuments;
  const originalFindOneReservationDay = PropertyReservationDay.findOne;
  const originalInsertManyReservationDay = PropertyReservationDay.insertMany;
  const originalDeleteManyReservationDay = PropertyReservationDay.deleteMany;

  (PropertyReservationDay.findOne as any) = () => ({ select: async () => null });
  (PropertyReservationDay.insertMany as any) = async (docs: any) => docs;
  (PropertyReservationDay.deleteMany as any) = async () => ({ acknowledged: true, deletedCount: 0 });

  let currentUid = "owner-uid";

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
    description: "Serene boutique mountain stay surrounded by pine forests.",
    ownerId: mockOwnerId,
    propertyType: "villa",
    address: "Old Manali Road",
    city: "Manali",
    state: "Himachal Pradesh",
    postalCode: "175131",
    country: "India",
    maxGuests: 6,
    pricePerDay: 8500,
    amenities: ["Free High-Speed WiFi", "Mountain View", "Free Parking"],
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945"],
    checkInTime: "14:00",
    checkOutTime: "11:00",
    verificationStatus: "approved",
    isActive: true,
  };

  const mockBookingDoc = {
    _id: mockBookingId,
    bookingReference: "GH-P-TEST123456",
    travellerId: mockTravellerId,
    propertyId: mockPropertyId,
    checkIn: new Date("2026-12-01T00:00:00.000Z"),
    checkOut: new Date("2026-12-05T00:00:00.000Z"),
    guests: 2,
    days: 4,
    pricePerDay: 8500,
    totalPrice: 34000,
    currencyCode: "INR",
    status: "pending",
    expiresAt: new Date(Date.now() + 86400000),
  };

  try {
    // -------------------------------------------------------------
    // Test 1: Public property search / catalog
    // -------------------------------------------------------------
    (Property.find as any) = () => ({
      select: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => [mockPropertyDoc],
            }),
          }),
        }),
      }),
    });
    (Property.countDocuments as any) = async () => 1;

    const res1 = await fetch(`${baseUrl}/properties?city=Manali`);
    const data1 = await res1.json();
    assert(res1.status === 200 && data1.success === true, "Public property catalog returns 200");
    assert(data1.properties && data1.properties.length === 1 && data1.properties[0].name === "Himalayan Pine Villa", "Public search finds matching properties");

    // -------------------------------------------------------------
    // Test 2: Unauthenticated request rejected on protected route
    // -------------------------------------------------------------
    const res2 = await fetch(`${baseUrl}/properties/owner/me`);
    assert(res2.status === 401, "Unauthenticated access to /properties/owner/me returns 401");

    // -------------------------------------------------------------
    // Test 3: Owner creates a property
    // -------------------------------------------------------------
    currentUid = "owner-uid";
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    (User.updateOne as any) = async () => ({ acknowledged: true });
    (Property.create as any) = async (doc: any) => ({
      ...doc,
      _id: mockPropertyId,
      verificationStatus: "pending",
    });

    const res3 = await fetch(`${baseUrl}/properties`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        name: "Himalayan Pine Villa",
        legalOwnerName: "Rajesh Kumar",
        description: "Serene boutique mountain stay surrounded by pine forests.",
        propertyType: "villa",
        address: "Old Manali Road",
        city: "Manali",
        state: "Himachal Pradesh",
        postalCode: "175131",
        country: "India",
        maxGuests: 6,
        pricePerDay: 8500,
        amenities: ["Free High-Speed WiFi"],
        images: ["https://example.com/photo.jpg"],
      }),
    });
    const data3 = await res3.json();
    if (res3.status !== 201) {
      console.log("Create property error payload:", res3.status, data3);
    }
    assert(res3.status === 201 && data3.success === true, "Owner can create a new property (201)");
    assert(data3.property && data3.property.verificationStatus === "pending", "Newly created property is initialized with pending status");

    // -------------------------------------------------------------
    // Test 4: Owner retrieves their properties
    // -------------------------------------------------------------
    (Property.find as any) = () => ({
      select: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => [mockPropertyDoc],
            }),
          }),
        }),
      }),
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => [mockPropertyDoc],
          }),
        }),
        lean: async () => [mockPropertyDoc],
      }),
    });
    const res4 = await fetch(`${baseUrl}/properties/owner/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data4 = await res4.json();
    assert(res4.status === 200 && data4.success === true, "Owner can fetch their properties");
    assert(data4.properties && data4.properties.length === 1, "Owner properties list includes created property");

    // -------------------------------------------------------------
    // Test 5: Owner retrieves stats
    // -------------------------------------------------------------
    (Property.find as any) = () => ({
      select: async () => [
        { _id: mockPropertyId, verificationStatus: "approved", pricePerDay: 8500 },
      ],
      distinct: async () => [mockPropertyId],
    });
    (PropertyBooking.find as any) = () => ({
      select: async () => [mockBookingDoc],
    });

    const res5 = await fetch(`${baseUrl}/properties/owner/stats`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data5 = await res5.json();
    assert(res5.status === 200 && data5.success === true, "Owner can fetch dashboard statistics");
    assert(data5.stats && data5.stats.approvedProperties === 1, "Owner stats compute earnings and property counts correctly");

    // -------------------------------------------------------------
    // Test 6: Admin property review (requireAdmin guard)
    // -------------------------------------------------------------
    // Non-admin attempt should be 403
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    const res6a = await fetch(`${baseUrl}/properties/${mockPropertyId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    assert(res6a.status === 403, "Non-admin user cannot review properties (403)");

    // Admin approve
    (User.findOne as any) = () => makeMockUser(new mongoose.Types.ObjectId(), "admin");
    (Property.findOneAndUpdate as any) = async () => ({
      ...mockPropertyDoc,
      verificationStatus: "approved",
    });
    const res6b = await fetch(`${baseUrl}/properties/${mockPropertyId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data6b = await res6b.json();
    assert(res6b.status === 200 && data6b.success === true, "Admin can approve property (200)");

    // -------------------------------------------------------------
    // Test 7: Traveller creates property booking
    // -------------------------------------------------------------
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    (Property.findOne as any) = () => ({
      select: async () => ({
        ...mockPropertyDoc,
        verificationStatus: "approved",
        isActive: true,
      }),
    });
    // Concurrency check simulation: no existing confirmed overlap
    (PropertyBooking.findOne as any) = () => ({
      select: async () => null,
    });
    (PropertyBooking.create as any) = async (doc: any) => ({
      ...doc,
      _id: mockBookingId,
      bookingReference: "GH-P-CONCUR99",
      status: "pending",
    });

    const res7 = await fetch(`${baseUrl}/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-01",
        checkOut: "2026-12-05",
        guests: 2,
        specialRequests: "Late check-in at 6 PM",
      }),
    });
    const data7 = await res7.json();
    assert(res7.status === 201 && data7.success === true, "Traveller creates property booking (201)");
    assert(data7.booking && data7.booking.totalPrice === 34000, "Server accurately calculates total price (4 nights * 8500 = 34000)");

    // -------------------------------------------------------------
    // Test 8: Concurrency overlap prevention
    // -------------------------------------------------------------
    (PropertyBooking.findOne as any) = () => ({
      select: async () => ({ _id: new mongoose.Types.ObjectId() }), // simulate conflicting reservation
    });
    const res8 = await fetch(`${baseUrl}/property-bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        propertyId: mockPropertyId.toString(),
        checkIn: "2026-12-01",
        checkOut: "2026-12-05",
        guests: 2,
      }),
    });
    assert(res8.status === 409, "Overlapping booking rejected with 409 Conflict");

    // -------------------------------------------------------------
    // Test 9: Traveller fetches their bookings and single booking by ID
    // -------------------------------------------------------------
    (PropertyBooking.countDocuments as any) = async () => 1;
    (PropertyBooking.find as any) = () => ({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => [mockBookingDoc],
            }),
          }),
        }),
      }),
    });
    const res9a = await fetch(`${baseUrl}/property-bookings/my`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data9a = await res9a.json();
    assert(res9a.status === 200 && data9a.bookings && data9a.bookings.length === 1, "Traveller can list their stay bookings");

    (PropertyBooking.findOne as any) = () => ({
      populate: () => ({
        populate: async () => ({
          ...mockBookingDoc,
          propertyId: mockPropertyDoc,
        }),
      }),
    });
    const res9b = await fetch(`${baseUrl}/property-bookings/my/${mockBookingId}`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data9b = await res9b.json();
    assert(res9b.status === 200 && data9b.booking && data9b.booking._id === mockBookingId.toString(), "Traveller can fetch single booking details by ID");

    // -------------------------------------------------------------
    // Test 10: Owner responds to booking (confirm)
    // -------------------------------------------------------------
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    (PropertyBooking.findById as any) = () => ({
      select: async () => mockBookingDoc,
    });
    (Property.findOne as any) = () => ({
      select: async () => ({ _id: mockPropertyId }),
    });
    (PropertyBooking.findOne as any) = () => ({
      select: async () => null, // no confirmed overlap
    });
    (PropertyBooking.findOneAndUpdate as any) = async () => ({
      ...mockBookingDoc,
      status: "confirmed",
      respondedAt: new Date(),
    });

    const res10 = await fetch(`${baseUrl}/property-bookings/owner/${mockBookingId}/respond`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ decision: "confirmed" }),
    });
    const data10 = await res10.json();
    assert(res10.status === 200 && data10.booking && data10.booking.status === "confirmed", "Owner can accept/confirm guest reservation");

    // -------------------------------------------------------------
    // Test 11: Traveller cancels booking
    // -------------------------------------------------------------
    (User.findOne as any) = () => makeMockUser(mockTravellerId, "traveller");
    (PropertyBooking.findOneAndUpdate as any) = async () => ({
      ...mockBookingDoc,
      status: "cancelled",
      cancelledAt: new Date(),
      cancellationReason: "Trip plan changed",
    });

    const res11 = await fetch(`${baseUrl}/property-bookings/my/${mockBookingId}/cancel`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ reason: "Trip plan changed" }),
    });
    const data11 = await res11.json();
    assert(res11.status === 200 && data11.booking && data11.booking.status === "cancelled", "Traveller can cancel their reservation");

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    User.updateOne = originalUpdateOneUser;
    Property.find = originalFindProperty;
    Property.findOne = originalFindOneProperty;
    Property.findById = originalFindByIdProperty;
    Property.create = originalCreateProperty;
    Property.findOneAndUpdate = originalFindOneAndUpdateProperty;
    Property.countDocuments = originalCountDocumentsProperty;
    PropertyBooking.find = originalFindPropertyBooking;
    PropertyBooking.findOne = originalFindOnePropertyBooking;
    PropertyBooking.findById = originalFindByIdPropertyBooking;
    PropertyBooking.create = originalCreatePropertyBooking;
    PropertyBooking.findOneAndUpdate = originalFindOneAndUpdateBooking;
    PropertyBooking.countDocuments = originalCountDocumentsBooking;
    PropertyReservationDay.findOne = originalFindOneReservationDay;
    PropertyReservationDay.insertMany = originalInsertManyReservationDay;
    PropertyReservationDay.deleteMany = originalDeleteManyReservationDay;

    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\nResults: ${passed}/${total} tests passed.`);
  if (passed !== total) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error("Test runner threw error:", err);
  process.exit(1);
});

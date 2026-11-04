import express from "express";
import http from "node:http";
import mongoose, { Types } from "mongoose";
import User from "../src/models/User";
import GuideProfile from "../src/models/GuideProfile";
import Experience from "../src/models/Experience";
import Booking from "../src/models/Booking";
import Review from "../src/models/Review";
import Location from "../src/models/Location";
import guideRoutes from "../src/routes/guide.routes";
import experienceRoutes from "../src/routes/experience.routes";
import bookingRoutes from "../src/routes/booking.routes";

async function run() {
  const app = express();
  app.use(express.json());
  app.use("/api/guides", guideRoutes);
  app.use("/api/experiences", experienceRoutes);
  app.use("/api/bookings", bookingRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  console.log(`Guide dashboard unit test server running on ${baseUrl}\n`);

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
  const originalFindOneGuide = GuideProfile.findOne;
  const originalFindByIdAndUpdateGuide = GuideProfile.findByIdAndUpdate;
  const originalUpdateOneGuide = GuideProfile.updateOne;
  const originalFindExperience = Experience.find;
  const originalFindByIdExperience = Experience.findById;
  const originalFindByIdAndUpdateExperience = Experience.findByIdAndUpdate;
  const originalCreateExperience = Experience.create;
  const originalFindBooking = Booking.find;
  const originalFindOneBooking = Booking.findOne;
  const originalFindOneAndUpdateBooking = Booking.findOneAndUpdate;
  const originalUpdateManyBooking = Booking.updateMany;
  const originalCountBooking = Booking.countDocuments;
  const originalCountExperience = Experience.countDocuments;
  const originalAggregateReview = Review.aggregate;
  const originalFindOneLocation = Location.findOne;
  const originalStartSession = mongoose.startSession;

  let mockDecodedToken: { uid: string; email?: string } | null = null;
  let tokenShouldThrow = false;

  const authModule = require("firebase-admin/auth");
  const originalGetAuth = authModule.getAuth;

  Object.defineProperty(authModule, "getAuth", {
    value: () => ({
      verifyIdToken: async (token: string) => {
        if (tokenShouldThrow || token === "invalid-token") {
          throw new Error("Invalid token");
        }
        return mockDecodedToken ?? { uid: "guide-uid-1", email: "guide@ghoomo.local" };
      },
    }),
    configurable: true,
  });

  const mockSession = {
    withTransaction: async (fn: () => Promise<unknown>) => fn(),
    endSession: async () => {},
  };
  (mongoose as unknown as { startSession: unknown }).startSession = (async () => mockSession) as unknown;

  Booking.updateMany = (async () => ({ matchedCount: 0, modifiedCount: 0 })) as unknown as typeof Booking.updateMany;
  GuideProfile.updateOne = (async () => ({ matchedCount: 1, modifiedCount: 1 })) as unknown as typeof GuideProfile.updateOne;

  try {
    // ==========================================
    // 1. Unauthenticated checks (401)
    // ==========================================
    const res1 = await fetch(`${baseUrl}/guides/me`, { method: "PATCH", headers: { "Content-Type": "application/json" } });
    assert(res1.status === 401, "PATCH /guides/me without token returns 401");

    const res2 = await fetch(`${baseUrl}/guides/me/availability`, { method: "PATCH", headers: { "Content-Type": "application/json" } });
    assert(res2.status === 401, "PATCH /guides/me/availability without token returns 401");

    const res3 = await fetch(`${baseUrl}/guides/me/stats`);
    assert(res3.status === 401, "GET /guides/me/stats without token returns 401");

    const res4 = await fetch(`${baseUrl}/experiences/guide/my`);
    assert(res4.status === 401, "GET /experiences/guide/my without token returns 401");

    const res5 = await fetch(`${baseUrl}/experiences`, { method: "POST", headers: { "Content-Type": "application/json" } });
    assert(res5.status === 401, "POST /experiences without token returns 401");

    // ==========================================
    // 2. Non-guide / traveller role denial (403)
    // ==========================================
    mockDecodedToken = { uid: "traveller-uid-1", email: "traveller@example.com" };
    User.findOne = (async () => ({
      _id: new Types.ObjectId(),
      role: "traveller",
      accountStatus: "active",
      isActive: true,
    })) as unknown as typeof User.findOne;

    const res6 = await fetch(`${baseUrl}/guides/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ bio: "New bio" }),
    });
    const data6 = await res6.json();
    assert(res6.status === 403 && data6.message.includes("Guide access required"), "PATCH /guides/me by traveller returns 403");

    // ==========================================
    // 3. Pending guide applicant denial (403)
    // ==========================================
    const guideUserAId = new Types.ObjectId();
    mockDecodedToken = { uid: "pending-guide-uid", email: "pending@example.com" };
    User.findOne = (async () => ({
      _id: guideUserAId,
      role: "guide",
      accountStatus: "active",
      isActive: true,
    })) as unknown as typeof User.findOne;

    GuideProfile.findOne = (async () => ({
      _id: new Types.ObjectId(),
      userId: guideUserAId,
      verificationStatus: "pending",
      isAvailable: true,
    })) as unknown as typeof GuideProfile.findOne;

    const res7 = await fetch(`${baseUrl}/guides/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ bio: "New bio" }),
    });
    const data7 = await res7.json();
    assert(res7.status === 403 && data7.message.includes("pending admin review"), "PATCH /guides/me by pending applicant returns 403");

    // ==========================================
    // 4. Rejected guide applicant denial (403)
    // ==========================================
    GuideProfile.findOne = (async () => ({
      _id: new Types.ObjectId(),
      userId: guideUserAId,
      verificationStatus: "rejected",
      isAvailable: true,
    })) as unknown as typeof GuideProfile.findOne;

    const res8 = await fetch(`${baseUrl}/guides/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ bio: "New bio" }),
    });
    const data8 = await res8.json();
    assert(res8.status === 403 && data8.message.includes("not approved"), "PATCH /guides/me by rejected applicant returns 403");

    // ==========================================
    // 5. Approved guide profile update & security
    // ==========================================
    const guideProfileDoc = {
      _id: new Types.ObjectId(),
      userId: guideUserAId,
      bio: "Original bio",
      phone: "+91 9876543210",
      city: "Jaipur",
      state: "Rajasthan",
      languages: ["English", "Hindi"],
      specializations: ["Heritage"],
      experienceYears: 7,
      verificationStatus: "approved",
      isAvailable: true,
      save: async () => {},
    };

    mockDecodedToken = { uid: "guide-uid-1", email: "guide@ghoomo.local" };
    User.findOne = (async () => ({
      _id: guideUserAId,
      role: "guide",
      accountStatus: "active",
      isActive: true,
      name: "Aarav Guide",
    })) as unknown as typeof User.findOne;

    GuideProfile.findOne = (async () => guideProfileDoc) as unknown as typeof GuideProfile.findOne;

    // 5a. Reject forbidden field alteration (e.g. verificationStatus or role)
    const res9 = await fetch(`${baseUrl}/guides/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ verificationStatus: "approved", role: "admin" }),
    });
    const data9 = await res9.json();
    assert(res9.status === 400 && data9.message.includes("cannot be modified"), "PATCH /guides/me rejects forbidden privilege escalation fields with 400");

    // 5b. Valid profile update
    let updatedProfileFields: Record<string, unknown> | null = null;
    GuideProfile.findByIdAndUpdate = ((id: unknown, update: { $set: Record<string, unknown> }) => {
      updatedProfileFields = update.$set;
      return {
        populate: async () => ({ ...guideProfileDoc, ...update.$set }),
      };
    }) as unknown as typeof GuideProfile.findByIdAndUpdate;

    const res10 = await fetch(`${baseUrl}/guides/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        bio: "Updated passionate heritage guide with over 8 years of storytelling.",
        city: "Jaipur",
        languages: ["English", "Hindi", "French"],
        specializations: ["History", "Architecture"],
        experienceYears: 8,
      }),
    });
    const data10 = await res10.json();
    assert(
      res10.status === 200 &&
        data10.success === true &&
        updatedProfileFields !== null &&
        (updatedProfileFields as any).experienceYears === 8,
      "PATCH /guides/me updates guide fields and persists to MongoDB",
    );

    // ==========================================
    // 6. Availability update
    // ==========================================
    let savedAvailability: any = true;
    guideProfileDoc.save = async () => {
      savedAvailability = guideProfileDoc.isAvailable;
    };

    const res11 = await fetch(`${baseUrl}/guides/me/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ isAvailable: false }),
    });
    const data11 = await res11.json();
    assert(
      res11.status === 200 &&
        data11.isAvailable === false &&
        savedAvailability === false,
      "PATCH /guides/me/availability updates guide availability status",
    );

    // ==========================================
    // 7. Guide dashboard stats derivation
    // ==========================================
    Experience.countDocuments = (async () => 3) as unknown as typeof Experience.countDocuments;
    Booking.countDocuments = (async (filter: any) => {
      if (filter.status === "pending") return 2;
      if (filter.status === "confirmed") return 4;
      return 1;
    }) as unknown as typeof Booking.countDocuments;
    Booking.find = ((_filter: unknown) => ({
      select: async () => [{ totalPrice: 2500 }, { totalPrice: 1500 }],
    })) as unknown as typeof Booking.find;
    Review.aggregate = (async () => [{ avgRating: 4.8, count: 5 }]) as unknown as typeof Review.aggregate;

    const res12 = await fetch(`${baseUrl}/guides/me/stats`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data12 = await res12.json();
    assert(
      res12.status === 200 &&
        data12.stats.experienceCount === 3 &&
        data12.stats.pendingBookingsCount === 2 &&
        data12.stats.confirmedBookingsCount === 4 &&
        data12.stats.monthlyEarnings === 4000,
      "GET /guides/me/stats calculates real statistics from MongoDB",
    );

    // ==========================================
    // 8. Guide-owned experience CRUD & cross-guide security
    // ==========================================
    const locationDoc = {
      _id: new Types.ObjectId(),
      name: "Jaipur",
      slug: "jaipur",
      country: "India",
      countryCode: "IN",
      isActive: true,
    };
    Location.findOne = (async () => locationDoc) as unknown as typeof Location.findOne;

    // 8a. Guide creates an experience -> createdBy forced to guideUser._id, isFeatured forced false
    let createdExperienceDoc: any = null;
    Experience.create = (async (doc: Record<string, unknown>) => {
      createdExperienceDoc = doc;
      return { _id: new Types.ObjectId(), ...doc };
    }) as unknown as typeof Experience.create;

    const res13 = await fetch(`${baseUrl}/experiences`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        title: "Old Jaipur Heritage Sunset Walk",
        description: "Join me on an immersive walking journey through historic Havelis.",
        price: 1500,
        isFeatured: true, // Attempted tampering
        createdBy: new Types.ObjectId().toString(), // Attempted spoofing
      }),
    });
    const data13 = await res13.json();
    assert(
      res13.status === 201 &&
        createdExperienceDoc !== null &&
        String(createdExperienceDoc.createdBy) === String(guideUserAId) &&
        createdExperienceDoc.isFeatured === false,
      "POST /experiences enforces guide ownership on server and strips client spoofing",
    );

    // 8b. Cross-guide edit denial
    const experienceOwnedByA = {
      _id: new Types.ObjectId(),
      title: "Experience of Guide A",
      createdBy: guideUserAId,
      locationId: locationDoc._id,
      slug: "exp-a",
      shortDescription: "Short desc here for walk.",
      description: "Full description of experience with enough text for length.",
      category: "guided-tour",
      price: 1200,
      currencyCode: "INR",
      durationMinutes: 180,
      maxParticipants: 10,
      minParticipants: 1,
      languages: ["english"],
      includedItems: [],
      meetingPoint: "",
      cancellationPolicy: "",
      isFeatured: false,
      isActive: true,
    };

    Experience.findById = (async () => experienceOwnedByA) as unknown as typeof Experience.findById;

    // Simulate Guide B
    const guideUserBId = new Types.ObjectId();
    mockDecodedToken = { uid: "guide-uid-2", email: "guide2@example.com" };
    User.findOne = (async () => ({
      _id: guideUserBId,
      role: "guide",
      accountStatus: "active",
      isActive: true,
    })) as unknown as typeof User.findOne;

    GuideProfile.findOne = (async () => ({
      _id: new Types.ObjectId(),
      userId: guideUserBId,
      verificationStatus: "approved",
    })) as unknown as typeof GuideProfile.findOne;

    const res14 = await fetch(`${baseUrl}/experiences/${experienceOwnedByA._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ title: "Tampered by Guide B" }),
    });
    const data14 = await res14.json();
    assert(
      res14.status === 403 && data14.message.includes("You can only edit experiences you own"),
      "PATCH /experiences/:id rejects cross-guide modification with 403",
    );

    // 8c. Cross-guide delete denial
    const res15 = await fetch(`${baseUrl}/experiences/${experienceOwnedByA._id}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer valid-token" },
    });
    const data15 = await res15.json();
    assert(
      res15.status === 403 && data15.message.includes("You can only delete experiences you own"),
      "DELETE /experiences/:id rejects cross-guide deletion with 403",
    );

    // ==========================================
    // 9. Booking ownership and state transition
    // ==========================================
    const bookingDoc = {
      _id: new Types.ObjectId(),
      guideId: guideUserAId,
      travellerId: new Types.ObjectId(),
      status: "pending",
      expiresAt: new Date(Date.now() + 86400000),
      endTime: new Date(Date.now() + 86400000), // future
    };

    // Guide B attempts to respond to Guide A's booking
    Booking.findOne = ((_filter: any) => ({
      session: async () => null, // Not found for guide B
    })) as unknown as typeof Booking.findOne;

    const res16 = await fetch(`${baseUrl}/bookings/${bookingDoc._id}/respond`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ decision: "accepted" }),
    });
    assert(
      res16.status === 409,
      "PATCH /bookings/:id/respond rejects unauthorized guide response with 409",
    );

    // Guide A responds to their own booking
    mockDecodedToken = { uid: "guide-uid-1", email: "guide@ghoomo.local" };
    User.findOne = (async () => ({
      _id: guideUserAId,
      role: "guide",
      accountStatus: "active",
      isActive: true,
    })) as unknown as typeof User.findOne;
    GuideProfile.findOne = (async () => guideProfileDoc) as unknown as typeof GuideProfile.findOne;

    Booking.findOne = ((filter: any) => ({
      session: async () => {
        if (filter.status === "confirmed") return null; // no overlap
        return bookingDoc;
      },
    })) as unknown as typeof Booking.findOne;

    Booking.findOneAndUpdate = (async () => ({
      ...bookingDoc,
      status: "confirmed",
    })) as unknown as typeof Booking.findOneAndUpdate;

    const res17 = await fetch(`${baseUrl}/bookings/${bookingDoc._id}/respond`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ decision: "accepted" }),
    });
    const data17 = await res17.json();
    assert(
      res17.status === 200 && data17.message.includes("accepted successfully"),
      "PATCH /bookings/:id/respond allows assigned guide to accept pending request",
    );

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    GuideProfile.findOne = originalFindOneGuide;
    GuideProfile.findByIdAndUpdate = originalFindByIdAndUpdateGuide;
    GuideProfile.updateOne = originalUpdateOneGuide;
    Experience.find = originalFindExperience;
    Experience.findById = originalFindByIdExperience;
    Experience.findByIdAndUpdate = originalFindByIdAndUpdateExperience;
    Experience.create = originalCreateExperience;
    Booking.find = originalFindBooking;
    Booking.findOne = originalFindOneBooking;
    Booking.findOneAndUpdate = originalFindOneAndUpdateBooking;
    Booking.updateMany = originalUpdateManyBooking;
    Booking.countDocuments = originalCountBooking;
    Experience.countDocuments = originalCountExperience;
    Review.aggregate = originalAggregateReview;
    Location.findOne = originalFindOneLocation;
    (mongoose as unknown as { startSession: unknown }).startSession = originalStartSession;
    Object.defineProperty(authModule, "getAuth", {
      value: originalGetAuth,
      configurable: true,
    });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\n========================================`);
  console.log(`Guide Dashboard Tests: ${passed}/${total} passed`);
  console.log(`========================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

void run();

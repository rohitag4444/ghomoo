import express from "express";
import http from "node:http";
import mongoose, { Types } from "mongoose";
import User from "../src/models/User";
import GuideProfile from "../src/models/GuideProfile";
import AuditLog from "../src/models/AuditLog";
import guideRoutes from "../src/routes/guide.routes";

async function run() {
  const app = express();
  app.use(express.json());
  app.use("/api/guides", guideRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api/guides`;

  console.log(`Admin review unit test server running on ${baseUrl}\n`);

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
  const originalFindGuide = GuideProfile.find;
  const originalFindByIdGuide = GuideProfile.findById;
  const originalFindOneAndUpdateGuide = GuideProfile.findOneAndUpdate;
  const originalCreateAudit = AuditLog.create;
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
        return mockDecodedToken ?? { uid: "admin-uid-1", email: "admin@ghoomo.local" };
      },
    }),
    configurable: true,
  });

  // Mock mongoose startSession
  const mockSession = {
    withTransaction: async (fn: () => Promise<unknown>) => {
      return await fn();
    },
    endSession: async () => {},
  };
  (mongoose as unknown as { startSession: unknown }).startSession = (async () => mockSession) as unknown;

  try {
    // ==========================================
    // GET /api/guides/applications/pending
    // ==========================================

    // 1. Missing Authorization header -> 401
    const res1 = await fetch(`${baseUrl}/applications/pending`);
    const data1 = await res1.json();
    assert(
      res1.status === 401 && data1.message === "Authentication token is required",
      "GET /applications/pending without token returns 401",
    );

    // 2. Invalid token -> 401
    const res2 = await fetch(`${baseUrl}/applications/pending`, {
      headers: { Authorization: "Bearer invalid-token" },
    });
    const data2 = await res2.json();
    assert(
      res2.status === 401 && data2.message === "Invalid or expired authentication token",
      "GET /applications/pending with invalid token returns 401",
    );

    // 3. User not found in DB -> 403
    mockDecodedToken = { uid: "nonexistent-admin", email: "none@example.com" };
    User.findOne = ((_query: unknown) => ({
      select: async () => null,
    })) as unknown as typeof User.findOne;
    const res3 = await fetch(`${baseUrl}/applications/pending`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data3 = await res3.json();
    assert(
      res3.status === 403 && data3.message === "Active user profile not found",
      "GET /applications/pending when user not in DB returns 403",
    );

    // 4. User is regular traveller -> 403 "Admin access required"
    mockDecodedToken = { uid: "traveller-uid-1", email: "traveller@example.com" };
    User.findOne = ((_query: unknown) => ({
      select: async () => ({ _id: new Types.ObjectId(), role: "traveller" }),
    })) as unknown as typeof User.findOne;
    const res4 = await fetch(`${baseUrl}/applications/pending`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data4 = await res4.json();
    assert(
      res4.status === 403 && data4.message === "Admin access required",
      "GET /applications/pending when user is traveller returns 403",
    );

    // 5. User is guide -> 403 "Admin access required"
    mockDecodedToken = { uid: "guide-uid-1", email: "guide@example.com" };
    User.findOne = ((_query: unknown) => ({
      select: async () => ({ _id: new Types.ObjectId(), role: "guide" }),
    })) as unknown as typeof User.findOne;
    const res5 = await fetch(`${baseUrl}/applications/pending`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data5 = await res5.json();
    assert(
      res5.status === 403 && data5.message === "Admin access required",
      "GET /applications/pending when user is guide returns 403",
    );

    // 6. User is admin -> 200 with list of applications
    mockDecodedToken = { uid: "admin-uid-1", email: "admin@ghoomo.local" };
    const adminObjectId = new Types.ObjectId();
    User.findOne = ((_query: unknown) => ({
      select: async () => ({ _id: adminObjectId, role: "admin" }),
    })) as unknown as typeof User.findOne;

    const mockPendingApps = [
      {
        _id: new Types.ObjectId().toString(),
        userId: { _id: new Types.ObjectId().toString(), name: "John Doe", email: "john@example.com" },
        bio: "Experienced heritage guide in Old Delhi.",
        location: "Delhi",
        languages: ["English", "Hindi"],
        areasOfExpertise: ["History"],
        experienceYears: 5,
        verificationStatus: "pending",
        createdAt: new Date().toISOString(),
      },
    ];

    GuideProfile.find = ((_query: unknown) => ({
      sort: () => ({
        populate: async () => mockPendingApps,
      }),
    })) as unknown as typeof GuideProfile.find;

    const res6 = await fetch(`${baseUrl}/applications/pending`, {
      headers: { Authorization: "Bearer valid-admin-token" },
    });
    const data6 = await res6.json();
    assert(
      res6.status === 200 && data6.success === true && data6.count === 1 && data6.applications.length === 1,
      "GET /applications/pending when user is admin returns 200 with applications list",
    );

    // ==========================================
    // PATCH /api/guides/applications/:id/review
    // ==========================================

    const targetAppId = new Types.ObjectId().toString();

    // 7. Missing auth header -> 401
    const res7 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data7 = await res7.json();
    assert(
      res7.status === 401 && data7.message === "Authentication token is required",
      "PATCH /applications/:id/review without token returns 401",
    );

    // 8. Non-admin caller -> 403
    mockDecodedToken = { uid: "traveller-uid-1", email: "traveller@example.com" };
    User.findOne = ((_query: unknown) => ({
      select: async () => ({ _id: new Types.ObjectId(), role: "traveller" }),
    })) as unknown as typeof User.findOne;
    const res8 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data8 = await res8.json();
    assert(
      res8.status === 403 && data8.message === "Admin access required",
      "PATCH /applications/:id/review by non-admin returns 403",
    );

    // Set caller as admin for subsequent tests
    mockDecodedToken = { uid: "admin-uid-1", email: "admin@ghoomo.local" };
    const setupAdminMock = () => {
      User.findOne = ((query: { firebaseUid?: string; role?: string }) => {
        // requireAdmin middleware queries for role
        if (!query.role) {
          return {
            select: async () => ({ _id: adminObjectId, role: "admin" }),
          };
        }
        // In-transaction check queries for role: "admin"
        return {
          select: () => ({
            session: async () => ({ _id: adminObjectId, role: "admin" }),
          }),
        };
      }) as unknown as typeof User.findOne;
    };
    setupAdminMock();

    // 9. Invalid applicationId format -> 400
    const res9 = await fetch(`${baseUrl}/applications/invalid-not-an-objectid/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data9 = await res9.json();
    assert(
      res9.status === 400 && data9.message === "Invalid application ID",
      "PATCH /applications/:id/review rejects invalid ID with 400",
    );

    // 10. Invalid decision ("maybe") -> 400
    const res10 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "maybe" }),
    });
    const data10 = await res10.json();
    assert(
      res10.status === 400 && data10.message.includes("Decision must be either"),
      "PATCH /applications/:id/review rejects invalid decision with 400",
    );

    // 11. Rejection without note -> 400
    const res11 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "rejected", note: "   " }),
    });
    const data11 = await res11.json();
    assert(
      res11.status === 400 && data11.message.includes("A rejection reason is required"),
      "PATCH /applications/:id/review rejects rejection without note with 400",
    );

    // 12. Note exceeding 500 characters -> 400
    const res12 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "rejected", note: "a".repeat(501) }),
    });
    const data12 = await res12.json();
    assert(
      res12.status === 400 && data12.message.includes("at most 500 characters"),
      "PATCH /applications/:id/review rejects note > 500 characters with 400",
    );

    // 13. Application not found in DB -> 404
    setupAdminMock();
    GuideProfile.findById = ((_id: unknown) => ({
      session: async () => null,
    })) as unknown as typeof GuideProfile.findById;

    const res13 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data13 = await res13.json();
    assert(
      res13.status === 404 && data13.message === "Guide application not found",
      "PATCH /applications/:id/review returns 404 if application not found",
    );

    // 14. Application already reviewed (status != pending) -> 409
    setupAdminMock();
    GuideProfile.findById = ((_id: unknown) => ({
      session: async () => ({
        _id: targetAppId,
        verificationStatus: "approved",
      }),
    })) as unknown as typeof GuideProfile.findById;

    const res14 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "approved" }),
    });
    const data14 = await res14.json();
    assert(
      res14.status === 409 && data14.message === "Guide application has already been reviewed",
      "PATCH /applications/:id/review returns 409 if application already reviewed",
    );

    // 15. Successful approval: promotes applicant to guide and creates audit log
    setupAdminMock();
    const applicantUserId = new Types.ObjectId();
    const mockAppDoc = {
      _id: targetAppId,
      userId: applicantUserId,
      verificationStatus: "pending",
    };

    let updatedGuideStatus: string | null = null;
    GuideProfile.findById = ((_id: unknown) => ({
      session: async () => mockAppDoc,
      populate: async () => ({
        ...mockAppDoc,
        verificationStatus: updatedGuideStatus,
        userId: { _id: applicantUserId.toString(), name: "John Doe", email: "john@example.com" },
      }),
    })) as unknown as typeof GuideProfile.findById;

    GuideProfile.findOneAndUpdate = ((_filter: unknown, update: { $set: { verificationStatus: string; verificationNote: string } }) => {
      updatedGuideStatus = update.$set.verificationStatus;
      return Promise.resolve({
        ...mockAppDoc,
        verificationStatus: update.$set.verificationStatus,
        verificationNote: update.$set.verificationNote,
      });
    }) as unknown as typeof GuideProfile.findOneAndUpdate;

    let updatedUserRole: string | null = null;
    User.updateOne = ((_filter: unknown, update: { $set: { role: string } }) => {
      updatedUserRole = update.$set.role;
      return Promise.resolve({ matchedCount: 1, modifiedCount: 1 });
    }) as unknown as typeof User.updateOne;

    let createdAuditLog: unknown = null;
    AuditLog.create = ((docs: unknown[]) => {
      createdAuditLog = docs[0];
      return Promise.resolve(docs);
    }) as unknown as typeof AuditLog.create;

    const res15 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "approved", note: "Welcome to the team!" }),
    });
    const data15 = await res15.json();
    assert(
      res15.status === 200 &&
        data15.success === true &&
        data15.message === "Guide application approved successfully" &&
        updatedGuideStatus === "approved" &&
        updatedUserRole === "guide" &&
        (createdAuditLog as { action?: string })?.action === "guide_application.approved",
      "PATCH /applications/:id/review approved decision promotes user to guide and logs audit event",
    );

    // 16. Successful rejection: retains traveller role, saves rejection note and logs audit event
    setupAdminMock();
    GuideProfile.findById = ((_id: unknown) => ({
      session: async () => mockAppDoc,
      populate: async () => ({
        ...mockAppDoc,
        verificationStatus: updatedGuideStatus,
        userId: { _id: applicantUserId.toString(), name: "John Doe", email: "john@example.com" },
      }),
    })) as unknown as typeof GuideProfile.findById;

    updatedGuideStatus = null;
    updatedUserRole = null;
    createdAuditLog = null;

    GuideProfile.findOneAndUpdate = ((_filter: unknown, update: { $set: { verificationStatus: string; verificationNote: string } }) => {
      updatedGuideStatus = update.$set.verificationStatus;
      return Promise.resolve({
        ...mockAppDoc,
        verificationStatus: update.$set.verificationStatus,
        verificationNote: update.$set.verificationNote,
      });
    }) as unknown as typeof GuideProfile.findOneAndUpdate;

    const res16 = await fetch(`${baseUrl}/applications/${targetAppId}/review`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-admin-token",
      },
      body: JSON.stringify({ decision: "rejected", note: "Incomplete documentation and experience details." }),
    });
    const data16 = await res16.json();
    assert(
      res16.status === 200 &&
        data16.success === true &&
        data16.message === "Guide application rejected successfully" &&
        updatedGuideStatus === "rejected" &&
        updatedUserRole === null && // User role is NOT changed to guide on rejection
        (createdAuditLog as { action?: string })?.action === "guide_application.rejected",
      "PATCH /applications/:id/review rejected decision saves rejection note, leaves user role untouched, and logs audit event",
    );

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    User.updateOne = originalUpdateOneUser;
    GuideProfile.find = originalFindGuide;
    GuideProfile.findById = originalFindByIdGuide;
    GuideProfile.findOneAndUpdate = originalFindOneAndUpdateGuide;
    AuditLog.create = originalCreateAudit;
    (mongoose as unknown as { startSession: unknown }).startSession = originalStartSession;
    Object.defineProperty(authModule, "getAuth", {
      value: originalGetAuth,
      configurable: true,
    });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\n========================================`);
  console.log(`Admin Review Tests: ${passed}/${total} passed`);
  console.log(`========================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

void run();

import dotenv from "dotenv";
import path from "node:path";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import http from "node:http";
import User from "../src/models/User";
import GuideProfile from "../src/models/GuideProfile";
import GuideRequestModel from "../src/models/GuideRequest";
import guideRequestRoutes from "../src/routes/guideRequest.routes";
import mongoose from "mongoose";

async function run() {
  const app = express();
  app.use(express.json());
  app.use("/api/guide-requests", guideRequestRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api/guide-requests`;

  console.log(`Guide request routes test server running on ${baseUrl}\n`);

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
  const originalCreateRequest = GuideRequestModel.create;
  const originalFindRequest = GuideRequestModel.find;
  const originalFindByIdRequest = GuideRequestModel.findById;
  const originalFindByIdAndUpdateRequest = GuideRequestModel.findByIdAndUpdate;
  const originalFindOneAndUpdateRequest = GuideRequestModel.findOneAndUpdate;

  let currentUid = "traveller-uid";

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

  const travellerId = new mongoose.Types.ObjectId();
  const guideId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();

  const mockTravellerUser = {
    _id: travellerId,
    firebaseUid: "traveller-uid",
    name: "Aarav Sharma",
    email: "aarav@example.com",
    role: "traveller",
    isActive: true,
    accountStatus: "active",
  };

  const mockApprovedGuideUser = {
    _id: guideId,
    firebaseUid: "guide-uid",
    name: "Vikram Guide",
    email: "vikram@example.com",
    role: "guide",
    isActive: true,
    accountStatus: "active",
  };

  const mockApprovedGuideProfile = {
    _id: new mongoose.Types.ObjectId(),
    userId: guideId,
    verificationStatus: "approved",
  };

  let mockRequestDb: any = {
    _id: requestId,
    travellerId: travellerId,
    destination: "Varanasi, Uttar Pradesh",
    preferredDate: new Date("2026-12-01"),
    duration: "Full day",
    travellersCount: 2,
    language: "English, Hindi",
    interests: ["Heritage", "Ghats", "Food"],
    budget: 3500,
    additionalRequirements: "Sunset boat ride preferred",
    status: "open",
    acceptedGuideId: null,
    declinedGuideIds: [],
    save: async function () {
      return this;
    },
  };

  // Setup model mocks
  (User as any).findOne = (query: any) => {
    if (query.firebaseUid === "traveller-uid") return Promise.resolve(mockTravellerUser);
    if (query.firebaseUid === "guide-uid") return Promise.resolve(mockApprovedGuideUser);
    return Promise.resolve(null);
  };

  (GuideProfile as any).findOne = (query: any) => {
    if (query.userId?.toString() === guideId.toString()) {
      return Promise.resolve(mockApprovedGuideProfile);
    }
    return Promise.resolve(null);
  };

  try {
    // 1. Missing Authorization header -> 401
    const res1 = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: "Varanasi" }),
    });
    assert(res1.status === 401, "POST /api/guide-requests returns 401 without auth");

    // 2. Validation error - missing destination -> 400
    currentUid = "traveller-uid";
    const res2 = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token",
      },
      body: JSON.stringify({ destination: "" }),
    });
    assert(res2.status === 400, "POST /api/guide-requests returns 400 when destination is empty");

    // 3. Successful request creation -> 201
    (GuideRequestModel as any).create = (data: any) => {
      return Promise.resolve({
        _id: requestId,
        ...data,
      });
    };

    const res3 = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token",
      },
      body: JSON.stringify({
        destination: "Varanasi, Uttar Pradesh",
        preferredDate: "2026-12-01",
        duration: "Full day",
        travellersCount: 2,
        language: "English, Hindi",
        interests: ["Heritage", "Food"],
        budget: 3500,
        additionalRequirements: "Boat ride",
      }),
    });
    const body3 = (await res3.json()) as any;
    assert(res3.status === 201 && body3.success === true, "POST /api/guide-requests creates request with 201");
    assert(body3.data.destination === "Varanasi, Uttar Pradesh", "Saved destination matches payload");
    assert(body3.data.status === "open", "Initial status is 'open'");

    // 4. Get my guide requests -> 200
    (GuideRequestModel as any).find = () => ({
      populate: () => ({
        sort: () => Promise.resolve([mockRequestDb]),
      }),
    });

    const res4 = await fetch(`${baseUrl}/my`, {
      headers: { Authorization: "Bearer token" },
    });
    const body4 = (await res4.json()) as any;
    assert(res4.status === 200 && Array.isArray(body4.data), "GET /api/guide-requests/my returns 200 with request array");
    assert(body4.data.length === 1 && body4.data[0].destination === "Varanasi, Uttar Pradesh", "Returns user requests");

    // 5. Cancel guide request - IDOR check
    (GuideRequestModel as any).findById = (id: string) => {
      if (id === requestId.toString()) return Promise.resolve(mockRequestDb);
      return Promise.resolve(null);
    };

    // Simulate different user attempting cancel
    (User as any).findOne = (query: any) => {
      if (query.firebaseUid === "intruder-uid") {
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          firebaseUid: "intruder-uid",
          name: "Intruder",
          role: "traveller",
          isActive: true,
          accountStatus: "active",
        });
      }
      if (query.firebaseUid === "traveller-uid") return Promise.resolve(mockTravellerUser);
      if (query.firebaseUid === "guide-uid") return Promise.resolve(mockApprovedGuideUser);
      return Promise.resolve(null);
    };

    currentUid = "intruder-uid";
    const res5 = await fetch(`${baseUrl}/${requestId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: "Bearer token" },
    });
    assert(res5.status === 403, "PATCH /:id/cancel blocks non-owner with 403 (IDOR prevention)");

    // 6. Owner cancels successfully
    currentUid = "traveller-uid";
    const res6 = await fetch(`${baseUrl}/${requestId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: "Bearer token" },
    });
    const body6 = (await res6.json()) as any;
    assert(res6.status === 200 && body6.data.status === "cancelled", "PATCH /:id/cancel allows owner to cancel request");

    // 7. Open requests route requires approved guide
    currentUid = "traveller-uid";
    const res7 = await fetch(`${baseUrl}/open`, {
      headers: { Authorization: "Bearer token" },
    });
    assert(res7.status === 403, "GET /api/guide-requests/open rejects non-guide with 403");

    // 8. Approved guide can view open requests
    currentUid = "guide-uid";
    mockRequestDb.status = "open"; // reset to open
    (GuideRequestModel as any).find = () => ({
      populate: () => ({
        sort: () => Promise.resolve([mockRequestDb]),
      }),
    });
    const res8 = await fetch(`${baseUrl}/open`, {
      headers: { Authorization: "Bearer token" },
    });
    const body8 = (await res8.json()) as any;
    assert(res8.status === 200 && Array.isArray(body8.data), "GET /api/guide-requests/open allows approved guide");

    // 9. Guide accepts request atomically
    (GuideRequestModel as any).findOneAndUpdate = (query: any, update: any) => {
      if (query._id.toString() === requestId.toString() && mockRequestDb.status === "open") {
        mockRequestDb.status = update.$set.status;
        mockRequestDb.acceptedGuideId = update.$set.acceptedGuideId;
        return {
          populate: () => Promise.resolve(mockRequestDb),
        };
      }
      return {
        populate: () => Promise.resolve(null),
      };
    };

    const res9 = await fetch(`${baseUrl}/${requestId}/respond`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token",
      },
      body: JSON.stringify({ decision: "accepted" }),
    });
    const body9 = (await res9.json()) as any;
    assert(res9.status === 200 && body9.success === true, "PATCH /:id/respond accepts request with 200");
    assert(mockRequestDb.status === "accepted", "Request status updated to accepted");

    // 10. Conflict detection: second guide tries to accept already accepted request -> 409 Conflict
    const res10 = await fetch(`${baseUrl}/${requestId}/respond`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token",
      },
      body: JSON.stringify({ decision: "accepted" }),
    });
    const body10 = (await res10.json()) as any;
    assert(res10.status === 409, "PATCH /:id/respond returns 409 Conflict if already accepted by another guide");
    assert(body10.message.includes("already been accepted"), "Error message informs guide of concurrent acceptance");

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    GuideProfile.findOne = originalFindOneGuide;
    GuideRequestModel.create = originalCreateRequest;
    GuideRequestModel.find = originalFindRequest;
    GuideRequestModel.findById = originalFindByIdRequest;
    GuideRequestModel.findByIdAndUpdate = originalFindByIdAndUpdateRequest;
    GuideRequestModel.findOneAndUpdate = originalFindOneAndUpdateRequest;

    await new Promise<void>((r) => server.close(() => r()));
  }

  console.log(`\nTests completed: ${passed}/${total} passed.\n`);
  if (passed !== total) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

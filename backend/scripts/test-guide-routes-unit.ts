import express from "express";
import http from "node:http";
import * as firebaseAuth from "firebase-admin/auth";
import User from "../src/models/User";
import GuideProfile from "../src/models/GuideProfile";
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

  console.log(`Guide routes test server running on ${baseUrl}\n`);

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
  const originalCreateGuide = GuideProfile.create;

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
        return mockDecodedToken ?? { uid: "test-uid", email: "test@example.com" };
      },
    }),
    configurable: true,
  });

  try {
    // 1. Missing Authorization header -> 401
    const res1 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio: "Sample bio for guide application" }),
    });
    const data1 = await res1.json();
    assert(res1.status === 401 && data1.message === "Authentication token is required", "POST /apply without token returns 401");

    // 2. Invalid token -> 401
    const res2 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer invalid-token",
      },
      body: JSON.stringify({ bio: "Sample bio for guide application" }),
    });
    const data2 = await res2.json();
    assert(res2.status === 401 && data2.message === "Invalid or expired authentication token", "POST /apply with invalid token returns 401");

    // 3. User not found in MongoDB -> 404
    mockDecodedToken = { uid: "missing-user-uid", email: "user@example.com" };
    User.findOne = (async () => null) as unknown as typeof User.findOne;
    const res3 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        bio: "I have been guiding travellers across Jaipur for over ten years.",
        languages: ["English", "Hindi"],
      }),
    });
    const data3 = await res3.json();
    assert(res3.status === 404 && data3.message === "Active user profile not found", "POST /apply when active user not found returns 404");

    // 4. Bio too short (< 40 chars) -> 400
    const mockUserDoc = {
      _id: "mongo-user-id-123",
      firebaseUid: "user-uid-1",
      name: "Aarav Sharma",
      email: "aarav@example.com",
      role: "traveller",
      isActive: true,
      accountStatus: "active",
      save: async () => {},
    };
    User.findOne = (async () => mockUserDoc) as unknown as typeof User.findOne;
    GuideProfile.findOne = (async () => null) as unknown as typeof GuideProfile.findOne;

    const res4 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        bio: "Short bio",
        languages: ["English"],
      }),
    });
    const data4 = await res4.json();
    assert(res4.status === 400 && data4.message.includes("Bio must be between 40 and 1000 characters"), "POST /apply rejects bio under 40 chars with 400");

    // 5. Empty languages array -> 400
    const res5 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        bio: "I have been guiding travellers across Jaipur for over ten years with deep passion.",
        languages: [],
      }),
    });
    const data5 = await res5.json();
    assert(res5.status === 400 && data5.message.includes("Languages must be an array of 1 to 20"), "POST /apply rejects empty languages with 400");

    // 6. Invalid experienceYears -> 400
    const res6 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        bio: "I have been guiding travellers across Jaipur for over ten years with deep passion.",
        languages: ["Hindi", "English"],
        experienceYears: 150,
      }),
    });
    const data6 = await res6.json();
    assert(res6.status === 400 && data6.message.includes("between 0 and 80"), "POST /apply rejects invalid experience years with 400");

    // 6a. Full name cannot be an account role -> 400
    const res6a = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        fullName: "Traveller",
        bio: "I have been guiding travellers across Jaipur for over ten years with deep passion.",
        languages: ["Hindi", "English"],
      }),
    });
    const data6a = await res6a.json();
    assert(res6a.status === 400 && data6a.message.includes("account role"), "POST /apply rejects account role as full name with 400");

    // 6b. Full name too short -> 400
    const res6b = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        fullName: "A",
        bio: "I have been guiding travellers across Jaipur for over ten years with deep passion.",
        languages: ["Hindi", "English"],
      }),
    });
    const data6b = await res6b.json();
    assert(res6b.status === 400 && data6b.message.includes("Full name must be between 2 and 100 characters"), "POST /apply rejects full name under 2 chars with 400");

    // 7. Valid application creates record with pending status, derives user identity from token & ignores client role tampering
    let createdDoc: any = null;
    GuideProfile.create = (async (doc: any) => {
      createdDoc = doc;
      return {
        ...doc,
        _id: "guide-profile-new-id",
        createdAt: new Date().toISOString(),
      };
    }) as unknown as typeof GuideProfile.create;

    const res7 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        fullName: "Aarav Sharma Updated",
        phone: "+91 9876543210",
        location: "Jaipur, Rajasthan",
        languages: ["Hindi", "English"],
        expertise: ["Heritage walks", "Street food"],
        experienceYears: 7,
        bio: "I have been guiding travellers across Jaipur for over seven years with deep passion for local culture.",
        supportingInformation: "Licensed regional guide certificate 2018",
        verificationStatus: "approved", // Client attempts to approve themselves
        role: "admin", // Client attempts role injection
        userId: "fake-user-id", // Client attempts userId spoofing
      }),
    });
    const data7 = await res7.json();

    assert(
      res7.status === 201 &&
      data7.success === true &&
      createdDoc?.userId === "mongo-user-id-123" &&
      createdDoc?.verificationStatus === "pending" &&
      createdDoc?.phone === "+91 9876543210" &&
      createdDoc?.city === "Jaipur" &&
      createdDoc?.state === "Rajasthan" &&
      createdDoc?.specializations?.includes("Heritage walks") &&
      createdDoc?.supportingInformation === "Licensed regional guide certificate 2018" &&
      mockUserDoc.role === "traveller" &&
      mockUserDoc.name === "Aarav Sharma Updated",
      "POST /apply creates application with pending status, persists all fields, and protects against tampering"
    );

    // 8. Duplicate application -> 409 Conflict with existing application
    const existingGuideDoc = {
      _id: "existing-guide-profile-id",
      userId: "mongo-user-id-123",
      bio: "Already an applicant in our database.",
      languages: ["English"],
      verificationStatus: "pending",
      createdAt: new Date().toISOString(),
    };
    GuideProfile.findOne = (async () => existingGuideDoc) as unknown as typeof GuideProfile.findOne;

    const res8 = await fetch(`${baseUrl}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({
        bio: "Trying to submit another application for the same account.",
        languages: ["Hindi"],
      }),
    });
    const data8 = await res8.json();
    assert(
      res8.status === 409 &&
      data8.success === false &&
      data8.verificationStatus === "pending" &&
      data8.application._id === "existing-guide-profile-id",
      "POST /apply detects duplicate application and returns 409 with existing application"
    );

    // 9. GET /me without token -> 401
    const res9 = await fetch(`${baseUrl}/me`);
    const data9 = await res9.json();
    assert(res9.status === 401 && data9.message === "Authentication token is required", "GET /me without token returns 401");

    // 10. GET /me when guide profile does not exist -> 404
    GuideProfile.findOne = (async () => null) as unknown as typeof GuideProfile.findOne;
    const res10 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data10 = await res10.json();
    assert(res10.status === 404 && data10.message === "Guide application not found", "GET /me when profile not found returns 404");

    // 11. GET /me when guide profile is pending -> 200 with application
    GuideProfile.findOne = (async () => existingGuideDoc) as unknown as typeof GuideProfile.findOne;
    const res11 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data11 = await res11.json();
    assert(
      res11.status === 200 &&
      data11.success === true &&
      data11.application.verificationStatus === "pending",
      "GET /me returns 200 with pending application"
    );

    // 12. GET /me when guide profile is rejected -> 200 with verification note
    const rejectedGuideDoc = {
      _id: "rejected-guide-id",
      userId: "mongo-user-id-123",
      bio: "Application was not approved.",
      languages: ["English"],
      verificationStatus: "rejected",
      verificationNote: "Incomplete regional certification documentation.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    GuideProfile.findOne = (async () => rejectedGuideDoc) as unknown as typeof GuideProfile.findOne;
    const res12 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data12 = await res12.json();
    assert(
      res12.status === 200 &&
      data12.success === true &&
      data12.application.verificationStatus === "rejected" &&
      data12.application.verificationNote === "Incomplete regional certification documentation.",
      "GET /me returns 200 with rejected application and verification note"
    );

    console.log(`\n🎉 All guide routes tests passed: ${passed}/${total}`);
  } finally {
    Object.defineProperty(authModule, "getAuth", {
      value: originalGetAuth,
      configurable: true,
    });
    User.findOne = originalFindOneUser;
    GuideProfile.findOne = originalFindOneGuide;
    GuideProfile.create = originalCreateGuide;
    server.close();
  }
}

run().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});


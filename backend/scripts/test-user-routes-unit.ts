import express from "express";
import http from "node:http";
import * as firebaseAuth from "firebase-admin/auth";
import User from "../src/models/User";
import requireAuth, { type AuthenticatedRequest } from "../src/middleware/auth";
import userRoutes from "../src/routes/user.routes";

async function run() {
  const app = express();
  app.use(express.json());
  app.use("/api/users", userRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api/users`;

  console.log(`Test server running on ${baseUrl}\n`);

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
  const originalGetAuth = firebaseAuth.getAuth;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;

  let mockDecodedToken: { uid: string; email?: string; email_verified?: boolean } | null = null;
  let tokenShouldThrow = false;

  // Mock firebase-admin getAuth().verifyIdToken
  const authModule = require("firebase-admin/auth");
  Object.defineProperty(authModule, "getAuth", {
    value: () => ({
      verifyIdToken: async (token: string) => {
        if (tokenShouldThrow || token === "invalid-token") {
          throw new Error("Invalid token");
        }
        return mockDecodedToken ?? { uid: "test-uid", email: "test@example.com", email_verified: true };
      },
    }),
    configurable: true,
  });

  try {
    // 1. Missing Authorization header returns 401
    const res1 = await fetch(`${baseUrl}/me`);
    const data1 = await res1.json();
    assert(res1.status === 401 && data1.message === "Authentication token is required", "Missing auth header returns 401");

    // 2. Malformed token prefix returns 401
    const res2 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Basic invalid" },
    });
    const data2 = await res2.json();
    assert(res2.status === 401 && data2.message === "Authentication token is required", "Malformed auth header returns 401");

    // 3. Invalid/expired token returns 401
    const res3 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer invalid-token" },
    });
    const data3 = await res3.json();
    assert(res3.status === 401 && data3.message === "Invalid or expired authentication token", "Invalid Firebase ID token returns 401");

    // 4. Valid token, but user not in MongoDB -> 404
    mockDecodedToken = { uid: "valid-uid-1", email: "traveller@example.com", email_verified: true };
    User.findOne = (async () => null) as unknown as typeof User.findOne;
    const res4 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data4 = await res4.json();
    assert(res4.status === 404 && data4.message === "User profile not found.", "GET /me when user not found returns 404");

    // 5. Valid token, but user is suspended/inactive -> 403
    User.findOne = (async () => ({
      firebaseUid: "valid-uid-1",
      email: "traveller@example.com",
      role: "traveller",
      isActive: false,
      accountStatus: "suspended",
    })) as unknown as typeof User.findOne;
    const res5 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data5 = await res5.json();
    assert(res5.status === 403 && data5.message === "This account is not active.", "GET /me when user is suspended returns 403");

    // 6. Valid token, active user -> 200 with profile
    User.findOne = (async () => ({
      firebaseUid: "valid-uid-1",
      email: "traveller@example.com",
      role: "traveller",
      isActive: true,
      accountStatus: "active",
      name: "Happy Traveller",
    })) as unknown as typeof User.findOne;
    const res6 = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    const data6 = await res6.json();
    assert(res6.status === 200 && data6.success === true && data6.data.name === "Happy Traveller", "GET /me when user is active returns 200 with profile");

    // 7. POST /me without email in Firebase token -> 400
    mockDecodedToken = { uid: "valid-uid-2", email_verified: false };
    const res7 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "Alice" }),
    });
    const data7 = await res7.json();
    assert(res7.status === 400 && data7.message.includes("must have an email address"), "POST /me without token email returns 400");

    // 8. POST /me rejects unauthorized/disallowed fields like 'role' -> 400
    mockDecodedToken = { uid: "valid-uid-3", email: "alice@example.com", email_verified: true };
    const res8 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "Alice", role: "admin" }),
    });
    const data8 = await res8.json();
    assert(res8.status === 400 && data8.message === "Unsupported fields in request body.", "POST /me rejects role privilege escalation with 400");

    // 9. POST /me rejects invalid name length
    const res9 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "X" }),
    });
    const data9 = await res9.json();
    assert(res9.status === 400 && data9.message.includes("between 2 and 100 characters"), "POST /me rejects short name with 400");

    // 10. POST /me repeated profile sync preserves existing admin role with 200
    mockDecodedToken = { uid: "admin-uid-1", email: "admin@ghoomo.com", email_verified: true };
    const existingAdmin = {
      firebaseUid: "admin-uid-1",
      email: "admin@ghoomo.com",
      role: "admin",
      isActive: true,
      accountStatus: "active",
      name: "Admin User",
      emailVerified: true,
      save: async () => {},
    };
    User.findOne = (async () => existingAdmin) as unknown as typeof User.findOne;
    const res10 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "Admin User" }),
    });
    const data10 = await res10.json();
    assert(
      res10.status === 200 &&
      data10.success === true &&
      data10.data.role === "admin",
      "POST /me repeated profile sync preserves admin role with 200"
    );

    // 11. POST /me repeated profile sync preserves existing approved guide role with 200
    mockDecodedToken = { uid: "guide-uid-1", email: "guide@ghoomo.com", email_verified: true };
    const existingGuide = {
      firebaseUid: "guide-uid-1",
      email: "guide@ghoomo.com",
      role: "guide",
      isActive: true,
      accountStatus: "active",
      name: "Local Guide",
      emailVerified: true,
      save: async () => {},
    };
    User.findOne = (async () => existingGuide) as unknown as typeof User.findOne;
    const res11 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "Local Guide" }),
    });
    const data11 = await res11.json();
    assert(
      res11.status === 200 &&
      data11.success === true &&
      data11.data.role === "guide",
      "POST /me repeated profile sync preserves guide role with 200"
    );

    // 12. POST /me new user creates record with hardcoded traveller role and verified token email
    mockDecodedToken = { uid: "new-user-uid", email: "newexplorer@example.com", email_verified: true };
    User.findOne = (async () => null) as unknown as typeof User.findOne;
    let createdRecord: any = null;
    User.create = (async (doc: any) => {
      createdRecord = doc;
      return { ...doc, _id: "mongo-new-id" };
    }) as unknown as typeof User.create;
    const res12 = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ name: "New Explorer" }),
    });
    const data12 = await res12.json();
    assert(
      res12.status === 201 &&
      data12.success === true &&
      createdRecord?.role === "traveller" &&
      createdRecord?.email === "newexplorer@example.com" &&
      createdRecord?.firebaseUid === "new-user-uid",
      "POST /me new user creates record with hardcoded traveller role and token email"
    );

    // 13. PATCH /me rejects custom role tampering
    const res13 = await fetch(`${baseUrl}/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-token",
      },
      body: JSON.stringify({ role: "admin" }),
    });
    const data13 = await res13.json();
    assert(res13.status === 400 && data13.message === "Provide valid profile fields only.", "PATCH /me rejects role tampering with 400");

    console.log(`\n🎉 All user route tests passed: ${passed}/${total}`);
  } finally {
    Object.defineProperty(authModule, "getAuth", {
      value: originalGetAuth,
      configurable: true,
    });
    User.findOne = originalFindOne;
    User.create = originalCreate;
    server.close();
  }
}

run().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});

import dotenv from "dotenv";
import path from "node:path";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import http from "node:http";
import mongoose from "mongoose";
import User from "../src/models/User";
import Property from "../src/models/Property";
import propertyRoutes from "../src/routes/property.routes";

async function runTests() {
  const app = express();
  app.use(express.json());
  app.use("/api/properties", propertyRoutes);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 5000;
  const baseUrl = `http://127.0.0.1:${port}/api/properties`;

  console.log(`\n======================================================`);
  console.log(`🏨 Ghomoo Hotel Property Listing Form Verification Suite`);
  console.log(`Testing on: ${baseUrl}`);
  console.log(`======================================================\n`);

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
  const originalCreateProperty = Property.create;
  const originalFindOneAndUpdateProperty = Property.findOneAndUpdate;

  let currentUid = "owner-uid-1";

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
  const mockPropertyId = new mongoose.Types.ObjectId();

  const makeMockUser = (id: mongoose.Types.ObjectId, role: string) => {
    const user: any = {
      _id: id,
      role,
      accountStatus: "active",
      isActive: true,
      save: async () => user,
    };
    const query: any = {
      ...user,
      select: () => query,
      then: (resolve: any) => resolve(user),
    };
    return query;
  };

  (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");

  try {
    // -------------------------------------------------------------
    // Test 1: Geolocation reverse-geocoding endpoint
    // -------------------------------------------------------------
    console.log("\n--- Testing Location & Reverse Geocoding ---");
    const geoRes = await fetch(`${baseUrl}/geocode/reverse?lat=26.9124&lng=75.7873`);
    assert(geoRes.status === 200, "Reverse geocoding endpoint returns 200");
    const geoData = await geoRes.json();
    assert(geoData.success === true, "Reverse geocoding returns success: true");
    assert(geoData.address && typeof geoData.address.latitude === "number", "Reverse geocoding returns structured address with coordinates");

    const badGeoRes = await fetch(`${baseUrl}/geocode/reverse?lat=invalid&lng=200`);
    assert(badGeoRes.status === 400, "Invalid coordinates properly rejected with 400");

    // -------------------------------------------------------------
    // Test 2: Legal Owner Name requirement
    // -------------------------------------------------------------
    console.log("\n--- Testing Owner Legal Name Requirement ---");
    const noOwnerRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "Test Haveli",
        propertyType: "hotel",
        description: "A lovely palace retreat in Rajasthan with courtyard dining.",
        address: "12 City Road",
        city: "Jaipur",
        state: "Rajasthan",
        // legalOwnerName omitted
      }),
    });
    assert(noOwnerRes.status === 400, "Missing legalOwnerName is rejected with 400");
    const noOwnerData = await noOwnerRes.json();
    assert(
      noOwnerData.message.includes("Legal Owner Name is required"),
      "Helpful error message returned when Legal Owner Name is missing"
    );

    // -------------------------------------------------------------
    // Test 3: Video Limits (Strict Max 2 videos, Max 50 MB)
    // -------------------------------------------------------------
    console.log("\n--- Testing Video Limits & Enforcements ---");
    const oversizedVideoRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "Test Palace",
        legalOwnerName: "Maharaja Vikram Singh",
        propertyType: "palace",
        pricePerDay: 5000,
        maxGuests: 2,
        description: "A lovely palace retreat in Rajasthan with courtyard dining and rooms.",
        address: "12 Palace Road",
        city: "Udaipur",
        state: "Rajasthan",
        videos: [
          { url: "/uploads/vid1.mp4", sizeBytes: 60000000 }, // 60 MB > 50 MB
        ],
      }),
    });
    assert(oversizedVideoRes.status === 400, "Video over 50 MB rejected with 400");
    const oversizedData = await oversizedVideoRes.json();
    assert(oversizedData.message.includes("50 MB"), "Clear error message indicates 50 MB size limit");

    const threeVideosRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "Test Palace",
        legalOwnerName: "Maharaja Vikram Singh",
        propertyType: "palace",
        pricePerDay: 5000,
        maxGuests: 2,
        description: "A lovely palace retreat in Rajasthan with courtyard dining and rooms.",
        address: "12 Palace Road",
        city: "Udaipur",
        state: "Rajasthan",
        videos: [
          { url: "/uploads/vid1.mp4", sizeBytes: 10000000 },
          { url: "/uploads/vid2.mp4", sizeBytes: 15000000 },
          { url: "/uploads/vid3.mp4", sizeBytes: 12000000 }, // 3rd video!
        ],
      }),
    });
    assert(threeVideosRes.status === 400, "Third property video rejected with 400");
    const threeVidData = await threeVideosRes.json();
    assert(
      threeVidData.message.includes("maximum of 2 property videos"),
      "Clear error message indicates maximum 2 videos allowed"
    );

    // -------------------------------------------------------------
    // Test 4: Financial & Legal format validations
    // -------------------------------------------------------------
    console.log("\n--- Testing Finance & Legal Format Validations ---");
    const badIfscRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "Test Palace",
        legalOwnerName: "Maharaja Vikram Singh",
        propertyType: "palace",
        description: "A lovely palace retreat in Rajasthan with courtyard dining and rooms.",
        address: "12 Palace Road",
        city: "Udaipur",
        state: "Rajasthan",
        finance: {
          accountHolderName: "Vikram Singh",
          accountNumber: "1234567890",
          ifscCode: "INVALID_IFSC_CODE",
        },
      }),
    });
    assert(badIfscRes.status === 400, "Invalid IFSC format rejected with 400");

    const badPanRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "Test Palace",
        legalOwnerName: "Maharaja Vikram Singh",
        propertyType: "palace",
        description: "A lovely palace retreat in Rajasthan with courtyard dining and rooms.",
        address: "12 Palace Road",
        city: "Udaipur",
        state: "Rajasthan",
        legal: {
          panNumber: "123BADPAN9",
        },
      }),
    });
    assert(badPanRes.status === 400, "Invalid PAN format rejected with 400");

    // -------------------------------------------------------------
    // Test 5: Full Property Creation with Categories, Subtypes, Rooms, Policies & Finance
    // -------------------------------------------------------------
    console.log("\n--- Testing Full Property Submission with All Enhanced Fields ---");
    let createdDoc: any = null;
    (Property.create as any) = async (doc: any) => {
      createdDoc = {
        ...doc,
        _id: mockPropertyId,
        verificationStatus: "pending",
      };
      return createdDoc;
    };

    const validPayload = {
      name: "The Royal Amber Haveli & Spa",
      propertyCategory: "hotel",
      propertySubtype: "resort",
      propertyType: "resort",
      legalOwnerName: "Rajesh Kumar Sharma",
      propertyManagerName: "Vikram Singh Rathore",
      contactEmail: "reservations@amberhaveli.com",
      contactPhone: "+91 9876543210",
      description: "Centuries-old royal retreat featuring serene courtyards, hand-painted frescoes, and royal cuisine.",
      address: "14, Amber Fort Road",
      locality: "Old Amber Town",
      city: "Jaipur",
      state: "Rajasthan",
      country: "India",
      postalCode: "302028",
      location: {
        latitude: 26.9855,
        longitude: 75.8513,
        address: "14, Amber Fort Road",
        city: "Jaipur",
        state: "Rajasthan",
        country: "India",
        postalCode: "302028",
      },
      rooms: [
        {
          name: "Heritage Courtyard Suite",
          pricePerNight: 8500,
          totalRooms: 4,
          availableRooms: 4,
          maxGuests: 3,
          bedDetails: [{ bedType: "king", count: 1 }],
          roomSize: { value: 450, unit: "sqft" },
          description: "Traditional haveli suite opening into the central garden courtyard.",
          amenities: ["Air conditioning", "Attached bathroom", "Television (Smart TV)", "Free toiletries"],
          images: ["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b"],
          videos: [
            {
              url: "/uploads/rooms/suite-walkthrough.mp4",
              title: "Presidential Suite Tour",
              sizeBytes: 18500000,
              mimeType: "video/mp4",
            },
          ],
        },
        {
          name: "Royal Palace Deluxe Room",
          pricePerNight: 5500,
          totalRooms: 6,
          availableRooms: 6,
          maxGuests: 2,
          bedDetails: [{ bedType: "queen", count: 1 }],
          roomSize: { value: 350, unit: "sqft" },
          description: "Cozy heritage room overlooking the Aravalli hills.",
          amenities: ["Air conditioning", "Attached bathroom", "Work desk & chair"],
          images: [],
        },
      ],
      amenities: ["Free Wi-Fi", "Air conditioning", "Complimentary breakfast", "Swimming pool", "Parking on premises"],
      images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945"],
      videos: [
        {
          url: "/uploads/properties/amber-walkthrough.mp4",
          title: "Haveli Walkthrough Tour",
          sizeBytes: 24500000,
          mimeType: "video/mp4",
        },
      ],
      checkInTime: "14:00",
      checkOutTime: "11:00",
      policies: {
        checkInTime: "14:00",
        checkOutTime: "11:00",
        cancellationPolicy: "moderate",
        cancellationDetails: "Full refund up to 5 days before check-in, 50% refund thereafter.",
        houseRules: {
          petsAllowed: false,
          smokingAllowed: false,
          partiesAllowed: false,
          alcoholPolicy: "allowed_in_rooms",
          additionalRules: ["Quiet hours after 10:30 PM", "Valid government ID required at check-in"],
        },
        childAndExtraBedPolicy: {
          childrenAllowed: true,
          childPolicyDetails: "Children up to 5 stay complimentary.",
          extraBedAvailable: true,
          extraBedPrice: 1200,
          maxExtraBeds: 1,
        },
      },
      finance: {
        accountHolderName: "Rajesh Kumar Sharma",
        accountNumber: "50100456789123",
        bankName: "HDFC Bank",
        ifscCode: "HDFC0001234",
      },
      legal: {
        panNumber: "ABCDE1234F",
        gstRegistered: true,
        gstin: "08ABCDE1234F1Z5",
        documents: [
          {
            documentType: "ownership_proof",
            name: "AmberHaveli_Deed.pdf",
            url: "/uploads/documents/deed.pdf",
            uploadedAt: new Date().toISOString(),
          },
        ],
      },
    };

    const submitRes = await fetch(`${baseUrl}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify(validPayload),
    });

    assert(submitRes.status === 201, "Valid enhanced property listing submits successfully with 201 Created");
    const submitData = await submitRes.json();
    assert(submitData.success === true, "Response returns success: true");
    assert(createdDoc !== null, "Property document created in persistence layer");
    assert(createdDoc.legalOwnerName === "Rajesh Kumar Sharma", "Legal owner name correctly persisted");
    assert(createdDoc.propertySubtype === "resort", "Property subtype 'resort' correctly persisted");
    assert(createdDoc.rooms && createdDoc.rooms.length === 2, "Multiple room types persisted with pricing & capacity");
    assert(createdDoc.rooms[0].videos && createdDoc.rooms[0].videos.length === 1, "Room video walkthrough persisted with metadata");
    assert(createdDoc.rooms[0].videos[0].sizeBytes === 18500000, "Room video sizeBytes (18.5 MB <= 50 MB) correctly persisted");
    assert(createdDoc.pricePerDay === 5500, "Base pricePerDay automatically aligned with lowest room price (5500)");
    assert(createdDoc.maxGuests === 3, "Max guests automatically aligned with highest room capacity (3)");
    assert(createdDoc.videos && createdDoc.videos.length === 1, "Property video saved with metadata");
    assert(createdDoc.policies?.cancellationPolicy === "moderate", "Cancellation policy correctly persisted");
    assert(createdDoc.finance?.accountNumber === "50100456789123", "Bank account details securely persisted");
    assert(createdDoc.legal?.panNumber === "ABCDE1234F", "PAN registration details securely persisted");

    // -------------------------------------------------------------
    // Test 6: Privacy Enforcement (Public vs Owner Scopes)
    // -------------------------------------------------------------
    console.log("\n--- Testing Privacy & Sensitive Data Protection ---");
    (Property.findOne as any) = () => ({
      select: (fieldsToExclude: string) => ({
        lean: async () => {
          // Verify that select excludes sensitive fields
          const doc: any = { ...createdDoc };
          if (fieldsToExclude.includes("-legalOwnerName") || fieldsToExclude.includes("-finance")) {
            delete doc.legalOwnerName;
            delete doc.propertyManagerName;
            delete doc.contactEmail;
            delete doc.finance;
            delete doc.legal;
            delete doc.ownerId;
          }
          return doc;
        },
      }),
    });

    const publicRes = await fetch(`${baseUrl}/${mockPropertyId}`);
    assert(publicRes.status === 200, "Public property detail returns 200");
    const publicData = await publicRes.json();
    const pubProp = publicData.property;

    assert(!pubProp.legalOwnerName, "PRIVACY: legalOwnerName is NEVER leaked in public property endpoint");
    assert(!pubProp.propertyManagerName, "PRIVACY: propertyManagerName is NEVER leaked in public property endpoint");
    assert(!pubProp.contactEmail, "PRIVACY: contactEmail is NEVER leaked in public property endpoint");
    assert(!pubProp.finance, "PRIVACY: Bank account & finance details NEVER leaked in public property endpoint");
    assert(!pubProp.legal, "PRIVACY: PAN number & legal documents NEVER leaked in public property endpoint");
    assert(!pubProp.ownerId, "PRIVACY: MongoDB ownerId is excluded from public property endpoint");

    // Public property STILL has public details:
    assert(pubProp.name === "The Royal Amber Haveli & Spa", "Public property returns name");
    assert(pubProp.rooms && pubProp.rooms.length === 2, "Public property returns available room types");
    assert(pubProp.policies?.cancellationPolicy === "moderate", "Public property returns cancellation terms");
    assert(pubProp.contactPhone === "+91 9876543210", "Public property returns public reception contact phone");

    // -------------------------------------------------------------
    // Test 7: Owner can fetch single property with full sensitive details
    // -------------------------------------------------------------
    console.log("\n--- Testing Owner Details Access (Owner Resume / Edit) ---");
    (Property.findOne as any) = () => ({
      select: () => ({
        lean: async () => createdDoc,
      }),
    });

    const ownerPropRes = await fetch(`${baseUrl}/owner/property/${mockPropertyId}`, {
      headers: { Authorization: "Bearer valid-token" },
    });
    assert(ownerPropRes.status === 200, "Owner can fetch their own property via /owner/property/:id");
    const ownerPropData = await ownerPropRes.json();
    assert(
      ownerPropData.property.legalOwnerName === "Rajesh Kumar Sharma",
      "Owner endpoint returns full legalOwnerName for editing"
    );
    assert(
      ownerPropData.property.finance?.accountNumber === "50100456789123",
      "Owner endpoint returns finance details for review"
    );

    // -------------------------------------------------------------
    // Test 8: Owner can update property (PATCH /owner/:id)
    // -------------------------------------------------------------
    console.log("\n--- Testing Property Update & Resubmission (PATCH /owner/:id) ---");
    (Property.findOneAndUpdate as any) = async (filter: any, update: any) => ({
      ...createdDoc,
      ...update.$set,
      verificationStatus: "pending",
    });

    const patchRes = await fetch(`${baseUrl}/owner/${mockPropertyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "The Royal Amber Haveli Luxury Resort",
        propertySubtype: "resort",
        policies: {
          checkInTime: "15:00",
          checkOutTime: "11:00",
          cancellationPolicy: "strict",
        },
      }),
    });
    assert(patchRes.status === 200, "Owner successfully updates property via PATCH /owner/:id");
    const patchData = await patchRes.json();
    assert(
      patchData.property.name === "The Royal Amber Haveli Luxury Resort",
      "Updated property name reflected in response"
    );
    assert(
      patchData.property.verificationStatus === "pending",
      "Updated property is placed in pending review status"
    );

    // -------------------------------------------------------------
    // Test 9: Admin Edit Property (PATCH /admin/:id)
    // -------------------------------------------------------------
    console.log("\n--- Testing Admin Property Editing (PATCH /admin/:id) ---");

    // A) Unauthorized without token -> 401
    const unauthEditRes = await fetch(`${baseUrl}/admin/${mockPropertyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Hacked by anonymous" }),
    });
    assert(unauthEditRes.status === 401, "Admin property edit without token is rejected with 401");

    // B) Forbidden for ordinary owner or traveller -> 403
    (User.findOne as any) = () => makeMockUser(mockOwnerId, "owner");
    const nonAdminEditRes = await fetch(`${baseUrl}/admin/${mockPropertyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ name: "Edited by owner" }),
    });
    assert(nonAdminEditRes.status === 403, "Admin property edit by non-admin is rejected with 403");

    // C) Valid Admin user -> 200 with persisted edits
    const mockAdminId = new mongoose.Types.ObjectId();
    (User.findOne as any) = () => makeMockUser(mockAdminId, "admin");
    (Property.findById as any) = async (id: any) => ({
      ...createdDoc,
      _id: id,
    });
    (Property.findByIdAndUpdate as any) = async (id: any, update: any) => ({
      ...createdDoc,
      ...update.$set,
      _id: id,
    });

    const adminEditRes = await fetch(`${baseUrl}/admin/${mockPropertyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({
        name: "The Royal Amber Palace Heritage Sanctuary",
        pricePerDay: 7200,
        maxGuests: 4,
        description: "An authentic 18th century boutique palace painstakingly restored by master craftsmen.",
        amenities: ["Free Wi-Fi", "Swimming pool", "Complimentary breakfast", "Spa & Wellness"],
        rooms: [
          {
            name: "Royal Maharaja Suite",
            pricePerNight: 7200,
            totalRooms: 3,
            maxGuests: 4,
            bedDetails: [{ bedType: "king", count: 1 }],
          },
        ],
      }),
    });
    assert(adminEditRes.status === 200, "Authorized admin successfully updates property details via PATCH /admin/:id");
    const adminEditData = await adminEditRes.json();
    assert(adminEditData.success === true, "Admin edit response returns success: true");
    assert(
      adminEditData.property.name === "The Royal Amber Palace Heritage Sanctuary",
      "Admin edits to property name persist in database response"
    );
    assert(
      adminEditData.property.pricePerDay === 7200,
      "Admin edits to pricePerDay persist in database response"
    );
    assert(
      adminEditData.property.adminEditedBy !== undefined,
      "Audit trail records adminEditedBy on property update"
    );
    assert(
      adminEditData.property.adminEditedAt !== undefined,
      "Audit trail records adminEditedAt timestamp on property update"
    );
    assert(
      String(adminEditData.property.ownerId) === String(mockOwnerId),
      "Security: Admin edit NEVER transfers or overwrites original ownerId"
    );

  } finally {
    // Restore originals
    User.findOne = originalFindOneUser;
    Property.find = originalFindProperty;
    Property.findOne = originalFindOneProperty;
    Property.create = originalCreateProperty;
    Property.findOneAndUpdate = originalFindOneAndUpdateProperty;
    server.close();
  }

  console.log(`\n======================================================`);
  console.log(`Summary: ${passed} / ${total} tests passed.`);
  console.log(`======================================================\n`);

  if (passed === total) {
    console.log("🎉 ALL ENHANCEMENT TESTS PASSED PERFECTLY!\n");
  } else {
    process.exit(1);
  }
}

void runTests();

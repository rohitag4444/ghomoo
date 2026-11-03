
import "dotenv/config";
import { getAuth } from "firebase-admin/auth";
import firebaseAdmin from "../src/config/firebase";
import connectDB from "../src/config/db";
import User from "../src/models/User";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);
const main = async (): Promise<void> => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail) {
    throw new Error("ADMIN_EMAIL is missing from .env");
  }

  await connectDB();

  // Verify that this account exists in the configured Firebase project.
  const firebaseUser = await getAuth(firebaseAdmin).getUserByEmail(adminEmail);

  if (!firebaseUser.email) {
    throw new Error("The Firebase account has no email address");
  }

  // Create or promote the matching Ghoomo user.
  const user = await User.findOneAndUpdate(
    { firebaseUid: firebaseUser.uid },
    {
      $set: {
        email: firebaseUser.email.toLowerCase(),
        role: "admin",
      },
      $setOnInsert: {
        name:
          firebaseUser.displayName?.trim() ||
          firebaseUser.email.split("@")[0],
        isActive: true,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  if (!user) {
    throw new Error("Failed to create or update the admin profile");
  }

  console.log("Admin profile configured successfully.");
  console.log("Role:", user.role);
  console.log("Active:", user.isActive);
  console.log("Firebase UID verified:", user.firebaseUid === firebaseUser.uid);
};

main()
  .catch((error: unknown) => {
    console.error(
      "Admin bootstrap failed:",
      error instanceof Error ? error.message : error
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  });

import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
import "dotenv/config";
import { getAuth } from "firebase-admin/auth";
import firebaseAdmin from "../src/config/firebase";
import connectDB from "../src/config/db";
import User from "../src/models/User";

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

  const normalizedEmail = firebaseUser.email.toLowerCase();

  // Find existing admin or user record by UID or email
  let user = await User.findOne({
    $or: [
      { firebaseUid: firebaseUser.uid },
      { email: normalizedEmail },
    ],
  });

  if (user) {
    user.firebaseUid = firebaseUser.uid;
    user.email = normalizedEmail;
    user.role = "admin";
    user.isActive = true;
    user.accountStatus = "active";
    if (!user.name || user.name === "Traveller") {
      user.name = firebaseUser.displayName?.trim() || normalizedEmail.split("@")[0];
    }
    await user.save();
  } else {
    user = await User.create({
      firebaseUid: firebaseUser.uid,
      email: normalizedEmail,
      name: firebaseUser.displayName?.trim() || normalizedEmail.split("@")[0],
      role: "admin",
      isActive: true,
      accountStatus: "active",
      emailVerified: firebaseUser.emailVerified === true,
    });
  }

  console.log("Admin profile configured successfully.");
  console.log("Role:", user.role);
  console.log("Active:", user.isActive);
  console.log("Account status:", user.accountStatus);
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

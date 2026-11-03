
import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import type { ServiceAccount } from "firebase-admin";

const projectId = process.env.FIREBASE_PROJECT_ID;
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

if (!projectId) {
  throw new Error("FIREBASE_PROJECT_ID is missing from .env");
}

if (!serviceAccountPath) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_PATH is missing from .env");
}

const serviceAccount = JSON.parse(
  readFileSync(resolve(process.cwd(), serviceAccountPath), "utf8")
) as ServiceAccount;

const firebaseAdmin =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount),
        projectId,
      });

export default firebaseAdmin;

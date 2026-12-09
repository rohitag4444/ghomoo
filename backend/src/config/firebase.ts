
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import type { ServiceAccount } from "firebase-admin";

dotenv.config({ path: resolve(__dirname, "../../.env") });
dotenv.config();

const projectId = process.env.FIREBASE_PROJECT_ID || "ghomoo-online";
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

let firebaseAdmin: App;

const candidatePath = serviceAccountPath
  ? (existsSync(resolve(process.cwd(), serviceAccountPath))
      ? resolve(process.cwd(), serviceAccountPath)
      : resolve(__dirname, "../../", serviceAccountPath))
  : null;

if (getApps().length > 0) {
  firebaseAdmin = getApps()[0];
} else if (candidatePath && existsSync(candidatePath)) {
  const serviceAccount = JSON.parse(
    readFileSync(candidatePath, "utf8")
  ) as ServiceAccount;

  firebaseAdmin = initializeApp({
    credential: cert(serviceAccount),
    projectId,
  });
} else {
  console.warn(
    `[Firebase Admin] Notice: Service account file not found at ${serviceAccountPath ?? "(not set)"}. Initializing Firebase Admin with projectId '${projectId}'.`
  );
  firebaseAdmin = initializeApp({
    projectId,
  });
}

export default firebaseAdmin;

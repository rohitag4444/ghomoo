
import "dotenv/config";

const apiKey = process.env.FIREBASE_WEB_API_KEY;
const email = process.env.FIREBASE_TEST_EMAIL;
const password = process.env.FIREBASE_TEST_PASSWORD;

async function testFirebaseAuth(): Promise<void> {
  if (!apiKey || !email || !password) {
    throw new Error(
      "Missing Firebase test variables. Check your .env file."
    );
  }

  // Step 1: Sign in to Firebase Authentication
  const signInResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );

  const signInData = await signInResponse.json();

  if (!signInResponse.ok) {
    throw new Error(
      `Firebase sign-in failed: ${
        signInData.error?.message ?? "Unknown error"
      }`
    );
  }

  const idToken = signInData.idToken as string;

  console.log("Firebase sign-in successful.");

  // Step 2: Send the ID token to our protected backend route
  const backendResponse = await fetch(
    "http://localhost:5000/auth-check",
    {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    }
  );

  const backendData = await backendResponse.json();

  console.log("Backend status:", backendResponse.status);
  console.log("Backend response:", backendData);

  if (!backendResponse.ok) {
    throw new Error("Backend did not accept the Firebase token.");
  }

  console.log("SUCCESS: Firebase token verified by Ghoomo API!");
}

testFirebaseAuth().catch((error: unknown) => {
  console.error(
    "Test failed:",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});

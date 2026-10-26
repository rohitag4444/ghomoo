
import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_TEST_EMAIL;
  const password = process.env.FIREBASE_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error("Firebase test environment variables are missing");
  }

  // Sign in with the Firebase test account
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

  if (!signInResponse.ok) {
    throw new Error("Firebase sign-in failed; check the test account configuration");
  }

  const signInData = (await signInResponse.json()) as {
    idToken: string;
  };

  const token = signInData.idToken;

  // Submit guide application
  const applyResponse = await fetch(
    "http://localhost:5000/api/guides/apply",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        bio: "I enjoy helping travellers explore local places.",
        languages: ["Hindi", "English"],
        verificationStatus: "approved",
      }),
    }
  );

  console.log("Apply status:", applyResponse.status);
  console.log("Apply response:", await applyResponse.json());

  // Fetch the current user's guide application
  const getResponse = await fetch(
    "http://localhost:5000/api/guides/me",
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  console.log("Fetch application status:", getResponse.status);
  console.log("Fetch application response:", await getResponse.json());
};

main().catch((error: unknown) => {
  console.error(
    "Guide application test failed:",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});

import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_ADMIN_TEST_EMAIL;
  const password = process.env.FIREBASE_ADMIN_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error("Admin test environment variables are missing");
  }

  // Sign in as admin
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
    },
  );

  if (!signInResponse.ok) {
    throw new Error("Admin Firebase sign-in failed");
  }

  const signInData = (await signInResponse.json()) as {
    idToken: string;
  };

  // Review the existing pending guide application
  const applicationId = "6ad7506761da92e670f77898";

  const response = await fetch(
    `http://localhost:5000/api/guides/applications/${applicationId}/review`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${signInData.idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        decision: "approved",
        note: "Guide application verified successfully",
      }),
    },
  );

  const result: unknown = await response.json();

  console.log("Guide review status:", response.status);
  console.dir(result, { depth: null });
};
 
main().catch((error: unknown) => {
  console.error(
    "Guide review test failed:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});

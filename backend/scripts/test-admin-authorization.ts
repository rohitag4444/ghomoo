
import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_ADMIN_TEST_EMAIL;
  const password = process.env.FIREBASE_ADMIN_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error("Admin test environment variables are missing");
  }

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
    throw new Error(
      "Admin Firebase sign-in failed. Check the local test credentials."
    );
  }

  const signInData = (await signInResponse.json()) as {
    idToken: string;
  };

  const response = await fetch(
    "http://localhost:5000/api/guides/applications/pending",
    {
      headers: {
        Authorization: `Bearer ${signInData.idToken}`,
      },
    }
  );

  console.log("Admin pending applications status:", response.status);
  console.log("Response:", await response.json());
};

main().catch((error: unknown) => {
  console.error(
    "Admin authorization test failed:",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});

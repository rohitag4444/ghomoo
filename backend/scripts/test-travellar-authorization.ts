
import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_TEST_EMAIL;
  const password = process.env.FIREBASE_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error(
      "Traveller test environment variables are missing from .env"
    );
  }

  // Step 1: Sign in using the normal traveller's Firebase account
  const signInResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );

  if (!signInResponse.ok) {
    throw new Error(
      "Traveller Firebase sign-in failed. Check the local test credentials."
    );
  }

  const signInData = (await signInResponse.json()) as {
    idToken: string;
  };

  // Step 2: Try to access the admin-only endpoint
  const response = await fetch(
    "http://localhost:5000/api/guides/applications/pending",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${signInData.idToken}`,
      },
    }
  );

  const responseData: unknown = await response.json();

  console.log("Traveller pending applications status:", response.status);
  console.log("Response:", responseData);

  // Step 3: Verify that access is denied
  if (response.status === 403) {
    console.log(
      "PASS: Traveller cannot access the admin-only endpoint."
    );
  } else if (response.status === 200) {
    console.error(
      "FAIL: Access was granted. Verify that FIREBASE_TEST_EMAIL belongs to a normal traveller, not an admin."
    );
    process.exitCode = 1;
  } else {
    console.error(
      `Unexpected status ${response.status}. Check the response above.`
    );
    process.exitCode = 1;
  }
};

main().catch((error: unknown) => {
  console.error(
    "Traveller authorization test failed:",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});

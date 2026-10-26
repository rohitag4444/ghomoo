import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_TEST_EMAIL;
  const password = process.env.FIREBASE_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error("Firebase test environment variables are missing");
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
    },
  );

  const signInData = await signInResponse.json();

  if (!signInResponse.ok) {
    throw new Error(`Firebase sign-in failed: ${JSON.stringify(signInData)}`);
  }

  const token = signInData.idToken as string;

  const createResponse = await fetch("http://localhost:5000/api/users/me", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name: "Ghoomo Test User" }),
  });

  console.log("Create profile status:", createResponse.status);
  console.log("Create profile response:", await createResponse.json());

  const updateResponse = await fetch("http://localhost:5000/api/users/me", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      name: "Ayush Security Test",
      role: "admin",
      isActive: false,
    }),
  });

  console.log("Update profile status:", updateResponse.status);
  console.log("Update profile response:", await updateResponse.json());

  const getResponse = await fetch("http://localhost:5000/api/users/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const invalidTokenResponse = await fetch(
    "http://localhost:5000/api/users/me",
    {
      headers: {
        Authorization: "Bearer invalid-token-for-testing",
      },
    },
  );

  console.log("Invalid token status:", invalidTokenResponse.status);
  console.log("Invalid token response:", await invalidTokenResponse.json());

  const invalidNameTests = [
    {
      label: "Empty name",
      body: { name: "   " },
    },
    {
      label: "Name longer than 100 characters",
      body: { name: "A".repeat(101) },
    },
  ];

  for (const test of invalidNameTests) {
    const response = await fetch("http://localhost:5000/api/users/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(test.body),
    });

    console.log(`${test.label}:`, response.status);
    console.log("Response:", await response.json());
  }

  console.log("Fetch profile status:", getResponse.status);
  console.log("Fetch profile response:", await getResponse.json());
};

main().catch((error: unknown) => {
  console.error("Test failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

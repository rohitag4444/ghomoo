
import "dotenv/config";

const main = async (): Promise<void> => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const email = process.env.FIREBASE_TEST_EMAIL;
  const password = process.env.FIREBASE_TEST_PASSWORD;

  if (!apiKey || !email || !password) {
    throw new Error("Traveller test environment variables are missing");
  }

  // Sign in using the applicant's Firebase account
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
    throw new Error("Firebase sign-in failed. Check test credentials.");
  }

  const signInData = (await signInResponse.json()) as {
    idToken: string;
  };

  // Fetch the applicant's profile from our backend
  const response = await fetch("http://localhost:5000/api/users/me", {
    headers: {
      Authorization: `Bearer ${signInData.idToken}`,
    },
  });

  const result = (await response.json()) as {
    success?: boolean;
    user?: {
      role?: string;
      name?: string;
      isActive?: boolean;
    };
    message?: string;
  };

  console.log("Profile status:", response.status);
  console.log("Profile response:", result);

  if (response.ok && result.user?.role === "guide") {
    console.log("PASS: Approved applicant has the guide role.");
  } else if (response.ok) {
    console.error(
      `Role verification failed. Current role: ${result.user?.role ?? "unknown"}`
    );
    process.exitCode = 1;
  } else {
    console.error("Unable to fetch profile:", result.message);
    process.exitCode = 1;
  }
};

main().catch((error: unknown) => {
  console.error(
    "Guide role verification failed:",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});

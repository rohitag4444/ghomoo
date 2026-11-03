import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import "dotenv/config";
import app from "./app";
import connectDB from "./config/db";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Ghoomo API running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "Failed to start Ghoomo API:",
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  }
};

void startServer();

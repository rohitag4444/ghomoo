import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

import app from "./app";
import connectDB from "./config/db";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  app.listen(PORT, () => {
    console.log(`Ghoomo API running on port ${PORT}`);
  });

  try {
    await connectDB();
  } catch (error) {
    console.error(
      "MongoDB Connection Notice:",
      error instanceof Error ? error.message : error,
    );
    console.warn(
      `⚠️ Ghoomo API is listening on port ${PORT}, but MongoDB Atlas connection failed. Please ensure your IP address is whitelisted in MongoDB Atlas Network Access (or set to 0.0.0.0/0).`
    );
  }
};

void startServer();

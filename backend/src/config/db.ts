
import dns from "node:dns";
import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from environment variables");
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully");
  } catch (error) {
    if (error instanceof Error && error.message.includes("querySrv ECONNREFUSED")) {
      console.warn("System DNS refused SRV query, retrying with public DNS resolvers (8.8.8.8, 1.1.1.1)...");
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(uri, {
          serverSelectionTimeoutMS: 15000,
          connectTimeoutMS: 10000,
        });
        console.log("MongoDB connected successfully via public DNS fallback");
        return;
      } catch (retryError) {
        console.error("MongoDB DNS fallback connection failed:", retryError);
      }
    }

    console.error("MongoDB connection diagnostic:");

    if (error instanceof Error) {
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);

      if ("reason" in error) {
        console.error("Server selection reason:", String(error.reason));
      }
if ("reason" in error) {
  console.error("Server selection reason:");
  console.dir(error.reason, { depth: 6 });
}
    } else {
      console.error(error);
    }

    throw error;
  }
};

export default connectDB;


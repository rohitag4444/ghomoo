
import dns from "node:dns";
import mongoose from "mongoose";

let isConnecting = false;

const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1 || isConnecting) {
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing from environment variables");
  }

  isConnecting = true;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });

    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error(
      "❌ MongoDB connection failed:",
      error instanceof Error ? error.message : error
    );
    console.warn(
      "👉 If using MongoDB Atlas, make sure your IP is added to Atlas Network Access (or set to 0.0.0.0/0). Retrying connection in 10s..."
    );

    // Schedule background retry
    setTimeout(() => {
      isConnecting = false;
      void connectDB();
    }, 10000);
  } finally {
    isConnecting = false;
  }
};

export default connectDB;


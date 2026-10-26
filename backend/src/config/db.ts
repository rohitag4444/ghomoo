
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


import mongoose from "mongoose";

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    const err = new Error("MONGODB_URI environment variable is not set.");
    console.error("MongoDB Connection Failed:", err.message);
    if (!process.env.VERCEL) {
      process.exit(1);
    }
    throw err;
  }

  try {
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });

    console.log(`MongoDB Connected: ${connection.connection.host}`);
    return connection;
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    if (!process.env.VERCEL) {
      process.exit(1);
    }
    throw error;
  }
};

export default connectDB;

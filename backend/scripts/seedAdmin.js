import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";

dotenv.config();

const required = ["ADMIN_FULL_NAME", "ADMIN_EMAIL", "ADMIN_PHONE", "ADMIN_PASSWORD"];
const missing = required.filter((name) => !process.env[name]);

if (missing.length) {
  console.error(`Admin seed stopped: set the required environment variables (${missing.join(", ")}).`);
  process.exitCode = 1;
} else {
  const fullName = process.env.ADMIN_FULL_NAME.trim();
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const phone = process.env.ADMIN_PHONE.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (
    fullName.length < 2 || fullName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    !/^\+?[0-9]{7,15}$/.test(phone) ||
    password.length < 8 || password.length > 128
  ) {
    console.error("Admin seed stopped: one or more admin environment values are invalid.");
    process.exitCode = 1;
  } else {
    try {
      await connectDB();

      const existingUser = await User.findOne({ email }).select("role").lean();
      if (existingUser) {
        if (existingUser.role === "admin") {
          console.log("Admin account already exists for that email; no changes made.");
        } else {
          console.error("Admin seed stopped: an account with that email already exists; no changes made.");
          process.exitCode = 1;
        }
      } else {
        const hashedPassword = await bcrypt.hash(password, 12);
        await User.create({
          fullName,
          email,
          phone,
          password: hashedPassword,
          role: "admin",
          accountStatus: "active",
        });
        console.log("Admin account created successfully.");
      }
    } catch (error) {
      if (error?.code === 11000) {
        const existingUser = await User.findOne({ email }).select("role").lean().catch(() => null);
        if (existingUser?.role === "admin") {
          console.log("Admin account already exists for that email; no changes made.");
        } else {
          console.error("Admin seed stopped: an account with that email already exists; no changes made.");
          process.exitCode = 1;
        }
      } else {
        console.error("Admin seed failed. Check the database connection and configuration; no credentials were displayed.");
        process.exitCode = 1;
      }
    } finally {
      await mongoose.disconnect().catch(() => {});
    }
  }
}

import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import cookieParser from "cookie-parser";
import providerRoutes from "./routes/providerRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import curatedProviderRoutes from "./routes/curatedProviderRoutes.js";
import catalogueRoutes from "./routes/catalogueRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { handleWebhook } from "./controllers/paymentController.js";
import { serveCuratedProviderImage } from "./controllers/curatedProviderController.js";
import { serveCatalogueImage } from "./controllers/catalogueController.js";
import { ensureCatalogueSeeded } from "./utils/seedCatalogue.js";
import { loginLimiter } from "./middleware/authLimiter.js";

dotenv.config();

const app = express();

app.set("trust proxy", 1);

app.use(helmet());

const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
  "http://localhost:5173",
]
  .filter(Boolean)
  .map((o) => o.replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/$/, "");
      if (allowedOrigins.includes(clean) || /\.vercel\.app$/i.test(clean)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleWebhook
);

app.use(express.json());
app.use(cookieParser());


const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});


let dbInitPromise = null;
const ensureInitialized = () => {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      await connectDB();
      await ensureCatalogueSeeded().catch((err) => {
        console.error("Catalogue auto-seed warning:", err?.message || err);
      });
    })().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
};

app.use("/api", limiter);

app.use("/api", async (req, res, next) => {
  if (req.path === "/health") return next();
  try {
    await ensureInitialized();
    return next();
  } catch (err) {
    console.error("Database initialization failed:", err?.message || err);
    return res.status(503).json({
      success: false,
      message: "Service temporarily unavailable. Please try again shortly.",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/provider", providerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/curated-providers", curatedProviderRoutes);
app.use("/api/catalogue", catalogueRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.get("/uploads/curated-providers/:filename", serveCuratedProviderImage);
app.get("/uploads/catalogue/:filename", serveCatalogueImage);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HireHaat backend is running successfully!",
    status: "Healthy",
    dbStatus: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found." }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 413 ? 413 : 400;
  return res.status(status).json({
    success: false,
    message: status === 413 ? "Request body is too large." : "Invalid request.",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await ensureInitialized();

  app.listen(PORT, () => {
    console.log(`HireHaat server running on port ${PORT}`);
  });
};

if (!process.env.VERCEL) {
  startServer();
} else {
  ensureInitialized().catch((err) => {
    console.error("Initial serverless DB connect warning:", err?.message || err);
  });
}

export default app;

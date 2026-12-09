import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";
import mongoose from "mongoose";
import requireAuth from "./middleware/auth";
import type { AuthenticatedRequest } from "./middleware/auth";

// Ensure upload directories exist
const uploadDirs = [
  path.join(process.cwd(), "uploads"),
  path.join(process.cwd(), "uploads", "properties"),
  path.join(process.cwd(), "uploads", "documents"),
];
for (const dir of uploadDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const app = express();

// Trust reverse proxy (Nginx, Cloudflare, AWS ALB, Render) so rate limiters and req.ip accurately read X-Forwarded-For
app.set("trust proxy", process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY : 1);

// Security HTTP Headers with Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: false,
    frameguard: { action: "deny" },
    noSniff: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  })
);

// Strict CORS: Allow only configured domains & local dev origins; reject arbitrary reflections
const defaultAllowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
];

const envAllowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean)
  : [];

const allowedOrigins = new Set([...defaultAllowedOrigins, ...envAllowedOrigins]);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, internal server requests)
      if (!origin) return callback(null, true);

      const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        origin
      );

      if (allowedOrigins.has(origin) || isLocalhost) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS policy violation: Origin '${origin}' is not authorized`),
        false
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  })
);

// Rate Limiting Protection
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again later.",
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Upload rate limit reached. Please wait before uploading more files.",
  },
});

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Rate limits applied to specific route scopes
app.use("/api/", generalLimiter);
app.use("/auth-check", authLimiter);
app.use("/api/users/me", authLimiter);
app.use("/api/properties/upload-media", uploadLimiter);

// Secure file serving:
// ONLY public property images/videos are served statically.
// Sensitive KYC / legal documents are private and served through authenticated /api/properties/documents/:filename
app.use(
  "/uploads/properties",
  express.static(path.join(process.cwd(), "uploads", "properties"), {
    dotfiles: "ignore",
    fallthrough: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

import userRoutes from "./routes/user.routes";
import guideRoutes from "./routes/guide.routes";
import locationRoutes from "./routes/location.routes";
import destinationRoutes from "./routes/destination.routes";
import experienceRoutes from "./routes/experience.routes";
import bookingRoutes from "./routes/booking.routes";
import reviewRoutes from "./routes/review.routes";
import propertyRoutes from "./routes/property.routes";
import propertyBookingRoutes from "./routes/propertyBooking.routes";
import guideRequestRoutes from "./routes/guideRequest.routes";

app.use("/api/users", userRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/destinations", destinationRoutes);
app.use("/api/experiences", experienceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/property-bookings", propertyBookingRoutes);
app.use("/api/guide-requests", guideRequestRoutes);

app.get("/health", (_req, res) => {
  const dbStatusMap: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  res.status(200).json({
    success: true,
    message: "Ghoomo API is running!",
    database: dbStatusMap[mongoose.connection.readyState] ?? "unknown",
  });
});

app.get("/auth-check", requireAuth, (req, res) => {
  const authReq = req as AuthenticatedRequest;

  res.status(200).json({
    success: true,
    message: "Firebase token verified successfully",
    uid: authReq.uid,
    email: authReq.email ?? null,
  });
});

export default app;

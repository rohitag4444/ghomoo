import express from "express";
import cors from "cors";
import requireAuth from "./middleware/auth";
import type { AuthenticatedRequest } from "./middleware/auth";
const app = express();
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
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin) return callback(null, true);
      // Allow localhost and local dev origins
      if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);
app.use(express.json());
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
  res.status(200).json({
    success: true,
    message: "Ghoomo API is running!"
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

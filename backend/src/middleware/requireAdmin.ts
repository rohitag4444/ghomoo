import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./auth";
import User from "../models/User";

const requireAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Authentication middleware must run before this middleware.
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
      return;
    }

    // Verify account status and role from MongoDB.
    const user = await User.findOne({
      firebaseUid: req.uid,
      isActive: true,
      $or: [
        { accountStatus: "active" },
        { accountStatus: { $exists: false } },
      ],
    }).select("role accountStatus isActive");

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user profile not found",
      });
      return;
    }

    if (user.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("Admin authorization error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify admin permissions",
    });
  }
};

export default requireAdmin;


import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./auth";
import User from "../models/User";

const requireActiveUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
      return;
    }

    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    }).select("_id");

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user account not found or account is suspended",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("Active user authorization error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify account status",
    });
  }
};

export default requireActiveUser;

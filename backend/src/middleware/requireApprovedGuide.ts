import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./auth";
import User from "../models/User";
import GuideProfile from "../models/GuideProfile";

export type HydratedUser = NonNullable<Awaited<ReturnType<typeof User.findOne>>>;
export type HydratedGuideProfile = NonNullable<Awaited<ReturnType<typeof GuideProfile.findOne>>>;

export interface GuideRequest extends AuthenticatedRequest {
  guideUser?: HydratedUser;
  guideProfile?: HydratedGuideProfile;
}

const requireApprovedGuide = async (
  req: GuideRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user profile not found.",
      });
      return;
    }

    if (user.role !== "guide") {
      res.status(403).json({
        success: false,
        message: "Guide access required. Your account does not have the guide role.",
      });
      return;
    }

    const guideProfile = await GuideProfile.findOne({
      userId: user._id,
    });

    if (!guideProfile) {
      res.status(403).json({
        success: false,
        message: "Guide profile not found.",
      });
      return;
    }

    if (guideProfile.verificationStatus !== "approved") {
      res.status(403).json({
        success: false,
        message:
          guideProfile.verificationStatus === "pending"
            ? "Your guide application is currently pending admin review."
            : "Your guide application was not approved.",
        verificationStatus: guideProfile.verificationStatus,
      });
      return;
    }

    req.guideUser = user;
    req.guideProfile = guideProfile;

    next();
  } catch (error) {
    console.error("Require approved guide error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify guide permissions.",
    });
  }
};

export default requireApprovedGuide;

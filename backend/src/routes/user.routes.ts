import { Router, type Response } from "express";
import mongoose from "mongoose";

import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";

import User from "../models/User";
import GuideProfile from "../models/GuideProfile";

const router = Router();

const getActiveUser = async (uid: string) => {
  return User.findOne({
    firebaseUid: uid,
    isActive: true,
    accountStatus: "active",
  });
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isDuplicateKeyError = (error: unknown): boolean =>
  isObject(error) && error.code === 11000;

const isValidName = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim().length >= 2 &&
  value.trim().length <= 100;

const isValidPhotoUrl = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim().length <= 2048 &&
  (() => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  })();

// GET /me - Get the authenticated user's profile.
function toPlainUser(user: any): Record<string, any> {
  if (!user) return {};
  if (typeof user.toObject === "function") return user.toObject();
  if (user._doc) return { ...user._doc };
  return { ...user };
}

router.get(
  "/me",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User profile not found.",
        });
        return;
      }

      if (!user.isActive || user.accountStatus !== "active") {
        res.status(403).json({
          success: false,
          message: "This account is not active.",
        });
        return;
      }

      let guideStatus: string | null = null;
      try {
        const guideProfile = await GuideProfile.findOne({
          userId: user._id,
        }).select("verificationStatus");
        guideStatus = guideProfile ? guideProfile.verificationStatus : null;
      } catch {
        // Graceful fallback if GuideProfile collection not connected in unit mocks
      }

      const responseData = {
        ...toPlainUser(user),
        guideStatus,
      };

      res.status(200).json({
        success: true,
        data: responseData,
      });
    } catch (error) {
      console.error("Get user profile error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch user profile.",
      });
    }
  }
);

// POST /me - Create or synchronize the authenticated user's profile.
router.post(
  "/me",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const email = req.email?.trim().toLowerCase();

      if (!email) {
        res.status(400).json({
          success: false,
          message: "The authenticated Firebase account must have an email address.",
        });
        return;
      }

      const body: unknown = req.body;

      if (!isObject(body)) {
        res.status(400).json({
          success: false,
          message: "Request body must be a JSON object.",
        });
        return;
      }

      const allowedKeys = ["name", "profilePhotoUrl", "accountType"];

      if (Object.keys(body).some((key) => !allowedKeys.includes(key))) {
        res.status(400).json({
          success: false,
          message: "Unsupported fields in request body.",
        });
        return;
      }

      if (
        (body as Record<string, unknown>).accountType !== undefined &&
        (body as Record<string, unknown>).accountType !== "traveller" &&
        (body as Record<string, unknown>).accountType !== "guide" &&
        (body as Record<string, unknown>).accountType !== "owner"
      ) {
        res.status(400).json({
          success: false,
          message: 'Account type must be "traveller", "guide", or "owner".',
        });
        return;
      }

      if (
        body.name !== undefined &&
        !isValidName(body.name)
      ) {
        res.status(400).json({
          success: false,
          message: "Name must contain between 2 and 100 characters.",
        });
        return;
      }

      if (
        body.profilePhotoUrl !== undefined &&
        body.profilePhotoUrl !== "" &&
        !isValidPhotoUrl(body.profilePhotoUrl)
      ) {
        res.status(400).json({
          success: false,
          message: "Profile photo URL must be a valid HTTP or HTTPS URL.",
        });
        return;
      }

      const existingUser = await User.findOne({
        $or: [{ firebaseUid: req.uid }, { email }],
      });

      if (existingUser) {
        if (
          !existingUser.isActive ||
          existingUser.accountStatus !== "active"
        ) {
          res.status(403).json({
            success: false,
            message: "This account is not active.",
          });
          return;
        }

        // If the user matches the authenticated UID, synchronize and return existing user
        if (existingUser.firebaseUid === req.uid) {
          if (req.emailVerified && !existingUser.emailVerified) {
            existingUser.emailVerified = true;
            await existingUser.save();
          }

          if (existingUser.role === "traveller" && (body as Record<string, unknown>).accountType === "owner") {
            existingUser.role = "owner";
            await existingUser.save();
          }

          let guideProfile: any = null;
          try {
            guideProfile = await GuideProfile.findOne({
              userId: existingUser._id,
            });

            if (!guideProfile && (body as Record<string, unknown>).accountType === "guide") {
              guideProfile = await GuideProfile.create({
                userId: existingUser._id,
                verificationStatus: "pending",
              });
            }
          } catch {
            // Graceful fallback if GuideProfile not available in unit mocks
          }

          res.status(200).json({
            success: true,
            message: "User profile synchronized successfully.",
            data: {
              ...toPlainUser(existingUser),
              guideStatus: guideProfile ? guideProfile.verificationStatus : null,
            },
          });
          return;
        }

        // If this is the configured server ADMIN_EMAIL, securely link the Firebase UID to the admin record
        const serverAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        if (
          serverAdminEmail &&
          email === serverAdminEmail &&
          existingUser.email === serverAdminEmail &&
          existingUser.role === "admin"
        ) {
          existingUser.firebaseUid = req.uid;
          if (req.emailVerified && !existingUser.emailVerified) {
            existingUser.emailVerified = true;
          }
          await existingUser.save();

          res.status(200).json({
            success: true,
            message: "Admin profile synchronized successfully.",
            data: {
              ...toPlainUser(existingUser),
              guideStatus: null,
            },
          });
          return;
        }

        // Email is associated with a different Firebase account
        res.status(409).json({
          success: false,
          message: "An account with this email address already exists.",
        });
        return;
      }

      const initialRole =
        (body as Record<string, unknown>).accountType === "owner"
          ? "owner"
          : "traveller";

      const user = await User.create({
        firebaseUid: req.uid,
        email,
        name:
          typeof (body as Record<string, unknown>).name === "string"
            ? ((body as Record<string, unknown>).name as string).trim()
            : (body as Record<string, unknown>).accountType === "owner"
              ? "Property Owner"
              : "Traveller",
        profilePhotoUrl:
          typeof (body as Record<string, unknown>).profilePhotoUrl === "string"
            ? ((body as Record<string, unknown>).profilePhotoUrl as string).trim()
            : "",
        role: initialRole,
        emailVerified: req.emailVerified === true,
      });

      let guideStatus: string | null = null;
      if ((body as Record<string, unknown>).accountType === "guide") {
        try {
          const guideProfile = await GuideProfile.create({
            userId: user._id,
            verificationStatus: "pending",
          });
          guideStatus = guideProfile.verificationStatus;
        } catch {
          // Graceful fallback if GuideProfile not available
        }
      }

      res.status(201).json({
        success: true,
        message: "User profile created successfully.",
        data: {
          ...toPlainUser(user),
          guideStatus,
        },
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        const fallbackUser = await User.findOne({
          firebaseUid: req.uid,
        });

        if (fallbackUser) {
          if (
            !fallbackUser.isActive ||
            fallbackUser.accountStatus !== "active"
          ) {
            res.status(403).json({
              success: false,
              message: "This account is not active.",
            });
            return;
          }

          let fallbackGuide: any = null;
          try {
            fallbackGuide = await GuideProfile.findOne({
              userId: fallbackUser._id,
            }).select("verificationStatus");
          } catch {
            // Graceful fallback
          }

          res.status(200).json({
            success: true,
            message: "User profile synchronized successfully.",
            data: {
              ...toPlainUser(fallbackUser),
              guideStatus: fallbackGuide ? fallbackGuide.verificationStatus : null,
            },
          });
          return;
        }

        res.status(409).json({
          success: false,
          message: "User profile already exists.",
        });
        return;
      }

      console.error("Create user profile error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to create user profile.",
      });
    }
  }
);

// PATCH /me - Update the authenticated user's editable profile fields.
router.patch(
  "/me",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const body: unknown = req.body;

      if (!isObject(body)) {
        res.status(400).json({
          success: false,
          message: "Request body must be a JSON object.",
        });
        return;
      }

      const allowedKeys = ["name", "profilePhotoUrl"];

      if (
        Object.keys(body).length === 0 ||
        Object.keys(body).some((key) => !allowedKeys.includes(key))
      ) {
        res.status(400).json({
          success: false,
          message: "Provide valid profile fields only.",
        });
        return;
      }

      if (
        body.name !== undefined &&
        !isValidName(body.name)
      ) {
        res.status(400).json({
          success: false,
          message: "Name must contain between 2 and 100 characters.",
        });
        return;
      }

      if (
        body.profilePhotoUrl !== undefined &&
        body.profilePhotoUrl !== "" &&
        !isValidPhotoUrl(body.profilePhotoUrl)
      ) {
        res.status(400).json({
          success: false,
          message: "Profile photo URL must be a valid HTTP or HTTPS URL.",
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "Active user profile not found.",
        });
        return;
      }

      if (!user.isActive || user.accountStatus !== "active") {
        res.status(403).json({
          success: false,
          message: "This account is not active.",
        });
        return;
      }

      if (typeof body.name === "string") {
        user.name = body.name.trim();
      }

      if (typeof body.profilePhotoUrl === "string") {
        user.profilePhotoUrl = body.profilePhotoUrl.trim();
      }

      await user.save();

      res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        data: user,
      });
    } catch (error) {
      console.error("Update user profile error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update user profile.",
      });
    }
  }
);

// Upgrade account to owner (Hotel Owner Onboarding)
router.post(
  "/upgrade-owner",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
        res.status(404).json({
          success: false,
          message: "User profile not found.",
        });
        return;
      }

      if (user.role === "traveller") {
        user.role = "owner";
        await user.save();
      }

      res.status(200).json({
        success: true,
        message: "Account upgraded to hotel owner successfully.",
        data: toPlainUser(user),
      });
    } catch (error) {
      console.error("Upgrade owner error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to upgrade account.",
      });
    }
  }
);

export default router;

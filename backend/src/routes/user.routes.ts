import { Router, type Response } from "express";
import mongoose from "mongoose";

import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";

import User from "../models/User";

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

      res.status(200).json({
        success: true,
        data: user,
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

      const allowedKeys = ["name", "profilePhotoUrl"];

      if (Object.keys(body).some((key) => !allowedKeys.includes(key))) {
        res.status(400).json({
          success: false,
          message: "Unsupported fields in request body.",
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

          res.status(200).json({
            success: true,
            message: "User profile synchronized successfully.",
            data: existingUser,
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

      const user = await User.create({
        firebaseUid: req.uid,
        email,
        name:
          typeof body.name === "string" ? body.name.trim() : "Traveller",
        profilePhotoUrl:
          typeof body.profilePhotoUrl === "string"
            ? body.profilePhotoUrl.trim()
            : "",
        role: "traveller",
        emailVerified: req.emailVerified === true,
      });

      res.status(201).json({
        success: true,
        message: "User profile created successfully.",
        data: user,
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

          res.status(200).json({
            success: true,
            message: "User profile synchronized successfully.",
            data: fallbackUser,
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

export default router;
